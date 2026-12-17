// Quality gate for the CI pipeline. Waits for SonarQube Cloud to finish the
// analysis the scanner just uploaded, reads the new-code measures for this
// pull request (or branch), checks them against quality-gate.json and fails
// the job when a condition fails.
//
// Needs SONAR_TOKEN: the short-lived token from the secretless sign-in step (never printed). Reads the analysis id
// from .scannerwork/report-task.txt, written by the SonarQube scan step.

import { appendFileSync, existsSync, readFileSync } from "node:fs";

const token = process.env.SONAR_TOKEN;
if (!token) fail("SONAR_TOKEN is not set. In CI it comes from the SonarQube secretless sign-in step.");

const reportFile = ".scannerwork/report-task.txt";
if (!existsSync(reportFile)) fail(`${reportFile} not found: run the SonarQube scan step first.`);
const report = Object.fromEntries(
  readFileSync(reportFile, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const server = report.serverUrl.replace(/\/$/, "");
const gate = JSON.parse(readFileSync("quality-gate.json", "utf8"));

async function api(path) {
  const res = await fetch(`${server}${path}`, { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`${path.split("?")[0]} answered HTTP ${res.status}`);
  return res.json();
}

function fail(message) {
  console.error(`Quality gate: ${message}`);
  process.exit(1);
}

// 1. Wait until SonarQube Cloud has processed the upload.
let task;
for (let i = 0; i < 60; i++) {
  ({ task } = await api(`/api/ce/task?id=${encodeURIComponent(report.ceTaskId)}`));
  if (task.status === "SUCCESS") break;
  if (task.status === "FAILED" || task.status === "CANCELED") fail(`analysis ${task.status.toLowerCase()}: ${task.errorMessage ?? "see SonarQube Cloud"}`);
  await new Promise((r) => setTimeout(r, 5000));
}
if (task.status !== "SUCCESS") fail("timed out waiting for SonarQube Cloud to process the analysis");

// 2. Which pull request or branch was analysed.
const scope = task.pullRequest ? `pullRequest=${encodeURIComponent(task.pullRequest)}` : `branch=${encodeURIComponent(task.branch ?? "main")}`;

// 3. Read the measures. Metric names differ between SonarQube modes, so each
//    condition lists alternatives and the first one the server knows is used.
const known = new Set((await api("/api/metrics/search?ps=500")).metrics.map((m) => m.key));
const wanted = [...new Set(gate.conditions.flatMap((c) => c.metrics).filter((k) => known.has(k)))];
const { component } = await api(`/api/measures/component?component=${encodeURIComponent(report.projectKey)}&${scope}&metricKeys=${wanted.join(",")}`);
const values = Object.fromEntries(component.measures.map((m) => [m.metric, m.period?.value ?? m.periods?.[0]?.value ?? m.value]));

// 4. Check each condition. No value means nothing to measure (for example no
//    new coverable lines, or no new hotspots), which passes, as in SonarQube.
const RATING = ["", "A", "B", "C", "D", "E"];
const rows = gate.conditions.map((c) => {
  const metric = c.metrics.find((k) => values[k] !== undefined);
  const raw = metric ? Number(values[metric]) : undefined;
  const ok = raw === undefined || (c.op === "<=" ? raw <= c.threshold : raw >= c.threshold);
  const show = (v) => (v === undefined ? "nothing to measure" : c.display === "rating" ? RATING[Math.round(v)] ?? String(v) : `${+Number(v).toFixed(1)}${c.unit ?? ""}`);
  return { ...c, metric: metric ?? c.metrics[0], value: show(raw), limit: `${c.op} ${show(c.threshold)}`, ok };
});

const failed = rows.filter((r) => !r.ok);
const where = task.pullRequest ? `pull request #${task.pullRequest}` : `branch ${task.branch ?? "main"}`;
const lines = [
  `### ${failed.length ? "❌ Quality gate failed" : "✅ Quality gate passed"} (${where})`,
  "",
  "| | Condition | Value | Required | Objective |",
  "|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.ok ? "✅" : "❌"} ${r.id} | ${r.label} (\`${r.metric}\`) | ${r.value} | ${r.limit} | ${r.objective} |`),
  "",
  `[Open the analysis in SonarQube Cloud](${report.dashboardUrl}${task.pullRequest ? `&pullRequest=${task.pullRequest}` : ""})`,
];
console.log(lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
if (failed.length) fail(`${failed.length} condition(s) failed: ${failed.map((r) => r.id).join(", ")}`);
