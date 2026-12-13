import * as THREE from 'three';
import { cue, PEAK_INTRO } from '../introTimeline.js';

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
  uniform float uYaw;
  uniform float uPanorama;
  uniform float uRidgeBlend;
  uniform float uSnowBlend;
  uniform float uFoot;
  uniform vec3 uIce;
  uniform vec3 uValley;
  uniform vec2 uSize;
  uniform vec3 uAuroraLower;
  uniform vec3 uAuroraMiddle;
  uniform vec3 uAuroraUpper;
  #ifdef RIDGE_MIST
    uniform vec3 uRidgeMist;
  #endif
  uniform vec4 uUserMeteors[6];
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
    vec2 p = vec2(uv.x + uYaw * 0.042, uv.y) * vec2(uAspect, 1.0) * scale;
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

  vec3 userMeteors(vec2 uv, float time) {
    vec3 acc = vec3(0.0);
    float skyMask = smoothstep(0.10, 0.24, uv.y);
    for (int i = 0; i < 6; i++) {
      vec4 m = uUserMeteors[i];
      float elapsed = time - m.z;
      if (m.z < -1.0 || elapsed < 0.0 || elapsed > 1.425) continue;
      float progress = elapsed / 1.425;
      float side = m.w >= 0.0 ? 1.0 : -1.0;
      float slopeVar = fract(abs(m.w) * 13.7);
      vec2 dir = normalize(vec2(side * mix(0.78, 0.94, slopeVar), -mix(0.36, 0.56, slopeVar)));
      float travel = 0.38;
      vec2 origin = m.xy;
      vec2 head = origin + dir * (progress * travel);
      vec2 tail = origin + dir * max(0.0, (progress - 0.58) * travel);

      vec2 p = vec2((uv.x - head.x) * uAspect, uv.y - head.y);
      vec2 seg = vec2((tail.x - head.x) * uAspect, tail.y - head.y);
      float segLen = max(0.0001, length(seg));
      float t = clamp(dot(p, seg) / (segLen * segLen), 0.0, 1.0);
      float dist = length(p - seg * t);

      float thickness = mix(0.0034, 0.0007, t);
      float line = exp(-dist * dist / (thickness * thickness));
      float haloLine = exp(-dist * dist / ((thickness * 2.8) * (thickness * 2.8))) * 0.38;
      float headGlow = exp(-dot(p, p) / 0.000055) * 1.65 + exp(-dot(p, p) / 0.00024) * 0.45;
      float fade = smoothstep(0.0, 0.14, progress) * (1.0 - smoothstep(0.68, 1.0, progress)) * pow(1.0 - t, 1.25);

      vec2 tapDelta = vec2((uv.x - origin.x) * uAspect, uv.y - origin.y);
      float tapSpark = exp(-dot(tapDelta, tapDelta) / 0.00012) * exp(-elapsed * 7.0) * 1.15;
      vec3 meteorColor = mix(vec3(0.86, 0.94, 1.0), vec3(1.0, 0.93, 0.78), 0.35);
      acc += meteorColor * ((line * 1.45 + haloLine + headGlow) * fade + tapSpark) * skyMask;
    }
    return acc;
  }

  vec3 curtain(vec2 uv, float drift, float offset, float height, float slope) {
    float x = uv.x;
    float sx = x + uYaw * 0.085;
    float ripple = fbm(vec2(sx * 3.8 + offset, drift));
    float arch = 0.042 * (1.0 - smoothstep(0.0, 0.46, abs(x - 0.50)));
    float foot = height + arch + slope * (x - 0.5) +
      0.075 * sin(sx * 7.6 + offset + drift) + 0.036 * sin(sx * 14.8 - drift * 1.15 + offset) +
      0.10 * (ripple - 0.5);
    float y = uv.y - foot;
    float shear = sx - y * (0.21 + 0.32 * sin(sx * 4.8 + offset));
    float silk = fbm(vec2(shear * 29.0 + offset, y * 2.5 - drift * 0.8));
    float threads = noise(vec2(shear * 148.0 + offset - drift * 0.55, y * 2.8));
    float shimmer = 0.46 + 0.72 * silk + 0.20 * threads;
    float veil = exp(-max(y, 0.0) * (8.2 + (1.0 - silk) * 6.0)) * smoothstep(-0.06, 0.055, y);
    float hem = exp(-abs(y - 0.018) * 28.0) * 0.15;
    float fold = 0.38 + 0.62 * fbm(vec2(sx * 4.6 + offset, 9.4 + drift * 0.9));
    vec3 lower = uAuroraLower;
    vec3 middle = uAuroraMiddle;
    vec3 upper = uAuroraUpper;
    vec3 tint = mix(lower, middle, smoothstep(0.0, 0.16, y));
    tint = mix(tint, upper, smoothstep(0.08, 0.31, y) * (0.40 + 0.60 * ripple));
    return tint * (veil + hem) * shimmer * fold;
  }

  float terrain(float x, float seed) {
    float rough = abs(2.0 * noise(vec2(x * 4.7, seed)) - 1.0);
    return 0.59 * noise(vec2(x * 2.4, seed + 1.8)) + 0.28 * (1.0 - rough) +
      0.10 * noise(vec2(x * 21.0, seed + 2.8)) + 0.03 * noise(vec2(x * 61.0, seed));
  }

  float horizonRidge(float x) {
    return 0.145 + 0.164 * terrain(x + uYaw * 0.14 + 0.9, 2.9) +
      0.047 * smoothstep(0.1, 0.9, abs(x));
  }

  float peak(float x, float range) {
    return max(0.0, 1.0 - abs(fract(x / 1.22 + 0.5) - 0.5) * 1.22 / range);
  }

  vec3 mountains(vec3 col, vec2 uv, float wideX, float horizon, float mist, float skyglow) {
    // The upper sky is always above the peaks, mist and sunset glow.
    if (uv.y > 0.80) return col;
    float x = uv.x - 0.5;
    // Reveal additional terrain across wide windows instead of stretching the peaks.
    float span = mix(1.0, clamp(uAspect, 1.0, 2.5), uPanorama);
    float landscapeX = x * span;
    float wings = smoothstep(0.06, 0.53, abs(landscapeX));
    float farX = landscapeX * 1.10 + uYaw * 0.19;
    float nearX = landscapeX * 1.38 + uYaw * 0.33;
    float lowX = landscapeX * 1.45 + uYaw * 0.44;

    // The slope follows the projected root without the distant ridge's height limits.
    // Skip all terrain noise under opaque foreground snow.
    float slopeAlpha = 0.0;
    vec3 slopeColor = vec3(0.0);
    if (uSnowBlend > 0.0 && uv.y < uFoot + 0.023) {
      float slope = uFoot + 0.014 - 0.115 * landscapeX * landscapeX + 0.010 * landscapeX
        + 0.009 * (noise(vec2(lowX * 4.8, 11.0)) - 0.5);
      float depth = slope - uv.y;
      slopeAlpha = smoothstep(-0.003, 0.002, depth) * uSnowBlend;
      if (slopeAlpha > 0.0) {
        float fade = smoothstep(0.18, 0.285, uv.y + 0.155 * uPanorama);
        float driftLight = exp(-max(0.0, depth) * 22.0) * mix(0.22, 1.0, fade);
        float frost = noise(vec2(lowX * 12.0, uv.y * 77.0)) - 0.5;
        float dust = noise(vec2(lowX, depth) * vec2(280.0, 485.0));
        float shine = (0.21 + frost * 0.10 + dust * 0.026 + 0.17 * exp(-depth * depth * 2900.0)) * driftLight;
        slopeColor = uIce * shine * (0.96 - 0.50 * wings) + uValley * 0.055;
        slopeColor += uIce * (0.20 * smoothstep(0.88, 1.0, dust)) * driftLight;
        if (slopeAlpha == 1.0) return slopeColor;
      }
    }

    // The desktop camera places the roots near 14% of the frame instead of 31%.
    float delta = clamp(uFoot, mix(0.295, 0.138, uPanorama), mix(0.41, 0.31, uPanorama)) - 0.31;
    // After the reveal only sunset still needs the original horizon.
    float farRidge = 0.0;
    float nearRidge = 0.0;
    float floorRidge = 0.0;
    #ifdef TWILIGHT
      float originalFar = horizonRidge(wideX);
      farRidge = originalFar;
    #endif
    if (uRidgeBlend < 1.0) {
      #ifndef TWILIGHT
        farRidge = horizonRidge(wideX);
      #endif
      nearRidge = 0.080 + 0.18 * terrain(wideX + uYaw * 0.24 + 1.7, 12.5) +
        0.09 * smoothstep(0.18, 0.83, abs(wideX));
      floorRidge = 0.054 + 0.13 * terrain(wideX + uYaw * 0.34 - 0.4, 20.9);
    }
    if (uRidgeBlend > 0.0) {
      float massif = 0.052 * peak(farX + 0.469, 0.149) + 0.066 * peak(farX - 0.435, 0.126)
        + 0.022 * peak(farX + 0.284, 0.092) + 0.027 * peak(farX - 0.528, 0.081) + 0.022 * peak(farX - 0.29, 0.086);
      massif *= mix(1.0, 0.46 + 1.06 * wings, uPanorama);
      float distantHeight = 0.343 + delta * 0.80 + mix(0.032, 0.067, uPanorama) * wings + massif
        + 0.069 * (terrain(farX + 0.19, 2.9) - 0.46)
        + 0.009 * (noise(vec2(farX * 53.0, 7.2)) - 0.5) + 0.0045 * (noise(vec2(farX * 149.0, 8.0)) - 0.5);
      if (uPanorama > 0.0) {
        // Vary the exposed shoulders without flattening the summits at distant zoom.
        float spurs = noise(vec2(farX * 9.0, 4.1)) - 0.5;
        float crags = noise(vec2(farX * 79.0, 2.1)) - 0.5;
        distantHeight += uPanorama * (0.066 * spurs + 0.015 * crags) * wings;
      }
      float nearHeight = 0.303 + delta * 0.84 + mix(0.041, 0.069, uPanorama) * wings
        + 0.072 * (terrain(nearX + 1.17, 12.5) - 0.48);
      float lowHeight = 0.277 + delta * 0.85 + mix(0.032, 0.051, uPanorama) * wings
        + 0.055 * (terrain(lowX - 0.4, 20.9) - 0.42);
      // Compress the whole range toward the valley as the slope rises toward the greeting.
      float retreat = uPanorama * smoothstep(0.16, 0.31, uFoot);
      distantHeight -= 0.40 * retreat * (distantHeight - 0.315);
      nearHeight -= 0.034 * retreat;
      farRidge = mix(farRidge, distantHeight, uRidgeBlend);
      nearRidge = mix(nearRidge, nearHeight, uRidgeBlend);
      floorRidge = mix(floorRidge, lowHeight, uRidgeBlend);
    }
    // Keep wide-screen haze broad instead of tracing each jagged peak into the sky.
    float hazeLine = mix(farRidge, 0.343 + delta * 0.80 + 0.078 * wings, 0.76 * uPanorama * uRidgeBlend);
    #ifdef RIDGE_MIST
      float height = uv.y - mix(0.24, hazeLine, 0.65);
      float falloff = 1.0 - smoothstep(0.0, 0.13 + 0.15 * mist, height);
      col += uRidgeMist * falloff * falloff * (0.10 + mist * mist) * skyglow;
    #endif
    #ifdef TWILIGHT
      float altitude = uv.y - mix(0.24, originalFar, 0.23) - uRidgeBlend * (0.115 + 0.52 * delta);
      float blush = exp(-abs(altitude) * 9.5);
      float dusk = 1.0 - smoothstep(0.0, 0.34, altitude);
      vec3 sunset = mix(vec3(0.040, 0.012, 0.080), vec3(0.215, 0.052, 0.018), blush);
      col += sunset * dusk * skyglow * (0.48 + 0.52 * mist);
    #endif
    float aa = 1.1 / uSize.y;
    float far = 1.0 - smoothstep(farRidge - aa, farRidge + aa, uv.y);
    float near = 1.0 - smoothstep(nearRidge - aa, nearRidge + aa, uv.y);
    float floorLayer = 1.0 - smoothstep(floorRidge - aa, floorRidge + aa, uv.y);
    vec3 distant = vec3(0.0048, 0.0116, 0.0220) * (0.54 + 0.46 * horizon);
    vec3 middle = vec3(0.0020, 0.0046, 0.0090);
    vec3 low = vec3(0.0009, 0.0021, 0.0042);
    if (uSnowBlend > 0.0 && uv.y < 0.62) {
      distant = mix(distant, uValley * (0.42 + 0.32 * mist), uSnowBlend);
      middle = mix(middle, uValley * vec3(0.29, 0.31, 0.35), uSnowBlend);
      low = mix(low, uValley * (0.09 + 0.095 * wings), uSnowBlend);
      if (uv.y < farRidge + aa && uv.y > floorRidge - aa) {
        float d = max(0.0, farRidge - uv.y);
        // Slightly wind-scoured snow, broken by the rock beneath.
        vec2 crag = vec2(farX, uv.y);
        float facets = noise(vec2(farX * 19.0, uv.y * 22.0));
        float facing = 2.0 * facets - 1.0;
        vec2 rock = vec2(farX * 76.0 + (uv.y - 0.37) * 62.0 * facing, uv.y * 40.0);
        float bend = noise(crag * vec2(62.0, 108.0)) - 0.5;
        float folds = fbm(rock + 1.65 * bend);
        float broken = noise(crag * vec2(272.0, 411.0) + 2.0 * bend);
        float mask = smoothstep(0.53, 0.86, folds + 0.37 * broken - d * 7.1);
        float cap = (1.0 - smoothstep(0.0, 0.050, d)) * (0.095 + 0.94 * mask);
        float rockLight = 0.4 + 0.6 * smoothstep(0.12, 0.63, facets);
        distant += uIce * cap * rockLight * uSnowBlend * (0.23 + 1.05 * wings);
        float fog = (1.0 - smoothstep(0.0, 0.035, abs(uv.y - nearRidge))) * (0.30 + 0.50 * mist);
        distant += 0.105 * uIce * fog * uSnowBlend;
        middle += uIce * uSnowBlend * 0.048 * (1.0 - smoothstep(0.0, 0.026, nearRidge - uv.y)) * (0.7 + folds);
      }
    }
    float air = (1.0 - smoothstep(0.0, 0.10, abs(uv.y - hazeLine))) * (0.5 + mist);
    col += uSnowBlend * uIce * 0.097 * air;
    float light = max(skyglow, uSnowBlend * 0.90);
    col = mix(col, distant, far * light);
    col = mix(col, middle, near * light);
    col = mix(col, low, floorLayer * light);
    return mix(col, slopeColor, slopeAlpha);
  }

  void main() {
    vec2 uv = vUv;
    vec2 wide = vec2((uv.x - 0.5) * min(uAspect, 2.2), uv.y);
    float distanceToHorizon = (uv.y - 0.26) * 3.7;
    float horizon = exp(-(distanceToHorizon * distanceToHorizon));
    vec3 col = vec3(0.00060, 0.00122, 0.00304) + vec3(0.0025, 0.0060, 0.014) * horizon * 0.66;
    float night = max(smoothstep(0.0, 1.05, uIntro), uGate * 0.86);
    float auroraPre = smoothstep(${cue.aurora.toFixed(2)}, ${(cue.aurora + 2.2).toFixed(2)}, uIntro) * 0.56;
    float auroraClimax = smoothstep(13.70, ${PEAK_INTRO.toFixed(2)}, uIntro) * 0.44;
    float skyglow = max(auroraPre + auroraClimax, mix(0.14, 0.28, uGate));
    float starFade = smoothstep(0.14, 0.46, uv.y);
    col += (stars(uv, 63.0, 0.80, 12.5) * 0.21 +
            stars(uv, 31.0, 0.87, 43.2) * 0.29 +
            stars(uv, 103.0, 0.77, 23.1) * 0.065) * starFade * (0.13 + 0.87 * night);
    col += meteor(uv, uTime) * max(skyglow, uGate * 0.42);
    col += userMeteors(uv, uTime);

    float drift = uTime * 0.068;
    vec3 aurora = curtain(uv, drift, 1.7, 0.58, -0.09) * 0.42;
    aurora += curtain(uv, -drift * 0.67, 6.6, 0.68, -0.11) *
      vec3(0.72, 0.97, 1.29) * 0.30;
    aurora += curtain(uv, drift * 0.83, 12.1, 0.54, 0.10) *
      vec3(0.72, 0.85, 1.40) * 0.18;
    float portrait = 1.0 - smoothstep(0.55, 1.05, uAspect);
    float portraitBoost = mix(1.0, 1.08, portrait);
    float skyBalance = 0.78 + 0.22 * smoothstep(0.08, 0.48, abs(uv.x - 0.50));
    float mist = fbm(vec2((wide.x + uYaw * 0.11) * 2.6 + 2.0, uv.y * 3.0 - drift * 0.22));
    vec3 themeMist = mix(uAuroraMiddle, uAuroraLower, 0.45) * 0.14 * horizon * mist;
    col += (aurora * skyBalance * 1.06 * portraitBoost + themeMist) * skyglow;

    col = mountains(col, uv, wide.x, horizon, mist, skyglow);
    float vignette = 1.0 - 0.33 * smoothstep(0.13, 0.62, length((uv - 0.5) * vec2(1.0, 0.87)));
    gl_FragColor = vec4(col * vignette, 1.0);
  }
`;

export function createAuroraBackground(theme = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const meteorSlots = Array.from({ length: 6 }, () => new THREE.Vector4(0.5, 0.7, -10, 1));
  let nextMeteorSlot = 0;
  let mountainStrength = 1;

  const uniforms = {
    uPanorama: { value: 0 },
    uRidgeBlend: { value: 0 },
    uSnowBlend: { value: 0 },
    uFoot: { value: 0.31 },
    uIce: { value: new THREE.Vector3(...(theme.ridgeIce ?? [0.090, 0.159, 0.232])) },
    uValley: { value: new THREE.Vector3(...(theme.ridgeValley ?? [0.009, 0.022, 0.049])) },
    uTime: { value: 0 },
    uIntro: { value: 0 },
    uGate: { value: 0 },
    uAspect: { value: 1 },
    uYaw: { value: 0 },
    uSize: { value: new THREE.Vector2(1, 1) },
    uAuroraLower: { value: new THREE.Vector3(...(theme.auroraLower ?? [0.008, 0.238, 0.123])) },
    uAuroraMiddle: { value: new THREE.Vector3(...(theme.auroraMiddle ?? [0.013, 0.119, 0.162])) },
    uAuroraUpper: { value: new THREE.Vector3(...(theme.auroraUpper ?? [0.106, 0.055, 0.224])) },
    uUserMeteors: { value: meteorSlots },
  };
  const defines = {};
  if (theme.twilight) defines.TWILIGHT = 1;
  if (theme.ridgeMist) {
    defines.RIDGE_MIST = 1;
    uniforms.uRidgeMist = { value: new THREE.Vector3(...theme.ridgeMist) };
  }
  const material = new THREE.ShaderMaterial({
    defines,
    uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false,
  });
  const geometry = new THREE.PlaneGeometry(2, 2);
  const plane = new THREE.Mesh(geometry, material);
  plane.frustumCulled = false;
  scene.add(plane);

  return {
    scene,
    camera,
    resize(width, height, dpr, coarse = false) {
      const aspect = width / height;
      const phone = coarse && Math.min(width, height) <= 540;
      mountainStrength = phone ? 1 - THREE.MathUtils.smoothstep(aspect, 0.73, 1) : 1;
      uniforms.uPanorama.value = phone ? 0 : THREE.MathUtils.smoothstep(aspect, 0.73, 1.05);
      uniforms.uAspect.value = aspect;
      uniforms.uSize.value.set(width * dpr, height * dpr);
    },
    spawnMeteor(uvX, uvY, time) {
      const slot = meteorSlots[nextMeteorSlot];
      nextMeteorSlot = (nextMeteorSlot + 1) % meteorSlots.length;
      const sign = uvX > 0.5 ? -1 : 1;
      const jitter = ((nextMeteorSlot * 0.37 + uvY * 1.13) % 0.85) + 0.1;
      slot.set(
        THREE.MathUtils.clamp(uvX, 0.04, 0.96),
        THREE.MathUtils.clamp(uvY, 0.18, 0.95),
        time,
        sign * jitter,
      );
    },
    update(time, intro, gate = 0, yaw = 0, foot = 0.31) {
      const ridges = mountainStrength * THREE.MathUtils.smoothstep(intro, 2.15, 5.25);
      uniforms.uRidgeBlend.value = ridges;
      uniforms.uSnowBlend.value = ridges * THREE.MathUtils.smoothstep(intro, 4.3, 13.7);
      uniforms.uFoot.value = THREE.MathUtils.clamp(foot, -0.25, 0.54);
      uniforms.uTime.value = time;
      uniforms.uIntro.value = intro;
      uniforms.uGate.value = gate;
      uniforms.uYaw.value = yaw;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
