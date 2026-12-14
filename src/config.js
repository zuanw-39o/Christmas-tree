/**
 * 个性化配置入口：
 * 1. 默认配色与文案在 DEFAULT_CONFIG 里修改
 * 2. 专属暗号短链在 RECIPIENTS 里增删：访问 ?for=代号 即可命中专属配色、文案与星河悄悄话
 * 3. 也支持 URL 参数覆盖：?theme=lavender&to=小星&title=自定义文案&wish=星河悄悄话&sign=风屿
 */
export const THEMES = Object.freeze({
  classic: {
    name: '银雪极光',
    silver: [0.79, 1.06, 1.77],
    innerNeedles: [0.26, 0.45, 1.03],
    needleScale: 1.12,
    gold: [1.80, 1.43, 0.89],
    blueCore: [1.06, 1.58, 2.67],
    blueHalo: [0.29, 0.56, 1.16],
    bulbScale: 1.09,
    ruby: [1.84, 0.095, 0.135],
    ornamentAlt: [1.77, 0.91, 0.18],
    ornamentScale: 1.08,
    copper: [1.08, 0.45, 0.18],
    star: [1.97, 1.49, 0.77],
    auroraLower: [0.009, 0.177, 0.101],
    auroraMiddle: [0.021, 0.098, 0.157],
    auroraUpper: [0.188, 0.035, 0.32],
    ridgeMist: [0.011, 0.024, 0.059],
    ridgeIce: [0.090, 0.159, 0.232],
    ridgeValley: [0.009, 0.022, 0.049],
    greetingPalette: ['#fff6dc', '#ffe2a8', '#e6f8ff', '#8ef2df'],
    snowColor: [0.88, 0.96, 1.0],
    gateAccent: 'rgba(150, 224, 248, 0.54)',
    gateGlow: 'rgba(92, 212, 228, 0.38)',
    gateBg: 'rgba(14, 38, 58, 0.54)',
  },
  gold: {
    name: '香槟鎏金',
    silver: [1.57, 0.82, 0.24],
    innerNeedles: [0.96, 0.35, 0.08],
    gold: [1.88, 1.46, 0.78],
    blueCore: [2.65, 1.75, 0.77],
    blueHalo: [1.2, 0.54, 0.12],
    ruby: [1.46, 0.19, 0.09],
    ornamentAlt: [1.4, 0.8, 0.28],
    copper: [1.12, 0.48, 0.18],
    star: [1.82, 1.43, 0.78],
    auroraLower: [0.018, 0.082, 0.18],
    auroraMiddle: [0.032, 0.06, 0.165],
    auroraUpper: [0.064, 0.048, 0.14],
    ridgeIce: [0.240, 0.166, 0.083],
    ridgeValley: [0.010, 0.022, 0.073],
    greetingPalette: ['#fff7dc', '#ffdf9b', '#ffca72', '#ffe8bc'],
    snowColor: [1, 0.89, 0.73],
    gateAccent: 'rgba(248, 212, 146, 0.46)',
    gateGlow: 'rgba(240, 190, 102, 0.28)',
    gateBg: 'rgba(46, 36, 20, 0.54)',
  },
  rose: {
    name: '樱花粉雪',
    silver: [1.98, 0.48, 0.93],
    crownTop: [2.08, 0.97, 1.29],
    needleScale: 1.11,
    gold: [2.02, 1.25, 0.62],
    blueCore: [2.96, 1.62, 2.08],
    blueHalo: [1.25, 0.38, 0.62],
    bulbScale: 1.13,
    ruby: [1.84, 0.085, 0.38],
    ornamentAlt: [0.74, 1.27, 1.82],
    ornamentScale: 1.06,
    copper: [1.02, 0.48, 0.38],
    trunkTint: [1.25, 1.34, 1.05],
    star: [1.96, 1.12, 1.08],
    auroraLower: [0.041, 0.095, 0.206],
    auroraMiddle: [0.104, 0.052, 0.205],
    auroraUpper: [0.18, 0.045, 0.117],
    ridgeMist: [0.067, 0.015, 0.032],
    ridgeIce: [0.221, 0.129, 0.176],
    ridgeValley: [0.029, 0.020, 0.054],
    greetingPalette: ['#fff3f5', '#ffc4d4', '#fff0dd', '#ff89b6'],
    snowColor: [1.00, 0.81, 0.91],
    gateAccent: 'rgba(245, 186, 214, 0.46)',
    gateGlow: 'rgba(232, 134, 184, 0.30)',
    gateBg: 'rgba(44, 22, 42, 0.52)',
  },
  ice: {
    name: '极地冰晶',
    silver: [0.34, 1.19, 1.8],
    bulbScale: 1.13,
    gold: [1.14, 1.48, 1.68],
    blueCore: [0.62, 1.94, 3.07],
    blueHalo: [0.075, 0.74, 1.59],
    ruby: [0.18, 0.67, 1.78],
    ornamentAlt: [0.76, 1.4, 1.62],
    copper: [0.54, 0.68, 0.86],
    trunkTint: [1.64, 1.18, 0.87],
    star: [1.27, 1.61, 1.9],
    auroraLower: [0.005, 0.258, 0.19],
    auroraMiddle: [0.012, 0.145, 0.23],
    auroraUpper: [0.044, 0.064, 0.25],
    ridgeIce: [0.170, 0.218, 0.246],
    ridgeValley: [0.005, 0.030, 0.044],
    greetingPalette: ['#e6f8ff', '#b8e8ff', '#ffffff', '#94d2ff'],
    snowColor: [0.81, 0.98, 1],
    gateAccent: 'rgba(154, 220, 255, 0.46)',
    gateGlow: 'rgba(92, 186, 248, 0.28)',
    gateBg: 'rgba(14, 34, 56, 0.54)',
  },
  lavender: {
    name: '薰衣草紫梦',
    silver: [1.48, 1.00, 1.93],
    crownTop: [1.75, 1.29, 2.15],
    needleScale: 1.16,
    gold: [1.76, 1.39, 1.04],
    blueCore: [2.37, 1.92, 2.89],
    blueHalo: [0.87, 0.69, 1.39],
    bulbScale: 1.10,
    ruby: [1.01, 0.46, 1.61],
    ornamentAlt: [1.52, 0.91, 1.36],
    ornamentScale: 1.05,
    copper: [0.90, 0.58, 0.88],
    trunkTint: [1.51, 1.43, 0.77],
    star: [1.62, 1.39, 1.94],
    auroraLower: [0.032, 0.11, 0.161],
    auroraMiddle: [0.07, 0.068, 0.184],
    auroraUpper: [0.16, 0.044, 0.27],
    ridgeMist: [0.052, 0.042, 0.092],
    ridgeIce: [0.140, 0.121, 0.220],
    ridgeValley: [0.020, 0.019, 0.061],
    greetingPalette: ['#fbf4ff', '#e2d6f5', '#b9b0cb', '#f6dff2'],
    snowColor: [0.94, 0.84, 1.00],
    gateAccent: 'rgba(187, 176, 206, 0.62)',
    gateGlow: 'rgba(187, 176, 206, 0.40)',
    gateBg: 'rgba(38, 30, 52, 0.56)',
  },
  mint: {
    name: '薄荷雪青',
    silver: [0.31, 1.56, 1.19],
    innerNeedles: [0.025, 0.62, 0.66],
    needleScale: 1.10,
    gold: [1.81, 1.49, 0.65],
    blueCore: [2.73, 2.46, 1.52],
    blueHalo: [0.53, 1.19, 0.84],
    bulbScale: 1.14,
    ruby: [0.06, 0.94, 1.28],
    ornamentAlt: [1.89, 1.12, 0.33],
    ornamentScale: 1.06,
    copper: [0.56, 0.92, 0.78],
    trunkTint: [1.94, 0.85, 0.56],
    star: [1.32, 1.96, 1.46],
    auroraLower: [0.009, 0.108, 0.27],
    auroraMiddle: [0.026, 0.064, 0.22],
    auroraUpper: [0.113, 0.059, 0.265],
    ridgeMist: [0.004, 0.045, 0.05],
    ridgeIce: [0.093, 0.203, 0.158],
    ridgeValley: [0.006, 0.028, 0.052],
    greetingPalette: ['#edfff6', '#96ffdb', '#fff0bb', '#9df4f8'],
    snowColor: [0.83, 1.00, 0.93],
    gateAccent: 'rgba(128, 246, 220, 0.56)',
    gateGlow: 'rgba(56, 224, 192, 0.40)',
    gateBg: 'rgba(12, 46, 42, 0.54)',
  },
  sunset: {
    name: '晚霞橘粉',
    silver: [1.76, 0.72, 0.32],
    twilight: true,
    crownTop: [1.66, 0.37, 0.72],
    gold: [1.85, 0.98, 0.68],
    blueCore: [2.84, 1.36, 0.95],
    blueHalo: [1.35, 0.42, 0.25],
    ruby: [1.64, 0.12, 0.31],
    ornamentAlt: [1.64, 0.68, 0.43],
    copper: [1.08, 0.45, 0.22],
    trunkTint: [1.46, 2.24, 2.42],
    star: [1.97, 1.1, 0.7],
    auroraLower: [0.23, 0.059, 0.115],
    auroraMiddle: [0.122, 0.047, 0.186],
    auroraUpper: [0.064, 0.037, 0.18],
    ridgeIce: [0.250, 0.115, 0.096],
    ridgeValley: [0.050, 0.020, 0.055],
    greetingPalette: ['#ffeedb', '#ffc49b', '#ffd2df', '#ffe6b8'],
    snowColor: [1.0, 0.87, 0.82],
    gateAccent: 'rgba(252, 194, 162, 0.48)',
    gateGlow: 'rgba(242, 140, 108, 0.30)',
    gateBg: 'rgba(50, 26, 26, 0.54)',
  },
  emerald: {
    name: '经典森绿',
    silver: [0.24, 1.18, 0.47],
    bulbScale: 1.16,
    ornamentScale: 1.1,
    gold: [1.6, 1.03, 0.3],
    blueCore: [2.9, 1.86, 0.65],
    blueHalo: [1.3, 0.53, 0.085],
    ruby: [1.95, 0.095, 0.075],
    ornamentAlt: [1.66, 0.87, 0.18],
    copper: [1.00, 0.38, 0.13],
    star: [1.68, 1.19, 0.42],
    auroraLower: [0.016, 0.079, 0.187],
    auroraMiddle: [0.038, 0.06, 0.2],
    auroraUpper: [0.082, 0.061, 0.19],
    ridgeIce: [0.149, 0.185, 0.218],
    ridgeValley: [0.005, 0.033, 0.023],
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
  '545fa7f7': ['rose', 'c307c926c5bb'],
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
    delete theme.crownTop;
    delete theme.innerNeedles;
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
