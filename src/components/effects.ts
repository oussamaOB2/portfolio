/** Shaders for the cube, the particle swarm and the final colour grade. */

// Spaghettification: the side nearest the hole is pulled out and pinched thin
export const spaghettiChunk = `
  float pull = clamp((transformed.y + 0.75) / 1.5, 0.0, 1.0);
  transformed.xz *= 1.0 - uSpaghetti * 0.9 * pull;
  transformed.y += uSpaghetti * 3.2 * pull * pull * pull;
  transformed.x += uSpaghetti * sin(transformed.y * 3.0) * 0.14 * pull;`;

export const fresnelVertex = `
  uniform float uSpaghetti; varying vec3 vN, vView;
  void main() {
    vec3 transformed = position;
    ${spaghettiChunk}
    vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
    vN = normalize(normalMatrix * normal); vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
export const fresnelFragment = `
  varying vec3 vN, vView;
  void main() {
    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vView))), 2.5);
    gl_FragColor = vec4(vec3(0.62, 0.45, 1.0) * rim * 1.8, rim);
  }`;

// GPGPU: positions live in a texture and are moved on the graphics card with curl noise
export const simulationShader = `
  uniform float uTime, uDelta, uShape;
  float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  vec3 potential(vec3 p) { return vec3(n(p), n(p + 31.4), n(p + 67.2)); }
  vec3 curl(vec3 p) {
    const float e = 0.1;
    vec3 dx = potential(p + vec3(e,0,0)) - potential(p - vec3(e,0,0));
    vec3 dy = potential(p + vec3(0,e,0)) - potential(p - vec3(0,e,0));
    vec3 dz = potential(p + vec3(0,0,e)) - potential(p - vec3(0,0,e));
    return vec3(dy.z - dz.y, dz.x - dx.z, dx.y - dy.x) / (2.0 * e);
  }
  vec3 target(vec2 uv) {
    float a = h(vec3(uv, 1.0)), b = h(vec3(uv, 2.0)), c = h(vec3(uv, 3.0));
    // Cube surface
    vec3 cube = vec3(a, b, c) * 2.0 - 1.0;
    cube /= max(max(abs(cube.x), abs(cube.y)), abs(cube.z));
    // Mind: a folded sphere
    float th = a * 6.2831, ph = acos(2.0 * b - 1.0);
    vec3 mind = vec3(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th));
    mind *= 2.0 + 0.3 * sin(th * 6.0) * sin(ph * 7.0);
    // Galaxy: two spiral arms
    float r = 0.3 + pow(b, 0.7) * 6.0;
    float arm = floor(a * 2.0) * 3.14159 + r * 1.1 + (c - 0.5) * 0.9 - uTime * 0.08;
    vec3 galaxy = vec3(cos(arm) * r, (h(vec3(uv, 4.0)) - 0.5) * 0.5 + sin(arm) * r * 0.35, sin(arm) * r * 0.6);
    return uShape < 1.0 ? mix(cube, mind, uShape) : mix(mind, galaxy, uShape - 1.0);
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec3 p = texture2D(texturePosition, uv).xyz;
    p += (target(uv) - p) * min(1.0, uDelta * 2.5);
    p += curl(p * 0.9 + uTime * 0.1) * uDelta * 0.45;
    gl_FragColor = vec4(p, 1.0);
  }`;

export const particleVertex = `
  uniform sampler2D uPositions; uniform float uSize, uOpacity, uShape; varying vec3 vColor;
  void main() {
    vec3 p = texture2D(uPositions, position.xy).xyz;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vColor = mix(vec3(0.25, 0.45, 1.0), vec3(0.75, 0.4, 1.0), position.x);
    vColor = mix(vColor, vec3(1.0, 0.62, 0.22), clamp(uShape - 1.0, 0.0, 1.0) * position.y);
    gl_PointSize = uSize * (8.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
export const particleFragment = `
  uniform float uOpacity, uXray; varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    vec3 col = mix(vColor, vec3(0.35, 1.0, 0.72), uXray);
    gl_FragColor = vec4(col, smoothstep(0.5, 0.0, d) * uOpacity * mix(0.55, 0.9, uXray));
  }`;

// Chromatic aberration, vignette, film grain, then the blackout
export const gradeShader = {
  uniforms: { tDiffuse: { value: null }, uAberration: { value: 0 }, uTime: { value: 0 }, uBlackout: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uAberration, uTime, uBlackout; varying vec2 vUv;
    void main() {
      vec2 d = vUv - 0.5;
      vec2 shift = d * dot(d, d) * 0.05 * uAberration;
      vec3 col = vec3(texture2D(tDiffuse, vUv + shift).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - shift).b);
      col *= 1.0 - 0.55 * smoothstep(0.15, 0.55, dot(d, d));
      col += (fract(sin(dot(vUv * 1000.0 + fract(uTime), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.035;
      gl_FragColor = vec4(mix(col, vec3(0.0056, 0.0056, 0.01), uBlackout), 1.0);
    }`,
};
