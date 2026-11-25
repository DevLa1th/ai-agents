import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { glowTexture } from "./screens";

/**
 * Soft pools of light on floors, tables and walls under lamps: additive
 * decals, batched into a single mesh so dozens cost one draw call.
 */
export class LightPools {
  private geoms: THREE.BufferGeometry[] = [];

  /** `facing` "up" lies on a floor or table; "front" washes a wall facing +z. */
  add(x: number, y: number, z: number, r: number, color: string, strength: number, facing: "up" | "front" = "up", stretch = 1) {
    const g = new THREE.PlaneGeometry(r * 2, r * 2 * stretch);
    if (facing === "up") g.rotateX(-Math.PI / 2);
    g.translate(x, y, z);
    const c = new THREE.Color(color).multiplyScalar(strength);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.geoms.push(g);
  }

  build(parent: THREE.Object3D) {
    if (!this.geoms.length) return;
    const mat = new THREE.MeshBasicMaterial({ map: glowTexture(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const mesh = new THREE.Mesh(mergeGeometries(this.geoms)!, mat);
    this.geoms.forEach((g) => g.dispose());
    this.geoms = [];
    mesh.userData.noReflect = true;
    parent.add(mesh);
  }
}
