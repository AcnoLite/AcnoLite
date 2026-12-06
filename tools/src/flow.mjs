// The liquid ribbon and the fluted glass it is seen through.
//
// Every band is periodic (period P) and slides by exactly P, so the loop is
// seamless. No SVG filters anywhere: an animated SVG shown as an image is
// repainted whole on every frame, and a blur would cost that on each one.

const r = (n) => Math.round(n * 10) / 10;
// Ribbon coordinates: whole units are plenty at this scale.
const q = (n) => Math.round(n);

function smooth(points) {
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    if (i === 0) d += `${q(p1.x)} ${q(p1.y)}`;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${q(c1.x)} ${q(c1.y)} ${q(c2.x)} ${q(c2.y)} ${q(p2.x)} ${q(p2.y)}`;
  }
  return d;
}

/**
 * A ribbon: a wavy centre line with a thickness that pinches k times per
 * period, which reads as the ribbon twisting.
 */
function band({ P, from, to, cy, a1, a2, ph1, ph2, base, k, minT, step }) {
  const spine = [];
  for (let x = from; x <= to; x += step) {
    const y = cy + a1 * Math.sin((2 * Math.PI * x) / P + ph1) + a2 * Math.sin((4 * Math.PI * x) / P + ph2);
    const t = base * (minT + (1 - minT) * Math.abs(Math.cos((Math.PI * k * x) / P)));
    spine.push({ x, y, t });
  }
  // A band `m` times as thick, its centre shifted by `lift` thicknesses:
  // nested bands fake the soft falloff and the tube shading a blur would give.
  const fill = (m, lift = 0) => {
    const upper = spine.map((p) => ({ x: p.x, y: p.y - p.t * (m / 2 + lift) }));
    const lower = spine.map((p) => ({ x: p.x, y: p.y + p.t * (m / 2 - lift) }));
    return `M${smooth(upper)}L${smooth(lower.reverse())}Z`;
  };
  const line = (offset) => `M${smooth(spine.map((p) => ({ x: p.x, y: p.y + p.t * offset })))}`;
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
 * pattern never visibly repeats.
 */
export function flowDefs({ id, W, H, palette, theme, P = 1200, speed = 1 }) {
  const step = Math.max(14, Math.round(P / 44));
  // Visible span plus one period of drift, with a little margin.
  const from = -80;
  const to = W + P + 80;
  const s = H / 200;
  const a = band({ P, from, to, cy: H * 0.55, a1: 46 * s, a2: 18 * s, ph1: 0.4, ph2: 1.3, base: 92 * s, k: 2, minT: 0.18, step });
  const b = band({ P, from, to, cy: H * 0.5, a1: 34 * s, a2: 22 * s, ph1: 2.2, ph2: 0.2, base: 44 * s, k: 3, minT: 0.12, step });
  const rotated = [...palette.slice(3, -1), ...palette.slice(0, 4)];
  const spline = 'keySplines=".45 0 .55 1;.45 0 .55 1" calcMode="spline" keyTimes="0;.5;1"';
  const da = r(16 / speed);
  const db = r(26 / speed);
  return `
  <linearGradient id="${id}-a" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${P}" y2="0" spreadMethod="repeat">${stops(palette)}</linearGradient>
  <linearGradient id="${id}-b" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${P / 2}" y2="0" spreadMethod="repeat">${stops(rotated)}</linearGradient>
  <g id="${id}">
    <g><animateTransform attributeName="transform" type="translate" values="0 ${r(-10 * s)};0 ${r(12 * s)};0 ${r(-10 * s)}" dur="${r(9 / speed)}s" repeatCount="indefinite" ${spline}/>
      <g><animateTransform attributeName="transform" type="translate" from="0 0" to="${-P} 0" dur="${da}s" repeatCount="indefinite"/>
        <path d="${a.fill(2.6)}" fill="url(#${id}-a)" opacity="${r(theme.glowBand * 0.35 * 100) / 100}"/>
        <path d="${a.fill(1.7)}" fill="url(#${id}-a)" opacity="${theme.glowBand}"/>
        <path d="${a.fill(1)}" fill="url(#${id}-a)"/>
        <path d="${a.fill(0.5, 0.12)}" fill="${theme.ribbonEdge}" opacity="${theme.ribbonShade}"/>
        <path d="${a.fill(0.62, -0.14)}" fill="#fff" opacity=".12"/>
        <path d="${a.fill(0.3, -0.2)}" fill="#fff" opacity=".18"/>
        <path d="${a.line(-0.3)}" fill="none" stroke="#fff" stroke-width="${r(2.2 * s)}" stroke-linecap="round" opacity="${theme.ribbonSheen}"/>
      </g>
    </g>
    <g><animateTransform attributeName="transform" type="translate" values="0 ${r(14 * s)};0 ${r(-12 * s)};0 ${r(14 * s)}" dur="${r(12 / speed)}s" repeatCount="indefinite" ${spline}/>
      <g><animateTransform attributeName="transform" type="translate" from="${-P} 0" to="0 0" dur="${db}s" repeatCount="indefinite"/>
        <path d="${b.fill(2)}" fill="url(#${id}-b)" opacity="${r(theme.glowBand * 0.6 * 100) / 100}"/>
        <path d="${b.fill(1)}" fill="url(#${id}-b)" opacity=".85"/>
        <path d="${b.fill(0.45, -0.15)}" fill="#fff" opacity=".16"/>
        <path d="${b.line(-0.28)}" fill="none" stroke="#fff" stroke-width="${r(1.4 * s)}" stroke-linecap="round" opacity="${r(theme.ribbonSheen * 0.8 * 100) / 100}"/>
      </g>
    </g>
  </g>`;
}

/**
 * A row of glass flutes over the flow. Each flute magnifies the flow around
 * its own centre and nudges it a little: that offset is the refraction.
 * Returns { defs, body }.
 */
export function flutedWindow({ id, flowId, x, y, w, h, slat, radius = 0, mag = 1.65, theme, enter = 0, enterStep = 0.03 }) {
  const n = Math.round(w / slat);
  const sw = w / n;
  const mid = (n - 1) / 2;
  const clips = [];
  const slats = [];
  for (let i = 0; i < n; i++) {
    const cx = i * sw + sw / 2;
    const shift = Math.sin(i * 1.7) * sw * 0.45;
    const dy = Math.sin(i * 0.9 + 0.5) * h * 0.05;
    clips.push(`<clipPath id="${id}-s${i}"><rect x="${r(x + i * sw)}" y="${y}" width="${r(sw + 0.6)}" height="${h}"/></clipPath>`);
    const delay = r(enter + Math.abs(i - mid) * enterStep);
    slats.push(
      `<g clip-path="url(#${id}-s${i})"><g class="rise" style="animation-delay:${delay}s"><use href="#${flowId}" transform="translate(${r(x + cx)} ${r(y + dy)}) scale(${mag} 1) translate(${r(-cx + shift)} 0)"/></g></g>`,
    );
  }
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
    ${slats.join('\n    ')}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}-flutes)"/>
    <rect class="sweep" x="${x - 260}" y="${y}" width="260" height="${h}" fill="url(#${id}-sweep)" style="--sweep:${w + 520}px"/>
  </g>`;
  return { defs, body };
}
