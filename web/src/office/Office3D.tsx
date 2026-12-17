import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { CSS3DObject, CSS3DRenderer } from "three/addons/renderers/CSS3DRenderer.js";
import { AGENTS } from "@shared/agents";
import { AGENT_IDS, type AgentId } from "@shared/types";
import { store } from "../lib/format";
import { buildPreview } from "../lib/preview";
import { clip, pickBubbles } from "./bubbles";
import type { OfficeProps } from "./Office";
import { Icon } from "../components/Icon";
import { OfficeBar } from "./OfficeBar";
import { clearPortraits } from "./portraits";
import { buildAvatar, poseAvatar, type Avatar } from "./three/avatar";
import { FX } from "./three/fx";
import { iconTexture } from "./three/icons";
import { FLOOR, LEAD_HEADING, seat as seatOf, walk3, type Walk3 } from "./three/layout3d";
import { renderPortraits } from "./three/portraitRender";
import { sharedMaterials } from "./three/materials";
import { buildRobot, poseRobot, type Robot } from "./three/robot";
import { drawHolo, drawPipeline } from "./three/screens";
import { buildStudio, CORE_POS, DISPLAY, REFLECT_LAYER, SIGN } from "./three/studio";

type Rig = Avatar | Robot;
type Style = "robots" | "people";

// Camera: front-right, looking down into the office floor. The distance is
// fitted so the floor, the roof line and the sign fill the panel whatever
// its size.
const VIEW = { azimuth: 0.2, polar: 1.04, fov: 30, target: new THREE.Vector3(-3.2, 1.5, 0.6) };
const FLOOR_MID_X = (FLOOR.x0 + FLOOR.x1) / 2;
const FRAME_POINTS = [
  [FLOOR.x0, 0, FLOOR.z1],
  [FLOOR.x1, 0, FLOOR.z1],
  [FLOOR.x0, 0, FLOOR.z0],
  [FLOOR.x1, 0, FLOOR.z0],
  [FLOOR.x0, FLOOR.wallH + 1, -3.6],
  [FLOOR.x1, FLOOR.wallH + 1, FLOOR.z0],
  [SIGN.x - SIGN.w / 2, SIGN.y + SIGN.h / 2, SIGN.z],
  [SIGN.x + SIGN.w / 2, SIGN.y + SIGN.h / 2, SIGN.z],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));
/** On narrow panels, frame just the team (desks, big screen, lounge) so they stay readable. */
const FRAME_TIGHT = [
  [-11.5, 0, 4.5],
  [14.5, 0, 4.5],
  [-11.5, 0, FLOOR.z0],
  [14.5, 0, FLOOR.z0],
  [-11.5, FLOOR.wallH, FLOOR.z0],
  [14.5, FLOOR.wallH, FLOOR.z0],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

function viewDir(azimuth: number, polar: number) {
  return new THREE.Vector3(Math.sin(polar) * Math.sin(azimuth), Math.cos(polar), Math.sin(polar) * Math.cos(azimuth));
}

/** Smallest distance at which every frame point is inside the view. */
function fitDistance(camera: THREE.PerspectiveCamera, target: THREE.Vector3, dir: THREE.Vector3, points: THREE.Vector3[], margin = 0.02) {
  const v = new THREE.Vector3();
  const save = camera.position.clone();
  let lo = 4;
  let hi = 300;
  for (let i = 0; i < 30; i++) {
    const d = (lo + hi) / 2;
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const fits = points.every((p) => {
      v.copy(p).project(camera);
      return Math.abs(v.x) <= 1 - margin && Math.abs(v.y) <= 1 - margin && v.z < 1;
    });
    if (fits) hi = d;
    else lo = d;
  }
  camera.position.copy(save);
  return hi;
}

/** Distance and target at which every frame point fits, centred in the view. */
function fitView(camera: THREE.PerspectiveCamera, target: THREE.Vector3, dir: THREE.Vector3, points: THREE.Vector3[]) {
  const t = target.clone();
  let d = fitDistance(camera, t, dir, points);
  const v = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const save = camera.position.clone();
  for (let k = 0; k < 4; k++) {
    camera.position.copy(t).addScaledVector(dir, d);
    camera.lookAt(t);
    camera.updateMatrixWorld();
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const p of points) {
      v.copy(p).project(camera);
      x0 = Math.min(x0, v.x);
      x1 = Math.max(x1, v.x);
      y0 = Math.min(y0, v.y);
      y1 = Math.max(y1, v.y);
    }
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    const halfH = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    t.addScaledVector(right, ((x0 + x1) / 2) * halfH * camera.aspect).addScaledVector(up, ((y0 + y1) / 2) * halfH);
    d = fitDistance(camera, t, dir, points);
  }
  camera.position.copy(save);
  return { target: t, dist: d };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function turn(from: number, to: number, maxStep: number) {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return from + Math.max(-maxStep, Math.min(maxStep, diff));
}

/** Darkened edges and a touch of film grain, applied last. */
const FinishShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, strength: { value: 0.9 }, grain: { value: 0.03 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; uniform float strength; uniform float grain; varying vec2 vUv;
    float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = (vUv - 0.5) * vec2(1.15, 1.0);
      c.rgb *= clamp(1.0 - dot(d, d) * strength, 0.0, 1.0);
      c.rgb += (rand(vUv * 1000.0 + time) - 0.5) * grain;
      gl_FragColor = c;
    }`,
};

interface Anchors {
  bubble: HTMLDivElement | null;
  name: HTMLDivElement | null;
}

const ACCENT = "#fff1d6"; // the boss's messages: warm paper-white light
/** Beyond this, extra pixels cost a lot and look the same on an office-sized panel. */
const MAX_PIXEL_RATIO = 1.5;
const TEAM_COLORS = AGENT_IDS.map((id) => AGENTS[id].color).concat(["#ffffff", "#22d3ee", "#f472b6"]);

export default function Office3D({ state, now, speed = 1, reducedMotion, onSelectAgent, children, onFail }: OfficeProps & { onFail: (message: string) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null); // the whole sheet (what goes full screen)
  const stageRef = useRef<HTMLDivElement>(null); // the picture itself
  const mountRef = useRef<HTMLDivElement>(null);
  const anchors = useRef<Partial<Record<AgentId, Anchors>>>({});
  const stateRef = useRef(state);
  stateRef.current = state;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const nowRef = useRef(now);
  nowRef.current = now;
  const selectRef = useRef(onSelectAgent);
  selectRef.current = onSelectAgent;
  const failRef = useRef(onFail);
  failRef.current = onFail;
  const resetView = useRef<() => void>(() => {});
  const holoRef = useRef<{ iframe: HTMLIFrameElement; empty: HTMLDivElement } | null>(null);
  const [, setTick] = useState(0);
  const [full, setFull] = useState(false);
  const [style, setStyle] = useState<Style>(() => (store.get("ao.avatarStyle") === "people" ? "people" : "robots"));
  const [director, setDirector] = useState(() => store.get("ao.director") !== "0");
  const directorRef = useRef(director);
  directorRef.current = director && !reducedMotion;

  useEffect(() => store.set("ao.avatarStyle", style), [style]);
  useEffect(() => store.set("ao.director", director ? "1" : "0"), [director]);

  // Re-render overlays so speech bubbles expire.
  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 400);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // The live website on the giant hologram screen.
  const preview = useMemo(() => buildPreview(state.files), [state.files]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const h = holoRef.current;
      if (!h) return;
      if (preview && h.iframe.srcdoc !== preview) h.iframe.srcdoc = preview;
      h.empty.style.display = preview ? "none" : "";
      h.iframe.style.visibility = preview ? "visible" : "hidden";
    }, 350);
    return () => clearTimeout(t);
  }, [preview, style]);

  useEffect(() => {
    const wrap = stageRef.current!;
    const mount = mountRef.current!;

    let renderer: THREE.WebGLRenderer;
    try {
      // No antialiasing on the canvas itself: the scene is drawn into the
      // composer's multisampled target, so a second multisampled buffer is wasted work.
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    } catch (err) {
      failRef.current(err instanceof Error ? err.message : "WebGL is not available");
      return;
    }
    const devicePR = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    renderer.setPixelRatio(devicePR);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // refreshed every other frame in the loop
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.info.autoReset = false;
    const dom = renderer.domElement;
    dom.setAttribute("role", "img");
    dom.setAttribute("aria-label", "3D office showing the agents at work. Drag to rotate the view.");
    mount.appendChild(dom);

    // ---- scene, lights, environment
    const scene = new THREE.Scene();
    scene.background = backgroundTexture();
    scene.fog = new THREE.Fog("#121733", 38, 140);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.32;
    scene.add(new THREE.HemisphereLight("#7b8cff", "#140c22", 0.55));
    const moon = new THREE.DirectionalLight("#a9bcff", 1.25);
    moon.position.set(FLOOR_MID_X - 12, 22, (FLOOR.z0 + FLOOR.z1) / 2 - 16);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.target.position.set(FLOOR_MID_X, 0, (FLOOR.z0 + FLOOR.z1) / 2);
    scene.add(moon.target);
    Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 22, bottom: -22, near: 1, far: 90 });
    moon.shadow.bias = -0.0004;
    moon.shadow.normalBias = 0.03;
    moon.shadow.radius = 4;
    scene.add(moon);
    const fill = new THREE.DirectionalLight("#ffd9c2", 0.9); // soft front light for faces and bodies
    fill.position.set(6, 12, 22);
    scene.add(fill);

    const studio = buildStudio();
    scene.add(studio.root);

    const rigs = {} as Record<AgentId, Rig>;
    for (const id of AGENT_IDS) {
      const rig: Rig = style === "robots" ? buildRobot(id) : buildAvatar(id);
      const s = seatOf(id);
      rig.root.position.set(s.x, 0, s.z);
      rig.heading = id === "lead" ? LEAD_HEADING : 0;
      rigs[id] = rig;
      scene.add(rig.root);
    }

    // Everything except floor-level decals shows up in the mirror floor.
    scene.traverse((o) => {
      if (!o.userData.noReflect) o.layers.enable(REFLECT_LAYER);
    });
    // Characters' small parts (hands, antenna, gear) are too small to see in the
    // faint reflection or the soft shadows, and each one costs a draw call there.
    const bounds = new THREE.Sphere();
    for (const id of AGENT_IDS) {
      rigs[id].root.updateMatrixWorld(true);
      rigs[id].root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        bounds.copy(o.geometry.boundingSphere!).applyMatrix4(o.matrixWorld);
        if (bounds.radius < 0.3) {
          o.layers.disable(REFLECT_LAYER);
          o.castShadow = false;
        }
      });
    }

    const fx = new FX(scene);

    // ---- camera + controls
    const camera = new THREE.PerspectiveCamera(VIEW.fov, 2, 0.5, 400);
    camera.layers.enable(REFLECT_LAYER);
    studio.reflector.getReflectionCamera(camera).layers.set(REFLECT_LAYER);
    const controls = new OrbitControls(camera, dom);
    controls.target.copy(VIEW.target);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.55;
    controls.minPolarAngle = 0.45;
    controls.maxPolarAngle = 1.3;
    controls.minAzimuthAngle = -0.35;
    controls.maxAzimuthAngle = 1.0;
    controls.enableZoom = false; // wheel zoom only after clicking in, so page scrolling isn't hijacked
    dom.style.touchAction = "pan-y";
    dom.tabIndex = 0;
    dom.addEventListener("focus", () => (controls.enableZoom = true));
    dom.addEventListener("blur", () => (controls.enableZoom = false));

    let fit = 60;
    const home = VIEW.target.clone(); // the fitted, centred orbit target
    let dirty = true;
    let userMoved = false;
    controls.addEventListener("start", () => {
      userMoved = true;
      if (directorRef.current) setDirector(false); // the viewer takes the camera
    });
    controls.addEventListener("change", () => (dirty = true));
    const cam = { target: VIEW.target.clone(), az: VIEW.azimuth, polar: VIEW.polar, dist: 60 };
    const refit = () => {
      const r = fitView(camera, VIEW.target, viewDir(VIEW.azimuth, VIEW.polar), wrap.clientWidth < 700 ? FRAME_TIGHT : FRAME_POINTS);
      home.copy(r.target);
      fit = r.dist;
    };
    const frameRoom = () => {
      const dir = viewDir(VIEW.azimuth, VIEW.polar);
      refit();
      controls.target.copy(home);
      camera.position.copy(home).addScaledVector(dir, fit);
      Object.assign(cam, { az: VIEW.azimuth, polar: VIEW.polar, dist: fit });
      cam.target.copy(home);
      controls.minDistance = fit * 0.35;
      controls.maxDistance = fit * 1.6;
      controls.update();
      dirty = true;
    };
    resetView.current = () => {
      userMoved = false;
      setDirector(false);
      frameRoom();
    };

    // ---- the live website, as a DOM layer placed in 3D over the big screen
    const css = new CSS3DRenderer();
    css.domElement.className = "css3d-layer";
    mount.after(css.domElement);
    const cssScene = new THREE.Scene();
    const holoEl = document.createElement("div");
    holoEl.className = "holo-site";
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("title", "The website the team is building, shown on the big screen");
    iframe.tabIndex = -1;
    iframe.style.visibility = "hidden";
    const empty = document.createElement("div");
    empty.className = "holo-empty";
    empty.innerHTML = '<div class="holo-ring"></div><span>The website appears here as the team builds it</span>';
    const scan = document.createElement("div");
    scan.className = "holo-scan";
    holoEl.append(iframe, empty, scan);
    const holoObj = new CSS3DObject(holoEl);
    holoObj.position.copy(DISPLAY.center);
    holoObj.scale.setScalar(DISPLAY.width / 1280);
    cssScene.add(holoObj);
    holoRef.current = { iframe, empty };
    const pv = buildPreview(stateRef.current.files);
    if (pv) {
      iframe.srcdoc = pv;
      iframe.style.visibility = "visible";
      empty.style.display = "none";
    }

    // ---- post-processing: bloom on everything that glows, then a finishing pass
    let composer: EffectComposer | null = null;
    let bloom: UnrealBloomPass | null = null;
    let finish: ShaderPass | null = null;
    // Sharp screens already have small pixels, so they need fewer samples.
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: devicePR > 1.25 ? 2 : 4 });
    try {
      composer = new EffectComposer(renderer, target);
      composer.addPass(new RenderPass(scene, camera));
      bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.55, 1.05);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      finish = new ShaderPass(FinishShader);
      composer.addPass(finish);
    } catch {
      composer = null;
    }

    let resScale = 1; // lowered when the graphics card can't keep up (see adapt below)
    let viewW = wrap.clientWidth; // panel size in CSS pixels, for placing the name tags
    let viewH = wrap.clientHeight;
    let reflections = true;
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (!w || !h) return;
      const pr = devicePR * resScale;
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      composer?.setPixelRatio(pr);
      composer?.setSize(w, h);
      css.setSize(w, h);
      studio.reflector.getRenderTarget().setSize(Math.round(w * pr * 0.5), Math.round(h * pr * 0.5));
      dom.style.width = "100%";
      dom.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      wrap.style.setProperty("--s", `${Math.min(w, h * 2) / 320}px`);
      viewW = w;
      viewH = h;
      if (!userMoved && !directorRef.current) frameRoom();
      else refit();
      dirty = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    frameRoom();

    // Adaptive quality. Frames are timed continuously; if they stay slow, find
    // out what's slow and give up the cheapest thing that fixes it:
    // - the processor is busy issuing draw calls: drop the floor reflections
    //   (they draw the scene a second time), then the glow;
    // - the graphics card is busy filling pixels: lower the resolution first.
    let frameAvg = 1 / 60; // seconds between rendered frames
    let cpuAvg = 0.005; // seconds our own code spends per frame
    let lastAdapt = performance.now() + 1000; // let the first frames (shader compiles) settle
    let slowSince = 0;
    const dropReflections = () => {
      reflections = false;
      studio.reflector.visible = false;
      (studio.floorTiles.material as THREE.MeshStandardMaterial).opacity = 1;
    };
    const adapt = (tms: number) => {
      if (frameAvg < 1 / 48) {
        slowSince = 0;
        return;
      }
      slowSince ||= tms;
      if (tms - slowSince < 2000 || tms - lastAdapt < 2500) return; // only sustained slowness counts
      lastAdapt = tms;
      slowSince = 0;
      const cpuBound = cpuAvg > frameAvg * 0.6;
      if (!cpuBound && resScale > 0.7) {
        resScale = Math.max(0.6, resScale - 0.2);
        resize();
      } else if (reflections) dropReflections();
      else if (resScale > 0.6) {
        resScale = 0.6;
        resize();
      } else if (bloom?.enabled) bloom.enabled = false;
      frameAvg = 1 / 60; // measure afresh
    };

    // Don't draw at all while the office is scrolled out of view.
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting));
    io.observe(wrap);

    // ---- click an agent to message them
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const roots = AGENT_IDS.map((id) => rigs[id].root);
    const pick = (cx: number, cy: number): AgentId | null => {
      const r = dom.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(roots, true)[0];
      return (hit?.object.userData.agent as AgentId | undefined) ?? null;
    };
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) {
        const id = pick(e.clientX, e.clientY);
        if (id) selectRef.current(id);
      }
      down = null;
    };
    let lastHover = 0;
    const onMove = (e: PointerEvent) => {
      if (e.buttons || e.timeStamp - lastHover < 60) return;
      lastHover = e.timeStamp;
      dom.style.cursor = pick(e.clientX, e.clientY) ? "pointer" : "grab";
    };
    dom.style.cursor = "grab";
    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointerup", onUp);
    dom.addEventListener("pointermove", onMove);
    const onLost = (e: Event) => {
      e.preventDefault();
      failRef.current("The graphics context was lost");
    };
    dom.addEventListener("webglcontextlost", onLost);

    // ---- helpers for effects
    const headOf = (id: AgentId) => () => rigs[id].head.getWorldPosition(new THREE.Vector3());
    const towardViewer = () => camera.position.clone().lerp(controls.target, 0.22);
    const displayPoint = () => DISPLAY.center.clone();
    const corePoint = () => CORE_POS.clone();

    // ---- watch the event-derived state and turn changes into effects
    const seen = { msgSeq: 0, fileKey: "", memTs: 0, phase: "", runId: "", status: "" };
    let primed = false;
    const recent = (ts: number) => nowRef.current() - ts < 3000;
    const fileKeyOf = (s: typeof stateRef.current) => {
      const lf = s.lastFile ? s.files[s.lastFile] : undefined;
      return lf ? `${s.lastFile}:${lf.versions}:${lf.ts}` : "";
    };
    const watch = () => {
      const s = stateRef.current;
      const msgs = s.messages;
      const lastSeq = msgs.length ? msgs[msgs.length - 1].seq : 0;
      if (!primed) {
        // Remember what's already on screen; only new things get effects.
        primed = true;
        Object.assign(seen, { msgSeq: lastSeq, fileKey: fileKeyOf(s), memTs: s.memoryChange?.ts ?? 0, phase: s.run?.phase ?? "", runId: s.run?.runId ?? "", status: s.run?.status ?? "" });
      }
      if (lastSeq < seen.msgSeq) seen.msgSeq = 0; // the state was reset (e.g. a replay started)
      for (let i = msgs.length - 1; i >= 0 && msgs[i].seq > seen.msgSeq; i--) {
        const m = msgs[i];
        if (m.kind !== "chat" || !recent(m.ts)) continue;
        const from = m.from;
        if (from === "user") {
          const to: AgentId = m.to === "all" || m.to === "user" ? "lead" : m.to;
          fx.comet(towardViewer, headOf(to), ACCENT, () => fx.burst(headOf(to)(), ACCENT, 26, 2.4));
        } else if (from in AGENTS) {
          const a = from as AgentId;
          const color = AGENTS[a].color;
          if (m.to === "all") fx.ripple(rigs[a].root.position, color);
          else if (m.to === "user") fx.comet(headOf(a), towardViewer, color);
          else if (m.to in AGENTS && m.to !== a) fx.comet(headOf(a), headOf(m.to as AgentId), color, () => fx.burst(headOf(m.to as AgentId)(), color, 22, 2.2));
        }
      }
      seen.msgSeq = lastSeq;

      const lf = s.lastFile ? s.files[s.lastFile] : undefined;
      const fileKey = fileKeyOf(s);
      if (fileKey && fileKey !== seen.fileKey) {
        // The boss's own files (opened for an edit run) arrive without an agent writing them.
        if (lf && recent(lf.ts) && lf.by !== "user") {
          const color = AGENTS[lf.by].color;
          fx.comet(headOf(lf.by), displayPoint, color, () => studio.flashDisplay(color), 0.4);
        }
        seen.fileKey = fileKey;
      }

      const mc = s.memoryChange;
      if (mc && mc.ts !== seen.memTs) {
        if (recent(mc.ts) && mc.by in AGENTS) {
          fx.comet(headOf(mc.by as AgentId), corePoint, "#c084fc", () => studio.pulseCore(), 0.4);
        }
        seen.memTs = mc.ts;
      }
      const mem = s.memory;
      studio.setMemoryCount(mem ? mem.decisions.length + mem.lessons.length + mem.preferences.length : 0);

      const run = s.run;
      if (run && run.runId !== seen.runId) {
        if (recent(run.startedAt)) fx.ripple(rigs.lead.root.position, "#fbbf24", 20, 2.2);
        seen.runId = run.runId;
        seen.phase = run.phase;
        seen.status = run.status;
      }
      if (run && run.phase !== seen.phase) {
        const prev = seen.phase;
        if (prev.startsWith("Security review") && run.phase === "Polish") fx.burst(headOf("security")(), "#4ade80", 70, 4.5);
        if (prev === "Visual review" && run.phase === "QA testing") fx.burst(headOf("visual")(), "#4ade80", 70, 4.5);
        if (prev === "QA testing" && run.phase === "Docs") fx.burst(headOf("qa")(), "#4ade80", 70, 4.5);
        seen.phase = run.phase;
      }
      if (run && run.status !== seen.status) {
        if (run.status === "completed" && run.endedAt && recent(run.endedAt)) fx.celebrate(TEAM_COLORS);
        seen.status = run.status;
      }

      for (const id of AGENT_IDS) {
        const r = rigs[id].root.position;
        const color = s.approval?.from === id ? "#fbbf24" : s.agents[id].status === "blocked" ? "#ef4444" : null;
        fx.setBeacon(id, color, r.x, r.z);
      }
    };

    // ---- director: drift toward whoever is acting, like a live broadcast
    const focusOf = (): AgentId | null => {
      const s = stateRef.current;
      if (s.run?.status === "completed") return null;
      if (s.approval) return s.approval.from;
      const t = nowRef.current();
      for (let i = s.messages.length - 1; i >= 0; i--) {
        const m = s.messages[i];
        if (t - m.ts > 6000) break;
        if (m.kind === "chat" && m.from in AGENTS) return m.from as AgentId;
      }
      return AGENT_IDS.find((id) => s.agents[id].status === "working" || s.agents[id].status === "thinking") ?? null;
    };
    const focusPos = new THREE.Vector3();
    const directorStep = (dt: number, t: number) => {
      const f = focusOf();
      const wantTarget = home.clone();
      let wantDist = fit * 0.95;
      let wantAz = VIEW.azimuth + Math.sin(t * 0.045) * 0.22;
      let wantPolar = VIEW.polar + Math.sin(t * 0.06) * 0.04;
      if (f) {
        rigs[f].head.getWorldPosition(focusPos);
        wantTarget.lerp(focusPos, 0.55);
        wantDist = fit * 0.66;
        wantAz += THREE.MathUtils.clamp((focusPos.x - FLOOR_MID_X) / 18, -1, 1) * 0.14;
        wantPolar -= 0.05;
      }
      const k = Math.min(1, dt * 0.9);
      cam.target.lerp(wantTarget, k);
      cam.dist = lerp(cam.dist, wantDist, k);
      cam.az = lerp(cam.az, wantAz, k);
      cam.polar = lerp(cam.polar, wantPolar, k);
      controls.target.copy(cam.target);
      camera.position.copy(cam.target).addScaledVector(viewDir(cam.az, cam.polar), cam.dist);
      camera.lookAt(cam.target);
    };

    // ---- per-frame
    const v = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const place = (el: HTMLDivElement | null, p: THREE.Vector3, bubble = false) => {
      if (!el) return;
      v.copy(p).project(camera);
      const hidden = v.z > 1;
      if (el.dataset.hidden !== String(hidden)) {
        el.dataset.hidden = String(hidden);
        el.style.display = hidden ? "none" : "";
      }
      if (hidden) return;
      const x = bubble ? Math.max(-0.8, Math.min(0.8, v.x)) : v.x;
      const px = Math.round((x * 0.5 + 0.5) * viewW * 2) / 2;
      const py = Math.round((-v.y * 0.5 + 0.5) * viewH * 2) / 2;
      const tf = `translate3d(${px}px, ${py}px, 0)`;
      if (el.style.transform !== tf) el.style.transform = tf;
      if (bubble) {
        // Only measure near the top edge (measuring forces layout).
        const card = el.firstElementChild as HTMLElement | null;
        const flip = !!card && py < 260 && py < card.offsetHeight + 56;
        if (el.classList.contains("flip") !== flip) el.classList.toggle("flip", flip);
      }
    };
    const walks: Partial<Record<AgentId, Walk3 | null>> = {};

    const update = (dt: number, tms: number, reduced: boolean) => {
      const s = stateRef.current;
      const nowV = nowRef.current();
      const runPaused = s.run?.status === "paused";
      for (const id of AGENT_IDS) {
        const h = s.handoffs[id];
        walks[id] = !reduced && !runPaused && !s.agents[id].paused && h ? walk3(id, h.to, h.ts, nowV) : null;
      }
      let activity = 0;
      for (const id of AGENT_IDS) {
        const rig = rigs[id];
        const ag = s.agents[id];
        const paused = ag.paused || runPaused;
        if (ag.status === "working" || ag.status === "thinking" || ag.status === "talking") activity++;
        const w = walks[id];
        const home = seatOf(id);
        const x = w ? w.x : home.x;
        const z = w ? w.z : home.z;
        const heading = w ? w.heading : id === "lead" ? LEAD_HEADING : 0;
        const seatTarget = id !== "lead" && !w ? 1 : 0;
        if (reduced) {
          rig.seat = seatTarget;
          rig.walk = 0;
          rig.heading = heading;
        } else {
          rig.seat = lerp(rig.seat, seatTarget, Math.min(1, dt * 6));
          rig.walk = lerp(rig.walk, w?.moving ? 1 : 0, Math.min(1, dt * 8));
          rig.heading = turn(rig.heading, heading, dt * 9);
          if (!paused) rig.t += dt;
          if (rig.walk > 0.05) rig.phase += dt * (rig.kind === "robot" ? 12 : 10); // short robot legs take quicker steps
        }
        rig.root.position.set(x, 0, z);
        rig.model.rotation.y = rig.heading;

        let lookYaw = 0;
        for (const other of AGENT_IDS) {
          const ow = walks[other];
          if (other !== id && ow?.visiting && s.handoffs[other]?.to === id) lookYaw = Math.max(-1, Math.min(1, Math.atan2(ow.x - x, ow.z - z) - rig.heading));
        }
        if (rig.kind === "robot") poseRobot(rig, { seat: rig.seat, walk: rig.walk, status: ag.status, paused, reduced, lookYaw, dt });
        else poseAvatar(rig, { seat: rig.seat, walk: rig.walk, status: ag.status, paused, reduced, lookYaw });

        // status badge (robots show the rest on their face)
        let key = "";
        if (paused) key = "paused";
        else if (ag.status === "waiting") key = "wait";
        else if (ag.status === "blocked") key = "blocked";
        else if (rig.kind === "human" && ag.status === "thinking") key = `think${1 + (Math.floor(tms / 350) % 3)}`;
        else if (rig.kind === "human" && ag.status === "done") key = "done";
        if (key !== rig.iconKey) {
          rig.iconKey = key;
          rig.icon.visible = key !== "";
          if (key) {
            const m = rig.icon.material as THREE.SpriteMaterial;
            m.map = iconTexture(key);
            m.needsUpdate = true;
          }
        }
        if (rig.kind === "human" && rig.icon.visible) rig.icon.position.set(0.62, 2.75 + (reduced ? 0 : Math.sin(tms / 380) * 0.05), 0.1);
      }

      for (const holo of studio.holos) {
        const ag = s.agents[holo.id];
        const paused = ag.paused || runPaused;
        const active = (ag.status === "working" || ag.status === "thinking" || ag.status === "talking") && !paused && !walks[holo.id];
        drawHolo(holo, ag.status, active && !reduced, paused, tms);
      }
      drawPipeline(studio.strip, s.run?.phase ?? "Waiting for a goal");
      studio.update(dt, reduced ? 0 : tms, activity / 3);
      watch();
      if (!reduced) fx.update(dt);
    };

    let raf = 0;
    let last = performance.now();
    let lastRender = 0;
    let frameNo = 0;
    let exposed = false;
    const frame = (tms: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || !onScreen) {
        last = tms;
        return;
      }
      const reduced = reducedRef.current;
      if (reduced && !dirty && tms - lastRender < 500) return;
      // On 120 Hz+ screens, skip alternate refreshes (still 60 to 90 frames a
      // second), leaving the processor free for the rest of the page.
      if (tms - lastRender < 1000 / 95) return;
      const start = performance.now();
      const rawDt = (tms - last) / 1000;
      const dt = Math.min(0.1, rawDt);
      last = tms;
      lastRender = tms;
      dirty = false;

      if (directorRef.current) directorStep(dt, tms / 1000);
      controls.update();
      update(dt, reduced ? 0 : tms, reduced);
      if (finish) finish.uniforms.time.value = (tms / 1000) % 100;
      // Shadows only move with the characters, so every other frame is plenty.
      if (frameNo++ % 2 === 0 || reduced) renderer.shadowMap.needsUpdate = true;
      renderer.info.reset();
      if (composer) composer.render(dt);
      else renderer.render(scene, camera);
      css.render(cssScene, camera);
      if (import.meta.env.DEV && !exposed) {
        exposed = true;
        // Dev-only handle for inspecting performance from the console.
        (window as unknown as { __office3d?: unknown }).__office3d = {
          renderer,
          scene,
          fx,
          camera,
          controls,
          studio,
          composer,
          bloom,
          target,
          get reflections() {
            return reflections;
          },
          /** Average ms per frame for n back-to-back renders, waiting for the GPU to finish. */
          bench(n = 20) {
            const gl = renderer.getContext();
            const px = new Uint8Array(4);
            const t0 = performance.now();
            for (let i = 0; i < n; i++) {
              update(1 / 60, performance.now(), false);
              if (i % 2 === 0) renderer.shadowMap.needsUpdate = true;
              if (composer) composer.render(1 / 60);
              else renderer.render(scene, camera);
            }
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            return +((performance.now() - t0) / n).toFixed(2);
          },
        };
      }

      for (const id of AGENT_IDS) {
        const a = anchors.current[id];
        const rig = rigs[id];
        if (!a) continue;
        // name tag floats just above the head, the speech bubble above the tag
        rig.headTop.getWorldPosition(tmp);
        place(a.name, tmp);
        place(a.bubble, tmp, true);
      }

      if (!reduced && rawDt < 0.25) {
        frameAvg += (rawDt - frameAvg) * 0.05;
        cpuAvg += ((performance.now() - start) / 1000 - cpuAvg) * 0.05;
        adapt(tms);
      }
    };
    raf = requestAnimationFrame(frame);
    const portraitTimer = window.setTimeout(() => renderPortraits(style), 600);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(portraitTimer);
      clearPortraits();
      ro.disconnect();
      io.disconnect();
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointerup", onUp);
      dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("webglcontextlost", onLost);
      controls.dispose();
      fx.dispose();
      holoRef.current = null;
      css.domElement.remove();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points) {
          o.geometry.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (sharedMaterials.has(m)) continue;
            const mm = m as THREE.MeshStandardMaterial;
            mm.map?.dispose();
            mm.emissiveMap?.dispose();
            m.dispose();
          }
        }
      });
      studio.reflector.dispose();
      (scene.background as THREE.Texture | null)?.dispose();
      envTex.dispose();
      pmrem.dispose();
      bloom?.dispose();
      composer?.dispose();
      target.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      dom.remove();
    };
  }, [style]);

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void wrapRef.current?.requestFullscreen().catch(() => {});
  };

  const { bubbles, order } = pickBubbles(state.messages, now(), speed);
  const run = state.run;
  const paused = run?.status === "paused";

  return (
    <div className="office office3d" ref={wrapRef}>
      <OfficeBar run={run}>
        {children}
        <div className="seg opt-wide" role="group" aria-label="Agent style">
          {(["robots", "people"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={style === s} className={style === s ? "on" : ""} onClick={() => setStyle(s)}>
              {s === "robots" ? "Robots" : "People"}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`tool-btn ${director && !reducedMotion ? "on" : ""}`}
          aria-pressed={director && !reducedMotion}
          disabled={reducedMotion}
          onClick={() => setDirector((d) => !d)}
          title="Director camera: follows whoever is working, like a live broadcast. Dragging the view turns it off."
        >
          <Icon name="camera" />
          <span>Director</span>
        </button>
        <button type="button" className="tool-btn icon-only opt-wide" onClick={() => resetView.current()} title="Reset the camera" aria-label="Reset the camera">
          <Icon name="recenter" />
        </button>
        {document.fullscreenEnabled && (
          <button
            type="button"
            className="tool-btn icon-only opt-wide"
            onClick={toggleFull}
            title={full ? "Exit full screen (Esc)" : "Fill the screen with the office"}
            aria-label={full ? "Exit full screen" : "Full screen"}
          >
            <Icon name={full ? "collapse" : "expand"} />
          </button>
        )}
      </OfficeBar>
      <div className="office-stage" ref={stageRef}>
        <div className="gl-mount" ref={mountRef} />
        {AGENT_IDS.map((id) => {
          const a = AGENTS[id];
          const ag = state.agents[id];
          const b = bubbles[id];
          const slot = (anchors.current[id] ??= { bubble: null, name: null });
          return (
            <div key={id}>
              <div className="agent-anchor" ref={(el) => void (slot.bubble = el)} style={{ zIndex: b ? 3 + order.indexOf(b.seq) : 1 }}>
                {b && (
                  <div className="bubble" style={{ borderColor: a.color }}>
                    <span className="bubble-to">to {b.to}</span>
                    {clip(b.text)}
                  </div>
                )}
              </div>
              <div className="agent-anchor" ref={(el) => void (slot.name = el)} style={{ zIndex: 2 }}>
                <button
                  type="button"
                  className={`nametag ${b ? "speaking" : ""}`}
                  style={{ ["--c" as string]: a.color }}
                  onClick={() => onSelectAgent(id)}
                  title={`${a.name}, ${a.role}: ${ag.status}${ag.detail ? ` (${ag.detail})` : ""}. Click to message.`}
                >
                  <i className={`dot st-${ag.status}`} />
                  {a.name}
                </button>
              </div>
            </div>
          );
        })}
        <p className="office-hint">Drag to rotate · click into the scene, then scroll to zoom · click someone to message them</p>
        {full && state.approval && (
          <div className="office-banner" role="status">
            <strong>{AGENTS[state.approval.from].name} is waiting for you:</strong> {state.approval.title} <span>Press Esc to go back and answer.</span>
          </div>
        )}
        {paused && (
          <div className="office-paused">
            <span>
              Paused
              {run?.pauseReason === "budget" ? ": budget reached" : run?.pauseReason === "error" ? ": error" : ""}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Soft radial backdrop behind the floating studio. */
function backgroundTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(256, 110, 20, 256, 130, 320);
  g.addColorStop(0, "#1d2350");
  g.addColorStop(0.5, "#121733");
  g.addColorStop(1, "#07080f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
