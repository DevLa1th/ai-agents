import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Draw calls, not pixels, are what make the office slow: every separate mesh
// is drawn up to three times a frame (the view, the floor reflection and the
// shadow map), and switching materials between them is expensive. These
// helpers bake static meshes together. Meshes with plain colours share one
// material per finish, with each mesh's colour stored in its vertices.

/** Meshes (and their subtrees) flagged with this stay separate, e.g. animated parts. */
export function keep<T extends THREE.Object3D>(o: T): T {
  o.userData.keep = true;
  return o;
}

/** A key for materials that differ only by colour, or null if the material can't be shared. */
function plainKey(m: THREE.Material): string | null {
  if (m instanceof THREE.MeshPhysicalMaterial) {
    if (m.map || m.transparent || m.vertexColors || m.transmission > 0 || m.sheen > 0 || m.iridescence > 0) return null;
    if (m.emissive.getHex() !== 0 && m.emissiveIntensity > 0) return null;
    const r = (v: number) => Math.round(v * 10) / 10;
    // a glossy coat is either near-mirror or satin; finer differences don't show
    return `phys|${r(m.roughness)}|${Math.round(m.metalness * 5) / 5}|${m.side}|${m.flatShading}|${m.fog}|${r(m.clearcoat)}|${m.clearcoatRoughness < 0.3 ? 0.12 : 0.4}`;
  }
  if (m instanceof THREE.MeshStandardMaterial) {
    if (m.map || m.emissiveMap || m.alphaMap || m.normalMap || m.transparent || m.vertexColors) return null;
    if (m.emissive.getHex() !== 0 && m.emissiveIntensity > 0) return null;
    // finishes this close look the same, so round them to share more
    const rough = Math.round(m.roughness * 10) / 10;
    const metal = Math.round(m.metalness * 5) / 5;
    return `std|${rough}|${metal}|${m.side}|${m.flatShading}|${m.fog}`;
  }
  if (m instanceof THREE.MeshBasicMaterial) {
    if (m.map || m.alphaMap || m.transparent || m.vertexColors) return null;
    return `basic|${m.side}|${m.fog}`;
  }
  return null;
}

function sharedMaterial(key: string, like: THREE.Material): THREE.Material {
  const [kind, rough, metal] = key.split("|");
  if (kind === "phys") {
    const p = like as THREE.MeshPhysicalMaterial;
    const [, , , , , , clearcoat, clearcoatRoughness] = key.split("|");
    return new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: Number(rough), metalness: Number(metal), clearcoat: Number(clearcoat), clearcoatRoughness: Number(clearcoatRoughness), side: p.side, flatShading: p.flatShading, fog: p.fog });
  }
  if (kind === "std") {
    const s = like as THREE.MeshStandardMaterial;
    return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: Number(rough), metalness: Number(metal), side: s.side, flatShading: s.flatShading, fog: s.fog });
  }
  return new THREE.MeshBasicMaterial({ vertexColors: true, side: like.side, fog: (like as THREE.MeshBasicMaterial).fog });
}

interface Bucket {
  scope: THREE.Object3D;
  material: THREE.Material;
  vertexColors: boolean;
  meshes: THREE.Mesh[];
  noReflect: boolean;
}

/**
 * Merge static meshes under `group`.
 * - "flatten": everything (except `keep` subtrees) becomes a few meshes directly
 *   under `group`. For scenery.
 * - "local": only meshes that share a parent are merged, so parts that move
 *   (a robot's head, hands, legs) keep moving. For characters.
 * A merged mesh casts a shadow if a member did (in "flatten", only sizeable
 * members count: tiny props' shadows aren't worth a draw call).
 */
export function mergeStatic(group: THREE.Object3D, mode: "flatten" | "local") {
  group.updateMatrixWorld(true);
  const buckets = new Map<string, Bucket>();
  const collect = (o: THREE.Object3D) => {
    for (const child of o.children) {
      if (child.userData.keep) continue;
      collect(child);
      if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh || Array.isArray(child.material)) continue;
      const m = child.material as THREE.Material;
      if (!(m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshBasicMaterial)) continue;
      const scope = mode === "flatten" ? group : o;
      const nr = !!child.userData.noReflect;
      const plain = plainKey(m);
      const key = `${scope.uuid}|${plain ?? m.uuid}|${nr}`;
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { scope, material: plain ? sharedMaterial(plain, m) : m, vertexColors: !!plain, meshes: [], noReflect: nr }));
      b.meshes.push(child);
    }
  };
  collect(group);

  const inv = new THREE.Matrix4();
  const rel = new THREE.Matrix4();
  const sphere = new THREE.Sphere();
  const col = new THREE.Color();
  for (const b of buckets.values()) {
    if (b.meshes.length < 2) {
      if (b.vertexColors) (b.material as THREE.Material).dispose(); // unused
      continue;
    }
    inv.copy(b.scope.matrixWorld).invert();
    let cast = false;
    let agent: unknown;
    const geoms = b.meshes.map((mesh) => {
      const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      geo.applyMatrix4(rel.multiplyMatrices(inv, mesh.matrixWorld));
      for (const name of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(name)) geo.deleteAttribute(name);
      const count = geo.attributes.position.count;
      if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      if (b.vertexColors) {
        col.copy((mesh.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial).color);
        const c = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) c.set([col.r, col.g, col.b], i * 3);
        geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
      }
      if (mesh.castShadow) {
        if (mode === "local") cast = true;
        else {
          if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
          sphere.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
          if (sphere.radius > 0.3) cast = true;
        }
      }
      agent ??= mesh.userData.agent;
      return geo;
    });
    const merged = mergeGeometries(geoms);
    geoms.forEach((g) => g.dispose());
    if (!merged) continue;
    for (const mesh of b.meshes) {
      mesh.parent?.remove(mesh);
      mesh.geometry.dispose();
    }
    const mesh = new THREE.Mesh(merged, b.material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    if (b.noReflect) mesh.userData.noReflect = true;
    if (agent !== undefined) mesh.userData.agent = agent;
    b.scope.add(mesh);
  }

  if (mode === "flatten") {
    const prune = (o: THREE.Object3D) => {
      for (const child of [...o.children]) {
        if (child.userData.keep) continue;
        prune(child);
        if (child.type === "Group" && child.children.length === 0) o.remove(child);
      }
    };
    prune(group);
  }
}
