// Types shared by the server and the web UI. Everything that happens in a run
// is a RunEvent; the UI is a pure reduction over the event list, which is what
// makes recording and replaying runs possible.

export const AGENT_IDS = ["lead", "design", "code", "security", "visual", "qa", "docs"] as const;
export type AgentId = (typeof AGENT_IDS)[number];
export const WORKER_IDS = ["design", "code", "security", "visual", "qa", "docs"] as const;

export type AgentStatus = "idle" | "thinking" | "working" | "talking" | "waiting" | "blocked" | "done";
export type Sender = AgentId | "user" | "system";
export type Recipient = AgentId | "all" | "user";
export type BrainKind = "simulated" | "claude";
export type GateKind = "design" | "code_ready" | "final";
export type RunStatus = "running" | "paused" | "completed" | "stopped" | "failed";

export interface Palette {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
}

/** One screenshot an agent took of the site (the image is served from /api/shots). */
export interface ShotInfo {
  src: string;
  device: "desktop" | "phone";
  /** 1-based screen number, counted from the top of the page. */
  index: number;
  total: number;
  width: number;
  height: number;
}

export interface Note {
  by: Sender;
  text: string;
  ts: number;
}

/** The team's shared memory, persisted to data/project-memory.json. */
export interface Memory {
  project: { name: string; goal: string };
  brand: {
    palette: Palette;
    font: string;
    tone: string;
    radius: number;
    headingScale: number;
  };
  stack: string[];
  decisions: Note[];
  lessons: Note[];
  preferences: Note[];
}

export type RunEventBody =
  | {
      type: "run_started";
      runId: string;
      goal: string;
      templateId: string;
      brain: BrainKind;
      model: string;
      budgetUsd: number;
      memory: Memory;
    }
  | { type: "phase"; label: string }
  | { type: "agent_status"; agent: AgentId; status: AgentStatus; detail?: string }
  | { type: "message"; from: Sender; to: Recipient; text: string }
  | { type: "file_written"; path: string; content: string; by: AgentId }
  | { type: "screenshots"; by: AgentId; shots: ShotInfo[] }
  | { type: "memory_updated"; memory: Memory; by: Sender; summary: string }
  | { type: "usage"; agent: AgentId; inputTokens: number; outputTokens: number; costUsd: number }
  | { type: "handoff"; from: AgentId; to: AgentId; what: string }
  | { type: "approval_requested"; id: string; gate: GateKind; title: string; summary: string; from: AgentId }
  | { type: "approval_resolved"; id: string; approved: boolean; reason?: string }
  | { type: "run_paused"; reason: "user" | "budget" | "error"; detail?: string }
  | { type: "run_resumed" }
  | { type: "agent_paused"; agent: AgentId; paused: boolean }
  | { type: "budget_changed"; budgetUsd: number }
  | { type: "error"; message: string; agent?: AgentId }
  | { type: "run_finished"; status: "completed" | "stopped" | "failed"; summary?: string };

export type RunEvent = RunEventBody & { seq: number; ts: number };

export interface TemplateInfo {
  id: string;
  label: string;
  goal: string;
}

/** A model the boss can pick for a run, with its price in US dollars per million tokens. */
export interface ModelOption {
  id: string;
  label: string;
  inputUsd: number;
  outputUsd: number;
}

export interface RunSummary {
  runId: string;
  goal: string;
  startedAt: number;
  endedAt?: number;
  status: string;
  eventCount: number;
  costUsd: number;
}

/** Server -> browser. */
export type ServerMessage =
  | {
      kind: "hello";
      brain: BrainKind;
      /** The default model (CLAUDE_MODEL). */
      model: string;
      models: ModelOption[];
      templates: TemplateInfo[];
      defaultBudgetUsd: number;
      memory: Memory;
      events: RunEvent[];
    }
  | { kind: "event"; event: RunEvent }
  | { kind: "memory"; memory: Memory }
  | { kind: "notice"; level: "info" | "error"; message: string };

/** Browser -> server. Validated by parseCommand before use. */
export type ClientCommand =
  | { type: "start"; goal: string; templateId?: string; budgetUsd?: number; model?: string }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "pause_agent"; agent: AgentId }
  | { type: "resume_agent"; agent: AgentId }
  | { type: "approve"; id: string; comment?: string }
  | { type: "reject"; id: string; reason?: string }
  | { type: "comment"; to: AgentId | "all"; text: string }
  | { type: "stop" }
  | { type: "set_budget"; budgetUsd: number }
  | { type: "update_memory"; memory: Memory }
  | { type: "reset_memory" };
