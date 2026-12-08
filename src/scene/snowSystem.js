import * as THREE from 'three';
import { createRandom } from './treeData.js';

const SNOW_COUNT = 1080;

const vertexShader = /* glsl */ `
  attribute vec4 aMeta; // x: speed, y: size, z: phase, w: seed
  uniform float uTime;
  uniform float uIntro;
  uniform float uGate;
  uniform float uDpr;
  uniform float uViewportAspect;
  uniform float uMotionScale;
  uniform vec3 uSnowColor;
  varying float vAlpha;
  varying float vBokeh;
  varying vec3 vColor;

  const float HEIGHT_SPAN = 12.0;
  const float BOTTOM_Y = -5.2;

  void main() {
    float speed = aMeta.x * uMotionScale;
    float baseSize = aMeta.y;
    float phase = aMeta.z;
    float seed = aMeta.w;
    float isBokeh = step(0.83, seed);

    float fall = mod((position.y - BOTTOM_Y) - uTime * speed, HEIGHT_SPAN);
    if (fall < 0.0) fall += HEIGHT_SPAN;
    float y = BOTTOM_Y + fall;

    float swayT = uTime * (0.35 + 0.35 * fract(seed * 17.3)) * uMotionScale + phase;
    float x = position.x + sin(swayT) * (0.28 + 0.35 * isBokeh) + cos(swayT * 0.57) * 0.14;
    float z = position.z + cos(swayT * 0.71) * 0.22;

    float gatePresence = step(seed, 0.48);
    float activePresence = mix(
      mix(0.35, 1.0, smoothstep(0.8, 4.5, uIntro)),
      gatePresence,
      uGate
    );

    float edgeFade = smoothstep(BOTTOM_Y, BOTTOM_Y + 1.2, y) *
      (1.0 - smoothstep(BOTTOM_Y + HEIGHT_SPAN - 1.1, BOTTOM_Y + HEIGHT_SPAN, y));
    float twinkle = 0.78 + 0.22 * sin(uTime * (1.0 + 1.6 * seed) + phase);
    float baseAlpha = isBokeh > 0.5
      ? mix(0.16, 0.28, fract(seed * 31.7))
      : mix(0.28, 0.64, fract(seed * 23.1));

    vAlpha = baseAlpha * edgeFade * twinkle * activePresence;
    vBokeh = isBokeh;
    vColor = uSnowColor * (isBokeh > 0.5 ? 0.76 : 0.84);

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
    float maxPt = (isBokeh > 0.5 ? 14.0 : 5.8) * uDpr;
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
  const positions = new Float32Array(SNOW_COUNT * 3);
  const meta = new Float32Array(SNOW_COUNT * 4);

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

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4));

  const uniforms = {
    uTime: { value: 0 },
    uIntro: { value: 0 },
    uGate: { value: 1 },
    uDpr: { value: 1 },
    uViewportAspect: { value: 1 },
    uMotionScale: { value: 1 },
    uSnowColor: { value: new THREE.Vector3(...(theme.snowColor ?? [0.92, 0.96, 1.0])) },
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
