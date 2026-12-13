import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createChristmasAudio } from './audio/christmasAudio.js';
import { resolveConfig } from './config.js';
import {
  cue, INTRO_END, INTRO_OFFSET, PEAK_INTRO, PULSE_INTERVAL, STAR_READY,
  beatTime, pulseLead, visibleLineCount,
} from './introTimeline.js';
import { showStaticCard } from './ui/staticCard.js';
import { createFrameStats } from './frameStats.js';
import { createAuroraBackground } from './scene/auroraBackground.js';
import { createGreeting } from './scene/greetingParticles.js';
import { createSnowSystem } from './scene/snowSystem.js';
import { STAR_Y } from './scene/treeData.js';
import { createTreeSystem } from './scene/treeSystem.js';
import { createCodeOverlay } from './ui/codeOverlay.js';
import './style.css';

const config = resolveConfig();
const titleTarget = config.recipient ? `To：${config.recipient}` : 'Merry Christmas';
document.title = config.signature ? `${titleTarget} · ${config.signature}` : titleTarget;
const app = document.querySelector('#app');
let setMusic;
const audio = createChristmasAudio({ onStateChange: (playing) => setMusic?.(playing) });
let fallback = false;
const events = new AbortController();
let observer;

function useStaticCard() {
  if (fallback) return;
  fallback = true;
  events.abort();
  observer?.disconnect();
  setMusic = showStaticCard(app, config, audio);
  window.__NOEL_APP__ = {
    getState: () => ({ staticCard: true, themeName: config.themeName, musicPlaying: audio.playing }),
    toggleMusic: audio.toggle,
  };
}

try {
  startScene();
} catch (error) {
  console.warn('3D scene unavailable, using the static greeting.', error);
  useStaticCard();
}

function startScene() {
  const { signal } = events;
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const canvas = renderer.domElement;
  canvas.className = 'noel-scene';
  canvas.addEventListener('webglcontextlost', () => {
    disarmAutoplayUnlock();
    controls.dispose();
    useStaticCard();
  }, { once: true });

  const greetingCanvas = document.createElement('canvas');
  greetingCanvas.className = 'greeting-particles';
  greetingCanvas.setAttribute('aria-label', 'Merry Christmas');
  app.append(canvas, greetingCanvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  camera.position.set(0, -1.10, 13.6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.autoRotateSpeed = 0.28;
  controls.minPolarAngle = Math.PI * 0.31;
  controls.maxPolarAngle = Math.PI * 0.58;

  const aurora = createAuroraBackground(config.theme);
  const tree = createTreeSystem(scene, config.theme);
  const snow = createSnowSystem(scene, config.theme);
  const greeting = createGreeting(greetingCanvas, config.theme);
  const overlay = createCodeOverlay(app, {
    toggleMusic,
    toggleMinimal,
    onLaunch: launchExperience,
    onStar: startBurst,
    signature: config.signature,
    recipient: config.recipient,
    gateHeadline: config.gateHeadline,
    gateButtonText: config.gateButtonText,
    burstWish: config.burstWish,
    showGate: config.showGate,
    theme: config.theme,
  });
  setMusic = overlay.setMusic;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(aurora.scene, aurora.camera));
  const treePass = new RenderPass(scene, camera);
  treePass.clear = false;
  composer.addPass(treePass);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.40, 0.36, 0.66);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const star = new THREE.Vector3(0, STAR_Y, 0);
  const projected = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const rayPointer = new THREE.Vector2();
  const activePointers = new Set();
  const pointerPositions = new Map();
  const clickDistance = 6;
  const anchorDistance = 19;
  const startedAt = performance.now();
  const GATE_TRANSITION_DURATION = 3.3;
  const WHEEL_ZOOM_SENSITIVITY = 0.0018;
  const PINCH_ZOOM_GAIN = 1.45;
  const Y_AXIS = new THREE.Vector3(0, 1, 0);

  const gateCameraPos = new THREE.Vector3(0, 4.1, 12.2);
  const gateCameraTarget = new THREE.Vector3(0, -0.85, 0);
  const treeCameraPos = new THREE.Vector3(0, -1.10, 13.6);
  const treeCameraTarget = new THREE.Vector3(0, -0.05, 0);

  let bounds;
  let lastWidth = 0;
  let lastHeight = 0;
  let lastDpr = 0;
  let distance = 13.6;
  let zoomTarget = 13.6;
  let lastPinchDist = 0;
  let pointer = null;
  let pointerDirty = false;
  let lastHoverAt = -1;
  let zoomingUntil = 0;
  let press = null;
  let lastClick = false;
  let rotateAfter = 0;
  let time = 0;
  let launched = !config.showGate;
  let launchAt = launched ? 0 : -1;
  let gateBlend = launched ? 0 : 1;
  let cameraGlideDone = launched;
  let introTime = 0;
  let introSeeking = false;
  let nextPulse = Infinity;
  let minimalMode = config.minimalOnLoad;
  let starScreenPos = { x: 0, y: 0, visible: false };
  let prevRawYaw = Math.atan2(camera.position.x, camera.position.z);
  let continuousYaw = 0;
  const stats = createFrameStats(signal);
  const pulseAt = PEAK_INTRO - pulseLead(STAR_Y);
  let climaxTriggered = false;
  let reducedMotion = false;
  let autoplayPending = false;
  let starDiscovered = false;
  let userInteracted = false;

  const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function syncMotionPreference() {
    reducedMotion = Boolean(motionQuery?.matches);
    snow.setReducedMotion(reducedMotion);
    controls.autoRotateSpeed = reducedMotion ? 0.06 : 0.28;
  }
  syncMotionPreference();
  motionQuery?.addEventListener?.('change', syncMotionPreference, { signal });

  overlay.setMinimal(minimalMode);
  overlay.setWaiting(!launched);
  controls.enabled = launched;

  function smoothstep01(t) {
    return t * t * (3 - 2 * t);
  }

  function easeInOutGlide(t) {
    const u = 1 - (1 - t) ** 1.25;
    return smoothstep01(u);
  }

  function computeGlideOrbitAngle(glideT) {
    const autoOmega = -(Math.PI * 2 / 60) * controls.autoRotateSpeed;
    const t2 = glideT * glideT;
    const t3 = t2 * glideT;
    const cruiseAngle = GATE_TRANSITION_DURATION * autoOmega * (t3 - 0.5 * t3 * glideT);
    const sweepTotal = reducedMotion ? 0 : -0.34;
    const sweepCurve = t3 * (20 - 45 * glideT + 36 * t2 - 10 * t3);
    return cruiseAngle + sweepTotal * sweepCurve;
  }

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

  function isStarHit(clientX, clientY, touch = false) {
    if (hits(clientX, clientY, tree.starCollider)) return true;
    if (!starScreenPos.visible) return false;
    const radius = touch ? 38 : 26;
    return Math.hypot(clientX - starScreenPos.x, clientY - starScreenPos.y) <= radius;
  }

  function updateHover(force = false) {
    if (!bounds) return;
    if (!launched || !cameraGlideDone) {
      canvas.style.cursor = '';
      overlay.setHover(null, bounds.width, bounds.height);
      return;
    }
    const interacting = activePointers.size > 0 || time < zoomingUntil;
    if (!force && !pointerDirty && (interacting || time - lastHoverAt < 0.05)) return;
    pointerDirty = false;
    lastHoverAt = time;

    const idle = tree.burst.state === 'idle';
    const starHit = Boolean(pointer && !interacting && starScreenPos.visible &&
      isStarHit(pointer.x, pointer.y, false));
    const guideHit = Boolean(pointer && !interacting && starScreenPos.visible &&
      overlay.hitsGuide(pointer.x, pointer.y));
    canvas.style.cursor = (starHit || guideHit) ? 'pointer' : activePointers.size ? 'grabbing' : '';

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
    const nextRawYaw = Math.atan2(camera.position.x, camera.position.z);
    let yawDelta = nextRawYaw - prevRawYaw;
    if (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
    if (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
    continuousYaw += yawDelta;
    prevRawYaw = nextRawYaw;
    tree.update(time, introTime, camera, gateBlend, treeCameraTarget.y);
    snow.update(time, introTime, gateBlend);
    // Match the ground particles at the trunk base, in bottom-up sky UVs.
    projected.set(0, -3.45, 0).project(camera);
    aurora.update(time, introTime, gateBlend, continuousYaw, (projected.y + 1) * 0.5);
    greeting.render(time, introTime, immediate);

    const bursting = tree.burst.state !== 'idle';
    app.classList.toggle('is-bursting', bursting);
    starScreenPos = project(star);
    const starReady = launched && tree.ready(introTime);
    starScreenPos.visible &&= starReady;

    overlay.setStar({
      x: starScreenPos.x - bounds.left,
      y: starScreenPos.y - bounds.top,
      width: bounds.width,
      height: bounds.height,
      available: starScreenPos.visible,
      visible: starScreenPos.visible && (!starDiscovered || !minimalMode),
    });
    overlay.setBurstWish(bursting && tree.burst.progress >= 0.17 && tree.burst.progress <= 0.79);
    overlay.setInteractionHint(launched && introTime >= INTRO_END && !userInteracted && !bursting);
    overlay.setIntro(introTime, immediate);
    updateHover(immediate);
    composer.render();
  }

  function applyGateCamera() {
    camera.position.copy(gateCameraPos);
    camera.lookAt(gateCameraTarget);
  }

  function resize() {
    const nextBounds = app.getBoundingClientRect();
    const { width, height } = nextBounds;
    if (!width || !height) return;
    const rawDpr = window.devicePixelRatio || 1;
    const unchanged = width === lastWidth && height === lastHeight && rawDpr === lastDpr;
    bounds = nextBounds;
    if (unchanged) return;
    lastWidth = width;
    lastHeight = height;
    lastDpr = rawDpr;
    const aspect = width / height;
    const wide = width >= 820 && aspect >= 1.05;
    const renderDpr = width <= 600 ? Math.min(rawDpr, 2.0) : Math.min(rawDpr, 1.5);
    const uiDpr = Math.min(rawDpr, 2.0);
    const targetY = wide ? -0.05 : -1.18;
    const nextDistance = wide ? 13.6 : Math.max(16.4, 7.9 / aspect);
    const cameraYOffset = wide ? -1.05 : -0.92;

    treeCameraTarget.set(0, targetY, 0);
    treeCameraPos.set(0, targetY + cameraYOffset, nextDistance);
    gateCameraTarget.set(0, wide ? -0.85 : -0.55, 0);
    gateCameraPos.set(0, wide ? 4.1 : 4.5, wide ? 12.2 : Math.max(13.6, 6.9 / aspect));

    controls.minDistance = wide ? 4.2 : Math.max(4.6, 2.3 / aspect);
    controls.maxDistance = Math.max(36, nextDistance * (wide ? 2.5 : 2.3));

    if (!launched) {
      distance = nextDistance;
      zoomTarget = nextDistance;
      controls.target.copy(treeCameraTarget);
      applyGateCamera();
    } else {
      camera.position.y += targetY - controls.target.y;
      controls.target.y = targetY;
      camera.position.sub(controls.target).multiplyScalar(nextDistance / distance).add(controls.target);
      zoomTarget = THREE.MathUtils.clamp(
        zoomTarget * (nextDistance / distance),
        controls.minDistance,
        controls.maxDistance,
      );
      distance = nextDistance;
    }

    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    if (launched && cameraGlideDone) controls.update(0);
    renderer.setPixelRatio(renderDpr);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(renderDpr);
    composer.setSize(width, height);
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    aurora.resize(width, height, renderDpr, coarse);
    tree.resize(renderDpr, aspect, wide && !coarse);
    snow.resize(renderDpr, aspect);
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
    document.removeEventListener('WeixinJSBridgeReady', unlockAutoplay);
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
    if (!started && !fallback) {
      autoplayPending = true;
      window.addEventListener('pointerdown', unlockAutoplay, true);
      window.addEventListener('touchstart', unlockAutoplay, true);
      window.addEventListener('keydown', unlockAutoplay, true);
      window.addEventListener('wheel', unlockAutoplay, { capture: true, passive: true });
      document.addEventListener('WeixinJSBridgeReady', unlockAutoplay);
    }
  }

  async function toggleMusic() {
    disarmAutoplayUnlock();
    await audio.toggle();
    overlay.setMusic(audio.playing);
    return audio.playing;
  }

  function launchExperience() {
    if (launched) return false;
    launched = true;
    launchAt = time;
    cameraGlideDone = false;
    introSeeking = false;
    climaxTriggered = false;
    introTime = INTRO_OFFSET;
    tree.startLaunchWave(time);
    overlay.setWaiting(false);
    if (config.autoplayMusic) {
      void initAutoplayMusic();
    }
    render(true);
    return true;
  }

  function seekIntro(seconds) {
    if (typeof seconds !== 'number' || Number.isNaN(seconds)) return;
    if (!launched) {
      launched = true;
      launchAt = time - GATE_TRANSITION_DURATION;
      gateBlend = 0;
      cameraGlideDone = true;
      controls.enabled = true;
      camera.position.copy(treeCameraPos);
      controls.target.copy(treeCameraTarget);
      zoomTarget = camera.position.distanceTo(controls.target);
      controls.update(0);
      overlay.setWaiting(false);
    }
    introTime = THREE.MathUtils.clamp(seconds, 0, INTRO_END);
    introSeeking = true;
    climaxTriggered = introTime >= PEAK_INTRO;
    nextPulse = introTime === INTRO_END ? time + PULSE_INTERVAL : Infinity;
    tree.resetEffects();
    render(true);
  }

  function startBurst() {
    if (!launched || !tree.startBurst(time, introTime)) return false;
    starDiscovered = true;
    userInteracted = true;
    render(true);
    return true;
  }

  function triggerStarBurst() {
    if (!launched || (!tree.ready(introTime) && tree.burst.state === 'idle')) seekIntro(INTRO_END);
    return startBurst();
  }

  function triggerPulse() {
    if (!launched) launchExperience();
    // A tap during the scheduled sweep must not restart it below the star.
    if (!introSeeking && introTime >= pulseAt && introTime < STAR_READY) return;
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

  canvas.addEventListener('wheel', (event) => {
    if (!launched || !cameraGlideDone) return;
    event.preventDefault();
    let delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 16;
    else if (event.deltaMode === 2) delta *= 120;
    delta = THREE.MathUtils.clamp(delta, -240, 240);
    zoomTarget = THREE.MathUtils.clamp(
      zoomTarget * Math.exp(delta * WHEEL_ZOOM_SENSITIVITY),
      controls.minDistance,
      controls.maxDistance,
    );
    userInteracted = true;
    zoomingUntil = time + 0.25;
    overlay.setHover(null, bounds?.width || 1, bounds?.height || 1);
  }, { passive: false });

  canvas.addEventListener('pointerdown', (event) => {
    if (!launched || !cameraGlideDone) return;
    activePointers.add(event.pointerId);
    pointerPositions.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointerPositions.size === 2) {
      const [a, b] = pointerPositions.values();
      lastPinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      userInteracted = true;
    } else {
      lastPinchDist = 0;
    }
    rememberPointer(event);
    if (activePointers.size === 1 && event.button === 0 && event.isPrimary) {
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, touch: event.pointerType === 'touch' };
    } else {
      press = null;
    }
    lastClick = false;
    updateHover(true);
  });

  window.addEventListener('pointermove', (event) => {
    if (pointerPositions.has(event.pointerId)) {
      pointerPositions.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointerPositions.size === 2) {
        const [a, b] = pointerPositions.values();
        const pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
        if (lastPinchDist > 4 && pinchDist > 4) {
          const ratio = lastPinchDist / pinchDist;
          zoomTarget = THREE.MathUtils.clamp(
            zoomTarget * Math.pow(ratio, PINCH_ZOOM_GAIN),
            controls.minDistance,
            controls.maxDistance,
          );
          zoomingUntil = time + 0.25;
          userInteracted = true;
        }
        lastPinchDist = pinchDist;
      }
    }
    if (press?.id === event.pointerId && movedTooFar(event)) {
      press = null;
      userInteracted = true;
    }
  }, { signal });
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
    pointerPositions.delete(event.pointerId);
    if (pointerPositions.size < 2) lastPinchDist = 0;
    rotateAfter = time + 0.8;
    if (press?.id === event.pointerId) {
      lastClick = event.type === 'pointerup' && !movedTooFar(event);
      const wasTouch = press.touch;
      press = null;
      if (lastClick) {
        if (tree.ready(introTime) && (isStarHit(event.clientX, event.clientY, wasTouch) ||
            overlay.hitsGuide(event.clientX, event.clientY))) {
          startBurst();
        } else if (launched && introTime >= cue.silver && tree.burst.state === 'idle' &&
            hits(event.clientX, event.clientY, tree.canopyCollider)) {
          triggerPulse();
        } else if (launched && cameraGlideDone && bounds) {
          const uvX = (event.clientX - bounds.left) / bounds.width;
          const uvY = 1 - (event.clientY - bounds.top) / bounds.height;
          if (uvY > 0.14) {
            aurora.spawnMeteor(uvX, uvY, time);
          }
        }
      }
    }
    updateHover(true);
  }

  window.addEventListener('pointerup', endPointer, { capture: true, signal });
  window.addEventListener('pointercancel', endPointer, { capture: true, signal });
  canvas.addEventListener('lostpointercapture', endPointer);
  controls.addEventListener('end', () => { rotateAfter = time + 0.8; });

  const glideTarget = new THREE.Vector3();
  const glideOffset = new THREE.Vector3();
  const zoomOffset = new THREE.Vector3();

  function animate(timestamp) {
    if (fallback) return;
    stats.sample(timestamp, !launched ? 'gate' : introTime < INTRO_END ? 'intro'
      : tree.burst.state !== 'idle' ? 'burst' : 'tree');
    const cw = app.clientWidth;
    const ch = app.clientHeight;
    if (cw > 0 && ch > 0 && (Math.abs(cw - Math.round(lastWidth)) >= 1 || Math.abs(ch - Math.round(lastHeight)) >= 1)) {
      resize();
    }
    const previousTime = time;
    time = Math.max(previousTime, (timestamp - startedAt) / 1000);

    if (!launched) {
      gateBlend = 1;
      applyGateCamera();
    } else {
      const sinceLaunch = Math.max(0, time - launchAt);
      if (!introSeeking && introTime < INTRO_END) {
        const elapsed = beatTime(
          sinceLaunch, audio.playbackTime, Math.max(0, introTime - INTRO_OFFSET), time - previousTime,
        );
        introTime = Math.min(INTRO_OFFSET + elapsed, INTRO_END);
        // Derive the wave position from the clock, including fractional frames.
        if (!climaxTriggered && introTime >= pulseAt) {
          tree.startPulse(time - (introTime - pulseAt));
          if (introTime >= PEAK_INTRO) {
            climaxTriggered = true;
            aurora.spawnMeteor(0.18, 0.78, time - (introTime - PEAK_INTRO));
          }
        }
        if (introTime === INTRO_END) nextPulse = time + PULSE_INTERVAL;
      }
      if (!cameraGlideDone) {
        const glideT = Math.min(1, sinceLaunch / GATE_TRANSITION_DURATION);
        const eased = easeInOutGlide(glideT);
        gateBlend = 1 - smoothstep01(Math.min(1, sinceLaunch / 1.45));
        camera.position.lerpVectors(gateCameraPos, treeCameraPos, eased);
        glideTarget.lerpVectors(gateCameraTarget, treeCameraTarget, eased);
        const orbitAngle = computeGlideOrbitAngle(glideT);
        glideOffset.copy(camera.position).sub(glideTarget).applyAxisAngle(Y_AXIS, orbitAngle);
        camera.position.copy(glideTarget).add(glideOffset);
        camera.lookAt(glideTarget);
        if (glideT >= 1) {
          gateBlend = 0;
          cameraGlideDone = true;
          controls.target.copy(treeCameraTarget);
          zoomTarget = camera.position.distanceTo(controls.target);
          controls.enabled = true;
          rotateAfter = time;
          controls.update(0);
        }
      } else {
        gateBlend = 0;
        if (time >= nextPulse && tree.burst.state === 'idle') {
          tree.startPulse(time);
          nextPulse = time + PULSE_INTERVAL;
        }
        const baseRotateSpeed = reducedMotion ? 0.06 : 0.28;
        controls.autoRotateSpeed = tree.burst.state !== 'idle' ? baseRotateSpeed * 0.42 : baseRotateSpeed;
        controls.autoRotate = !activePointers.size && time >= rotateAfter;
        const frameDt = Math.min(time - previousTime, 0.05);
        controls.update(frameDt);
        zoomOffset.copy(camera.position).sub(controls.target);
        const currentDist = zoomOffset.length();
        if (currentDist > 0.001) {
          const clampedTarget = THREE.MathUtils.clamp(zoomTarget, controls.minDistance, controls.maxDistance);
          const zoomAlpha = reducedMotion ? 1 : 1 - Math.exp(-11 * frameDt);
          const nextDist = Math.abs(clampedTarget - currentDist) < 0.001
            ? clampedTarget
            : THREE.MathUtils.lerp(currentDist, clampedTarget, zoomAlpha);
          zoomOffset.multiplyScalar(nextDist / currentDist);
          camera.position.copy(controls.target).add(zoomOffset);
        }
      }
    }

    render();
    requestAnimationFrame(animate);
  }

  resize();
  if (launched) {
    void initAutoplayMusic();
  }
  window.addEventListener('resize', resize, { signal });
  window.addEventListener('load', resize, { signal });
  window.addEventListener('orientationchange', resize, { signal });
  window.addEventListener('pageshow', resize, { signal });
  window.visualViewport?.addEventListener('resize', resize, { signal });
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(resize);
    observer.observe(app);
  }
  window.__NOEL_APP__ = {
    getPerformance: stats.snapshot,
    getState() {
      return {
        launched,
        gateBlend,
        introTime,
        introComplete: introTime === INTRO_END,
        burstState: tree.burst.state,
        burstProgress: tree.burst.progress,
        minimalMode,
        musicPlaying: audio.playing,
        playbackTime: audio.playbackTime,
        pulseY: tree.pulseY,
        autoplayPending,
        starDiscovered,
        userInteracted,
        themeName: config.themeName,
        signature: config.signature,
        gateHeadline: config.gateHeadline,
        burstWish: config.burstWish,
        particleCount: tree.particleCount,
        visibleCodeLines: visibleLineCount(introTime),
        starScreenPos: { ...starScreenPos },
      };
    },
    launch: launchExperience,
    skipIntro: () => seekIntro(INTRO_END),
    seekIntro,
    triggerStarBurst,
    triggerPulse,
    spawnMeteor: (uvX = 0.25, uvY = 0.72) => aurora.spawnMeteor(uvX, uvY, time),
    toggleMinimal,
    toggleMusic,
  };
  requestAnimationFrame(animate);
}
