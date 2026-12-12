// One local sample per animation frame. Never persist data or change rendering.
export function createFrameStats(signal) {
  const phases = {};
  let previous = null;
  let phase;
  document.addEventListener('visibilitychange', () => { previous = null; }, { signal });
  return {
    sample(now, next) {
      if (!document.hidden && previous !== null && phase === next && now > previous) {
        const elapsed = now - previous;
        const stats = phases[next] ??= { frames: 0, durationMs: 0, over50ms: 0 };
        stats.frames++;
        stats.durationMs += elapsed;
        if (elapsed > 50) stats.over50ms++;
      }
      phase = next;
      previous = document.hidden ? null : now;
    },
    snapshot() {
      return Object.fromEntries(Object.entries(phases).map(([name, stats]) => [
        name, { ...stats, fps: Math.round(1000 * stats.frames / stats.durationMs) },
      ]));
    },
  };
}
