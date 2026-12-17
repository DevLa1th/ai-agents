import { AGENTS, agentName } from "@shared/agents";
import { AGENT_IDS, type Memory, type Note } from "@shared/types";
import { activeMs, type UiState } from "../state/reducer";
import { clock, duration, tokens, usd } from "./format";
import { makeZip, saveFile, type ZipEntry } from "./zip";

// "Download" in the Files tab: everything the team made, as one .zip. Built
// from the event stream (not the disk), so it works for replays of old runs
// too, even after the workspace has been cleared for a newer run.

export async function downloadRun(s: UiState, now: number) {
  const name = s.run?.project || s.memory?.project.name || s.run?.goal || "project";
  const folder = slug(name);
  const entries: ZipEntry[] = Object.entries(s.files)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, f]) => ({ name: `${folder}/${path}`, data: f.content }));
  // An edited project unzips over the boss's own folder, so the team's extras go in a folder of their own.
  const extras = s.run?.project ? `${folder}/agent-office` : folder;

  // Iris's screenshots, one folder per review.
  const reviews = s.messages.filter((m) => m.kind === "shots");
  for (const [i, m] of reviews.entries()) {
    for (const shot of m.shots ?? []) {
      const res = await fetch(shot.src).catch(() => null);
      if (res?.ok) entries.push({ name: `${extras}/screenshots/review-${i + 1}/${shot.device}-${shot.index}.jpg`, data: new Uint8Array(await res.arrayBuffer()) });
    }
  }

  if (s.memory) entries.push({ name: `${extras}/team-notes.md`, data: teamNotes(s.memory) });
  if (s.run) entries.push({ name: `${extras}/run-report.md`, data: runReport(s, now, reviews.length) });
  await saveFile(makeZip(entries), `${folder}.zip`);
}

export function downloadFile(path: string, content: string): Promise<boolean> {
  const type = path.endsWith(".svg") ? "image/svg+xml" : path.endsWith(".html") ? "text/html" : "text/plain";
  return saveFile(new Blob([content], { type: `${type};charset=utf-8` }), path.split("/").pop() || "file.txt");
}

function slug(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "project"
  );
}

const notes = (list: Note[]) => (list.length ? list.map((n) => `- ${n.text} _(${agentName(n.by)})_`).join("\n") : "- None yet.");

function teamNotes(m: Memory): string {
  const p = m.brand.palette;
  return `# Team notes: ${m.project.name || "untitled"}

${m.project.goal ? `**Goal:** ${m.project.goal}\n` : ""}
## Brand
| Token | Value |
|---|---|
| Background | ${p.bg} |
| Surface | ${p.surface} |
| Text | ${p.text} |
| Muted | ${p.muted} |
| Accent | ${p.accent} |
| Accent 2 | ${p.accent2} |
| Font | ${m.brand.font} |
| Tone | ${m.brand.tone} |
| Corner radius | ${m.brand.radius}px |
| Heading scale | ${m.brand.headingScale} |

## Stack
${m.stack.length ? m.stack.map((s) => `- ${s}`).join("\n") : "- Not recorded."}

## Decisions
${notes(m.decisions)}

## Lessons learned
${notes(m.lessons)}

## The boss's preferences
${notes(m.preferences)}
`;
}

function runReport(s: UiState, now: number, reviews: number): string {
  const run = s.run!;
  const end = run.endedAt ?? now;
  const when = (ts: number) => `${new Date(ts).toLocaleDateString()} ${clock(ts)}`;
  const phases = s.messages.filter((m) => m.kind === "phase").map((m) => `| ${clock(m.ts)} | ${m.text} |`);
  const team = AGENT_IDS.map((id) => {
    const a = s.agents[id];
    return `| ${AGENTS[id].name} | ${AGENTS[id].role} | ${duration(activeMs(a, end))} | ${tokens(a.tokensIn)} | ${tokens(a.tokensOut)} | ${usd(a.cost)} |`;
  });
  const files = Object.entries(s.files)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, f]) => `| ${path} | ${f.versions} | ${f.by === "user" ? "You (unchanged)" : AGENTS[f.by].name} |`);
  const changed = Object.entries(s.files)
    .filter(([, f]) => f.by !== "user")
    .map(([path]) => `- ${path}`)
    .sort((a, b) => a.localeCompare(b, "en"));
  const editNote = run.project
    ? `\n## Changed files\nThe team changed or added these files in ${run.project}. Copy them back into your folder (or unzip the download over it):\n\n${changed.join("\n") || "- (none)"}\n`
    : "";
  const transcript = s.messages.map((m) => {
    if (m.kind === "phase") return `\n### ${m.text} (${clock(m.ts)})\n`;
    if (m.kind === "chat") return `**${agentName(m.from)} to ${agentName(m.to)}** (${clock(m.ts)}): ${m.text.replace(/\n/g, "  \n")}\n`;
    if (m.kind === "shots") return `_${m.text}: ${m.shots?.length ?? 0} screenshots (in screenshots/)_\n`;
    return `_${m.text}_ (${clock(m.ts)})\n`;
  });
  return `# Run report: ${run.project || s.memory?.project.name || run.goal}

- **${run.project ? "Request" : "Goal"}:** ${run.goal}
- **Started:** ${when(run.startedAt)}
- **Status:** ${run.status}${run.endedAt ? `, ${when(run.endedAt)}` : ""} (${duration(end - run.startedAt)})
- **Brain:** ${run.brain === "claude" ? `Claude (${run.model})` : "simulated"}
- **Cost:** ${usd(s.totals.cost)} for ${tokens(s.totals.tokensIn)} tokens in and ${tokens(s.totals.tokensOut)} out
- **Visual reviews:** ${reviews}
${editNote}
## Timeline
| Time | Step |
|---|---|
${phases.join("\n")}

## The team
| Agent | Role | Active time | Tokens in | Tokens out | Cost |
|---|---|---|---|---|---|
${team.join("\n")}

## Files
| File | Versions | Last written by |
|---|---|---|
${files.join("\n") || "| (none) | | |"}

## Transcript
${transcript.join("\n")}
`;
}
