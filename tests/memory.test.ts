import { describe, expect, it } from "vitest";
import { defaultMemory, MemoryStore } from "../server/memory";

// Team memory is what the agents share between tasks; bad writes must be refused.

function store(initial: string | null = null) {
  const saved: string[] = [];
  const s = new MemoryStore({ read: async () => initial, write: async (t) => void saved.push(t) });
  return { s, saved };
}

describe("MemoryStore", () => {
  it("falls back to the default memory when the file is missing or broken", async () => {
    const a = store(null);
    await a.s.load();
    expect(a.s.get()).toEqual(defaultMemory());
    const b = store("{not json");
    await b.s.load();
    expect(b.s.get()).toEqual(defaultMemory());
  });

  it("adds notes once and saves them", async () => {
    const { s, saved } = store();
    expect(await s.apply({ section: "lessons", text: " Use rem units " }, "code")).toBe("lessons: Use rem units");
    expect(await s.apply({ section: "lessons", text: "use REM units" }, "qa")).toBe("lessons: already noted");
    expect(s.get().lessons).toHaveLength(1);
    expect(saved).toHaveLength(1);
  });

  it("refuses an empty note and a brand colour that is not hex", async () => {
    const { s } = store();
    await expect(s.apply({ section: "decisions", text: "  " }, "lead")).rejects.toThrow("Empty note");
    await expect(s.apply({ section: "brand", palette: { accent: "red" } }, "design")).rejects.toThrow(/Rejected memory write/);
    expect(s.get().brand.palette.accent).toBe(defaultMemory().brand.palette.accent);
  });

  it("merges the stack without duplicates", async () => {
    const { s } = store();
    await s.apply({ section: "stack", items: ["HTML", "CSS"] }, "code");
    await s.apply({ section: "stack", items: ["CSS", " JS ", ""] }, "code");
    expect(s.get().stack).toEqual(["HTML", "CSS", "JS"]);
  });

  it("keeps lessons and preferences but clears the project when the goal changes", async () => {
    const { s } = store();
    await s.apply({ section: "lessons", text: "Test on phones" }, "qa");
    await s.apply({ section: "decisions", text: "Dark theme" }, "design");
    expect(await s.startProject("Coffee shop")).toBe(true);
    expect(await s.startProject("  Coffee shop ")).toBe(false);
    const m = s.get();
    expect(m.project.goal).toBe("Coffee shop");
    expect(m.decisions).toEqual([]);
    expect(m.lessons.map((n) => n.text)).toEqual(["Test on phones"]);
  });

  it("rejects set() with an invalid memory", async () => {
    const { s } = store();
    await expect(s.set({ ...defaultMemory(), stack: [1] } as never)).rejects.toThrow("stack must be a list of strings");
  });
});
