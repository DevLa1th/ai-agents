import type { RunEvent } from "@shared/types";
import coffee from "./sample-run.json";

// A run recorded with the real app, so the online Replay has something to show
// from the start, including Iris's real screenshots (served from public-online/shots).
// In it, Iris sends the page back for low-contrast text and passes the fix.

export const SAMPLE_RUNS: Record<string, { events: RunEvent[] }> = {
  [coffee.runId]: { events: coffee.events as RunEvent[] },
};
