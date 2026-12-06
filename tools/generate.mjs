// Builds every banner of the profile (dark and light) into ../assets, and the README.
// Usage: npm run build (in tools/).
import { mkdirSync, writeFileSync } from 'node:fs';
import { flowDefs, flutedWindow } from './src/flow.mjs';
import { random } from './src/random.mjs';
import { text, glyphs, words, measure, digitCell } from './src/text.mjs';
import { PALETTES, HERO, SECTIONS, FEATURES, CARDS, CARD_LINKS, LINKS, FOOTER } from './profile.mjs';

const THEMES = {
  dark: {
    bg: '#050507', panel: '#0a0a0f', window: '#06060a', text: '#f3f1fa', muted: '#8f8ca3', faint: '#5d5b6e',
    hair: '#ffffff', hairA: 0.1, border: '#1d1c26', chipBg: '#ffffff', chipBgA: 0.04, chipBorder: '#ffffff', chipBorderA: 0.12,
    fluteHi: 0.22, fluteSh: 0.55, sweep: 0.08, glowBand: 0.28, ribbonEdge: '#000000', ribbonSheen: 0.75, ribbonShade: 0.3,
    redact: '#262531', glowA: 0.32, reflection: 0.22, ghostEnd: 0.28,
  },
  light: {
    bg: '#f5f4f1', panel: '#fbfaf8', window: '#e6e4de', text: '#16151c', muted: '#67647a', faint: '#9e9baa',
    hair: '#000000', hairA: 0.09, border: '#e2dfd8', chipBg: '#000000', chipBgA: 0.035, chipBorder: '#000000', chipBorderA: 0.1,
    fluteHi: 0.75, fluteSh: 0.16, sweep: 0.4, glowBand: 0.35, ribbonEdge: '#3a2f6b', ribbonSheen: 0.9, ribbonShade: 0.1,
    redact: '#dedbe5', glowA: 0.4, reflection: 0.3, ghostEnd: 0.3,
  },
};

const EASE = 'cubic-bezier(.16,1,.3,1)';
const SWING = 'cubic-bezier(.45,0,.2,1)';

// Motion shared by every banner. Entrances only animate *from* a hidden state,
// so with reduced motion everything simply shows at rest.
const BASE_CSS = `
.rise{animation:rise 1.1s ${EASE} both}
@keyframes rise{from{opacity:0;transform:translateY(46px)}}
.up{animation:up 1s ${EASE} both}
@keyframes up{from{opacity:0;transform:translateY(14px)}}
.fade{animation:fade 1.6s ease both}
@keyframes fade{from{opacity:0}}
.unveil{opacity:0;animation:unveil .9s ${EASE} both}
@keyframes unveil{from{opacity:1}}
.slot{animation:slot 1.15s ${EASE} both}
@keyframes slot{from{transform:translateY(var(--dy))}}
.draw{animation:draw 1.6s ${EASE} both;transform-box:fill-box;transform-origin:left center}
@keyframes draw{from{transform:scaleX(0)}}
.sweep{animation:run 9s ${SWING} 2.4s infinite}
.shine{animation:run 7s ${SWING} 2.8s infinite}
.pulse-line{animation:run 6.5s ${SWING} 1.8s infinite}
.shimmer{animation:run 3.4s ${SWING} 1.5s infinite}
@keyframes run{0%{transform:translateX(0)}32%,100%{transform:translateX(var(--run))}}
.ring{animation:ring 2.6s cubic-bezier(.2,.6,.3,1) infinite;transform-box:fill-box;transform-origin:center}
@keyframes ring{from{transform:scale(1);opacity:.7}to{transform:scale(3.4);opacity:0}}
.orbit{animation:orbit 11s linear infinite}
@keyframes orbit{from{stroke-dashoffset:1000}to{stroke-dashoffset:0}}
.nudge{animation:nudge 2.8s ${SWING} 2s infinite}
@keyframes nudge{0%,55%,100%{transform:translateX(0)}28%{transform:translateX(7px)}}
.breathe{animation:breathe 5s ease-in-out infinite alternate}
@keyframes breathe{from{opacity:.6}to{opacity:1}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

const r = (n) => Math.round(n * 10) / 10;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const sweepVar = (w) => `--run:${r(w)}px`;
// Glass for the tiny swatches: two alternating families are enough, a wave
// would not show at that size.
const SWATCH_GLASS = { mag: 1.5, phases: 2, period: 2, amp: 0.02 };

function svg({ w, h, label, defs, css = '', body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs>${defs}
</defs>
<style>${BASE_CSS}${css}</style>
${body}
</svg>
`;
}

// ---------- small parts ----------

/** Rounded labels; the first one carries a pulsing dot. Sized from `size`. */
function chips(list, { x, y, theme, accent, size = 14 }) {
  const k = size / 11.5;
  const h = r(28 * k);
  const pad = 13 * k;
  const dotPad = 26 * k;
  let cx = x;
  const out = list.map((label, i) => {
    const dot = i === 0;
    const t = text(label, { x: cx + (dot ? dotPad : pad), y: y + r(18.5 * k), size, weight: 500, tracking: 1.6 * k });
    const w = t.width + (dot ? dotPad + pad : pad * 2);
    const g = `<g class="up" style="animation-delay:${r(0.35 + i * 0.08)}s">
    <rect x="${r(cx)}" y="${y}" width="${r(w)}" height="${h}" rx="${r(h / 2)}" fill="${theme.chipBg}" fill-opacity="${theme.chipBgA}" stroke="${theme.chipBorder}" stroke-opacity="${theme.chipBorderA}"/>
    ${dot ? `<circle cx="${r(cx + 14 * k)}" cy="${r(y + h / 2)}" r="${r(3.5 * k)}" fill="${accent}"/><circle class="ring" cx="${r(cx + 14 * k)}" cy="${r(y + h / 2)}" r="${r(3.5 * k)}" fill="none" stroke="${accent}"/>` : ''}
    <g fill="${dot ? theme.text : theme.muted}">${t.g}</g></g>`;
    cx += w + 10 * k;
    return g;
  });
  return out.join('\n  ');
}

let rollSeq = 0;
/** A number that rolls up like an odometer, the low digits spinning longest. */
function odometer(value, { x, y, size, weight, fill, delay }) {
  const cell = digitCell({ weight, size });
  const L = r(size * 1.2);
  const digitsBefore = (i) => [...value.slice(0, i)].filter((c) => /\d/.test(c)).length;
  // Each digit is drawn once in <defs>, centred in its cell, and reused.
  const glyphDefs = '0123456789'
    .split('')
    .map((d) => {
      const dw = measure(d, { weight, size });
      return `<g id="dg${size}-${d}">${text(d, { x: (cell - dw) / 2, y: 0, size, weight }).g}</g>`;
    })
    .join('');
  let cx = x;
  const parts = [];
  const css = [];
  const clips = [];
  [...value].forEach((ch, i) => {
    if (/\d/.test(ch)) {
      const id = `roll${rollSeq++}`;
      const target = Number(ch);
      const spins = 1 + digitsBefore(i);
      const N = target + 10 * spins;
      const col = [];
      for (let j = 0; j <= N; j++) {
        const d = (((target - j) % 10) + 10) % 10;
        col.push(`<use href="#dg${size}-${d}" x="${r(cx)}" y="${r(y - j * L)}"/>`);
      }
      clips.push(`<clipPath id="${id}c"><rect x="${r(cx - 2)}" y="${r(y - size * 0.82)}" width="${r(cell + 4)}" height="${r(size * 0.98)}"/></clipPath>`);
      const dur = r(1.3 + spins * 0.4);
      css.push(`@keyframes ${id}{from{transform:translateY(${r(N * L)}px)}}`);
      parts.push(`<g clip-path="url(#${id}c)"><g style="animation:${id} ${dur}s ${EASE} ${r(delay + i * 0.08)}s both" fill="${fill}">${col.join('')}</g></g>`);
      cx += cell;
    } else {
      const t = text(ch, { x: cx + 1, y, size, weight });
      parts.push(`<g class="fade" style="animation-delay:${r(delay + 0.6)}s" fill="${fill}">${t.g}</g>`);
      cx += t.width + 2;
    }
  });
  return { body: parts.join(''), defs: clips.join(''), glyphs: glyphDefs, css: css.join('\n'), width: cx - x };
}

function arrow(x, y, color) {
  return `<g class="nudge"><path d="M${x - 14} ${y}H${x}M${x - 6} ${y - 6}L${x} ${y}L${x - 6} ${y + 6}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}

/** A round "open" button with a nudging arrow. */
function openButton({ cx, cy, theme }) {
  return `<g class="up" style="animation-delay:1.1s"><circle cx="${cx}" cy="${cy}" r="25" fill="${theme.chipBg}" fill-opacity="${theme.chipBgA * 1.5}" stroke="${theme.chipBorder}" stroke-opacity="${theme.chipBorderA * 1.3}"/>${arrow(cx + 7, cy, theme.text)}</g>`;
}

/**
 * A thin light that runs around a rounded card. Each card's light has its
 * own pace and starting point, drawn from `seed`, so stacked cards never
 * circle in step.
 */
function orbit({ x, y, w, h, rx, color, seed }) {
  const rnd = random(`${seed}:orbit`);
  const lap = rnd.between(9.5, 13);
  const pace = `animation-duration:${r(lap)}s;animation-delay:${r(-rnd.between(0, lap))}s`;
  return `<rect class="orbit" style="${pace}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" pathLength="1000" fill="none" stroke="${color}" stroke-width="1.4" stroke-dasharray="80 920" stroke-linecap="round" opacity=".9"/>`;
}

function cardFrame({ w, h, rx, theme, accent, seed }) {
  return `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="${theme.panel}" stroke="${theme.border}"/>
  ${orbit({ x: 0.5, y: 0.5, w: w - 1, h: h - 1, rx, color: accent, seed })}`;
}

// ---------- hero ----------

function hero(themeName) {
  const theme = THEMES[themeName];
  const pal = PALETTES.hero[themeName];
  const W = 1200, H = 480, winY = 300, winH = H - winY;
  const flow = flowDefs({ id: 'hf', seed: 'hero', W, H: winH, palette: pal, theme });
  const win = flutedWindow({ id: 'hw', flowId: 'hf', seed: 'hero', x: 0, y: winY, w: W, h: winH, slat: 50, theme, enter: 0.1, enterStep: 0.035 });

  const status = text(HERO.status, { x: 102, y: 72, size: 17, weight: 400, tracking: 0.2 });
  const pillW = status.width + 38 + 18;

  const nameY = 172, nameSize = 104;
  const name = glyphs(HERO.name, { x: 56, y: nameY, size: nameSize, weight: 200, tracking: -3.5 });
  const nameGlyphs = name.list
    .map((g, i) => `<g class="slot" style="--dy:${r(nameSize * 1.05)}px;animation-delay:${r(0.35 + i * 0.05)}s">${g.g}</g>`)
    .join('');

  const tagY = 232, tagSize = 34;
  const tag = words(HERO.tagline, { x: 62, y: tagY, size: tagSize, weight: 300, tracking: -0.4 });
  const tagEnd = tag[tag.length - 1].x + tag[tag.length - 1].width;
  const tagWords = tag
    .map((t, i) => `<g class="slot" style="--dy:${tagSize * 1.4}px;animation-delay:${r(0.85 + i * 0.07)}s">${t.g}</g>`)
    .join('');

  const topics = text(HERO.topics, { x: 1136, y: 72, size: 14, weight: 500, tracking: 2.8, anchor: 'end' });
  const nowLabel = text(HERO.now.label, { x: 1136, y: 186, size: 13, weight: 500, tracking: 2.6, anchor: 'end' });
  const nowNote = text(HERO.now.note, { x: 1136, y: 256, size: 16, weight: 400, anchor: 'end' });
  const bars = [48, 80, 42];
  let bx = 1136;
  const barRects = bars
    .map((bw) => {
      bx -= bw;
      const rect = `<rect x="${bx}" y="202" width="${bw}" height="26" rx="6"/>`;
      bx -= 8;
      return rect;
    })
    .join('');
  const barsW = bars.reduce((a, b) => a + b, 0) + 8 * (bars.length - 1);

  const defs = `${flow}${win.defs}
  <clipPath id="nameclip"><rect x="0" y="${nameY - nameSize}" width="900" height="${r(nameSize * 1.3)}"/></clipPath>
  <clipPath id="tagclip"><rect x="0" y="${tagY - tagSize - 6}" width="900" height="${tagSize + 18}"/></clipPath>
  <clipPath id="tagshape">${tag.map((t) => t.g).join('')}</clipPath>
  <clipPath id="bars">${barRects}</clipPath>
  <linearGradient id="ghost" gradientUnits="userSpaceOnUse" x1="62" y1="0" x2="${r(tagEnd)}" y2="0">
    <stop offset="0" stop-color="${theme.text}" stop-opacity=".95"/><stop offset="1" stop-color="${theme.text}" stop-opacity="${theme.ghostEnd}"/>
  </linearGradient>
  <linearGradient id="shine" x1="0" x2="1">
    <stop offset="0" stop-color="${pal[2]}" stop-opacity="0"/><stop offset=".5" stop-color="${themeName === 'dark' ? '#ffffff' : pal[1]}" stop-opacity="1"/><stop offset="1" stop-color="${pal[2]}" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="shim" x1="0" x2="1">
    <stop offset="0" stop-color="${theme.text}" stop-opacity="0"/><stop offset=".5" stop-color="${theme.text}" stop-opacity=".22"/><stop offset="1" stop-color="${theme.text}" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="glow" cx="600" cy="${winY}" r="600" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 ${winY}) scale(1 .38) translate(0 ${-winY})">
    <stop offset="0" stop-color="${pal[1]}" stop-opacity="${theme.glowA}"/><stop offset="1" stop-color="${pal[1]}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="reflfade" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
  </linearGradient>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="28"/></clipPath>
  <mask id="refl" maskUnits="userSpaceOnUse" x="0" y="${winY - 110}" width="${W}" height="110"><rect x="0" y="${winY - 110}" width="${W}" height="110" fill="url(#reflfade)"/></mask>`;

  const body = `<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="${theme.bg}"/>
<rect class="breathe" x="0" y="${winY - 240}" width="${W}" height="420" fill="url(#glow)"/>
<g class="fade" style="animation-delay:.6s" mask="url(#refl)" opacity="${theme.reflection}"><use href="#hf" transform="translate(0 ${winY}) scale(1 -1)"/></g>
${win.body}
<line class="draw" x1="0" y1="${winY}" x2="${W}" y2="${winY}" stroke="${theme.hair}" stroke-opacity="${theme.hairA * 1.6}"/>

<g class="up" style="animation-delay:.2s">
  <rect x="64" y="48" width="${r(pillW)}" height="36" rx="18" fill="${theme.chipBg}" fill-opacity="${theme.chipBgA}" stroke="${theme.chipBorder}" stroke-opacity="${theme.chipBorderA}"/>
  <circle cx="83" cy="66" r="4.5" fill="${pal[1]}"/><circle class="ring" cx="83" cy="66" r="4.5" fill="none" stroke="${pal[1]}"/>
  <g fill="${theme.muted}">${status.g}</g>
</g>
<g clip-path="url(#nameclip)" fill="${theme.text}">${nameGlyphs}</g>
<g clip-path="url(#tagclip)" fill="url(#ghost)">${tagWords}</g>
<g clip-path="url(#tagshape)"><rect class="shine" x="${62 - 240}" y="${tagY - tagSize}" width="240" height="${tagSize + 12}" fill="url(#shine)" style="${sweepVar(tagEnd - 62 + 480)}"/></g>
<g class="up" style="animation-delay:1.1s" fill="${theme.muted}">${topics.g}</g>
<g class="up" style="animation-delay:1.3s">
  <g fill="${theme.faint}">${nowLabel.g}</g>
  <g fill="${theme.redact}">${barRects}</g>
  <g clip-path="url(#bars)"><rect class="shimmer" x="${1136 - barsW - 120}" y="202" width="120" height="26" fill="url(#shim)" style="${sweepVar(barsW + 240)}"/></g>
  <g fill="${theme.muted}">${nowNote.g}</g>
</g>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="28" fill="none" stroke="${theme.hair}" stroke-opacity="${theme.hairA}"/>`;

  return svg({ w: W, h: H, label: `${HERO.name} — ${HERO.status}. ${HERO.tagline}`, defs, body });
}

// ---------- section header ----------

function section(s, themeName) {
  const theme = THEMES[themeName];
  const pal = PALETTES[s.palette][themeName];
  const W = 1200, H = 150;
  const sw = { x: 1136 - 168, y: 30, w: 168, h: 42 };
  const flow = flowDefs({ id: 'sf', seed: `section-${s.id}`, W: sw.w, H: sw.h, palette: pal, theme, P: 320, speed: 1.3, lite: true });
  const win = flutedWindow({ id: 'sw', flowId: 'sf', seed: `section-${s.id}`, x: sw.x, y: sw.y, w: sw.w, h: sw.h, slat: 12, radius: 11, theme, ...SWATCH_GLASS, enter: 0.3, enterStep: 0.04 });
  const index = text(`${s.index} —`, { x: 64, y: 56, size: 16, weight: 500, tracking: 2.4 });
  const titleSize = 52, titleY = 118;
  const title = glyphs(s.title, { x: 62, y: titleY, size: titleSize, weight: 300, tracking: -1.2 });
  const note = text(s.note, { x: 1136, y: titleY, size: 19, weight: 400, anchor: 'end' });
  const lineY = H - 2;
  const defs = `${flow}${win.defs}
  <clipPath id="tclip"><rect x="0" y="${titleY - titleSize}" width="800" height="${r(titleSize * 1.3)}"/></clipPath>
  <linearGradient id="pulse" x1="0" x2="1"><stop offset="0" stop-color="${pal[1]}" stop-opacity="0"/><stop offset=".5" stop-color="${pal[1]}"/><stop offset="1" stop-color="${pal[1]}" stop-opacity="0"/></linearGradient>`;
  const body = `<g class="up" fill="${pal[1]}">${index.g}</g>
<g clip-path="url(#tclip)" fill="${theme.text}">${title.list.map((g, i) => `<g class="slot" style="--dy:${r(titleSize * 1.1)}px;animation-delay:${r(0.15 + i * 0.035)}s">${g.g}</g>`).join('')}</g>
<g class="up" style="animation-delay:.5s" fill="${theme.muted}">${note.g}</g>
<g class="fade" style="animation-delay:.2s">${win.body}<rect x="${sw.x}" y="${sw.y}" width="${sw.w}" height="${sw.h}" rx="11" fill="none" stroke="${theme.hair}" stroke-opacity="${theme.hairA * 1.4}"/></g>
<line class="draw" style="animation-delay:.1s" x1="0" y1="${lineY}" x2="${W}" y2="${lineY}" stroke="${theme.hair}" stroke-opacity="${theme.hairA * 1.4}"/>
<rect class="pulse-line" x="-260" y="${lineY - 0.75}" width="260" height="1.5" fill="url(#pulse)" style="${sweepVar(W + 520)}"/>`;
  return svg({ w: W, h: H, label: `${s.index} — ${s.title}. ${s.note}`, defs, body });
}

// ---------- feature card (wide) ----------

function feature(f, themeName) {
  const theme = THEMES[themeName];
  const pal = PALETTES[f.palette][themeName];
  const W = 1200, H = 460, rx = 28;
  const wn = { x: 22, y: 22, w: 548, h: H - 44 };
  const flow = flowDefs({ id: 'ff', seed: `feature-${f.id}`, W: wn.w, H: wn.h, palette: pal, theme, P: 900 });
  const win = flutedWindow({ id: 'fw', flowId: 'ff', seed: `feature-${f.id}`, x: wn.x, y: wn.y, w: wn.w, h: wn.h, slat: 40, radius: 20, theme, enter: 0.05 });
  const x0 = 620, xEnd = 1152;
  const name = text(f.name, { x: x0, y: 152, size: 54, weight: 300, tracking: -1.4, maxWidth: xEnd - x0 });
  const lines = f.lines.map((l, i) => text(l, { x: x0, y: 200 + i * 31, size: 20, weight: 400, maxWidth: xEnd - x0 }));
  const stats = f.stats.map((s, i) => {
    const sx = x0 + i * 178;
    const o = odometer(s.value, { x: sx, y: 380, size: 50, weight: 200, fill: theme.text, delay: 0.7 + i * 0.15 });
    const label = text(s.label, { x: sx, y: 410, size: 13, weight: 500, tracking: 2 });
    return { ...o, label: `<g class="up" style="animation-delay:${r(0.9 + i * 0.15)}s" fill="${theme.faint}">${label.g}</g>` };
  });
  const defs = `${flow}${win.defs}${stats[0].glyphs}${stats.map((s) => s.defs).join('')}`;
  const css = stats.map((s) => s.css).join('\n');
  const body = `${cardFrame({ w: W, h: H, rx, theme, accent: pal[1], seed: `feature-${f.id}` })}
<g class="fade">${win.body}</g>
<rect x="${wn.x}" y="${wn.y}" width="${wn.w}" height="${wn.h}" rx="20" fill="none" stroke="${theme.hair}" stroke-opacity="${theme.hairA}"/>
${chips(f.chips, { x: x0, y: 48, theme, accent: pal[1] })}
<g class="up" style="animation-delay:.45s" fill="${theme.text}">${name.g}</g>
${lines.map((l, i) => `<g class="up" style="animation-delay:${r(0.55 + i * 0.06)}s" fill="${theme.muted}">${l.g}</g>`).join('\n')}
<line class="draw" style="animation-delay:.7s" x1="${x0}" y1="306" x2="${xEnd}" y2="306" stroke="${theme.hair}" stroke-opacity="${theme.hairA}"/>
${stats.map((s) => s.body + s.label).join('\n')}
${openButton({ cx: xEnd - 25, cy: 66, theme })}`;
  return svg({ w: W, h: H, label: `${f.name} — ${f.lines.join(' ')}`, defs, css, body });
}

// ---------- project row (medium) ----------

function card(c, themeName) {
  const theme = THEMES[themeName];
  const pal = PALETTES[c.palette][themeName];
  const W = 1200, H = 300, rx = 28;
  const wn = { x: 22, y: 22, w: 380, h: H - 44 };
  const flow = flowDefs({ id: 'cf', seed: `card-${c.id}`, W: wn.w, H: wn.h, palette: pal, theme, P: 700 });
  const win = flutedWindow({ id: 'cw', flowId: 'cf', seed: `card-${c.id}`, x: wn.x, y: wn.y, w: wn.w, h: wn.h, slat: 38, radius: 20, theme, enter: 0.05 });
  const x0 = 450, xEnd = 1152;
  const name = text(c.name, { x: x0, y: 134, size: 48, weight: 300, tracking: -1.2, maxWidth: xEnd - x0 });
  const lines = c.lines.map((l, i) => text(l, { x: x0, y: 178 + i * 30, size: 20, weight: 400, maxWidth: xEnd - x0 }));
  const o = odometer(c.commits, { x: x0, y: 262, size: 34, weight: 200, fill: theme.text, delay: 0.8 });
  const label = text('MY COMMITS', { x: x0 + o.width + 14, y: 258, size: 13, weight: 500, tracking: 2 });
  const body = `${cardFrame({ w: W, h: H, rx, theme, accent: pal[1], seed: `card-${c.id}` })}
<g class="fade">${win.body}</g>
<rect x="${wn.x}" y="${wn.y}" width="${wn.w}" height="${wn.h}" rx="20" fill="none" stroke="${theme.hair}" stroke-opacity="${theme.hairA}"/>
${chips(c.chips, { x: x0, y: 44, theme, accent: pal[1] })}
<g class="up" style="animation-delay:.45s" fill="${theme.text}">${name.g}</g>
${lines.map((l, i) => `<g class="up" style="animation-delay:${r(0.55 + i * 0.06)}s" fill="${theme.muted}">${l.g}</g>`).join('\n')}
${o.body}
<g class="up" style="animation-delay:1s" fill="${theme.faint}">${label.g}</g>
${openButton({ cx: xEnd - 25, cy: 62, theme })}`;
  return svg({ w: W, h: H, label: `${c.name} — ${c.lines.join(' ')}`, defs: `${flow}${win.defs}${o.glyphs}${o.defs}`, css: o.css, body });
}

// ---------- link pill ----------

const ICONS = {
  camera: (cx, cy) =>
    `<rect x="${cx - 13}" y="${cy - 13}" width="26" height="26" rx="8" fill="none" stroke="#fff" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="${cx + 7.5}" cy="${cy - 7.5}" r="1.6" fill="#fff"/>`,
  group: (cx, cy) =>
    `<circle cx="${cx - 6}" cy="${cy - 5}" r="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="${cx + 7}" cy="${cy - 3}" r="4" fill="none" stroke="#fff" stroke-width="2"/><path d="M${cx - 16} ${cy + 12}c1-6 5-9 10-9s9 3 10 9M${cx + 2} ${cy + 5}c2-2 3.5-2.5 5-2.5 4 0 7 2.5 8 7.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
};

function pill(l, themeName) {
  const theme = THEMES[themeName];
  const pal = PALETTES[l.palette][themeName];
  const W = 580, H = 120, rx = 60;
  const flow = flowDefs({ id: 'pf', seed: `link-${l.id}`, W: 84, H: 84, palette: PALETTES[l.palette].dark, theme: THEMES.dark, P: 240, speed: 1.2, lite: true });
  const win = flutedWindow({ id: 'pw', flowId: 'pf', seed: `link-${l.id}`, x: 18, y: 18, w: 84, h: 84, slat: 12, radius: 42, theme: THEMES.dark, ...SWATCH_GLASS, enter: 0.1, enterStep: 0.05 });
  const title = text(l.title, { x: 126, y: 56, size: 27, weight: 400, tracking: -0.3 });
  const sub = text(l.sub, { x: 126, y: 86, size: 17, weight: 400 });
  const body = `${cardFrame({ w: W, h: H, rx, theme, accent: pal[1], seed: `link-${l.id}` })}
<g class="fade">${win.body}</g>
<g class="up" style="animation-delay:.3s">${ICONS[l.icon](60, 60)}</g>
<g class="up" style="animation-delay:.2s" fill="${theme.text}">${title.g}</g>
<g class="up" style="animation-delay:.3s" fill="${theme.muted}">${sub.g}</g>
${arrow(W - 44, 60, theme.text)}`;
  return svg({ w: W, h: H, label: `${l.title} — ${l.sub}`, defs: `${flow}${win.defs}`, body });
}

// ---------- footer ----------

function footer(themeName) {
  const theme = THEMES[themeName];
  const pal = PALETTES.hero[themeName];
  const W = 1200, H = 230, winH = 140;
  const flow = flowDefs({ id: 'tf', seed: 'footer', W, H: winH, palette: pal, theme, speed: 0.8 });
  const win = flutedWindow({ id: 'tw', flowId: 'tf', seed: 'footer', x: 0, y: 0, w: W, h: winH, slat: 40, theme, enter: 0, enterStep: 0.02 });
  const quote = text(FOOTER, { x: W / 2, y: 198, size: 24, weight: 300, tracking: -0.2, anchor: 'middle' });
  const defs = `${flow}${win.defs}
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="28"/></clipPath>
  <linearGradient id="fadeout" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${theme.bg}" stop-opacity="0"/><stop offset="1" stop-color="${theme.bg}"/></linearGradient>
  <linearGradient id="fadein" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${theme.bg}"/><stop offset="1" stop-color="${theme.bg}" stop-opacity="0"/></linearGradient>`;
  const body = `<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="${theme.bg}"/>
${win.body}
<rect x="0" y="0" width="${W}" height="40" fill="url(#fadein)"/>
<rect x="0" y="${winH - 70}" width="${W}" height="71" fill="url(#fadeout)"/>
<g class="up" style="animation-delay:.4s" fill="${theme.muted}">${quote.g}</g>
</g>`;
  return svg({ w: W, h: H, label: FOOTER, defs, body });
}

// ---------- README ----------

const pic = (name, alt, width) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="assets/${name}-light.svg"><img src="assets/${name}-dark.svg" alt="${esc(alt)}"${width ? ` width="${width}"` : ' width="100%"'}></picture>`;

const subLinks = (links) =>
  `<p align="center"><sub>${links.map((l) => `<a href="${l.href}">${esc(l.label)}</a>`).join(' &nbsp;·&nbsp; ')}</sub></p>`;

function readme() {
  const byId = Object.fromEntries(FEATURES.map((f) => [f.section, f]));
  const sectionBlock = (s) => pic(`section-${s.id}`, `${s.index} — ${s.title}`);
  const featureBlock = (f) =>
    `<a href="${f.href}">${pic(`feature-${f.id}`, `${f.name} — ${f.lines.join(' ')}`)}</a>\n${subLinks(f.extra)}`;
  const [shipped, student, contrib] = SECTIONS;
  return `<!-- Generated by tools/generate.mjs. Edit tools/profile.mjs, then run \`npm run build\` in tools/. -->

${pic('hero', `${HERO.name} — ${HERO.status}. ${HERO.tagline}`)}

${sectionBlock(shipped)}

${featureBlock(byId.shipped)}

${sectionBlock(student)}

${CARDS.map((c) => `<a href="${c.href}">${pic(`card-${c.id}`, `${c.name} — ${c.lines.join(' ')}`)}</a>`).join('\n\n')}
${subLinks(CARD_LINKS)}

${sectionBlock(contrib)}

${featureBlock(byId.contrib)}

<p align="center">${LINKS.map((l) => `<a href="${l.href}">${pic(`link-${l.id}`, `${l.title} — ${l.sub}`, '48%')}</a>`).join('&nbsp;')}</p>

${pic('footer', FOOTER)}
`;
}

// ---------- build ----------

const out = new URL('../assets/', import.meta.url);
mkdirSync(out, { recursive: true });
const files = [];
const write = (name, build) => {
  const content = build();
  writeFileSync(new URL(name, out), content);
  files.push([name, content.length]);
};

for (const t of Object.keys(THEMES)) {
  write(`hero-${t}.svg`, () => hero(t));
  for (const s of SECTIONS) write(`section-${s.id}-${t}.svg`, () => section(s, t));
  for (const f of FEATURES) write(`feature-${f.id}-${t}.svg`, () => feature(f, t));
  for (const c of CARDS) write(`card-${c.id}-${t}.svg`, () => card(c, t));
  for (const l of LINKS) write(`link-${l.id}-${t}.svg`, () => pill(l, t));
  write(`footer-${t}.svg`, () => footer(t));
}
writeFileSync(new URL('../README.md', import.meta.url), readme());

for (const [name, size] of files) console.log(`${(size / 1024).toFixed(1).padStart(6)} KB  assets/${name}`);
console.log(`README.md written, ${files.length} SVGs.`);
