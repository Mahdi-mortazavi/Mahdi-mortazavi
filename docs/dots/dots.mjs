// Dots: a year of someone's GitHub, one dot a day, that turns into their name.
// Plain JavaScript, no dependencies. Runs in Node (the GitHub Action) and in the
// browser (the page at /dots/). MIT, Mahdi Mortazavi.
import { BOLD } from './glyphs.mjs';

export const COUNT = 520;
export const PALETTE = { tomato: '#FF5A36', lime: '#B9F13C', yellow: '#FFC928', sky: '#6FD0FF', pink: '#FF86C3', mint: '#46E0A4', lilac: '#BFA6FF', bone: '#F1EEE7' };
const INK = '#121110';
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rand = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

function polys(d) {
  const out = []; let cur = [], x = 0, y = 0, c = ''; const T = d.match(/[a-zA-Z]|-?\d+(?:\.\d+)?/g) ?? []; let i = 0; const n = () => +T[i++];
  while (i < T.length) {
    if (/[a-zA-Z]/.test(T[i])) c = T[i++];
    if (c === 'Z') { if (cur.length) out.push(cur); cur = []; c = ''; }
    else if (c === 'M') { if (cur.length) out.push(cur); x = n(); y = n(); cur = [[x, y]]; c = 'L'; }
    else if (c === 'L') cur.push([x = n(), y = n()]);
    else if (c === 'H') cur.push([x = n(), y]);
    else if (c === 'V') cur.push([x, y = n()]);
    else if (c === 'Q') { const [a, b, e, f] = [n(), n(), n(), n()]; for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; cur.push([u * u * x + 2 * u * t * a + t * t * e, u * u * y + 2 * u * t * b + t * t * f]); } x = e; y = f; }
    else i++;
  }
  if (cur.length) out.push(cur);
  return out;
}
/** Can the built-in typeface draw this? The web page falls back to the browser's fonts. */
export const canDraw = t => [...t].every(c => c === ' ' || BOLD.g[c]);
export function width(t, size) { let w = 0; for (let i = 0; i < t.length; i++) w += (BOLD.g[t[i]]?.[0] ?? 260) + (BOLD.k[t[i] + t[i + 1]] ?? 0); return w * size / 1000; }
/** Text as outlines, so it looks the same everywhere and needs no font. */
export function text(x, y, t, size, end = false) {
  t = String(t).replace(/'/g, '’');
  if (!canDraw(t)) return `<text x="${x}" y="${y}" text-anchor="${end ? 'end' : 'start'}" font-family="Vazirmatn,system-ui,-apple-system,Segoe UI,Tahoma,sans-serif" font-weight="800" font-size="${size * 0.92}">${esc(t)}</text>`;
  let at = 0, out = ''; const w = width(t, size);
  for (let i = 0; i < t.length; i++) { const g = BOLD.g[t[i]]; if (g?.[1]) out += `<path transform="translate(${at} 0)" d="${g[1]}"/>`; at += (g?.[0] ?? 260) + (BOLD.k[t[i] + t[i + 1]] ?? 0); }
  return `<g transform="translate(${(end ? x - w : x).toFixed(1)} ${y}) scale(${size / 1000})">${out}</g>`;
}

/** Fills any shape with an even honeycomb of at most `max` dots. `hit(x, y)` says what is inside. */
export function fill(hit, w, h, max = COUNT) {
  let lo = 2, hi = Math.max(w, h), best = null;
  for (let k = 0; k < 16; k++) {
    const s = (lo + hi) / 2, P = []; let row = 0;
    for (let y = s / 2; y < h && P.length <= max; y += s * 0.87, row++) for (let x = (row % 2 ? s : s / 2) - s / 4; x < w; x += s) if (hit(x, y)) P.push([x - w / 2, y - h / 2]);
    if (P.length > max) lo = s; else { hi = s; if (P.length) best = { pitch: s, points: P }; }
  }
  return best;
}
export function word(t) {
  let at = 0; const P = [];
  for (let i = 0; i < t.length; i++) { const g = BOLD.g[t[i]]; if (g) for (const q of polys(g[1])) P.push(q.map(([x, y]) => [x + at, y])); at += (g?.[0] ?? 260) + 24 + (BOLD.k[t[i] + t[i + 1]] ?? 0); }
  const ys = P.flat().map(p => p[1]), xs = P.flat().map(p => p[0]), y0 = Math.min(...ys), x0 = Math.min(...xs), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  return { ...fill((x, y) => { x += x0; y += y0; let n = 0; for (const q of P) for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [ax, ay] = q[j], [bx, by] = q[i]; if ((ay <= y) !== (by <= y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) n += by > ay ? 1 : -1; } return n !== 0; }, w, h), w, h };
}

/** 371 slots, oldest first, each 0 (a day off) to 4 (the busiest). */
export function levels(days) {
  const all = [...days].sort((a, b) => a.date.localeCompare(b.date)).slice(-371), hot = all.map(d => d.count).filter(Boolean).sort((a, b) => a - b), lead = all.length ? new Date(`${all[0].date}T00:00:00Z`).getUTCDay() : 0;
  return Array.from({ length: 371 }, (_, i) => { const d = all[i - lead]; if (!d) return -1; if (!d.count) return 0; const r = hot.findIndex(v => v >= d.count) / Math.max(1, hot.length); return r > 0.93 ? 4 : 1 + Math.floor(r / 0.93 * 3); });
}

/**
 * The picture. scenes: [{ color, line, points, pitch } | { color, line, year: true }].
 * The first scene is what a still image shows, and where the loop begins.
 */
export function render({ title, corner = '', scenes, days = [], phone = false, still = false, label }) {
  const W = phone ? 780 : 1600, H = phone ? 780 : 760, P = phone ? 36 : 56, CX = W / 2, CY = phone ? 392 : 396, BW = W - P * 2 - 16, BH = phone ? 330 : 430;
  const lv = levels(days), kind = i => (i < 371 ? Math.max(0, lv[i]) : 0), K = scenes.length;
  // Where every dot goes in every scene. Order runs left to right, so the crowd streams.
  const place = scenes.map(s => {
    let pts, pitch;
    if (s.year) {
      const rows = phone ? 2 : 1, cols = phone ? 27 : 53; pitch = BW / cols;
      pts = Array.from({ length: COUNT }, (_, i) => { const d = i % 371, c = Math.floor(d / 7), half = phone && c >= 27 ? 1 : 0; return [(c - half * 27 - (cols - 1) / 2) * pitch, (d % 7 - 3) * pitch + (rows > 1 ? (half * 2 - 1) * pitch * 4 : 0)]; });
      return { at: pts, w: [0.26, 0.5, 0.68, 0.84, 0.94].map(k => k * pitch) };
    }
    const mx = Math.max(...s.points.map(p => Math.abs(p[0]))) + s.pitch / 2, my = Math.max(...s.points.map(p => Math.abs(p[1]))) + s.pitch / 2, k = Math.min(BW / 2 / mx, BH / 2 / my); pitch = s.pitch * k;
    const sorted = s.points.map(([x, y]) => [x * k, y * k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), at = [], n = sorted.length;
    // Day i takes the seat at the same distance along the word; spare dots share seats.
    for (let i = 0; i < COUNT; i++) { const rank = i < 371 ? Math.floor(i * COUNT / 371) : null; at[i] = rank; }
    const free = []; { const used = new Set(at.filter(v => v != null)); for (let r = 0; r < COUNT; r++) if (!used.has(r)) free.push(r); }
    for (let i = 371; i < COUNT; i++) at[i] = free[i - 371];
    return { at: at.map(r => sorted[Math.min(n - 1, Math.floor(r * n / COUNT))]), w: Array(5).fill(pitch * 0.86) };
  });
  const groups = [0, 1, 2, 3, 4].map(g => Array.from({ length: COUNT }, (_, i) => i).filter(i => kind(i) === g)).map((ids, g) => ({ ids, g })).filter(x => x.ids.length);
  const HOLD = 4, MOVE = 7, SEC = 4.4, SHARE = 0.32, times = [], frames = [];
  const ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  for (let s = 0; s < K; s++) {
    for (let f = 0; f < HOLD; f++) { const u = f / (HOLD - 1); times.push((s + (1 - SHARE) * u) / K); frames.push(i => { const [x, y] = place[s].at[i]; return [x, y - Math.sin(u * Math.PI * 2 - x / BW * 5) * Math.sin(u * Math.PI) * (phone ? 9 : 15)]; }); }
    for (let f = 1; f < MOVE; f++) { const v = f / MOVE; times.push((s + 1 - SHARE + SHARE * v) / K); frames.push(i => { const a = place[s].at[i], b = place[(s + 1) % K].at[i], lag = 0.42 * (0.5 + a[0] / BW) + 0.14 * rand(i), t = ease(Math.min(1, Math.max(0, (v * 1.56 - lag)))), arc = Math.sin(t * Math.PI) * (rand(i + 900) - 0.5) * (phone ? 150 : 230); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + arc]; }); }
  }
  times.push(1); frames.push(i => place[0].at[i]);
  const T = `dur="${(K * SEC).toFixed(1)}s" repeatCount="indefinite"`, kt = times.map(t => +t.toFixed(4)).join(';'), draw = (ids, f) => ids.map(i => { const [x, y] = f(i); return `M${Math.round(CX + x)} ${Math.round(CY + y)}h0`; }).join('');
  const ck = [], cv = []; for (let s = 0; s < K; s++) { ck.push(s / K, (s + 1 - SHARE) / K, (s + 1 - SHARE * 0.35) / K); cv.push(s, s, (s + 1) % K); } ck.push(1); cv.push(0);
  const tint = (a, f) => `<animate attributeName="${a}" values="${cv.map(f).join(';')}" keyTimes="${ck.map(t => +t.toFixed(4)).join(';')}" ${T}/>`;
  const hot = s => (scenes[s].year ? '#FF5A36' : '#FFFFFF');
  const dots = groups.map(({ ids, g }) => `<path stroke="${g === 4 ? hot(0) : INK}" stroke-width="${place[0].w[g].toFixed(1)}" d="${draw(ids, frames[0])}">${still ? '' : `<animate attributeName="d" values="${frames.map(f => draw(ids, f)).join(';')}" keyTimes="${kt}" ${T}/>${tint('stroke-width', s => place[s].w[g].toFixed(1))}${g === 4 ? tint('stroke', hot) : ''}`}</path>`).join('');
  const size = phone ? 38 : 42, cap = (s, i) => { const L = [], max = W - P * 2; let cur = ''; for (const w of String(s.line).split(' ')) { const n = cur ? `${cur} ${w}` : w; if (cur && width(n, size) > max) { L.push(cur); cur = w; } else cur = n; } L.push(cur); const y = H - (phone ? 42 : 48) - (Math.min(2, L.length) - 1) * size * 1.2;
    const g = L.slice(0, 2).map((l, k) => text(P, y + k * size * 1.2, l, size)).join(''); if (still) return i ? '' : g;
    const a = i / K, b = (i + 1 - SHARE) / K, z = 0.012, kk = i ? [0, a - z, a, b, b + z, 1] : [0, 0.0001, 0.0002, b, b + z, 1 - z, 1], o = i ? '0;0;1;1;0;0' : '1;1;1;1;0;0;1';
    return `<g opacity="${i ? 0 : 1}"><animate attributeName="opacity" values="${o}" keyTimes="${kk.map(t => +t.toFixed(4)).join(';')}" ${T}/>${g}</g>`; };
  const big = phone ? 62 : 62;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label ?? title)}"><title>${esc(label ?? title)}</title><rect width="${W}" height="${H}" rx="28" fill="${scenes[0].color}">${still ? '' : tint('fill', s => scenes[s].color)}</rect><g fill="none" stroke-linecap="round">${dots}</g><g fill="${INK}">${text(P - 2, P + 48, title, big)}${corner ? text(phone ? P : W - P, phone ? P + 100 : P + 44, corner, phone ? 34 : 38, !phone) : ''}${scenes.map(cap).join('')}</g></svg>`;
}
