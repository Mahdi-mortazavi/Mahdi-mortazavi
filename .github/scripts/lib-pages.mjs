// Cards for the pages behind the profile: tabs, release rhythm, diagrams, radar.
import { sheet, wrap, measure, nf, esc, GEO, HUE, INK, BONE } from './lib-type.mjs';

/** One tab. The page you are on is filled in; Persian uses the reader's own font. */
export function tab(label, on, rtl) {
  const T = sheet(), size = 34, H = 84, W = Math.round((rtl ? 92 : measure(label, size, true)) + 60), fg = on ? INK : BONE;
  const word = rtl ? `<text x="${W / 2}" y="53" text-anchor="middle" font-family="Vazirmatn,Tahoma,system-ui,sans-serif" font-size="34" font-weight="700" fill="${fg}">${esc(label)}</text>` : T.text(30, 54, label, size, { bold: true, fill: fg });
  return T.svg(W, H, `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="22" fill="${on ? HUE.name : INK}" stroke="${on ? INK : '#5A564F'}" stroke-width="3"/>${word}`, { label });
}

/** One dot per release, stacked by month, dropping in as if they just shipped. */
export function velocity(d, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), dates = (d.relDates ?? []).map(x => new Date(x)).filter(x => !isNaN(x)).sort((a, b) => a - b);
  const now = new Date(), M = wide ? 8 : 6, cols = [];
  for (let i = M - 1; i >= 0; i--) { const t = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)); cols.push({ key: t.toISOString().slice(0, 7), name: t.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }), n: 0 }); }
  for (const x of dates) { const c = cols.find(k => k.key === x.toISOString().slice(0, 7)); if (c) c.n++; }
  const every = dates.length > 1 ? Math.max(1, Math.round((now - dates[0]) / 864e5 / dates.length)) : null;
  const X = wide ? 700 : P, CW = (W - P - X) / M, PER = 4, S = CW / (PER + 1), rows = Math.ceil(Math.max(1, ...cols.map(c => c.n)) / PER), TOP = wide ? 60 : 250;
  const base = TOP + Math.max(rows * S, wide ? 200 : 140), H = Math.round(base + 84);
  const dots = cols.map((c, i) => Array.from({ length: c.n }, (_, k) => `<circle class="r" style="animation-delay:${(i * 0.12 + k * 0.03).toFixed(2)}s" cx="${(X + i * CW + S * (k % PER + 0.5)).toFixed(1)}" cy="${(base - S * (Math.floor(k / PER) + 0.5)).toFixed(1)}" r="${(S * 0.4).toFixed(1)}" fill="${INK}"/>`).join('')
    + T.text(X + i * CW + 2, base + 44, c.name, 32) ).join('');
  const head = T.text(P - 4, wide ? 190 : 124, nf(dates.length), wide ? 170 : 120, { bold: true })
    + (wide ? T.text(P, 246, 'releases shipped', 40) + (every ? T.text(P, 296, `about one every ${every === 1 ? 'day' : `${every} days`}`, 40) : '')
      : T.text(P, 178, 'releases shipped', 36) + (every ? T.text(P, 222, `about one every ${every === 1 ? 'day' : `${every} days`}`, 36) : ''));
  return T.svg(W, Math.max(H, wide ? 340 : 0), `<rect width="${W}" height="${Math.max(H, wide ? 340 : 0)}" rx="28" fill="${HUE.angaros}"/>${head}${dots}`, {
    label: `${dates.length} releases shipped${every ? `, about one every ${every} days` : ''}. ${cols.map(c => `${c.name} ${c.n}`).join(', ')}.`,
    css: '.r{animation:d 6s cubic-bezier(.3,0,.2,1) infinite}@keyframes d{0%,14%,100%{transform:translateY(0)}7%{transform:translateY(-18px)}}@media (prefers-reduced-motion:reduce){.r{animation:none}}',
  });
}

const fit = (s, size, max) => { let q = size; while (measure(s, q, true) > max && q > 24) q -= 1; return q; };

/** How a product is put together: stations, and dots travelling between them. */
export function diagram(s, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), N = s.nodes.length, hue = HUE[s.id] ?? BONE;
  const flow = (x1, y1, x2, y2) => Array.from({ length: 5 }, (_, i) => `<circle r="8" fill="${INK}"><animateMotion dur="2.5s" begin="-${(i * 0.5).toFixed(1)}s" repeatCount="indefinite" path="${s.both && i % 2 ? `M${x2} ${y2}L${x1} ${y1}` : `M${x1} ${y1}L${x2} ${y2}`}"/></circle>`).join('');
  let b = '', H;
  const box = (x, y, w, h, n) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${INK}"/>${T.text(x + 26, y + 62, n.title, fit(n.title, 40, w - 48), { bold: true, fill: hue })}${n.lines.map((l, i) => T.text(x + 26, y + 108 + i * 40, l, N > 3 && wide ? 27 : 31, { fill: BONE })).join('')}`;
  const title = wrap(s.title, wide ? 60 : 54, W - P * 2, 2, true);
  const top = (wide ? 100 : 92) + (title.length - 1) * 58; title.forEach((l, i) => { b += T.text(P - 2, (wide ? 100 : 92) + i * 58, l, wide ? 60 : 54, { bold: true }); });
  if (wide) {
    const gap = N === 2 ? 420 : N === 3 ? 190 : 130, w = (W - P * 2 - gap * (N - 1)) / N, y = top + 50, h = 186;
    s.nodes.forEach((n, i) => {
      const x = P + i * (w + gap); b += box(x, y, w, h, n);
      if (i < N - 1) { b += flow(x + w + 14, y + h / 2, x + w + gap - 14, y + h / 2); wrap(s.links[i], 27, gap - 20, 2).forEach((l, k, a) => { b += T.text(x + w + gap / 2, y + h / 2 - 28 - (a.length - 1 - k) * 30, l, 27, { anchor: 'middle' }); }); }
    });
    H = y + h + 100; b += T.text(P, H - 40, s.note, 32);
  } else {
    let y = top + 40; const h = 180, gap = 110;
    s.nodes.forEach((n, i) => { b += box(P, y, W - P * 2, h, n); if (i < N - 1) b += flow(P + 60, y + h + 14, P + 60, y + h + gap - 14) + T.text(P + 96, y + h + gap / 2 + 11, s.links[i], 32); y += h + gap; });
    const l = wrap(s.note, 34, W - P * 2, 3); y -= gap - 60; l.forEach((t, i) => { b += T.text(P, y + i * 44, t, 34); }); H = y + l.length * 44 + 4;
  }
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${hue}"/>${b}`, { label: s.alt });
}

/** Radar: three signals, and dots that light up as the sweep passes. */
export function radarCard(d, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), r = d.radar ?? {};
  const rows = [
    r.trending?.[0] && ['Trending today', r.trending[0].repo, r.trending[0].today ? `+${nf(r.trending[0].today)} stars` : `${nf(r.trending[0].stars)} stars`],
    r.best?.[0] && ['Breakout this month', r.best[0].repo, `${nf(r.best[0].stars)} stars`],
    r.hot?.[0] && [`Rising in ${r.hot[0].topic}`, r.hot[0].repo, `${nf(r.hot[0].stars)} stars`],
  ].filter(Boolean);
  const cx = wide ? 220 : W - 170, cy = wide ? 210 : 160, H = wide ? 430 : 300 + rows.length * 138; let dots = '';
  for (let ring = 1; ring <= 6; ring++) for (let i = 0; i < ring * 6; i++) { const a = i / (ring * 6) * 360, q = ring * (wide ? 26 : 20); dots += `<circle class="b" style="animation-delay:${(a / 360 * 4 - 4).toFixed(2)}s" cx="${(cx + q * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(cy + q * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="${wide ? 8 : 6.5}"/>`; }
  const X = wide ? 480 : P;
  const list = rows.map(([a, b, c], i) => {
    const y = wide ? 88 + i * 122 : 350 + i * 138;
    return T.text(X, y, a, 30) + T.text(X, y + 48, b, fit(b, 46, wide ? 800 : W - P * 2), { bold: true }) + (wide ? T.text(W - P, y + 46, c, 34, { anchor: 'end' }) : T.text(W - P, y, c, 30, { anchor: 'end' }));
  }).join('');
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${HUE.flow}"/><g fill="${INK}">${dots}</g>${wide ? '' : T.text(P - 2, 120, 'Radar', 84, { bold: true })}${list}`, {
    label: `Radar. ${rows.map(x => x.join(', ')).join('. ')}`,
    css: '.b{animation:b 4s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes b{0%{transform:scale(1.5)}45%,95%{transform:scale(.45)}100%{transform:scale(1.5)}}@media (prefers-reduced-motion:reduce){.b{animation:none}}',
  });
}
