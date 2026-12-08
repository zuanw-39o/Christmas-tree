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

const tiers = Array.from({ length: 15 }, (_, index) => {
  const level = index / 15;
  const count = Math.round(18 - level * 12);
  return {
    level,
    branches: Array.from({ length: count }, (_, branch) => ({
      angle: branch / count * TAU + index * 2.39996,
      length: radiusAt(level) * (0.78 + 0.17 * Math.sin(branch * 7.27 + index * 3.05)),
      dip: 0.14 + 0.13 * (0.5 + 0.5 * Math.cos(branch * 3.31 + index)),
      lift: 0.13 * Math.sin(branch * 2.91 + index * 4.14),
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

  for (let i = 0; i < 21600; i++) {
    const tier = tiers[Math.floor(random() ** 1.28 * tiers.length)];
    const branch = tier.branches[Math.floor(random() * tier.branches.length)];
    const twigRoot = Math.floor(between(2, 10)) / 11;
    const twig = random() ** 0.72;
    const sign = random() < 0.5 ? -1 : 1;
    const mainStem = random() < 0.24;
    const along = mainStem ? between(0.10, 1.04) : twigRoot + (1 - twigRoot) * twig * 0.57;
    const spread = mainStem ? 0 : sign * (1 - twigRoot) * branch.length * twig * 0.30;
    const fuzzy = between(-0.095, 0.095) * (0.48 + 0.52 * (1 - tier.level));
    const point = branchPoint(tier, branch, along, spread + fuzzy);
    point[1] += between(-0.14, 0.14) * (1 - 0.42 * along) - twig * 0.05;
    const glint = random();
    const light = 0.175 + 0.34 * glint ** 2.6 + (glint > 0.980 ? 0.76 : 0);
    const ice = between(0.66, 1.0);
    add(particleKind.silver, point, [
      light * silverRgb[0] * ice,
      light * silverRgb[1] * (0.94 + 0.08 * ice),
      light * silverRgb[2],
    ],
      between(1.0, 2.08) + glint ** 4 * 1.05, (point[1] - BASE + 0.42) / (CROWN_HEIGHT + 0.48));
  }

  // Lush inner crown foliage & warm fairy sparkles filling the core without washing out front ornaments.
  for (let i = 0; i < 4600; i++) {
    const level = random() ** 1.22 * 0.92;
    const angle = between(0, TAU);
    const maxR = radiusAt(level);
    const radial = maxR * (0.06 + random() ** 0.78 * 0.72);
    const y = heightAt(level) + between(-0.18, 0.22);
    const coreDepth = 1 - radial / (maxR + 0.01);
    const warmMix = random() < (0.08 + 0.08 * coreDepth);
    const base = warmMix ? goldRgb : silverRgb;
    const light = between(0.11, 0.25) + coreDepth * 0.08 + (random() < 0.045 ? 0.34 : 0);
    add(particleKind.silver, [Math.cos(angle) * radial, y, Math.sin(angle) * radial], [
      light * base[0],
      light * base[1],
      light * base[2],
    ], between(1.08, 2.15), (y - BASE + 0.42) / (CROWN_HEIGHT + 0.48));
  }

  // Flowing champagne-gold spiral garland with crisp contrast.
  for (let i = 0; i < 3200; i++) {
    const along = (i + random()) / 3200;
    const strand = i % 2 === 0 ? 1 : -1;
    const level = 0.032 + along * 0.90;
    const angle = along * TAU * 4.35 + 0.72;
    const weave = Math.sin(angle * 6.0);
    const radius = radiusAt(level) * 0.955 + 0.056 * strand * Math.cos(angle * 6.0) + between(-0.042, 0.042);
    const y = heightAt(level) - 0.05 + strand * 0.054 * weave + between(-0.040, 0.040);
    const light = between(0.32, 0.78) + (random() < 0.10 ? 0.68 : 0);
    const goldWarm = between(0.88, 1.12);
    add(particleKind.gold, [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      [light * goldRgb[0], light * goldRgb[1] * goldWarm, light * goldRgb[2] * goldWarm], between(1.30, 2.55), along);
  }

  function ornamentPosition(index, count, offset, start, span, radiusScale) {
    const level = start + span * ((index + between(0.18, 0.82)) / count);
    const angle = index * 2.39996 + offset + between(-0.13, 0.13);
    const radius = radiusAt(level) * radiusScale * between(0.91, 1.04);
    return [Math.cos(angle) * radius, heightAt(level) + between(-0.1, 0.1), Math.sin(angle) * radius];
  }

  for (let i = 0; i < 96; i++) {
    const point = ornamentPosition(i, 96, 0.3, 0.03, 0.89, 0.90);
    const order = random();
    anchors.push({ point, label: 'blue.light()', color: '#8ed9ff', order, kind: particleKind.blue });
    for (let j = 0; j < 6; j++) {
      const position = point.map((value) => value + (j === 0 ? 0 : between(-0.045, 0.045)));
      add(particleKind.blue, position, j === 0 ? blueCore : blueHalo,
        j === 0 ? between(3.6, 5.0) : between(1.1, 2.2), order);
    }
  }

  for (let i = 0; i < 42; i++) {
    const point = ornamentPosition(i, 42, 2.3, 0.05, 0.82, 0.97);
    const size = between(0.105, 0.168) * (1 - i / 125);
    const order = random();
    const useAlt = i % 2 === 1;
    const baseRgb = useAlt ? ornamentAltRgb : rubyRgb;
    anchors.push({
      point,
      label: 'ruby.hang()',
      color: useAlt ? '#8ef0e8' : '#ffa2ba',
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
        point[1] + size * 1.04 + between(-0.012, 0.012),
        point[2] + Math.sin(capAngle) * capR,
      ], [goldRgb[0] * 0.95, goldRgb[1] * 0.95, goldRgb[2] * 0.95], between(1.25, 1.85), order);
    }
    for (let j = 0; j < 56; j++) {
      const y = between(-1, 1);
      const angle = between(0, TAU);
      const reach = Math.sqrt(1 - y * y);
      const x = Math.cos(angle) * reach;
      const z = Math.sin(angle) * reach;
      const highlight = Math.max(0, 0.72 * y + 0.66 * Math.cos(angle - radial) * reach) ** 3.6;
      const tone = between(0.76, 1.18);
      add(particleKind.ruby, [point[0] + size * x, point[1] + size * y, point[2] + size * z],
        [
          baseRgb[0] * tone + highlight * 0.92,
          baseRgb[1] * tone + highlight * 0.82,
          baseRgb[2] * tone + highlight * 0.86,
        ],
        between(1.30, 2.38) + highlight * 0.55, order);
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
