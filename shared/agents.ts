import type { AgentId } from "./types";

export interface AgentDef {
  id: AgentId;
  name: string;
  role: string;
  color: string;
  personality: string;
  /** Pixel-art appearance. */
  look: { skin: string; hair: string; shirt: string; pants: string; hairStyle: "short" | "long" | "bun" | "spiky" | "bald" };
}

export const AGENTS: Record<AgentId, AgentDef> = {
  lead: {
    id: "lead",
    name: "Ada",
    role: "Project Lead",
    color: "#e3a21a",
    personality: "Calm, organized and encouraging. Breaks big goals into small tasks and keeps everyone unblocked.",
    look: { skin: "#c68863", hair: "#2b1d14", shirt: "#fbbf24", pants: "#334155", hairStyle: "bun" },
  },
  design: {
    id: "design",
    name: "Mira",
    role: "Designer",
    color: "#a35bc4",
    personality: "Enthusiastic and visual. Thinks in colors, spacing and hierarchy. Explains choices briefly.",
    look: { skin: "#f1c27d", hair: "#7c3aed", shirt: "#c084fc", pants: "#3b0764", hairStyle: "long" },
  },
  code: {
    id: "code",
    name: "Kai",
    role: "Engineer",
    color: "#2f6fd6",
    personality: "Terse and pragmatic. Ships working code fast, then refines. Dry sense of humor.",
    look: { skin: "#8d5524", hair: "#111827", shirt: "#60a5fa", pants: "#1e3a8a", hairStyle: "spiky" },
  },
  security: {
    id: "security",
    name: "Rex",
    role: "Security",
    color: "#d4483a",
    personality: "Cautious and precise. Assumes all input is hostile. Blocks anything unsafe, but explains the fix.",
    look: { skin: "#e0ac69", hair: "#9ca3af", shirt: "#f87171", pants: "#450a0a", hairStyle: "short" },
  },
  visual: {
    id: "visual",
    name: "Iris",
    role: "Art Director",
    color: "#cc4a8a",
    personality: "Sharp-eyed and candid. Judges the page by what it actually looks like in a browser, not by what the code says. Points at the exact spot and names the fix.",
    look: { skin: "#a86b4c", hair: "#1c1917", shirt: "#f472b6", pants: "#500724", hairStyle: "long" },
  },
  qa: {
    id: "qa",
    name: "Quinn",
    role: "QA Tester",
    color: "#e8792b",
    personality: "Curious and thorough. Clicks every link twice, tries empty and weird inputs, and reports bugs with exact steps to reproduce.",
    look: { skin: "#d4a373", hair: "#7c2d12", shirt: "#fb923c", pants: "#431407", hairStyle: "bald" },
  },
  docs: {
    id: "docs",
    name: "Ollie",
    role: "Docs",
    color: "#2e9a63",
    personality: "Friendly and clear. Writes for beginners, loves a good example, hates jargon.",
    look: { skin: "#ffdbac", hair: "#b45309", shirt: "#4ade80", pants: "#14532d", hairStyle: "short" },
  },
};

export function agentName(id: string): string {
  if (id === "user") return "You";
  if (id === "system") return "System";
  if (id === "all") return "Everyone";
  return AGENTS[id as AgentId]?.name ?? id;
}
