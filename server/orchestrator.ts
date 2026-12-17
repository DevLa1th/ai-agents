import { AGENTS } from "../shared/agents";
import type { AgentId, AgentStatus, GateKind, ImportedFile, RunEvent, RunEventBody, RunStatus } from "../shared/types";
import type { AgentEvent, Brain, BrainContext, ChatLine, EventOutcome, Task, TaskResult } from "./brains/types";
import { costUsd, type ModelPrice } from "./cost";
import type { MemoryStore } from "./memory";
import type { Camera, Device, PageLook } from "./look";

class StopError extends Error {
  constructor() {
    super("Run stopped");
  }
}

interface Decision {
  approved: boolean;
  reason?: string;
  comment?: string;
}

/** The files agents work on: a sandboxed folder on the server (see sandbox.ts), memory online. */
export interface WorkspaceFiles {
  write(rel: string, content: string): Promise<string>;
  read(rel: string): Promise<string | null>;
  list(): Promise<string[]>;
  clear(): Promise<void>;
}

export interface OrchestratorOptions {
  runId: string;
  goal: string;
  templateId: string;
  brain: Brain;
  workspace: WorkspaceFiles;
  camera: Camera;
  memory: MemoryStore;
  pricing: Record<string, ModelPrice>;
  budgetUsd: number;
  /** Approve every gate automatically, so the team works start to finish without waiting. */
  autoApprove?: boolean;
  /** An edit run: the boss's own project, copied into the workspace when the run starts. */
  edit?: { name: string; files: ImportedFile[]; skipped: string[] };
  onEvent: (e: RunEvent) => void;
}

const MAX_GATE_ROUNDS = 3;
const MAX_SECURITY_ROUNDS = 3;
const MAX_QA_ROUNDS = 3;
// Each look sends the model a handful of screenshots, so keep the loop short.
const MAX_VISUAL_ROUNDS = 2;

/**
 * Runs one project: a fixed pipeline of tasks, each handed to the brain for one
 * agent. Everything observable is emitted as a RunEvent.
 */
export class Orchestrator {
  readonly events: RunEvent[] = [];
  status: RunStatus = "running";
  private seq = 0;
  private paused = false;
  private pausedAgents = new Set<AgentId>();
  private stopped = false;
  private abort = new AbortController();
  private waiters: Array<() => void> = [];
  private comments: Array<{ to: AgentId | "all"; text: string }> = [];
  private pendingGate: { id: string; decision?: Decision } | null = null;
  private approvalText: { title: string; summary: string } | null = null;
  private spent = 0;
  private budgetUsd: number;
  private statuses = new Map<AgentId, AgentStatus>();

  constructor(private o: OrchestratorOptions) {
    this.budgetUsd = o.budgetUsd;
  }

  get runId() {
    return this.o.runId;
  }

  get isActive() {
    return this.status === "running" || this.status === "paused";
  }

  // ---------------- event plumbing ----------------

  private emit(body: RunEventBody) {
    const e = { ...body, seq: ++this.seq, ts: Date.now() } as RunEvent;
    this.events.push(e);
    this.o.onEvent(e);
  }

  private setStatus(agent: AgentId, status: AgentStatus, detail?: string) {
    if (this.statuses.get(agent) === status && !detail) return;
    this.statuses.set(agent, status);
    this.emit({ type: "agent_status", agent, status, detail });
  }

  /** Wake everything waiting on a state change (pause, approval, comment, stop). */
  private notify() {
    const w = this.waiters;
    this.waiters = [];
    w.forEach((fn) => fn());
  }

  private waitForChange(): Promise<void> {
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  private checkStopped() {
    if (this.stopped) throw new StopError();
  }

  /** Blocks while the run (or this agent) is paused. */
  private async gate(agent?: AgentId) {
    for (;;) {
      this.checkStopped();
      if (!this.paused && !(agent && this.pausedAgents.has(agent))) return;
      await this.waitForChange();
    }
  }

  private sleep = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      if (this.stopped) return reject(new StopError());
      const t = setTimeout(() => {
        this.abort.signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(t);
        reject(new StopError());
      };
      this.abort.signal.addEventListener("abort", onAbort, { once: true });
    });

  private recentMessages(): ChatLine[] {
    const out: ChatLine[] = [];
    for (let i = this.events.length - 1; i >= 0 && out.length < 24; i--) {
      const e = this.events[i];
      if (e.type === "message") out.unshift({ from: e.from, to: e.to, text: e.text });
    }
    return out;
  }

  // ---------------- user commands ----------------

  pause(): string | void {
    if (!this.isActive || this.paused) return;
    this.paused = true;
    this.status = "paused";
    this.emit({ type: "run_paused", reason: "user" });
  }

  resume(): string | void {
    if (!this.isActive || !this.paused) return;
    if (this.spent >= this.budgetUsd) return `Budget of ${usd(this.budgetUsd)} reached. Raise the budget before resuming.`;
    this.paused = false;
    this.status = "running";
    this.emit({ type: "run_resumed" });
    this.notify();
  }

  pauseAgent(agent: AgentId) {
    if (!this.isActive || this.pausedAgents.has(agent)) return;
    this.pausedAgents.add(agent);
    this.emit({ type: "agent_paused", agent, paused: true });
  }

  resumeAgent(agent: AgentId) {
    if (!this.pausedAgents.delete(agent)) return;
    this.emit({ type: "agent_paused", agent, paused: false });
    this.notify();
  }

  decide(id: string, decision: Decision): string | void {
    if (!this.pendingGate || this.pendingGate.id !== id) return "That approval is no longer pending.";
    if (this.pendingGate.decision) return;
    this.pendingGate.decision = decision;
    this.notify();
  }

  comment(to: AgentId | "all", text: string): string | void {
    if (!this.isActive) return "No run in progress. Start a run first.";
    this.emit({ type: "message", from: "user", to, text });
    this.comments.push({ to, text });
    this.notify();
  }

  setBudget(budgetUsd: number) {
    this.budgetUsd = budgetUsd;
    this.emit({ type: "budget_changed", budgetUsd });
  }

  stop() {
    if (!this.isActive) return;
    this.stopped = true;
    this.abort.abort();
    this.notify();
  }

  /** Emit a memory change made by the user through the UI. */
  memoryEditedByUser(summary: string) {
    if (this.isActive) this.emit({ type: "memory_updated", memory: this.o.memory.get(), by: "user", summary });
  }

  // ---------------- the pipeline ----------------

  async run() {
    const { brain, edit } = this.o;
    try {
      // A new goal starts with clean project notes, and so does a project the
      // boss opened (lessons and preferences stay).
      if (edit) await this.o.memory.openProject(edit.name, this.o.goal);
      else await this.o.memory.startProject(this.o.goal);
    } catch {
      // Couldn't save the notes file: carry on with what's in memory.
    }
    this.emit({
      type: "run_started",
      runId: this.o.runId,
      goal: this.o.goal,
      templateId: this.o.templateId,
      brain: brain.kind,
      model: brain.model,
      budgetUsd: this.budgetUsd,
      memory: this.o.memory.get(),
      ...(edit ? { mode: "edit" as const, project: edit.name } : {}),
    });
    for (const id of Object.keys(AGENTS) as AgentId[]) this.setStatus(id, "idle");

    try {
      await this.o.workspace.clear();
      if (edit) {
        await this.copyProject(edit.files);
        await this.editPipeline();
      } else {
        await this.buildPipeline();
      }
      this.phase("Shipped");
      await this.runTask("lead", { kind: "wrapup" });
      for (const id of Object.keys(AGENTS) as AgentId[]) this.setStatus(id, "done");
      this.finish("completed", edit ? "Changes shipped" : "Project shipped");
    } catch (err) {
      if (err instanceof StopError) {
        for (const id of Object.keys(AGENTS) as AgentId[]) this.setStatus(id, "idle");
        this.finish("stopped", "Stopped by the boss");
      } else {
        const message = err instanceof Error ? err.message : String(err);
        this.emit({ type: "error", message });
        this.finish("failed", message);
      }
    }
  }

  /** A new project: design (with a mockup the boss approves), build, reviews, docs. */
  private async buildPipeline() {
    this.phase("Kickoff");
    await this.runTask("lead", { kind: "kickoff" });
    await this.processComments();

    this.phase("Design");
    let feedback: string | undefined;
    for (let round = 1; ; round++) {
      await this.runTask("design", { kind: "design", attempt: round, feedback });
      const d = await this.approval("design", "design");
      if (d.approved || round >= MAX_GATE_ROUNDS) break;
      feedback = d.reason ?? "Try a different direction.";
    }

    this.phase("Build");
    await this.runTask("code", { kind: "build" });
    await this.codeGate();
    await this.securityLoop();

    this.phase("Polish");
    await this.runTask("code", { kind: "polish" });
    await this.processComments();

    await this.visualLoop();
    await this.qaLoop();
    await this.docsAndSignoff();
  }

  /**
   * The boss's own project: no mockup, no redesign and no polish pass, since
   * each of those rewrites or restyles the site. Mira records how it looks,
   * Kai makes only the requested changes, and the same reviews check them.
   */
  private async editPipeline() {
    this.phase("Kickoff");
    await this.runTask("lead", { kind: "kickoff" });
    await this.processComments();

    this.phase("Design survey");
    await this.runTask("design", { kind: "survey" });
    await this.processComments();

    this.phase("Changes");
    await this.runTask("code", { kind: "edit" });
    await this.codeGate();
    await this.securityLoop();
    await this.visualLoop();
    await this.qaLoop();
    await this.docsAndSignoff();
  }

  /** Copy the boss's files into the workspace; they show up as written by the boss. */
  private async copyProject(files: ImportedFile[]) {
    this.phase("Opening the project");
    for (const f of files) {
      this.checkStopped();
      try {
        const path = await this.o.workspace.write(f.path, f.content);
        this.emit({ type: "file_written", path, content: f.content, by: "user" });
      } catch (err) {
        this.emit({ type: "error", message: `Couldn't copy ${f.path}: ${err instanceof Error ? err.message : String(err)}` });
      }
    }
  }

  private async codeGate() {
    for (let round = 1; ; round++) {
      const d = await this.approval("code_ready", "code");
      if (d.approved || round >= MAX_GATE_ROUNDS) break;
      await this.runTask("code", { kind: "revise", feedback: d.reason ?? "Please take another pass.", gate: "code_ready" });
    }
  }

  private async securityLoop() {
    this.phase("Security review");
    for (let round = 1; ; round++) {
      const res = await this.runTask("security", { kind: "review", attempt: round });
      if (res.verdict !== "fail" || round >= MAX_SECURITY_ROUNDS) break;
      this.setStatus("code", "blocked", `blocked by ${AGENTS.security.name}`);
      this.phase("Security fixes");
      await this.runTask("code", { kind: "fix", findings: res.findings ?? [] });
      this.setStatus("security", "idle");
      this.phase("Security review");
    }
    await this.processComments();
  }

  private async visualLoop() {
    this.phase("Visual review");
    for (let round = 1; ; round++) {
      const res = await this.runTask("visual", { kind: "visual_review", attempt: round });
      if (res.verdict !== "fail" || round >= MAX_VISUAL_ROUNDS) break;
      this.setStatus("code", "blocked", `fixes from ${AGENTS.visual.name}`);
      this.phase("Visual fixes");
      await this.runTask("code", { kind: "visual_fix", findings: res.findings ?? [] });
      this.setStatus("visual", "idle");
      this.phase("Visual review");
    }
    await this.processComments();
  }

  private async qaLoop() {
    this.phase("QA testing");
    for (let round = 1; ; round++) {
      const res = await this.runTask("qa", { kind: "test", attempt: round });
      if (res.verdict !== "fail" || round >= MAX_QA_ROUNDS) break;
      this.setStatus("code", "blocked", `bugs from ${AGENTS.qa.name}`);
      this.phase("QA fixes");
      await this.runTask("code", { kind: "qa_fix", findings: res.findings ?? [] });
      this.setStatus("qa", "idle");
      this.phase("QA testing");
    }
    await this.processComments();
  }

  private async docsAndSignoff() {
    this.phase("Docs");
    await this.runTask("docs", { kind: "docs" });
    for (let round = 1; ; round++) {
      const d = await this.approval("final", "docs");
      if (d.approved || round >= MAX_GATE_ROUNDS) break;
      const reason = d.reason ?? "Please take another pass.";
      this.phase("Revisions");
      await this.runTask("code", { kind: "revise", feedback: reason, gate: "final" });
      await this.runTask("docs", { kind: "docs", feedback: reason });
    }
  }

  private finish(status: "completed" | "stopped" | "failed", summary: string) {
    this.status = status;
    this.pendingGate = null;
    this.emit({ type: "run_finished", status, summary });
    this.notify();
  }

  private phase(label: string) {
    this.emit({ type: "phase", label });
  }

  /** Show an approval card and wait. Boss comments are handled while waiting. */
  private async approval(gate: GateKind, from: AgentId): Promise<Decision> {
    const text = this.approvalText ?? { title: defaultGateTitle(gate, !!this.o.edit), summary: "" };
    this.approvalText = null;
    const id = `ap_${this.seq + 1}`;
    this.pendingGate = { id };
    this.emit({ type: "approval_requested", id, gate, title: text.title, summary: text.summary, from });
    if (this.o.autoApprove) {
      this.pendingGate = null;
      this.emit({ type: "approval_resolved", id, approved: true, auto: true });
      this.setStatus(from, "idle");
      // Comments sent while the agent was working are still handled.
      await this.processComments();
      return { approved: true };
    }
    this.setStatus(from, "waiting", "waiting for the boss");
    let decision: Decision | undefined;
    for (;;) {
      this.checkStopped();
      decision = this.pendingGate?.decision;
      if (decision) break;
      if (this.comments.length && !this.paused) {
        await this.processComments();
        this.setStatus(from, "waiting", "waiting for the boss");
        continue;
      }
      await this.waitForChange();
    }
    this.pendingGate = null;
    this.emit({ type: "approval_resolved", id, approved: decision.approved, reason: decision.reason });
    this.setStatus(from, "idle");
    if (decision.approved && decision.comment) {
      this.emit({ type: "message", from: "user", to: from, text: decision.comment });
      this.comments.push({ to: from, text: decision.comment });
      await this.processComments();
    }
    return decision;
  }

  /** Route queued boss comments to the right agent and let them act. */
  private async processComments() {
    while (this.comments.length) {
      await this.gate();
      const c = this.comments.shift()!;
      let target: AgentId = c.to === "all" ? "lead" : c.to;
      if (c.to === "all") {
        const res = await this.runTask("lead", { kind: "triage", text: c.text });
        if (!res.routeTo || res.routeTo === "lead") continue;
        target = res.routeTo;
      }
      const res = await this.runTask(target, { kind: "comment", text: c.text });
      if (res.followUp) {
        await this.runTask(res.followUp.agent, { kind: "followup", instruction: res.followUp.instruction, from: target });
      }
    }
  }

  /**
   * Run one task to completion. On an unexpected error the task is retried
   * once, then the run pauses so the boss can resume (which retries again).
   */
  private async runTask(agent: AgentId, task: Task): Promise<TaskResult> {
    for (let attempt = 1; ; attempt++) {
      await this.gate(agent);
      try {
        return await this.runTaskOnce(agent, task);
      } catch (err) {
        if (err instanceof StopError || this.stopped) throw new StopError();
        const message = err instanceof Error ? err.message : String(err);
        this.emit({ type: "error", agent, message: `${AGENTS[agent].name} hit a problem: ${message}` });
        this.setStatus(agent, "blocked", "error");
        if (attempt === 1) {
          await this.sleep(1500);
          continue;
        }
        this.paused = true;
        this.status = "paused";
        this.emit({ type: "run_paused", reason: "error", detail: `${AGENTS[agent].name} failed twice. Resume to retry.` });
      }
    }
  }

  private async runTaskOnce(agent: AgentId, task: Task): Promise<TaskResult> {
    const ctx: BrainContext = {
      runId: this.o.runId,
      goal: this.o.goal,
      project: this.o.edit && { name: this.o.edit.name, skipped: this.o.edit.skipped },
      templateId: this.o.templateId,
      agent,
      task,
      getMemory: () => this.o.memory.get(),
      readFile: (p) => this.o.workspace.read(p).catch(() => null),
      listFiles: () => this.o.workspace.list(),
      recentMessages: () => this.recentMessages(),
      lookAtPage: (devices) => this.lookAtPage(agent, devices),
      canLook: this.o.camera.canLook !== false,
      sleep: this.sleep,
      signal: this.abort.signal,
    };
    this.setStatus(agent, "thinking");
    const gen = this.o.brain.think(ctx);
    let outcome: EventOutcome | undefined;
    try {
      for (;;) {
        await this.gate(agent);
        const r = await gen.next(outcome);
        if (r.done) {
          if (this.statuses.get(agent) !== "blocked") this.setStatus(agent, "idle");
          return r.value;
        }
        await this.gate(agent);
        outcome = await this.apply(agent, r.value);
      }
    } finally {
      // Make sure an abandoned generator releases its resources.
      void gen.return({ summary: "closed" }).catch(() => {});
    }
  }

  /** Screenshot the site for an agent, and show the boss what they saw. */
  private async lookAtPage(agent: AgentId, devices: Device[]): Promise<PageLook> {
    this.setStatus(agent, "working", `opening the page on ${devices.join(" and ")}`);
    const look = await this.o.camera.look(this.o.runId, devices, { signal: this.abort.signal, standIns: this.o.edit?.skipped });
    this.checkStopped();
    this.emit({ type: "screenshots", by: agent, shots: look.shots.map(({ jpeg: _, ...info }) => info) });
    return look;
  }

  private async apply(agent: AgentId, ev: AgentEvent): Promise<EventOutcome> {
    switch (ev.type) {
      case "status":
        this.setStatus(agent, ev.status, ev.detail);
        return { ok: true };
      case "message": {
        const speaker = ev.as ?? agent;
        const before = this.statuses.get(speaker) ?? "idle";
        this.setStatus(speaker, "talking");
        this.emit({ type: "message", from: speaker, to: ev.to, text: ev.text.slice(0, 4000) });
        // A teammate chiming in goes back to what they were doing.
        if (speaker !== agent) this.setStatus(speaker, before);
        return { ok: true };
      }
      case "write_file":
        try {
          const path = await this.o.workspace.write(ev.path, ev.content);
          this.setStatus(agent, "working", `wrote ${path}`);
          this.emit({ type: "file_written", path, content: ev.content, by: agent });
          return { ok: true };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          this.emit({ type: "error", agent, message: `Write to "${ev.path}" refused: ${message}` });
          return { ok: false, error: message };
        }
      case "memory_write":
        try {
          const summary = await this.o.memory.apply(ev.write, agent);
          this.emit({ type: "memory_updated", memory: this.o.memory.get(), by: agent, summary });
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : String(err) };
        }
      case "handoff":
        this.emit({ type: "handoff", from: agent, to: ev.to, what: ev.what });
        return { ok: true };
      case "usage": {
        const cost = costUsd(this.o.pricing, this.o.brain.model, ev.inputTokens, ev.outputTokens, ev.cacheReadTokens, ev.cacheWriteTokens);
        this.spent += cost;
        this.emit({ type: "usage", agent, inputTokens: ev.inputTokens, outputTokens: ev.outputTokens, costUsd: cost });
        if (this.spent >= this.budgetUsd && !this.paused) {
          this.paused = true;
          this.status = "paused";
          this.emit({ type: "run_paused", reason: "budget", detail: `Spent ${usd(this.spent)} of ${usd(this.budgetUsd)}. Raise the budget to continue.` });
        }
        return { ok: true };
      }
      case "request_approval":
        this.approvalText = { title: ev.title.slice(0, 200), summary: ev.summary.slice(0, 2000) };
        return { ok: true };
    }
  }
}

const usd = (n: number) => `$${n < 0.01 ? n.toFixed(4) : n.toFixed(2)}`;

function defaultGateTitle(gate: GateKind, edit: boolean): string {
  if (gate === "design") return "Approve the design direction?";
  if (gate === "code_ready") return edit ? "Send the changes to security review?" : "Send the build to security review?";
  return "Final sign-off: ship it?";
}
