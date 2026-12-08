import * as THREE from 'three';
import { cue } from '../introTimeline.js';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntro;
  uniform float uGate;
  uniform float uAspect;
  uniform vec2 uSize;
  uniform vec3 uAuroraLower;
  uniform vec3 uAuroraMiddle;
  uniform vec3 uAuroraUpper;
  uniform vec4 uTreeBounds;
  varying vec2 vUv;

  float hash(vec2 point) {
    vec3 p = fract(vec3(point.xyx) * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1, 0)), f.x),
               mix(hash(cell + vec2(0, 1)), hash(cell + 1.0), f.x), f.y);
  }

  float fbm(vec2 p) {
    return 0.58 * noise(p) + 0.29 * noise(p * 2.1 + 7.2) +
      0.13 * noise(p * 4.6 - 3.2);
  }

  vec3 stars(vec2 uv, float scale, float cutoff, float salt) {
    vec2 p = uv * vec2(uAspect, 1.0) * scale;
    vec2 cell = floor(p);
    float seed = hash(cell + salt);
    vec2 center = vec2(hash(cell + salt + 4.6), hash(cell + salt + 11.7)) * 0.76 + 0.12;
    vec2 delta = fract(p) - center;
    float distanceToStar = length(delta);
    float brightness = step(cutoff, seed) * (0.70 + 0.30 * sin(uTime * (0.36 + seed) + seed * 226.0));
    float radius = mix(0.034, 0.079, hash(cell + salt + 7.2));
    float core = exp(-distanceToStar * distanceToStar / (radius * radius));
    float flare = exp(-min(abs(delta.x), abs(delta.y)) * 86.0) *
      (1.0 - smoothstep(radius, radius * 3.6, distanceToStar)) * step(0.973, seed);
    vec3 tint = mix(vec3(0.25, 0.46, 0.79), vec3(0.92, 0.79, 0.61), hash(cell + salt + 6.2));
    return tint * (core + flare * 0.34) * brightness;
  }

  vec3 meteor(vec2 uv, float time) {
    float cycle = floor(time / 11.5);
    float local = fract(time / 11.5);
    if (local > 0.12) return vec3(0.0);
    float progress = local / 0.12;
    float s1 = hash(vec2(cycle, 13.7));
    float s2 = hash(vec2(cycle, 47.3));
    float side = s1 > 0.5 ? 1.0 : -1.0;
    vec2 origin = vec2(mix(0.18, 0.82, s1), mix(0.66, 0.90, s2));
    vec2 dir = normalize(vec2(side * 0.88, -0.46));
    float travel = 0.24;
    vec2 head = origin + dir * (progress * travel);
    vec2 tail = origin + dir * max(0.0, (progress - 0.34) * travel);

    vec2 p = vec2((uv.x - head.x) * uAspect, uv.y - head.y);
    vec2 seg = vec2((tail.x - head.x) * uAspect, tail.y - head.y);
    float segLen = max(0.0001, length(seg));
    float t = clamp(dot(p, seg) / (segLen * segLen), 0.0, 1.0);
    float dist = length(p - seg * t);

    float thickness = mix(0.0022, 0.0005, t);
    float line = exp(-dist * dist / (thickness * thickness));
    float headGlow = exp(-dot(p, p) / 0.000018);
    float fade = sin(progress * 3.1415926) * pow(1.0 - t, 1.9);
    float skyMask = smoothstep(0.36, 0.58, uv.y);
    return vec3(0.76, 0.88, 1.0) * (line * 0.55 + headGlow * 0.85) * fade * skyMask;
  }

  vec3 curtain(vec2 uv, float drift, float offset, float height, float slope) {
    float x = uv.x;
    float ripple = fbm(vec2(x * 4.2 + offset, drift));
    float foot = height + slope * (x - 0.5) +
      0.10 * sin(x * 8.4 + offset + drift) + 0.044 * sin(x * 16.2 - drift * 1.22 + offset) +
      0.12 * (ripple - 0.5);
    float y = uv.y - foot;
    float shear = x - y * (0.23 + 0.36 * sin(x * 5.1 + offset));
    float silk = fbm(vec2(shear * 31.0 + offset, y * 2.8 - drift * 0.8));
    float threads = noise(vec2(shear * 158.0 + offset - drift * 0.58, y * 3.1));
    float shimmer = 0.46 + 0.74 * silk + 0.22 * threads;
    float veil = exp(-max(y, 0.0) * (10.0 + (1.0 - silk) * 7.0)) * smoothstep(-0.045, 0.038, y);
    float hem = exp(-abs(y - 0.013) * 39.0) * 0.23;
    float fold = 0.35 + 0.65 * fbm(vec2(x * 5.0 + offset, 9.4 + drift * 0.9));
    vec3 lower = uAuroraLower;
    vec3 middle = uAuroraMiddle;
    vec3 upper = uAuroraUpper;
    vec3 tint = mix(lower, middle, smoothstep(0.0, 0.154, y));
    tint = mix(tint, upper, smoothstep(0.075, 0.28, y) * (0.40 + 0.60 * ripple));
    return tint * (veil + hem) * shimmer * fold;
  }

  float terrain(float x, float seed) {
    float rough = abs(2.0 * noise(vec2(x * 4.7, seed)) - 1.0);
    return 0.59 * noise(vec2(x * 2.4, seed + 1.8)) + 0.28 * (1.0 - rough) +
      0.10 * noise(vec2(x * 21.0, seed + 2.8)) + 0.03 * noise(vec2(x * 61.0, seed));
  }

  void main() {
    vec2 uv = vUv;
    vec2 wide = vec2((uv.x - 0.5) * min(uAspect, 2.2), uv.y);
    float distanceToHorizon = (uv.y - 0.26) * 3.7;
    float horizon = exp(-(distanceToHorizon * distanceToHorizon));
    vec3 col = vec3(0.00060, 0.00122, 0.00304) + vec3(0.0025, 0.0060, 0.014) * horizon * 0.66;
    float night = max(smoothstep(0.0, 1.05, uIntro), uGate * 0.86);
    float skyglow = max(smoothstep(${cue.aurora.toFixed(2)}, ${(cue.aurora + 2.3).toFixed(2)}, uIntro), uGate * 0.28);
    float starFade = smoothstep(0.14, 0.46, uv.y);
    col += (stars(uv, 63.0, 0.80, 12.5) * 0.21 +
            stars(uv, 31.0, 0.87, 43.2) * 0.29 +
            stars(uv, 103.0, 0.77, 23.1) * 0.065) * starFade * (0.13 + 0.87 * night);
    col += meteor(uv, uTime) * max(skyglow, uGate * 0.42);

    float drift = uTime * 0.068;
    vec3 aurora = curtain(uv, drift, 1.7, 0.54, -0.18) * 0.42;
    aurora += curtain(uv, -drift * 0.67, 6.6, 0.65, -0.22) *
      vec3(0.72, 0.97, 1.29) * 0.30;
    aurora += curtain(uv, drift * 0.83, 12.1, 0.48, 0.24) *
      vec3(0.72, 0.85, 1.40) * 0.17;
    float portrait = smoothstep(1.05, 0.55, uAspect);
    float portraitBoost = mix(1.0, 1.12, portrait);
    float sideLight = mix(
      0.46 + 0.54 * smoothstep(0.08, 0.44, abs(uv.x - 0.50)),
      0.62 + 0.38 * smoothstep(0.06, 0.42, abs(uv.x - 0.50)),
      portrait
    );
    float treeSpanY = max(0.18, uTreeBounds.z - uTreeBounds.y);
    float treeH = (uv.y - uTreeBounds.y) / treeSpanY;
    float coneHalfW = mix(0.56, 0.14, clamp(treeH, 0.0, 1.0)) * treeSpanY / max(0.35, uAspect) + 0.05;
    float dx = abs(uv.x - uTreeBounds.x);
    float vEnv = smoothstep(-0.14, 0.12, treeH) * (1.0 - smoothstep(0.92, 1.24, treeH));
    float hEnv = 1.0 - smoothstep(coneHalfW * 0.28, coneHalfW * 1.42, dx);
    float duckScale = 1.0 - 0.70 * vEnv * hEnv * uTreeBounds.w;
    float mist = fbm(vec2(wide.x * 2.6 + 2.0, uv.y * 3.0 - drift * 0.22));
    vec3 themeMist = mix(uAuroraMiddle, uAuroraLower, 0.45) * 0.16 * horizon * mist;
    col += (aurora * sideLight * 1.24 * portraitBoost + themeMist) * duckScale * skyglow;

    float farRidge = 0.145 + 0.164 * terrain(wide.x + 0.9, 2.9) +
      0.047 * smoothstep(0.1, 0.9, abs(wide.x));
    float nearRidge = 0.080 + 0.18 * terrain(wide.x + 1.7, 12.5) +
      0.09 * smoothstep(0.18, 0.83, abs(wide.x));
    float floorRidge = 0.054 + 0.13 * terrain(wide.x - 0.4, 20.9);
    float aa = 1.1 / uSize.y;
    float far = 1.0 - smoothstep(farRidge - aa, farRidge + aa, uv.y);
    float near = 1.0 - smoothstep(nearRidge - aa, nearRidge + aa, uv.y);
    float floorLayer = 1.0 - smoothstep(floorRidge - aa, floorRidge + aa, uv.y);
    col = mix(col, vec3(0.0048, 0.0116, 0.0220) * (0.54 + 0.46 * horizon), far * skyglow);
    col = mix(col, vec3(0.0020, 0.0046, 0.0090), near * skyglow);
    col = mix(col, vec3(0.0009, 0.0021, 0.0042), floorLayer * skyglow);
    float vignette = 1.0 - 0.33 * smoothstep(0.13, 0.62, length((uv - 0.5) * vec2(1.0, 0.87)));
    gl_FragColor = vec4(col * vignette, 1.0);
  }
`;

export function createAuroraBackground(theme = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const uniforms = {
    uTime: { value: 0 },
    uIntro: { value: 0 },
    uGate: { value: 0 },
    uAspect: { value: 1 },
    uSize: { value: new THREE.Vector2(1, 1) },
    uAuroraLower: { value: new THREE.Vector3(...(theme.auroraLower ?? [0.008, 0.238, 0.123])) },
    uAuroraMiddle: { value: new THREE.Vector3(...(theme.auroraMiddle ?? [0.013, 0.119, 0.162])) },
    uAuroraUpper: { value: new THREE.Vector3(...(theme.auroraUpper ?? [0.106, 0.055, 0.224])) },
    uTreeBounds: { value: new THREE.Vector4(0.5, 0.18, 0.78, 0) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false,
  });
  const geometry = new THREE.PlaneGeometry(2, 2);
  const plane = new THREE.Mesh(geometry, material);
  plane.frustumCulled = false;
  scene.add(plane);

  return {
    scene,
    camera,
    resize(width, height, dpr) {
      uniforms.uAspect.value = width / height;
      uniforms.uSize.value.set(width * dpr, height * dpr);
    },
    update(time, intro, gate = 0, treeBounds = null) {
      uniforms.uTime.value = time;
      uniforms.uIntro.value = intro;
      uniforms.uGate.value = gate;
      if (treeBounds) {
        uniforms.uTreeBounds.value.set(treeBounds.x, treeBounds.baseY, treeBounds.topY, treeBounds.duck);
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
