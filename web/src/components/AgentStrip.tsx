import { AGENTS } from "@shared/agents";
import { AGENT_IDS, type AgentId, type ClientCommand } from "@shared/types";
import { usd } from "../lib/format";
import type { UiState } from "../state/reducer";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";

const STATUS_LABEL: Record<string, string> = {
  idle: "Idle",
  thinking: "Thinking",
  working: "Working",
  talking: "Talking",
  waiting: "Waiting on you",
  blocked: "Blocked",
  done: "Done",
};

interface Props {
  state: UiState;
  now: number;
  canControl: boolean;
  send: (c: ClientCommand) => void;
  onMessage: (id: AgentId) => void;
}

export function AgentStrip({ state, now, canControl, send, onMessage }: Props) {
  return (
    <section className="agent-strip" aria-label="Agents">
      {AGENT_IDS.map((id) => {
        const a = AGENTS[id];
        const s = state.agents[id];
        const speaking = s.lastSpokeAt !== undefined && now - s.lastSpokeAt < 4000;
        return (
          <article key={id} className={`agent-card ${speaking ? "speaking" : ""} ${s.paused ? "paused" : ""}`} style={{ ["--c" as string]: a.color }}>
            <Avatar id={id} size={42} />
            <div className="agent-meta">
              <div className="agent-name">
                <strong>{a.name}</strong>
                <span>{a.role}</span>
              </div>
              <div className={`status st-${s.status}`} title={s.detail}>
                <i className={`dot st-${s.status}`} />
                {s.paused ? "Paused" : STATUS_LABEL[s.status]}
                {s.detail && !s.paused && <em>{s.detail}</em>}
              </div>
            </div>
            <div className="agent-side">
              <span className="agent-cost" title="Spent by this agent">
                {usd(s.cost)}
              </span>
              <div className="agent-actions">
                <button
                  type="button"
                  className="icon-btn"
                  disabled={!canControl}
                  onClick={() => send({ type: s.paused ? "resume_agent" : "pause_agent", agent: id })}
                  aria-label={`${s.paused ? "Resume" : "Pause"} ${a.name}`}
                  title={`${s.paused ? "Resume" : "Pause"} ${a.name}`}
                >
                  <Icon name={s.paused ? "play" : "pause"} size={14} />
                </button>
                <button type="button" className="icon-btn" disabled={!canControl} onClick={() => onMessage(id)} aria-label={`Message ${a.name}`} title={`Message ${a.name}`}>
                  <Icon name="message" size={14} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
