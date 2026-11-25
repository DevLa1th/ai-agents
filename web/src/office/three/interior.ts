import * as THREE from "three";
import { CORE, glassMaterial, ROOF_H } from "./building";
import { FLOOR } from "./layout3d";
import { basic, box, canvas, canvasTexture, cyl, glowMaterial, noReflect, place, rbox, rod, seeded, std, surface } from "./materials";
import { keep } from "./merge";
import type { LightPools } from "./pools";
import { glowTexture } from "./screens";
import { carpetTexture, fridgeTexture, keyboardTexture, liftIndicatorTexture, logoTexture, pingPongTexture, raisedFloorTexture, slideTexture, stoneTexture, woodTexture } from "./textures";

// The rooms and furniture around the team's desks: reception with the lifts,
// a glass server room, a meeting room, a reading nook, a coffee bar, the
// media wall with the big screen, and the lounge with the memory core.

const { wallH: WH } = FLOOR;
export const DISPLAY = { center: new THREE.Vector3(10.4, 3.3, -6.82), width: 7.2, height: 4.05 };
export const CORE_POS = new THREE.Vector3(10.4, 2.15, 3.7);

/** Textured materials shared by the interior and the desks (made per scene). */
export interface Surfaces {
  oak: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  slats: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  basalt: THREE.MeshStandardMaterial;
  keys: THREE.MeshStandardMaterial;
}

export function makeSurfaces(): Surfaces {
  const slatTex = woodTexture("#7a5236", "#352215", 9);
  slatTex.center.set(0.5, 0.5);
  slatTex.rotation = Math.PI / 2; // grain runs up the slats
  return {
    oak: surface(woodTexture("#c09468", "#7a5232", 4), { rough: 0.5 }),
    walnut: surface(woodTexture("#6e4a33", "#2e1c12", 8), { rough: 0.45 }),
    slats: surface(slatTex, { rough: 0.6 }),
    marble: surface(stoneTexture("#ece9e4", "#9a9aa2", 13), { rough: 0.22 }),
    basalt: surface(stoneTexture("#2e3137", "#5d616b", 19, 2, 1.4, 0.45), { rough: 0.4 }),
    keys: surface(keyboardTexture(), { rough: 0.7 }),
  };
}

const steel = () => std("#b9c0ca", { rough: 0.3, metal: 0.9 });
const blackMetal = () => std("#1b1d23", { rough: 0.45, metal: 0.6 });

// ---------------------------------------------------------------- reception

export function addReception(root: THREE.Group, dynamic: THREE.Group, s: Surfaces, pools: LightPools) {
  const { x0, x1, z0, z1 } = CORE;
  const h = WH + ROOF_H;
  const cx = (x0 + x1) / 2;
  box(root, x1 - x0, h, z1 - z0, std("#25272d", { rough: 0.85 }), cx, h / 2, (z0 + z1) / 2);
  box(root, x1 - x0 + 0.02, 0.04, z1 - z0 + 0.02, std("#121419", { rough: 0.9 }), cx, h + 0.02, (z0 + z1) / 2, false);
  // dark stone cladding on the lobby face
  const clad = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, WH), s.basalt);
  place(root, clad, cx, WH / 2, z1 + 0.004, false);

  // two lifts
  const frame = steel();
  const doors = std("#9aa2ad", { rough: 0.32, metal: 0.92 });
  const indicator = glowMaterial(liftIndicatorTexture(), 1.5);
  const lifts = [-23.4, -21.0];
  for (const ex of lifts) {
    box(root, 2.04, 3.66, 0.04, std("#0c0d10", { rough: 0.8 }), ex, 1.83, z1 + 0.01, false);
    for (const side of [-1, 1]) {
      box(root, 0.97, 3.64, 0.05, doors, ex + side * 0.495, 1.82, z1 + 0.035, false);
      box(root, 0.15, 3.86, 0.14, frame, ex + side * 1.08, 1.93, z1 + 0.07);
    }
    box(root, 2.3, 0.18, 0.14, frame, ex, 3.77, z1 + 0.07);
    const ind = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23), indicator);
    ind.position.set(ex, 4.18, z1 + 0.012);
    dynamic.add(ind);
    pools.add(ex, 0.012, z1 + 1.2, 1.5, "#ffe2b8", 0.22);
  }
  const mid = (lifts[0] + lifts[1]) / 2;
  box(root, 0.2, 0.5, 0.03, frame, mid, 1.95, z1 + 0.02, false);
  for (const y of [2.06, 1.84]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), basic("#ffd29a", 2.2));
    b.rotation.x = Math.PI / 2;
    b.position.set(mid, y, z1 + 0.04);
    dynamic.add(b);
  }
  // stone inlay in front of the lifts
  const inlay = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 2.6), s.basalt);
  inlay.rotation.x = -Math.PI / 2;
  place(root, noReflect(inlay), mid, 0.009, z1 + 1.3, false);

  // backlit logo above the reception desk
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.09), glowMaterial(logoTexture(), 1.35, true));
  logo.position.set(-18.0, 3.95, z1 + 0.01);
  dynamic.add(logo);
  pools.add(-18.0, 3.6, z1 + 0.012, 2.8, "#cfe0ff", 0.18, "front", 0.7);

  // the reception desk: walnut, marble top, a glowing kick
  const dz = -1.3;
  rbox(root, 3.8, 1.04, 1.0, 0.05, s.walnut, -18.0, 0.7, dz);
  rbox(root, 4.0, 0.08, 1.16, 0.03, s.marble, -18.0, 1.26, dz);
  box(root, 3.5, 0.18, 0.8, blackMetal(), -18.0, 0.09, dz, false);
  place(dynamic, new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.03, 0.03), basic("#ffd9a8", 2)), -18.0, 0.15, dz + 0.5);
  pools.add(-18.0, 0.012, dz + 0.75, 1.9, "#ffd9a8", 0.22, "up", 0.3);
  rbox(root, 0.95, 0.6, 0.05, 0.02, steel(), -17.6, 1.66, dz - 0.25).rotation.y = Math.PI; // screen, seen from behind
  cyl(root, 0.04, 0.06, 0.3, steel(), -17.6, 1.4, dz - 0.25, 10);
  flowers(root, -16.6, 1.3, dz + 0.1);
  pools.add(-18.0, 0.012, dz + 0.4, 3.4, "#ffd9a8", 0.2);
  const warm = new THREE.PointLight("#ffd2a1", 7, 11, 1.6);
  warm.position.set(-18.4, 4.9, -0.4);
  dynamic.add(warm);

  // waiting chairs facing the room
  const leather = std("#8a4d2c", { rough: 0.55 });
  armchair(root, -23.9, 1.4, 0.15, leather, blackMetal());
  armchair(root, -21.5, 1.4, -0.15, leather, blackMetal());
  cyl(root, 0.42, 0.42, 0.05, s.marble, -22.7, 0.62, 1.7, 32);
  cyl(root, 0.05, 0.05, 0.6, blackMetal(), -22.7, 0.3, 1.7, 8);
  cyl(root, 0.3, 0.32, 0.03, blackMetal(), -22.7, 0.02, 1.7, 24);
  plant(root, -24.3, -2.7, 1.1, "snake");
}

/** A small vase of white tulips. */
function flowers(root: THREE.Group, x: number, y: number, z: number) {
  cyl(root, 0.1, 0.08, 0.32, std("#d8e6ee", { rough: 0.1, metal: 0.1, opacity: 0.55 }), x, y + 0.16, z, 16);
  const stem = std("#3f7d3a", { rough: 0.7 });
  const petal = std("#fbf7f0", { rough: 0.6 });
  const rnd = seeded(5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tip = new THREE.Vector3(x + Math.cos(a) * 0.16, y + 0.62 + rnd() * 0.12, z + Math.sin(a) * 0.16);
    rod(root, new THREE.Vector3(x, y + 0.2, z), tip, 0.012, stem, false, 5);
    const b = place(root, new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), petal), tip.x, tip.y + 0.04, tip.z, false);
    b.scale.y = 1.4;
  }
}

// ---------------------------------------------------------------- server room

export function addServerRoom(root: THREE.Group, dynamic: THREE.Group, pools: LightPools) {
  const x0 = CORE.x1;
  const x1 = -11;
  const zf = -5.5;
  const z0 = FLOOR.z0;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, zf - z0), surface(raisedFloorTexture(x1 - x0, zf - z0), { rough: 0.55, metal: 0.3 }));
  floor.rotation.x = -Math.PI / 2;
  place(root, noReflect(floor), (x0 + x1) / 2, 0.02, (z0 + zf) / 2, false);

  const c = canvas(64, 256);
  const ctx = c.getContext("2d")!;
  const tex = canvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  const mat = glowMaterial(tex, 2.4);
  const body = std("#14161c", { rough: 0.35, metal: 0.6 });
  for (const x of [-14.85, -13.5, -12.15]) {
    rbox(root, 1.25, 3.7, 1.05, 0.04, body, x, 1.87, -6.68);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.3), mat);
    front.position.set(x, 1.87, -6.145);
    dynamic.add(front);
  }
  // cable tray over the racks
  box(root, 4.4, 0.08, 0.5, std("#c9a43b", { rough: 0.5, metal: 0.6 }), -13.5, 4.4, -6.68);
  for (const x of [-14.85, -13.5, -12.15]) box(root, 0.08, 0.66, 0.08, std("#111317", { rough: 0.8 }), x, 4.04, -6.75, false);
  pools.add(-13.5, 0.03, -5.9, 2.4, "#9cc8ff", 0.3);

  glassWall(root, x0, zf, x1, zf, 2);
  glassWall(root, x1, zf, x1, z0 + 0.15, 1, true);

  const rnd = seeded(9);
  return {
    draw(activity: number, k: number) {
      ctx.fillStyle = "#04050a";
      ctx.fillRect(0, 0, 64, 256);
      for (let row = 0; row < 32; row++) {
        ctx.fillStyle = "#11152a";
        ctx.fillRect(2, row * 8 + 1, 60, 6);
        for (let col = 0; col < 6; col++) {
          const r = (Math.sin(row * 12.9898 + col * 78.233 + k * (0.3 + (row % 3) * 0.2)) * 43758.5453) % 1;
          if (Math.abs(r) >= 0.18 + activity * 0.12) continue;
          ctx.fillStyle = col < 4 ? (rnd() < 0.9 ? "#34d399" : "#fbbf24") : "#22d3ee";
          ctx.fillRect(6 + col * 9, row * 8 + 3, 5, 2);
        }
      }
      tex.needsUpdate = true;
    },
  };
}

/**
 * A full-height glass partition from (x0,z0) to (x1,z1) with `bays` panes,
 * aluminium frames and a frosted band at eye level (so nobody walks into it).
 * With `door`, the last pane gets a handle.
 */
function glassWall(root: THREE.Group, x0: number, z0: number, x1: number, z1: number, bays: number, door = false) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.Group();
  g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  root.add(g);
  const alu = std("#3a3f4a", { rough: 0.35, metal: 0.75 });
  box(g, len, 0.08, 0.1, alu, 0, 0.04, 0, false);
  box(g, len, 0.1, 0.1, alu, 0, WH - 0.05, 0, false);
  for (let i = 0; i <= bays; i++) box(g, 0.07, WH, 0.1, alu, -len / 2 + (i * len) / bays, WH / 2, 0, false);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, WH - 0.18), glassMaterial(0.12));
  pane.position.y = WH / 2;
  g.add(pane);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.32), std("#e8eef8", { rough: 0.9, opacity: 0.38 }));
  band.position.set(0, 2.35, 0.006);
  g.add(band);
  if (door) {
    const hx = len / 2 - 0.35;
    for (const side of [-1, 1]) rod(g, new THREE.Vector3(hx, 1.35, side * 0.08), new THREE.Vector3(hx, 2.65, side * 0.08), 0.025, steel(), false);
  }
}

// ---------------------------------------------------------------- meeting room

export function addMeetingRoom(root: THREE.Group, dynamic: THREE.Group, s: Surfaces, pools: LightPools) {
  const x0 = FLOOR.x0;
  const x1 = -15.2;
  const z0 = 3.6;
  const z1 = FLOOR.z1;
  glassWall(root, x0, z0, x1, z0, 4);
  glassWall(root, x1, z1, x1, z0, 3, true);
  cyl(root, 0.36, 0.36, WH, std("#8b8e95", { rough: 0.85 }), x1, WH / 2, z0, 28);

  // carpet inside
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.2, z1 - z0 - 0.2), surface(carpetTexture("#3a3530", 2.5, x1 - x0, z1 - z0), { rough: 1 }));
  carpet.rotation.x = -Math.PI / 2;
  place(root, noReflect(carpet), (x0 + x1) / 2, 0.012, (z0 + z1) / 2, false);

  // table along the room, chairs either side
  const tx = -20.1;
  const tz = 7.5;
  rbox(root, 2.6, 0.1, 5.6, 0.04, s.walnut, tx, 1.2, tz);
  for (const z of [tz - 1.8, tz + 1.8]) {
    box(root, 0.16, 1.15, 1.7, blackMetal(), tx, 0.575, z);
    box(root, 0.5, 0.04, 1.9, blackMetal(), tx, 0.02, z, false);
  }
  const fabric = std("#343a46", { rough: 0.95 });
  for (const z of [tz - 1.8, tz, tz + 1.8]) {
    meetingChair(root, tx - 1.75, z, Math.PI / 2, fabric);
    meetingChair(root, tx + 1.75, z, -Math.PI / 2, fabric);
  }
  // laptops and notes on the table
  laptop(root, tx - 0.7, 1.25, tz - 1.6, Math.PI / 2);
  laptop(root, tx + 0.7, 1.25, tz + 0.2, -Math.PI / 2);
  rbox(root, 0.42, 0.03, 0.56, 0.01, std("#f5f1e6", { rough: 0.9 }), tx + 0.6, 1.265, tz - 1.4).rotation.y = 0.2;

  // presentation screen on a stand at the far end
  const sz = z0 + 0.5;
  rbox(root, 3.12, 1.82, 0.08, 0.02, std("#0d0e12", { rough: 0.4, metal: 0.3 }), tx, 2.6, sz);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.69), glowMaterial(slideTexture(), 1.2));
  screen.position.set(tx, 2.6, sz + 0.045);
  dynamic.add(screen);
  for (const sx of [-0.9, 0.9]) box(root, 0.08, 1.8, 0.08, blackMetal(), tx + sx, 0.95, sz - 0.08);
  rbox(root, 2.3, 0.06, 0.7, 0.02, blackMetal(), tx, 0.1, sz - 0.08);

  // a linear pendant over the table
  box(root, 0.16, 0.1, 4.6, blackMetal(), tx, 4.55, tz);
  place(dynamic, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 4.5), basic("#fff3e0", 2.2)), tx, 4.49, tz);
  for (const z of [tz - 1.9, tz + 1.9]) rod(root, new THREE.Vector3(tx, 4.6, z), new THREE.Vector3(tx, WH, z), 0.01, blackMetal(), false, 4);
  pools.add(tx, 1.27, tz, 2.0, "#fff1dc", 0.3, "up", 1.9);
  pools.add(tx, 0.02, tz, 3.4, "#fff1dc", 0.12, "up", 1.4);
  const light = new THREE.PointLight("#fff1dc", 6, 9, 1.6);
  light.position.set(tx, 4.0, tz);
  dynamic.add(light);

  plant(root, x0 + 0.9, z0 + 0.9, 1.15, "fig");
}

function meetingChair(root: THREE.Group, x: number, z: number, rot: number, fabric: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  root.add(g);
  rbox(g, 0.9, 0.12, 0.85, 0.05, fabric, 0, 0.74, 0);
  rbox(g, 0.9, 0.85, 0.1, 0.05, fabric, 0, 1.28, -0.42).rotation.x = -0.12;
  const m = blackMetal();
  cyl(g, 0.04, 0.04, 0.62, m, 0, 0.37, 0, 8);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    rbox(g, 0.44, 0.04, 0.07, 0.015, m, Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.2).rotation.y = -a;
  }
}

function laptop(root: THREE.Group, x: number, y: number, z: number, rot: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rot;
  root.add(g);
  const alu = std("#c7ccd4", { rough: 0.35, metal: 0.8 });
  rbox(g, 0.62, 0.025, 0.44, 0.01, alu, 0, 0.013, 0);
  const lid = rbox(g, 0.62, 0.42, 0.02, 0.01, alu, 0, 0.21, -0.22);
  lid.rotation.x = -0.25;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.36), basic("#9fb7ff", 1.2));
  screen.position.set(0, 0.21, -0.2);
  screen.rotation.x = -0.25;
  g.add(screen);
}

// ---------------------------------------------------------------- reading nook

export function addNook(root: THREE.Group, dynamic: THREE.Group, s: Surfaces, pools: LightPools) {
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.4), surface(carpetTexture("#7d6a55", 1.2, 3.6, 4.4), { rough: 1 }));
  rug.rotation.x = -Math.PI / 2;
  place(root, noReflect(rug), -12.9, 0.014, 0.2, false);
  bookshelf(root, -15.15, -0.9, Math.PI / 2, s.oak);
  const boucle = std("#d9d2c5", { rough: 1 });
  armchair(root, -13.4, -1.3, 0.55, boucle, blackMetal());
  armchair(root, -12.1, 1.9, Math.PI - 0.35, boucle, blackMetal());
  cyl(root, 0.38, 0.38, 0.05, s.walnut, -12.5, 0.6, 0.15, 28);
  cyl(root, 0.04, 0.04, 0.58, blackMetal(), -12.5, 0.3, 0.15, 8);
  cyl(root, 0.26, 0.28, 0.03, blackMetal(), -12.5, 0.02, 0.15, 20);
  rbox(root, 0.36, 0.06, 0.5, 0.01, std("#b6452c", { rough: 0.8 }), -12.5, 0.66, 0.15).rotation.y = 0.4;
  // tripod floor lamp
  const lx = -14.2;
  const lz = 1.4;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    rod(root, new THREE.Vector3(lx + Math.cos(a) * 0.38, 0, lz + Math.sin(a) * 0.38), new THREE.Vector3(lx, 2.4, lz), 0.025, s.walnut, true, 6);
  }
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.55, 28, 1, true), std("#f3e6cf", { rough: 0.9, emissive: "#ffc98a", glow: 0.75 }));
  shade.material.side = THREE.DoubleSide;
  shade.position.set(lx, 2.65, lz);
  dynamic.add(shade);
  pools.add(lx + 0.4, 0.02, lz - 0.2, 2.2, "#ffc98a", 0.2);
}

function bookshelf(root: THREE.Group, x: number, z: number, rot: number, wood: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  root.add(g);
  const H = 2.9;
  rbox(g, 3.0, H, 0.06, 0.02, std("#2c2a28", { rough: 0.8 }), 0, H / 2, -0.33);
  rbox(g, 0.08, H, 0.72, 0.02, wood, -1.46, H / 2, 0);
  rbox(g, 0.08, H, 0.72, 0.02, wood, 1.46, H / 2, 0);
  const rnd = seeded(11);
  const colors = ["#7f1d1d", "#1e3a5f", "#c2a14a", "#3f4a3c", "#e7e2d6", "#5b3b5f", "#26303d", "#a65b32", "#d9cdb4"];
  [0.06, 0.78, 1.5, 2.2, 2.86].forEach((y, shelf) => {
    rbox(g, 2.88, 0.06, 0.7, 0.02, wood, 0, y, 0);
    if (shelf === 4) return;
    let bx = -1.32;
    while (bx < 1.25) {
      const w = 0.09 + rnd() * 0.08;
      const h = 0.42 + rnd() * 0.2;
      if (rnd() < 0.1) {
        bx += 0.3; // a gap with a small object
        if (rnd() < 0.5) cyl(g, 0.08, 0.07, 0.2, std("#c9c2b5", { rough: 0.4 }), bx - 0.15, y + 0.13, 0, 12);
        continue;
      }
      const b = rbox(g, w, h, 0.5, 0.012, std(colors[Math.floor(rnd() * colors.length)], { rough: 0.75 }), bx + w / 2, y + 0.03 + h / 2, 0.02);
      if (rnd() < 0.12) b.rotation.z = 0.16;
      bx += w + 0.012;
    }
  });
}

function armchair(root: THREE.Group, x: number, z: number, rot: number, fabric: THREE.Material, legs: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  root.add(g);
  rbox(g, 1.35, 0.36, 1.2, 0.12, fabric, 0, 0.5, 0);
  rbox(g, 1.0, 0.18, 0.98, 0.08, fabric, 0, 0.74, 0.08);
  rbox(g, 1.35, 0.95, 0.26, 0.12, fabric, 0, 1.08, -0.48).rotation.x = -0.14;
  rbox(g, 0.2, 0.55, 1.2, 0.09, fabric, -0.6, 0.86, 0);
  rbox(g, 0.2, 0.55, 1.2, 0.09, fabric, 0.6, 0.86, 0);
  for (const [lx, lz] of [[-0.52, -0.46], [0.52, -0.46], [-0.52, 0.46], [0.52, 0.46]]) cyl(g, 0.035, 0.025, 0.32, legs, lx, 0.16, lz, 8);
}

// ---------------------------------------------------------------- coffee bar

export function addCafe(root: THREE.Group, dynamic: THREE.Group, s: Surfaces, pools: LightPools) {
  const z = FLOOR.z0 + 0.75;
  const white = std("#e9e7e2", { rough: 0.6 });
  // counter with an espresso machine, and a drinks fridge in the corner
  rbox(root, 1.5, 1.22, 1.15, 0.03, white, 15.5, 0.61, z);
  rbox(root, 1.6, 0.07, 1.25, 0.02, s.marble, 15.5, 1.255, z);
  rbox(root, 0.62, 0.55, 0.5, 0.05, steel(), 15.35, 1.57, z - 0.1);
  rbox(root, 0.5, 0.2, 0.08, 0.02, std("#15171b", { rough: 0.4 }), 15.35, 1.62, z + 0.17);
  for (const dx of [-0.13, 0.13]) cyl(root, 0.045, 0.045, 0.1, std("#15171b", { rough: 0.4 }), 15.35 + dx, 1.38, z + 0.12, 10);
  cyl(root, 0.08, 0.07, 0.12, std("#ffffff", { rough: 0.3 }), 15.95, 1.35, z + 0.25, 14);
  rbox(root, 1.5, 0.05, 0.4, 0.01, s.oak, 15.5, 3.1, z - 0.4);
  for (let i = 0; i < 4; i++) cyl(root, 0.08, 0.07, 0.15, std(["#f2efe8", "#1f2937", "#c2410c", "#f2efe8"][i], { rough: 0.35 }), 15.0 + i * 0.32, 3.2, z - 0.4, 14);
  rbox(root, 1.1, 3.6, 1.05, 0.04, std("#d7dade", { rough: 0.3, metal: 0.6 }), 16.8, 1.8, z - 0.05);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 3.3), glowMaterial(fridgeTexture(), 0.75));
  door.position.set(16.8, 1.85, z + 0.48);
  dynamic.add(door);
  pools.add(16.8, 0.012, z + 1.1, 1.3, "#e0f0ff", 0.3);

  // window bar with stools along the glass on the right
  const bx = 17.25;
  const z0 = -4.6;
  const z1 = 5.4;
  rbox(root, 0.9, 0.08, z1 - z0, 0.03, s.oak, bx, 1.8, (z0 + z1) / 2);
  for (const zz of [z0 + 0.4, (z0 + z1) / 2, z1 - 0.4]) box(root, 0.08, 1.78, 0.08, blackMetal(), bx + 0.25, 0.89, zz);
  const seat = std("#b5652f", { rough: 0.6 });
  for (let i = 0; i < 5; i++) {
    const zz = z0 + 1.0 + i * 2.0;
    cyl(root, 0.34, 0.32, 0.1, seat, bx - 0.85, 1.25, zz, 24);
    cyl(root, 0.04, 0.04, 1.2, blackMetal(), bx - 0.85, 0.62, zz, 8);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 6, 24), blackMetal());
    ring.rotation.x = Math.PI / 2;
    place(root, ring, bx - 0.85, 0.5, zz, false);
    cyl(root, 0.26, 0.28, 0.03, blackMetal(), bx - 0.85, 0.02, zz, 20);
  }
  // globe pendants over the bar
  const opal = std("#fff6e8", { rough: 0.4, emissive: "#ffd7a3", glow: 2.6 });
  for (const zz of [-2.4, 0.6, 3.6]) {
    place(dynamic, new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 14), opal), bx - 0.1, 4.0, zz, false);
    rod(root, new THREE.Vector3(bx - 0.1, 4.25, zz), new THREE.Vector3(bx - 0.1, WH, zz), 0.01, blackMetal(), false, 4);
    pools.add(bx - 0.1, 1.85, zz, 1.0, "#ffd7a3", 0.35);
    pools.add(bx - 0.6, 0.02, zz, 1.7, "#ffd7a3", 0.14);
  }
  const light = new THREE.PointLight("#ffcf99", 5, 9, 1.6);
  light.position.set(16.4, 3.6, 0.6);
  dynamic.add(light);
}

// ---------------------------------------------------------------- media wall

/** Walnut slat wall with the big screen; the live website is layered over it. */
export function addMediaWall(root: THREE.Group, dynamic: THREE.Group, s: Surfaces, pools: LightPools) {
  const x0 = 6.2;
  const x1 = 14.6;
  const zb = FLOOR.z0 + 0.3;
  box(root, x1 - x0, WH - 0.62, 0.12, std("#111214", { rough: 0.9 }), (x0 + x1) / 2, (WH - 0.62) / 2, zb + 0.06);
  for (let x = x0 + 0.08; x < x1; x += 0.21) box(root, 0.12, WH - 0.62, 0.1, s.slats, x, (WH - 0.62) / 2, zb + 0.17, false);
  pools.add((x0 + x1) / 2, WH - 1.6, zb + 0.24, 4.4, "#ffd9a8", 0.1, "front", 0.35);

  // the screen
  const { center: c, width: w, height: h } = DISPLAY;
  const dark = std("#0a0b0e", { rough: 0.3, metal: 0.5 });
  rbox(root, w + 0.24, h + 0.24, 0.1, 0.03, dark, c.x, c.y, c.z - 0.06);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic("#03060f"));
  back.position.set(c.x, c.y, c.z - 0.005);
  dynamic.add(back);
  const base = new THREE.Color("#5eead4");
  const edge = basic("#5eead4", 1.4); // flashes when a file lands: keep these separate
  const t = 0.03;
  for (const [ew, eh, ex, ey] of [
    [w + 0.24, t, 0, h / 2 + 0.12],
    [w + 0.24, t, 0, -h / 2 - 0.12],
    [t, h + 0.24, w / 2 + 0.12, 0],
    [t, h + 0.24, -w / 2 - 0.12, 0],
  ]) {
    keep(place(dynamic, new THREE.Mesh(new THREE.BoxGeometry(ew, eh, 0.03), edge), c.x + ex, c.y + ey, c.z, false));
  }
  const light = new THREE.PointLight("#7fe3ff", 6, 11, 1.6);
  light.position.set(c.x, c.y, c.z + 2.4);
  dynamic.add(light);

  // low credenza under the screen
  rbox(root, 5.6, 0.8, 0.7, 0.03, s.walnut, c.x, 0.48, zb + 0.6);
  box(root, 5.4, 0.08, 0.6, blackMetal(), c.x, 0.04, zb + 0.6, false);
  cyl(root, 0.14, 0.1, 0.5, std("#d9d4ca", { rough: 0.5 }), c.x - 2.2, 1.13, zb + 0.6, 18);
  rbox(root, 0.5, 0.12, 0.36, 0.02, std("#1e3a5f", { rough: 0.8 }), c.x + 2.0, 0.94, zb + 0.6);
  rbox(root, 0.46, 0.1, 0.34, 0.02, std("#c2a14a", { rough: 0.8 }), c.x + 2.02, 1.05, zb + 0.6).rotation.y = 0.15;
  return { edge, base };
}

// ---------------------------------------------------------------- lounge

export function addLounge(root: THREE.Group, dynamic: THREE.Group, s: Surfaces, pools: LightPools) {
  const cx = CORE_POS.x;
  const cz = CORE_POS.z;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3.6, 64), surface(carpetTexture("#4b4f5c", 1.4, 7.2, 7.2), { rough: 1 }));
  rug.rotation.x = -Math.PI / 2;
  place(root, noReflect(rug), cx, 0.014, cz, false);
  const border = new THREE.Mesh(new THREE.RingGeometry(3.35, 3.5, 64), std("#2a2d36", { rough: 1 }));
  border.rotation.x = -Math.PI / 2;
  place(root, noReflect(border), cx, 0.018, cz, false);

  // sofa facing the camera, on oak legs
  const fabric = std("#3d4558", { rough: 0.95 });
  const fabricDark = std("#323a4b", { rough: 0.95 });
  const sz = cz - 2.5;
  rbox(root, 4.2, 0.46, 1.25, 0.14, fabricDark, cx, 0.42, sz);
  rbox(root, 1.95, 0.24, 1.1, 0.1, fabric, cx - 1.0, 0.76, sz + 0.05);
  rbox(root, 1.95, 0.24, 1.1, 0.1, fabric, cx + 1.0, 0.76, sz + 0.05);
  rbox(root, 4.2, 0.95, 0.34, 0.13, fabric, cx, 1.0, sz - 0.5);
  rbox(root, 0.36, 0.72, 1.3, 0.13, fabricDark, cx - 2.14, 0.68, sz);
  rbox(root, 0.36, 0.72, 1.3, 0.13, fabricDark, cx + 2.14, 0.68, sz);
  for (const [lx, lz] of [[-1.9, -0.5], [1.9, -0.5], [-1.9, 0.5], [1.9, 0.5]]) cyl(root, 0.05, 0.035, 0.2, s.oak, cx + lx, 0.1, sz + lz, 8);
  ([["#c8a96b", -1.25, 0.2], ["#9aa7b8", 0.05, -0.1], ["#b4532a", 1.35, 0.15]] as const).forEach(([c, x, r]) => {
    rbox(root, 0.62, 0.52, 0.2, 0.1, std(c, { rough: 0.95 }), cx + x, 1.15, sz - 0.22).rotation.z = r;
  });
  const boucle = std("#d9d2c5", { rough: 1 });
  armchair(root, cx - 2.7, cz + 2.6, Math.PI - 0.7, boucle, s.oak);
  armchair(root, cx + 2.7, cz + 2.6, Math.PI + 0.7, boucle, s.oak);

  // arc floor lamp leaning over the sofa
  const lx = cx + 3.4;
  const lz = sz + 0.2;
  cyl(root, 0.36, 0.38, 0.12, s.marble, lx, 0.06, lz, 28);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(lx, 0.1, lz),
    new THREE.Vector3(lx + 0.05, 2.6, lz),
    new THREE.Vector3(lx - 0.6, 4.3, lz + 0.1),
    new THREE.Vector3(lx - 1.7, 4.4, lz + 0.2),
    new THREE.Vector3(lx - 2.3, 3.8, lz + 0.25),
  ]);
  place(root, new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 8), steel()), 0, 0, 0);
  const tip = curve.getPoint(1);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std("#1b1d23", { rough: 0.35, metal: 0.6 }));
  dome.material.side = THREE.DoubleSide;
  place(root, dome, tip.x, tip.y - 0.3, tip.z);
  place(dynamic, new THREE.Mesh(new THREE.CircleGeometry(0.38, 24).rotateX(Math.PI / 2), basic("#ffe2b8", 2.6)), tip.x, tip.y - 0.31, tip.z, false);
  pools.add(tip.x, 0.02, tip.z + 0.3, 2.6, "#ffcf99", 0.24);
  const warm = new THREE.PointLight("#ffb366", 8, 9, 1.7);
  warm.position.set(tip.x, tip.y - 0.6, tip.z);
  dynamic.add(warm);

  // the memory core: a pedestal projecting a slowly turning crystal
  const ped = std("#14161c", { rough: 0.25, metal: 0.6 });
  cyl(root, 0.62, 0.8, 0.75, ped, cx, 0.375, cz, 40);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 10, 48), basic("#a78bfa", 2.6));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(cx, 0.76, cz);
  dynamic.add(ring);
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.5, 1.0, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#a78bfa").multiplyScalar(0.8), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
  );
  cone.position.set(cx, 1.26, cz);
  dynamic.add(cone);
  const crystal = keep(new THREE.Group()); // spins
  crystal.position.copy(CORE_POS);
  dynamic.add(crystal);
  const outer = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshPhysicalMaterial({ color: "#c4b5fd", roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.4, flatShading: true, fog: false }),
  );
  outer.scale.y = 1.35;
  crystal.add(outer);
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), basic("#c084fc", 3.2));
  crystal.add(inner);
  const light = new THREE.PointLight("#a78bfa", 5, 8, 1.6);
  light.position.copy(CORE_POS);
  dynamic.add(light);
  pools.add(cx, 0.03, cz, 1.8, "#a78bfa", 0.3);

  // orbiting motes: one per memory note
  const max = 90;
  const pos = new Float32Array(max * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setDrawRange(0, 0);
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.22, map: glowTexture(), color: new THREE.Color("#e9d5ff").multiplyScalar(2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  motes.frustumCulled = false;
  dynamic.add(motes);
  let count = 0;
  return {
    setCount(n: number) {
      count = Math.min(max, n);
      geo.setDrawRange(0, count);
    },
    update(dt: number, t: number, pulse: number) {
      outer.rotation.y += dt * 0.5;
      inner.rotation.y -= dt * 1.2;
      inner.rotation.x += dt * 0.7;
      crystal.position.y = CORE_POS.y + Math.sin(t * 1.4) * 0.08;
      crystal.scale.setScalar(1 + pulse * 0.35);
      light.intensity = 5 + pulse * 18;
      for (let i = 0; i < count; i++) {
        const a = t * (0.4 + (i % 5) * 0.08) + i * 2.399;
        const rr = 0.95 + (i % 4) * 0.18;
        const y = Math.sin(t * 0.8 + i) * 0.5;
        pos.set([CORE_POS.x + Math.cos(a) * rr, crystal.position.y + y, CORE_POS.z + Math.sin(a) * rr], i * 3);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------- games corner

export function addPingPong(root: THREE.Group, x: number, z: number) {
  const top = 1.27;
  rbox(root, 4.4, 0.06, 2.45, 0.01, surface(pingPongTexture(), { rough: 0.5 }), x, top, z);
  const m = blackMetal();
  for (const [lx, lz] of [[-1.7, -0.9], [1.7, -0.9], [-1.7, 0.9], [1.7, 0.9]]) box(root, 0.08, top - 0.03, 0.08, m, x + lx, (top - 0.03) / 2, z + lz);
  box(root, 3.5, 0.06, 0.06, m, x, 0.35, z - 0.9, false);
  box(root, 3.5, 0.06, 0.06, m, x, 0.35, z + 0.9, false);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.26), std("#f1f5f9", { rough: 0.9, opacity: 0.6 }));
  net.rotation.y = Math.PI / 2;
  place(root, net, x, top + 0.16, z, false);
  for (const side of [-1, 1]) box(root, 0.04, 0.32, 0.04, m, x, top + 0.14, z + side * 1.3, false);
  // two paddles and a ball
  for (const [px, pz, col] of [[x - 1.3, z + 0.6, "#c81e1e"], [x + 1.5, z - 0.5, "#18181b"]] as const) {
    const p = cyl(root, 0.17, 0.17, 0.025, std(col, { rough: 0.8 }), px, top + 0.045, pz, 20);
    p.scale.z = 1.1;
    rbox(root, 0.05, 0.03, 0.24, 0.01, std("#c8a274", { rough: 0.6 }), px, top + 0.045, pz + 0.27);
  }
  place(root, new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), std("#ffffff", { rough: 0.4 })), x + 0.4, top + 0.08, z - 0.3);
}

// ---------------------------------------------------------------- plants

export type PlantKind = "fig" | "snake" | "tree" | "grass";

const greenMats = () => [std("#2f6b34", { rough: 0.7 }), std("#3d7f3b", { rough: 0.7 }), std("#24532a", { rough: 0.7 })];

function grassTuft(root: THREE.Group, x: number, y: number, z: number, r: number, s: number) {
  const rnd = seeded(Math.round((x + 40) * 31 + z * 7));
  const greens = greenMats();
  for (let i = 0; i < 22; i++) {
    const a = rnd() * Math.PI * 2;
    const rr = rnd() * r;
    const len = (0.8 + rnd() * 0.7) * s;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035 * s, len, 3, 1), greens[i % 3]);
    place(root, blade, x + Math.cos(a) * rr, y + len / 2, z + Math.sin(a) * rr, false).rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
  }
}

/** Real-looking indoor plants in matte pots. */
export function plant(root: THREE.Group, x: number, z: number, s: number, kind: PlantKind) {
  const rnd = seeded(Math.round((x + 40) * 97 + z * 13));
  const potMat = kind === "tree" ? std("#8f8a83", { rough: 0.95 }) : kind === "snake" ? std("#e9e4dc", { rough: 0.7 }) : std("#3b3632", { rough: 0.8 });
  const potH = (kind === "tree" ? 1.1 : 0.85) * s;
  const potR = (kind === "tree" ? 0.75 : 0.42) * s;
  cyl(root, potR, potR * 0.82, potH, potMat, x, potH / 2, z, 28);
  cyl(root, potR * 0.92, potR * 0.92, 0.03, std("#2b2119", { rough: 1 }), x, potH - 0.04, z, 24);
  const greens = greenMats();
  const leafGeo = new THREE.SphereGeometry(1, 10, 6);

  if (kind === "snake") {
    const edge = std("#9fa45a", { rough: 0.7 });
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2;
      const r = rnd() * potR * 0.6;
      const len = (1.0 + rnd() * 0.9) * s;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, len, 4, 1), i % 4 === 0 ? edge : greens[i % 3]);
      blade.scale.z = 0.3;
      place(root, blade, x + Math.cos(a) * r, potH + len / 2 - 0.05, z + Math.sin(a) * r, true).rotation.set((rnd() - 0.5) * 0.25, a, (rnd() - 0.5) * 0.25);
    }
    return;
  }
  if (kind === "grass") {
    grassTuft(root, x, potH - 0.05, z, potR * 0.7, s);
    return;
  }
  const bark = std("#5a4636", { rough: 0.9 });
  const leaf = (cx: number, cy: number, cz: number, size: number, a: number) => {
    const m = new THREE.Mesh(leafGeo, greens[Math.floor(rnd() * 3)]);
    m.scale.set(size, size * 0.14, size * 0.62);
    place(root, m, cx, cy, cz, size > 0.2).rotation.set((rnd() - 0.5) * 0.9, -a, -0.35 - rnd() * 0.4);
  };
  if (kind === "fig") {
    // fiddle-leaf fig: big leaves spiralling up a slim trunk
    const trunkH = 1.9 * s;
    const top = new THREE.Vector3(x + (rnd() - 0.5) * 0.3 * s, potH + trunkH, z + (rnd() - 0.5) * 0.3 * s);
    rod(root, new THREE.Vector3(x, potH - 0.05, z), top, 0.06 * s, bark, true, 7);
    for (let i = 0; i < 26; i++) {
      const t = 0.25 + (i / 26) * 0.75;
      const a = i * 2.39 + rnd() * 0.5;
      const spread = 0.55 * s * (1 - t * 0.4);
      leaf(THREE.MathUtils.lerp(x, top.x, t) + Math.cos(a) * spread, potH + trunkH * t, THREE.MathUtils.lerp(z, top.z, t) + Math.sin(a) * spread, 0.34 * s, a);
    }
    return;
  }
  // indoor tree: a trunk that forks into branches, small leaves clustered at their ends
  const trunkTop = new THREE.Vector3(x + 0.1 * s, potH + 2.0 * s, z - 0.05 * s);
  rod(root, new THREE.Vector3(x, potH - 0.05, z), trunkTop, 0.1 * s, bark, true, 8);
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2 + rnd() * 0.6;
    const reach = (0.7 + rnd() * 0.6) * s;
    const end = new THREE.Vector3(trunkTop.x + Math.cos(a) * reach, trunkTop.y + (0.8 + rnd() * 1.2) * s, trunkTop.z + Math.sin(a) * reach);
    rod(root, trunkTop, end, 0.05 * s, bark, true, 6);
    for (let i = 0; i < 34; i++) {
      const u = rnd() * Math.PI * 2;
      const v = Math.acos(2 * rnd() - 1);
      const r = (0.25 + rnd() * 0.55) * s;
      leaf(end.x + Math.sin(v) * Math.cos(u) * r, end.y + Math.cos(v) * r * 0.7, end.z + Math.sin(v) * Math.sin(u) * r, (0.13 + rnd() * 0.06) * s, u);
    }
  }
}

/** Long planter box with grasses, along the front glass. */
export function planterBox(root: THREE.Group, x0: number, x1: number, z: number) {
  const w = x1 - x0;
  rbox(root, w, 0.8, 0.9, 0.04, std("#3a3530", { rough: 0.85 }), (x0 + x1) / 2, 0.4, z);
  box(root, w - 0.12, 0.03, 0.78, std("#2b2119", { rough: 1 }), (x0 + x1) / 2, 0.79, z, false);
  for (let px = x0 + 0.5; px < x1 - 0.3; px += 0.9) grassTuft(root, px, 0.76, z, 0.3, 0.85);
}
