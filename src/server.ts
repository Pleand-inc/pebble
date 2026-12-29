import type { Outcome } from "pebble/src/standing";
import type * as z from "zod/mini";

const longestWait = 20_000;

const hostsOfThisMachine = ["localhost", "127.0.0.1"];

const usualPorts = new Map([
  ["https:", "443"],
  ["http:", "80"],
]);

export function serverAt(written: string) {
  if (!URL.canParse(written)) return undefined;
  const { protocol, hostname, origin } = new URL(written);
  const isSafe =
    protocol === "https:" ||
    (protocol === "http:" && hostsOfThisMachine.includes(hostname));
  const holdsAStar = /\*|%2a/iu.test(hostname);
  return isSafe && !holdsAStar ? origin : undefined;
}

export function accessTo(origin: string) {
  const { protocol, hostname, port } = new URL(origin);
  const askedPort = port === "" ? usualPorts.get(protocol) : port;
  return `${protocol}//${hostname}:${askedPort}/*` as const;
}

export async function hasAccessTo(origin: string) {
  return (
    serverAt(origin) !== undefined &&
    chrome.permissions.contains({ origins: [accessTo(origin)] })
  );
}

async function giveBackTheAccessBut(kept: string | undefined) {
  const { origins = [] } = await chrome.permissions.getAll();
  const others = origins.filter((origin) => origin !== kept);
  await Promise.allSettled(
    others.map((origin) => chrome.permissions.remove({ origins: [origin] })),
  );
}

export async function currentServer() {
  const { server } = await chrome.storage.local.get("server");
  return typeof server === "string" ? server : undefined;
}

export async function connect(server: string) {
  const access = accessTo(server);
  if (!(await chrome.permissions.request({ origins: [access] }))) return false;
  if ((await currentServer()) === server) return true;
  await chrome.storage.local.set({ server });
  await giveBackTheAccessBut(access);
  return true;
}

export async function disconnect() {
  await chrome.storage.local.remove("server");
  await giveBackTheAccessBut(undefined);
}

export function isOf(server: string, address: string) {
  return URL.canParse(address) && new URL(address).origin === server;
}

async function textFrom(address: string, body: unknown) {
  const response = await fetch(address, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    credentials: "include",
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(longestWait),
  });
  return { text: await response.text() };
}

function whyNoTextCame(failure: unknown) {
  const isLate =
    failure instanceof DOMException && failure.name === "TimeoutError";
  return {
    kind: isLate ? "late" : "unreachable",
  } as const satisfies Outcome;
}

function readAs<Schema extends z.ZodMiniType>(schema: Schema, text: string) {
  try {
    return schema.safeParse(JSON.parse(text)).data;
  } catch {
    return undefined;
  }
}

interface Answered {
  kind: string;
  signIn?: string;
}

export async function ask<Schema extends z.ZodMiniType<Answered>>(
  address: string,
  body: unknown,
  schema: Schema,
) {
  const { origin } = new URL(address);
  if (!(await hasAccessTo(origin)))
    return { kind: "no-access" } as const satisfies Outcome;
  const came = await textFrom(address, body).catch(whyNoTextCame);
  if ("kind" in came) return came;
  const answered = readAs(schema, came.text);
  const isReadable =
    answered !== undefined &&
    (answered.signIn === undefined || isOf(origin, answered.signIn));
  return isReadable
    ? answered
    : ({ kind: "unreadable" } as const satisfies Outcome);
}
