import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { galleryKeys, route } from '../src/routes.js';
import { THEMES, RECIPIENTS } from '../src/config.js';
import { createTreeData } from '../src/scene/treeData.js';

test('only the gallery entry opens the collection', () => {
  assert.equal(route('?gallery=1'), 'gallery');
  for (const query of ['', '?gallery=0', '?for=c', '?for=demo&gallery=1',
    '?for=demo&from=gallery', '?gallery=1&to=Test', '?for=i&to=Test&from=gallery']) {
    assert.equal(route(query), 'tree');
  }
});

test('only a public selection without a recipient offers a return to the stars', () => {
  for (const key of galleryKeys) {
    const direct = '?for=' + key;
    assert.equal(route(direct), 'tree');
    assert.equal(route(direct + '&gallery=1'), 'tree');
    assert.equal(route(direct + '&from=gallery&to=Test'), 'tree');
    assert.equal(route(direct + '&from=gallery'), 'publicTree');
  }
});

test('eight public routes have a unique theme, archived preview and finite particle colors', () => {
  assert.equal(galleryKeys.length, 8);
  const themes = new Set();
  for (const key of galleryKeys) {
    const preset = RECIPIENTS[key];
    assert.deepEqual(Object.keys(preset), ['theme']);
    themes.add(preset.theme);
    const file = new URL('../src/assets/gallery/' + key + '.webp', import.meta.url);
    assert.ok(statSync(file).size > 0);
    const data = createTreeData(THEMES[preset.theme]);
    assert.equal(data.count, 35470);
    assert.ok(data.colors.every(Number.isFinite));
  }
  assert.equal(themes.size, 8);
});
