// Product bands, today's tiles, buttons and the follower wall.
import { MARKS } from './lib-shapes.mjs';
import { sheet, wrap, measure, nf, GEO, HUE, INK, BONE } from './lib-type.mjs';

const EASE = '.75 0 .15 1';
const compact = n => (n >= 10000 ? `${Math.round(n / 1000)}k` : nf(n));

/** A project band: one colour, one name, and the dots changing their mind. */
export function project(f, mode) {
  const { W, P, wide } = GEO[mode], { p, r } = f, T = sheet(), H = wide ? 340 : 430;
  const [A, B] = MARKS[p.repo.toLowerCase()] ?? MARKS.flow, S = wide ? 0.72 : 0.6;
  const cx = wide ? W - 220 : W - 150, cy = wide ? H / 2 : 150;
  const at = q => `${(cx + q[0] * S).toFixed(0)} ${(cy + q[1] * S).toFixed(0)}`;
  const dots = A.map((a, i) => `<circle r="${wide ? 5.6 : 4.8}" transform="translate(${at(a)})"><animateTransform attributeName="transform" type="translate" values="${at(a)};${at(a)};${at(B[i])};${at(B[i])};${at(a)}" keyTimes="0;.32;.5;.82;1" calcMode="spline" keySplines="0 0 1 1;${EASE};0 0 1 1;${EASE}" dur="6s" begin="${(-(i * 29 % 60) / 130).toFixed(2)}s" repeatCount="indefinite"/></circle>`).join('');
  const facts = [
    r.stargazers_count >= 5 ? `${nf(r.stargazers_count)} stars` : null,
    f.downloads >= 100 ? `${compact(f.downloads)} downloads` : null,
    f.release ?? r.language,
  ].filter(Boolean).join(', ');
  const fs = wide ? 38 : 36, lines = wrap(p.line ?? p.tagline, fs, wide ? 1020 : W - P * 2, 2);
  const y0 = wide ? 132 : 128;
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${HUE[p.repo.toLowerCase()] ?? BONE}"/>
<g fill="${INK}">${dots}</g>${T.text(P - 4, y0, p.name, wide ? 116 : 96, { bold: true })}
${lines.map((l, i) => T.text(P, (wide ? 206 : 296) + i * (wide ? 46 : 44), l, fs)).join('')}
${T.text(P, H - (wide ? 34 : 36), facts, wide ? 30 : 32, { bold: true })}`, { label: `${p.name}: ${p.line ?? p.tagline} ${facts}.` });
}

export function button(label, glyph, primary) {
  const H = 96, size = 36, T = sheet(), W = Math.round(measure(label, size, true) + (glyph ? 116 : 64));
  const body = T.text(glyph ? 84 : 32, 61, label, size, { bold: true });
  return T.svg(W, H, `<rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="24" fill="${primary ? HUE.name : BONE}" stroke="${INK}" stroke-width="3"/>${glyph ? `<g transform="translate(32 31) scale(1.06)">${glyph.replaceAll('#FFFFFF', INK)}</g>` : ''}${body}`, { label });
}

/** The people who follow, and the next empty seat. */
export function wall(d, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), IW = W - P * 2;
  const COLS = wide ? 16 : 8, MAX = wide ? 47 : 31, STEP = IW / COLS, R = STEP * 0.42, TOP = wide ? 150 : 206;
  const people = (d.followers ?? []).slice(0, MAX), n = people.length, count = d.user?.followers ?? n;
  const seat = i => [P + (i % COLS) * STEP + STEP / 2, TOP + Math.floor(i / COLS) * STEP + STEP / 2];
  let clips = '', body = '';
  people.forEach((p, i) => {
    const [x, y] = seat(i).map(v => v.toFixed(1));
    clips += `<clipPath id="c${i}"><circle cx="${x}" cy="${y}" r="${R.toFixed(1)}"/></clipPath>`;
    body += `<g class="f" style="animation-delay:${((i % COLS) * 0.09 + Math.floor(i / COLS) * 0.16).toFixed(2)}s">${p.img
      ? `<image href="${p.img}" x="${(x - R).toFixed(1)}" y="${(y - R).toFixed(1)}" width="${(R * 2).toFixed(1)}" height="${(R * 2).toFixed(1)}" clip-path="url(#c${i})" preserveAspectRatio="xMidYMid slice"/>`
      : `<circle cx="${x}" cy="${y}" r="${R.toFixed(1)}" fill="${INK}"/>${T.text(+x, +y + R * 0.3, (p.login ?? '?')[0].toUpperCase(), R, { bold: true, fill: BONE, anchor: 'middle' })}`}</g>`;
  });
  const [x, y] = seat(n), H = Math.round(TOP + Math.ceil((n + 1) / COLS) * STEP + (wide ? 40 : 36));
  body += `<circle class="s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(R - 3).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="6"/>${T.text(x, y + R * 0.3, '+', R * 1.1, { bold: true, anchor: 'middle' })}`;
  const css = '.f{animation:w 4.8s cubic-bezier(.3,0,.2,1) infinite}@keyframes w{0%,24%,100%{transform:translateY(0)}10%{transform:translateY(-14px)}}.s{animation:p 1.6s ease-in-out infinite}@keyframes p{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){.f,.s{animation:none}}';
  return T.svg(W, H, `<defs>${clips}</defs><rect width="${W}" height="${H}" rx="28" fill="${HUE.sooda}"/>${T.text(P, wide ? 100 : 98, `${nf(count)} people follow along`, wide ? 64 : 60, { bold: true })}${T.text(wide ? W - P : P, wide ? 98 : 152, 'The ringed seat is yours', wide ? 38 : 36, { anchor: wide ? 'end' : 'start' })}${body}`, { label: `${count} people follow ${d.cfg.name} on GitHub. The next seat is free.`, css });
}

/** Every star is a dot. The empty rings are the ones still missing. */
export function goal(g, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), n = g.next, ink = INK, H = wide ? 620 : 900;
  const bw = wide ? 900 : W - P * 2, bh = wide ? H - P * 2 : 520, pick = (() => { let b = null; for (let c = 5; c <= n; c++) { const r = Math.ceil(n / c), q = Math.min(bw / c, bh / r) * (n % c ? 0.9 : 1); if (!b || q > b.q) b = { c, r, q }; } return b; })(), cols = pick.c, rows = pick.r, S = Math.min(bw / cols, bh / rows), X = wide ? W - P - cols * S : P + (bw - cols * S) / 2, Y = wide ? (H - rows * S) / 2 : H - P - rows * S;
  // Each dot dips in turn; the rings breathe.
  let done = '', rings = '';
  for (let i = 0; i < n; i++) { const x = (X + (i % cols + 0.5) * S).toFixed(1), y = (Y + (Math.floor(i / cols) + 0.5) * S).toFixed(1); if (i < g.value) done += `<circle class="d" style="animation-delay:${((i % cols) * 0.035 + Math.floor(i / cols) * 0.06).toFixed(2)}s" cx="${x}" cy="${y}" r="${(S * 0.41).toFixed(1)}"/>`; else rings += `<circle class="e" style="animation-delay:${((i - g.value) * 0.09).toFixed(2)}s" cx="${x}" cy="${y}" r="${(S * 0.36).toFixed(1)}"/>`; }
  const big = `${nf(g.left)} to go`, f = wide ? 124 : 118;
  const words = T.text(P - 4, wide ? 176 : 142, nf(g.value), f, { bold: true }) + T.text(P, wide ? 232 : 196, 'stars so far', wide ? 44 : 42) + (wide ? T.text(P - 4, H - 156, big, 84, { bold: true }) + T.text(P, H - 104, `to ${nf(n)}.`, 40) + T.text(P, H - 56, 'The next ring can be yours.', 40) : T.text(W - P, 128, big, 72, { bold: true, anchor: 'end' }) + T.text(W - P, 196, `to ${nf(n)}`, 42, { anchor: 'end' }) + T.text(P, 280, 'The next ring can be yours.', 42));
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${HUE.purify}"/><g fill="${ink}">${done}</g><g fill="none" stroke="#FFFFFF" stroke-width="${(S * 0.13).toFixed(1)}">${rings}</g>${words}`, { label: `${g.value} stars so far, ${g.left} to go until ${n}. The next one can be yours.`,
    css: '.d,.e{transform-box:fill-box;transform-origin:center}.d{animation:d 5.5s cubic-bezier(.3,0,.2,1) infinite}@keyframes d{0%,16%,100%{transform:scale(1)}8%{transform:scale(.45)}}.e{animation:e 1.8s ease-in-out infinite}@keyframes e{50%{transform:scale(.6)}}@media (prefers-reduced-motion:reduce){.d,.e{animation:none}}' });
}

/** Four tiles that are different every day. */
export function tiles(t, mode) {
  const { W, wide } = GEO[mode], T = sheet(), G = 20, C = wide ? 4 : 2, w = (W - G * (C - 1)) / C, h = wide ? 440 : 400, H = wide ? h : h * 2 + G, hh = n => `${String((n + 24) % 24).padStart(2, '0')}:00`;
  const at = i => [(i % C) * (w + G), Math.floor(i / C) * (h + G)], top = Math.max(1, ...t.last14), mh = Math.max(1, ...t.hours);
  const grow = (x, y, r, d, fill = INK) => `<circle class="t" style="animation-delay:${d.toFixed(2)}s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}"/>`;
  const art = [
    // The last fourteen days, one dot each: the run is ink, a day off is a ring.
    (x, y) => t.last14.map((v, i) => { const s = (w - 56) / 7, cx = x + 28 + (i % 7 + 0.5) * s, cy = y + h - 150 + Math.floor(i / 7) * s * 1.0; return v ? grow(cx, cy, s * (0.2 + 0.24 * Math.sqrt(v / top)), i * 0.09) : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(s * 0.18).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="4"/>`; }).join(''),
    // Twenty-four hours around a dial, sized by how many commits land in each.
    (x, y) => { const cx = x + w / 2, cy = y + h - 128, R = 92; return t.hours.map((v, i) => { const a = (i / 24 - 0.25) * Math.PI * 2; return grow(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 3 + 11 * Math.sqrt(v / mh), i * 0.12, i === t.best ? '#FFFFFF' : INK); }).join('') + `<g transform="rotate(${(t.hour / 24 * 360).toFixed(0)} ${cx} ${cy})"><path d="M${cx} ${cy}V${cy - 62}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/></g><circle cx="${cx}" cy="${cy}" r="10" fill="${INK}"/>`; },
    // This week against the one before.
    (x, y) => { const m = Math.max(1, t.week, t.before), s = 25, cols = Math.floor((w - 56) / s), row = (n, yy, hollow) => Array.from({ length: Math.max(1, Math.round(n / m * cols * 3)) }, (_, i) => { const cx = x + 28 + (Math.floor(i / 3) + 0.5) * s, cy = yy + (i % 3) * s; return hollow ? `<circle cx="${cx}" cy="${cy}" r="7.5" fill="none" stroke="${INK}" stroke-width="3.5"/>` : grow(cx, cy, 9.6, i * 0.035); }).join(''); return row(t.week, y + h - 212, false) + row(t.before, y + h - 106, true); },
    (x, y) => { const n = Math.min(20, t.waiting), s = (w - 56) / 5; return Array.from({ length: Math.max(n, 5) }, (_, i) => { const cx = x + 28 + (i % 5 + 0.5) * s, cy = y + h - 40 - (Math.ceil(Math.max(n, 5) / 5) - Math.floor(i / 5) - 0.5) * s * 0.86; return i < n ? grow(cx, cy, s * 0.34, i * 0.12) : `<circle cx="${cx}" cy="${cy}" r="${s * 0.3}" fill="none" stroke="${INK}" stroke-width="4"/>`; }).join(''); },
  ];
  const copy = [[nf(t.streak), t.streak === 1 ? 'day in a row' : 'days in a row', HUE.angaros], [hh(t.best), 'my best hour', HUE.flow], [nf(t.week), `this week, ${nf(t.before)} before`, HUE.relay], [nf(t.waiting), 'waiting on me', HUE.overrun]];
  const body = copy.map(([a, b, c], i) => { const [x, y] = at(i); return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="${c}"/>${T.text(x + 25, y + 96, a, 96, { bold: true })}${T.text(x + 28, y + 142, b, 33)}${art[i](x, y)}`; }).join('');
  return T.svg(W, H, body, { label: `${t.streak} days in a row. Best hour ${hh(t.best)} in Tehran. ${t.week} contributions in seven days, ${t.before} in the seven before. ${t.waiting} things waiting on me.`, css: '.t{transform-box:fill-box;transform-origin:center;animation:t 4.6s cubic-bezier(.3,0,.2,1) infinite}@keyframes t{0%,22%,100%{transform:scale(1)}11%{transform:scale(.5)}}@media (prefers-reduced-motion:reduce){.t{animation:none}}' });
}

/** A strip that opens: one question a visitor walks in with. */
export function strip(label, hue, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), H = wide ? 150 : 132, s = wide ? 66 : 54, x = W - P - 40, k = wide ? 17 : 15;
  let plus = ''; for (let i = -2; i <= 2; i++) plus += `<circle cx="${x + i * k}" cy="${H / 2}" r="${k * 0.42}"/>${i ? `<circle cx="${x}" cy="${H / 2 + i * k}" r="${k * 0.42}"/>` : ''}`;
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${hue}"/><g fill="${INK}">${plus}<animateTransform attributeName="transform" type="rotate" values="0 ${x} ${H / 2};0 ${x} ${H / 2};90 ${x} ${H / 2};90 ${x} ${H / 2}" keyTimes="0;.7;.85;1" calcMode="spline" keySplines="0 0 1 1;.7 0 .15 1;0 0 1 1" dur="4s" repeatCount="indefinite"/></g>${T.text(P, H / 2 + s * 0.34, label, s, { bold: true })}`, { label });
}
