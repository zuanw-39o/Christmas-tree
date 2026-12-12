import { renderClauses } from './codeOverlay.js';
import { createRandom, createTreeData, particleKind, STAR_Y } from '../scene/treeData.js';

// Draw once, using the same branches, ornaments and theme as the WebGL version.
function drawPoster(canvas, theme) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const data = createTreeData(theme);
  const random = createRandom(2412);
  const scale = 122;
  const centerY = 492;
  const color = (rgb) => 'rgb(' + rgb.map(v => Math.round(Math.min(1, v) * 255)).join(',') + ')';
  ctx.translate(500, centerY);
  ctx.globalCompositeOperation = 'lighter';
  function glow(x, y, radius, tint, alpha) {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, color(tint));
    fill.addColorStop(1, 'transparent');
    ctx.fillStyle = fill;
    ctx.globalAlpha = alpha;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  glow(0, 0, 500, theme.silver, 0.065);
  glow(0, -STAR_Y * scale, 104, theme.star, 0.46);
  ctx.fillStyle = '#ddeeff';
  for (let i = 0; i < 530; i++) {
    ctx.globalAlpha = 0.08 + random() * 0.58;
    const size = 1 + random() * 2;
    ctx.fillRect(random() * 980 - 490, random() * 940 - 470, size, size);
  }
  const { positions, colors, details } = data;
  for (let i = 0; i < data.count; i++) {
    const k = details[4 * i];
    if (k === particleKind.ring) continue;
    const z = positions[3 * i + 2];
    const x = positions[3 * i] * scale;
    const y = -positions[3 * i + 1] * scale + z * 8;
    const size = details[4 * i + 1] * 1.18;
    const tint = [colors[3 * i], colors[3 * i + 1], colors[3 * i + 2]];
    if (k === particleKind.blue && size > 3.5 && z > 0) glow(x, y, 19, tint, 0.5);
    ctx.fillStyle = color(tint);
    ctx.globalAlpha = z < -0.1 ? 0.18 : 0.82;
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
  canvas.hidden = false;
}

export function showStaticCard(app, config, audio) {
  app.className = 'static-card';
  app.style.setProperty('--gate-accent', config.theme.gateAccent);
  app.innerHTML = `
    <article>
      <p class="card-to"></p>
      <h1></h1>
      <canvas width="1000" height="1000" hidden aria-label="圣诞树"></canvas>
      <p class="card-wish"></p>
      <footer></footer>
      <button type="button" class="card-music" aria-label="背景音乐"></button>
    </article>`;
  const find = (selector) => app.querySelector(selector);
  find('.card-to').textContent = config.recipient ? 'To：' + config.recipient : '';
  renderClauses(find('h1'), config.gateHeadline);
  renderClauses(find('.card-wish'), config.burstWish || 'Merry Christmas');
  find('footer').textContent = config.signature;
  const button = find('.card-music');
  function setMusic(playing) {
    button.textContent = playing ? '暂停音乐' : '播放音乐';
    button.setAttribute('aria-pressed', String(playing));
  }
  button.addEventListener('click', async () => {
    await audio.toggle();
    setMusic(audio.playing);
  });
  setMusic(audio.playing);
  try {
    drawPoster(find('canvas'), config.theme);
  } catch (error) {
    console.warn('Static tree unavailable, keeping text greeting.', error);
  }
  return setMusic;
}
