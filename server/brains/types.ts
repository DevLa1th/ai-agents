import type { AgentId, AgentStatus, BrainKind, Memory, Recipient, Sender } from "../../shared/types";
import type { MemoryWrite } from "../memory";
import type { Device, PageLook } from "../look";

/** A unit of work the orchestrator hands to one agent. */
export type Task =
  | { kind: "kickoff" }
  | { kind: "design"; attempt: number; feedback?: string }
  | { kind: "build"; feedback?: string }
  /** Edit runs: Mira records how the boss's existing site looks, without changing it. */
  | { kind: "survey" }
  /** Edit runs: Kai makes the changes the boss asked for in their existing files. */
  | { kind: "edit" }
  | { kind: "review"; attempt: number }
  | { kind: "fix"; findings: string[] }
  | { kind: "polish" }
  | { kind: "test"; attempt: number }
  | { kind: "qa_fix"; findings: string[] }
  | { kind: "visual_review"; attempt: number }
  | { kind: "visual_fix"; findings: string[] }
  | { kind: "docs"; feedback?: string }
  | { kind: "revise"; feedback: string; gate: string }
  /** Lead decides which agent should handle a comment sent to everyone. */
  | { kind: "triage"; text: string }
  | { kind: "comment"; text: string }
  | { kind: "followup"; instruction: string; from: AgentId }
  | { kind: "wrapup" };

/** What a brain emits while working. The orchestrator applies each one. */
export type AgentEvent =
  | { type: "status"; status: AgentStatus; detail?: string }
  /** `as` lets the simulated brain voice a short reply from a teammate. */
  | { type: "message"; to: Recipient; text: string; as?: AgentId }
  | { type: "write_file"; path: string; content: string }
  | { type: "memory_write"; write: MemoryWrite }
  | { type: "handoff"; to: AgentId; what: string }
  /** inputTokens is the total; the cache counts are the parts of it read from or written to the prompt cache. */
  | { type: "usage"; inputTokens: number; outputTokens: number; cacheReadTokens?: number; cacheWriteTokens?: number }
  /** Text for the approval card the orchestrator shows after this task. */
  | { type: "request_approval"; title: string; summary: string };

/** Sent back into the generator after each event (e.g. a failed write). */
export interface EventOutcome {
  ok: boolean;
  error?: string;
}

export interface TaskResult {
  summary: string;
  verdict?: "pass" | "fail";
  findings?: string[];
  routeTo?: AgentId;
  followUp?: { agent: AgentId; instruction: string };
}

export interface ChatLine {
  from: Sender;
  to: Recipient;
  text: string;
}

/** The boss's own project, in an edit run. */
export interface ExistingProject {
  name: string;
  /** Files in the boss's folder that weren't copied (images, fonts...): pages may still use them. */
  skipped: string[];
}

export interface BrainContext {
  runId: string;
  /** In an edit run, what the boss asked to change. */
  goal: string;
  /** Set in edit runs: the team changes this project instead of building a new one. */
  project?: ExistingProject;
  templateId: string;
  agent: AgentId;
  task: Task;
  getMemory(): Memory;
  readFile(path: string): Promise<string | null>;
  listFiles(): Promise<string[]>;
  recentMessages(): ChatLine[];
  /**
   * Open the site in a real headless browser: screenshots plus measurements.
   * The screenshots are also shown to the boss. Throws if no browser is installed.
   */
  lookAtPage(devices: Device[]): Promise<PageLook>;
  /** False when there is no browser at all (the online version), so lookAtPage always throws. */
  canLook: boolean;
  /** Abortable sleep; used by the simulated brain for pacing. */
  sleep(ms: number): Promise<void>;
  signal: AbortSignal;
}

export type ThinkGenerator = AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined>;

export interface Brain {
  readonly kind: BrainKind;
  readonly model: string;
  think(ctx: BrainContext): ThinkGenerator;
}
