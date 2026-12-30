"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Draggable PBR scene for the opening overlay: metallic knot, iridescent crystal core, glass shell, orbiting crystals. */
export default function IntroScene3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 5.8);

    // Image-based lighting for realistic metal and glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomScene, 0.04);
    scene.environment = envRT.texture;
    roomScene.dispose();
    pmrem.dispose();

    const isLatte = document.documentElement.getAttribute("data-theme") === "latte";

    const color = {
      mauve: isLatte ? 0x8839ef : 0xcba6f7,
      blue: isLatte ? 0x1e66f5 : 0x89b4fa,
      teal: isLatte ? 0x179299 : 0x94e2d5,
      yellow: isLatte ? 0xdf8e1d : 0xf9e2af,
      pink: isLatte ? 0xea76cb : 0xf5c2e7,
      green: isLatte ? 0x40a02b : 0xa6e3a1,
      deep: isLatte ? 0x4c1d95 : 0x1e1b4b,
    };

    const group = new THREE.Group();
    scene.add(group);

    /* ---------- realistic metallic torus-knot body ---------- */
    const knotGeo = new THREE.TorusKnotGeometry(1.18, 0.24, 160, 24, 2, 3);
    const knotBodyMat = new THREE.MeshPhysicalMaterial({
      color: color.deep,
      metalness: 0.95,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.5,
    });
    const knotBody = new THREE.Mesh(knotGeo, knotBodyMat);
    group.add(knotBody);

    // Glowing wire overlay on the knot
    const knotWireGeo = new THREE.TorusKnotGeometry(1.18, 0.245, 72, 8, 2, 3);
    const knotWireMat = new THREE.MeshBasicMaterial({
      color: color.mauve,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const knotWire = new THREE.Mesh(knotWireGeo, knotWireMat);
    group.add(knotWire);

    /* ---------- glass shell ---------- */
    const shellGeo = new THREE.IcosahedronGeometry(1.9, 2);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: color.blue,
      metalness: 0,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.2,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shell = new THREE.Mesh(shellGeo, shellMat);
    group.add(shell);

    const shellWireGeo = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.9, 1));
    const shellWireMat = new THREE.LineBasicMaterial({
      color: color.teal,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shellWire = new THREE.LineSegments(shellWireGeo, shellWireMat);
    group.add(shellWire);

    /* ---------- iridescent crystal core ---------- */
    const innerGeo = new THREE.IcosahedronGeometry(0.66, 1);
    const innerMat = new THREE.MeshPhysicalMaterial({
      color: color.blue,
      metalness: 0.55,
      roughness: 0.12,
      flatShading: true,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      iridescence: 1,
      iridescenceIOR: 1.7,
      iridescenceThicknessRange: [120, 420],
      envMapIntensity: 1.6,
      emissive: new THREE.Color(color.blue).multiplyScalar(isLatte ? 0.06 : 0.18),
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    group.add(inner);

    const coreEdgesGeo = new THREE.EdgesGeometry(innerGeo);
    const coreEdgesMat = new THREE.LineBasicMaterial({
      color: color.teal,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    inner.add(new THREE.LineSegments(coreEdgesGeo, coreEdgesMat));

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute("position", innerGeo.getAttribute("position").clone());
    const sparkMat = new THREE.PointsMaterial({
      color: color.yellow,
      size: 0.08,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    inner.add(sparks);

    /* ---------- orbiting crystals ---------- */
    const nodeGroup = new THREE.Group();
    group.add(nodeGroup);
    const nodeMats: THREE.Material[] = [];
    const nodeGeos: THREE.BufferGeometry[] = [];
    const octGeo = new THREE.OctahedronGeometry(0.14, 0);
    const dodecaGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const nodeColors = [color.teal, color.yellow, color.pink, color.blue, color.green, color.mauve];
    const nodePositions: THREE.Vector3[] = [];
    const nodeCount = 6;
    for (let i = 0; i < nodeCount; i++) {
      const a = (i / nodeCount) * Math.PI * 2;
      const radius = 2.2 + (i % 2) * 0.32;
      const pos = new THREE.Vector3(Math.cos(a) * radius, Math.sin(a * 2) * 0.5, Math.sin(a) * radius);
      nodePositions.push(pos);
      const geo = i % 2 === 0 ? octGeo : dodecaGeo;
      const mat = new THREE.MeshPhysicalMaterial({
        color: nodeColors[i],
        metalness: 0.35,
        roughness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        iridescence: 0.8,
        envMapIntensity: 1.6,
        emissive: new THREE.Color(nodeColors[i]).multiplyScalar(isLatte ? 0.05 : 0.35),
      });
      nodeGeos.push(geo);
      nodeMats.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.lookAt(0, 0, 0);
      mesh.scale.setScalar(i % 2 === 0 ? 1.15 : 0.95);
      nodeGroup.add(mesh);
    }

    // Orbital connectors
    const linePts: number[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const p = nodePositions[i];
      linePts.push(0, 0, 0, p.x, p.y, p.z);
      const next = nodePositions[(i + 1) % nodeCount];
      linePts.push(p.x, p.y, p.z, next.x, next.y, next.z);
    }
    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePts, 3));
    const linesMat = new THREE.LineBasicMaterial({
      color: color.mauve,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(linesGeo, linesMat);
    group.add(lines);

    /* ---------- metallic halo rings that morph silhouette ---------- */
    type HaloShape = "circle" | "triangle" | "square" | "pentagon" | "hexagon" | "octagon";
    const HaloSegments: Record<HaloShape, number> = {
      circle: 96,
      triangle: 3,
      square: 4,
      pentagon: 5,
      hexagon: 6,
      octagon: 8,
    };
    const haloShapeOrder: HaloShape[] = ["circle", "triangle", "square", "hexagon", "pentagon", "octagon"];
    const buildHaloGeos = (radius: number, tube: number, radial: number) => {
      const map = {} as Record<HaloShape, THREE.TorusGeometry>;
      for (const shape of Object.keys(HaloSegments) as HaloShape[]) {
        map[shape] = new THREE.TorusGeometry(radius, tube, radial, HaloSegments[shape]);
      }
      return map;
    };
    const haloRingSpecs: { geos: Record<HaloShape, THREE.TorusGeometry>; mat: THREE.MeshPhysicalMaterial; mesh: THREE.Mesh; speed: number }[] = [];
    const ringSpecs: [number, number, number, number, number, number][] = [
      [2.18, 0.022, Math.PI * 0.42, Math.PI * 0.1, color.yellow, 0.22],
      [2.62, 0.012, Math.PI * 0.62, Math.PI * 0.2, color.teal, -0.16],
      [3.05, 0.009, Math.PI * 0.25, -Math.PI * 0.3, color.pink, 0.1],
    ];
    ringSpecs.forEach(([radius, tube, rx, ry, col, speed], i) => {
      const geos = buildHaloGeos(radius, tube, 12);
      const mat = new THREE.MeshPhysicalMaterial({
        color: col,
        metalness: 1,
        roughness: 0.18,
        clearcoat: 0.8,
        envMapIntensity: 1.4,
        emissive: new THREE.Color(col).multiplyScalar(isLatte ? 0.05 : 0.3),
      });
      const startShape = haloShapeOrder[i % haloShapeOrder.length];
      const mesh = new THREE.Mesh(geos[startShape], mat);
      mesh.rotation.x = rx;
      mesh.rotation.y = ry;
      group.add(mesh);
      haloRingSpecs.push({ geos, mat, mesh, speed });
    });
    let currentHaloTick = -1;
    // Shapes cycle every 3.5 seconds, each ring offset so the change is staggered
    const updateHaloShapes = (t: number) => {
      const tick = Math.floor(t / 3.5);
      if (tick === currentHaloTick) return;
      currentHaloTick = tick;
      haloRingSpecs.forEach((r, i) => {
        const shape = haloShapeOrder[(tick + i) % haloShapeOrder.length];
        r.mesh.geometry = r.geos[shape];
      });
    };

    /* ---------- soft glow sprite ---------- */
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const ctx = glowCanvas.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      // Dark purple halo behind the 3D assembly (was bright mauve).
      const rgb = "59, 42, 92";
      g.addColorStop(0, `rgba(${rgb}, ${isLatte ? 0.34 : 0.58})`);
      g.addColorStop(0.45, `rgba(${rgb}, ${isLatte ? 0.14 : 0.2})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(7, 7, 1);
    glow.position.z = -1;
    scene.add(glow);

    /* ---------- particle field ---------- */
    const count = 90;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.8 + Math.random() * 3.8;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7;
      pos[i * 3 + 2] = r * Math.cos(ph) * 0.6;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: color.blue,
      size: 0.045,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    /* ---------- lights ---------- */
    const ambient = new THREE.AmbientLight(0xffffff, 0.35);
    const keyLight = new THREE.PointLight(color.mauve, 30, 24);
    keyLight.position.set(3, 2.5, 4.5);
    const rimLight = new THREE.PointLight(color.teal, 24, 24);
    rimLight.position.set(-4, -2, 3.5);
    const warmLight = new THREE.PointLight(color.yellow, 14, 20);
    warmLight.position.set(0, 4, 2);
    scene.add(ambient, keyLight, rimLight, warmLight);

    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    host.appendChild(canvas);

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const w = Math.max(rect.width, 1);
      const h = Math.max(rect.height, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    /* ---------- drag with inertia + parallax + hover dissociate ---------- */
    const drag = { active: false, lastX: 0, lastY: 0, velX: 0, velY: 0 };
    const hover = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const pointerNdc = new THREE.Vector2(2, 2);
    const raycaster = new THREE.Raycaster();
    const hitSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.35);
    let inside = 0;
    let explode = 0;
    const nodeBasePositions = nodePositions.map((pt) => pt.clone());
    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      target.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      target.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerNdc.set(target.x, -target.y);
      if (drag.active) {
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.velX += dx * 0.0075;
        drag.velY += dy * 0.0075;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
      }
    };
    const onDown = (e: PointerEvent) => {
      drag.active = true;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
    };
    const onUp = () => {
      drag.active = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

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

      hover.x += (target.x - hover.x) * 0.05;
      hover.y += (target.y - hover.y) * 0.05;
      drag.velX *= 0.94;
      drag.velY *= 0.94;

      group.rotation.y += dt * 0.28 + drag.velX;
      group.rotation.x += dt * 0.08 + drag.velY;
      group.rotation.x = Math.max(-0.85, Math.min(0.85, group.rotation.x));

      // Cursor inside the asset: raycast against the bounding sphere and "dissociate" the parts
      raycaster.setFromCamera(pointerNdc, camera);
      const cursorInside = raycaster.ray.intersectsSphere(hitSphere) ? 1 : 0;
      inside += (cursorInside - inside) * (1 - Math.exp(-dt * 7));
      explode += (inside - explode) * (1 - Math.exp(-dt * 6));

      // Core opens up: shell expands and brightens, kernel contracts and spins faster
      const pulse = 1 + Math.sin(t * 1.6) * 0.035;
      inner.scale.setScalar(pulse * (1 - explode * 0.35));
      inner.rotation.y -= dt * (0.8 + explode * 2.6);
      inner.rotation.x += dt * (0.35 + explode * 1.3);

      knotBody.rotation.z = Math.sin(t * 0.3) * 0.05;
      knotWire.rotation.z = knotBody.rotation.z;
      knotBody.scale.setScalar(1 + explode * 0.18);
      knotWire.scale.setScalar(1 + explode * 0.18);
      shell.scale.setScalar(1 + explode * 0.55);
      shell.rotation.y -= dt * (0.15 + explode * 0.7);
      shellWire.scale.setScalar(1 + explode * 0.6);
      shellWire.rotation.y = shell.rotation.y;

      // Orbiting crystals drift away from the core as the assembly dissociates
      nodeGroup.rotation.y += dt * (0.5 + explode * 0.6);
      nodeGroup.rotation.x = Math.sin(t * 0.5) * 0.18;
      nodeGroup.children.forEach((child, i) => {
        const base = nodeBasePositions[i];
        const radius = 1 + explode * 0.8;
        child.position.set(base.x * radius, base.y * radius, base.z * radius);
        child.rotation.x += dt * (0.7 + i * 0.1 + explode * 2.2);
        child.rotation.y += dt * (0.45 + i * 0.07 + explode * 2.2);
        const sc = 1 + Math.sin(t * 2 + i) * 0.12;
        child.scale.setScalar(sc * (i % 2 === 0 ? 1.15 : 0.95) * (1 - explode * 0.15));
      });

      lines.scale.setScalar(1 + explode * 0.8);
      linesMat.opacity = 0.18 + explode * 0.3;

      updateHaloShapes(t);
      for (const r of haloRingSpecs) {
        r.mesh.rotation.z += dt * (r.speed + explode * 0.6);
        r.mesh.scale.setScalar(1 + explode * 0.3);
      }

      dust.rotation.y = t * 0.045;
      dust.rotation.x = hover.y * 0.15;
      glow.scale.setScalar(6.8 + Math.sin(t * 1.2) * 0.35);

      keyLight.position.x = 3 + hover.x * 1.6;
      keyLight.position.y = 2.5 - hover.y * 1.6;
      rimLight.position.x = -4 - hover.x * 1.2;

      host.style.cursor = inside > 0.5 ? "pointer" : "grab";

      camera.position.x = hover.x * 0.6;
      camera.position.y = -hover.y * 0.45;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      knotGeo.dispose();
      knotBodyMat.dispose();
      knotWireGeo.dispose();
      knotWireMat.dispose();
      shellGeo.dispose();
      shellMat.dispose();
      shellWireGeo.dispose();
      shellWireMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      coreEdgesGeo.dispose();
      coreEdgesMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      octGeo.dispose();
      dodecaGeo.dispose();
      for (const m of new Set(nodeMats)) m.dispose();
      linesGeo.dispose();
      linesMat.dispose();
      for (const r of haloRingSpecs) {
        for (const g of Object.values(r.geos)) g.dispose();
        r.mat.dispose();
      }
      glowTex.dispose();
      glowMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      envRT.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={hostRef} className="absolute inset-0" style={{ cursor: "grab" }} aria-hidden />;
}
