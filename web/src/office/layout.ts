import type { AgentId } from "@shared/types";

// Logical canvas is 320x180 pixels, scaled up with crisp pixels.
export const W = 320;
export const H = 180;

export const DESKS: Record<Exclude<AgentId, "lead">, { x: number; y: number }> = {
  design: { x: 34, y: 60 },
  code: { x: 124, y: 60 },
  visual: { x: 204, y: 60 },
  security: { x: 34, y: 116 },
  docs: { x: 124, y: 116 },
  qa: { x: 204, y: 116 },
};
export const DESK_W = 46;

const LEAD_HOME = { x: 268, y: 96 };
const CORRIDOR = { top: 100, bottom: 168 };
const AISLE_X = 102;
export const WALK_SPEED = 42; // logical px per second
export const LINGER_MS = 1600;

const row = (id: AgentId): "top" | "bottom" => (id === "security" || id === "docs" || id === "qa" ? "bottom" : "top");

export function seatX(id: Exclude<AgentId, "lead">) {
  return DESKS[id].x + DESK_W / 2;
}

/** Where an agent stands (feet position) when they get up. */
export function home(id: AgentId): { x: number; y: number } {
  if (id === "lead") return LEAD_HOME;
  return { x: seatX(id), y: DESKS[id].y + 24 };
}

/** Where a visitor stands next to someone's desk. */
function visitSpot(id: AgentId): { x: number; y: number } {
  if (id === "lead") return { x: LEAD_HOME.x - 18, y: LEAD_HOME.y + 2 };
  return { x: seatX(id) + 16, y: DESKS[id].y + 30 };
}

export type Pt = { x: number; y: number };

/** A path along the corridors so nobody walks through furniture. */
export function route(from: AgentId, to: AgentId): Pt[] {
  const a = home(from);
  const v = visitSpot(to);
  const ya = CORRIDOR[row(from)];
  const yb = CORRIDOR[row(to)];
  const pts: Pt[] = [a, { x: a.x, y: ya }];
  if (ya !== yb) pts.push({ x: AISLE_X, y: ya }, { x: AISLE_X, y: yb });
  pts.push({ x: v.x, y: yb }, v);
  return pts;
}

export function pathLength(pts: Pt[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return l;
}

export function pointAlong(pts: Pt[], dist: number): { x: number; y: number; dx: number; dy: number } {
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (dist <= seg || i === pts.length - 1) {
      const t = seg === 0 ? 1 : Math.min(1, dist / seg);
      return {
        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t,
        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t,
        dx: pts[i].x - pts[i - 1].x,
        dy: pts[i].y - pts[i - 1].y,
      };
    }
    dist -= seg;
  }
  const last = pts[pts.length - 1];
  return { ...last, dx: 0, dy: 0 };
}

export interface WalkPose {
  x: number;
  y: number;
  moving: boolean;
  facingUp: boolean;
}

/** Deterministic walk position for a handoff at time `now` (works in replay). */
export function walkPose(from: AgentId, to: AgentId, startTs: number, now: number): WalkPose | null {
  const pts = route(from, to);
  const len = pathLength(pts);
  const tWalk = (len / WALK_SPEED) * 1000;
  const dt = now - startTs;
  if (dt < 0 || dt > tWalk * 2 + LINGER_MS) return null;
  if (dt < tWalk) {
    const p = pointAlong(pts, (dt / 1000) * WALK_SPEED);
    return { x: p.x, y: p.y, moving: true, facingUp: p.dy < 0 };
  }
  if (dt < tWalk + LINGER_MS) {
    const v = pts[pts.length - 1];
    return { x: v.x, y: v.y, moving: false, facingUp: true };
  }
  const p = pointAlong([...pts].reverse(), ((dt - tWalk - LINGER_MS) / 1000) * WALK_SPEED);
  return { x: p.x, y: p.y, moving: true, facingUp: p.dy < 0 };
}
