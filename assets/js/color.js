// Color engine: conversions, contrast, color vision simulation and palette generation.
// Pure functions with no page access, so the browser, the build and the tests share them.

/* ---------- conversions ---------- */
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const times = (m, [a, b, c]) => m.map(([x, y, z]) => x * a + y * b + z * c);

/** Accepts "#abc", "abc", "#aabbcc" or "aabbcc". Returns "#aabbcc", or null if it isn't a hex color. */
export function parseHex(text) {
  const m = String(text)
    .trim()
    .match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].toLowerCase();
  return `#${h.length === 3 ? [...h].map((c) => c + c).join('') : h}`;
}
const hexToLinear = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
const linearToHex = (rgb) =>
  `#${rgb
    .map((v) =>
      Math.round(clamp(toGamma(v), 0, 1) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

// OKLab, by Björn Ottosson: https://bottosson.github.io/posts/oklab/
function linearToLab(rgb) {
  const lms = times(
    [
      [0.4122214708, 0.5363325363, 0.0514459929],
      [0.2119034982, 0.6806995451, 0.1073969566],
      [0.0883024619, 0.2817188376, 0.6299787005],
    ],
    rgb,
  ).map(Math.cbrt);
  return times(
    [
      [0.2104542553, 0.793617785, -0.0040720468],
      [1.9779984951, -2.428592205, 0.4505937099],
      [0.0259040371, 0.7827717662, -0.808675766],
    ],
    lms,
  );
}
function lchToLinear({ l, c, h }) {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const lms = times(
    [
      [1, 0.3963377774, 0.2158037573],
      [1, -0.1055613458, -0.0638541728],
      [1, -0.0894841775, -1.291485548],
    ],
    [l, a, b],
  ).map((v) => v ** 3);
  return times(
    [
      [4.0767416621, -3.3077115913, 0.2309699292],
      [-1.2684380046, 2.6097574011, -0.3413193965],
      [-0.0041960863, -0.7034186147, 1.707614701],
    ],
    lms,
  );
}
export const hexToLab = (hex) => linearToLab(hexToLinear(hex));
export function hexToLch(hex) {
  const [l, a, b] = hexToLab(hex);
  const c = Math.hypot(a, b);
  // Grays have no hue. Report 0 rather than rounding noise.
  return { l, c: c < 0.002 ? 0 : c, h: c < 0.002 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}

const onScreen = (lch) => lchToLinear(lch).every((v) => v >= -0.0005 && v <= 1.0005);

/** The strongest chroma a screen can show at this lightness and hue. */
export function maxChroma(l, h) {
  if (l <= 0 || l >= 1) return 0;
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 16; i++) {
    const c = (lo + hi) / 2;
    if (onScreen({ l, c, h })) lo = c;
    else hi = c;
  }
  return lo;
}
/** Converts to hex, lowering chroma if the color is outside what screens can show. */
export function lchToHex({ l, c, h }) {
  const color = { l: clamp(l, 0, 1), c, h };
  return linearToHex(lchToLinear(onScreen(color) ? color : { ...color, c: Math.min(c, maxChroma(l, h)) }));
}

/* ---------- contrast ---------- */
export const luminance = (hex) => {
  const [r, g, b] = hexToLinear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio, from 1 to 21. */
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** Rounds down, so a failing 4.499 never shows as 4.5. */
export const ratioText = (ratio) => `${(Math.floor(ratio * 100 + 1e-9) / 100).toFixed(2)}:1`;
/** Black or white, whichever is easier to read on this color. Always at least 4.58:1. */
export const readableOn = (hex) =>
  contrast('#000000', hex) >= contrast('#ffffff', hex) ? '#000000' : '#ffffff';

/** The closest color, by lightness, that passes a test. Keeps the hue, and the vividness where possible. */
export function nearest(hex, passes) {
  if (passes(hex)) return hex;
  const { l, c, h } = hexToLch(hex);
  for (let d = 0.004; d <= 1; d += 0.004)
    for (const next of [l - d, l + d]) {
      if (next < 0 || next > 1) continue;
      const candidate = lchToHex({ l: next, c, h });
      if (passes(candidate)) return candidate;
    }
  return null;
}

/* ---------- color vision simulation ---------- */
// Full-severity matrices from Machado, Oliveira and Fernandes (2009), applied in linear RGB.
const VISION = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  gray: [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
};
export const visionTypes = ['typical', ...Object.keys(VISION)];
export const simulate = (hex, type) =>
  VISION[type] ? linearToHex(times(VISION[type], hexToLinear(hex)).map((v) => clamp(v, 0, 1))) : hex;

/** Perceived difference between two colors. About 0.02 is barely visible; 0.1 is clear at a glance. */
export const difference = (a, b) => {
  const [x, y] = [hexToLab(a), hexToLab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};
export const DISTINCT = 0.1;

/** The two most similar colors in a list, as seen with one type of color vision. */
export function closestPair(hexes, type) {
  const seen = hexes.map((h) => simulate(h, type));
  let best = { a: 0, b: 0, difference: Infinity };
  for (let a = 0; a < seen.length; a++)
    for (let b = a + 1; b < seen.length; b++) {
      const d = difference(seen[a], seen[b]);
      if (d < best.difference) best = { a, b, difference: d };
    }
  return best;
}

/* ---------- names ---------- */
const HUES = [
  [12, 'pink'],
  [40, 'red'],
  [72, 'orange'],
  [92, 'amber'],
  [115, 'yellow'],
  [138, 'lime'],
  [160, 'green'],
  [222, 'teal'],
  [242, 'cyan'],
  [270, 'blue'],
  [295, 'indigo'],
  [320, 'purple'],
  [345, 'magenta'],
  [360, 'pink'],
];
export function colorName(hex) {
  const { l, c, h } = hexToLch(hex);
  if (l > 0.985 && c < 0.01) return 'white';
  if (l < 0.12) return 'black';
  const tone = l < 0.45 ? 'dark ' : l > 0.8 ? 'light ' : '';
  if (c < 0.025) return `${tone}gray`;
  let hue = HUES.find(([end]) => h < end)[1];
  if (['orange', 'amber', 'red'].includes(hue) && l < 0.55 && c < 0.13 && h > 35) hue = 'brown';
  if (hue === 'red' && l > 0.64 && c < 0.2) hue = 'coral';
  return `${c < 0.06 ? 'muted ' : ''}${tone}${hue}`;
}

/* ---------- palette generation ---------- */
// Offsets are degrees around the OKLCH hue circle. "strength" scales vividness for one-hue palettes.
export const HARMONY = {
  complementary: { offsets: [0, 180] },
  analogous: { offsets: [0, 30, -30] },
  split: { offsets: [0, 150, 210] },
  triadic: { offsets: [0, 120, 240] },
  square: { offsets: [0, 90, 180, 270] },
  monochromatic: { offsets: [0, 0, 0], strength: [1, 0.6, 0.35] },
};
export const MOOD = { softer: 0.55, matched: 1, bolder: 1.6 };
export const LEVEL = { aa: 4.5, aaa: 7 };
export const ROLES = ['primary', 'secondary', 'accent', 'highlight'];
export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const STEP_L = [0.975, 0.945, 0.89, 0.82, 0.73, 0.64, 0.55, 0.465, 0.385, 0.31, 0.235];

const naturalCache = new Map();
/** The lightness where a hue can be most vivid: high for yellow, low for blue. */
function naturalLightness(h) {
  const key = Math.round(h);
  if (!naturalCache.has(key)) {
    let best = [0, 0.6];
    for (let l = 0.34; l <= 0.9; l += 0.02) {
      const c = maxChroma(l, key);
      if (c > best[0]) best = [c, l];
    }
    naturalCache.set(key, best[1]);
  }
  return naturalCache.get(key);
}

/**
 * Picks the companion colors. Hues come from the harmony. Lightness is chosen so that every pair
 * stays clearly different in typical vision, in three simulated color vision types and in grayscale.
 */
function companions(base, harmony, mood) {
  const { offsets, strength = [] } = HARMONY[harmony];
  const { l, c, h } = hexToLch(base);
  const vivid = Math.min(1, c / (maxChroma(l, h) || 1));
  const views = (hex) => visionTypes.map((t) => hexToLab(simulate(hex, t)));
  const gap = (a, b) =>
    Math.min(...a.map((x, i) => Math.hypot(x[0] - b[i][0], x[1] - b[i][1], x[2] - b[i][2])));

  const options = offsets.slice(1).map((offset, i) => {
    const hue = (h + offset + 360) % 360;
    const wanted = offset === 0 ? l : (l + naturalLightness(hue)) / 2;
    const list = [];
    for (let light = 0.3; light <= 0.901; light += 0.03) {
      const room = maxChroma(light, hue);
      const factor = MOOD[mood] * (strength[i + 1] ?? 1);
      const hex = lchToHex({ l: light, c: Math.min(room, room * vivid * factor, c * 1.3 * factor), h: hue });
      list.push({ hex, seen: views(hex), cost: (light - wanted) ** 2 });
    }
    return list.sort((a, b) => a.cost - b.cost);
  });

  let best = null;
  const search = (i, chosen, cost) => {
    if (best && cost >= best.cost) return;
    if (i === options.length) {
      best = { cost, hexes: chosen.slice(1).map((o) => o.hex) };
      return;
    }
    for (const o of options[i]) {
      if (best && cost + o.cost >= best.cost) break;
      if (chosen.every((p) => gap(p.seen, o.seen) >= DISTINCT)) search(i + 1, [...chosen, o], cost + o.cost);
    }
  };
  search(0, [{ seen: views(base) }], 0);
  return best.hexes;
}

/** Solves every interface color for one theme, so that each listed pair meets its target. */
function theme(colors, dark, target) {
  const { c, h } = hexToLch(colors[0]);
  const tint = (l, k) => lchToHex({ l, c: Math.min(c, 0.1) * k, h });
  const bg = tint(dark ? 0.2 : 0.992, dark ? 0.15 : 0.05);
  const surface = tint(dark ? 0.255 : 0.96, dark ? 0.18 : 0.14);
  const line = tint(dark ? 0.37 : 0.88, 0.2);
  const text = tint(dark ? 0.96 : 0.22, 0.25);
  const on = (...backs) => {
    const limits = backs.splice(0, 1)[0];
    return (x) => backs.every((b) => contrast(x, b) >= limits);
  };
  const muted = nearest(tint(dark ? 0.72 : 0.5, 0.3), on(target, bg, surface));
  const edge = nearest(tint(dark ? 0.6 : 0.6, 0.3), on(3, bg, surface));
  const inks = ['#ffffff', dark ? bg : text];
  const roles = colors.map((hex) => {
    const own = hexToLch(hex);
    const soft = lchToHex({ l: dark ? 0.31 : 0.935, c: Math.min(own.c, dark ? 0.07 : 0.045), h: own.h });
    const label = (fill) => inks.find((ink) => contrast(ink, fill) >= target);
    const fill = nearest(hex, (x) => on(3, bg, surface)(x) && label(x));
    return { fill, onFill: label(fill), text: nearest(hex, on(target, bg, surface, soft)), soft };
  });
  return { bg, surface, line, edge, text, muted, roles };
}

/** Eleven tints and shades of one color, from 50 (lightest) to 950 (darkest). */
export function scale(hex) {
  const { l, c, h } = hexToLch(hex);
  const vivid = Math.min(1, c / (maxChroma(l, h) || 1));
  return STEP_L.map((step) => {
    const ends = step > 0.9 ? 0.6 : 1;
    return lchToHex({ l: step, c: Math.min(c * 1.1, maxChroma(step, h) * vivid) * ends, h });
  });
}

export const DEFAULTS = { base: '#0b7285', harmony: 'split', mood: 'matched', level: 'aa' };

/** Replaces anything missing or unknown with a default, so a damaged link still opens. */
export function cleanSettings(s = {}) {
  return {
    base: parseHex(s.base ?? '') ?? DEFAULTS.base,
    harmony: Object.hasOwn(HARMONY, s.harmony ?? '') ? s.harmony : DEFAULTS.harmony,
    mood: Object.hasOwn(MOOD, s.mood ?? '') ? s.mood : DEFAULTS.mood,
    level: Object.hasOwn(LEVEL, s.level ?? '') ? s.level : DEFAULTS.level,
  };
}

/** Builds a whole palette from a base color, harmony, mood and contrast level. */
export function generate(settings) {
  const s = cleanSettings(settings);
  const hexes = [s.base, ...companions(s.base, s.harmony, s.mood)];
  const target = LEVEL[s.level];
  return {
    settings: s,
    target,
    colors: hexes.map((hex, i) => ({ role: ROLES[i], hex, name: colorName(hex) })),
    light: theme(hexes, false, target),
    dark: theme(hexes, true, target),
  };
}

const title = (s) => s[0].toUpperCase() + s.slice(1);
/** Every color pair the palette promises will pass, with the ratio each one needs. */
export function pairs(palette, mode) {
  const t = palette[mode];
  const need = palette.target;
  const list = [
    ['Body text on background', t.text, t.bg, need],
    ['Body text on surface', t.text, t.surface, need],
    ['Muted text on background', t.muted, t.bg, need],
    ['Muted text on surface', t.muted, t.surface, need],
    ['Control border on background', t.edge, t.bg, 3],
    ['Control border on surface', t.edge, t.surface, 3],
  ];
  t.roles.forEach((r, i) => {
    const name = title(ROLES[i]);
    list.push(
      [`${name} button label`, r.onFill, r.fill, need],
      [`${name} fill on background`, r.fill, t.bg, 3],
      [`${name} fill on surface`, r.fill, t.surface, 3],
      [`${name} text on background`, r.text, t.bg, need],
      [`${name} text on surface`, r.text, t.surface, need],
      [`${name} text on its soft tint`, r.text, r.soft, need],
      [`Body text on ${ROLES[i]} soft tint`, t.text, r.soft, need],
    );
  });
  return list.map(([use, front, back, needs]) => {
    const ratio = contrast(front, back);
    return { use, front, back, needs, ratio, passes: ratio >= needs, graphic: needs === 3 };
  });
}
