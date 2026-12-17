import { TEMPLATES } from "../shared/templates";
import { utf8Bytes } from "../shared/validate";
import type { BrainKind, ClientCommand, ImportedFile, ModelOption, RunEvent, ServerMessage, StagedProject } from "../shared/types";
import type { Brain } from "./brains/types";
import type { ModelPrice } from "./cost";
import type { Camera } from "./look";
import type { MemoryStore } from "./memory";
import { Orchestrator, type WorkspaceFiles } from "./orchestrator";

// The app's front desk: says hello to a new viewer and carries out their
// commands. No Node APIs, so the same hub runs behind the WebSocket server
// (server/index.ts) and inside the web page in the online version.

/** Saves each run so it can be replayed. */
export interface RunLogSink {
  /** Debounced save while a run is going. */
  schedule(runId: string, events: RunEvent[]): void;
  /** Save now (the run has finished). */
  flush(runId: string, events: RunEvent[]): Promise<void>;
}

export interface HubOptions {
  brain: BrainKind;
  /** The default model; the boss can pick any model in `pricing` for a run. */
  model: string;
  budgetUsd: number;
  createBrain: (model: string) => Brain;
  workspace: WorkspaceFiles;
  camera: Camera;
  memory: MemoryStore;
  runLogs: RunLogSink;
  pricing: Record<string, ModelPrice>;
  /** Sends a message to every connected viewer. */
  broadcast: (msg: ServerMessage) => void;
}

export function inferTemplate(goal: string, templateId?: string): string {
  const t = TEMPLATES.find((x) => x.id === templateId);
  if (t && t.goal === goal) return t.id;
  const g = goal.toLowerCase();
  if (/coffee|caf[eé]|espresso/.test(g)) return "coffee";
  if (/to-?do|task list|checklist/.test(g)) return "todo";
  if (/portfolio/.test(g)) return "portfolio";
  return "custom";
}

export class Hub {
  private current: Orchestrator | null = null;
  /**
   * A project folder the boss opened, held here until they start an edit run.
   * Not written to the workspace yet: starting a run clears the workspace.
   */
  private staged: { name: string; files: ImportedFile[]; skipped: string[] } | null = null;

  constructor(private o: HubOptions) {}

  /** Every priced model, plus the default one even if pricing.json doesn't list it. */
  private models(): ModelOption[] {
    const list = Object.entries(this.o.pricing).map(([id, p]) => ({ id, label: p.label ?? id, inputUsd: p.input, outputUsd: p.output }));
    if (!this.o.pricing[this.o.model]) list.unshift({ id: this.o.model, label: this.o.model, inputUsd: 0, outputUsd: 0 });
    return list;
  }

  private stagedInfo(): StagedProject | null {
    const s = this.staged;
    return s && { name: s.name, files: s.files.length, bytes: s.files.reduce((n, f) => n + utf8Bytes(f.content), 0), skipped: s.skipped };
  }

  /** The first message a viewer gets: settings, Team notes and the run so far. */
  hello(): ServerMessage {
    return {
      kind: "hello",
      brain: this.o.brain,
      model: this.o.model,
      models: this.models(),
      templates: TEMPLATES,
      defaultBudgetUsd: this.o.budgetUsd,
      memory: this.o.memory.get(),
      // A project waiting to be edited replaces the last run on screen.
      events: this.staged && !this.current?.isActive ? [] : (this.current?.events ?? []),
      staged: this.stagedInfo(),
    };
  }

  /** Carries out a command. Returns an error message for the viewer, if any. */
  async handle(cmd: ClientCommand): Promise<string | void> {
    const { memory, broadcast } = this.o;
    const run = this.current?.isActive ? this.current : null;
    switch (cmd.type) {
      case "start": {
        if (run) return "A run is already in progress. Stop it first.";
        const model = cmd.model ?? this.o.model;
        if (!this.models().some((m) => m.id === model)) return `Unknown model "${model}". Pick one from the list.`;
        const edit = cmd.edit ? this.staged : null;
        if (cmd.edit && !edit) return "There's no project to edit. Open a project folder first.";
        const brain = this.o.createBrain(model);
        const runId = `run_${new Date().toISOString().replace(/[:.]/g, "-")}`;
        const orch = new Orchestrator({
          runId,
          goal: cmd.goal,
          templateId: edit ? "edit" : inferTemplate(cmd.goal, cmd.templateId),
          brain,
          workspace: this.o.workspace,
          camera: this.o.camera,
          memory,
          pricing: this.o.pricing,
          budgetUsd: cmd.budgetUsd ?? this.o.budgetUsd,
          autoApprove: cmd.autoApprove,
          edit: edit ?? undefined,
          onEvent: (e: RunEvent) => {
            broadcast({ kind: "event", event: e });
            // Told after the run has started, so the page never sees "no project, no run" in between.
            if (e.type === "run_started" && edit) broadcast({ kind: "staged", staged: null });
            if (e.type === "run_finished") void this.o.runLogs.flush(runId, orch.events);
            else this.o.runLogs.schedule(runId, orch.events);
          },
        });
        this.current = orch;
        // The run takes the files; editing again means opening the folder again.
        if (edit) this.staged = null;
        void orch.run();
        return;
      }
      case "import_project":
        if (run) return "Can't open a project during a run. Stop the run first.";
        this.staged = { name: cmd.name, files: cmd.files, skipped: cmd.skipped };
        broadcast({ kind: "staged", staged: this.stagedInfo() });
        return;
      case "clear_import":
        this.staged = null;
        broadcast({ kind: "staged", staged: null });
        return;
      case "update_memory":
        await memory.set(cmd.memory);
        run?.memoryEditedByUser("Boss edited Team notes");
        broadcast({ kind: "memory", memory: memory.get() });
        return;
      case "reset_memory":
        if (run) return "Can't reset memory during a run.";
        await memory.reset();
        broadcast({ kind: "memory", memory: memory.get() });
        return;
    }
    if (!run) return "No run in progress.";
    switch (cmd.type) {
      case "pause":
        return run.pause();
      case "resume":
        return run.resume();
      case "pause_agent":
        return run.pauseAgent(cmd.agent);
      case "resume_agent":
        return run.resumeAgent(cmd.agent);
      case "approve":
        return run.decide(cmd.id, { approved: true, comment: cmd.comment });
      case "reject":
        return run.decide(cmd.id, { approved: false, reason: cmd.reason });
      case "comment":
        return run.comment(cmd.to, cmd.text);
      case "set_budget":
        return run.setBudget(cmd.budgetUsd);
      case "stop":
        return run.stop();
    }
  }
}
