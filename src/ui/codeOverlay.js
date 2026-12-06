import { visibleLineCount } from '../introTimeline.js';

const source = [
  '// Christmas Eve',
  'const tree = new Pine();',
  '',
  'const wind = dust.drift();',
  'await wind.rise();',
  'silver.grow(tree);',
  'gold.weave(garland);',
  'blue.light(bulbs);',
  'ruby.hang(ornaments);',
  'copper.grow(trunk);',
  'tree.tip = star();',
  'sky.wake(aurora);',
  'dust.write(greeting);',
];

function highlight(code, line) {
  const tokens = /(?<comment>\/\/.*)|(?<keyword>\b(?:const|new|await)\b)|(?<constructor>\bPine\b)|(?<method>\b\w+(?=\())|(?<object>\b\w+(?=\.))|(?<variable>\b\w+\b)|(?<punctuation>[^\w\s])|\s+/g;
  for (const match of line.matchAll(tokens)) {
    const kind = Object.keys(match.groups).find((name) => match.groups[name] !== undefined);
    if (!kind) {
      code.append(match[0]);
      continue;
    }
    const span = document.createElement('span');
    span.className = `token-${kind}`;
    span.textContent = match[0];
    code.append(span);
  }
}

export function createCodeOverlay(
  container,
  {
    toggleMusic,
    toggleMinimal,
    onLaunch,
    signature = '',
    recipient = '',
    gateHeadline = '雪落成冬，树亮成星，愿你平安顺遂',
    gateButtonText = '点亮',
    showGate = true,
    theme = {},
  },
) {
  if (theme.gateAccent) container.style.setProperty('--gate-accent', theme.gateAccent);
  if (theme.gateGlow) container.style.setProperty('--gate-glow', theme.gateGlow);
  if (theme.gateBg) container.style.setProperty('--gate-bg', theme.gateBg);

  const overlay = document.createElement('div');
  overlay.className = 'noel-ui';
  overlay.innerHTML = `
    <section class="code-panel" aria-labelledby="code-title">
      <div class="code-heading">
        <h1 id="code-title">noel.js</h1>
        <span class="code-rule" aria-hidden="true"></span>
      </div>
      <ol class="code-lines"></ol>
    </section>
    <div class="noel-controls" role="group" aria-label="场景控制">
      <button type="button" class="music-toggle" aria-pressed="false">开启音乐</button>
      <button type="button" class="minimal-toggle" aria-pressed="false">极简视野</button>
    </div>
    <svg class="star-guide" viewBox="0 0 98 61" aria-hidden="true">
      <path d="M94 7 C72 0 59 33 33 39 Q18 43 5 37 M16 30 Q10 34 4 37 Q9 41 14 47" />
    </svg>
    <section class="intro-gate" aria-label="开启圣诞树">
      <p class="gate-recipient" aria-hidden="true"></p>
      <p class="gate-title"></p>
      <button type="button" class="gate-button">点亮</button>
      <p class="gate-hint">打开声音，效果更好</p>
    </section>
    <footer class="noel-signature" aria-label="署名"></footer>
  `;
  const panel = overlay.querySelector('.code-panel');
  const list = overlay.querySelector('.code-lines');
  const lines = source.map((line, index) => {
    const row = document.createElement('li');
    row.className = 'code-line';
    row.setAttribute('aria-hidden', 'true');
    const number = document.createElement('span');
    number.className = 'line-number';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(index + 1).padStart(2, '0');
    const code = document.createElement('code');
    highlight(code, line);
    row.append(number, code);
    list.append(row);
    return row;
  });
  const musicButton = overlay.querySelector('.music-toggle');
  musicButton.addEventListener('click', toggleMusic);
  const minimalButton = overlay.querySelector('.minimal-toggle');
  minimalButton.addEventListener('click', toggleMinimal);
  const guide = overlay.querySelector('.star-guide');
  const gate = overlay.querySelector('.intro-gate');
  const gateRecipient = overlay.querySelector('.gate-recipient');
  const gateTitle = overlay.querySelector('.gate-title');
  const gateButton = overlay.querySelector('.gate-button');
  if (recipient) {
    gateRecipient.textContent = `To ${recipient}`;
    gateRecipient.removeAttribute('aria-hidden');
    gateRecipient.classList.add('is-visible');
  }
  gateTitle.textContent = gateHeadline;
  gateButton.textContent = gateButtonText;
  gateButton.addEventListener('click', () => onLaunch?.());
  const signatureNode = overlay.querySelector('.noel-signature');
  if (signature) {
    signatureNode.textContent = signature;
    signatureNode.classList.add('is-visible');
  }
  if (showGate) {
    container.classList.add('is-waiting');
  } else {
    gate.setAttribute('aria-hidden', 'true');
  }

  const feedback = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  feedback.classList.add('hover-feedback');
  feedback.setAttribute('aria-hidden', 'true');
  feedback.innerHTML = `
    <path class="hover-leader" />
    <circle class="hover-dot" r="2" />
    <rect class="hover-label-background" height="23" rx="5" />
    <text class="hover-label"></text>
  `;
  const leader = feedback.querySelector('.hover-leader');
  const dot = feedback.querySelector('.hover-dot');
  const labelBackground = feedback.querySelector('.hover-label-background');
  const label = feedback.querySelector('.hover-label');
  container.append(feedback, overlay);

  let shownLines = 0;

  return {
    setIntro(intro, immediate = false) {
      const count = visibleLineCount(intro);
      if (count === shownLines && !immediate) return;
      panel.classList.toggle('is-seeking', immediate);
      for (const [index, row] of lines.entries()) {
        const visible = index < count;
        row.classList.toggle('is-visible', visible);
        row.setAttribute('aria-hidden', String(!visible));
      }
      shownLines = count;
    },
    setWaiting(waiting) {
      container.classList.toggle('is-waiting', waiting);
      gate.setAttribute('aria-hidden', String(!waiting));
    },
    setMinimal(active) {
      container.classList.toggle('is-minimal', active);
      panel.setAttribute('aria-hidden', String(active));
      minimalButton.textContent = active ? '退出极简' : '极简视野';
      minimalButton.setAttribute('aria-pressed', String(active));
    },
    setMusic(playing) {
      musicButton.textContent = playing ? '关闭音乐' : '开启音乐';
      musicButton.setAttribute('aria-pressed', String(playing));
    },
    setStar(position) {
      guide.classList.toggle('is-visible', position.visible);
      if (position.visible) {
        guide.style.transform = `translate(${position.x + 12}px, ${position.y - 37}px)`;
      }
    },
    setHover(target, width, height) {
      feedback.classList.toggle('is-visible', Boolean(target));
      if (!target) return;

      const { x, y, color, text, side } = target;
      const labelWidth = text.length * 7 + 16;
      const right = side !== 'left' && x + labelWidth + 52 <= width;
      const endX = x + (right ? 39 : -39);
      const endY = Math.min(height - 16, Math.max(16, y - 23));
      const labelX = right ? endX : endX - labelWidth;
      feedback.style.color = color;
      leader.setAttribute('d', `M${x} ${y} Q${x + (right ? 11 : -11)} ${endY} ${endX} ${endY}`);
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      labelBackground.setAttribute('x', labelX);
      labelBackground.setAttribute('y', endY - 11.5);
      labelBackground.setAttribute('width', labelWidth);
      label.setAttribute('x', labelX + 8);
      label.setAttribute('y', endY);
      label.textContent = text;
    },
  };
}
