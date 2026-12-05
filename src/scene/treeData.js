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
  const rubyRgb = theme.ruby ?? [0.42, 0.03, 0.08];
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
    const tier = tiers[Math.floor(random() ** 1.32 * tiers.length)];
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
    const light = 0.10 + 0.30 * glint ** 3 + (glint > 0.985 ? 0.70 : 0);
    const ice = between(0.63, 1.0);
    add(particleKind.silver, point, [
      light * silverRgb[0] * ice,
      light * silverRgb[1] * (0.94 + 0.08 * ice),
      light * silverRgb[2],
    ],
      between(0.9, 2.0) + glint ** 4 * 1.05, (point[1] - BASE + 0.42) / (CROWN_HEIGHT + 0.48));
  }

  for (let i = 0; i < 2210; i++) {
    const along = (i + random()) / 2210;
    const strand = i % 2 === 0 ? 1 : -1;
    const level = 0.035 + along * 0.89;
    const angle = along * TAU * 4.3 + 0.72;
    const weave = Math.sin(angle * 6.0);
    const radius = radiusAt(level) * 0.94 + 0.058 * strand * Math.cos(angle * 6.0) + between(-0.047, 0.047);
    const y = heightAt(level) - 0.06 + strand * 0.056 * weave + between(-0.046, 0.046);
    const light = between(0.21, 0.66) + (random() < 0.07 ? 0.61 : 0);
    const goldWarm = between(0.86, 1.14);
    add(particleKind.gold, [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      [light * goldRgb[0], light * goldRgb[1] * goldWarm, light * goldRgb[2] * goldWarm], between(1.15, 2.32), along);
  }

  function ornamentPosition(index, count, offset, start, span, radiusScale) {
    const level = start + span * ((index + between(0.18, 0.82)) / count);
    const angle = index * 2.39996 + offset + between(-0.13, 0.13);
    const radius = radiusAt(level) * radiusScale * between(0.91, 1.04);
    return [Math.cos(angle) * radius, heightAt(level) + between(-0.1, 0.1), Math.sin(angle) * radius];
  }

  for (let i = 0; i < 94; i++) {
    const point = ornamentPosition(i, 94, 0.3, 0.03, 0.89, 0.89);
    const order = random();
    anchors.push({ point, label: 'blue.light()', color: '#8ed9ff', order, kind: particleKind.blue });
    for (let j = 0; j < 6; j++) {
      const position = point.map((value) => value + (j === 0 ? 0 : between(-0.045, 0.045)));
      add(particleKind.blue, position, j === 0 ? blueCore : blueHalo,
        j === 0 ? between(3.5, 4.8) : between(1.1, 2.2), order);
    }
  }

  for (let i = 0; i < 34; i++) {
    const point = ornamentPosition(i, 34, 2.3, 0.045, 0.81, 0.91);
    const size = between(0.080, 0.139) * (1 - i / 105);
    const order = random();
    anchors.push({ point, label: 'ruby.hang()', color: '#ffa2ba', order, kind: particleKind.ruby });
    const radial = Math.atan2(point[2], point[0]);
    for (let j = 0; j < 42; j++) {
      const y = between(-1, 1);
      const angle = between(0, TAU);
      const reach = Math.sqrt(1 - y * y);
      const x = Math.cos(angle) * reach;
      const z = Math.sin(angle) * reach;
      const highlight = Math.max(0, 0.73 * y + 0.64 * Math.cos(angle - radial) * reach) ** 4;
      const rubyTone = between(0.75, 1.22);
      add(particleKind.ruby, [point[0] + size * x, point[1] + size * y, point[2] + size * z],
        [rubyRgb[0] * rubyTone + highlight * 0.85, rubyRgb[1] * rubyTone + highlight * 0.30, rubyRgb[2] * rubyTone + highlight * 0.31],
        between(1.15, 2.18) + highlight * 0.48, order);
    }
  }

  for (let i = 0; i < 850; i++) {
    const height = random();
    const angle = between(0, TAU);
    const radius = between(0.05, 0.22) * (1 + (1 - height) ** 5 * 0.98);
    const light = between(0.14, 0.61);
    add(particleKind.copper, [Math.cos(angle) * radius, -3.43 + height * 1.15, Math.sin(angle) * radius],
      [light * copperRgb[0], light * copperRgb[1], light * copperRgb[2]], between(0.95, 2.0), height);
  }

  const outline = Array.from({ length: 10 }, (_, index) => {
    const angle = Math.PI / 2 + index * Math.PI / 5;
    const radius = index % 2 === 0 ? 0.48 : 0.208;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  for (let i = 0; i < 620; i++) {
    const edge = i % 10;
    const from = outline[edge];
    const to = outline[(edge + 1) % 10];
    const mix = random();
    const face = Math.floor(i / 10) % 2 === 0 ? 1 : -1;
    const core = i >= 480;
    const inset = core ? between(0.13, 0.82) ** 1.5 : 1;
    const x = (from[0] + (to[0] - from[0]) * mix) * inset + between(-0.015, 0.015);
    const y = (from[1] + (to[1] - from[1]) * mix) * inset + between(-0.015, 0.015);
    const z = face * (0.055 + (1 - inset) * 0.047) + between(-0.026, 0.026);
    const light = core ? between(0.20, 0.70) : between(0.46, 1.30);
    add(particleKind.star, [x, STAR_Y + y, z], [light * starRgb[0], light * starRgb[1], light * starRgb[2]],
      between(1.4, 2.8), (y + 0.44) / 0.94);
  }

  for (let i = 0; i < 340; i++) {
    const ring = i % 2;
    const angle = between(0, TAU);
    add(particleKind.ring, [Math.cos(angle), between(-0.025, 0.025), Math.sin(angle)],
      ring ? [0.45, 0.75, 1.0] : [1.10, 0.87, 0.53], between(1.0, 2.3), ring);
  }

  for (let i = 0; i < 840; i++) {
    const radius = random() ** 0.74 * 3.65;
    const angle = between(0, TAU);
    const light = between(0.026, 0.17) * (1 - radius / 4.4);
    add(particleKind.ground, [Math.cos(angle) * radius, -3.46 + between(-0.036, 0.036), Math.sin(angle) * radius],
      [light * 0.52, light * 0.82, light * 1.48], between(0.8, 1.75), random());
  }

  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    details: new Float32Array(details),
    anchors,
    count: positions.length / 3,
  };
}
