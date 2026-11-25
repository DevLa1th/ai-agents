import * as THREE from "three";
import { AGENTS } from "@shared/agents";
import type { AgentId, AgentStatus } from "@shared/types";
import { shade } from "../sprites";
import { ball, capsule, cyl, place, rbox, std } from "./materials";
import { keep, mergeStatic } from "./merge";

// Chibi-style characters built from rounded shapes. Each agent gets a role
// accessory so they're recognisable at a glance, and a face that reacts to
// what they're doing.

const HIP = 0.95;
/** Characters are modelled ~2.7 tall, then scaled up so they read well in the room. */
const SCALE = 1.5;
/** How far the hips drop (in model units) when sitting on a chair whose seat top is at ~0.66. */
export const SEAT_DROP = 0.36;
const HEAD_Y = 1.86;

export interface Avatar {
  kind: "human";
  id: AgentId;
  root: THREE.Group;
  model: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Mesh[];
  shines: THREE.Mesh[];
  brows: THREE.Mesh[];
  smile: THREE.Mesh;
  mouthOpen: THREE.Mesh;
  armL: THREE.Group;
  armR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  thighL: THREE.Group;
  thighR: THREE.Group;
  shinL: THREE.Group;
  shinR: THREE.Group;
  icon: THREE.Sprite;
  headTop: THREE.Object3D;
  feet: THREE.Object3D;
  // animation state
  heading: number;
  seat: number;
  walk: number;
  phase: number;
  t: number;
  blinkOffset: number;
  iconKey: string;
}

const LONG_SLEEVES: Record<AgentId, boolean> = { lead: true, design: false, code: true, security: true, visual: false, qa: false, docs: true };

export function buildAvatar(id: AgentId): Avatar {
  const look = AGENTS[id].look;
  const skin = std(look.skin, { rough: 0.55 });
  const skinDark = std(shade(look.skin, -0.14), { rough: 0.6 });
  const shirt = std(look.shirt, { rough: 0.85 });
  const shirtDark = std(shade(look.shirt, -0.3), { rough: 0.85 });
  const shirtLight = std(shade(look.shirt, 0.4), { rough: 0.85 });
  const pants = std(look.pants, { rough: 0.9 });
  const hair = std(look.hair, { rough: 0.6 });
  const hairDark = std(shade(look.hair, -0.35), { rough: 0.7 });
  const shoe = std("#2b2d3a", { rough: 0.45 });
  const ink = std("#1b1b2a", { rough: 0.25 });
  const white = std("#ffffff", { rough: 0.2, emissive: "#ffffff", glow: 0.5 });

  const root = new THREE.Group();
  root.scale.setScalar(SCALE);
  const model = new THREE.Group();
  root.add(model);

  // legs
  const leg = (side: number) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.21, HIP, 0);
    capsule(thigh, 0.15, 0.2, pants, 0, -0.22, 0);
    const shin = new THREE.Group();
    shin.position.set(0, -0.44, 0);
    capsule(shin, 0.14, 0.18, pants, 0, -0.2, 0);
    rbox(shin, 0.3, 0.16, 0.44, 0.07, shoe, 0, -0.4, 0.07);
    thigh.add(shin);
    model.add(thigh);
    return { thigh, shin };
  };
  const legL = leg(-1);
  const legR = leg(1);

  // body
  rbox(model, 0.94, 0.86, 0.62, 0.26, shirt, 0, HIP + 0.4, 0, true, 3);
  rbox(model, 0.9, 0.24, 0.58, 0.1, pants, 0, HIP + 0.02, 0);
  cyl(model, 0.13, 0.14, 0.16, skin, 0, 1.82, 0);

  // arms
  const arm = (side: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.58, 1.68, 0);
    capsule(shoulder, 0.125, 0.2, shirt, 0, -0.18, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.38, 0);
    capsule(elbow, 0.115, 0.16, LONG_SLEEVES[id] ? shirt : skin, 0, -0.15, 0);
    ball(elbow, 0.13, skin, 0, -0.34, 0);
    shoulder.add(elbow);
    model.add(shoulder);
    return { shoulder, elbow };
  };
  const armL = arm(-1);
  const armR = arm(1);

  // head and face (front of the face is at z ≈ +0.43)
  const head = new THREE.Group();
  head.position.set(0, HEAD_Y, 0);
  model.add(head);
  rbox(head, 0.94, 0.88, 0.86, 0.34, skin, 0, 0.44, 0, true, 4);
  ball(head, 0.1, skin, -0.47, 0.42, 0, 0.6, 1, 1);
  ball(head, 0.1, skin, 0.47, 0.42, 0, 0.6, 1, 1);
  const eyes = [-0.19, 0.19].map((x) => ball(head, 1, ink, x, 0.45, 0.41, 0.075, 0.105, 0.05, false));
  eyes.forEach((e) => (e.userData.sy = 0.105));
  const shines = [-0.19, 0.19].map((x) => ball(head, 0.026, white, x + 0.03, 0.49, 0.455, 1, 1, 1, false));
  const brows = [-0.19, 0.19].map((x) => rbox(head, 0.17, 0.045, 0.04, 0.02, hairDark, x, 0.62, 0.42, false));
  ball(head, 0.045, skinDark, 0, 0.36, 0.445, 1, 1, 1, false);
  const blush = std("#ff8fa3", { rough: 0.9, opacity: 0.55 });
  [-0.3, 0.3].forEach((x) => place(head, new THREE.Mesh(new THREE.CircleGeometry(0.075, 18), blush), x, 0.31, 0.436, false));
  const smile = place(head, new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 16, Math.PI), std("#6b2433", { rough: 0.5 })), 0, 0.27, 0.43, false);
  smile.rotation.z = Math.PI;
  const mouthOpen = ball(head, 1, std("#5b1a24", { rough: 0.5 }), 0, 0.25, 0.425, 0.085, 0.06, 0.03, false);
  mouthOpen.visible = false;

  addHair(head, look.hairStyle, hair, hairDark);
  addAccessories(id, model, head, armR.elbow, { shirt, shirtDark, shirtLight, hair, ink });

  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
  icon.visible = false;
  icon.position.set(0, 3.3, 0);
  icon.scale.set(0.6, 0.6, 1);
  model.add(icon);

  const headTop = new THREE.Object3D();
  headTop.position.set(0, 3.0, 0);
  model.add(headTop);
  const feet = new THREE.Object3D();
  feet.position.set(0, 0, 0.35);
  root.add(feet);

  root.userData.agent = id;
  root.traverse((o) => (o.userData.agent = id));
  // the face animates part by part; everything else can be baked together
  [...eyes, ...shines, ...brows, smile, mouthOpen].forEach(keep);
  mergeStatic(root, "local");

  return {
    kind: "human", id, root, model, head, eyes, shines, brows, smile, mouthOpen,
    armL: armL.shoulder, armR: armR.shoulder, elbowL: armL.elbow, elbowR: armR.elbow,
    thighL: legL.thigh, thighR: legR.thigh, shinL: legL.shin, shinR: legR.shin,
    icon, headTop, feet,
    heading: 0, seat: id === "lead" ? 0 : 1, walk: 0, phase: 0, t: 0,
    blinkOffset: (id.charCodeAt(0) * 0.37) % 3, iconKey: "",
  };
}

function addHair(head: THREE.Group, style: string, hair: THREE.Material, dark: THREE.Material) {
  const cap = () => rbox(head, 1.0, 0.44, 0.94, 0.2, hair, 0, 0.76, -0.03, true, 3);
  const back = (h: number, y: number) => rbox(head, 0.98, h, 0.32, 0.14, hair, 0, y, -0.32);
  const fringe = (tilt = 0) => {
    const f = rbox(head, 0.9, 0.2, 0.22, 0.09, hair, 0.02, 0.73, 0.33);
    f.rotation.z = tilt;
    return f;
  };
  switch (style) {
    case "short":
      cap();
      back(0.6, 0.5);
      fringe(0.12);
      break;
    case "long":
      cap();
      back(1.25, 0.22);
      rbox(head, 0.17, 0.95, 0.34, 0.08, hair, -0.49, 0.3, 0.08);
      rbox(head, 0.17, 0.95, 0.34, 0.08, hair, 0.49, 0.3, 0.08);
      fringe(-0.15);
      break;
    case "bun":
      cap();
      back(0.6, 0.5);
      ball(head, 0.24, hair, 0, 1.04, -0.2);
      ball(head, 0.1, dark, 0, 0.92, -0.2, 1.4, 0.6, 1.4);
      fringe(0);
      break;
    case "spiky": {
      cap();
      back(0.5, 0.55);
      const spikes: Array<[number, number, number, number, number]> = [
        [-0.3, 0.98, 0.15, 0.3, 0.25],
        [0, 1.04, 0.2, 0, 0.35],
        [0.3, 0.98, 0.15, -0.3, 0.25],
        [-0.18, 0.98, -0.2, 0.25, -0.35],
        [0.18, 0.98, -0.2, -0.25, -0.35],
      ];
      for (const [x, y, z, rz, rx] of spikes) {
        const s = place(head, new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 7), hair), x, y, z);
        s.rotation.set(rx, 0, rz);
      }
      fringe(0);
      break;
    }
    default:
      break; // bald (Quinn wears a cap, added as an accessory)
  }
}

interface Mats {
  shirt: THREE.Material;
  shirtDark: THREE.Material;
  shirtLight: THREE.Material;
  hair: THREE.Material;
  ink: THREE.Material;
}

function addAccessories(id: AgentId, model: THREE.Group, head: THREE.Group, handR: THREE.Group, m: Mats) {
  switch (id) {
    case "lead": {
      // blazer with a white shirt, and a clipboard
      rbox(model, 0.3, 0.46, 0.05, 0.02, std("#f8fafc", { rough: 0.7 }), 0, 1.56, 0.3);
      const lapel = (side: number) => {
        const l = rbox(model, 0.12, 0.44, 0.05, 0.02, m.shirtDark, side * 0.15, 1.58, 0.31);
        l.rotation.z = side * -0.35;
      };
      lapel(-1);
      lapel(1);
      rbox(handR, 0.36, 0.48, 0.04, 0.02, std("#c69c6d", { rough: 0.7 }), 0, -0.42, 0.16);
      rbox(handR, 0.3, 0.38, 0.01, 0.01, std("#f8fafc", { rough: 0.9 }), 0, -0.44, 0.185);
      break;
    }
    case "design": {
      // beret
      const beret = cyl(head, 0.48, 0.5, 0.12, std("#312e81", { rough: 0.9 }), 0.06, 1.0, -0.02);
      beret.rotation.z = 0.22;
      ball(head, 0.05, std("#312e81", { rough: 0.9 }), 0.16, 1.08, -0.02);
      break;
    }
    case "code": {
      // hoodie: hood, pocket and drawstrings, plus headphones
      rbox(model, 0.74, 0.36, 0.32, 0.15, m.shirtDark, 0, 1.78, -0.3);
      rbox(model, 0.58, 0.24, 0.06, 0.06, m.shirtDark, 0, 1.12, 0.31);
      const cord = std("#f1f5f9", { rough: 0.8 });
      cyl(model, 0.018, 0.018, 0.24, cord, -0.1, 1.6, 0.32, 6);
      cyl(model, 0.018, 0.018, 0.24, cord, 0.1, 1.6, 0.32, 6);
      const phones = std("#111827", { rough: 0.4, metal: 0.3 });
      const band = place(head, new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 24, Math.PI), phones), 0, 0.5, 0);
      band.rotation.y = Math.PI / 2;
      const cup = std("#2563eb", { rough: 0.4 });
      [-0.52, 0.52].forEach((x) => {
        const c = cyl(head, 0.16, 0.16, 0.12, cup, x, 0.44, 0, 18);
        c.rotation.z = Math.PI / 2;
      });
      break;
    }
    case "security": {
      // gold badge and a beard
      const badge = cyl(model, 0.085, 0.085, 0.03, std("#f5c542", { rough: 0.3, metal: 0.8 }), 0.23, 1.55, 0.32, 6);
      badge.rotation.x = Math.PI / 2;
      rbox(model, 0.94, 0.08, 0.64, 0.04, m.shirtDark, 0, 1.18, 0);
      rbox(head, 0.72, 0.3, 0.2, 0.1, m.hair, 0, 0.14, 0.36);
      rbox(head, 0.36, 0.07, 0.08, 0.03, m.hair, 0, 0.32, 0.44);
      break;
    }
    case "visual": {
      // a camera on a neck strap
      const strap = place(model, new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 16, Math.PI), std("#1c1917", { rough: 0.8 })), 0, 1.7, 0.32, false);
      strap.rotation.set(-0.15, 0, Math.PI);
      const body = std("#1f2230", { rough: 0.4, metal: 0.4 });
      rbox(model, 0.3, 0.2, 0.12, 0.03, body, 0, 1.38, 0.36);
      const lens = cyl(model, 0.07, 0.08, 0.08, std("#c0c4cc", { rough: 0.2, metal: 0.9 }), 0.02, 1.38, 0.45, 18);
      lens.rotation.x = Math.PI / 2;
      break;
    }
    case "qa": {
      // cap, lanyard and badge
      const capMat = std("#c2410c", { rough: 0.8 });
      ball(head, 0.5, capMat, 0, 0.66, -0.02, 1, 0.62, 0.98);
      const brim = cyl(head, 0.32, 0.32, 0.04, capMat, 0, 0.66, 0.46, 20);
      brim.scale.set(1.15, 1, 0.75);
      rbox(head, 0.14, 0.1, 0.06, 0.03, std("#fdba74", { rough: 0.7 }), 0, 0.9, 0.38);
      const lanyard = place(model, new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 6, 16, Math.PI), std("#1d4ed8", { rough: 0.7 })), 0, 1.72, 0.32, false);
      lanyard.rotation.set(-0.15, 0, Math.PI);
      rbox(model, 0.2, 0.26, 0.03, 0.02, std("#f8fafc", { rough: 0.6 }), 0, 1.4, 0.33);
      rbox(model, 0.14, 0.05, 0.01, 0.01, std("#fb923c", { rough: 0.6 }), 0, 1.46, 0.35, false);
      break;
    }
    case "docs": {
      // sweater stripe and round glasses
      rbox(model, 0.96, 0.12, 0.64, 0.06, m.shirtLight, 0, 1.42, 0);
      const frame = std("#3f2a1d", { rough: 0.4 });
      [-0.19, 0.19].forEach((x) => place(head, new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 20), frame), x, 0.46, 0.45, false));
      rbox(head, 0.1, 0.025, 0.02, 0.01, frame, 0, 0.48, 0.46, false);
      break;
    }
  }
}

export interface PoseInput {
  seat: number;
  walk: number;
  status: AgentStatus;
  paused: boolean;
  reduced: boolean;
  /** Extra head turn, e.g. toward a visiting teammate. */
  lookYaw: number;
}

/** Apply the body pose and facial expression for this frame. */
export function poseAvatar(av: Avatar, p: PoseInput) {
  const { seat, walk } = p;
  const t = av.t;
  const live = !p.paused && !p.reduced;
  const active = p.status === "working" || p.status === "thinking" || p.status === "talking";

  const bob = live ? Math.sin(t * (active ? 5 : 1.7)) * (active ? 0.02 : 0.015) : 0;
  av.model.position.y = -SEAT_DROP * seat + bob + Math.abs(Math.sin(av.phase)) * 0.05 * walk;

  // legs
  const swing = Math.sin(av.phase) * 0.7 * walk;
  av.thighL.rotation.x = lerp(-swing, -Math.PI / 2, seat);
  av.thighR.rotation.x = lerp(swing, -Math.PI / 2, seat);
  av.shinL.rotation.x = lerp(Math.max(0, Math.sin(av.phase + 1.2)) * 0.9 * walk, Math.PI / 2, seat);
  av.shinR.rotation.x = lerp(Math.max(0, -Math.sin(av.phase + 1.2)) * 0.9 * walk, Math.PI / 2, seat);

  // arms: walking swing, or reaching for the laptop when seated
  const typing = p.status === "working" && live ? 1 : 0;
  const wob = Math.sin(t * 18) * 0.12 * typing;
  const armSwing = Math.sin(av.phase) * 0.6 * walk;
  let sL = lerp(armSwing, -1.05 + wob, seat);
  let sR = lerp(-armSwing, -1.05 - wob, seat);
  let eL = lerp(-0.2 * walk, -0.35, seat);
  let eR = lerp(-0.2 * walk, -0.35, seat);
  let zL = lerp(-0.08, 0.12, seat);
  let zR = lerp(0.08, -0.12, seat);
  if (av.id === "lead" && seat < 0.5) {
    sR = -0.75;
    eR = -1.1; // holding the clipboard up
    zR = -0.2;
  }
  if (p.status === "done" && !p.paused) {
    const cheer = live ? Math.sin(t * 7) * 0.2 : 0;
    sL = -2.9 + cheer;
    sR = -2.9 - cheer;
    eL = eR = -0.2;
    zL = -0.25;
    zR = 0.25;
  } else if (p.status === "thinking" && live) {
    sR = -1.05;
    eR = -1.95; // hand to chin
    zR = -0.45;
  } else if (p.status === "talking" && live && seat < 0.5 && av.id !== "lead") {
    sR = -1.0 + Math.sin(t * 8) * 0.3;
    eR = -0.6;
  }
  av.armL.rotation.set(sL, 0, zL);
  av.armR.rotation.set(sR, 0, zR);
  av.elbowL.rotation.x = eL;
  av.elbowR.rotation.x = eR;

  // head
  let yaw = p.lookYaw;
  let pitch = 0;
  let roll = 0;
  if (live) {
    if (p.status === "talking") pitch = Math.sin(t * 10) * 0.06;
    else if (p.status === "thinking") {
      roll = 0.16;
      yaw += Math.sin(t * 1.3) * 0.2;
      pitch = -0.12;
    } else if (p.status === "blocked") yaw += Math.sin(t * 12) * 0.3;
    else if (p.status === "working") pitch = 0.18; // looking down at the laptop
    else yaw += Math.sin(t * 0.6 + av.blinkOffset) * 0.18; // idle glance around
  }
  av.head.rotation.set(pitch, yaw, roll);

  // face
  const blink = live && (t + av.blinkOffset) % 3.6 < 0.13;
  const sleepy = p.paused;
  const eyeSy = blink || sleepy ? 0.015 : 0.105;
  av.eyes.forEach((e) => {
    e.scale.y = eyeSy;
    e.position.y = p.status === "thinking" ? 0.47 : 0.45;
  });
  av.shines.forEach((s) => (s.visible = eyeSy > 0.05));

  const [bL, bR] = av.brows;
  bL.position.y = bR.position.y = 0.62;
  bL.rotation.z = bR.rotation.z = 0;
  if (p.status === "blocked") {
    bL.rotation.z = -0.35;
    bR.rotation.z = 0.35;
    bL.position.y = bR.position.y = 0.6;
  } else if (p.status === "thinking") {
    bR.position.y = 0.66;
    bR.rotation.z = -0.15;
  } else if (p.status === "waiting" || p.status === "done") {
    bL.position.y = bR.position.y = 0.65;
  }

  const talking = p.status === "talking" && live;
  const cheering = p.status === "done" && !p.paused;
  av.mouthOpen.visible = talking || cheering;
  av.smile.visible = !av.mouthOpen.visible;
  if (talking) av.mouthOpen.scale.y = 0.03 + Math.abs(Math.sin(t * 13)) * 0.05;
  else if (cheering) av.mouthOpen.scale.y = 0.07;
  if (p.status === "blocked") {
    av.smile.rotation.z = 0; // frown
    av.smile.position.y = 0.24;
    av.smile.scale.x = 0.8;
  } else {
    av.smile.rotation.z = Math.PI;
    av.smile.position.y = 0.27;
    av.smile.scale.x = p.status === "thinking" ? 0.55 : 1;
  }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
