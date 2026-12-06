/**
 * 个性化配置入口：
 * 1. 修改 theme 可一键切换内置配色：'classic' | 'gold' | 'rose' | 'ice' | 'emerald'
 * 2. 修改 signature 可在右下角显示专属署名（留空 '' 则不显示）
 * 3. 也支持通过 URL 参数临时覆盖，方便手机分享不同版本：
 *    例如：?theme=rose&sign=For%20You&minimal=1
 */
export const THEMES = Object.freeze({
  classic: {
    name: '银雪极光',
    silver: [0.79, 0.96, 1.19],
    gold: [1.25, 0.79, 0.35],
    blueCore: [0.60, 1.43, 2.75],
    blueHalo: [0.065, 0.39, 0.99],
    ruby: [0.42, 0.03, 0.08],
    copper: [1.0, 0.38, 0.15],
    star: [1.38, 1.01, 0.52],
    auroraLower: [0.008, 0.238, 0.123],
    auroraMiddle: [0.013, 0.119, 0.162],
    auroraUpper: [0.106, 0.055, 0.224],
    greetingPalette: ['#fff3cf', '#ffdca0', '#f8f2dd', '#a4ddd9'],
    gateAccent: 'rgba(176, 212, 245, 0.42)',
    gateGlow: 'rgba(130, 188, 240, 0.28)',
    gateBg: 'rgba(20, 34, 58, 0.56)',
  },
  gold: {
    name: '香槟鎏金',
    silver: [1.12, 0.96, 0.72],
    gold: [1.45, 0.92, 0.30],
    blueCore: [2.40, 1.85, 0.95],
    blueHalo: [0.95, 0.58, 0.18],
    ruby: [0.62, 0.18, 0.09],
    copper: [1.08, 0.45, 0.16],
    star: [1.55, 1.18, 0.55],
    auroraLower: [0.16, 0.14, 0.04],
    auroraMiddle: [0.06, 0.11, 0.17],
    auroraUpper: [0.15, 0.08, 0.18],
    greetingPalette: ['#fff7dc', '#ffdf9b', '#ffca72', '#ffe8bc'],
    gateAccent: 'rgba(248, 212, 146, 0.46)',
    gateGlow: 'rgba(240, 190, 102, 0.28)',
    gateBg: 'rgba(46, 36, 20, 0.56)',
  },
  rose: {
    name: '樱花粉雪',
    silver: [1.14, 0.84, 0.98],
    gold: [1.38, 0.86, 0.62],
    blueCore: [2.20, 0.95, 1.85],
    blueHalo: [0.85, 0.24, 0.68],
    ruby: [0.66, 0.08, 0.24],
    copper: [0.96, 0.42, 0.36],
    star: [1.48, 1.02, 0.82],
    auroraLower: [0.22, 0.06, 0.15],
    auroraMiddle: [0.11, 0.07, 0.22],
    auroraUpper: [0.06, 0.12, 0.24],
    greetingPalette: ['#ffe6f0', '#ffc2d8', '#fff2e6', '#e0b8ff'],
    gateAccent: 'rgba(245, 186, 214, 0.46)',
    gateGlow: 'rgba(232, 134, 184, 0.30)',
    gateBg: 'rgba(44, 22, 42, 0.54)',
  },
  ice: {
    name: '极地冰晶',
    silver: [0.66, 1.02, 1.38],
    gold: [0.86, 1.15, 1.42],
    blueCore: [0.48, 1.65, 2.90],
    blueHalo: [0.08, 0.55, 1.15],
    ruby: [0.20, 0.42, 0.92],
    copper: [0.48, 0.62, 0.82],
    star: [1.08, 1.32, 1.58],
    auroraLower: [0.01, 0.20, 0.24],
    auroraMiddle: [0.02, 0.12, 0.28],
    auroraUpper: [0.08, 0.06, 0.26],
    greetingPalette: ['#e6f8ff', '#b8e8ff', '#ffffff', '#94d2ff'],
    gateAccent: 'rgba(154, 220, 255, 0.46)',
    gateGlow: 'rgba(92, 186, 248, 0.28)',
    gateBg: 'rgba(14, 34, 56, 0.56)',
  },
  emerald: {
    name: '经典森绿',
    silver: [0.34, 1.08, 0.54],
    gold: [1.38, 0.96, 0.28],
    blueCore: [2.45, 1.98, 0.80],
    blueHalo: [0.95, 0.62, 0.12],
    ruby: [0.76, 0.06, 0.10],
    copper: [0.96, 0.36, 0.12],
    star: [1.50, 1.14, 0.42],
    auroraLower: [0.01, 0.25, 0.11],
    auroraMiddle: [0.02, 0.14, 0.16],
    auroraUpper: [0.08, 0.07, 0.20],
    greetingPalette: ['#fff4d2', '#ffda88', '#e6ffe8', '#ffb3b8'],
    gateAccent: 'rgba(162, 232, 188, 0.44)',
    gateGlow: 'rgba(92, 204, 138, 0.26)',
    gateBg: 'rgba(16, 42, 32, 0.56)',
  },
});

export const DEFAULT_CONFIG = Object.freeze({
  theme: 'rose',
  signature: '风屿',
  recipient: '', // 填写收礼人称呼（也可用网址 ?to=xxx 临时指定），留空则显示“有一棵圣诞树送给你”
  showGate: true,
  minimalOnLoad: true,
  autoplayMusic: true,
});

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
  const themeKey = params.get('theme')?.toLowerCase();
  const baseTheme = THEMES[themeKey] ?? THEMES[DEFAULT_CONFIG.theme] ?? THEMES.classic;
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

  const signature = (params.get('sign') ?? DEFAULT_CONFIG.signature).trim().slice(0, 48);
  const recipient = (params.get('to') ?? DEFAULT_CONFIG.recipient).trim().slice(0, 24);
  const customTitle = (params.get('title') ?? '').trim().slice(0, 48);
  const gateHeadline = customTitle || (recipient ? `${recipient}，有一棵圣诞树送给你` : '有一棵圣诞树送给你');
  const skipGateParam = params.get('skipGate');
  const showGate = skipGateParam === '1' || skipGateParam === 'true' ? false : DEFAULT_CONFIG.showGate;

  return {
    themeName: THEMES[themeKey] ? themeKey : DEFAULT_CONFIG.theme,
    theme,
    signature,
    recipient,
    gateHeadline,
    showGate,
    minimalOnLoad,
    autoplayMusic,
  };
}
