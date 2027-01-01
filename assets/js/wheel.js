// The halftone wheel. Angle is hue and distance from the middle is lightness.
// Dots swell around the palette's hues and near the pointer.
import { lchToHex, maxChroma, readableOn, simulate } from './color.js';

const SPOKES = 72;
const RINGS = 17;
const INNER = 0.29; // dot rings, as a share of the wheel's radius
const OUTER = 0.95;
const HUB = 0.235;
const DARK = 0.26;
const LIGHT = 0.95;
const rad = (deg) => (deg * Math.PI) / 180;
const mix = (a, b, t) => a + (b - a) * t;
const limit = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const apart = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

// Ring distances grow evenly in ratio, so dots keep the same proportions from the middle to the rim.
const atLightness = (l) => INNER * (OUTER / INNER) ** ((limit(l, DARK, LIGHT) - DARK) / (LIGHT - DARK));
const lightnessAt = (r) =>
  DARK + ((LIGHT - DARK) * Math.log(limit(r, INNER, OUTER) / INNER)) / Math.log(OUTER / INNER);

const DOTS = [];
for (let ring = 0; ring < RINGS; ring++)
  for (let k = 0; k < SPOKES; k++) {
    const l = mix(DARK, LIGHT, ring / (RINGS - 1));
    const h = ((k + (ring % 2) / 2) * 360) / SPOKES;
    const r = atLightness(l);
    DOTS.push({
      l,
      h,
      r,
      x: r * Math.cos(rad(h)),
      y: r * Math.sin(rad(h)),
      c: maxChroma(l, h),
      size: (Math.PI * r) / SPOKES,
    });
  }
const inks = new Map();
function dotColors(strength, vision) {
  const key = `${Math.round(strength * 20)} ${vision}`;
  if (!inks.has(key)) {
    if (inks.size > 60) inks.clear();
    const s = Math.round(strength * 20) / 20;
    inks.set(
      key,
      DOTS.map((d) => simulate(lchToHex({ l: d.l, c: d.c * s, h: d.h }), vision)),
    );
  }
  return inks.get(key);
}

/**
 * Draws one frame. `marks` are { h, l, hex, show }, the first being the base color.
 * `bloom` runs 0 to 1 as the wheel opens, `ripple` 0 to 1 as a wave passes, `pointer` is in wheel units.
 */
export function paint(
  canvas,
  { marks, strength, vision = 'typical', bloom = 1, ripple = 1, pointer, label },
) {
  const size = canvas.clientWidth;
  if (!size) return;
  const px = Math.round(size * Math.min(2, devicePixelRatio || 1));
  if (canvas.width !== px) canvas.width = canvas.height = px;
  const g = canvas.getContext('2d');
  const R = px / 2;
  g.setTransform(R, 0, 0, R, R, R);
  g.clearRect(-1, -1, 2, 2);

  const colors = dotColors(Math.max(0.4, strength), vision);
  const shown = marks.filter((m) => m.show > 0.01);
  DOTS.forEach((d, i) => {
    let swell = 0;
    for (const m of shown) swell = Math.max(swell, m.show * Math.exp(-((apart(d.h, m.h) / 11) ** 2)));
    if (pointer)
      swell = Math.max(swell, 0.85 * Math.exp(-(((d.x - pointer.x) ** 2 + (d.y - pointer.y) ** 2) / 0.018)));
    const wave = ripple < 1 ? Math.exp(-(((d.r - mix(0.2, 1.15, ripple)) / 0.09) ** 2)) * 0.7 : 0;
    const open = limit(bloom * 2.2 - d.r * 1.2, 0, 1);
    const r = d.size * (0.4 + 0.58 * Math.max(swell, wave)) * open;
    if (r <= 0) return;
    g.fillStyle = colors[i];
    g.beginPath();
    g.arc(d.x, d.y, r, 0, 7);
    g.fill();
  });

  const place = (m) => {
    const r = atLightness(m.l);
    return [r * Math.cos(rad(m.h)), r * Math.sin(rad(m.h))];
  };
  g.lineWidth = 0.008;
  for (const m of shown) {
    const [x, y] = place(m);
    g.globalAlpha = m.show * bloom;
    g.strokeStyle = '#fff';
    g.beginPath();
    g.moveTo(HUB * Math.cos(rad(m.h)), HUB * Math.sin(rad(m.h)));
    g.lineTo(x, y);
    g.stroke();
  }
  [...shown].reverse().forEach((m) => {
    const [x, y] = place(m);
    const r = (m === marks[0] ? 0.066 : 0.052) * m.show * bloom;
    for (const [grow, ink] of [
      [0.02, '#000'],
      [0.014, '#fff'],
      [0, simulate(m.hex, vision)],
    ]) {
      g.fillStyle = ink;
      g.beginPath();
      g.arc(x, y, r + grow, 0, 7);
      g.fill();
    }
  });
  g.globalAlpha = 1;
  const hub = simulate(marks[0].hex, vision);
  g.fillStyle = hub;
  g.beginPath();
  g.arc(0, 0, HUB * limit(bloom * 2, 0, 1), 0, 7);
  g.fill();

  if (label && bloom > 0.5) {
    g.setTransform(1, 0, 0, 1, R, R);
    g.fillStyle = readableOn(marks[0].hex);
    g.textAlign = 'center';
    const words = label.name.split(' ');
    const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words;
    let font = R * 0.082;
    const face = (s) => (g.font = `${s}px "Dela Gothic One", sans-serif`);
    face(font);
    const wide = Math.max(...lines.map((l) => g.measureText(l).width));
    if (wide > R * 0.38) face((font *= (R * 0.38) / wide));
    const top = -((lines.length - 1) * font * 1.05) / 2 - R * 0.01;
    lines.forEach((line, i) => g.fillText(line, 0, top + i * font * 1.05));
    g.font = `600 ${R * 0.052}px "Schibsted Grotesk", sans-serif`;
    g.fillText(label.hex, 0, top + lines.length * font * 1.05 + R * 0.005);
  }
}

/** Runs the large wheel: eases toward new palettes and reports where people drag. */
export function createWheel(canvas, { aim, done }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let goal = null;
  let now = null;
  let pointer = null;
  let dragging = false;
  let bloom = 0;
  let ripple = 1;
  let frame = 0;
  let before = 0;
  let late = 0;

  const draw = () => paint(canvas, { ...now, bloom, ripple, pointer });
  function step(time) {
    frame = 0;
    // Follow the clock, so a slow or background page catches up instead of stalling half open.
    const dt = limit((time - before) / 1000, 0, 1.2);
    before = time;
    const t = 1 - Math.exp(-dt * (dragging ? 30 : 7));
    let moving = false;
    now.label = goal.label;
    now.strength = mix(now.strength, goal.strength, t);
    now.marks.forEach((m, i) => {
      const to = goal.marks[i];
      const turn = ((((to.h - m.h) % 360) + 540) % 360) - 180;
      m.h += turn * t;
      m.l = mix(m.l, to.l, t);
      m.show = mix(m.show, to.show, t);
      m.hex = to.hex;
      moving ||= Math.abs(turn) > 0.05 || Math.abs(to.l - m.l) > 0.001 || Math.abs(to.show - m.show) > 0.005;
    });
    if (bloom < 1) bloom = Math.min(1, bloom + dt / 1.1);
    if (ripple < 1) ripple = Math.min(1, ripple + dt / 0.9);
    draw();
    if (moving || bloom < 1 || ripple < 1) frame = requestAnimationFrame(step);
  }
  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    now = { ...goal, marks: goal.marks.map((m) => ({ ...m })) };
    bloom = ripple = 1;
    draw();
  }
  const wake = () => {
    if (!now) return;
    if (calm.matches) return settle();
    if (!frame) {
      before = performance.now();
      frame = requestAnimationFrame(step);
    }
    // Background pages may get no frames at all. Show the finished wheel there.
    clearTimeout(late);
    late = setTimeout(() => performance.now() - before > 400 && settle(), 1500);
  };
  const where = (e) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - box.left) / box.width) * 2 - 1,
      y: ((e.clientY - box.top) / box.height) * 2 - 1,
    };
  };
  const send = (p) => {
    const r = Math.hypot(p.x, p.y);
    aim({ h: ((Math.atan2(p.y, p.x) * 180) / Math.PI + 360) % 360, l: r > HUB ? lightnessAt(r) : null });
  };
  canvas.addEventListener('pointerdown', (e) => {
    const p = where(e);
    const r = Math.hypot(p.x, p.y);
    if (e.button || r < HUB || r > 1) return;
    canvas.setPointerCapture(e.pointerId);
    dragging = true;
    send(p);
  });
  canvas.addEventListener('pointermove', (e) => {
    pointer = e.pointerType === 'mouse' ? where(e) : null;
    if (dragging) send(where(e));
    wake();
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = null;
    wake();
  });
  for (const type of ['pointerup', 'pointercancel'])
    canvas.addEventListener(type, () => {
      if (!dragging) return;
      dragging = false;
      done();
    });
  new ResizeObserver(() => now && draw()).observe(canvas);
  document.fonts?.ready.then(() => now && draw());

  return {
    show(next) {
      goal = next;
      now ??= { ...next, marks: next.marks.map((m) => ({ ...m })) };
      wake();
    },
    wave() {
      ripple = 0;
      wake();
    },
  };
}
