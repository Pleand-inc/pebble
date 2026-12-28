import { answer } from "pebble/src/protocol";
import type { Outcome } from "pebble/src/standing";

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

function accessTo(server: string) {
  const { protocol, hostname, port } = new URL(server);
  const askedPort = port === "" ? usualPorts.get(protocol) : port;
  return `${protocol}//${hostname}:${askedPort}/*` as const;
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
  await chrome.storage.local.set({ server });
  await giveBackTheAccessBut(access);
  return true;
}

export async function disconnect() {
  await chrome.storage.local.remove("server");
  await giveBackTheAccessBut(undefined);
}

function read(text: string) {
  try {
    return answer.safeParse(JSON.parse(text)).data;
  } catch {
    return undefined;
  }
}

function isOf(server: string, address: string) {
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
  return response.text();
}

export async function ask(server: string, path: string, body: unknown) {
  const hasAccess = await chrome.permissions.contains({
    origins: [accessTo(server)],
  });
  if (!hasAccess) return { kind: "no-access" } satisfies Outcome;
  const text = await textFrom(`${server}${path}`, body).catch(() => undefined);
  if (text === undefined) return { kind: "unreachable" } satisfies Outcome;
  const answered = read(text);
  const isReadable =
    answered !== undefined &&
    (answered.kind !== "signed-out" || isOf(server, answered.signIn));
  return isReadable ? answered : ({ kind: "unreadable" } satisfies Outcome);
}
