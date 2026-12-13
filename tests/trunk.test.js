import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import { THEMES } from '../src/config.js';
import { BURST_DURATION, cue, INTRO_END } from '../src/introTimeline.js';
import { createTreeSystem } from '../src/scene/treeSystem.js';

test('trunk shading follows growth, vanishes in the galaxy and returns with the particles', () => {
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const tree = createTreeSystem(scene, THEMES.lavender);
  const core = scene.getObjectByName('trunkCore');
  const light = core.material.uniforms.uRootLight;
  tree.update(0, cue.copper, camera);
  assert.equal(core.visible, false);
  tree.update(1, cue.copper + 0.2, camera);
  assert.ok(core.visible && light.value > 0 && light.value < 1);
  tree.update(20, INTRO_END, camera);
  assert.equal(light.value, 1);
  assert.equal(tree.startBurst(20, INTRO_END), true);
  for (const elapsed of [0.6, 5, BURST_DURATION - 1]) {
    tree.update(20 + elapsed, INTRO_END, camera);
    assert.equal(core.visible, false);
    assert.equal(light.value, 0);
  }
  tree.update(20 + BURST_DURATION - 0.3, INTRO_END, camera);
  assert.ok(core.visible && light.value > 0 && light.value < 1);
  tree.update(20 + BURST_DURATION, INTRO_END, camera);
  assert.equal(light.value, 1);
  tree.dispose();
  assert.equal(scene.children.length, 0);
});

test('all trunk tints preserve finite positive RGB values', () => {
  for (const theme of Object.values(THEMES)) {
    const tint = theme.trunkTint ?? [1, 1, 1];
    assert.equal(tint.length, 3);
    assert.ok(tint.every((v, i) => v > 0 && Number.isFinite(v * theme.copper[i])));
  }
});
