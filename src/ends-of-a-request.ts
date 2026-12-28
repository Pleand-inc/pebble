import type { Outcome } from "pebble/src/standing";

const ends = new Set<string>([
  "said",
  "changed",
  "not-allowed",
  "failed",
  "disconnected",
] satisfies Outcome["kind"][]);

export function endsTheRequest({ kind }: { kind: string }) {
  return ends.has(kind);
}
