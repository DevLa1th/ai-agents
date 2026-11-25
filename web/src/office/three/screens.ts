import * as THREE from "three";
import { AGENTS } from "@shared/agents";
import type { AgentStatus } from "@shared/types";
import { shade } from "../sprites";
import type { Worker3 } from "./layout3d";
import { canvas, canvasTexture } from "./materials";

// Canvas-drawn content for the glowing screens in the studio.

export interface Holo {
  id: Worker3;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  key: string;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function mix(a: string, b: string, t: number) {
  return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

const TINT: Partial<Record<AgentStatus, string>> = { blocked: "rgba(127,29,29,0.85)", done: "rgba(20,83,45,0.8)", waiting: "rgba(120,74,8,0.8)" };

/** Each desk's floating screen: code while working, otherwise a status. */
export function drawHolo(h: Holo, status: AgentStatus, active: boolean, paused: boolean, tms: number) {
  const tick = active ? Math.floor(tms / 200) : 0;
  const key = `${status}:${active}:${paused}:${tick}`;
  if (h.key === key) return;
  h.key = key;
  const ctx = h.ctx;
  const W = 320;
  const H = 200;
  const color = AGENTS[h.id].color;
  ctx.clearRect(0, 0, W, H);
  roundRect(ctx, 4, 4, W - 8, H - 8, 18);
  ctx.fillStyle = TINT[status] ?? (active ? "rgba(10,22,54,0.82)" : "rgba(12,16,34,0.7)");
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = color;
  ctx.globalAlpha = active ? 0.95 : 0.55;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ["#f87171", "#fbbf24", "#4ade80"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(24 + i * 18, 24, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "600 15px ui-monospace, Consolas, monospace";
  ctx.textAlign = "right";
  ctx.fillText(AGENTS[h.id].name.toLowerCase() + ".ts", W - 20, 29);
  ctx.textAlign = "center";

  if (paused) {
    ctx.fillStyle = "#93c5fd";
    ctx.fillRect(W / 2 - 22, 72, 14, 60);
    ctx.fillRect(W / 2 + 8, 72, 14, 60);
  } else if (active) {
    for (let i = 0; i < 6; i++) {
      const w = 50 + ((i * 53 + tick * 37 + h.id.length * 19) % 170);
      const indent = ((i + tick) % 3) * 18;
      ctx.fillStyle = i % 3 === 0 ? "#ffffff" : i % 2 ? color : shade(color, 0.45);
      roundRect(ctx, 24 + indent, 50 + i * 23, w, 13, 6);
      ctx.fill();
    }
    if (tick % 2) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(30, 50 + 6 * 23 - 2, 12, 17);
    }
  } else if (status === "done") {
    ctx.strokeStyle = "#86efac";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(W / 2 - 40, 104);
    ctx.lineTo(W / 2 - 10, 134);
    ctx.lineTo(W / 2 + 46, 74);
    ctx.stroke();
  } else if (status === "blocked") {
    ctx.fillStyle = "#fecaca";
    ctx.font = "800 72px system-ui, sans-serif";
    ctx.fillText("!", W / 2, 128);
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.fillText("BLOCKED", W / 2, 168);
  } else if (status === "waiting") {
    ctx.fillStyle = "#fde68a";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText("waiting for you", W / 2, 116);
  } else {
    ctx.fillStyle = shade(color, 0.2);
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(W / 2, 108, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  h.tex.needsUpdate = true;
}

const STEPS = ["Kickoff", "Design", "Build", "Security", "Polish", "Visual", "QA", "Docs", "Shipped"];
function stepIndex(phase: string): number {
  // "Security review", "Visual fixes", "QA testing"... all count as their step.
  const step = STEPS.findIndex((s) => phase.startsWith(s));
  if (step >= 0) return step;
  if (phase === "Revisions") return STEPS.indexOf("Docs");
  return -1;
}

export interface Strip {
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  phase: string;
}

/** The pipeline bar above the big screen: every step, with progress. */
export function drawPipeline(s: Strip, phase: string) {
  if (s.phase === phase) return;
  s.phase = phase;
  const ctx = s.ctx;
  const W = 1024;
  const H = 120;
  ctx.clearRect(0, 0, W, H);
  roundRect(ctx, 4, 4, W - 8, H - 8, 24);
  ctx.fillStyle = "rgba(8,12,30,0.85)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(142,162,255,0.6)";
  ctx.stroke();
  const cur = stepIndex(phase);
  const x0 = 70;
  const gap = (W - 140) / (STEPS.length - 1);
  const y = 44;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#2c3563";
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x0 + gap * (STEPS.length - 1), y);
  ctx.stroke();
  if (cur > 0) {
    ctx.strokeStyle = "#4ade80";
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + gap * cur, y);
    ctx.stroke();
  }
  STEPS.forEach((label, i) => {
    const x = x0 + gap * i;
    const done = cur >= 0 && (i < cur || (phase === "Shipped" && i === cur));
    const now = i === cur && phase !== "Shipped";
    if (now) {
      ctx.fillStyle = "rgba(142,162,255,0.35)";
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = done ? "#4ade80" : now ? "#a5b4ff" : "#2c3563";
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = now ? "#ffffff" : done ? "#bbf7d0" : "#7c86b8";
    ctx.font = `${now ? 800 : 600} 22px system-ui, 'Segoe UI', sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(label, x, y + 50);
  });
  s.tex.needsUpdate = true;
}

export function makeStrip(): Strip {
  const c = canvas(1024, 120);
  return { ctx: c.getContext("2d")!, tex: canvasTexture(c), phase: "\u0000" };
}

export function neonTexture() {
  const c = canvas(1024, 256);
  const ctx = c.getContext("2d")!;
  ctx.font = "700 132px 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const draw = (text: string, x: number, color: string, core: string) => {
    ctx.shadowColor = color;
    for (const blur of [40, 20, 8]) {
      ctx.shadowBlur = blur;
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.strokeText(text, x, 132);
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = core;
    ctx.fillText(text, x, 132);
  };
  draw("AGENT", 300, "#22d3ee", "#e0fbff");
  draw("OFFICE", 735, "#f472b6", "#ffe4f3");
  return canvasTexture(c);
}

/** Soft round glow used by sprites, particles and comets. */
let glowTex: THREE.CanvasTexture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = canvas(64, 64);
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.75)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  glowTex = canvasTexture(c);
  return glowTex;
}
