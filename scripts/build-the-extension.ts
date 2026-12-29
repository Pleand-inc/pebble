import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { build } from "rolldown";
import type { LogLevel, LogOrStringHandler, RolldownLog } from "rolldown";

const copied = [
  { name: "manifest.json", source: "manifest.json" },
  { name: "options.html", source: "src/options.html" },
  { name: "chat.html", source: "src/chat.html" },
] as const;

const scripts = [
  "background",
  "options",
  "chat",
  "page",
  "early",
  "eyes",
] as const;

function endAtAnImportThatIsNotThere(
  level: LogLevel,
  log: RolldownLog,
  handle: LogOrStringHandler,
) {
  handle(log.code === "UNRESOLVED_IMPORT" ? "error" : level, log);
}

async function scriptOf(source: string) {
  const {
    output: [script],
  } = await build({
    input: source,
    moduleTypes: { ".css": "text" },
    onLog: endAtAnImportThatIsNotThere,
    write: false,
    output: { format: "iife" },
  });
  return script.code;
}

export async function buildTheExtension(repository: string, folder: string) {
  const files = [
    ...copied.map(({ name, source }) => ({
      name,
      text: readFileSync(join(repository, source), "utf8"),
    })),
    ...(await Promise.all(
      scripts.map(async (name) => ({
        name: `${name}.js` as const,
        text: await scriptOf(join(repository, "src", `${name}.ts`)),
      })),
    )),
  ];
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  for (const { name, text } of files) writeFileSync(join(folder, name), text);
}
