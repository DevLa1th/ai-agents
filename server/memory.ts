import { checkMemory } from "../shared/validate";
import type { Memory, Note, Palette, Sender } from "../shared/types";

export type MemoryWrite =
  | { section: "decisions" | "lessons" | "preferences"; text: string }
  | { section: "stack"; items: string[] }
  | { section: "project"; name?: string; goal?: string }
  | {
      section: "brand";
      palette?: Partial<Palette>;
      font?: string;
      tone?: string;
      radius?: number;
      headingScale?: number;
    };

export function defaultMemory(): Memory {
  return {
    project: { name: "", goal: "" },
    brand: {
      palette: { bg: "#ffffff", surface: "#f4f4f5", text: "#18181b", muted: "#71717a", accent: "#2563eb", accent2: "#1d4ed8" },
      font: "system-ui, sans-serif",
      tone: "friendly",
      radius: 10,
      headingScale: 1,
    },
    stack: [],
    decisions: [],
    lessons: [],
    preferences: [],
  };
}

/** Where the team memory is kept: a JSON file on the server, the browser's storage online. */
export interface MemoryStorage {
  read(): Promise<string | null>;
  write(text: string): Promise<void>;
}

/** Shared team memory, persisted as JSON so it survives across runs. */
export class MemoryStore {
  private memory: Memory = defaultMemory();

  constructor(private storage: MemoryStorage) {}

  async load() {
    try {
      const parsed = JSON.parse((await this.storage.read()) ?? "null");
      if (parsed && !checkMemory(parsed)) this.memory = parsed;
    } catch {
      this.memory = defaultMemory();
    }
  }

  get(): Memory {
    return structuredClone(this.memory);
  }

  async set(m: Memory) {
    const err = checkMemory(m);
    if (err) throw new Error(err);
    this.memory = structuredClone(m);
    await this.save();
  }

  async reset() {
    this.memory = defaultMemory();
    await this.save();
  }

  /** Apply an agent's write. Returns a one-line summary for the UI. */
  async apply(w: MemoryWrite, by: Sender): Promise<string> {
    const next = structuredClone(this.memory);
    let summary: string;
    switch (w.section) {
      case "decisions":
      case "lessons":
      case "preferences": {
        const text = w.text.trim().slice(0, 500);
        if (!text) throw new Error("Empty note");
        const list: Note[] = next[w.section];
        if (list.some((n) => n.text.toLowerCase() === text.toLowerCase())) return `${w.section}: already noted`;
        list.push({ by, text, ts: Date.now() });
        if (list.length > 200) list.shift();
        summary = `${w.section}: ${text}`;
        break;
      }
      case "stack":
        next.stack = [...new Set([...next.stack, ...w.items.map((s) => s.trim().slice(0, 80)).filter(Boolean)])];
        summary = `stack: ${w.items.join(", ")}`;
        break;
      case "project":
        if (w.name !== undefined) next.project.name = w.name.slice(0, 200);
        if (w.goal !== undefined) next.project.goal = w.goal.slice(0, 2000);
        summary = `project: ${next.project.name}`;
        break;
      case "brand": {
        const b = next.brand;
        if (w.palette) b.palette = { ...b.palette, ...w.palette };
        if (w.font !== undefined) b.font = w.font;
        if (w.tone !== undefined) b.tone = w.tone;
        if (w.radius !== undefined) b.radius = w.radius;
        if (w.headingScale !== undefined) b.headingScale = w.headingScale;
        summary = `brand updated (${Object.keys(w).filter((k) => k !== "section").join(", ")})`;
        break;
      }
    }
    const err = checkMemory(next);
    if (err) throw new Error(`Rejected memory write: ${err}`);
    this.memory = next;
    await this.save();
    return summary;
  }

  private async save() {
    await this.storage.write(JSON.stringify(this.memory, null, 2));
  }
}
