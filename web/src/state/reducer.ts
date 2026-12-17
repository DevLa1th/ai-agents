import { AGENTS, agentName } from "@shared/agents";
import type { AgentId, AgentStatus, BrainKind, GateKind, ImportedFile, Memory, Recipient, RunEvent, RunStatus, Sender, ShotInfo } from "@shared/types";
import { AGENT_IDS } from "@shared/types";

// The whole UI is derived from the event stream through this reducer, so a
// live run and a replayed run render identically.

export interface AgentState {
  status: AgentStatus;
  detail?: string;
  paused: boolean;
  activeMs: number;
  activeSince?: number;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  lastSpokeAt?: number;
}

export interface ChatMsg {
  seq: number;
  ts: number;
  from: Sender;
  to: Recipient;
  text: string;
  kind: "chat" | "system" | "phase" | "error" | "shots";
  /** Screenshots an agent took (kind "shots"). */
  shots?: ShotInfo[];
}

export interface FileState {
  content: string;
  /** "user": the boss's own file, as opened (edit runs). */
  by: AgentId | "user";
  ts: number;
  versions: number;
}

export interface UiState {
  run: {
    runId: string;
    goal: string;
    brain: BrainKind;
    model: string;
    startedAt: number;
    endedAt?: number;
    status: RunStatus;
    pauseReason?: string;
    pauseDetail?: string;
    budgetUsd: number;
    phase: string;
    /** Edit runs: the name of the project the boss opened. */
    project?: string;
  } | null;
  agents: Record<AgentId, AgentState>;
  messages: ChatMsg[];
  files: Record<string, FileState>;
  lastFile?: string;
  memory: Memory | null;
  memoryChange?: { ts: number; by: Sender; summary: string };
  approval: { id: string; gate: GateKind; title: string; summary: string; from: AgentId; ts: number } | null;
  handoffs: Partial<Record<AgentId, { to: AgentId; what: string; ts: number }>>;
  totals: { tokensIn: number; tokensOut: number; cost: number };
}

const ACTIVE: AgentStatus[] = ["thinking", "working", "talking"];

function freshAgents(): Record<AgentId, AgentState> {
  return Object.fromEntries(
    AGENT_IDS.map((id) => [id, { status: "idle", paused: false, activeMs: 0, tokensIn: 0, tokensOut: 0, cost: 0 } satisfies AgentState]),
  ) as Record<AgentId, AgentState>;
}

export function initialState(memory: Memory | null = null): UiState {
  return { run: null, agents: freshAgents(), messages: [], files: {}, memory, approval: null, handoffs: {}, totals: { tokensIn: 0, tokensOut: 0, cost: 0 } };
}

export type Action =
  | { type: "reset"; memory: Memory | null }
  | { type: "events"; events: RunEvent[] }
  | { type: "memory"; memory: Memory }
  /** The boss opened a project folder: show its files (as theirs) until the edit run starts. No files: closed it again. */
  | { type: "opened"; files: ImportedFile[] };

export function reducer(state: UiState, action: Action): UiState {
  switch (action.type) {
    case "reset":
      return initialState(action.memory);
    case "memory":
      return { ...state, memory: action.memory };
    case "opened": {
      const ts = Date.now();
      const files = Object.fromEntries(action.files.map((f) => [f.path, { content: f.content, by: "user" as const, ts, versions: 1 }]));
      return { ...initialState(state.memory), files, lastFile: action.files.length ? "index.html" : initialState(state.memory).lastFile };
    }
    case "events": {
      let s = state;
      for (const e of action.events) s = applyEvent(s, e);
      return s;
    }
  }
}

function sys(s: UiState, e: RunEvent, text: string, kind: ChatMsg["kind"] = "system"): ChatMsg[] {
  const msgs = [...s.messages, { seq: e.seq, ts: e.ts, from: "system" as const, to: "all" as const, text, kind }];
  return msgs.length > 600 ? msgs.slice(-600) : msgs;
}

function closeActive(a: AgentState, ts: number): AgentState {
  return a.activeSince ? { ...a, activeMs: a.activeMs + (ts - a.activeSince), activeSince: undefined } : a;
}

export function applyEvent(s: UiState, e: RunEvent): UiState {
  switch (e.type) {
    case "run_started":
      return {
        ...initialState(e.memory),
        run: { runId: e.runId, goal: e.goal, brain: e.brain, model: e.model, startedAt: e.ts, status: "running", budgetUsd: e.budgetUsd, phase: "Starting", project: e.mode === "edit" ? (e.project ?? "project") : undefined },
      };
    case "phase":
      return { ...s, run: s.run && { ...s.run, phase: e.label }, messages: sys(s, e, e.label, "phase") };
    case "agent_status": {
      const prev = s.agents[e.agent];
      let a: AgentState = { ...prev, status: e.status, detail: e.detail };
      const nowActive = ACTIVE.includes(e.status);
      if (nowActive && !prev.activeSince) a.activeSince = e.ts;
      if (!nowActive) a = closeActive(a, e.ts);
      return { ...s, agents: { ...s.agents, [e.agent]: a } };
    }
    case "message": {
      const msgs = [...s.messages, { seq: e.seq, ts: e.ts, from: e.from, to: e.to, text: e.text, kind: "chat" as const }];
      const agents =
        e.from in s.agents ? { ...s.agents, [e.from]: { ...s.agents[e.from as AgentId], lastSpokeAt: e.ts } } : s.agents;
      return { ...s, agents, messages: msgs.length > 600 ? msgs.slice(-600) : msgs };
    }
    case "file_written": {
      const prev = s.files[e.path];
      return { ...s, files: { ...s.files, [e.path]: { content: e.content, by: e.by, ts: e.ts, versions: (prev?.versions ?? 0) + 1 } }, lastFile: e.path };
    }
    case "screenshots": {
      const msgs = [...s.messages, { seq: e.seq, ts: e.ts, from: e.by, to: "all" as const, text: `${agentName(e.by)} opened the page in a browser`, kind: "shots" as const, shots: e.shots }];
      return { ...s, messages: msgs.length > 600 ? msgs.slice(-600) : msgs };
    }
    case "memory_updated":
      return { ...s, memory: e.memory, memoryChange: { ts: e.ts, by: e.by, summary: e.summary } };
    case "usage": {
      const a = s.agents[e.agent];
      return {
        ...s,
        agents: { ...s.agents, [e.agent]: { ...a, tokensIn: a.tokensIn + e.inputTokens, tokensOut: a.tokensOut + e.outputTokens, cost: a.cost + e.costUsd } },
        totals: { tokensIn: s.totals.tokensIn + e.inputTokens, tokensOut: s.totals.tokensOut + e.outputTokens, cost: s.totals.cost + e.costUsd },
      };
    }
    case "handoff":
      return {
        ...s,
        handoffs: { ...s.handoffs, [e.from]: { to: e.to, what: e.what, ts: e.ts } },
        messages: sys(s, e, `${agentName(e.from)} handed ${e.what} to ${agentName(e.to)}`),
      };
    case "approval_requested":
      return {
        ...s,
        approval: { id: e.id, gate: e.gate, title: e.title, summary: e.summary, from: e.from, ts: e.ts },
        messages: sys(s, e, `${AGENTS[e.from].name} is waiting for you: ${e.title}`),
      };
    case "approval_resolved":
      return {
        ...s,
        approval: s.approval?.id === e.id ? null : s.approval,
        messages: sys(
          s,
          e,
          e.auto ? `Auto-approved${s.approval?.id === e.id ? `: ${s.approval.title}` : "."}` : e.approved ? "You approved." : `You rejected${e.reason ? `: "${e.reason}"` : "."}`,
        ),
      };
    case "run_paused":
      return {
        ...s,
        run: s.run && { ...s.run, status: "paused", pauseReason: e.reason, pauseDetail: e.detail },
        messages: sys(s, e, e.reason === "budget" ? `Budget reached. ${e.detail ?? ""}` : e.reason === "error" ? `Paused after an error. ${e.detail ?? ""}` : "Run paused.", e.reason === "user" ? "system" : "error"),
      };
    case "run_resumed":
      return { ...s, run: s.run && { ...s.run, status: "running", pauseReason: undefined, pauseDetail: undefined }, messages: sys(s, e, "Run resumed.") };
    case "agent_paused":
      return {
        ...s,
        agents: { ...s.agents, [e.agent]: { ...s.agents[e.agent], paused: e.paused } },
        messages: sys(s, e, `${agentName(e.agent)} ${e.paused ? "paused" : "resumed"}.`),
      };
    case "budget_changed":
      return { ...s, run: s.run && { ...s.run, budgetUsd: e.budgetUsd }, messages: sys(s, e, `Budget set to $${e.budgetUsd.toFixed(2)}.`) };
    case "error":
      return { ...s, messages: sys(s, e, e.message, "error") };
    case "run_finished": {
      const agents = { ...s.agents };
      for (const id of AGENT_IDS) agents[id] = closeActive(agents[id], e.ts);
      return {
        ...s,
        agents,
        approval: null,
        run: s.run && { ...s.run, status: e.status, endedAt: e.ts, phase: e.status === "completed" ? "Shipped" : s.run.phase },
        messages: sys(s, e, e.status === "completed" ? (s.run?.project ? "Run complete. Changes shipped." : "Run complete. Project shipped.") : e.status === "stopped" ? "Run stopped." : `Run failed: ${e.summary ?? ""}`, e.status === "failed" ? "error" : "phase"),
      };
    }
  }
}

export function activeMs(a: AgentState, now: number): number {
  return a.activeMs + (a.activeSince ? Math.max(0, now - a.activeSince) : 0);
}
