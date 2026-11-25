import type { AgentId } from "@shared/types";

// World units: x to the right, z toward the camera, y up (1 unit is about
// 60 cm). The office is the top floor of a glass tower, shown as an
// architect's cut-away: the glass facade along the back (z = z0) is full
// height, the other three edges are cut at sill height so you can see in.
// Agents sit *behind* their desks facing the camera, so faces are visible.

export const FLOOR = { x0: -25, x1: 18, z0: -7.5, z1: 11, wallH: 6.4 };
export const DESK = { w: 3.0, d: 1.5, h: 1.25 };
export const SEAT_BACK = 1.2; // seat is this far behind the desk centre
export const CHAIR_TOP = 0.66; // height of the chair cushion's top

export const WORKERS3 = ["design", "code", "security", "qa", "docs", "visual"] as const;
export type Worker3 = (typeof WORKERS3)[number];

// Two staggered rows, so the front row doesn't hide the back row's faces.
export const DESKS3: Record<Worker3, { x: number; z: number }> = {
  design: { x: -9, z: -3.6 },
  code: { x: -3.2, z: -3.6 },
  security: { x: 2.6, z: -3.6 },
  qa: { x: -6.1, z: 1.8 },
  docs: { x: -0.3, z: 1.8 },
  visual: { x: 5.5, z: 1.8 },
};

export const LEAD_HOME = { x: 6.0, z: -5.4 };
export const LEAD_HEADING = 0.3; // turned slightly toward the camera and the big screen
const CORRIDOR_Z = -1.35; // clear lane between the back row desks and front row chairs
const WALK_SPEED = 3.2; // units per second
const LINGER_MS = 1600;

export interface P {
  x: number;
  z: number;
}

export function seat(id: AgentId): P {
  if (id === "lead") return LEAD_HOME;
  const d = DESKS3[id];
  return { x: d.x, z: d.z - SEAT_BACK };
}

/** Where an agent steps out from behind their desk (and where visitors stand). */
function exitPoint(id: AgentId): P {
  if (id === "lead") return LEAD_HOME;
  const d = DESKS3[id];
  return { x: d.x + DESK.w / 2 + 0.8, z: d.z - SEAT_BACK };
}

function visitPoint(id: AgentId): P {
  if (id === "lead") return { x: LEAD_HOME.x - 1.3, z: LEAD_HOME.z + 0.9 };
  return exitPoint(id);
}

/** seat -> out from behind the desk -> corridor -> along it -> next to the teammate. */
export function route3(from: AgentId, to: AgentId): P[] {
  const a = seat(from);
  const e = exitPoint(from);
  const v = visitPoint(to);
  const pts: P[] = [a, e, { x: e.x, z: CORRIDOR_Z }, { x: v.x, z: CORRIDOR_Z }, v];
  return pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > 0.01);
}

function length(pts: P[]) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  return l;
}

function along(pts: P[], dist: number): { x: number; z: number; heading: number } {
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    const dz = pts[i].z - pts[i - 1].z;
    const seg = Math.hypot(dx, dz);
    if (dist <= seg || i === pts.length - 1) {
      const t = seg === 0 ? 1 : Math.min(1, dist / seg);
      return { x: pts[i - 1].x + dx * t, z: pts[i - 1].z + dz * t, heading: Math.atan2(dx, dz) };
    }
    dist -= seg;
  }
  const last = pts[pts.length - 1];
  return { ...last, heading: 0 };
}

export interface Walk3 {
  x: number;
  z: number;
  moving: boolean;
  /** Direction the body faces (0 = toward the camera). */
  heading: number;
  /** True while standing next to the teammate. */
  visiting: boolean;
}

/** Deterministic walk position for a handoff at time `now` (so replays match). */
export function walk3(from: AgentId, to: AgentId, startTs: number, now: number): Walk3 | null {
  const pts = route3(from, to);
  const tWalk = (length(pts) / WALK_SPEED) * 1000;
  const dt = now - startTs;
  if (dt < 0 || dt > tWalk * 2 + LINGER_MS) return null;
  if (dt < tWalk) {
    const p = along(pts, (dt / 1000) * WALK_SPEED);
    return { x: p.x, z: p.z, heading: p.heading, moving: true, visiting: false };
  }
  if (dt < tWalk + LINGER_MS) {
    const v = pts[pts.length - 1];
    const s = seat(to);
    return { x: v.x, z: v.z, heading: Math.atan2(s.x - v.x, s.z - v.z), moving: false, visiting: true };
  }
  const p = along([...pts].reverse(), ((dt - tWalk - LINGER_MS) / 1000) * WALK_SPEED);
  return { x: p.x, z: p.z, heading: p.heading, moving: true, visiting: false };
}
