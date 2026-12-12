import { DEFAULT_CONFIG } from '../config.js';
import { galleryKeys } from '../routes.js';
import './gallery.css';

document.title = '八种颜色的冬天 · ' + DEFAULT_CONFIG.signature;
document.documentElement.lang = 'zh-CN';
const app = document.querySelector('#app');
app.className = 'winter';
app.innerHTML = `
  <div class="winter-sky" aria-hidden="true"><div class="winter-snow"></div></div>
  <main>
    <header>
      <svg class="winter-star" viewBox="0 0 224 40" fill="none" aria-hidden="true">
        <defs><linearGradient id="beam" gradientUnits="userSpaceOnUse" x2="224"><stop stop-color="currentColor" stop-opacity="0"/>
          <stop offset=".5" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </linearGradient></defs>
        <path d="M0 20H91M133 20H224" stroke="url(#beam)" stroke-width=".7"/>
        <g stroke="currentColor" stroke-width=".75">
          <path d="m112 1 2.6 15.8L127 20l-12.4 3.2L112 39l-2.6-15.8L97 20l12.4-3.2Z"/>
          <path d="m103 11 18 18m-18 0 18-18" opacity=".68"/>
          <circle cx="112" cy="20" r="10.5" stroke-dasharray="1 3" opacity=".7"/>
        </g>
        <path fill="currentColor" d="m112 9 1.5 9.5L121 20l-7.5 1.5L112 31l-1.5-9.5L103 20l7.5-1.5ZM82 17l2 3-2 3-2-3zm60 0 2 3-2 3-2-3z"/>
      </svg>
      <h1>八种颜色的冬天</h1>
      <p>凭直觉，选一颗星</p>
    </header>
    <nav aria-label="八颗星"></nav>
    <footer>愿你在这个冬天，得偿所愿。<span></span></footer>
  </main>`;
app.querySelector('footer span').textContent = DEFAULT_CONFIG.signature;

// Two-character hints let the visitor choose a hue before the reveal.
const hints = {
  r: { name: '初樱', color: '粉色', tint: '#ffa2c4', shade: '#cc407c', angle: -26 },
  i: { name: '冰川', color: '冰青色', tint: '#8be9ff', shade: '#0d9dc8', angle: 18 },
  l: { name: '丁香', color: '浅紫色', tint: '#d2bdfe', shade: '#8764bf', angle: -15 },
  g: { name: '琥珀', color: '金色', tint: '#ffdb84', shade: '#d68b1e', angle: 29 },
  m: { name: '薄荷', color: '薄荷绿', tint: '#87ffdb', shade: '#1eb595', angle: 20 },
  s: { name: '晚霞', color: '橘粉色', tint: '#ffa689', shade: '#e5553c', angle: -27 },
  c: { name: '月光', color: '银蓝色', tint: '#c9deff', shade: '#6688cf', angle: 13 },
  e: { name: '松林', color: '森林绿', tint: '#a0e7a3', shade: '#308043', angle: -19 },
};

function starGlass(index, angle) {
  // Keep the dust in each orb stable when the visitor returns to choose again.
  let seed = index + 88;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let dust = '';
  for (let n = 0; n < 112; n++) {
    const a = random() * 2 * Math.PI;
    const r = 12 + 41 * Math.sqrt(random());
    const x = (80 + Math.cos(a) * r).toFixed(1);
    const y = (80 + Math.sin(a) * r).toFixed(1);
    const size = (0.16 + random() ** 4 * 0.76).toFixed(2);
    const opacity = (0.25 + random() * 0.75).toFixed(2);
    dust += `<circle cx="${x}" cy="${y}" r="${size}" opacity="${opacity}"/>`;
  }
  return `<svg viewBox="0 0 160 160" aria-hidden="true">
    <g fill="none" stroke="currentColor">
      <circle cx="80" cy="80" r="61" stroke-opacity=".4" stroke-width=".55" stroke-dasharray="1 3"/>
      <path d="M29 56 A57 57 0 0 1 116 36 M129 109 A57 57 0 0 1 54 131" stroke-width=".7" opacity=".85"/>
      <ellipse cx="80" cy="80" rx="73" ry="21" transform="rotate(${angle} 80 80)" stroke-width=".6" opacity=".62"/>
      <g transform="rotate(${angle} 80 80)" fill="#fff4d6"><circle cx="7" cy="80" r="1.5"/><circle cx="153" cy="80" r="1"/></g>
    </g>
    <g fill="#fff">${dust}</g>
    <g transform="translate(80 80)" class="spark">
      <path d="M0-37 Q2-7 8-5 L28 0 8 5 Q2 8 0 37 Q-2 8-8 5 L-28 0 -8-5 Q-2-7 0-37Z" fill="none" stroke="currentColor" stroke-width=".9"/>
      <path d="M-15-16 0-4 15-16 4 0 15 16 0 4 -15 16 -4 0Z" fill="#fff" opacity=".76"/>
      <path d="M0-29 Q1.5-2 22 0 Q1.5 2 0 29 Q-2 2-22 0 Q-2-2 0-29Z" fill="#fffdf4"/>
    </g>
    <path d="M108 45l1.3 5.7L115 52l-5.7 1.3L108 59l-1.3-5.7L101 52l5.7-1.3Z M46 91l.9 3.1L50 95l-3.1.9L46 99l-.9-3.1L42 95l3.1-.9Z" fill="#fffddd"/>
  </svg>`;
}

const list = app.querySelector('nav');
galleryKeys.forEach((key, index) => {
  const { name, tint, shade, color, angle } = hints[key];
  const link = document.createElement('a');
  link.href = '?for=' + key + '&from=gallery';
  link.style.setProperty('--tint', tint);
  link.style.setProperty('--shade', shade);
  link.style.setProperty('--delay', -index * 1.7 + 's');
  link.setAttribute('aria-label', name + '，' + color);
  link.innerHTML = `<div class="glass">${starGlass(index, angle)}</div><span>${name}</span>`;
  list.append(link);
});

const snow = app.querySelector('.winter-snow');
for (let i = 0; i < 72; i++) {
  const dot = document.createElement('i');
  dot.style.left = Math.random() * 100 + '%';
  dot.style.top = Math.random() * 100 + '%';
  dot.style.animationDuration = 15 + Math.random() * 24 + 's';
  dot.style.animationDelay = -Math.random() * 38 + 's';
  snow.append(dot);
}
