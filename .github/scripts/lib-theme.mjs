// One material for every generated SVG: Isfahan haft-rang tile. Lapis ground,
// turquoise and saffron glaze, cream line. See kashi/kashi.mjs for the palette.
import { GLAZE as G } from '../../kashi/kashi.mjs';
import { khatam } from '../../kashi/kashi.mjs';
import { display, displayW, nameFa } from './lib-font.mjs';
export { display, displayW, nameFa, G, khatam };
export const C = {
  bg: G.deep, bg2: G.ground, panel: G.niche,
  txt: G.cream, muted: G.muted, dim: G.dim,
  stroke: G.line, accent: G.turquoise, green: '#6FD88C',
};

// The glaze every card is drawn in: `a` fills, `b` marks.
const GLAZED = { id: 'kashi', a: G.turquoise, b: G.turquoise };

export function tehran() {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit',
    day: '2-digit', month: 'short', year: 'numeric', hour12: false,
  }).formatToParts(new Date());
  const g = t => f.find(p => p.type === t)?.value ?? '';
  const hour = parseInt(g('hour'), 10);
  return {
    hour, time: `${g('hour')}:${g('minute')}`,
    date: `${g('day')} ${g('month')} ${g('year')}`,
    mood: GLAZED,
  };
}

// XML-safe text.
export const esc = s => String(s ?? '')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;').replace(/'/g,'&apos;');

export const nf = n => Intl.NumberFormat('en-US').format(n ?? 0);

export const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";

export const FONT = "system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

// Shared <defs>: flat glazes under the ids the illustrations expect, plus the
// khatam lattice every card carries faintly in its ground.
export function defs() {
  const flat = (id, c, o = 1) => `<linearGradient id="${id}"><stop stop-color="${c}" stop-opacity="${o}"/></linearGradient>`;
  return `
  <defs>
    ${flat('bg', G.ground)}${flat('glass', G.niche)}${flat('mark', G.turquoise)}
    <pattern id="grid" width="72" height="72" patternUnits="userSpaceOnUse">
      <path d="${khatam(36, 36, 36)}" fill="none" stroke="${G.sky}" stroke-opacity=".13" stroke-width="1.4"/>
    </pattern>
  </defs>`;
}

// The ground and border of a tile panel.
export const panel = (W, H) => `
  <rect width="${W}" height="${H}" rx="14" fill="${G.ground}"/>
  <rect width="${W}" height="${H}" rx="14" fill="url(#grid)"/>
  <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="7" fill="none" stroke="${G.line}" stroke-width="2"/>`;

// A card's title. Set in the display face, in sentence case.
export const title = (x, y, s, size = 46) => display(x, y, s, size, C.txt);

// A recessed niche inside a panel.
export function glass(x, y, w, h, r = 18) {
  r = Math.min(r, 12, h / 2);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${G.niche}" stroke="${G.line}" stroke-width="1.6"/>`;
}
