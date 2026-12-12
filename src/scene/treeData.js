const TAU = Math.PI * 2;
const BASE = -2.65;
const CROWN_HEIGHT = 5.4;
export const STAR_Y = 3.16;

export const particleKind = Object.freeze({
  silver: 0, gold: 1, blue: 2, ruby: 3, copper: 4, star: 5, ring: 6, ground: 7,
});

export function createRandom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const radiusAt = (height) => 2.85 * (1 - height) ** 0.88 + 0.045;
const heightAt = (height) => BASE + height * CROWN_HEIGHT;

// Group 15 tiers into 5 distinct layered spruce bough skirts (wide frosted shelves + deep tucked shadow gaps).
const tierSkirtScale = (index, total) => {
  const apexBlend = Math.min(1, Math.max(0, (index / (total - 1) - 0.78) / 0.22));
  const shelf = [1.14, 0.92, 0.72][index % 3];
  return shelf + (1.0 - shelf) * apexBlend * 0.70;
};

const skirtAtLevel = (level) => {
  const shelfWave = 0.5 + 0.5 * Math.cos(level * 5 * TAU);
  const apexBlend = Math.min(1, Math.max(0, (level - 0.78) / 0.22));
  return (0.74 + 0.36 * shelfWave) * (1 - apexBlend * 0.65) + apexBlend * 0.65;
};

const tiers = Array.from({ length: 15 }, (_, index) => {
  const level = index / 15;
  const count = Math.round(18 - level * 12);
  const skirt = tierSkirtScale(index, 15);
  const shelfLift = index % 3 === 0 ? -0.07 : index % 3 === 2 ? 0.06 : 0.0;
  return {
    level,
    skirt,
    branches: Array.from({ length: count }, (_, branch) => ({
      angle: branch / count * TAU + index * 2.39996,
      length: radiusAt(level) * skirt * (0.80 + 0.16 * Math.sin(branch * 7.27 + index * 3.05)),
      dip: 0.12 + 0.11 * (0.5 + 0.5 * Math.cos(branch * 3.31 + index)) + (index % 3 === 0 ? 0.06 : 0),
      lift: 0.10 * Math.sin(branch * 2.91 + index * 4.14) + shelfLift,
    })),
  };
});

function branchPoint(tier, branch, along, side) {
  const reach = branch.length * along;
  const y = heightAt(tier.level) + 0.33 * (1 - along) +
    0.15 * Math.sin(along * Math.PI) - branch.dip * along ** 3 + branch.lift * along;
  const twist = side + 0.07 * branch.length * Math.sin(along * 3.1);
  const cos = Math.cos(branch.angle);
  const sin = Math.sin(branch.angle);
  return [cos * reach - sin * twist, y, sin * reach + cos * twist];
}

export function createTreeData(theme = {}) {
  const silverRgb = theme.silver ?? [0.79, 0.96, 1.19];
  const goldRgb = theme.gold ?? [1.25, 0.79, 0.35];
  const blueCore = theme.blueCore ?? [0.60, 1.43, 2.75];
  const blueHalo = theme.blueHalo ?? [0.065, 0.39, 0.99];
  const rubyRgb = theme.ruby ?? [1.46, 0.14, 0.18];
  const ornamentAltRgb = theme.ornamentAlt ?? [1.52, 0.86, 0.16];
  const copperRgb = theme.copper ?? [1.0, 0.38, 0.15];
  const starRgb = theme.star ?? [1.38, 1.01, 0.52];
  const snowRgb = theme.snowColor ?? [0.92, 0.96, 1.0];
  const needleScale = theme.needleScale ?? 1;
  const accent = theme.crownTop ?? theme.innerNeedles;
  const leaf = (channel, blend) => accent
    ? silverRgb[channel] + (accent[channel] - silverRgb[channel]) * blend
    : silverRgb[channel];
  const random = createRandom(124199);
  const positions = [];
  const colors = [];
  const details = [];
  const anchors = [];
  const between = (min, max) => min + (max - min) * random();
  const add = (kind, point, rgb, size, order) => {
    positions.push(...point);
    colors.push(...rgb);
    details.push(kind, size, order, random());
  };

  for (let i = 0; i < 23600; i++) {
    const tier = tiers[Math.floor(random() ** 1.28 * tiers.length)];
    const branch = tier.branches[Math.floor(random() * tier.branches.length)];
    const twigRoot = 0.28 + Math.floor(between(0, 8)) / 11;
    const twig = random() ** 0.68;
    const sign = random() < 0.5 ? -1 : 1;
    const mainStem = random() < 0.22;
    const along = mainStem ? 0.24 + random() ** 0.72 * 0.80 : Math.min(1.05, twigRoot + (1 - twigRoot) * twig * 0.64);
    const spread = mainStem ? 0 : sign * (1 - twigRoot * 0.72) * branch.length * twig * 0.32;
    const fuzzy = between(-0.085, 0.085) * (0.48 + 0.52 * (1 - tier.level));
    const point = branchPoint(tier, branch, along, spread + fuzzy);
    const yJitter = between(-0.09, 0.09) * (1 - 0.38 * along) - twig * 0.04;
    point[1] += yJitter;

    const hNorm = Math.min(1, Math.max(0, (point[1] - BASE) / CROWN_HEIGHT));
    const radialAO = 0.24 + 0.92 * along ** 1.25;
    const shelfT = Math.min(1, Math.max(0, (tier.skirt - 0.72) / 0.42));
    const shelfShade = 0.46 + 0.80 * shelfT ** 1.15;
    const upperFace = 0.66 + 0.54 * Math.min(1, Math.max(0, (yJitter + 0.08) / 0.16));
    const tipFrost = Math.max(0, (along - 0.62) / 0.42) * Math.max(0.24, shelfT);
    const starSpill = Math.max(0, (hNorm - 0.62) / 0.38) ** 1.4;
    const baseShadow = hNorm < 0.14 ? 0.80 + 0.20 * (hNorm / 0.14) : 1.0;

    const glint = random();
    const baseLight = (0.16 + 0.35 * glint ** 2.4 + (glint > 0.974 ? 0.74 : 0)) *
      radialAO * shelfShade * upperFace * baseShadow + starSpill * 0.09 + tipFrost * 0.12;
    const ice = between(0.68, 1.0);
    const frostMix = Math.min(0.42, tipFrost * (0.22 + 0.24 * glint));
    const starMix = Math.min(0.34, starSpill * (0.20 + 0.16 * along));
    // Vary only the needles. Keep the original frost and star illumination.
    const blend = theme.crownTop ? hNorm : theme.innerNeedles ? (1 - along) ** 2 : 0;
    const r = leaf(0, blend) * ice * (1 - frostMix - starMix) + snowRgb[0] * 1.16 * frostMix + starRgb[0] * 0.90 * starMix;
    const g = leaf(1, blend) * (0.94 + 0.08 * ice) * (1 - frostMix - starMix) + snowRgb[1] * 1.16 * frostMix + starRgb[1] * 0.90 * starMix;
    const b = leaf(2, blend) * (1 - frostMix - starMix) + snowRgb[2] * 1.18 * frostMix + starRgb[2] * 0.90 * starMix;
    add(particleKind.silver, point, [
      baseLight * r,
      baseLight * g,
      baseLight * b,
    ],
      (between(0.95, 2.02) + glint ** 4 * 1.05 + tipFrost * 0.18) * needleScale,
      (point[1] - BASE + 0.42) / (CROWN_HEIGHT + 0.48));
  }

  // Deep inner crown volume & warm fairy sparkles following the tiered bough silhouette.
  for (let i = 0; i < 2600; i++) {
    const level = random() ** 1.22 * 0.92;
    const angle = between(0, TAU);
    const maxR = radiusAt(level) * skirtAtLevel(level);
    const radial = maxR * (0.12 + random() ** 0.80 * 0.54);
    const y = heightAt(level) + between(-0.14, 0.16);
    const coreDepth = 1 - radial / (maxR + 0.01);
    const warmMix = random() < (0.14 + 0.14 * coreDepth);
    const base = warmMix ? goldRgb : (theme.innerNeedles ?? silverRgb);
    const sparkle = random() < 0.065 ? 0.38 : 0;
    const shelfBand = 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(level * 5 * TAU));
    const light = (between(0.035, 0.095) + coreDepth * 0.03) * shelfBand + sparkle;
    add(particleKind.silver, [Math.cos(angle) * radial, y, Math.sin(angle) * radial], [
      light * base[0],
      light * base[1],
      light * base[2],
    ], between(1.02, 2.05), (y - BASE + 0.42) / (CROWN_HEIGHT + 0.48));
  }

  // Flowing champagne-gold spiral garland with natural catenary swags draped between outer boughs.
  for (let i = 0; i < 3200; i++) {
    const along = (i + random()) / 3200;
    const strand = i % 2 === 0 ? 1 : -1;
    const level = 0.032 + along * 0.90;
    const angle = along * TAU * 4.35 + 0.72;
    const swag = Math.sin(angle * 3.0) ** 2;
    const anchorRadius = radiusAt(level) * (0.91 + 0.06 * skirtAtLevel(level));
    const swagOut = 0.036 * (1 - level * 0.45) * swag;
    const swagDrop = 0.125 * (1 - level * 0.50) * swag;
    const weave = Math.sin(angle * 6.0);
    const radius = anchorRadius + swagOut + 0.040 * strand * Math.cos(angle * 6.0) + between(-0.030, 0.030);
    const y = heightAt(level) - 0.03 - swagDrop + strand * 0.038 * weave + between(-0.028, 0.028);
    const peakGlint = (1 - swag) * 0.22;
    const light = between(0.32, 0.78) + peakGlint + (random() < 0.10 ? 0.68 : 0);
    const goldWarm = between(0.88, 1.12);
    add(particleKind.gold, [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      [light * goldRgb[0], light * goldRgb[1] * goldWarm, light * goldRgb[2] * goldWarm], between(1.28, 2.50), along);
  }

  function ornamentPosition(index, count, offset, start, span, radiusScale, followSkirt = false) {
    const level = start + span * ((index + between(0.18, 0.82)) / count);
    const angle = index * 2.39996 + offset + between(-0.13, 0.13);
    const skirtFactor = followSkirt ? Math.max(0.90, skirtAtLevel(level) * 0.96) : 1.0;
    const radius = radiusAt(level) * radiusScale * skirtFactor * between(0.92, 1.04);
    return [Math.cos(angle) * radius, heightAt(level) + between(-0.1, 0.1), Math.sin(angle) * radius];
  }

  // Dual-depth fairy bulbs: even indices glow softly from within the crown, odd indices twinkle sharply on outer bough tips.
  for (let i = 0; i < 96; i++) {
    const isOuter = i % 2 === 1;
    const point = ornamentPosition(i, 96, 0.3, 0.03, 0.89, isOuter ? 0.98 : 0.68, isOuter);
    const order = random();
    anchors.push({ point, label: 'blue.light()', color: '#8ed9ff', order, kind: particleKind.blue });
    const innerCoreRgb = [
      blueCore[0] * 0.56 + goldRgb[0] * 0.32,
      blueCore[1] * 0.56 + goldRgb[1] * 0.32,
      blueCore[2] * 0.56 + goldRgb[2] * 0.32,
    ];
    const outerCoreRgb = [blueCore[0] * 1.10, blueCore[1] * 1.10, blueCore[2] * 1.10];
    const innerHaloRgb = [
      blueHalo[0] * 0.72 + goldRgb[0] * 0.16,
      blueHalo[1] * 0.72 + goldRgb[1] * 0.16,
      blueHalo[2] * 0.72 + goldRgb[2] * 0.16,
    ];
    for (let j = 0; j < 6; j++) {
      const spread = isOuter ? 0.040 : 0.062;
      const position = point.map((value) => value + (j === 0 ? 0 : between(-spread, spread)));
      const rgb = j === 0
        ? (isOuter ? outerCoreRgb : innerCoreRgb)
        : (isOuter ? blueHalo : innerHaloRgb);
      const ptSize = j === 0
        ? (isOuter ? between(3.95, 5.15) : between(2.65, 3.35))
        : (isOuter ? between(1.05, 1.95) : between(1.65, 2.75));
      add(particleKind.blue, position, rgb, ptSize * (theme.bulbScale ?? 1), order);
    }
  }

  for (let i = 0; i < 36; i++) {
    const point = ornamentPosition(i, 36, 2.3, 0.05, 0.82, 0.98, true);
    const size = between(0.088, 0.130) * (1 - i / 115) * (theme.ornamentScale ?? 1);
    const order = random();
    const useAlt = i % 2 === 1;
    const baseRgb = useAlt ? ornamentAltRgb : rubyRgb;
    anchors.push({
      point,
      label: 'ruby.hang()',
      color: useAlt ? '#c8e8ff' : '#ffa2ba',
      order,
      kind: particleKind.ruby,
    });
    const radial = Math.atan2(point[2], point[0]);
    // Golden hanging cap at the top of each ornament/bell
    for (let c = 0; c < 6; c++) {
      const capAngle = (c / 6) * TAU;
      const capR = size * 0.28;
      add(particleKind.ruby, [
        point[0] + Math.cos(capAngle) * capR,
        point[1] + size * 1.05 + between(-0.010, 0.010),
        point[2] + Math.sin(capAngle) * capR,
      ], [goldRgb[0] * 1.04, goldRgb[1] * 1.04, goldRgb[2] * 1.04], between(1.12, 1.65), order);
    }
    for (let j = 0; j < 48; j++) {
      const y = between(-1, 1);
      const angle = between(0, TAU);
      const reach = Math.sqrt(1 - y * y);
      const x = Math.cos(angle) * reach;
      const z = Math.sin(angle) * reach;
      const facingDot = 0.56 * Math.cos(angle - radial) * reach + 0.52 * y + 0.25;
      const sphereShade = (0.28 + 0.92 * Math.min(1, Math.max(0, (facingDot + 0.65) / 1.65)) ** 1.35) * between(0.86, 1.06);
      const highlight = Math.max(0, 0.68 * y + 0.72 * Math.cos(angle - radial) * reach) ** 5.2;
      const rimBounce = Math.max(0, -y) * 0.14;
      add(particleKind.ruby, [point[0] + size * x, point[1] + size * y, point[2] + size * z],
        [
          baseRgb[0] * sphereShade + highlight * 1.02 + goldRgb[0] * rimBounce,
          baseRgb[1] * sphereShade + highlight * 0.94 + goldRgb[1] * rimBounce,
          baseRgb[2] * sphereShade + highlight * 0.98 + goldRgb[2] * rimBounce,
        ],
        between(1.08, 1.92) + highlight * 0.58, order);
    }
  }

  for (let i = 0; i < 900; i++) {
    const height = random();
    const angle = between(0, TAU);
    const radius = between(0.05, 0.22) * (1 + (1 - height) ** 5 * 0.98);
    const light = between(0.18, 0.68);
    add(particleKind.copper, [Math.cos(angle) * radius, -3.43 + height * 1.15, Math.sin(angle) * radius],
      [light * copperRgb[0], light * copperRgb[1], light * copperRgb[2]], between(0.95, 2.05), height);
  }

  const outline = Array.from({ length: 10 }, (_, index) => {
    const angle = Math.PI / 2 + index * Math.PI / 5;
    const radius = index % 2 === 0 ? 0.48 : 0.208;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  for (let i = 0; i < 640; i++) {
    const edge = i % 10;
    const from = outline[edge];
    const to = outline[(edge + 1) % 10];
    const mix = random();
    const face = Math.floor(i / 10) % 2 === 0 ? 1 : -1;
    const core = i >= 495;
    const inset = core ? between(0.13, 0.82) ** 1.5 : 1;
    const x = (from[0] + (to[0] - from[0]) * mix) * inset + between(-0.015, 0.015);
    const y = (from[1] + (to[1] - from[1]) * mix) * inset + between(-0.015, 0.015);
    const z = face * (0.055 + (1 - inset) * 0.047) + between(-0.026, 0.026);
    const light = core ? between(0.24, 0.74) : between(0.48, 1.34);
    add(particleKind.star, [x, STAR_Y + y, z], [light * starRgb[0], light * starRgb[1], light * starRgb[2]],
      between(1.4, 2.8), (y + 0.44) / 0.94);
  }

  for (let i = 0; i < 360; i++) {
    const ring = i % 2;
    const angle = between(0, TAU);
    add(particleKind.ring, [Math.cos(angle), between(-0.025, 0.025), Math.sin(angle)],
      ring ? [0.50, 0.78, 1.04] : [1.18, 0.92, 0.58], between(1.05, 2.35), ring);
  }

  // Ground stardust snowbed anchoring the trunk in the winter night.
  for (let i = 0; i < 1650; i++) {
    const ringBias = random();
    const radius = ringBias < 0.28
      ? random() ** 0.85 * 1.45
      : random() ** 0.72 * 4.35;
    const angle = between(0, TAU);
    const falloff = Math.max(0.08, 1 - radius / 4.75);
    const light = between(0.06, 0.28) * falloff;
    const warm = random() < 0.16;
    const tint = warm ? goldRgb : silverRgb;
    add(particleKind.ground, [Math.cos(angle) * radius, -3.45 + between(-0.038, 0.038), Math.sin(angle) * radius],
      [light * tint[0] * 0.82, light * tint[1] * 0.88, light * tint[2] * 1.05], between(0.9, 1.95), random());
  }

  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    details: new Float32Array(details),
    anchors,
    count: positions.length / 3,
  };
}
