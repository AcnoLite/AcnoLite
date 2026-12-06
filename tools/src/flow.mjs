// The liquid ribbon and the fluted glass it is seen through.
//
// Every band is periodic (period P) and slides by exactly P, so the loop is
// seamless. No SVG filters anywhere: an animated SVG shown as an image is
// repainted whole on every frame, and a blur would cost that on each one.

import { random } from './random.mjs';

const TAU = 2 * Math.PI;
const r = (n) => Math.round(n * 10) / 10;
// Ribbon coordinates: whole units are plenty at this scale.
const q = (n) => Math.round(n);

/**
 * Catmull-Rom through points[i0..i1] as cubic Béziers. The end tangents use
 * the neighbours outside the range, so consecutive ranges join smoothly.
 */
function smooth(points, i0, i1) {
  let d = `${q(points[i0].x)} ${q(points[i0].y)}`;
  for (let i = i0; i < i1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${q(c1.x)} ${q(c1.y)} ${q(c2.x)} ${q(c2.y)} ${q(p2.x)} ${q(p2.y)}`;
  }
  return d;
}

// Curve segments per piece of band. Only about a third of a band is in view
// at any time (it is a period longer than the window, and magnified by the
// flutes), and Firefox skips a path whose bounds miss the clip: drawn as
// short pieces, the band costs what is visible, not its whole length.
const PIECE = 5;

/**
 * The area between two edges, cut into pieces of PIECE segments. Abutting
 * pieces leave a faint seam where their antialiased edges meet, which only
 * shows on an opaque layer: there, `solid` overlaps each piece with the next
 * by one segment, which is invisible since the overlap is painted over with
 * the same colour.
 */
function pieces(upper, lower, solid) {
  const last = upper.length - 1;
  const back = [...lower].reverse();
  const out = [];
  for (let a = 0; a < last; a += PIECE) {
    const b = Math.min(last, a + PIECE + (solid ? 1 : 0));
    out.push(`M${smooth(upper, a, b)}L${smooth(back, last - b, last - a)}Z`);
  }
  return out;
}

/**
 * A ribbon: a wavy centre line with a thickness that pinches k times per
 * period, which reads as the ribbon twisting.
 */
function band({ P, from, to, cy, a1, a2, harmonic, ph1, ph2, base, k, minT, step }) {
  const spine = [];
  for (let x = from; x <= to; x += step) {
    const y = cy + a1 * Math.sin((TAU * x) / P + ph1) + a2 * Math.sin((TAU * harmonic * x) / P + ph2);
    const t = base * (minT + (1 - minT) * Math.abs(Math.cos((Math.PI * k * x) / P)));
    spine.push({ x, y, t });
  }
  // A band `m` times as thick, its centre shifted by `lift` thicknesses:
  // nested bands fake the soft falloff and the tube shading a blur would give.
  const fill = (m, { lift = 0, solid = false } = {}) => {
    const upper = spine.map((p) => ({ x: p.x, y: p.y - p.t * (m / 2 + lift) }));
    const lower = spine.map((p) => ({ x: p.x, y: p.y + p.t * (m / 2 - lift) }));
    return pieces(upper, lower, solid);
  };
  // A thin line along the band, drawn as a filled sliver: filling is cheaper
  // than stroking a long curve on every frame.
  const line = (offset, width) => {
    const upper = spine.map((p) => ({ x: p.x, y: p.y + p.t * offset - width / 2 }));
    const lower = spine.map((p) => ({ x: p.x, y: p.y + p.t * offset + width / 2 }));
    return pieces(upper, lower, false);
  };
  return { fill, line };
}

function stops(colors) {
  return colors
    .map((c, i) => `<stop offset="${r((i / (colors.length - 1)) * 100) / 100}" stop-color="${c}"/>`)
    .join('');
}

/**
 * The flowing content for a window of size W x H, as a <g id> to <use>.
 * Two bands drift in opposite directions and bob at different rates, so the
 * pattern never visibly repeats. `seed` draws each band's shape, rhythm and
 * starting point, so no two banners carry the same ribbons; the dark and
 * light versions of a banner share theirs. `lite` keeps only each band's
 * body and sheen, for thumbnails too small to show the soft layers.
 */
export function flowDefs({ id, seed, W, H, palette, theme, P = 1200, speed = 1, lite = false }) {
  // Firefox repaints an animated SVG image on the CPU, whole, every frame, and
  // the flow is redrawn once per flute family: its cost grows with the curve
  // segments in view. 16 points a period are enough for these soft waves.
  const step = Math.max(14, Math.round(P / 16));
  // Visible span plus one period of drift, with a little margin.
  const from = -80;
  const to = W + P + 80;
  const s = H / 200;
  // Ranges around the hand-tuned original, kept inside the window. Whole
  // harmonics and pinch counts keep every band periodic.
  const rnd = random(`${seed}:flow`);
  const a = band({
    P, from, to, step,
    cy: H * rnd.between(0.5, 0.6),
    a1: rnd.between(36, 52) * s, a2: rnd.between(10, 20) * s, harmonic: rnd.pick([2, 3]),
    ph1: rnd.between(0, TAU), ph2: rnd.between(0, TAU),
    base: rnd.between(80, 100) * s, k: rnd.pick([1, 2, 3]), minT: rnd.between(0.14, 0.24),
  });
  const b = band({
    P, from, to, step,
    cy: H * rnd.between(0.42, 0.55),
    a1: rnd.between(26, 40) * s, a2: rnd.between(14, 26) * s, harmonic: rnd.pick([2, 3]),
    ph1: rnd.between(0, TAU), ph2: rnd.between(0, TAU),
    base: rnd.between(38, 50) * s, k: rnd.pick([2, 3, 4]), minT: rnd.between(0.1, 0.16),
  });
  // Rhythm: which band drifts left, how fast each drifts and bobs, and where
  // in those cycles it starts, so banners side by side never move in step.
  const aLeft = rnd.pick([true, false]);
  const motion = (drift, bob, top, bottom) => ({
    drift: drift / speed, driftAt: rnd.between(0, 1),
    bob: bob / speed, bobAt: rnd.between(0, 1), top: top * s, bottom: bottom * s,
  });
  const ma = motion(rnd.between(14, 19), rnd.between(7.5, 11), -rnd.between(8, 12), rnd.between(10, 14));
  const mb = motion(rnd.between(22, 30), rnd.between(10, 14), rnd.between(12, 16), -rnd.between(10, 14));
  const spline = 'keySplines=".45 0 .55 1;.45 0 .55 1" calcMode="spline" keyTimes="0;.5;1"';
  const bob = (m) =>
    `<animateTransform attributeName="transform" type="translate" values="0 ${r(m.top)};0 ${r(m.bottom)};0 ${r(m.top)}" dur="${r(m.bob)}s" begin="${r(-m.bobAt * m.bob)}s" repeatCount="indefinite" ${spline}/>`;
  const drift = (m, left) =>
    `<animateTransform attributeName="transform" type="translate" from="${left ? 0 : -P} 0" to="${left ? -P : 0} 0" dur="${r(m.drift)}s" begin="${r(-m.driftAt * m.drift)}s" repeatCount="indefinite"/>`;
  const rotated = [...palette.slice(3, -1), ...palette.slice(0, 4)];
  const soft = (markup) => (lite ? '' : markup);
  const layer = (pathsData, attrs) => pathsData.map((d) => `<path d="${d}" ${attrs}/>`).join('');
  // Both bodies are opaque, so their pieces can overlap without a seam.
  return `
  <linearGradient id="${id}-a" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${P}" y2="0" spreadMethod="repeat">${stops(palette)}</linearGradient>
  <linearGradient id="${id}-b" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${P / 2}" y2="0" spreadMethod="repeat">${stops(rotated)}</linearGradient>
  <g id="${id}">
    <g>${bob(ma)}
      <g>${drift(ma, aLeft)}
        ${soft(layer(a.fill(2.6), `fill="url(#${id}-a)" opacity="${r(theme.glowBand * 0.35 * 100) / 100}"`))}
        ${soft(layer(a.fill(1.7), `fill="url(#${id}-a)" opacity="${theme.glowBand}"`))}
        ${layer(a.fill(1, { solid: true }), `fill="url(#${id}-a)"`)}
        ${soft(layer(a.fill(0.5, { lift: 0.12 }), `fill="${theme.ribbonEdge}" opacity="${theme.ribbonShade}"`))}
        ${soft(layer(a.fill(0.62, { lift: -0.14 }), 'fill="#fff" opacity=".12"'))}
        ${soft(layer(a.fill(0.3, { lift: -0.2 }), 'fill="#fff" opacity=".18"'))}
        ${layer(a.line(-0.3, 2.2 * s), `fill="#fff" opacity="${theme.ribbonSheen}"`)}
      </g>
    </g>
    <g>${bob(mb)}
      <g>${drift(mb, !aLeft)}
        ${soft(layer(b.fill(2), `fill="url(#${id}-b)" opacity="${r(theme.glowBand * 0.6 * 100) / 100}"`))}
        ${layer(b.fill(1, { solid: true }), `fill="url(#${id}-b)"`)}
        ${layer(b.line(-0.28, 1.4 * s), `fill="#fff" opacity="${r(theme.ribbonSheen * 0.8 * 100) / 100}"`)}
      </g>
    </g>
  </g>`;
}

/**
 * A row of glass flutes over the flow.
 *
 * Each flute shows the flow behind it, displaced by its phase on a slow wave
 * that runs across the window, `period` flutes long: up and down along the
 * wave, sideways along its harmonic. Neighbouring flutes thus show the flow
 * broken along a wave, as reeded glass does.
 *
 * One copy of the flow per flute is too slow in Firefox, which repaints the
 * whole image on every frame and pays for every path of every copy. The wave
 * is cut into `phases` families instead: each family sees the flow once,
 * through a clip made of all its flutes. The period is not a whole number of
 * flutes, so the pattern never quite repeats and neighbours never share a
 * family. `seed` sets where the wave starts and how its harmonic leans, so
 * each window ripples its own way.
 *
 * On entrance the flutes are uncovered from the centre outwards, one after
 * the other, `enterStep` seconds apart.
 * Returns { defs, body }.
 */
export function flutedWindow({ id, flowId, seed, x, y, w, h, slat, radius = 0, theme, mag = 1, phases = 7, period = 6.6, amp = 0.06, enter = 0, enterStep = 0.03 }) {
  const n = Math.round(w / slat);
  const sw = w / n;
  const cx = x + w / 2;
  const mid = (n - 1) / 2;
  const rnd = random(`${seed}:glass`);
  const start = rnd.between(0, period);
  const lean = rnd.between(0, TAU);
  const families = Math.min(phases, n);
  const familyOf = (i) => Math.floor(((i + 0.5 + start) / period) * families) % families;
  // A flute's rectangle, a hair wider so neighbours leave no gap between them.
  const flute = (i) => `M${r(x + i * sw)} ${y}h${r(sw + 0.6)}v${h}h${r(-sw - 0.6)}Z`;
  const clips = [];
  const fams = [];
  for (let k = 0; k < families; k++) {
    const d = [...Array(n).keys()].filter((i) => familyOf(i) === k).map(flute).join('');
    if (!d) continue;
    const phase = (TAU * (k + 0.5)) / families;
    const shift = Math.sin(2 * phase + lean) * sw * 0.45;
    const dy = Math.sin(phase) * h * amp;
    clips.push(`<clipPath id="${id}-f${k}"><path d="${d}"/></clipPath>`);
    fams.push(
      `<g clip-path="url(#${id}-f${k})"><g class="rise" style="animation-delay:${r(enter)}s"><use href="#${flowId}" transform="translate(${r(cx + shift)} ${r(y + dy)}) scale(${mag} 1) translate(${r(-(w / 2))} 0)"/></g></g>`,
    );
  }
  // Covers in the window's colour, see-through at rest (so reduced motion
  // shows the glass), that only animate from opaque on entrance.
  const covers = [...Array(n).keys()]
    .map((i) => `<path class="unveil" d="${flute(i)}" fill="${theme.window}" style="animation-delay:${r(enter + Math.abs(i - mid) * enterStep)}s"/>`)
    .join('');
  const defs = `
  <clipPath id="${id}-win"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"/></clipPath>
  ${clips.join('\n  ')}
  <linearGradient id="${id}-flute" x1="0" x2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="${theme.fluteHi}"/>
    <stop offset=".1" stop-color="#fff" stop-opacity="${theme.fluteHi * 0.2}"/>
    <stop offset=".55" stop-color="#000" stop-opacity="0"/>
    <stop offset=".9" stop-color="#000" stop-opacity="${theme.fluteSh * 0.6}"/>
    <stop offset="1" stop-color="#000" stop-opacity="${theme.fluteSh}"/>
  </linearGradient>
  <pattern id="${id}-flutes" x="${x}" y="${y}" width="${r(sw)}" height="${h}" patternUnits="userSpaceOnUse">
    <rect width="${r(sw)}" height="${h}" fill="url(#${id}-flute)"/>
  </pattern>
  <linearGradient id="${id}-sweep" x1="0" x2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".5" stop-color="#fff" stop-opacity="${theme.sweep}"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>`;
  const body = `
  <g clip-path="url(#${id}-win)">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${theme.window}"/>
    ${fams.join('\n    ')}
    ${covers}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}-flutes)"/>
    <rect class="sweep" x="${x - 260}" y="${y}" width="260" height="${h}" fill="url(#${id}-sweep)" style="--run:${r(w + 520)}px"/>
  </g>`;
  return { defs, body };
}
