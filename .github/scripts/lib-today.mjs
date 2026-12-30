// What changed, what is next, and what is waiting. The numbers behind the board,
// the "my hours" card and the today page, all worked out from GitHub data.
import { nf } from './lib-type.mjs';

const DAY = 864e5, short = n => (n >= 10000 ? `${(n / 1000).toFixed(n % 1000 ? 1 : 0)}K` : nf(n));
const step = n => [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000].find(s => n / s < 25) ?? 25000;
const tehran = (t, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', hourCycle: 'h23', ...o }).format(new Date(t));

export function today(d, now = Date.now()) {
  const h = d.history ?? [], cur = h.at(-1) ?? {};
  const back = (key, n) => { const x = [...h].reverse().find(q => q[key] != null && (Date.parse(cur.d) - Date.parse(q.d)) / DAY >= n); return x ? { by: cur[key] - x[key], days: (Date.parse(cur.d) - Date.parse(x.d)) / DAY } : null; };
  const all = (d.cal?.weeks ?? []).flatMap(w => w.contributionDays).filter(x => x?.date).sort((a, b) => a.date.localeCompare(b.date));
  const val = x => (d.cal?.levelsOnly ? x.level : x.contributionCount) ?? 0, sum = (a, b) => all.slice(a, b).reduce((n, x) => n + val(x), 0);
  let streak = 0; for (let i = all.length - 1 - (val(all.at(-1) ?? {}) ? 0 : 1); i >= 0 && val(all[i]); i--) streak++;

  // The next round number for each count, and the day it lands at the current pace.
  const goal = (name, key, value) => {
    const s = step(value), next = (Math.floor(value / s) + 1) * s, p = back(key, 14) ?? back(key, 5), pace = p ? p.by / p.days : 0, days = pace > 0 ? Math.ceil((next - value) / pace) : null;
    return { name, value, next, left: next - value, from: next - s, days: days && days <= 120 ? days : null, at: days && days <= 120 ? now + days * DAY : null, pace };
  };
  const goals = [goal('stars', 'stars', d.stars), goal('downloads', 'downloads', d.downloads), goal('followers', 'followers', d.user?.followers ?? 0), goal('releases', 'releases', d.releases)];
  if (goals[3].days == null && d.relDates?.length > 9) { const last = [...d.relDates].sort().slice(-10), pace = 9 / Math.max(0.5, (now - Date.parse(last[0])) / DAY), n = Math.ceil(goals[3].left / pace); if (n <= 120) Object.assign(goals[3], { days: n, at: now + n * DAY }); }

  // Commit times in Tehran: 24 hours, 7 weekdays.
  const hours = Array(24).fill(0), week = Array(7).fill(0), names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for (const t of d.commitTimes ?? []) { hours[+tehran(t, { hour: '2-digit' })]++; week[names.indexOf(tehran(t, { weekday: 'long' }))]++; }
  const three = hours.map((_, i) => hours[(i + 23) % 24] + hours[i] + hours[(i + 1) % 24]), best = three.indexOf(Math.max(...three));

  // Only my own public products, never a private repository.
  const mine = new Map((d.featured ?? []).map(f => [f.r.name.toLowerCase(), f]));
  const open = (d.open ?? []).map(x => ({ ...x, repo: x.repository_url.split('/').at(-1) })).filter(x => mine.has(x.repo.toLowerCase()));
  const bot = x => /\[bot\]$/.test(x.user.login), own = x => x.user.login.toLowerCase() === d.user?.login?.toLowerCase();
  const age = x => Math.floor((now - Date.parse(x.created_at)) / DAY);
  const users = open.filter(x => !x.pull_request && !own(x) && !bot(x)).sort((a, b) => a.comments - b.comments || a.created_at.localeCompare(b.created_at));
  const prs = open.filter(x => x.pull_request && !bot(x)), unanswered = users.filter(x => !x.comments);
  return {
    waiting: prs.length + unanswered.length,
    d1: k => back(k, 1), d7: k => back(k, 7), d30: k => back(k, 30), last14: all.slice(-14).map(val), today: val(all.at(-1) ?? {}), week: sum(-7), before: sum(-14, -7), streak, goals, hours, week7: week, names, best, commits: (d.commitTimes ?? []).length,
    unanswered, users, prs, bots: open.filter(x => x.pull_request && bot(x)), failing: d.ci ?? [], age, short, find: d.radar?.trending?.[0],
    clock: tehran(now, { hour: '2-digit', minute: '2-digit' }), hour: +tehran(now, { hour: '2-digit' }) + +tehran(now, { minute: '2-digit' }) / 60, date: tehran(now, { weekday: 'long', day: 'numeric', month: 'long' }),
    on: t => tehran(t, { day: 'numeric', month: 'short' }),
  };
}
