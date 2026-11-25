import type { Memory, Palette } from "../../shared/types";

// Generates the actual project files the simulated agents "write". The same
// spec is rendered at different stages so the live preview visibly evolves:
// wireframe -> built (with a deliberate XSS bug) -> fixed -> polished (with
// deliberately faint secondary text, until the team learns about contrast).

export type Stage = "wireframe" | "built" | "fixed" | "polished";
type Brand = Memory["brand"];

interface Card {
  title: string;
  text: string;
  meta?: string;
}

type Section =
  | { type: "cards"; id: string; title: string; items: Card[] }
  | { type: "info"; id: string; title: string; lines: string[] }
  | { type: "form"; id: string; title: string; text: string; field: { label: string; name: string; type: string; placeholder: string }; button: string; thanks: [string, string] }
  | { type: "todo"; id: string; title: string };

export interface ProjectSpec {
  kind: "coffee" | "todo" | "portfolio" | "custom";
  name: string;
  tagline: string;
  cta: string;
  sections: Section[];
  brand: Brand;
}

export function specFor(templateId: string, goal: string): ProjectSpec {
  switch (templateId) {
    case "coffee":
      return {
        kind: "coffee",
        name: "Bean There",
        tagline: "Small-batch coffee, big-hearted mornings.",
        cta: "See the menu",
        sections: [
          {
            type: "cards",
            id: "menu",
            title: "Menu",
            items: [
              { title: "Espresso", text: "Bright, syrupy, single origin.", meta: "$3.00" },
              { title: "Flat white", text: "Velvety milk, double shot.", meta: "$4.50" },
              { title: "Cold brew", text: "Steeped 18 hours, smooth as Sunday.", meta: "$4.00" },
              { title: "Cardamom bun", text: "Baked every morning at 6.", meta: "$3.50" },
            ],
          },
          { type: "info", id: "visit", title: "Visit us", lines: ["12 Roast Lane, Brewton", "Mon-Fri 7:00-18:00", "Sat-Sun 8:00-16:00"] },
          {
            type: "form",
            id: "newsletter",
            title: "Join the newsletter",
            text: "New beans, latte art nights, and the occasional free cookie.",
            field: { label: "Your name", name: "name", type: "text", placeholder: "e.g. Jordan" },
            button: "Sign me up",
            thanks: ["Thanks, ", "! You're on the list."],
          },
        ],
        brand: {
          palette: { bg: "#fdf8f3", surface: "#ffffff", text: "#2b1d14", muted: "#7a6455", accent: "#c2410c", accent2: "#9a3412" },
          font: "Georgia, 'Times New Roman', serif",
          tone: "warm and welcoming",
          radius: 14,
          headingScale: 1,
        },
      };
    case "todo":
      return {
        kind: "todo",
        name: "Tickit",
        tagline: "A calm little list for the things that matter today.",
        cta: "Add your first task",
        sections: [{ type: "todo", id: "app", title: "Today" }],
        brand: {
          palette: { bg: "#f8fafc", surface: "#ffffff", text: "#0f172a", muted: "#64748b", accent: "#0d9488", accent2: "#0f766e" },
          font: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          tone: "calm and focused",
          radius: 12,
          headingScale: 0.9,
        },
      };
    case "portfolio":
      return {
        kind: "portfolio",
        name: "Sam Rivera",
        tagline: "Product designer crafting friendly, accessible interfaces.",
        cta: "View my work",
        sections: [
          {
            type: "cards",
            id: "work",
            title: "Selected work",
            items: [
              { title: "Pocket Bank", text: "Redesigned onboarding, +32% sign-ups.", meta: "Fintech" },
              { title: "Trailmate", text: "Offline-first hiking companion app.", meta: "Mobile" },
              { title: "Clinic Desk", text: "Calmer scheduling for small clinics.", meta: "SaaS" },
            ],
          },
          { type: "info", id: "about", title: "About", lines: ["8 years designing products people enjoy.", "Based in Lisbon, working worldwide.", "Loves typography, trail running and good coffee."] },
          {
            type: "form",
            id: "contact",
            title: "Say hello",
            text: "Have a project in mind? Leave your name and I'll get back to you.",
            field: { label: "Your name", name: "name", type: "text", placeholder: "e.g. Priya" },
            button: "Send",
            thanks: ["Thanks, ", "! I'll be in touch soon."],
          },
        ],
        brand: {
          palette: { bg: "#ffffff", surface: "#f5f3ff", text: "#1e1b4b", muted: "#6b7280", accent: "#7c3aed", accent2: "#6d28d9" },
          font: "'Segoe UI', system-ui, sans-serif",
          tone: "confident and minimal",
          radius: 16,
          headingScale: 1.1,
        },
      };
    default: {
      const name = extractName(goal);
      return {
        kind: "custom",
        name,
        tagline: `Everything you need from ${name}, in one place.`,
        cta: "Get started",
        sections: [
          {
            type: "cards",
            id: "features",
            title: "Why people love it",
            items: [
              { title: "Simple", text: "Clear and easy from the first click.", meta: "01" },
              { title: "Fast", text: "Loads instantly on any device.", meta: "02" },
              { title: "Friendly", text: "Built for real people, not robots.", meta: "03" },
            ],
          },
          {
            type: "form",
            id: "signup",
            title: "Stay in the loop",
            text: "Leave your name and we'll keep you posted.",
            field: { label: "Your name", name: "name", type: "text", placeholder: "e.g. Alex" },
            button: "Join",
            thanks: ["Welcome aboard, ", "!"],
          },
        ],
        brand: {
          palette: { bg: "#ffffff", surface: "#f4f4f5", text: "#18181b", muted: "#71717a", accent: "#2563eb", accent2: "#1d4ed8" },
          font: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          tone: "friendly",
          radius: 12,
          headingScale: 1,
        },
      };
    }
  }
}

function extractName(goal: string): string {
  const m = goal.match(/(?:called|named)\s+["']?([A-Za-z0-9][\w' &-]{0,40}?)["']?(?:[.,!]|\s+(?:for|that|with|which)\b|$)/i) ?? goal.match(/["']([^"']{2,40})["']/);
  return m ? m[1].trim() : "Your Project";
}

export function describeSections(spec: ProjectSpec): string {
  return ["hero", ...spec.sections.map((s) => (s.type === "todo" ? "the to-do app" : s.title.toLowerCase()))].join(", ");
}

// ---------- color helpers ----------

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (rgb: number[]) => "#" + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number) => {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
};
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const isDark = (p: Palette) => luminance(p.bg) < 0.2;

/** WCAG contrast ratio between two colors (1 to 21). */
export function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Nudge `fg` toward black (on light backgrounds) or white (on dark) until it reaches `min` contrast on all of them. */
export function readableOn(fg: string, backgrounds: string[], min = 4.5): string {
  const worst = (c: string) => Math.min(...backgrounds.map((b) => contrast(c, b)));
  if (worst(fg) >= min) return fg;
  const target = backgrounds.every((b) => luminance(b) > 0.18) ? "#000000" : "#ffffff";
  for (let t = 0.05; t < 1; t += 0.05) {
    const c = mix(fg, target, t);
    if (worst(c) >= min) return c;
  }
  return target;
}

export function darkPalette(accent: string): Palette {
  return { bg: mix("#0c0c0e", accent, 0.07), surface: mix("#18181b", accent, 0.1), text: "#f4f4f5", muted: "#a1a1aa", accent: mix(accent, "#ffffff", 0.12), accent2: mix(accent, "#ffffff", 0.35) };
}
export function lightPalette(accent: string): Palette {
  return { bg: mix("#ffffff", accent, 0.03), surface: "#ffffff", text: "#18181b", muted: "#71717a", accent, accent2: mix(accent, "#000000", 0.2) };
}

const COLORS: Record<string, string> = {
  blue: "#2563eb",
  green: "#16a34a",
  red: "#dc2626",
  purple: "#9333ea",
  orange: "#ea580c",
  pink: "#db2777",
  teal: "#0d9488",
  yellow: "#ca8a04",
  gold: "#ca8a04",
  brown: "#92400e",
};

/**
 * Turn free-text feedback ("make it darker", "use blue, bigger headings") into
 * concrete brand changes. Returns the new brand and a list of what changed.
 */
export function interpretFeedback(text: string, brand: Brand): { brand: Brand; changes: string[] } {
  const t = text.toLowerCase();
  const b: Brand = structuredClone(brand);
  const changes: string[] = [];
  if (/\b(dark|darker|night|moody|black)\b/.test(t)) {
    const wasDark = isDark(brand.palette);
    b.palette = wasDark ? { ...brand.palette } : darkPalette(brand.palette.accent);
    // Already dark? Go darker still.
    if (wasDark) {
      b.palette.bg = mix(brand.palette.bg, "#000000", 0.5);
      b.palette.surface = mix(brand.palette.surface, "#000000", 0.35);
    }
    changes.push("switched to a dark palette");
  } else if (/\b(light|lighter|brighter|white)\b/.test(t)) {
    b.palette = lightPalette(brand.palette.accent);
    changes.push("switched to a light palette");
  }
  for (const [name, hex] of Object.entries(COLORS)) {
    if (new RegExp(`\\b${name}\\b`).test(t)) {
      const dark = isDark(b.palette);
      b.palette.accent = dark ? mix(hex, "#ffffff", 0.15) : hex;
      b.palette.accent2 = dark ? mix(hex, "#ffffff", 0.4) : mix(hex, "#000000", 0.2);
      if (!dark) b.palette.bg = mix("#ffffff", hex, 0.03);
      changes.push(`accent color is now ${name}`);
      break;
    }
  }
  if (/\b(bigger|larger|bolder|huge)\b/.test(t)) {
    b.headingScale = Math.min(1.8, +(b.headingScale + 0.25).toFixed(2));
    changes.push("bigger headings");
  } else if (/\bsmaller\b/.test(t)) {
    b.headingScale = Math.max(0.7, +(b.headingScale - 0.2).toFixed(2));
    changes.push("smaller headings");
  }
  if (/\b(round|rounded|rounder|softer)\b/.test(t)) {
    b.radius = 24;
    changes.push("rounder corners");
  } else if (/\b(sharp|square|sharper)\b/.test(t)) {
    b.radius = 2;
    changes.push("sharp corners");
  }
  if (/\bsans\b/.test(t)) {
    b.font = "system-ui, -apple-system, 'Segoe UI', sans-serif";
    changes.push("sans-serif font");
  } else if (/\bserif\b/.test(t)) {
    b.font = "Georgia, 'Times New Roman', serif";
    changes.push("serif font");
  } else if (/\bmono(space)?\b/.test(t)) {
    b.font = "ui-monospace, 'Cascadia Code', Consolas, monospace";
    changes.push("monospace font");
  }
  if (/\b(playful|fun)\b/.test(t)) {
    b.tone = "playful";
    changes.push("playful tone");
  } else if (/\b(professional|serious|formal)\b/.test(t)) {
    b.tone = "professional";
    changes.push("professional tone");
  }
  return { brand: b, changes };
}

// ---------- rendering ----------

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsStr = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

export interface RenderOptions {
  stage: Stage;
  /** When true the "built" stage is written safely (memory taught us). */
  safe: boolean;
  /** Include the phone breakpoint (added after QA's lesson). */
  mobile?: boolean;
  /** Every text color meets WCAG AA contrast (after the art director's lesson). */
  readable?: boolean;
}

export function renderProject(spec: ProjectSpec, brand: Brand, opts: RenderOptions): Record<string, string> {
  const files: Record<string, string> = {
    "index.html": renderHtml(spec, opts),
    "styles.css": opts.stage === "wireframe" ? wireframeCss(brand) : renderCss(spec, brand, opts.stage === "polished", opts.mobile ?? false, opts.readable ?? false),
  };
  if (opts.stage !== "wireframe") files["script.js"] = renderJs(spec, opts);
  return files;
}

function renderHtml(spec: ProjectSpec, { stage, safe }: RenderOptions): string {
  const secure = stage === "fixed" || stage === "polished" || safe;
  const reveal = stage === "polished" ? " reveal" : "";
  const first = spec.sections[0];
  const nav = spec.sections.map((s) => `<a href="#${s.id}">${esc(s.title)}</a>`).join("\n        ");
  const ctaAttr =
    stage === "built" && !secure
      ? ` onclick="document.getElementById('${first.id}').scrollIntoView()"`
      : "";
  const body = spec.sections.map((s) => renderSection(s, reveal)).join("\n\n");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">${
    secure
      ? `\n  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; form-action 'none'">`
      : ""
  }
  <title>${esc(spec.name)}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="site-header" data-label="header">
    <a class="logo" href="#top">${esc(spec.name)}</a>
    <nav>
        ${nav}
    </nav>
  </header>

  <main id="top">
    <section class="hero" data-label="hero">
      <h1>${esc(spec.name)}</h1>
      <p class="tagline">${esc(spec.tagline)}</p>
      <button class="cta" id="cta" type="button"${ctaAttr}>${esc(spec.cta)}</button>
    </section>

${body}
  </main>

  <footer class="site-footer" data-label="footer">
    <p>&copy; <span id="year">2026</span> ${esc(spec.name)}${stage === "polished" ? " &middot; Made with care by the AgentOffice team" : ""}</p>
  </footer>${stage === "wireframe" ? "" : '\n  <script src="script.js"></script>'}
</body>
</html>
`;
}

function renderSection(s: Section, reveal: string): string {
  const open = `    <section class="block${reveal}" id="${s.id}" data-label="${esc(s.title.toLowerCase())}">\n      <h2>${esc(s.title)}</h2>`;
  const close = "    </section>";
  switch (s.type) {
    case "cards":
      return `${open}
      <div class="cards">
${s.items
  .map(
    (c) => `        <article class="card">
          <h3>${esc(c.title)}</h3>
          <p>${esc(c.text)}</p>${c.meta ? `\n          <span class="meta">${esc(c.meta)}</span>` : ""}
        </article>`,
  )
  .join("\n")}
      </div>
${close}`;
    case "info":
      return `${open}
      <div class="info">
${s.lines.map((l) => `        <p>${esc(l)}</p>`).join("\n")}
      </div>
${close}`;
    case "form":
      return `${open}
      <p>${esc(s.text)}</p>
      <form id="${s.id}-form" novalidate>
        <label class="sr-only" for="${s.id}-${s.field.name}">${esc(s.field.label)}</label>
        <input id="${s.id}-${s.field.name}" name="${s.field.name}" type="${s.field.type}" placeholder="${esc(s.field.placeholder)}" maxlength="100" autocomplete="off">
        <button type="submit">${esc(s.button)}</button>
      </form>
      <p class="form-msg" id="form-msg" role="status" aria-live="polite"></p>
${close}`;
    case "todo":
      return `${open}
      <div class="todo-app">
        <form id="todo-form">
          <label class="sr-only" for="todo-input">New task</label>
          <input id="todo-input" name="task" type="text" placeholder="What needs doing?" maxlength="120" autocomplete="off">
          <button type="submit">Add</button>
        </form>
        <ul id="todo-list" class="todo-list"></ul>
        <p class="todo-count" id="todo-count"></p>
      </div>
${close}`;
  }
}

function renderJs(spec: ProjectSpec, { stage, safe }: RenderOptions): string {
  const secure = stage !== "built" || safe;
  const polished = stage === "polished";
  const parts: string[] = [`// ${spec.name}: page interactions`];
  const form = spec.sections.find((s) => s.type === "form");
  const todo = spec.sections.find((s) => s.type === "todo");
  const first = spec.sections[0];

  if (!secure) {
    if (form && form.type === "form") {
      parts.push(`document.getElementById('${form.id}-form').addEventListener('submit', function (event) {
  event.preventDefault();
  var value = document.getElementById('${form.id}-${form.field.name}').value;
  // Show a friendly confirmation to the visitor
  document.getElementById('form-msg').innerHTML = ${jsStr(form.thanks[0])} + value + ${jsStr(form.thanks[1])};
});`);
    }
    if (todo) {
      parts.push(`var items = [];

function render() {
  var list = document.getElementById('todo-list');
  list.innerHTML = '';
  items.forEach(function (item, i) {
    list.innerHTML += '<li class="' + (item.done ? 'done' : '') + '"><label><input type="checkbox" data-i="' + i + '"' + (item.done ? ' checked' : '') + '> <span>' + item.text + '</span></label><button data-del="' + i + '" aria-label="Delete">x</button></li>';
  });
  document.getElementById('todo-count').innerHTML = items.length + ' tasks';
}

document.getElementById('todo-form').addEventListener('submit', function (event) {
  event.preventDefault();
  var input = document.getElementById('todo-input');
  items.push({ text: input.value, done: false });
  input.value = '';
  render();
});

document.getElementById('todo-list').addEventListener('click', function (event) {
  var t = event.target;
  if (t.dataset.del) { items.splice(Number(t.dataset.del), 1); render(); }
  if (t.dataset.i) { items[Number(t.dataset.i)].done = t.checked; render(); }
});`);
    }
    return parts.join("\n\n") + "\n";
  }

  parts[0] = `'use strict';\n\n${parts[0]}`;
  parts.push(`document.getElementById('cta').addEventListener('click', function () {
  ${todo ? "document.getElementById('todo-input').focus();" : `document.getElementById('${first.id}').scrollIntoView({ behavior: 'smooth' });`}
});`);

  if (form && form.type === "form") {
    parts.push(`const form = document.getElementById('${form.id}-form');
const message = document.getElementById('form-msg');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = form.elements.namedItem('${form.field.name}').value.trim().slice(0, 100);
  if (!value) {
    message.textContent = 'Please fill in the field first.';
    return;
  }
  // textContent never parses HTML, so user input cannot inject markup or scripts.
  message.textContent = ${jsStr(form.thanks[0])} + value + ${jsStr(form.thanks[1])};
  form.reset();
});`);
  }
  if (todo) {
    parts.push(`const STORAGE_KEY = 'tickit-items';
let items = load();

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((i) => typeof i.text === 'string') : [];
  } catch {
    return []; // storage can be unavailable (private mode, sandboxed preview)
  }
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* ignore */ }
}

function render() {
  const list = document.getElementById('todo-list');
  list.replaceChildren();
  items.forEach((item, i) => {
    const li = document.createElement('li');
    li.className = item.done ? 'done' : '';
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = item.done;
    box.addEventListener('change', () => { item.done = box.checked; save(); render(); });
    const text = document.createElement('span');
    text.textContent = item.text; // safe: never parsed as HTML
    label.append(box, ' ', text);
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = 'x';
    del.setAttribute('aria-label', 'Delete task');
    del.addEventListener('click', () => { items.splice(i, 1); save(); render(); });
    li.append(label, del);
    list.append(li);
  });
  const left = items.filter((i) => !i.done).length;
  document.getElementById('todo-count').textContent = items.length ? left + ' of ' + items.length + ' left' : 'Nothing yet. Enjoy the calm.';
}

document.getElementById('todo-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.getElementById('todo-input');
  const text = input.value.trim().slice(0, 120);
  if (!text) return;
  items.push({ text, done: false });
  input.value = '';
  save();
  render();
});

render();`);
  }
  if (polished) {
    parts.push(`// Fade sections in as they scroll into view (CSS respects reduced motion).
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('visible'));
}

document.getElementById('year').textContent = String(new Date().getFullYear());`);
  }
  return parts.join("\n\n") + "\n";
}

/** A button color and the text color on it; when `readable`, the button is shifted until they reach 4.5:1. */
function buttonColors(color: string, readable: boolean): [string, string] {
  if (!readable) return [color, luminance(color) > 0.45 ? "#111111" : "#ffffff"];
  const on = contrast(color, "#ffffff") >= contrast(color, "#111111") ? "#ffffff" : "#111111";
  return [readableOn(color, [on]), on];
}

function renderCss(spec: ProjectSpec, brand: Brand, polished: boolean, mobile: boolean, readable: boolean): string {
  const p = brand.palette;
  const [accent, onAccent] = buttonColors(p.accent, readable);
  const [accent2, onAccent2] = buttonColors(p.accent2, readable);
  const muted = readable ? readableOn(p.muted, [p.bg, p.surface]) : p.muted;
  const accentInk = readable ? readableOn(accent, [p.bg, p.surface]) : accent;
  let css = `/* ${spec.name} styles. Brand tokens come from the team's shared memory. */
:root {
  --bg: ${p.bg};
  --surface: ${p.surface};
  --text: ${p.text};
  --muted: ${muted};
  --accent: ${accent};
  --accent-2: ${accent2};
  --accent-ink: ${accentInk};
  --on-accent: ${onAccent};
  --on-accent-2: ${onAccent2};
  --radius: ${brand.radius}px;
  --font: ${brand.font};
  --h-scale: ${brand.headingScale};
  --line: color-mix(in srgb, var(--muted) 22%, transparent);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; font-family: var(--font); background: var(--bg); color: var(--text); line-height: 1.6; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.site-header {
  position: sticky; top: 0; z-index: 10;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 14px clamp(16px, 4vw, 40px);
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
}
.logo { font-weight: 800; font-size: 1.15rem; color: var(--text); text-decoration: none; }
nav a { margin-left: 18px; color: var(--muted); text-decoration: none; font-size: 0.95rem; }
nav a:hover { color: var(--accent-ink); }

.hero {
  text-align: center;
  padding: clamp(56px, 10vw, 110px) 24px clamp(48px, 8vw, 84px);
  background: radial-gradient(ellipse at top, color-mix(in srgb, var(--accent) 18%, transparent), transparent 65%);
}
h1 { font-size: calc(clamp(2.2rem, 6vw, 3.6rem) * var(--h-scale)); line-height: 1.1; margin: 0 0 12px; letter-spacing: -0.02em; }
h2 { font-size: calc(1.8rem * var(--h-scale)); margin: 0 0 18px; }
h3 { margin: 0 0 6px; font-size: 1.1rem; }
.tagline { color: var(--muted); font-size: 1.2rem; margin: 0 auto 28px; max-width: 34ch; }
.cta {
  background: var(--accent); color: var(--on-accent); border: 0; cursor: pointer;
  padding: 14px 28px; border-radius: var(--radius); font: inherit; font-weight: 700;
}

.block { max-width: 980px; margin: 0 auto; padding: 48px clamp(16px, 4vw, 32px); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.card p { color: var(--muted); margin: 0 0 10px; }
.card .meta { color: var(--accent-ink); font-weight: 700; }
.info p { margin: 4px 0; font-size: 1.05rem; }

form { display: flex; gap: 10px; flex-wrap: wrap; }
input[type="text"], input[type="email"] {
  flex: 1; min-width: 200px; padding: 12px 14px; font: inherit;
  border-radius: var(--radius); border: 1px solid var(--line);
  background: var(--surface); color: var(--text);
}
button[type="submit"] {
  padding: 12px 22px; border: 0; border-radius: var(--radius); cursor: pointer;
  background: var(--accent-2); color: var(--on-accent-2); font: inherit; font-weight: 700;
}
.form-msg { min-height: 1.6em; margin-top: 12px; color: var(--accent-ink); font-weight: 600; }

.todo-app { max-width: 560px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.todo-list { list-style: none; padding: 0; margin: 16px 0 8px; }
.todo-list li { display: flex; justify-content: space-between; align-items: center; padding: 10px 4px; border-bottom: 1px solid var(--line); }
.todo-list li.done span { text-decoration: line-through; color: var(--muted); }
.todo-list button { background: none; border: 0; color: var(--muted); cursor: pointer; font-size: 1rem; }
.todo-count { color: var(--muted); font-size: 0.9rem; margin: 0; }

.site-footer { text-align: center; padding: 32px 16px; color: var(--muted); border-top: 1px solid var(--line); margin-top: 32px; }
`;
  if (polished) {
    css += `
/* Polish: motion, hover and focus states */
.card, .cta, button[type="submit"] { transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease; }
.card:hover { transform: translateY(-4px); box-shadow: 0 14px 30px -14px color-mix(in srgb, var(--accent) 60%, transparent); }
.cta:hover, button[type="submit"]:hover { filter: brightness(1.08); transform: translateY(-1px); }
:focus-visible { outline: 3px solid var(--accent-2); outline-offset: 2px; }
.reveal { opacity: 0; transform: translateY(18px); transition: opacity 0.6s ease, transform 0.6s ease; }
.reveal.visible { opacity: 1; transform: none; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .reveal { opacity: 1; transform: none; transition: none; }
  .card, .cta, button[type="submit"] { transition: none; }
}
`;
    if (!readable) {
      css += `
/* A quieter look for secondary text */
.card p, .site-footer { color: color-mix(in srgb, var(--muted) 45%, var(--bg)); }
`;
    }
  }
  if (mobile) {
    css += `
/* Phones: let the header and forms wrap instead of overflowing */
@media (max-width: 600px) {
  .site-header { flex-wrap: wrap; }
  nav { display: flex; flex-wrap: wrap; gap: 4px 14px; }
  nav a { margin-left: 0; }
  form { flex-direction: column; }
  input[type="text"], input[type="email"] { min-width: 0; }
}
`;
  }
  return css;
}

/** Design draft: dashed wireframe boxes, but already in the proposed colors. */
function wireframeCss(brand: Brand): string {
  const p = brand.palette;
  return `/* Design draft: structure plus the proposed palette. Real styling comes in the build. */
* { box-sizing: border-box; }
body { margin: 0; padding: 8px; font-family: ui-monospace, Consolas, monospace; background: ${p.bg}; color: ${p.muted}; font-size: 14px; }
[data-label] { position: relative; border: 2px dashed ${p.muted}; border-radius: 6px; background: ${p.surface}; margin: 14px 6px; padding: 18px 14px 12px; }
[data-label]::before { content: attr(data-label); position: absolute; top: -10px; left: 10px; padding: 0 6px; background: ${p.bg}; color: ${p.muted}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; }
.site-header { display: flex; justify-content: space-between; align-items: center; }
nav a { margin-left: 12px; color: ${p.muted}; }
.logo { color: ${p.text}; font-weight: bold; }
.hero { text-align: center; padding: 36px 14px; border-color: ${p.accent}; }
h1, h2, h3 { color: ${p.text}; font-weight: 600; margin: 0 0 8px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.card { border: 1px dashed ${p.muted}; padding: 10px; }
.card p, .info p { margin: 2px 0; }
.meta { color: ${p.accent}; }
form { display: flex; gap: 8px; }
input, button { font: inherit; padding: 8px; border: 1px dashed ${p.muted}; background: transparent; color: ${p.text}; }
button { border-style: solid; background: ${p.accent}; color: ${luminance(p.accent) > 0.45 ? "#111111" : "#ffffff"}; }
input { flex: 1; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
`;
}
