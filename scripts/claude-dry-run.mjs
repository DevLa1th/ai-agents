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
//
//   npm run dry-run:claude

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
const PICKED = process.argv[2] || "claude-sonnet-5-5";
/** Per conversation: the assistant turns we sent, to check they come back unchanged. */
const conversations = new Map();
let nextId = 0;
let reviews = 0;
let looks = 0;
let tests = 0;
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

const call = (name, input) => ({ name, input });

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
  switch (task) {
    case "kickoff":
      return { text: "Let's get going.", calls: [call("send_message", { to: "all", text: "Morning team! New project: Bean There." }), call("write_memory", { section: "project", text: "Bean There: a coffee shop landing page" }), call("write_memory", { section: "stack", text: "HTML, CSS, Vanilla JavaScript" }), call("handoff", { to: "design", what: "project brief" }), call("send_message", { to: "design", text: "Mira, you're up: hero, menu, visit us." })] };
    case "design":
      return { text: "Warm and welcoming.", calls: [call("read_memory", {}), call("update_brand", { bg: "#fdf8f3", surface: "#ffffff", text: "#2b1d14", muted: "#7a6a5c", accent: "#c2410c", accent2: "#9a3412", font: "Georgia, serif", tone: "warm and welcoming", radius: 12, heading_scale: 1.25 }), call("write_file", { path: "design-spec.md", content: FILES.spec }), call("write_file", { path: "page-map.svg", content: FILES.pageMap }), call("write_file", { path: "index.html", content: FILES.wireframe }), call("write_file", { path: "styles.css", content: FILES.wireCss }), call("send_message", { to: "code", text: "Spec and palette are in Team notes." }), call("request_approval", { title: "Approve the design direction?", summary: "Warm palette, Georgia type, four sections." })] };
    case "build":
      return { text: "", calls: [call("read_file", { path: "design-spec.md" }), call("write_file", { path: "index.html", content: FILES.html }), call("write_file", { path: "styles.css", content: FILES.css }), call("write_file", { path: "script.js", content: FILES.js }), call("handoff", { to: "security", what: "the build" }), call("request_approval", { title: "Send the build to security review?", summary: "index.html, styles.css and script.js are written." })] };
    case "review":
    case "test":
      return { text: "Reading the files.", calls: [call("read_file", { path: "index.html" }), call("read_file", { path: "script.js" }), call("list_files", {})] };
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
  const { text, calls } = plan(kind, turn);
  // Current models think first; the text comes back empty unless display is "summarized".
  const content = [{ type: "thinking", thinking: "", signature: id("sig") }];
  if (text) content.push({ type: "text", text });
  for (const c of calls) content.push({ type: "tool_use", id: id("toolu"), name: c.name, input: c.input });
  conversations.set(key, [...(conversations.get(key) ?? []), content]);

  // Usage, as prompt caching would report it.
  const total = Math.max(64, promptTokens);
  const conv = conversations.get(key);
  const cached = body.cache_control ? (conv.length > 1 ? Math.floor(total * 0.85) : 0) : 0;
  if (cached) stats.cacheReads++;
  const written = body.cache_control ? total - cached - 20 : 0;
  const usage = { input_tokens: total - cached - written, cache_creation_input_tokens: written, cache_read_input_tokens: cached, output_tokens: Math.ceil(JSON.stringify(content).length / 4) };
  const message = { id: id("msg"), type: "message", role: "assistant", model: body.model, content, stop_reason: "tool_use", stop_sequence: null, usage };

  if (!body.stream) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(message));
    return;
  }
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
  const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  send("message_start", { message: { ...message, content: [], stop_reason: null, usage: { ...usage, output_tokens: 1 } } });
  content.forEach((block, index) => {
    if (block.type === "thinking") {
      send("content_block_start", { index, content_block: { type: "thinking", thinking: "", signature: "" } });
      send("content_block_delta", { index, delta: { type: "signature_delta", signature: block.signature } });
    } else if (block.type === "text") {
      send("content_block_start", { index, content_block: { type: "text", text: "" } });
      send("content_block_delta", { index, delta: { type: "text_delta", text: block.text } });
    } else {
      send("content_block_start", { index, content_block: { type: "tool_use", id: block.id, name: block.name, input: {} } });
      // stream the input in pieces, as a long file would arrive
      const json = JSON.stringify(block.input);
      for (let i = 0; i < json.length; i += 200) send("content_block_delta", { index, delta: { type: "input_json_delta", partial_json: json.slice(i, i + 200) } });
    }
    send("content_block_stop", { index });
  });
  send("message_delta", { delta: { stop_reason: "tool_use", stop_sequence: null }, usage: { output_tokens: usage.output_tokens } });
  send("message_stop", {});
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
  const seen = { phases: [], approvals: 0, files: new Set(), messages: 0, shots: 0, errors: [], cost: 0, verdicts: [], status: "" };
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { headers: { origin: `http://localhost:${port}` } });
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error(`The run didn't finish within ${TIMEOUT_MS / 1000}s (last phase: ${seen.phases.at(-1) ?? "none"})`));
    }, TIMEOUT_MS);
    ws.on("error", (e) => reject(e));
    ws.on("message", (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.kind === "hello") ws.send(JSON.stringify({ type: "start", goal: GOAL, templateId: "coffee", budgetUsd: 5, model: PICKED }));
      if (msg.kind === "notice" && msg.level === "error") seen.errors.push(msg.message);
      if (msg.kind !== "event") return;
      const e = msg.event;
      if (e.type === "phase") seen.phases.push(e.label);
      if (e.type === "message") seen.messages++;
      if (e.type === "file_written") seen.files.add(e.path);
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
      if (e.type === "approval_requested") {
        seen.approvals++;
        ws.send(JSON.stringify({ type: "approve", id: e.id }));
      }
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
  const expectFiles = ["index.html", "styles.css", "script.js", "design-spec.md", "page-map.svg", "how-it-works.svg", "README.md"];
  const missing = seen ? expectFiles.filter((f) => !seen.files.has(f)) : expectFiles;
  const ok = !failure && seen?.status === "completed" && problems.size === 0 && seen.errors.length === 0 && missing.length === 0;

  console.log(`\nClaude dry run (fake API on this machine: no key, no cost)`);
  console.log(`  Model:          ${PICKED} picked for the run (default in .env: ${model}); requests used ${used.join(", ") || "none"}`);
  console.log(`  API requests:   ${stats.requests} (${stats.overloads} simulated overload, retried by the SDK; ${stats.cacheReads} served from the prompt cache)`);
  console.log(`  API rules:      ${problems.size ? `${problems.size} problem(s)` : "every request passed"}`);
  for (const p of problems) console.log(`    - ${p}`);
  if (seen) {
    console.log(`  Pipeline:       ${[...new Set(seen.phases)].join(" > ") || "(none)"}`);
    console.log(`  Approvals:      ${seen.approvals} requested and approved`);
    console.log(`  Screenshots:    ${stats.images ? `${stats.images} images reached the model (${seen.shots} shown in the chat)` : `none (${stats.lookError || "look_at_page was never answered"})`}`);
    console.log(`  Files written:  ${[...seen.files].sort().join(", ") || "(none)"}${missing.length ? `  (missing: ${missing.join(", ")})` : ""}`);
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
