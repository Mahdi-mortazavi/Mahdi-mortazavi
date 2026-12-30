// Generated profile cards. Split out of generate.mjs so the rendering can be
// exercised with fixtures without hitting the GitHub API.
import { C, G, esc, FONT, MONO, display, displayW, nameFa, defs, glass, nf, panel, title, khatam } from './lib-theme.mjs';
import { art, GLYPH } from './lib-art.mjs';
import { girih, band } from './lib-girih.mjs';

/* ────────────────────────────── SVG cards ──────────────────────────────
   Mobile first. GitHub renders a README in a ~355px column on a phone and
   ~830px on a desktop, and these cards are always width:100%. A 1280-wide
   card therefore shrinks to 0.28x on a phone, which turned every 13-16px
   label into 4px of unreadable mush. Everything below is drawn on a 700-wide
   canvas with a minimum type size of 21, so the smallest label still lands
   near 11px on a phone and stays comfortable on a desktop.
   ───────────────────────────────────────────────────────────────────────── */
// A single canvas has to survive two very different frames: GitHub renders a
// README in a ~355px column on a phone and ~830px on a desktop, and the cards
// are always width:100%. A 700-wide canvas made the type readable on a phone
// but blew the cards up to 1.2x on a desktop, where the hero alone ran over
// 560px tall. 900 splits the difference: 0.39x on a phone, 0.92x on a desktop.
// The floor is the smallest size that still reads at 0.39x — 30 lands near 12px.
// Two canvases, because one cannot serve both frames. GitHub renders a README
// in a ~355px column on a phone and ~830px on a desktop.
//   'm'  900 wide — 0.39x on a phone. Portrait-ish, stats stacked 2x2.
//   'w' 1600 wide — 0.52x on a desktop. A banner: short, wide, one row of
//       stats, legends in three columns. A phone would render its 26px floor
//       at 9px, which is why it is desktop-only and served behind a media
//       query with the 900 card as the fallback.
const GEO = {
  m: { W: 780,  PAD: 40, T: { micro: 27, small: 30, label: 31, body: 32, kicker: 31, name: 68,  huge: 86  } },
  w: { W: 1600, PAD: 64, T: { micro: 26, small: 30, label: 32, body: 34, kicker: 30, name: 104, huge: 104 } },
};
const geo = (mode = 'm') => {
  const g = GEO[mode] ?? GEO.m;
  return { ...g, IW: g.W - g.PAD * 2, wide: mode === 'w' };
};
// Module-level defaults keep the helpers below readable; every card shadows
// them with its own geometry.
const { W, PAD, IW, T } = geo('m');

// Rough advance width, good enough to keep text inside the canvas.
const textW = (s, size, ls = 0) => String(s).length * size * 0.58 + String(s).length * ls;

// Greedy word wrap to a pixel width; returns at most `maxLines` lines.
function wrap(text, size, max, maxLines = 2) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (textW(next, size) > max && cur) { lines.push(cur); cur = w; } else cur = next;
    if (lines.length === maxLines) break;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.length ? lines : [''];
}

// Takes its width from the caller, never from the module-level default.
const card = (h, m, cw = W) => panel(cw, h);

const compact = n => n >= 10000 ? `${(n / 1000).toFixed(0)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : nf(n);

export function hero(d, t, mode = 'm') {
  const { W, PAD, wide } = geo(mode);
  const P = d.cfg;
  // Numbers as one quiet line of evidence, not a row of tiles.
  const proof = [
    `${nf(d.stars)} stars`,
    d.downloads ? `${compact(d.downloads)} downloads` : null,
    d.releases ? `${nf(d.releases)} releases` : null,
  ].filter(Boolean).join('  ·  ');
  const H = wide ? 620 : 980, FS = wide ? 128 : 112;
  // The panel is finished on the right and still being drawn on the left.
  const tile = wide
    ? girih({ x: 700, y: 13, w: 887, h: H - 26, d: 148.5, raw: 960, drawn: 1130, sun: [1442.5, 310], id: 'hg' })
    : girih({ x: 13, y: 13, w: W - 26, h: 372, d: 124, raw: 130, drawn: 250, sun: [509, 199], id: 'hg' });
  const y0 = wide ? 148 : 492;
  const lines = wrap(P.tagline, wide ? 34 : 34, wide ? 770 : 760, 3);
  const y1 = y0 + (wide ? 256 : 250);
  const [first, ...rest] = P.name.split(' ');
  const s = `
  ${display(PAD - 6, y0, first, FS, C.txt)}
  ${display(PAD - 6, y0 + FS * 0.92, rest.join(' '), FS, C.txt)}
  ${nameFa(PAD, y0 + FS * 0.92 + (wide ? 74 : 70), wide ? 58 : 54, G.turquoise)}
  ${lines.map((ln, i) => `<text x="${PAD}" y="${y1 + i * (wide ? 50 : 48)}" font-family="${FONT}" font-size="${wide ? 34 : 35}" font-weight="600" fill="${C.txt}">${esc(ln)}</text>`).join('')}
  <text x="${PAD}" y="${H - (wide ? 98 : 108)}" font-family="${FONT}" font-size="${wide ? 28 : 30}" font-weight="600" fill="${C.muted}">${esc(proof)}</text>
  ${P.status.open ? `<path d="${khatam(PAD + 12, H - 58, 12)}" fill="${G.saffron}"/>` : ''}
  <text x="${PAD + (P.status.open ? 38 : 0)}" y="${H - 48}" font-family="${FONT}" font-size="${wide ? 28 : 30}" font-weight="700" fill="${G.saffron}">${esc(P.status.open ? P.status.short : P.zone)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
  aria-label="${esc(P.name)} — ${esc(P.tagline)}">
  <title>${esc(P.name)} · ${esc(P.nameFa)} — ${esc(P.tagline)}</title>
  ${defs()}
  <rect width="${W}" height="${H}" rx="14" fill="${G.ground}"/>
  ${tile}
  ${wide ? `<linearGradient id="fade"><stop offset="0" stop-color="${G.ground}"/><stop offset="1" stop-color="${G.ground}" stop-opacity="0"/></linearGradient><rect x="690" y="13" width="240" height="${H - 26}" fill="url(#fade)"/>` : ''}
  <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="7" fill="none" stroke="${C.txt}" stroke-width="2.5"/>
  ${s}
</svg>`;
}

/**
 * Project card. A short banner on desktop (art · copy · numbers), a portrait
 * card on a phone (art and numbers on top, copy underneath).
 */
export function project(p, r, release, t, mode = 'm', dl = 0) {
  const { W, PAD, IW, T, wide } = geo(mode);
  const m = t.mood;
  const stars = r?.stargazers_count ?? 0, lang = r?.language ?? '';
  // A star count is proof only once it is one. Young projects lead with their
  // version and language instead of a lonely zero.
  // Downloads say more than the language, which the kicker already implies.
  const facts = [release, dl >= 100 ? `${compact(dl)} downloads` : lang].filter(Boolean);
  const stat = (x, y, anchor) => stars >= 5 ? `
    <text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${FONT}" font-size="${wide ? 58 : 60}" font-weight="800" letter-spacing="-1.5" fill="${C.txt}"><tspan fill="${G.saffron}" font-size="${wide ? 40 : 42}">★ </tspan>${nf(stars)}</text>
    ${facts.map((f, i) => `<text x="${x}" y="${y + 50 + i * 42}" text-anchor="${anchor}" font-family="${i === 0 && release ? MONO : FONT}" font-size="26" font-weight="600" fill="${i ? C.dim : C.muted}">${esc(f)}</text>`).join('')}` : `
    <text x="${x}" y="${y + 6}" text-anchor="${anchor}" font-family="${FONT}" font-size="40" font-weight="800" letter-spacing="-.6" fill="${C.txt}">${esc(lang || 'Open source')}</text>
    <text x="${x}" y="${y + 52}" text-anchor="${anchor}" font-family="${MONO}" font-size="24" font-weight="700" letter-spacing="2" fill="${m.b}">${esc(release ?? 'NEW')}</text>`;
  const arrow = (x, y) => `<g transform="translate(${x} ${y})" stroke="${C.muted}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M0 22 L22 0 M4 0 H22 V18"/></g>`;

  let body, H;
  if (wide) {
    const lines = wrap(p.tagline, 30, 800, 3);
    H = 320;
    const x0 = PAD + 330 + 46, base = lines.length === 3 ? 0 : 20;
    body = `${glass(PAD, 44, 330, 232, 28)}
      <g transform="translate(${PAD + 15} 60)">${art(p.art)}</g>
      ${display(x0 - 3, 134 + base, p.name, 74, C.txt)}
      ${lines.map((ln, i) => `<text x="${x0}" y="${192 + base + i * 41}" font-family="${FONT}" font-size="30" font-weight="500" fill="${C.muted}">${esc(ln)}</text>`).join('')}
      ${arrow(W - PAD - 24, 52)}
      ${stat(W - PAD, 168, 'end')}`;
  } else {
    const lines = wrap(p.tagline, 32, IW, 4);
    body = `${glass(PAD, 44, IW, 240, 30)}
      <g transform="translate(${PAD + 34} 64)">${art(p.art)}</g>
      ${arrow(W - PAD - 54, 70)}
      ${stat(W - PAD - 34, 168, 'end')}
      ${display(PAD - 3, 370, p.name, 74, C.txt)}
      ${lines.map((ln, i) => `<text x="${PAD}" y="${430 + i * 44}" font-family="${FONT}" font-size="32" font-weight="500" fill="${C.muted}">${esc(ln)}</text>`).join('')}`;
    H = 430 + (lines.length - 1) * 44 + 48;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
  aria-label="${esc(p.name)} — ${esc(p.tagline)}">
  <title>${esc(p.name)} — ${esc(p.tagline)}</title>
  ${defs(m)}${card(H, m, W)}
  ${body}
</svg>`;
}

/** Career timeline. The line draws itself; the current node keeps pulsing. */
export function journey(d, t, mode = 'm') {
  const { W, PAD, IW, T, wide } = geo(mode);
  const m = t.mood;
  // {stars:repo} is that repository's own live star count.
  const fill = s => String(s).replace(/\{stars:([\w.-]+)\}/g, (_, name) =>
    nf(d.featured.find(f => f.r.name.toLowerCase() === name.toLowerCase())?.r.stargazers_count ?? 0));
  const J = d.cfg.journey, N = J.length;
  const node = (x, y, last) => `<circle cx="${x}" cy="${y}" r="10" fill="${last ? C.green : C.bg}" stroke="${last ? C.green : m.b}" stroke-width="3.2"/>
    ${last ? `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${C.green}">
      <animate attributeName="r" values="10;26;10" dur="2.4s" repeatCount="indefinite"/>
      <animate attributeName="stroke-opacity" values=".8;0;.8" dur="2.4s" repeatCount="indefinite"/></circle>` : ''}`;
  let s = `${title(PAD, 74, 'The road so far')}`;
  let H;
  if (wide) {
    const LY = 150, CW = IW / N;
    s += `<path d="M${PAD + 10} ${LY} H${W - PAD}" stroke="${m.b}" stroke-opacity=".55" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${IW}" stroke-dashoffset="${IW}">
      <animate attributeName="stroke-dashoffset" values="${IW};0" keyTimes="0;1" dur="2.4s" fill="freeze" calcMode="spline" keySplines=".3 0 .2 1"/></path>`;
    J.forEach((e, i) => {
      const x = PAD + 10 + i * CW;
      s += node(x, LY, i === N - 1);
      s += `<text x="${x - 10}" y="${LY - 30}" font-family="${MONO}" font-size="26" font-weight="700" fill="${i === N - 1 ? C.green : C.muted}">${esc(e.when)}</text>
        <text x="${x - 10}" y="${LY + 62}" font-family="${FONT}" font-size="36" font-weight="800" letter-spacing="-.6" fill="${C.txt}">${esc(e.title)}</text>
        <text x="${x - 10}" y="${LY + 102}" font-family="${FONT}" font-size="26" font-weight="650" fill="${m.b}">${esc(fill(e.role))}</text>
        ${wrap(e.text, 24, CW - 30, 4).map((ln, k) => `<text x="${x - 10}" y="${LY + 142 + k * 33}" font-family="${FONT}" font-size="24" font-weight="500" fill="${C.dim}">${esc(ln)}</text>`).join('')}`;
    });
    H = LY + 142 + 3 * 33 + 40;
  } else {
    const LX = PAD + 12, Y0 = 130, STEP = 208;
    const LEN = (N - 1) * STEP;
    s += `<path d="M${LX} ${Y0} V${Y0 + LEN}" stroke="${m.b}" stroke-opacity=".55" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${LEN}" stroke-dashoffset="${LEN}">
      <animate attributeName="stroke-dashoffset" values="${LEN};0" keyTimes="0;1" dur="2.4s" fill="freeze" calcMode="spline" keySplines=".3 0 .2 1"/></path>`;
    J.forEach((e, i) => {
      const y = Y0 + i * STEP, x = LX + 44;
      s += node(LX, y, i === N - 1);
      s += `<text x="${x}" y="${y + 9}" font-family="${MONO}" font-size="27" font-weight="700" fill="${i === N - 1 ? C.green : C.muted}">${esc(e.when)}</text>
        <text x="${x}" y="${y + 58}" font-family="${FONT}" font-size="40" font-weight="800" letter-spacing="-.6" fill="${C.txt}">${esc(e.title)}<tspan dx="16" font-size="28" font-weight="650" letter-spacing="0" fill="${m.b}">${esc(fill(e.role))}</tspan></text>
        ${wrap(e.text, 28, IW - 60, 2).map((ln, k) => `<text x="${x}" y="${y + 100 + k * 38}" font-family="${FONT}" font-size="28" font-weight="500" fill="${C.dim}">${esc(ln)}</text>`).join('')}`;
    });
    H = Y0 + LEN + 100 + 38 + 44;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
  aria-label="Career timeline of ${esc(d.cfg.name)}">
  <title>${esc(J.map(e => `${e.when}: ${e.title} — ${fill(e.role)}`).join(' · '))}</title>
  ${defs(m)}${card(H, m, W)}${s}
</svg>`;
}

/** Contact button. Drawn at 2x and shown at height 44 in the README. */
export function button(label, glyph, t, primary = false) {
  const H = 92, size = 31, ink = primary ? G.deep : C.txt;
  const W = Math.round(textW(label, size) * 0.98 + 112);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
  <title>${esc(label)}</title>
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="14" fill="${primary ? G.saffron : G.ground}" stroke="${primary ? G.saffron : G.line}" stroke-width="2"/>
  <g transform="translate(30 30)">${(GLYPH[glyph] ?? '').replaceAll('#FFFFFF', ink)}</g>
  <text x="76" y="${H / 2 + 11}" font-family="${FONT}" font-size="${size}" font-weight="700" fill="${ink}">${esc(label)}</text>
</svg>`;
}

export function stack(d, t, mode = 'm') {
  const { W, PAD, IW, T, wide } = geo(mode);
  const m = t.mood;
  const top = Object.entries(d.langs).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const total = top.reduce((s, [, v]) => s + v, 0) || 1;
  const COLORS = [G.turquoise, G.saffron, G.cream, G.sky, G.brick, G.teal];
  const BY = wide ? 112 : 112, BH = wide ? 46 : 41;

  let x = PAD, bar = '';
  top.forEach(([, bytes], i) => {
    const w = Math.max(5, (bytes / total) * IW);
    bar += `<rect x="${x.toFixed(1)}" y="${BY}" width="${w.toFixed(1)}" height="${BH}" fill="${COLORS[i]}"/>`;
    x += w;
  });

  // Legend on a fixed 3-column grid: free-flowing labels overlap once the
  // card is scaled down to a phone.
  const LCOLS = wide ? 3 : 2;
  const COLW = IW / LCOLS;
  const legend = top.map(([name, bytes], i) => {
    const col = i % LCOLS, row = (i / LCOLS) | 0;
    const lx = PAD + col * COLW, ly = BY + (wide ? 96 : 100) + row * 54;
    const pct = ((bytes / total) * 100).toFixed(1);
    return `<circle cx="${lx + 9}" cy="${ly - 9}" r="8.5" fill="${COLORS[i]}"/>
      <text x="${lx + 28}" y="${ly}" font-family="${FONT}" font-size="${T.small}" font-weight="600" fill="${C.muted}">${esc(name)} ${pct}%</text>`;
  }).join('');

  // Frameworks the languages alone do not reveal, drawn as chips inside the
  // same card rather than as a row of third-party badges beneath it.
  const TOOLS = ['.NET', 'Flutter', 'Tauri', 'React', 'Cloudflare Workers', 'Astro', 'Riverpod', 'Figma'];
  const chipY = BY + (wide ? 96 : 100) + Math.ceil(top.length / LCOLS) * 54 + (wide ? 8 : 18);
  let cx = PAD, cy = chipY, chips = '';
  for (const name of TOOLS) {
    const w = Math.round(textW(name, T.micro) + 40);
    if (cx + w > PAD + IW) { cx = PAD; cy += 52; }
    chips += `<rect x="${cx}" y="${cy}" width="${w}" height="40" rx="14" fill="url(#glass)" stroke="${C.stroke}"/>
      <text x="${cx + w / 2}" y="${cy + 27}" text-anchor="middle" font-family="${FONT}" font-size="${T.micro}" font-weight="600" fill="${C.muted}">${esc(name)}</text>`;
    cx += w + 12;
  }
  const H = cy + 40 + 26;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
  aria-label="Language distribution across Mahdi Mortazavi's public repositories">
  <title>Real language distribution across all public repositories</title>
  ${defs(m)}${card(H, m, W)}
  ${title(PAD, 74, 'What I build with')}
  <clipPath id="barclip"><rect x="${PAD}" y="${BY}" width="${IW}" height="${BH}" rx="20"/></clipPath>
  <g clip-path="url(#barclip)">${bar}</g>
  <rect x="${PAD}" y="${BY}" width="${IW}" height="${BH}" rx="20" fill="none" stroke="${C.stroke}"/>
  ${legend}${chips}
</svg>`;
}

/**
 * Growth card — cumulative stars over time, drawn from real starred_at
 * timestamps. Animates its own line on load.
 */
export function growth(d, t, mode = 'm') {
  const { W, PAD, IW, T, wide } = geo(mode);
  const m = t.mood;
  const H = wide ? 372 : 398, PT = wide ? 212 : 226, PB = 70;
  const ch = H - PT - PB;
  const ev = d.starEvents ?? [];
  const hist = d.history ?? [];
  const series = ev.length >= 2 ? null : hist.map(h => ({ t: new Date(h.d).getTime(), v: h.stars }));

  const head = (sub, raw) => `
  ${title(PAD, 74, 'Stars')}
  ${display(PAD, 166, nf(d.stars), T.huge, C.txt)}<text x="${PAD + displayW(nf(d.stars), T.huge) + 18}" y="166" font-family="${FONT}" font-size="${T.body}" font-weight="600" fill="${C.muted}">across my open-source projects</text>
  ${(raw ? wrap(raw, T.micro, IW, 2) : [sub]).map((ln, i) =>
    `<text x="${PAD}" y="${203 + i * 35}" font-family="${FONT}" font-size="${T.micro}" font-weight="500" fill="${C.dim}">${ln}</text>`).join('')}`;

  if (ev.length < 2 && (series?.length ?? 0) < 2) {
    const by = 296;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
  aria-label="Mahdi Mortazavi has ${d.stars} GitHub stars; the growth curve starts tracking today">
  <title>${d.stars} stars across all repositories — growth tracking starts today</title>
  ${defs(m)}${card(H, m, W)}
  ${head(null, `across ${d.repos.length} public repositories · the curve fills in from today`)}
  <line x1="${PAD}" y1="${by}" x2="${PAD + IW}" y2="${by}" stroke="${m.a}" stroke-opacity=".35" stroke-width="3.2" stroke-dasharray="8 10" stroke-linecap="round"/>
  <circle cx="${PAD + IW}" cy="${by}" r="8" fill="#FFFFFF"/>
  <circle cx="${PAD + IW}" cy="${by}" r="8" fill="none" stroke="#FFFFFF" stroke-opacity=".7">
    <animate attributeName="r" values="8;22;8" dur="2.6s" repeatCount="indefinite"/>
    <animate attributeName="stroke-opacity" values=".7;0;.7" dur="2.6s" repeatCount="indefinite"/>
  </circle>
  <text x="${PAD}" y="${by + 51}" font-family="${FONT}" font-size="${T.micro}" fill="${C.dim}">today</text>
  <text x="${PAD + IW}" y="${by + 51}" text-anchor="end" font-family="${FONT}" font-size="${T.micro}" fill="${C.dim}">next snapshot in 6h</text>
</svg>`;
  }

  const now = Date.now();
  const first = series ? series[0].t : new Date(ev[0]).getTime();
  const span = Math.max(now - first, 86400000);
  const N = 72, pts = [];
  for (let i = 0; i <= N; i++) {
    const at = first + (span * i) / N;
    let c;
    if (series) { c = series[0].v; for (const p of series) if (p.t <= at) c = p.v; }
    else { c = 0; while (c < ev.length && new Date(ev[c]).getTime() <= at) c++; }
    pts.push({ x: PAD + (IW * i) / N, y: c });
  }
  const max = Math.max(...pts.map(p => p.y), 1);
  const min = Math.min(...pts.map(p => p.y));
  // A zero baseline flattens a 294->301 series into a straight line. Track the
  // data range instead, and label the baseline so the axis is not misleading.
  const lo = max === min ? Math.max(0, min - 1) : min - (max - min) * 0.25;
  const Y = v => PT + ch - ((v - lo) / (max - lo || 1)) * ch;
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const area = `${line}L${(PAD + IW).toFixed(1)},${PT + ch}L${PAD},${PT + ch}Z`;

  const cut = now - 30 * 86400000;
  const last30 = ev.length
    ? ev.filter(e => new Date(e).getTime() >= cut).length
    : (() => { const w = (hist ?? []).filter(h => new Date(h.d).getTime() >= cut);
               return w.length > 1 ? d.stars - w[0].stars : 0; })();

  // Short spans need day precision; long ones read better as month + year.
  const fmt = span < 75 * 86400000
    ? ts => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date(ts))
    : ts => new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit' }).format(new Date(ts));
  const ticks = [0, .5, 1].map(f => {
    const x = PAD + IW * f;
    return `<text x="${x.toFixed(1)}" y="${H - 17}" text-anchor="${f === 0 ? 'start' : f === 1 ? 'end' : 'middle'}"
      font-family="${FONT}" font-size="${T.micro}" fill="${C.dim}">${fmt(first + span * f)}</text>`;
  }).join('');
  const grid = [0, .5, 1].map(f =>
    `<line x1="${PAD}" y1="${Y(lo + (max - lo) * f).toFixed(1)}" x2="${PAD + IW}" y2="${Y(lo + (max - lo) * f).toFixed(1)}" stroke="#FFFFFF" stroke-opacity=".07"/>`).join('');
  // Baseline value, so a non-zero axis is stated rather than implied.
  const axis = `<text x="${PAD}" y="${(PT + ch + 25).toFixed(1)}" font-family="${FONT}" font-size="${T.micro}" fill="${C.dim}">from ${Math.round(lo)}</text>`;
  const end = pts[pts.length - 1];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
  aria-label="Star growth across Mahdi Mortazavi's open-source repositories">
  <title>Cumulative GitHub stars — ${max} total, ${last30} in the last 30 days</title>
  ${defs(m)}
  <linearGradient id="gfill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${m.a}" stop-opacity=".55"/>
    <stop offset="100%" stop-color="${m.a}" stop-opacity="0"/>
  </linearGradient>
  ${card(H, m, W)}
  ${head(last30 > 0 ? `<tspan fill="${G.saffron}" font-weight="700">▲ +${last30}</tspan> in the last 30 days` : 'tracking growth from here')}
  ${grid}
  <path d="${area}" fill="url(#gfill)"/>
  <path d="${line}" fill="none" stroke="${m.a}" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round"
    stroke-dasharray="4000" stroke-dashoffset="4000">
    <animate attributeName="stroke-dashoffset" values="4000;0" keyTimes="0;1" dur="2.2s" fill="freeze" calcMode="spline" keySplines="0.2 0.8 0.2 1"/>
  </path>
  <circle cx="${end.x.toFixed(1)}" cy="${Y(end.y).toFixed(1)}" r="8" fill="#FFFFFF"/>
  <circle cx="${end.x.toFixed(1)}" cy="${Y(end.y).toFixed(1)}" r="8" fill="none" stroke="#FFFFFF" stroke-opacity=".7">
    <animate attributeName="r" values="6;17;6" dur="2.6s" repeatCount="indefinite"/>
    <animate attributeName="stroke-opacity" values=".7;0;.7" dur="2.6s" repeatCount="indefinite"/>
  </circle>
  ${ticks}${axis}
</svg>`;
}

/** Footer: one course of finished tile. */
export function footer(t, mode = 'm') {
  const { W, wide } = geo(mode), H = wide ? 92 : 84, s = wide ? 64 : 60;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tile border">
  <title>Mahdi Mortazavi · مهدی مرتضوی</title>
  <rect width="${W}" height="${H}" rx="14" fill="${G.ground}"/>
  ${band(14, (H - s) / 2, W - 28, s)}
</svg>`;
}

/**
 * Signature card for project READMEs: every repository points back to the
 * profile and carries the current availability. One 900-wide canvas.
 */
export function signature(cfg, t) {
  const m = t.mood, W = 900, H = 168;
  const open = cfg.status.open;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
  aria-label="Built by ${esc(cfg.name)} — ${esc(cfg.tagline)}">
  <title>Built by ${esc(cfg.name)} · ${esc(cfg.nameFa)}</title>
  ${defs(m)}${card(H, m, W)}
  <path d="${khatam(92, 84, 52)}" fill="${G.turquoise}"/><path d="${khatam(92, 84, 24)}" fill="${G.saffron}"/><path d="${khatam(92, 84, 10)}" fill="${C.txt}"/>
  ${display(164, 92, `Built by ${cfg.name}`, 48, C.txt)}
  <circle cx="174" cy="134" r="6.5" fill="${open ? C.green : C.dim}"/>
  ${open ? `<circle cx="174" cy="134" r="6.5" fill="none" stroke="${C.green}"><animate attributeName="r" values="6.5;15;6.5" dur="2.4s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".8;0;.8" dur="2.4s" repeatCount="indefinite"/></circle>` : ''}
  <text x="192" y="142" font-family="${FONT}" font-size="25" font-weight="600" fill="${C.muted}">${esc(open ? cfg.status.short : 'CTO & product engineer')} · see my other work</text>
  <g transform="translate(${W - 84} 70)" stroke="${C.txt}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M0 28 L28 0 M6 0 H28 V22"/></g>
</svg>`;
}
