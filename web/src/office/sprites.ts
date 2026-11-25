import type { AgentDef } from "@shared/agents";

// Tiny pixel sprites defined as strings. Letters map to colors:
// H hair, S skin, E eyes, M mouth, T shirt, P pants, B shoes, . transparent.

type Look = AgentDef["look"];
export type Sprite = string[];

const FRONT: Sprite = [
  "....HHHH....",
  "..HHHHHHHH..",
  "..HSSSSSSH..",
  "..SSSSSSSS..",
  "..SESSSSES..",
  "..SSSSSSSS..",
  "...SSMMSS...",
  "....SSSS....",
  "..TTTTTTTT..",
  ".TTTTTTTTTT.",
  ".STTTTTTTTS.",
  ".STTTTTTTTS.",
  "..TTTTTTTT..",
  "..PPPPPPPP..",
  "..PPP..PPP..",
  "..PPP..PPP..",
  "..BBB..BBB..",
];

const BACK_SEATED: Sprite = [
  "....HHHH....",
  "..HHHHHHHH..",
  "..HHHHHHHH..",
  "..HHHHHHHH..",
  "..SHHHHHHS..",
  "...HHHHHH...",
  "....SSSS....",
  "..TTTTTTTT..",
  ".TTTTTTTTTT.",
  ".TTTTTTTTTT.",
  ".TTTTTTTTTT.",
  "..TTTTTTTT..",
  "..TTTTTTTT..",
  "..PPPPPPPP..",
];

const LEGS = {
  still: ["..PPP..PPP..", "..PPP..PPP..", "..BBB..BBB.."],
  a: ["..PPP..PPP..", "..BBB..PPP..", ".......BBB.."],
  b: ["..PPP..PPP..", "..PPP..BBB..", "..BBB......."],
};

function withHair(base: Sprite, style: Look["hairStyle"], view: "front" | "back"): Sprite {
  const s = [...base];
  const set = (row: number, col: number, ch: string) => {
    if (row >= 0 && row < s.length) s[row] = s[row].slice(0, col) + ch + s[row].slice(col + 1);
  };
  switch (style) {
    case "spiky":
      s[0] = "..H.HH.HH...";
      break;
    case "bald":
      for (let r = 0; r < (view === "front" ? 3 : 6); r++) s[r] = s[r].replace(/H/g, "S");
      break;
    case "long":
      if (view === "front") {
        for (let r = 2; r <= 9; r++) {
          set(r, 1, "H");
          set(r, 10, "H");
        }
      } else {
        for (let r = 4; r <= 9; r++) for (let c = 2; c <= 9; c++) set(r, c, "H");
      }
      break;
    case "bun":
      s.unshift(".....HH.....");
      break;
    case "short":
      break;
  }
  return s;
}

export interface CharacterSprites {
  front: [Sprite, Sprite, Sprite]; // still, walk a, walk b
  back: [Sprite, Sprite, Sprite];
  seated: Sprite;
  colors: Record<string, string>;
}

export function buildSprites(look: Look): CharacterSprites {
  const front = withHair(FRONT, look.hairStyle, "front");
  const seated = withHair(BACK_SEATED, look.hairStyle, "back");
  const upper = front.slice(0, front.length - 3);
  const backUpper = seated.slice(0, seated.length - 1);
  return {
    front: [[...upper, ...LEGS.still], [...upper, ...LEGS.a], [...upper, ...LEGS.b]],
    back: [[...backUpper, ...LEGS.still], [...backUpper, ...LEGS.a], [...backUpper, ...LEGS.b]],
    seated,
    colors: { H: look.hair, S: look.skin, E: "#1f2937", M: shade(look.skin, -0.25), T: look.shirt, P: look.pants, B: "#1f2937" },
  };
}

export function drawSprite(ctx: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, colors: Record<string, string>) {
  for (let r = 0; r < sprite.length; r++) {
    const row = sprite[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === ".") continue;
      ctx.fillStyle = colors[ch] ?? "#ff00ff";
      ctx.fillRect(x + c, y + r, 1, 1);
    }
  }
}

export const ICONS: Record<string, Sprite> = {
  wait: ["YYYYY", ".YWY.", "..Y..", ".YWY.", "YYYYY"],
  blocked: ["RRRRR", "RRWRR", "RRWRR", "RRRRR", "RRWRR", "RRRRR"],
  done: ["....G", "...GG", "G.GG.", "GGG..", ".G..."],
  paused: ["CC.CC", "CC.CC", "CC.CC", "CC.CC", "CC.CC"],
};
export const ICON_COLORS = { Y: "#fbbf24", W: "#ffffff", R: "#ef4444", G: "#22c55e", C: "#60a5fa" };

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(Math.max(0, Math.min(255, amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return "#" + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
}
