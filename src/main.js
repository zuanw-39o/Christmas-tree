import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createChristmasAudio } from './audio/christmasAudio.js';
import { resolveConfig } from './config.js';
import { cue, INTRO_END, PULSE_INTERVAL, visibleLineCount } from './introTimeline.js';
import { createAuroraBackground } from './scene/auroraBackground.js';
import { createGreeting } from './scene/greetingParticles.js';
import { STAR_Y } from './scene/treeData.js';
import { createTreeSystem } from './scene/treeSystem.js';
import { createCodeOverlay } from './ui/codeOverlay.js';
import './style.css';

const config = resolveConfig();
const app = document.querySelector('#app');
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance',
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
const canvas = renderer.domElement;
canvas.className = 'noel-scene';

const greetingCanvas = document.createElement('canvas');
greetingCanvas.className = 'greeting-particles';
greetingCanvas.setAttribute('aria-label', 'Merry Christmas');
app.append(canvas, greetingCanvas);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
camera.position.set(0, 0.95, 13.6);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.zoomSpeed = 0.85;
controls.autoRotateSpeed = 0.28;
controls.minPolarAngle = Math.PI * 0.31;
controls.maxPolarAngle = Math.PI * 0.57;

const aurora = createAuroraBackground(config.theme);
const tree = createTreeSystem(scene, config.theme);
const greeting = createGreeting(greetingCanvas, config.theme);
const audio = createChristmasAudio();
const overlay = createCodeOverlay(app, {
  toggleMusic,
  toggleMinimal,
  signature: config.signature,
});

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(aurora.scene, aurora.camera));
const treePass = new RenderPass(scene, camera);
treePass.clear = false;
composer.addPass(treePass);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.53, 0.48, 0.42);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const star = new THREE.Vector3(0, STAR_Y, 0);
const projected = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const rayPointer = new THREE.Vector2();
const activePointers = new Set();
const clickDistance = 6;
const anchorDistance = 19;
const startedAt = performance.now();
let bounds;
let distance = 13.6;
let pointer = null;
let pointerDirty = false;
let lastHoverAt = -1;
let zoomingUntil = 0;
let press = null;
let lastClick = false;
let rotateAfter = 0;
let time = 0;
let introTime = 0;
let introSeeking = false;
let nextPulse = Infinity;
let minimalMode = config.minimalOnLoad;
let starScreenPos = { x: 0, y: 0, visible: false };
let autoplayPending = false;

overlay.setMinimal(minimalMode);

function project(point) {
  projected.copy(point).project(camera);
  return {
    x: bounds.left + (projected.x + 1) * bounds.width / 2,
    y: bounds.top + (1 - projected.y) * bounds.height / 2,
    visible: Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && Math.abs(projected.z) <= 1,
  };
}

function hits(clientX, clientY, collider) {
  if (!bounds) return false;
  rayPointer.set(
    (clientX - bounds.left) / bounds.width * 2 - 1,
    1 - (clientY - bounds.top) / bounds.height * 2,
  );
  if (Math.abs(rayPointer.x) > 1 || Math.abs(rayPointer.y) > 1) return false;
  raycaster.setFromCamera(rayPointer, camera);
  return raycaster.intersectObject(collider, false).length > 0;
}

function updateHover(force = false) {
  if (!bounds) return;
  const interacting = activePointers.size > 0 || time < zoomingUntil;
  if (!force && !pointerDirty && (interacting || time - lastHoverAt < 0.05)) return;
  pointerDirty = false;
  lastHoverAt = time;

  const idle = tree.burst.state === 'idle';
  const starHit = Boolean(pointer && !interacting && starScreenPos.visible &&
    hits(pointer.x, pointer.y, tree.starCollider));
  canvas.style.cursor = starHit ? 'pointer' : activePointers.size ? 'grabbing' : '';

  let target = null;
  if (pointer && !interacting && idle && !minimalMode) {
    if (starHit) {
      target = { ...starScreenPos, text: 'star()', color: '#ffdda1', side: 'left' };
    } else {
      let nearest = anchorDistance ** 2;
      for (const anchor of tree.anchors) {
        if (!tree.decorationVisible(anchor, introTime)) continue;
        const position = project(anchor.point);
        if (!position.visible) continue;
        const squared = (position.x - pointer.x) ** 2 + (position.y - pointer.y) ** 2;
        if (squared >= nearest) continue;
        nearest = squared;
        target = { ...position, text: anchor.label, color: anchor.color };
      }
    }
  }
  if (target) {
    target.x -= bounds.left;
    target.y -= bounds.top;
  }
  overlay.setHover(target, bounds.width, bounds.height);
}

function render(immediate = false) {
  if (!bounds) return;
  camera.updateMatrixWorld();
  tree.update(time, introTime, camera);
  aurora.update(time, introTime);
  greeting.render(time, introTime, immediate);
  app.classList.toggle('is-bursting', tree.burst.state !== 'idle');
  starScreenPos = project(star);
  starScreenPos.visible &&= tree.ready(introTime);
  overlay.setStar({
    x: starScreenPos.x - bounds.left,
    y: starScreenPos.y - bounds.top,
    visible: starScreenPos.visible,
  });
  overlay.setIntro(introTime, immediate);
  updateHover(immediate);
  composer.render();
}

function resize() {
  const nextBounds = canvas.getBoundingClientRect();
  const { width, height } = nextBounds;
  if (!width || !height) return;
  bounds = nextBounds;
  const aspect = width / height;
  const wide = width >= 820 && aspect >= 1.05;
  const rawDpr = window.devicePixelRatio || 1;
  const renderDpr = Math.min(rawDpr, 1.5);
  const uiDpr = Math.min(rawDpr, 2);
  const targetY = wide ? 0.03 : -1.15;
  const nextDistance = wide ? 13.6 : Math.max(15.5, 8 / aspect);
  camera.position.y += targetY - controls.target.y;
  controls.target.y = targetY;
  camera.position.sub(controls.target).multiplyScalar(nextDistance / distance).add(controls.target);
  distance = nextDistance;
  controls.minDistance = wide ? 8.8 : Math.max(11, 5.4 / aspect);
  controls.maxDistance = Math.max(27, nextDistance * 1.5);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  controls.update(0);
  renderer.setPixelRatio(renderDpr);
  renderer.setSize(width, height, false);
  composer.setPixelRatio(renderDpr);
  composer.setSize(width, height);
  // Bloom is soft by nature; running it at half resolution avoids fill-rate stutters on zoom.
  bloomPass.setSize(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5)));
  aurora.resize(width, height, renderDpr);
  tree.resize(renderDpr, aspect);
  greeting.resize(width, height, uiDpr, wide);
  render(true);
}

function toggleMinimal() {
  minimalMode = !minimalMode;
  overlay.setMinimal(minimalMode);
  updateHover(true);
  return minimalMode;
}

function disarmAutoplayUnlock() {
  if (!autoplayPending) return;
  autoplayPending = false;
  window.removeEventListener('pointerdown', unlockAutoplay, true);
  window.removeEventListener('touchstart', unlockAutoplay, true);
  window.removeEventListener('keydown', unlockAutoplay, true);
  window.removeEventListener('wheel', unlockAutoplay, true);
}

async function unlockAutoplay(event) {
  if (!autoplayPending) return;
  if (event?.target instanceof Element && event.target.closest('.music-toggle')) {
    disarmAutoplayUnlock();
    return;
  }
  const started = await audio.play();
  overlay.setMusic(audio.playing);
  if (started) disarmAutoplayUnlock();
}

async function initAutoplayMusic() {
  if (!config.autoplayMusic) return;
  const started = await audio.play();
  overlay.setMusic(audio.playing);
  if (!started) {
    autoplayPending = true;
    window.addEventListener('pointerdown', unlockAutoplay, true);
    window.addEventListener('touchstart', unlockAutoplay, true);
    window.addEventListener('keydown', unlockAutoplay, true);
    window.addEventListener('wheel', unlockAutoplay, { capture: true, passive: true });
  }
}

async function toggleMusic() {
  disarmAutoplayUnlock();
  await audio.toggle();
  overlay.setMusic(audio.playing);
  return audio.playing;
}

function seekIntro(seconds) {
  if (typeof seconds !== 'number' || Number.isNaN(seconds)) return;
  introTime = THREE.MathUtils.clamp(seconds, 0, INTRO_END);
  introSeeking = true;
  nextPulse = introTime === INTRO_END ? time + PULSE_INTERVAL : Infinity;
  tree.resetEffects();
  render(true);
}

function startBurst() {
  if (!tree.startBurst(time, introTime)) return false;
  render(true);
  return true;
}

function triggerStarBurst() {
  if (!tree.ready(introTime) && tree.burst.state === 'idle') seekIntro(INTRO_END);
  return startBurst();
}

function triggerPulse() {
  tree.startPulse(time);
  render(true);
}

function rememberPointer(event) {
  if (event.pointerType !== 'touch') {
    pointer = { x: event.clientX, y: event.clientY };
    pointerDirty = true;
  }
}

function movedTooFar(event) {
  return Math.hypot(event.clientX - press.x, event.clientY - press.y) >= clickDistance;
}

canvas.addEventListener('wheel', () => {
  zoomingUntil = time + 0.25;
  overlay.setHover(null, bounds?.width || 1, bounds?.height || 1);
}, { passive: true });

canvas.addEventListener('pointerdown', (event) => {
  activePointers.add(event.pointerId);
  rememberPointer(event);
  if (activePointers.size === 1 && event.button === 0 && event.isPrimary) {
    press = { id: event.pointerId, x: event.clientX, y: event.clientY };
  } else {
    press = null;
  }
  lastClick = false;
  updateHover(true);
});

window.addEventListener('pointermove', (event) => {
  if (press?.id === event.pointerId && movedTooFar(event)) press = null;
});
canvas.addEventListener('pointermove', (event) => {
  rememberPointer(event);
});
canvas.addEventListener('pointerleave', () => {
  pointer = null;
  pointerDirty = true;
  updateHover(true);
});

function endPointer(event) {
  if (!activePointers.delete(event.pointerId)) return;
  rotateAfter = time + 0.8;
  if (press?.id === event.pointerId) {
    lastClick = event.type === 'pointerup' && !movedTooFar(event);
    press = null;
    if (lastClick && tree.ready(introTime) && hits(event.clientX, event.clientY, tree.starCollider)) {
      startBurst();
    }
  }
  updateHover(true);
}

window.addEventListener('pointerup', endPointer, true);
window.addEventListener('pointercancel', endPointer, true);
canvas.addEventListener('lostpointercapture', endPointer);
canvas.addEventListener('dblclick', (event) => {
  if (lastClick && event.button === 0 && introTime >= cue.silver && tree.burst.state === 'idle' &&
      hits(event.clientX, event.clientY, tree.canopyCollider)) {
    triggerPulse();
  }
});
controls.addEventListener('end', () => { rotateAfter = time + 0.8; });

function animate(timestamp) {
  const previousTime = time;
  time = Math.max(previousTime, (timestamp - startedAt) / 1000);
  if (!introSeeking && introTime < INTRO_END) {
    introTime = Math.min(time, INTRO_END);
    if (introTime === INTRO_END) nextPulse = time + PULSE_INTERVAL;
  }
  if (time >= nextPulse && tree.burst.state === 'idle') {
    tree.startPulse(time);
    nextPulse = time + PULSE_INTERVAL;
  }
  controls.autoRotate = !activePointers.size && time >= rotateAfter;
  controls.update(Math.min(time - previousTime, 0.05));
  render();
  requestAnimationFrame(animate);
}

resize();
void initAutoplayMusic();
window.addEventListener('resize', resize);
window.__NOEL_APP__ = {
  getState() {
    return {
      introTime,
      introComplete: introTime === INTRO_END,
      burstState: tree.burst.state,
      burstProgress: tree.burst.progress,
      minimalMode,
      musicPlaying: audio.playing,
      autoplayPending,
      themeName: config.themeName,
      signature: config.signature,
      particleCount: tree.particleCount,
      visibleCodeLines: visibleLineCount(introTime),
      starScreenPos: { ...starScreenPos },
    };
  },
  skipIntro: () => seekIntro(INTRO_END),
  seekIntro,
  triggerStarBurst,
  triggerPulse,
  toggleMinimal,
  toggleMusic,
};
requestAnimationFrame(animate);
