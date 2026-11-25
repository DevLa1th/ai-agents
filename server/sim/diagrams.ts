import type { Memory } from "../../shared/types";
import { contrast, mix, type ProjectSpec } from "./project";

// The diagrams the simulated team draws, as plain SVG (no scripts, no external
// fonts or images): Mira's page map and Ollie's "how it works". Drawn like
// sheets from an architect's set: ink on paper, with the brand's own colors
// wherever the site itself is shown.

type Brand = Memory["brand"];

const INK = "#1c1b18";
const MUTED = "#6b665c";
const RULE = "#c9c3b6";
const SHEET = "#faf8f3";
const LABEL = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Split text into lines of at most `max` characters, at spaces; past `limit` lines, end with "...". */
function wrap(s: string, max: number, limit = Infinity): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(/\s+/)) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  if (lines.length <= limit) return lines;
  const kept = lines.slice(0, Math.max(1, limit));
  kept[kept.length - 1] = kept[kept.length - 1].replace(/[\s.,;:]*$/, "") + "...";
  return kept;
}

/** Join short lines into one sentence each, without doubling their full stops. */
const sentences = (list: string[]) => list.map((l) => l.replace(/[.\s]+$/, "") + ".").join(" ");

const sectionName = (s: ProjectSpec["sections"][number]) => (s.type === "todo" ? "the to-do list" : s.title.toLowerCase());

function text(x: number, y: number, s: string, o: { size?: number; weight?: number; fill?: string; anchor?: "start" | "middle" | "end"; font?: string } = {}) {
  return `<text x="${x}" y="${y}" font-family="${esc(o.font ?? LABEL)}" font-size="${o.size ?? 12}" font-weight="${o.weight ?? 400}" fill="${o.fill ?? INK}" text-anchor="${o.anchor ?? "start"}">${esc(s)}</text>`;
}

function lines(x: number, y: number, list: string[], lineHeight: number, o: Parameters<typeof text>[3] = {}) {
  return list.map((l, i) => text(x, y + i * lineHeight, l, o)).join("");
}

/** The text color with the better contrast on `bg`. */
const onColor = (bg: string) => (contrast(bg, "#ffffff") >= contrast(bg, "#111111") ? "#ffffff" : "#111111");

function sheet(width: number, height: number, title: string, by: string, body: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker></defs>
<rect width="${width}" height="${height}" fill="${SHEET}"/>
<rect x="12" y="12" width="${width - 24}" height="${height - 24}" fill="none" stroke="${INK}" stroke-width="1.5"/>
${text(40, 50, title, { size: 20, weight: 700 })}
${text(width - 40, 50, by, { size: 12, fill: MUTED, anchor: "end" })}
<line x1="40" y1="64" x2="${width - 40}" y2="64" stroke="${INK}"/>
${body}
</svg>
`;
}

// ---------------------------------------------------------------- page map

/** Mira's page map: the page from top to bottom in the brand palette, with a note per section. */
export function pageMapSvg(spec: ProjectSpec, brand: Brand): string {
  const p = brand.palette;
  const font = brand.font;
  const r = Math.min(brand.radius, 12);
  const X = 40;
  const PW = 380;
  const parts: string[] = [];
  const callouts: Array<{ cy: number; title: string; note: string }> = [];
  let y = 90;

  const block = (h: number, fill: string, draw: string, title: string, note: string) => {
    parts.push(`<rect x="${X}" y="${y}" width="${PW}" height="${h}" fill="${fill}" stroke="${RULE}"/>`, draw);
    callouts.push({ cy: y + h / 2, title, note });
    y += h;
  };

  const sectionNames = spec.sections.map((s) => s.title);
  block(
    40,
    p.bg,
    text(X + 14, y + 25, spec.name, { size: 13, weight: 700, fill: p.text, font }) +
      text(X + PW - 14, y + 25, sectionNames.join("   "), { size: 10, fill: p.muted, anchor: "end", font }),
    "Header",
    `Logo, and links to ${sectionNames.join(", ")}. Stays at the top while scrolling.`,
  );

  const hero = mix(p.bg, p.accent, 0.12);
  block(
    136,
    hero,
    text(X + PW / 2, y + 50, spec.name, { size: Math.round(26 * brand.headingScale), weight: 700, fill: p.text, anchor: "middle", font }) +
      text(X + PW / 2, y + 74, spec.tagline, { size: 11, fill: p.muted, anchor: "middle", font }) +
      `<rect x="${X + PW / 2 - 60}" y="${y + 90}" width="120" height="28" rx="${r}" fill="${p.accent}"/>` +
      text(X + PW / 2, y + 108, spec.cta, { size: 11, weight: 700, fill: onColor(p.accent), anchor: "middle", font }),
    "Hero",
    `The name, the tagline and one call to action: "${spec.cta}".`,
  );

  for (const s of spec.sections) {
    const title = text(X + 16, y + 26, s.title, { size: 15, weight: 700, fill: p.text, font });
    if (s.type === "cards") {
      const k = Math.min(s.items.length, 4);
      const cw = (PW - 32 - (k - 1) * 8) / k;
      const cards = s.items
        .slice(0, k)
        .map((c, i) => {
          const cx = X + 16 + i * (cw + 8);
          return (
            `<rect x="${cx}" y="${y + 40}" width="${cw}" height="62" rx="${Math.min(r, 8)}" fill="${p.surface}" stroke="${mix(p.muted, p.surface, 0.7)}"/>` +
            text(cx + 8, y + 58, c.title, { size: 10, weight: 700, fill: p.text, font }) +
            `<rect x="${cx + 8}" y="${y + 66}" width="${cw - 20}" height="4" fill="${mix(p.muted, p.surface, 0.5)}"/>` +
            (c.meta ? text(cx + 8, y + 92, c.meta, { size: 10, weight: 700, fill: p.accent, font }) : "")
          );
        })
        .join("");
      block(116, p.bg, title + cards, s.title, `${s.items.length} cards: ${s.items.map((c) => c.title).join(", ")}.`);
    } else if (s.type === "info") {
      block(90, p.bg, title + lines(X + 16, y + 48, s.lines, 15, { size: 11, fill: p.text, font }), s.title, sentences(s.lines));
    } else if (s.type === "form") {
      const draw =
        title +
        `<rect x="${X + 16}" y="${y + 42}" width="${PW - 150}" height="28" rx="${Math.min(r, 8)}" fill="${p.surface}" stroke="${mix(p.muted, p.surface, 0.5)}"/>` +
        text(X + 26, y + 60, s.field.placeholder, { size: 10, fill: p.muted, font }) +
        `<rect x="${X + PW - 126}" y="${y + 42}" width="110" height="28" rx="${Math.min(r, 8)}" fill="${p.accent2}"/>` +
        text(X + PW - 71, y + 60, s.button, { size: 10, weight: 700, fill: onColor(p.accent2), anchor: "middle", font });
      block(88, p.bg, draw, s.title, `One field ("${s.field.label}") and a "${s.button}" button; a thank-you appears below. ${s.text}`);
    } else {
      const rows = ["Water the plants", "Reply to Sam", "Buy oat milk"]
        .map((t, i) => `<rect x="${X + 24}" y="${y + 80 + i * 20}" width="10" height="10" rx="2" fill="none" stroke="${p.muted}"/>` + text(X + 42, y + 89 + i * 20, t, { size: 10, fill: p.text, font }))
        .join("");
      const draw =
        title +
        `<rect x="${X + 16}" y="${y + 40}" width="${PW - 110}" height="26" rx="${Math.min(r, 8)}" fill="${p.surface}" stroke="${mix(p.muted, p.surface, 0.5)}"/>` +
        `<rect x="${X + PW - 86}" y="${y + 40}" width="70" height="26" rx="${Math.min(r, 8)}" fill="${p.accent2}"/>` +
        text(X + PW - 51, y + 57, "Add", { size: 10, weight: 700, fill: onColor(p.accent2), anchor: "middle", font }) +
        rows;
      block(150, p.bg, draw, s.title, "Type a task and press Add. Tick it off when it's done; the list is kept in this browser.");
    }
  }

  block(36, p.bg, text(X + PW / 2, y + 22, `© ${spec.name}`, { size: 10, fill: p.muted, anchor: "middle", font }), "Footer", "Copyright line.");

  // A numbered note beside each section, with as many lines as fit before the next one.
  callouts.forEach((c, i) => {
    const room = (callouts[i + 1]?.cy ?? Infinity) - c.cy - 34;
    const fit = Math.min(3, 1 + Math.max(0, Math.floor(room / 15)));
    parts.push(
      `<line x1="${X + PW + 6}" y1="${c.cy}" x2="${X + PW + 30}" y2="${c.cy}" stroke="${INK}" stroke-dasharray="3 3"/>`,
      `<circle cx="${X + PW + 42}" cy="${c.cy}" r="11" fill="${INK}"/>`,
      text(X + PW + 42, c.cy + 4, String(i + 1), { size: 12, weight: 700, fill: SHEET, anchor: "middle" }),
      text(X + PW + 62, c.cy - 6, c.title, { size: 13, weight: 700 }),
      lines(X + PW + 62, c.cy + 11, wrap(c.note, 38, fit), 15, { size: 12, fill: MUTED }),
    );
  });

  // the brand, on the right
  const BX = 730;
  const tokens: Array<[string, string]> = [
    ["Background", p.bg],
    ["Surface", p.surface],
    ["Text", p.text],
    ["Muted", p.muted],
    ["Accent", p.accent],
    ["Accent 2", p.accent2],
  ];
  parts.push(text(BX, 104, "PALETTE", { size: 11, weight: 700, fill: MUTED }));
  tokens.forEach(([label, hex], i) => {
    const ty = 118 + i * 32;
    parts.push(`<rect x="${BX}" y="${ty}" width="24" height="24" rx="3" fill="${hex}" stroke="${RULE}"/>`, text(BX + 34, ty + 11, label, { size: 12 }), text(BX + 34, ty + 24, hex, { size: 11, fill: MUTED }));
  });
  const ty = 118 + tokens.length * 32 + 24;
  parts.push(
    text(BX, ty, "TYPE", { size: 11, weight: 700, fill: MUTED }),
    text(BX, ty + 40, "Aa", { size: 36, weight: 700, font }),
    lines(BX, ty + 62, wrap(font.split(",")[0].replace(/'/g, ""), 24), 15, { size: 12 }),
    text(BX, ty + 96, "FEEL", { size: 11, weight: 700, fill: MUTED }),
    lines(BX, ty + 114, [...wrap(brand.tone, 24), `${brand.radius}px corners`, `headings x${brand.headingScale}`], 16, { size: 12 }),
  );

  const height = Math.max(y + 40, ty + 180);
  return sheet(960, height, `${spec.name} · Page map`, "Drawn by Mira (Designer) from design-spec.md", parts.join("\n"));
}

// ---------------------------------------------------------------- how it works

/** Ollie's diagram: how the files fit together, and what happens when someone uses the page. */
export function howItWorksSvg(spec: ProjectSpec, brand: Brand): string {
  const accent = brand.palette.accent;
  const parts: string[] = [];
  const box = (x: number, y: number, w: number, h: number, title: string, sub: string, dashed = false) => {
    parts.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#ffffff" stroke="${INK}" stroke-width="1.5"${dashed ? ' stroke-dasharray="6 4"' : ""}/>`,
      text(x + 14, y + 24, title, { size: 14, weight: 700 }),
      lines(x + 14, y + 44, wrap(sub, Math.floor((w - 28) / 6.4), Math.floor((h - 34) / 15)), 15, { size: 12, fill: MUTED }),
    );
  };
  const arrow = (x1: number, y1: number, x2: number, y2: number, label?: string) => {
    parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.5" marker-end="url(#arrow)"/>`);
    if (label) parts.push(text((x1 + x2) / 2 + 6, (y1 + y2) / 2 - 6, label, { size: 11, fill: MUTED }));
  };

  const form = spec.sections.find((s) => s.type === "form");
  const todo = spec.sections.some((s) => s.type === "todo");
  const behavior = todo ? "adds, ticks off and deletes tasks, and keeps them in this browser" : form && form.type === "form" ? `handles the "${form.title}" form and says thanks` : "smooth scrolling and fade-ins";

  box(40, 90, 210, 76, "Visitor's browser", "Opens index.html. No server and no build step.");
  arrow(250, 128, 336, 128, "opens");
  box(340, 90, 300, 76, "index.html", `The page: header, hero, ${spec.sections.map(sectionName).join(", ")}, footer.`);
  box(680, 90, 240, 76, "Content-Security-Policy", "Only this site's own files may load or run.", true);
  arrow(680, 128, 644, 128);
  arrow(430, 166, 300, 236, "loads");
  arrow(560, 166, 660, 236, "loads");
  box(110, 240, 330, 80, "styles.css", `The look: accent ${accent}, ${brand.font.split(",")[0].replace(/'/g, "")}, ${brand.radius}px corners. Colors come from Team notes.`);
  box(520, 240, 330, 80, "script.js", `The behavior: ${behavior}.`);

  parts.push(text(40, 368, "WHEN SOMEONE USES IT", { size: 11, weight: 700, fill: MUTED }));
  const steps = todo
    ? ["Types a task", 'Presses "Add"', "script.js trims it and skips empty tasks", "Saved in this browser and the list is redrawn with textContent (safe)"]
    : form && form.type === "form"
      ? [`Types their ${form.field.label.replace(/^your /i, "").toLowerCase()}`, `Presses "${form.button}"`, "script.js checks it isn't empty", `Shows "${form.thanks[0]}...${form.thanks[1]}" with textContent (safe from XSS)`]
      : ["Opens the page", `Presses "${spec.cta}"`, "The page scrolls smoothly", "Sections fade in (not with reduced motion)"];
  const sw = 196;
  steps.forEach((s, i) => {
    const sx = 40 + i * (sw + 24);
    parts.push(
      `<rect x="${sx}" y="380" width="${sw}" height="88" rx="4" fill="#ffffff" stroke="${INK}"/>`,
      `<circle cx="${sx + 22}" cy="402" r="11" fill="${accent}"/>`,
      text(sx + 22, 406, String(i + 1), { size: 12, weight: 700, fill: onColor(accent), anchor: "middle" }),
      lines(sx + 14, 432, wrap(s, 27, 3), 15, { size: 12 }),
    );
    if (i < steps.length - 1) arrow(sx + sw + 2, 424, sx + sw + 22, 424);
  });

  parts.push(text(40, 506, "CHECKED BY", { size: 11, weight: 700, fill: MUTED }));
  ["Rex: security (XSS, inline scripts, CSP)", "Iris: how it looks on desktop and phone", "Quinn: links, labels, empty input, phone"].forEach((c, i) => {
    const cx = 40 + i * 300;
    parts.push(`<rect x="${cx}" y="518" width="284" height="30" rx="15" fill="none" stroke="${RULE}"/>`, text(cx + 14, 538, c, { size: 12 }));
  });

  return sheet(960, 580, `${spec.name} · How it works`, "Drawn by Ollie (Docs)", parts.join("\n"));
}
