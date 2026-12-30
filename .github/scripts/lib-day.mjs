// The cards that change every day: the departures board and the shape of my hours.
import { sheet, measure, nf, GEO } from './lib-type.mjs';
import { SKY, INK, IVORY, EMBER, ground, skyAt } from './lib-sky.mjs';

const plus = x => (x == null ? '' : x.by > 0 ? `+${nf(x.by)}` : x.by === 0 ? 'STEADY' : nf(x.by));

/** Two pages of a split-flap board: what happened, then what is next. */
export function pages(d, t) {
  const rel = d.shipped?.[0], C = 22, row = (a, b) => { const r = String(b).toUpperCase().slice(0, C - 4), l = String(a).toUpperCase().slice(0, C - 1 - r.length); return { s: l + ' '.repeat(C - l.length - r.length) + r, from: C - r.length }; };
  const eta = g => (g.days === 1 ? 'TOMORROW' : g.days ? `${g.days} DAYS` : `${nf(g.left)} LEFT`);
  return [
    { title: 'What happened', rows: [
      row(rel ? `${rel.name} ${rel.tag.replace(/^v/i, '')}` : 'RELEASE', rel ? t.on(rel.at) : '-'),
      row('STARS, 7 DAYS', plus(t.d7('stars'))),
      row('FOLLOWERS, 7 DAYS', plus(t.d7('followers'))),
      row('CONTRIBS TODAY', nf(t.today)),
      row('CONTRIBS, 7 DAYS', nf(t.week)),
      row('DAYS IN A ROW', nf(t.streak)),
    ] },
    { title: 'What is next', rows: [
      ...t.goals.map(g => row(`${t.short(g.next)} ${g.name}`, eta(g))),
      row('BEST HOUR', `${String(t.best).padStart(2, '0')}:00`),
      row('WAITING ON ME', nf(t.unanswered.length + t.prs.length)),
    ] },
  ];
}
export function board(d, t, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), [A, B] = pages(d, t), C = A.rows[0].s.length, CW = (W - P * 2) / C, CH = CW * (wide ? 1.3 : 1.62), GAP = wide ? 12 : 12, TOP = wide ? 138 : 190;
  const H = Math.round(TOP + 6 * (CH + GAP) + (wide ? 40 : 28)), size = CW * (wide ? 0.95 : 1.06), mix = 'KQ7X3ZRN5';
  let cells = '';
  A.rows.forEach((ra, r) => [...ra.s].forEach((a, c) => {
    const rb = B.rows[r], b = rb.s[c], x = P + c * CW, y = TOP + r * (CH + GAP), cx = x + CW / 2, by = y + CH / 2 + size * 0.35;
    const ch = (s, col, cls, k = 0) => (s === ' ' ? '' : `<g class="${cls}"${cls ? ` style="animation-delay:${(c * 0.045 + r * 0.16 + k * 0.09).toFixed(2)}s"` : ''}>${T.text(cx, by, s, size * (measure(s, size, true) > CW * 1.02 ? 0.92 : 1), { bold: true, anchor: 'middle', fill: col })}</g>`);
    cells += `<rect x="${(x + 2).toFixed(1)}" y="${y.toFixed(1)}" width="${(CW - 4).toFixed(1)}" height="${CH.toFixed(1)}" rx="7" fill="#26211C"/>`;
    if (a === b) cells += ch(a, c >= ra.from ? '#FFC45C' : IVORY, '');
    else cells += ch(a, c >= ra.from ? '#FFC45C' : IVORY, 'a') + ch(b, c >= rb.from ? '#FFC45C' : IVORY, 'b') + [0, 1, 2].map(k => ch(mix[(c * 5 + r * 3 + k * 4) % 9], '#8D8375', 'm', k)).join('');
    cells += `<path d="M${(x + 2).toFixed(1)} ${(y + CH / 2).toFixed(1)}h${(CW - 4).toFixed(1)}" stroke="${INK}" stroke-width="1.6"/>`;
  }));
  // One 14 second loop. Each letter waits its turn, rattles through three others, then lands.
  const css = `.a,.b,.m{animation:14s step-end infinite}.a{animation-name:a}.b{opacity:0;animation-name:b}.m{opacity:0;animation-name:m}@keyframes a{0%,43%{opacity:1}43.01%,95%{opacity:0}95.01%{opacity:1}}@keyframes b{0%{opacity:0}45%{opacity:1}93%,100%{opacity:0}}@keyframes m{0%{opacity:0}43%{opacity:1}43.65%{opacity:0}93%{opacity:1}93.65%,100%{opacity:0}}.p{animation:a 14s step-end infinite}.q{opacity:0;animation:b 14s step-end infinite}@media (prefers-reduced-motion:reduce){.a,.b,.m,.p,.q{animation:none}}`;
  const head = `<g class="p">${T.text(P, wide ? 92 : 88, A.title, wide ? 68 : 66, { bold: true, fill: IVORY })}</g><g class="q">${T.text(P, wide ? 92 : 88, B.title, wide ? 68 : 66, { bold: true, fill: IVORY })}</g>`
    + (wide ? T.text(W - P, 90, `${t.date}, ${t.clock} in Isfahan`, 38, { anchor: 'end', fill: IVORY }) : T.text(P, 140, `${t.date}, ${t.clock} in Isfahan`, 34, { fill: IVORY }));
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${INK}"/>${head}${cells}`, { css, label: `${t.date}. What happened: ${A.rows.map(x => x.s.replace(/ +/g, ' ')).join(', ')}. What is next: ${B.rows.map(x => x.s.replace(/ +/g, ' ')).join(', ')}.`.toLowerCase() });
}

/** My commits by hour, as a mountain range the sun crosses. The sky is the real one, now. */
export function hours(d, t, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), H = wide ? 620 : 700, base = H - (wide ? 84 : 80), top = wide ? 220 : 300, sky = skyAt(t.hour), ink = SKY[sky][2];
  const sm = t.hours.map((_, i) => [-2, -1, 0, 1, 2].reduce((n, k) => n + t.hours[(i + k + 24) % 24] * [1, 2, 3, 2, 1][k + 2], 0) / 9), max = Math.max(1, ...sm);
  const X = h => h / 24 * W, Y = (v, k = 1) => base - (base - top) * k * v / max;
  const ridge = (get, k) => { const p = Array.from({ length: 25 }, (_, i) => [X(i), Y(get(i % 24), k)]); let s = `M0 ${H}L0 ${p[0][1].toFixed(0)}`; for (let i = 0; i < 24; i++) { const m = (p[i][0] + p[i + 1][0]) / 2; s += `C${m.toFixed(0)} ${p[i][1].toFixed(0)} ${m.toFixed(0)} ${p[i + 1][1].toFixed(0)} ${p[i + 1][0].toFixed(0)} ${p[i + 1][1].toFixed(0)}`; } return `${s}L${W} ${H}Z`; };
  const order = ['night', 'night', 'early', 'blush', 'dawn', 'morning', 'noon', 'haze', 'gold', 'dusk', 'late', 'night', 'night'], at = [0, 0.14, 0.2, 0.25, 0.3, 0.4, 0.54, 0.62, 0.68, 0.75, 0.81, 0.88, 1], anim = i => `<animate attributeName="stop-color" values="${order.map(s => SKY[s][i]).join(';')}" keyTimes="${at.join(';')}" dur="24s" repeatCount="indefinite"/>`;
  const arc = Array.from({ length: 25 }, (_, i) => `${X(i).toFixed(0)} ${(wide ? 330 : 420) - Math.sin(Math.max(-0.35, Math.sin((i - 6) / 24 * 2 * Math.PI)) * Math.PI / 2) * (wide ? 230 : 250)}`);
  const inks = i => `<animate attributeName="fill" values="${order.map(s => SKY[s][2]).join(';')}" keyTimes="${at.join(';')}" calcMode="discrete" dur="24s" repeatCount="indefinite"/>`;
  const begin = `begin="-${(t.hour).toFixed(1)}s"`, live = s => s.replaceAll('dur="24s"', `dur="24s" ${begin}`);
  const day = t.week7.indexOf(Math.max(...t.week7)), hh = h => `${String((h + 24) % 24).padStart(2, '0')}:00`;
  const title = live(`<g fill="${ink}">${inks()}${[T.text(P, wide ? 100 : 96, `I build most at ${hh(t.best)}`, wide ? 76 : 66, { bold: true, fill: 'inherit' }), T.text(P, wide ? 152 : 150, wide ? `and on ${t.names[day]}s. Drawn from my last ${nf(t.commits)} public commits.` : `and on ${t.names[day]}s, from my last`, wide ? 38 : 36, { fill: 'inherit' }), wide ? '' : T.text(P, 196, `${nf(t.commits)} public commits.`, 36, { fill: 'inherit' })].join('')}</g>`);
  const ticks = [3, 6, 9, 12, 15, 18, 21].map(h => T.text(X(h), H - 28, hh(h), wide ? 30 : 27, { anchor: 'middle', fill: IVORY })).join('');
  return T.svg(W, H, `<defs><clipPath id="c"><rect width="${W}" height="${H}" rx="28"/></clipPath><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${SKY[sky][0]}">${live(anim(0))}</stop><stop offset="1" stop-color="${SKY[sky][1]}">${live(anim(1))}</stop></linearGradient></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="url(#s)"/><circle r="${wide ? 74 : 62}" fill="#FFF4D6" opacity=".9" transform="translate(${arc[Math.floor(t.hour)]})">${live(`<animateTransform attributeName="transform" type="translate" values="${arc.join(';')}" dur="24s" repeatCount="indefinite"/>`)}</circle>
<path d="${ridge(i => sm[(i + 22) % 24] * 0.5 + max * 0.34, 1)}" fill="${INK}" opacity=".28"/><path d="${ridge(i => sm[i], 1)}" fill="${INK}"/><g>${live(`<animateTransform attributeName="transform" type="translate" values="0 0;${W} 0" dur="24s" repeatCount="indefinite"/>`)}<path d="M0 ${top - 10}V${base + 10}" stroke="${EMBER}" stroke-width="5"/></g>${title}${ticks}</g>`, { label: `My commits by hour in Tehran time. Most land around ${hh(t.best)}, and on ${t.names[day]}s. ${t.hours.map((n, i) => `${hh(i)} ${n}`).join(', ')}.` });
}

/** A strip that opens: one question a visitor walks in with. */
export function strip(label, sky, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), H = wide ? 150 : 132, s = wide ? 66 : 54, ink = SKY[sky][2], y = H / 2 + s * 0.34;
  const sun = `<circle cy="${H / 2}" r="${wide ? 34 : 28}" cx="${W - P - 30}" fill="${ink === INK ? '#FFF7DF' : '#FFC45C'}"><animate attributeName="r" values="${wide ? '34;42;34' : '28;34;28'}" dur="3.6s" calcMode="spline" keyTimes="0;.5;1" keySplines=".4 0 .6 1;.4 0 .6 1" repeatCount="indefinite"/></circle>`;
  return T.svg(W, H, `<defs>${ground('g', sky)}</defs><rect width="${W}" height="${H}" rx="28" fill="url(#g)"/>${sun}${T.text(P, y, label, s, { bold: true, fill: ink })}`, { label });
}
