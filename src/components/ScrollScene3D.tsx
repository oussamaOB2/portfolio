"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { storyState } from "@/lib/story";

type Palette = {
  mauve: number;
  blue: number;
  green: number;
  teal: number;
  pink: number;
  yellow: number;
  peach: number;
};

type ScenePalette = Record<keyof Palette, number> & { base: number; glow: number };

const PALETTES: Record<"mocha" | "latte", ScenePalette> = {
  mocha: {
    base: 0x1e1e2e,
    glow: 0x3b2a5c,
    mauve: 0xcba6f7,
    blue: 0x89b4fa,
    green: 0xa6e3a1,
    teal: 0x94e2d5,
    pink: 0xf5c2e7,
    yellow: 0xf9e2af,
    peach: 0xfab387,
  },
  latte: {
    base: 0xeff1f5,
    glow: 0x4a2a7a,
    mauve: 0x8839ef,
    blue: 0x1e66f5,
    green: 0x40a02b,
    teal: 0x179299,
    pink: 0xea76cb,
    yellow: 0xdf8e1d,
    peach: 0xfe640b,
  },
};

const SECTION_IDS = ["home", "about", "work", "atlas", "fit", "experience", "skills", "quest", "brief", "contact"];
const COLOR_KEYS: (keyof Palette)[] = ["mauve", "blue", "green", "peach", "teal", "pink", "yellow", "mauve", "teal", "blue"];
// Horizontal placement per section (world units), alternates sides as the visitor scrolls
const X_OFFSETS = [0.2, -1.7, 1.5, -1.6, 1.3, -1.7, 1.6, -1.5, 0.9, 0.6];
const SCALES = [1, 0.86, 0.95, 0.88, 0.8, 0.92, 0.86, 0.9, 0.9, 0.82];
// One wireframe body per section: the object morphs as the visitor travels down the page
const SHAPE_ORDER = ["icosa", "octa", "knot", "dodeca", "box", "cone", "torus", "star", "tetra", "sphere"] as const;
// Ring silhouettes per section: the two orbiting circles change shape too
type RingShape = "circle" | "triangle" | "square" | "hexagon" | "pentagon" | "octagon";
const RING_SHAPES: RingShape[] = ["circle", "triangle", "square", "hexagon", "pentagon", "octagon", "triangle", "square", "hexagon", "circle"];
// Story-scene overrides while the CinematicStory section is on screen: the
// object sits right of the captions, changes shape per scene and scales.
const STORY_SHAPES = ["icosa", "knot", "dodeca", "cone", "star"] as const;
const STORY_RINGS: RingShape[] = ["circle", "hexagon", "triangle", "octagon", "pentagon"];
const STORY_X = [1.85, 1.6, 1.95, 1.7, 1.55];
const STORY_SCALES = [1.06, 0.9, 1.0, 0.94, 0.86];

export default function ScrollScene3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: window.devicePixelRatio < 2,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 7.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    room.dispose();
    pmrem.dispose();

    const readTheme = () => (document.documentElement.getAttribute("data-theme") === "latte" ? "latte" : "mocha");
    let palette = PALETTES[readTheme()];
    const isLatteNow = () => readTheme() === "latte";

    const group = new THREE.Group();
    scene.add(group);

    /* ---------- morphing outer body (one shape per section) ---------- */
    const shapeFactories: Record<(typeof SHAPE_ORDER)[number], () => THREE.BufferGeometry> = {
      icosa: () => new THREE.IcosahedronGeometry(1.55, 1),
      octa: () => new THREE.OctahedronGeometry(1.75, 1),
      knot: () => new THREE.TorusKnotGeometry(1.05, 0.3, 80, 10, 2, 3),
      dodeca: () => new THREE.DodecahedronGeometry(1.6, 0),
      box: () => new THREE.BoxGeometry(2.1, 2.1, 2.1, 2, 2, 2),
      cone: () => new THREE.ConeGeometry(1.5, 2.6, 12, 3),
      torus: () => new THREE.TorusGeometry(1.35, 0.4, 10, 48),
      star: () => new THREE.OctahedronGeometry(1.75, 0),
      tetra: () => new THREE.TetrahedronGeometry(1.85, 1),
      sphere: () => new THREE.SphereGeometry(1.45, 20, 14),
    };
    const shapes = {} as Record<(typeof SHAPE_ORDER)[number], { geo: THREE.BufferGeometry; edges: THREE.BufferGeometry }>;
    for (const key of SHAPE_ORDER) {
      const geo = shapeFactories[key]();
      shapes[key] = { geo, edges: new THREE.EdgesGeometry(geo, 14) };
    }

    const coreMat = new THREE.MeshBasicMaterial({
      color: palette.mauve,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    });
    const core = new THREE.Mesh(shapes.icosa.geo, coreMat);
    group.add(core);

    const coreEdgesMat = new THREE.LineBasicMaterial({
      color: palette.teal,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreEdges = new THREE.LineSegments(shapes.icosa.edges, coreEdgesMat);
    coreEdges.scale.setScalar(1.01);
    group.add(coreEdges);
    let activeShape: (typeof SHAPE_ORDER)[number] = "icosa";
    let morphPop = 1;

    const innerGeo = new THREE.IcosahedronGeometry(0.85, 1);
    const innerMat = new THREE.MeshPhysicalMaterial({
      color: palette.blue,
      emissive: new THREE.Color(palette.blue).multiplyScalar(isLatteNow() ? 0.06 : 0.16),
      metalness: 0.55,
      roughness: 0.12,
      flatShading: true,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      iridescence: 1,
      iridescenceIOR: 1.7,
      iridescenceThicknessRange: [120, 420],
      envMapIntensity: 1.6,
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    group.add(inner);

    // Translucent glass shell around the core
    const glassGeo = new THREE.IcosahedronGeometry(1.18, 1);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: palette.teal,
      metalness: 0,
      roughness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.8,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glass = new THREE.Mesh(glassGeo, glassMat);
    group.add(glass);

    const innerEdgesGeo = new THREE.EdgesGeometry(innerGeo);
    const innerEdgesMat = new THREE.LineBasicMaterial({ color: palette.teal, transparent: true, opacity: 0.55 });
    inner.add(new THREE.LineSegments(innerEdgesGeo, innerEdgesMat));

    const pointGeo = new THREE.BufferGeometry();
    pointGeo.setAttribute("position", innerGeo.getAttribute("position").clone());
    const pointMat = new THREE.PointsMaterial({
      color: palette.teal,
      size: 0.085,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(pointGeo, pointMat);
    inner.add(points);

    /* ---------- orbiting nodes & connectors ---------- */
    const nodeGroup = new THREE.Group();
    group.add(nodeGroup);
    const nodeMats: THREE.MeshStandardMaterial[] = [];
    const nodeGeos: THREE.BufferGeometry[] = [];
    const octGeo = new THREE.OctahedronGeometry(0.13, 0);
    const boxGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const nodeCount = 5;
    const nodePositions: THREE.Vector3[] = [];
    const nodeBaseColors = [palette.teal, palette.yellow, palette.pink, palette.blue, palette.peach];
    for (let i = 0; i < nodeCount; i++) {
      const a = (i / nodeCount) * Math.PI * 2;
      const radius = 2.25 + (i % 2) * 0.25;
      const pos = new THREE.Vector3(Math.cos(a) * radius, Math.sin(a * 2) * 0.5, Math.sin(a) * radius);
      nodePositions.push(pos);
      const geo = i % 2 === 0 ? octGeo : boxGeo;
      const mat = new THREE.MeshPhysicalMaterial({
        color: nodeBaseColors[i],
        emissive: new THREE.Color(nodeBaseColors[i]).multiplyScalar(isLatteNow() ? 0.05 : 0.3),
        metalness: 0.55,
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        iridescence: 0.6,
        envMapIntensity: 1.5,
      });
      nodeGeos.push(geo);
      nodeMats.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.lookAt(0, 0, 0);
      nodeGroup.add(mesh);
    }

    const linePts: number[] = [];
    for (const p of nodePositions) {
      linePts.push(0, 0, 0, p.x, p.y, p.z);
      const next = nodePositions[(nodePositions.indexOf(p) + 1) % nodeCount];
      linePts.push(p.x, p.y, p.z, next.x, next.y, next.z);
    }
    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePts, 3));
    const linesMat = new THREE.LineBasicMaterial({
      color: palette.mauve,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(linesGeo, linesMat);
    group.add(lines);

    /* ---------- rings that change silhouette per section ---------- */
    const ringSegments: Record<RingShape, number> = {
      circle: 96,
      triangle: 3,
      square: 4,
      pentagon: 5,
      hexagon: 6,
      octagon: 8,
    };
    const buildRingGeos = (radius: number, tube: number, radialSegments: number) => {
      const map = {} as Record<RingShape, THREE.TorusGeometry>;
      for (const shape of Object.keys(ringSegments) as RingShape[]) {
        map[shape] = new THREE.TorusGeometry(radius, tube, radialSegments, ringSegments[shape]);
      }
      return map;
    };
    const ringGeos = buildRingGeos(2.4, 0.016, 10);
    const ringMat = new THREE.MeshPhysicalMaterial({
      color: palette.yellow,
      metalness: 1,
      roughness: 0.18,
      clearcoat: 0.8,
      envMapIntensity: 1.4,
      emissive: new THREE.Color(palette.yellow).multiplyScalar(isLatteNow() ? 0.04 : 0.25),
    });
    const ring = new THREE.Mesh(ringGeos.circle, ringMat);
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = Math.PI * 0.1;
    group.add(ring);

    const outerGeos = buildRingGeos(2.95, 0.011, 8);
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: palette.pink,
      metalness: 1,
      roughness: 0.2,
      clearcoat: 0.8,
      envMapIntensity: 1.3,
      emissive: new THREE.Color(palette.pink).multiplyScalar(isLatteNow() ? 0.03 : 0.2),
    });
    const outer = new THREE.Mesh(outerGeos.square, outerMat);
    outer.rotation.x = Math.PI * 0.62;
    outer.rotation.y = -Math.PI * 0.24;
    group.add(outer);
    let activeRingShape: RingShape = "circle";
    let ringPop = 1;

    /* ---------- soft glow sprite ---------- */
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const ctx = glowCanvas.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      // Deep-purple halo: #3b2a5c core fading out, so the wireframe body sits
      // on a dark violet disc rather than a bright mauve bloom.
      g.addColorStop(0, "rgba(59, 42, 92, 0.55)");
      g.addColorStop(0.55, "rgba(59, 42, 92, 0.16)");
      g.addColorStop(1, "rgba(59, 42, 92, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(6.2, 6.2, 1);
    glow.position.z = -0.6;
    scene.add(glow);

    /* ---------- particle field ---------- */
    const count = 70;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 3.1 + Math.random() * 3.6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = r * Math.cos(phi) * 0.7;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: palette.blue,
      size: 0.045,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    /* ---------- lights ---------- */
    const ambient = new THREE.AmbientLight(0xffffff, 0.7);
    const keyLight = new THREE.PointLight(palette.mauve, 18, 24);
    keyLight.position.set(3, 3, 5);
    const rimLight = new THREE.PointLight(palette.blue, 14, 24);
    rimLight.position.set(-4, -2, 4);
    scene.add(ambient, keyLight, rimLight);

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(1);
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "0";
    host.appendChild(canvas);

    const resize = () => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const scrollState = { progress: 0, sectionIndex: 0, lastScroll: performance.now() };
    const measure = () => {
      scrollState.lastScroll = performance.now();
      const doc = document.documentElement;
      const max = Math.max(doc.scrollHeight - window.innerHeight, 1);
      scrollState.progress = Math.min(Math.max(window.scrollY / max, 0), 1);
      const probe = window.scrollY + window.innerHeight * 0.5;
      let best = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let i = 0; i < SECTION_IDS.length; i++) {
        const el = document.getElementById(SECTION_IDS[i]);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const center = rect.top + window.scrollY + rect.height / 2;
        const dist = Math.abs(center - probe);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      scrollState.sectionIndex = best;
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });

    const applyPalette = () => {
      palette = PALETTES[readTheme()];
      coreMat.color.setHex(palette.mauve);
      innerMat.color.setHex(palette.blue);
      innerMat.emissive.setHex(palette.blue).multiplyScalar(isLatteNow() ? 0.06 : 0.16);
      glassMat.color.setHex(palette.teal);
      pointMat.color.setHex(palette.teal);
      ringMat.color.setHex(palette.yellow);
      ringMat.emissive.setHex(palette.yellow).multiplyScalar(isLatteNow() ? 0.04 : 0.25);
      outerMat.color.setHex(palette.pink);
      outerMat.emissive.setHex(palette.pink).multiplyScalar(isLatteNow() ? 0.03 : 0.2);
      dustMat.color.setHex(palette.blue);
      keyLight.color.setHex(palette.mauve);
      rimLight.color.setHex(palette.blue);
      coreEdgesMat.color.setHex(palette.teal);
      innerEdgesMat.color.setHex(palette.teal);
      linesMat.color.setHex(palette.mauve);
    };
    const themeObserver = new MutationObserver(applyPalette);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const pointer = { x: 0, y: 0 };
    const pointerTarget = { x: 0, y: 0 };
    const pointerNdc = new THREE.Vector2(2, 2);
    const raycaster = new THREE.Raycaster();
    const hitSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1.85);
    let inside = 0;
    let explode = 0;
    const nodeBasePositions = nodePositions.map((pt) => pt.clone());
    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
      pointerNdc.set(pointerTarget.x, -pointerTarget.y);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const targetColor = new THREE.Color(palette.mauve);
    const currentColor = new THREE.Color(palette.mauve);
    let raf = 0;
    let last = performance.now();
    const start = last;
    let frame = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      frame++;
      if (frame % 2 !== 0) return; // 30fps cap
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (document.hidden) return;

      const t = (now - start) / 1000;
      pointer.x += (pointerTarget.x - pointer.x) * 0.04;
      pointer.y += (pointerTarget.y - pointer.y) * 0.04;

      // Idle mode: after 2.5s without scrolling, slow to a gentle breath; scrolling wakes it up.
      const idle = now - scrollState.lastScroll > 2500;
      const energy = idle ? 0.25 : 1;

      const storyActive = storyState.active;
      const story = storyState.value;
      const storyScene = Math.min(STORY_SHAPES.length - 1, Math.floor(story * STORY_SHAPES.length));
      const idx = scrollState.sectionIndex;
      const targetX = storyActive ? (STORY_X[storyScene] ?? 1.7) : (X_OFFSETS[idx] ?? 0);
      const targetScale = storyActive ? (STORY_SCALES[storyScene] ?? 1) : (SCALES[idx] ?? 1);
      const ease = 1 - Math.exp(-dt * 3.2);

      group.position.x += (targetX - group.position.x) * ease;
      group.position.y = 0.15 + pointer.y * -0.35 + Math.sin(t * 0.35) * 0.12;
      const nextScale = group.scale.x + (targetScale - group.scale.x) * ease;
      group.scale.setScalar(nextScale);

      const wantedShape = storyActive ? (STORY_SHAPES[storyScene] ?? "icosa") : (SHAPE_ORDER[idx] ?? "icosa");
      if (wantedShape !== activeShape) {
        activeShape = wantedShape;
        core.geometry = shapes[activeShape].geo;
        coreEdges.geometry = shapes[activeShape].edges;
        morphPop = 0.72;
      }
      morphPop += (1 - morphPop) * (1 - Math.exp(-dt * 6));

      const wantedRing = storyActive ? (STORY_RINGS[storyScene] ?? "circle") : (RING_SHAPES[idx] ?? "circle");
      if (wantedRing !== activeRingShape) {
        activeRingShape = wantedRing;
        ring.geometry = ringGeos[activeRingShape];
        const outerShape = storyActive
          ? (STORY_RINGS[(storyScene + 2) % STORY_RINGS.length] ?? "square")
          : (RING_SHAPES[(idx + 3) % RING_SHAPES.length] ?? "square");
        outer.geometry = outerGeos[outerShape];
        ringPop = 0.7;
      }
      ringPop += (1 - ringPop) * (1 - Math.exp(-dt * 6));

      const spinBase = storyActive ? story * Math.PI * 6.5 : scrollState.progress * Math.PI * 5;
      group.rotation.y = spinBase + t * 0.18 * energy + pointer.x * 0.25;
      group.rotation.x = 0.24 + pointer.y * 0.3 + Math.sin(t * 0.4 * energy) * 0.07 + (storyActive ? story * 0.5 : 0);
      group.rotation.z = pointer.x * 0.1 + scrollState.progress * 0.6;
      core.scale.setScalar(morphPop);
      coreEdges.scale.setScalar(1.01 * morphPop);

      // Cursor inside the object: raycast against its bounding sphere and dissociate the parts
      const worldSphere = hitSphere.clone().center.copy(group.position);
      const radiusWorld = hitSphere.radius * group.scale.x;
      const hit = (() => {
        raycaster.setFromCamera(pointerNdc, camera);
        const sphere = new THREE.Sphere(worldSphere, radiusWorld);
        return raycaster.ray.intersectsSphere(sphere) ? 1 : 0;
      })();
      inside += (hit - inside) * (1 - Math.exp(-dt * 7));
      explode += (inside - explode) * (1 - Math.exp(-dt * 6));

      inner.rotation.y -= dt * (0.5 + explode * 2) * energy;
      inner.rotation.x += dt * (0.16 + explode * 0.8) * energy;
      inner.scale.setScalar(1 - explode * 0.3);
      glass.scale.setScalar(1 + explode * 0.65);
      glass.rotation.y += dt * (0.12 + explode * 0.5) * energy;
      glass.rotation.x -= dt * (0.06 + explode * 0.2) * energy;
      nodeGroup.rotation.y -= dt * (0.35 + explode * 0.4) * energy;
      nodeGroup.children.forEach((child, i) => {
        const base = nodeBasePositions[i];
        const r = 1 + explode * 0.9;
        child.position.set(base.x * r, base.y * r, base.z * r);
        child.rotation.x += dt * (0.6 + i * 0.1 + explode * 2.4);
        child.rotation.y += dt * (0.4 + i * 0.08 + explode * 2.4);
        const sc = 1 + Math.sin(t * 1.8 + i) * 0.1;
        child.scale.setScalar(sc * (1 - explode * 0.12));
      });
      lines.scale.setScalar(1 + explode * 0.9);
      linesMat.opacity = 0.16 + explode * 0.26;
      coreEdges.scale.setScalar(1.01 * morphPop * (1 + explode * 0.12));
      ring.rotation.z += dt * 0.14 * energy;
      outer.rotation.z -= dt * 0.1 * energy;
      ring.scale.setScalar(ringPop * (1 + explode * 0.35));
      outer.scale.setScalar(ringPop * (1 + explode * 0.45));
      dust.rotation.y = t * 0.03 + (storyActive ? story * Math.PI * 2.4 : scrollState.progress * Math.PI * 1.2) + pointer.x * 0.1;
      dust.rotation.x = pointer.y * 0.08 + scrollState.progress * 0.4;
      dust.position.z = Math.sin(scrollState.progress * Math.PI) * -1.4;
      glow.scale.setScalar(6 + Math.sin(t * 1.1) * 0.4);

      targetColor.setHex(palette[storyActive ? COLOR_KEYS[storyScene * 2] ?? "mauve" : (COLOR_KEYS[idx] ?? "mauve")]);
      currentColor.lerp(targetColor, ease);
      coreMat.color.copy(currentColor);
      ringMat.color.copy(currentColor).offsetHSL(0.08, 0, 0.05);
      pointMat.color.copy(currentColor).offsetHSL(-0.06, 0, 0.1);
      innerMat.emissive.copy(currentColor).multiplyScalar(isLatteNow() ? 0.1 : 0.25);

      camera.position.x = pointer.x * 0.35;
      camera.position.y = -pointer.y * 0.22;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("pointermove", onPointerMove);
      themeObserver.disconnect();
      for (const key of SHAPE_ORDER) {
        shapes[key].geo.dispose();
        shapes[key].edges.dispose();
      }
      coreMat.dispose();
      coreEdgesMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      glassGeo.dispose();
      glassMat.dispose();
      innerEdgesGeo.dispose();
      innerEdgesMat.dispose();
      pointGeo.dispose();
      pointMat.dispose();
      octGeo.dispose();
      boxGeo.dispose();
      for (const m of new Set(nodeMats)) m.dispose();
      linesGeo.dispose();
      linesMat.dispose();
      for (const g of Object.values(ringGeos)) g.dispose();
      ringMat.dispose();
      for (const g of Object.values(outerGeos)) g.dispose();
      outerMat.dispose();
      glowTex.dispose();
      glowMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      envRT.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={hostRef} aria-hidden />;
}
