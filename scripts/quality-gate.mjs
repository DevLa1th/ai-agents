// Quality gate for the CI pipeline. Waits for SonarQube Cloud to finish the
// analysis the scanner just uploaded, reads the new-code measures for this
// pull request (or branch), checks them against quality-gate.json and fails
// the job when a condition fails.
//
// Needs SONAR_TOKEN: the short-lived token from the secretless sign-in step
// (never printed). Reads the analysis id from .scannerwork/report-task.txt,
// written by the SonarQube scan step.
//
// Nothing read from the report file or the API decides where requests go or
// is printed as is (defect #11): the server is fixed, ids are URL-encoded, and
// only numbers and our own text reach the log.

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import gate from "../quality-gate.json" with { type: "json" };

// SonarQube Cloud, EU region, where the devla1th organization lives, and this
// repository's project there (the same key as in sonar-project.properties).
const SERVER = "https://sonarcloud.io";
const PROJECT = "DevLa1th_ai-agents";
const REPORT_FILE = ".scannerwork/report-task.txt";
const RATING = ["", "A", "B", "C", "D", "E"];
const token = process.env.SONAR_TOKEN;

// Stops the run with exit code 1. No process.exit(): on Windows, exiting while
// fetch still holds a connection crashes Node instead of returning 1.
class Stop extends Error {}
function fail(message) {
  console.error(`Quality gate: ${message}`);
  process.exitCode = 1;
  throw new Stop(message);
}

async function api(path) {
  const res = await fetch(new URL(path, SERVER), { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) {
    await res.body?.cancel();
    fail(`SonarQube Cloud answered HTTP ${res.status}.`);
  }
  return res.json();
}

function readReport() {
  if (!existsSync(REPORT_FILE)) fail(`${REPORT_FILE} not found: run the SonarQube scan step first.`);
  const report = Object.fromEntries(
    readFileSync(REPORT_FILE, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.includes("="))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );
  if ((report.serverUrl ?? "").replace(/\/$/, "") !== SERVER) fail(`the scan did not go to ${SERVER}.`);
  if (report.projectKey !== PROJECT) fail(`the scan was not for the ${PROJECT} project.`);
  if (!report.ceTaskId) fail(`${REPORT_FILE} has no analysis id.`);
  return encodeURIComponent(report.ceTaskId);
}

// 1. Wait until SonarQube Cloud has processed the upload.
async function waitForAnalysis(taskId) {
  for (let i = 0; i < 60; i++) {
    const { task } = await api(`/api/ce/task?id=${taskId}`);
    if (task.status === "SUCCESS") return task;
    if (task.status === "FAILED") fail("the analysis failed: see the project in SonarQube Cloud.");
    if (task.status === "CANCELED") fail("the analysis was canceled.");
    await new Promise((r) => setTimeout(r, 5000));
  }
  fail("timed out waiting for SonarQube Cloud to process the analysis.");
}

async function main() {
  if (!token) fail("SONAR_TOKEN is not set. In CI it comes from the SonarQube secretless sign-in step.");
  const taskId = readReport();
  const task = await waitForAnalysis(taskId);

  // 2. Which pull request or branch was analysed. A pull request is a number;
  //    a branch name is only sent back to the API, never printed.
  const pr = Number.parseInt(task.pullRequest ?? "", 10);
  const scope = pr > 0 ? `pullRequest=${pr}` : `branch=${encodeURIComponent(task.branch ?? "main")}`;

  // 3. Read the measures. Metric names differ between SonarQube modes, so each
  //    condition lists alternatives and the first one the server knows is used.
  const known = new Set((await api("/api/metrics/search?ps=500")).metrics.map((m) => m.key));
  const wanted = [...new Set(gate.conditions.flatMap((c) => c.metrics).filter((k) => known.has(k)))];
  const { component } = await api(`/api/measures/component?component=${PROJECT}&${scope}&metricKeys=${wanted.join(",")}`);
  const values = Object.fromEntries(component.measures.map((m) => [m.metric, m.period?.value ?? m.periods?.[0]?.value ?? m.value]));

  // 4. Check each condition. No value means nothing to measure (for example no
  //    new coverable lines, or no new hotspots), which passes, as in SonarQube.
  const rows = gate.conditions.map((c) => {
    const metric = c.metrics.find((k) => values[k] !== undefined);
    const raw = metric ? Number(values[metric]) : undefined;
    const ok = raw === undefined || (c.op === "<=" ? raw <= c.threshold : raw >= c.threshold);
    const show = (v) => (v === undefined || Number.isNaN(v) ? "nothing to measure" : c.display === "rating" ? RATING[Math.round(v)] ?? String(v) : `${+Number(v).toFixed(1)}${c.unit ?? ""}`);
    return { ...c, metric: metric ?? c.metrics[0], value: show(raw), limit: `${c.op} ${show(c.threshold)}`, ok };
  });

  const failed = rows.filter((r) => !r.ok);
  const where = pr > 0 ? `pull request #${pr}` : "branch analysis";
  const lines = [
    `### ${failed.length ? "❌ Quality gate failed" : "✅ Quality gate passed"} (${where})`,
    "",
    "| | Condition | Value | Required | Objective |",
    "|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.ok ? "✅" : "❌"} ${r.id} | ${r.label} (\`${r.metric}\`) | ${r.value} | ${r.limit} | ${r.objective} |`),
    "",
    `[Open the analysis in SonarQube Cloud](${SERVER}/dashboard?id=${PROJECT}${pr > 0 ? `&pullRequest=${pr}` : ""})`,
  ];
  console.log(lines.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
  if (failed.length) fail(`${failed.length} condition(s) failed: ${failed.map((r) => r.id).join(", ")}`);
}

try {
  await main();
} catch (err) {
  if (!(err instanceof Stop)) throw err;
}
