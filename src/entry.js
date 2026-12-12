import { route } from './routes.js';

const view = route(location.search);
if (view === 'gallery') {
  import('./ui/gallery.js');
} else {
  import('./main.js').then(() => {
    if (view !== 'publicTree') return;
    const back = document.createElement('a');
    back.className = 'gallery-back';
    back.href = '?gallery=1';
    back.textContent = '‹  重选颜色';
    back.setAttribute('aria-label', '返回八种颜色的冬天');
    document.querySelector('#app').after(back);
  });
}
