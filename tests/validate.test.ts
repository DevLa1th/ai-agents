import { describe, expect, it } from "vitest";
import { defaultMemory } from "../server/memory";
import { checkMemory, parseCommand, utf8Bytes, workspacePathError } from "../shared/validate";

// Every command from the browser passes through parseCommand before the
// server acts on it, so these tests pin down what the boss can and cannot send.

describe("parseCommand", () => {
  it("rejects anything that is not a typed object", () => {
    expect(parseCommand(null)).toBe("Command must be an object with a type");
    expect(parseCommand([])).toBe("Command must be an object with a type");
    expect(parseCommand({ goal: "x" })).toBe("Command must be an object with a type");
  });

  it("accepts a start command and trims the goal", () => {
    expect(parseCommand({ type: "start", goal: "  Build a cafe site  ", budgetUsd: 2, model: "claude-haiku-5-5", autoApprove: true })).toEqual({
      type: "start",
      goal: "Build a cafe site",
      templateId: undefined,
      budgetUsd: 2,
      model: "claude-haiku-5-5",
      autoApprove: true,
      edit: undefined,
    });
  });

  it("rejects a start command with an empty goal, a bad budget or a bad model", () => {
    expect(parseCommand({ type: "start", goal: "   " })).toMatch(/goal is required/);
    expect(parseCommand({ type: "start", goal: "x", budgetUsd: 0 })).toMatch(/budget/);
    expect(parseCommand({ type: "start", goal: "x", budgetUsd: 5000 })).toMatch(/budget/);
    expect(parseCommand({ type: "start", goal: "x", model: "gpt-5" })).toBe("start: bad model");
    expect(parseCommand({ type: "start", goal: "x", autoApprove: "yes" })).toMatch(/autoApprove/);
  });

  it("checks the recipient and text of a comment", () => {
    expect(parseCommand({ type: "comment", to: "code", text: " fix the menu " })).toEqual({ type: "comment", to: "code", text: "fix the menu" });
    expect(parseCommand({ type: "comment", to: "all", text: "hi" })).toEqual({ type: "comment", to: "all", text: "hi" });
    expect(parseCommand({ type: "comment", to: "boss", text: "hi" })).toBe("comment: unknown recipient");
    expect(parseCommand({ type: "comment", to: "code", text: "x".repeat(2001) })).toMatch(/text is required/);
  });

  it("handles approve, reject, budget and run controls", () => {
    expect(parseCommand({ type: "approve", id: "a1", comment: "  " })).toEqual({ type: "approve", id: "a1", comment: undefined });
    expect(parseCommand({ type: "reject", id: "a1", reason: " too dark " })).toEqual({ type: "reject", id: "a1", reason: "too dark" });
    expect(parseCommand({ type: "approve", id: "x".repeat(65) })).toBe("approve: bad id");
    expect(parseCommand({ type: "set_budget", budgetUsd: 3 })).toEqual({ type: "set_budget", budgetUsd: 3 });
    expect(parseCommand({ type: "set_budget", budgetUsd: Number.NaN })).toMatch(/budget/);
    expect(parseCommand({ type: "pause" })).toEqual({ type: "pause" });
    expect(parseCommand({ type: "pause_agent", agent: "qa" })).toEqual({ type: "pause_agent", agent: "qa" });
    expect(parseCommand({ type: "pause_agent", agent: "nobody" })).toBe("pause_agent: unknown agent");
    expect(parseCommand({ type: "self_destruct" })).toBe("Unknown command type: self_destruct");
  });

  it("validates opened projects file by file", () => {
    const ok = parseCommand({ type: "import_project", name: " site ", files: [{ path: "index.html", content: "<h1>Hi</h1>" }], skipped: ["a\u0007b.png", 5] });
    expect(ok).toEqual({ type: "import_project", name: "site", files: [{ path: "index.html", content: "<h1>Hi</h1>" }], skipped: ["ab.png"] });
    expect(parseCommand({ type: "import_project", name: "s", files: [{ path: "about.html", content: "" }] })).toMatch(/needs an index.html/);
    expect(parseCommand({ type: "import_project", name: "s", files: [] })).toBe("import_project: no files");
    const twice = [{ path: "index.html", content: "" }, { path: "index.html", content: "" }];
    expect(parseCommand({ type: "import_project", name: "s", files: twice })).toMatch(/listed twice/);
    expect(parseCommand({ type: "import_project", name: "s", files: [{ path: "../index.html", content: "" }] })).toMatch(/hidden file/);
    const big = [{ path: "index.html", content: "x".repeat(256 * 1024 + 1) }];
    expect(parseCommand({ type: "import_project", name: "s", files: big })).toMatch(/is over 256 KB/);
  });

  it("accepts a valid memory and rejects a broken palette", () => {
    expect(parseCommand({ type: "update_memory", memory: defaultMemory() })).toMatchObject({ type: "update_memory" });
    const bad = defaultMemory();
    bad.brand.palette.accent = "blue";
    expect(parseCommand({ type: "update_memory", memory: bad })).toMatch(/accent must be a hex color/);
  });
});

describe("workspacePathError", () => {
  it.each([
    ["index.html", null],
    ["css/site.css", null],
    ["notes v2.md", null],
    ["", "name too long or empty"],
    ["/etc/passwd.txt", "absolute path"],
    ["C:/x.html", "absolute path"],
    ["../secret.html", "hidden file or folder"],
    [".env.json", "hidden file or folder"],
    ["a//b.html", "hidden file or folder"],
    ["run.exe", "file type the team can't read"],
    ["bad$name.html", "name has characters other than letters, digits, - _ . and spaces"],
  ])("%s", (p, expected) => {
    expect(workspacePathError(p)).toBe(expected);
  });
});

describe("checkMemory and utf8Bytes", () => {
  it("reports the first structural problem", () => {
    expect(checkMemory(defaultMemory())).toBeNull();
    expect(checkMemory("text")).toBe("memory must be an object");
    expect(checkMemory({ ...defaultMemory(), stack: "react" })).toBe("stack must be a list of strings");
    expect(checkMemory({ ...defaultMemory(), lessons: [{ text: "x" }] })).toBe("each lessons entry needs by, text and ts");
  });

  it("counts bytes, not characters", () => {
    expect(utf8Bytes("abc")).toBe(3);
    expect(utf8Bytes("é")).toBe(2);
  });
});
