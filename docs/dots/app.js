// The live picture. The same engine that draws the README file places the dots here.
import { render, word, fill, canDraw, levels, PALETTE, COUNT } from './dots.mjs';

const $ = s => document.querySelector(s), S = JSON.parse($('#strings').textContent), calm = matchMedia('(prefers-reduced-motion: reduce)');
const name = $('#name'), user = $('#user'), says = $('.says'), cv = $('canvas'), cx = cv.getContext('2d'), stage = $('.stage');
let days = null, total = 0, shape, W = 0, H = 0, hue = 'tomato', mouse = null, show = 'name', running = false;
const dots = Array.from({ length: COUNT }, () => ({ x: Math.random() * 1200, y: Math.random() * 500, vx: 0, vy: 0, tx: 0, ty: 0, r: 4, tr: 4, lv: 0 }));
const first = () => (name.value.trim() || S.sample), label = () => { const w = first().split(/\s+/)[0]; return w === w.toLowerCase() || w.length < 9 ? w.toUpperCase() : w; };

// Letters the built-in face lacks (Persian, Greek, Japanese, emoji) are read off a hidden canvas.
function letters(t) {
  if (canDraw(t)) return word(t);
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), f = '800 200px Vazirmatn, Bricolage, system-ui, sans-serif';
  g.font = f; const m = g.measureText(t), w = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + 4, h = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 4;
  c.width = w; c.height = h; g.font = f; g.fillText(t, m.actualBoundingBoxLeft + 2, m.actualBoundingBoxAscent + 2);
  const px = g.getImageData(0, 0, w, h).data;
  return fill((x, y) => px[(Math.min(h - 1, y | 0) * w + Math.min(w - 1, x | 0)) * 4 + 3] > 110, w, h);
}
function place() {
  const lv = days ? levels(days) : null;
  dots.forEach((d, i) => { d.lv = lv && i < 371 ? Math.max(0, lv[i]) : 0; });
  if (show === 'year' && days) {
    const narrow = W < 640, cols = narrow ? 27 : 53, p = Math.min((W - 8) / cols, H / (narrow ? 17 : 8));
    dots.forEach((d, i) => { const k = i % 371, c = Math.floor(k / 7), half = narrow && c >= 27 ? 1 : 0; d.tx = W / 2 + (c - half * 27 - (cols - 1) / 2) * p; d.ty = H / 2 + (k % 7 - 3) * p + (narrow ? (half * 2 - 1) * p * 4 : 0); d.tr = p * [0.13, 0.25, 0.34, 0.42, 0.47][d.lv]; });
  } else {
    const P = shape.points, mx = Math.max(...P.map(p => Math.abs(p[0]))) + shape.pitch, my = Math.max(...P.map(p => Math.abs(p[1]))) + shape.pitch, k = Math.min(W / 2 / mx, H / 2 / my), sorted = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    // 371 days first, spare dots fill the seats between them.
    const seat = i => (i < 371 ? Math.floor(i * COUNT / 371) : null), used = new Set(dots.map((_, i) => seat(i)).filter(v => v != null)), free = []; for (let r = 0; r < COUNT; r++) if (!used.has(r)) free.push(r);
    dots.forEach((d, i) => { const p = sorted[Math.min(sorted.length - 1, Math.floor((seat(i) ?? free[i - 371]) * sorted.length / COUNT))]; d.tx = W / 2 + p[0] * k; d.ty = H / 2 + p[1] * k; d.tr = shape.pitch * k * 0.43; });
  }
  if (calm.matches) dots.forEach(d => Object.assign(d, { x: d.tx, y: d.ty, r: d.tr, vx: 0, vy: 0 }));
  wake();
}
function paint(t) {
  const q = devicePixelRatio || 1; cx.setTransform(q, 0, 0, q, 0, 0); cx.clearRect(0, 0, W, H); const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--ink'), hot = css.getPropertyValue('--white');
  for (const top of [0, 1]) { cx.fillStyle = top ? hot : ink; cx.beginPath(); for (const d of dots) if ((d.lv === 4 ? 1 : 0) === top) { const y = d.y + (calm.matches ? 0 : Math.sin(t / 620 - d.tx / 130) * Math.min(5, d.r * 0.5)); cx.moveTo(d.x + d.r, y); cx.arc(d.x, y, Math.max(0.5, d.r), 0, 7); } cx.fill(); }
}
function tick(t) {
  if (!running) return;
  for (const d of dots) {
    d.vx += (d.tx - d.x) * 0.045; d.vy += (d.ty - d.y) * 0.045;
    if (mouse) { const x = d.x - mouse.x, y = d.y - mouse.y, q = Math.hypot(x, y) || 1, R = 92; if (q < R) { const f = (1 - q / R) * 7; d.vx += x / q * f; d.vy += y / q * f; } }
    d.vx *= 0.8; d.vy *= 0.8; d.x += d.vx; d.y += d.vy; d.r += (d.tr - d.r) * 0.12;
  }
  paint(t); requestAnimationFrame(tick);
}
function wake() { if (calm.matches) return paint(0); if (!running) { running = true; requestAnimationFrame(tick); } }
function size() { const b = cv.getBoundingClientRect(), q = devicePixelRatio || 1; W = b.width; H = b.height; cv.width = W * q; cv.height = H * q; place(); }

function snippets() {
  const n = first().replace(/["\\`<>]/g, '');
  $('#yml').textContent = `name: Dots
on:
  schedule: [{ cron: "23 5 * * *" }]
  workflow_dispatch:
permissions:
  contents: write
jobs:
  draw:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: Mahdi-mortazavi/Mahdi-mortazavi/dots@main
        with:
          name: "${n}"
          color: ${hue}
      - run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add dots
          git diff --cached --quiet || (git commit -m "Draw today" && git push)`;
  $('#md').textContent = `<a href="https://mahdi-mortazavi.github.io/Mahdi-mortazavi/dots/">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="dots/dots-still.svg" />
  <source media="(max-width: 699px)" srcset="dots/dots-phone.svg" />
  <img src="dots/dots.svg" width="100%" alt="${n}, drawn with a year of GitHub contributions" />
</picture>
</a>`;
  const q = new URLSearchParams({ name: first(), ...(user.value.trim() ? { user: user.value.trim() } : {}), color: hue }); history.replaceState(null, '', `?${q}${location.hash}`);
}
function update() { const t = label(); if (!t) return; shape = letters(t); if (!shape) return; show = 'name'; place(); snippets(); }

let ask = 0;
async function load() {
  const u = user.value.trim().replace(/^@/, ''), id = ++ask; days = null; total = 0;
  if (!u) { says.textContent = S.hint; return place(); }
  if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(u)) { says.textContent = S.bad; return place(); }
  says.textContent = S.loading;
  try {
    const r = await fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(u)}?y=last`); if (!r.ok) throw new Error(r.status);
    const j = await r.json(); if (id !== ask) return;
    days = j.contributions.map(d => ({ date: d.date, count: d.count })); total = days.reduce((n, d) => n + d.count, 0);
    says.textContent = S.found.replace('{n}', total.toLocaleString(document.documentElement.lang)); show = 'year'; place(); snippets();
    setTimeout(() => { if (id === ask && show === 'year') { show = 'name'; place(); } }, 2600);
  } catch { if (id === ask) { says.textContent = S.missing; place(); } }
}
function picture(phone) {
  const next = Object.keys(PALETTE).filter(k => k !== hue && k !== 'bone'), scenes = [{ color: PALETTE[hue], line: S.line, ...shape }];
  if (days) { scenes.push({ color: PALETTE.bone, line: S.year.replace('{n}', total.toLocaleString('en-US')), year: true }); if (total) scenes.push({ color: PALETTE[next[2]], line: S.count, ...word(total.toLocaleString('en-US')) }); } else scenes.push({ color: PALETTE[next[1]], line: S.hello, ...word('HELLO') });
  return render({ title: first(), scenes, days: days ?? [], phone, label: first() });
}
$('#save').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([picture(false)], { type: 'image/svg+xml' })); a.download = 'dots.svg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); says.textContent = S.saved; });
async function copy(text, b) { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = S.copied; } catch { b.textContent = S.select; } setTimeout(() => { b.textContent = was; }, 1800); }
for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', () => copy($(b.dataset.copy).textContent, b));
$('#link').addEventListener('click', e => copy(location.href.split('#')[0], e.currentTarget));
let wait; name.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(update, 90); }); user.addEventListener('change', load); $('form').addEventListener('submit', e => { e.preventDefault(); load(); });
function paintHue(h) { hue = PALETTE[h] ? h : 'tomato'; stage.style.setProperty('--ground', `var(--${hue})`); const i = $(`input[value=${hue}]`); if (i) i.checked = true; }
for (const i of document.querySelectorAll('.hues input')) i.addEventListener('change', () => { paintHue(i.value); snippets(); });
const at = e => { const b = cv.getBoundingClientRect(); mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; }; cv.addEventListener('pointermove', at); cv.addEventListener('pointerleave', () => { mouse = null; });
cv.addEventListener('pointerdown', e => { at(e); if (!calm.matches) for (const d of dots) { const x = d.x - mouse.x, y = d.y - mouse.y, q = Math.hypot(x, y) || 1; d.vx += x / q * 2600 / (q + 60); d.vy += y / q * 2600 / (q + 60); } }); cv.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') mouse = null; });
new IntersectionObserver(([e]) => { if (e.isIntersecting) wake(); else running = false; }).observe(cv); new ResizeObserver(size).observe(cv);

const q = new URLSearchParams(location.search); if (q.get('name')) name.value = q.get('name').slice(0, 40); if (q.get('user')) user.value = q.get('user').slice(0, 39); paintHue(q.get('color') ?? 'tomato');
shape = letters(label()); size(); snippets(); if (user.value) load(); document.fonts?.ready.then(() => { if (!canDraw(label())) update(); });
