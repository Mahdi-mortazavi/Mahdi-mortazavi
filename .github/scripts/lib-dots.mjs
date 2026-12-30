// Every day of the last year is one dot. The same dots draw everything here.
import { HERO, MARKS } from './lib-shapes.mjs';
import { sheet, wrap, measure, nf, GEO, HUE, INK, BONE } from './lib-type.mjs';

const EASE = '.75 0 .15 1';
const compact = n => (n >= 10000 ? `${Math.round(n / 1000)}k` : nf(n));

/** 371 day sizes, oldest first, and how many of them had work in them. */
function days(cal) {
  const all = (cal?.weeks ?? []).flatMap(w => w.contributionDays).filter(d => d?.date)
    .sort((a, b) => a.date.localeCompare(b.date)).slice(-371);
  const act = all.map(d => d.contributionCount ?? 0).filter(Boolean).sort((a, b) => a - b);
  const rank = n => act.findIndex(v => v >= n) / Math.max(1, act.length);
  const lead = all.length ? new Date(`${all[0].date}T00:00:00Z`).getUTCDay() : 0;
  return {
    active: all.filter(d => (cal.levelsOnly ? d.level : d.contributionCount) > 0).length,
    // 0 for a day off, up to 1 for the busiest. Slot 0 is the Sunday of week one.
    size: i => { const d = all[i - lead]; return !d ? -1 : cal.levelsOnly ? (d.level ?? 0) / 4 : d.contributionCount ? 0.25 + 0.75 * rank(d.contributionCount) : 0; },
  };
}

/**
 * The hero. Six states on one loop: the calendar, the name, then four products,
 * each on its own colour. `still` draws the name and stops, for reduced motion.
 */
export function hero(d, mode, still = false) {
  const { W, P, wide } = GEO[mode], cfg = d.cfg, T = sheet(), Y = days(d.cal);
  const star = r => d.featured?.find(f => f.p.repo === r)?.r?.stargazers_count;
  const H = wide ? 760 : 780, CX = W / 2, CY = wide ? 400 : 388;
  const scenes = [
    { hue: BONE, t: `One dot for every day of my year.${d.cal?.totalContributions ? ` ${nf(d.cal.totalContributions)} contributions, busiest days in white.` : ''}` },
    { hue: HUE.name, t: cfg.tagline },
    { hue: HUE.relay, t: `relay puts your phone's internet on your PC.${star('relay') ? ` ${nf(star('relay'))} stars.` : ''}` },
    { hue: HUE.angaros, t: 'Angaros lets AI agents use your phone, sealed end to end.' },
    { hue: HUE.flow, t: 'Flow asks for one decision a day, then helps you keep it.' },
    { hue: HUE.overrun, t: 'Overrun is a shooter in a browser tab. Play a round below.' },
  ];
  const N = scenes.length, SEC = 3.6, DUR = N * SEC, move = 0.36 / N;
  // Each scene holds, then every dot travels at once to the next.
  const keys = [], order = [];
  for (let i = 0; i < N; i++) { keys.push(i / N, (i + 1) / N - move); order.push(i, i); }
  keys.push(1); order.push(0);
  const kt = keys.map(k => +k.toFixed(4)).join(';'), ks = keys.slice(1).map((_, i) => (i % 2 ? EASE : '0 0 1 1')).join(';');
  // Fill the frame: each drawing is scaled to the room it has.
  const FIT = HERO.map(h => Math.min((W - P * 2 - 20) / (2 * Math.max(...h.map(q => Math.abs(q[0])))), (wide ? 520 : 400) / (2 * Math.max(...h.map(q => Math.abs(q[1]))))));
  // Phones get the year in two rows of half a year, or a day would be a speck.
  const spot = (s, i) => {
    if (s === 0 && !wide) { const c = Math.floor(i / 7), half = c > 26 ? 1 : 0; return [CX + ((c - half * 27) - 13) * 26, CY - 104 + half * 204 + (i % 7 - 3) * 26]; }
    const [x, y] = HERO[s][i], S = FIT[s]; return [CX + x * S, CY + y * S];
  };
  let dots = '';
  for (let i = 0; i < 371; i++) {
    const v = Y.size(i), r = (v < 0 ? 4 : wide ? 6.4 + v * 5.4 : 4.6 + v * 4.4), base = spot(1, i).map(n => n.toFixed(0)).join(' ');
    const path = order.map(s => spot(s, i).map(n => n.toFixed(0)).join(' ')).join(';');
    dots += `<circle r="${r.toFixed(1)}" transform="translate(${base})"${v >= 0.93 ? ' fill="#FFFFFF" stroke="#121110" stroke-width="2"' : ''}>${still ? '' : `<animateTransform attributeName="transform" type="translate" values="${path}" keyTimes="${kt}" calcMode="spline" keySplines="${ks}" dur="${DUR}s" begin="${(-(i * 37 % 100) / 260).toFixed(2)}s" repeatCount="indefinite"/>`}</circle>`;
  }
  const hues = order.map(s => scenes[s].hue).join(';');
  const fs = wide ? 40 : 38, cap = scenes.map((s, i) => {
    if (still && i !== 1) return '';
    const a = i / N, b = (i + 1) / N, f = 0.02, on = [0, a + (i ? 0.004 : 0), a + (i ? f : 0.001), b - move, b - move + f, 1];
    const op = i ? '0;0;1;1;0;0' : '1;1;1;1;0;0';
    const g = wrap(s.t, fs, W - P * 2, 2).map((l, k) => T.text(P, H - P - 8 - (wide ? 0 : 48) + k * 48, l, fs, {})).join('');
    return `<g opacity="${i === 1 ? 1 : 0}">${still ? '' : `<animate attributeName="opacity" values="${op}" keyTimes="${on.map(k => k.toFixed(4)).join(';')}" dur="${DUR}s" repeatCount="indefinite"/>`}${g}</g>`;
  }).join('');
  const head = wide
    ? T.text(P, P + 52, cfg.name, 68, { bold: true }) + T.text(W - P, P + 46, cfg.status.open ? cfg.status.short : cfg.zone, 40, { anchor: 'end' })
    : T.text(P, P + 50, cfg.name, 72, { bold: true }) + T.text(P, P + 106, cfg.status.open ? cfg.status.short : cfg.zone, 38);
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${HUE.name}">${still ? '' : `<animate attributeName="fill" values="${hues}" keyTimes="${kt}" dur="${DUR}s" repeatCount="indefinite"/>`}</rect>
<g fill="${INK}">${dots}</g>${head}${cap}`, { label: `${cfg.name}, ${cfg.nameFa}. ${cfg.tagline} The ${Y.active} days I worked on GitHub this year, drawn as dots that turn into my name and my products.` });
}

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

/** The four ways in. Each is a door to a page in this repository. */
export function door(label, line, hue, mark, k) {
  const W = 600, H = 270, T = sheet(), [A, B] = MARKS[mark], S = 0.42, cx = W - 100, cy = 100;
  const at = q => `${(cx + q[0] * S).toFixed(0)} ${(cy + q[1] * S).toFixed(0)}`;
  const dots = A.map((a, i) => `<circle r="4" transform="translate(${at(a)})"><animateTransform attributeName="transform" type="translate" values="${at(a)};${at(a)};${at(B[i])};${at(B[i])};${at(a)}" keyTimes="0;.3;.45;.85;1" calcMode="spline" keySplines="0 0 1 1;${EASE};0 0 1 1;${EASE}" dur="8s" begin="${(-k * 2 - (i % 9) / 30).toFixed(2)}s" repeatCount="indefinite"/></circle>`).join('');
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${hue}"/><g fill="${INK}">${dots}</g>
${wrap(label, 62, 420, 2, true).map((l, i) => T.text(30, 84 + i * 62, l, 62, { bold: true })).join('')}${T.text(32, H - 36, line, 42)}`, { label: `${label}. ${line}` });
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
