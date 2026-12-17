// A dry run of the real-Claude path: no API key, no cost, nothing sent to Anthropic.
//
// 1. Starts a fake Claude API on this machine. It answers like the real one
//    (streamed responses, thinking blocks, tool calls, prompt-cache usage, one
//    simulated "overloaded" error) and checks every request against the rules
//    current models enforce: no sampling parameters, no prefill, no thinking
//    budgets, no forced tool choice, every tool call answered, and earlier turns
//    passed back unchanged.
// 2. Starts the app with BRAIN=claude pointed at the fake, in a throwaway folder.
// 3. Runs a whole project over the WebSocket, approving every gate, and reports.
//    It also cuts one reply off at max_tokens, to check the agent recovers.
//
//   npm run dry-run:claude                      (the boss approves each gate)
//   npm run dry-run:claude -- claude-opus-5-5 --auto   (another model, auto-approve)
//   npm run dry-run:claude -- --edit            (open an existing project and change it)

import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { WebSocket } from "ws";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GOAL = "A landing page for a coffee shop called Bean There";
const TIMEOUT_MS = 180_000;

// ---------------------------------------------------------------- the fake API

const EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const problems = new Set();
const stats = { requests: 0, overloads: 0, cacheReads: 0, images: 0, lookError: "", models: new Set() };
// The model picked in the top bar for this run (npm run dry-run:claude -- claude-opus-5-5).
const ARGS = process.argv.slice(2);
const AUTO = ARGS.includes("--auto");
const EDIT = ARGS.includes("--edit");
const PICKED = ARGS.find((a) => !a.startsWith("--")) || "claude-sonnet-5-5";
/** Per conversation: the assistant turns we sent, to check they come back unchanged. */
const conversations = new Map();
let nextId = 0;
let reviews = 0;
let looks = 0;
let tests = 0;
let cutOff = false;
const toolUse = { check_page: 0 };
const editSeen = { existingNote: false, missingReported: false };
const id = (prefix) => `${prefix}_dry${String(++nextId).padStart(5, "0")}`;

function checkRequest(body) {
  const errs = [];
  if (typeof body.model !== "string") errs.push("the request has no model");
  else stats.models.add(body.model);
  if (!Number.isInteger(body.max_tokens) || body.max_tokens < 1 || body.max_tokens > 128000) errs.push(`max_tokens is out of range (${body.max_tokens})`);
  for (const k of ["temperature", "top_p", "top_k"]) if (k in body) errs.push(`"${k}" is rejected by current models`);
  if (body.thinking && (body.thinking.type === "enabled" || "budget_tokens" in body.thinking)) errs.push("thinking budgets (budget_tokens) are rejected by current models");
  if (body.tool_choice?.type === "any" || body.tool_choice?.type === "tool") errs.push(`forced tool_choice "${body.tool_choice.type}" is rejected by current Opus, Sonnet and Fable models`);
  const effort = body.output_config?.effort;
  if (effort !== undefined && !EFFORTS.includes(effort)) errs.push(`unknown effort "${effort}"`);
  if (!Array.isArray(body.tools) || body.tools.some((t) => !t.name || t.input_schema?.type !== "object")) errs.push("a tool definition is malformed");
  const msgs = body.messages;
  if (!Array.isArray(msgs) || msgs.length === 0) return [...errs, "the request has no messages"];
  if (msgs[0].role !== "user") errs.push("the first message must come from the user");
  if (msgs.at(-1).role !== "user") errs.push("the last message is from the assistant (prefill is rejected by current models)");
  msgs.forEach((m, i) => {
    if (m.role !== "assistant" || !Array.isArray(m.content)) return;
    const calls = m.content.filter((b) => b.type === "tool_use").map((b) => b.id);
    const next = msgs[i + 1];
    const answered = Array.isArray(next?.content) ? next.content.filter((b) => b.type === "tool_result").map((b) => b.tool_use_id) : [];
    const missing = calls.filter((c) => !answered.includes(c));
    if (missing.length) errs.push("tool calls were not all answered in the next message");
  });
  return [...errs, ...checkScreenshots(msgs)];
}

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

/** The newest look_at_page answer must carry real images the API would accept. */
function checkScreenshots(msgs) {
  const last = msgs.at(-1);
  const prev = msgs.at(-2);
  if (!Array.isArray(last?.content) || !Array.isArray(prev?.content)) return [];
  const looks = new Set(prev.content.filter((b) => b.type === "tool_use" && b.name === "look_at_page").map((b) => b.id));
  const errs = [];
  for (const r of last.content) {
    if (r.type !== "tool_result" || !looks.has(r.tool_use_id)) continue;
    if (r.is_error) {
      stats.lookError = typeof r.content === "string" ? r.content : "look_at_page failed";
      continue;
    }
    const images = Array.isArray(r.content) ? r.content.filter((b) => b.type === "image") : [];
    if (!images.length) errs.push("look_at_page answered without any images");
    for (const img of images) {
      const s = img.source ?? {};
      if (s.type !== "base64" || !MEDIA_TYPES.includes(s.media_type) || typeof s.data !== "string" || !s.data) errs.push("a screenshot image block is malformed");
      else if ((s.data.length * 3) / 4 > 5 * 1024 * 1024) errs.push("a screenshot is over the API's 5 MB image limit");
    }
    stats.images += images.length;
  }
  return errs;
}

/** Images are billed by size in pixels, not by the length of their base64 text. */
function imageBytes(msgs) {
  let n = 0;
  let bytes = 0;
  for (const m of msgs) {
    if (!Array.isArray(m.content)) continue;
    for (const b of m.content) {
      for (const c of b.type === "tool_result" && Array.isArray(b.content) ? b.content : [b]) {
        if (c.type === "image" && typeof c.source?.data === "string") {
          n++;
          bytes += c.source.data.length;
        }
      }
    }
  }
  return { n, bytes };
}

/** Only the fields that matter, so SDK bookkeeping fields can't cause false alarms. */
function essence(block) {
  if (block.type === "thinking") return { type: block.type, thinking: block.thinking, signature: block.signature };
  if (block.type === "text") return { type: block.type, text: block.text };
  if (block.type === "tool_use") return { type: block.type, id: block.id, name: block.name, input: block.input };
  return { type: block.type };
}

function checkHistory(key, msgs) {
  const sent = conversations.get(key) ?? [];
  const back = msgs.filter((m) => m.role === "assistant").map((m) => (Array.isArray(m.content) ? m.content : [{ type: "text", text: m.content }]));
  for (let i = 0; i < Math.min(sent.length, back.length); i++) {
    if (!isDeepStrictEqual(sent[i].map(essence), back[i].map(essence))) {
      return [`assistant turn ${i + 1} came back changed (thinking blocks must be passed back exactly as received)`];
    }
  }
  return [];
}

const TASKS = [
  // Edit runs (an existing project the boss opened)
  ["kickoff", "Kick off the changes"],
  ["survey", "Survey the existing design"],
  ["edit", "Make the changes the boss asked for"],
  ["test", "Test the changed site"],
  ["docs", "Update the docs for the changes"],
  // New projects
  ["kickoff", "Kick off the project"],
  ["design", "Design the project"],
  ["build", "Build the real site"],
  ["review", "Security-review"],
  ["fix", "Rex blocked your build"],
  ["polish", "Do a small polish pass"],
  ["test", "Test the finished site"],
  ["qa_fix", "Quinn (QA) found these bugs"],
  ["visual_review", "Review how the finished site looks"],
  ["visual_fix", "looked at the page in a real browser and found"],
  ["docs", "README.md for a beginner"],
  ["revise", "The boss did not approve yet"],
  ["triage", "sent a comment to the whole team"],
  ["comment", "The boss sent you a comment"],
  ["followup", "asked you to follow up"],
  ["wrapup", "approved the final sign-off"],
];

const FILES = {
  spec: "# Design spec\n\n| Token | Value |\n|---|---|\n| bg | #fdf8f3 |\n| accent | #c2410c |\n\nSections: hero, menu, visit us, newsletter.\n",
  wireframe: '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bean There</title><link rel="stylesheet" href="styles.css"></head>\n<body><header class="box">Header</header><main><section class="box">Hero</section><section class="box">Menu</section></main></body>\n</html>\n',
  wireCss: ".box { border: 2px dashed #999; padding: 24px; margin: 12px; color: #666; }\n",
  html:
    '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta http-equiv="Content-Security-Policy" content="default-src \'self\'">\n<title>Bean There</title>\n<link rel="stylesheet" href="styles.css">\n</head>\n<body>\n<header><a href="#menu">Menu</a> <a href="#visit">Visit us</a></header>\n<main>\n<section class="hero"><h1>Bean There</h1><p>Small-batch coffee, big-hearted mornings.</p></section>\n<section id="menu"><h2>Menu</h2><ul><li>Espresso</li><li>Flat white</li></ul></section>\n<section id="visit"><h2>Visit us</h2><p>12 Roast Street</p></section>\n<form id="signup"><label for="email">Email</label><input id="email" type="email" required><button type="submit">Join</button><p id="thanks"></p></form>\n</main>\n<script src="script.js"></script>\n</body>\n</html>\n',
  css: "body { margin: 0; font-family: Georgia, serif; background: #fdf8f3; color: #2b1d14; }\n.hero { padding: 64px 24px; }\n@media (max-width: 600px) { .hero { padding: 32px 16px; } }\n",
  js: 'document.getElementById("signup").addEventListener("submit", (e) => {\n  e.preventDefault();\n  const email = document.getElementById("email").value.trim();\n  document.getElementById("thanks").textContent = email ? "Thanks, see you soon!" : "Please enter an email.";\n});\n',
  readme: "# Bean There\n\nA landing page for a coffee shop. Open index.html in a browser.\n\n- index.html: the page\n- styles.css: the look\n- script.js: the newsletter form\n\n## Diagrams\n- page-map.svg\n- how-it-works.svg\n",
  pageMap: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 400" width="960"><rect width="960" height="400" fill="#fdf8f3"/><text x="40" y="50" font-size="20">Bean There: page map</text><rect x="40" y="80" width="380" height="40" fill="#fff" stroke="#999"/><text x="56" y="105">Header</text></svg>\n',
  howItWorks: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 300" width="960"><rect width="960" height="300" fill="#faf8f3"/><text x="40" y="50" font-size="20">How it works</text><rect x="40" y="90" width="200" height="60" fill="#fff" stroke="#000"/><text x="56" y="125">index.html</text></svg>\n',
};

// --edit: the boss's own project. A marker that must survive, a stylesheet linked
// with a leading slash, a script that isn't called script.js, and an image and
// a font that can't be copied (the page must not report them missing).
const MARKER = "Fixture-Marker-7f3a";
const PROJECT = {
  name: "my-shop",
  files: [
    {
      path: "index.html",
      content: `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>My Shop</title>\n<link rel="stylesheet" href="/css/site.css">\n</head>\n<body>\n<header><img src="img/logo.png" alt="My Shop" width="120" height="40"><h1>My Shop</h1></header>\n<main><p id="tag">${MARKER}</p><ul id="items"></ul></main>\n<script src="app.js"></script>\n</body>\n</html>\n`,
    },
    { path: "css/site.css", content: '@font-face { font-family: Brand; src: url("../fonts/brand.woff2"); }\nbody { font-family: Brand, Verdana, sans-serif; color: #222; background: #fff; margin: 0; padding: 16px; }\n' },
    { path: "app.js", content: 'const items = ["Mug", "Tee"];\nfor (const name of items) {\n  const li = document.createElement("li");\n  li.textContent = name;\n  document.getElementById("items").appendChild(li);\n}\n' },
    { path: "README.md", content: "# My Shop\n\nA tiny shop page. Open index.html.\n" },
  ],
  skipped: ["img/logo.png", "fonts/brand.woff2"],
};
const EDITED = {
  html: PROJECT.files[0].content.replace("</main>", '<button type="button" id="theme">Dark mode</button></main>'),
  js: PROJECT.files[2].content + 'document.getElementById("theme").addEventListener("click", () => document.body.classList.toggle("dark"));\n',
  css: PROJECT.files[1].content + "body.dark { background: #111; color: #eee; }\n",
  readme: PROJECT.files[3].content + "\n## Changes\n\n- A dark mode button (app.js, css/site.css, index.html).\n",
  spec: "# Design spec: My Shop\n\nVerdana on white, text #222.\n\n## Requested changes\n\nA dark mode toggle.\n",
};

const call = (name, input) => ({ name, input });

/** The same agent behavior, on the boss's own project (--edit). */
function editPlan(task) {
  switch (task) {
    case "kickoff":
      return { text: "Reading the site first.", calls: [call("read_file", { path: "index.html" }), call("write_memory", { section: "project", text: "my-shop" }), call("write_memory", { section: "stack", text: "HTML, CSS, JavaScript" }), call("handoff", { to: "design", what: "change request" }), call("send_message", { to: "all", text: "Change: add a dark mode button. Files: index.html, app.js, css/site.css." })] };
    case "survey":
      return { text: "", calls: [call("read_file", { path: "css/site.css" }), call("update_brand", { bg: "#ffffff", surface: "#ffffff", text: "#222222", muted: "#555555", accent: "#0055aa", accent2: "#003377", font: "Verdana, sans-serif", tone: "plain", radius: 4, heading_scale: 1.2 }), call("write_file", { path: "design-spec.md", content: EDITED.spec }), call("send_message", { to: "code", text: "Dark mode: #111 background, #eee text." })] };
    case "edit":
      return { text: "", calls: [call("read_file", { path: "app.js" }), call("write_file", { path: "index.html", content: EDITED.html }), call("write_file", { path: "app.js", content: EDITED.js }), call("write_file", { path: "css/site.css", content: EDITED.css }), call("check_page", {}), call("handoff", { to: "security", what: "the changes" }), call("request_approval", { title: "Send the changes to security review?", summary: "A dark mode button in index.html, app.js and css/site.css." })] };
    case "fix":
    case "qa_fix":
      return { text: "", calls: [call("write_file", { path: "app.js", content: EDITED.js }), call("send_message", { to: task === "fix" ? "security" : "qa", text: "Fixed, please re-check." }), call("handoff", { to: task === "fix" ? "security" : "qa", what: "the fix" })] };
    case "visual_fix":
      return { text: "", calls: [call("write_file", { path: "css/site.css", content: EDITED.css + "footer { color: #444; }\n" }), call("send_message", { to: "visual", text: "Fixed, please look again." }), call("handoff", { to: "visual", what: "the fix" })] };
    case "docs":
      return { text: "", calls: [call("read_file", { path: "README.md" }), call("write_file", { path: "README.md", content: EDITED.readme }), call("request_approval", { title: "Final sign-off?", summary: "README has a Changes section." })] };
    case "design":
    case "build":
    case "polish":
      problems.add(`an edit run reached the "${task}" task, which rewrites the boss's site`);
      return { text: "", calls: [] };
    default:
      return null;
  }
}

/** What a sensible agent would do for each task: act on turn 1, finish on turn 2. */
function plan(task, turn) {
  const finish = (extra = {}) => ({ text: "", calls: [call("finish_task", { summary: "Done.", ...extra })] });
  if (turn > 0) {
    if (task === "review") {
      reviews++;
      return reviews === 1
        ? { text: "Two problems.", calls: [call("send_message", { to: "code", text: "1. Missing CSP on one page. 2. Inline handler." }), call("write_memory", { section: "lessons", text: "Always add a CSP meta tag." }), call("finish_task", { summary: "Blocked.", verdict: "fail", findings: ["Missing Content-Security-Policy", "Inline event handler"] })] }
        : { text: "", calls: [call("send_message", { to: "all", text: "Security review passed." }), call("finish_task", { summary: "Clean.", verdict: "pass" })] };
    }
    if (task === "visual_review") {
      looks++;
      return looks === 1
        ? { text: "The footer text is too faint.", calls: [call("send_message", { to: "code", text: "1. Footer text is 2.1:1 on the background; make it at least 4.5:1." }), call("write_memory", { section: "lessons", text: "Keep text at 4.5:1 contrast or better." }), call("finish_task", { summary: "One visual problem.", verdict: "fail", findings: ["Footer text contrast is 2.1:1; needs 4.5:1"] })] }
        : { text: "", calls: [call("send_message", { to: "all", text: "Looks right on desktop and phone." }), call("handoff", { to: "qa", what: "reviewed site" }), call("finish_task", { summary: "Looks right.", verdict: "pass" })] };
    }
    if (task === "test") {
      tests++;
      return tests === 1
        ? { text: "", calls: [call("send_message", { to: "code", text: "1. The email field accepts only spaces." }), call("finish_task", { summary: "One bug.", verdict: "fail", findings: ["Empty email is accepted"] })] }
        : { text: "", calls: [call("handoff", { to: "docs", what: "tested site" }), call("finish_task", { summary: "All checks passed.", verdict: "pass" })] };
    }
    if (task === "triage") return finish({ route_to: "lead" });
    return finish();
  }
  const edited = EDIT ? editPlan(task) : null;
  if (edited) return edited;
  switch (task) {
    case "kickoff":
      return { text: "Let's get going.", calls: [call("send_message", { to: "all", text: "Morning team! New project: Bean There." }), call("write_memory", { section: "project", text: "Bean There: a coffee shop landing page" }), call("write_memory", { section: "stack", text: "HTML, CSS, Vanilla JavaScript" }), call("handoff", { to: "design", what: "project brief" }), call("send_message", { to: "design", text: "Mira, you're up: hero, menu, visit us." })] };
    case "design":
      return { text: "Warm and welcoming.", calls: [call("read_memory", {}), call("update_brand", { bg: "#fdf8f3", surface: "#ffffff", text: "#2b1d14", muted: "#7a6a5c", accent: "#c2410c", accent2: "#9a3412", font: "Georgia, serif", tone: "warm and welcoming", radius: 12, heading_scale: 1.25 }), call("write_file", { path: "design-spec.md", content: FILES.spec }), call("write_file", { path: "page-map.svg", content: FILES.pageMap }), call("write_file", { path: "index.html", content: FILES.wireframe }), call("write_file", { path: "styles.css", content: FILES.wireCss }), call("send_message", { to: "code", text: "Spec and palette are in Team notes." }), call("request_approval", { title: "Approve the design direction?", summary: "Warm palette, Georgia type, four sections." })] };
    case "build":
      return { text: "", calls: [call("read_file", { path: "design-spec.md" }), call("write_file", { path: "index.html", content: FILES.html }), call("write_file", { path: "styles.css", content: FILES.css }), call("write_file", { path: "script.js", content: FILES.js }), call("check_page", {}), call("handoff", { to: "security", what: "the build" }), call("request_approval", { title: "Send the build to security review?", summary: "index.html, styles.css and script.js are written." })] };
    case "review":
      return { text: "Reading the files.", calls: [call("read_file", { path: "index.html" }), call("read_file", { path: "script.js" }), call("list_files", {})] };
    case "test":
      return { text: "Loading it in a browser first.", calls: [call("check_page", {}), call("read_file", { path: "index.html" }), call("read_file", { path: "script.js" })] };
    case "fix":
    case "qa_fix":
      return { text: "", calls: [call("write_file", { path: "script.js", content: FILES.js }), call("write_memory", { section: "decisions", text: "Validate input before using it." }), call("send_message", { to: task === "fix" ? "security" : "qa", text: "Fixed, please re-check." }), call("handoff", { to: task === "fix" ? "security" : "qa", what: "the fix" })] };
    case "polish":
      return { text: "", calls: [call("write_file", { path: "styles.css", content: FILES.css + "a:focus-visible { outline: 2px solid #c2410c; }\n" }), call("handoff", { to: "visual", what: "polished site" })] };
    case "visual_review":
      return { text: "Opening it in a browser.", calls: [call("read_file", { path: "design-spec.md" }), call("look_at_page", { device: "both" })] };
    case "visual_fix":
      return { text: "", calls: [call("write_file", { path: "styles.css", content: FILES.css + "footer { color: #5c4a3d; }\n" }), call("write_memory", { section: "decisions", text: "Footer text is #5c4a3d (7:1)." }), call("send_message", { to: "visual", text: "Fixed, please look again." }), call("handoff", { to: "visual", what: "the fix" })] };
    case "docs":
      return { text: "", calls: [call("list_files", {}), call("write_file", { path: "how-it-works.svg", content: FILES.howItWorks }), call("write_file", { path: "README.md", content: FILES.readme }), call("send_message", { to: "all", text: "README is up." }), call("request_approval", { title: "Final sign-off?", summary: "The site and README are ready." })] };
    case "wrapup":
      return { text: "", calls: [call("send_message", { to: "all", text: "Shipped. Great work, everyone." }), call("write_memory", { section: "decisions", text: "Shipped v1." })] };
    default:
      return { text: "", calls: [call("send_message", { to: "user", text: "On it." })] };
  }
}

function respond(res, body, key, rawLength) {
  const img = imageBytes(body.messages);
  const promptTokens = Math.ceil((rawLength - img.bytes) / 4) + img.n * 1500;
  const userTask = typeof body.messages[0].content === "string" ? body.messages[0].content : "";
  const kind = TASKS.find(([, marker]) => userTask.includes(marker))?.[0] ?? "unknown";
  if (kind === "unknown") problems.add("a task prompt didn't match any known task");
  const turn = body.messages.filter((m) => m.role === "assistant").length;
  const making = EDIT ? "edit" : "build";
  for (const t of body.tools ?? []) if (t.name in toolUse && kind === making) toolUse[t.name] = Math.max(toolUse[t.name], 1);
  if (EDIT) {
    if (userTask.includes("<existing_project>") && userTask.includes("img/logo.png")) editSeen.existingNote = true;
    for (const m of body.messages) {
      for (const b of Array.isArray(m.content) ? m.content : []) {
        if (b.type !== "tool_result") continue;
        const text = typeof b.content === "string" ? b.content : JSON.stringify(b.content);
        if (/missing file[^"\n]*(logo\.png|brand\.woff2)|asks for (img\/logo\.png|fonts\/brand\.woff2)|broken image[^"\n]*logo/i.test(text)) editSeen.missingReported = true;
      }
    }
  }
  // The first build reply runs out of room halfway through a file, as a long
  // reply can: the app must drop it and ask again, not write half a file.
  if (kind === making && turn === 0 && !cutOff) {
    cutOff = true;
    const partial = [
      { type: "thinking", thinking: "", signature: id("sig") },
      { type: "tool_use", id: id("toolu"), name: "write_file", input: { path: "index.html", content: FILES.html.slice(0, 120) } },
    ];
    return send(res, body, partial, "max_tokens", { input_tokens: 500, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 64000 });
  }
  if (kind === making && turn === 0) {
    const note = body.messages.at(-1);
    if (typeof note.content !== "string" || !note.content.includes("cut off")) problems.add("after a cut-off reply the agent wasn't asked to retry in smaller pieces");
  }
  const { text, calls } = plan(kind, turn);
  // Current models think first; the text comes back empty unless display is "summarized".
  const content = [{ type: "thinking", thinking: "", signature: id("sig") }];
  if (text) content.push({ type: "text", text });
  for (const c of calls) content.push({ type: "tool_use", id: id("toolu"), name: c.name, input: c.input });
  for (const c of calls) if (c.name === "check_page") stats.checks = (stats.checks ?? 0) + 1;
  conversations.set(key, [...(conversations.get(key) ?? []), content]);

  // Usage, as prompt caching would report it.
  const total = Math.max(64, promptTokens);
  const conv = conversations.get(key);
  const cached = body.cache_control ? (conv.length > 1 ? Math.floor(total * 0.85) : 0) : 0;
  if (cached) stats.cacheReads++;
  const written = body.cache_control ? total - cached - 20 : 0;
  const usage = { input_tokens: total - cached - written, cache_creation_input_tokens: written, cache_read_input_tokens: cached, output_tokens: Math.ceil(JSON.stringify(content).length / 4) };
  send(res, body, content, "tool_use", usage);
}

/** Answer like the API: streamed events, or one JSON message. */
function send(res, body, content, stopReason, usage) {
  const message = { id: id("msg"), type: "message", role: "assistant", model: body.model, content, stop_reason: stopReason, stop_sequence: null, usage };

  if (!body.stream) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(message));
    return;
  }
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
  const emit = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  emit("message_start", { message: { ...message, content: [], stop_reason: null, usage: { ...usage, output_tokens: 1 } } });
  content.forEach((block, index) => {
    if (block.type === "thinking") {
      emit("content_block_start", { index, content_block: { type: "thinking", thinking: "", signature: "" } });
      emit("content_block_delta", { index, delta: { type: "signature_delta", signature: block.signature } });
    } else if (block.type === "text") {
      emit("content_block_start", { index, content_block: { type: "text", text: "" } });
      emit("content_block_delta", { index, delta: { type: "text_delta", text: block.text } });
    } else {
      emit("content_block_start", { index, content_block: { type: "tool_use", id: block.id, name: block.name, input: {} } });
      // stream the input in pieces, as a long file would arrive
      const json = JSON.stringify(block.input);
      for (let i = 0; i < json.length; i += 200) emit("content_block_delta", { index, delta: { type: "input_json_delta", partial_json: json.slice(i, i + 200) } });
    }
    emit("content_block_stop", { index });
  });
  emit("message_delta", { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: usage.output_tokens } });
  emit("message_stop", {});
  res.end();
}

function fakeApi(req, res) {
  const fail = (status, type, message) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify({ type: "error", error: { type, message } }));
  };
  if (req.method !== "POST" || !req.url.startsWith("/v1/messages")) return fail(404, "not_found_error", "Only POST /v1/messages is faked");
  // Credentials must be sent, but are never read or printed.
  if (!req.headers["x-api-key"] && !req.headers.authorization) return fail(401, "authentication_error", "No credentials sent");
  if (!req.headers["anthropic-version"]) problems.add("the anthropic-version header is missing");
  let raw = "";
  req.on("data", (d) => (raw += d));
  req.on("end", () => {
    stats.requests++;
    // The real API is sometimes overloaded: the SDK should retry by itself.
    if (stats.requests === 1) {
      stats.overloads++;
      return fail(529, "overloaded_error", "Overloaded (simulated)");
    }
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail(400, "invalid_request_error", "Body is not JSON");
    }
    const key = `${typeof body.system === "string" ? body.system : JSON.stringify(body.system)}\n${JSON.stringify(body.messages?.[0])}`;
    const errs = [...checkRequest(body), ...checkHistory(key, body.messages ?? [])];
    if (errs.length) {
      errs.forEach((e) => problems.add(e));
      return fail(400, "invalid_request_error", errs.join("; "));
    }
    respond(res, body, key, raw.length);
  });
}

// ---------------------------------------------------------------- the driver

const listen = (server) => new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));

async function freePort() {
  const s = createServer();
  const port = await listen(s);
  await new Promise((r) => s.close(r));
  return port;
}

async function waitForHealth(port, deadline) {
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (r.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("The app server didn't start");
}

function runProject(port) {
  const seen = { phases: [], approvals: 0, files: new Set(), messages: 0, shots: 0, errors: [], cost: 0, verdicts: [], status: "", userFiles: new Set(), final: new Map(), badImportRefused: false };
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: { origin: `http://localhost:${port}` } });
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error(`The run didn't finish within ${TIMEOUT_MS / 1000}s (last phase: ${seen.phases.at(-1) ?? "none"})`));
    }, TIMEOUT_MS);
    ws.on("error", (e) => reject(e));
    ws.on("message", (data) => {
      const msg = JSON.parse(data.toString());
      const startRun = () => ws.send(JSON.stringify({ type: "start", goal: EDIT ? "Add a dark mode button" : GOAL, templateId: EDIT ? undefined : "coffee", budgetUsd: 5, model: PICKED, autoApprove: AUTO || undefined, edit: EDIT || undefined }));
      if (msg.kind === "hello") {
        if (!EDIT) startRun();
        else {
          // A path that escapes the folder must be refused before the real project is opened.
          ws.send(JSON.stringify({ type: "import_project", name: "bad", files: [{ path: "../evil.js", content: "x" }, PROJECT.files[0]], skipped: [] }));
          ws.send(JSON.stringify({ type: "import_project", ...PROJECT }));
        }
      }
      if (msg.kind === "staged" && EDIT && msg.staged) {
        if (msg.staged.name !== PROJECT.name || msg.staged.files !== PROJECT.files.length) seen.errors.push(`the opened project came back wrong: ${JSON.stringify(msg.staged)}`);
        startRun();
      }
      if (msg.kind === "notice" && msg.level === "error") {
        if (EDIT && !seen.badImportRefused && msg.message.startsWith("import_project")) seen.badImportRefused = true;
        else seen.errors.push(msg.message);
      }
      if (msg.kind !== "event") return;
      const e = msg.event;
      if (e.type === "phase") seen.phases.push(e.label);
      if (e.type === "message") seen.messages++;
      if (e.type === "file_written") {
        seen.files.add(e.path);
        seen.final.set(e.path, e.content);
        if (e.by === "user") seen.userFiles.add(e.path);
        else if (EDIT && seen.userFiles.size < PROJECT.files.length) seen.errors.push(`${e.by} wrote ${e.path} before the boss's project was copied in`);
      }
      if (e.type === "screenshots") seen.shots += e.shots.length;
      if (e.type === "usage") seen.cost += e.costUsd;
      if (e.type === "error") seen.errors.push(e.message);
      if (e.type === "run_paused" && e.reason !== "user") {
        // The app pauses a run it can't continue (an API error, the budget): report it now.
        seen.errors.push(`run paused (${e.reason}): ${e.detail ?? ""}`);
        seen.status = "paused";
        clearTimeout(timer);
        ws.close();
        resolve(seen);
      }
      if (e.type === "approval_requested" && !AUTO) {
        seen.approvals++;
        ws.send(JSON.stringify({ type: "approve", id: e.id }));
      }
      if (e.type === "approval_resolved" && AUTO && e.auto) seen.approvals++;
      if (e.type === "run_finished") {
        seen.status = e.status;
        clearTimeout(timer);
        ws.close();
        resolve(seen);
      }
    });
  });
}

async function main() {
  const state = mkdtempSync(path.join(tmpdir(), "agentoffice-dry-run-"));
  const fake = createServer(fakeApi);
  const fakePort = await listen(fake);
  const appPort = await freePort();
  const env = { ...process.env, BRAIN: "claude", ANTHROPIC_API_KEY: "dry-run-not-a-real-key", ANTHROPIC_BASE_URL: `http://127.0.0.1:${fakePort}`, SERVER_PORT: String(appPort), AGENTOFFICE_STATE_DIR: state };
  delete env.ANTHROPIC_AUTH_TOKEN;
  const app = spawn(process.execPath, [path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs"), "server/index.ts"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let appLog = "";
  app.stdout.on("data", (d) => (appLog += d));
  app.stderr.on("data", (d) => (appLog += d));

  let seen;
  let failure;
  try {
    await waitForHealth(appPort, Date.now() + 30_000);
    seen = await runProject(appPort);
  } catch (e) {
    failure = e instanceof Error ? e.message : String(e);
  } finally {
    app.kill();
    fake.close();
    rmSync(state, { recursive: true, force: true });
  }

  const model = /model=(\S+)/.exec(appLog)?.[1] ?? "?";
  const used = [...stats.models];
  if (used.some((m) => m !== PICKED)) problems.add(`requests used ${used.join(", ")} instead of the picked model ${PICKED}`);
  const expectFiles = EDIT ? ["index.html", "css/site.css", "app.js", "README.md", "design-spec.md"] : ["index.html", "styles.css", "script.js", "design-spec.md", "page-map.svg", "how-it-works.svg", "README.md"];
  const missing = seen ? expectFiles.filter((f) => !seen.files.has(f)) : expectFiles;
  if (!cutOff) problems.add("the cut-off reply was never sent");
  if (!toolUse.check_page) problems.add(`Kai's ${EDIT ? "edit" : "build"} task didn't offer the check_page tool`);
  if (seen && !EDIT && seen.approvals < 3) problems.add(`only ${seen.approvals} approval(s) went through`);
  if (EDIT && seen) {
    if (seen.approvals !== 2) problems.add(`an edit run should ask for 2 approvals (changes, final), not ${seen.approvals}`);
    if (seen.userFiles.size !== PROJECT.files.length) problems.add(`${seen.userFiles.size} of the boss's ${PROJECT.files.length} files were copied in`);
    if (!seen.badImportRefused) problems.add("an import with a path outside the folder was not refused");
    if (!(seen.final.get("index.html") ?? "").includes(MARKER)) problems.add("the boss's own content in index.html was lost");
    if (!(seen.final.get("README.md") ?? "").startsWith(PROJECT.files[3].content.trim())) problems.add("the boss's README was replaced instead of extended");
    for (const ph of ["Design", "Build", "Polish"]) if (seen.phases.includes(ph)) problems.add(`the edit run went through "${ph}"`);
    if (!editSeen.existingNote) problems.add("the task prompt didn't list the files that weren't copied");
    if (editSeen.missingReported) problems.add("the browser check reported an uncopied image or font as missing");
  }
  const ok = !failure && seen?.status === "completed" && problems.size === 0 && seen.errors.length === 0 && missing.length === 0;

  console.log(`\nClaude dry run${EDIT ? ", editing an existing project" : ""} (fake API on this machine: no key, no cost)`);
  console.log(`  Model:          ${PICKED} picked for the run (default in .env: ${model}); requests used ${used.join(", ") || "none"}`);
  console.log(`  API requests:   ${stats.requests} (${stats.overloads} simulated overload, retried by the SDK; ${stats.cacheReads} served from the prompt cache)`);
  console.log(`  API rules:      ${problems.size ? `${problems.size} problem(s)` : "every request passed"}`);
  for (const p of problems) console.log(`    - ${p}`);
  if (seen) {
    console.log(`  Pipeline:       ${[...new Set(seen.phases)].join(" > ") || "(none)"}`);
    console.log(`  Approvals:      ${seen.approvals} ${AUTO ? "auto-approved" : "requested and approved"}`);
    console.log(`  Cut-off reply:  ${cutOff ? "one build reply hit max_tokens; the agent retried" : "not exercised"}`);
    console.log(`  check_page:     ${stats.checks ?? 0} call(s) answered`);
    console.log(`  Screenshots:    ${stats.images ? `${stats.images} images reached the model (${seen.shots} shown in the chat)` : `none (${stats.lookError || "look_at_page was never answered"})`}`);
    console.log(`  Files written:  ${[...seen.files].sort((a, b) => a.localeCompare(b, "en")).join(", ") || "(none)"}${missing.length ? `  (missing: ${missing.join(", ")})` : ""}`);
    if (EDIT) console.log(`  Opened project: ${seen.userFiles.size} files copied in first; bad path ${seen.badImportRefused ? "refused" : "NOT refused"}; uncopied image and font ${editSeen.missingReported ? "REPORTED missing" : "not reported missing"}`);
    console.log(`  Chat messages:  ${seen.messages}`);
    console.log(`  Cost meter:     $${seen.cost.toFixed(4)} (fake token counts, real prices and cache rates)`);
    console.log(`  Run status:     ${seen.status}`);
    for (const e of seen.errors) console.log(`  Error:          ${e}`);
  }
  if (failure) console.log(`  Failure:        ${failure}`);
  console.log(`\n${ok ? "PASS: the real-Claude path works end to end. Add your key to .env and set BRAIN=claude." : "FAIL"}\n`);
  if (!ok && appLog.trim()) console.log(`App server output:\n${appLog.trim()}\n`);
  process.exit(ok ? 0 : 1);
}

void main();
