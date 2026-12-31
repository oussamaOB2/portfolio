/** Scroll choreography for "Event Horizon". Pure data: progress in, pose out. */
export type Pose = {
  cubeX: number; cubeY: number; cubeZ: number; cubeScale: number;
  holeScale: number; well: number; streak: number; blackout: number;
  spaghetti: number; aberration: number;
  particles: number; shape: number; // shape: 0 cube, 1 mind, 2 galaxy
  nebula: number;
};

type Key = Pose & { at: number };

const base: Pose = {
  cubeX: 2.6, cubeY: 0.6, cubeZ: 0, cubeScale: 1, holeScale: 0.35, well: 0.8, streak: 0,
  blackout: 0, spaghetti: 0, aberration: 0, particles: 0, shape: 0, nebula: 0,
};
const key = (at: number, change: Partial<Pose>): Key => ({ ...base, at, ...change });

// Edit these rows to direct the film. `at` is scroll progress, 0 to 1.
const KEYS: Key[] = [
  key(0.0, {}), // The Signal
  key(0.12, { holeScale: 0.4, well: 0.9 }),
  key(0.28, { cubeX: 1.6, cubeY: 0.3, cubeZ: -2, cubeScale: 0.85, holeScale: 1, well: 1.8, streak: 0.1 }),
  key(0.42, { cubeX: 0, cubeY: -1.7, cubeZ: -1, cubeScale: 0.8, holeScale: 2, well: 3.2, streak: 1, spaghetti: 0.8, aberration: 1, blackout: 0.05 }), // The plunge
  key(0.5, { cubeX: 0, cubeZ: -6, cubeScale: 0.2, holeScale: 5, well: 4, streak: 1, spaghetti: 1, aberration: 1, blackout: 1 }),
  key(0.6, { cubeScale: 0, holeScale: 0.02, well: 0.3, particles: 1, shape: 0 }), // Out the other side
  key(0.72, { cubeScale: 0, holeScale: 0.02, well: 0.3, particles: 1, shape: 1 }), // The Mind
  key(0.82, { cubeScale: 0, holeScale: 0.02, well: 0.3, particles: 1, shape: 1, nebula: 0.25 }),
  key(0.92, { cubeScale: 0, holeScale: 0.02, well: 0.3, particles: 1, shape: 2, nebula: 1 }), // Big Bang
  key(1.0, { cubeX: 0, cubeY: 1.1, cubeScale: 0.8, holeScale: 0.02, well: 0.5, particles: 0.6, shape: 2, nebula: 0.7 }), // Rebirth
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function poseAt(progress: number): Pose {
  const p = clamp01(progress);
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].at) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = smooth(clamp01((p - a.at) / (b.at - a.at)));
  const out = {} as Pose;
  for (const k of Object.keys(base) as (keyof Pose)[]) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

/** Points the camera flies through (Catmull-Rom spline). */
export const CAMERA_PATH: [number, number, number][] = [
  [0, 2.2, 9], [-1.2, 1.9, 8.4], [0.9, 1.2, 6.5], [0, 0.4, 3.5], [-1.5, 1, 6], [1.2, 1.6, 8], [0, 1.2, 9.5],
];
