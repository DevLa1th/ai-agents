import { AGENT_IDS, IMPORT_LIMITS, MAX_GOAL_CHARS, WORKSPACE_EXTENSIONS, type AgentId, type ClientCommand, type ImportedFile, type Memory } from "./types";

// Hand-rolled validation for inbound WebSocket commands (keeps dependencies
// minimal). Returns the typed command, or an error string.

const MAX_TEXT = 2000;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown, max = MAX_TEXT): v is string => typeof v === "string" && v.length <= max;
const isAgent = (v: unknown): v is AgentId => typeof v === "string" && (AGENT_IDS as readonly string[]).includes(v);
const isBudget = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0 && v <= 1000;

/** Size of a string in UTF-8 bytes (how it is stored on disk). */
export const utf8Bytes = (s: string): number => new TextEncoder().encode(s).length;

/**
 * Why a path can't be a workspace file, or null if it can. The same rules the
 * sandbox applies when an agent writes (server/sandbox.ts), so the page can
 * tell the boss up front which files of their project the team can use.
 */
export function workspacePathError(p: string): string | null {
  if (!p || p.length > 200 || p.includes("\0")) return "name too long or empty";
  if (p.startsWith("/") || /^[a-zA-Z]:/.test(p)) return "absolute path";
  if (!/^[\w\-./ ]+$/.test(p)) return "name has characters other than letters, digits, - _ . and spaces";
  const parts = p.split("/");
  if (parts.some((seg) => !seg || seg.startsWith("."))) return "hidden file or folder";
  const ext = p.slice(p.lastIndexOf(".")).toLowerCase();
  if (!(WORKSPACE_EXTENSIONS as readonly string[]).includes(ext)) return "file type the team can't read";
  return null;
}

function parseImport(c: Record<string, unknown>): ClientCommand | string {
  if (!isStr(c.name, 120) || !c.name.trim()) return "import_project: the project needs a name";
  if (!Array.isArray(c.files) || c.files.length === 0) return "import_project: no files";
  if (c.files.length > IMPORT_LIMITS.maxFiles) return `import_project: at most ${IMPORT_LIMITS.maxFiles} files`;
  const files: ImportedFile[] = [];
  const seen = new Set<string>();
  let total = 0;
  for (const f of c.files) {
    if (!isObj(f) || typeof f.path !== "string" || typeof f.content !== "string") return "import_project: each file needs a path and text content";
    const bad = workspacePathError(f.path);
    if (bad) return `import_project: ${f.path.slice(0, 80)}: ${bad}`;
    if (seen.has(f.path)) return `import_project: ${f.path} is listed twice`;
    const bytes = utf8Bytes(f.content);
    if (bytes > IMPORT_LIMITS.maxFileBytes) return `import_project: ${f.path} is over ${IMPORT_LIMITS.maxFileBytes / 1024} KB`;
    total += bytes;
    seen.add(f.path);
    files.push({ path: f.path, content: f.content });
  }
  if (total > IMPORT_LIMITS.maxTotalBytes) return `import_project: the files add up to more than ${IMPORT_LIMITS.maxTotalBytes / 1024 / 1024} MB`;
  if (!seen.has("index.html")) return "import_project: the folder needs an index.html at the top";
  const skipped = Array.isArray(c.skipped)
    ? c.skipped
        .filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 200)
        .map((x) => x.replace(/[\u0000-\u001f\u007f]/g, ""))
        .slice(0, IMPORT_LIMITS.maxSkipped)
    : [];
  return { type: "import_project", name: c.name.trim(), files, skipped };
}

export function parseCommand(raw: unknown): ClientCommand | string {
  if (!isObj(raw) || typeof raw.type !== "string") return "Command must be an object with a type";
  const c = raw;
  switch (c.type) {
    case "start": {
      if (!isStr(c.goal, MAX_GOAL_CHARS) || !c.goal.trim()) return `start: goal is required (max ${MAX_GOAL_CHARS} chars)`;
      if (c.templateId !== undefined && !isStr(c.templateId, 40)) return "start: bad templateId";
      if (c.budgetUsd !== undefined && !isBudget(c.budgetUsd)) return "start: budget must be between 0 and 1000";
      if (c.model !== undefined && !(isStr(c.model, 60) && /^claude-[a-z0-9.-]+$/.test(c.model))) return "start: bad model";
      if (c.autoApprove !== undefined && typeof c.autoApprove !== "boolean") return "start: autoApprove must be true or false";
      if (c.edit !== undefined && typeof c.edit !== "boolean") return "start: edit must be true or false";
      return {
        type: "start",
        goal: c.goal.trim(),
        templateId: c.templateId as string | undefined,
        budgetUsd: c.budgetUsd as number | undefined,
        model: c.model as string | undefined,
        autoApprove: c.autoApprove === true || undefined,
        edit: c.edit === true || undefined,
      };
    }
    case "import_project":
      return parseImport(c);
    case "clear_import":
      return { type: "clear_import" };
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
  if (!isObj(m.project) || !isStr(m.project.name, 200) || !isStr(m.project.goal, MAX_GOAL_CHARS)) return "project.name and project.goal must be strings";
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
