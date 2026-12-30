#!/usr/bin/env node
// Plays the moves people made by opening an issue titled "arena: up-left", then
// answers and closes each one. Run by .github/workflows/arena.yml.
//   node arena.mjs plan            read open issues, play them, write the board
//   node arena.mjs answer          comment on and close what `plan` played
//   node arena.mjs draw            redraw the board without playing
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { board, key, fresh, play, MOVES } from './lib-arena.mjs';
import CFG from './profile.config.mjs';

const REPO = `${CFG.user}/${CFG.user}`, DIR = 'assets/arena', STATE = `${DIR}/state.json`, DONE = process.env.ARENA_DONE || '/tmp/arena-done.json';
const api = async (path, method = 'GET', body) => {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method, body: body && JSON.stringify(body),
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'arena', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) },
  });
  if (!r.ok) throw new Error(`${method} ${path}: HTTP ${r.status}`);
  return r.json();
};
const TITLE = /^arena:\s*([a-z-]{2,10})\s*$/i;

export function section(g) {
  const raw = `https://raw.githubusercontent.com/${REPO}/main/${DIR}`;
  const link = m => `<a href="https://github.com/${REPO}/issues/new?template=arena.yml&title=${encodeURIComponent(`arena: ${m}`)}"><img src="${raw}/key-${m}.svg" height="58" alt="${m === 'stay' ? 'Hold position' : m === 'pulse' ? 'Fire the pulse' : m === 'jump' ? 'Jump somewhere random' : `Move ${m.replace('-', ' and ')}`}" /></a>`;
  const who = u => `<a href="https://github.com/${u}">${u}</a>`;
  const top = Object.entries(g.players).filter(([, p]) => p.kills).sort((a, b) => b[1].kills - a[1].kills || a[1].moves - b[1].moves).slice(0, 5);
  const last = g.log[0];
  // The file name carries the turn: GitHub caches raw files for five minutes, and a
  // move that takes five minutes to show up is not a move.
  return `<picture>
  <source media="(max-width: 699px)" srcset="${raw}/board-${g.turn}.svg" />
  <img src="${raw}/board-${g.turn}-w.svg" width="100%" alt="The arena: wave ${g.wave}, ${g.drones.length} drones left, ${g.score} down in this run" />
</picture>

<p align="center">
${['up-left', 'up', 'up-right'].map(link).join('\n')}
<br/>
${['left', 'stay', 'right'].map(link).join('\n')}
<br/>
${['down-left', 'down', 'down-right'].map(link).join('\n')}
<br/>
${['pulse', 'jump'].map(link).join('\n')}
</p>

${last ? `Last move: ${who(last.user)} played **${last.move.replace('-', ' ')}**${last.kills ? ` and took down ${last.kills}` : ''}.` : 'Nobody has moved yet. The first move is yours.'}${top.length ? ` Top pilots: ${top.map(([u, p]) => `${who(u)} (${p.kills})`).join(', ')}.` : ''}`;
}

async function write(g) {
  await mkdir(DIR, { recursive: true });
  for (const f of await readdir(DIR)) if (/^board-/.test(f)) await rm(`${DIR}/${f}`);
  await writeFile(`${DIR}/board-${g.turn}.svg`, board(g, 'm'));
  await writeFile(`${DIR}/board-${g.turn}-w.svg`, board(g, 'w'));
  for (const m of Object.keys(MOVES)) await writeFile(`${DIR}/key-${m}.svg`, key(m));
  await writeFile(STATE, `${JSON.stringify(g)}\n`);
  const md = await readFile('README.md', 'utf8');
  await writeFile('README.md', md.replace(/(<!-- LIVE:ARENA -->)[\s\S]*?(<!-- \/LIVE:ARENA -->)/, (_, a, b) => `${a}\n${section(g)}\n${b}`));
}

const cmd = process.argv[2];
if (cmd === 'plan' || cmd === 'draw') {
  let g; try { g = JSON.parse(await readFile(STATE, 'utf8')); } catch { g = fresh(2026); }
  const done = [];
  if (cmd === 'plan') {
    // Every open move, oldest first: Actions may skip a queued run, never a player.
    const open = (await api('/issues?state=open&per_page=100&sort=created&direction=asc')).filter(i => !i.pull_request && /^arena:/i.test(i.title));
    for (const i of open) {
      const move = i.title.match(TITLE)?.[1]?.toLowerCase(), say = move ? play(g, move, i.user.login, i.number) : null;
      const kills = g.players[i.user.login]?.kills ?? 0;
      done.push({ n: i.number, ok: !!say, text: say ? `${say}\n\nYou have taken down ${kills} so far. [See the board](https://github.com/${CFG.user}#overrun-the-readme-edition) and go again.`
        : `That move isn't possible right now: a wall or a wreck is in the way, the pulse is used up, or the title was changed. [Pick another key](https://github.com/${CFG.user}#overrun-the-readme-edition).` });
    }
  }
  await write(g); await writeFile(DONE, JSON.stringify(done));
  console.log(`turn ${g.turn}, wave ${g.wave}, ${done.length} moves`);
} else if (cmd === 'answer') {
  for (const d of JSON.parse(await readFile(DONE, 'utf8'))) {
    await api(`/issues/${d.n}/comments`, 'POST', { body: d.text });
    await api(`/issues/${d.n}`, 'PATCH', { state: 'closed', state_reason: d.ok ? 'completed' : 'not_planned' });
  }
}
