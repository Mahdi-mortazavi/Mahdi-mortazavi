// Run by action.yml. Reads a year of contributions and writes two SVG files.
import { mkdir, writeFile } from 'node:fs/promises';
import { render, word, canDraw, PALETTE } from '../docs/dots/dots.mjs';

const E = process.env, user = E.DOTS_USER, fail = m => { console.error(`::error::${m}`); process.exit(1); };
if (!user) fail('Set `username`.');
const r = await fetch('https://api.github.com/graphql', {
  method: 'POST', headers: { Authorization: `Bearer ${E.DOTS_TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'dots' },
  body: JSON.stringify({ query: 'query($l:String!){user(login:$l){name contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}', variables: { l: user } }),
});
const j = await r.json().catch(() => null), u = j?.data?.user;
if (!u) fail(`GitHub did not return @${user}: ${j?.errors?.[0]?.message ?? `HTTP ${r.status}`}`);
const name = E.DOTS_NAME || u.name || user, cal = u.contributionsCollection.contributionCalendar, nf = n => n.toLocaleString('en-US');
let w = E.DOTS_WORD || name.trim().split(/\s+/)[0]; if (w.length < 9) w = w.toUpperCase();
if (!canDraw(w)) { console.warn(`::warning::"${w}" has letters this Action cannot draw yet, so it uses your username.`); w = user.toUpperCase(); }
const color = PALETTE[E.DOTS_COLOR] ? E.DOTS_COLOR : 'tomato', next = Object.keys(PALETTE).filter(c => c !== color && c !== 'bone');
const scenes = [{ color: PALETTE[color], line: E.DOTS_LINE, ...word(w) }, { color: PALETTE.bone, line: `One dot for every day of my year. ${nf(cal.totalContributions)} contributions.`, year: true }];
if (cal.totalContributions) scenes.push({ color: PALETTE[next[2]], line: 'contributions in the last year.', ...word(nf(cal.totalContributions)) });
const days = cal.weeks.flatMap(x => x.contributionDays).map(d => ({ date: d.date, count: d.contributionCount })), out = E.DOTS_OUT || 'dots';
await mkdir(out, { recursive: true });
for (const [file, o] of [['dots', {}], ['dots-phone', { phone: true }], ['dots-still', { still: true }]]) await writeFile(`${out}/${file}.svg`, render({ title: name, scenes, days, label: `${name}, drawn with a year of GitHub contributions`, ...o }));
console.log(`Drew ${w} for @${user}: ${nf(cal.totalContributions)} contributions.`);
