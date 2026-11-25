import { useEffect, useState } from "react";
import { agentName } from "@shared/agents";
import type { ClientCommand, Memory, Note } from "@shared/types";
import { checkMemory } from "@shared/validate";
import { useConfirmClick } from "../lib/useConfirmClick";
import type { UiState } from "../state/reducer";

interface Props {
  memory: Memory | null;
  change: UiState["memoryChange"];
  canEdit: boolean;
  runActive: boolean;
  send: (c: ClientCommand) => void;
}

export function TeamNotes({ memory, change, canEdit, runActive, send }: Props) {
  const [editing, setEditing] = useState(false);
  const reset = useConfirmClick(() => send({ type: "reset_memory" }));
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);

  useEffect(() => {
    if (change) setFlashKey((k) => k + 1);
  }, [change?.ts]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!memory) return <p className="empty">Loading memory...</p>;

  const startEdit = () => {
    setDraft(JSON.stringify(memory, null, 2));
    setError(null);
    setEditing(true);
  };
  const save = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(draft);
    } catch {
      return setError("That isn't valid JSON.");
    }
    const err = checkMemory(parsed);
    if (err) return setError(err);
    send({ type: "update_memory", memory: parsed as Memory });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="notes-edit">
        <label className="sr-only" htmlFor="memory-json">Team memory JSON</label>
        <textarea id="memory-json" value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="row">
          <button type="button" className="btn primary" onClick={save}>
            Save
          </button>
          <button type="button" className="btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const p = memory.brand.palette;
  return (
    <div className="notes">
      {change && (
        <p className="notes-change" key={flashKey}>
          <strong>{agentName(change.by)}</strong> updated {change.summary}
        </p>
      )}
      <div className="notes-actions">
        <button type="button" className="btn small" onClick={startEdit} disabled={!canEdit}>
          Edit
        </button>
        <button
          type="button"
          className="btn small"
          disabled={!canEdit || runActive}
          title={runActive ? "Can't reset during a run" : "Clear all decisions, lessons and preferences: the team forgets them"}
          onClick={reset.click}
        >
          {reset.armed ? "Click again to reset" : "Reset"}
        </button>
      </div>

      <h3>Project</h3>
      <p>{memory.project.name ? <strong>{memory.project.name}</strong> : <span className="muted">Not started</span>}</p>

      <h3>Brand</h3>
      <div className="swatches">
        {Object.entries(p).map(([k, v]) => (
          <span key={k} className="swatch" title={`${k}: ${v}`}>
            <i style={{ background: v }} />
            <small>{k}</small>
          </span>
        ))}
      </div>
      <p className="small muted">
        {memory.brand.font.split(",")[0].replace(/'/g, "")} · {memory.brand.tone} · radius {memory.brand.radius}px
      </p>

      {memory.stack.length > 0 && (
        <>
          <h3>Stack</h3>
          <div className="chips">
            {memory.stack.map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
          </div>
        </>
      )}

      <NoteList title="Lessons learned" notes={memory.lessons} cls="lesson" empty="None yet. Mistakes caught by security end up here." />
      <NoteList title="Boss preferences" notes={memory.preferences} cls="pref" empty="Comments you send are remembered here." />
      <NoteList title="Decisions" notes={memory.decisions} cls="decision" empty="No decisions yet." />
    </div>
  );
}

function NoteList({ title, notes, cls, empty }: { title: string; notes: Note[]; cls: string; empty: string }) {
  return (
    <>
      <h3>
        {title} <span className="count">{notes.length}</span>
      </h3>
      {notes.length === 0 ? (
        <p className="small muted">{empty}</p>
      ) : (
        <ul className={`note-list ${cls}`}>
          {[...notes].reverse().map((n, i) => (
            <li key={n.ts + ":" + i}>
              {n.text}
              <span className="by">{agentName(n.by)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
