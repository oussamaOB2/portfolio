"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type Palette = {
  mauve: number;
  blue: number;
  green: number;
  teal: number;
  pink: number;
  yellow: number;
  peach: number;
};

type ScenePalette = Record<keyof Palette, number> & { base: number };

const PALETTES: Record<"mocha" | "latte", ScenePalette> = {
  mocha: {
    base: 0x1e1e2e,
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
    mauve: 0x8839ef,
    blue: 0x1e66f5,
    green: 0x40a02b,
    teal: 0x179299,
    pink: 0xea76cb,
    yellow: 0xdf8e1d,
    peach: 0xfe640b,
  },
};

const SECTION_IDS = ["home", "about", "work", "atlas", "fit", "experience", "skills", "quest", "contact"];
const COLOR_KEYS: (keyof Palette)[] = ["mauve", "blue", "green", "peach", "teal", "pink", "yellow", "mauve", "blue"];
// Horizontal placement per section (world units), alternates sides as the visitor scrolls
const X_OFFSETS = [0.2, -1.7, 1.5, -1.6, 1.3, -1.7, 1.6, -1.5, 0.6];
const SCALES = [1, 0.86, 0.95, 0.88, 0.8, 0.92, 0.86, 0.9, 0.82];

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

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 7);

    const readTheme = () => (document.documentElement.getAttribute("data-theme") === "latte" ? "latte" : "mocha");
    let palette = PALETTES[readTheme()];

    const group = new THREE.Group();
    scene.add(group);

    const coreGeo = new THREE.IcosahedronGeometry(1.6, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: palette.mauve,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    const innerGeo = new THREE.IcosahedronGeometry(0.92, 1);
    const innerMat = new THREE.MeshStandardMaterial({
      color: palette.blue,
      metalness: 0.6,
      roughness: 0.3,
      transparent: true,
      opacity: 0.3,
      flatShading: true,
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    group.add(inner);

    const pointGeo = new THREE.BufferGeometry();
    pointGeo.setAttribute("position", coreGeo.getAttribute("position").clone());
    const pointMat = new THREE.PointsMaterial({
      color: palette.teal,
      size: 0.08,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
    });
    const points = new THREE.Points(pointGeo, pointMat);
    group.add(points);

    const ringGeo = new THREE.TorusGeometry(2.4, 0.014, 8, 140);
    const ringMat = new THREE.MeshBasicMaterial({ color: palette.yellow, transparent: true, opacity: 0.45 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = Math.PI * 0.1;
    group.add(ring);

    const outerGeo = new THREE.TorusGeometry(2.95, 0.009, 6, 140);
    const outerMat = new THREE.MeshBasicMaterial({ color: palette.pink, transparent: true, opacity: 0.32 });
    const outer = new THREE.Mesh(outerGeo, outerMat);
    outer.rotation.x = Math.PI * 0.62;
    outer.rotation.y = -Math.PI * 0.24;
    group.add(outer);

    const count = 170;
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
      size: 0.04,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const keyLight = new THREE.PointLight(palette.mauve, 16, 24);
    keyLight.position.set(3, 3, 5);
    const rimLight = new THREE.PointLight(palette.blue, 12, 24);
    rimLight.position.set(-4, -2, 4);
    scene.add(ambient, keyLight, rimLight);

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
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

    const scrollState = { progress: 0, sectionIndex: 0 };

    const measure = () => {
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

    const themeObserver = new MutationObserver(() => {
      palette = PALETTES[readTheme()];
      coreMat.color.setHex(palette.mauve);
      innerMat.color.setHex(palette.blue);
      pointMat.color.setHex(palette.teal);
      ringMat.color.setHex(palette.yellow);
      outerMat.color.setHex(palette.pink);
      dustMat.color.setHex(palette.blue);
      keyLight.color.setHex(palette.mauve);
      rimLight.color.setHex(palette.blue);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const pointer = { x: 0, y: 0 };
    const pointerTarget = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const targetColor = new THREE.Color(palette.mauve);
    const currentColor = new THREE.Color(palette.mauve);
    let currentRotation = 0;

    let raf = 0;
    let last = performance.now();
    const start = last;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (document.hidden) return;

      const t = (now - start) / 1000;
      pointer.x += (pointerTarget.x - pointer.x) * 0.04;
      pointer.y += (pointerTarget.y - pointer.y) * 0.04;

      const idx = scrollState.sectionIndex;
      const targetX = X_OFFSETS[idx] ?? 0;
      const targetScale = SCALES[idx] ?? 1;

      // Smoothly move the object across the viewport as sections change
      const ease = 1 - Math.exp(-dt * 3.2);
      group.position.x += (targetX - group.position.x) * ease;
      group.position.y = 0.15 + pointer.y * -0.35 + Math.sin(t * 0.35) * 0.12;
      const nextScale = group.scale.x + (targetScale - group.scale.x) * ease;
      group.scale.setScalar(nextScale);

      // Scroll drives cumulative spin plus idle rotation
      currentRotation = scrollState.progress * Math.PI * 5 + t * 0.18;
      group.rotation.y = currentRotation + pointer.x * 0.25;
      group.rotation.x = 0.24 + pointer.y * 0.3 + Math.sin(t * 0.4) * 0.07;
      group.rotation.z = pointer.x * 0.1 + scrollState.progress * 0.6;

      inner.rotation.y -= dt * 0.5;
      inner.rotation.x += dt * 0.16;
      ring.rotation.z += dt * 0.14;
      outer.rotation.z -= dt * 0.1;

      // Scroll also drifts the particle field and flips its depth
      dust.rotation.y = t * 0.03 + scrollState.progress * Math.PI * 1.2 + pointer.x * 0.1;
      dust.rotation.x = pointer.y * 0.08 + scrollState.progress * 0.4;
      dust.position.z = Math.sin(scrollState.progress * Math.PI) * -1.4;

      // Accent color changes per section
      targetColor.setHex(palette[COLOR_KEYS[idx] ?? "mauve"]);
      currentColor.lerp(targetColor, ease);
      coreMat.color.copy(currentColor);
      ringMat.color.copy(currentColor).offsetHSL(0.08, 0, 0.05);
      pointMat.color.copy(currentColor).offsetHSL(-0.06, 0, 0.1);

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
      coreGeo.dispose();
      coreMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      pointGeo.dispose();
      pointMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      outerGeo.dispose();
      outerMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={hostRef} aria-hidden />;
}
