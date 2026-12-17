import { promises as fs } from "node:fs";
import path from "node:path";
import type { RunEvent, RunSummary } from "../shared/types";

const ID_RE = /^run_[\w-]{1,60}$/;

/** Each run is saved as data/runs/<runId>.json so it can be replayed later. */
export class RunLogStore {
  private timers = new Map<string, NodeJS.Timeout>();

  constructor(private dir: string) {}

  /** Debounced save; call flush() at the end of a run. */
  schedule(runId: string, events: RunEvent[]) {
    if (this.timers.has(runId)) return;
    this.timers.set(
      runId,
      setTimeout(() => {
        this.timers.delete(runId);
        void this.write(runId, events);
      }, 1000),
    );
  }

  async flush(runId: string, events: RunEvent[]) {
    clearTimeout(this.timers.get(runId));
    this.timers.delete(runId);
    await this.write(runId, events);
  }

  private async write(runId: string, events: RunEvent[]) {
    await fs.mkdir(this.dir, { recursive: true });
    const tmp = path.join(this.dir, `${runId}.json.tmp`);
    await fs.writeFile(tmp, JSON.stringify({ runId, events }), "utf8");
    await fs.rename(tmp, path.join(this.dir, `${runId}.json`));
  }

  async get(runId: string): Promise<RunEvent[] | null> {
    if (!ID_RE.test(runId)) return null;
    try {
      const raw = JSON.parse(await fs.readFile(path.join(this.dir, `${runId}.json`), "utf8"));
      return Array.isArray(raw.events) ? raw.events : null;
    } catch {
      return null;
    }
  }

  async list(): Promise<RunSummary[]> {
    let files: string[];
    try {
      files = (await fs.readdir(this.dir)).filter((f) => f.endsWith(".json"));
    } catch {
      return [];
    }
    const out: RunSummary[] = [];
    for (const f of files) {
      const events = await this.get(f.replace(/\.json$/, ""));
      if (!events?.length) continue;
      const start = events.find((e) => e.type === "run_started");
      if (!start || start.type !== "run_started") continue;
      const end = [...events].reverse().find((e) => e.type === "run_finished");
      const cost = events.reduce((s, e) => (e.type === "usage" ? s + e.costUsd : s), 0);
      out.push({
        runId: start.runId,
        goal: start.mode === "edit" ? `Edit ${start.project ?? "project"}: ${start.goal}` : start.goal,
        startedAt: start.ts,
        endedAt: end?.ts,
        status: end && end.type === "run_finished" ? end.status : "interrupted",
        eventCount: events.length,
        costUsd: cost,
      });
    }
    return out.sort((a, b) => b.startedAt - a.startedAt);
  }
}
