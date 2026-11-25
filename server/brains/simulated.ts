import { AGENTS } from "../../shared/agents";
import type { AgentId, Memory, Recipient } from "../../shared/types";
import { NoBrowserError, visualFindings, type PageLook } from "../look";
import { howItWorksSvg, pageMapSvg } from "../sim/diagrams";
import { contrast, describeSections, interpretFeedback, isDark, mix, renderProject, specFor, type ProjectSpec, type Stage } from "../sim/project";
import type { AgentEvent, Brain, BrainContext, EventOutcome, TaskResult, ThinkGenerator } from "./types";

/**
 * A scripted brain that needs no API key. It is still "honest": the security
 * review really scans the files on disk, the visual review really opens the
 * page in a browser and measures it, comments really change the brand in
 * memory, and the code agent really reads lessons from memory.
 */
export class SimulatedBrain implements Brain {
  readonly kind = "simulated" as const;
  private spec: ProjectSpec | null = null;
  private stage: Stage | null = null;

  constructor(
    readonly model: string,
    private speed: number,
  ) {}

  think(ctx: BrainContext): ThinkGenerator {
    this.spec ??= specFor(ctx.templateId, ctx.goal);
    const run = new Script(ctx, this.speed, this.spec, () => this.stage, (s) => (this.stage = s));
    return run.go();
  }
}

type Gen = AsyncGenerator<AgentEvent, void, EventOutcome | undefined>;

const rand = (min: number, max: number) => Math.round(min + Math.random() * (max - min));

class Script {
  constructor(
    private ctx: BrainContext,
    private speed: number,
    private spec: ProjectSpec,
    private getStage: () => Stage | null,
    private setStage: (s: Stage) => void,
  ) {}

  private get agent(): AgentId {
    return this.ctx.agent;
  }

  private pause(ms: number) {
    return this.ctx.sleep(ms / this.speed);
  }

  /** Think, bill some tokens, then say something. */
  private async *say(to: Recipient, text: string, as?: AgentId): Gen {
    yield { type: "status", status: "thinking" };
    await this.pause(500 + Math.min(1800, text.length * 14));
    yield { type: "usage", inputTokens: rand(900, 2200) + this.contextTokens(), outputTokens: Math.round(text.length / 3.5) + rand(40, 160) };
    yield { type: "message", to, text, as };
    await this.pause(900 + Math.min(1600, text.length * 12));
  }

  private async *work(detail: string, ms: number): Gen {
    yield { type: "status", status: "working", detail };
    await this.pause(ms);
  }

  private async *write(path: string, content: string): Gen {
    yield { type: "status", status: "working", detail: `writing ${path}` };
    await this.pause(600 + Math.min(2200, content.length / 3));
    yield { type: "usage", inputTokens: rand(1500, 3000) + this.contextTokens(), outputTokens: Math.round(content.length / 3.6) };
    const outcome = yield { type: "write_file", path, content };
    if (outcome && !outcome.ok) throw new Error(`Could not write ${path}: ${outcome.error}`);
  }

  private async *writeProject(stage: Stage, safe: boolean, only?: string[]): Gen {
    const files = renderProject(this.spec, this.ctx.getMemory().brand, { stage, safe, mobile: this.knowsMobileLesson(), readable: this.knowsContrastLesson() });
    for (const [path, content] of Object.entries(files)) {
      if (only && !only.includes(path)) continue;
      if ((await this.ctx.readFile(path)) === content) continue;
      yield* this.write(path, content);
    }
    this.setStage(stage);
  }

  private contextTokens() {
    return this.ctx.recentMessages().length * 40;
  }

  private memory(): Memory {
    return this.ctx.getMemory();
  }

  private knowsXssLesson() {
    return this.memory().lessons.some((l) => /innerhtml|textcontent|xss/i.test(l.text));
  }

  private knowsMobileLesson() {
    return this.memory().lessons.some((l) => /mobile breakpoint|phone/i.test(l.text));
  }

  private knowsContrastLesson() {
    return this.memory().lessons.some((l) => /contrast/i.test(l.text));
  }

  async *go(): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    const t = this.ctx.task;
    switch (t.kind) {
      case "kickoff":
        return yield* this.kickoff();
      case "design":
        return yield* this.design(t.feedback);
      case "build":
        return yield* this.build(t.feedback);
      case "review":
        return yield* this.review(t.attempt);
      case "fix":
        return yield* this.fix(t.findings);
      case "polish":
        return yield* this.polish();
      case "test":
        return yield* this.test(t.attempt);
      case "qa_fix":
        return yield* this.qaFix(t.findings);
      case "visual_review":
        return yield* this.visualReview(t.attempt);
      case "visual_fix":
        return yield* this.visualFix(t.findings);
      case "docs":
        return yield* this.docs(t.feedback);
      case "revise":
        return yield* this.revise(t.feedback);
      case "triage":
        return yield* this.triage(t.text);
      case "comment":
        return yield* this.comment(t.text);
      case "followup":
        return yield* this.followup(t.instruction, t.from);
      case "wrapup":
        return yield* this.wrapup();
    }
  }

  // ---------------- lead ----------------

  private async *kickoff(): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    const s = this.spec;
    yield* this.say("all", `Morning team! New project: ${s.name}. Goal: "${this.ctx.goal}"`);
    yield { type: "memory_write", write: { section: "project", name: s.name, goal: this.ctx.goal } };
    yield* this.say("all", "Plan: Mira designs, Kai builds, Rex reviews security, Iris checks how it looks in a real browser, Quinn tests, Ollie writes the docs. I'll check in with the boss at each gate.");
    yield { type: "memory_write", write: { section: "stack", items: ["HTML", "CSS", "Vanilla JavaScript"] } };
    yield { type: "memory_write", write: { section: "decisions", text: "Plain HTML/CSS/JS with no build step, so the site opens anywhere." } };
    const m = this.memory();
    if (m.lessons.length || m.preferences.length) {
      yield* this.say("all", `Heads up: Team notes has ${m.lessons.length} lesson(s) and ${m.preferences.length} boss preference(s) from earlier. Please read them before you start.`);
    }
    yield { type: "handoff", to: "design", what: "project brief" };
    yield* this.say("design", `Mira, you're up. Sections I'm thinking: ${describeSections(s)}.`);
    return { summary: "Kicked off the project" };
  }

  private async *triage(text: string): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    const t = text.toLowerCase();
    let routeTo: AgentId | undefined;
    if (/secur|xss|safe|hack|privacy/.test(t)) routeTo = "security";
    else if (/readme|doc|explain|instructions/.test(t)) routeTo = "docs";
    else if (/\btest|\bqa\b|mobile|phone|responsive|accessib/.test(t)) routeTo = "qa";
    else if (/contrast|readab|hard to read|faint|align|overlap|spacing|cut off|screenshot/.test(t)) routeTo = "visual";
    else if (interpretFeedback(text, this.memory().brand).changes.length || /design|color|colour|look|font|layout|style/.test(t)) routeTo = "design";
    else if (/code|bug|button|feature|broken|fix|add|remove/.test(t)) routeTo = "code";
    if (routeTo) {
      yield* this.say("user", `On it. ${AGENTS[routeTo].name} is the right person for that.`);
      yield { type: "handoff", to: routeTo, what: "boss feedback" };
      return { summary: "Routed feedback", routeTo };
    }
    yield { type: "memory_write", write: { section: "preferences", text } };
    yield* this.say("all", `Boss says: "${text}". I've added it to Team notes so we all follow it.`);
    return { summary: "Recorded a team-wide preference" };
  }

  private async *wrapup(): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    yield { type: "memory_write", write: { section: "decisions", text: `Shipped ${this.spec.name} (${new Date().toISOString().slice(0, 10)}).` } };
    yield* this.say("all", `That's a wrap! ${this.spec.name} is shipped. Great teamwork, everyone.`);
    yield* this.say("lead", "Thanks Ada. Shipping feels good.", "code");
    return { summary: "Project shipped" };
  }

  // ---------------- design ----------------

  private async *design(feedback?: string): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    const s = this.spec;
    const mem = this.memory();
    // First attempt starts from the template's look; a rejection iterates on the current one.
    let brand = feedback ? mem.brand : s.brand;
    if (feedback) {
      yield* this.say("user", `Got it: "${feedback}". Reworking the direction.`);
      const res = interpretFeedback(feedback, brand);
      brand = res.brand;
      yield { type: "memory_write", write: { section: "preferences", text: feedback } };
      if (res.changes.length) yield* this.say("code", `Changes: ${res.changes.join(", ")}.`);
    } else {
      yield* this.say("code", `Starting on ${s.name}. Mood: ${brand.tone}. Layout: ${describeSections(s)}.`);
      // Respect standing boss preferences recorded in earlier runs or comments.
      for (const p of mem.preferences) {
        const res = interpretFeedback(p.text, brand);
        if (res.changes.length) {
          brand = res.brand;
          yield* this.say("all", `Applying a saved boss preference ("${p.text}"): ${res.changes.join(", ")}.`);
        }
      }
    }
    yield* this.work("picking colors and type", 1400);
    yield {
      type: "memory_write",
      write: { section: "brand", palette: brand.palette, font: brand.font, tone: brand.tone, radius: brand.radius, headingScale: brand.headingScale },
    };
    yield { type: "memory_write", write: { section: "decisions", text: `Palette: accent ${brand.palette.accent} on ${isDark(brand.palette) ? "dark" : "light"} background ${brand.palette.bg}.` } };
    yield* this.designDocs(brand);
    yield* this.writeProject("wireframe", false);
    yield* this.say("code", `Wireframe is in the preview. I need ${s.sections.length + 1} sections and the palette is in Team notes (accent ${brand.palette.accent}).`);
    yield* this.say("design", "Looks clear. Waiting for the boss to approve before I build.", "code");
    yield {
      type: "request_approval",
      title: "Approve the design direction?",
      summary: `Mira proposes a ${brand.tone} look: accent ${brand.palette.accent} on ${isDark(brand.palette) ? "dark" : "light"} background, ${brand.font.split(",")[0].replace(/'/g, "")} type. Sections: ${describeSections(s)}. Reject with a reason (e.g. "make it darker") to get a new direction.`,
    };
    return { summary: "Design draft ready" };
  }

  /** The design spec and its diagram, kept in step whenever the brand changes. */
  private async *designDocs(brand: Memory["brand"]): Gen {
    yield* this.write("design-spec.md", this.designSpec(brand));
    yield* this.write("page-map.svg", pageMapSvg(this.spec, brand));
  }

  private designSpec(brand: Memory["brand"]): string {
    const p = brand.palette;
    return `# ${this.spec.name}: design spec

**Tone:** ${brand.tone}
**Font:** ${brand.font}
**Corner radius:** ${brand.radius}px, heading scale ${brand.headingScale}

## Palette
| Token | Color |
|---|---|
| Background | ${p.bg} |
| Surface | ${p.surface} |
| Text | ${p.text} |
| Muted | ${p.muted} |
| Accent | ${p.accent} |
| Accent 2 | ${p.accent2} |

## Layout
${["Header with logo and navigation", "Hero: name, tagline, call to action", ...this.spec.sections.map((s) => `${s.title} section`), "Footer"].map((l, i) => `${i + 1}. ${l}`).join("\n")}

The diagram in \`page-map.svg\` shows the same layout in the palette.

## Copy
- Tagline: "${this.spec.tagline}"
- Call to action: "${this.spec.cta}"
`;
  }

  // ---------------- code ----------------

  private async *build(feedback?: string): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    const safe = this.knowsXssLesson();
    yield* this.say("design", "Reading your spec and the palette from Team notes. Building now.");
    if (feedback) yield* this.say("user", `Also taking your note into account: "${feedback}".`);
    if (safe) yield* this.say("security", "FYI Rex: Team notes says never to put user input in innerHTML, so I'm using textContent from the start.");
    yield* this.work("scaffolding the page", 1200);
    yield* this.writeProject("built", safe, ["styles.css"]);
    yield* this.writeProject("built", safe, ["index.html"]);
    yield* this.writeProject("built", safe);
    yield* this.say("design", "Built it. Check the colors in the preview.");
    yield* this.say("code", "Love it. The accent pops exactly how I hoped.", "design");
    yield { type: "handoff", to: "security", what: "build for review" };
    yield {
      type: "request_approval",
      title: "Send the build to security review?",
      summary: `Kai built index.html, styles.css and script.js. Have a look in the live preview. Approve to send it to Rex, or reject with what to change first.`,
    };
    return { summary: "First build done" };
  }

  private async *fix(findings: string[]): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    yield* this.say("security", `Fair catch. Fixing all ${findings.length}: textContent instead of innerHTML, handlers moved into script.js, and a Content-Security-Policy.`);
    yield* this.writeProject("fixed", true);
    yield { type: "memory_write", write: { section: "decisions", text: "All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page." } };
    yield { type: "handoff", to: "security", what: "patched build" };
    yield* this.say("security", "Patched. Mind taking another look?");
    return { summary: "Security fixes applied" };
  }

  private async *polish(): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    yield* this.say("code", "Before docs: can we add hover states and a gentle fade-in? Nothing flashy.", "design");
    yield* this.say("design", "Sure. I'll respect prefers-reduced-motion too.");
    const readable = this.knowsContrastLesson();
    yield* this.writeProject("polished", true);
    yield* this.say(
      "design",
      readable
        ? "Done: hover lift on cards, focus rings, fade-in on scroll, and a footer credit. Team notes says to keep text at 4.5:1 contrast, so the small print stays readable."
        : "Done: hover lift on cards, focus rings, fade-in on scroll, a footer credit, and a quieter, softer color for the secondary text.",
    );
    yield { type: "handoff", to: "visual", what: "polished site" };
    yield* this.say("visual", "Iris, your turn: does it look right in a real browser?");
    return { summary: "Polish pass done" };
  }

  private async *visualFix(findings: string[]): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    const lowContrast = findings.some((f) => f.startsWith("Low contrast"));
    yield* this.say("visual", lowContrast ? "Good eye. Bringing every text color up to at least 4.5:1, buttons included." : `On it: fixing ${findings.length === 1 ? "that" : `all ${findings.length}`}.`);
    yield* this.writeProject(this.getStage() ?? "polished", true);
    if (lowContrast) {
      yield { type: "memory_write", write: { section: "decisions", text: "Muted text, accent text and button labels are all at least 4.5:1 against their background; no faded text." } };
    }
    yield { type: "handoff", to: "visual", what: "fixed styles" };
    yield* this.say("visual", "Fixed. Mind looking again?");
    return { summary: "Visual fixes applied" };
  }

  private async *qaFix(findings: string[]): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    yield* this.say("qa", `Good catch. Fixing ${findings.length === 1 ? "it" : `all ${findings.length}`}: adding a phone breakpoint so the header and forms wrap.`);
    yield* this.writeProject(this.getStage() ?? "polished", true);
    yield { type: "memory_write", write: { section: "decisions", text: "styles.css has a 600px breakpoint: the header and forms wrap on phones." } };
    yield { type: "handoff", to: "qa", what: "fixed build" };
    yield* this.say("qa", "Fixed. Try it at phone width again.");
    return { summary: "QA fixes applied" };
  }

  // ---------------- QA ----------------

  private async *test(attempt: number): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    yield* this.say("code", attempt === 1 ? "Running my checklist: every link, every label, empty inputs, and a 375px phone." : "Re-testing at phone width.");
    yield* this.work("clicking every link and submitting empty forms", 1800);
    yield* this.work("resizing to 375px", 1000);
    const html = (await this.ctx.readFile("index.html")) ?? "";
    const css = (await this.ctx.readFile("styles.css")) ?? "";
    const js = (await this.ctx.readFile("script.js")) ?? "";
    yield { type: "usage", inputTokens: Math.round((html.length + css.length + js.length) / 3.5) + 1200, outputTokens: rand(250, 500) };
    const { findings, passed } = scanForQa(html, css, js);
    if (findings.length) {
      yield { type: "status", status: "blocked", detail: `${findings.length} bug(s) found` };
      yield* this.say("code", `Found ${findings.length} bug(s):\n${findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}\nEverything else passed: ${passed.join(", ")}.`);
      if (findings.some((f) => f.includes("breakpoint"))) {
        yield { type: "memory_write", write: { section: "lessons", text: "Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones." } };
      }
      return { summary: "QA failed", verdict: "fail", findings };
    }
    const praise = this.knowsMobileLesson() && attempt === 1 ? " The phone layout was right first time, thanks to Team notes." : "";
    yield* this.say("all", `QA passed: ${passed.join(", ")}.${praise}`);
    yield { type: "handoff", to: "docs", what: "tested site" };
    return { summary: "QA passed", verdict: "pass" };
  }

  // ---------------- art director ----------------

  private async *visualReview(attempt: number): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    let look: PageLook | null = null;
    let noLook = "The browser didn't open, so I'm checking the colors in styles.css instead.";
    if (this.ctx.canLook) yield* this.say("code", attempt === 1 ? "Opening it in a real browser: a 1280px desktop and a 390px phone." : "Looking again with fresh eyes.");
    try {
      look = await this.ctx.lookAtPage(["desktop", "phone"]);
    } catch (err) {
      if (this.ctx.signal.aborted) throw err;
      if (err instanceof NoBrowserError) noLook = err.say;
    }
    let findings: string[];
    let checked: string;
    if (look) {
      // A model sees each screenshot as roughly (width x height / 750) tokens.
      const imageTokens = look.shots.reduce((n, s) => n + Math.round((s.width * s.height) / 750), 0);
      yield { type: "usage", inputTokens: imageTokens + 1500 + this.contextTokens(), outputTokens: rand(300, 600) };
      yield* this.work("comparing the screenshots with design-spec.md", 1600);
      findings = visualFindings(look);
      checked = `${look.shots.length} screenshots, text contrast, sideways scrolling, text size, script errors and images`;
    } else {
      yield* this.say("code", attempt === 1 ? noLook : "Measuring the text colors in styles.css again.");
      const css = (await this.ctx.readFile("styles.css")) ?? "";
      yield { type: "usage", inputTokens: Math.round(css.length / 3.5) + 1200, outputTokens: rand(250, 500) };
      yield* this.work("measuring text colors", 1400);
      findings = scanForContrast(css);
      checked = "text contrast in styles.css";
    }

    if (findings.length) {
      yield { type: "status", status: "blocked", detail: `${findings.length} visual issue(s)` };
      yield* this.say("code", `Sending it back. ${findings.length === 1 ? "One thing" : `${findings.length} things`} I can see:\n${findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}`);
      if (findings.some((f) => f.startsWith("Low contrast"))) {
        yield { type: "memory_write", write: { section: "lessons", text: "Keep every text color at 4.5:1 contrast or better against its background (3:1 for large headings), button labels included. Fading text to look subtle makes it unreadable." } };
      }
      if (findings.some((f) => f.startsWith("Sideways scrolling"))) {
        yield { type: "memory_write", write: { section: "lessons", text: "Check the page on a 390px phone: nothing may be wider than the screen. Add a mobile breakpoint so rows wrap." } };
      }
      return { summary: "Visual review failed", verdict: "fail", findings };
    }
    const praise = this.knowsContrastLesson() && attempt === 1 ? " The colors were readable first time, thanks to Team notes." : "";
    yield* this.say("all", `${look ? "Looks right on desktop and phone." : "Every text color is readable now."} Checked ${checked}.${praise}`);
    yield { type: "handoff", to: "qa", what: "reviewed site" };
    yield* this.say("qa", "Quinn, it looks the part. All yours: break it if you can.");
    return { summary: "Visual review passed", verdict: "pass" };
  }

  // ---------------- security ----------------

  private async *review(attempt: number): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    yield* this.say("code", attempt === 1 ? "Reviewing index.html and script.js. Assuming every input is hostile." : "Re-checking your patch.");
    yield* this.work("scanning for XSS, inline handlers and CSP", 2200);
    const html = (await this.ctx.readFile("index.html")) ?? "";
    const js = (await this.ctx.readFile("script.js")) ?? "";
    yield { type: "usage", inputTokens: Math.round((html.length + js.length) / 3.5) + 1200, outputTokens: rand(250, 500) };
    const findings = scanForIssues(html, js);
    if (findings.length) {
      yield { type: "status", status: "blocked", detail: `${findings.length} issue(s) found` };
      yield* this.say("code", `Blocking this build. ${findings.length} issue(s):\n${findings.map((f, i) => `${i + 1}. ${f}`).join("\n")}`);
      if (findings.some((f) => f.startsWith("XSS"))) {
        yield { type: "memory_write", write: { section: "lessons", text: "Never put user input into innerHTML. Use textContent or createElement instead (XSS)." } };
      }
      if (findings.some((f) => f.includes("inline"))) {
        yield { type: "memory_write", write: { section: "lessons", text: "Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works." } };
      }
      return { summary: "Security review failed", verdict: "fail", findings };
    }
    const praise = this.knowsXssLesson() && attempt === 1 ? " Nice work remembering last time's lesson from Team notes." : "";
    yield* this.say("all", `Security review passed: user input uses textContent, no inline handlers, CSP is set.${praise}`);
    return { summary: "Security review passed", verdict: "pass" };
  }

  // ---------------- docs ----------------

  private async *docs(feedback?: string): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    yield* this.say("code", "Quick one: what's the command to run this?");
    yield* this.say("docs", "No build step. Just open index.html in a browser.", "code");
    if (feedback) yield* this.say("user", `Updating the README for your note: "${feedback}".`);
    yield* this.work("reading the files and Team notes", 1400);
    yield* this.write("how-it-works.svg", howItWorksSvg(this.spec, this.memory().brand));
    yield* this.write("README.md", this.readme(feedback));
    yield* this.say("all", "README.md is up: setup, file structure, design and security decisions, and the boss's preferences. I also drew how-it-works.svg to go with Mira's page map.");
    yield {
      type: "request_approval",
      title: "Final sign-off: ship it?",
      summary: `${this.spec.name} is built, security-reviewed, polished and documented. Approve to ship, or reject with what still needs changing.`,
    };
    return { summary: "Docs written" };
  }

  private readme(feedback?: string): string {
    const m = this.memory();
    const files = ["index.html", "styles.css", "script.js", "design-spec.md", "page-map.svg", "how-it-works.svg", "README.md"];
    return `# ${this.spec.name}

${this.spec.tagline}

Built by the AgentOffice team: Mira (design), Kai (code), Rex (security), Iris (art direction), Quinn (QA) and Ollie (docs).

## Run it
No build step and no dependencies. Open \`index.html\` in any modern browser.

## Files
${files.map((f) => `- \`${f}\``).join("\n")}

## Design
- Tone: ${m.brand.tone}
- Accent color: ${m.brand.palette.accent}, background ${m.brand.palette.bg}
- Font: ${m.brand.font}
- Full details are in \`design-spec.md\`.

## Diagrams
- \`page-map.svg\`: the page from top to bottom, with the palette and type (by Mira).
- \`how-it-works.svg\`: how the files fit together and what happens when someone uses the page (by Ollie).

Open either one in a browser to view it.

## Security and quality
${(m.lessons.length ? m.lessons.map((l) => `- ${l.text}`) : ["- User input is always rendered with textContent."]).join("\n")}
- A Content-Security-Policy meta tag restricts scripts and styles to this site.
- Reviewed by Iris in a real browser at desktop (1280px) and phone (390px) widths: every text color meets WCAG AA contrast.
- Tested by Quinn: every link, form labels, empty submissions, and a 375px phone layout.

## Decisions
${m.decisions.slice(-6).map((d) => `- ${d.text}`).join("\n") || "- None recorded."}
${
  m.preferences.length || feedback
    ? `\n## Notes from the boss\n${[...m.preferences.map((p) => p.text), ...(feedback ? [feedback] : [])].map((p) => `- ${p}`).join("\n")}\n`
    : ""
}`;
  }

  // ---------------- feedback handling ----------------

  /** A boss comment addressed directly to this agent. */
  private async *comment(text: string): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    const me = this.agent;
    const stage = this.getStage();
    const { brand, changes } = interpretFeedback(text, this.memory().brand);
    yield { type: "memory_write", write: { section: "preferences", text } };

    if (changes.length && (me === "design" || me === "code")) {
      yield* this.say("user", `Good call. Changes: ${changes.join(", ")}.`);
      yield { type: "memory_write", write: { section: "brand", palette: brand.palette, font: brand.font, tone: brand.tone, radius: brand.radius, headingScale: brand.headingScale } };
      if (stage === "wireframe" || stage === null) {
        yield* this.designDocs(brand);
        yield* this.say("code", "Updated the palette in Team notes. Use it when you build.");
        return { summary: "Brand updated before build" };
      }
      if (me === "code") {
        yield* this.writeProject(stage, true, ["styles.css"]);
        yield* this.say("design", "Applied the boss's change to styles.css. Have a look.");
        return { summary: "Applied style change" };
      }
      yield* this.designDocs(brand);
      yield { type: "handoff", to: "code", what: "updated palette" };
      yield* this.say("code", `Kai, the boss wants: ${changes.join(", ")}. New tokens are in Team notes. Can you update styles.css?`);
      return { summary: "Asked code to apply brand change", followUp: { agent: "code", instruction: "apply brand update" } };
    }

    const replies: Record<AgentId, string> = {
      lead: "Noted for the whole team. It's in Team notes.",
      design: "Noted. I'll keep it in mind for the design, and it's saved in Team notes.",
      code: "Noted. Saved to Team notes; I'll follow it in the code.",
      security: "Noted. I'll factor that into my review. Saved to Team notes.",
      visual: "Noted. I'll look for it when I open the page. Saved to Team notes.",
      qa: "Noted. I'll add it to my test checklist. Saved to Team notes.",
      docs: "Noted. I'll include it in the README.",
    };
    yield* this.say("user", replies[me]);
    if (me === "docs" && (await this.ctx.readFile("README.md"))) {
      yield* this.write("README.md", this.readme());
    }
    return { summary: "Recorded feedback" };
  }

  private async *followup(instruction: string, from: AgentId): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    const stage = this.getStage() ?? "built";
    yield* this.say(from, instruction === "apply brand update" ? "On it, re-skinning with the new tokens." : `On it: ${instruction}.`);
    yield* this.writeProject(stage === "wireframe" ? "wireframe" : stage, stage !== "built" || this.knowsXssLesson(), ["styles.css"]);
    yield* this.say(from, "Updated styles.css. Live in the preview now.");
    return { summary: "Applied follow-up" };
  }

  /** Rejected at a gate with a reason: the agent addresses it. */
  private async *revise(feedback: string): AsyncGenerator<AgentEvent, TaskResult, EventOutcome | undefined> {
    yield* this.say("user", `Understood: "${feedback}". Revising.`);
    const { brand, changes } = interpretFeedback(feedback, this.memory().brand);
    yield { type: "memory_write", write: { section: "preferences", text: feedback } };
    if (changes.length) {
      yield { type: "memory_write", write: { section: "brand", palette: brand.palette, font: brand.font, tone: brand.tone, radius: brand.radius, headingScale: brand.headingScale } };
      const stage = this.getStage() ?? "built";
      yield* this.writeProject(stage, stage !== "built" || this.knowsXssLesson(), ["styles.css"]);
      yield* this.say("user", `Done: ${changes.join(", ")}. Take another look.`);
    } else {
      yield* this.work("revising", 1500);
      yield* this.say("user", "I've noted it in Team notes and adjusted what I could. Take another look.");
    }
    return { summary: "Revised after feedback" };
  }
}

/** QA's checklist: real checks on the files, like a tester clicking through. */
export function scanForQa(html: string, css: string, js: string): { findings: string[]; passed: string[] } {
  const findings: string[] = [];
  const passed: string[] = [];
  const check = (ok: boolean, pass: string, fail: string) => (ok ? passed.push(pass) : findings.push(fail));

  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const broken = [...html.matchAll(/href="#([^"]*)"/g)].map((m) => m[1]).filter((id) => id && !ids.has(id));
  check(broken.length === 0, "all links go somewhere", `Broken link(s): ${broken.map((b) => `#${b}`).join(", ")} point to sections that don't exist.`);

  const inputs = [...html.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)].map((m) => m[1]);
  const unlabeled = inputs.filter((id) => !new RegExp(`<label[^>]*for="${id}"`).test(html));
  check(unlabeled.length === 0, "every input has a label", `Input(s) without a label: ${unlabeled.join(", ")}. Screen readers can't announce them.`);

  const hasForm = /<form\b/.test(html);
  check(!hasForm || /if\s*\(\s*!\s*(value|text)\s*\)/.test(js), "empty submissions are handled", "Submitting the form empty is accepted. It should ask for input first.");

  const untyped = (html.match(/<button\b(?![^>]*\btype=)[^>]*>/g) ?? []).length;
  check(untyped === 0, "buttons have explicit types", `${untyped} button(s) have no type, so they may submit forms by accident.`);

  check(/name="viewport"/.test(html), "viewport tag is set", "No viewport meta tag, so phones render the desktop layout zoomed out.");

  check(/@media\s*\(\s*max-width/.test(css), "works on a 375px phone", "No mobile breakpoint in styles.css: on a 375px phone the header and form rows can't wrap, so the layout gets cramped or overflows.");
  return { findings, passed };
}

/**
 * The art director without a browser: text colors in styles.css that are faded
 * toward another token with color-mix, measured against that token.
 */
export function scanForContrast(css: string): string[] {
  const tokens = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2]]));
  const findings: string[] = [];
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const m = rule[2].match(/(?:^|;)\s*color:\s*color-mix\(in srgb,\s*var\(--([\w-]+)\)\s*(\d+)%,\s*var\(--([\w-]+)\)\)/);
    if (!m || !tokens[m[1]] || !tokens[m[3]]) continue;
    const bg = tokens[m[3]];
    const fg = mix(bg, tokens[m[1]], Number(m[2]) / 100);
    const ratio = Math.floor(contrast(fg, bg) * 100) / 100;
    if (ratio < 4.5) findings.push(`Low contrast: ${rule[1].trim()} text is ${fg} on ${bg} (${ratio}:1); text this size needs 4.5:1.`);
  }
  return findings;
}

/** Real static checks on the generated files (not scripted). */
export function scanForIssues(html: string, js: string): string[] {
  const findings: string[] = [];
  if (/\.innerHTML\s*\+?=\s*[^;]*\+/.test(js)) {
    findings.push("XSS: script.js builds HTML from user input with innerHTML. Input like <img src=x onerror=alert(1)> would run code.");
  }
  if (/\son[a-z]+\s*=\s*["']/i.test(html)) {
    findings.push("An inline onclick handler in index.html prevents a strict Content-Security-Policy.");
  }
  if (!/Content-Security-Policy/i.test(html)) {
    findings.push("No Content-Security-Policy, so injected scripts would run unrestricted.");
  }
  return findings;
}
