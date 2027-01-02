import type * as THREE from "three";

// Moves the scene's centre into the free side of a full-window canvas: right on desktop, up on phones.
// It changes the projection matrix, so the black hole and drag-to-spin follow automatically.
export function frameSubject(camera: THREE.PerspectiveCamera, width: number, height: number) {
  const wide = width >= 1024;
  camera.setViewOffset(width, height, wide ? -width * 0.22 : 0, wide ? 0 : height * 0.24, width, height);
}
