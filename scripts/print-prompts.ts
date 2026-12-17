// Writes agent-prompts.md: every agent's system prompt and every task prompt,
// rendered by the same code the app uses, so the document can't drift from it.
//
//   npm run prompts

import { writeFileSync } from "node:fs";
import path from "node:path";
import { AGENTS } from "../shared/agents";
import { AGENT_IDS, type AgentId } from "../shared/types";
import { defaultMemory } from "../server/memory";
import { ROOT } from "../server/config";
import { AGENT_TOOLS, MAX_TOKENS, MAX_TURNS, TASK_EFFORT, TOOLS, taskEffort } from "../server/brains/claude";
import { systemPrompt, taskInstructions, taskPrompt } from "../server/brains/prompts";
import type { BrainContext, ExistingProject, Task } from "../server/brains/types";

const FINDINGS = ["{FINDING 1}", "{FINDING 2}"];

/** Who does which task, with the placeholder values used to render it. */
const TASKS: Array<{ agent: AgentId | "any"; task: Task; when: string }> = [
  { agent: "lead", task: { kind: "kickoff" }, when: "First step of every run." },
  { agent: "lead", task: { kind: "triage", text: "{COMMENT}" }, when: "The boss sends a comment to everyone; Ada decides who handles it." },
  { agent: "lead", task: { kind: "wrapup" }, when: "After the boss gives final sign-off." },
  { agent: "design", task: { kind: "design", attempt: 1 }, when: "Design step. After a rejection the same prompt starts with the boss's feedback." },
  { agent: "code", task: { kind: "build" }, when: "After the boss approves the design." },
  { agent: "code", task: { kind: "fix", findings: FINDINGS }, when: "Rex failed the security review." },
  { agent: "code", task: { kind: "polish" }, when: "After security passes." },
  { agent: "code", task: { kind: "visual_fix", findings: FINDINGS }, when: "Iris failed the visual review." },
  { agent: "code", task: { kind: "qa_fix", findings: FINDINGS }, when: "Quinn failed QA." },
  { agent: "code", task: { kind: "revise", feedback: "{FEEDBACK}", gate: "code_ready" }, when: "The boss rejects the build or the final result." },
  { agent: "security", task: { kind: "review", attempt: 1 }, when: "After the boss sends the build to review (repeats after each fix, up to 3 rounds)." },
  { agent: "visual", task: { kind: "visual_review", attempt: 1 }, when: "After polish (up to 2 rounds; later rounds start by re-checking earlier findings)." },
  { agent: "qa", task: { kind: "test", attempt: 1 }, when: "After the visual review (up to 3 rounds)." },
  { agent: "docs", task: { kind: "docs" }, when: "After QA passes. After a final-gate rejection the prompt starts with the boss's feedback." },
  { agent: "any", task: { kind: "comment", text: "{COMMENT}" }, when: "The boss messages this agent directly." },
  { agent: "any", task: { kind: "followup", instruction: "{INSTRUCTION}", from: "design" }, when: "A teammate asks for a follow-up change (shown here as coming from Mira)." },
];

/** Edit runs (the boss opened an existing project): the steps that differ from a new project. */
const EDIT_TASKS: Array<{ agent: AgentId; task: Task; when: string }> = [
  { agent: "lead", task: { kind: "kickoff" }, when: "First step of an edit run, after the boss's files are copied in." },
  { agent: "design", task: { kind: "survey" }, when: "Instead of the design step: record how the site already looks." },
  { agent: "code", task: { kind: "edit" }, when: "Instead of the build: make the changes the boss asked for." },
  { agent: "security", task: { kind: "review", attempt: 1 }, when: "After the boss sends the changes to review." },
  { agent: "visual", task: { kind: "visual_review", attempt: 1 }, when: "After security passes (there is no polish step in edit runs)." },
  { agent: "qa", task: { kind: "test", attempt: 1 }, when: "After the visual review." },
  { agent: "docs", task: { kind: "docs" }, when: "After QA passes." },
];
const EXAMPLE_PROJECT: ExistingProject = { name: "{PROJECT}", skipped: ["img/logo.png", "fonts/brand.woff2"] };

function ctxFor(agent: AgentId, task: Task, goal = "{GOAL}", project?: ExistingProject): BrainContext {
  return {
    project,
    runId: "run_example",
    goal,
    templateId: "custom",
    agent,
    task,
    getMemory: () => defaultMemory(),
    readFile: async () => null,
    listFiles: async () => [],
    recentMessages: () => [],
    lookAtPage: async () => {
      throw new Error("not used");
    },
    canLook: true,
    sleep: async () => {},
    signal: new AbortController().signal,
  };
}

const fence = (text: string, lang = "text") => "```" + lang + "\n" + text + "\n```";
const name = (id: AgentId | "any") => (id === "any" ? "Any agent" : `${AGENTS[id].name}, ${AGENTS[id].role}`);

const out: string[] = [];
out.push(`# AgentOffice: the agents' prompts

This file is generated from the code by \`npm run prompts\` (scripts/print-prompts.ts). Don't edit it by hand: change \`server/brains/prompts.ts\` (the prompts), \`shared/agents.ts\` (names, roles, personalities) or \`server/brains/claude.ts\` (tools, effort), then run the script again.

Every agent is made of two prompts:

1. A **system prompt** that says who the agent is, the team rules and the quality bar. It is the same for all seven agents except for the name, role and personality, and it never changes during a run (so it is cached).
2. A **task prompt** for the step the agent is on right now (design, build, review and so on), wrapped with the project's current state.

For how the agents fit together (pipeline, inputs, outputs, API), see [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 1. The team at a glance

| Agent | id | Role | Tasks | Tools |
|---|---|---|---|---|`);
for (const id of AGENT_IDS) {
  const tasks = [...new Set([...TASKS, ...EDIT_TASKS].filter((t) => t.agent === id).map((t) => t.task.kind))].join(", ") || "comments";
  out.push(`| **${AGENTS[id].name}** | \`${id}\` | ${AGENTS[id].role} | ${tasks} | ${AGENT_TOOLS[id].map((t) => `\`${t}\``).join(", ")} |`);
}
out.push(`
Each API request allows up to ${MAX_TOKENS.toLocaleString("en-US")} output tokens, and each task up to ${MAX_TURNS} replies.

---

## 2. System prompts (one per agent)
`);
for (const id of AGENT_IDS) out.push(`### ${name(id)}\n\n${fence(systemPrompt(id))}\n`);

out.push(`---

## 3. Task prompts

Placeholders in braces: \`{GOAL}\` is the boss's goal, \`{COMMENT}\` a boss message, \`{FEEDBACK}\` a rejection reason, \`{FINDING n}\` one problem a reviewer reported, \`{INSTRUCTION}\` a teammate's request. "Effort" is how hard the model thinks on that task (\`output_config.effort\`; \`CLAUDE_EFFORT\` in .env overrides it for every task).
`);
for (const t of TASKS) {
  const agent: AgentId = t.agent === "any" ? "code" : t.agent;
  out.push(`### ${name(t.agent)}: \`${t.task.kind}\`\n\n${t.when} Effort: **${TASK_EFFORT[t.task.kind]}**.\n\n${fence(taskInstructions(ctxFor(agent, t.task)))}\n`);
}

const example = await taskPrompt(ctxFor("design", { kind: "design", attempt: 1 }, "Build a landing page for a coffee shop called Bean There."));
out.push(`---

## 4. How a task prompt is delivered

The task instructions are wrapped with the project's current state and sent as the first user message of a fresh conversation (one conversation per task). The memory shown is what a brand-new project starts with; during a run it holds the real brand tokens, decisions, lessons and preferences, and the chat holds the last 15 messages.

${fence(example, "xml")}

---

## 5. The tools

The model calls these through the Claude Messages API's tool use. The app runs each call and sends back the result.

| Tool | Used by | What it does |
|---|---|---|`);
for (const [tool, def] of Object.entries(TOOLS)) {
  const users = AGENT_IDS.filter((id) => AGENT_TOOLS[id].includes(tool)).map((id) => AGENTS[id].name);
  out.push(`| \`${tool}\` | ${users.length === AGENT_IDS.length ? "everyone" : users.join(", ")} | ${(def.description ?? "").replace(/\|/g, "\\|")} |`);
}
out.push(`
To use a prompt outside AgentOffice (a Claude chat, a Project, your own code), give it matching tools or remove the lines that mention them.

---

## 6. Editing an existing project

When the boss opens a project folder ("Open project", then "Start edits"), the run changes that site instead of building a new one. The steps are: kickoff, design survey, changes, code gate, security, visual and QA reviews (with fixes), docs, final sign-off. There is no design mockup, design gate or polish step, so the boss approves twice instead of three times. Comments, follow-ups and fix tasks use the same prompts as above.

### System prompt in edit runs

Every agent's system prompt swaps its project rules for these (shown for Kai; the other agents differ only in name, role and personality, as in section 2):

${fence(systemPrompt("code", EXAMPLE_PROJECT))}

### Task prompts in edit runs

\`{PROJECT}\` is the folder's name and \`{GOAL}\` is what the boss asked to change.
`);
for (const t of EDIT_TASKS) {
  const ctx = ctxFor(t.agent, t.task, "{GOAL}", EXAMPLE_PROJECT);
  out.push(`#### ${name(t.agent)}: \`${t.task.kind}\`\n\n${t.when} Effort: **${taskEffort(ctx)}**.\n\n${fence(taskInstructions(ctx))}\n`);
}
const editExample = await taskPrompt(ctxFor("code", { kind: "edit" }, "Add a dark mode button to the header.", EXAMPLE_PROJECT));
out.push(`### How an edit task prompt is delivered

The boss's request and the files that weren't copied (images, fonts and anything over the size limits) are part of every task prompt in an edit run:

${fence(editExample, "xml")}
`);

writeFileSync(path.join(ROOT, "agent-prompts.md"), out.join("\n"), "utf8");
console.log("Wrote agent-prompts.md");
