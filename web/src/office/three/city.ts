import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FLOOR } from "./layout3d";
import { canvas, canvasTexture, seeded } from "./materials";
import { glowTexture } from "./screens";

// The city at night around the tower: lit towers behind the glass, a low
// city all around, streets far below with moving traffic.

export const STREET_Y = -70;

export function addCity(parent: THREE.Group) {
  const rnd = seeded(42);
  const bright: THREE.BufferGeometry[] = []; // towers behind the glass
  const dim: THREE.BufferGeometry[] = []; // the low city around and below
  const beacons: THREE.Vector3[] = [];
  const cell = 9;
  for (let gx = -12; gx <= 12; gx++) {
    for (let gz = -11; gz <= 6; gz++) {
      const x = gx * cell + (rnd() - 0.5) * 3;
      const z = gz * cell + (rnd() - 0.5) * 3;
      const r = Math.hypot(x, z * 1.4);
      if (r > 112 || rnd() < 0.12) continue;
      // our own tower stands here
      if (x > FLOOR.x0 - 8 && x < FLOOR.x1 + 8 && z > FLOOR.z0 - 7 && z < FLOOR.z1 + 7) continue;
      if (z > 14 && Math.abs(x) < 64) continue; // keep the view in front of the tower open
      const behind = z < -16;
      const front = z > 12;
      // Tall towers rise behind the glass; everything in front and to the sides
      // stays far below so it reads as city lights, not clutter.
      let top = behind ? -12 + rnd() * rnd() * 34 : front ? -36 - rnd() * 14 : -18 - rnd() * 16;
      if (behind && Math.abs(x) < 34 && rnd() < 0.4) top += 10;
      const w = 3.5 + rnd() * 4.5;
      const d = 3.5 + rnd() * 4.5;
      const h = top - STREET_Y;
      const g = new THREE.BoxGeometry(w, h, d);
      boxUVs(g, w, h, d, 6, 6);
      g.translate(x, STREET_Y + h / 2, z);
      (behind && top > -14 ? bright : dim).push(g);
      if (top > -2 && rnd() < 0.6) beacons.push(new THREE.Vector3(x, top + 0.4, z));
    }
  }
  for (const [list, intensity, lit] of [[bright, 1.5, 0.55], [dim, 0.4, 0.25]] as const) {
    if (!list.length) continue;
    const city = new THREE.Mesh(
      mergeGeometries(list)!,
      new THREE.MeshStandardMaterial({ color: "#070a16", emissive: "#ffffff", emissiveMap: windowTexture(lit), emissiveIntensity: intensity, roughness: 0.85, metalness: 0.1 }),
    );
    list.forEach((g) => g.dispose());
    parent.add(city);
  }

  // streets far below, with moving traffic
  const roads = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: roadTexture(), color: new THREE.Color("#ffffff").multiplyScalar(1.4) }));
  roads.rotation.x = -Math.PI / 2;
  roads.position.y = STREET_Y;
  (roads.material as THREE.MeshBasicMaterial).map!.repeat.set(420 / 36, 420 / 36);
  parent.add(roads);

  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3b3b").multiplyScalar(3) });
  const bGeo = new THREE.SphereGeometry(0.35, 10, 8);
  for (const b of beacons) {
    const m = new THREE.Mesh(bGeo, beaconMat);
    m.position.copy(b);
    parent.add(m);
  }
  parent.add(makeTraffic());
}

/**
 * Give each side of a box UVs proportional to its size, so a facade texture
 * tiles evenly (`tw` x `th` world units per repeat). Roofs get no windows.
 */
export function boxUVs(g: THREE.BoxGeometry, w: number, h: number, d: number, tw: number, th: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z (4 vertices each)
  const sizes: Array<[number, number] | null> = [[d, h], [d, h], null, null, [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      const s = sizes[f];
      if (!s) uv.setXY(idx, 0.001, 0.001);
      else uv.setXY(idx, uv.getX(idx) * (s[0] / tw), uv.getY(idx) * (s[1] / th));
    }
  }
}

function windowTexture(litFloors: number) {
  const c = canvas(256, 256);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 256, 256);
  const rnd = seeded(7);
  const n = 8;
  const s = 256 / n;
  const lit = ["#ffd59a", "#ffe6c0", "#9cc8ff", "#cfe3ff", "#ffffff", "#7dd3fc", "#f0abfc"];
  for (let y = 0; y < n; y++) {
    // whole floors tend to be lit or dark together, like real offices at night
    const floorLit = rnd() < litFloors;
    const tint = lit[Math.floor(rnd() * lit.length)];
    for (let x = 0; x < n; x++) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#0b0f1d";
      ctx.fillRect(x * s + 6, y * s + 6, s - 12, s - 10);
      if (rnd() < (floorLit ? 0.7 : 0.12)) {
        ctx.fillStyle = rnd() < 0.8 ? tint : lit[Math.floor(rnd() * lit.length)];
        ctx.globalAlpha = 0.45 + rnd() * 0.55;
        ctx.fillRect(x * s + 6, y * s + 6, s - 12, s - 10);
      }
    }
  }
  const t = canvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function roadTexture() {
  const c = canvas(256, 256);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#05060c";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#ffb25a";
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, 124, 256, 8);
  ctx.fillRect(124, 0, 8, 256);
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = "#9cc8ff";
  ctx.fillRect(0, 60, 256, 3);
  ctx.fillRect(60, 0, 3, 256);
  const t = canvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeTraffic() {
  const n = 420;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const lanes: Array<{ axis: 0 | 1; at: number; dir: number; speed: number; offset: number }> = [];
  const rnd = seeded(3);
  for (let i = 0; i < n; i++) {
    const axis = rnd() < 0.5 ? 0 : 1;
    const at = -192 + 36 * Math.floor(rnd() * 12); // centre lines of the road texture
    const dir = rnd() < 0.5 ? 1 : -1;
    lanes.push({ axis, at, dir, speed: 8 + rnd() * 10, offset: rnd() * 400 });
    const c = new THREE.Color(dir > 0 ? "#ffd29a" : "#ff4d4d").multiplyScalar(2.2);
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.1, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false;
  let lastT = -1;
  pts.onBeforeRender = () => {
    // drawn in both the view and the floor reflection: move the cars once per frame
    const now = performance.now();
    if (now - lastT < 5) return;
    lastT = now;
    const t = now / 1000;
    for (let i = 0; i < n; i++) {
      const l = lanes[i];
      const p = ((((l.offset + t * l.speed * l.dir) % 400) + 400) % 400) - 200;
      if (l.axis === 0) pos.set([p, STREET_Y + 0.5, l.at], i * 3);
      else pos.set([l.at, STREET_Y + 0.5, p], i * 3);
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}
