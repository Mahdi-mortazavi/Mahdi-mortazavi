// Type, colour and the frame every card is drawn in. All lettering is outlines, so
// a card looks the same on every machine and never waits for a font.
import { BOLD, REGULAR } from './lib-glyphs.mjs';

import { SKY, INK, IVORY as BONE, EMBER } from './lib-sky.mjs';
export { INK, BONE };
// One flat colour per product for the inner pages, taken from its hour of the day.
export const HUE = { name: EMBER, relay: SKY.noon[0], angaros: SKY.gold[0], flow: SKY.morning[0], overrun: SKY.dusk[1], sooda: SKY.dawn[0], purify: SKY.morning[1], app: SKY.gold[1] };

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
export const nf = n => Intl.NumberFormat('en-US').format(n ?? 0);
const plain = s => String(s ?? '').replace(/[—]/g, '–').replace(/'/g, '’');

export function measure(str, size, bold = false) {
  const { g, k } = bold ? BOLD : REGULAR, s = plain(str);
  let w = 0;
  for (let i = 0; i < s.length; i++) w += (g[s[i]]?.[0] ?? 230) + (k[s[i] + s[i + 1]] ?? 0);
  return w * size / 1000;
}

export function wrap(text, size, max, lines = 3, bold = false) {
  const out = []; let cur = '';
  for (const w of String(text ?? '').split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && measure(next, size, bold) > max) { out.push(cur); cur = w; } else cur = next;
  }
  out.push(cur);
  return out.slice(0, lines);
}

/** A sheet collects the glyphs it uses, so each outline is written once per file. */
export function sheet() {
  const used = new Map();
  return {
    text(x, y, str, size, { bold = false, fill = INK, anchor = 'start' } = {}) {
      const face = bold ? BOLD : REGULAR, s = plain(str), W = measure(str, size, bold);
      let at = 0, out = '';
      for (let i = 0; i < s.length; i++) {
        const g = face.g[s[i]];
        if (g?.[1]) {
          const id = `${bold ? 'b' : 'r'}${s.charCodeAt(i).toString(36)}`;
          used.set(id, g[1]); out += `<use href="#${id}" x="${at}"/>`;
        }
        at += (g?.[0] ?? 230) + (face.k[s[i] + s[i + 1]] ?? 0);
      }
      const x0 = anchor === 'end' ? x - W : anchor === 'middle' ? x - W / 2 : x;
      return `<g transform="translate(${x0.toFixed(1)} ${(+y).toFixed(1)}) scale(${(size / 1000).toFixed(4)})" fill="${fill}">${out}</g>`;
    },
    svg(w, h, body, { label, css = '' } = {}) {
      const defs = [...used].map(([id, d]) => `<path id="${id}" d="${d}"/>`).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>${css ? `<style>${css}</style>` : ''}<defs>${defs}</defs>${body}</svg>`;
    },
  };
}
export const GEO = { w: { W: 1600, P: 56, wide: true }, m: { W: 780, P: 36, wide: false } };
