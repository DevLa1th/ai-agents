import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { boxUVs, STREET_Y } from "./city";
import { FLOOR } from "./layout3d";
import { basic, box, canvas, canvasTexture, glowMaterial, noReflect, rod, std } from "./materials";
import { keep } from "./merge";
import type { LightPools } from "./pools";
import { neonTexture } from "./screens";
import { concreteTexture, facadeTexture } from "./textures";

// The tower itself: the floor slab, the glass tower continuing down to the
// street, the full-height curtain wall along the back, the three cut-away
// edges (glass cut at sill height, like an architect's model), the roof
// section and the company sign on the roof.

export const REFLECT_LAYER = 1;
const { x0: X0, x1: X1, z0: Z0, z1: Z1, wallH: WH } = FLOOR;
const W = X1 - X0;
const D = Z1 - Z0;
const CX = (X0 + X1) / 2;
const CZ = (Z0 + Z1) / 2;
export const SLAB = 0.9;
export const SILL = 1.1;
export const ROOF_H = 1.0;
/** The building core (lifts, stairs, risers) in the back-left corner. */
export const CORE = { x0: X0, x1: -16, z0: Z0, z1: -3.6 };
/** The company sign on the roof, above the glass. */
export const SIGN = { x: -3.4, y: WH + ROOF_H + 1.35, z: Z0 - 0.2, w: 8.4, h: 2.1 };

export function glassMaterial(opacity = 0.09) {
  return new THREE.MeshPhysicalMaterial({ color: "#a9c4ff", transparent: true, opacity, roughness: 0.05, metalness: 0, depthWrite: false, fog: false });
}

export function addShell(root: THREE.Group, dynamic: THREE.Group, pools: LightPools) {
  // floor slab with a metal fascia, and the tower below it
  box(root, W + 0.2, SLAB, D + 0.2, std("#20242c", { rough: 0.35, metal: 0.7 }), CX, -SLAB / 2, CZ, false);
  addTower(dynamic);

  // polished concrete over a mirror, so lights and the city reflect softly
  const reflector = new Reflector(new THREE.PlaneGeometry(W, D), { textureWidth: 1024, textureHeight: 512, multisample: 0, clipBias: 0.003 });
  (reflector.material as THREE.ShaderMaterial).uniforms.color.value = new THREE.Color().setRGB(0.55, 0.55, 0.58);
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(CX, 0.001, CZ);
  noReflect(reflector);
  dynamic.add(reflector);
  const floorTiles = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ map: concreteTexture(7, W, D), transparent: true, opacity: 0.85, roughness: 0.32, metalness: 0, fog: false }),
  );
  floorTiles.rotation.x = -Math.PI / 2;
  floorTiles.position.set(CX, 0.006, CZ);
  floorTiles.receiveShadow = true;
  noReflect(floorTiles);
  dynamic.add(floorTiles);

  const glass = glassMaterial();
  addBackFacade(root, glass);
  // the cut edges: front, right, and left in front of the core
  sillWall(root, glass, X0, Z1, X1, Z1);
  sillWall(root, glass, X1, Z0 + 0.6, X1, Z1);
  sillWall(root, glass, X0, CORE.z1, X0, Z1);
  const post = std("#2a2e37", { rough: 0.4, metal: 0.6 });
  for (const x of [X0, X1]) box(root, 0.5, SILL + 0.08, 0.5, post, x, (SILL + 0.08) / 2, Z1);
  // the back right corner column runs up to the roof
  box(root, 0.75, WH + ROOF_H, 0.75, std("#3a3d45", { rough: 0.85 }), X1 - 0.12, (WH + ROOF_H) / 2, Z0 + 0.12);

  addRoof(root, dynamic, pools);
  addCeiling(dynamic);
  return { reflector, floorTiles };
}

/** The tower below our floor: lit offices through the curtain wall, fading into the haze. */
function addTower(parent: THREE.Group) {
  const floorH = WH + SLAB;
  const th = floorH * 2; // the facade texture holds two floors
  const h = Math.ceil((-SLAB - STREET_Y) / th) * th; // so a floor line meets the slab
  const g = new THREE.BoxGeometry(W + 0.1, h, D + 0.1);
  boxUVs(g, W, h, D, 16, th);
  g.translate(CX, -SLAB - h / 2, CZ);
  const tower = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ color: "#0b0f19", roughness: 0.18, metalness: 0.75, emissive: "#ffffff", emissiveMap: facadeTexture(12, 0.6), emissiveIntensity: 1.15 }),
  );
  noReflect(tower);
  parent.add(tower);
  // slim vertical fins at the corners catch the light
  const fin = new THREE.MeshStandardMaterial({ color: "#2b313d", roughness: 0.4, metalness: 0.7 });
  for (const [x, z] of [[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.6, h, 0.6), fin);
    f.position.set(x, -SLAB - h / 2, z);
    noReflect(f);
    parent.add(f);
  }
}

/** Floor-to-ceiling glass along the back, with mullions and a few blinds down. */
function addBackFacade(root: THREE.Group, glass: THREE.Material) {
  const alu = std("#2b303a", { rough: 0.35, metal: 0.75 });
  const x0 = CORE.x1;
  const w = X1 - x0;
  const n = 14;
  const bw = w / n;
  for (let i = 0; i <= n; i++) box(root, 0.1, WH, 0.26, alu, x0 + i * bw, WH / 2, Z0 + 0.13, i % 2 === 0);
  box(root, w, 0.32, 0.3, alu, x0 + w / 2, 0.16, Z0 + 0.15);
  box(root, w, 0.62, 0.32, std("#1b1e25", { rough: 0.6, metal: 0.4 }), x0 + w / 2, WH - 0.31, Z0 + 0.16);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, WH - 0.94), glass);
  pane.position.set(x0 + w / 2, 0.32 + (WH - 0.94) / 2, Z0 + 0.03);
  root.add(pane);
  // roller blinds, some part way down
  const fabric = std("#2e3139", { rough: 0.95, opacity: 0.9 });
  for (const [i, len] of [[2, 2.3], [5, 1.2], [8, 3.0]]) {
    const bx = x0 + (i + 0.5) * bw;
    box(root, bw - 0.14, len, 0.02, fabric, bx, WH - 0.62 - len / 2, Z0 + 0.33, false);
    box(root, bw - 0.1, 0.05, 0.05, alu, bx, WH - 0.62 - len, Z0 + 0.33, false);
  }
}

/** A facade edge shown cut at sill height: glass, mullion stubs and a bright cut line. */
function sillWall(root: THREE.Group, glass: THREE.Material, x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.Group();
  g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  root.add(g);
  const alu = std("#2b303a", { rough: 0.35, metal: 0.75 });
  box(g, len, 0.3, 0.3, alu, 0, 0.15, 0);
  const n = Math.max(1, Math.round(len / 2.4));
  for (let i = 0; i <= n; i++) box(g, 0.1, SILL, 0.24, alu, -len / 2 + (i * len) / n, SILL / 2, 0, false);
  box(g, len + 0.12, 0.07, 0.32, std("#c3c9d4", { rough: 0.3, metal: 0.8 }), 0, SILL, 0, false);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, SILL - 0.3), glass);
  pane.position.set(0, 0.3 + (SILL - 0.3) / 2, 0);
  g.add(pane);
}

/** The roof cut along the back, cove lighting under it, and the sign on top. */
function addRoof(root: THREE.Group, dynamic: THREE.Group, pools: LightPools) {
  const concrete = std("#2b2e35", { rough: 0.9 });
  const x0 = CORE.x1;
  const w = X1 - x0;
  box(root, w, ROOF_H, 1.1, concrete, x0 + w / 2, WH + ROOF_H / 2, Z0 + 0.05);
  box(root, w, 0.04, 1.12, std("#14161b", { rough: 0.9 }), x0 + w / 2, WH + ROOF_H + 0.02, Z0 + 0.05, false);
  box(root, w, 0.5, 0.18, concrete, x0 + w / 2, WH + ROOF_H + 0.25, Z0 - 0.42); // parapet
  // warm cove light along the underside of the roof edge, washing the glass
  place2(dynamic, new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.05, 0.05), basic("#ffe7c2", 1.9)), x0 + w / 2, WH - 0.04, Z0 + 0.58);
  pools.add(x0 + w / 2, 2.6, Z0 + 0.36, 3.2, "#ffd9a8", 0.16, "front", 0.8);

  // the sign on a steel frame
  const steel = std("#30343d", { rough: 0.5, metal: 0.7 });
  const top = WH + ROOF_H;
  for (const sx of [-3.3, -1.1, 1.1, 3.3]) {
    box(root, 0.1, SIGN.y + SIGN.h / 2 - top, 0.1, steel, SIGN.x + sx, (top + SIGN.y + SIGN.h / 2) / 2, SIGN.z - 0.22);
  }
  for (const y of [top + 0.35, SIGN.y + SIGN.h / 2 - 0.1]) box(root, 7.0, 0.08, 0.08, steel, SIGN.x, y, SIGN.z - 0.22);
  for (const sx of [-3.3, 1.1]) rod(root, new THREE.Vector3(SIGN.x + sx, top + 0.35, SIGN.z - 0.24), new THREE.Vector3(SIGN.x + sx + 2.2, SIGN.y + SIGN.h / 2 - 0.1, SIGN.z - 0.24), 0.035, steel);
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(SIGN.w, SIGN.h), glowMaterial(neonTexture(), 1.6, true));
  neon.position.set(SIGN.x, SIGN.y, SIGN.z);
  dynamic.add(neon);
}

/**
 * The ceiling faces down, so from the camera (always above it) it is
 * invisible, but the polished floor reflects it and its light panels, the
 * way a real office floor does.
 */
function addCeiling(dynamic: THREE.Group) {
  const ceiling = keep(new THREE.Mesh(new THREE.PlaneGeometry(W, D), std("#17191f", { rough: 0.9 }))); // must never cast a shadow
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(CX, WH - 0.002, CZ);
  dynamic.add(ceiling);
  // long linear lights, soft-edged so their reflections read as streaks of light
  const panels: THREE.BufferGeometry[] = [];
  for (let x = X0 + 4; x < X1 - 2; x += 6.5) {
    for (let z = Z0 + 2.4; z < Z1 - 1; z += 3.6) {
      const g = new THREE.PlaneGeometry(4.2, 0.7);
      g.rotateX(Math.PI / 2);
      g.translate(x, WH - 0.02, z);
      panels.push(g);
    }
  }
  const soft = new THREE.MeshBasicMaterial({ map: softBarTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  soft.color.setScalar(1.3);
  dynamic.add(new THREE.Mesh(mergeGeometries(panels)!, soft));
  panels.forEach((g) => g.dispose());
}

function softBarTexture() {
  const c = canvas(128, 32);
  const ctx = c.getContext("2d")!;
  ctx.filter = "blur(5px)";
  ctx.fillStyle = "#fff1dc";
  ctx.fillRect(14, 10, 100, 12);
  return canvasTexture(c);
}

function place2(parent: THREE.Object3D, m: THREE.Mesh, x: number, y: number, z: number) {
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
