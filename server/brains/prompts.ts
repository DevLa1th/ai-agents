import { AGENTS, agentName } from "../../shared/agents";
import type { AgentId } from "../../shared/types";
import type { BrainContext, ExistingProject } from "./types";

/** Most files of the boss's project the prompt lists as "not copied". */
const MAX_SKIPPED_LISTED = 60;

/** The parts of the system prompt that differ when the team edits the boss's own project. */
function projectRules(project: ExistingProject | undefined): { project: string; csp: string; quality: string } {
  if (!project) {
    return {
      project: "- The project is plain HTML, CSS and vanilla JavaScript with no build step and no external resources (no CDNs, no remote fonts or images), so it renders in a sandboxed preview.",
      csp: "Include a Content-Security-Policy meta tag that allows only the site's own files (for example default-src 'self'; img-src 'self' data:), and keep styling in CSS files rather than style=\"\" attributes so the policy doesn't block it.",
      quality: `Quality bar (this is a real product the boss will use, not a demo):
- Everything the goal asks for gets built, and every feature really works in the browser. No placeholder boxes, "Image" or "Product 1" labels, lorem ipsum, TODOs or "coming soon".
- Real, specific copy that fits the project, and realistic sample data where the goal needs content.
- Pictures, icons and illustrations are drawn as inline SVG or CSS (no external images).
- It looks designed: a clear type scale, a consistent spacing scale, strong hierarchy, and hover, focus, active, empty and error states for everything interactive.
- Responsive from a 375px phone to a wide desktop. Accessible: semantic HTML, labelled inputs, full keyboard use, visible focus, 4.5:1 text contrast, and motion that respects prefers-reduced-motion.`,
    };
  }
  return {
    project: `- This run edits the boss's existing website ("${project.name}"), opened from their computer. The workspace holds copies of its files; the boss copies the changed ones back. Change only what the boss asked for and keep everything else as it is: file names, folder structure, libraries, links, copy and the look. Read a file before you change it, and keep every feature that already works.
- The site's own CSS is the source of truth for how it looks. New parts must match it.
- Some of the boss's files (images, fonts and other types) weren't copied; the task lists them. Keep every reference to them: the browser check shows them as grey stand-ins and never reports them missing. Outside links (CDNs, web fonts) are blocked in the browser check, so missing styling from those is expected; don't remove them.`,
    csp: "Don't add or tighten a Content-Security-Policy unless the boss asks for it; if you add one, it must allow everything the site already loads. Keep styling in CSS files rather than style=\"\" attributes.",
    quality: `Quality bar (this is the boss's real site):
- Everything the boss asked for gets done and really works in the browser. No placeholders, lorem ipsum or TODOs in what you add.
- Nothing that worked before breaks, and nothing the boss didn't ask about gets rewritten, renamed or restyled.
- What you add looks like it was always part of the site: the same fonts, colors, spacing and tone of voice, with hover, focus and error states where it is interactive.
- What you add is responsive from a 375px phone to a wide desktop, and accessible: semantic HTML, labelled inputs, keyboard use, visible focus, 4.5:1 text contrast.`,
  };
}

export function systemPrompt(agent: AgentId, project?: ExistingProject): string {
  const rules = projectRules(project);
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
${rules.project}
- Write one file per reply: a reply that tries to hold several large files can be cut off. For a big feature, several focused files (for example catalog.js and cart.js) beat one huge file. Read a file before you change one a teammate wrote.
- Shared team memory holds brand tokens, decisions, lessons from past mistakes, and the boss's preferences. Read it before you start and follow it. Record new decisions and lessons with write_memory.
- Boss preferences override your own taste.
- Security basics always: never insert user input with innerHTML; use textContent or createElement. Attach event handlers in script files, not inline attributes. ${rules.csp}
- Do only your own role's work. When your task is complete, call finish_task exactly once.

${rules.quality}`;
}

const SVG_RULES =
  'Make it a standalone SVG with xmlns, a viewBox and a width of about 960, plain shapes and <text> labels in system fonts: no scripts, no event attributes, no external images or fonts. Keep it simple and readable; it is a diagram, not artwork.';

const ROLE_TASKS: Record<string, (ctx: BrainContext) => string> = {
  kickoff: (ctx) =>
    ctx.project
      ? `Kick off the changes to the boss's existing project "${ctx.project.name}". First read index.html and skim the other files, so you know what the site is, how it's built and which files matter. Record the project name with write_memory (section "project") and the stack you see ("stack"). Greet the team with the request and a one-line plan (Mira surveys the current design -> Kai makes the changes -> security review -> visual review -> QA testing -> docs). Then hand off to design (handoff) and tell Mira and Kai what the boss asked for, broken into concrete changes with the files each one touches, so nothing gets dropped and nothing else gets changed. The boss's request: "${ctx.goal}"`
      : `Kick off the project. Greet the team with the goal and a one-line plan (design -> build -> security review -> visual review -> QA testing -> docs). Record the project name with write_memory (section "project"), and the stack ("stack": HTML, CSS, Vanilla JavaScript). Then hand off to design (handoff) and tell Mira what you expect: every section and every feature the goal names, so nothing gets dropped. Goal: "${ctx.goal}"`,
  design: (ctx) => {
    const t = ctx.task as { feedback?: string };
    return `${t.feedback ? `The boss rejected the previous design with this feedback: "${t.feedback}". Rework the direction to address it.\n\n` : ""}Design the project. The boss approves your design by looking at it, so make it look like the finished product, not a sketch.
1) Choose a palette, a system font stack, tone, corner radius and heading scale that suit this particular project (distinctive, not a generic template look) and save them with update_brand. Every text color must reach 4.5:1 contrast on its background.
2) Write design-spec.md: the palette table with contrast ratios, the type scale, the spacing scale, every section and feature of the page with its layout and its states (hover, focus, empty, error, loading), the real copy for headings and buttons, and the motion rules.
3) Draw page-map.svg: a labeled diagram of the page from top to bottom (header, hero, each section, footer) drawn in the palette, with a short note beside each section and the color swatches and font on the side. ${SVG_RULES}
4) Write a high-fidelity static mockup as index.html + styles.css: the real layout, colors, type, spacing and copy for every section, with SVG or CSS artwork in place of photos. No JavaScript yet; Kai adds the behavior. Then run check_page and fix anything it reports.
5) Tell Kai what you need.
6) Call request_approval with a short title and a 2-3 sentence summary of the direction. Then finish_task.`;
  },
  build: () =>
    `Build the real site. First read design-spec.md, Mira's mockup (index.html and styles.css) and the brand tokens and lessons in memory. Keep the mockup's look and turn it into the finished site: index.html, styles.css and script.js (add more .js files for big features and link each one from index.html). Implement every feature named in the goal and the spec so it really works in the browser, with realistic sample data where needed; nothing may be left as a placeholder. Write one file per reply. When the files are written, run check_page, fix every problem it reports, and run it again until it is clean. Tell Mira when it's built, hand off to security, then call request_approval asking the boss to send it to security review. Then finish_task.`,
  survey: () =>
    `Survey the existing design before Kai changes anything. Read index.html and every stylesheet. Record the site's real look with update_brand: its page background, surface, text, muted text and accent colors, its font stack, tone, corner radius and heading scale, all taken from its CSS (the team's default tokens don't apply to this site). Then write design-spec.md: a short description of the current design (the palette with contrast ratios, the type, the spacing, and each section of the page), followed by a "Requested changes" section that says how each change the boss asked for should look so it fits in (colors, states, how it behaves on a phone). If design-spec.md already exists, update it rather than starting over. Don't change any of the site's own files: Kai makes the changes. Tell Kai the key points, then finish_task.`,
  edit: () =>
    `Make the changes the boss asked for in their existing site. First read design-spec.md, the lessons in memory, and every file you are going to change. Change only what the request needs: keep the file names, structure, libraries, copy and every feature that already works, and match the site's existing style. To change a file, write the whole updated file (one file per reply). Add a new file only when a feature needs one, and link it where the site loads its other files. When the changes are in, run check_page and fix every problem your changes caused; run it again until those are gone. Problems that were already there and have nothing to do with the request: mention them to the boss instead of rewriting parts nobody asked about. Tell the team what you changed, file by file, hand off to security, then call request_approval asking the boss to send the changes to security review. Then finish_task.`,
  review: (ctx) =>
    ctx.project
      ? `Security-review the boss's existing site after Kai's changes. Read index.html, every script file, and the files Kai changed. Look for XSS (user input reaching innerHTML/outerHTML/insertAdjacentHTML/document.write), eval or new Function on untrusted data, secrets or API keys in the code, unsafe storage of personal data, and inline event handlers in the parts Kai added. Block only for real risks. A missing Content-Security-Policy is worth one line in your message, not a blocker, unless the boss asked for security work. If there are problems: send Kai a numbered list (file and line or function, and the fix), save a lesson for each class of bug with write_memory (section "lessons"), and finish_task with verdict "fail" and the findings. If it is clean: tell the team it passed and finish_task with verdict "pass".`
      : `Security-review the workspace files (read index.html and every script file). Look for XSS (user input reaching innerHTML/outerHTML/insertAdjacentHTML/document.write), inline event handlers, a missing Content-Security-Policy meta tag, unsafe storage of data, and anything else risky. If there are problems: send Kai a numbered list, save a lesson for each class of bug with write_memory (section "lessons"), and finish_task with verdict "fail" and the findings. If it is clean: tell the team it passed and finish_task with verdict "pass".`,
  fix: (ctx) => {
    const t = ctx.task as { findings: string[] };
    return `Rex blocked your build with these findings:\n${t.findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}\nRead the affected files, fix every one, and run check_page to make sure the site still works. Record the decision in memory, tell Rex it's patched, hand off to security, then finish_task.`;
  },
  polish: () =>
    `Do a small polish pass on the finished site. Read the files first. Then refine: hover, focus and active states, a subtle entrance animation that respects prefers-reduced-motion, consistent spacing, and anything in the goal that is still missing or only half works. Keep it safe (no innerHTML with user input). Run check_page and fix anything it reports. Tell Mira what you changed, hand off to visual (Iris) for a visual review, then finish_task.`,
  visual_review: (ctx) => {
    const t = ctx.task as { attempt: number };
    const existing = ctx.project
      ? "This is the boss's existing site, and Kai changed only what the boss asked for. Look closely at the changed parts. Elsewhere, raise only things that are clearly broken (overlapping, cut off, unreadable, sideways scrolling), and judge against the site's own look, not the team's default tokens. Grey stand-in boxes are the boss's images, which weren't copied; ignore them.\n\n"
      : "";
    return `${existing}${t.attempt > 1 ? "Kai says your fixes are in. Check each of your earlier findings first, and only raise something new if it's a clear problem, not a matter of taste.\n\n" : ""}Review how the finished site looks in a real browser. Call look_at_page to get screenshots at desktop (1280px) and phone (390px) widths plus measured checks (sideways scrolling, text contrast, tiny text, script errors, missing files). Read design-spec.md and the brand tokens in memory. Then judge it like an art director: does it match the spec and palette; is there one clear headline and call to action; are spacing and alignment consistent; is every piece of text readable (WCAG AA: 4.5:1, or 3:1 for large text); does anything overlap, get cut off, look cramped, or scroll sideways on the phone; does it look finished rather than generic. Report only problems you can see in the screenshots or the measurements, each with where it is and the concrete CSS or HTML fix. Taste that matches the spec and the boss's preferences is not a problem. If there are problems: send Kai a numbered list, save a lesson for each class of problem with write_memory (section "lessons"), and finish_task with verdict "fail" and the findings. If it looks right: tell the team what you checked, hand off to qa, and finish_task with verdict "pass".`;
  },
  visual_fix: (ctx) => {
    const t = ctx.task as { findings: string[] };
    return `Iris (Art Director) looked at the page in a real browser and found these visual problems:\n${t.findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}\nRead the affected files and fix every one without breaking the security rules, staying within the brand tokens in memory (adjust a token with update_brand if a color can't meet contrast). Run check_page to confirm. Record the decision in memory, tell Iris it's fixed, hand off to visual, then finish_task.`;
  },
  test: (ctx) =>
    ctx.project
      ? `Test the changed site like a careful QA tester. 1) Run check_page: it loads the page in a real browser and reports JavaScript errors, sideways scrolling, low contrast, tiny text and missing files. Problems caused by the changes are bugs. Problems that were already there and have nothing to do with the request: list them for the boss, but don't fail for them. 2) Read the files Kai changed and walk through each change the boss asked for, step by step, the way a user would: does it do what was asked, on a desktop and on a 375px phone, with empty, very long and invalid input? 3) Check that the features that were already there still work: read each script and follow the main things a visitor does. If you find bugs: send Kai a numbered list with exact steps to reproduce, save a lesson for each class of bug with write_memory (section "lessons"), and finish_task with verdict "fail" and the findings. If everything passes: tell the team what you checked, hand off to docs, and finish_task with verdict "pass".`
      : `Test the finished site like a careful QA tester. 1) Run check_page: it loads the page in a real browser and reports JavaScript errors, sideways scrolling, low contrast, tiny text and missing files. Every problem it reports is a bug. 2) Read index.html, styles.css and every script, and walk through each feature the goal names step by step, the way a user would: does each control do what it should, and do the screen and the stored state (a cart, a list, a form) stay correct afterwards? 3) Check the basics: every in-page link points to an element that exists, every input has a label, empty, very long and invalid input is handled, buttons have explicit types, there's a viewport meta tag, and the layout adapts to a 375px phone. If you find bugs: send Kai a numbered list with exact steps to reproduce, save a lesson for each class of bug with write_memory (section "lessons"), and finish_task with verdict "fail" and the findings. If everything passes: tell the team what you checked, hand off to docs, and finish_task with verdict "pass".`,
  qa_fix: (ctx) => {
    const t = ctx.task as { findings: string[] };
    return `Quinn (QA) found these bugs:\n${t.findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}\nRead the affected files and fix every one without breaking the security rules. Run check_page to confirm nothing else broke. Record the decision in memory, tell Quinn it's fixed, hand off to qa, then finish_task.`;
  },
  docs: (ctx) => {
    const t = ctx.task as { feedback?: string };
    const again = t.feedback ? `The boss asked for changes at final sign-off: "${t.feedback}". Update the README to reflect them.\n\n` : "";
    if (ctx.project) {
      return `${again}Update the docs for the changes. Read the files Kai changed first, the scripts included, so the docs describe what the site really does now. If README.md exists, keep what it says and add (or update) a "Changes" section at the end: what the boss asked for, what changed, file by file, and how to use each new feature. If there is no README.md, write a short one for a beginner: what the site is, how to open it, the file structure with one line per file, and the changes. Don't draw diagrams unless the boss asks. Tell the team it's done, then call request_approval asking for final sign-off. Then finish_task.`;
    }
    return `${again}Read every file first, the scripts included, so the docs describe what the site really does. Draw how-it-works.svg: a labeled diagram of how the files fit together (index.html, the stylesheet, each script and the Content-Security-Policy), the steps of what happens when a visitor uses the page, and who checked it (security, visual review, QA). ${SVG_RULES} Then write README.md for a beginner: what the project is, a feature list saying how to use each feature, how to run it (open index.html), the file structure with one line per file, a Diagrams section pointing to page-map.svg and how-it-works.svg, design decisions and security notes (from memory), and any boss preferences. Tell the team it's done, then call request_approval asking for final sign-off. Then finish_task.`;
  },
  revise: (ctx) => {
    const t = ctx.task as { feedback: string };
    return `The boss did not approve yet and said: "${t.feedback}". Read the files involved and make the change (and update_brand/write_memory if it changes the brand or is a lasting preference). Run check_page if you changed the page. Reply to the boss ("user") in one sentence saying what you changed. Then finish_task.`;
  },
  triage: (ctx) => {
    const t = ctx.task as { text: string };
    return `The boss sent a comment to the whole team: "${t.text}". Decide who should handle it: "design" for look and feel, "visual" for something that looks broken or hard to read on the finished page, "code" for behavior or bugs, "security" for safety, "docs" for documentation, or yourself ("lead") if it is a general preference. If it's a general preference, save it with write_memory (section "preferences") and tell the team. Otherwise tell the boss who will handle it. Call finish_task with route_to set to the chosen id.`;
  },
  comment: (ctx) => {
    const t = ctx.task as { text: string };
    return `The boss sent you a comment: "${t.text}". Save it with write_memory (section "preferences"), reply to "user" in one sentence, and act on it within your role (for design: update_brand and design-spec.md; for code: update the files and run check_page). If someone else needs to make a change, ask them with send_message and set follow_up in finish_task. Then finish_task.`;
  },
  followup: (ctx) => {
    const t = ctx.task as { instruction: string; from: AgentId };
    return `${agentName(t.from)} asked you to follow up: "${t.instruction}". Do it in the workspace files (re-read the brand tokens from memory), tell ${agentName(t.from)} when it's done, then finish_task.`;
  },
  wrapup: () =>
    `The boss approved the final sign-off. Congratulate the team in one or two sentences and record a short "shipped" decision in memory. Then finish_task.`,
};

/** Just the instructions for the task (what goes inside <your_task>). */
export function taskInstructions(ctx: BrainContext): string {
  return ROLE_TASKS[ctx.task.kind](ctx);
}

export async function taskPrompt(ctx: BrainContext): Promise<string> {
  const files = await ctx.listFiles();
  const chat = ctx
    .recentMessages()
    .slice(-15)
    .map((m) => `${agentName(m.from)} -> ${agentName(m.to)}: ${m.text}`)
    .join("\n");
  const head = ctx.project
    ? `<boss_request>${ctx.goal}</boss_request>

<existing_project>
The boss opened their project "${ctx.project.name}" so the team can change it. The workspace files are copies of theirs.
${skippedNote(ctx.project.skipped)}
</existing_project>`
    : `<project_goal>${ctx.goal}</project_goal>`;
  return `${head}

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
${taskInstructions(ctx)}
</your_task>`;
}

function skippedNote(skipped: string[]): string {
  if (!skipped.length) return "Every file of the folder was copied.";
  const shown = skipped.slice(0, MAX_SKIPPED_LISTED);
  const more = skipped.length - shown.length;
  return `These files are in the boss's folder but weren't copied (the team can't read them). Keep every reference to them:\n${shown.map((f) => `- ${f}`).join("\n")}${more > 0 ? `\n- and ${more} more` : ""}`;
}
