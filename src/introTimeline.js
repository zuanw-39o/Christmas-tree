export const INTRO_END = 15;
export const BURST_DURATION = 5.5;
export const PULSE_INTERVAL = 18;
export const STAR_READY = 11.15;

export const cue = Object.freeze({
  wind: 1.0,
  rise: 2.3,
  silver: 4.5,
  gold: 5.55,
  blue: 7.0,
  ruby: 7.85,
  copper: 8.85,
  star: 9.8,
  aurora: 12.0,
  greeting: 12.55,
});

export const lineTimes = [
  0, 0.58, 0.86, cue.wind, cue.rise, cue.silver, cue.gold, cue.blue,
  cue.ruby, cue.copper, cue.star, cue.aurora, cue.greeting,
];

export function visibleLineCount(time) {
  return lineTimes.filter((start) => time >= start).length;
}

export function burstFrame(elapsed) {
  if (elapsed < 0 || elapsed >= BURST_DURATION) return { state: 'idle', progress: 0 };
  const state = elapsed < 1.18 ? 'burst' : elapsed < 2.55 ? 'vortex' : 'reassembling';
  return { state, progress: elapsed / BURST_DURATION };
}
