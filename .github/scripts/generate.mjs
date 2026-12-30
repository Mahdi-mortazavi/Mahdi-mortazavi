#!/usr/bin/env node
/**
 * Living profile engine.
 * Pulls live data from the GitHub API, joins it with profile.config.mjs,
 * renders the animated SVG cards and rewrites the marked sections of README.md.
 * Self-hosted on purpose: no third-party card service can break this profile.
 */
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { esc, nf, HUE } from './lib-type.mjs';
import { project, button, wall, goal, tiles, strip } from './lib-dots.mjs';
import { SCENES } from './lib-scenes.mjs';
import { render, word, PALETTE } from '../../docs/dots/dots.mjs';
import { today } from './lib-today.mjs';
import { tab, velocity, diagram, radarCard } from './lib-pages.mjs';
import { GLYPH } from './lib-icons.mjs';
import CFG from './profile.config.mjs';

const USER = CFG.user;
const OUT = 'assets/live';
const API = 'https://api.github.com';

// STARS_TOKEN (optional) is a personal token with public-repo read. It is the
// only credential GitHub accepts for cross-repo /stargazers: the built-in
// GITHUB_TOKEN gets 403 there and an anonymous retry gets 401. Without it the
// growth curve still works — it just builds from daily snapshots instead of
// backfilled star timestamps.
const TOKEN = process.env.STARS_TOKEN || process.env.GITHUB_TOKEN;
// Which credential is in play? Length only — never the value.
console.log('auth:', process.env.STARS_TOKEN ? `STARS_TOKEN (${process.env.STARS_TOKEN.length} chars)`
  : process.env.GITHUB_TOKEN ? 'GITHUB_TOKEN (STARS_TOKEN not set)' : 'anonymous (no token)');
const headers = {
  'Accept': 'application/vnd.github+json',
  'User-Agent': 'mahdi-living-profile',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function gh(path, accept) {
  const h = accept ? { ...headers, Accept: accept } : { ...headers };
  let r = await fetch(`${API}${path}`, { headers: h });
  // GITHUB_TOKEN is refused (403) on cross-repo /stargazers. An anonymous
  // retry is worth one attempt but GitHub answers 401 from Actions runners,
  // so this only succeeds when a STARS_TOKEN is absent for another reason.
  const authStatus = r.status;
  let retried = false;
  if (r.status === 403 && h.Authorization) {
    const { Authorization, ...anon } = h;
    r = await fetch(`${API}${path}`, { headers: anon });
    retried = true;
  }
  if (!r.ok) {
    // 401 = credential rejected, 403 = credential accepted but not permitted.
    console.warn(`  ! ${path} — authed:${authStatus}${retried ? ` anon:${r.status}` : ''}`);
    return null;
  }
  if (retried) console.log(`  ↩ anonymous retry succeeded: ${path}`);
  return r.json();
}

// First real sentence of a release note, as plain text.
function excerpts(body) {
  const out = [];
  for (const raw of String(body ?? '').split(/\r?\n/)) {
    let l = raw.trim();
    if (!l || /^(#|<|\||---|```|!\[|\*\*full changelog|full changelog)/i.test(l)) continue;
    l = l.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/<[^>]+>/g, '').replace(/[*_`>#]/g, '').replace(/^[-•\s]+/, '').replace(/\s+/g, ' ').trim();
    if (l.length < 12) continue;
    out.push(esc(l.length > 170 ? `${l.slice(0, 167).replace(/\s\S*$/, '')}…` : l));
    if (out.length === 8) break;
  }
  return out;
}

const ago = iso => {
  const d = Math.floor((Date.now() - new Date(iso)) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 30) return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
};

/**
 * A year of real contribution counts, via GraphQL. Returns null on any
 * failure so the caller can fall back to a designed empty card rather than
 * writing a broken one.
 */
async function contributions() {
  // Best source: exact per-day counts via GraphQL.
  if (TOKEN) {
    const query = `query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{
      totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
    try {
      const r = await fetch(`${API}/graphql`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': USER },
        body: JSON.stringify({ query, variables: { l: USER } }),
      });
      const j = r.ok ? await r.json() : null;
      const cal = j?.data?.user?.contributionsCollection?.contributionCalendar;
      if (cal?.weeks?.length) {
        console.log(`  contributions: ${cal.totalContributions} (graphql)`);
        return cal;
      }
      console.warn(`  ! contributions graphql — ${r.ok ? (j?.errors?.[0]?.message ?? 'empty') : 'HTTP ' + r.status}`);
    } catch (e) { console.warn('  ! contributions graphql —', e.message); }
  }

  // Fallback: the public contributions fragment. No token, no scopes. It gives
  // shade levels rather than counts, which is all the heatmap needs to draw.
  try {
    const r = await fetch(`https://github.com/users/${USER}/contributions`, {
      headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html' },
    });
    if (!r.ok) { console.warn(`  ! contributions html — HTTP ${r.status}`); return null; }
    const html = await r.text();
    const days = [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g)]
      .map(m => ({ date: m[1], level: +m[2], contributionCount: 0 }));
    if (!days.length) { console.warn('  ! contributions html — no day cells found'); return null; }
    const totalM = html.match(/([\d,]+)\s+contributions?\s+in the last year/i);
    const weeks = [];
    for (let i = 0; i < days.length; i += 7) weeks.push({ contributionDays: days.slice(i, i + 7) });
    console.log(`  contributions: ${days.length} days (html fallback)`);
    return { totalContributions: totalM ? +totalM[1].replace(/,/g, '') : null, weeks, levelsOnly: true };
  } catch (e) { console.warn('  ! contributions html —', e.message); return null; }
}

/* ────────────────────────────── radar ────────────────────────────── */
async function ext(url) {
  try { const r = await fetch(url, { headers: { 'User-Agent': `${USER}-live-profile` } }); return r.ok ? await r.json() : null; }
  catch (e) { console.warn(`  ! ${url.slice(0, 60)} —`, e.message); return null; }
}

// Everything the page watches for: what I starred, where I contributed, what
// is rising in my fields, and what Hacker News is saying about them or me.
async function scan() {
  const R = CFG.radar, me = USER.toLowerCase();
  const out = { starred: [], merged: [], trending: [], hot: [], best: [], core: [], hn: [], mentions: [] };
  const block = new RegExp(R.block, 'i');
  // Readable by an English-speaking visitor: a real description, mostly Latin.
  const readable = s => { s = String(s ?? '').trim(); return s.length >= 12 && (s.match(/[^\x00-\x7F]/g)?.length ?? 0) / s.length < 0.08; };
  const ok = x => readable(x.description) && !block.test(`${x.full_name} ${x.description}`) && x.owner?.login?.toLowerCase() !== me && !x.archived && !x.fork;
  const row = (x, extra = {}) => ({ repo: x.full_name, url: x.html_url, desc: x.description ?? '', stars: x.stargazers_count, lang: x.language, ...extra });
  const hidden = new Set((R.starred.hide ?? []).map(s => s.toLowerCase()));

  const st = await gh(`/users/${USER}/starred?per_page=40`, 'application/vnd.github.star+json');
  for (const s of Array.isArray(st) ? st : []) {
    if (!s?.repo || s.repo.private || !ok(s.repo) || hidden.has(s.repo.full_name.toLowerCase())) continue;
    if (s.repo.stargazers_count < R.starred.minStars || !R.starred.langs.includes(s.repo.language)) continue;
    if (Date.now() - new Date(s.starred_at) > R.starred.days * 864e5) continue;
    if (out.starred.length === 8) break;
    out.starred.push({ repo: s.repo.full_name, url: s.repo.html_url, desc: s.repo.description ?? '', stars: s.repo.stargazers_count, lang: s.repo.language, at: s.starred_at });
  }

  const pr = await gh(`/search/issues?q=${encodeURIComponent(`author:${USER} type:pr is:merged is:public -user:${USER}`)}&sort=updated&order=desc&per_page=10`);
  for (const i of pr?.items ?? []) {
    out.merged.push({ repo: i.repository_url?.split('/repos/')[1] ?? '', title: i.title, url: i.html_url, at: i.pull_request?.merged_at ?? i.closed_at });
  }
  out.merged = out.merged.filter(x => x.repo && x.at).sort((a, b) => b.at.localeCompare(a.at));

  const from = new Date(Date.now() - R.window * 864e5).toISOString().slice(0, 10);
  const seen = new Set();
  const search = async (q, n) => (await gh(`/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=${n}`))?.items ?? [];

  // Best of GitHub, part one: what broke out this month, whatever the field.
  const since30 = new Date(Date.now() - R.breakoutDays * 864e5).toISOString().slice(0, 10);
  for (const x of await search(`created:>${since30} stars:>=${R.breakoutStars}`, 30)) {
    if (!ok(x) || seen.has(x.full_name) || out.best.length === 8) continue;
    seen.add(x.full_name); out.best.push(row(x));
  }

  for (const { topic, match } of R.topics) {
    const re = new RegExp(match, 'i');
    let n = 0;
    for (const x of await search(`topic:${topic} created:>${from} stars:>=${R.minStars}`, 10)) {
      if (!ok(x) || seen.has(x.full_name) || !re.test(`${x.name} ${x.description}`) || n === 2) continue;
      seen.add(x.full_name); n++; out.hot.push(row(x, { topic }));
    }
  }

  // Part two: the most-starred projects in my stack that are still being worked on.
  const active = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  for (const topic of R.essentials) {
    for (const x of await search(`topic:${topic} pushed:>${active} stars:>=3000`, 5)) {
      if (!ok(x) || seen.has(x.full_name)) continue;
      seen.add(x.full_name); out.core.push(row(x, { topic })); break;
    }
  }
  out.hot.sort((a, b) => b.stars - a.stars);
  out.hot = out.hot.slice(0, 8);

  // GitHub's own Trending page has no API, so read the page. If its markup
  // changes this simply finds nothing and the section stays hidden.
  try {
    const res = await fetch('https://github.com/trending?since=daily', { headers: { 'User-Agent': 'Mozilla/5.0 (live-profile)', Accept: 'text/html' } });
    const html = res.ok ? await res.text() : '';
    const text = h => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
    for (const art of html.split('<article').slice(1)) {
      const full = art.match(/<h2[\s\S]*?href="\/([\w.-]+\/[\w.-]+)"/)?.[1];
      if (!full || seen.has(full)) continue;
      const x = {
        full_name: full, html_url: `https://github.com/${full}`, owner: { login: full.split('/')[0] },
        description: text(art.match(/<p[^>]*class="[^"]*col-9[^"]*"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? ''),
        stargazers_count: Number((art.match(/href="\/[\w.-]+\/[\w.-]+\/stargazers"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? '').replace(/<[^>]+>|[,\s]/g, '')) || 0,
        language: text(art.match(/itemprop="programmingLanguage"[^>]*>([^<]*)</)?.[1] ?? '') || null,
      };
      const today = Number((art.match(/([\d,]+)\s+stars today/)?.[1] ?? '').replace(/,/g, '')) || 0;
      if (!ok(x) || out.trending.length === 8) continue;
      seen.add(full); out.trending.push(row(x, { today }));
    }
  } catch (e) { console.warn('  ! trending —', e.message); }

  // Repositories Hacker News is upvoting: stories whose link IS a GitHub repo.
  const after = Math.floor(Date.now() / 1000) - R.hnDays * 86400;
  const fp = await ext(`https://hn.algolia.com/api/v1/search?query=github.com&tags=story&restrictSearchableAttributes=url&numericFilters=${encodeURIComponent(`points>=${R.hnPoints},created_at_i>${after}`)}&hitsPerPage=40`);
  for (const h of fp?.hits ?? []) {
    const full = String(h?.url ?? '').match(/^https?:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[\/#?].*)?$/i)?.[1];
    if (!full || seen.has(full) || full.split('/')[0].toLowerCase() === me || block.test(`${full} ${h.title}`) || !readable(h.title)) continue;
    seen.add(full);
    out.hn.push({ repo: full, url: `https://github.com/${full}`, title: h.title.replace(/^(Show|Launch) HN:\s*/i, ''), hn: `https://news.ycombinator.com/item?id=${h.objectID}`, points: h.points ?? 0, comments: h.num_comments ?? 0 });
  }
  out.hn.sort((a, b) => b.points - a.points);
  out.hn = out.hn.slice(0, 6);

  // Has anything of mine been posted? Only stories that link to my GitHub.
  const mn = await ext(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(`github.com/${USER}`)}&tags=story&restrictSearchableAttributes=url&hitsPerPage=10`);
  for (const h of mn?.hits ?? []) {
    if (!String(h?.url ?? '').toLowerCase().includes(`github.com/${me}`) && !String(h?.url ?? '').toLowerCase().includes(`${me}.github.io`)) continue;
    if (Date.now() - new Date(h.created_at) > 45 * 864e5 || (h.points ?? 0) < 3) continue;
    out.mentions.push({ title: h.title, hn: `https://news.ycombinator.com/item?id=${h.objectID}`, points: h.points ?? 0, at: h.created_at });
  }
  return out;
}

/* ────────────────────────────── data ────────────────────────────── */
async function collect() {
  if (process.env.FIXTURE) {
    console.log('using fixture:', process.env.FIXTURE);
    return JSON.parse(await readFile(process.env.FIXTURE, 'utf8'));
  }
  const user = await gh(`/users/${USER}`);
  const all = (await gh(`/users/${USER}/repos?per_page=100&sort=updated`)) ?? [];
  const repos = all.filter(r => !r.fork && !r.private);

  const stars = repos.reduce((s, r) => s + r.stargazers_count, 0);
  const forks = repos.reduce((s, r) => s + r.forks_count, 0);

  // Real language distribution, by bytes, across every public repo.
  const langs = {};
  for (const r of repos) {
    const l = await gh(`/repos/${USER}/${r.name}/languages`);
    for (const [k, v] of Object.entries(l ?? {})) langs[k] = (langs[k] ?? 0) + v;
  }

  // Featured = the curated list in profile.config.mjs, joined with live repo
  // data. A project whose repo has gone private or been renamed is skipped
  // rather than drawn with empty numbers.
  const byName = new Map(repos.map(r => [r.name.toLowerCase(), r]));
  const featured = [];
  let downloads = 0, releases = 0;
  const shipped = [], relDates = [];
  for (const p of CFG.projects) {
    const r = byName.get(p.repo.toLowerCase());
    if (!r) { console.warn(`  ! project "${p.repo}" is not a public repo — skipped`); continue; }
    const latest = await gh(`/repos/${USER}/${r.name}/releases/latest`);
    let dl = 0;
    // Every release, for the shipped count, the download total and the log.
    for (let page = 1; page <= 3; page++) {
      const rows = await gh(`/repos/${USER}/${r.name}/releases?per_page=100&page=${page}`);
      if (!Array.isArray(rows) || !rows.length) break;
      for (const rel of rows) {
        if (rel.draft) continue;
        releases++;
        for (const a of rel.assets ?? []) { downloads += a.download_count ?? 0; dl += a.download_count ?? 0; }
        if (rel.published_at) relDates.push(rel.published_at);
        if (rel.published_at) shipped.push({ name: p.name, tag: rel.tag_name, url: rel.html_url, at: rel.published_at, cand: excerpts(rel.body) });
      }
      if (rows.length < 100) break;
    }
    featured.push({ p, r, release: latest?.tag_name ?? null, downloads: dl });
  }
  shipped.sort((a, b) => b.at.localeCompare(a.at));
  // A release note often opens with the same boilerplate every time. Keep the
  // first line that is unique to its release, so the log says what changed.
  const seen = new Map();
  for (const s of shipped) for (const c of new Set(s.cand)) seen.set(`${s.name}|${c}`, (seen.get(`${s.name}|${c}`) ?? 0) + 1);
  for (const s of shipped) { s.note = s.cand.find(c => seen.get(`${s.name}|${c}`) === 1) ?? ''; delete s.cand; }

  // Star timestamps would be ideal, but the repo-scoped GITHUB_TOKEN is
  // refused (403) on cross-repo /stargazers. Try anyway — it backfills real
  // history when it works — and otherwise fall back to daily snapshots.
  const starEvents = [];
  for (const r of repos.filter(x => x.stargazers_count > 0)) {
    const pages = Math.min(3, Math.ceil(r.stargazers_count / 100));
    for (let p = 1; p <= pages; p++) {
      const rows = await gh(`/repos/${USER}/${r.name}/stargazers?per_page=100&page=${p}`,
        'application/vnd.github.star+json');
      if (!Array.isArray(rows)) { p = pages; continue; }
      for (const s of rows) if (s?.starred_at) starEvents.push(s.starred_at);
    }
  }
  starEvents.sort();

  // Open issues on the profile repo power the public Q&A.
  const issues = ((await gh(`/repos/${USER}/${USER}/issues?state=open&per_page=50`)) ?? [])
    .filter(i => !i.pull_request);

  // Daily snapshot history — always available, accumulates a real curve.
  const day0 = new Date().toISOString().slice(0, 10);
  let history = [];
  try { history = JSON.parse(await readFile(`${OUT}/history.json`, 'utf8')); } catch {}
  history = history.filter(h => h.d !== day0);
  history.push({ d: day0, stars, followers: user?.followers ?? 0, repos: repos.length, downloads, releases, by: Object.fromEntries(featured.map(f => [f.r.name, f.r.stargazers_count])) });
  history.sort((a, b) => a.d.localeCompare(b.d));
  await mkdir(OUT, { recursive: true });
  await writeFile(`${OUT}/history.json`, JSON.stringify(history, null, 2));

  const cal = await contributions();

  // When I work, and what is waiting. A token may see private repositories, so both
  // are cut down to the public list above before anything is written.
  const pub = new Set(repos.map(r => r.name.toLowerCase())), commitTimes = [];
  for (let page = 1; page <= 3; page++) {
    const rows = (await gh(`/search/commits?q=${encodeURIComponent(`author:${USER} is:public`)}&sort=author-date&order=desc&per_page=100&page=${page}`))?.items ?? [];
    for (const c of rows) if (!c.repository?.private && c.commit?.author?.date) commitTimes.push(c.commit.author.date);
    if (rows.length < 100) break;
  }
  const open = [];
  for (const kind of ['issue', 'pr']) for (const x of (await gh(`/search/issues?q=${encodeURIComponent(`user:${USER} is:${kind} is:open is:public`)}&per_page=100&sort=updated`))?.items ?? []) {
    if (pub.has(x.repository_url.split('/').at(-1).toLowerCase())) open.push({ title: x.title, html_url: x.html_url, user: { login: x.user.login }, comments: x.comments, created_at: x.created_at, repository_url: x.repository_url, pull_request: !!x.pull_request, draft: !!x.draft });
  }
  const ci = [];
  for (const f of featured) {
    const run = (await gh(`/repos/${USER}/${f.r.name}/actions/runs?branch=${f.r.default_branch}&status=completed&per_page=1`))?.workflow_runs?.[0];
    if (run?.conclusion === 'failure') ci.push({ name: f.p.name, run: run.name, url: run.html_url });
  }
  const radar = await scan();

  // This week: contributions from the calendar, activity from push times.
  const days = (cal?.weeks ?? []).flatMap(w => w.contributionDays).filter(x => x?.date)
    .sort((a, b) => a.date.localeCompare(b.date)).slice(-7);
  const infra = new Set([USER.toLowerCase(), `${USER.toLowerCase()}.github.io`, '.github']);
  const label = r => CFG.projects.find(p => p.repo.toLowerCase() === r.name.toLowerCase())?.name ?? r.name;
  const week = {
    count: cal?.levelsOnly ? 0 : days.reduce((n, x) => n + (x.contributionCount ?? 0), 0),
    repos: repos.filter(r => !infra.has(r.name.toLowerCase()) && Date.now() - new Date(r.pushed_at) < 7 * 86400000)
      .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at)).map(label),
  };

  // Follower wall. An SVG shown through <img> cannot load remote images, so
  // each avatar is fetched here and embedded as a data URI.
  const followers = [];
  for (const f of (await gh(`/users/${USER}/followers?per_page=48`)) ?? []) {
    let img = null;
    try {
      const r = await fetch(`${f.avatar_url}${f.avatar_url.includes('?') ? '&' : '?'}s=96`);
      if (r.ok) {
        const type = r.headers.get('content-type') ?? 'image/png';
        const buf = Buffer.from(await r.arrayBuffer());
        // Animated or oversized avatars would bloat the card; fall back to an initial.
        if (buf.length < 60000) img = `data:${type};base64,${buf.toString('base64')}`;
      }
    } catch (e) { console.warn(`  ! avatar ${f.login} —`, e.message); }
    followers.push({ login: f.login, img });
  }

  return { user, repos, stars, forks, langs, featured, downloads, releases, relDates, week, followers, radar,
    shipped: shipped.slice(0, 5), log: shipped.slice(0, 40), issues, starEvents, history, cal, commitTimes, open, ci };
}

/* ────────────────────────────── README sections ────────────────────────────── */
const RAW = `https://raw.githubusercontent.com/${USER}/${USER}/main/${OUT}`;
// Phone card by default, desktop banner above 700px.
const pic = (name, alt) => `<picture>
  <source media="(max-width: 699px)" srcset="${RAW}/${name}.svg" />
  <img src="${RAW}/${name}-w.svg" width="100%" alt="${esc(alt)}" />
</picture>`;
const day = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

function proofMd(d) {
  const bits = [
    `**${nf(d.stars)}** stars`,
    d.downloads ? `**${nf(d.downloads)}** downloads` : null,
    d.releases ? `**${nf(d.releases)}** releases` : null,
    d.cal?.totalContributions ? `**${nf(d.cal.totalContributions)}** contributions in the last year` : null,
  ].filter(Boolean);
  return `${bits.slice(0, -1).join(', ')} and ${bits.at(-1)}, counted from the GitHub API on every rebuild.`;
}

// Each band is a real <summary>, so a tap opens the product in place.
function projectsMd(d) {
  return d.featured.map((f, i) => {
    const { p, r } = f, slug = p.repo.toLowerCase();
    const links = [
      r.homepage ? `<a href="${r.homepage}"><b>${p.verb ?? 'Try it'}</b></a>` : null,
      f.release ? `<a href="${r.html_url}/releases/latest"><b>Download ${esc(f.release)}</b></a>` : null,
      `<a href="${r.html_url}"><b>Read the code</b></a>`,
    ].filter(Boolean).join(' &nbsp;&nbsp;&nbsp; ');
    const shot = p.shot ? `<a href="${r.homepage || r.html_url}"><img src="https://raw.githubusercontent.com/${USER}/${USER}/main/assets/screens/${p.shot}" align="right" width="${p.shotWidth ?? 150}" alt="${esc(p.name)} on screen" /></a>\n\n` : '';
    return `<details${i === 0 ? ' open' : ''}>
<summary><picture>
  <source media="(max-width: 699px)" srcset="${RAW}/p-${slug}.svg" />
  <img src="${RAW}/p-${slug}-w.svg" width="96%" alt="${esc(p.name)}, ${esc(p.seo)}" />
</picture></summary>

<br/>

${shot}**[${esc(p.name)}](${r.html_url})** is ${esc(p.seo)}. ${esc(p.tagline)}

${p.points.map(x => `- ${esc(x)}`).join('\n')}

${links}

<br clear="all"/>

</details>
`;
  }).join('\n');
}

const visitorsMd = () => CFG.visitors.map(v => `<details>
<summary>${pic(`v-${v.id}`, v.label).replace('width="100%"', 'width="96%"')}</summary>

<br/>

${v.md}

</details>
`).join('\n');

// The front page gets three sentences of it; today/README.md gets all of it.
function todayMd(t) {
  const g = t.goals.filter(x => x.days).sort((a, b) => a.days - b.days)[0], s = d.shipped?.[0];
  return [
    s ? `**Shipped last:** [${esc(s.name)} ${esc(s.tag)}](${s.url}), ${day(s.at)}.${s.note ? ` ${s.note}` : ''}` : '',
    g ? `**Next milestone:** ${nf(g.next)} ${g.name}, around ${t.on(g.at)} at the current pace.` : '',
    t.find ? `**Worth a look today:** [${esc(t.find.repo)}](${t.find.url})${t.find.desc ? `, ${esc((t.find.desc.length > 120 ? `${t.find.desc.slice(0, 120).replace(/\s\S*$/, '')}…` : t.find.desc).replace(/[.\s]+$/, ''))}` : ''}${t.find.desc?.length > 120 ? '' : '.'}` : '',
  ].filter(Boolean).join('<br/>\n');
}

function todayPage(t) {
  const n = x => (x == null ? 'not yet' : x.by > 0 ? `+${nf(x.by)}` : nf(x.by)), item = x => `- **[${esc(x.title).slice(0, 90)}](${x.html_url})** in ${esc(x.repo)}, ${t.age(x) ? `${t.age(x)} day${t.age(x) === 1 ? '' : 's'} old` : 'new today'}`;
  const list = (title, lead, rows, fold) => (!rows.length ? '' : fold ? `\n<details>\n<summary><b>${title} (${rows.length})</b></summary>\n\n${lead}\n\n${rows.slice(0, 20).map(item).join('\n')}\n\n</details>\n` : `\n### ${title} (${rows.length})\n\n${lead}\n\n${rows.slice(0, 12).map(item).join('\n')}\n`);
  const first = t.failing.length ? `Fix the failing build in ${t.failing[0].name}: [${esc(t.failing[0].run)}](${t.failing[0].url}).`
    : t.unanswered.length ? `Answer [${esc(t.unanswered[0].title).slice(0, 90)}](${t.unanswered[0].html_url}) in ${esc(t.unanswered[0].repo)}. ${esc(t.unanswered[0].user.login)} ${t.age(t.unanswered[0]) ? `has been waiting ${t.age(t.unanswered[0])} days` : 'wrote today'}.`
      : t.prs.length ? `Finish [${esc(t.prs.at(-1).title).slice(0, 90)}](${t.prs.at(-1).html_url}).` : 'Nothing is waiting. Build something new.';
  const cmp = t.before ? Math.round((t.week / t.before - 1) * 100) : null;
  return `<!-- LIVE:NAV -->\n<!-- /LIVE:NAV -->

# Today, ${t.date}

My own dashboard, in public. It rebuilds itself every three hours, last at ${t.clock} in Isfahan.

${pic('tiles', 'My run of days, my best hour, this week against last, and what is waiting')}

## Do this first

${first}

## The numbers

| | Now | Since yesterday | 7 days | 30 days |
|:--|--:|--:|--:|--:|
${[['Stars', 'stars', d.stars], ['Downloads', 'downloads', d.downloads], ['Followers', 'followers', d.user?.followers ?? 0], ['Releases', 'releases', d.releases]].map(([a, k, v]) => `| **${a}** | ${nf(v)} | ${n(t.d1(k))} | ${n(t.d7(k))} | ${n(t.d30(k))} |`).join('\n')}

I made ${nf(t.week)} contributions in the last seven days${cmp == null ? '' : `, ${Math.abs(cmp)}% ${cmp >= 0 ? 'more' : 'fewer'} than the seven before`}. The current run is ${t.streak} day${t.streak === 1 ? '' : 's'} long.

## What is coming

${pic('goal', 'Stars so far, and the ones still missing')}

| Milestone | To go | Expected |
|:--|--:|--:|
${t.goals.map(g => `| ${nf(g.next)} ${g.name} | ${nf(g.left)} | ${g.at ? t.on(g.at) : 'needs a few more days of data'} |`).join('\n')}

## On my desk
${t.failing.length ? `\n### Failing builds (${t.failing.length})\n\n${t.failing.map(x => `- **[${esc(x.name)}](${x.url})**, ${esc(x.run)}`).join('\n')}\n` : ''}${list('Nobody has answered yet', 'Reports from users with no reply, oldest first.', t.unanswered)}${list('Open conversations', 'Reports from users that have a reply and are still open.', t.users.filter(x => x.comments), true)}${list('Pull requests of mine', 'Work in progress, most recent first.', t.prs, true)}${t.bots.length ? `\nDependabot has ${t.bots.length} update${t.bots.length === 1 ? '' : 's'} waiting.\n` : ''}
## My hours

My strongest stretch is ${String((t.best + 23) % 24).padStart(2, '0')}:00 to ${String((t.best + 2) % 24).padStart(2, '0')}:00. That is the time to keep free for deep work.

## Shortcuts

| Product | Visitors | Issues | Builds | New release |
|:--|:--|:--|:--|:--|
${d.featured.map(f => `| **[${esc(f.p.name)}](${f.r.html_url})** | [Traffic](${f.r.html_url}/graphs/traffic) | [Issues](${f.r.html_url}/issues) | [Actions](${f.r.html_url}/actions) | [Draft](${f.r.html_url}/releases/new) |`).join('\n')}

Traffic and drafts open only for me. ${t.find ? `Today's find, from the [radar](${REPO}/tree/main/radar#readme): [${esc(t.find.repo)}](${t.find.url}).` : ''}
`;
}

function amaMd(d) {
  return d.issues.slice(0, 5).map(i => `- **[${esc(i.title).slice(0, 80)}](${i.html_url})**, asked by @${i.user.login}, ${i.comments} replies`).join('\n');
}

function replaceSection(md, key, body) {
  const re = new RegExp(`(<!-- LIVE:${key} -->)[\\s\\S]*?(<!-- /LIVE:${key} -->)`, 'g');
  if (!re.test(md)) { console.warn(`  ! marker LIVE:${key} not found`); return md; }
  return md.replace(re, () => `<!-- LIVE:${key} -->\n${body}\n<!-- /LIVE:${key} -->`);
}

/* ────────────────────────────── main ────────────────────────────── */
const now = new Date(), clock = o => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', ...o }).format(now);
const t = { date: clock({ day: 'numeric', month: 'short', year: 'numeric' }), time: clock({ hour: '2-digit', minute: '2-digit', hour12: false }) };
const d = await collect();
d.cfg = CFG;
console.log(`data: ${d.repos.length} repos, ${d.stars}★, ${d.featured.length} featured, ${d.releases} releases, ${d.downloads} downloads, ${d.issues.length} issues`);

const now9 = today(d);
/** The hero: every dot is one day of my year, and the days spell what they made. */
function hero(phone, still = false) {
  const star = r => { const n = d.featured.find(f => f.p.repo === r)?.r.stargazers_count; return n > 9 ? ` ${nf(n)} stars.` : ''; }, shape = k => ({ pitch: SCENES[k][0], points: SCENES[k][1] });
  return render({ title: CFG.name, corner: CFG.status.open ? CFG.status.short : CFG.zone, phone, still, label: `${CFG.name}, ${CFG.nameFa}. ${CFG.tagline}`,
    days: d.cal.weeks.flatMap(w => w.contributionDays).filter(x => x?.date).map(x => ({ date: x.date, count: d.cal.levelsOnly ? x.level : x.contributionCount })),
    scenes: [
      { color: PALETTE.tomato, line: CFG.tagline, ...word('MAHDI') },
      { color: PALETTE.bone, line: `One dot for every day of my year. ${nf(d.cal.totalContributions)} contributions.`, year: true },
      { color: PALETTE.mint, line: 'downloads of the software I build, counted by GitHub.', ...word(nf(d.downloads)) },
      { color: PALETTE.lime, line: `relay puts your phone’s internet on your PC.${star('relay')}`, ...shape('relay') },
      { color: PALETTE.yellow, line: `Angaros lets AI agents use your phone, sealed end to end.${star('angaros')}`, ...shape('angaros') },
      { color: PALETTE.sky, line: `Flow asks for one decision a day, then helps you keep it.${star('flow')}`, ...shape('flow') },
      { color: PALETTE.pink, line: `Overrun is an arena shooter in a browser tab.${star('overrun')}`, ...shape('overrun') },
    ] });
}
await mkdir(OUT, { recursive: true });
// Every card is drawn twice: 780 wide for phones and 1600 wide for desktops,
// picked by a media query in the README. A failed calendar fetch keeps the old hero.
for (const [mode, sfx] of [['m', ''], ['w', '-w']]) {
  if (d.cal) {
    const phone = mode === 'm';
    await writeFile(`${OUT}/hero${sfx}.svg`, hero(phone));
    await writeFile(`${OUT}/hero-still${sfx}.svg`, hero(phone, true));
    await writeFile(`${OUT}/tiles${sfx}.svg`, tiles(now9, mode));
  } else console.warn('  ! no calendar this run: keeping the existing hero');
  await writeFile(`${OUT}/goal${sfx}.svg`, goal(now9.goals[0], mode));
  await writeFile(`${OUT}/make${sfx}.svg`, render({ title: 'Make one with your name', corner: 'Free, in a minute', phone: mode === 'm', scenes: [['SARA', 'sky'], ['OMID', 'pink'], ['NOOR', 'mint'], ['YOU', 'yellow']].map(([w, c]) => ({ ...word(w), color: PALETTE[c], line: 'Type your name, copy one file, and your year of GitHub draws it.' })), label: 'Make this picture with your own name' }));
  for (const v of CFG.visitors) await writeFile(`${OUT}/v-${v.id}${sfx}.svg`, strip(v.label, HUE[v.hue], mode));
  await writeFile(`${OUT}/velocity${sfx}.svg`, velocity(d, mode));
  await writeFile(`${OUT}/radar${sfx}.svg`, radarCard(d, mode));
  await writeFile(`${OUT}/wall${sfx}.svg`, wall(d, mode));
  for (const st of CFG.studies) await writeFile(`${OUT}/d-${st.id}${sfx}.svg`, diagram(st, mode));
  for (const f of d.featured) await writeFile(`${OUT}/p-${f.p.repo.toLowerCase()}${sfx}.svg`, project(f, mode));
}
for (const [file, label, glyph, primary] of [
  ['btn-email', 'Email me', 'mail', true],
  ['btn-telegram', 'Telegram', 'telegram', false],
  ['btn-linkedin', 'LinkedIn', 'linkedin', false],
  ['btn-hub', 'Portfolio', 'globe', false],
  ['btn-hire', 'Start a project', 'brief', true],
  ['btn-ask', 'Ask me anything', 'chat', false],
  ['btn-cv', 'Download CV', 'doc', false],
  ['btn-follow', 'Follow on GitHub', 'plus', true],
]) await writeFile(`${OUT}/${file}.svg`, button(label, GLYPH[glyph], primary));
for (const tb of CFG.tabs) {
  await writeFile(`${OUT}/tab-${tb.id}.svg`, tab(tb.label, false, tb.rtl));
  await writeFile(`${OUT}/tab-${tb.id}-on.svg`, tab(tb.label, true, tb.rtl));
}

// Every page carries the same tab bar with its own tab switched on.
const REPO = `https://github.com/${USER}/${USER}`;
const navMd = active => `<p align="center">\n${CFG.tabs.map(tb =>
  `<a href="${tb.href ?? `${REPO}/tree/main/${tb.dir}#readme`}"><img src="${RAW}/tab-${tb.id}${tb.id === active ? '-on' : ''}.svg" height="31" alt="${esc(tb.label)}" /></a>`).join('\n')}\n</p>`;
// The ship log is written whole: every release, newest first, grouped by month.
if (d.log?.length) {
  const month = iso => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
  let body = '', cur = '';
  for (const s of d.log) {
    if (month(s.at) !== cur) { cur = month(s.at); body += `\n### ${cur}\n\n`; }
    body += `- **[${esc(s.name)} ${esc(s.tag)}](${s.url})** <sub>${day(s.at)}</sub>${s.note ? `<br/>${s.note}` : ''}\n`;
  }
  await mkdir('log', { recursive: true });
  await writeFile('log/README.md', `<!-- LIVE:NAV -->\n<!-- /LIVE:NAV -->\n
# Ship log

Every release I have published, newest first. This page is written by a script from the GitHub releases API, so it cannot claim more than I shipped.

${pic('velocity', `Release cadence across ${CFG.name}'s open-source projects`)}
${body}
<sub>Showing the latest ${d.log.length} releases. Each project keeps its full history on its own releases page.</sub>
`);
}

// The radar page is written whole from whatever the scan found this run.
{
  const r = d.radar ?? {}, li = (rows, f) => rows.map(f).join('\n');
  const short = (s, n = 140) => { s = esc(String(s ?? '').replace(/\s+/g, ' ').trim()); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
  const sec = (title, lead, rows, f) => rows?.length ? `\n## ${title}\n\n<sub>${lead}</sub>\n\n${li(rows, f)}\n` : '';
  await mkdir('radar', { recursive: true });
  await writeFile('radar/README.md', `<!-- LIVE:NAV -->\n<!-- /LIVE:NAV -->\n
# Radar

The GitHub repositories worth knowing about right now, rebuilt every three hours: what is trending today, what broke out this month, what is rising in the fields I work in, the essentials of my stack, the repositories Hacker News is upvoting, and what I starred and contributed to.

${pic('radar', `Radar: what ${CFG.name} is watching now`)}
${sec('Mentioned on Hacker News', 'Stories that link to my work.', r.mentions, x => `- **[${short(x.title, 110)}](${x.hn})** <sub>${nf(x.points)} points, ${day(x.at)}</sub>`)}${sec('Trending on GitHub today', 'Straight from GitHub Trending, filtered for readable, on-topic projects.', r.trending, x => `- **[${esc(x.repo)}](${x.url})** <sub>${nf(x.stars)} stars${x.today ? `, +${nf(x.today)} today` : ''}${x.lang ? `, ${esc(x.lang)}` : ''}</sub><br/>${short(x.desc)}`)}${sec('Breakout on GitHub this month', `The most-starred repositories created in the last ${CFG.radar.breakoutDays} days, in any field.`, r.best, x => `- **[${esc(x.repo)}](${x.url})** <sub>${nf(x.stars)} stars${x.lang ? `, ${esc(x.lang)}` : ''}</sub><br/>${short(x.desc)}`)}${sec('Rising in my fields', `New repositories from the last ${CFG.radar.window} days, by stars, in the topics I work in.`, r.hot, x => `- **[${esc(x.repo)}](${x.url})** <sub>${nf(x.stars)} stars, ${esc(x.topic)}${x.lang ? `, ${esc(x.lang)}` : ''}</sub>${x.desc ? `<br/>${short(x.desc)}` : ''}`)}${sec('Essentials in my stack', 'The most-starred projects in the technologies I use that shipped changes in the last month.', r.core, x => `- **[${esc(x.repo)}](${x.url})** <sub>${nf(x.stars)} stars, ${esc(x.topic)}</sub><br/>${short(x.desc)}`)}${sec('Recently starred', 'Projects I found worth a star.', r.starred, x => `- **[${esc(x.repo)}](${x.url})** <sub>${nf(x.stars)} stars${x.lang ? `, ${esc(x.lang)}` : ''}, ${day(x.at)}</sub>${x.desc ? `<br/>${short(x.desc)}` : ''}`)}${sec('Contributions to other projects', 'Pull requests of mine that were merged outside my own repositories.', r.merged, x => `- **[${short(x.title, 110)}](${x.url})** <sub>${esc(x.repo)}, ${day(x.at)}</sub>`)}${sec('Repositories Hacker News is upvoting', `GitHub repositories posted to Hacker News in the last ${CFG.radar.hnDays} days that got traction.`, r.hn, x => `- **[${esc(x.repo)}](${x.url})** <sub>${nf(x.points)} points · <a href="${x.hn}">${nf(x.comments)} comments</a></sub><br/>${short(x.title)}`)}
<sub>Topics and keywords are set in <code>.github/scripts/profile.config.mjs</code>. The links are picked by a script, not endorsed one by one.</sub>
`);
}

await mkdir('today', { recursive: true });
await writeFile('today/README.md', todayPage(now9));
for (const tb of CFG.tabs.filter(x => x.dir)) {
  const file = `${tb.dir}/README.md`;
  try {
    const page = await readFile(file, 'utf8');
    const next = replaceSection(page, 'NAV', navMd(tb.id));
    if (next !== page) await writeFile(file, next);
  } catch { console.warn(`  ! ${file} is missing`); }
}

let md = await readFile('README.md', 'utf8');
md = replaceSection(md, 'VISITORS', visitorsMd());
md = replaceSection(md, 'TODAY', todayMd(now9));
md = replaceSection(md, 'PROOF', proofMd(d));
md = replaceSection(md, 'PROJECTS', projectsMd(d));
md = replaceSection(md, 'AMA', amaMd(d));
md = replaceSection(md, 'UPDATED',
  `<sub>This page rebuilds itself every three hours. Last run: ${t.date}, ${t.time} in Tehran.</sub>`);
await writeFile('README.md', md);
console.log('✓ wrote cards, buttons + README.md');
