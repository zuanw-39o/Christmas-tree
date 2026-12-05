import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createChristmasAudio } from './audio/christmasAudio.js';
import { cue, INTRO_END, PULSE_INTERVAL, visibleLineCount } from './introTimeline.js';
import { createAuroraBackground } from './scene/auroraBackground.js';
import { createGreeting } from './scene/greetingParticles.js';
import { STAR_Y } from './scene/treeData.js';
import { createTreeSystem } from './scene/treeSystem.js';
import { createCodeOverlay } from './ui/codeOverlay.js';
import './style.css';

const app = document.querySelector('#app');
const renderer = new THREE.WebGLRenderer({ antialias: true });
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
controls.dampingFactor = 0.075;
controls.enablePan = false;
controls.autoRotateSpeed = 0.28;
controls.minPolarAngle = Math.PI * 0.31;
controls.maxPolarAngle = Math.PI * 0.57;

const aurora = createAuroraBackground();
const tree = createTreeSystem(scene);
const greeting = createGreeting(greetingCanvas);
const audio = createChristmasAudio();
const overlay = createCodeOverlay(app, { toggleMusic, toggleMinimal });

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(aurora.scene, aurora.camera));
const treePass = new RenderPass(scene, camera);
treePass.clear = false;
composer.addPass(treePass);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.53, 0.48, 0.42));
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
let press = null;
let lastClick = false;
let rotateAfter = 0;
let time = 0;
let introTime = 0;
let introSeeking = false;
let nextPulse = Infinity;
let minimalMode = false;
let starScreenPos = { x: 0, y: 0, visible: false };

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

function updateHover() {
  if (!bounds) return;
  const idle = tree.burst.state === 'idle';
  const starHit = Boolean(pointer && !activePointers.size && starScreenPos.visible &&
    hits(pointer.x, pointer.y, tree.starCollider));
  canvas.style.cursor = starHit ? 'pointer' : activePointers.size ? 'grabbing' : '';

  let target = null;
  if (pointer && !activePointers.size && idle && !minimalMode) {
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
  updateHover();
  composer.render();
}

function resize() {
  const nextBounds = canvas.getBoundingClientRect();
  const { width, height } = nextBounds;
  if (!width || !height) return;
  bounds = nextBounds;
  const aspect = width / height;
  const wide = width >= 820 && aspect >= 1.05;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  composer.setPixelRatio(dpr);
  composer.setSize(width, height);
  aurora.resize(width, height, dpr);
  tree.resize(dpr, aspect);
  greeting.resize(width, height, dpr, wide);
  render();
}

function toggleMinimal() {
  minimalMode = !minimalMode;
  overlay.setMinimal(minimalMode);
  updateHover();
  return minimalMode;
}

async function toggleMusic() {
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
  render();
  return true;
}

function triggerStarBurst() {
  if (!tree.ready(introTime) && tree.burst.state === 'idle') seekIntro(INTRO_END);
  return startBurst();
}

function triggerPulse() {
  tree.startPulse(time);
  render();
}

function rememberPointer(event) {
  if (event.pointerType !== 'touch') pointer = { x: event.clientX, y: event.clientY };
}

function movedTooFar(event) {
  return Math.hypot(event.clientX - press.x, event.clientY - press.y) >= clickDistance;
}

canvas.addEventListener('pointerdown', (event) => {
  activePointers.add(event.pointerId);
  rememberPointer(event);
  if (activePointers.size === 1 && event.button === 0 && event.isPrimary) {
    press = { id: event.pointerId, x: event.clientX, y: event.clientY };
  } else {
    press = null;
  }
  lastClick = false;
  updateHover();
});

window.addEventListener('pointermove', (event) => {
  if (press?.id === event.pointerId && movedTooFar(event)) press = null;
});
canvas.addEventListener('pointermove', (event) => {
  rememberPointer(event);
  updateHover();
});
canvas.addEventListener('pointerleave', () => {
  pointer = null;
  updateHover();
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
  updateHover();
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
