"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Real-time 3D talking avatar for the interview stage.
 *
 * The interviewer's avatar photo is rendered as a textured mesh inside a
 * Three.js scene (glass shell, orbiting halo rings, crystals, particles, floor
 * glow). A vertex shader bends the face photo itself:
 *  - jaw region drops and stretches with `uOpen` (live lip-sync envelope),
 *  - the mouth opening is blended toward a drawn cavity when speech peaks,
 *  - eyelids squeeze shut during blinks,
 *  - the whole rig turns gently toward the pointer.
 *
 * Fully client-side; no external API. Frames pause when offscreen or the tab
 * is hidden, and reduced-motion keeps only the essential talking motion.
 */

type Props = {
  mode: "idle" | "listening" | "thinking" | "speaking";
  /** Amplitude 0..1 from audio analyser or speech envelope. Read every frame. */
  getAmplitude?: () => number;
  className?: string;
  label?: string;
  onReady?: () => void;
};

type Palette = {
  mauve: number;
  blue: number;
  teal: number;
  pink: number;
};

const PALETTES: Record<"mocha" | "latte", Palette> = {
  mocha: { mauve: 0xcba6f7, blue: 0x89b4fa, teal: 0x94e2d5, pink: 0xf5c2e7 },
  latte: { mauve: 0x8839ef, blue: 0x1e66f5, teal: 0x179299, pink: 0xea76cb },
};

/** Landmarks in UV space of /avatar-live.webp (measured from the 512px cutout: lip redness + mouth cavity). */
const FACE = {
  mouthU: 0.476,
  mouthV: 0.6,
  jawHinge: 0.588,
  lipTop: 0.556,
  lipBottom: 0.616,
  eyeLU: 0.383,
  eyeLV: 0.373,
  eyeRU: 0.580,
  eyeRV: 0.364,
  /* Iris centres + aperture half-sizes measured from the 512px cutout. The pupil
     displacement is limited to a fraction of the eye opening so the iris never
     slides out past the lids. */
  irisLU: 0.377,
  irisLV: 0.37,
  irisRU: 0.589,
  irisRV: 0.375,
  eyeRx: 0.052,
  eyeRy: 0.026,
};

const PLANE_SIZE = 2.6;

const VERTEX_SHADER = /* glsl */ `
  uniform float uOpen;
  uniform float uBlink;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;
    // p is in plane units (-1.3..1.3); convert to uv.y (0 top, 1 bottom)
    float v = 0.5 - p.y / ${PLANE_SIZE.toFixed(2)};
    float u = p.x / ${PLANE_SIZE.toFixed(2)} + 0.5;

    // Jaw drop: below the lower-lip hinge, push down toward the chin centre.
    float jaw = smoothstep(${FACE.jawHinge.toFixed(3)}, ${(FACE.jawHinge + 0.115).toFixed(3)}, v);
    float jawWeight = jaw * (0.5 + 0.5 * smoothstep(0.62, 1.0, v));
    p.y -= uOpen * 0.21 * jawWeight;
    // Chin skin stretches: widen the jaw slightly while open to avoid a pinched look.
    p.x *= 1.0 + uOpen * 0.022 * jawWeight;

    // Lip separation: lower lip and chin drop below the mouth corner line; sides move less than the centre.
    float du = (u - ${FACE.mouthU.toFixed(3)}) / 0.085;
    float across = exp(-du * du * 2.1) * (1.0 - smoothstep(0.085, 0.125, abs(u - ${FACE.mouthU.toFixed(3)})));
    float lowerLip = smoothstep(${FACE.lipBottom.toFixed(3)} - 0.012, ${FACE.lipBottom.toFixed(3)} + 0.022, v) * (1.0 - smoothstep(0.69, 0.76, v));
    p.y -= uOpen * 0.095 * across * lowerLip;
    // Upper lip lifts a little so the opening is centred on the measured mouth line.
    float upperLip = smoothstep(${FACE.lipTop.toFixed(3)}, ${FACE.lipTop.toFixed(3)} + 0.03, v) * (1.0 - smoothstep(${FACE.mouthV.toFixed(3)} - 0.01, ${FACE.mouthV.toFixed(3)} + 0.015, v));
    p.y += uOpen * 0.022 * across * upperLip;
    // Slight smile-corner pull while speaking.
    float corner = smoothstep(0.055, 0.105, abs(u - ${FACE.mouthU.toFixed(3)})) * exp(-pow((v - ${FACE.mouthV.toFixed(3)}) / 0.032, 2.0));
    p.x += sign(u - ${FACE.mouthU.toFixed(3)}) * uOpen * 0.012 * corner;

    // Blink: squeeze eyelids around each eye centre vertically.
    float lidL = exp(-pow((u - ${FACE.eyeLU.toFixed(3)}) / 0.055, 2.0) - pow((v - ${FACE.eyeLV.toFixed(3)}) / 0.042, 2.0));
    float lidR = exp(-pow((u - ${FACE.eyeRU.toFixed(3)}) / 0.055, 2.0) - pow((v - ${FACE.eyeRV.toFixed(3)}) / 0.042, 2.0));
    float lid = max(lidL, lidR);
    // Compress towards the eye's horizontal centreline.
    float eyeLine = mix(${FACE.eyeLV.toFixed(3)}, ${FACE.eyeRV.toFixed(3)}, step(${FACE.eyeLU.toFixed(3)} + 0.09, u));
    float eyeY = (0.5 - eyeLine) * ${PLANE_SIZE.toFixed(2)};
    p.y = mix(p.y, eyeY + (p.y - eyeY) * 0.18, lid * uBlink);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpen;
  uniform vec2 uLook;
  varying vec2 vUv;

  /* Eye mask: 1 inside the eye aperture (centred on the iris), fading to 0 at
     the lid edge so the gaze shift never slides the lids or brows. */
  float aperture(vec2 uv, vec2 centre) {
    vec2 d = (uv - centre) / vec2(${FACE.eyeRx.toFixed(3)}, ${FACE.eyeRy.toFixed(3)});
    return 1.0 - smoothstep(0.55, 1.0, length(d));
  }

  void main() {
    vec2 sampleUv = vUv;
    float eye = max(aperture(vUv, vec2(${FACE.irisLU.toFixed(3)}, ${FACE.irisLV.toFixed(3)})),
                    aperture(vUv, vec2(${FACE.irisRU.toFixed(3)}, ${FACE.irisRV.toFixed(3)})));
    /* Shifting the sample opposite to the gaze moves the iris toward the cursor.
       Clamped to ~30% of the aperture so the pupil never touches a lid. */
    sampleUv -= uLook * vec2(0.014, 0.006) * eye;
    vec4 c = texture2D(uMap, sampleUv);
    // Slight rim glow when speaking
    float rim = smoothstep(0.42, 0.62, distance(vUv, vec2(0.5, 0.46)));
    vec3 glow = vec3(0.80, 0.65, 0.97) * rim * uOpen * 0.12;
    gl_FragColor = vec4(c.rgb + glow, c.a);
  }
`;

export function Avatar3D({ mode, getAmplitude, className, label = "Virtual Oussama 3D avatar", onReady }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  const ampRef = useRef(getAmplitude);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    ampRef.current = getAmplitude;
  }, [getAmplitude]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: window.devicePixelRatio < 2, powerPreference: "low-power" });
    } catch {
      // Defer so the fallback image renders without a sync setState inside the effect.
      const timer = window.setTimeout(() => setFailed(true), 0);
      return () => window.clearTimeout(timer);
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    camera.position.set(0, 0.02, 6.4);

    const palette = { ...(document.documentElement.getAttribute("data-theme") === "latte" ? PALETTES.latte : PALETTES.mocha) };

    // Studio-like image based lighting for the glass shell and crystals.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    room.dispose();
    pmrem.dispose();

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(2.2, 2.8, 4);
    scene.add(key);
    const rimMauve = new THREE.PointLight(palette.mauve, 22, 14, 2);
    rimMauve.position.set(-2.6, 1.2, -1.4);
    scene.add(rimMauve);
    const rimBlue = new THREE.PointLight(palette.blue, 18, 14, 2);
    rimBlue.position.set(2.6, -0.6, -1.6);
    scene.add(rimBlue);

    const root = new THREE.Group();
    scene.add(root);

    /* ---------- avatar photo mesh with jaw controller ---------- */
    const portraitGroup = new THREE.Group();
    root.add(portraitGroup);

    const texture = new THREE.TextureLoader().load("/avatar-live.webp");
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    const portraitUniforms = {
      uMap: { value: texture },
      uOpen: { value: 0 },
      uBlink: { value: 0 },
      uLook: { value: new THREE.Vector2(0, 0) },
    };
    const portraitGeo = new THREE.PlaneGeometry(PLANE_SIZE, PLANE_SIZE, 64, 64);
    const portraitMat = new THREE.ShaderMaterial({
      uniforms: portraitUniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    });
    const portrait = new THREE.Mesh(portraitGeo, portraitMat);
    portrait.position.set(0, -0.04, 0.05);
    portraitGroup.add(portrait);

    /* ---------- mouth cavity revealed behind the lips while speaking ---------- */
    const mouthCanvas = document.createElement("canvas");
    mouthCanvas.width = 128;
    mouthCanvas.height = 96;
    const mctx = mouthCanvas.getContext("2d");
    if (mctx) {
      mctx.clearRect(0, 0, 128, 96);
      mctx.fillStyle = "#2e121e";
      mctx.beginPath();
      mctx.ellipse(64, 52, 56, 38, 0, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = "#18060f";
      mctx.beginPath();
      mctx.ellipse(64, 64, 40, 22, 0, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = "#7e2636";
      mctx.beginPath();
      mctx.ellipse(64, 80, 32, 13, 0, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = "#eee7e3";
      mctx.fillRect(24, 14, 80, 12);
      mctx.fillStyle = "rgba(176,164,156,0.7)";
      for (let tx = 35; tx < 102; tx += 11) mctx.fillRect(tx, 15, 1.5, 11);
      // soft inner edge shading
      const grad = mctx.createRadialGradient(64, 52, 20, 64, 52, 58);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(20,4,10,0.8)");
      mctx.fillStyle = grad;
      mctx.globalCompositeOperation = "source-atop";
      mctx.fillRect(0, 0, 128, 96);
      mctx.globalCompositeOperation = "source-over";
    }
    const mouthTex = new THREE.CanvasTexture(mouthCanvas);
    mouthTex.colorSpace = THREE.SRGBColorSpace;
    const mouthMat = new THREE.MeshBasicMaterial({ map: mouthTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const mouthMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.17), mouthMat);
    mouthMesh.position.set((FACE.mouthU - 0.5) * PLANE_SIZE, (0.5 - FACE.mouthV) * PLANE_SIZE - 0.012, 0.065);
    mouthMesh.visible = false;
    portraitGroup.add(mouthMesh);

    /* ---------- glass shell ---------- */
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: palette.blue,
      metalness: 0,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.8,
    });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1.74, 48, 32), shellMat);
    shell.position.set(0, 0, -0.05);
    root.add(shell);

    const wireMat = new THREE.LineBasicMaterial({ color: palette.teal, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false });
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.76, 1)), wireMat);
    wire.position.set(0, 0, -0.05);
    root.add(wire);

    /* ---------- orbiting halo rings ---------- */
    const ringMats: THREE.MeshBasicMaterial[] = [];
    const ringSpecs: { radius: number; tube: number; color: number }[] = [
      { radius: 1.98, tube: 0.017, color: palette.mauve },
      { radius: 2.18, tube: 0.013, color: palette.blue },
    ];
    const rings = ringSpecs.map((spec, i) => {
      const mat = new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
      ringMats.push(mat);
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, spec.tube, 10, 140), mat);
      mesh.rotation.x = i === 0 ? Math.PI / 2.35 : Math.PI / 1.85;
      mesh.rotation.y = i === 0 ? 0.35 : -0.45;
      root.add(mesh);
      return mesh;
    });

    /* ---------- crystals + particles ---------- */
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: palette.pink,
      metalness: 0.35,
      roughness: 0.08,
      iridescence: 1,
      clearcoat: 1,
      transparent: true,
      opacity: 0.92,
      emissive: palette.mauve,
      emissiveIntensity: 0.35,
    });
    const crystalGeo = new THREE.OctahedronGeometry(0.1, 0);
    const crystals = Array.from({ length: 7 }).map((_, i) => {
      const m = new THREE.Mesh(crystalGeo, crystalMat);
      const angle = (i / 7) * Math.PI * 2;
      const radius = 1.9 + (i % 3) * 0.11;
      m.position.set(Math.cos(angle) * radius, Math.sin(angle * 1.4) * 0.7, Math.sin(angle) * 0.5 - 0.2);
      m.userData = { angle, radius, speed: 0.16 + (i % 4) * 0.04, phase: i * 1.37 };
      root.add(m);
      return m;
    });

    const particleCount = 90;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const a = (i / particleCount) * Math.PI * 2;
      const r = 1.95 + (i % 7) * 0.16;
      particlePositions[i * 3] = Math.cos(a) * r;
      particlePositions[i * 3 + 1] = ((i * 37) % 100) / 100 - 0.5;
      particlePositions[i * 3 + 2] = Math.sin(a) * r - 0.35;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({ color: palette.mauve, size: 0.035, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    const particles = new THREE.Points(particleGeo, particleMat);
    root.add(particles);

    /* ---------- floor glow (dark purple disc behind/under the avatar) ---------- */
    const floorMat = new THREE.MeshBasicMaterial({ color: 0x3b2a5c, transparent: true, opacity: 0.34, depthWrite: false });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.35, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.68;
    root.add(floor);

    /* ---------- interaction state ---------- */
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    // Clicking/tapping the avatar makes it nod and flare its halo — it acknowledges the interviewer.
    let reactStart = -1;
    const onPointerDown = () => {
      reactStart = performance.now();
      host.dataset.react = String((Number(host.dataset.react ?? "0") || 0) + 1);
    };
    host.addEventListener("pointerdown", onPointerDown);
    host.style.cursor = "pointer";
    host.title = "Click to say hello";

    let mouth = 0;
    let blink = 0;
    let blinkStart = 0;
    let nextBlink = performance.now() + 1500 + Math.random() * 1800;
    let raf = 0;
    let running = true;
    let visible = true;
    let last = performance.now();
    let domMouth = -1;
    let domLook = 9;

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && running) {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      },
      { threshold: 0.01 },
    );
    io.observe(host);

    const applyPalette = () => {
      const p = document.documentElement.getAttribute("data-theme") === "latte" ? PALETTES.latte : PALETTES.mocha;
      palette.mauve = p.mauve;
      palette.blue = p.blue;
      palette.teal = p.teal;
      palette.pink = p.pink;
      rimMauve.color.setHex(p.mauve);
      rimBlue.color.setHex(p.blue);
      wireMat.color.setHex(p.teal);
      shellMat.color.setHex(p.blue);
      ringMats[0].color.setHex(p.mauve);
      ringMats[1].color.setHex(p.blue);
      crystalMat.emissive.setHex(p.mauve);
      crystalMat.color.setHex(p.pink);
      particleMat.color.setHex(p.mauve);
      // Dark purple backing disc stays dark purple in both themes.
      floorMat.color.setHex(0x3b2a5c);
    };
    const themeObserver = new MutationObserver(applyPalette);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    function frame(now: number) {
      if (!running || disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const m = modeRef.current;
      const amp = Math.max(0, Math.min(1, ampRef.current?.() ?? 0));
      const t = now / 1000;

      // Lip-sync envelope -> mouth openness (fast attack, softer release).
      const target = m === "speaking" ? Math.max(0.08, amp) : m === "listening" ? 0.02 : 0;
      const rate = target > mouth ? 16 : 9;
      mouth += (target - mouth) * (reducedMotion ? 1 : 1 - Math.exp(-rate * dt));
      if (mouth < 0.01) mouth = 0;

      portraitUniforms.uOpen.value = mouth;
      // Cheap telemetry used by E2E to assert the lip-sync and pointer-look paths actually drive the rig.
      if (Math.abs(mouth - domMouth) > 0.04) {
        domMouth = mouth;
        hostRef.current?.setAttribute("data-mouth", mouth.toFixed(2));
      }

      // Blink timing.
      if (!reducedMotion && now > nextBlink && blink <= 0 && blinkStart === 0) {
        blinkStart = now;
        nextBlink = now + 2200 + Math.random() * 2500;
      }
      if (blinkStart) {
        const bt = (now - blinkStart) / 140;
        if (bt >= 1) {
          blink = 0;
          blinkStart = 0;
        } else {
          blink = Math.sin(bt * Math.PI);
        }
      }
      portraitUniforms.uBlink.value = blink;

      // Eyes track the interviewer's cursor ahead of the head turn (damped, so
      // the gaze settles instead of jittering); reduced motion keeps them still.
      const eyeTargetX = reducedMotion ? 0 : Math.max(-1, Math.min(1, pointer.x));
      const eyeTargetY = reducedMotion ? 0 : Math.max(-1, Math.min(1, pointer.y));
      const eyeFollow = 1 - Math.exp(-9 * dt);
      const look2 = portraitUniforms.uLook.value;
      look2.x += (eyeTargetX - look2.x) * eyeFollow;
      look2.y += (eyeTargetY - look2.y) * eyeFollow;
      // Telemetry for E2E: gaze x rounded to 2 decimals when it changes.
      const eyeBucket = Math.round(eyeTargetX * 10);
      const hostEl = hostRef.current;
      if (hostEl && hostEl.dataset.eyes !== String(eyeBucket) && !reducedMotion) {
        hostEl.dataset.eyes = String(eyeBucket);
      }

      // Natural head motion: breathing, slight nod while speaking, attentive tilt while listening.
      const breathe = reducedMotion ? 0 : Math.sin(t * 1.3) * 0.02;
      const nod = m === "speaking" && !reducedMotion ? Math.sin(t * 3.4) * mouth * 0.035 : 0;
      const tilt = m === "listening" && !reducedMotion ? Math.sin(t * 0.9) * 0.03 : 0;
      root.position.y = breathe + nod * 0.4;
      root.rotation.z = tilt;

      // Gently look toward the interviewer's cursor (frame-rate independent damping), plus idle sway.
      const follow = 1 - Math.exp(-5.5 * dt);
      pointer.x += (pointer.tx - pointer.x) * follow;
      pointer.y += (pointer.ty - pointer.y) * follow;
      const look = reducedMotion ? 0 : pointer.x * 0.28;
      const lookY = reducedMotion ? 0 : pointer.y * 0.12;
      // Tap/click reaction: a quick friendly nod + 1.2 s halo flare.
      let reactNod = 0;
      let reactFlare = 0;
      if (reactStart >= 0) {
        const rt = (now - reactStart) / 1200;
        if (rt >= 1) {
          reactStart = -1;
        } else {
          reactNod = Math.sin(rt * Math.PI * 2) * (1 - rt) * 0.16;
          reactFlare = Math.sin(rt * Math.PI);
        }
      }
      const sway = reducedMotion ? 0 : Math.sin(t * 0.45) * 0.05 + (m === "speaking" ? mouth * 0.03 : 0);
      root.rotation.y = sway + look;
      root.rotation.x = lookY * 0.35 + nod * 0.25 + reactNod;
      root.position.y += reactFlare * 0.06;
      const lookBucket = Math.round((sway + look) * 10);
      if (lookBucket !== domLook) {
        domLook = lookBucket;
        hostRef.current?.setAttribute("data-look", (sway + look).toFixed(2));
      }
      portraitGroup.position.z = m === "listening" ? 0.04 : 0;

      // Mouth cavity overlay opens between the lips when speaking; it grows downward with the jaw.
      mouthMesh.visible = mouth > 0.04;
      if (mouthMesh.visible) {
        const scaleY = 0.12 + mouth * 0.95;
        mouthMesh.scale.set(0.55 + mouth * 0.45, scaleY, 1);
        mouthMesh.position.y = (0.5 - FACE.mouthV) * PLANE_SIZE - 0.018 - mouth * 0.055 * scaleY;
        mouthMat.opacity = Math.min(0.97, mouth * 2.6);
      }

      // Halo rings orbit and pulse; crystals drift closer while listening.
      rings.forEach((ring, i) => {
        if (!reducedMotion) {
          ring.rotation.z += dt * (0.16 + mouth * 0.24) * (i === 0 ? 1 : -1);
          ring.rotation.y = (i === 0 ? 0.35 : -0.45) + Math.sin(t * 0.24 + i * 1.2) * 0.1;
        }
        const pulse = 1 + (m === "speaking" ? mouth * 0.055 : m === "listening" ? 0.035 + Math.sin(t * 4.5) * 0.02 : 0) + reactFlare * 0.09;
        ring.scale.setScalar(pulse);
        (ring.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.7 + reactFlare * 0.3);
      });
      shell.scale.setScalar(1 + (m === "speaking" ? mouth * 0.03 : 0));
      if (!reducedMotion) {
        wire.rotation.y += dt * 0.08;
        wire.rotation.x += dt * 0.03;
        particles.rotation.y += dt * 0.04;
      }
      particleMat.opacity = 0.4 + (m === "speaking" ? mouth * 0.35 : 0) + (reducedMotion ? 0 : Math.sin(t * 1.5) * 0.05);

      crystals.forEach((c) => {
        const data = c.userData as { angle: number; radius: number; speed: number; phase: number };
        if (!reducedMotion) data.angle += dt * data.speed * (m === "listening" ? 0.4 : 1);
        const r = data.radius * (m === "listening" ? 0.93 : 1);
        c.position.x = Math.cos(data.angle) * r;
        c.position.z = Math.sin(data.angle) * 0.5 - 0.2;
        c.position.y = Math.sin(data.angle * 1.4 + data.phase) * 0.72 + (m === "speaking" ? mouth * 0.08 * Math.sin(t * 5 + data.phase) : 0);
        c.rotation.x += dt * 0.6;
        c.rotation.y += dt * 0.4;
      });

      renderer.render(scene, camera);
      if (visible && running) raf = requestAnimationFrame(frame);
    }

    host.dataset.avatar = "ready";
    raf = requestAnimationFrame(frame);
    onReady?.();

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerdown", onPointerDown);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((mp) => mp.dispose());
        else mat?.dispose?.();
      });
      texture.dispose();
      mouthTex.dispose();
      envRT.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      host.replaceChildren();
    };
    // Scene lives once per mount; live mode/amplitude are read via refs each frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failed) {
    return (
      <div className={className} aria-label={label} role="img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/avatar-live.webp" alt="" className="h-full w-full object-contain" />
      </div>
    );
  }

  return <div ref={hostRef} className={className} role="img" aria-label={label} />;
}
