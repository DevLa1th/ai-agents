import * as THREE from "three";
import { AGENTS } from "@shared/agents";
import type { AgentId, AgentStatus } from "@shared/types";
import { CHAIR_TOP, DESK } from "./layout3d";
import { canvas, canvasTexture, cyl, place, rbox, std } from "./materials";
import { keep, mergeStatic } from "./merge";

// Robot agents: glossy pearl shells, a curved glass visor with an animated LED
// face, floating hands, an antenna that shows their status, and stubby legs
// with glowing knees that walk them around the office. Each one carries the
// gear of their role.

export const ROBOT_SCALE = 1.75;
const HIP_Y = 0.1; // hip joints sit inside the bottom of the body
const LEG = 0.2; // thigh and shin length
const FOOT_H = 0.09;
const STAND_Y = 2 * LEG + FOOT_H / 2 - HIP_Y; // torso height with the feet on the floor
const SEAT_Y = CHAIR_TOP / ROBOT_SCALE; // torso resting on the chair seat
const HEAD_Y = 1.47;
const PHI0 = Math.PI / 2 - 0.85; // visor patch on the head sphere
const PHI_LEN = 1.7;
const THETA0 = Math.PI / 2 - 0.5;
const THETA_LEN = 1.0;
const HEAD_SCALE = new THREE.Vector3(1.12, 0.94, 1.04);
/** Hand height (in torso space) that rests just above the desk top while seated. */
const DESK_HANDS = DESK.h / ROBOT_SCALE - SEAT_Y + 0.08;

export type Expression = "idle" | "work" | "think" | "talk" | "wait" | "blocked" | "love" | "sleep";

export interface Robot {
  kind: "robot";
  id: AgentId;
  root: THREE.Group;
  model: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  handL: THREE.Group;
  handR: THREE.Group;
  icon: THREE.Sprite;
  headTop: THREE.Object3D;
  feet: THREE.Object3D;
  tip: THREE.MeshBasicMaterial;
  thighL: THREE.Group;
  thighR: THREE.Group;
  shinL: THREE.Group;
  shinR: THREE.Group;
  face: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; key: string };
  // animation state
  heading: number;
  seat: number;
  walk: number;
  phase: number;
  t: number;
  blinkOffset: number;
  iconKey: string;
  hl: THREE.Vector3;
  hr: THREE.Vector3;
}

const shell = () => new THREE.MeshPhysicalMaterial({ color: "#eef1f8", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, fog: false });

export function buildRobot(id: AgentId): Robot {
  const color = AGENTS[id].color;
  const pearl = shell();
  const body = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.08), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15, fog: false });
  const dark = new THREE.MeshPhysicalMaterial({ color: "#11131c", roughness: 0.35, metalness: 0.6, fog: false });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#03050b", roughness: 0.06, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, fog: false });
  const glow = (mult: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(mult), fog: false });

  const root = new THREE.Group();
  root.scale.setScalar(ROBOT_SCALE);
  const model = new THREE.Group();
  root.add(model);
  const torso = new THREE.Group(); // body, head and hands; rides on the legs
  torso.position.y = SEAT_Y;
  model.add(torso);

  // ---- body: a glossy egg with a glowing waist band and a role emblem
  const profile = [
    [0.0, 0.0], [0.2, 0.015], [0.34, 0.09], [0.43, 0.24], [0.475, 0.44], [0.465, 0.62], [0.41, 0.78], [0.3, 0.9], [0.15, 0.97], [0.0, 0.99],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const bodyMesh = place(torso, new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(28), 40), body));
  bodyMesh.scale.z = 0.86;
  const band = place(torso, new THREE.Mesh(new THREE.TorusGeometry(0.437, 0.022, 10, 48), glow(2.6)), 0, 0.27, 0, false);
  band.rotation.x = Math.PI / 2;
  band.scale.y = 0.86;
  const emblem = place(torso, new THREE.Mesh(new THREE.CircleGeometry(0.13, 32), new THREE.MeshBasicMaterial({ map: emblemTexture(id), transparent: true, fog: false })), 0, 0.6, 0.405, false);
  (emblem.material as THREE.MeshBasicMaterial).color.setScalar(1.8);
  emblem.rotation.x = -0.12;

  // ---- legs: metal thighs, glowing knees, pearl shins and chunky feet
  const leg = (side: number) => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.19, HIP_Y, 0);
    place(thigh, new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 12), dark));
    cyl(thigh, 0.075, 0.07, LEG, dark, 0, -LEG / 2, 0, 14);
    const shin = new THREE.Group();
    shin.position.y = -LEG;
    thigh.add(shin);
    place(shin, new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), glow(2.4)), 0, 0, 0, false);
    cyl(shin, 0.08, 0.098, LEG - 0.05, pearl, 0, -LEG / 2 + 0.01, 0, 16);
    rbox(shin, 0.24, FOOT_H, 0.34, 0.045, pearl, 0, -LEG, 0.05);
    place(shin, new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.012, 0.28), glow(2.2)), 0, -LEG - FOOT_H / 2 - 0.002, 0.05, false);
    torso.add(thigh);
    return { thigh, shin };
  };
  const legL = leg(-1);
  const legR = leg(1);

  // ---- neck and head
  cyl(torso, 0.1, 0.12, 0.12, dark, 0, 1.02, 0, 16);
  const head = new THREE.Group();
  head.position.y = HEAD_Y;
  torso.add(head);
  const skull = place(head, new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), pearl));
  skull.scale.copy(HEAD_SCALE);
  const visorGeo = new THREE.SphereGeometry(0.5, 40, 20, PHI0, PHI_LEN, THETA0, THETA_LEN);
  const visor = place(head, new THREE.Mesh(visorGeo, glass), 0, 0, 0, false);
  visor.scale.copy(HEAD_SCALE).multiplyScalar(1.012);
  const fc = canvas(256, 128);
  const ftex = canvasTexture(fc);
  const faceMat = new THREE.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false, fog: false });
  faceMat.color.setScalar(2.2); // bright enough to bloom
  const faceMesh = place(head, new THREE.Mesh(visorGeo, faceMat), 0, 0, 0, false);
  faceMesh.scale.copy(HEAD_SCALE).multiplyScalar(1.02);
  faceMesh.renderOrder = 2;

  // ear pods with glowing rings
  const big = id === "code"; // Kai's pods are big headphone cups
  for (const side of [-1, 1]) {
    const pod = cyl(head, big ? 0.19 : 0.13, big ? 0.19 : 0.13, big ? 0.16 : 0.12, big ? dark : body, side * (big ? 0.6 : 0.565), 0, 0, 28);
    pod.rotation.z = Math.PI / 2;
    const halo = place(head, new THREE.Mesh(new THREE.TorusGeometry(big ? 0.13 : 0.08, 0.02, 8, 28), glow(3)), side * (big ? 0.685 : 0.628), 0, 0, false);
    halo.rotation.y = Math.PI / 2;
  }

  // antenna with a status light
  const antenna = new THREE.Group();
  antenna.position.set(0.12, 0.44, -0.05);
  antenna.rotation.z = -0.18;
  head.add(antenna);
  cyl(antenna, 0.018, 0.024, 0.32, dark, 0, 0.16, 0, 8);
  const tip = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3), fog: false });
  keep(place(antenna, new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), tip), 0, 0.35, 0, false)); // changes colour with status

  // floating hands
  const hand = () => {
    const g = new THREE.Group();
    const m = place(g, new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), pearl));
    m.scale.set(1, 0.85, 1.15);
    const cuff = place(g, new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 24), glow(2.4)), 0, 0, -0.1, false);
    cuff.scale.set(1, 0.85, 1);
    torso.add(g);
    return g;
  };
  const handL = hand();
  const handR = hand();

  addGear(id, head, handR, torso, color);

  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false }));
  icon.visible = false;
  icon.scale.set(0.36, 0.36, 1);
  icon.position.set(0.6, HEAD_Y + 0.42, 0.15); // like a notification badge beside the head
  torso.add(icon);

  const headTop = new THREE.Object3D();
  headTop.position.set(0, HEAD_Y + 0.92, 0);
  torso.add(headTop);
  const feet = new THREE.Object3D();
  feet.position.set(0, 0, 0.3);
  root.add(feet);

  root.userData.agent = id;
  root.traverse((o) => (o.userData.agent = id));
  mergeStatic(root, "local"); // ~32 meshes down to ~15: they're drawn three times a frame

  return {
    kind: "robot", id, root, model, torso, head, handL, handR, icon, headTop, feet, tip,
    thighL: legL.thigh, thighR: legR.thigh, shinL: legL.shin, shinR: legR.shin,
    face: { ctx: fc.getContext("2d")!, tex: ftex, key: "" },
    heading: 0, seat: id === "lead" ? 0 : 1, walk: 0, phase: 0, t: Math.random() * 10,
    blinkOffset: (id.charCodeAt(0) * 0.71) % 4, iconKey: "",
    hl: new THREE.Vector3(-0.6, 0.5, 0.08), hr: new THREE.Vector3(0.6, 0.5, 0.08),
  };
}

function addGear(id: AgentId, head: THREE.Group, handR: THREE.Group, torso: THREE.Group, color: string) {
  switch (id) {
    case "lead": {
      // a glowing holo tablet
      const tab = new THREE.Group();
      tab.position.set(-0.05, 0.08, 0.18);
      tab.rotation.set(-0.9, 0.3, 0);
      handR.add(tab);
      rbox(tab, 0.46, 0.32, 0.03, 0.03, std("#1b1e2b", { rough: 0.3, metal: 0.5 }));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), new THREE.MeshBasicMaterial({ map: tabletTexture(), fog: false }));
      (scr.material as THREE.MeshBasicMaterial).color.setScalar(2);
      scr.position.z = 0.017;
      tab.add(scr);
      break;
    }
    case "design": {
      // beret and a glowing stylus
      // a soft squashed dome that hugs the top of the head, tilted to one side
      const felt = std("#312e81", { rough: 0.9 });
      const beret = place(head, new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 16), felt), 0.06, 0.34, -0.02);
      beret.scale.set(1.08, 0.36, 1.0);
      beret.rotation.z = -0.22;
      place(head, new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), felt), 0.02, 0.52, -0.02);
      const pen = new THREE.Group();
      pen.position.set(0.02, 0.02, 0.12);
      pen.rotation.x = 0.9;
      handR.add(pen);
      cyl(pen, 0.022, 0.022, 0.42, std("#f8fafc", { rough: 0.3 }), 0, 0.12, 0, 10);
      place(pen, new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3), fog: false })), 0, 0.34, 0, false);
      break;
    }
    case "code": {
      // headphone band (the cups are the big ear pods)
      const band = place(head, new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.045, 10, 40, Math.PI), new THREE.MeshPhysicalMaterial({ color: "#11131c", roughness: 0.35, metalness: 0.6, fog: false })), 0, 0.02, 0);
      band.rotation.y = Math.PI / 2;
      band.scale.y = 0.85;
      break;
    }
    case "security": {
      // peaked guard cap with a gold badge
      const navy = std("#1e293b", { rough: 0.6 });
      cyl(head, 0.5, 0.47, 0.2, navy, 0, 0.38, -0.02, 32);
      const top = cyl(head, 0.56, 0.5, 0.06, navy, 0, 0.5, -0.04, 32);
      top.scale.z = 0.95;
      const brim = rbox(head, 0.62, 0.035, 0.3, 0.015, std("#0f172a", { rough: 0.3 }), 0, 0.3, 0.42);
      brim.rotation.x = 0.28;
      const badge = cyl(head, 0.075, 0.075, 0.03, std("#f5c542", { rough: 0.25, metal: 0.9 }), 0, 0.4, 0.47, 6);
      badge.rotation.x = Math.PI / 2;
      break;
    }
    case "visual": {
      // a gold monocle over one eye, and a little camera for screenshots
      place(head, new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 10, 32), std("#e8c26a", { rough: 0.25, metal: 0.9 })), 0.17, 0.04, 0.56, false);
      const cam = new THREE.Group();
      cam.position.set(0.02, 0.06, 0.16);
      cam.rotation.set(-0.25, 0.2, 0);
      handR.add(cam);
      const body = std("#1f2230", { rough: 0.35, metal: 0.5 });
      rbox(cam, 0.36, 0.24, 0.16, 0.04, body);
      rbox(cam, 0.1, 0.06, 0.08, 0.02, body, -0.1, 0.14, 0);
      const lens = cyl(cam, 0.085, 0.095, 0.1, std("#c0c4cc", { rough: 0.2, metal: 0.9 }), 0.03, 0, 0.12, 24);
      lens.rotation.x = Math.PI / 2;
      place(cam, new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.2), fog: false })), 0.03, 0, 0.175, false);
      break;
    }
    case "qa": {
      // magnifying glass
      const mag = new THREE.Group();
      mag.position.set(0.02, 0.1, 0.16);
      mag.rotation.set(0.2, 0, 0);
      handR.add(mag);
      cyl(mag, 0.03, 0.03, 0.3, std("#7c2d12", { rough: 0.5 }), 0, -0.1, 0, 10);
      const rim = place(mag, new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 10, 32), std("#c0c4cc", { rough: 0.2, metal: 0.9 })), 0, 0.2, 0);
      rim.rotation.y = 0;
      place(mag, new THREE.Mesh(new THREE.CircleGeometry(0.15, 32), new THREE.MeshPhysicalMaterial({ color: "#bdeaff", roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false })), 0, 0.2, 0, false);
      break;
    }
    case "docs": {
      // round glasses over the visor, and a little book clipped to the body
      const frame = new THREE.MeshPhysicalMaterial({ color: "#3f2a1d", roughness: 0.3, metalness: 0.3, fog: false });
      for (const x of [-0.15, 0.15]) place(head, new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 10, 32), frame), x, 0.02, 0.56, false);
      rbox(head, 0.08, 0.02, 0.02, 0.008, frame, 0, 0.04, 0.575, false);
      const book = rbox(torso, 0.28, 0.36, 0.08, 0.02, std("#16a34a", { rough: 0.6 }), -0.42, 0.55, 0.12);
      book.rotation.set(0, 0.5, 0.15);
      break;
    }
  }
}

// ---------------------------------------------------------------- pose

export interface RobotPose {
  seat: number;
  walk: number;
  status: AgentStatus;
  paused: boolean;
  reduced: boolean;
  lookYaw: number;
  dt: number;
}

const STATUS_TIP: Partial<Record<AgentStatus, string>> = { waiting: "#fbbf24", blocked: "#ef4444", done: "#4ade80", thinking: "#ffffff" };
const v = new THREE.Vector3();

export function poseRobot(r: Robot, p: RobotPose) {
  const t = r.t;
  const live = !p.paused && !p.reduced;
  const color = AGENTS[r.id].color;
  const s = p.seat;

  // legs: a stride while walking (knee lifts on the forward swing); seated on the chair at the desk
  const stride = Math.sin(r.phase) * 0.55 * p.walk;
  r.thighL.rotation.x = THREE.MathUtils.lerp(stride, -Math.PI / 2, s);
  r.thighR.rotation.x = THREE.MathUtils.lerp(-stride, -Math.PI / 2, s);
  r.shinL.rotation.x = THREE.MathUtils.lerp(Math.max(0, Math.cos(r.phase)) * 0.8 * p.walk, Math.PI / 2, s);
  r.shinR.rotation.x = THREE.MathUtils.lerp(Math.max(0, -Math.cos(r.phase)) * 0.8 * p.walk, Math.PI / 2, s);

  // torso: standing on the legs or sitting, with a step bounce, a happy hop when done
  const breathe = live ? Math.sin(t * 2.2 + r.blinkOffset) * 0.012 : 0;
  const step = Math.abs(Math.sin(r.phase)) * 0.035 * p.walk;
  const hop = p.status === "done" && live ? Math.abs(Math.sin(t * 6)) * 0.12 * (1 - s * 0.7) : 0;
  r.torso.position.y = THREE.MathUtils.lerp(STAND_Y, SEAT_Y, s) + breathe + step + hop;
  r.torso.rotation.x = 0.08 * p.walk + (p.status === "working" && live ? 0.06 : 0);
  r.torso.rotation.z = live ? Math.sin(r.phase) * 0.05 * p.walk + Math.sin(t * 1.3 + r.blinkOffset) * 0.015 : 0;

  // hand targets in torso space
  const st = p.status;
  let L: [number, number, number] = [-0.6, 0.5 + (live ? Math.sin(t * 2) * 0.04 : 0), 0.1];
  let R: [number, number, number] = [0.6, 0.5 + (live ? Math.sin(t * 2 + 1) * 0.04 : 0), 0.1];
  if (p.walk > 0.3) {
    const sw = Math.sin(r.phase) * 0.22;
    L = [-0.58, 0.48, 0.05 + sw];
    R = [0.58, 0.48, 0.05 - sw];
  } else if (p.paused) {
    L = [-0.5, 0.22, 0.18];
    R = [0.5, 0.22, 0.18];
  } else if (st === "done") {
    const wave = live ? Math.sin(t * 9) * 0.12 : 0;
    L = [-0.62 + wave * 0.5, 1.95 + wave, 0.12];
    R = [0.62 - wave * 0.5, 1.95 - wave, 0.12];
  } else if (st === "blocked") {
    L = [-0.66, 1.45, 0.1];
    R = [0.66, 1.45, 0.1];
  } else if (st === "thinking") {
    L = [-0.14, 0.62, 0.48];
    R = [0.2, 1.06, 0.5];
  } else if (st === "waiting") {
    const b = live ? Math.sin(t * 3) * 0.03 : 0;
    L = [-0.11, 0.62 + b, 0.5];
    R = [0.11, 0.62 + b, 0.5];
  } else if (st === "talking") {
    const g = live ? Math.sin(t * 7) : 0;
    R = [0.5 + g * 0.06, 0.95 + g * 0.12, 0.38];
  } else if (st === "working" && s > 0.5) {
    const tap = live ? 1 : 0;
    L = [-0.26, DESK_HANDS + Math.max(0, Math.sin(t * 18)) * 0.06 * tap, 0.6];
    R = [0.26, DESK_HANDS + Math.max(0, Math.sin(t * 18 + Math.PI)) * 0.06 * tap, 0.6];
  } else if (s > 0.5) {
    L = [-0.34, DESK_HANDS, 0.5];
    R = [0.34, DESK_HANDS, 0.5];
  }
  const k = p.reduced ? 1 : Math.min(1, p.dt * 10);
  r.hl.lerp(v.set(...L), k);
  r.hr.lerp(v.set(...R), k);
  r.handL.position.copy(r.hl);
  r.handR.position.copy(r.hr);
  r.handL.rotation.set(st === "working" ? 0.6 : 0.2, 0, 0.2);
  r.handR.rotation.set(st === "working" ? 0.6 : 0.2, 0, -0.2);

  // head
  let yaw = p.lookYaw;
  let pitch = 0;
  let roll = 0;
  if (live) {
    if (st === "talking") pitch = Math.sin(t * 9) * 0.05;
    else if (st === "thinking") {
      roll = 0.14;
      pitch = -0.12;
    } else if (st === "blocked") yaw += Math.sin(t * 11) * 0.25;
    else if (st === "working") pitch = 0.2;
    else if (st === "done") roll = Math.sin(t * 5) * 0.12;
    else yaw += Math.sin(t * 0.5 + r.blinkOffset) * 0.22;
  } else if (p.paused) pitch = 0.28;
  r.head.rotation.set(pitch, yaw, roll);

  // antenna light
  const tipColor = p.paused ? "#3b82f6" : STATUS_TIP[st] ?? color;
  const pulse = live ? (st === "waiting" || st === "blocked" ? (Math.sin(t * 8) > 0 ? 1 : 0.25) : 0.75 + Math.sin(t * 4) * 0.25) : 0.6;
  r.tip.color.set(tipColor).multiplyScalar(1 + 2.2 * pulse);

  // face
  const expr: Expression = p.paused ? "sleep" : st === "talking" ? "talk" : st === "thinking" ? "think" : st === "working" ? "work" : st === "waiting" ? "wait" : st === "blocked" ? "blocked" : st === "done" ? "love" : "idle";
  drawFace(r, expr, live ? t : 0, live);
}

// ---------------------------------------------------------------- face

function drawFace(r: Robot, expr: Expression, t: number, live: boolean) {
  const blink = live && (t + r.blinkOffset) % 3.8 < 0.12;
  const lookX = expr === "idle" && live ? Math.round(Math.sin(t * 0.5 + r.blinkOffset) * 9) : 0;
  let frame = 0;
  if (expr === "talk") frame = Math.floor(t * 12);
  else if (expr === "think") frame = Math.floor(t * 14) % 16;
  else if (expr === "blocked") frame = Math.floor(t * 4) % 2;
  else if (expr === "love") frame = Math.floor(t * 4) % 2;
  else if (expr === "sleep") frame = Math.floor(t * 2) % 3;
  else if (expr === "work") frame = Math.floor(t * 3) % 6;
  const key = `${expr}:${blink}:${lookX}:${frame}`;
  if (r.face.key === key) return;
  r.face.key = key;

  const ctx = r.face.ctx;
  const color = expr === "blocked" ? "#ff5a5a" : AGENTS[r.id].color;
  ctx.clearRect(0, 0, 256, 128);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const ex = [92 + lookX, 164 + lookX];
  const ey = 56;

  const pill = (x: number, y: number, w: number, h: number) => {
    const rr = Math.min(w, h) / 2;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, rr);
    ctx.fill();
  };
  const cheeks = () => {
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#ff7ac8";
    for (const x of [64, 192]) {
      ctx.beginPath();
      ctx.ellipse(x, 84, 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  switch (expr) {
    case "idle":
      ex.forEach((x) => pill(x, ey, 22, blink ? 4 : 36));
      cheeks();
      break;
    case "work": {
      ex.forEach((x) => pill(x, ey + 10, 30, blink ? 4 : 16));
      // a little progress bar under the eyes
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(98, 96);
      ctx.lineTo(98 + 12 * (frame + 1), 96);
      ctx.stroke();
      break;
    }
    case "think": {
      pill(ex[0] + 8, ey - 8, 22, blink ? 4 : 32);
      // the other eye is a loading spinner
      ctx.lineWidth = 7;
      const a = (frame / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(ex[1], ey - 4, 15, a, a + Math.PI * 1.4);
      ctx.stroke();
      break;
    }
    case "talk": {
      ex.forEach((x) => {
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(x, ey + 6, 12, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      });
      // equalizer mouth
      for (let i = 0; i < 7; i++) {
        const h = 6 + Math.abs(Math.sin(frame * 0.9 + i * 1.7) * Math.sin(frame * 0.37 + i)) * 22;
        pill(98 + i * 10, 96, 6, h);
      }
      cheeks();
      break;
    }
    case "wait": {
      ex.forEach((x) => {
        ctx.beginPath();
        ctx.arc(x, ey, blink ? 2 : 17, 0, Math.PI * 2);
        ctx.fill();
      });
      if (!blink) {
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ex.forEach((x) => {
          ctx.beginPath();
          ctx.arc(x + 6, ey - 6, 5, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(128, 86, 12, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      break;
    }
    case "blocked": {
      ctx.lineWidth = 9;
      [[ex[0], 1], [ex[1], -1]].forEach(([x, dir]) => {
        ctx.beginPath();
        ctx.moveTo(x - 15, ey - 8 * dir);
        ctx.lineTo(x + 15, ey + 8 * dir);
        ctx.stroke();
      });
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(128, 104, 14, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      if (frame) {
        ctx.globalAlpha = 0.25;
        ctx.fillRect(0, 0, 256, 128);
      }
      break;
    }
    case "love": {
      ctx.fillStyle = "#ff7ac8";
      ctx.shadowColor = "#ff7ac8";
      const s = frame ? 1.12 : 1;
      ex.forEach((x) => heart(ctx, x, ey, 17 * s));
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(128, 82, 18, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
      break;
    }
    case "sleep": {
      ctx.lineWidth = 6;
      ex.forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x - 14, ey + 4);
        ctx.lineTo(x + 14, ey + 4);
        ctx.stroke();
      });
      ctx.font = "700 20px system-ui, sans-serif";
      ctx.globalAlpha = 0.85;
      ["z", "z", "Z"].forEach((z, i) => {
        if (i <= frame) ctx.fillText(z, 196 + i * 12, 44 - i * 12);
      });
      break;
    }
  }
  ctx.restore();
  r.face.tex.needsUpdate = true;
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9);
  ctx.fill();
}

// ---------------------------------------------------------------- textures

function emblemTexture(id: AgentId) {
  const c = canvas(128, 128);
  const ctx = c.getContext("2d")!;
  const color = AGENTS[id].color;
  ctx.fillStyle = "rgba(8,10,20,0.9)";
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  switch (id) {
    case "lead": {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? 15 : 34;
        ctx.lineTo(64 + Math.cos(a) * rr, 66 + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "design":
      [[50, 54, "#f472b6"], [78, 54, "#60a5fa"], [64, 78, "#fbbf24"]].forEach(([x, y, col]) => {
        ctx.fillStyle = col as string;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(x as number, y as number, 17, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    case "code":
      ctx.font = "800 46px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("</>", 64, 66);
      break;
    case "security":
      ctx.beginPath();
      ctx.moveTo(64, 28);
      ctx.lineTo(94, 40);
      ctx.quadraticCurveTo(92, 82, 64, 100);
      ctx.quadraticCurveTo(36, 82, 34, 40);
      ctx.closePath();
      ctx.fill();
      break;
    case "visual":
      // an eye
      ctx.beginPath();
      ctx.moveTo(28, 64);
      ctx.quadraticCurveTo(64, 26, 100, 64);
      ctx.quadraticCurveTo(64, 102, 28, 64);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(64, 64, 13, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "qa":
      ctx.beginPath();
      ctx.arc(58, 58, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(73, 73);
      ctx.lineTo(92, 92);
      ctx.stroke();
      break;
    case "docs":
      ctx.strokeRect(42, 30, 44, 66);
      ctx.lineWidth = 5;
      [46, 58, 70, 82].forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(50, y);
        ctx.lineTo(78, y);
        ctx.stroke();
      });
      break;
  }
  return canvasTexture(c);
}

function tabletTexture() {
  const c = canvas(128, 84);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0b1a3a";
  ctx.fillRect(0, 0, 128, 84);
  const cols = ["#4ade80", "#4ade80", "#a5b4ff", "#2c3563", "#2c3563"];
  cols.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(16 + i * 24, 30, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#93c5fd";
  [52, 62, 72].forEach((y, i) => ctx.fillRect(12, y, 104 - i * 22, 4));
  return canvasTexture(c);
}
