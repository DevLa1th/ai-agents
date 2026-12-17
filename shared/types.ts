// Types shared by the server and the web UI. Everything that happens in a run
// is a RunEvent; the UI is a pure reduction over the event list, which is what
// makes recording and replaying runs possible.

export const AGENT_IDS = ["lead", "design", "code", "security", "visual", "qa", "docs"] as const;
export type AgentId = (typeof AGENT_IDS)[number];
export const WORKER_IDS = ["design", "code", "security", "visual", "qa", "docs"] as const;

/** Longest project goal the boss can send (room for a full project brief). */
export const MAX_GOAL_CHARS = 20000;

/** File types agents may read and write (the workspace sandbox enforces this too). */
export const WORKSPACE_EXTENSIONS = [".html", ".css", ".js", ".md", ".json", ".txt", ".svg"] as const;

/**
 * Limits for opening an existing project. The agents read every file into
 * their context, so the project has to stay small; the file count leaves room
 * in the workspace (100 files) for the docs and specs the team adds.
 */
export const IMPORT_LIMITS = { maxFiles: 80, maxFileBytes: 256 * 1024, maxTotalBytes: 2 * 1024 * 1024, maxSkipped: 500 } as const;

/** One file of a project the boss opened. */
export interface ImportedFile {
  path: string;
  content: string;
}

/** A project folder the boss opened, waiting for "Start edits". */
export interface StagedProject {
  name: string;
  files: number;
  bytes: number;
  /** Files in the folder the team can't read (images, fonts, other types), by path. */
  skipped: string[];
}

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
      /** "edit": the team changes a project the boss opened, instead of building a new one. */
      mode?: "edit";
      /** The opened project's folder name (edit runs). */
      project?: string;
    }
  | { type: "phase"; label: string }
  | { type: "agent_status"; agent: AgentId; status: AgentStatus; detail?: string }
  | { type: "message"; from: Sender; to: Recipient; text: string }
  /** by "user": a file of the boss's own project, copied in when an edit run starts. */
  | { type: "file_written"; path: string; content: string; by: AgentId | "user" }
  | { type: "screenshots"; by: AgentId; shots: ShotInfo[] }
  | { type: "memory_updated"; memory: Memory; by: Sender; summary: string }
  | { type: "usage"; agent: AgentId; inputTokens: number; outputTokens: number; costUsd: number }
  | { type: "handoff"; from: AgentId; to: AgentId; what: string }
  | { type: "approval_requested"; id: string; gate: GateKind; title: string; summary: string; from: AgentId }
  /** auto: approved by auto-approve, not by the boss. */
  | { type: "approval_resolved"; id: string; approved: boolean; reason?: string; auto?: boolean }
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
      /** A project folder waiting for "Start edits", if any. */
      staged: StagedProject | null;
    }
  | { kind: "event"; event: RunEvent }
  | { kind: "staged"; staged: StagedProject | null }
  | { kind: "memory"; memory: Memory }
  | { kind: "notice"; level: "info" | "error"; message: string };

/** Browser -> server. Validated by parseCommand before use. */
export type ClientCommand =
  /** edit: change the opened project (see import_project) instead of building a new one. */
  | { type: "start"; goal: string; templateId?: string; budgetUsd?: number; model?: string; autoApprove?: boolean; edit?: boolean }
  /** Open an existing project: the files wait on the server until the boss starts an edit run. */
  | { type: "import_project"; name: string; files: ImportedFile[]; skipped: string[] }
  | { type: "clear_import" }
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
