// The lab: controls, wheel, palette panel and the contrast, vision, export and saved views.
import {
  DISTINCT,
  HARMONY,
  STEPS,
  cleanSettings,
  closestPair,
  colorName,
  contrast,
  generate,
  hexToLch,
  lchToHex,
  maxChroma,
  nearest,
  pairs,
  parseHex,
  ratioText,
  readableOn,
  scale,
  simulate,
} from './color.js';
import { glyph, poster } from './art.js';
import { HARMONIES, LEVELS, MOODS, VISION_TYPES } from './data.js';
import { FORMATS } from './export.js';
import { siteTheme } from './theme.js';
import { createWheel, paint } from './wheel.js';

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const title = (s) => s[0].toUpperCase() + s.slice(1);
const harmonyName = (id) => HARMONIES.find((h) => h.id === id).name;
const VIEWS = {
  palette: '',
  contrast: 'Contrast',
  vision: 'Color vision',
  export: 'Export',
  saved: 'Saved palettes',
};
const SITE_TITLE = document.title;

function say(text) {
  $('say').textContent = '';
  setTimeout(() => ($('say').textContent = text), 50);
}
async function copy(text, button, what) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    document.body.append(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    button.focus();
    if (!ok) return say('Your browser blocked copying. Select the text and copy it yourself.');
  }
  say(`${what} copied`);
  const label = button.querySelector('[data-label]') ?? button;
  label.dataset.was ??= label.textContent;
  label.textContent = 'Copied';
  clearTimeout(label.timer);
  label.timer = setTimeout(() => {
    label.textContent = label.dataset.was;
    delete label.dataset.was;
  }, 1500);
}

/* ---------- state ---------- */
let settings = cleanSettings(Object.fromEntries(new URLSearchParams(location.search)));
let palette = generate(settings);
// Hue, lightness and vividness are kept apart from the hex so that sliders never drift.
let tune = toTune(settings.base);
let committed = settings;
const past = [];

function toTune(hex, previous) {
  const { l, c, h } = hexToLch(hex);
  return { h: c ? h : (previous?.h ?? 0), l, v: c ? Math.min(1, c / maxChroma(l, h)) : 0 };
}
const fromTune = (t) => lchToHex({ l: t.l, c: maxChroma(t.l, t.h) * t.v, h: t.h });
const query = (s) => `?${new URLSearchParams({ ...s, base: s.base.slice(1) })}`;

/** Shows new settings. Pass done=false while a slider or the wheel is still moving. */
function update(change, { done = true, keepTune = false } = {}) {
  settings = cleanSettings({ ...settings, ...change });
  palette = generate(settings);
  if (!keepTune) tune = toTune(settings.base, tune);
  render();
  if (done) commit();
}
function commit() {
  if (query(settings) === query(committed)) return;
  past.push(committed);
  committed = settings;
  $('undo').disabled = false;
  store(() => history.replaceState(null, '', query(settings) + location.hash));
}
function store(action) {
  try {
    return action();
  } catch {
    return undefined;
  }
}

/* ---------- wheel ---------- */
const wheel = createWheel($('wheel'), {
  aim({ h, l }) {
    tune.h = h;
    if (l !== null) tune.l = l;
    update({ base: fromTune(tune) }, { done: false, keepTune: true });
  },
  done: commit,
});
/** The wheel's markers. Unused ones wait at the base color, so they slide out when needed. */
function marksFor(p, hue) {
  const { offsets } = HARMONY[p.settings.harmony];
  return [0, 1, 2, 3].map((i) => {
    const color = p.colors[i] ?? p.colors[0];
    return {
      h: hue + (offsets[i] ?? 0),
      l: hexToLch(color.hex).l,
      hex: color.hex,
      show: p.colors[i] ? 1 : 0,
    };
  });
}
function drawWheel() {
  wheel.show({
    marks: marksFor(palette, tune.h),
    strength: tune.v,
    label: { name: title(colorName(settings.base)), hex: settings.base },
  });
  $('wheel').setAttribute(
    'aria-label',
    `Color wheel showing a ${harmonyName(settings.harmony).toLowerCase()} palette: ${palette.colors.map((c) => `${c.role} ${c.name} ${c.hex}`).join(', ')}. Use the sliders under Fine-tune the base to change it with a keyboard.`,
  );
}

/* ---------- palette ---------- */
function siteHtml(t, mode) {
  const r = (i) => t.roles[i % t.roles.length];
  const bars = [52, 84, 66, 100, 74, 92];
  return `<div class="mock" role="img" aria-label="Sample clinic website in the ${mode} theme, with a heading, text, a link, buttons, a notice, a form field and a bar chart" style="background:${t.bg};color:${t.text}">
<p class="mock-top"><b>Riverside Clinic</b><span style="color:${t.muted}">${title(mode)} theme</span></p>
<p class="mock-h">Flu shots, no appointment needed</p>
<p>Walk in any weekday. <span style="color:${r(0).text};text-decoration:underline">See clinic hours</span></p>
<p class="mock-row"><span class="mock-b" style="background:${r(0).fill};color:${r(0).onFill}">Find a clinic</span><span class="mock-b" style="background:${r(1).fill};color:${r(1).onFill}">Get a reminder</span></p>
<p class="mock-n" style="background:${r(1).soft};color:${r(1).text}">Closed on Monday</p>
<p class="mock-i" style="border-color:${t.edge};color:${t.muted}">ZIP code</p>
<div class="mock-c" style="background:${t.surface}"><div class="bars">${bars.map((h, i) => `<span style="height:${h}%;background:${r(i).fill}"></span>`).join('')}</div><p style="color:${t.muted}">Visits by clinic</p></div>
</div>`;
}
function drawBands() {
  const list = $('colors');
  if (list.children.length !== palette.colors.length)
    list.innerHTML = palette.colors
      .map(
        (c) =>
          `<li><span class="role">${title(c.role)}</span><span class="name"></span><button type="button"><span data-label></span><span class="vh">, copy ${c.role} color</span></button></li>`,
      )
      .join('');
  // Reuse the same elements so the colors can glide from one palette to the next.
  palette.colors.forEach((c, i) => {
    const li = list.children[i];
    li.style.background = c.hex;
    li.style.color = readableOn(c.hex);
    li.children[1].textContent = title(c.name);
    const button = li.querySelector('button');
    button.dataset.copy = c.hex;
    const label = button.firstChild;
    clearTimeout(label.timer);
    delete label.dataset.was;
    label.textContent = c.hex;
  });
}
function drawPanel() {
  $('p-title').textContent = `${harmonyName(settings.harmony)} palette`;
  drawBands();
  const light = palette.light;
  $('work').innerHTML =
    `<div class="sheet" role="img" aria-label="Sample poster with a geometric pattern in the palette colors">${poster(palette, 4, 5)}<div style="background:${light.roles[0].fill};color:${light.roles[0].onFill}"><p class="sheet-h">Summer health fair</p><p>Free checkups, food and music. Saturday, June 12.</p></div></div>${siteHtml(light, 'light')}${siteHtml(palette.dark, 'dark')}`;
  const changed = palette.colors.filter((c, i) => light.roles[i].text !== c.hex);
  const names = new Intl.ListFormat('en').format(changed.map((c) => c.role));
  const many = changed.length > 1;
  const gray = hexToLch(settings.base).c < 0.02;
  $('p-note').innerHTML =
    (changed.length
      ? `${title(names)} ${many ? 'need' : 'needs'} a darker version for small text on a light page, so Palette Lab made ${many ? 'them' : 'one'} and left the ${many ? 'originals' : 'original'} alone. `
      : 'Every color already works as small text on a light page, so nothing was changed. ') +
    `<a href="#contrast">See all ${pairs(palette, 'light').length * 2} checked pairs</a>` +
    (gray ? '. Your base is gray, so its companions are gray too. Raise the vividness for more color.' : '');
  $('scales').innerHTML =
    '<h2 class="vh">Tints and shades. Select one to copy its hex code.</h2>' +
    palette.colors
      .map(
        (c) =>
          `<ul class="scale" aria-label="${title(c.role)} tints and shades">${scale(c.hex)
            .map(
              (hex, i) =>
                `<li><button type="button" data-copy="${hex}" style="background:${hex};color:${readableOn(hex)}"><span class="vh">${title(c.role)} </span><span data-label>${STEPS[i]}</span><span class="vh">, ${hex}</span></button></li>`,
            )
            .join('')}</ul>`,
      )
      .join('');
}
function dress() {
  for (const [name, value] of Object.entries(siteTheme(palette)))
    document.documentElement.style.setProperty(name, value);
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-copy]');
  if (button) copy(button.dataset.copy, button, button.dataset.copy);
});

/* ---------- controls ---------- */
const options = (items) => items.map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join('');
$('harmony').innerHTML = HARMONIES.map(
  (h) =>
    `<label><input type="radio" name="harmony" value="${h.id}"><span>${glyph(HARMONY[h.id].offsets, HARMONY[h.id].strength)}${h.name}</span></label>`,
).join('');
$('mood').innerHTML = options(MOODS);
$('level').innerHTML = options(LEVELS);

function drawControls() {
  if (document.activeElement !== $('base') || parseHex($('base').value) !== settings.base)
    $('base').value = settings.base;
  $('picker').value = settings.base;
  for (const k of ['mood', 'level']) $(k).value = settings[k];
  document.querySelector(`input[name=harmony][value=${settings.harmony}]`).checked = true;
  const value = { h: Math.round(tune.h) % 360, l: Math.round(tune.l * 100), v: Math.round(tune.v * 100) };
  for (const k of ['h', 'l', 'v']) $(`s-${k}`).value = value[k];
  $('s-h').setAttribute('aria-valuetext', `${value.h} degrees, ${colorName(settings.base)}`);
  $('s-l').setAttribute('aria-valuetext', `${value.l} percent`);
  $('s-v').setAttribute('aria-valuetext', `${value.v} percent`);
}
function baseError(text) {
  $('base-e').textContent = text;
  $('base').toggleAttribute('aria-invalid', !!text);
  if (text) $('base').setAttribute('aria-invalid', 'true');
}
$('controls').addEventListener('submit', (e) => e.preventDefault());
$('base').addEventListener('input', () => {
  const text = $('base').value;
  const hex = parseHex(text);
  if (hex) baseError('');
  // Wait for all six digits while typing, so "#0b7" doesn't flash past on the way to "#0b7285".
  if (hex && text.replace('#', '').length === 6) update({ base: hex }, { done: false });
});
$('base').addEventListener('change', () => {
  const hex = parseHex($('base').value);
  if (!hex) return baseError('Enter a hex code with 3 or 6 digits, such as #0b7285.');
  baseError('');
  update({ base: hex });
});
$('picker').addEventListener('input', () => update({ base: $('picker').value }, { done: false }));
$('picker').addEventListener('change', commit);
for (const k of ['harmony', 'mood', 'level'])
  $(k).addEventListener('change', () => update({ [k]: $(k).value }));
for (const k of ['h', 'l', 'v']) {
  $(`s-${k}`).addEventListener('input', () => {
    tune[k] = k === 'h' ? +$('s-h').value : $(`s-${k}`).value / 100;
    update({ base: fromTune(tune) }, { done: false, keepTune: true });
  });
  $(`s-${k}`).addEventListener('change', commit);
}
const describe = () =>
  `${harmonyName(settings.harmony)} palette: ${palette.colors.map((c) => c.name).join(', ')}`;
$('shuffle').addEventListener('click', () => {
  const others = HARMONIES.filter((h) => h.id !== settings.harmony);
  const harmony = others[Math.floor(Math.random() * others.length)].id;
  const h = Math.random() * 360;
  const l = 0.4 + Math.random() * 0.32;
  const base = $('keep').checked
    ? settings.base
    : lchToHex({ l, c: maxChroma(l, h) * (0.55 + Math.random() * 0.4), h });
  baseError('');
  update({ base, harmony });
  wheel.wave();
  say(describe());
});
$('undo').addEventListener('click', () => {
  settings = committed = past.pop();
  baseError('');
  update({});
  store(() => history.replaceState(null, '', query(settings) + location.hash));
  if (!past.length) {
    $('undo').disabled = true;
    $('shuffle').focus();
  }
  say(`Undone. ${describe()}`);
});
$('link').addEventListener('click', () =>
  copy(new URL(`${query(settings)}#palette`, location.href).href, $('link'), 'Link'),
);
document.addEventListener('change', (e) => {
  if (e.target.name === 'harmony') update({ harmony: e.target.value });
  if (e.target.name === 'pmode') drawPairs();
});

/* ---------- contrast ---------- */
const mode = (name) => document.querySelector(`input[name=${name}]:checked`).value;
function drawPairs() {
  const list = pairs(palette, mode('pmode'));
  const passed = list.filter((p) => p.passes).length;
  $('pairs-n').textContent = `${passed} of ${list.length} pairs pass in the ${mode('pmode')} theme.`;
  $('pairs').innerHTML = list
    .map(
      (p) =>
        `<tr><td><span class="sample" aria-hidden="true" style="background:${p.back};color:${p.front}">${p.graphic ? `<i style="background:${p.front}"></i>` : 'Aa'}</span></td><th scope="row">${p.use}</th><td><code>${p.front}</code> on <code>${p.back}</code></td><td>${ratioText(p.ratio)}</td><td>${p.needs}:1</td><td>${p.passes ? 'Pass' : 'Fail'}</td></tr>`,
    )
    .join('');
}
let checkerTouched = false;
function drawChecker() {
  const [front, back] = [parseHex($('c-front').value), parseHex($('c-back').value)];
  for (const [id, hex] of [
    ['c-front', front],
    ['c-back', back],
  ])
    hex ? $(id).removeAttribute('aria-invalid') : $(id).setAttribute('aria-invalid', 'true');
  $('c-e').textContent = front && back ? '' : 'Enter hex codes with 3 or 6 digits, such as #0b7285.';
  $('c-out').hidden = $('c-fix').hidden = !(front && back);
  if (!front || !back) return;
  const ratio = contrast(front, back);
  const tests = [
    ['Body text, AA', 4.5],
    ['Large text, AA', 3],
    ['Icons and controls, AA', 3],
    ['Body text, AAA', 7],
    ['Large text, AAA', 4.5],
  ];
  $('c-out').innerHTML = `<p class="ratio">${ratioText(ratio)}</p>
<ul class="tests">${tests.map(([name, needs]) => `<li><strong>${ratio >= needs ? 'Pass' : 'Fail'}</strong> ${name} <span class="mut">${needs}:1</span></li>`).join('')}</ul>`;
  $('c-sample').style.cssText = `background:${back};color:${front}`;
  const target = ratio < 4.5 ? 4.5 : ratio < 7 ? 7 : 0;
  const fix = target && nearest(front, (x) => contrast(x, back) >= target);
  $('c-fix').innerHTML = fix
    ? `<button type="button" id="c-use" data-hex="${fix}"><i style="background:${fix}" aria-hidden="true"></i>Use ${fix}</button><span>The closest text color that reaches ${target}:1.</span>`
    : target
      ? `<span>No shade of this text color reaches ${target}:1 here. Try a lighter or darker background.</span>`
      : '';
}
for (const id of ['c-front', 'c-back'])
  $(id).addEventListener('change', () => {
    checkerTouched = true;
    drawChecker();
  });
$('c-swap').addEventListener('click', () => {
  checkerTouched = true;
  [$('c-front').value, $('c-back').value] = [$('c-back').value, $('c-front').value];
  drawChecker();
});
$('c-fix').addEventListener('click', (e) => {
  const button = e.target.closest('#c-use');
  if (!button) return;
  checkerTouched = true;
  $('c-front').value = button.dataset.hex;
  drawChecker();
  $('c-front').focus();
});

/* ---------- color vision ---------- */
function drawVision() {
  const hexes = palette.colors.map((c) => c.hex);
  $('visions').innerHTML = VISION_TYPES.map((v) => {
    const near = closestPair(hexes, v.id);
    const names = `${palette.colors[near.a].role} and ${palette.colors[near.b].role}`;
    // The generator works to the same threshold, with a little room for rounding.
    const clear = near.difference >= DISTINCT - 0.001;
    return `<li><div><h2>${v.name}</h2><p class="mut">${v.about}</p><p><strong>${clear ? 'All colors stay apart.' : 'Hard to tell apart.'}</strong> Closest pair: ${names}.</p></div>
<canvas aria-hidden="true" data-vision="${v.id}"></canvas><div class="strip" aria-hidden="true">${hexes.map((h) => `<span style="background:${simulate(h, v.id)}"></span>`).join('')}</div></li>`;
  }).join('');
  drawDiscs();
}

function drawDiscs() {
  for (const canvas of document.querySelectorAll('[data-vision]'))
    paint(canvas, { marks: marksFor(palette, tune.h), strength: tune.v, vision: canvas.dataset.vision });
}
addEventListener('resize', () => view === 'vision' && drawDiscs());

/* ---------- export ---------- */
$('format').innerHTML = options(FORMATS);
const format = () => FORMATS.find((f) => f.id === $('format').value);
function drawExport() {
  $('x-note').textContent = format().note;
  $('x-code').value = format().make(palette);
}
$('format').addEventListener('change', drawExport);
$('x-copy').addEventListener('click', () => copy(format().make(palette), $('x-copy'), format().name));
$('x-down').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([format().make(palette)], { type: format().type }));
  link.download = format().file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  say(`${format().file} downloaded`);
});

/* ---------- saved ---------- */
const KEY = 'palette-lab-saved';
let saved = [];
function loadSaved() {
  const list = store(() => JSON.parse(localStorage.getItem(KEY)));
  saved = Array.isArray(list)
    ? list
        .filter((s) => s && parseHex(s.base ?? ''))
        .map((s) => ({ ...cleanSettings(s), name: String(s.name ?? 'Untitled').slice(0, 60) }))
    : [];
}
loadSaved();
const writeSaved = () =>
  store(() => {
    localStorage.setItem(KEY, JSON.stringify(saved));
    return true;
  }) ?? false;
function drawSaved() {
  $('saved-list').innerHTML = saved.length
    ? saved
        .map(
          (s, i) =>
            `<li>${poster(generate(s), 4, 3)}<div class="f"><label for="n-${i}">Name</label><input id="n-${i}" data-name="${i}" maxlength="60" autocomplete="off" value="${esc(s.name)}"></div><div class="row"><a class="btn" href="${esc(query(s))}#palette" data-open="${i}">Open<span class="vh"> ${esc(s.name)}</span></a><button type="button" data-remove="${i}">Remove<span class="vh"> ${esc(s.name)}</span></button></div></li>`,
        )
        .join('')
    : '<li class="empty"><p>Nothing saved yet. Make a palette you like, then choose Save.</p><a class="btn" href="#palette">Make a palette</a></li>';
}
$('save').addEventListener('click', () => {
  loadSaved(); // another tab may have saved since
  if (saved.some((s) => query(cleanSettings(s)) === query(settings)))
    return say('This palette is already saved');
  saved.unshift({
    ...settings,
    name: `${title(palette.colors[0].name)} ${harmonyName(settings.harmony).toLowerCase()}`,
  });
  const ok = writeSaved();
  say(ok ? 'Palette saved' : 'Your browser blocked saving. Use Copy link to keep this palette.');
  $('save').textContent = ok ? 'Saved' : 'Not saved';
  setTimeout(() => ($('save').textContent = 'Save'), 1500);
});
$('saved-list').addEventListener('change', (e) => {
  const i = e.target.dataset.name;
  if (i === undefined) return;
  saved[i].name = e.target.value.trim() || 'Untitled';
  writeSaved();
  drawSaved();
  say('Name saved');
});
$('saved-list').addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    const { name, ...s } = saved[open.dataset.open];
    update(s);
    location.hash = '#palette';
    say(`${name} opened`);
  }
  const remove = e.target.closest('[data-remove]');
  if (!remove) return;
  const i = +remove.dataset.remove;
  const [gone] = saved.splice(i, 1);
  writeSaved();
  drawSaved();
  $('removed').innerHTML = `<p>Removed ${esc(gone.name)}.</p><button type="button">Undo</button>`;
  const undo = $('removed').querySelector('button');
  undo.addEventListener('click', () => {
    saved.splice(i, 0, gone);
    writeSaved();
    drawSaved();
    $('removed').innerHTML = '';
    $(`n-${i}`).focus();
    say(`${gone.name} restored`);
  });
  undo.focus();
  say(`Removed ${gone.name}`);
});

/* ---------- views ---------- */
let view = null;
function render() {
  dress();
  if (view === 'palette') {
    drawControls();
    drawWheel();
    drawPanel();
  } else if (view === 'contrast') {
    if (!checkerTouched) {
      $('c-front').value = palette.light.roles.at(-1).text;
      $('c-back').value = palette.light.bg;
    }
    drawChecker();
    drawPairs();
  } else if (view === 'vision') drawVision();
  else if (view === 'export') drawExport();
  else if (view === 'saved') drawSaved();
}
function show() {
  const name = location.hash.slice(1);
  if (name === 'main') return;
  const first = view === null;
  const next = Object.hasOwn(VIEWS, name) ? name : 'palette';
  if (next === view) return;
  view = next;
  for (const v of Object.keys(VIEWS)) $(`v-${v}`).hidden = v !== view;
  for (const a of document.querySelectorAll('header nav a'))
    a.getAttribute('href') === `#${view}`
      ? a.setAttribute('aria-current', 'page')
      : a.removeAttribute('aria-current');
  document.title = VIEWS[view] ? `${VIEWS[view]} | Palette Lab` : SITE_TITLE;
  $('removed').innerHTML = '';
  render();
  if (!first) {
    scrollTo(0, 0);
    $(`h-${view}`).focus({ preventScroll: true });
  }
}
$('skip').addEventListener('click', (e) => {
  e.preventDefault();
  $('main').focus();
});
addEventListener('hashchange', show);
show();
