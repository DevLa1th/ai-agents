// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { RunEvent, RunEventBody } from "../shared/types";
import { defaultMemory } from "../server/memory";
import { PreviewPanel } from "../web/src/components/PreviewPanel";
import { TopBar } from "../web/src/components/TopBar";
import { Office } from "../web/src/office/Office";
import Office3D from "../web/src/office/Office3D";
import { initialState, reducer, type FileState } from "../web/src/state/reducer";

// The screens changed by defect #17 (first analysis of main): the model picker keeps only a
// model the server offers, file lists come out in one order, and the office overlays attach
// their anchors through ref callbacks. Rendered in jsdom: no browser, no WebGL.

const zip = vi.hoisted(() => ({ entries: [] as { name: string; data: unknown }[] }));
vi.mock("../web/src/lib/zip", () => ({
  makeZip: (entries: { name: string; data: unknown }[]) => {
    zip.entries = entries;
    return new Uint8Array();
  },
  saveFile: async () => {},
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(() => {
  // jsdom draws nothing: a 2D context that accepts every call, and no WebGL (as on a machine without a GPU).
  const sink: object = new Proxy(function () {}, { get: () => sink, apply: () => sink, set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) => (kind === "2d" ? sink : null)) as never);
  vi.stubGlobal("requestAnimationFrame", () => 0);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

let root: Root | null = null;
let host: HTMLElement;

function render(ui: ReactNode) {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root!.render(ui));
  return host;
}

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host?.remove();
  localStorage.clear();
});

function choose(select: HTMLSelectElement, value: string) {
  act(() => {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

const models = [
  { id: "claude-haiku-5-5", label: "Haiku 5.5", inputUsd: 0.1, outputUsd: 0.5 },
  { id: "claude-sonnet-5-5", label: "Sonnet 5.5", inputUsd: 2, outputUsd: 10 },
];

function topBar() {
  const noop = () => {};
  return render(
    <TopBar
      state={initialState()}
      info={{ brain: "simulated", model: "claude-haiku-5-5", models, templates: [], defaultBudgetUsd: 1 }}
      conn="open"
      replaying={false}
      send={noop}
      onOpenReplay={noop}
      staged={null}
      onOpened={noop}
      toast={noop}
      reducedMotion={false}
      onToggleMotion={noop}
    />,
  );
}

describe("model picker (defect #17, S8475)", () => {
  it("keeps a model the server offers", () => {
    const select = topBar().querySelector<HTMLSelectElement>("#model")!;
    choose(select, "claude-sonnet-5-5");
    expect(localStorage.getItem("ao.model")).toBe("claude-sonnet-5-5");
    expect(select.value).toBe("claude-sonnet-5-5");
  });

  it("ignores a value the server did not offer", () => {
    const select = topBar().querySelector<HTMLSelectElement>("#model")!;
    const forged = document.createElement("option");
    forged.value = "<img src=x onerror=alert(1)>";
    select.append(forged);
    choose(select, forged.value);
    expect(localStorage.getItem("ao.model")).toBeNull();
  });
});

const file = (content: string, by: FileState["by"] = "code"): FileState => ({ content, by, ts: 1, versions: 1 });

describe("file lists in one order (defect #17, S2871)", () => {
  it("lists the files alphabetically, whatever their case", () => {
    const el = render(
      <PreviewPanel
        files={{ "script.js": file(""), "README.md": file(""), "index.html": file("<h1>Hi</h1>"), "about.html": file("") }}
        onDownload={() => {}}
        downloading={false}
        onSaveFile={() => {}}
      />,
    );
    const filesTab = [...el.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((b) => b.textContent?.startsWith("Files"))!;
    act(() => filesTab.click());
    const listed = [...el.querySelectorAll(".file-tree li")].map((li) => li.textContent ?? "");
    expect(listed.map((t) => t.match(/^[\w.]+\.(html|md|js)/)?.[0]).filter(Boolean)).toEqual(["about.html", "index.html", "README.md", "script.js"]);
  });

  it("lists the changed files of an edit run in the run report in the same order", async () => {
    const { downloadRun } = await import("../web/src/lib/exportRun");
    let seq = 0;
    const ev = (body: RunEventBody): RunEvent => ({ ...body, seq: ++seq, ts: 1000 + seq }) as RunEvent;
    const s = reducer(initialState(), {
      type: "events",
      events: [
        ev({ type: "run_started", runId: "r1", goal: "Edit", templateId: "t", brain: "simulated", model: "m", budgetUsd: 1, memory: defaultMemory(), mode: "edit" }),
        ev({ type: "file_written", path: "style.css", content: "a", by: "code" }),
        ev({ type: "file_written", path: "Index.html", content: "b", by: "code" }),
        ev({ type: "file_written", path: "about.html", content: "c", by: "code" }),
      ],
    });
    await downloadRun(s, 5000);
    const report = String(zip.entries.find((e) => e.name.endsWith("run-report.md"))?.data);
    expect(report).toContain("- about.html\n- Index.html\n- style.css");
  });
});

describe("office overlays attach their anchors", () => {
  it("2D office: one anchor per agent", () => {
    const el = render(<Office state={initialState()} now={() => 1000} reducedMotion onSelectAgent={() => {}} />);
    expect(el.querySelectorAll(".agent-anchor").length).toBe(7);
  });

  it("3D office without WebGL: reports it, and still attaches a bubble and a name tag per agent", () => {
    const onFail = vi.fn();
    const el = render(<Office3D state={initialState()} now={() => 1000} reducedMotion onSelectAgent={() => {}} onFail={onFail} />);
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(el.querySelectorAll(".agent-anchor").length).toBe(14);
  });
});
