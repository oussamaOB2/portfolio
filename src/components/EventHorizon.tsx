"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { GPUComputationRenderer } from "three/examples/jsm/misc/GPUComputationRenderer.js";
import * as fx from "./effects";
import { blackHoleFragment, blackHoleVertex } from "./blackHoleShader";
import { CAMERA_PATH, poseAt } from "./eventHorizonTimeline";
import { step, type Spring } from "./motion";

const MAUVE = 0xcba6f7;
const BLUE = 0x89b4fa;
const CRUST = 0x11111b;

/** Probes WebGL before constructing the renderer, so no console errors appear when WebGL is off. */
function probeGL(): { software: boolean } | null {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return null;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? "").toLowerCase() : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { software: /swiftshader|llvmpipe|software|basic render|swangle/.test(r) };
  } catch {
    return null;
  }
}

/**
 * Timeline anchors: each real section start/end maps to a key `at` in eventHorizonTimeline.ts,
 * so the film aligns with the page on desktop (long pinned story) and on phones (short story).
 */
const ANCHORS: { id?: string; edge?: "start" | "end"; frac?: number; at: number }[] = [
  { at: 0.0 }, // top of the page: The Signal
  { id: "story", edge: "start", at: 0.02 }, // story track begins: the cube still floats
  { id: "story", edge: "start", frac: 0.62, at: 0.28 }, // last captions: approach begins
  { id: "story", edge: "start", frac: 0.9, at: 0.42 }, // Next chapter: the plunge
  { id: "story", edge: "end", at: 0.5 }, // end of the plunge: blackout
  { id: "work", edge: "start", at: 0.6 }, // out the other side: particle cube
  { id: "atlas", edge: "start", at: 0.72 }, // The Mind (follows the cursor)
  { id: "experience", edge: "start", at: 0.82 }, // nebula starts to rise
  { id: "contact", edge: "start", at: 0.92 }, // Big Bang
  { at: 1.0 }, // page end: the cube is reborn
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Scroll journey "Event Horizon" (black hole, plunge, particle mind, Big Bang).
 * Elements marked `data-depth` (project cards) blur as they leave the middle of the screen.
 */
export default function EventHorizon() {
  const host = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const glInfo = probeGL();
    if (!glInfo) return; // no WebGL: CSS background stays, no console errors
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const software = glInfo.software;
    const staticMode = reduce || software; // software GL / reduced motion: one still frame per scroll position
    const small = window.innerWidth < 768;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !small, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the dark host stays
    }
    renderer.setClearColor(CRUST);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);

    // Half-float render targets where supported (needed by the GPGPU sim); 8-bit otherwise.
    const gl = renderer.getContext();
    const floatRT =
      gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    const rtType = floatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;

    // Spacetime grid: the shader bends it and sends one shockwave at start
    const uniforms = { uWell: { value: 1 }, uWave: { value: 0 }, uFade: { value: 1 } };
    const grid = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 50, 70, 70).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms,
        wireframe: true,
        transparent: true,
        depthWrite: false,
        vertexShader: `
          uniform float uWell, uWave; varying float vFade;
          void main() {
            vec3 p = position;
            float r = length(p.xz - vec2(0.0, -8.0));
            p.y = -2.6 - uWell * 3.0 / (1.0 + r * r * 0.15);
            p.y += sin((r - uWave) * 3.0) * exp(-abs(r - uWave)) * 0.35 * step(uWave, 25.0);
            vFade = 1.0 - smoothstep(8.0, 25.0, length(position.xz));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: `
          uniform float uFade; varying float vFade;
          void main() { gl_FragColor = vec4(0.25, 0.46, 0.95, 0.14 * vFade * uFade); }`,
      }),
    );
    scene.add(grid);
    const gridLineMat = grid.material as THREE.ShaderMaterial;
    const gridDebugMat = new THREE.ShaderMaterial({
      uniforms,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      vertexShader: gridLineMat.vertexShader,
      fragmentShader: `
        varying float vFade;
        void main() { gl_FragColor = vec4(0.55, 0.95, 0.75, 0.55 * vFade); }`,
    });

    // Black hole: drawn to a smaller buffer, then used as the backdrop
    const sky = new THREE.WebGLRenderTarget(1, 1, { type: rtType, depthBuffer: false });
    const holePos = new THREE.Vector3(0, 0, -8);
    const bh = {
      uInvProj: { value: new THREE.Matrix4() },
      uCamWorld: { value: new THREE.Matrix4() },
      uCam: { value: new THREE.Vector3() },
      uHole: { value: holePos },
      uRadius: { value: 0.3 },
      uTime: { value: 0 },
      uStars: { value: 1 },
      uNebula: { value: 0 },
      uSteps: { value: 180 },
      uXray: { value: 0 },
    };
    const skyScene = new THREE.Scene();
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: bh,
        vertexShader: blackHoleVertex,
        fragmentShader: blackHoleFragment,
        depthWrite: false,
      }),
    );
    quad.frustumCulled = false;
    skyScene.add(quad);
    scene.background = sky.texture;

    // Image-based lighting, plus a warm key light coming from the disc
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.55;
    const key = new THREE.PointLight(0xffa060, 60, 0, 1.6);
    key.position.copy(holePos);
    scene.add(key);

    // The cube with its orbit ring
    const cube = new THREE.Group(); // position and scale
    const spin = new THREE.Group(); // rotation and drag
    const glow = (color: number, opacity: number) =>
      new THREE.MeshBasicMaterial({
        color,
        opacity,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    const box = new RoundedBoxGeometry(1.5, 1.5, 1.5, 12, 0.08);
    const spaghetti = { value: 0 };
    const skin = new THREE.MeshPhysicalMaterial({
      color: MAUVE,
      metalness: 0.85,
      roughness: 0.16,
      clearcoat: 1,
      iridescence: 1,
      iridescenceIOR: 1.6,
    });
    skin.onBeforeCompile = (shader) => {
      shader.uniforms.uSpaghetti = spaghetti;
      shader.vertexShader =
        "uniform float uSpaghetti;\n" +
        shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>" + fx.spaghettiChunk);
    };
    spin.add(new THREE.Mesh(box, skin));
    // Fresnel rim light
    const rim = new THREE.Mesh(
      box,
      new THREE.ShaderMaterial({
        uniforms: { uSpaghetti: spaghetti },
        vertexShader: fx.fresnelVertex,
        fragmentShader: fx.fresnelFragment,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    rim.scale.setScalar(1.015);
    spin.add(rim);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.52, 1.52, 1.52)),
      new THREE.LineBasicMaterial({ color: MAUVE, transparent: true, opacity: 0.55 }),
    );
    spin.add(edges);
    spin.rotation.set(0.45, 0.6, 0);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.012, 8, 96), glow(BLUE, 0.8));
    orbit.rotation.x = 1.2;
    cube.add(spin, orbit);
    scene.add(cube);

    // Stars are short lines, so they can stretch into streaks
    const COUNT = small ? 350 : 900;
    const seeds = Array.from(
      { length: COUNT },
      () => new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.3) * 24, -Math.random() * 30),
    );
    const starPos = new Float32Array(COUNT * 6);
    const starGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.LineBasicMaterial({ color: 0xcdd6f4, transparent: true, opacity: 0 });
    const stars = new THREE.LineSegments(starGeo, starMat);
    stars.frustumCulled = false;
    scene.add(stars);

    // GPGPU particle swarm (fewer particles on phones; bloom off on phones too)
    const side = small ? 64 : 160;
    const gpu = new GPUComputationRenderer(side, side, renderer);
    gpu.setDataType(rtType === THREE.HalfFloatType ? THREE.HalfFloatType : THREE.FloatType);
    const seed = gpu.createTexture();
    // createTexture() returns a Float32Array-backed DataTexture (world units, not half floats).
    const data = seed.image.data as Float32Array;
    for (let i = 0; i < data.length; i++) data[i] = i % 4 === 3 ? 1 : Math.random() * 2 - 1;
    const sim = gpu.addVariable("texturePosition", fx.simulationShader, seed);
    gpu.setVariableDependencies(sim, [sim]);
    const simU = sim.material.uniforms;
    simU.uTime = { value: 0 };
    simU.uDelta = { value: 0.016 };
    simU.uShape = { value: 0 };
    const gpuError = rtType === THREE.UnsignedByteType ? "no float render targets" : gpu.init();
    if (gpuError) console.warn("Particles unavailable:", gpuError);
    const uvs = new Float32Array(side * side * 3);
    for (let i = 0; i < side * side; i++)
      uvs.set([((i % side) + 0.5) / side, (Math.floor(i / side) + 0.5) / side, 0], i * 3);
    const pu = {
      uPositions: { value: null as THREE.Texture | null },
      uSize: { value: 2 },
      uOpacity: { value: 0 },
      uShape: { value: 0 },
      uXray: { value: 0 },
    };
    const swarmMat = new THREE.ShaderMaterial({
      uniforms: pu,
      vertexShader: fx.particleVertex,
      fragmentShader: fx.particleFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const swarm = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(uvs, 3)),
      swarmMat,
    );
    swarm.frustumCulled = false;
    scene.add(swarm);

    // Post-processing: bloom only on bright pixels (HTML text is never affected), then the grade
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.45, 0.62);
    bloom.enabled = !small && !staticMode;
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const grade = new ShaderPass(fx.gradeShader);
    composer.addPass(grade);

    // Catmull-Rom camera spline
    const path = new THREE.CatmullRomCurve3(CAMERA_PATH.map((p) => new THREE.Vector3(...p)));
    let previous = performance.now();

    let narrow = small;
    let raf = 0;
    let progress = 0;
    const spring: Spring = { value: 0, velocity: 0 };
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let frame = 0;
    let xray = false;
    const start = performance.now();

    // Free slot on the first screen for the Act 1 cube (measured from the DOM so it never
    // sits behind the headline or the terminal card). Desktop: right of the copy, above the
    // terminal. Phone: the band between the navbar badge and the headline.
    const slot = { cx: window.innerWidth - 100, cy: 160, side: 110 };
    const measureSlot = () => {
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const nav = document.querySelector("header");
      const navBottom = nav ? nav.getBoundingClientRect().bottom : 64;
      const hero = document.getElementById("home");
      const hr = hero?.querySelector("h1")?.getBoundingClientRect();
      const br = hero?.querySelector(".hero-rise")?.getBoundingClientRect();
      const tr = hero?.querySelector(".terminal")?.getBoundingClientRect();
      if (vw >= 1024 && tr && hr && br) {
        const textRight = Math.max(hr.right, br.right);
        const left = textRight + 20;
        const right = vw - 24;
        const top = navBottom + 12;
        const bottom = Math.min(tr.top - 12, top + Math.min(vw, vh) * 0.24);
        const w = right - left;
        const h = bottom - top;
        if (w > 120 && h > 100) {
          const side = Math.round(Math.min(w * 0.62, h, Math.min(vw, vh) * 0.24));
          slot.side = side;
          slot.cx = Math.round(left + w * 0.42);
          slot.cy = Math.round(top + h / 2);
          return;
        }
      }
      if (hr && br) {
        const top = navBottom + 4;
        const bottom = Math.min(br.top, hr.top) - 6;
        const h = bottom - top;
        const w = vw - 32;
        if (h >= 40) {
          const s = Math.round(Math.min(h, 84, w * 0.3));
          slot.side = s;
          slot.cx = Math.round(vw - 16 - s / 2);
          slot.cy = Math.round(top + h / 2);
          return;
        }
      }
      slot.side = 56;
      slot.cx = vw - 44;
      slot.cy = navBottom + 32;
    };

    // Adaptive quality: measured over the first ~45 frames; lowered once if below 30 fps.
    const quality = { steps: small ? 150 : 220, scale: small ? 0.7 : 0.75, frames: 0, acc: 0, tuned: false };

    // Section-anchored progress: scroll fraction -> timeline `at`.
    let anchors: { y: number; at: number }[] = [];
    const measureAnchors = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      anchors = ANCHORS.map((d) => {
        let y = d.at === 0 ? 0 : d.at === 1 ? max : 0;
        if (d.id) {
          const node = document.getElementById(d.id);
          if (node) {
            const r = node.getBoundingClientRect();
            const top = r.top + window.scrollY;
            const travel = Math.max(0, r.height - window.innerHeight);
            // Pinned sections provide `height - vh` of scroll; unpinned mobile story gives
            // its own height as the travel range so the chapters still progress.
            const range = travel > 0 ? travel : r.height * 0.85;
            y = top + range * (d.edge === "end" ? 1 : (d.frac ?? 0));
          }
        }
        return { y: Math.min(max, Math.max(0, y)), at: d.at };
      });
      for (let i = 1; i < anchors.length; i++)
        if (anchors[i].y < anchors[i - 1].y) anchors[i].y = anchors[i - 1].y;
    };
    const readProgress = () => {
      if (!anchors.length) return 0;
      const y = window.scrollY;
      if (y <= anchors[0].y) return anchors[0].at;
      for (let i = 1; i < anchors.length; i++) {
        const a = anchors[i - 1];
        const b = anchors[i];
        if (y <= b.y) {
          const t = b.y === a.y ? 1 : (y - a.y) / (b.y - a.y);
          return a.at + (b.at - a.at) * t;
        }
      }
      return anchors[anchors.length - 1].at;
    };

    const isLatte = () => document.documentElement.getAttribute("data-theme") === "latte";

    const draw = (now: number) => {
      if (isLatte()) return; // light theme: the CSS base shows instead of the scene
      const target = readProgress();
      // Static modes (reduced motion / software GL) jump straight to the pose of the scroll
      // position, with no easing: one still frame per scroll position.
      // Live mode uses one critically damped spring with the real frame delta, so the
      // motion feels identical at 30, 60 or 144 fps.
      const frameDt = Math.min(0.1, (now - previous) / 1000);
      progress = staticMode ? target : step(spring, target, frameDt);
      // Debug/E2E telemetry: journey progress + render mode on the host element.
      el.dataset.ehP = progress.toFixed(3);
      el.dataset.ehMode = staticMode ? "static" : "live";
      const s = poseAt(progress);

      const delta = frameDt;
      previous = now;
      frame += 1;
      // X-ray debug view (Under the hood button): wireframe cube/grid/particles, flat debug black hole.
      bh.uXray.value = xray ? 1 : 0;
      pu.uXray.value = xray ? 1 : 0;
      if (xray) {
        grid.material = gridDebugMat;
        skin.wireframe = true;
        (rim.material as THREE.ShaderMaterial).wireframe = true;
        (edges.material as THREE.LineBasicMaterial).color.setHex(0x7dffb2);
        (edges.material as THREE.LineBasicMaterial).opacity = 1;
        (orbit.material as THREE.MeshBasicMaterial).wireframe = true;
        swarmMat.blending = THREE.NormalBlending;
        grade.uniforms.uBlackout.value = 0;
        grade.uniforms.uAberration.value = 0;
      } else {
        swarmMat.blending = THREE.AdditiveBlending;
        grid.material = gridLineMat;
        skin.wireframe = false;
        (rim.material as THREE.ShaderMaterial).wireframe = false;
        (edges.material as THREE.LineBasicMaterial).color.setHex(MAUVE);
        (edges.material as THREE.LineBasicMaterial).opacity = 0.55;
      }

      path.getPoint(progress, camera.position);
      camera.lookAt(0, 0, -6);

      // Position the cube: during the reading part (Act 1 + story hold) it sits in the
      // DOM-measured free slot so it is visible but never behind the terminal card; from the
      // approach into the plunge onward the timeline's world path takes over.
      const away = Math.min(1, progress / 0.42);
      const approach = reduce ? 0 : clamp01((progress - 0.3) / 0.1);
      if (approach < 1) {
        const depth = 6.2;
        const vw = el.clientWidth;
        const vh = el.clientHeight;
        camera.updateMatrixWorld();
        const ndc = new THREE.Vector2((slot.cx / vw) * 2 - 1, 1 - (slot.cy / vh) * 2);
        const slotPos = new THREE.Vector3(ndc.x, ndc.y, 0.5).unproject(camera);
        slotPos.sub(camera.position).normalize().multiplyScalar(depth).add(camera.position);
        // On phones the cube slides to centre for the plunge.
        const wx = narrow ? 0.7 * (1 - away) : s.cubeX;
        const wy = narrow ? s.cubeY + 1.6 * (1 - away) : s.cubeY;
        cube.position.lerpVectors(slotPos, new THREE.Vector3(wx, wy, s.cubeZ), approach);
      } else {
        const wx = narrow ? 0.7 * (1 - away) : s.cubeX;
        const wy = narrow ? s.cubeY + 1.6 * (1 - away) : s.cubeY;
        cube.position.set(wx, wy, s.cubeZ);
      }
      // Slot scale: the cube body (1.5 units) spans `slot.side` px at the slot depth;
      // world units per pixel at that depth. From the approach onward use the timeline scale.
      const viewDepth = 6.2;
      const visH = 2 * Math.tan((camera.fov * Math.PI) / 360) * viewDepth;
      const worldPerPx = visH / el.clientHeight;
      const slotScale = (worldPerPx * slot.side) / 1.5;
      const worldScale = slotScale * (1 - approach) + s.cubeScale * (narrow ? 0.55 : 1) * approach;
      cube.scale.setScalar(Math.max(worldScale, 0.0001));
      cube.visible = worldScale > 0.01;
      spaghetti.value = reduce ? 0 : s.spaghetti;
      // Face the pull straight on while being stretched
      spin.rotation.x *= 1 - s.spaghetti * 0.15;
      spin.rotation.y *= 1 - s.spaghetti * 0.15;
      spin.rotation.z *= 1 - s.spaghetti * 0.15;
      edges.visible = s.spaghetti < 0.05;
      orbit.visible = s.spaghetti < 0.3;
      if (!staticMode && !dragging) spin.rotation.y += 0.004;

      const streakVis = reduce ? 0 : s.streak;
      bh.uRadius.value = s.holeScale * 0.5;
      bh.uTime.value = staticMode ? 0 : (now - start) * 0.001;
      bh.uStars.value = 1 - streakVis;
      starMat.opacity = streakVis * 0.8;
      uniforms.uWell.value = s.well;
      uniforms.uFade.value = (1 - streakVis * 0.85) * (1 - s.particles * 0.7);
      bh.uNebula.value = s.nebula;

      swarm.visible = s.particles > 0.01 && !gpuError;
      if (swarm.visible) {
        simU.uTime.value = staticMode ? 0 : (now - start) * 0.001;
        simU.uDelta.value = staticMode ? 0.08 : delta;
        simU.uShape.value = s.shape;
        // Static modes run a few settle iterations so the particles gather into the shape.
        const iters = staticMode ? 14 : 1;
        for (let i = 0; i < iters; i++) gpu.compute();
        pu.uPositions.value = gpu.getCurrentRenderTarget(sim).texture;
        pu.uOpacity.value = s.particles * (1 + Math.max(0, s.shape - 1));
        pu.uShape.value = s.shape;
        swarm.position.set(narrow ? 0 : 1.6, 0, -2);
        swarm.rotation.y = staticMode ? 0.4 : Math.sin((now - start) * 0.0001) * 0.6;
      }
      grade.uniforms.uAberration.value = xray || reduce ? 0 : s.aberration;
      grade.uniforms.uTime.value = staticMode ? 0 : now * 0.001;
      grade.uniforms.uBlackout.value = xray || reduce ? 0 : s.blackout;

      // Depth of field for cards marked data-depth (throttled: every 4th frame or static redraw).
      if (!reduce && (frame % 4 === 0 || staticMode)) {
        document.querySelectorAll<HTMLElement>("[data-depth]").forEach((card) => {
          const r = card.getBoundingClientRect();
          const off = Math.abs(r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
          card.style.filter = off > 0.3 ? `blur(${Math.min(5, (off - 0.3) * 12).toFixed(1)}px)` : "";
        });
      }
      uniforms.uWave.value = staticMode ? 99 : (now - start) * 0.008;

      for (let i = 0; i < COUNT; i++) {
        const p = seeds[i];
        const i6 = i * 6;
        starPos[i6] = p.x;
        starPos[i6 + 1] = p.y;
        starPos[i6 + 2] = p.z;
        starPos[i6 + 3] = p.x;
        starPos[i6 + 4] = p.y;
        starPos[i6 + 5] = p.z - 0.03 - streakVis * 4;
      }
      starGeo.attributes.position.needsUpdate = true;
      // Dim the scene behind the text while the visitor reads.
      if (veil.current) veil.current.style.opacity = reduce ? "0.3" : window.scrollY > 80 ? "0.3" : "0";

      camera.updateMatrixWorld();
      bh.uInvProj.value.copy(camera.projectionMatrixInverse);
      bh.uCamWorld.value.copy(camera.matrixWorld);
      bh.uCam.value.copy(camera.position);
      renderer.setRenderTarget(sky);
      renderer.render(skyScene, camera);
      renderer.setRenderTarget(null);
      composer.render();
    };

    const loop = (now: number) => {
      if (!document.hidden) {
        const before = performance.now();
        draw(now);
        // FPS probe on real devices: first 45 frames; drop quality once if below 30 fps.
        if (!quality.tuned && !staticMode) {
          quality.frames += 1;
          quality.acc += performance.now() - before;
          if (quality.frames >= 45) {
            quality.tuned = true;
            if (quality.acc / quality.frames > 33.3) {
              quality.steps = narrow ? 90 : 130;
              quality.scale = narrow ? 0.5 : 0.55;
              bloom.enabled = false;
              resize();
            }
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };

    // Static mode: coalesce scroll events into one still draw per frame.
    let pending = false;
    const requestDraw = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame((now) => {
        pending = false;
        draw(now);
      });
    };

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      narrow = w < 768;
      if (!quality.tuned) {
        quality.steps = narrow ? 150 : 220;
        quality.scale = narrow ? 0.7 : 0.75;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, narrow ? 1 : 1.5));
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
      pu.uSize.value = renderer.getPixelRatio() * 2.2;
      const scale = renderer.getPixelRatio() * quality.scale;
      sky.setSize(Math.round(w * scale), Math.round(h * scale));
      bh.uSteps.value = quality.steps;
      measureSlot();
      measureAnchors();
      if (staticMode) requestDraw();
    };

    // Drag to spin. Only a touch that starts on the cube blocks page scrolling.
    const ray = new THREE.Raycaster();
    const onCube = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      scene.updateMatrixWorld();
      ray.setFromCamera(new THREE.Vector2((x / r.width) * 2 - 1, 1 - (y / r.height) * 2), camera);
      return ray.intersectObject(spin, true).some((hit) => hit.object instanceof THREE.Mesh);
    };
    const isControl = (t: EventTarget | null) =>
      t instanceof Element && !!t.closest("a,button,input,textarea,select,label,[role=button]");
    const down = (e: PointerEvent) => {
      if (isControl(e.target) || !onCube(e.clientX, e.clientY)) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      spin.rotation.y += (e.clientX - lastX) * 0.01;
      spin.rotation.x += (e.clientY - lastY) * 0.01;
      lastX = e.clientX;
      lastY = e.clientY;
      if (staticMode) requestDraw();
    };
    const up = () => {
      dragging = false;
    };
    const touchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!isControl(e.target) && onCube(t.clientX, t.clientY)) e.preventDefault();
    };

    const onTheme = () => {
      if (staticMode) requestDraw();
    };
    const themeObserver = new MutationObserver(onTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const onXray = (e: Event) => {
      xray = Boolean((e as CustomEvent<boolean>).detail);
      if (staticMode) requestDraw();
    };
    window.addEventListener("eh:xray", onXray as EventListener);
    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("touchstart", touchStart, { passive: false });
    if (staticMode) window.addEventListener("scroll", requestDraw, { passive: true });
    resize();
    if (staticMode) requestDraw();
    else raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      themeObserver.disconnect();
      window.removeEventListener("scroll", requestDraw);
      window.removeEventListener("eh:xray", onXray as EventListener);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("touchstart", touchStart);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (m.material as THREE.Material | undefined)?.dispose();
      });
      composer.passes.forEach((pass) => pass.dispose());
      composer.dispose();
      gpu.dispose();
      document.querySelectorAll<HTMLElement>("[data-depth]").forEach((card) => (card.style.filter = ""));
      quad.geometry.dispose();
      (quad.material as THREE.Material).dispose();
      sky.dispose();
      env.dispose();
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      aria-hidden
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      <div ref={veil} style={{ position: "absolute", inset: 0, background: "#11111b", opacity: 0 }} />
    </div>
  );
}
