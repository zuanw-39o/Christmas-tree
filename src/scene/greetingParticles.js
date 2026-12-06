import { cue, INTRO_END } from '../introTimeline.js';
import { createRandom } from './treeData.js';

const ART_WIDTH = 720;
const WIDE_ART_HEIGHT = 208;
const NARROW_ART_HEIGHT = 395;
const scriptFace = "'Snell Roundhand', 'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', cursive";
const defaultPalette = ['#fff3cf', '#ffdca0', '#f8f2dd', '#a4ddd9'];

function sampleGreeting(wide, artHeight, paletteLength) {
  const source = document.createElement('canvas');
  source.width = ART_WIDTH;
  source.height = artHeight;
  const context = source.getContext('2d', { willReadFrequently: true });
  context.fillStyle = '#fff';
  context.strokeStyle = '#fff';
  context.textAlign = 'center';
  context.lineCap = 'round';

  function writeText(text, size, x, y, maxWidth) {
    context.font = `${size}px ${scriptFace}`;
    const measured = context.measureText(text).width;
    if (measured > maxWidth) context.font = `${Math.floor(size * maxWidth / measured)}px ${scriptFace}`;
    context.lineJoin = 'round';
    context.lineWidth = wide ? 1.4 : 2.0;
    context.strokeText(text, x, y);
    context.fillText(text, x, y);
  }

  if (wide) {
    writeText('Merry Christmas', 112, ART_WIDTH / 2, 135, 680);
  } else {
    writeText('Merry', 145, 336, 145, 525);
    writeText('Christmas', 138, 363, 291, 663);
    context.lineWidth = 3.2;
    context.beginPath();
    context.moveTo(159, 338);
    context.bezierCurveTo(278, 344, 468, 320, 549, 333);
    context.bezierCurveTo(605, 343, 552, 365, 498, 358);
    context.stroke();
  }

  const pixels = context.getImageData(0, 0, ART_WIDTH, artHeight).data;
  const random = createRandom(231220);
  const particles = [];
  const step = 2;
  for (let row = 1; row <= artHeight - step; row += step) {
    for (let column = 1; column <= ART_WIDTH - step; column += step) {
      const x = column + Math.floor(random() * step);
      const y = row + Math.floor(random() * step);
      const alpha = pixels[4 * (y * ART_WIDTH + x) + 3] / 255;
      if (alpha < 0.16) continue;
      const bright = random();
      particles.push({
        x, y, alpha, phase: random() * Math.PI * 2,
        size: (wide ? 0.45 : 0.62) + bright * (wide ? 0.78 : 0.92),
        tint: Math.floor(random() ** 1.24 * paletteLength),
        spark: bright > (wide ? 0.981 : 0.972),
        order: (x + random() * 11 + 0.046 * y) / (ART_WIDTH + 25),
      });
    }
  }
  return particles.sort((a, b) => a.order - b.order);
}

function createSpark() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const context = sprite.getContext('2d');
  const glow = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, '#fffaf0');
  glow.addColorStop(0.18, 'rgba(255, 217, 161, 0.60)');
  glow.addColorStop(0.48, 'rgba(255, 194, 120, 0.17)');
  glow.addColorStop(1, 'rgba(255, 194, 120, 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 32, 32);
  return sprite;
}

export function createGreeting(canvas, theme = {}) {
  const palette = theme.greetingPalette?.length ? theme.greetingPalette : defaultPalette;
  const context = canvas.getContext('2d');
  const sprite = createSpark();
  const layouts = new Map();
  let particles = [];
  let width = 1;
  let height = 1;
  let scale = 1;
  let left = 0;
  let top = 0;
  let lastTime = -1;
  let lastIntro = -1;

  return {
    resize(w, h, dpr, wide) {
      const artHeight = wide ? WIDE_ART_HEIGHT : NARROW_ART_HEIGHT;
      if (!layouts.has(wide)) layouts.set(wide, sampleGreeting(wide, artHeight, palette.length));
      particles = layouts.get(wide);
      width = w;
      height = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const artWidth = wide ? Math.min(w * 0.285, 447) : Math.min(w * 0.76, h * 0.40, 356);
      scale = artWidth / ART_WIDTH;
      left = wide ? w - artWidth - Math.max(18, Math.min(w * 0.035, 64)) : (w - artWidth) / 2;
      top = h * (wide ? 0.48 : 0.835) - artHeight * scale * 0.50;
      lastTime = -1;
    },
    render(time, intro, immediate = false) {
      if (!immediate && lastTime >= 0) {
        if (time - lastTime < 1 / 42 && Math.abs(intro - lastIntro) < 0.045) return;
        if (intro <= cue.greeting && lastIntro <= cue.greeting) return;
      }
      lastTime = time;
      lastIntro = intro;
      context.clearRect(0, 0, width, height);
      if (intro <= cue.greeting) return;

      const progress = (intro - cue.greeting) / (INTRO_END - cue.greeting);
      const dotScale = Math.min(1.28, Math.max(0.68, scale * 2.30));
      for (const particle of particles) {
        const age = progress - particle.order;
        if (age < 0) break;
        const reveal = Math.min(1, age * 42);
        const ink = progress < 1 ? Math.exp(-age * 66) : 0;
        const twinkle = 0.74 + 0.26 * Math.sin(time * 2.55 + particle.phase);
        const x = left + (particle.x + Math.cos(particle.phase) * ink * 7) * scale;
        const y = top + (particle.y + Math.sin(particle.phase) * ink * 9) * scale;
        const dot = particle.size * dotScale * (1 + ink * 0.45);
        context.globalAlpha = Math.min(1, particle.alpha * reveal * (0.40 + twinkle * 0.48 + ink * 0.48));
        context.fillStyle = palette[particle.tint];
        context.fillRect(x - dot / 2, y - dot / 2, dot, dot);
        if (particle.spark || ink > 0.48) {
          const glow = (5.5 + 5.0 * twinkle + 7.5 * ink) * dotScale;
          context.globalAlpha = reveal * (0.16 + 0.36 * twinkle + ink * 0.26);
          context.drawImage(sprite, x - glow / 2, y - glow / 2, glow, glow);
        }
      }
      context.globalAlpha = 1;
    },
  };
}
