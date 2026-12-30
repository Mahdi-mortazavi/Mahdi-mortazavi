// Girih for the hero: the 4.8.8 tiling, strapped with Hankin's
// "polygons in contact" method. Read left to right it is how I work:
// construction lines (principles), strapwork (design), glazed tile (product).
import { GLAZE as G, khatam } from '../../kashi/kashi.mjs';

const f = n => n.toFixed(1);
const poly = pts => `M${pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;

/** Star inside a regular n-gon whose edge midpoints sit at apothem `a`. */
function star(cx, cy, n, a, rot, theta) {
  const s = Math.PI / n, t = a * Math.tan(s) / (Math.cos(theta) + Math.sin(theta) * Math.tan(s));
  const inner = Math.hypot(a - t * Math.sin(theta), t * Math.cos(theta));
  const pts = [];
  for (let i = 0; i < n; i++) {
    const m = rot + i * 2 * s;
    pts.push([cx + Math.cos(m) * a, cy + Math.sin(m) * a], [cx + Math.cos(m + s) * inner, cy + Math.sin(m + s) * inner]);
  }
  return pts;
}

/**
 * Fill the box with the pattern. `d` is the distance between octagon centres,
 * `raw` / `drawn` are the x positions where strapwork and glaze begin.
 */
export function girih({ x, y, w, h, d, raw, drawn, sun, id = 'g' }) {
  const theta = 67.5 * Math.PI / 180, a = d / 2, edge = d / (1 + Math.SQRT2), DUR = 5;
  const reach = Math.hypot(w, h);
  // Hidden, then on, then frozen. The base state is the finished panel.
  const show = (at, len = 0.12) => { const k = Math.min(0.86, at); return `<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${k.toFixed(3)};${(k + len).toFixed(3)};1" dur="${DUR}s" fill="freeze"/>`; };
  let compass = '', glaze = '', strap = '', sheen = '';
  for (let j = -1; j * d <= h + d; j++) for (let i = -1; i * d <= w + d; i++) {
    const cx = x + i * d, cy = y + j * d;
    if (cx < x - 1) continue;
    const far = Math.hypot(cx - sun[0], cy - sun[1]) / reach, when = 0.34 + far * 0.55;
    const R = a / Math.cos(Math.PI / 8);
    const oct = Array.from({ length: 8 }, (_, k) => [cx + Math.cos((k + .5) * Math.PI / 4) * R, cy + Math.sin((k + .5) * Math.PI / 4) * R]);
    // 1. compass and straightedge
    if (cx < drawn + d) compass += `<g>${show(0.02 + (i + 1) * 0.02, 0.1)}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}"/><path d="${poly(oct)}"/><path d="M${f(cx - a)} ${f(cy)}H${f(cx + a)}M${f(cx)} ${f(cy - a)}V${f(cy + a)}M${f(oct[0][0])} ${f(oct[0][1])}L${f(oct[4][0])} ${f(oct[4][1])}M${f(oct[2][0])} ${f(oct[2][1])}L${f(oct[6][0])} ${f(oct[6][1])}"/></g>`;
    const s8 = poly(star(cx, cy, 8, a, 0, theta));
    const qx = cx + a, qy = cy + a, s4 = poly(star(qx, qy, 4, edge / 2, Math.PI / 4, theta));
    // 2. strapwork
    if (cx >= raw) strap += `<g>${show(0.18 + far * 0.4)}<path d="${s8}"/><path d="${s4}"/><path d="${khatam(cx, cy, a * 0.44)}"/></g>`;
    // 3. glaze, fired outwards from the sun
    if (cx >= drawn) {
      const ring = Math.round(Math.hypot(cx - sun[0], cy - sun[1]) / d);
      const body = ring === 0 ? G.saffron : (i + j) % 2 ? G.turquoise : G.teal;
      const heart = ring === 0 ? G.cream : ring === 1 ? G.saffron : (i + j) % 2 ? G.ground : G.cream;
      glaze += `<g>${show(when)}<path d="${poly(oct)}" fill="${G.sky}" fill-opacity=".32"/><path d="${s8}" fill="${body}"/><path d="${s4}" fill="${ring < 2 ? G.saffron : G.cream}"/><path d="${khatam(cx, cy, a * 0.44)}" fill="${heart}"/></g>`;
      // Light crossing the glaze every few seconds, along the diagonal.
      sheen += `<path d="${s8}" fill="#FFFFFF" opacity="0"><animate attributeName="opacity" values="0;0;.34;0;0" keyTimes="0;${(0.1 + (i + j + 2) * 0.03).toFixed(3)};${(0.14 + (i + j + 2) * 0.03).toFixed(3)};${(0.22 + (i + j + 2) * 0.03).toFixed(3)};1" dur="9s" begin="${DUR}s" repeatCount="indefinite"/></path>`;
    }
  }
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})">
  <g fill="none" stroke="${G.sky}" stroke-opacity=".5" stroke-width="1.4">${compass}</g>${glaze}${sheen}
  <g fill="none" stroke="${G.deep}" stroke-width="6.5" stroke-linejoin="round">${strap}</g><g fill="none" stroke="${G.cream}" stroke-width="3" stroke-linejoin="round">${strap}</g></g>`;
}

/** A single course of star-and-cross tile, for footers and edges. */
export function band(x, y, w, s, colors = [G.turquoise, G.teal, G.saffron, G.teal]) {
  const n = Math.round(w / s), S = w / n;
  return Array.from({ length: n }, (_, i) => `<path d="${khatam(x + i * S + S / 2, y + S / 2, S / 2)}" fill="${colors[i % colors.length]}"/><path d="${khatam(x + i * S + S / 2, y + S / 2, S * 0.2)}" fill="${G.cream}"/>`).join('');
}
