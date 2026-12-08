import * as THREE from 'three';
import { createRandom } from './treeData.js';

const SNOW_COUNT = 1080;
const FAIRY_COUNT = 96;
const TOTAL_COUNT = SNOW_COUNT + FAIRY_COUNT;

const vertexShader = /* glsl */ `
  attribute vec4 aMeta; // x: speed, y: size, z: phase, w: seed (>= 2.0 marks rising fairy dust)
  uniform float uTime;
  uniform float uIntro;
  uniform float uGate;
  uniform float uDpr;
  uniform float uViewportAspect;
  uniform float uMotionScale;
  uniform vec3 uSnowColor;
  uniform vec3 uFairyColor;
  varying float vAlpha;
  varying float vBokeh;
  varying vec3 vColor;

  const float HEIGHT_SPAN = 12.0;
  const float BOTTOM_Y = -5.2;
  const float FAIRY_SPAN = 7.4;
  const float FAIRY_BOTTOM_Y = -3.6;

  void main() {
    float speed = aMeta.x * uMotionScale;
    float baseSize = aMeta.y;
    float phase = aMeta.z;
    float isFairy = step(1.5, aMeta.w);
    float seed = fract(aMeta.w);
    float isBokeh = mix(step(0.83, seed), 0.35, isFairy);

    float swayT = uTime * (0.35 + 0.35 * fract(seed * 17.3)) * uMotionScale + phase;
    float y;
    float x;
    float z;
    float activePresence;
    float edgeFade;
    float twinkle;
    float baseAlpha;

    if (isFairy > 0.5) {
      float rise = mod((position.y - FAIRY_BOTTOM_Y) + uTime * speed, FAIRY_SPAN);
      if (rise < 0.0) rise += FAIRY_SPAN;
      y = FAIRY_BOTTOM_Y + rise;
      float swirl = uTime * (0.12 + 0.10 * seed) * uMotionScale;
      float c = cos(swirl);
      float s = sin(swirl);
      x = position.x * c - position.z * s + sin(swayT) * 0.16;
      z = position.x * s + position.z * c + cos(swayT * 0.8) * 0.16;
      activePresence = smoothstep(3.6, 6.2, uIntro) * (1.0 - uGate);
      edgeFade = smoothstep(FAIRY_BOTTOM_Y, FAIRY_BOTTOM_Y + 1.0, y) *
        (1.0 - smoothstep(FAIRY_BOTTOM_Y + FAIRY_SPAN - 1.2, FAIRY_BOTTOM_Y + FAIRY_SPAN, y));
      twinkle = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(uTime * (1.5 + 1.4 * seed) + phase), 1.6);
      baseAlpha = mix(0.24, 0.54, fract(seed * 29.3));
      vColor = uFairyColor;
    } else {
      float fall = mod((position.y - BOTTOM_Y) - uTime * speed, HEIGHT_SPAN);
      if (fall < 0.0) fall += HEIGHT_SPAN;
      y = BOTTOM_Y + fall;
      x = position.x + sin(swayT) * (0.28 + 0.35 * isBokeh) + cos(swayT * 0.57) * 0.14;
      z = position.z + cos(swayT * 0.71) * 0.22;
      float gatePresence = step(seed, 0.48);
      activePresence = mix(
        mix(0.35, 1.0, smoothstep(0.8, 4.5, uIntro)),
        gatePresence,
        uGate
      );
      edgeFade = smoothstep(BOTTOM_Y, BOTTOM_Y + 1.2, y) *
        (1.0 - smoothstep(BOTTOM_Y + HEIGHT_SPAN - 1.1, BOTTOM_Y + HEIGHT_SPAN, y));
      twinkle = 0.78 + 0.22 * sin(uTime * (1.0 + 1.6 * seed) + phase);
      baseAlpha = isBokeh > 0.5
        ? mix(0.16, 0.28, fract(seed * 31.7))
        : mix(0.28, 0.64, fract(seed * 23.1));
      vColor = uSnowColor * (isBokeh > 0.5 ? 0.76 : 0.84);
    }

    vAlpha = baseAlpha * edgeFade * twinkle * activePresence;
    vBokeh = isBokeh;

    if (vAlpha < 0.004) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 1.0;
      return;
    }

    vec4 mv = modelViewMatrix * vec4(x, y, z, 1.0);
    if (-mv.z < 1.2) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 1.0;
      return;
    }
    gl_Position = projectionMatrix * mv;
    float portraitLift = mix(1.0, 1.08, smoothstep(1.0, 0.5, uViewportAspect));
    float perspective = clamp(12.5 / max(1.4, -mv.z), 0.45, 1.75) * portraitLift;
    float maxPt = isFairy > 0.5 ? 4.8 * uDpr : (isBokeh > 0.5 ? 14.0 : 5.8) * uDpr;
    gl_PointSize = min(baseSize * uDpr * perspective, maxPt);
  }
`;

const fragmentShader = /* glsl */ `
  varying float vAlpha;
  varying float vBokeh;
  varying vec3 vColor;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float soft = 1.0 - smoothstep(0.15, 1.0, r);
    float crisp = exp(-r * r * 3.8) * (1.0 - smoothstep(0.52, 1.0, r));
    float shape = mix(crisp, soft * soft * 0.88, vBokeh);
    gl_FragColor = vec4(vColor, shape * vAlpha);
  }
`;

export function createSnowSystem(scene, theme = {}) {
  const random = createRandom(20261225);
  const positions = new Float32Array(TOTAL_COUNT * 3);
  const meta = new Float32Array(TOTAL_COUNT * 4);

  for (let i = 0; i < SNOW_COUNT; i++) {
    const seed = random();
    const isBokeh = seed >= 0.83;
    const x = (random() * 2 - 1) * (isBokeh ? 9.5 : 11.5);
    const y = -5.2 + random() * 12.0;
    const z = isBokeh
      ? 2.4 + random() * 6.8
      : -7.5 + random() * 12.0;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    meta[i * 4] = isBokeh ? 0.34 + random() * 0.28 : 0.42 + random() * 0.48;
    meta[i * 4 + 1] = isBokeh ? 3.8 + random() * 2.8 : 1.15 + random() * 1.65;
    meta[i * 4 + 2] = random() * Math.PI * 2;
    meta[i * 4 + 3] = seed;
  }

  for (let i = SNOW_COUNT; i < TOTAL_COUNT; i++) {
    const seed = random();
    const angle = random() * Math.PI * 2;
    const radius = 1.25 + random() * 2.55;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = -3.6 + random() * 7.4;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    meta[i * 4] = 0.18 + random() * 0.16;
    meta[i * 4 + 1] = 1.35 + random() * 1.35;
    meta[i * 4 + 2] = random() * Math.PI * 2;
    meta[i * 4 + 3] = 2.0 + seed;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4));

  const gold = theme.gold ?? [1.35, 1.0, 0.52];
  const snowCol = theme.snowColor ?? [0.92, 0.96, 1.0];
  const uniforms = {
    uTime: { value: 0 },
    uIntro: { value: 0 },
    uGate: { value: 1 },
    uDpr: { value: 1 },
    uViewportAspect: { value: 1 },
    uMotionScale: { value: 1 },
    uSnowColor: { value: new THREE.Vector3(...snowCol) },
    uFairyColor: {
      value: new THREE.Vector3(
        Math.min(1.05, gold[0] * 0.62 + snowCol[0] * 0.18),
        Math.min(0.95, gold[1] * 0.62 + snowCol[1] * 0.18),
        Math.min(0.85, gold[2] * 0.62 + snowCol[2] * 0.18),
      ),
    },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  scene.add(points);

  return {
    resize(dpr, aspect) {
      uniforms.uDpr.value = dpr;
      uniforms.uViewportAspect.value = aspect;
    },
    setReducedMotion(reduced) {
      uniforms.uMotionScale.value = reduced ? 0.22 : 1.0;
    },
    update(time, intro, gate = 0) {
      uniforms.uTime.value = time;
      uniforms.uIntro.value = intro;
      uniforms.uGate.value = gate;
    },
    dispose() {
      scene.remove(points);
      geometry.dispose();
      material.dispose();
    },
  };
}
