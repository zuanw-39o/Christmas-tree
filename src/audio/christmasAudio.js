// Eight bars of a slow, original bell melody over a rolling piano accompaniment.
const BEAT = 60 / 88;
const BAR = 3;
const score = [
  { chord: [48, 55, 60, 64], melody: [[0, 76, 1], [1, 79, 0.5], [1.5, 81, 0.5], [2, 79, 1]] },
  { chord: [45, 52, 57, 60], melody: [[0, 76, 1.5], [1.5, 72, 0.5], [2, 74, 1]] },
  { chord: [41, 48, 53, 57], melody: [[0, 77, 1], [1, 76, 0.5], [1.5, 74, 0.5], [2, 72, 1]] },
  { chord: [43, 50, 55, 59], melody: [[0, 71, 1], [1, 74, 1], [2, 79, 1]] },
  { chord: [40, 48, 55, 60], melody: [[0, 84, 1.5], [1.5, 83, 0.5], [2, 79, 1]] },
  { chord: [41, 48, 53, 57], melody: [[0, 81, 1], [1, 76, 0.5], [1.5, 77, 0.5], [2, 74, 1]] },
  { chord: [43, 50, 55, 59], melody: [[0, 74, 0.75], [0.75, 76, 0.25], [1, 79, 1], [2, 71, 1]] },
  { chord: [48, 55, 60, 64], melody: [[0, 72, 2.2], [2.5, 79, 0.45]] },
];

const arpeggio = [0, 1, 2, 3, 2, 1];
const events = score.flatMap(({ chord, melody }, bar) => [
  ...arpeggio.map((note, step) => ({
    beat: bar * BAR + step * 0.5, pitch: chord[note], length: 0.83, bell: false,
  })),
  ...melody.map(([beat, pitch, length]) => ({ beat: bar * BAR + beat, pitch, length, bell: true })),
]).sort((a, b) => a.beat - b.beat);

function playNote(context, output, time, { pitch, length, bell }) {
  const fundamental = 440 * 2 ** ((pitch - 69) / 12);
  const partials = bell
    ? [[1, 0.092, 1], [2, 0.026, 0.68], [3.01, 0.011, 0.42], [5.03, 0.0045, 0.22]]
    : [[1, 0.060, 1], [2, 0.021, 0.60], [3, 0.008, 0.35]];
  const tail = 0.48 + length * BEAT;
  for (const [ratio, peak, decay] of partials) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const end = time + 0.13 + tail * decay;
    oscillator.frequency.value = fundamental * ratio;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + (bell ? 0.009 : 0.019));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain).connect(output);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(end + 0.02);
  }
}

export function createChristmasAudio() {
  let context;
  let bus;
  let timer;
  let requested = false;
  let generation = 0;
  let disposed = false;

  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    if (!bus) return;
    const oldBus = bus;
    const now = context.currentTime;
    oldBus.gain.cancelScheduledValues(now);
    oldBus.gain.setTargetAtTime(0, now, 0.065);
    window.setTimeout(() => oldBus.disconnect(), 450);
    bus = undefined;
  }

  function start() {
    bus = context.createGain();
    bus.gain.setValueAtTime(0, context.currentTime);
    bus.gain.setTargetAtTime(0.46, context.currentTime, 0.14);
    bus.connect(context.destination);
    let cycle = context.currentTime + 0.055;
    let next = 0;
    function schedule() {
      const now = context.currentTime;
      while (cycle + events[next].beat * BEAT < now + 0.23) {
        const event = events[next];
        const time = cycle + event.beat * BEAT;
        if (time >= now - 0.02) playNote(context, bus, Math.max(time, now), event);
        next++;
        if (next === events.length) {
          next = 0;
          cycle += score.length * BAR * BEAT;
        }
      }
    }
    schedule();
    timer = window.setInterval(schedule, 70);
  }

  async function play() {
    if (disposed) return false;
    if (bus) return true;
    const change = ++generation;
    requested = true;
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) {
      requested = false;
      return false;
    }
    try {
      context ??= new Audio();
      if (context.state !== 'running') {
        await context.resume();
      }
      if (change === generation && context.state === 'running' && !bus) {
        start();
      } else if (change === generation && context.state !== 'running') {
        requested = false;
      }
    } catch {
      if (change === generation) {
        requested = false;
        stop();
      }
    }
    return Boolean(bus);
  }

  return {
    get playing() { return Boolean(bus); },
    play,
    async toggle() {
      if (disposed) return false;
      if (requested || bus) {
        generation++;
        requested = false;
        stop();
        return false;
      }
      return play();
    },
    dispose() {
      disposed = true;
      generation++;
      requested = false;
      stop();
      if (context) void context.close().catch(() => {});
    },
  };
}
