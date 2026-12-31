/**
 * Einstein spacetime background helpers + shared speech state.
 *
 * The background scene (RelativityBackground) uses the same pure functions the
 * unit tests cover: the Schwarzschild-inspired gravity well that dips the
 * spacetime grid, and the curved scroll camera path. A tiny shared object
 * lets the AI twin's speech (Web Speech or cloned TTS) pulse the photon ring
 * without a React re-render.
 */

export type CameraPose = {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
};

/** Depth of the gravity well at grid point (x, z) for a point mass. */
export function gravityWell(x: number, z: number, mass = 1, eps = 0.32): number {
  return -mass / Math.sqrt(x * x + z * z + eps);
}

/**
 * Curved scroll camera path. `portrait` pulls the camera back and shifts the
 * look-at right so the well stays centred on narrow screens.
 */
export function cameraPose(progress: number, portrait = false): CameraPose {
  const p = Math.min(1, Math.max(0, progress));
  const sway = Math.sin(p * Math.PI * 1.4);
  const rise = Math.cos(p * Math.PI) * 0.25;
  return {
    x: sway * (portrait ? 0.4 : 0.95),
    y: (portrait ? 1.75 : 1.25) - p * 0.75 + rise * 0.4,
    z: (portrait ? 8.6 : 6.6) - p * 1.6,
    lookX: portrait ? 0.3 : 0.85,
    lookY: 0.15 - p * 0.35,
    lookZ: 0,
  };
}

/** Shared, mutable speech state read every frame by the background scene. */
export type SpaceState = {
  speaking: boolean;
  /** Live 0..1 amplitude when available (Web Audio analyser, interview avatar). */
  amplitude: number;
};

export const spaceState: SpaceState = { speaking: false, amplitude: 0 };
