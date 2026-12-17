import type { ClientCommand, RunEvent, RunSummary, ServerMessage } from "@shared/types";
import { parseCommand } from "@shared/validate";
import { SimulatedBrain } from "../../../server/brains/simulated";
import { Hub, type RunLogSink } from "../../../server/hub";
import { NoBrowserError, type Camera } from "../../../server/look";
import { MemoryStore } from "../../../server/memory";
import type { WorkspaceFiles } from "../../../server/orchestrator";
import pricingFile from "../../../server/pricing.json";
import { store } from "../lib/format";
import { SAMPLE_RUNS } from "./samples";

// The online version's "server": the same hub, orchestrator and simulated
// agents as the real one, running in this page. Files live in memory, Team
// notes in this browser's storage, and runs are kept until the page closes.

const MODEL = "claude-haiku-5-5";
const BUDGET_USD = 1;
const MEMORY_KEY = "ao.online.memory";

const ALLOWED_EXT = new Set(["html", "css", "js", "md", "json", "txt", "svg"]);
const MAX_FILE_CHARS = 256 * 1024;
const MAX_FILES = 100;

/** The workspace, in memory. Paths are checked like the server's sandbox does. */
class MemoryWorkspace implements WorkspaceFiles {
  private files = new Map<string, string>();

  private clean(rel: string): string {
    if (typeof rel !== "string" || !rel || rel.length > 200 || !/^[\w\-./ ]+$/.test(rel)) throw new Error("Invalid path");
    const parts = rel.replace(/\\/g, "/").split("/").filter((p) => p && p !== ".");
    if (!parts.length || parts.some((p) => p.startsWith("."))) throw new Error("Hidden files and '..' are not allowed");
    const path = parts.join("/");
    if (!ALLOWED_EXT.has(path.split(".").pop()?.toLowerCase() ?? "")) throw new Error(`Only ${[...ALLOWED_EXT].map((e) => "." + e).join(", ")} files are allowed`);
    return path;
  }

  async write(rel: string, content: string) {
    const path = this.clean(rel);
    if (content.length > MAX_FILE_CHARS) throw new Error("File too large (256 KB max)");
    if (!this.files.has(path) && this.files.size >= MAX_FILES) throw new Error("Too many files in workspace");
    this.files.set(path, content);
    return path;
  }

  async read(rel: string) {
    try {
      return this.files.get(this.clean(rel)) ?? null;
    } catch {
      return null;
    }
  }

  async list() {
    return [...this.files.keys()].sort((a, b) => a.localeCompare(b, "en"));
  }

  async clear() {
    this.files.clear();
  }
}

/** No screenshots online: a web page can't start a browser. Iris checks the CSS instead. */
const camera: Camera = {
  canLook: false,
  look: async () => {
    throw new NoBrowserError("No browser in the online version", "This online version can't open a separate browser for screenshots, so I'm measuring the text colors in styles.css instead.");
  },
};

/** Runs played or finished in this page, newest first, plus the bundled examples. */
class RunLogs implements RunLogSink {
  private runs = new Map<string, RunEvent[]>();

  schedule(runId: string, events: RunEvent[]) {
    this.runs.set(runId, events);
  }

  async flush(runId: string, events: RunEvent[]) {
    this.runs.set(runId, [...events]);
  }

  list(): RunSummary[] {
    const all = [...this.runs.entries(), ...Object.entries(SAMPLE_RUNS).map(([id, s]) => [id, s.events] as const)];
    const out: RunSummary[] = [];
    for (const [runId, events] of all) {
      const start = events.find((e) => e.type === "run_started");
      if (!start || start.type !== "run_started") continue;
      const end = [...events].reverse().find((e) => e.type === "run_finished");
      out.push({
        runId,
        goal: SAMPLE_RUNS[runId] ? `Example: ${start.goal}` : start.mode === "edit" ? `Edit ${start.project ?? "project"}: ${start.goal}` : start.goal,
        startedAt: start.ts,
        endedAt: end?.ts,
        status: end && end.type === "run_finished" ? end.status : "running",
        eventCount: events.length,
        costUsd: events.reduce((s, e) => (e.type === "usage" ? s + e.costUsd : s), 0),
      });
    }
    return out.sort((a, b) => b.startedAt - a.startedAt);
  }

  get(runId: string): RunEvent[] | null {
    return this.runs.get(runId) ?? SAMPLE_RUNS[runId]?.events ?? null;
  }
}

export interface OnlineHub {
  hello(): ServerMessage;
  send(cmd: ClientCommand): void;
  subscribe(fn: (msg: ServerMessage) => void): () => void;
  runs: RunLogs;
}

let made: Promise<OnlineHub> | null = null;

/** One hub per page (React's StrictMode mounts twice; the team must not be hired twice). */
export function onlineHub(): Promise<OnlineHub> {
  made ??= create();
  return made;
}

async function create(): Promise<OnlineHub> {
  const listeners = new Set<(msg: ServerMessage) => void>();
  const broadcast = (msg: ServerMessage) => listeners.forEach((fn) => fn(msg));
  const memory = new MemoryStore({
    read: async () => store.get(MEMORY_KEY),
    write: async (text) => store.set(MEMORY_KEY, text),
  });
  await memory.load();
  const runs = new RunLogs();
  const hub = new Hub({
    brain: "simulated",
    model: MODEL,
    budgetUsd: BUDGET_USD,
    createBrain: (model) => new SimulatedBrain(model, 1),
    workspace: new MemoryWorkspace(),
    camera,
    memory,
    runLogs: runs,
    pricing: pricingFile.models,
    broadcast,
  });
  const notice = (message: string) => broadcast({ kind: "notice", level: "error", message });
  return {
    hello: () => hub.hello(),
    send(raw) {
      // The same checks the server applies to commands from the page.
      const cmd = parseCommand(JSON.parse(JSON.stringify(raw)));
      if (typeof cmd === "string") return notice(cmd);
      hub
        .handle(cmd)
        .then((err) => err && notice(err))
        .catch((e) => notice(e instanceof Error ? e.message : "Command failed"));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    runs,
  };
}
