import * as THREE from "three";
import { AGENTS } from "@shared/agents";
import { shade } from "../sprites";
import type { Surfaces } from "./interior";
import { CHAIR_TOP, DESK, SEAT_BACK, type Worker3 } from "./layout3d";
import { ball, basic, box, canvas, canvasTexture, cyl, glowMaterial, place, rbox, rod, std } from "./materials";
import type { LightPools } from "./pools";
import { mix, type Holo } from "./screens";

// One workstation: an oak desk on a steel frame, a felt modesty panel in the
// agent's colour, a transparent display on a stand (showing their work), a
// keyboard, a desk lamp, and their chair.

export function addDesk(root: THREE.Group, dynamic: THREE.Group, s: Surfaces, pools: LightPools, id: Worker3, x: number, z: number, i: number): Holo {
  const color = AGENTS[id].color;
  const { w, d, h } = DESK;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  root.add(g);
  const frame = std("#1d2027", { rough: 0.45, metal: 0.6 });

  rbox(g, w, 0.1, d, 0.03, s.oak, 0, h, 0);
  for (const side of [-1, 1]) {
    const lx = side * (w / 2 - 0.14);
    for (const lz of [-d / 2 + 0.12, d / 2 - 0.12]) box(g, 0.07, h - 0.05, 0.07, frame, lx, (h - 0.05) / 2, lz);
    box(g, 0.08, 0.05, d - 0.1, frame, lx, 0.025, 0);
    box(g, 0.06, 0.06, d - 0.2, frame, lx, h - 0.08, 0, false);
  }
  box(g, w - 0.3, 0.06, 0.06, frame, 0, h - 0.1, -d / 2 + 0.15, false);
  rbox(g, w - 0.4, 0.55, 0.04, 0.02, std(mix(color, "#1a1d26", 0.55), { rough: 1 }), 0, h - 0.38, d / 2 - 0.13);
  // a thin LED line under the front edge, in the agent's colour
  place(dynamic, new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.025, 0.025), basic(color, 2)), x, h - 0.065, z + d / 2 - 0.03, false);

  // keyboard and mouse
  box(g, 1.0, 0.035, 0.34, s.keys, 0, h + 0.068, -0.25);
  ball(g, 0.07, std("#1c1f27", { rough: 0.5 }), 0.68, h + 0.07, -0.22, 1, 0.5, 1.4);

  // mug and notebook
  const mugs = ["#f472b6", "#fbbf24", "#60a5fa", "#a78bfa", "#34d399", "#e5e7eb"];
  cyl(g, 0.11, 0.095, 0.2, std(mugs[i], { rough: 0.3 }), w / 2 - 0.3, h + 0.15, 0.35);
  rbox(g, 0.42, 0.04, 0.58, 0.02, std(shade(color, -0.2), { rough: 0.6 }), w / 2 - 0.72, h + 0.07, 0.05).rotation.y = -0.2;

  // desk lamp at the back right, its head over the notebook
  const lamp = std("#24272f", { rough: 0.4, metal: 0.6 });
  const base = new THREE.Vector3(x + w / 2 - 0.22, h + 0.05, z - 0.52);
  const elbow = new THREE.Vector3(base.x - 0.12, h + 0.82, base.z + 0.08);
  const head = new THREE.Vector3(base.x - 0.42, h + 0.95, base.z + 0.42);
  cyl(root, 0.13, 0.14, 0.04, lamp, base.x, base.y + 0.02, base.z, 20);
  rod(root, base, elbow, 0.02, lamp, true, 6);
  rod(root, elbow, head, 0.02, lamp, true, 6);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.15, 0.2, 18, 1, true), lamp);
  cone.material.side = THREE.DoubleSide;
  place(root, cone, head.x, head.y - 0.06, head.z).rotation.set(0.35, 0, 0.3);
  place(dynamic, new THREE.Mesh(new THREE.CircleGeometry(0.13, 18).rotateX(Math.PI / 2), basic("#ffe6c2", 2.4)), head.x + 0.02, head.y - 0.15, head.z + 0.03, false);
  pools.add(head.x + 0.05, h + 0.056, head.z + 0.12, 0.7, "#ffd9a8", 0.35);

  // transparent display on an aluminium stand, angled toward the room
  const alu = std("#c3c9d2", { rough: 0.3, metal: 0.85 });
  const mon = new THREE.Group();
  mon.position.set(x - 0.98, 0, z + 0.12);
  mon.rotation.y = 0.35;
  root.add(mon);
  const pw = 1.5;
  const ph = 0.94;
  const py = h + 0.32 + ph / 2;
  rbox(mon, 0.46, 0.025, 0.26, 0.01, alu, 0, h + 0.065, -0.04);
  box(mon, 0.05, 0.3, 0.03, alu, 0, h + 0.2, -0.04);
  box(mon, pw + 0.04, 0.045, 0.06, alu, 0, py - ph / 2 - 0.02, 0);
  for (const sx of [-1, 1]) box(mon, 0.018, ph, 0.02, alu, sx * (pw / 2 + 0.01), py, 0, false);
  box(mon, pw + 0.04, 0.018, 0.02, alu, 0, py + ph / 2 + 0.01, 0, false);
  const c = canvas(320, 200);
  const tex = canvasTexture(c);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), glowMaterial(tex, 2.2, true));
  panel.position.set(x - 0.98, py, z + 0.12);
  panel.rotation.y = 0.35;
  dynamic.add(panel);

  // chair (both robots and people sit at their desks)
  const seatZ = z - SEAT_BACK - 0.02;
  const chair = new THREE.Group();
  chair.position.set(x, 0, seatZ);
  root.add(chair);
  const cushion = std(shade(color, -0.3), { rough: 0.95 });
  const mesh = std("#22252d", { rough: 0.8 });
  rbox(chair, 1.05, 0.14, 0.95, 0.06, cushion, 0, CHAIR_TOP - 0.07, 0);
  rbox(chair, 1.05, 1.1, 0.12, 0.06, mesh, 0, 1.25, -0.53).rotation.x = -0.08;
  rbox(chair, 0.85, 0.75, 0.06, 0.05, cushion, 0, 1.3, -0.46).rotation.x = -0.08;
  const metal = std("#2b2f3d", { rough: 0.4, metal: 0.6 });
  cyl(chair, 0.05, 0.05, 0.52, metal, 0, 0.3, 0, 10);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    rbox(chair, 0.52, 0.05, 0.08, 0.02, metal, Math.cos(a) * 0.24, 0.06, Math.sin(a) * 0.24).rotation.y = -a;
    ball(chair, 0.045, metal, Math.cos(a) * 0.48, 0.045, Math.sin(a) * 0.48);
  }

  return { id, ctx: c.getContext("2d")!, tex, key: "" };
}
