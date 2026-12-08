import { cue, INTRO_END } from '../introTimeline.js';
import { CHRISTMAS_PATH, MERRY_PATH } from './greetingPaths.js';
import { createRandom } from './treeData.js';

const ART_WIDTH = 720;
const WIDE_ART_HEIGHT = 208;
const NARROW_ART_HEIGHT = 395;
const defaultPalette = ['#fff3cf', '#ffdca0', '#f8f2dd', '#a4ddd9'];

function drawPathWord(context, pathObj, path2d, x, baselineY, scale, strokePx) {
  context.save();
  context.translate(x, baselineY - pathObj.baselineY * scale);
  context.scale(scale, scale);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.lineWidth = strokePx / scale;
  context.fill(path2d);
  context.stroke(path2d);
  context.restore();
}

function sampleGreeting(wide, artHeight, paletteLength) {
  const source = document.createElement('canvas');
  source.width = ART_WIDTH;
  source.height = artHeight;
  const context = source.getContext('2d', { willReadFrequently: true });
  context.fillStyle = '#fff';
  context.strokeStyle = '#fff';
  context.lineCap = 'round';
  context.lineJoin = 'round';

  const merry2d = new Path2D(MERRY_PATH.d);
  const xmas2d = new Path2D(CHRISTMAS_PATH.d);

  if (wide) {
    const scale = 1.42;
    const gap = 38;
    const totalW = (MERRY_PATH.width + CHRISTMAS_PATH.width) * scale + gap;
    const startX = (ART_WIDTH - totalW) / 2;
    const baselineY = 128;
    drawPathWord(context, MERRY_PATH, merry2d, startX, baselineY, scale, 1.45);
    drawPathWord(
      context,
      CHRISTMAS_PATH,
      xmas2d,
      startX + MERRY_PATH.width * scale + gap,
      baselineY,
      scale,
      1.45,
    );
  } else {
    const merryScale = 1.92;
    const xmasScale = 2.02;
    const merryX = (ART_WIDTH - MERRY_PATH.width * merryScale) / 2;
    const xmasX = (ART_WIDTH - CHRISTMAS_PATH.width * xmasScale) / 2;
    drawPathWord(context, MERRY_PATH, merry2d, merryX, 144, merryScale, 2.05);
    drawPathWord(context, CHRISTMAS_PATH, xmas2d, xmasX, 276, xmasScale, 2.05);

    context.lineWidth = 2.6;
    context.beginPath();
    context.moveTo(154, 336);
    context.bezierCurveTo(276, 342, 468, 318, 550, 331);
    context.bezierCurveTo(606, 341, 554, 362, 500, 355);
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
        size: (wide ? 0.44 : 0.56) + bright * (wide ? 0.72 : 0.84),
        tint: Math.floor(random() ** 1.24 * paletteLength),
        spark: bright > (wide ? 0.980 : 0.972),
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
      const artWidth = wide
        ? Math.min(w * 0.275, 430)
        : Math.min(w * 0.66, h * (h < 720 ? 0.285 : 0.33), 296);
      scale = artWidth / ART_WIDTH;
      left = wide ? w - artWidth - Math.max(18, Math.min(w * 0.035, 64)) : (w - artWidth) / 2;
      const yRatio = wide
        ? 0.48
        : h < 780
          ? 0.812 + 0.023 * Math.max(0, (h - 640) / 140)
          : 0.835;
      top = h * yRatio - artHeight * scale * 0.50;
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
      const dotScale = Math.min(1.24, Math.max(0.66, scale * 2.25));
      for (const particle of particles) {
        const age = progress - particle.order;
        if (age < 0) break;
        const reveal = Math.min(1, age * 42);
        const ink = progress < 1 ? Math.exp(-age * 66) : 0;
        const twinkle = 0.74 + 0.26 * Math.sin(time * 2.55 + particle.phase);
        const x = left + (particle.x + Math.cos(particle.phase) * ink * 7) * scale;
        const y = top + (particle.y + Math.sin(particle.phase) * ink * 9) * scale;
        const dot = particle.size * dotScale * (1 + ink * 0.45);
        context.globalAlpha = Math.min(1, particle.alpha * reveal * (0.42 + twinkle * 0.48 + ink * 0.46));
        context.fillStyle = palette[particle.tint];
        context.fillRect(x - dot / 2, y - dot / 2, dot, dot);
        if (particle.spark || ink > 0.48) {
          const glow = (5.0 + 4.8 * twinkle + 7.2 * ink) * dotScale;
          context.globalAlpha = reveal * (0.16 + 0.34 * twinkle + ink * 0.26);
          context.drawImage(sprite, x - glow / 2, y - glow / 2, glow, glow);
        }
      }
      context.globalAlpha = 1;
    },
  };
}
