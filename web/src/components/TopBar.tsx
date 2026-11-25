import { useEffect, useState } from "react";
import type { BrainKind, ClientCommand, ModelOption, TemplateInfo } from "@shared/types";
import { store } from "../lib/format";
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
  reducedMotion: boolean;
  onToggleMotion: () => void;
}

export function TopBar({ state, info, conn, replaying, send, onOpenReplay, reducedMotion, onToggleMotion }: Props) {
  const [templateId, setTemplateId] = useState("coffee");
  const [goal, setGoal] = useState("");
  const [budget, setBudget] = useState("");
  const [model, setModel] = useState(() => store.get("ao.model") ?? "");
  const run = state.run;
  const active = run?.status === "running" || run?.status === "paused";

  useEffect(() => {
    if (info && !goal) setGoal(info.templates.find((t) => t.id === templateId)?.goal ?? "");
    if (info && !budget) setBudget(String(info.defaultBudgetUsd));
    // The last model picked in this browser, if the server still offers it; otherwise the default.
    if (info && !info.models.some((m) => m.id === model)) setModel(info.model);
  }, [info]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickModel = (id: string) => {
    setModel(id);
    store.set("ao.model", id);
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
    const b = Number(budget);
    send({ type: "start", goal: goal.trim(), templateId, budgetUsd: Number.isFinite(b) && b > 0 ? b : undefined, model: model || undefined });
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
        <label className="sr-only" htmlFor="template">Template</label>
        <select id="template" value={templateId} onChange={(e) => pickTemplate(e.target.value)} disabled={active || replaying}>
          {info?.templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
          <option value="custom">Custom goal</option>
        </select>
        <label className="sr-only" htmlFor="goal">Project goal</label>
        <input
          id="goal"
          value={goal}
          onChange={(e) => {
            setGoal(e.target.value);
            setTemplateId("custom");
          }}
          placeholder="Describe what the team should build"
          maxLength={2000}
          disabled={active || replaying}
        />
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
        <button type="submit" className="btn primary" disabled={active || replaying || !goal.trim() || conn !== "open"}>
          Start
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
          <button type="button" className="btn ghost" onClick={onOpenReplay}>
            <Icon name="replay" />
            Replay
          </button>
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
