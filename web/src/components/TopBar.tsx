import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MAX_GOAL_CHARS, type BrainKind, type ClientCommand, type ImportedFile, type ModelOption, type StagedProject, type TemplateInfo } from "@shared/types";
import { utf8Bytes } from "@shared/validate";
import { store } from "../lib/format";
import { describeSkipped, readFolder } from "../lib/openFolder";
import { useConfirmClick } from "../lib/useConfirmClick";
import type { ConnStatus } from "../state/connection";
import type { UiState } from "../state/reducer";
import { Icon } from "./Icon";

interface Props {
  state: UiState;
  info: { brain: BrainKind; model: string; models: ModelOption[]; templates: TemplateInfo[]; defaultBudgetUsd: number } | null;
  conn: ConnStatus;
  replaying: boolean;
  send: (c: ClientCommand) => void;
  onOpenReplay: () => void;
  /** A project folder waiting for "Start edits". */
  staged: StagedProject | null;
  /** The boss opened a folder (its files show while it waits), or closed it again (no files). */
  onOpened: (files: ImportedFile[]) => void;
  toast: (level: "info" | "error", message: string) => void;
  reducedMotion: boolean;
  onToggleMotion: () => void;
}

export function TopBar({ state, info, conn, replaying, send, onOpenReplay, staged, onOpened, toast, reducedMotion, onToggleMotion }: Props) {
  const [templateId, setTemplateId] = useState("coffee");
  const [goal, setGoal] = useState("");
  const [budget, setBudget] = useState("");
  const [model, setModel] = useState(() => store.get("ao.model") ?? "");
  const [autoApprove, setAutoApprove] = useState(() => store.get("ao.autoApprove") === "1");
  const [goalOpen, setGoalOpen] = useState(false);
  const goalRef = useRef<HTMLTextAreaElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  // A folder sent to the server, shown once the server confirms it.
  const pendingOpen = useRef<{ name: string; files: ImportedFile[]; message: string } | null>(null);
  const run = state.run;
  const active = run?.status === "running" || run?.status === "paused";
  const locked = active || replaying;
  const canStart = !locked && !!goal.trim() && conn === "open";
  // The project the composer is about: one waiting to be edited, or the one being edited now.
  const editing = !locked && staged ? staged.name : active && run?.project ? run.project : null;

  // A folder picker (React doesn't know these attributes).
  useEffect(() => {
    folderRef.current?.setAttribute("webkitdirectory", "");
    folderRef.current?.setAttribute("directory", "");
  }, []);

  // While the goal editor is open it grows with the text (CSS caps the height);
  // closed, it shrinks back to one line in the bar.
  useLayoutEffect(() => {
    const el = goalRef.current;
    if (!el) return;
    el.style.height = "";
    if (goalOpen) el.style.height = `${el.scrollHeight}px`;
    else el.scrollTop = 0; // closed, the bar shows the first line
  }, [goal, goalOpen]);

  useEffect(() => {
    if (info && !goal && !staged) setGoal(info.templates.find((t) => t.id === templateId)?.goal ?? "");
    if (info && !budget) setBudget(String(info.defaultBudgetUsd));
    // The last model picked in this browser, if the server still offers it; otherwise the default.
    if (info && !info.models.some((m) => m.id === model)) setModel(info.model);
  }, [info]); // eslint-disable-line react-hooks/exhaustive-deps

  // The goal box is either a new project's goal or a change request for an opened project.
  // Switching between the two never carries one over as the other: a template goal sent
  // as a change request would rebuild the boss's site, and a change request sent as a
  // new goal would build a new site from scratch.
  // (Declared after the effect above: on a reload, it must see the template goal that one fills in.)
  const mode: "new" | "staged" | "editing" = active && run?.project ? "editing" : staged ? "staged" : "new";
  const prevMode = useRef(mode);
  const newDraft = useRef<{ templateId: string; goal: string } | null>(null);
  useEffect(() => {
    const prev = prevMode.current;
    prevMode.current = mode;
    if (prev === mode) return;
    if (prev === "new") newDraft.current = { templateId, goal };
    if (mode === "staged") {
      setGoal((g) => (!g.trim() || info?.templates.some((t) => t.goal === g) ? "" : g));
    } else if (mode === "new") {
      const draft = newDraft.current ?? { templateId: "coffee", goal: "" };
      newDraft.current = null;
      setTemplateId(draft.templateId);
      setGoal(draft.goal || (info?.templates.find((t) => t.id === draft.templateId)?.goal ?? ""));
      if (prev === "editing" && run?.project) toast("info", `To change ${run.project} again, open its folder again with Open project.`);
    }
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // The server took the opened folder: show its files and ask for the change.
  useEffect(() => {
    const open = pendingOpen.current;
    if (!staged || !open || open.name !== staged.name) return;
    pendingOpen.current = null;
    setGoal("");
    onOpened(open.files);
    toast("info", open.message);
    goalRef.current?.focus();
  }, [staged]); // eslint-disable-line react-hooks/exhaustive-deps

  // Only a model the server offers is kept, so the stored value is never raw input.
  const pickModel = (id: string) => {
    const offered = info?.models.find((m) => m.id === id);
    if (!offered) return;
    setModel(offered.id);
    store.set("ao.model", offered.id);
  };
  const labelOf = (id: string) => info?.models.find((m) => m.id === id)?.label ?? id;
  // The badge names the model of the run on screen, or the one picked for the next run.
  const shownModel = active && run ? run.model : model || info?.model || "";
  const simulated = info?.brain === "simulated";

  const pickTemplate = (id: string) => {
    setTemplateId(id);
    const t = info?.templates.find((x) => x.id === id);
    if (t) setGoal(t.goal);
  };

  const start = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canStart) return;
    goalRef.current?.blur();
    const b = Number(budget);
    send({
      type: "start",
      goal: goal.trim(),
      templateId: staged ? undefined : templateId,
      edit: staged ? true : undefined,
      budgetUsd: Number.isFinite(b) && b > 0 ? b : undefined,
      model: model || undefined,
      autoApprove: autoApprove || undefined,
    });
  };

  const openFolder = async (list: FileList | null) => {
    if (!list?.length) return;
    setReading(true);
    try {
      const read = await readFolder(list);
      if (read.error) return toast("error", read.error);
      const left = read.skipped.length ? ` ${read.skipped.length} left out (${describeSkipped(read.skipped)}); they stay in your folder.` : "";
      const cmd: ClientCommand = { type: "import_project", name: read.name, files: read.files, skipped: read.skipped.map((f) => f.path) };
      // The server closes the connection on a message over 8 MB, rather than answering.
      if (utf8Bytes(JSON.stringify(cmd)) > 7 * 1024 * 1024) return toast("error", `"${read.name}" is too big to open. Pick a smaller folder, with just the site's own files.`);
      pendingOpen.current = { name: read.name, files: read.files, message: `Opened ${read.name}: ${read.files.length} files.${left} Describe the changes, then press Start edits.` };
      send(cmd);
    } catch (err) {
      toast("error", `Couldn't read that folder: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setReading(false);
      if (folderRef.current) folderRef.current.value = "";
    }
  };

  const toggleAuto = (on: boolean) => {
    setAutoApprove(on);
    store.set("ao.autoApprove", on ? "1" : "0");
  };

  const stop = useConfirmClick(() => send({ type: "stop" }));

  return (
    <header className="topbar">
      <div className="brand">
        <BrandMark />
        <div>
          <h1>Agent Office</h1>
          <p>
            <span className={`conn conn-${conn}`} title={`Server connection: ${conn}`}>
              <i />
              {conn === "open" ? "Live" : conn === "connecting" ? "Connecting" : "Reconnecting"}
            </span>
            {info && (
              <span className={`mode mode-${info.brain}`} title={simulated ? "Scripted agents, no API key needed" : `Real Claude agents using ${shownModel}`}>
                {simulated ? "Simulated" : `Claude · ${labelOf(shownModel)}`}
              </span>
            )}
          </p>
        </div>
      </div>

      <form className="composer" onSubmit={start}>
        {editing ? (
          <div
            className="composer-project"
            title={
              staged && !locked
                ? `${staged.name}: ${staged.files} files the team will edit (a copy; your folder isn't changed).${staged.skipped.length ? `\nLeft out, kept in your folder:\n${staged.skipped.slice(0, 20).join("\n")}${staged.skipped.length > 20 ? `\n...and ${staged.skipped.length - 20} more` : ""}` : ""}`
                : `The team is editing ${editing}`
            }
          >
            <span className="cp-label">Edit</span>
            <strong>{editing}</strong>
            {staged && !locked && (
              <>
                <span className="cp-meta">
                  {staged.files} files{staged.skipped.length ? ` · ${staged.skipped.length} left out` : ""}
                </span>
                <button type="button" className="cp-close" onClick={() => {
                    send({ type: "clear_import" });
                    onOpened([]);
                  }} aria-label={`Close ${staged.name} and start a new project instead`} title="Close it and start a new project instead">
                  ✕
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <label className="sr-only" htmlFor="template">Template</label>
            <select id="template" value={templateId} onChange={(e) => pickTemplate(e.target.value)} disabled={active || replaying}>
              {info?.templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
              <option value="custom">Custom goal</option>
            </select>
          </>
        )}
        <label className="sr-only" htmlFor="goal">Project goal</label>
        <div className={`goal-slot${goalOpen ? " open" : ""}`}>
          <div
            className="goal-panel"
            onMouseDown={(e) => {
              // the closed bar is taller than its one line of text: a click anywhere on it opens the editor
              if (!goalOpen && e.target !== goalRef.current) {
                e.preventDefault();
                goalRef.current?.focus();
              }
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGoalOpen(false);
            }}
          >
            <textarea
              id="goal"
              ref={goalRef}
              rows={1}
              value={active && run ? run.goal : goal}
              onChange={(e) => {
                setGoal(e.target.value);
                if (!staged) setTemplateId("custom");
              }}
              onFocus={() => setGoalOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  e.currentTarget.blur();
                } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={editing ? `What should the team change in ${editing}?` : "Describe what the team should build. You can paste a whole project brief."}
              maxLength={MAX_GOAL_CHARS}
              readOnly={locked}
              aria-describedby="goal-meta"
              spellCheck
            />
            {goalOpen && (
              <div className="goal-meta" id="goal-meta">
                <span className={goal.length > MAX_GOAL_CHARS * 0.95 ? "warn" : undefined}>
                  {goal.length.toLocaleString()} / {MAX_GOAL_CHARS.toLocaleString()} characters
                </span>
                <span className="goal-hint">{locked ? "Read only while the team is working" : "Ctrl+Enter to start · Esc to close"}</span>
                {/* mousedown keeps focus in the editor, so the click still lands after the blur check */}
                <button type="button" className="btn" onMouseDown={(e) => e.preventDefault()} onClick={() => goalRef.current?.blur()}>
                  Done
                </button>
                {!locked && (
                  <button type="submit" className="btn primary" onMouseDown={(e) => e.preventDefault()} disabled={!canStart}>
                    {staged ? "Start edits" : "Start"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        <label className="sr-only" htmlFor="model">Model</label>
        <select
          id="model"
          value={model}
          onChange={(e) => pickModel(e.target.value)}
          disabled={active || replaying || !info}
          title={
            simulated
              ? "Simulated agents: the cost meter estimates what this model would charge. Prices are per million tokens, input / output."
              : "The Claude model every agent uses for this run. Prices are per million tokens, input / output."
          }
        >
          {info?.models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.inputUsd || m.outputUsd ? `${m.label} · ${price(m.inputUsd)}/${price(m.outputUsd)}` : m.label}
            </option>
          ))}
        </select>
        <label className="composer-budget" title="The run pauses automatically when spending reaches this amount">
          <span>Budget $</span>
          <input id="budget-start" type="number" min="0.0001" step="any" value={budget} onChange={(e) => setBudget(e.target.value)} disabled={active || replaying} />
        </label>
        <label
          className="toggle small composer-auto"
          title="Approve every step automatically, so the team builds start to finish without stopping for you. Leave it off to approve the design, the build and the final result yourself."
        >
          <input type="checkbox" checked={autoApprove} onChange={(e) => toggleAuto(e.target.checked)} disabled={active || replaying} />
          <span>Auto-approve</span>
        </label>
        <button type="submit" className="btn primary" disabled={!canStart}>
          {staged && !locked ? "Start edits" : "Start"}
        </button>
      </form>

      <div className="run-controls">
        {run && <span className={`run-pill rs-${run.status}`}>{run.status}</span>}
        {active && (
          <>
            {run?.status === "paused" ? (
              <button type="button" className="btn" onClick={() => send({ type: "resume" })} disabled={replaying}>
                <Icon name="play" />
                Resume
              </button>
            ) : (
              <button type="button" className="btn" onClick={() => send({ type: "pause" })} disabled={replaying}>
                <Icon name="pause" />
                Pause
              </button>
            )}
            <button type="button" className="btn danger" onClick={stop.click} disabled={replaying} title="Stop the run: the team drops what they're doing">
              <Icon name="stop" />
              {stop.armed ? "Click again to stop" : "Stop"}
            </button>
          </>
        )}
        {!active && (
          <>
            <input ref={folderRef} type="file" multiple hidden onChange={(e) => void openFolder(e.target.files)} />
            <button
              type="button"
              className="btn ghost"
              onClick={() => folderRef.current?.click()}
              disabled={replaying || reading || conn !== "open"}
              title="Open a website folder from your computer (with an index.html) so the team can change it. They edit a copy; your folder isn't touched."
            >
              <Icon name="folder" />
              {reading ? "Reading..." : "Open project"}
            </button>
            <button type="button" className="btn ghost" onClick={onOpenReplay}>
              <Icon name="replay" />
              Replay
            </button>
          </>
        )}
        <label className="toggle small" title="Reduce animations">
          <input type="checkbox" checked={reducedMotion} onChange={onToggleMotion} />
          <span>Reduce motion</span>
        </label>
      </div>
    </header>
  );
}

/** "$0.10", "$2", "$50": dollars per million tokens. */
const price = (usd: number) => `$${Number.isInteger(usd) ? usd : usd.toFixed(2)}`;

/** A room in plan, with its door swinging open: the office, as an architect draws it. */
function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 34 34" aria-hidden="true">
      <path d="M7 32.5H1.5V1.5H32.5V32.5H19" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" />
      <path d="M7 32.5V20.5" stroke="currentColor" strokeWidth="2" />
      <path d="M7 20.5A12 12 0 0 1 19 32.5" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="1.6 1.6" />
      <rect x="20" y="7" width="7" height="4" fill="currentColor" />
      <rect x="20" y="14" width="7" height="4" fill="currentColor" />
    </svg>
  );
}
