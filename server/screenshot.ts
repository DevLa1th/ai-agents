import { promises as fs } from "node:fs";
import path from "node:path";
import type { Browser, Page, Route } from "playwright";
import { NoBrowserError, VIEWPORTS, type Camera, type Device, type DeviceReport, type LookOptions, type PageLook, type Shot } from "./look";
import type { Workspace } from "./sandbox";

export { describeLook, NoBrowserError, visualFindings, VIEWPORTS } from "./look";
export type { Device, PageLook } from "./look";

// Iris's eyes. Opens the site in the workspace in a real headless browser,
// takes screenshots at desktop and phone sizes (screen by screen, from the
// top), and measures what's easy to miss by eye: sideways scrolling, text
// contrast, tiny text, script errors and missing files. The page is served
// from a made-up origin straight out of the sandboxed workspace, and every
// other request is blocked, so agent-written code can't reach the network.

const ORIGIN = "http://site.test";
/** Screens per device: the first few, plus the bottom of the page if it's longer. */
const MAX_SCREENS = 4;
/** A page that hasn't rendered by then (an endless loop, say) is given up on. */
const LOOK_TIMEOUT_MS = 45_000;
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};
const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".bmp", ".ico", ".svg"]);
/**
 * Shown in place of an image the boss has but the team doesn't (it wasn't
 * copied). No width or height of its own, so a page that doesn't size the
 * image gets the browser's default 300px box rather than something too wide.
 */
const STAND_IN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 250" preserveAspectRatio="none"><rect width="400" height="250" fill="#d9d6cf"/><path d="M0 0L400 250M400 0L0 250" stroke="#c4c0b6" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';

// Playwright's own Chromium if it was installed, otherwise the Chrome or Edge already on the machine.
const BROWSERS = [
  { name: "Chromium", channel: undefined },
  { name: "Google Chrome", channel: "chrome" },
  { name: "Microsoft Edge", channel: "msedge" },
] as const;
let preferred: (typeof BROWSERS)[number] | undefined;

async function launch(): Promise<{ browser: Browser; name: string }> {
  const { chromium } = await import("playwright");
  const order = preferred ? [preferred, ...BROWSERS.filter((b) => b !== preferred)] : BROWSERS;
  for (const b of order) {
    try {
      const browser = await chromium.launch({ channel: b.channel, timeout: 30_000 });
      preferred = b;
      return { browser, name: b.name };
    } catch {
      // not installed: try the next one
    }
  }
  throw new NoBrowserError();
}

const RUN_RE = /^run_[\w-]{1,60}$/;
const FILE_RE = /^[\w-]{1,80}\.jpg$/;

/** Takes screenshots and keeps them in data/screenshots/<runId>/, served at /api/shots/. */
export class PageCamera implements Camera {
  private batch = 0;

  constructor(
    private workspace: Workspace,
    private dir: string,
  ) {}

  async look(runId: string, devices: Device[], opts: LookOptions = {}): Promise<PageLook> {
    const { signal } = opts;
    const standIns = new Set((opts.standIns ?? []).map((p) => p.replace(/\\/g, "/").replace(/^\.?\/+/, "").toLowerCase()));
    if (signal?.aborted) throw new Error("Stopped");
    const { browser, name } = await launch();
    const close = () => void browser.close().catch(() => {});
    const timer = setTimeout(close, LOOK_TIMEOUT_MS);
    signal?.addEventListener("abort", close, { once: true });
    try {
      const results = await Promise.all(devices.map((d) => capture(browser, this.workspace, d, standIns)));
      const look: PageLook = { browser: name, shots: results.flatMap((r) => r.shots), devices: results.map((r) => r.report) };
      await this.save(runId, look.shots);
      return look;
    } catch (err) {
      if (signal?.aborted) throw new Error("Stopped");
      if (!browser.isConnected()) throw new Error(`The page didn't finish rendering within ${LOOK_TIMEOUT_MS / 1000}s.`);
      throw err;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", close);
      close();
    }
  }

  async read(runId: string, file: string): Promise<Buffer | null> {
    if (!RUN_RE.test(runId) || !FILE_RE.test(file)) return null;
    return fs.readFile(path.join(this.dir, runId, file)).catch(() => null);
  }

  private async save(runId: string, shots: Shot[]) {
    if (!RUN_RE.test(runId)) throw new Error("Invalid run id");
    const dir = path.join(this.dir, runId);
    await fs.mkdir(dir, { recursive: true });
    const batch = `${Date.now().toString(36)}${++this.batch}`;
    await Promise.all(
      shots.map(async (s) => {
        const file = `${batch}-${s.device}-${s.index}.jpg`;
        await fs.writeFile(path.join(dir, file), s.jpeg);
        s.src = `/api/shots/${runId}/${file}`;
      }),
    );
  }
}

async function capture(browser: Browser, workspace: Workspace, device: Device, standIns: Set<string>): Promise<{ shots: Shot[]; report: DeviceReport }> {
  const vp = VIEWPORTS[device];
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    serviceWorkers: "block",
    acceptDownloads: false,
  });
  const blocked = new Set<string>();
  const missing = new Set<string>();
  const errors: string[] = [];
  const note = (msg: string) => {
    const line = msg.split("\n")[0].slice(0, 200);
    if (errors.length < 5 && !errors.includes(line)) errors.push(line);
  };
  try {
    await context.route("**/*", (route) => serve(route, workspace, blocked, missing, standIns));
    await context.routeWebSocket(/.*/, (ws) => {
      blocked.add(ws.url().slice(0, 160));
      void ws.close();
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => note(e.message));
    page.on("console", (m) => {
      // Failed loads show up as blocked or missing instead.
      if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) note(m.text());
    });
    await page.goto(`${ORIGIN}/index.html`, { waitUntil: "load", timeout: 20_000 });
    await page.evaluate("document.fonts ? document.fonts.ready.then(() => true) : true");
    const pageHeight = Number(await page.evaluate("Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0)")) || vp.height;
    const screens = Math.max(1, Math.ceil((pageHeight - 2) / vp.height));

    // Scroll through once so scroll-triggered effects (fade-ins) have run, then start from the top.
    for (let i = 1; i < Math.min(screens, 25); i++) await scrollTo(page, i * vp.height, 120);
    await scrollTo(page, 0, 150);

    const shown = screens <= MAX_SCREENS ? range(screens) : [...range(MAX_SCREENS - 1), screens - 1];
    const shots: Shot[] = [];
    for (const i of shown) {
      await scrollTo(page, i * vp.height, 250);
      const jpeg = await page.screenshot({ type: "jpeg", quality: 70, animations: "disabled", caret: "hide" });
      shots.push({ src: "", device, index: i + 1, total: screens, width: vp.width, height: vp.height, jpeg });
    }
    const audit = (await page.evaluate(AUDIT)) as Pick<DeviceReport, "overflowPx" | "overflowAt" | "lowContrast" | "unmeasured" | "smallText" | "brokenImages">;
    return {
      shots,
      report: { device, width: vp.width, height: vp.height, pageHeight, screens, shown: shown.map((i) => i + 1), ...audit, missing: [...missing], errors, blocked: [...blocked] },
    };
  } finally {
    await context.close().catch(() => {});
  }
}

/** Serve workspace files to the page; refuse everything else. */
async function serve(route: Route, workspace: Workspace, blocked: Set<string>, missing: Set<string>, standIns: Set<string>) {
  const url = new URL(route.request().url());
  if (url.origin !== ORIGIN) {
    if (blocked.size < 10) blocked.add(url.href.slice(0, 160));
    return route.abort("blockedbyclient");
  }
  let rel: string | null;
  try {
    rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
  } catch {
    rel = null;
  }
  const body = rel === null ? null : await workspace.read(rel).catch(() => null);
  if (body === null && rel !== null && standIns.has(rel.toLowerCase())) {
    // The boss has this file; the team just can't read it. Images get a grey box, anything else (a font) nothing.
    if (IMAGE_EXT.has(path.extname(rel).toLowerCase())) return route.fulfill({ status: 200, contentType: "image/svg+xml", body: STAND_IN });
    return route.fulfill({ status: 204, body: "" });
  }
  if (body === null) {
    if (rel && rel !== "favicon.ico" && missing.size < 10) missing.add(rel);
    return route.fulfill({ status: 404, contentType: "text/plain", body: "Not found" });
  }
  return route.fulfill({ status: 200, contentType: MIME[path.extname(rel!).toLowerCase()] ?? "text/plain; charset=utf-8", body });
}

async function scrollTo(page: Page, y: number, settleMs: number) {
  // "instant" overrides a page's scroll-behavior: smooth; two frames let observers fire.
  await page.evaluate(`(() => { window.scrollTo({ top: ${Math.round(y)}, left: 0, behavior: "instant" }); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))); })()`);
  await page.waitForTimeout(settleMs);
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

// Runs inside the page. A string, so the TypeScript loader can't add helpers to it.
// Contrast follows WCAG AA: 4.5:1 for body text, 3:1 for large text (24px, or 18.66px bold).
const AUDIT = String.raw`(() => {
  const de = document.documentElement;
  const body = document.body || de;
  const vw = de.clientWidth;
  const overflowPx = Math.max(0, Math.max(de.scrollWidth, body.scrollWidth) - vw);
  const all = Array.from(body.querySelectorAll("*"));
  const describe = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += "#" + el.id;
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
    if (cls.length) s += "." + cls.join(".");
    return s;
  };
  let overflowAt = [];
  if (overflowPx > 1) {
    const wide = all.filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right + window.scrollX > vw + 1; }).slice(0, 300);
    overflowAt = wide.filter((el) => !wide.some((o) => o !== el && el.contains(o))).slice(0, 3).map(describe);
  }

  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const parse = (c) => {
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = "rgba(0,0,0,0)";
    cx.fillStyle = c;
    cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, under) => { const a = top[3]; return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1]; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = (c) => "#" + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  // The colour behind an element: its own and its ancestors' backgrounds, stacked. null on a gradient or image.
  const backdrop = (el) => {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== "none") return null;
      const c = parse(cs.backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; }
    }
    let out = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) out = over(layers[i], out);
    return out;
  };
  const opacity = (el) => { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; };

  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "OPTION", "TITLE"]);
  const issues = new Map();
  const smallText = [];
  let unmeasured = 0;
  for (const el of all) {
    if (SKIP.has(el.tagName)) continue;
    let text = "";
    for (const n of el.childNodes) if (n.nodeType === 3) text += n.nodeValue;
    text = text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 3 || r.height < 3) continue; // screen-reader-only text
    const cs = getComputedStyle(el);
    if (cs.visibility !== "visible") continue;
    const op = opacity(el);
    if (op < 0.1) continue;
    const size = parseFloat(cs.fontSize);
    if (size < 12 && smallText.length < 5) smallText.push({ text: text.slice(0, 60), size: Math.round(size * 10) / 10 });
    const bg = backdrop(el);
    if (!bg) { unmeasured++; continue; }
    const c = parse(cs.color);
    const fg = over([c[0], c[1], c[2], c[3] * op], bg);
    const large = size >= 24 || (size >= 18.66 && (parseInt(cs.fontWeight, 10) || 400) >= 700);
    const need = large ? 3 : 4.5;
    const k = ratio(fg, bg);
    if (k >= need) continue;
    const key = hex(fg) + hex(bg) + need;
    const seen = issues.get(key);
    if (seen) seen.count++;
    else issues.set(key, { text: text.slice(0, 60), fg: hex(fg), bg: hex(bg), ratio: Math.floor(k * 100) / 100, need, size: Math.round(size), count: 1 });
  }
  const lowContrast = Array.from(issues.values()).sort((a, b) => a.ratio - b.ratio).slice(0, 6);
  const brokenImages = Array.from(document.images)
    .filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute("src"))
    .slice(0, 5)
    .map((i) => i.getAttribute("src").slice(0, 100));
  return { overflowPx: Math.round(overflowPx), overflowAt, lowContrast, unmeasured, smallText, brokenImages };
})()`;
