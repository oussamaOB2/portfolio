"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { storyState } from "@/lib/story";
import { cameraPose, spaceState } from "@/lib/spacetime";

/**
 * Single WebGL scene behind the whole portfolio:
 *  - Einstein spacetime grid (gravity well displacement, additive glow)
 *  - black hole: event horizon sphere + Fresnel photon ring + spinning accretion arcs
 *  - drifting starfield
 *  - interactive cube (drag to rotate) — visible on the first screen on desktop and mobile
 *
 * Runs on every viewport with adaptive quality. Software GL (SwiftShader/llvmpipe)
 * and reduced-motion get a single static frame instead of an animation loop.
 * When WebGL cannot start, the element renders nothing and `.rel-fallback` (CSS) covers it.
 */

const PALETTES = {
  mocha: {
    grid: 0x8caaee,
    gridWarm: 0xb4befe,
    horizon: 0x05050a,
    ring: 0xcba6f7,
    stars: 0xe6e9ef,
    cube: 0x3a2f5c,
    cubeEdge: 0xcba6f7,
  },
  latte: {
    grid: 0x3c5fa8,
    gridWarm: 0x6d4eb8,
    horizon: 0x1a1428,
    ring: 0x8839ef,
    stars: 0x5c5f77,
    cube: 0x6c5a9c,
    cubeEdge: 0x8839ef,
  },
} as const;

type PaletteKey = keyof typeof PALETTES;

const GRID_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uMass;
  uniform float uPulse;
  varying float vDepth;
  varying vec2 vXZ;

  void main() {
    vec3 p = position;
    float r2 = p.x * p.x + p.y * p.y;
    float well = -uMass / sqrt(r2 + 0.55);
    float ripple = sin(sqrt(r2) * 1.6 - uTime * 0.9) * 0.05 * exp(-r2 * 0.12) * (1.0 + uPulse * 1.6);
    p.z = well + ripple;
    vDepth = clamp(-well * 0.35, 0.0, 1.0);
    vXZ = p.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const GRID_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uWarm;
  uniform float uFade;
  varying float vDepth;
  varying vec2 vXZ;

  void main() {
    float d = length(vXZ);
    float fade = 1.0 - smoothstep(3.5, 12.0, d);
    vec3 col = mix(uColor, uWarm, clamp(vDepth * 1.1, 0.0, 1.0));
    col += uWarm * vDepth * 0.45;
    float core = exp(-d * 0.55) * 0.9;
    col += uWarm * core;
    float a = (0.18 + vDepth * 0.8 + core * 0.5) * fade * uFade;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  }
`;

const RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RING_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uPulse;
  varying vec2 vUv;
  void main() {
    float band = smoothstep(0.40, 0.50, vUv.y) * (1.0 - smoothstep(0.50, 0.56, vUv.y));
    float halo = smoothstep(0.30, 0.50, vUv.y) * (1.0 - smoothstep(0.50, 0.9, vUv.y)) * 0.35;
    float shimmer = 0.75 + 0.25 * sin(vUv.x * 46.0 + uPulse * 8.0);
    float a = (band + halo) * shimmer * (0.75 + uPulse * 0.6);
    gl_FragColor = vec4(uColor * (1.0 + uPulse * 0.5), a);
  }
`;

/**
 * Probes WebGL availability before any THREE.WebGLRenderer is constructed (three logs
 * console.error when context creation fails). Returns null when WebGL is unavailable,
 * otherwise whether the device is a software rasterizer (SwiftShader/llvmpipe).
 */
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

export default function RelativityBackground() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const small = window.innerWidth < 768;
    const dprCap = small ? 1.25 : 1.6;
    const gridSeg = small ? 44 : 64;
    const starCount = small ? 260 : 520;

    const glInfo = probeGL();
    if (!glInfo) return;
    const software = glInfo.software;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: "high-performance" });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(52, host.clientWidth / Math.max(host.clientHeight, 1), 0.1, 120);

    // Screen-space slot for the cube (centre + side in CSS px), measured from the real hero
    // layout so the cube always sits in a free corner of the first screen: top-right below
    // the navbar on wide screens, in the gap right of the status badge (or above it) on phones.
    const slot = { cx: host.clientWidth - 80, cy: 140, side: 84 };
    const measureSlot = () => {
      const vw = host.clientWidth;
      const vh = host.clientHeight;
      const nav = document.querySelector("header");
      const navBottom = nav ? nav.getBoundingClientRect().bottom : 64;
      if (vw >= 1024) {
        const side = Math.round(Math.min(vw, vh) * 0.135);
        slot.side = side;
        slot.cx = vw - 28 - side / 2;
        slot.cy = navBottom + 22 + side / 2;
        return;
      }
      const hero = document.getElementById("home");
      const badge = hero?.querySelector(".hero-rise");
      const containerRight = vw - 16;
      const br = badge?.getBoundingClientRect();
      if (!br) {
        slot.side = 60;
        slot.cx = containerRight - 30;
        slot.cy = navBottom + 40;
        return;
      }
      const gapRight = containerRight - br.right - 6;
      if (gapRight >= 46) {
        const side = Math.round(Math.min(64, gapRight));
        slot.side = side;
        slot.cx = br.right + 4 + side / 2;
        slot.cy = br.top + br.height / 2;
        return;
      }
      // No room beside the badge (very narrow phones): band between navbar and badge.
      const bandTop = navBottom + 4;
      const bandH = Math.max(30, br.top - bandTop - 4);
      const side = Math.round(Math.min(48, bandH));
      slot.side = side;
      slot.cx = containerRight - side / 2;
      slot.cy = bandTop + side / 2;
    };
    measureSlot();
    const cubeTarget = new THREE.Vector3();

    let key: PaletteKey = document.documentElement.getAttribute("data-theme") === "latte" ? "latte" : "mocha";
    let pal = PALETTES[key];

    // 1. Einstein spacetime grid: plane in XY, displaced along +Z (local), laid flat via mesh rotation.
    const gridGeo = new THREE.PlaneGeometry(24, 24, gridSeg, gridSeg);
    const gridMat = new THREE.ShaderMaterial({
      vertexShader: GRID_VERT,
      fragmentShader: GRID_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uMass: { value: 2.6 },
        uPulse: { value: 0 },
        uColor: { value: new THREE.Color(pal.grid) },
        uWarm: { value: new THREE.Color(pal.gridWarm) },
        uFade: { value: 0.95 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      wireframe: true,
    });
    const grid = new THREE.Mesh(gridGeo, gridMat);
    grid.rotation.x = -Math.PI / 2;
    grid.position.y = -0.6;
    scene.add(grid);

    // 2. Black hole group
    const hole = new THREE.Group();
    hole.position.set(small ? 0.9 : 2.4, small ? 1.5 : 0.3, 0);
    scene.add(hole);

    const horizonMat = new THREE.MeshBasicMaterial({ color: pal.horizon });
    const horizon = new THREE.Mesh(new THREE.SphereGeometry(0.92, 40, 28), horizonMat);
    hole.add(horizon);

    const haloMat = new THREE.MeshBasicMaterial({ color: pal.horizon, transparent: true, opacity: 0.45, depthWrite: false });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.16, 32, 24), haloMat);
    hole.add(halo);

    const ringMat = new THREE.ShaderMaterial({
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      uniforms: { uColor: { value: new THREE.Color(pal.ring) }, uPulse: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.75, 96), ringMat);
    ring.rotation.x = Math.PI / 2.18;
    hole.add(ring);
    const ringTilt = new THREE.Mesh(new THREE.RingGeometry(1.16, 1.42, 96), ringMat);
    ringTilt.rotation.set(0.2, 0.3, 1.15);
    hole.add(ringTilt);

    const arcMat = new THREE.MeshBasicMaterial({
      color: pal.gridWarm,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arcs: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(1.45 + i * 0.32, 1.5 + i * 0.32, 64, 1, 0, Math.PI * (0.5 + i * 0.18)),
        arcMat,
      );
      arc.rotation.x = Math.PI / 2.1;
      arc.rotation.z = i * 1.1;
      hole.add(arc);
      arcs.push(arc);
    }

    // 3. Starfield
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 7 + Math.random() * 16;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) * 0.7;
      starPos[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 2;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: pal.stars,
      size: small ? 0.045 : 0.06,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const starfield = new THREE.Points(starGeo, starMat);
    scene.add(starfield);

    // 4. Interactive cube — placed in screen space so it is always on the first screen
    // (top-right free zone on desktop; gap right of the status badge on mobile).
    const cubeGroup = new THREE.Group();
    scene.add(cubeGroup);

    const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
    const cubeMat = new THREE.MeshStandardMaterial({
      color: pal.cube,
      metalness: 0.55,
      roughness: 0.28,
      emissive: new THREE.Color(pal.gridWarm),
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.92,
    });
    const cube = new THREE.Mesh(cubeGeo, cubeMat);
    const edgeMat = new THREE.LineBasicMaterial({ color: pal.cubeEdge, transparent: true, opacity: 0.95 });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeo), edgeMat);
    cubeGroup.add(cube, edges);
    cube.rotation.set(0.5, 0.72, 0.12);

    const cubeLight = new THREE.PointLight(pal.ring, 26, 14, 1.6);
    scene.add(cubeLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(-2, 5, 4);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(pal.gridWarm, 1.0);
    fillLight.position.set(4, 2, -3);
    scene.add(fillLight);

    // Theme sync
    const applyPalette = () => {
      key = document.documentElement.getAttribute("data-theme") === "latte" ? "latte" : "mocha";
      pal = PALETTES[key];
      gridMat.uniforms.uColor.value.set(pal.grid);
      gridMat.uniforms.uWarm.value.set(pal.gridWarm);
      ringMat.uniforms.uColor.value.set(pal.ring);
      horizonMat.color.set(pal.horizon);
      haloMat.color.set(pal.horizon);
      arcMat.color.set(pal.gridWarm);
      starMat.color.set(pal.stars);
      cubeMat.color.set(pal.cube);
      cubeMat.emissive.set(pal.gridWarm);
      edgeMat.color.set(pal.cubeEdge);
      cubeLight.color.set(pal.ring);
      fillLight.color.set(pal.gridWarm);
      const additive = key === "mocha";
      const isAdd = gridMat.blending === THREE.AdditiveBlending;
      if (additive !== isAdd) {
        gridMat.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
        gridMat.needsUpdate = true;
        ringMat.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
        ringMat.needsUpdate = true;
        arcMat.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
        arcMat.needsUpdate = true;
      }
    };
    applyPalette();
    const themeObserver = new MutationObserver(applyPalette);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // Scroll + pointer
    const scroll = { progress: 0, lastScroll: performance.now() };
    const measure = () => {
      scroll.lastScroll = performance.now();
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      scroll.progress = Math.min(Math.max(window.scrollY / max, 0), 1);
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });

    const onResize = () => {
      const cw = host.clientWidth;
      const ch = Math.max(host.clientHeight, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.6));
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      measureSlot();
      if (software) render(performance.now());
    };
    window.addEventListener("resize", onResize);

    const pointer = { x: 0, y: 0 };
    const drag = { active: false, vx: 0, vy: 0, lastX: 0, lastY: 0 };

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hitCube = (x: number, y: number) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      return raycaster.intersectObject(cube, false).length > 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (drag.active) {
        drag.vx += (e.clientX - drag.lastX) * 0.006;
        drag.vy += (e.clientY - drag.lastY) * 0.006;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.button > 0 || !hitCube(e.clientX, e.clientY)) return;
      drag.active = true;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
    };
    // Touch: prevent page scroll only when the finger starts on the cube.
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t || !hitCube(t.clientX, t.clientY)) return;
      drag.active = true;
      drag.lastX = t.clientX;
      drag.lastY = t.clientY;
      e.preventDefault();
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!drag.active) return;
      const t = e.touches[0];
      if (!t) return;
      drag.vx += (t.clientX - drag.lastX) * 0.006;
      drag.vy += (t.clientY - drag.lastY) * 0.006;
      drag.lastX = t.clientX;
      drag.lastY = t.clientY;
      e.preventDefault();
    };
    const endDrag = () => {
      drag.active = false;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", endDrag, { passive: true });
    window.addEventListener("pointercancel", endDrag, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: false });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", endDrag, { passive: true });

    // Visibility gating
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting || entry.intersectionRatio > 0;
    });
    io.observe(host);

    const camTarget = new THREE.Vector3();
    const cubeQuatDir = new THREE.Vector3();
    let lastT = performance.now();
    let lastBoxReport = 0;

    const corner = new THREE.Vector3();
    const projectCube = () => {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
        corner.set(sx, sy, sz).applyQuaternion(cube.quaternion).multiplyScalar(cubeGroup.scale.x).add(cubeGroup.position);
        corner.project(camera);
        const x = ((corner.x + 1) / 2) * host.clientWidth;
        const y = ((1 - corner.y) / 2) * host.clientHeight;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
      return [minX, minY, maxX, maxY];
    };
    const fitCubeToSlot = () => {
      // One correction pass guarantees the projected box fits the slot in both axes.
      const [x0, y0, x1, y1] = projectCube();
      const w = Math.max(1, x1 - x0);
      const h = Math.max(1, y1 - y0);
      const k = slot.side / Math.max(w, h);
      if (k < 0.999 || k > 1.001) cubeGroup.scale.multiplyScalar(k);
    };
    const reportCubeBox = (now: number) => {
      if (now - lastBoxReport < 350) return;
      lastBoxReport = now;
      const [minX, minY, maxX, maxY] = projectCube();
      host.dataset.cube = `${Math.round(minX)},${Math.round(minY)},${Math.round(maxX)},${Math.round(maxY)}`;
      host.dataset.cubeCenter = `${Math.round((minX + maxX) / 2)},${Math.round((minY + maxY) / 2)}`;
    };

    const render = (t: number) => {
      const dt = Math.min(0.05, (t - lastT) / 1000);
      lastT = t;

      const idle = t - scroll.lastScroll > 2500;
      const journey = storyState.active ? storyState.value : scroll.progress;

      const pose = cameraPose(journey, small);
      camera.position.x += (pose.x + pointer.x * 0.25 - camera.position.x) * 0.06;
      camera.position.y += (pose.y - pointer.y * 0.18 - camera.position.y) * 0.06;
      camera.position.z += (pose.z - camera.position.z) * 0.04;
      camTarget.set(pose.lookX + (small ? 0 : pointer.x * 0.35), pose.lookY, pose.lookZ);
      camera.lookAt(camTarget);

      const massTarget = 2.2 + journey * 2.4 + (idle ? 0 : 0.2);
      gridMat.uniforms.uMass.value += (massTarget - gridMat.uniforms.uMass.value) * 0.05;
      gridMat.uniforms.uTime.value = t / 1000;

      const targetPulse = spaceState.speaking
        ? 0.55 + spaceState.amplitude * 0.6
        : Math.max(0, Math.sin(t / 1700) * 0.08 + 0.08);
      const pulse = (gridMat.uniforms.uPulse.value += (targetPulse - gridMat.uniforms.uPulse.value) * 0.12);
      ringMat.uniforms.uPulse.value = pulse;
      ring.rotation.z += dt * 0.12;
      ringTilt.rotation.z -= dt * 0.08;
      arcs.forEach((a, i) => (a.rotation.z += dt * (0.25 + i * 0.15)));
      hole.rotation.y = Math.sin(t / 5200) * 0.22;
      starfield.rotation.y = t * 0.004 + pointer.x * 0.03;

      drag.vx *= 0.94;
      drag.vy *= 0.94;
      cube.rotation.y += drag.vx + (drag.active ? 0 : dt * 0.16);
      cube.rotation.x += drag.vy + (drag.active ? 0 : dt * 0.05);
      edges.rotation.copy(cube.rotation);
      // Place the cube in screen space at a fixed depth in front of the camera.
      const vw = host.clientWidth;
      const vh = host.clientHeight;
      const depth = 4.2;
      const px = slot.cx - journey * (small ? 20 : 120);
      const py = slot.cy + Math.sin(t / 1800) * 3;
      const ndcX = (px / vw) * 2 - 1;
      const ndcY = 1 - (py / vh) * 2;
      camera.updateMatrixWorld();
      cubeTarget.set(ndcX, ndcY, 0.5).unproject(camera);
      camera.getWorldDirection(cubeQuatDir);
      cubeTarget.sub(camera.position).normalize().multiplyScalar(depth).add(camera.position);
      cubeGroup.position.lerp(cubeTarget, 0.25);
      // Initial world scale from the slot size, then exact fit using projected corners so
      // the rotated cube never exceeds the free slot (no overlap with badge / h1 / edges).
      const visibleH = 2 * Math.tan((camera.fov * Math.PI) / 360) * depth;
      const worldPerPx = visibleH / vh;
      const baseScale = worldPerPx * slot.side * 0.72 * (1 + Math.sin(t / 2400) * 0.03 - journey * 0.15);
      cubeGroup.scale.setScalar(baseScale);
      fitCubeToSlot();
      cubeLight.position.set(cubeGroup.position.x + 1.4, cubeGroup.position.y + 1.8, cubeGroup.position.z + 2.0);

      renderer.render(scene, camera);
      reportCubeBox(t);
    };

    let raf = 0;
    let disposed = false;
    const loop = (t: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      render(t);
    };

    // settle the first frame deterministically (needed for the software single-frame path)
    camera.position.set(cameraPose(0, small).x, cameraPose(0, small).y, cameraPose(0, small).z);
    camera.lookAt(cameraPose(0, small).lookX, cameraPose(0, small).lookY, cameraPose(0, small).lookZ);
    for (let i = 0; i < 24; i++) render(performance.now() + i * 16);
    lastBoxReport = 0;
    reportCubeBox(performance.now() + 5000);
    if (!software) raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", endDrag);
      gridGeo.dispose();
      gridMat.dispose();
      horizon.geometry.dispose();
      horizonMat.dispose();
      halo.geometry.dispose();
      haloMat.dispose();
      ring.geometry.dispose();
      ringTilt.geometry.dispose();
      ringMat.dispose();
      arcs.forEach((a) => a.geometry.dispose());
      arcMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      cubeGeo.dispose();
      cubeMat.dispose();
      edges.geometry.dispose();
      edgeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <>
      <div aria-hidden className="rel-fallback pointer-events-none fixed inset-0 -z-20" />
      <div ref={hostRef} aria-hidden className="rel-host pointer-events-none fixed inset-0 -z-10" />
    </>
  );
}
