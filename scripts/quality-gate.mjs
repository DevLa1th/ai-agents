// Quality gate for the CI pipeline. Waits for SonarQube Cloud to finish the
// analysis the scanner just uploaded, reads the new-code measures for this
// pull request (or branch), checks them against quality-gate.json and fails
// the job when a condition fails.
//
// Needs SONAR_TOKEN: the short-lived token from the secretless sign-in step
// (never printed). Reads the analysis id from .scannerwork/report-task.txt,
// written by the SonarQube scan step. Tested by tests/quality-gate.test.ts.
//
// Nothing read from the report file or the API decides where requests go or
// is printed as is (defect #11): the server and project are fixed, ids are
// URL-encoded, and only numbers and our own text reach the log.

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import gateFile from "../quality-gate.json" with { type: "json" };

// SonarQube Cloud, EU region, where the devla1th organization lives, and this
// repository's project there (the same key as in sonar-project.properties).
export const SERVER = "https://sonarcloud.io";
export const PROJECT = "DevLa1th_ai-agents";
const REPORT_FILE = ".scannerwork/report-task.txt";
const RATING = ["", "A", "B", "C", "D", "E"];

// Stops the run with exit code 1. No process.exit(): on Windows, exiting while
// fetch still holds a connection crashes Node instead of returning 1.
export class Stop extends Error {}
function fail(message) {
  console.error(`Quality gate: ${message}`);
  process.exitCode = 1;
  throw new Stop(message);
}

async function api(path, token) {
  const res = await fetch(new URL(path, SERVER), { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) {
    await res.body?.cancel();
    fail(`SonarQube Cloud answered HTTP ${res.status}.`);
  }
  return res.json();
}

export function readReport(file = REPORT_FILE) {
  if (!existsSync(file)) fail(`${REPORT_FILE} not found: run the SonarQube scan step first.`);
  const report = Object.fromEntries(
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.includes("="))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );
  if ((report.serverUrl ?? "").replace(/\/$/, "") !== SERVER) fail(`the scan did not go to ${SERVER}.`);
  if (report.projectKey !== PROJECT) fail(`the scan was not for the ${PROJECT} project.`);
  if (!report.ceTaskId) fail(`${REPORT_FILE} has no analysis id.`);
  return encodeURIComponent(report.ceTaskId);
}

// Waits until SonarQube Cloud has processed the upload (5 minutes at most).
export async function waitForAnalysis(taskId, token, { tries = 60, pollMs = 5000 } = {}) {
  for (let i = 0; i < tries; i++) {
    const { task } = await api(`/api/ce/task?id=${taskId}`, token);
    if (task.status === "SUCCESS") return task;
    if (task.status === "FAILED") fail("the analysis failed: see the project in SonarQube Cloud.");
    if (task.status === "CANCELED") fail("the analysis was canceled.");
    await new Promise((r) => setTimeout(r, pollMs));
  }
  fail("timed out waiting for SonarQube Cloud to process the analysis.");
}

// Checks each condition against the measured values. A condition whose metric
// the server does not know fails: a renamed metric must not let code through.
// A known metric with no value means nothing to measure (for example no new
// coverable lines, or no new hotspots), which passes, as in SonarQube.
/** @returns {Array<{ id: string, label: string, source: string, metric: string, value: string, limit: string, ok: boolean }>} */
export function check(conditions, known, values) {
  return conditions.map((c) => {
    const show = (v) => (v === undefined ? "nothing to measure" : c.display === "rating" ? RATING[Math.round(v)] ?? String(v) : `${+v.toFixed(1)}${c.unit ?? ""}`);
    const limit = `${c.op} ${show(c.threshold)}`;
    const available = c.metrics.filter((k) => known.has(k));
    if (!available.length) return { ...c, metric: c.metrics[0], value: "metric not available", limit, ok: false };
    const metric = available.find((k) => values[k] !== undefined) ?? available[0];
    const raw = values[metric] === undefined ? undefined : Number(values[metric]);
    const ok = raw === undefined || (c.op === "<=" ? raw <= c.threshold : raw >= c.threshold);
    return { ...c, metric, value: show(raw), limit, ok };
  });
}

// The step summary shown on the pipeline run (and printed to the log).
export function summary(rows, pr) {
  const failed = rows.filter((r) => !r.ok).length;
  return [
    `### ${failed ? "❌ Quality gate failed" : "✅ Quality gate passed"} (${pr > 0 ? `pull request #${pr}` : "branch analysis"})`,
    "",
    "| | Condition | Value | Required | Source |",
    "|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.ok ? "✅" : "❌"} ${r.id} | ${r.label} (\`${r.metric}\`) | ${r.value} | ${r.limit} | ${r.source} |`),
    "",
    `[Open the analysis in SonarQube Cloud](${SERVER}/dashboard?id=${PROJECT}${pr > 0 ? `&pullRequest=${pr}` : ""})`,
  ].join("\n");
}

/**
 * @param {{ token?: string, reportFile?: string, summaryFile?: string, gate?: typeof gateFile, tries?: number, pollMs?: number }} [options]
 *   Tests pass their own values; in CI everything comes from the defaults.
 */
export async function main({
  token = process.env.SONAR_TOKEN,
  reportFile = REPORT_FILE,
  summaryFile = process.env.GITHUB_STEP_SUMMARY,
  gate = gateFile,
  tries,
  pollMs,
} = {}) {
  if (!token) fail("SONAR_TOKEN is not set. In CI it comes from the SonarQube secretless sign-in step.");
  const task = await waitForAnalysis(readReport(reportFile), token, { tries, pollMs });

  // Which pull request or branch was analysed. A pull request is a number;
  // a branch name is only sent back to the API, never printed.
  const pr = Number.parseInt(task.pullRequest ?? "", 10);
  const scope = pr > 0 ? `pullRequest=${pr}` : `branch=${encodeURIComponent(task.branch ?? "main")}`;

  const known = new Set((await api("/api/metrics/search?ps=500", token)).metrics.map((m) => m.key));
  const wanted = [...new Set(gate.conditions.flatMap((c) => c.metrics).filter((k) => known.has(k)))];
  const { component } = await api(`/api/measures/component?component=${PROJECT}&${scope}&metricKeys=${wanted.join(",")}`, token);
  const values = Object.fromEntries(component.measures.map((m) => [m.metric, m.period?.value ?? m.periods?.[0]?.value ?? m.value]));

  const rows = check(gate.conditions, known, values);
  const text = summary(rows, pr);
  console.log(text);
  if (summaryFile) appendFileSync(summaryFile, text + "\n");
  const failed = rows.filter((r) => !r.ok);
  if (failed.length) fail(`${failed.length} condition(s) failed: ${failed.map((r) => r.id).join(", ")}`);
  return rows;
}

// Runs only when started as `node scripts/quality-gate.mjs`, not when a test imports it.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main();
  } catch (err) {
    if (!(err instanceof Stop)) throw err;
  }
}
