import { useEffect, useRef, useState } from "react";
import { AGENTS, agentName } from "@shared/agents";
import { AGENT_IDS, type AgentId, type ClientCommand } from "@shared/types";
import { clock } from "../lib/format";
import type { ChatMsg, UiState } from "../state/reducer";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";

interface Props {
  state: UiState;
  canControl: boolean;
  send: (c: ClientCommand) => void;
  recipient: AgentId | "all";
  setRecipient: (r: AgentId | "all") => void;
  focusToken: number;
}

export function ChatPanel({ state, canControl, send, recipient, setRecipient, focusToken }: Props) {
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [showEvents, setShowEvents] = useState(true);
  const [stick, setStick] = useState(true);

  const visible = showEvents ? state.messages : state.messages.filter((m) => m.kind === "chat" || m.kind === "shots" || m.kind === "error");

  // Auto-scroll unless the user has scrolled up to read.
  useEffect(() => {
    const el = logRef.current;
    if (el && stick) el.scrollTop = el.scrollHeight;
  }, [visible.length, stick]);

  useEffect(() => {
    if (focusToken) inputRef.current?.focus();
  }, [focusToken]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    send({ type: "comment", to: recipient, text: text.trim() });
    setText("");
  };

  return (
    <section className="panel chat-panel" aria-label="Team chat">
      <header className="panel-head">
        <h2>Team chat</h2>
        <label className="toggle small">
          <input type="checkbox" checked={showEvents} onChange={(e) => setShowEvents(e.target.checked)} />
          <span>Show events</span>
        </label>
      </header>

      {state.approval && <ApprovalCard approval={state.approval} canControl={canControl} send={send} />}

      <div
        className="chat-log"
        ref={logRef}
        role="log"
        aria-live="polite"
        onScroll={(e) => {
          const el = e.currentTarget;
          setStick(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
        }}
      >
        {visible.length === 0 && (
          <div className="chat-empty">
            <p className="chat-empty-title">The team's conversation appears here.</p>
            <ol>
              <li>
                <span>
                  <b>Pick a brief</b> at the top, or write your own.
                </span>
              </li>
              <li>
                <span>
                  <b>Press Start.</b> Ada splits the work and the team gets going.
                </span>
              </li>
              <li>
                <span>
                  <b>Be the boss.</b> Approve or reject each step, and message anyone at any time.
                </span>
              </li>
            </ol>
          </div>
        )}
        {visible.map((m) =>
          m.kind === "chat" ? (
            <div key={m.seq} className={`msg ${m.from === "user" ? "from-user" : ""}`} style={{ ["--c" as string]: m.from in AGENTS ? AGENTS[m.from as AgentId].color : "#1c1b18" }}>
              <Avatar id={m.from} size={26} />
              <div className="msg-body">
                <div className="msg-head">
                  <strong>{agentName(m.from)}</strong>
                  <span className="arrow">to</span>
                  <span>{agentName(m.to)}</span>
                  <time>{clock(m.ts)}</time>
                </div>
                <p>{m.text}</p>
              </div>
            </div>
          ) : m.kind === "shots" ? (
            <Screenshots key={m.seq} msg={m} />
          ) : (
            <div key={m.seq} className={`sys sys-${m.kind}`}>
              <span>{m.text}</span>
              <time>{clock(m.ts)}</time>
            </div>
          ),
        )}
      </div>

      <form className="comment-box" onSubmit={submit}>
        <label className="sr-only" htmlFor="recipient">Send to</label>
        <select id="recipient" value={recipient} onChange={(e) => setRecipient(e.target.value as AgentId | "all")} disabled={!canControl}>
          <option value="all">Everyone</option>
          {AGENT_IDS.map((id) => (
            <option key={id} value={id}>
              {AGENTS[id].name} ({AGENTS[id].role})
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="comment">Message</label>
        <input
          id="comment"
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={canControl ? 'Say something to the team, e.g. "make it darker"' : "Start a run to talk to the team"}
          maxLength={2000}
          disabled={!canControl}
        />
        <button type="submit" className="btn primary" disabled={!canControl || !text.trim()}>
          Send
          <Icon name="send" size={14} />
        </button>
      </form>
    </section>
  );
}

/** What an agent saw when it opened the page in a browser: one row of screens per device. */
function Screenshots({ msg }: { msg: ChatMsg }) {
  const shots = msg.shots ?? [];
  const rows = (["desktop", "phone"] as const).map((device) => ({ device, shots: shots.filter((s) => s.device === device) })).filter((r) => r.shots.length);
  return (
    <div className="msg msg-shots" style={{ ["--c" as string]: msg.from in AGENTS ? AGENTS[msg.from as AgentId].color : "#1c1b18" }}>
      <Avatar id={msg.from} size={26} />
      <div className="msg-body">
        <div className="msg-head">
          <strong>{agentName(msg.from)}</strong>
          <span>opened the page in a browser</span>
          <time>{clock(msg.ts)}</time>
        </div>
        {rows.map((r) => (
          <div key={r.device} className={`shot-row shot-${r.device}`}>
            <span className="shot-label">
              {r.device === "phone" ? "Phone" : "Desktop"} · {r.shots[0].width}px
            </span>
            {r.shots.map((s) => (
              <a key={s.src} href={s.src} target="_blank" rel="noreferrer" title={`Open screen ${s.index} of ${s.total} full size`}>
                <img src={s.src} alt={`${r.device === "phone" ? "Phone" : "Desktop"} screenshot, screen ${s.index} of ${s.total}`} width={s.width} height={s.height} loading="lazy" />
              </a>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ApprovalCard({ approval, canControl, send }: { approval: NonNullable<UiState["approval"]>; canControl: boolean; send: (c: ClientCommand) => void }) {
  const [note, setNote] = useState("");
  const a = AGENTS[approval.from];
  useEffect(() => setNote(""), [approval.id]);
  return (
    <div className="approval-card" role="region" aria-label="Approval needed" style={{ ["--c" as string]: a.color }}>
      <div className="approval-head">
        <Avatar id={approval.from} size={30} />
        <div>
          <span className="eyebrow">Approval needed · from {a.name}</span>
          <h3>{approval.title}</h3>
        </div>
      </div>
      {approval.summary && <p>{approval.summary}</p>}
      <label className="sr-only" htmlFor="approval-note">Reason or comment</label>
      <textarea
        id="approval-note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        maxLength={2000}
        placeholder="Optional: a reason for rejecting, or a comment to send with your approval"
        disabled={!canControl}
      />
      <div className="approval-actions">
        <button type="button" className="btn primary" disabled={!canControl} onClick={() => send({ type: "approve", id: approval.id, comment: note.trim() || undefined })}>
          Approve
        </button>
        <button type="button" className="btn danger" disabled={!canControl} onClick={() => send({ type: "reject", id: approval.id, reason: note.trim() || undefined })}>
          Reject
        </button>
      </div>
    </div>
  );
}
