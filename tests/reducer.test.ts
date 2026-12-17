import { describe, expect, it } from "vitest";
import type { Memory, RunEvent, RunEventBody } from "../shared/types";
import { defaultMemory } from "../server/memory";
import { activeMs, applyEvent, initialState, reducer, type UiState } from "../web/src/state/reducer";

// The screen is rebuilt from the event list, so the same events must always
// give the same state (live view, a new tab and Replay all depend on it).

let seq = 0;
const ev = (body: RunEventBody, ts = 1000 + seq): RunEvent => ({ ...body, seq: ++seq, ts }) as RunEvent;
const play = (events: RunEvent[], s: UiState = initialState()) => reducer(s, { type: "events", events });
const memory: Memory = defaultMemory();
const start = () =>
  ev({ type: "run_started", runId: "r1", goal: "Cafe site", templateId: "landing", brain: "simulated", model: "claude-haiku-5-5", budgetUsd: 1, memory });

describe("applyEvent", () => {
  it("starts a run from a clean state", () => {
    const s = play([start()]);
    expect(s.run).toMatchObject({ runId: "r1", goal: "Cafe site", status: "running", phase: "Starting", project: undefined });
    expect(s.memory).toEqual(memory);
  });

  it("marks edit runs with the project name", () => {
    const s = play([ev({ type: "run_started", runId: "r2", goal: "g", templateId: "t", brain: "claude", model: "m", budgetUsd: 1, memory, mode: "edit" })]);
    expect(s.run?.project).toBe("project");
  });

  it("adds up how long an agent is active", () => {
    const s = play([
      start(),
      ev({ type: "agent_status", agent: "code", status: "working" }, 2000),
      ev({ type: "agent_status", agent: "code", status: "talking" }, 3000),
      ev({ type: "agent_status", agent: "code", status: "idle" }, 5000),
    ]);
    expect(s.agents.code.activeMs).toBe(3000);
    expect(activeMs(s.agents.code, 9999)).toBe(3000);
    const busy = play([ev({ type: "agent_status", agent: "qa", status: "thinking" }, 1000)], s);
    expect(activeMs(busy.agents.qa, 1500)).toBe(500);
  });

  it("counts file versions and remembers the last file", () => {
    const s = play([
      start(),
      ev({ type: "file_written", path: "index.html", content: "v1", by: "code" }),
      ev({ type: "file_written", path: "index.html", content: "v2", by: "code" }),
    ]);
    expect(s.files["index.html"]).toMatchObject({ content: "v2", versions: 2, by: "code" });
    expect(s.lastFile).toBe("index.html");
  });

  it("adds token usage per agent and in total", () => {
    const s = play([
      start(),
      ev({ type: "usage", agent: "design", inputTokens: 100, outputTokens: 50, costUsd: 0.01 }),
      ev({ type: "usage", agent: "code", inputTokens: 200, outputTokens: 70, costUsd: 0.02 }),
    ]);
    expect(s.agents.design.tokensIn).toBe(100);
    expect(s.totals).toEqual({ tokensIn: 300, tokensOut: 120, cost: 0.03 });
  });

  it("opens and closes the approval card", () => {
    const asked = play([start(), ev({ type: "approval_requested", id: "g1", gate: "design", title: "Approve the design?", summary: "s", from: "design" })]);
    expect(asked.approval?.title).toBe("Approve the design?");
    const other = play([ev({ type: "approval_resolved", id: "zz", approved: true })], asked);
    expect(other.approval?.id).toBe("g1");
    const done = play([ev({ type: "approval_resolved", id: "g1", approved: false, reason: "too dark" })], asked);
    expect(done.approval).toBeNull();
    expect(done.messages.at(-1)?.text).toBe('You rejected: "too dark"');
  });

  it("shows the budget pause and the resume", () => {
    const paused = play([start(), ev({ type: "run_paused", reason: "budget", detail: "Spent $1.00." })]);
    expect(paused.run).toMatchObject({ status: "paused", pauseReason: "budget" });
    expect(paused.messages.at(-1)).toMatchObject({ kind: "error", text: "Budget reached. Spent $1.00." });
    const resumed = play([ev({ type: "run_resumed" })], paused);
    expect(resumed.run?.status).toBe("running");
    expect(resumed.run?.pauseReason).toBeUndefined();
  });

  it("finishes the run and closes every active timer", () => {
    const s = play([start(), ev({ type: "agent_status", agent: "docs", status: "working" }, 2000), ev({ type: "run_finished", status: "completed" }, 4000)]);
    expect(s.run).toMatchObject({ status: "completed", phase: "Shipped", endedAt: 4000 });
    expect(s.agents.docs.activeMs).toBe(2000);
    expect(s.messages.at(-1)?.text).toBe("Run complete. Project shipped.");
  });

  it("keeps at most 600 chat messages", () => {
    const events = [start()];
    for (let i = 0; i < 650; i++) events.push(ev({ type: "message", from: "lead", to: "all", text: `m${i}` }));
    const s = play(events);
    expect(s.messages).toHaveLength(600);
    expect(s.messages.at(-1)?.text).toBe("m649");
    expect(s.agents.lead.lastSpokeAt).toBeDefined();
  });

  it("records handoffs, budget changes and errors in the chat", () => {
    const s = play([
      start(),
      ev({ type: "handoff", from: "design", to: "code", what: "the design spec" }),
      ev({ type: "budget_changed", budgetUsd: 2.5 }),
      ev({ type: "error", message: "API overloaded" }),
    ]);
    expect(s.handoffs.design).toMatchObject({ to: "code", what: "the design spec" });
    expect(s.run?.budgetUsd).toBe(2.5);
    expect(s.messages.slice(-3).map((m) => m.text)).toEqual(["Mira handed the design spec to Kai", "Budget set to $2.50.", "API overloaded"]);
  });
});

describe("reducer", () => {
  it("shows an opened project as the boss's files", () => {
    const s = reducer(initialState(), { type: "opened", files: [{ path: "index.html", content: "<p>x</p>" }] });
    expect(s.files["index.html"]).toMatchObject({ by: "user", versions: 1 });
    expect(s.lastFile).toBe("index.html");
  });

  it("resets to a fresh state with the given memory", () => {
    const s = reducer(play([start()]), { type: "reset", memory });
    expect(s.run).toBeNull();
    expect(s.memory).toEqual(memory);
  });

  it("applyEvent is pure", () => {
    const before = initialState();
    const snapshot = structuredClone(before);
    applyEvent(before, start());
    expect(before).toEqual(snapshot);
  });
});
