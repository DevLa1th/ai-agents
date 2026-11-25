import * as THREE from "three";
import type { Reflector } from "three/addons/objects/Reflector.js";
import { addShell } from "./building";
import { addCity } from "./city";
import { addDesk } from "./desks";
import { addCafe, addLounge, addMediaWall, addMeetingRoom, addNook, addPingPong, addReception, addServerRoom, DISPLAY, makeSurfaces, plant, planterBox } from "./interior";
import { DESKS3, FLOOR, WORKERS3 } from "./layout3d";
import { glowMaterial, noReflect, place, seeded, surface } from "./materials";
import { keep, mergeStatic } from "./merge";
import { LightPools } from "./pools";
import { glowTexture, makeStrip, type Holo, type Strip } from "./screens";
import { carpetTexture } from "./textures";

// The whole set: the top floor of a glass tower at night, cut open like an
// architect's model, with the team's desks in the middle and real rooms
// around them. See building.ts (the tower), interior.ts (the rooms),
// desks.ts (workstations) and city.ts (the skyline).

export { REFLECT_LAYER, SIGN } from "./building";
export { CORE_POS, DISPLAY } from "./interior";

export interface Studio {
  root: THREE.Group;
  reflector: Reflector;
  floorTiles: THREE.Mesh;
  holos: Holo[];
  strip: Strip;
  update(dt: number, tms: number, activity: number): void;
  flashDisplay(color: string): void;
  pulseCore(): void;
  setMemoryCount(n: number): void;
}

export function buildStudio(): Studio {
  const root = new THREE.Group();
  const dynamic = new THREE.Group(); // animated / glowing parts, kept out of the static merge
  root.add(dynamic);
  const pools = new LightPools();
  const s = makeSurfaces();

  const { reflector, floorTiles } = addShell(root, dynamic, pools);
  addCity(dynamic);

  addReception(root, dynamic, s, pools);
  const racks = addServerRoom(root, dynamic, pools);
  addMeetingRoom(root, dynamic, s, pools);
  addNook(root, dynamic, s, pools);
  addCafe(root, dynamic, s, pools);
  const display = addMediaWall(root, dynamic, s, pools);
  const core = addLounge(root, dynamic, s, pools);
  addPingPong(root, -7.6, 7.9);

  // the pipeline, as an LED bar above the big screen
  const strip = makeStrip();
  const stripMesh = new THREE.Mesh(new THREE.PlaneGeometry(DISPLAY.width + 0.3, 0.84), glowMaterial(strip.tex, 1.5, true));
  stripMesh.position.set(DISPLAY.center.x, DISPLAY.center.y + DISPLAY.height / 2 + 0.52, DISPLAY.center.z);
  dynamic.add(stripMesh);

  // the team's carpet, desks and chairs
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(19.0, 9.0), surface(carpetTexture("#2f3545", 2.4, 19.0, 9.0), { rough: 1 }));
  carpet.rotation.x = -Math.PI / 2;
  place(root, noReflect(carpet), -2.3, 0.012, -0.95, false);
  const holos: Holo[] = [];
  WORKERS3.forEach((id, i) => {
    const d = DESKS3[id];
    holos.push(addDesk(root, dynamic, s, pools, id, d.x, d.z, i));
  });

  // plants and planters
  plant(root, 4.9, -6.6, 1.0, "fig");
  plant(root, -10.6, -6.5, 0.95, "snake");
  plant(root, 15.9, 9.3, 1.0, "tree");
  plant(root, -14.3, 9.9, 1.0, "fig");
  plant(root, 2.9, 9.9, 0.9, "snake");
  planterBox(root, -2.5, 1.9, 10.3);
  planterBox(root, 6.6, 12.6, 10.3);

  // floating dust in the lamplight
  const dust = makeDust();
  dynamic.add(dust.points);

  pools.build(dynamic);
  keep(reflector);
  keep(floorTiles);
  mergeStatic(root, "flatten");

  let flash = 0;
  let flashColor = new THREE.Color("#5eead4");
  let pulse = 0;
  let rackKey = -1;
  return {
    root,
    reflector,
    floorTiles,
    holos,
    strip,
    flashDisplay(color: string) {
      flash = 1;
      flashColor = new THREE.Color(color);
    },
    pulseCore() {
      pulse = 1;
    },
    setMemoryCount(n: number) {
      core.setCount(n);
    },
    update(dt: number, tms: number, activity: number) {
      const t = tms / 1000;
      flash = Math.max(0, flash - dt * 1.8);
      pulse = Math.max(0, pulse - dt * 1.5);
      display.edge.color.copy(display.base).lerp(flashColor, flash).multiplyScalar(1.4 + flash * 3.5);
      core.update(dt, t, pulse);
      dust.update(dt);
      const k = Math.floor(tms / 140);
      if (k !== rackKey) {
        rackKey = k;
        racks.draw(activity, k);
      }
    },
  };
}

// ---------------------------------------------------------------- particles

function makeDust() {
  const n = 220;
  const pos = new Float32Array(n * 3);
  const rnd = seeded(17);
  const top = FLOOR.wallH - 0.6;
  for (let i = 0; i < n; i++) pos.set([FLOOR.x0 + 1 + rnd() * (FLOOR.x1 - FLOOR.x0 - 2), 0.3 + rnd() * (top - 0.3), FLOOR.z0 + 1 + rnd() * (FLOOR.z1 - FLOOR.z0 - 2)], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.07, map: glowTexture(), color: new THREE.Color("#ffe9cc").multiplyScalar(1.2), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  points.frustumCulled = false;
  return {
    points,
    update(dt: number) {
      for (let i = 0; i < n; i++) {
        let y = pos[i * 3 + 1] + dt * (0.05 + (i % 7) * 0.015);
        if (y > top) y = 0.3;
        pos[i * 3 + 1] = y;
        pos[i * 3] += Math.sin(y * 2 + i) * dt * 0.04;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
