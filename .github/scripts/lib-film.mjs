// The opening film: about 560 points in real 3D, projected here frame by frame and
// played back as one path per colour. No script runs in the reader's browser.
import { BOLD } from './lib-glyphs.mjs';
import { sheet, wrap, nf, GEO } from './lib-type.mjs';
import { SKY } from './lib-sky.mjs';

const N = 560, TAU = Math.PI * 2;
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const spread = (a, n) => Array.from({ length: n }, (_, i) => a[Math.floor(i * a.length / n)]);

/* ── shapes: N points, y up to +-1 ── */
function polys(d) {
  const out = []; let cur = [], x = 0, y = 0, cmd = '';
  const T = d.match(/[a-zA-Z]|-?\d+(?:\.\d+)?/g) ?? []; let i = 0; const n = () => +T[i++];
  while (i < T.length) {
    if (/[a-zA-Z]/.test(T[i])) cmd = T[i++];
    if (cmd === 'Z' || cmd === 'z') { if (cur.length) out.push(cur); cur = []; continue; }
    if (cmd === 'M') { if (cur.length) out.push(cur); x = n(); y = n(); cur = [[x, y]]; cmd = 'L'; }
    else if (cmd === 'L') { x = n(); y = n(); cur.push([x, y]); }
    else if (cmd === 'H') { x = n(); cur.push([x, y]); }
    else if (cmd === 'V') { y = n(); cur.push([x, y]); }
    else if (cmd === 'Q') { const [a, b, c, e] = [n(), n(), n(), n()]; for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; cur.push([u * u * x + 2 * u * t * a + t * t * c, u * u * y + 2 * u * t * b + t * t * e]); } x = c; y = e; }
    else if (cmd === 'C') { const p = [n(), n(), n(), n(), n(), n()]; for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; cur.push([u ** 3 * x + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t ** 3 * p[4], u ** 3 * y + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t ** 3 * p[5]]); } x = p[4]; y = p[5]; }
    else i++;
  }
  if (cur.length) out.push(cur);
  return out;
}
/** Any word as a slab of points: sampled from the real letterforms. */
function word(text) {
  let at = 0; const P = [];
  for (let i = 0; i < text.length; i++) { const g = BOLD.g[text[i]]; for (const q of polys(g[1])) P.push(q.map(([x, y]) => [x + at, y])); at += 70 + g[0] + (BOLD.k[text[i] + text[i + 1]] ?? 0); }
  const inside = (x, y) => { let w = 0; for (const q of P) for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [ax, ay] = q[j], [bx, by] = q[i]; if ((ay <= y) !== (by <= y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) w += by > ay ? 1 : -1; } return w !== 0; };
  const ys = P.flat().map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let best = [];
  for (let step = 90; step > 8; step *= 0.95) {
    best = []; let row = 0;
    for (let y = y0 + step / 2; y < y1; y += step * 0.87, row++) for (let x = (row % 2) * step / 2; x < at; x += step) if (inside(x, y)) best.push([x, y]);
    if (best.length >= N) break;
  }
  const r = rng(7), k = 2 / (y1 - y0);
  return spread(best, N).map(([x, y]) => [(x - at / 2) * k, -(y - (y0 + y1) / 2) * k, (r() < 0.5 ? -1 : 1) * 0.06]);
}
const line = (a, b, n) => Array.from({ length: n }, (_, i) => a.map((v, k) => v + (b[k] - v) * (n < 2 ? 0 : i / (n - 1))));
function year(days) {
  // A year as a vortex: one turn every two weeks, as wide as each day was busy.
  const r = rng(3), out = [], soft = days.map((_, i) => { const w = days.slice(Math.max(0, i - 2), i + 3); return w.reduce((a, b) => a + b, 0) / w.length; });
  for (let i = 0; i < N; i++) { const t = i / (N - 1), v = soft[Math.floor(t * (soft.length - 1))] ?? 0, a = t * 24 * TAU, q = 0.12 + 1.25 * v; out.push([-2.1 + 4.2 * t, Math.sin(a) * q, Math.cos(a) * q, 'roll', r()]); }
  return out;
}
function bridge() {
  const P = [], box = (cx, w, h, z, n) => { for (const s of [-1, 1]) for (const [a, b, k] of [[[-w, -h], [w, -h], w], [[w, -h], [w, h], h], [[w, h], [-w, h], w], [[-w, h], [-w, -h], h]]) P.push(...line([cx + a[0], a[1], s * z], [cx + b[0], b[1], s * z], Math.round(n * k))); };
  box(-1.55, 0.42, 0.86, 0.05, 40);
  P.push(...line([-1.65, 0.7, 0.05], [-1.45, 0.7, 0.05], 8));
  box(1.3, 0.85, 0.55, 0.03, 40);
  for (let k = 0; k < 6; k++) P.push(...line([0.3 + -0.05 * k, -0.62 - k * 0.045, 0.1 + k * 0.16], [2.3 + 0.05 * k, -0.62 - k * 0.045, 0.1 + k * 0.16], 26));
  const body = P.length < N - 90 ? P : spread(P, N - 90);
  while (body.length < N) { const i = N - body.length; body.push([0, ((i % 5) - 2) * 0.1, ((i * 7) % 5 - 2) * 0.12, 'stream', i / 100]); }
  return body;
}
function heart() {
  const r = rng(11);
  return Array.from({ length: N }, (_, i) => {
    const v = Math.acos(1 - 2 * (i + 0.5) / N), u = i * 2.399963 % TAU, s = Math.sin(v);
    return [16 * Math.sin(u) ** 3 / 16 * s, (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) / 16 * s + 0.12, Math.cos(v) * 0.55, 'beat', r()];
  });
}
function city() {
  const r = rng(5), P = [];
  for (let x = 0; x < 5; x++) for (let z = 0; z < 3; z++) {
    const h = 0.35 + 1.15 * r() * (1 - Math.abs(x - 2) / 4), a = -1.75 + x * 0.74, b = -1 + z * 0.74, w = 0.44, y = -0.5;
    for (const [i, j] of [[0, 0], [w, 0], [w, w], [0, w]]) P.push(...line([a + i, y, b + j], [a + i, y + h, b + j], Math.ceil(h * 8)));
    for (const [p, q] of [[[0, 0], [w, 0]], [[w, 0], [w, w]], [[w, w], [0, w]], [[0, w], [0, 0]]]) P.push(...line([a + p[0], y + h, b + p[1]], [a + q[0], y + h, b + q[1]], 5).slice(1));
  }
  return P.length >= N ? spread(P, N) : [...P, ...Array.from({ length: N - P.length }, () => [-2.3 + r() * 4.6, -0.52, -1.2 + r() * 2.4])];
}
function stars() { const r = rng(9); return Array.from({ length: N }, () => { const a = r() * TAU, q = 0.35 + r() * 2.4; return [Math.cos(a) * q * 1.4, Math.sin(a) * q * 0.62, r(), 'warp']; }); }

/** Where a point is on screen, `u` of the way through its scene. */
function see([x, y, z, how, k], u, cam) {
  if (how === 'warp') { const d = 1.9 - ((z + u * 0.42) % 1) * 1.5; return [x / d, y / d]; }
  if (how === 'roll') { const a = u * 1.9, c = Math.cos(a), s = Math.sin(a); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (how === 'stream') { const t = Math.min(1, Math.max(0, u * 1.9 - k)); x = -1.35 + t * 2.5; y += Math.sin(t * Math.PI) * 0.55; }
  if (how === 'beat') { const b = [1, 1.13, 0.97, 1.09, 1, 1.13, 0.98][Math.round(u * 6)] ?? 1; x *= b; y *= b; z *= b; }
  const a = cam[0] + (cam[1] - cam[0]) * u, c = Math.cos(a), s = Math.sin(a), X = x * c + z * s, Z = -x * s + z * c;
  const p = cam[2], Y = y * Math.cos(p) - Z * Math.sin(p), D = y * Math.sin(p) + Z * Math.cos(p), f = 5 / (5 - D);
  return [X * f, Y * f];
}

/** Wraps to the fewest lines, then evens them out. */
function balance(t, size, max) { const n = wrap(t, size, max, 3, true).length; let m = max; while (m > 200 && wrap(t, size, m - 20, 9, true).length === n) m -= 20; return wrap(t, size, m, 3, true); }

export function film(d, mode, still = false) {
  const { W, P, wide } = GEO[mode], H = wide ? 900 : 960, T = sheet(), cfg = d.cfg;
  const all = (d.cal?.weeks ?? []).flatMap(w => w.contributionDays).filter(x => x?.date).sort((a, b) => a.date.localeCompare(b.date));
  const val = x => (d.cal.levelsOnly ? x.level ?? 0 : x.contributionCount ?? 0), top = Math.max(1, ...all.map(val)), days = all.map(x => (val(x) / top) ** 0.6);
  const peak = all.reduce((a, b) => (val(b) > val(a) ? b : a), all[0]), on = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso));
  const star = d.featured?.find(f => f.p.repo === 'relay')?.r?.stargazers_count;
  const inYear = (d.relDates ?? []).every(x => Date.now() - new Date(x) < 400 * 864e5);
  const scenes = [
    { sky: 'night', at: stars(), cam: [0, 0, 0], h: inYear ? 'What can one person ship in a year?' : 'What can one person ship?', s: 'Watch. Every number here is live.', big: true },
    { sky: 'early', at: year(days), cam: [-0.25, 0.3, 0.12], h: `${nf(d.cal?.totalContributions)} contributions`, s: d.cal?.levelsOnly ? 'A year of days, wound into one line.' : `The widest turn is ${on(peak.date)}: ${val(peak)} in one day.` },
    { sky: 'dawn', at: word(nf(d.releases)), cam: [-0.6, 0.55, 0.06], h: 'releases', s: d.shipped?.[0] ? `The latest is ${d.shipped[0].name} ${d.shipped[0].tag}.` : '' },
    { sky: 'morning', at: word(nf(d.downloads)), cam: [0.42, -0.36, 0.05], h: 'downloads', s: 'Counted by GitHub, file by file.' },
    { sky: 'noon', at: bridge(), cam: [-0.5, 0.35, 0.16], h: 'relay', s: `Your phone’s internet, on your PC.${star ? ` ${nf(star)} stars.` : ''}` },
    { sky: 'gold', at: heart(), cam: [-0.9, 0.9, 0.05], h: 'Zista Health', s: 'Remote patient monitoring. Co-founder and CTO.', hot: true },
    { sky: 'dusk', at: city(), cam: [-0.7, 0.5, 0.42], h: 'Senagh', s: 'AI agents for real-estate agents. CTO and Head of Product.' },
    { sky: 'night', at: word('MAHDI'), cam: [-0.28, 0.22, 0.04], h: 'Hi, I’m Mahdi Mortazavi.', s: cfg.status.open ? 'CTO and product engineer, open to remote work.' : 'CTO and product engineer.' },
  ];
  const K = scenes.length, SEC = 4.2, DUR = K * SEC, F = 7, MORPH = 0.27, CX = W / 2, CY = wide ? 345 : 340;
  const fit = scenes.map(s => (s.at[0][3] === 'warp' ? (wide ? 430 : 400) : Math.min((W - P * 1.8) / 2 / (Math.max(...s.at.map(p => Math.abs(p[0]))) * 1.1), wide ? 270 : 300)));
  // Points keep left-to-right order between scenes, so the crowd flows and never tangles.
  const order = scenes.map(s => s.at.map((p, i) => [p[0] + (p[3] === 'warp' ? 0 : p[1] * 0.05), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]));
  const group = i => (i % 7 === 3 ? 2 : i % 2), frame = (s, u, g) => { let out = ''; for (let i = 0; i < N; i++) { if (group(i) !== g) continue; const [x, y] = see(scenes[s].at[order[s][i]], u, scenes[s].cam); out += `M${Math.round(CX + x * fit[s])} ${Math.round(CY - y * fit[s])}h0`; } return out; };
  const times = [], splines = [], shots = [];
  for (let s = 0; s < K; s++) for (let f = 0; f < F; f++) { times.push((s + (1 - MORPH) * f / (F - 1)) / K); shots.push([s, f / (F - 1)]); splines.push(f === F - 1 ? '.7 0 .2 1' : '0 0 1 1'); }
  times.push(1); shots.push([0, 0]);
  const kt = times.map(t => +t.toFixed(4)).join(';'), rep = `dur="${DUR.toFixed(1)}s" repeatCount="indefinite"`;
  // Colours hold through a scene and change with the crowd.
  const ck = [], cs = []; for (let s = 0; s < K; s++) { ck.push(s / K, (s + 1 - MORPH) / K); cs.push(s, s); } ck.push(1); cs.push(0);
  const tint = (attr, pick) => (still ? '' : `<animate attributeName="${attr}" values="${cs.map(pick).join(';')}" keyTimes="${ck.map(t => +t.toFixed(4)).join(';')}" ${rep}/>`);
  const last = K - 1, base = still ? last : 0, sk = s => SKY[scenes[s].sky], accent = s => (scenes[s].hot ? '#E2311D' : sk(s)[2] === '#17130F' ? '#FFFFFF' : '#FF8A4C');
  const layer = (g, w, col) => `<path fill="none" stroke-linecap="round" stroke-width="${w}" stroke="${col(base)}" d="${frame(base, still ? 0.55 : 0, g)}">${still ? '' : `<animate attributeName="d" values="${shots.map(([s, u]) => frame(s, u, g)).join(';')}" keyTimes="${kt}" calcMode="spline" keySplines="${splines.join(';')}" ${rep}/>`}${tint('stroke', col)}</path>`;
  // The sun crosses the frame once per film: it is also how much is left to watch.
  const sunAt = s => { const t = (s + 0.5) / K; return [Math.round(W * (0.06 + 0.88 * t)), Math.round((wide ? 610 : 720) - Math.sin(t * Math.PI) * (wide ? 440 : 520))]; };
  const sun = `<circle r="${wide ? 120 : 96}" transform="translate(${sunAt(base).join(' ')})" fill="${['#FFF4DC'][0]}" opacity=".5">${still ? '' : `<animateTransform attributeName="transform" type="translate" values="${[...Array(K).keys(), K].map(s => { const t = s / K; return `${Math.round(W * (-0.1 + 1.2 * t))} ${Math.round((wide ? 640 : 740) - Math.sin(t * Math.PI) * (wide ? 500 : 580))}`; }).join(';')}" ${rep}/>${tint('fill', s => (scenes[s].sky === 'night' || scenes[s].sky === 'early' ? '#9FC4CC' : '#FFF7DF'))}`}</circle>`;
  const text = scenes.map((s, i) => {
    if (still && i !== last) return '';
    const size = s.big ? (wide ? 104 : 92) : wide ? 104 : 84, hl = balance(s.h, size, W - P * 2), sl = wrap(s.s, wide ? 40 : 38, W - P * 2, 2), gap = size * 0.98;
    const y0 = H - (wide ? 52 : 46) - (sl.length - 1) * 48, yh = y0 - (wide ? 66 : 62);
    const body = hl.map((l, k) => T.text(P - 4, yh - (hl.length - 1 - k) * gap, l, size, { bold: true, fill: sk(i)[2] })).join('') + sl.map((l, k) => T.text(P, y0 + k * 48, l, wide ? 40 : 38, { fill: sk(i)[2] })).join('');
    if (still) return body;
    const a = i / K, b = (i + 1) / K, e = 0.012, z = MORPH / K, k = [0, Math.max(a - z * 0.35, 0), a + e * 0.6, b - z, b - z + e, 1].map((t, n) => (i === 0 && n < 3 ? [0, 0.0001, 0.0002][n] : t)).map(t => +t.toFixed(4));
    const o = i === 0 ? '1;1;1;1;0;0' : '0;0;1;1;0;0', m = i === 0 ? '0 0;0 0;0 0;0 0;0 -40;0 -40' : '0 60;0 60;0 0;0 0;0 -40;0 -40', ease = '0 0 1 1;.1 .8 .2 1;0 0 1 1;.6 0 1 .4;0 0 1 1';
    return `<g opacity="${i === 0 ? 1 : 0}"><animate attributeName="opacity" values="${o}" keyTimes="${k.join(';')}" calcMode="spline" keySplines="${ease}" ${rep}/><animateTransform attributeName="transform" type="translate" values="${m}" keyTimes="${k.join(';')}" calcMode="spline" keySplines="${ease}" ${rep}/>${body}</g>`;
  }).join('');
  return T.svg(W, H, `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${sk(base)[0]}">${tint('stop-color', s => sk(s)[0])}</stop><stop offset="1" stop-color="${sk(base)[1]}">${tint('stop-color', s => sk(s)[1])}</stop></linearGradient><clipPath id="fr"><rect width="${W}" height="${H}" rx="28"/></clipPath></defs>
<g clip-path="url(#fr)"><rect width="${W}" height="${H}" fill="url(#sky)"/>${sun}${layer(0, wide ? 7 : 6, s => sk(s)[2])}${layer(1, wide ? 11 : 9, s => sk(s)[2])}${layer(2, wide ? 14 : 11, accent)}${text}</g>`, {
    label: `${cfg.name}, ${cfg.nameFa}. ${scenes.map(s => `${s.h} ${s.s}`).join(' ')}`,
  });
}
