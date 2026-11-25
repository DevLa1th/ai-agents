import { AGENTS, agentName } from "@shared/agents";
import type { AgentId } from "@shared/types";
import type { ChatMsg } from "../state/reducer";

const BUBBLE_MS = 5500;

export interface Bubble {
  text: string;
  to: string;
  seq: number;
}

/**
 * The latest recent message per agent, shown as a speech bubble. During fast
 * replays bubbles last longer so they stay readable.
 */
export function pickBubbles(messages: ChatMsg[], t: number, speed: number) {
  const bubbles: Partial<Record<AgentId, Bubble>> = {};
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (t - m.ts > BUBBLE_MS * Math.max(1, speed * 0.6)) break;
    if (m.kind !== "chat" || !(m.from in AGENTS) || bubbles[m.from as AgentId]) continue;
    bubbles[m.from as AgentId] = { text: m.text, to: agentName(m.to), seq: m.seq };
  }
  // Newest bubble on top when two overlap.
  const order = Object.values(bubbles)
    .map((b) => b.seq)
    .sort((a, b) => a - b);
  return { bubbles, order };
}

export function clip(text: string): string {
  return text.length > 160 ? text.slice(0, 157) + "..." : text;
}
