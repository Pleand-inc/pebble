import type { TabId } from "pebble/src/conversation";
import { accessTo, hasAccessTo, serverAt } from "pebble/src/server";
import type { NewsForAPage } from "pebble/src/standing";
import * as z from "zod/mini";

const keyOfTheTabs = "where pebble is on";
const keyOfTheQuestions = "asked for the access to";

const originsOfATab = z.array(z.string());
const originsOfTheTabs = z.record(z.string(), originsOfATab);

type OriginsOfTheTabs = z.infer<typeof originsOfTheTabs>;

async function whereItIsOn() {
  const kept = await chrome.storage.session.get(keyOfTheTabs);
  return originsOfTheTabs.safeParse(kept[keyOfTheTabs]).data ?? {};
}

async function originsToStayAt() {
  const origins = new Set(Object.values(await whereItIsOn()).flat());
  const checked = await Promise.all(
    Array.from(origins, async (origin) => ({
      origin,
      hasAccess: await hasAccessTo(origin),
    })),
  );
  return checked.flatMap(({ origin, hasAccess }) => (hasAccess ? origin : []));
}

function scriptFor(origin: string) {
  return {
    id: origin,
    js: ["early.js"],
    matches: [`${origin}/*`],
    runAt: "document_start",
    persistAcrossSessions: false,
  } satisfies chrome.scripting.RegisteredContentScript;
}

export function setTheScripts() {
  return navigator.locks.request("scripts of the addresses", async () => {
    const wanted = await originsToStayAt();
    const registered = await chrome.scripting.getRegisteredContentScripts();
    const ids = registered.map(({ id }) => id);
    const old = ids.filter((id) => !wanted.includes(id));
    const added = wanted.filter((origin) => !ids.includes(origin));
    if (old.length > 0)
      await chrome.scripting.unregisterContentScripts({ ids: old });
    if (added.length > 0)
      await chrome.scripting.registerContentScripts(added.map(scriptFor));
  });
}

async function changeTheTabs(change: (tabs: OriginsOfTheTabs) => void) {
  await navigator.locks.request(keyOfTheTabs, async () => {
    const tabs = await whereItIsOn();
    change(tabs);
    await chrome.storage.session.set({ [keyOfTheTabs]: tabs });
  });
  await setTheScripts();
}

export function turnOnIn(tab: TabId, origin: string) {
  return changeTheTabs((tabs) => {
    tabs[tab] = [...new Set([...(tabs[tab] ?? []), origin])];
  });
}

export function turnOffIn(tab: TabId, origin: string) {
  return changeTheTabs((tabs) => {
    tabs[tab] = (tabs[tab] ?? []).filter((each) => each !== origin);
  });
}

export function forgetWhereItIsOn(tab: TabId) {
  return changeTheTabs((tabs) => {
    delete tabs[tab];
  });
}

export async function isOnIn(tab: TabId, origin: string) {
  return (await whereItIsOn())[tab]?.includes(origin) === true;
}

export async function tabsWithPebble() {
  return Object.entries(await whereItIsOn()).flatMap(([tab, origins]) =>
    origins.length > 0 ? [{ tab: Number(tab), origins }] : [],
  );
}

async function originsAskedFor() {
  const kept = await chrome.storage.local.get(keyOfTheQuestions);
  return originsOfATab.safeParse(kept[keyOfTheQuestions]).data ?? [];
}

export async function howItMayStay(origin: string) {
  const hasAccess = await hasAccessTo(origin);
  const wasAsked = (await originsAskedFor()).includes(origin);
  return {
    hasAccess,
    isToAskForTheAccess:
      !hasAccess && !wasAsked && serverAt(origin) !== undefined,
  };
}

function noteThatItWasAskedFor(origin: string) {
  return navigator.locks.request(keyOfTheQuestions, async () => {
    const asked = new Set([...(await originsAskedFor()), origin]);
    await chrome.storage.local.set({ [keyOfTheQuestions]: [...asked] });
  });
}

export function forgetWhatWasAsked() {
  return chrome.storage.local.remove(keyOfTheQuestions);
}

async function tellTheOtherTabs(origin: string, hasAccess: boolean) {
  const news = {
    kind: "asked",
    origin,
    hasAccess,
  } as const satisfies NewsForAPage;
  const tabs = (await tabsWithPebble()).filter(({ origins }) =>
    origins.includes(origin),
  );
  await Promise.all(
    tabs.map(({ tab }) =>
      chrome.tabs
        .sendMessage(tab, news)
        .catch(() => (hasAccess ? turnOffIn(tab, origin) : undefined)),
    ),
  );
}

export async function askNoMoreFor(origin: string) {
  await noteThatItWasAskedFor(origin);
  await tellTheOtherTabs(origin, false);
}

export async function askChromeForTheAccessTo(origin: string) {
  const isGiven = await chrome.permissions
    .request({ origins: [accessTo(origin)] })
    .catch(() => false);
  await noteThatItWasAskedFor(origin);
  await tellTheOtherTabs(origin, isGiven);
  if (isGiven) await setTheScripts();
  return isGiven;
}
