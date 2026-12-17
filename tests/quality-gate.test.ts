import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import gate from "../quality-gate.json";
import { check, main, readReport, Stop, summary } from "../scripts/quality-gate.mjs";

// The pipeline's quality gate (SQA plan v1, section 10). These tests are the
// evidence that every gate condition fails the build one step past its
// threshold, and that the script fails safe when SonarQube Cloud misbehaves.

type Measures = Record<string, string>;
const PASSING: Measures = {
  new_line_coverage: "80.0",
  new_duplicated_lines_density: "3.0",
  new_reliability_rating: "1.0",
  new_security_rating: "1.0",
  new_maintainability_rating: "1.0",
  new_blocker_violations: "0",
  new_critical_violations: "0",
  new_security_hotspots_reviewed: "100.0",
};
// One step past each threshold.
const FAILING: Record<string, Measures> = {
  QG1: { new_line_coverage: "79.9" },
  QG2: { new_duplicated_lines_density: "3.1" },
  QG3: { new_reliability_rating: "2.0" },
  QG4: { new_security_rating: "2.0" },
  QG5: { new_maintainability_rating: "2.0" },
  QG6: { new_blocker_violations: "1" },
  QG7: { new_critical_violations: "1" },
  QG8: { new_security_hotspots_reviewed: "99.0" },
};
const ALL_METRICS = new Set(gate.conditions.flatMap((c) => c.metrics));

let dir: string;
let reportFile: string;
let summaryFile: string;

function writeReport(lines: Record<string, string>) {
  writeFileSync(reportFile, Object.entries(lines).map(([k, v]) => `${k}=${v}`).join("\n"));
}

// A stand-in for SonarQube Cloud's web API.
function fakeSonar({ statuses = ["SUCCESS"], task = { pullRequest: "7" } as Record<string, string>, measures = PASSING, known = ALL_METRICS, httpStatus = 200 } = {}) {
  const queue = [...statuses];
  const urls: string[] = [];
  const fetch = vi.fn(async (url: URL) => {
    urls.push(url.toString());
    if (httpStatus !== 200) return { ok: false, status: httpStatus, body: { cancel: async () => {} } };
    let json: unknown;
    if (url.pathname === "/api/ce/task") json = { task: { status: queue.length > 1 ? queue.shift() : queue[0], ...task } };
    else if (url.pathname === "/api/metrics/search") json = { metrics: [...known].map((key) => ({ key })) };
    else json = { component: { measures: Object.entries(measures).map(([metric, value]) => ({ metric, periods: [{ index: 1, value }] })) } };
    return { ok: true, status: 200, json: async () => json };
  });
  vi.stubGlobal("fetch", fetch);
  return urls;
}

const run = () => main({ token: "test-token", reportFile, summaryFile, pollMs: 0, tries: 3 });

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "gate-"));
  reportFile = join(dir, "report-task.txt");
  summaryFile = join(dir, "summary.md");
  writeReport({ projectKey: "DevLa1th_ai-agents", serverUrl: "https://sonarcloud.io", ceTaskId: "AZ-1" });
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  process.exitCode = 0;
});

describe("quality gate conditions", () => {
  it("has the eight conditions of the gate", () => {
    expect(gate.conditions.map((c) => c.id)).toEqual(Object.keys(FAILING));
  });

  it("passes when every value is exactly at its threshold", () => {
    expect(check(gate.conditions, ALL_METRICS, PASSING).every((r) => r.ok)).toBe(true);
  });

  it.each(Object.entries(FAILING))("%s fails one step past its threshold", (id, change) => {
    const rows = check(gate.conditions, ALL_METRICS, { ...PASSING, ...change });
    expect(rows.filter((r) => !r.ok).map((r) => r.id)).toEqual([id]);
  });

  it("passes a condition with nothing to measure, like SonarQube", () => {
    const { new_line_coverage: _, ...rest } = PASSING;
    const row = check(gate.conditions, ALL_METRICS, rest).find((r) => r.id === "QG1")!;
    expect(row).toMatchObject({ ok: true, value: "nothing to measure" });
  });

  it("fails a condition whose metric the server does not know", () => {
    const known = new Set([...ALL_METRICS].filter((k) => k !== "new_security_rating"));
    const row = check(gate.conditions, known, PASSING).find((r) => r.id === "QG4")!;
    expect(row).toMatchObject({ ok: false, value: "metric not available" });
  });

  it("uses the alternative metric when the first one is not known", () => {
    const known = new Set([...ALL_METRICS].filter((k) => k !== "new_line_coverage"));
    const row = check(gate.conditions, known, { ...PASSING, new_coverage: "50.0" }).find((r) => r.id === "QG1")!;
    expect(row).toMatchObject({ metric: "new_coverage", ok: false, value: "50%" });
  });

  it("shows ratings as letters and percentages with a unit", () => {
    const rows = check(gate.conditions, ALL_METRICS, { ...PASSING, new_security_rating: "3.0" });
    expect(rows.find((r) => r.id === "QG4")).toMatchObject({ value: "C", limit: "<= A" });
    expect(rows.find((r) => r.id === "QG1")).toMatchObject({ value: "80%", limit: ">= 80%" });
  });

  it("writes a table with a link to the pull request's analysis", () => {
    const text = summary(check(gate.conditions, ALL_METRICS, PASSING), 7);
    expect(text).toContain("✅ Quality gate passed (pull request #7)");
    expect(text).toContain("https://sonarcloud.io/dashboard?id=DevLa1th_ai-agents&pullRequest=7");
    expect(summary([], Number.NaN)).toContain("(branch analysis)");
  });
});

describe("quality gate run", () => {
  it("passes and writes the step summary when every condition holds", async () => {
    const urls = fakeSonar();
    await expect(run()).resolves.toHaveLength(8);
    expect(process.exitCode).toBe(0);
    expect(readFileSync(summaryFile, "utf8")).toContain("✅ Quality gate passed (pull request #7)");
    expect(urls.every((u) => u.startsWith("https://sonarcloud.io/api/"))).toBe(true);
    expect(urls.at(-1)).toContain("component=DevLa1th_ai-agents&pullRequest=7&metricKeys=");
  });

  it("fails the build when a condition fails", async () => {
    fakeSonar({ measures: { ...PASSING, new_line_coverage: "40.0" } });
    await expect(run()).rejects.toThrow("1 condition(s) failed: QG1");
    expect(process.exitCode).toBe(1);
    expect(readFileSync(summaryFile, "utf8")).toContain("❌ QG1");
  });

  it("waits while the analysis is still being processed", async () => {
    const urls = fakeSonar({ statuses: ["PENDING", "IN_PROGRESS", "SUCCESS"] });
    await expect(run()).resolves.toBeDefined();
    expect(urls.filter((u) => u.includes("/api/ce/task")).length).toBe(3);
  });

  it("checks a branch analysis by branch name", async () => {
    const urls = fakeSonar({ task: { branch: "main" } });
    await run();
    expect(urls.at(-1)).toContain("&branch=main&");
  });

  it.each([
    ["no token", () => main({ token: "", reportFile, summaryFile }), "SONAR_TOKEN is not set"],
    ["an analysis that failed", () => (fakeSonar({ statuses: ["FAILED"] }), run()), "the analysis failed"],
    ["an analysis that was canceled", () => (fakeSonar({ statuses: ["CANCELED"] }), run()), "the analysis was canceled"],
    ["an analysis that never finishes", () => (fakeSonar({ statuses: ["PENDING"] }), run()), "timed out"],
    ["an error from SonarQube Cloud", () => (fakeSonar({ httpStatus: 401 }), run()), "answered HTTP 401"],
  ])("fails safe on %s", async (_name, start, message) => {
    await expect(start()).rejects.toThrow(message);
    expect(process.exitCode).toBe(1);
  });
});

describe("scanner report", () => {
  it("returns the URL-encoded analysis id", () => {
    writeReport({ projectKey: "DevLa1th_ai-agents", serverUrl: "https://sonarcloud.io/", ceTaskId: "a&b" });
    expect(readReport(reportFile)).toBe("a%26b");
  });

  it.each([
    ["is missing", () => rmSync(reportFile), "not found"],
    ["names another server", () => writeReport({ projectKey: "DevLa1th_ai-agents", serverUrl: "https://evil.example", ceTaskId: "x" }), "did not go to"],
    ["names another project", () => writeReport({ projectKey: "Other", serverUrl: "https://sonarcloud.io", ceTaskId: "x" }), "was not for"],
    ["has no analysis id", () => writeReport({ projectKey: "DevLa1th_ai-agents", serverUrl: "https://sonarcloud.io" }), "no analysis id"],
  ])("is refused when it %s", (_name, change, message) => {
    change();
    expect(() => readReport(reportFile)).toThrow(Stop);
    expect(() => readReport(reportFile)).toThrow(message);
  });
});
