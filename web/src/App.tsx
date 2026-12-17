import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { AgentId, BrainKind, ClientCommand, ImportedFile, ModelOption, RunEvent, ServerMessage, StagedProject, TemplateInfo } from "@shared/types";
import { AgentStrip } from "./components/AgentStrip";
import { ChatPanel } from "./components/ChatPanel";
import { CostMeter } from "./components/CostMeter";
import { PreviewPanel } from "./components/PreviewPanel";
import { ReplayDialog } from "./components/ReplayDialog";
import { TeamNotes } from "./components/TeamNotes";
import { TopBar } from "./components/TopBar";
import { downloadFile, downloadRun } from "./lib/exportRun";
import { store } from "./lib/format";
import { useTicker } from "./lib/useTicker";
import { OfficeView } from "./office/OfficeView";
import { useServer } from "./state/connection";
import { initialState, reducer } from "./state/reducer";
import { useReplay } from "./state/replay";

interface Info {
  brain: BrainKind;
  model: string;
  models: ModelOption[];
  templates: TemplateInfo[];
  defaultBudgetUsd: number;
}

interface Toast {
  id: number;
  level: "info" | "error";
  message: string;
}

const realNow = () => Date.now();

export function App() {
  const [live, dispatchLive] = useReducer(reducer, null, () => initialState());
  const [replayState, dispatchReplay] = useReducer(reducer, null, () => initialState());
  const [info, setInfo] = useState<Info | null>(null);
  const [staged, setStaged] = useState<StagedProject | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [recipient, setRecipient] = useState<AgentId | "all">("all");
  const [focusToken, setFocusToken] = useState(0);
  const [replayOpen, setReplayOpen] = useState(false);
  const [sideTab, setSideTab] = useState<"notes" | "costs">(() => (store.get("ao.sideTab") === "costs" ? "costs" : "notes"));
  const [reducedMotion, setReducedMotion] = useState(() => {
    const saved = store.get("ao.reducedMotion");
    return saved ? saved === "1" : window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  });

  const toast = useCallback((level: Toast["level"], message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, level, message }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);

  const onMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.kind) {
        case "hello":
          setInfo({ brain: msg.brain, model: msg.model, models: msg.models ?? [], templates: msg.templates, defaultBudgetUsd: msg.defaultBudgetUsd });
          dispatchLive({ type: "reset", memory: msg.memory });
          if (msg.events.length) dispatchLive({ type: "events", events: msg.events });
          setStaged(msg.staged ?? null);
          break;
        case "staged":
          setStaged(msg.staged);
          break;
        case "event":
          dispatchLive({ type: "events", events: [msg.event] });
          break;
        case "memory":
          dispatchLive({ type: "memory", memory: msg.memory });
          break;
        case "notice":
          toast(msg.level, msg.message);
          break;
      }
    },
    [toast],
  );

  const { status: conn, send: rawSend } = useServer(onMessage);
  const send = useCallback(
    (c: ClientCommand) => {
      if (!rawSend(c)) toast("error", "Not connected to the server. Retrying...");
    },
    [rawSend, toast],
  );

  const onOpened = useCallback((files: ImportedFile[]) => dispatchLive({ type: "opened", files }), []);

  const replay = useReplay(
    useCallback((events: RunEvent[]) => dispatchReplay({ type: "events", events }), []),
    useCallback(() => dispatchReplay({ type: "reset", memory: null }), []),
  );

  const view = replay.active ? replayState : live;
  const now = replay.active ? replay.now : realNow;
  const runActive = live.run?.status === "running" || live.run?.status === "paused";
  const canControl = !replay.active && runActive && conn === "open";
  useTicker(1000, runActive || replay.active);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reducedMotion);
    store.set("ao.reducedMotion", reducedMotion ? "1" : "0");
  }, [reducedMotion]);
  useEffect(() => store.set("ao.sideTab", sideTab), [sideTab]);

  const selectAgent = useCallback((id: AgentId) => {
    setRecipient(id);
    setFocusToken((n) => n + 1);
  }, []);

  // Whatever is on screen (a live run or a replay) is what gets downloaded.
  const viewRef = useRef({ view, now });
  viewRef.current = { view, now };
  const [downloading, setDownloading] = useState(false);
  const download = useCallback(async () => {
    setDownloading(true);
    try {
      await downloadRun(viewRef.current.view, viewRef.current.now());
    } catch (err) {
      toast("error", `Couldn't build the download: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setDownloading(false);
    }
  }, [toast]);
  const saveOne = useCallback(
    (path: string, content: string) => {
      downloadFile(path, content).catch((err) => toast("error", `Couldn't save ${path}: ${err instanceof Error ? err.message : String(err)}`));
    },
    [toast],
  );

  return (
    <div className="app">
      <TopBar
        state={live}
        info={info}
        conn={conn}
        replaying={replay.active}
        send={send}
        onOpenReplay={() => setReplayOpen(true)}
        staged={staged}
        onOpened={onOpened}
        toast={toast}
        reducedMotion={reducedMotion}
        onToggleMotion={() => setReducedMotion((v) => !v)}
      />

      {replay.active && (
        <div className="replay-bar" role="status">
          <strong>Replay</strong>
          <span className="small">{replayState.run?.goal}</span>
          <div className="replay-progress" aria-hidden>
            <i style={{ width: `${replay.progress * 100}%` }} />
          </div>
          <button type="button" className="btn small" onClick={replay.togglePlay}>
            {replay.playing ? "Pause" : "Play"}
          </button>
          {[1, 2, 4].map((n) => (
            <button key={n} type="button" className={`btn small ${replay.speed === n ? "primary" : ""}`} onClick={() => replay.setSpeed(n)} aria-pressed={replay.speed === n}>
              {n}x
            </button>
          ))}
          <button type="button" className="btn small" onClick={replay.exit}>
            Exit replay
          </button>
        </div>
      )}

      <main className="main">
        <div className="col-left">
          <OfficeView state={view} now={now} speed={replay.active ? replay.speed : 1} reducedMotion={reducedMotion} onSelectAgent={selectAgent} />
          <AgentStrip state={view} now={now()} canControl={canControl} send={send} onMessage={selectAgent} />
          <ChatPanel state={view} canControl={canControl} send={send} recipient={recipient} setRecipient={setRecipient} focusToken={focusToken} />
        </div>
        <div className="col-right">
          <PreviewPanel files={view.files} lastFile={view.lastFile} onDownload={download} downloading={downloading} onSaveFile={saveOne} />
          <section className="panel side-panel">
            <header className="panel-head">
              <div className="tabs" role="tablist">
                <button type="button" role="tab" aria-selected={sideTab === "notes"} className={sideTab === "notes" ? "on" : ""} onClick={() => setSideTab("notes")}>
                  Team notes
                </button>
                <button type="button" role="tab" aria-selected={sideTab === "costs"} className={sideTab === "costs" ? "on" : ""} onClick={() => setSideTab("costs")}>
                  Cost &amp; time
                </button>
              </div>
            </header>
            <div className="side-body">
              {sideTab === "notes" ? (
                <TeamNotes memory={view.memory} change={view.memoryChange} canEdit={!replay.active && conn === "open"} runActive={runActive} send={send} />
              ) : (
                <CostMeter state={view} now={now} canControl={canControl} send={send} />
              )}
            </div>
          </section>
        </div>
      </main>

      <ReplayDialog
        open={replayOpen}
        onClose={() => setReplayOpen(false)}
        onPlay={(events, speed) => {
          setReplayOpen(false);
          replay.setSpeed(speed);
          replay.start(events);
        }}
      />

      <div className="toasts" aria-live="assertive">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.level}`} role={t.level === "error" ? "alert" : "status"}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
