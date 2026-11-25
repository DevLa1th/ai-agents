import type { RunEvent, RunSummary } from "@shared/types";
import { ONLINE } from "../lib/online";

// Saved runs for Replay: from the server, or (online) from this page.

export async function listRuns(): Promise<RunSummary[]> {
  if (ONLINE) return (await (await import("../online/runtime")).onlineHub()).runs.list();
  const r = await fetch("/api/runs");
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export async function getRun(runId: string): Promise<RunEvent[]> {
  if (ONLINE) {
    const events = (await (await import("../online/runtime")).onlineHub()).runs.get(runId);
    if (!events) throw new Error("Run not found");
    return events;
  }
  const r = await fetch(`/api/runs/${encodeURIComponent(runId)}`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()).events;
}
