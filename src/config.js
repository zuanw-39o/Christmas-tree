/**
 * 个性化配置入口：
 * 1. 默认配色与文案在 DEFAULT_CONFIG 里修改
 * 2. 专属暗号短链在 RECIPIENTS 里增删：访问 ?for=代号 即可命中专属配色、文案与星河悄悄话
 * 3. 也支持 URL 参数覆盖：?theme=lavender&to=小星&title=自定义文案&wish=星河悄悄话&sign=风屿
 */
export const THEMES = Object.freeze({
  classic: {
    name: '银雪极光',
    silver: [0.84, 1.00, 1.54],
    gold: [1.54, 1.06, 0.44],
    blueCore: [0.98, 1.32, 2.36],
    blueHalo: [0.30, 0.52, 1.04],
    ruby: [1.34, 0.18, 0.22],
    ornamentAlt: [1.38, 0.84, 0.24],
    copper: [1.08, 0.45, 0.18],
    star: [1.56, 1.20, 0.62],
    auroraLower: [0.008, 0.162, 0.108],
    auroraMiddle: [0.015, 0.102, 0.152],
    auroraUpper: [0.096, 0.048, 0.198],
    greetingPalette: ['#fff6dc', '#ffe2a8', '#e6f8ff', '#8ef2df'],
    snowColor: [0.88, 0.96, 1.0],
    gateAccent: 'rgba(150, 224, 248, 0.54)',
    gateGlow: 'rgba(92, 212, 228, 0.38)',
    gateBg: 'rgba(14, 38, 58, 0.54)',
  },
  gold: {
    name: '香槟鎏金',
    silver: [1.14, 0.97, 0.72],
    gold: [1.56, 1.06, 0.36],
    blueCore: [2.45, 1.98, 1.18],
    blueHalo: [1.02, 0.64, 0.22],
    ruby: [1.28, 0.16, 0.22],
    ornamentAlt: [0.22, 1.08, 0.74],
    copper: [1.12, 0.48, 0.18],
    star: [1.58, 1.24, 0.60],
    auroraLower: [0.008, 0.165, 0.195],
    auroraMiddle: [0.014, 0.095, 0.210],
    auroraUpper: [0.045, 0.055, 0.190],
    greetingPalette: ['#fff7dc', '#ffdf9b', '#ffca72', '#ffe8bc'],
    snowColor: [1.0, 0.95, 0.86],
    gateAccent: 'rgba(248, 212, 146, 0.46)',
    gateGlow: 'rgba(240, 190, 102, 0.28)',
    gateBg: 'rgba(46, 36, 20, 0.54)',
  },
  rose: {
    name: '樱花粉雪',
    silver: [1.36, 0.64, 0.92],
    gold: [1.58, 1.16, 0.50],
    blueCore: [1.75, 1.92, 2.75],
    blueHalo: [0.62, 0.54, 1.24],
    ruby: [1.24, 0.18, 0.36],
    ornamentAlt: [0.86, 1.06, 1.24],
    copper: [1.02, 0.48, 0.38],
    star: [1.58, 1.06, 0.98],
    auroraLower: [0.012, 0.135, 0.245],
    auroraMiddle: [0.016, 0.082, 0.225],
    auroraUpper: [0.042, 0.048, 0.195],
    greetingPalette: ['#ffe8f2', '#ffc6dc', '#fff3e8', '#e2c2ff'],
    snowColor: [1.0, 0.91, 0.96],
    gateAccent: 'rgba(245, 186, 214, 0.46)',
    gateGlow: 'rgba(232, 134, 184, 0.30)',
    gateBg: 'rgba(44, 22, 42, 0.52)',
  },
  ice: {
    name: '极地冰晶',
    silver: [0.68, 1.04, 1.40],
    gold: [1.24, 1.22, 1.12],
    blueCore: [0.58, 1.75, 2.95],
    blueHalo: [0.10, 0.58, 1.20],
    ruby: [1.26, 0.26, 0.42],
    ornamentAlt: [1.30, 0.92, 0.34],
    copper: [0.54, 0.68, 0.86],
    star: [1.22, 1.38, 1.60],
    auroraLower: [0.012, 0.225, 0.125],
    auroraMiddle: [0.032, 0.135, 0.155],
    auroraUpper: [0.135, 0.055, 0.235],
    greetingPalette: ['#e6f8ff', '#b8e8ff', '#ffffff', '#94d2ff'],
    snowColor: [0.85, 0.95, 1.0],
    gateAccent: 'rgba(154, 220, 255, 0.46)',
    gateGlow: 'rgba(92, 186, 248, 0.28)',
    gateBg: 'rgba(14, 34, 56, 0.54)',
  },
  lavender: {
    name: '薰衣草紫梦',
    silver: [1.34, 0.76, 1.62],
    gold: [1.48, 1.24, 0.88],
    blueCore: [1.96, 1.48, 3.02],
    blueHalo: [0.78, 0.44, 1.48],
    ruby: [1.26, 0.38, 0.78],
    ornamentAlt: [0.92, 0.94, 1.48],
    copper: [0.90, 0.58, 0.88],
    star: [1.50, 1.28, 1.74],
    auroraLower: [0.014, 0.128, 0.165],
    auroraMiddle: [0.042, 0.080, 0.195],
    auroraUpper: [0.125, 0.064, 0.228],
    greetingPalette: ['#f5efff', '#d7c8f0', '#bbb0ce', '#efe4ff'],
    snowColor: [0.94, 0.90, 1.0],
    gateAccent: 'rgba(187, 176, 206, 0.62)',
    gateGlow: 'rgba(187, 176, 206, 0.40)',
    gateBg: 'rgba(38, 30, 52, 0.56)',
  },
  mint: {
    name: '薄荷雪青',
    silver: [0.34, 1.38, 1.16],
    gold: [1.42, 1.36, 0.76],
    blueCore: [0.54, 2.75, 2.38],
    blueHalo: [0.10, 1.14, 0.96],
    ruby: [1.32, 0.24, 0.38],
    ornamentAlt: [1.38, 0.88, 0.32],
    copper: [0.56, 0.92, 0.78],
    star: [1.14, 1.62, 1.42],
    auroraLower: [0.025, 0.145, 0.255],
    auroraMiddle: [0.095, 0.082, 0.275],
    auroraUpper: [0.185, 0.064, 0.270],
    greetingPalette: ['#e8fff9', '#8cf5de', '#ffffff', '#b8f0ff'],
    snowColor: [0.84, 1.0, 0.95],
    gateAccent: 'rgba(128, 246, 220, 0.56)',
    gateGlow: 'rgba(56, 224, 192, 0.40)',
    gateBg: 'rgba(12, 46, 42, 0.54)',
  },
  sunset: {
    name: '晚霞橘粉',
    silver: [1.18, 0.88, 0.78],
    gold: [1.54, 1.06, 0.46],
    blueCore: [2.55, 1.54, 1.18],
    blueHalo: [1.06, 0.48, 0.28],
    ruby: [1.26, 0.16, 0.42],
    ornamentAlt: [0.30, 1.04, 1.26],
    copper: [1.08, 0.45, 0.22],
    star: [1.58, 1.18, 0.72],
    auroraLower: [0.012, 0.140, 0.220],
    auroraMiddle: [0.025, 0.085, 0.215],
    auroraUpper: [0.085, 0.050, 0.210],
    greetingPalette: ['#ffeedb', '#ffc49b', '#ffd2df', '#ffe6b8'],
    snowColor: [1.0, 0.93, 0.89],
    gateAccent: 'rgba(252, 194, 162, 0.48)',
    gateGlow: 'rgba(242, 140, 108, 0.30)',
    gateBg: 'rgba(50, 26, 26, 0.54)',
  },
  emerald: {
    name: '经典森绿',
    silver: [0.36, 1.10, 0.56],
    gold: [1.46, 1.06, 0.32],
    blueCore: [2.48, 2.02, 0.86],
    blueHalo: [0.98, 0.64, 0.14],
    ruby: [1.32, 0.16, 0.20],
    ornamentAlt: [0.44, 0.98, 1.32],
    copper: [1.00, 0.38, 0.13],
    star: [1.52, 1.18, 0.46],
    auroraLower: [0.018, 0.095, 0.235],
    auroraMiddle: [0.052, 0.068, 0.230],
    auroraUpper: [0.125, 0.052, 0.225],
    greetingPalette: ['#fff4d2', '#ffda88', '#e6ffe8', '#ffb3b8'],
    snowColor: [0.92, 0.99, 0.94],
    gateAccent: 'rgba(162, 232, 188, 0.44)',
    gateGlow: 'rgba(92, 204, 138, 0.26)',
    gateBg: 'rgba(16, 42, 32, 0.54)',
  },
});

export const DEFAULT_CONFIG = Object.freeze({
  theme: 'rose',
  signature: '风屿',
  recipient: '',
  gateHeadline: '雪落成冬，树亮成星，愿你平安顺遂',
  gateButtonText: '点亮',
  burstWish: '岁岁无虞，长安常乐，祝你祝我祝我们',
  showGate: true,
  minimalOnLoad: true,
  autoplayMusic: true,
});

/**
 * 专属暗号短链映射表（?for=代号）：
 * 既内置了单字母隐蔽色系暗号（r/i/l/g/m/s/c/e），也可以按人名缩写定制专属文案、颜色与星河悄悄话。
 * 示例：xiaoyu: { theme: 'ice', recipient: '小鱼', headline: '雪落成冬，树亮成星，愿你平安顺遂', wish: '愿你眼里总有光' }
 */
export const RECIPIENTS = Object.freeze({
  r: { theme: 'rose' },
  i: { theme: 'ice' },
  l: { theme: 'lavender' },
  g: { theme: 'gold' },
  m: { theme: 'mint' },
  s: { theme: 'sunset' },
  c: { theme: 'classic' },
  e: { theme: 'emerald' },
});

const PRIVATE_PRESETS = Object.freeze({
  '18dc1b01': ['rose', '47bf82c0'],
  '340ca71c': ['rose', 'a811709e'],
  '5a29976f': ['rose', '6a2196f5e56a'],
  '50455e2e': ['classic', 'a8e2ed73'],
  '4c636cf6': ['lavender', 'a9f50f014e31'],
  'a4a9781f': ['mint', '65cc02aefba1'],
  '1fbbcfe1': ['classic', 'ffdaf2ad'],
  'afc18e56': ['classic', '0ac33d5e1d72700749d5a43743f941d2fbe9'],
});

function hashPresetKey(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function decodePresetText(encoded, salt) {
  if (!encoded) return '';
  let state = (parseInt(hashPresetKey(`${salt}:noel`), 16) || 1) >>> 0;
  let out = '';
  for (let i = 0; i < encoded.length; i += 4) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const mask = (state >>> 16) & 0xffff;
    out += String.fromCharCode(parseInt(encoded.slice(i, i + 4), 16) ^ mask);
  }
  return out;
}

function lookupPreset(forKey) {
  if (!forKey) return null;
  if (Object.prototype.hasOwnProperty.call(RECIPIENTS, forKey)) {
    return RECIPIENTS[forKey];
  }
  const hashed = hashPresetKey(forKey);
  if (Object.prototype.hasOwnProperty.call(PRIVATE_PRESETS, hashed)) {
    const [theme, encodedRecipient] = PRIVATE_PRESETS[hashed];
    return { theme, recipient: decodePresetText(encodedRecipient, forKey) };
  }
  return null;
}

function parseHexToRgb(hex) {
  if (typeof hex !== 'string') return null;
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return [
    parseInt(cleaned.slice(0, 2), 16) / 255,
    parseInt(cleaned.slice(2, 4), 16) / 255,
    parseInt(cleaned.slice(4, 6), 16) / 255,
  ];
}

export function resolveConfig() {
  const params = new URLSearchParams(window.location.search);
  const forKey = params.get('for')?.trim().toLowerCase();
  const preset = lookupPreset(forKey);

  const themeKey = (params.get('theme') ?? preset?.theme ?? DEFAULT_CONFIG.theme).trim().toLowerCase();
  const resolvedThemeName = Object.prototype.hasOwnProperty.call(THEMES, themeKey)
    ? themeKey
    : DEFAULT_CONFIG.theme;
  const baseTheme = THEMES[resolvedThemeName] ?? THEMES.rose;
  const theme = {
    ...baseTheme,
    greetingPalette: [...baseTheme.greetingPalette],
  };

  const customTree = parseHexToRgb(params.get('treeColor'));
  if (customTree) {
    theme.silver = customTree.map((v) => v * 1.25);
  }
  const customAurora = parseHexToRgb(params.get('auroraColor'));
  if (customAurora) {
    theme.auroraLower = customAurora.map((v) => v * 0.28);
  }

  const minimalParam = params.get('minimal');
  const minimalOnLoad = minimalParam === null
    ? DEFAULT_CONFIG.minimalOnLoad
    : minimalParam !== '0' && minimalParam !== 'false';

  const musicParam = params.get('music');
  const autoplayMusic = musicParam === null
    ? DEFAULT_CONFIG.autoplayMusic
    : musicParam !== '0' && musicParam !== 'false';

  const signature = (params.get('sign') ?? preset?.signature ?? DEFAULT_CONFIG.signature).trim().slice(0, 48);
  const recipient = (params.get('to') ?? preset?.recipient ?? DEFAULT_CONFIG.recipient).trim().slice(0, 24);
  const gateHeadline = (params.get('title') ?? preset?.headline ?? DEFAULT_CONFIG.gateHeadline).trim().slice(0, 64);
  const gateButtonText = (preset?.buttonText ?? DEFAULT_CONFIG.gateButtonText).trim().slice(0, 12);
  const burstWish = (params.get('wish') ?? preset?.wish ?? DEFAULT_CONFIG.burstWish).trim().slice(0, 48);
  const skipGateParam = params.get('skipGate');
  const showGate = skipGateParam === '1' || skipGateParam === 'true' ? false : DEFAULT_CONFIG.showGate;

  return {
    themeName: resolvedThemeName,
    theme,
    signature,
    recipient,
    gateHeadline,
    gateButtonText,
    burstWish,
    showGate,
    minimalOnLoad,
    autoplayMusic,
  };
}
