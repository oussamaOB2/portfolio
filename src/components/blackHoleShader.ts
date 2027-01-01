/** Schwarzschild black hole, ray-marched per pixel. Units: event horizon radius = 1. */
export const blackHoleVertex = `
  varying vec2 vNdc;
  void main() { vNdc = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const blackHoleFragment = `
  precision highp float;
  uniform mat4 uInvProj, uCamWorld;
  uniform vec3 uCam, uHole;
  uniform float uRadius, uTime, uStars, uNebula, uXray;
  uniform int uSteps;
  varying vec2 vNdc;

  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  vec3 sky(vec3 d) {
    vec3 cell = floor(d * 220.0);
    float h = hash(cell);
    float star = step(0.996, h) * smoothstep(0.5, 0.0, length(fract(d * 220.0) - 0.5));
    float neb = pow(noise(d * 3.0) * noise(d * 7.0), 2.0);
    return vec3(0.0056, 0.0056, 0.0100) + star * uStars * mix(vec3(0.6,0.75,1.0), vec3(1.0,0.85,0.7), hash(cell + 7.0)) * 1.6
         + neb * vec3(0.05, 0.03, 0.10);
  }

  // Blackbody colour ramp: temperature in kelvin to linear RGB
  vec3 blackbody(float kelvin) {
    float t = kelvin / 100.0;
    float r = t <= 66.0 ? 1.0 : clamp(1.292936 * pow(t - 60.0, -0.133205), 0.0, 1.0);
    float g = t <= 66.0 ? clamp(0.390082 * log(t) - 0.631841, 0.0, 1.0) : clamp(1.129891 * pow(t - 60.0, -0.075515), 0.0, 1.0);
    float b = t >= 66.0 ? 1.0 : t <= 19.0 ? 0.0 : clamp(0.543207 * log(t - 10.0) - 1.196254, 0.0, 1.0);
    return pow(vec3(r, g, b), vec3(2.2));
  }

  // Volumetric nebula: march through a cloud of noise and add up the light
  vec3 nebula(vec3 dir) {
    vec3 sum = vec3(0.0);
    float alpha = 0.0;
    for (int i = 0; i < 22; i++) {
      vec3 p = dir * (2.0 + float(i) * 0.28) + vec3(0.0, 0.0, uTime * 0.03);
      float d = noise(p * 0.9) * 0.6 + noise(p * 2.3) * 0.3 + noise(p * 5.1) * 0.1;
      d = smoothstep(0.52, 0.82, d) * 0.12;
      vec3 tint = mix(vec3(0.12, 0.05, 0.45), vec3(0.9, 0.35, 0.06), smoothstep(0.35, 0.7, noise(p * 0.6 + 9.0)));
      sum += (1.0 - alpha) * d * tint * 0.65;
      alpha += (1.0 - alpha) * d;
      if (alpha > 0.95) break;
    }
    return sum;
  }

  // Colour and opacity of the accretion disc where a ray crosses it
  vec4 disc(vec3 p, vec3 dir) {
    float r = length(p.xz);
    if (r < 2.6 || r > 9.0) return vec4(0.0);
    float a = atan(p.z, p.x) - uTime * 2.2 / pow(r, 1.5);
    vec2 ring = vec2(cos(a), sin(a));
    float gas = noise(vec3(ring * 3.0, r * 2.4)) * 0.6 + noise(vec3(ring * 9.0, r * 7.0)) * 0.4;
    float edge = smoothstep(2.6, 3.1, r) * smoothstep(9.0, 5.0, r);
    // Doppler beaming: gas coming towards the viewer is brighter and whiter
    vec3 vel = normalize(vec3(-p.z, 0.0, p.x)) * sqrt(0.5 / (r - 1.0));
    float g = sqrt(1.0 - 1.0 / r) * sqrt(1.0 - dot(vel, vel)) / (1.0 + dot(vel, dir));
    float heat = clamp(pow(2.6 / r, 1.4) * g, 0.0, 1.3);
    vec3 col = blackbody(mix(1400.0, 7500.0, clamp(heat, 0.0, 1.0)));
    float light = pow(g, 3.0) * pow(3.0 / r, 2.0) * (0.25 + 1.8 * gas * gas);
    return vec4(col * light * 2.6, edge * clamp(0.35 + gas, 0.0, 1.0));
  }

  void main() {
    vec4 v = uInvProj * vec4(vNdc, 1.0, 1.0);
    vec3 dir = normalize((uCamWorld * vec4(v.xyz / v.w, 0.0)).xyz);
    // Tilt the whole system so the disc is seen slightly from above
    float c = cos(0.15), s = sin(0.15), cz = cos(-0.14), sz = sin(-0.14);
    mat3 tilt = mat3(cz, sz, 0, -sz, cz, 0, 0, 0, 1) * mat3(1, 0, 0, 0, c, s, 0, -s, c);
    vec3 pos = tilt * (uCam - uHole) / uRadius;
    dir = tilt * dir;

    vec3 col = vec3(0.0);
    float alpha = 0.0, closest = length(cross(pos, dir));
    // Far rays use the weak-field bend (2 / distance), so there is no visible seam
    vec3 toHole = normalize(dir * dot(pos, dir) - pos);
    float ahead = step(dot(pos, dir), 0.0);
    vec3 weak = normalize(dir + toHole * ahead * 2.0 / max(closest, 1.0));
    bool captured = false;
    if (closest < 15.0) {
      // Skip the empty space in front of the hole
      pos += dir * max(0.0, -dot(pos, dir) - 40.0);
      vec3 h = cross(pos, dir);
      float h2 = dot(h, h);
      for (int i = 0; i < 260; i++) {
        if (i >= uSteps) break;
        float r = length(pos);
        if (r < 1.0) { captured = true; break; }
        if (r > 40.0 && dot(pos, dir) > 0.0) break;
        float dt = clamp(0.09 * r, 0.04, 1.2);
        dir += -1.5 * h2 * pos / pow(r, 5.0) * dt;
        vec3 next = pos + dir * dt;
        if (pos.y * next.y < 0.0) {
          vec3 cross_ = mix(pos, next, pos.y / (pos.y - next.y));
          vec4 d = disc(cross_, normalize(dir));
          col += (1.0 - alpha) * d.rgb * d.a;
          alpha += (1.0 - alpha) * d.a;
        }
        pos = next;
      }
    }
    vec3 outDir = normalize(mix(normalize(dir), weak, smoothstep(10.0, 15.0, closest)));
    if (!captured) col += (1.0 - alpha) * sky(outDir);
    if (uNebula > 0.001 && !captured) col += (1.0 - alpha) * nebula(outDir) * uNebula;
    // Soft glow around the photon ring, then filmic roll-off
    col += vec3(1.0, 0.55, 0.25) * 0.05 * exp(-abs(closest - 2.6) * 1.6);
    col = vec3(1.0) - exp(-col * 1.25);
    if (uXray > 0.5) {
      // Debug view: flat dark-green field, bright photon ring and disc edge, grid lines.
      float ring = exp(-abs(closest - 2.6) * 2.4);
      vec3 dbg = vec3(0.010, 0.040, 0.028) + vec3(0.35, 1.0, 0.72) * (ring * 0.9 + clamp(alpha, 0.0, 1.0) * 0.35);
      if (captured) dbg = vec3(0.0, 0.10, 0.06) + vec3(0.10, 0.35, 0.25) * exp(-abs(length(pos) - 1.0) * 3.0);
      vec2 g = abs(fract(vNdc * 10.0) - 0.5);
      dbg += vec3(0.10, 0.42, 0.30) * smoothstep(0.47, 0.5, max(g.x, g.y)) * 0.55;
      col = dbg;
    }
    col += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 512.0;
    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }`;
