import { createReadStream, existsSync, promises as fs, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { WebSocketServer, type WebSocket } from "ws";
import type { ServerMessage } from "../shared/types";
import { parseCommand } from "../shared/validate";
import { createBrain } from "./brains";
import { config, loadPricing, MEMORY_FILE, RUNS_DIR, SHOTS_DIR, WEB_DIST, WORKSPACE_DIR } from "./config";
import { Hub } from "./hub";
import { MemoryStore } from "./memory";
import { RunLogStore } from "./runlog";
import { Workspace } from "./sandbox";
import { PageCamera } from "./screenshot";

const pricing = loadPricing();
const memory = new MemoryStore({
  read: () => fs.readFile(MEMORY_FILE, "utf8").catch(() => null),
  write: async (text) => {
    await fs.mkdir(path.dirname(MEMORY_FILE), { recursive: true });
    await fs.writeFile(MEMORY_FILE, text, "utf8");
  },
});
await memory.load();
const workspace = new Workspace(WORKSPACE_DIR);
const camera = new PageCamera(workspace, SHOTS_DIR);
const runLogs = new RunLogStore(RUNS_DIR);
const hub = new Hub({
  brain: config.brain,
  model: config.model,
  budgetUsd: config.budgetUsd,
  createBrain,
  workspace,
  camera,
  memory,
  runLogs,
  pricing,
  broadcast,
});

if (!pricing[config.model]) console.warn(`[agentoffice] No price for "${config.model}" in server/pricing.json; costs will show $0.`);

// ---------------- HTTP: run history API + built UI ----------------

const MIME: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json" };

function json(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  try {
    if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
    if (url.pathname === "/api/runs") return json(res, 200, await runLogs.list());
    const m = url.pathname.match(/^\/api\/runs\/([\w-]+)$/);
    if (m) {
      const events = await runLogs.get(m[1]);
      return events ? json(res, 200, { runId: m[1], events }) : json(res, 404, { error: "Run not found" });
    }
    if (url.pathname === "/api/health") return json(res, 200, { ok: true, brain: config.brain });
    const shot = url.pathname.match(/^\/api\/shots\/([\w-]+)\/([\w.-]+)$/);
    if (shot) {
      const img = await camera.read(shot[1], shot[2]);
      if (!img) return json(res, 404, { error: "Screenshot not found" });
      res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "private, max-age=31536000, immutable" });
      return res.end(img);
    }

    // Serve the production build (npm run build && npm start).
    if (existsSync(WEB_DIST)) {
      const rel = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).replace(/^\/+/, "");
      const file = path.resolve(WEB_DIST, rel);
      const ok = !path.relative(WEB_DIST, file).startsWith("..") && existsSync(file) && statSync(file).isFile();
      const target = ok ? file : path.join(WEB_DIST, "index.html");
      res.writeHead(200, { "content-type": MIME[path.extname(target)] ?? "application/octet-stream" });
      return createReadStream(target).pipe(res);
    }
    json(res, 404, { error: "Not found. In development, open the Vite URL (http://localhost:5173)." });
  } catch (err) {
    console.error("[agentoffice] HTTP error", err);
    json(res, 500, { error: "Internal error" });
  }
});

// ---------------- WebSocket: live events + commands ----------------

// Commands are small, except opening a project (up to 2 MB of files, more once escaped as JSON).
const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 8 * 1024 * 1024 });

function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

function broadcast(msg: ServerMessage) {
  const data = JSON.stringify(msg);
  for (const ws of wss.clients) if (ws.readyState === ws.OPEN) ws.send(data);
}

wss.on("connection", (ws, req) => {
  // Only accept browsers on this machine (blocks other websites from driving the app).
  const origin = req.headers.origin;
  if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)) {
    ws.close(1008, "Origin not allowed");
    return;
  }
  send(ws, hub.hello());

  ws.on("message", async (data) => {
    let raw: unknown;
    try {
      raw = JSON.parse(data.toString());
    } catch {
      return send(ws, { kind: "notice", level: "error", message: "Invalid JSON" });
    }
    const cmd = parseCommand(raw);
    if (typeof cmd === "string") return send(ws, { kind: "notice", level: "error", message: cmd });
    try {
      const err = await hub.handle(cmd);
      if (err) send(ws, { kind: "notice", level: "error", message: err });
    } catch (e) {
      send(ws, { kind: "notice", level: "error", message: e instanceof Error ? e.message : "Command failed" });
    }
  });
});

server.listen(config.port, "127.0.0.1", () => {
  console.log(`[agentoffice] server on http://localhost:${config.port}  brain=${config.brain}  model=${config.model}`);
  if (config.brain === "claude" && !config.hasApiKey) console.warn("[agentoffice] BRAIN=claude but ANTHROPIC_API_KEY is missing. Runs will fail to start.");
});
