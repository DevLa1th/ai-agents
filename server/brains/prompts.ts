import { AGENTS, agentName } from "../../shared/agents";
import type { AgentId } from "../../shared/types";
import type { BrainContext } from "./types";

export function systemPrompt(agent: AgentId): string {
  const me = AGENTS[agent];
  const team = Object.values(AGENTS)
    .map((a) => `- ${a.name} (id "${a.id}"): ${a.role}`)
    .join("\n");
  return `You are ${me.name}, the ${me.role} on a small software team inside AgentOffice, an app where a human "boss" watches the team build a project live.

Personality: ${me.personality}

Team:
${team}
The human boss can be addressed as "user".

How you work:
- You act only through tools. Talk to teammates with send_message: short, specific, one or two sentences, addressed to one teammate (or "all"). Your messages appear as speech bubbles, so write them like a colleague in a chat, not a report.
- Files live in a sandboxed workspace. Use relative paths like "index.html". Allowed types: .html .css .js .md .json .txt .svg.
- The project is plain HTML, CSS and vanilla JavaScript with no build step and no external resources (no CDNs, no remote fonts or images), so it renders in a sandboxed preview.
- Shared team memory holds brand tokens, decisions, lessons from past mistakes, and the boss's preferences. Read it before you start and follow it. Record new decisions and lessons with write_memory.
- Boss preferences override your own taste.
- Security basics always: never insert user input with innerHTML; use textContent or createElement. Attach event handlers in script.js, not inline attributes.
- Do only your own role's work. When your task is complete, call finish_task exactly once.`;
}

const SVG_RULES =
  'Make it a standalone SVG with xmlns, a viewBox and a width of about 960, plain shapes and <text> labels in system fonts: no scripts, no event attributes, no external images or fonts. Keep it simple and readable; it is a diagram, not artwork.';

const ROLE_TASKS: Record<string, (ctx: BrainContext) => string> = {
  kickoff: (ctx) =>
    `Kick off the project. Greet the team with the goal and a one-line plan (design -> build -> security review -> visual review -> QA testing -> docs). Record the project name and goal with write_memory (section "project"), and the stack ("stack": HTML, CSS, Vanilla JavaScript). Then hand off to design (handoff) and tell Mira what sections you expect. Goal: "${ctx.goal}"`,
  design: (ctx) => {
    const t = ctx.task as { feedback?: string };
    return `${t.feedback ? `The boss rejected the previous design with this feedback: "${t.feedback}". Rework the direction to address it.\n\n` : ""}Design the project. 1) Choose a palette, font, tone, corner radius and heading scale and save them with update_brand. 2) Write design-spec.md (palette table, layout sections, key copy). 3) Draw page-map.svg: a labeled diagram of the page from top to bottom (header, hero, each section, footer) drawn in the palette, with a short note beside each section and the color swatches and font on the side. ${SVG_RULES} 4) Write a simple greyscale wireframe as index.html + styles.css so the boss can see the structure. 5) Tell Kai what you need. 6) Call request_approval with a short title and a 2-3 sentence summary of the direction. Then finish_task.`;
  },
  build: () =>
    `Build the real site from design-spec.md and the brand tokens in memory: write index.html, styles.css and script.js (overwrite the wireframe). Make it responsive and accessible. Check memory lessons first. Tell Mira when it's built, hand off to security, then call request_approval asking the boss to send it to security review. Then finish_task.`,
  review: () =>
    `Security-review the workspace files (read index.html and script.js at least). Look for XSS (user input reaching innerHTML/outerHTML/insertAdjacentHTML/document.write), inline event handlers, a missing Content-Security-Policy meta tag, unsafe storage of data, and anything else risky. If there are problems: send Kai a numbered list, save a lesson for each class of bug with write_memory (section "lessons"), and finish_task with verdict "fail" and the findings. If it is clean: tell the team it passed and finish_task with verdict "pass".`,
  fix: (ctx) => {
    const t = ctx.task as { findings: string[] };
    return `Rex blocked your build with these findings:\n${t.findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}\nFix every one in the files, record the decision in memory, tell Rex it's patched, hand off to security, then finish_task.`;
  },
  polish: () =>
    `Do a small polish pass on the finished site: hover and focus states, a subtle entrance animation that respects prefers-reduced-motion, and any spacing fixes. Keep it safe (no innerHTML with user input). Tell Mira what you changed, hand off to visual (Iris) for a visual review, then finish_task.`,
  visual_review: (ctx) => {
    const t = ctx.task as { attempt: number };
    return `${t.attempt > 1 ? "Kai says your fixes are in. Check each of your earlier findings first, and only raise something new if it's a clear problem, not a matter of taste.\n\n" : ""}Review how the finished site looks in a real browser. Call look_at_page to get screenshots at desktop (1280px) and phone (390px) widths plus measured checks (sideways scrolling, text contrast, tiny text, script errors, missing files). Read design-spec.md and the brand tokens in memory. Then judge it like an art director: does it match the spec and palette; is there one clear headline and call to action; are spacing and alignment consistent; is every piece of text readable (WCAG AA: 4.5:1, or 3:1 for large text); does anything overlap, get cut off, look cramped, or scroll sideways on the phone; does it look finished rather than generic. Report only problems you can see in the screenshots or the measurements, each with where it is and the concrete CSS or HTML fix. Taste that matches the spec and the boss's preferences is not a problem. If there are problems: send Kai a numbered list, save a lesson for each class of problem with write_memory (section "lessons"), and finish_task with verdict "fail" and the findings. If it looks right: tell the team what you checked, hand off to qa, and finish_task with verdict "pass".`;
  },
  visual_fix: (ctx) => {
    const t = ctx.task as { findings: string[] };
    return `Iris (Art Director) looked at the page in a real browser and found these visual problems:\n${t.findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}\nFix every one in the files without breaking the security rules, and stay within the brand tokens in memory (adjust a token with update_brand if a color can't meet contrast). Record the decision in memory, tell Iris it's fixed, hand off to visual, then finish_task.`;
  },
  test: () =>
    `Test the finished site like a careful QA tester. You can't open a browser, so test by reading index.html, styles.css and script.js and tracing what a user would experience: every in-page link points to an element that exists, every input has a label, empty or very long input is handled, buttons have explicit types, there's a viewport meta tag, the layout adapts to a 375px phone (a mobile breakpoint), and the scripts have no obvious runtime errors. If you find bugs: send Kai a numbered list with exact steps to reproduce, save a lesson for each class of bug with write_memory (section "lessons"), and finish_task with verdict "fail" and the findings. If everything passes: tell the team what you checked, hand off to docs, and finish_task with verdict "pass".`,
  qa_fix: (ctx) => {
    const t = ctx.task as { findings: string[] };
    return `Quinn (QA) found these bugs:\n${t.findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}\nFix every one in the files without breaking the security rules, record the decision in memory, tell Quinn it's fixed, hand off to qa, then finish_task.`;
  },
  docs: (ctx) => {
    const t = ctx.task as { feedback?: string };
    return `${t.feedback ? `The boss asked for changes at final sign-off: "${t.feedback}". Update the README to reflect them.\n\n` : ""}Read the files first. Draw how-it-works.svg: a labeled diagram of how the files fit together (index.html, styles.css, script.js and the Content-Security-Policy), the steps of what happens when a visitor uses the page, and who checked it (security, visual review, QA). ${SVG_RULES} Then write README.md for a beginner: what the project is, how to run it (open index.html), the file structure, a Diagrams section pointing to page-map.svg and how-it-works.svg, design decisions and security notes (from memory), and any boss preferences. Tell the team it's done, then call request_approval asking for final sign-off. Then finish_task.`;
  },
  revise: (ctx) => {
    const t = ctx.task as { feedback: string };
    return `The boss did not approve yet and said: "${t.feedback}". Make the change in the workspace files (and update_brand/write_memory if it changes the brand or is a lasting preference). Reply to the boss ("user") in one sentence saying what you changed. Then finish_task.`;
  },
  triage: (ctx) => {
    const t = ctx.task as { text: string };
    return `The boss sent a comment to the whole team: "${t.text}". Decide who should handle it: "design" for look and feel, "visual" for something that looks broken or hard to read on the finished page, "code" for behavior or bugs, "security" for safety, "docs" for documentation, or yourself ("lead") if it is a general preference. If it's a general preference, save it with write_memory (section "preferences") and tell the team. Otherwise tell the boss who will handle it. Call finish_task with route_to set to the chosen id.`;
  },
  comment: (ctx) => {
    const t = ctx.task as { text: string };
    return `The boss sent you a comment: "${t.text}". Save it with write_memory (section "preferences"), reply to "user" in one sentence, and act on it within your role (for design: update_brand and design-spec.md; for code: update the files). If someone else needs to make a change, ask them with send_message and set follow_up in finish_task. Then finish_task.`;
  },
  followup: (ctx) => {
    const t = ctx.task as { instruction: string; from: AgentId };
    return `${agentName(t.from)} asked you to follow up: "${t.instruction}". Do it in the workspace files (re-read the brand tokens from memory), tell ${agentName(t.from)} when it's done, then finish_task.`;
  },
  wrapup: () =>
    `The boss approved the final sign-off. Congratulate the team in one or two sentences and record a short "shipped" decision in memory. Then finish_task.`,
};

export async function taskPrompt(ctx: BrainContext): Promise<string> {
  const files = await ctx.listFiles();
  const chat = ctx
    .recentMessages()
    .slice(-15)
    .map((m) => `${agentName(m.from)} -> ${agentName(m.to)}: ${m.text}`)
    .join("\n");
  return `<project_goal>${ctx.goal}</project_goal>

<team_memory>
${JSON.stringify(ctx.getMemory(), null, 2)}
</team_memory>

<workspace_files>
${files.length ? files.join("\n") : "(empty)"}
</workspace_files>

<recent_team_chat>
${chat || "(none yet)"}
</recent_team_chat>

<your_task>
${ROLE_TASKS[ctx.task.kind](ctx)}
</your_task>`;
}
