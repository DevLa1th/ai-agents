import type { ShotInfo } from "../shared/types";

// What Iris sees: the measurements a look at the page produces, and how they
// are put into words. No Node or browser APIs here, so the agents can also run
// inside a web page (the online version), where there is no screenshot camera.

export type Device = ShotInfo["device"];

export const VIEWPORTS: Record<Device, { width: number; height: number; mobile: boolean; label: string }> = {
  desktop: { width: 1280, height: 800, mobile: false, label: "Desktop" },
  phone: { width: 390, height: 844, mobile: true, label: "Phone" },
};

export interface Shot extends ShotInfo {
  jpeg: Buffer;
}

export interface ContrastIssue {
  text: string;
  fg: string;
  bg: string;
  ratio: number;
  need: number;
  size: number;
  count: number;
}

export interface DeviceReport {
  device: Device;
  width: number;
  height: number;
  pageHeight: number;
  screens: number;
  shown: number[];
  overflowPx: number;
  overflowAt: string[];
  lowContrast: ContrastIssue[];
  /** Text on gradients or images, where contrast can't be computed. */
  unmeasured: number;
  smallText: Array<{ text: string; size: number }>;
  brokenImages: string[];
  missing: string[];
  errors: string[];
  blocked: string[];
}

export interface PageLook {
  browser: string;
  shots: Shot[];
  devices: DeviceReport[];
}

/** Thrown when there is no browser to take screenshots with. `say` is what Iris tells the team. */
export class NoBrowserError extends Error {
  constructor(
    message = "No browser for screenshots. Install Google Chrome or Microsoft Edge, or run: npx playwright install chromium",
    readonly say = "No browser on this machine (install Chrome or Edge to give me eyes), so I'm checking the colors in styles.css instead.",
  ) {
    super(message);
  }
}

/** Opens the site in the workspace and measures it. */
export interface LookOptions {
  signal?: AbortSignal;
  /**
   * Files of the boss's project that weren't copied (edit runs). The page is
   * shown with a grey stand-in for each image, and none is reported missing.
   */
  standIns?: string[];
}

export interface Camera {
  look(runId: string, devices: Device[], opts?: LookOptions): Promise<PageLook>;
  /** False when this camera never has a browser (the online version): look() always throws NoBrowserError. */
  readonly canLook?: boolean;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The measurements as text, for a model looking at the screenshots (or, with withShots false, for one that only gets the numbers). */
export function describeLook(look: PageLook, withShots = true): string {
  const out = [
    withShots
      ? `Opened index.html in ${look.browser} (headless). The screenshots follow these measurements, screen by screen from the top of the page.`
      : `Opened index.html in ${look.browser} (headless) and measured it. Anything listed below as a problem is real and should be fixed.`,
  ];
  for (const d of look.devices) {
    const label = VIEWPORTS[d.device].label;
    const skipped = d.shown.length < d.screens ? `; showing screens ${d.shown.join(", ")} (the middle is skipped)` : "";
    out.push("", `${label}, ${d.width}x${d.height} screen. The page is ${d.pageHeight}px tall: ${plural(d.screens, "screen")}${skipped}.`);
    out.push(d.overflowPx > 1 ? `- Width: ${d.overflowPx}px wider than the screen, so it scrolls sideways. Widest parts: ${d.overflowAt.join(", ") || "unknown"}.` : "- Width: fits the screen, no sideways scrolling.");
    if (d.lowContrast.length) {
      out.push(`- Contrast: ${plural(d.lowContrast.length, "text color")} below WCAG AA:`);
      for (const c of d.lowContrast) out.push(`  - "${c.text}" (${c.size}px) ${c.fg} on ${c.bg} = ${c.ratio}:1, needs ${c.need}:1${c.count > 1 ? ` (${c.count} places)` : ""}`);
    } else out.push("- Contrast: all measured text passes WCAG AA.");
    if (d.unmeasured) out.push(`  (${plural(d.unmeasured, "text block")} on gradients or images couldn't be measured: judge those from the screenshots.)`);
    out.push(d.smallText.length ? `- Small text: ${d.smallText.map((t) => `"${t.text}" is ${t.size}px`).join("; ")}.` : "- Text size: nothing under 12px.");
    out.push(d.errors.length ? `- Script errors: ${d.errors.join(" | ")}` : "- Script errors: none.");
    const gone = [...d.brokenImages.map((s) => `broken image ${s}`), ...d.missing.map((m) => `missing file ${m}`)];
    out.push(gone.length ? `- Missing: ${gone.join(", ")}.` : "- Images and files: nothing missing.");
    if (d.blocked.length) out.push(`- Blocked outside requests (the site may not load anything from the internet): ${d.blocked.join(", ")}.`);
  }
  return out.join("\n");
}

/** Problems anyone can verify from the measurements, one line each (merged across devices). */
export function visualFindings(look: PageLook): string[] {
  const contrast = new Map<string, { c: ContrastIssue; where: string[] }>();
  const other = new Set<string>();
  for (const d of look.devices) {
    const where = d.device === "phone" ? "the phone" : "desktop";
    if (d.overflowPx > 1) other.add(`Sideways scrolling on a ${d.width}px ${d.device === "phone" ? "phone" : "screen"}: the page is ${d.overflowPx}px too wide${d.overflowAt.length ? ` (widest: ${d.overflowAt.join(", ")})` : ""}.`);
    for (const c of d.lowContrast) {
      const k = c.fg + c.bg;
      const e = contrast.get(k) ?? { c, where: [] };
      e.where.push(where);
      contrast.set(k, e);
    }
    for (const t of d.smallText) other.add(`Tiny text: "${t.text}" is ${t.size}px; keep text at 12px or more.`);
    for (const e of d.errors) other.add(`Script error: ${e}`);
    for (const s of d.brokenImages) other.add(`Broken image: ${s}`);
    for (const m of d.missing) other.add(`Missing file: the page asks for ${m}, which doesn't exist.`);
    for (const b of d.blocked) other.add(`Outside request blocked: ${b}. The site has to work without the internet.`);
  }
  const low = [...contrast.values()].map(({ c, where }) => `Low contrast: "${c.text}" is ${c.fg} on ${c.bg} (${c.ratio}:1); text this size needs ${c.need}:1. Seen on ${where.join(" and ")}.`);
  return [...low, ...other];
}
