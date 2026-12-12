import trackUrl from '../assets/christmas-eve.mp3';

// Native <audio loop playsinline> backed by the trimmed seamless MP3 track so
// playback unlocks reliably inside iOS Safari (including hardware mute mode)
// and WeChat WebView while staying synchronized with the intro beat drop.
export function createChristmasAudio({ onStateChange } = {}) {
  let element;
  let disposed = false;
  let fadeRaf = 0;
  let generation = 0;
  let active = false;

  function handleNativePlay() {
    if (disposed) return;
    active = true;
    if (element && element.volume < 0.1) {
      element.volume = 0.92;
    }
    onStateChange?.(true);
  }

  function handleNativePause() {
    if (disposed) return;
    active = false;
    cancelFade();
    onStateChange?.(false);
  }

  function ensureElement() {
    if (element || disposed) return element;
    if (typeof document === 'undefined') return null;

    element = document.createElement('audio');
    element.src = trackUrl;
    element.loop = true;
    element.preload = 'auto';
    element.volume = 0.88;
    element.setAttribute('playsinline', '');
    element.setAttribute('webkit-playsinline', '');
    element.setAttribute('x5-playsinline', '');
    element.addEventListener('play', handleNativePlay);
    element.addEventListener('pause', handleNativePause);
    return element;
  }

  // Pre-buffer the track on startup so tapping "点亮" calls element.play()
  // immediately inside the synchronous user gesture stack.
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
    el.volume = 0.14;

    try {
      const playPromise = el.play();
      if (playPromise) await playPromise;
      if (change === generation && !disposed) {
        active = true;
        fadeVolume(0.14, 0.92, 320);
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
    get playbackTime() {
      return isPlaying() ? element.currentTime : null;
    },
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
        element.removeEventListener('play', handleNativePlay);
        element.removeEventListener('pause', handleNativePause);
        element.pause();
        element.removeAttribute('src');
        element.load();
        element = undefined;
      }
    },
  };
}
