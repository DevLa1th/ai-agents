import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Workspace } from "../server/sandbox";

// The workspace is the only folder the agents can write to. Model output is
// untrusted, so every escape route must be refused.

let root: string;
let ws: Workspace;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "agentoffice-ws-"));
  ws = new Workspace(root);
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("Workspace", () => {
  it("writes, reads and lists files inside the root", async () => {
    expect(await ws.write("index.html", "<h1>Hi</h1>")).toBe("index.html");
    await ws.write("css\\site.css", "body{}");
    expect(await ws.read("index.html")).toBe("<h1>Hi</h1>");
    expect(await ws.list()).toEqual(["css/site.css", "index.html"]);
  });

  it.each([
    ["../outside.html", /Hidden files and '..'/],
    ["/etc/passwd.txt", /Absolute paths/],
    ["C:/Windows/x.txt", /Absolute paths/],
    [".env.txt", /Hidden files/],
    ["tool.exe", /Only .html/],
    ["a|b.html", /unsupported characters/],
    ["", /Invalid path/],
    ["a\0.html", /Invalid path/],
  ])("refuses %s", async (rel, message) => {
    await expect(ws.write(rel, "x")).rejects.toThrow(message);
  });

  it("refuses files over 256 KB", async () => {
    await expect(ws.write("big.txt", "x".repeat(256 * 1024 + 1))).rejects.toThrow(/too large/);
  });

  it("returns null for a missing file", async () => {
    expect(await ws.read("missing.md")).toBeNull();
  });

  it("stops at 100 files but still allows rewriting an existing one", async () => {
    for (let i = 0; i < 100; i++) await ws.write(`f${i}.txt`, "x");
    await expect(ws.write("one-more.txt", "x")).rejects.toThrow(/Too many files/);
    await expect(ws.write("f0.txt", "updated")).resolves.toBe("f0.txt");
  });

  it("clear empties the folder", async () => {
    await ws.write("index.html", "x");
    await ws.clear();
    expect(await ws.list()).toEqual([]);
  });
});
