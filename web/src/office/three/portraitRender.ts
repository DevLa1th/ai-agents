import * as THREE from "three";
import { AGENT_IDS, type AgentId } from "@shared/types";
import { setPortraits } from "../portraits";
import { buildAvatar, poseAvatar } from "./avatar";
import { sharedMaterials } from "./materials";
import { buildRobot, poseRobot } from "./robot";

/** Render one headshot per agent with a small throwaway renderer. */
export function renderPortraits(style: "robots" | "people") {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  } catch {
    return; // no WebGL: keep the pixel art
  }
  renderer.setSize(160, 160, false);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#eef1ff", "#3a2f55", 2.6));
  const key = new THREE.DirectionalLight("#ffffff", 3.2);
  key.position.set(3, 5, 6);
  const rim = new THREE.DirectionalLight("#8ea2ff", 2);
  rim.position.set(-4, 2, -3);
  scene.add(rim);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const head = new THREE.Vector3();
  const out: Partial<Record<AgentId, string>> = {};

  for (const id of AGENT_IDS) {
    const rig = style === "robots" ? buildRobot(id) : buildAvatar(id);
    scene.add(rig.root);
    if (rig.kind === "robot") poseRobot(rig, { seat: 0, walk: 0, status: "idle", paused: false, reduced: true, lookYaw: 0, dt: 1 });
    else poseAvatar(rig, { seat: 0, walk: 0, status: "idle", paused: false, reduced: true, lookYaw: 0 });
    rig.root.updateMatrixWorld(true);
    rig.head.getWorldPosition(head);
    const s = rig.root.scale.x;
    // three-quarter view, head and shoulders
    camera.position.set(head.x + 1.0 * s, head.y + 0.25 * s, head.z + 3.3 * s);
    camera.lookAt(head.x, head.y - 0.3 * s, head.z);
    renderer.render(scene, camera);
    out[id] = renderer.domElement.toDataURL("image/png");
    scene.remove(rig.root);
    // Free this rig's own geometry and materials (textures may be shared with the office).
    rig.root.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
        o.geometry.dispose();
        if (!sharedMaterials.has(o.material as THREE.Material)) (o.material as THREE.Material).dispose();
      }
    });
  }
  renderer.dispose();
  renderer.forceContextLoss();
  setPortraits(out);
}
