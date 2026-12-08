import * as THREE from 'three';
import { BURST_DURATION, burstFrame, cue, STAR_READY } from '../introTimeline.js';
import { createTreeData, particleKind, STAR_Y } from './treeData.js';

const vertexShader = /* glsl */ `
  attribute vec3 aColor;
  attribute vec4 aDetail;
  uniform float uIntro;
  uniform float uTime;
  uniform float uGate;
  uniform float uLaunchWave;
  uniform float uDpr;
  uniform float uBurstTime;
  uniform float uPulse;
  uniform float uStarYaw;
  uniform float uTrail;
  uniform float uViewportAspect;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vMorph;
  varying float vShape;
  varying float vStarGlint;
  varying vec2 vDirection;

  const float TAU = 6.2831853;
  const float STAR_Y = ${STAR_Y};
  const float CROWN_BASE = -2.65;
  const float CROWN_HEIGHT = 5.4;

  mat2 rotate2(float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return mat2(c, s, -s, c);
  }

  float reveal(float start, float spread, float order, float duration) {
    float at = start + spread * clamp(order, 0.0, 1.0);
    return smoothstep(at, at + duration, uIntro);
  }

  vec3 helixPosition(float p, float strandOffset, float spreadSeed) {
    float y = mix(-3.18, STAR_Y, p);
    float r = mix(2.78, 0.08, pow(p, 0.90));
    float angle = p * TAU * 3.2 + strandOffset - 0.65;
    float h1 = fract(sin(spreadSeed * 127.1 + 19.3) * 43758.5453);
    float h2 = fract(sin(spreadSeed * 269.5 + 47.1) * 43758.5453);
    float radialSpread = (h1 - 0.5) * mix(0.50, 0.13, p);
    float verticalSpread = (h2 - 0.5) * mix(0.32, 0.09, p);
    float px = cos(angle) * (r + radialSpread);
    float pz = sin(angle) * (r + radialSpread);
    return vec3(px, y + verticalSpread, pz);
  }

  float cascadeArrival(float p) {
    return 3.58 + 1.02 * (1.0 - clamp(p, 0.0, 1.0));
  }

  vec3 gateDiscPosition(float seed, float order, float kind) {
    float band = floor(clamp(order, 0.0, 0.999) * 8.0) / 8.0;
    float radialJitter = (fract(seed * 37.17) - 0.5) * 0.34;
    float radius = (mix(1.28, 6.25, band) + radialJitter) * mix(0.36, 1.0, uGate);
    float speed = 0.12 + 0.11 * (1.0 - band);
    float spiralTwist = band * 2.8;
    float angle = seed * TAU * 3.0 + band * 7.5 + spiralTwist - uTime * speed + (kind > 0.5 ? 1.2 : 0.0);
    float wave = 0.09 * sin(angle * 3.0 + band * 12.0 + uTime * 0.72);
    float bowl = mix(-2.25, -1.68, uGate) + 0.42 * pow(1.0 - band, 1.8);
    return vec3(cos(angle) * radius, bowl + wave + (fract(seed * 91.3) - 0.5) * 0.14, sin(angle) * radius);
  }

  vec3 burstPosition(vec3 point, float elapsed, float seed) {
    float t = max(0.0, elapsed);
    float release = 1.0 - exp(-5.4 * t);
    float settle = 1.0 - smoothstep(2.05 + seed * 0.34, ${BURST_DURATION.toFixed(2)} - (1.0 - seed) * 0.31, t);
    float force = release * settle;
    vec2 radial = point.xz;
    float originalRadius = length(radial);
    float direction = originalRadius > 0.09 ? atan(radial.y, radial.x) : seed * TAU;
    direction += force * (2.0 * seed - 1.0) +
      (5.1 * (1.0 - exp(-0.95 * t)) + 1.1 * t) * settle +
      force * (0.65 * point.y + 1.15 * sin(t * 1.22 + seed * TAU));
    float radius = originalRadius + force * (0.55 + 4.35 * pow(seed, 1.5) + 0.42 * abs(point.y));
    vec2 spread = vec2(cos(direction), sin(direction)) * radius;
    float lift = (1.1 * sin(seed * 29.0 + t * 1.55) + 0.55 * sin(direction * 0.84)) * force;
    return vec3(spread.x, point.y * (1.0 + force * (seed * 0.42 - 0.18)) + lift, spread.y);
  }

  void main() {
    float kind = aDetail.x;
    float order = aDetail.z;
    float seed = aDetail.w;
    float flicker = 0.83 + 0.17 * sin(uTime * (1.2 + 2.1 * seed) + seed * 61.0);
    float intensity = 0.0;
    float size = aDetail.y;
    vec3 point = position;
    vec3 tint = aColor;
    vMorph = 0.0;
    vShape = seed;
    vStarGlint = 0.0;
    vDirection = vec2(1.0, 0.0);

    if (kind < 0.5) {
      float p = clamp(order, 0.0, 1.0);
      float hit = cascadeArrival(p);
      float tree = smoothstep(hit, hit + 0.58, uIntro);
      float cascadeFlash = exp(-pow((uIntro - hit - 0.14) / 0.16, 2.0)) * smoothstep(3.45, 3.65, uIntro);
      float helixWeight = 0.0;
      float comet = 0.0;
      if (tree < 0.9999) {
        float leadP = clamp((uIntro - 1.25) / 2.30, 0.0, 1.0);
        float spiral = tree * (1.0 - tree);
        if (seed <= 0.34) {
          float distBehind = leadP - p;
          float headMask = smoothstep(-0.025, 0.008, distBehind);
          comet = exp(-distBehind * distBehind * 240.0) * step(-0.025, distBehind) * (1.0 - smoothstep(3.52, 3.82, uIntro));
          float tail = exp(-max(0.0, distBehind) * 1.45) * headMask;
          float spark = step(0.84, fract(seed * 41.3));
          float helixDissolve = 1.0 - smoothstep(hit - 0.04, hit + 0.28, uIntro);
          helixWeight = tail * smoothstep(1.15, 1.45, uIntro) * (0.96 + 0.54 * spark) * helixDissolve;
          vec3 helixPt = helixPosition(p, 0.0, seed);
          point.xz = rotate2(spiral * (2.2 + seed * 0.8)) * point.xz;
          point = mix(helixPt, point, tree);
          tint = mix(tint * vec3(1.06, 1.0, 1.12) + vec3(0.36, 0.30, 0.28) * comet, tint, tree);
        } else {
          vec3 bloomOrigin = vec3(point.x * 0.58, point.y + 0.22, point.z * 0.58);
          point.xz = rotate2(spiral * (1.5 + seed * 0.6)) * point.xz;
          point = mix(bloomOrigin, point, tree);
        }
      }
      tint += vec3(0.24, 0.22, 0.26) * cascadeFlash * tree;
      intensity = (helixWeight + (0.80 + 0.38 * cascadeFlash) * tree) * flicker + comet * 1.15;
      size *= 1.0 + comet * 1.30 + 0.18 * helixWeight + 0.24 * cascadeFlash * tree;
      vStarGlint = max(vStarGlint, max(comet * 0.90, cascadeFlash * tree * 0.45));
      if (uGate > 0.001) {
        vec3 discPos = gateDiscPosition(seed, order, kind);
        float spinOut = (1.0 - uGate) * uGate * 2.4;
        discPos.xz = rotate2(spinOut * (0.8 + seed)) * discPos.xz;
        float armAngle = atan(discPos.z, discPos.x);
        float armWave = 0.62 + 0.38 * sin(armAngle * 3.0 - order * 8.0 + uTime * 0.55);
        float pulseRing = 0.80 + 0.20 * sin(uTime * 1.9 - order * 7.0);
        float discFade = step(seed, 0.60) * (0.28 + 0.58 * pow(fract(seed * 19.7), 2.0)) * armWave * pulseRing;
        point = mix(point, discPos, uGate);
        intensity = mix(intensity, discFade * flicker * (0.85 + 0.15 * sin(uTime * 1.4 + order * 18.0)), uGate);
        size = mix(size, mix(0.85, 2.05, fract(seed * 53.1)), uGate);
      }
    } else if (kind < 1.5) {
      if (uIntro < 4.95) {
        float p = clamp(order, 0.0, 1.0);
        float hit = cascadeArrival(p);
        float leadP = clamp((uIntro - 1.25) / 2.30, 0.0, 1.0);
        float distBehind = leadP - p;
        float headMask = smoothstep(-0.025, 0.008, distBehind);
        float ascComet = exp(-distBehind * distBehind * 240.0) * step(-0.025, distBehind) * (1.0 - smoothstep(3.52, 3.82, uIntro));
        float tail = exp(-max(0.0, distBehind) * 1.45) * headMask;
        float helixDissolve = 1.0 - smoothstep(hit - 0.04, hit + 0.28, uIntro);
        float dissolveAmt = 1.0 - helixDissolve;
        float sparkBurst = helixDissolve * dissolveAmt * 4.0;
        vec3 ascPt = helixPosition(p, 3.1415926, seed + 0.37);
        float scatterAngle = atan(ascPt.z, ascPt.x) + dissolveAmt * (1.2 + seed * 0.8);
        float scatterR = length(ascPt.xz) + dissolveAmt * (0.26 + 0.34 * fract(seed * 19.3));
        ascPt.x = cos(scatterAngle) * scatterR;
        ascPt.z = sin(scatterAngle) * scatterR;
        ascPt.y -= dissolveAmt * (0.14 + 0.20 * fract(seed * 31.7));
        point = ascPt;
        float ascPresence = smoothstep(1.15, 1.45, uIntro) * helixDissolve;
        intensity = (tail * (1.02 + 0.62 * sparkBurst) * flicker + ascComet * 1.18) * ascPresence;
        size *= 1.0 + ascComet * 1.30 + 0.26 * sparkBurst;
        tint += vec3(0.40, 0.36, 0.24) * max(ascComet, sparkBurst * 0.55);
        vStarGlint = max(vStarGlint, max(ascComet * 0.90, sparkBurst * 0.52) * ascPresence);
      } else {
        float ribbonReveal = reveal(${cue.gold.toFixed(2)}, 1.12, order, 0.34);
        float ribbonFlow = 0.76 + 0.44 * pow(0.5 + 0.5 * sin(order * 24.0 - uTime * 2.1), 2.4);
        float headOrder = (uIntro - ${cue.gold.toFixed(2)}) / 1.24;
        float comet = exp(-pow(order - headOrder, 2.0) * 360.0) *
          smoothstep(${(cue.gold - 0.05).toFixed(2)}, ${(cue.gold + 0.18).toFixed(2)}, uIntro) *
          (1.0 - smoothstep(${(cue.gold + 1.22).toFixed(2)}, ${(cue.gold + 1.65).toFixed(2)}, uIntro));
        intensity = ribbonReveal * (0.66 + 0.16 * flicker) * 1.32 * ribbonFlow + comet * 1.35;
        size *= (1.0 + 0.16 * (ribbonFlow - 0.76)) * (1.0 + comet * 1.05);
        tint += vec3(0.42, 0.38, 0.26) * comet;
        vStarGlint = max(vStarGlint, comet * 0.85);
        point.xz *= 1.0 + 0.007 * sin(uTime * 1.2 + order * 37.0);
      }

      if (uGate > 0.001) {
        vec3 discPos = gateDiscPosition(seed, order, kind);
        float spinOut = (1.0 - uGate) * uGate * 2.4;
        discPos.xz = rotate2(spinOut * (0.8 + seed)) * discPos.xz;
        point = mix(point, discPos, uGate);
        intensity = mix(intensity, 0.78 * flicker, uGate);
        size = mix(size, mix(1.05, 2.25, fract(seed * 41.9)), uGate);
      }
    } else if (kind < 2.5) {
      float pulse = 0.52 + 0.48 * pow(0.5 + 0.5 * sin(uTime * 2.2 + 22.0 * order), 2.0);
      float bulbReveal = reveal(${cue.blue.toFixed(2)}, 0.52, order, 0.35);
      float pop = bulbReveal * (1.0 - bulbReveal) * 4.0;
      intensity = bulbReveal * pulse * 1.12 * (1.0 + 0.65 * pop);
      size *= 1.0 + 0.45 * pop;
      if (size > 3.55) {
        vStarGlint = 0.62 + 0.44 * pulse + 0.65 * pop;
      } else {
        vStarGlint = max(vStarGlint, 0.55 * pop);
      }
    } else if (kind < 3.5) {
      float ornReveal = reveal(${cue.ruby.toFixed(2)}, 0.54, order, 0.40);
      float pop = ornReveal * (1.0 - ornReveal) * 4.0;
      intensity = ornReveal * (0.64 + 0.18 * flicker) * 1.15 * (1.0 + 0.55 * pop);
      size *= 1.0 + 0.35 * pop;
      if (size > 2.22) {
        vStarGlint = max(vStarGlint, 0.30 + 0.25 * flicker);
      }
    } else if (kind < 4.5) {
      intensity = reveal(${cue.copper.toFixed(2)}, 0.48, order, 0.38) * 0.78 * flicker;
    } else if (kind < 5.5) {
      float star = reveal(${cue.star.toFixed(2)} + 0.15, 0.60, order, 0.55);
      float starPop = star * (1.0 - star) * 4.0;
      point.xz = rotate2(-uStarYaw) * point.xz;
      point.y = STAR_Y + (point.y - STAR_Y) * (0.58 + star * 0.42);
      intensity = star * (0.52 + 0.18 * flicker) * (1.0 + 0.55 * starPop);
      size *= 1.0 + 0.32 * starPop;
      if (uGate > 0.001) {
        vec3 seedStar = vec3(point.x * 0.44, -0.35 + (point.y - STAR_Y) * 0.44 + 0.06 * sin(uTime * 1.6), point.z * 0.44);
        point = mix(point, seedStar, uGate);
        intensity = mix(intensity, (0.56 + 0.20 * sin(uTime * 2.2 + seed * 12.0)) * flicker, uGate);
        size = mix(size, mix(1.05, 1.95, seed), uGate);
      }
    } else if (kind < 6.5) {
      float introRing = clamp((uIntro - ${cue.star.toFixed(2)} - 0.28 * order) / 1.72, 0.0, 1.0);
      float introRadius = 0.22 + 2.34 * (1.0 - pow(1.0 - introRing, 2.0));
      float introIntensity = smoothstep(0.0, 0.11, introRing) * pow(1.0 - introRing, 1.37) * 0.80 * flicker;
      vec3 introPt = vec3(point.x * introRadius, point.y + STAR_Y - 0.16 + introRing * 0.24, point.z * introRadius);

      float summitRing = clamp((uIntro - 3.55 - 0.16 * order) / 1.20, 0.0, 1.0);
      float summitRadius = 0.18 + 3.10 * (1.0 - pow(1.0 - summitRing, 2.2));
      float summitIntensity = smoothstep(0.0, 0.09, summitRing) * pow(1.0 - summitRing, 1.45) * 0.95 * flicker;
      vec3 summitPt = vec3(point.x * summitRadius, point.y + STAR_Y - 0.08 - summitRing * 0.32, point.z * summitRadius);

      float waveLag = order > 0.5 ? 0.22 : 0.0;
      float launchRing = uLaunchWave >= 0.0 ? clamp((uLaunchWave - waveLag - 0.10 * fract(order * 2.0)) / 1.25, 0.0, 1.0) : 0.0;
      float launchRadius = 0.25 + (order > 0.5 ? 4.4 : 6.4) * (1.0 - pow(1.0 - launchRing, 2.4));
      float launchIntensity = uLaunchWave >= 0.0
        ? smoothstep(0.0, 0.08, launchRing) * pow(1.0 - launchRing, 1.55) * (order > 0.5 ? 0.72 : 0.96) * flicker
        : 0.0;
      vec3 launchPt = vec3(point.x * launchRadius, point.y - 0.35 + launchRing * 0.48, point.z * launchRadius);

      if (launchIntensity >= summitIntensity && launchIntensity > introIntensity) {
        point = launchPt;
        intensity = launchIntensity;
        size *= 1.15;
      } else if (summitIntensity > introIntensity) {
        point = summitPt;
        intensity = summitIntensity;
        size *= 1.10;
      } else {
        point = introPt;
        intensity = introIntensity;
      }
    } else {
      float groundReveal = max(reveal(${cue.silver.toFixed(2)} + 0.15, 0.80, order, 1.05), smoothstep(1.15, 2.15, uIntro) * 0.48);
      intensity = groundReveal * 0.72 * flicker;
    }

    if (uPulse > -4.0 && kind < 5.5) {
      float distanceToPulse = (point.y - uPulse) * 2.9;
      float band = exp(-(distanceToPulse * distanceToPulse));
      tint += vec3(0.30, 0.37, 0.43) * band;
      size *= 1.0 + 0.21 * band;
    }

    if (uBurstTime >= 0.0 && (kind < 5.5 || kind > 6.5)) {
      float t = uBurstTime;
      float sampledTime = t - uTrail * (0.04 + seed * 0.14);
      vec3 home = point;
      point = burstPosition(home, sampledTime, seed);
      float flares = smoothstep(0.35, 1.12, t) * (1.0 - smoothstep(2.40, 4.52, t));
      vMorph = flares * smoothstep(0.23, 0.90, seed);
      size *= 1.0 + 1.26 * vMorph;
      tint = mix(tint, tint * 0.50 + vec3(0.32, 0.38, 0.60),
        flares * (0.32 + 0.34 * seed));
      intensity *= 1.0 + 0.30 * flares;
      if (uTrail > 0.5) {
        vec4 now = projectionMatrix * modelViewMatrix * vec4(burstPosition(home, t, seed), 1.0);
        vec4 then = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
        vec2 difference = now.xy / max(0.01, now.w) - then.xy / max(0.01, then.w);
        difference.x *= uViewportAspect;
        if (length(difference) > 0.0001) vDirection = normalize(difference);
        size = mix(4.5, 14.0, seed) * (0.55 + flares * 0.83);
        intensity *= 0.28 * smoothstep(0.0, 0.24, t) *
          (1.0 - smoothstep(3.65, 5.1, t)) * step(0.68, seed);
      }
    } else if (uTrail > 0.5) {
      intensity = 0.0;
    }

    vec4 mv = modelViewMatrix * vec4(point, 1.0);
    if (kind < 4.5) {
      vec3 axisMv = (modelViewMatrix * vec4(0.0, point.y, 0.0, 1.0)).xyz;
      float radial = max(0.35, length(point.xz));
      float facing = clamp((mv.z - axisMv.z) / radial, -1.0, 1.0);
      float frontness = smoothstep(-0.85, 0.85, facing);
      float treePhase = (1.0 - uGate) * (uBurstTime >= 0.0 ? smoothstep(2.9, 5.1, uBurstTime) : 1.0);
      float coreActive = smoothstep(3.75, 5.10, uIntro) * treePhase;
      float hCrown = clamp((point.y - CROWN_BASE) / CROWN_HEIGHT, 0.0, 1.0);
      float coreR = (2.85 * pow(max(0.0, 1.0 - hCrown), 0.88) + 0.045) * 0.68;
      float lateral = length(mv.xy - axisMv.xy);
      float behindCore = smoothstep(0.18, -0.35, facing) *
        (1.0 - smoothstep(coreR * 0.52, coreR * 1.10, lateral)) * coreActive;

      float backLight = kind < 0.5 ? 0.28 : kind < 1.5 ? 0.40 : kind < 2.5 ? 0.42 : kind < 3.5 ? 0.36 : 0.58;
      float frontLight = kind < 0.5 ? 1.28 : kind < 1.5 ? 1.42 : kind < 2.5 ? 1.36 : kind < 3.5 ? 1.22 : 1.28;
      float depthShade = mix(1.0, mix(backLight, frontLight, frontness), treePhase);
      float coreOcclusion = mix(1.0, kind < 0.5 ? 0.42 : 0.48, behindCore);
      intensity *= depthShade * coreOcclusion;
      if (kind < 0.5) {
        tint *= mix(vec3(1.0), mix(vec3(0.74, 0.80, 0.96), vec3(1.06, 1.03, 1.02), frontness), treePhase);
      }
    }

    vAlpha = intensity;
    vColor = tint;
    if (vAlpha < 0.001) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 1.0;
      return;
    }
    gl_Position = projectionMatrix * mv;
    float portraitLift = mix(1.0, 1.06, smoothstep(1.0, 0.5, uViewportAspect));
    float perspectiveScale = clamp(13.5 / max(1.0, -mv.z), 0.55, 1.45) * portraitLift;
    float maxPoint = uTrail > 0.5 ? 20.0 * uDpr : 8.8 * uDpr;
    gl_PointSize = min(size * uDpr * perspectiveScale, maxPoint);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTrail;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vMorph;
  varying float vShape;
  varying float vStarGlint;
  varying vec2 vDirection;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    p.y = -p.y;
    float radius = length(p);
    if (radius > 1.0) discard;
    float alpha;
    if (uTrail > 0.5) {
      float along = dot(p, vDirection);
      float across = dot(p, vec2(-vDirection.y, vDirection.x));
      alpha = exp(-abs(across) * 13.0) * smoothstep(-0.91, 0.52, along) *
        (1.0 - smoothstep(0.45, 0.93, along));
    } else {
      float core = exp(-radius * radius * 3.15) * (1.0 - smoothstep(0.56, 1.0, radius));
      float ray = exp(-min(abs(p.x), abs(p.y)) * 13.0) * (1.0 - smoothstep(0.13, 0.99, radius));
      float treeWidth = mix(0.68, 0.06, fract((p.y + 0.86) * 1.75));
      float fir = (1.0 - smoothstep(treeWidth - 0.10, treeWidth + 0.05, abs(p.x))) *
        smoothstep(-0.88, -0.68, p.y) * (1.0 - smoothstep(0.60, 0.84, p.y));
      float crystal = core + ray * 0.42 * vStarGlint;
      alpha = mix(crystal, mix(ray, fir, step(0.88, vShape)) * 0.85 + core * 0.33, vMorph);
    }
    gl_FragColor = vec4(vColor, alpha * vAlpha);
  }
`;

const coreVertexShader = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vHeight;

  void main() {
    vHeight = clamp((position.y + 2.65) / 5.4, 0.0, 1.0);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const coreFragmentShader = /* glsl */ `
  uniform float uCoreOpacity;
  uniform vec3 uCoreShadow;
  uniform vec3 uCoreGlow;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vHeight;

  void main() {
    float ndotv = clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0);
    float silhouette = smoothstep(0.16, 0.86, ndotv);
    float innerHeart = pow(smoothstep(0.22, 0.96, ndotv), 1.8) * (1.0 - 0.36 * vHeight);
    float verticalMask = smoothstep(0.0, 0.14, vHeight) * (1.0 - smoothstep(0.86, 1.0, vHeight));
    float alpha = 0.82 * pow(silhouette, 1.35) * verticalMask * uCoreOpacity;
    if (alpha < 0.002) discard;
    vec3 bodyColor = uCoreShadow + uCoreGlow * innerHeart;
    gl_FragColor = vec4(bodyColor, alpha);
  }
`;

const quadVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const starHaloFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uHaloAlpha;
  uniform vec3 uStarColor;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float halo = exp(-r * r * 8.5) * 0.11 + exp(-r * r * 26.0) * 0.15;
    float breath = 0.80 + 0.20 * sin(uTime * 1.9);
    float flareH = exp(-abs(p.y) * 40.0) * exp(-abs(p.x) * 3.8);
    float flareV = exp(-abs(p.x) * 40.0) * exp(-abs(p.y) * 3.8);
    float crossFlare = (flareH + flareV) * 0.22 * breath;
    float edge = 1.0 - smoothstep(0.42, 1.0, r);
    float strength = (halo + crossFlare) * edge * uHaloAlpha;
    if (strength < 0.002) discard;
    gl_FragColor = vec4(uStarColor * strength, 1.0);
  }
`;

const groundGlowFragmentShader = /* glsl */ `
  uniform float uGroundAlpha;
  uniform vec3 uInnerColor;
  uniform vec3 uOuterColor;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float inner = exp(-r * r * 9.0) * 0.085;
    float outer = exp(-r * r * 3.2) * 0.038;
    float edge = 1.0 - smoothstep(0.45, 1.0, r);
    vec3 col = mix(uOuterColor, uInnerColor, exp(-r * r * 4.5));
    float strength = (inner + outer) * edge * uGroundAlpha;
    if (strength < 0.002) discard;
    gl_FragColor = vec4(col * strength, 1.0);
  }
`;

function createCoreGeometry() {
  const geometry = new THREE.CylinderGeometry(1, 1, 1, 36, 20, true);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const h = THREE.MathUtils.clamp(y + 0.5, 0, 1);
    const radius = (2.85 * (1 - h) ** 0.88 + 0.045) * 0.68;
    pos.setXYZ(i, x * radius, -2.65 + h * 5.4, z * radius);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

export function createTreeSystem(scene, theme) {
  const data = createTreeData(theme);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(data.colors, 3));
  geometry.setAttribute('aDetail', new THREE.BufferAttribute(data.details, 4));

  const uniforms = {
    uIntro: { value: 0 },
    uTime: { value: 0 },
    uGate: { value: 0 },
    uLaunchWave: { value: -1 },
    uDpr: { value: 1 },
    uBurstTime: { value: -1 },
    uPulse: { value: -5 },
    uStarYaw: { value: 0 },
    uViewportAspect: { value: 1 },
  };
  const createMaterial = (trail) => new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uTrail: { value: trail } },
    vertexShader,
    fragmentShader,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const silverRgb = theme?.silver ?? [0.79, 0.96, 1.19];
  const goldRgb = theme?.gold ?? [1.25, 0.79, 0.35];
  const starRgb = theme?.star ?? [1.38, 1.01, 0.52];
  const coreUniforms = {
    uCoreOpacity: { value: 0 },
    uCoreShadow: {
      value: new THREE.Vector3(
        0.003 + silverRgb[0] * 0.005,
        0.004 + silverRgb[1] * 0.005,
        0.007 + silverRgb[2] * 0.005,
      ),
    },
    uCoreGlow: {
      value: new THREE.Vector3(
        (silverRgb[0] * 0.85 + goldRgb[0] * 0.15) * 0.008,
        (silverRgb[1] * 0.85 + goldRgb[1] * 0.15) * 0.008,
        (silverRgb[2] * 0.85 + goldRgb[2] * 0.15) * 0.008,
      ),
    },
  };
  const coreGeometry = createCoreGeometry();
  const coreMaterial = new THREE.ShaderMaterial({
    uniforms: coreUniforms,
    vertexShader: coreVertexShader,
    fragmentShader: coreFragmentShader,
    transparent: true,
    blending: THREE.NormalBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.FrontSide,
  });
  const coreCone = new THREE.Mesh(coreGeometry, coreMaterial);
  coreCone.frustumCulled = false;
  coreCone.renderOrder = 0;

  const haloUniforms = {
    uTime: uniforms.uTime,
    uHaloAlpha: { value: 0 },
    uStarColor: { value: new THREE.Vector3(starRgb[0] * 0.72, starRgb[1] * 0.72, starRgb[2] * 0.72) },
  };
  const starHaloGeometry = new THREE.PlaneGeometry(2.35, 2.35);
  const starHaloMaterial = new THREE.ShaderMaterial({
    uniforms: haloUniforms,
    vertexShader: quadVertexShader,
    fragmentShader: starHaloFragmentShader,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const starHalo = new THREE.Mesh(starHaloGeometry, starHaloMaterial);
  starHalo.position.set(0, STAR_Y, 0);
  starHalo.frustumCulled = false;
  starHalo.renderOrder = 2;

  const companionHaloUniforms = {
    uTime: uniforms.uTime,
    uHaloAlpha: { value: 0 },
    uStarColor: { value: new THREE.Vector3(goldRgb[0] * 0.68, goldRgb[1] * 0.68, goldRgb[2] * 0.68) },
  };
  const companionHaloMaterial = new THREE.ShaderMaterial({
    uniforms: companionHaloUniforms,
    vertexShader: quadVertexShader,
    fragmentShader: starHaloFragmentShader,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const companionHalo = new THREE.Mesh(starHaloGeometry, companionHaloMaterial);
  companionHalo.position.set(0, -0.35, 0);
  companionHalo.frustumCulled = false;
  companionHalo.renderOrder = 2;
  companionHalo.visible = false;

  const groundUniforms = {
    uGroundAlpha: { value: 0 },
    uInnerColor: { value: new THREE.Vector3(goldRgb[0] * 0.38, goldRgb[1] * 0.38, goldRgb[2] * 0.38) },
    uOuterColor: { value: new THREE.Vector3(silverRgb[0] * 0.26, silverRgb[1] * 0.26, silverRgb[2] * 0.26) },
  };
  const groundGeometry = new THREE.PlaneGeometry(6.8, 6.8);
  const groundMaterial = new THREE.ShaderMaterial({
    uniforms: groundUniforms,
    vertexShader: quadVertexShader,
    fragmentShader: groundGlowFragmentShader,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const groundGlow = new THREE.Mesh(groundGeometry, groundMaterial);
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.set(0, -3.46, 0);
  groundGlow.frustumCulled = false;
  groundGlow.renderOrder = 0;

  const material = createMaterial(0);
  const trailMaterial = createMaterial(1);
  const points = new THREE.Points(geometry, material);
  const trails = new THREE.Points(geometry, trailMaterial);
  points.frustumCulled = false;
  trails.frustumCulled = false;
  trails.renderOrder = 1;
  points.renderOrder = 1;
  scene.add(coreCone, groundGlow, trails, points, starHalo, companionHalo);

  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
  const starCollider = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), hitMaterial);
  const canopyCollider = new THREE.Mesh(new THREE.ConeGeometry(2.85, 5.65, 24), hitMaterial);
  starCollider.position.y = STAR_Y;
  canopyCollider.position.y = -0.18;
  [starCollider, canopyCollider].forEach((collider) => {
    collider.visible = false;
    collider.updateMatrixWorld();
    scene.add(collider);
  });

  const anchors = data.anchors.map((anchor) => ({
    ...anchor,
    point: new THREE.Vector3(...anchor.point),
  }));
  let burstStart = -1;
  let pulseStart = -1;
  let launchWaveStart = -1;
  let burst = burstFrame(-1);

  return {
    particleCount: data.count,
    starCollider,
    canopyCollider,
    anchors,
    ready: (intro) => intro >= STAR_READY && burst.state === 'idle',
    decorationVisible(anchor, intro) {
      const start = anchor.kind === particleKind.blue ? cue.blue : cue.ruby;
      return intro > start + 0.55 * anchor.order + 0.18;
    },
    startLaunchWave(time) {
      launchWaveStart = time;
    },
    startBurst(time, intro) {
      if (intro < STAR_READY || burst.state !== 'idle') return false;
      burstStart = time;
      burst = burstFrame(0);
      return true;
    },
    startPulse(time) {
      pulseStart = time;
    },
    resetEffects() {
      burstStart = -1;
      pulseStart = -1;
      launchWaveStart = -1;
      burst = burstFrame(-1);
    },
    get burst() {
      return burst;
    },
    resize(dpr, aspect) {
      uniforms.uDpr.value = dpr;
      uniforms.uViewportAspect.value = aspect;
    },
    update(time, intro, camera, gate = 0) {
      const elapsed = burstStart < 0 ? -1 : time - burstStart;
      burst = burstFrame(elapsed);
      if (burst.state === 'idle') burstStart = -1;
      trails.visible = burst.state !== 'idle';
      uniforms.uBurstTime.value = trails.visible ? elapsed : -1;
      const waveElapsed = launchWaveStart < 0 ? -1 : time - launchWaveStart;
      if (waveElapsed > 1.6) launchWaveStart = -1;
      uniforms.uLaunchWave.value = launchWaveStart < 0 ? -1 : waveElapsed;
      uniforms.uIntro.value = intro;
      uniforms.uTime.value = time;
      uniforms.uGate.value = gate;
      uniforms.uStarYaw.value = Math.atan2(camera.position.x, camera.position.z);
      const introReveal = THREE.MathUtils.smoothstep(intro, cue.silver, cue.silver + 1.85);
      const coreReveal = THREE.MathUtils.smoothstep(intro, cue.silver + 0.30, cue.silver + 1.75);
      const groundPreGlow = THREE.MathUtils.smoothstep(intro, 1.15, 2.15) * 0.55;
      const gateFade = 1 - THREE.MathUtils.smoothstep(gate, 0, 0.65);
      const burstFade = trails.visible
        ? (1 - THREE.MathUtils.smoothstep(elapsed, 0, 0.45) * (1 - THREE.MathUtils.smoothstep(elapsed, 3.1, 5.1)))
        : 1;
      coreUniforms.uCoreOpacity.value = coreReveal * gateFade * burstFade;
      coreCone.visible = coreUniforms.uCoreOpacity.value > 0.002;
      groundUniforms.uGroundAlpha.value = Math.max(introReveal, groundPreGlow) * gateFade * burstFade;
      groundGlow.visible = groundUniforms.uGroundAlpha.value > 0.002;
      const starReveal = THREE.MathUtils.smoothstep(intro, cue.star + 0.25, cue.star + 1.35);
      const pulse = pulseStart < 0 ? -1 : (time - pulseStart) / 1.72;
      const pulseY = pulse >= 0 && pulse < 1 ? -3.9 + pulse * 8.1 : -5;
      uniforms.uPulse.value = pulseY;
      const pulseAtStar = pulseY > -4 ? Math.exp(-(((pulseY - STAR_Y) / 0.85) ** 2)) : 0;
      const launchSurge = waveElapsed >= 0 ? Math.exp(-waveElapsed * 3.2) * 0.45 : 0;
      const gateSeedAlpha = gate * (0.68 + 0.14 * Math.sin(time * 2.0));

      const leadP = THREE.MathUtils.clamp((intro - 1.25) / 2.30, 0, 1);
      const pilotFade = THREE.MathUtils.smoothstep(intro, 0.85, 1.30) * (1 - THREE.MathUtils.smoothstep(intro, 3.60, 4.22));
      const summitFlash = Math.exp(-(((intro - 3.58) / 0.26) ** 2)) * 0.90;
      const pilotAlpha = Math.max(pilotFade * 0.84, summitFlash);
      const helixR = THREE.MathUtils.lerp(2.78, 0.08, leadP ** 0.90);
      const helixAngle = leadP * Math.PI * 2 * 3.2 - 0.65;
      const hx = Math.cos(helixAngle) * helixR;
      const hz = Math.sin(helixAngle) * helixR;
      const hy = THREE.MathUtils.lerp(-3.18, STAR_Y, leadP);
      const seedY = -0.35 + 0.06 * Math.sin(time * 1.6);
      const blend = THREE.MathUtils.smoothstep(intro, 0.85, 1.38);
      const pilotScale = THREE.MathUtils.lerp(0.56, 0.66, leadP) + summitFlash * 0.58;

      haloUniforms.uHaloAlpha.value = Math.min(
        1.35,
        Math.max(starReveal * gateFade, gateSeedAlpha, pilotAlpha) * burstFade * (1 + 0.65 * pulseAtStar) + launchSurge,
      );
      starHalo.visible = haloUniforms.uHaloAlpha.value > 0.002;
      if (starHalo.visible) {
        if (intro < 4.45) {
          starHalo.position.set(
            THREE.MathUtils.lerp(0, hx, blend),
            THREE.MathUtils.lerp(seedY, hy, blend),
            THREE.MathUtils.lerp(0, hz, blend),
          );
        } else {
          starHalo.position.set(0, THREE.MathUtils.lerp(STAR_Y, seedY, gate), 0);
        }
        const targetScale = intro < 4.45 ? pilotScale : 1.0 + 0.32 * pulseAtStar + launchSurge * 0.5;
        starHalo.scale.setScalar(THREE.MathUtils.lerp(targetScale, 0.58, gate));
        starHalo.quaternion.copy(camera.quaternion);
      }

      const companionAlpha = intro < 4.45 ? Math.max(pilotFade * 0.82, summitFlash * 0.72) * (1 - gate * 0.65) : 0;
      companionHaloUniforms.uHaloAlpha.value = companionAlpha;
      companionHalo.visible = companionAlpha > 0.002;
      if (companionHalo.visible) {
        companionHalo.position.set(
          THREE.MathUtils.lerp(0, -hx, blend),
          THREE.MathUtils.lerp(seedY, hy, blend),
          THREE.MathUtils.lerp(0, -hz, blend),
        );
        companionHalo.scale.setScalar(pilotScale * 0.96);
        companionHalo.quaternion.copy(camera.quaternion);
      }
    },
    dispose() {
      scene.remove(coreCone, groundGlow, starHalo, companionHalo, points, trails, starCollider, canopyCollider);
      coreGeometry.dispose();
      coreMaterial.dispose();
      starHaloGeometry.dispose();
      starHaloMaterial.dispose();
      companionHaloMaterial.dispose();
      groundGeometry.dispose();
      groundMaterial.dispose();
      geometry.dispose();
      material.dispose();
      trailMaterial.dispose();
      hitMaterial.dispose();
      starCollider.geometry.dispose();
      canopyCollider.geometry.dispose();
    },
  };
}
