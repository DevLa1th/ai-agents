import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Shared materials and small helpers for building rounded, soft-looking props.

const cache = new Map<string, THREE.MeshStandardMaterial>();
/** Materials reused across mounts; never disposed. */
export const sharedMaterials = new Set<THREE.Material>();

export interface MatOpts {
  rough?: number;
  metal?: number;
  flat?: boolean;
  emissive?: string;
  glow?: number;
  opacity?: number;
}

export function std(color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = `${color}|${o.rough ?? 0.8}|${o.metal ?? 0}|${o.flat ? 1 : 0}|${o.emissive ?? ""}|${o.glow ?? 0}|${o.opacity ?? 1}`;
  let m = cache.get(key);
  if (!m) {
    // fog: false — only the city skyline outside fades into the night haze
    m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, flatShading: o.flat ?? false, fog: false });
    if (o.emissive) {
      m.emissive.set(o.emissive);
      m.emissiveIntensity = o.glow ?? 1;
    }
    if (o.opacity !== undefined && o.opacity < 1) {
      m.transparent = true;
      m.opacity = o.opacity;
      m.depthWrite = false;
    }
    cache.set(key, m);
    sharedMaterials.add(m);
  }
  return m;
}

export function place<T extends THREE.Object3D>(parent: THREE.Object3D, obj: T, x = 0, y = 0, z = 0, shadow = true): T {
  obj.position.set(x, y, z);
  obj.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = shadow;
      o.receiveShadow = true;
    }
  });
  parent.add(obj);
  return obj;
}

/**
 * A box with rounded edges (the radius is clamped so thin boxes still work).
 * `seg` controls smoothness: 2 is plenty for props; characters use more.
 */
export function rbox(parent: THREE.Object3D, w: number, h: number, d: number, r: number, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true, seg = 2) {
  const rr = Math.max(0.002, Math.min(r, Math.min(w, h, d) / 2 - 0.002));
  return place(parent, new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, rr), mat), x, y, z, shadow);
}

export function cyl(parent: THREE.Object3D, rTop: number, rBottom: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 24, shadow = true) {
  return place(parent, new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat), x, y, z, shadow);
}

export function ball(parent: THREE.Object3D, r: number, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, shadow = true) {
  const m = place(parent, new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat), x, y, z, shadow);
  m.scale.set(sx, sy, sz);
  return m;
}

export function capsule(parent: THREE.Object3D, r: number, len: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  return place(parent, new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat), x, y, z);
}

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function canvasTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Unlit glowing surface; brightness > 1 makes it bloom. */
export function glowMaterial(map: THREE.Texture, brightness = 1, transparent = false) {
  const m = new THREE.MeshBasicMaterial({ map, transparent, depthWrite: !transparent, side: THREE.DoubleSide, fog: false });
  m.color.setScalar(brightness);
  return m;
}

/** Deterministic pseudo-random numbers so the room looks the same every time. */
export function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A sharp-edged box, for architecture. */
export function box(parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  return place(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, shadow);
}

/** A round bar from point a to point b (lamp arms, cables, frames). */
export function rod(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, shadow = true, seg = 8) {
  const dir = b.clone().sub(a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** A textured material (not cached: it is disposed with the scene). */
export function surface(map: THREE.Texture, o: { rough?: number; metal?: number; color?: string } = {}) {
  return new THREE.MeshStandardMaterial({ map, color: o.color ?? "#ffffff", roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, fog: false });
}

/** Unlit colour; mult > 1 makes it bloom. */
export function basic(color: string, mult = 1, extra: THREE.MeshBasicMaterialParameters = {}) {
  const m = new THREE.MeshBasicMaterial({ fog: false, ...extra });
  m.color.set(color).multiplyScalar(mult);
  return m;
}

/** Mark things that sit on the floor so the mirror doesn't reflect them. */
export function noReflect<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => (c.userData.noReflect = true));
  return o;
}
