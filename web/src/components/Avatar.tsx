import { memo, useEffect, useRef } from "react";
import { AGENTS } from "@shared/agents";
import type { AgentId } from "@shared/types";
import { usePortrait } from "../office/portraits";
import { buildSprites, drawSprite } from "../office/sprites";

/**
 * An agent's face. Uses the 3D character's headshot when the 3D office has
 * rendered one, otherwise a pixel portrait drawn from the 2D office sprite.
 */
export const Avatar = memo(function Avatar({ id, size = 28 }: { id: AgentId | "user" | "system"; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const portrait = usePortrait(id);
  useEffect(() => {
    const c = ref.current;
    if (!c || !(id in AGENTS)) return;
    const ctx = c.getContext("2d")!;
    const sp = buildSprites(AGENTS[id as AgentId].look);
    const frame = sp.front[0];
    const extra = frame.length - 17; // bun adds a row on top
    ctx.clearRect(0, 0, 14, 14);
    drawSprite(ctx, frame.slice(0, 12 + extra), 1, 2 - extra, sp.colors);
  }, [id, portrait]);
  if (!(id in AGENTS)) {
    return (
      <span className={`avatar avatar-${id}`} style={{ width: size, height: size }} aria-hidden>
        {id === "user" ? "You" : "i"}
      </span>
    );
  }
  const color = AGENTS[id as AgentId].color;
  if (portrait) {
    // a small dark photo tile, lit in the agent's colour
    return <img src={portrait} alt="" className="avatar avatar-3d" style={{ width: size, height: size, background: `radial-gradient(circle at 50% 30%, ${color}88, #24221d 78%)` }} />;
  }
  return <canvas ref={ref} width={14} height={14} className="avatar" style={{ width: size, height: size, background: color + "33" }} aria-hidden />;
});
