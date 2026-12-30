// Overrun, the README edition: one ship, shared by everyone who visits. Turn based.
// Every drone steps toward the ship after each move; drones that meet, crash.
import { sheet, nf, GEO, HUE, INK, BONE } from './lib-type.mjs';

export const COLS = 13, ROWS = 7;
export const MOVES = {
  'up-left': [-1, -1], up: [0, -1], 'up-right': [1, -1], left: [-1, 0], stay: [0, 0], right: [1, 0],
  'down-left': [-1, 1], down: [0, 1], 'down-right': [1, 1], pulse: null, jump: null,
};
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const inside = ([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const rng = seed => { let s = (seed * 48271 + 11) % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; };

function spawn(g, rand) {
  g.ship = [6, 3]; g.wrecks = []; g.drones = []; g.pulse = 1;
  while (g.drones.length < Math.min(24, 4 + g.wave * 2)) {
    const c = [Math.floor(rand() * COLS), Math.floor(rand() * ROWS)];
    if (Math.max(Math.abs(c[0] - 6), Math.abs(c[1] - 3)) >= 3 && !g.drones.some(o => same(o, c))) g.drones.push(c);
  }
}
export function fresh(seed = 1) {
  const g = { turn: 0, wave: 1, score: 0, over: false, best: { score: 0, wave: 1 }, players: {}, log: [], last: null };
  spawn(g, rng(seed)); return g;
}

/** Drones step, crash and maybe catch the ship. Returns where each one went. */
function chase(ship, drones, wrecks) {
  const to = drones.map(([x, y]) => [x + Math.sign(ship[0] - x), y + Math.sign(ship[1] - y)]);
  const hit = to.map((c, i) => wrecks.some(w => same(w, c)) || to.some((o, j) => j !== i && same(o, c)));
  return { to, hit, caught: to.some(c => same(c, ship)) };
}
/** Moves that end the turn alive, for the marks on the board. */
export function safe(g) {
  return Object.entries(MOVES).filter(([, v]) => v).filter(([, v]) => {
    const c = [g.ship[0] + v[0], g.ship[1] + v[1]];
    return inside(c) && !g.wrecks.some(w => same(w, c)) && !g.drones.some(o => same(o, c)) && !chase(c, g.drones, g.wrecks).caught;
  }).map(([k]) => k);
}

/** Plays one move in place. Returns a sentence about it, or null if it is not allowed. */
export function play(g, move, user, seed) {
  if (!(move in MOVES)) return null;
  const rand = rng(seed);
  if (g.over) { g.over = false; g.wave = 1; g.score = 0; spawn(g, rand); }
  const from = [...g.ship]; let drones = g.drones.map(d => [...d]), kills = 0, blast = [];
  if (move === 'pulse') {
    if (!g.pulse) return null;
    g.pulse = 0;
    blast = drones.filter(d => Math.max(Math.abs(d[0] - from[0]), Math.abs(d[1] - from[1])) <= 2);
    drones = drones.filter(d => !blast.includes(d)); kills += blast.length;
  } else if (move === 'jump') {
    const free = [];
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (![...drones, ...g.wrecks, from].some(c => same(c, [x, y]))) free.push([x, y]);
    g.ship = free[Math.floor(rand() * free.length)];
  } else {
    const c = [from[0] + MOVES[move][0], from[1] + MOVES[move][1]];
    if (!inside(c) || g.wrecks.some(w => same(w, c))) return null;
    g.ship = c;
  }
  const rammed = drones.some(d => same(d, g.ship)), r = chase(g.ship, drones, g.wrecks), crashes = [];
  g.last = { from, to: [...g.ship], move, by: user, drones: drones.map((d, i) => [d, r.to[i], r.hit[i] ? 1 : 0]), blast, old: g.wrecks.map(w => [...w]) };
  g.drones = drones.filter((_, i) => (r.hit[i] ? (kills++, crashes.some(c => same(c, r.to[i])) || crashes.push(r.to[i]), false) : true)).map(d => [d[0] + Math.sign(g.ship[0] - d[0]), d[1] + Math.sign(g.ship[1] - d[1])]);
  for (const c of crashes) if (!g.wrecks.some(w => same(w, c))) g.wrecks.push(c);
  g.turn++; g.score += kills;
  const p = (g.players[user] ??= { kills: 0, moves: 0 }); p.kills += kills; p.moves++;
  let say = `${{ pulse: 'Pulse fired', jump: 'Jumped', stay: 'Held position' }[move] ?? `Moved ${move.replace('-', ' and ')}`}. ${kills ? `${kills} drone${kills > 1 ? 's' : ''} down.` : 'No drones down.'}`;
  if (rammed || r.caught) { g.over = true; say += ` The ship was caught on wave ${g.wave}. The next move starts a new run.`; }
  g.best = { score: Math.max(g.best.score, g.score), wave: Math.max(g.best.wave, g.wave) };
  if (!g.over && !g.drones.length) { g.wave++; g.best.wave = Math.max(g.best.wave, g.wave); spawn(g, rand); g.last = null; say += ` Wave ${g.wave - 1} cleared. Wave ${g.wave} is here.`; }
  g.log = [{ user, move, kills }, ...g.log].slice(0, 5);
  return say;
}

/** The board. It replays the last turn on a loop, so a visitor sees what just happened. */
export function board(g, mode) {
  const { W, P, wide } = GEO[mode], T = sheet(), C = wide ? 96 : 54, X = wide ? W - P - COLS * C : (W - COLS * C) / 2, Y = wide ? 44 : 214;
  const H = Y + ROWS * C + (wide ? 44 : 34), at = ([x, y]) => [X + x * C + C / 2, Y + y * C + C / 2], tr = c => at(c).join(' ');
  const L = g.last, DUR = 4.5, KT = '0;.16;.34;1', KS = '0 0 1 1;.7 0 .15 1;0 0 1 1';
  const slide = (a, b) => (same(a, b) ? '' : `<animateTransform attributeName="transform" type="translate" values="${tr(a)};${tr(a)};${tr(b)};${tr(b)}" keyTimes="${KT}" calcMode="spline" keySplines="${KS}" dur="${DUR}s" repeatCount="indefinite"/>`);
  const vanish = '<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.33;.36;1" dur="4.5s" repeatCount="indefinite"/>';
  let grid = '';
  const ok = g.over ? [] : safe(g).map(k => [g.ship[0] + MOVES[k][0], g.ship[1] + MOVES[k][1]]);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const [cx, cy] = at([x, y]), good = ok.some(c => same(c, [x, y])) && !same([x, y], g.ship);
    grid += good ? `<circle cx="${cx}" cy="${cy}" r="${C * 0.2}" fill="none" stroke="${INK}" stroke-width="${wide ? 5 : 4}" class="k"/>` : `<circle cx="${cx}" cy="${cy}" r="${wide ? 4 : 3}" fill="${INK}" opacity=".35"/>`;
  }
  const drone = (inner = '') => `${inner}<circle r="${C * 0.31}" fill="${INK}"/><circle r="${C * 0.1}" fill="${HUE.overrun}"/>`;
  const wreck = c => { const q = C * 0.24; return `<path transform="translate(${tr(c)})" d="M${-q} ${-q}L${q} ${q}M${q} ${-q}L${-q} ${q}" stroke="${INK}" stroke-width="${C * 0.13}" stroke-linecap="round"/>`; };
  let bits = '';
  if (L) {
    for (const [a, b, hit] of L.drones) bits += `<g transform="translate(${tr(b)})"${hit ? ' opacity="0"' : ''}>${drone(slide(a, b) + (hit ? vanish : ''))}</g>`;
    for (const c of L.blast) bits += `<g transform="translate(${tr(c)})" opacity="0">${drone('<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.12;.18;1" dur="4.5s" repeatCount="indefinite"/>')}</g>`;
    const boom = (c, r, k0) => `<circle cx="${at(c)[0]}" cy="${at(c)[1]}" r="0" fill="none" stroke="#FFFFFF" stroke-width="${C * 0.12}"><animate attributeName="r" values="0;0;${r};${r}" keyTimes="0;${k0};${k0 + 0.16};1" dur="${DUR}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;${k0};${k0 + 0.16};1" dur="${DUR}s" repeatCount="indefinite"/></circle>`;
    for (const c of g.wrecks.filter(w => !L.old.some(o => same(o, w)))) bits += `<g>${wreck(c)}<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.33;.36;1" dur="${DUR}s" repeatCount="indefinite"/></g>${boom(c, C * 0.9, 0.33)}`;
    bits += L.old.map(wreck).join('');
    if (L.move === 'pulse') bits += boom(L.from, C * 2.6, 0.06);
  } else bits += g.drones.map(c => `<g transform="translate(${tr(c)})">${drone()}</g>`).join('') + g.wrecks.map(wreck).join('');
  const s = C * 0.4, ang = L && L.move !== 'jump' && !same(L.from, L.to) ? Math.atan2(L.to[1] - L.from[1], L.to[0] - L.from[0]) * 180 / Math.PI + 90 : 0;
  const ship = `<g transform="translate(${tr(g.ship)})">${L ? slide(L.from, L.to) : ''}<g transform="rotate(${ang.toFixed(0)})"><path d="M0 ${-s}L${s * 0.85} ${s * 0.8}L0 ${s * 0.4}L${-s * 0.85} ${s * 0.8}Z" fill="${g.over ? HUE.name : '#FFFFFF'}" stroke="${INK}" stroke-width="${C * 0.06}" stroke-linejoin="round"/></g></g>`;
  const left = `${g.drones.length} drone${g.drones.length === 1 ? '' : 's'} left`;
  const side = wide
    ? T.text(P, 122, g.over ? 'Caught.' : `Wave ${g.wave}`, 72, { bold: true }) + T.text(P, 176, g.over ? 'Any move restarts' : left, 32)
      + T.text(P, 330, nf(g.score), 120, { bold: true }) + T.text(P, 376, 'drones down', 32) + T.text(P, 424, `best run ${nf(g.best.score)}`, 32)
      + T.text(P, H - 92, g.pulse ? 'Pulse ready' : 'Pulse used', 32, { bold: true }) + (g.over ? '' : T.text(P, H - 48, 'Rings are safe', 32))
    : T.text(P, 92, g.over ? 'Caught.' : `Wave ${g.wave}`, 72, { bold: true }) + T.text(W - P, 92, nf(g.score), 84, { bold: true, anchor: 'end' })
      + T.text(P, 138, g.over ? 'Any move restarts' : left, 32) + T.text(W - P, 138, `down, best ${nf(g.best.score)}`, 32, { anchor: 'end' })
      + T.text(P, 184, `${g.pulse ? 'Pulse ready' : 'Pulse used'}.${g.over ? '' : ' Rings are safe.'}`, 32);
  return T.svg(W, H, `<rect width="${W}" height="${H}" rx="28" fill="${HUE.overrun}"/>${grid}${bits}${ship}${side}`, {
    label: `The arena. Wave ${g.wave}, ${left}, ${g.score} drones down in this run, best run ${g.best.score}.${g.over ? ' The ship was caught.' : ` Safe moves: ${safe(g).join(', ') || 'none, use pulse or jump'}.`}`,
    css: '.k{animation:k 1.5s ease-in-out infinite}@keyframes k{50%{opacity:.35}}@media (prefers-reduced-motion:reduce){.k{animation:none}}',
  });
}

/** The keys: a direction pad, hold, pulse and jump. */
export function key(move) {
  const word = move === 'pulse' || move === 'jump', T = sheet(), W = word ? 264 : 128, H = 128, v = MOVES[move];
  const face = word ? T.text(W / 2, 79, move === 'pulse' ? 'Pulse' : 'Jump', 46, { bold: true, anchor: 'middle' })
    : move === 'stay' ? `<circle cx="64" cy="60" r="15" fill="${INK}"/>`
      : `<g transform="translate(64 60) rotate(${Math.atan2(v[1], v[0]) * 180 / Math.PI})" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"><path d="M-24 0H24M4 -21L25 0L4 21"/></g>`;
  return T.svg(W, H, `<rect x="4" y="10" width="${W - 8}" height="114" rx="28" fill="${INK}"/><rect x="4" y="3" width="${W - 8}" height="112" rx="28" fill="${word ? HUE.name : BONE}" stroke="${INK}" stroke-width="4"/>${face}`, { label: move === 'stay' ? 'Hold position' : word ? move : `Move ${move.replace('-', ' and ')}` });
}
