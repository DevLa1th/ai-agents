import * as THREE from "three";
import type { AgentId } from "@shared/types";
import { canvas, canvasTexture } from "./materials";
import { glowTexture } from "./screens";

// Visual effects that make the data flow visible: comets for messages,
// ripples for broadcasts, beams over agents who need you, bursts for wins,
// and confetti plus fireworks when a project ships.

type Getter = () => THREE.Vector3;

interface Comet {
  from: Getter;
  to: Getter;
  t: number;
  dur: number;
  arc: number;
  sprites: THREE.Sprite[];
  mat: THREE.SpriteMaterial;
  onArrive?: () => void;
}

interface Ripple {
  mesh: THREE.Mesh;
  t: number;
  dur: number;
  size: number;
}

interface Burst {
  points: THREE.Points;
  vel: Float32Array;
  t: number;
  dur: number;
  gravity: number;
  drag: number;
}

const TRAIL = 10;
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpC = new THREE.Vector3();

export class FX {
  private comets: Comet[] = [];
  private ripples: Ripple[] = [];
  private bursts: Burst[] = [];
  private confetti: { mesh: THREE.InstancedMesh; pos: Float32Array; vel: Float32Array; rot: Float32Array; spin: Float32Array; t: number } | null = null;
  private pendingFireworks: Array<{ at: number; pos: THREE.Vector3; color: THREE.Color }> = [];
  private beacons = new Map<AgentId, THREE.Mesh>();
  private beamTex = beamTexture();
  private ringGeo = new THREE.RingGeometry(0.92, 1.0, 72);
  private clock = 0;

  constructor(private scene: THREE.Scene) {}

  /** A glowing comet with a trail flying along an arc from one point to another. */
  comet(from: Getter, to: Getter, color: string, onArrive?: () => void, size = 0.55) {
    const mat = new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(color).multiplyScalar(3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const sprites: THREE.Sprite[] = [];
    for (let i = 0; i < TRAIL; i++) {
      const s = new THREE.Sprite(mat);
      const k = 1 - i / TRAIL;
      s.scale.setScalar(size * (0.25 + 0.75 * k * k));
      s.visible = false;
      this.scene.add(s);
      sprites.push(s);
    }
    const dist = from().distanceTo(to());
    this.comets.push({ from, to, t: 0, dur: 0.75 + Math.min(1.2, dist * 0.045), arc: 1.6 + dist * 0.18, sprites, mat, onArrive });
  }

  /** An expanding ring on the floor (a broadcast to everyone). */
  ripple(at: THREE.Vector3, color: string, size = 14, dur = 1.6) {
    const mesh = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(at.x, 0.05, at.z);
    mesh.scale.setScalar(0.4);
    this.scene.add(mesh);
    this.ripples.push({ mesh, t: 0, dur, size });
  }

  /** A burst of sparks (success, arrival, fireworks). */
  burst(at: THREE.Vector3, color: THREE.Color | string, count = 60, speed = 4, opts: { gravity?: number; drag?: number; dur?: number; size?: number } = {}) {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos.set([at.x, at.y, at.z], i * 3);
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      const sp = speed * (0.6 + Math.random() * 0.4);
      vel.set([r * Math.cos(th) * sp, u * sp + speed * 0.25, r * Math.sin(th) * sp], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: opts.size ?? 0.35, map: glowTexture(), color: new THREE.Color(color).multiplyScalar(3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    );
    points.frustumCulled = false;
    this.scene.add(points);
    this.bursts.push({ points, vel, t: 0, dur: opts.dur ?? 1.3, gravity: opts.gravity ?? 3, drag: opts.drag ?? 1.2 });
  }

  /** The finale: confetti over the office and fireworks over the city. */
  celebrate(colors: string[]) {
    this.spawnConfetti(colors);
    // Over the roof behind the sign, and over the open city either side of the tower.
    for (let i = 0; i < 10; i++) {
      const spot = i % 3;
      const pos =
        spot === 0
          ? new THREE.Vector3(-4 + (Math.random() - 0.5) * 26, 12 + Math.random() * 4, -13 - Math.random() * 5)
          : spot === 1
            ? new THREE.Vector3(-31 - Math.random() * 4, 2 + Math.random() * 6, -6 + Math.random() * 12)
            : new THREE.Vector3(24 + Math.random() * 4, 2 + Math.random() * 6, -6 + Math.random() * 12);
      this.pendingFireworks.push({ at: this.clock + 0.3 + i * 0.42, pos, color: new THREE.Color(colors[i % colors.length]) });
    }
  }

  /** A tall pulsing light over an agent (amber: waiting for you, red: blocked). */
  setBeacon(id: AgentId, color: string | null, x = 0, z = 0) {
    let m = this.beacons.get(id);
    if (!color) {
      if (m) m.visible = false;
      return;
    }
    if (!m) {
      m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 1.05, 11, 32, 1, true),
        new THREE.MeshBasicMaterial({ map: this.beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
      );
      this.scene.add(m);
      this.beacons.set(id, m);
    }
    m.visible = true;
    (m.material as THREE.MeshBasicMaterial).color.set(color).multiplyScalar(1.6);
    m.position.set(x, 5.5, z);
  }

  update(dt: number) {
    this.clock += dt;

    for (let i = this.comets.length - 1; i >= 0; i--) {
      const c = this.comets[i];
      c.t += dt / c.dur;
      const a = c.from();
      const b = c.to();
      const mid = tmpC.copy(a).add(b).multiplyScalar(0.5);
      mid.y += c.arc;
      c.sprites.forEach((s, k) => {
        const tt = c.t - k * 0.028;
        s.visible = tt > 0 && tt <= 1;
        if (!s.visible) return;
        const e = easeInOut(tt);
        // quadratic bezier a -> mid -> b
        tmpA.copy(a).lerp(mid, e);
        tmpB.copy(mid).lerp(b, e);
        s.position.copy(tmpA.lerp(tmpB, e));
      });
      if (c.t >= 1 + TRAIL * 0.028) {
        c.sprites.forEach((s) => this.scene.remove(s));
        c.mat.dispose();
        this.comets.splice(i, 1);
      } else if (c.t >= 1 && c.onArrive) {
        const cb = c.onArrive;
        c.onArrive = undefined;
        cb();
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.t += dt / r.dur;
      const e = 1 - Math.pow(1 - Math.min(1, r.t), 3);
      r.mesh.scale.setScalar(0.4 + e * r.size);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - r.t);
      if (r.t >= 1) {
        this.scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.ripples.splice(i, 1);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.t += dt;
      const pos = b.points.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const drag = Math.exp(-b.drag * dt);
      for (let k = 0; k < arr.length; k += 3) {
        b.vel[k] *= drag;
        b.vel[k + 1] = b.vel[k + 1] * drag - b.gravity * dt;
        b.vel[k + 2] *= drag;
        arr[k] += b.vel[k] * dt;
        arr[k + 1] += b.vel[k + 1] * dt;
        arr[k + 2] += b.vel[k + 2] * dt;
      }
      pos.needsUpdate = true;
      (b.points.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - b.t / b.dur);
      if (b.t >= b.dur) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
        (b.points.material as THREE.Material).dispose();
        this.bursts.splice(i, 1);
      }
    }

    for (let i = this.pendingFireworks.length - 1; i >= 0; i--) {
      const f = this.pendingFireworks[i];
      if (this.clock < f.at) continue;
      this.burst(f.pos, f.color, 220, 8, { gravity: 3.5, drag: 1.5, dur: 2.2, size: 1.25 });
      this.burst(f.pos, "#ffffff", 30, 3, { gravity: 2, drag: 2, dur: 0.6, size: 1.4 });
      this.pendingFireworks.splice(i, 1);
    }

    this.updateConfetti(dt);

    const pulse = 0.55 + Math.sin(this.clock * 4) * 0.25;
    for (const m of this.beacons.values()) if (m.visible) (m.material as THREE.MeshBasicMaterial).opacity = pulse;
  }

  private spawnConfetti(colors: string[]) {
    if (this.confetti) {
      this.scene.remove(this.confetti.mesh);
      this.confetti.mesh.dispose();
    }
    const n = 420;
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), n);
    mesh.frustumCulled = false;
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    const rot = new Float32Array(n * 3);
    const spin = new Float32Array(n * 3);
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const cannon = i % 3; // three cannons across the room
      pos.set([-10 + cannon * 8, 0.5, 1.5], i * 3);
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 4;
      vel.set([Math.cos(a) * sp * 0.6, 9 + Math.random() * 5, Math.sin(a) * sp * 0.5], i * 3);
      rot.set([Math.random() * 6, Math.random() * 6, Math.random() * 6], i * 3);
      spin.set([(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12], i * 3);
      mesh.setColorAt(i, col.set(colors[i % colors.length]).multiplyScalar(1.5));
    }
    this.scene.add(mesh);
    this.confetti = { mesh, pos, vel, rot, spin, t: 0 };
  }

  private updateConfetti(dt: number) {
    const c = this.confetti;
    if (!c) return;
    c.t += dt;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3(1, 1, 1);
    const p = new THREE.Vector3();
    const n = c.mesh.count;
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      c.vel[k + 1] -= 9 * dt;
      const air = Math.exp(-1.8 * dt);
      c.vel[k] *= air;
      c.vel[k + 2] *= air;
      if (c.vel[k + 1] < -2.2) c.vel[k + 1] = -2.2; // flutter down slowly
      c.pos[k] += c.vel[k] * dt + Math.sin(c.t * 3 + i) * dt * 0.6;
      c.pos[k + 1] = Math.max(0.03, c.pos[k + 1] + c.vel[k + 1] * dt);
      c.pos[k + 2] += c.vel[k + 2] * dt;
      if (c.pos[k + 1] > 0.05) for (let a = 0; a < 3; a++) c.rot[k + a] += c.spin[k + a] * dt;
      e.set(c.rot[k], c.rot[k + 1], c.rot[k + 2]);
      m.compose(p.set(c.pos[k], c.pos[k + 1], c.pos[k + 2]), q.setFromEuler(e), s);
      c.mesh.setMatrixAt(i, m);
    }
    c.mesh.instanceMatrix.needsUpdate = true;
    if (c.t > 9) {
      this.scene.remove(c.mesh);
      c.mesh.geometry.dispose();
      (c.mesh.material as THREE.Material).dispose();
      c.mesh.dispose();
      this.confetti = null;
    }
  }

  dispose() {
    for (const c of this.comets) {
      c.sprites.forEach((s) => this.scene.remove(s));
      c.mat.dispose();
    }
    for (const r of this.ripples) (r.mesh.material as THREE.Material).dispose();
    for (const b of this.bursts) {
      b.points.geometry.dispose();
      (b.points.material as THREE.Material).dispose();
    }
    if (this.confetti) this.confetti.mesh.dispose();
    for (const m of this.beacons.values()) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.ringGeo.dispose();
    this.beamTex.dispose();
  }
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function beamTexture() {
  const c = canvas(8, 128);
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.6, "rgba(255,255,255,0.25)");
  g.addColorStop(1, "rgba(255,255,255,0.9)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 128);
  return canvasTexture(c);
}
