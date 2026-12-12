import test from 'node:test';
import assert from 'node:assert/strict';
import {
  beatTime, BEAT_SECONDS, INTRO_OFFSET, PEAK_INTRO, PULSE, pulseLead, STAR_READY,
} from '../src/introTimeline.js';
import { STAR_Y } from '../src/scene/treeData.js';

test('the wave reaches the star on the musical accent before the guide appears', () => {
  const lead = pulseLead(STAR_Y);
  assert.ok(Math.abs(PULSE.base + lead / PULSE.duration * PULSE.span - STAR_Y) < 1e-8);
  assert.ok(Math.abs(BEAT_SECONDS - lead - 12.71) < 0.005);
  assert.equal(PEAK_INTRO - INTRO_OFFSET, 14.21);
  assert.ok(STAR_READY > PEAK_INTRO);
});

for (const fps of [24, 60, 120]) {
  test('syncs to the audio clock despite startup latency at ' + fps + ' fps', () => {
    let clock = 0;
    for (let frame = 1; frame <= 16 * fps; frame++) {
      const time = frame / fps;
      const audio = Math.max(0, time - 0.23);
      clock = beatTime(time, audio, clock, 1 / fps);
      if (clock >= BEAT_SECONDS) {
        assert.ok(Math.abs(audio - BEAT_SECONDS) <= 1 / fps);
        return;
      }
    }
    assert.fail('missed the beat');
  });
}

test('mute, late playback and pause never freeze or rewind the animation', () => {
  let clock = 0;
  for (let frame = 1; frame <= 16 * 60; frame++) {
    const t = frame / 60;
    const audio = t < 1 ? null : t < 5 ? t - 1 : t < 8 ? t - 0.2 : t < 10 ? 7.8 : null;
    const next = beatTime(t, audio, clock, 1 / 60);
    assert.ok(next > clock && next - clock < 0.02);
    clock = next;
  }
  assert.ok(Math.abs(clock - 16) < 1e-6);
});
