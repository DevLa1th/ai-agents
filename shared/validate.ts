import { AGENT_IDS, type AgentId, type ClientCommand, type Memory } from "./types";

// Hand-rolled validation for inbound WebSocket commands (keeps dependencies
// minimal). Returns the typed command, or an error string.

const MAX_TEXT = 2000;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown, max = MAX_TEXT): v is string => typeof v === "string" && v.length <= max;
const isAgent = (v: unknown): v is AgentId => typeof v === "string" && (AGENT_IDS as readonly string[]).includes(v);
const isBudget = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0 && v <= 1000;

export function parseCommand(raw: unknown): ClientCommand | string {
  if (!isObj(raw) || typeof raw.type !== "string") return "Command must be an object with a type";
  const c = raw;
  switch (c.type) {
    case "start": {
      if (!isStr(c.goal) || !c.goal.trim()) return "start: goal is required (max 2000 chars)";
      if (c.templateId !== undefined && !isStr(c.templateId, 40)) return "start: bad templateId";
      if (c.budgetUsd !== undefined && !isBudget(c.budgetUsd)) return "start: budget must be between 0 and 1000";
      if (c.model !== undefined && !(isStr(c.model, 60) && /^claude-[a-z0-9.-]+$/.test(c.model))) return "start: bad model";
      return { type: "start", goal: c.goal.trim(), templateId: c.templateId as string | undefined, budgetUsd: c.budgetUsd as number | undefined, model: c.model as string | undefined };
    }
    case "pause":
    case "resume":
    case "stop":
    case "reset_memory":
      return { type: c.type };
    case "pause_agent":
    case "resume_agent":
      if (!isAgent(c.agent)) return `${c.type}: unknown agent`;
      return { type: c.type, agent: c.agent };
    case "approve":
      if (!isStr(c.id, 64)) return "approve: bad id";
      if (c.comment !== undefined && !isStr(c.comment)) return "approve: comment too long";
      return { type: "approve", id: c.id, comment: (c.comment as string | undefined)?.trim() || undefined };
    case "reject":
      if (!isStr(c.id, 64)) return "reject: bad id";
      if (c.reason !== undefined && !isStr(c.reason)) return "reject: reason too long";
      return { type: "reject", id: c.id, reason: (c.reason as string | undefined)?.trim() || undefined };
    case "comment":
      if (c.to !== "all" && !isAgent(c.to)) return "comment: unknown recipient";
      if (!isStr(c.text) || !c.text.trim()) return "comment: text is required (max 2000 chars)";
      return { type: "comment", to: c.to as AgentId | "all", text: c.text.trim() };
    case "set_budget":
      if (!isBudget(c.budgetUsd)) return "set_budget: budget must be between 0 and 1000";
      return { type: "set_budget", budgetUsd: c.budgetUsd };
    case "update_memory": {
      const err = checkMemory(c.memory);
      if (err) return `update_memory: ${err}`;
      return { type: "update_memory", memory: c.memory as Memory };
    }
    default:
      return `Unknown command type: ${String(c.type).slice(0, 40)}`;
  }
}

const HEX = /^#[0-9a-fA-F]{3,8}$/;

/** Structural check of a Memory object (user-edited JSON goes through this). */
export function checkMemory(m: unknown): string | null {
  if (!isObj(m)) return "memory must be an object";
  if (!isObj(m.project) || !isStr(m.project.name, 200) || !isStr(m.project.goal)) return "project.name and project.goal must be strings";
  const b = m.brand;
  if (!isObj(b) || !isObj(b.palette)) return "brand.palette is required";
  for (const k of ["bg", "surface", "text", "muted", "accent", "accent2"]) {
    const v = b.palette[k];
    if (typeof v !== "string" || !HEX.test(v)) return `brand.palette.${k} must be a hex color like #1a2b3c`;
  }
  if (!isStr(b.font, 200) || !isStr(b.tone, 200)) return "brand.font and brand.tone must be strings";
  if (typeof b.radius !== "number" || b.radius < 0 || b.radius > 64) return "brand.radius must be a number 0-64";
  if (typeof b.headingScale !== "number" || b.headingScale < 0.5 || b.headingScale > 3) return "brand.headingScale must be 0.5-3";
  if (!Array.isArray(m.stack) || !m.stack.every((s) => isStr(s, 200))) return "stack must be a list of strings";
  for (const k of ["decisions", "lessons", "preferences"] as const) {
    const list = m[k];
    if (!Array.isArray(list) || list.length > 500) return `${k} must be a list`;
    for (const n of list) {
      if (!isObj(n) || !isStr(n.text) || typeof n.ts !== "number" || typeof n.by !== "string") return `each ${k} entry needs by, text and ts`;
    }
  }
  return null;
}
