import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES } from '../src/config.js';
import { createAuroraBackground } from '../src/scene/auroraBackground.js';
import { INTRO_END } from '../src/introTimeline.js';

test('each theme passes a distinct linear mountain palette to the sky regardless of display name', () => {
  const palettes = new Set();
  for (const theme of Object.values(THEMES)) {
    const sky = createAuroraBackground({ ...theme, name: 'Test' });
    const { uniforms } = sky.scene.children[0].material;
    for (const [color, uniform] of [[theme.ridgeIce, uniforms.uIce], [theme.ridgeValley, uniforms.uValley]]) {
      assert.equal(color.length, 3);
      assert.ok(color.every(v => Number.isFinite(v) && v > 0));
      assert.deepEqual(uniform.value.toArray(), color);
    }
    palettes.add(JSON.stringify([theme.ridgeIce, theme.ridgeValley]));
    sky.dispose();
  }
  assert.equal(palettes.size, 8);
});

test('desktop snow follows intro time and stays visible in square and wide windows', () => {
  const sky = createAuroraBackground(THEMES.sunset);
  const { uRidgeBlend, uSnowBlend } = sky.scene.children[0].material.uniforms;
  function frame(width, intro) {
    sky.resize(width, 1000, 2);
    sky.update(30, intro);
    return [uRidgeBlend.value, uSnowBlend.value];
  }
  assert.deepEqual(frame(460, 2.15), [0, 0]);
  const [rising, dark] = frame(460, 4.3);
  assert.ok(rising > 0 && rising < 1);
  assert.equal(dark, 0);
  const [full, lit] = frame(460, 5.25);
  assert.equal(full, 1);
  assert.ok(lit > 0 && lit < 1);
  assert.deepEqual(frame(730, 13.7), [1, 1]);
  assert.deepEqual(frame(865, INTRO_END), [1, 1]);
  assert.deepEqual(frame(1000, INTRO_END), [1, 1]);
  assert.deepEqual(frame(1600, 2.15), [0, 0]);
  assert.deepEqual(frame(1600, INTRO_END), [1, 1]);
  assert.deepEqual(frame(2380, INTRO_END), [1, 1]);
  assert.deepEqual(frame(460, INTRO_END), [1, 1]);
  sky.dispose();
});

test('panorama tracks window proportions and preserves the phone landscape transition', () => {
  const sky = createAuroraBackground(THEMES.mint);
  const { uPanorama, uRidgeBlend, uSnowBlend } = sky.scene.children[0].material.uniforms;
  function frame(width, height, coarse) {
    sky.resize(width, height, 2, coarse);
    sky.update(30, INTRO_END);
    return [uPanorama.value, uRidgeBlend.value, uSnowBlend.value];
  }
  assert.deepEqual(frame(1440, 900, false), [1, 1, 1]);
  assert.deepEqual(frame(1440, 900, true), [1, 1, 1]);
  assert.deepEqual(frame(844, 390, false), [1, 1, 1]);
  assert.deepEqual(frame(844, 390, true), [0, 0, 0]);
  const [panorama, ridges, snow] = frame(432.5, 500, true);
  assert.equal(panorama, 0);
  assert.ok(Math.abs(ridges - 0.5) < 1e-8);
  assert.equal(snow, ridges);
  assert.deepEqual(frame(390, 844, true), [0, 1, 1]);
  assert.deepEqual(frame(390, 844, false), [0, 1, 1]);
  assert.ok(Math.abs(frame(890, 1000, false)[0] - 0.5) < 1e-8);
  assert.deepEqual(frame(1920, 1080, false), [1, 1, 1]);
  sky.dispose();
});

test('snow follows the projected root independently of rotation and clamps offscreen extremes', () => {
  const sky = createAuroraBackground(THEMES.rose);
  const { uFoot, uYaw } = sky.scene.children[0].material.uniforms;
  sky.resize(390, 844, 2);
  for (const [foot, expected] of [[0.31, 0.31], [0.17, 0.17], [0.43, 0.43], [-1, -0.25], [1, 0.54]]) {
    sky.update(0, INTRO_END, 0, 6.5, foot);
    assert.equal(uFoot.value, expected);
    assert.equal(uYaw.value, 6.5);
  }
  sky.dispose();
});
