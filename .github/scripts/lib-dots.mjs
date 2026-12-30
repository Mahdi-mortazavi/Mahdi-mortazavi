// Product bands, buttons and the follower wall.
import { MARKS } from './lib-shapes.mjs';
import { sheet, wrap, measure, nf, GEO, HUE, INK, BONE } from './lib-type.mjs';
import { SKY, ground } from './lib-sky.mjs';

const compact = n => (n >= 10000 ? `${Math.round(n / 1000)}k` : nf(n));

/** A project band: one colour, one name, and the dots changing their mind. */
export function project(f, mode) {
  const { W, P, wide } = GEO[mode], { p, r } = f, T = sheet(), H = wide ? 340 : 430;
  const [A, B] = MARKS[p.repo.toLowerCase()] ?? MARKS.flow, S = wide ? 0.72 : 0.6;
  const cx = wide ? W - 220 : W - 150, cy = wide ? H / 2 : 150;
  // Each mark is a slab in space: it turns, becomes its other half, and turns back.
  const sky = SKY[p.sky ?? 'noon'], F = [], kt = [], ks = [], turn = (Q, a) => Q.map(([x, y], i) => { const z = i % 2 ? 22 : -22, X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a), f = 700 / (700 - Z); return `M${(cx + X * S * f).toFixed(0)} ${(cy + y * S * f).toFixed(0)}h0`; }).join('');
  for (const [k, Q] of [[0, A], [1, B]]) for (let i = 0; i <= 5; i++) { F.push(turn(Q, Math.sin(i / 5 * Math.PI * 2) * 0.75)); kt.push(k / 2 + 0.36 * i / 5); ks.push(i === 5 ? '.7 0 .2 1' : '0 0 1 1'); }
  F.push(F[0]); kt.push(1);
  const dots = `<path fill="none" stroke="${sky[2]}" stroke-width="${wide ? 11.5 : 9.6}" stroke-linecap="round" d="${F[0]}"><animate attributeName="d" values="${F.join(';')}" keyTimes="${kt.map(t => +t.toFixed(3)).join(';')}" calcMode="spline" keySplines="${ks.join(';')}" dur="9s" repeatCount="indefinite"/></path>`;
  const facts = [
    r.stargazers_count >= 5 ? `${nf(r.stargazers_count)} stars` : null,
    f.downloads >= 100 ? `${compact(f.downloads)} downloads` : null,
    f.release ?? r.language,
  ].filter(Boolean).join(', ');
  const fs = wide ? 38 : 36, lines = wrap(p.line ?? p.tagline, fs, wide ? 1020 : W - P * 2, 2);
  const y0 = wide ? 132 : 128;
  return T.svg(W, H, `<defs>${ground('g', p.sky ?? 'noon')}</defs><rect width="${W}" height="${H}" rx="28" fill="url(#g)"/>
${dots}${T.text(P - 4, y0, p.name, wide ? 116 : 96, { bold: true, fill: sky[2] })}
${lines.map((l, i) => T.text(P, (wide ? 206 : 296) + i * (wide ? 46 : 44), l, fs, { fill: sky[2] })).join('')}
${T.text(P, H - (wide ? 34 : 36), facts, wide ? 30 : 32, { bold: true, fill: sky[2] })}`, { label: `${p.name}: ${p.line ?? p.tagline} ${facts}.` });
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
  body += `<circle class="s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(R - 3).toFixed(1)}" fill="none" stroke="#FFC45C" stroke-width="6"/>${T.text(x, y + R * 0.3, '+', R * 1.1, { bold: true, anchor: 'middle', fill: '#FFC45C' })}`;
  const css = '.f{animation:w 4.8s cubic-bezier(.3,0,.2,1) infinite}@keyframes w{0%,24%,100%{transform:translateY(0)}10%{transform:translateY(-14px)}}.s{animation:p 1.6s ease-in-out infinite}@keyframes p{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){.f,.s{animation:none}}';
  return T.svg(W, H, `<defs>${ground('g', 'night')}${clips}</defs><rect width="${W}" height="${H}" rx="28" fill="url(#g)"/>${T.text(P, wide ? 100 : 98, `${nf(count)} people follow along`, wide ? 64 : 60, { bold: true, fill: BONE })}${T.text(wide ? W - P : P, wide ? 98 : 152, 'The ringed seat is yours', wide ? 38 : 36, { anchor: wide ? 'end' : 'start', fill: BONE })}${body}`, { label: `${count} people follow ${d.cfg.name} on GitHub. The next seat is free.`, css });
}
