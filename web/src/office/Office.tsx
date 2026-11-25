import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AGENTS } from "@shared/agents";
import { AGENT_IDS, type AgentId } from "@shared/types";
import type { UiState } from "../state/reducer";
import { clip, pickBubbles } from "./bubbles";
import { OfficeBar } from "./OfficeBar";
import { DESKS, DESK_W, H, home, W, walkPose, type WalkPose } from "./layout";
import { buildSprites, drawSprite, ICON_COLORS, ICONS, shade, type CharacterSprites } from "./sprites";

const WORKERS = ["design", "code", "visual", "security", "qa", "docs"] as const;

export interface OfficeProps {
  state: UiState;
  now: () => number;
  /** Playback speed; speech bubbles stay readable during fast replays. */
  speed?: number;
  reducedMotion: boolean;
  onSelectAgent: (id: AgentId) => void;
  /** Buttons shown in the corner of the office (view switcher). */
  children?: ReactNode;
}

export function Office({ state, now, speed = 1, reducedMotion, onSelectAgent, children }: OfficeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const anchors = useRef<Partial<Record<AgentId, HTMLDivElement | null>>>({});
  const stateRef = useRef(state);
  stateRef.current = state;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const nowRef = useRef(now);
  nowRef.current = now;
  const sprites = useMemo(() => Object.fromEntries(AGENT_IDS.map((id) => [id, buildSprites(AGENTS[id].look)])) as Record<AgentId, CharacterSprites>, []);

  // Re-render overlays periodically so speech bubbles expire.
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 400);
    return () => clearInterval(t);
  }, []);

  // Expose the logical-pixel scale to CSS for overlay sizing.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => el.style.setProperty("--s", `${el.clientWidth / W}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    const bg = makeBackground();
    let raf = 0;
    let last = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      // Reduced motion: redraw rarely and freeze idle animations.
      if (reducedRef.current && t - last < 500) return;
      last = t;
      const anim = reducedRef.current ? 0 : t;
      const poses = drawScene(ctx, bg, stateRef.current, sprites, nowRef.current(), anim, reducedRef.current);
      for (const id of AGENT_IDS) {
        const el = anchors.current[id];
        if (!el) continue;
        const p = poses[id];
        el.style.left = `${(p.x / W) * 100}%`;
        el.style.top = `${(p.y / H) * 100}%`;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [sprites]);

  const { bubbles, order } = pickBubbles(state.messages, now(), speed);
  const paused = state.run?.status === "paused";

  return (
    <div className="office office2d">
      <OfficeBar run={state.run}>{children}</OfficeBar>
      <div className="office-stage" ref={wrapRef}>
        <canvas ref={canvasRef} width={W} height={H} className="office-canvas" role="img" aria-label="Pixel-art office showing the agents at their desks" />
        <div className="whiteboard-label" style={{ left: `${(236 / W) * 100}%`, top: `${(13 / H) * 100}%` }}>
          <span>Now</span>
          <strong>{state.run?.phase ?? "Waiting for a goal"}</strong>
        </div>
        {AGENT_IDS.map((id) => {
          const a = AGENTS[id];
          const ag = state.agents[id];
          const b = bubbles[id];
          return (
            <div key={id} className="agent-anchor" ref={(el) => void (anchors.current[id] = el)} style={{ zIndex: b ? 3 + order.indexOf(b.seq) : 1 }}>
              {b && (
                <div className="bubble" style={{ borderColor: a.color }}>
                  <span className="bubble-to">to {b.to}</span>
                  {clip(b.text)}
                </div>
              )}
              <button
                type="button"
                className={`nametag ${b ? "speaking" : ""}`}
                style={{ ["--c" as string]: a.color }}
                onClick={() => onSelectAgent(id)}
                title={`${a.name}, ${a.role}: ${ag.status}${ag.detail ? ` (${ag.detail})` : ""}. Click to message.`}
              >
                <i className={`dot st-${ag.status}`} />
                {a.name}
              </button>
            </div>
          );
        })}
        {paused && (
          <div className="office-paused">
            <span>
              Paused
              {state.run?.pauseReason === "budget" ? ": budget reached" : state.run?.pauseReason === "error" ? ": error" : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- drawing

type Ctx = CanvasRenderingContext2D;
const rect = (ctx: Ctx, x: number, y: number, w: number, h: number, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
};

function makeBackground(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  // floor
  for (let y = 40; y < H; y += 10)
    for (let x = 0; x < W; x += 10) rect(ctx, x, y, 10, 10, (x + y) % 20 === 0 ? "#262a3b" : "#23273a");
  // wall + baseboard
  rect(ctx, 0, 0, W, 40, "#1b1f2e");
  rect(ctx, 0, 0, W, 2, "#2a3047");
  rect(ctx, 0, 37, W, 3, "#12141f");
  // window
  rect(ctx, 12, 6, 54, 26, "#3a4058");
  for (let y = 0; y < 22; y++) rect(ctx, 14, 8 + y, 50, 1, shade("#3b82f6", y / 30));
  rect(ctx, 38, 8, 2, 22, "#3a4058");
  rect(ctx, 14, 18, 50, 2, "#3a4058");
  rect(ctx, 20, 11, 8, 2, "#e0f2fe");
  rect(ctx, 22, 10, 4, 1, "#e0f2fe");
  rect(ctx, 46, 23, 10, 2, "#e0f2fe");
  // poster with team colors
  rect(ctx, 84, 8, 22, 26, "#0f172a");
  ["#c084fc", "#60a5fa", "#f87171", "#f472b6", "#fb923c", "#4ade80"].forEach((col, i) => rect(ctx, 87, 10 + i * 4, 16, 3, col));
  // shelf
  rect(ctx, 122, 22, 40, 2, "#6b4428");
  ["#f59e0b", "#60a5fa", "#a78bfa", "#34d399", "#f87171"].forEach((col, i) => rect(ctx, 125 + i * 6, 13 + (i % 2), 4, 9 - (i % 2), col));
  // whiteboard
  rect(ctx, 196, 4, 82, 30, "#9ca3af");
  rect(ctx, 198, 6, 78, 26, "#f1f5f9");
  rect(ctx, 210, 33, 58, 2, "#6b7280");
  // clock
  rect(ctx, 292, 9, 14, 14, "#e5e7eb");
  rect(ctx, 293, 10, 12, 12, "#f9fafb");
  rect(ctx, 298, 12, 1, 5, "#111827");
  rect(ctx, 299, 16, 3, 1, "#111827");
  // coffee corner
  rect(ctx, 282, 44, 36, 4, "#6b7280");
  rect(ctx, 282, 48, 36, 18, "#4b5563");
  rect(ctx, 290, 34, 14, 12, "#111827");
  rect(ctx, 292, 36, 3, 2, "#ef4444");
  rect(ctx, 306, 40, 4, 4, "#f9fafb");
  // rug + sofa (lounge)
  rect(ctx, 260, 112, 58, 62, "#3b2f52");
  rect(ctx, 263, 115, 52, 56, "#46385f");
  rect(ctx, 268, 150, 44, 8, "#6d4c8a");
  rect(ctx, 268, 158, 44, 10, "#7c5a9c");
  rect(ctx, 264, 152, 6, 16, "#5b3d78");
  rect(ctx, 310, 152, 6, 16, "#5b3d78");
  rect(ctx, 276, 126, 26, 10, "#8b5e3c");
  rect(ctx, 286, 124, 4, 3, "#f9fafb");
  // plants
  const plant = (x: number, y: number) => {
    rect(ctx, x, y + 10, 10, 8, "#b45309");
    rect(ctx, x + 1, y + 9, 8, 2, "#92400e");
    rect(ctx, x + 2, y, 6, 10, "#15803d");
    rect(ctx, x, y + 3, 4, 5, "#16a34a");
    rect(ctx, x + 6, y + 2, 4, 6, "#22c55e");
  };
  plant(4, 150);
  plant(304, 90);
  plant(182, 44);
  // desks
  const mugs = ["#f472b6", "#fbbf24", "#e5e7eb", "#60a5fa", "#a78bfa", "#34d399"];
  WORKERS.forEach((id, i) => {
    const { x, y } = DESKS[id];
    rect(ctx, x + 2, y + 16, 2, 6, "#3f2a18");
    rect(ctx, x + DESK_W - 4, y + 16, 2, 6, "#3f2a18");
    rect(ctx, x, y, DESK_W, 9, "#8b5e3c");
    rect(ctx, x, y, DESK_W, 1, "#a87648");
    rect(ctx, x, y + 9, DESK_W, 7, "#6b4428");
    // monitor bezel + stand (screen drawn per frame)
    rect(ctx, x + 14, y - 12, 18, 13, "#111827");
    rect(ctx, x + 21, y + 1, 4, 2, "#374151");
    // keyboard + mug + papers
    rect(ctx, x + 15, y + 4, 16, 3, "#374151");
    rect(ctx, x + 38, y + 1, 4, 5, mugs[i]);
    rect(ctx, x + 4, y + 2, 8, 5, "#e5e7eb");
    rect(ctx, x + 5, y + 3, 6, 1, "#9ca3af");
  });
  return c;
}

const STATUS_SCREEN: Record<string, string> = { blocked: "#7f1d1d", done: "#14532d", waiting: "#78350f" };

function drawScene(ctx: Ctx, bg: HTMLCanvasElement, s: UiState, sprites: Record<AgentId, CharacterSprites>, now: number, anim: number, reduced: boolean): Record<AgentId, { x: number; y: number }> {
  ctx.drawImage(bg, 0, 0);
  const poses = {} as Record<AgentId, { x: number; y: number }>;

  // Who is walking right now (handoff animation)?
  const walking: Partial<Record<AgentId, WalkPose>> = {};
  if (!reduced) {
    for (const id of AGENT_IDS) {
      const h = s.handoffs[id];
      // A paused agent stays at their desk.
      if (!h || s.agents[id].paused || s.run?.status === "paused") continue;
      const p = walkPose(id, h.to, h.ts, now);
      if (p) walking[id] = p;
    }
  }

  // Monitors
  for (const id of WORKERS) {
    const { x, y } = DESKS[id];
    const a = s.agents[id];
    const col = AGENTS[id].color;
    const sx = x + 15;
    const sy = y - 11;
    const busy = (a.status === "working" || a.status === "thinking" || a.status === "talking") && !a.paused && !walking[id];
    rect(ctx, sx, sy, 16, 11, STATUS_SCREEN[a.status] ?? (busy ? "#0b1220" : "#0f172a"));
    if (busy) {
      const scroll = Math.floor(anim / 220);
      for (let i = 0; i < 4; i++) {
        const w = 3 + ((i * 7 + scroll * 5 + id.length) % 10);
        rect(ctx, sx + 2 + ((i + scroll) % 2) * 2, sy + 2 + i * 2, w, 1, i % 2 ? col : shade(col, 0.4));
      }
    } else if (a.status === "done") {
      drawSprite(ctx, ICONS.done, sx + 5, sy + 3, ICON_COLORS);
    } else if (a.status === "idle") {
      rect(ctx, sx + 7, sy + 4, 2, 2, shade(col, -0.4));
    }
  }

  // Characters, back to front
  const draws: Array<{ y: number; fn: () => void }> = [];
  for (const id of AGENT_IDS) {
    const sp = sprites[id];
    const a = s.agents[id];
    const w = walking[id];
    if (w) {
      const frames = w.facingUp ? sp.back : sp.front;
      const frame = w.moving ? frames[1 + (Math.floor(anim / 160) % 2)] : frames[0];
      const top = Math.round(w.y) - frame.length;
      poses[id] = { x: w.x, y: top };
      draws.push({ y: w.y, fn: () => drawSprite(ctx, frame, Math.round(w.x) - 6, top, sp.colors) });
      if (id !== "lead") draws.push({ y: DESKS[id].y + 22, fn: () => drawChair(ctx, id) });
      continue;
    }
    if (id === "lead") {
      const hm = home("lead");
      const bob = !reduced && Math.floor(anim / 900) % 2 ? 1 : 0;
      const top = hm.y - sp.front[0].length + bob;
      poses.lead = { x: hm.x, y: top };
      draws.push({
        y: hm.y,
        fn: () => {
          drawSprite(ctx, sp.front[0], hm.x - 6, top, sp.colors);
          rect(ctx, hm.x + 5, top + 10, 4, 5, "#e5e7eb"); // clipboard
          drawStatusIcon(ctx, a.status, a.paused, hm.x, top, anim);
        },
      });
      continue;
    }
    const { x, y } = DESKS[id];
    const cx = x + DESK_W / 2;
    const active = a.status === "working" || a.status === "thinking" || a.status === "talking";
    const bob = !reduced && !a.paused && (active ? Math.floor(anim / 180) % 2 : Math.floor(anim / 1100) % 2) ? 1 : 0;
    const top = y + 19 - sp.seated.length + bob;
    poses[id] = { x: cx, y: top };
    draws.push({
      y: y + 20,
      fn: () => {
        drawSprite(ctx, sp.seated, cx - 6, top, sp.colors);
        if (a.status === "working" && !a.paused && !reduced) {
          // elbows moving while typing
          const up = Math.floor(anim / 140) % 2;
          rect(ctx, cx - 7, top + 8 + up, 1, 2, sp.colors.T);
          rect(ctx, cx + 6, top + 9 - up, 1, 2, sp.colors.T);
        }
        drawChair(ctx, id);
        drawStatusIcon(ctx, a.status, a.paused, cx, top, anim);
      },
    });
  }
  draws.sort((p, q) => p.y - q.y).forEach((d) => d.fn());
  return poses;
}

function drawChair(ctx: Ctx, id: Exclude<AgentId, "lead">) {
  const { x, y } = DESKS[id];
  const cx = x + DESK_W / 2;
  rect(ctx, cx - 5, y + 14, 10, 6, "#374151");
  rect(ctx, cx - 5, y + 14, 10, 1, "#4b5563");
  rect(ctx, cx - 1, y + 20, 2, 2, "#1f2937");
  rect(ctx, cx - 4, y + 22, 8, 1, "#1f2937");
}

function drawStatusIcon(ctx: Ctx, status: string, paused: boolean, cx: number, top: number, anim: number) {
  const ix = cx - 2;
  const iy = top - 8;
  if (paused) return drawSprite(ctx, ICONS.paused, ix, iy, ICON_COLORS);
  switch (status) {
    case "thinking": {
      const n = 1 + (Math.floor(anim / 350) % 3);
      for (let i = 0; i < n; i++) rect(ctx, cx - 3 + i * 3, top - 4, 2, 2, "#e5e7eb");
      break;
    }
    case "waiting":
      drawSprite(ctx, ICONS.wait, ix, iy, ICON_COLORS);
      break;
    case "blocked":
      drawSprite(ctx, ICONS.blocked, ix, iy - 1, ICON_COLORS);
      break;
    case "done":
      drawSprite(ctx, ICONS.done, ix, iy, ICON_COLORS);
      break;
  }
}
