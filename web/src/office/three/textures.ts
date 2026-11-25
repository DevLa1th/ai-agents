import * as THREE from "three";
import { canvas, canvasTexture, seeded } from "./materials";

// Procedural surface textures (no image files): polished concrete, carpet,
// wood, stone, building facades and signage. Each call makes a new texture,
// so the office can dispose everything when it unmounts.

type Ctx = CanvasRenderingContext2D;

function tiled(c: HTMLCanvasElement, rx = 1, ry = 1) {
  const t = canvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

/** Fine per-pixel noise, the difference between "flat colour" and "material". */
function grain(ctx: Ctx, w: number, h: number, amount: number, rnd: () => number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function blotches(ctx: Ctx, S: number, n: number, rMin: number, rMax: number, light: string, dark: string, rnd: () => number) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = rMin + rnd() * (rMax - rMin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rnd() < 0.5 ? light : dark);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

/** Polished concrete; one texture tile is one slab between saw-cut joints. */
export function concreteTexture(tile: number, w: number, d: number) {
  const S = 512;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  const rnd = seeded(31);
  ctx.fillStyle = "#6a6c72";
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, 80, 30, 140, "rgba(255,255,255,0.06)", "rgba(0,0,0,0.09)", rnd);
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.14)";
    const s = 0.5 + rnd() * 1.8;
    ctx.fillRect(rnd() * S, rnd() * S, s, s);
  }
  // a couple of hairline cracks
  ctx.strokeStyle = "rgba(20,20,24,0.25)";
  ctx.lineWidth = 0.8;
  for (let k = 0; k < 3; k++) {
    let x = rnd() * S;
    let y = rnd() * S;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < 14; i++) {
      x += (rnd() - 0.3) * 18;
      y += (rnd() - 0.5) * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  grain(ctx, S, S, 12, rnd);
  ctx.fillStyle = "rgba(14,14,18,0.7)";
  ctx.fillRect(0, 0, S, 3);
  ctx.fillRect(0, 0, 3, S);
  return tiled(c, w / tile, d / tile);
}

/** Low-pile office carpet tiles, laid in alternating directions. */
export function carpetTexture(base: string, tile: number, w: number, d: number) {
  const S = 256;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  const rnd = seeded(5);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  const h = S / 2;
  for (let q = 0; q < 4; q++) {
    const ox = (q % 2) * h;
    const oy = Math.floor(q / 2) * h;
    const vertical = q === 0 || q === 3;
    ctx.fillStyle = q % 3 === 0 ? "rgba(255,255,255,0.012)" : "rgba(0,0,0,0.02)";
    ctx.fillRect(ox, oy, h, h);
    ctx.fillStyle = "rgba(0,0,0,0.06)";
    for (let i = 0; i < h; i += 4) {
      if (vertical) ctx.fillRect(ox + i, oy, 1.5, h);
      else ctx.fillRect(ox, oy + i, h, 1.5);
    }
  }
  grain(ctx, S, S, 26, rnd);
  return tiled(c, w / tile, d / tile);
}

/** Wood grain running along the texture's x axis. */
export function woodTexture(light: string, dark: string, seed: number) {
  const S = 512;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  const rnd = seeded(seed);
  const g = ctx.createLinearGradient(0, 0, 0, S);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, rnd() < 0.5 ? light : mixHex(light, dark, 0.25 + rnd() * 0.2));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 220; i++) {
    const y0 = rnd() * S;
    const amp = 1 + rnd() * 5;
    const f = 0.004 + rnd() * 0.012;
    const p = rnd() * 6;
    ctx.strokeStyle = rnd() < 0.7 ? dark : light;
    ctx.globalAlpha = 0.06 + rnd() * 0.22;
    ctx.lineWidth = 0.6 + rnd() * 2.2;
    ctx.beginPath();
    for (let x = 0; x <= S; x += 16) {
      const y = y0 + Math.sin(x * f + p) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  grain(ctx, S, S, 10, rnd);
  return tiled(c);
}

/** Natural stone: `base` with soft veins (white marble or dark basalt). */
export function stoneTexture(base: string, vein: string, seed: number, rx = 1, ry = 1, veins = 1) {
  const S = 512;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  const rnd = seeded(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  blotches(ctx, S, 40, 40, 160, "rgba(255,255,255,0.05)", "rgba(0,0,0,0.06)", rnd);
  for (let pass = 0; pass < 2; pass++) {
    ctx.filter = pass === 0 ? "blur(3px)" : "none";
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = vein;
      ctx.globalAlpha = (pass === 0 ? 0.35 : 0.25 + rnd() * 0.3) * veins;
      ctx.lineWidth = pass === 0 ? 5 + rnd() * 8 : 0.6 + rnd() * 1.4;
      ctx.beginPath();
      // veins wander diagonally across the slab
      let x = -20;
      let y = rnd() * S;
      ctx.moveTo(x, y);
      while (x < S + 20) {
        x += 30 + rnd() * 50;
        y += (rnd() - 0.3) * 50;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  grain(ctx, S, S, 8, rnd);
  return tiled(c, rx, ry);
}

/** Night-time office floors seen through a curtain wall (emissive map). */
export function facadeTexture(seed: number, litChance: number) {
  const W = 512;
  const H = 512;
  const c = canvas(W, H);
  const ctx = c.getContext("2d")!;
  const rnd = seeded(seed);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  const floors = 2;
  const bays = 8;
  const fh = H / floors;
  const bw = W / bays;
  const tints = ["#ffdcae", "#fff0d8", "#dce8ff"];
  for (let f = 0; f < floors; f++) {
    const y0 = f * fh + fh * 0.2; // spandrel above
    const gh = fh * 0.8;
    const lit = rnd() < litChance;
    const tint = tints[Math.floor(rnd() * tints.length)];
    for (let b = 0; b < bays; b++) {
      const x0 = b * bw + 3;
      const w = bw - 6;
      const mode = !lit ? (rnd() < 0.12 ? "on" : "off") : rnd() < 0.15 ? "blind" : rnd() < 0.1 ? "off" : "on";
      if (mode === "off") {
        ctx.fillStyle = "#030409";
        ctx.fillRect(x0, y0, w, gh);
        continue;
      }
      if (mode === "blind") {
        ctx.fillStyle = "rgba(255,226,186,0.32)";
        ctx.fillRect(x0, y0, w, gh * (0.5 + rnd() * 0.5));
        continue;
      }
      // a dim room: bright ceiling, falling off to the floor
      const g = ctx.createLinearGradient(0, y0, 0, y0 + gh);
      g.addColorStop(0, "rgba(255,232,200,0.5)");
      g.addColorStop(0.25, "rgba(160,140,120,0.22)");
      g.addColorStop(1, "rgba(40,36,34,0.12)");
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, w, gh);
      // recessed ceiling lights in perspective rows
      ctx.fillStyle = tint;
      for (let k = 0; k < 3; k++) ctx.fillRect(x0 + 6 + k * (w / 3), y0 + 4, w / 3 - 12, 3);
      ctx.globalAlpha = 0.5;
      for (let k = 0; k < 4; k++) ctx.fillRect(x0 + 4 + k * (w / 4), y0 + 14, w / 4 - 10, 2);
      ctx.globalAlpha = 1;
      // desks, chairs and the odd glowing screen
      ctx.fillStyle = "rgba(8,8,12,0.8)";
      ctx.fillRect(x0 + rnd() * 12, y0 + gh * 0.66, w * (0.5 + rnd() * 0.4), gh * 0.06);
      ctx.fillRect(x0 + 6 + rnd() * (w - 20), y0 + gh * 0.72, 6, gh * 0.2);
      if (rnd() < 0.55) {
        ctx.fillStyle = rnd() < 0.5 ? "rgba(150,200,255,0.85)" : "rgba(255,255,255,0.75)";
        ctx.fillRect(x0 + 8 + rnd() * (w - 26), y0 + gh * 0.52, 12, 9);
      }
    }
    // the transom line at the bottom of the spandrel
    ctx.fillStyle = "rgba(90,100,120,0.35)";
    ctx.fillRect(0, y0 - 3, W, 2);
  }
  return tiled(c);
}

/** "AGENT OFFICE" in backlit letters for the reception wall. */
export function logoTexture() {
  const c = canvas(1024, 320);
  const ctx = c.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "300 118px 'Segoe UI', system-ui, sans-serif";
  ctx.shadowColor = "rgba(190,215,255,0.9)";
  ctx.shadowBlur = 26;
  ctx.fillStyle = "#ffffff";
  spaced(ctx, "AGENT OFFICE", 512, 130, 22);
  ctx.shadowBlur = 0;
  ctx.font = "600 34px 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#8fd8ff";
  spaced(ctx, "AI STUDIO  ·  FLOOR 42", 512, 236, 10);
  return canvasTexture(c);
}

function spaced(ctx: Ctx, text: string, cx: number, y: number, spacing: number) {
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = "left";
  [...text].forEach((ch, i) => {
    ctx.fillText(ch, x, y);
    x += widths[i] + spacing;
  });
  ctx.textAlign = "center";
}

/** The floor indicator above the lift doors. */
export function liftIndicatorTexture() {
  const c = canvas(128, 48);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, 128, 48);
  ctx.fillStyle = "#ffb347";
  ctx.font = "700 34px ui-monospace, Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("42", 74, 26);
  ctx.beginPath();
  ctx.moveTo(22, 32);
  ctx.lineTo(32, 16);
  ctx.lineTo(42, 32);
  ctx.fill();
  return canvasTexture(c);
}

/** A glass-door drinks fridge, lit from inside. */
export function fridgeTexture() {
  const c = canvas(128, 320);
  const ctx = c.getContext("2d")!;
  const rnd = seeded(77);
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, "#eef6ff");
  g.addColorStop(1, "#b9c8dc");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 320);
  const colors = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#e2e8f0", "#a855f7", "#14b8a6"];
  for (let shelf = 0; shelf < 5; shelf++) {
    const y = 18 + shelf * 60;
    ctx.fillStyle = "rgba(90,110,140,0.6)";
    ctx.fillRect(4, y + 46, 120, 3);
    let x = 8;
    while (x < 116) {
      const w = 8 + rnd() * 6;
      const h = 26 + rnd() * 16;
      ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
      ctx.fillRect(x, y + 46 - h, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(x + 1.5, y + 46 - h + 3, 2, h - 6);
      x += w + 2.5;
    }
  }
  return canvasTexture(c);
}

/** A slide on the meeting room screen. */
export function slideTexture() {
  const c = canvas(512, 288);
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 512, 288);
  g.addColorStop(0, "#111a3a");
  g.addColorStop(1, "#1e1036");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 288);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 30px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("Sprint review", 32, 54);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("Shipped features per week", 32, 82);
  const bars = [0.35, 0.5, 0.42, 0.66, 0.74, 0.9];
  bars.forEach((b, i) => {
    const x = 40 + i * 74;
    const h = b * 150;
    const bg = ctx.createLinearGradient(0, 260 - h, 0, 260);
    bg.addColorStop(0, i === bars.length - 1 ? "#4ade80" : "#818cf8");
    bg.addColorStop(1, "rgba(129,140,248,0.25)");
    ctx.fillStyle = bg;
    ctx.fillRect(x, 260 - h, 46, h);
  });
  return canvasTexture(c);
}

/** Table tennis top: blue with white lines. */
export function pingPongTexture() {
  const c = canvas(512, 288);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1d3f7a";
  ctx.fillRect(0, 0, 512, 288);
  ctx.strokeStyle = "#f1f5f9";
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 504, 280);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(4, 144);
  ctx.lineTo(508, 144);
  ctx.stroke();
  grain(ctx, 512, 288, 10, seeded(3));
  return canvasTexture(c);
}

/** Keyboard keys for the desks. */
export function keyboardTexture() {
  const c = canvas(256, 96);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1c1f27";
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = "#3a3f4c";
  for (let r = 0; r < 5; r++) {
    for (let k = 0; k < 14; k++) {
      const w = r === 4 && k > 3 && k < 9 ? 0 : 14;
      if (w) ctx.fillRect(6 + k * 17.6 + (r % 2) * 4, 6 + r * 17.5, w, 13);
    }
  }
  ctx.fillRect(80, 6 + 4 * 17.5, 90, 13); // space bar
  return canvasTexture(c);
}

/** Perforated raised-floor tiles in the server room. */
export function raisedFloorTexture(w: number, d: number) {
  const S = 128;
  const c = canvas(S, S);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#9aa3b2";
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = "rgba(30,36,48,0.55)";
  for (let y = 10; y < S - 6; y += 8) for (let x = 10; x < S - 6; x += 8) ctx.fillRect(x, y, 3, 3);
  ctx.fillStyle = "rgba(20,24,32,0.8)";
  ctx.fillRect(0, 0, S, 2);
  ctx.fillRect(0, 0, 2, S);
  return tiled(c, w / 1.2, d / 1.2);
}

function mixHex(a: string, b: string, t: number) {
  return "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}
