#!/usr/bin/env node
/**
 * Kashi (کاشی, "tile"): a year of GitHub contributions laid as an Isfahan
 * star-and-cross wall. One eight-pointed star per day, glazed by how much
 * you did. Zero dependencies, one file.
 *
 *   GITHUB_TOKEN=… node kashi.mjs <user> [outDir]
 *
 * writes kashi-wide.svg (53 weeks in one course) and kashi-tall.svg (two
 * half-year courses, for phones).
 */
export const GLAZE = {
  ground: '#10295C', deep: '#0B1E47', niche: '#18366F', line: '#3C61A8',
  cream: '#F6F1E4', muted: '#C3D0EA', dim: '#9DB1DA',
  turquoise: '#35C2B4', teal: '#1E8E9A', saffron: '#E9B04A', brick: '#D0694F', sky: '#6D95EA',
};
// Unglazed, then four firings. Saffron is reserved for the best days.
export const LEVELS = ['#1B3A78', '#1D6D92', '#23989F', '#4FD0C0', '#F0B64C'];

const xml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nf = n => Intl.NumberFormat('en-US').format(n ?? 0);
const SANS = "system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The khatam: two squares turned 45° on each other. Tips touch the neighbours. */
export function khatam(cx, cy, R) {
  const inner = R * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
  let d = '';
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? inner : R, a = i * Math.PI / 8;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`;
  }
  return `${d}Z`;
}

/** Days in order, with levels, streaks and totals worked out once. */
export function readCalendar(cal) {
  const days = (cal?.weeks ?? []).flatMap(w => w.contributionDays).filter(d => d?.date)
    .sort((a, b) => a.date.localeCompare(b.date));
  const n = d => d.contributionCount ?? 0;
  // Quartiles of the active days, so one record day cannot flatten the year.
  const active = days.map(n).filter(Boolean).sort((a, b) => a - b);
  const q = p => active[Math.min(active.length - 1, Math.floor(active.length * p))] ?? 1;
  const cuts = [q(0.3), q(0.6), q(0.88)];
  const level = d => cal.levelsOnly ? (d.level ?? 0)
    : !n(d) ? 0 : n(d) <= cuts[0] ? 1 : n(d) <= cuts[1] ? 2 : n(d) <= cuts[2] ? 3 : 4;
  const on = d => level(d) > 0;
  let longest = 0, run = 0;
  for (const d of days) { run = on(d) ? run + 1 : 0; longest = Math.max(longest, run); }
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (on(days[i])) streak++; else if (i < days.length - 1) break;  // today may not have started
  }
  return { days, level, on, longest, streak, activeDays: days.filter(on).length,
    total: cal?.totalContributions ?? days.reduce((s, d) => s + n(d), 0) };
}

export function wall(cal, { name = '', mode = 'w', heading = 'One tile a day', title } = {}) {
  const wide = mode === 'w', W = wide ? 1600 : 780, PAD = wide ? 64 : 40, IW = W - PAD * 2, G = GLAZE;
  const y = readCalendar(cal);
  if (!y.days.length) throw new Error('no contribution days to draw');
  const at = d => Date.parse(`${d}T00:00:00Z`);
  const first = at(y.days[0].date), anchor = first - new Date(first).getUTCDay() * 864e5;
  const col = d => Math.floor((at(d.date) - anchor) / 6048e5), row = d => new Date(at(d.date)).getUTCDay();
  const nCols = col(y.days.at(-1)) + 1;
  // Phones get two courses of half a year, so a star stays big enough to see.
  const per = wide ? nCols : Math.ceil(nCols / 2), S = IW / per, R = S / 2;
  const TOP = wide ? 190 : 232, COURSE = 7 * S + (wide ? 0 : 64);
  const pos = d => { const c = col(d), k = Math.floor(c / per); return [PAD + (c % per) * S + R, TOP + k * COURSE + row(d) * S + R, c]; };

  const DUR = 2.6;
  let stars = '', months = '', last = -1;
  for (const d of y.days) {
    const [cx, cy, c] = pos(d), lv = y.level(d);
    // Laid week by week; without SMIL the finished wall is what shows.
    const k = (0.04 + (c / nCols) * 0.8).toFixed(3), k2 = Math.min(0.999, +k + 0.12).toFixed(3);
    stars += `<path d="${khatam(cx, cy, R)}" fill="${LEVELS[lv]}">${lv ? `<animate attributeName="fill" values="${LEVELS[0]};${LEVELS[0]};${G.cream};${LEVELS[lv]};${LEVELS[lv]}" keyTimes="0;${k};${((+k + +k2) / 2).toFixed(3)};${k2};1" dur="${DUR}s" fill="freeze"/>` : ''}<title>${d.date}${cal.levelsOnly ? '' : `: ${d.contributionCount}`}</title></path>`;
    const mo = new Date(at(d.date)).getUTCMonth();
    if (row(d) === 0 && mo !== last) {
      // Skip a label that would collide with the next one or run off the end.
      const next = c + 1 < nCols && new Date(anchor + (c + 2) * 6048e5).getUTCMonth() !== mo && last === -1;
      if (!next && (c % per) < per - 1) months += `<text x="${(cx - R).toFixed(1)}" y="${(cy - R - 16).toFixed(1)}" font-family="${SANS}" font-size="${wide ? 23 : 24}" font-weight="600" fill="${G.dim}">${MONTHS[mo]}</text>`;
      last = mo;
    }
  }
  const courses = wide ? 1 : 2, bottom = TOP + (courses - 1) * COURSE + 7 * S;
  const H = Math.round(bottom + (wide ? 74 : 124));
  const T = wide ? 58 : 54;
  const legend = LEVELS.map((c, i) => `<path d="${khatam(PAD + 78 + i * 32, bottom + 41, 14)}" fill="${c}"/>`).join('');
  const facts = [`${y.activeDays} active days`, y.streak > 1 ? `${y.streak}-day streak now` : null, `longest streak ${y.longest} days`].filter(Boolean).join('  ·  ');
  const label = y.total ? `${name ? `${name}: ` : ''}${nf(y.total)} contributions in the last year, one tile a day` : 'A year of contributions, one tile a day';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${xml(label)}">
<title>${xml(label)}</title>
<rect width="${W}" height="${H}" rx="14" fill="${G.ground}"/>
<rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="7" fill="none" stroke="${G.line}" stroke-width="2"/>
${title ? title(PAD, wide ? 96 : 100, heading, T, G.cream) : `<text x="${PAD}" y="${wide ? 96 : 100}" font-family="${SANS}" font-size="${T}" font-weight="750" letter-spacing="-1" fill="${G.cream}">${xml(heading)}</text>`}
<text x="${wide ? W - PAD : PAD}" y="${wide ? 92 : 152}" ${wide ? 'text-anchor="end"' : ''} font-family="${SANS}" font-size="${wide ? 30 : 31}" font-weight="600" fill="${G.muted}">${y.total ? `${nf(y.total)} contributions in the last year` : 'the last year'}</text>
<rect x="${PAD}" y="${TOP}" width="${IW}" height="${(7 * S).toFixed(1)}" fill="${G.deep}"/>${wide ? '' : `<rect x="${PAD}" y="${TOP + COURSE}" width="${IW}" height="${(7 * S).toFixed(1)}" fill="${G.deep}"/>`}
<g stroke="${G.ground}" stroke-width="1.2">${stars}</g>${months}
<text x="${PAD}" y="${bottom + 50}" font-family="${SANS}" font-size="${wide ? 24 : 26}" fill="${G.dim}">less</text>${legend}
<text x="${PAD + 232}" y="${bottom + 50}" font-family="${SANS}" font-size="${wide ? 24 : 26}" fill="${G.dim}">more</text>
<text x="${wide ? W - PAD : PAD}" y="${bottom + (wide ? 50 : 94)}" ${wide ? 'text-anchor="end"' : ''} font-family="${SANS}" font-size="${wide ? 26 : 23.5}" font-weight="600" fill="${G.muted}">${facts}</text>
</svg>`;
}

async function fetchCalendar(user, token) {
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'kashi' },
    body: JSON.stringify({ variables: { l: user }, query: `query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{
      totalContributions weeks{contributionDays{date contributionCount}}}}}}` }),
  });
  const j = await r.json().catch(() => ({}));
  const cal = j?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) throw new Error(`GitHub did not return a calendar for "${user}": ${j?.errors?.[0]?.message ?? j?.message ?? `HTTP ${r.status}`}`);
  return cal;
}

const { argv, env } = process;
if (argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(argv[1]).href) {
  const { mkdir, writeFile } = await import('node:fs/promises');
  const user = argv[2] || env.KASHI_USER, out = argv[3] || env.KASHI_OUT || 'kashi';
  if (!user || !env.GITHUB_TOKEN) { console.error('usage: GITHUB_TOKEN=… node kashi.mjs <user> [outDir]'); process.exit(1); }
  const cal = await fetchCalendar(user, env.GITHUB_TOKEN);
  await mkdir(out, { recursive: true });
  await writeFile(`${out}/kashi-wide.svg`, wall(cal, { name: user, mode: 'w' }));
  await writeFile(`${out}/kashi-tall.svg`, wall(cal, { name: user, mode: 'm' }));
  console.log(`laid ${cal.totalContributions} contributions into ${out}/`);
}
