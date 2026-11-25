import type { ReactNode } from "react";
import type { UiState } from "../state/reducer";

/** The office sheet's header: sheet number, run status and phase, and the view controls. */
export function OfficeBar({ run, children }: { run: UiState["run"]; children: ReactNode }) {
  const live = run?.status === "running";
  const paused = run?.status === "paused";
  const done = run?.status === "completed";
  const label = run ? (live ? "Live" : paused ? "Paused" : done ? "Shipped" : run.status) : "Idle";
  return (
    <div className="office-bar">
      <span className="sheet-tag">A1</span>
      <div className={`office-chip ${live ? "live" : paused ? "paused" : done ? "done" : ""}`} role="status">
        <i />
        <b>{label}</b>
        <span>{run?.phase ?? "Waiting for a goal"}</span>
      </div>
      <div className="office-tools">{children}</div>
    </div>
  );
}
