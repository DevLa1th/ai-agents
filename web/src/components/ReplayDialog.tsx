import { useEffect, useRef, useState } from "react";
import type { RunEvent, RunSummary } from "@shared/types";
import { duration, usd } from "../lib/format";
import { getRun, listRuns } from "../state/runs";

interface Props {
  open: boolean;
  onClose: () => void;
  onPlay: (events: RunEvent[], speed: number) => void;
}

export function ReplayDialog({ open, onClose, onPlay }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speed, setSpeed] = useState(2);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setRuns(null);
      setError(null);
      listRuns()
        .then(setRuns)
        .catch((e) => setError(`Couldn't load runs: ${e.message}`));
    } else if (!open && d.open) d.close();
  }, [open]);

  const play = async (runId: string) => {
    try {
      onPlay(await getRun(runId), speed);
    } catch (e) {
      setError(`Couldn't load that run: ${(e as Error).message}`);
    }
  };

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} aria-labelledby="replay-title">
      <header className="panel-head">
        <h2 id="replay-title">Replay a past run</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </header>
      <div className="speed-pick" role="radiogroup" aria-label="Playback speed">
        <span className="small muted">Speed</span>
        {[1, 2, 4].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={speed === n} className={`btn small ${speed === n ? "primary" : ""}`} onClick={() => setSpeed(n)}>
            {n}x
          </button>
        ))}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!runs && !error && <p className="empty">Loading...</p>}
      {runs?.length === 0 && <p className="empty">No saved runs yet. Finish (or stop) a run first.</p>}
      {runs && runs.length > 0 && (
        <ul className="run-list">
          {runs.map((r) => (
            <li key={r.runId}>
              <button type="button" onClick={() => play(r.runId)}>
                <strong>{r.goal}</strong>
                <span className="small muted">
                  {new Date(r.startedAt).toLocaleString()} · {r.status} · {r.endedAt ? duration(r.endedAt - r.startedAt) : "?"} · {usd(r.costUsd)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </dialog>
  );
}
