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

// Avoid regex lookbehind (?<=...) so Safari < 16.4 does not throw SyntaxError on parse.
const splitClauses = (text) =>
  String(text ?? '').match(/[^，。、；！？]+[，。、；！？]?|[，。、；！？]/g) ?? [];

export function renderClauses(node, text) {
  node.textContent = '';
  const parts = splitClauses(text);
  if (parts.length <= 1) {
    node.textContent = text;
    return;
  }
  for (const part of parts) {
    if (!part) continue;
    const span = document.createElement('span');
    span.className = 'phrase-clause';
    span.textContent = part;
    node.append(span);
  }
}

export function createCodeOverlay(
  container,
  {
    toggleMusic,
    toggleMinimal,
    onLaunch,
    onStar,
    signature = '',
    recipient = '',
    gateHeadline = '雪落成冬，树亮成星，愿你平安顺遂',
    gateButtonText = '点亮',
    burstWish = '岁岁无虞，长安常乐，祝你祝我祝我们',
    showGate = true,
    theme = {},
  },
) {
  if (theme.gateAccent) container.style.setProperty('--gate-accent', theme.gateAccent);
  if (theme.gateGlow) container.style.setProperty('--gate-glow', theme.gateGlow);
  if (theme.gateBg) container.style.setProperty('--gate-bg', theme.gateBg);

  function renderBurstWish(node, text) {
    const raw = String(text ?? '').trim();
    const mainNode = node.querySelector('.burst-wish-main');
    const ruleNode = node.querySelector('.burst-wish-rule');
    const subNode = node.querySelector('.burst-wish-sub');
    if (!raw) {
      mainNode.textContent = '';
      subNode.textContent = '';
      ruleNode.hidden = true;
      subNode.hidden = true;
      return;
    }
    const parts = splitClauses(raw).map((s) => s.trim()).filter(Boolean);
    let mainText = raw;
    let subText = '';
    if (parts.length >= 3) {
      mainText = parts.slice(0, 2).join('').replace(/[，、；]$/, '');
      subText = parts.slice(2).join('');
    } else if (parts.length === 2) {
      mainText = parts[0].replace(/[，、；]$/, '');
      subText = parts[1];
    }
    renderClauses(mainNode, mainText);
    if (subText) {
      renderClauses(subNode, subText);
      ruleNode.hidden = false;
      subNode.hidden = false;
    } else {
      subNode.textContent = '';
      ruleNode.hidden = true;
      subNode.hidden = true;
    }
  }

  const coarsePointer = typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 768);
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
      <button type="button" class="icon-btn music-toggle" aria-label="背景音乐" aria-pressed="false" title="开启音乐">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M9 18V5l10-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="16" cy="16" r="3" />
          <path class="music-slash" d="M4 4l16 16" />
        </svg>
      </button>
      <button type="button" class="icon-btn minimal-toggle" aria-label="代码视角" aria-pressed="false" title="查看 noel.js 代码">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="8 7 3 12 8 17" />
          <polyline points="16 7 21 12 16 17" />
          <line x1="13.5" y1="5.5" x2="10.5" y2="18.5" />
        </svg>
      </button>
    </div>
    <button type="button" class="star-guide" aria-label="点亮树顶星星，查看祝福" disabled>
      <svg class="star-guide-arrow" viewBox="0 0 98 61">
        <path d="M94 7 C72 0 59 33 33 39 Q18 43 5 37 M16 30 Q10 34 4 37 Q9 41 14 47" />
      </svg>
      <span class="star-guide-tip">点一点</span>
    </button>
    <div class="burst-wish" aria-live="polite" aria-hidden="true">
      <p class="burst-wish-main"></p>
      <span class="burst-wish-rule" aria-hidden="true"></span>
      <p class="burst-wish-sub"></p>
    </div>
    <p class="interaction-hint" aria-hidden="true">${
      coarsePointer ? '点星星或夜空 · 指尖旋转缩放' : '点星星或夜空 · 拖拽旋转 · 滚轮缩放'
    }</p>
    <section class="intro-gate" aria-label="开启圣诞树">
      <p class="gate-recipient" aria-hidden="true"></p>
      <p class="gate-title"></p>
      <button type="button" class="gate-button">点亮</button>
      <p class="gate-hint">打开声音，效果更好</p>
    </section>
    <p class="noel-recipient" aria-label="致收礼人" aria-hidden="true"></p>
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
  guide.addEventListener('click', onStar);
  const arrow = guide.querySelector('.star-guide-arrow');
  const tip = guide.querySelector('.star-guide-tip');
  const wishNode = overlay.querySelector('.burst-wish');
  const hintNode = overlay.querySelector('.interaction-hint');
  const gate = overlay.querySelector('.intro-gate');
  const controls = overlay.querySelector('.noel-controls');
  const gateRecipient = overlay.querySelector('.gate-recipient');
  const sceneRecipient = overlay.querySelector('.noel-recipient');
  const gateTitle = overlay.querySelector('.gate-title');
  const gateButton = overlay.querySelector('.gate-button');

  if (recipient) {
    const recipientText = `To：${recipient}`;
    gateRecipient.textContent = recipientText;
    gateRecipient.removeAttribute('aria-hidden');
    gateRecipient.classList.add('is-visible');
    sceneRecipient.textContent = recipientText;
    sceneRecipient.classList.add('is-visible');
  }
  renderClauses(gateTitle, gateHeadline);
  gateButton.textContent = gateButtonText;
  gateButton.addEventListener('click', () => onLaunch?.());

  renderBurstWish(wishNode, burstWish);

  const signatureNode = overlay.querySelector('.noel-signature');
  if (signature) {
    signatureNode.textContent = signature;
    signatureNode.classList.add('is-visible');
  }
  if (showGate) {
    container.classList.add('is-waiting');
    controls.inert = true;
  } else {
    gate.setAttribute('aria-hidden', 'true');
    gate.inert = true;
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
  let isWaiting = showGate;
  let isMinimal = true;

  function syncSceneRecipientA11y() {
    if (!recipient) return;
    sceneRecipient.setAttribute('aria-hidden', String(isWaiting || !isMinimal));
  }
  syncSceneRecipientA11y();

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
      isWaiting = waiting;
      container.classList.toggle('is-waiting', waiting);
      gate.setAttribute('aria-hidden', String(!waiting));
      gate.inert = !waiting;
      controls.inert = waiting;
      syncSceneRecipientA11y();
    },
    setMinimal(active) {
      isMinimal = active;
      container.classList.toggle('is-minimal', active);
      panel.setAttribute('aria-hidden', String(active));
      minimalButton.setAttribute('aria-pressed', String(!active));
      minimalButton.title = active ? '查看 noel.js 代码' : '收起代码';
      syncSceneRecipientA11y();
    },
    setMusic(playing) {
      musicButton.setAttribute('aria-pressed', String(playing));
      musicButton.title = playing ? '关闭音乐' : '开启音乐';
    },
    // Keep pointer events on OrbitControls. Test the rendered bounds only on tap.
    hitsGuide(x, y) {
      if (!guide.classList.contains('is-visible')) return false;
      return [arrow, tip].some((node) => {
        const rect = node.getBoundingClientRect();
        return x >= rect.left - 5 && x <= rect.right + 5 &&
          y >= rect.top - 5 && y <= rect.bottom + 5;
      });
    },
    setStar(position) {
      guide.classList.toggle('is-visible', position.visible);
      if (guide.disabled === position.available) guide.disabled = !position.available;
      if (position.available) {
        const maxX = Math.max(12, (position.width || window.innerWidth) - 148);
        const maxY = Math.max(64, (position.height || window.innerHeight) - 64);
        const guideX = Math.min(Math.max(12, position.x + 24), maxX);
        const guideY = Math.min(Math.max(64, position.y - 38), maxY);
        guide.style.transform = `translate(${guideX}px, ${guideY}px)`;
      }
    },
    setBurstWish(visible) {
      const show = Boolean(visible && burstWish);
      wishNode.classList.toggle('is-visible', show);
      wishNode.setAttribute('aria-hidden', String(!show));
    },
    setInteractionHint(visible) {
      hintNode.classList.toggle('is-visible', Boolean(visible));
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
