import { memo, useEffect, useMemo, useState } from "react";
import { AGENTS } from "@shared/agents";
import { canSave } from "../lib/online";
import { buildPreview } from "../lib/preview";
import type { FileState } from "../state/reducer";
import { Icon } from "./Icon";

interface Props {
  files: Record<string, FileState>;
  lastFile?: string;
  /** Download everything the team made as a .zip. */
  onDownload: () => void;
  downloading: boolean;
  /** Download one file. */
  onSaveFile: (path: string, content: string) => void;
}

export const PreviewPanel = memo(function PreviewPanel({ files, lastFile, onDownload, downloading, onSaveFile }: Props) {
  const [tab, setTab] = useState<"preview" | "files">("preview");
  const [picked, setPicked] = useState<string | null>(null);
  const [follow, setFollow] = useState(true);
  const [doc, setDoc] = useState<string | null>(null);
  const [flash, setFlash] = useState(0);
  const [showCode, setShowCode] = useState(false);

  // Debounce so a burst of writes reloads the iframe once.
  const built = useMemo(() => buildPreview(files), [files]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDoc((prev) => {
        if (prev !== built) setFlash((n) => n + 1);
        return built;
      });
    }, 250);
    return () => clearTimeout(t);
  }, [built]);

  const names = Object.keys(files).sort((a, b) => a.localeCompare(b, "en"));
  const selected = follow ? (lastFile ?? names[0] ?? null) : picked;
  const sel = selected ? files[selected] : undefined;
  const html = files["index.html"];
  const lines = sel?.content.split("\n") ?? [];
  // Diagrams are shown as pictures. An <img> never runs scripts inside the SVG.
  const isSvg = Boolean(selected?.endsWith(".svg"));
  const picture = isSvg && !showCode && sel ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sel.content)}` : null;

  return (
    <section className="panel preview-panel" aria-label="Live project">
      <header className="panel-head">
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "preview"} className={tab === "preview" ? "on" : ""} onClick={() => setTab("preview")}>
            Live preview
          </button>
          <button type="button" role="tab" aria-selected={tab === "files"} className={tab === "files" ? "on" : ""} onClick={() => setTab("files")}>
            Files <span className="count">{names.length}</span>
          </button>
        </div>
        {html && (
          <span className="muted small">
            index.html v{html.versions} by {html.by === "user" ? "you" : AGENTS[html.by].name}
          </span>
        )}
        {names.length > 0 && (
          <button type="button" className="btn small" onClick={onDownload} disabled={downloading} title="Download every file, the diagrams, Iris's screenshots, the team notes and a run report as one .zip">
            <Icon name="download" size={14} />
            {downloading ? "Packing..." : "Download"}
          </button>
        )}
      </header>

      {tab === "preview" ? (
        doc ? (
          <div className="preview-frame-wrap" key={flash}>
            <iframe title="Project preview" className="preview-frame" sandbox="allow-scripts allow-forms" srcDoc={doc} />
          </div>
        ) : (
          <div className="preview-empty">
            {/* an architect's placeholder: a box with a cross means "image goes here" */}
            <svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">
              <rect x="0.5" y="0.5" width="159" height="99" />
              <path d="M0.5 0.5L159.5 99.5M159.5 0.5L0.5 99.5" />
            </svg>
            <p>
              <b>No site yet.</b> The page appears here as soon as Mira drafts it, and updates as the team builds.
            </p>
          </div>
        )
      ) : (
        <div className="files">
          <ul className="file-tree" aria-label="Workspace files">
            {names.length === 0 && <li className="empty">No files yet.</li>}
            {names.map((n) => {
              const f = files[n];
              return (
                <li key={n}>
                  <button
                    type="button"
                    className={n === selected ? "on" : ""}
                    onClick={() => {
                      setPicked(n);
                      setFollow(false);
                    }}
                  >
                    <i
                      className="dot"
                      style={{ background: f.by === "user" ? "var(--muted)" : AGENTS[f.by].color }}
                      title={f.by === "user" ? "Your file, unchanged" : `Last written by ${AGENTS[f.by].name}`}
                    />
                    {n}
                    <span className="muted small">v{f.versions}</span>
                  </button>
                </li>
              );
            })}
            <li className="follow">
              <label className="toggle small">
                <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
                <span>Follow latest</span>
              </label>
            </li>
          </ul>
          <div className="file-pane">
            {sel && selected && (
              <div className="file-bar">
                <span className="file-name">{selected}</span>
                {isSvg && (
                  <div className="seg" role="group" aria-label="Show the diagram as">
                    <button type="button" className={showCode ? "" : "on"} aria-pressed={!showCode} onClick={() => setShowCode(false)}>
                      Picture
                    </button>
                    <button type="button" className={showCode ? "on" : ""} aria-pressed={showCode} onClick={() => setShowCode(true)}>
                      Code
                    </button>
                  </div>
                )}
                {canSave(selected) && (
                  <button type="button" className="icon-btn" onClick={() => onSaveFile(selected, sel.content)} aria-label={`Download ${selected}`} title={`Download ${selected}`}>
                    <Icon name="download" size={14} />
                  </button>
                )}
              </div>
            )}
            {picture ? (
              <div className="file-picture">
                <img src={picture} alt={`Diagram: ${selected}`} />
              </div>
            ) : (
              <pre className="file-view" aria-label={selected ? `Contents of ${selected}` : "File contents"}>
                {sel ? (
                  <code>
                    {lines.map((l, i) => (
                      <span key={i} className="line">
                        <span className="ln">{i + 1}</span>
                        {l + "\n"}
                      </span>
                    ))}
                  </code>
                ) : (
                  <span className="muted">Select a file</span>
                )}
              </pre>
            )}
          </div>
        </div>
      )}
    </section>
  );
});
