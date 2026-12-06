// Text to SVG paths, so the banners look the same on every visitor's machine
// (an SVG shown as an <img> on GitHub cannot load web fonts).
import { readFileSync } from 'node:fs';
import opentype from 'opentype.js';

const fonts = new Map();

function font(weight) {
  if (!fonts.has(weight)) {
    const file = new URL(`../fonts/dm-sans-latin-${weight}-normal.woff`, import.meta.url);
    const buf = readFileSync(file);
    fonts.set(weight, opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)));
  }
  return fonts.get(weight);
}

// Glyphs are looked up one by one: opentype.js cannot run DM Sans' contextual
// substitutions, and plain Latin text does not need them.
function glyphRun(str, weight, size, tracking) {
  const f = font(weight);
  const scale = size / f.unitsPerEm;
  const glyphs = [...str].map((c) => f.charToGlyph(c));
  const offsets = [];
  let x = 0;
  glyphs.forEach((g, i) => {
    offsets.push(x);
    x += g.advanceWidth * scale;
    if (i < glyphs.length - 1) x += f.getKerningValue(g, glyphs[i + 1]) * scale + tracking;
  });
  return { glyphs, offsets, width: x };
}

export function measure(str, { weight = 400, size, tracking = 0 }) {
  return glyphRun(str, weight, size, tracking).width;
}

function startX(x, width, anchor) {
  if (anchor === 'middle') return x - width / 2;
  if (anchor === 'end') return x - width;
  return x;
}

// Serialised by hand: opentype.js' own toPathData() emits "NaN" for some
// coordinates once rounded.
const n = (v) => String(Math.round(v * 10) / 10);
function pathOf(g, x, y, size) {
  return g
    .getPath(x, y, size)
    .commands.map((c) => {
      switch (c.type) {
        case 'M':
        case 'L':
          return `${c.type}${n(c.x)} ${n(c.y)}`;
        case 'Q':
          return `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
        case 'C':
          return `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
        default:
          return 'Z';
      }
    })
    .join('');
}

// Each glyph outline is written once per SVG, in font units, and placed with
// <use>: a line of text costs ~50 bytes a letter instead of ~500.
const used = new Map();

/** Starts a new SVG document: forgets which glyphs were defined. */
export function resetGlyphs() {
  used.clear();
}

/** The <defs> for every glyph placed since the last reset. */
export function glyphDefs() {
  return [...used.values()].join('');
}

function place(g, weight, x, y, size) {
  const id = `g${weight}-${g.index}`;
  if (!used.has(id)) used.set(id, `<path id="${id}" d="${pathOf(g, 0, 0, 1000)}"/>`);
  if (!g.path.commands.length) return '';
  const k = Math.round((size / 1000) * 100000) / 100000;
  return `<use href="#${id}" transform="translate(${n(x)} ${n(y)}) scale(${k})"/>`;
}

/** A string as <use> glyphs, in `.g`. `maxWidth` shrinks the size until it fits. */
export function text(str, { x = 0, y = 0, weight = 400, size, tracking = 0, anchor = 'start', maxWidth }) {
  let s = size;
  let run = glyphRun(str, weight, s, tracking);
  while (maxWidth && run.width > maxWidth && s > 8) {
    s -= 1;
    run = glyphRun(str, weight, s, tracking * (s / size));
  }
  const x0 = startX(x, run.width, anchor);
  const g = run.glyphs.map((gl, i) => place(gl, weight, x0 + run.offsets[i], y, s)).join('');
  return { g, width: run.width, size: s, x: x0 };
}

/** One <use> per glyph (spaces dropped), for letter-by-letter motion. */
export function glyphs(str, { x = 0, y = 0, weight = 400, size, tracking = 0, anchor = 'start' }) {
  const run = glyphRun(str, weight, size, tracking);
  const x0 = startX(x, run.width, anchor);
  const out = [];
  [...str].forEach((c, i) => {
    if (c.trim()) out.push({ char: c, g: place(run.glyphs[i], weight, x0 + run.offsets[i], y, size) });
  });
  return { list: out, width: run.width, x: x0 };
}

/** One text() per word, for word-by-word motion. */
export function words(str, opts) {
  const { weight = 400, size, tracking = 0 } = opts;
  const space = measure(' ', { weight, size }) + tracking;
  const total = measure(str, { weight, size, tracking });
  let x = startX(opts.x ?? 0, total, opts.anchor ?? 'start');
  return str.split(' ').map((w) => {
    const t = text(w, { ...opts, x, anchor: 'start' });
    x += t.width + space;
    return t;
  });
}

/** Advance width of the widest digit, so counters line up like tabular figures. */
export function digitCell({ weight = 400, size }) {
  return Math.max(...'0123456789'.split('').map((c) => measure(c, { weight, size })));
}

