import type { Outcome } from "pebble/src/standing";

interface Kinded {
  kind: string;
}

const did = new Set<string>(["said", "changed"] satisfies Outcome["kind"][]);

const didNot = new Set<string>([
  "not-allowed",
  "failed",
  "disconnected",
  "stopped",
] satisfies Outcome["kind"][]);

export function didWhatWasAsked({ kind }: Kinded) {
  return did.has(kind);
}

export function endsTheRequest({ kind }: Kinded) {
  return did.has(kind) || didNot.has(kind);
}
