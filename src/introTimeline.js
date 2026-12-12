export const INTRO_END = 16.6;
export const BURST_DURATION = 11.0;
export const PULSE_INTERVAL = 18;
export const INTRO_OFFSET = 0.75;
export const BEAT_SECONDS = 14.21;
export const PEAK_INTRO = INTRO_OFFSET + BEAT_SECONDS;
export const PULSE = Object.freeze({ base: -3.9, span: 8.1, duration: 1.72 });

export function pulseLead(starY) {
  return (starY - PULSE.base) / PULSE.span * PULSE.duration;
}

// Prefer the track for the scheduled wave. Keep a monotonic, bounded fallback
// if playback is blocked, paused, restarted late or interrupted by buffering.
export function beatTime(elapsed, mediaTime, previous, delta) {
  const inSync = Number.isFinite(mediaTime) && Math.abs(mediaTime - elapsed) <= 0.45;
  const target = inSync ? mediaTime : elapsed;
  const next = previous + delta;
  // Limit corrections to 10% of frame time, so a stalled track cannot freeze the intro.
  const limit = delta * 0.10;
  return next + Math.max(-limit, Math.min(limit, target - next));
}

export const cue = Object.freeze({
  wind: 0.9,
  rise: 1.9,
  silver: 3.6,
  gold: 5.0,
  blue: 6.9,
  ruby: 8.5,
  copper: 9.8,
  star: 10.7,
  aurora: 11.6,
  greeting: 14.3,
});

export const STAR_READY = PEAK_INTRO + 0.12;

export const lineTimes = [
  0, 0.5, 0.76, cue.wind, cue.rise, cue.silver, cue.gold, cue.blue,
  cue.ruby, cue.copper, cue.star, cue.aurora, cue.greeting,
];

export function visibleLineCount(time) {
  return lineTimes.filter((start) => time >= start).length;
}

export function burstFrame(elapsed) {
  if (elapsed < 0 || elapsed >= BURST_DURATION) return { state: 'idle', progress: 0 };
  const state = elapsed < 2.45 ? 'burst' : elapsed < 8.35 ? 'vortex' : 'reassembling';
  return { state, progress: elapsed / BURST_DURATION };
}
