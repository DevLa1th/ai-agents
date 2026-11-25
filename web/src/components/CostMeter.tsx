import { useEffect, useState } from "react";
import { AGENTS } from "@shared/agents";
import { AGENT_IDS, type ClientCommand } from "@shared/types";
import { duration, tokens, usd } from "../lib/format";
import { useTicker } from "../lib/useTicker";
import { activeMs, type UiState } from "../state/reducer";

interface Props {
  state: UiState;
  now: () => number;
  canControl: boolean;
  send: (c: ClientCommand) => void;
}

export function CostMeter({ state, now, canControl, send }: Props) {
  const run = state.run;
  useTicker(1000, run?.status === "running" || run?.status === "paused");
  const [budget, setBudget] = useState("");
  useEffect(() => {
    if (run) setBudget(String(run.budgetUsd));
  }, [run?.budgetUsd, run?.runId]); // eslint-disable-line react-hooks/exhaustive-deps

  const t = run?.endedAt ?? now();
  const elapsed = run ? t - run.startedAt : 0;
  const pct = run ? Math.min(100, (state.totals.cost / run.budgetUsd) * 100) : 0;

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const b = Number(budget);
    if (Number.isFinite(b) && b > 0) send({ type: "set_budget", budgetUsd: b });
  };

  return (
    <div className="costs">
      <div className="cost-summary">
        <div>
          <span className="eyebrow">Spent</span>
          <strong>{usd(state.totals.cost)}</strong>
        </div>
        <div>
          <span className="eyebrow">Tokens in / out</span>
          <strong>
            {tokens(state.totals.tokensIn)} / {tokens(state.totals.tokensOut)}
          </strong>
        </div>
        <div>
          <span className="eyebrow">Elapsed</span>
          <strong>{duration(elapsed)}</strong>
        </div>
      </div>

      <div className="budget">
        <div className="budget-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Budget used">
          <i style={{ width: `${pct}%` }} className={pct >= 100 ? "over" : pct > 75 ? "warn" : ""} />
        </div>
        <form onSubmit={apply} className="budget-form">
          <span className="small muted">{run ? `${pct.toFixed(0)}% of ${usd(run.budgetUsd)}` : "No run yet"}</span>
          <label className="sr-only" htmlFor="budget-live">Budget in dollars</label>
          <input id="budget-live" type="number" min="0.0001" step="any" value={budget} onChange={(e) => setBudget(e.target.value)} disabled={!canControl} />
          <button type="submit" className="btn small" disabled={!canControl}>
            Set budget
          </button>
        </form>
      </div>

      <table className="cost-table">
        <thead>
          <tr>
            <th scope="col">Agent</th>
            <th scope="col">In</th>
            <th scope="col">Out</th>
            <th scope="col">Cost</th>
            <th scope="col">Active</th>
          </tr>
        </thead>
        <tbody>
          {AGENT_IDS.map((id) => {
            const a = state.agents[id];
            const share = state.totals.cost ? (a.cost / state.totals.cost) * 100 : 0;
            return (
              <tr key={id}>
                <th scope="row">
                  <i className="dot" style={{ background: AGENTS[id].color }} /> {AGENTS[id].name}
                  <span className="share" style={{ width: `${share}%`, background: AGENTS[id].color }} />
                </th>
                <td>{tokens(a.tokensIn)}</td>
                <td>{tokens(a.tokensOut)}</td>
                <td>{usd(a.cost)}</td>
                <td>{duration(activeMs(a, t))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="small muted">
        {run
          ? run.brain === "simulated"
            ? `Simulated run: token counts are estimates, priced as ${run.model} (server/pricing.json).`
            : `Priced as ${run.model} using server/pricing.json.`
          : "Costs appear once a run starts."}
      </p>
    </div>
  );
}
