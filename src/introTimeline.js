export const INTRO_END = 16.6;
export const BURST_DURATION = 11.0;
export const PULSE_INTERVAL = 18;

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

export const STAR_READY = cue.greeting;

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
