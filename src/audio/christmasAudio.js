// Eight bars of a warm, original bell melody over a rolling piano accompaniment,
// pre-rendered into a seamless looping PCM WAV played via native <audio> so it
// works reliably on iOS Safari (even with the mute switch on) and WeChat WebView.
const BEAT = 60 / 88;
const BAR = 3;
const SAMPLE_RATE = 24000;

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
    beat: bar * BAR + step * 0.5, pitch: chord[note], length: 0.85, bell: false,
  })),
  ...melody.map(([beat, pitch, length]) => ({ beat: bar * BAR + beat, pitch, length, bell: true })),
]).sort((a, b) => a.beat - b.beat);

function renderLoopWavBlob() {
  const loopSeconds = score.length * BAR * BEAT;
  const totalSamples = Math.round(loopSeconds * SAMPLE_RATE);
  const dry = new Float32Array(totalSamples);
  const tau = Math.PI * 2;

  for (const { beat, pitch, length, bell } of events) {
    const startSample = Math.floor(beat * BEAT * SAMPLE_RATE);
    const fundamental = 440 * 2 ** ((pitch - 69) / 12);
    const partials = bell
      ? [[1, 0.22, 1.0], [2, 0.068, 0.65], [3.01, 0.028, 0.40], [5.03, 0.011, 0.22]]
      : [[1, 0.145, 1.0], [2, 0.052, 0.58], [3, 0.018, 0.34]];
    const attack = bell ? 0.008 : 0.018;
    const baseTail = 0.55 + length * BEAT;
    const noteDuration = 0.15 + baseTail;
    const noteSamples = Math.min(totalSamples, Math.ceil(noteDuration * SAMPLE_RATE));

    for (let i = 0; i < noteSamples; i++) {
      const t = i / SAMPLE_RATE;
      const attackEnv = t < attack ? t / attack : 1;
      let sample = 0;
      for (const [ratio, peak, decay] of partials) {
        const tauDecay = Math.max(0.08, (baseTail * decay) / 3.6);
        const env = attackEnv * Math.exp(-t / tauDecay);
        if (env < 0.0005) continue;
        sample += Math.sin(tau * fundamental * ratio * t) * peak * env;
      }
      dry[(startSample + i) % totalSamples] += sample;
    }
  }

  // Gentle circular 2-tap ambient shimmer so the loop stays lush and seamless.
  const delay1 = Math.round(0.24 * SAMPLE_RATE);
  const delay2 = Math.round(0.41 * SAMPLE_RATE);
  const wet = new Float32Array(totalSamples);
  let peak = 0.001;
  for (let i = 0; i < totalSamples; i++) {
    const v = dry[i]
      + dry[(i - delay1 + totalSamples) % totalSamples] * 0.22
      + dry[(i - delay2 + totalSamples) % totalSamples] * 0.13;
    wet[i] = v;
    const a = Math.abs(v);
    if (a > peak) peak = a;
  }

  // Normalize to ~-3 dBFS so phone speakers are clear, warm, and never clip.
  const scale = 0.72 / peak;
  const dataBytes = totalSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, wet[i] * scale));
    view.setInt16(offset, Math.round(clamped * 32767), true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function createChristmasAudio() {
  let element;
  let blobUrl;
  let disposed = false;
  let fadeRaf = 0;
  let generation = 0;

  function ensureElement() {
    if (element || disposed) return element;
    if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      return null;
    }
    const blob = renderLoopWavBlob();
    blobUrl = URL.createObjectURL(blob);
    element = document.createElement('audio');
    element.src = blobUrl;
    element.loop = true;
    element.preload = 'auto';
    element.volume = 0.85;
    element.setAttribute('playsinline', '');
    element.setAttribute('webkit-playsinline', '');
    element.setAttribute('x5-playsinline', '');
    return element;
  }

  // Pre-synthesize the small WAV buffer on startup so clicking "点击点亮" calls
  // element.play() immediately inside the synchronous user gesture stack.
  ensureElement();

  function cancelFade() {
    if (fadeRaf) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = 0;
    }
  }

  function fadeVolume(from, to, durationMs, onDone) {
    cancelFade();
    if (!element) {
      onDone?.();
      return;
    }
    const startAt = performance.now();
    element.volume = from;
    function step(now) {
      if (!element || disposed) return;
      const t = Math.min(1, (now - startAt) / durationMs);
      element.volume = from + (to - from) * t;
      if (t < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = 0;
        onDone?.();
      }
    }
    fadeRaf = requestAnimationFrame(step);
  }

  function configureAudioSession() {
    try {
      if ('audioSession' in navigator && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Ignore on browsers without AudioSession API.
    }
  }

  let active = false;

  function isPlaying() {
    return active && Boolean(element && !element.paused && !element.ended);
  }

  async function play() {
    if (disposed) return false;
    const el = ensureElement();
    if (!el) return false;
    if (isPlaying()) return true;

    const change = ++generation;
    cancelFade();
    configureAudioSession();
    el.muted = false;
    el.volume = 0.08;

    try {
      const playPromise = el.play();
      if (playPromise) await playPromise;
      if (change === generation && !disposed) {
        active = true;
        fadeVolume(0.08, 0.88, 360);
        return !el.paused;
      }
      return false;
    } catch {
      if (change === generation && el) {
        active = false;
        el.pause();
      }
      return false;
    }
  }

  function pause() {
    generation++;
    active = false;
    if (!element) return;
    const el = element;
    const currentVolume = el.volume;
    fadeVolume(currentVolume, 0, 140, () => {
      if (!active) el.pause();
    });
  }

  return {
    get playing() {
      return isPlaying();
    },
    play,
    async toggle() {
      if (disposed) return false;
      if (isPlaying()) {
        pause();
        return false;
      }
      return play();
    },
    dispose() {
      disposed = true;
      generation++;
      cancelFade();
      if (element) {
        element.pause();
        element.removeAttribute('src');
        element.load();
        element = undefined;
      }
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
        blobUrl = undefined;
      }
    },
  };
}
