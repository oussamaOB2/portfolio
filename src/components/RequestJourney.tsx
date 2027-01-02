"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { blackHoleFragment, blackHoleVertex } from "./blackHoleShader";
import { frameSubject } from "./frame";
import { step, type Spring } from "./motion";

const MAUVE = 0xcba6f7, BLUE = 0x89b4fa, GREEN = 0xa6e3a1, RED = 0xf38ba8, TEXT = 0xcdd6f4, CRUST = 0x11111b;
const GAP = 16; // distance between scenes along the track

// Names shown in the scene, checked against src/data/portfolio.ts.
const SERVICES = ["Users", "Vehicles", "Listings", "Garage", "Appointments", "Orders", "Payments"];
const LAYERS = ["Facade", "Vision", "Extraction", "Retrieval", "Generation", "Interface"];
// The E2E suite runs `node scripts/e2e.mjs`; this is the check count it reports.
const CHECKS = 157;

type Faded = { material: THREE.Material; base: number };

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
 * One request travels through the systems. Blocks marked data-scene="1".."6" drive it;
 * the top of the page is scene 0 (the black hole).
 */
export default function RequestJourney() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const glInfo = probeGL();
    if (!glInfo) return; // no WebGL: the dark host stays, no console errors
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const software = glInfo.software;
    // Software GL / reduced motion: one still frame per scroll position, no animation loop.
    const staticMode = reduce || software;
    let narrow = window.innerWidth < 1024;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !narrow, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the dark host stays
    }
    renderer.setClearColor(CRUST);
    el.appendChild(renderer.domElement);

    const gl = renderer.getContext();
    const floatRT =
      gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    const rtType = floatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 80);

    // Backdrop: the black hole and star field
    const sky = new THREE.WebGLRenderTarget(1, 1, { type: rtType, depthBuffer: false });
    const bh = {
      uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
      uCam: { value: new THREE.Vector3() }, uHole: { value: new THREE.Vector3(0, 0.3, -8) },
      uRadius: { value: 0.22 }, uTime: { value: 0 }, uStars: { value: 1 }, uNebula: { value: 0 },
      uSteps: { value: 120 }, uXray: { value: 0 },
    };
    const skyScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: bh, vertexShader: blackHoleVertex, fragmentShader: blackHoleFragment, depthWrite: false,
    }));
    quad.frustumCulled = false;
    skyScene.add(quad);
    scene.background = sky.texture;

    const textures: THREE.Texture[] = [];
    const label = (text: string, color = TEXT, height = 0.24) => {
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 96;
      const draw = (value: string, tint: number) => {
        const g = canvas.getContext("2d")!;
        g.clearRect(0, 0, 512, 96);
        g.font = "600 52px ui-monospace, monospace";
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillStyle = `#${tint.toString(16).padStart(6, "0")}`;
        g.fillText(value, 256, 48, 500);
        texture.needsUpdate = true;
      };
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      textures.push(texture);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
      sprite.scale.set(height * (512 / 96), height, 1);
      draw(text, color);
      return { sprite, draw };
    };
    const basic = (color: number, opacity = 1) =>
      new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const line = (points: THREE.Vector3[], color: number, opacity = 0.7) =>
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color, opacity, transparent: true }));
    const frame = (w: number, h: number, color: number) => {
      const g = new THREE.Group();
      const edge = [[-w, -h], [w, -h], [w, h], [-w, h], [-w, -h]].map(([x, y]) => new THREE.Vector3(x / 2, y / 2, 0));
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(color, 0.08)), line(edge, color));
      return g;
    };
    const circle = (r: number, n: number, color: number) => line(
      Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, 0)), color);

    const stations = Array.from({ length: 7 }, (_, i) => {
      const g = new THREE.Group();
      g.position.z = -i * GAP;
      scene.add(g);
      return g;
    });

    // 1. Tap: a phone and the web portals behind it
    const tap = stations[1];
    const phone = frame(1.7, 3.2, MAUVE);
    phone.position.z = -0.6;
    const button = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 40), basic(GREEN));
    button.position.set(0, -1.15, -0.55);
    tap.add(phone, button);
    ["Full recruiters", "Entry recruiters", "Admins"].forEach((name, i) => {
      const web = frame(1.3, 0.8, BLUE);
      web.position.set(1.9, 1.2 - i * 1.15, -1.2);
      const text = label(name, BLUE, 0.2).sprite;
      text.position.copy(web.position);
      tap.add(web, text);
    });
    const app = label("Flutter app", MAUVE).sprite;
    app.position.set(0, 1.9, -0.6);
    tap.add(app);

    // 2. Gateway: the request fans out to the services
    const gate = stations[2];
    gate.add(circle(1.05, 6, MAUVE));
    const nodes = SERVICES.map((name, i) => {
      const a = (i / SERVICES.length) * Math.PI * 2 + Math.PI / 6;
      const at = new THREE.Vector3(Math.cos(a) * 2.3, Math.sin(a) * 2, 0);
      const node = circle(0.27, 6, BLUE);
      node.position.copy(at);
      const text = label(name, TEXT, 0.22).sprite;
      text.position.set(at.x, at.y - 0.46, 0);
      const packet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), basic(MAUVE));
      gate.add(line([new THREE.Vector3(), at], BLUE, 0.35), node, text, packet);
      return { at, packet };
    });
    const gatewayName = label("API gateway", MAUVE).sprite;
    gatewayName.position.set(0, 2.75, 0);
    gate.add(gatewayName);

    // 3. Pipeline: six layers light up as the request passes
    const pipe = stations[3];
    const layers = LAYERS.map((name, i) => {
      const plate = frame(0.5, 2.1, BLUE);
      plate.position.set(-2.25 + i * 0.9, 0, 0);
      plate.rotation.y = 0.5;
      const text = label(name, TEXT, 0.22).sprite;
      text.position.set(plate.position.x, i % 2 ? -1.65 : -1.35, 0);
      pipe.add(plate, text);
      return plate;
    });

    // 4. Guardrails: the request waits for approval
    const guard = stations[4];
    const doors = [-1, 1].map((side) => {
      const door = frame(1.1, 2.6, RED);
      door.position.set(side * 0.55, 0, 0);
      guard.add(door);
      return { door, side };
    });
    guard.add(circle(1.9, 64, MAUVE));
    const verdict = label("needs approval", RED, 0.3);
    verdict.sprite.position.set(0, 2.25, 0);
    guard.add(verdict.sprite);

    // 5. Ship: every check turns green
    const ship = stations[5];
    const lamps = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.24), basic(0xffffff), CHECKS);
    const spot = new THREE.Object3D(), idle = new THREE.Color(0x45475a), pass = new THREE.Color(GREEN).multiplyScalar(0.55);
    for (let i = 0; i < CHECKS; i++) {
      spot.position.set(((i % 15) - 7) * 0.32, (3.5 - Math.floor(i / 15)) * 0.32 - 0.5, -0.5);
      spot.updateMatrix();
      lamps.setMatrixAt(i, spot.matrix);
      lamps.setColorAt(i, idle);
    }
    const count = label(`0 / ${CHECKS} checks`, GREEN, 0.32);
    count.sprite.position.set(0, 2.1, 0);
    ship.add(lamps, count.sprite);

    // 6. Your turn
    const turn = stations[6];
    const halos = [1.3, 1.75, 2.2].map((r) => { const c = circle(r, 72, MAUVE); turn.add(c); return c; });
    const yours = label("your request", MAUVE, 0.32).sprite;
    yours.position.set(0, 2.55, 0);
    turn.add(yours);

    // Remember each station's opacities so it can fade as a whole
    const faded: Faded[][] = stations.map((g) => {
      const list: Faded[] = [];
      g.traverse((o) => {
        const material = (o as THREE.Mesh).material as THREE.Material | undefined;
        if (material) { material.transparent = true; list.push({ material, base: material.opacity }); }
      });
      return list;
    });

    // The request itself
    const cube = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: MAUVE, emissive: MAUVE, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.35 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.8, 0.8, 6, 0.08), skin);
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.82, 0.82, 0.82)),
      new THREE.LineBasicMaterial({ color: 0xf5e0dc }));
    cube.add(body, wire);
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.set(3, 4, 5);
    scene.add(cube, key, new THREE.AmbientLight(0xffffff, 0.5));

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.4, 0.6);
    bloom.enabled = !narrow && !staticMode;
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    // Scroll position to scene number: hold on a scene, then fly to the next
    const sceneFromScroll = () => {
      const h = window.innerHeight, mid = h * (window.innerWidth >= 1024 ? 0.5 : 0.65);
      let value = 0;
      document.querySelectorAll<HTMLElement>("[data-scene]").forEach((marker) => {
        const r = marker.getBoundingClientRect();
        const center = r.top + Math.min(r.height / 2, h / 2);
        const t = THREE.MathUtils.smoothstep((mid + h * 0.7 - center) / (h * 0.7), 0, 1);
        value += (Number(marker.dataset.scene) - value) * t;
      });
      return value;
    };

    // Adaptive quality: measured over the first ~45 frames; lowered once if below 30 fps.
    const quality = { steps: 180, scale: 0.7, frames: 0, acc: 0, tuned: false };

    const spring: Spring = { value: sceneFromScroll(), velocity: 0 };
    const focus = new THREE.Vector3(), tint = new THREE.Color(), target = new THREE.Vector3();
    let raf = 0, previous = performance.now(), guardSince = 0, shipSince = 0, approved = false, pulseAt = -1e9;
    let xray = false;
    const approve = () => { approved = true; if (staticMode) requestDraw(); };
    const pulse = () => { pulseAt = performance.now(); };
    const isLatte = () => document.documentElement.getAttribute("data-theme") === "latte";

    const draw = (now: number) => {
      if (isLatte()) return; // light theme: the CSS base shows instead of the scene
      const dt = Math.min(0.1, (now - previous) / 1000);
      previous = now;
      const p = staticMode ? Math.round(sceneFromScroll()) : step(spring, sceneFromScroll(), dt, 7);
      const time = staticMode ? 0 : now / 1000;
      const s = narrow ? 0.62 : 1;
      const z = -p * GAP;
      camera.position.set(0, 0.9, z + 8);
      camera.lookAt(0, 0, z - 1);

      stations.forEach((g, i) => {
        const f = THREE.MathUtils.clamp(1 - Math.abs(p - i) * 1.5, 0, 1);
        g.visible = f > 0.01;
        g.scale.setScalar(s);
        faded[i].forEach(({ material, base }) => (material.opacity = base * f));
      });

      const at = Math.round(p);
      target.set(0, 0, z);
      let size = 1;
      if (at === 0) target.y = -1.1 * s; // below the black hole, not over it
      skin.color.set(MAUVE); skin.emissive.set(MAUVE);

      button.scale.setScalar(1 + Math.max(0, Math.sin(time * 3)) * 0.35);
      if (at === 2) {
        size = 0.7;
        nodes.forEach((n, i) => n.packet.position.copy(n.at).multiplyScalar(staticMode ? 0.7 : (time * 0.55 + i / 7) % 1));
      }
      let lit = -1;
      if (at === 3) {
        const x = staticMode ? 2.25 : -2.9 + ((time * 1.1) % 5.8);
        target.x = x * s; size = 0.55;
        lit = Math.floor((x + 2.25) / 0.9);
      }
      layers.forEach((plate, i) => {
        const fill = (plate.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
        fill.color.set(i <= lit ? GREEN : BLUE);
        fill.opacity *= i <= lit ? 4 : 1;
      });
      if (at === 4) {
        guardSince ||= now;
        if (staticMode || now - guardSince > 4500) approved = true;
      } else { guardSince = 0; approved = false; }
      const state = approved ? GREEN : RED;
      doors.forEach(({ door, side }) => {
        door.position.x += (side * (approved ? 1.5 : 0.55) - door.position.x) * (staticMode ? 1 : 0.08);
        door.children.forEach((c) => ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(state));
      });
      if (at === 4) {
        target.z = z + (approved ? -0.4 : 1.4);
        tint.set(state); skin.color.copy(tint); skin.emissive.copy(tint);
        size = 0.75;
      }
      verdict.draw(approved ? "approved" : "needs approval", state);
      if (at === 5) shipSince ||= now; else shipSince = 0;
      const passed = staticMode ? CHECKS : shipSince ? Math.min(CHECKS, Math.floor((now - shipSince) / 22)) : 0;
      for (let i = 0; i < CHECKS; i++) lamps.setColorAt(i, i < passed ? pass : idle);
      lamps.instanceColor!.needsUpdate = true;
      count.draw(`${passed} / ${CHECKS} checks`, GREEN);
      if (at === 5) { target.y = 1.15 * s; size = 0.55; }
      if (at === 6) size = 1.5;
      halos.forEach((c, i) => c.scale.setScalar(1 + Math.sin(time * 2 - i) * 0.05));

      // Between scenes the cube is simply in flight
      const settled = THREE.MathUtils.clamp(1 - Math.abs(p - at) * 2.5, 0, 1);
      cube.position.set(target.x * settled, target.y * settled, z + (target.z - z) * settled);
      const beat = 1 + Math.max(0, 1 - (now - pulseAt) / 600) * 0.18;
      cube.scale.setScalar((1 + (size - 1) * settled) * s * beat);
      cube.rotation.set(0.45 + time * 0.2, 0.6 + time * 0.35, 0);

      // The hole is flown through on the way to scene 1, then moved out of sight
      bh.uXray.value = xray ? 1 : 0;
      bh.uHole.value.set(0, p > 1.3 ? 900 : 0.3, -8);
      bh.uRadius.value = 0.22 * (1 - THREE.MathUtils.smoothstep(p, 0.35, 1) * 0.6);
      bh.uNebula.value = p > 5 ? Math.min(0.6, (p - 5) * 0.6) : 0;
      bh.uTime.value = time;

      camera.updateMatrixWorld();
      bh.uInvProj.value.copy(camera.projectionMatrixInverse);
      bh.uCamWorld.value.copy(camera.matrixWorld);
      bh.uCam.value.copy(camera.position);

      focus.copy(cube.position).project(camera);
      el.dataset.ehFocus = `${Math.round(((focus.x + 1) / 2) * el.clientWidth)},${Math.round(((1 - focus.y) / 2) * el.clientHeight)}`;
      el.dataset.ehP = p.toFixed(2);
      el.dataset.ehMode = staticMode ? "static" : "live";

      renderer.setRenderTarget(sky);
      renderer.render(skyScene, camera);
      renderer.setRenderTarget(null);
      composer.render();
    };

    const loop = (now: number) => {
      if (!document.hidden) {
        const before = performance.now();
        draw(now);
        if (!quality.tuned && !staticMode) {
          quality.frames += 1;
          quality.acc += performance.now() - before;
          if (quality.frames >= 45) {
            quality.tuned = true;
            if (quality.acc / quality.frames > 33.3) {
              quality.steps = narrow ? 80 : 110;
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
      const w = el.clientWidth, h = el.clientHeight;
      narrow = w < 1024;
      if (!quality.tuned) quality.steps = narrow ? 120 : 180;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, narrow ? 1 : 1.5));
      renderer.setSize(w, h);
      camera.aspect = w / h;
      frameSubject(camera, w, h);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
      const scale = renderer.getPixelRatio() * quality.scale;
      sky.setSize(Math.round(w * scale), Math.round(h * scale));
      bh.uSteps.value = quality.steps;
      if (staticMode) requestDraw();
    };

    const onXray = (e: Event) => {
      xray = Boolean((e as CustomEvent<boolean>).detail);
      bh.uXray.value = xray ? 1 : 0;
      stations.forEach((g) =>
        g.traverse((o) => {
          const m = (o as THREE.Mesh).material as (THREE.Material & { wireframe?: boolean }) | undefined;
          if (m && "wireframe" in m) m.wireframe = xray;
        }),
      );
      skin.wireframe = xray;
      (lamps.material as THREE.MeshBasicMaterial).wireframe = xray;
      (wire.material as THREE.LineBasicMaterial).color.setHex(xray ? 0x7dffb2 : 0xf5e0dc);
      if (staticMode) requestDraw();
    };
    const onTheme = () => {
      if (staticMode) requestDraw();
    };
    const themeObserver = new MutationObserver(onTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    window.addEventListener("resize", resize);
    window.addEventListener("journey:approve", approve);
    window.addEventListener("eh:pulse", pulse);
    window.addEventListener("eh:xray", onXray as EventListener);
    if (staticMode) window.addEventListener("scroll", requestDraw, { passive: true });
    resize();
    if (staticMode) requestDraw();
    else raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("journey:approve", approve);
      window.removeEventListener("eh:pulse", pulse);
      window.removeEventListener("eh:xray", onXray as EventListener);
      window.removeEventListener("scroll", requestDraw);
      [scene, skyScene].forEach((root) => root.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (m.material as THREE.Material | undefined)?.dispose();
      }));
      textures.forEach((t) => t.dispose());
      composer.passes.forEach((passItem) => passItem.dispose());
      composer.dispose();
      sky.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, background: "#11111b" }}>
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
    </div>
  );
}
