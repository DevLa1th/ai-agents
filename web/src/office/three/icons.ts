import * as THREE from "three";
import { canvas, canvasTexture } from "./materials";

// Round status badges shown above an agent's head.

const cache = new Map<string, THREE.CanvasTexture>();
const BG: Record<string, string> = { wait: "#f59e0b", blocked: "#ef4444", done: "#22c55e", paused: "#3b82f6" };

export function iconTexture(kind: string): THREE.CanvasTexture {
  const hit = cache.get(kind);
  if (hit) return hit;
  const c = canvas(128, 128);
  const ctx = c.getContext("2d")!;
  const thinking = kind.startsWith("think");
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.arc(64, 68, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = thinking ? "#f8fafc" : BG[kind];
  ctx.beginPath();
  ctx.arc(64, 62, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (thinking) {
    const n = Number(kind.slice(5));
    ctx.fillStyle = "#475569";
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = i < n ? 1 : 0.25;
      ctx.beginPath();
      ctx.arc(38 + i * 26, 62, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (kind === "wait") {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(44, 36);
    ctx.lineTo(84, 36);
    ctx.lineTo(48, 88);
    ctx.lineTo(84, 88);
    ctx.lineTo(44, 36);
    ctx.stroke();
  } else if (kind === "blocked") {
    ctx.fillRect(56, 28, 16, 44);
    ctx.beginPath();
    ctx.arc(64, 90, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "done") {
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(40, 64);
    ctx.lineTo(57, 81);
    ctx.lineTo(90, 44);
    ctx.stroke();
  } else if (kind === "paused") {
    ctx.fillRect(44, 36, 14, 52);
    ctx.fillRect(70, 36, 14, 52);
  }
  const t = canvasTexture(c);
  cache.set(kind, t);
  return t;
}
