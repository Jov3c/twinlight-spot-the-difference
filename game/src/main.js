// Twinlight — spot the difference.
// Two procedurally painted twins sit side by side; the right one carries a
// handful of mutations. Find them all before the timer drains: chain finds
// for combo points, spend hints when stuck, and mind the misclick penalty.

import { LEVELS, twinElements } from './levels.js';
import { SCENE_W, SCENE_H, paintBackdrop, paintElement, paintWeather, paintFinish } from './paint.js';
import * as sfx from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');

// Offscreen scene buffers, one per twin, so the magnifier can zoom real pixels.
const buffers = [document.createElement('canvas'), document.createElement('canvas')];
buffers.forEach((b) => { b.width = SCENE_W; b.height = SCENE_H; });

const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('twinlight:' + key); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('twinlight:' + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

// Three paces for three kinds of hunter: Zen stretches the clock and
// forgives misclicks, Classic is the game as designed, Blitz halves the
// clock, doubles every point and makes a wrong click sting.
const PACES = {
  zen:     { label: 'Zen',     time: 1.8, hints: 5, penalty: 0,  score: 1 },
  classic: { label: 'Classic', time: 1,   hints: 3, penalty: 5,  score: 1 },
  blitz:   { label: 'Blitz',   time: 0.55, hints: 2, penalty: 10, score: 2 },
};
const pace = () => PACES[game.pace] || PACES.classic;

const game = {
  mode: 'menu',           // menu | playing | paused | won | lost
  pace: 'classic',
  levelIndex: 0,
  found: new Set(),
  foundAt: new Map(),     // diff id -> timestamp, drives the ring animation
  score: 0,
  combo: 1,
  streak: 0,
  hints: 3,
  timeLeft: 0,
  hintId: null,
  hintUntil: 0,
  ripples: [],            // misclick X marks {x, y, panel, at}
  floaters: [],           // floating score text {x, y, panel, text, at, good}
  shakeUntil: 0,
  latestFound: null,
  lastTickSecond: -1,
  startedAt: 0,
};

const pointer = { x: -999, y: -999, panel: -1, sceneX: 0, sceneY: 0, lens: false };
const keyboard = { active: false, x: SCENE_W / 2, y: SCENE_H / 2 };

const level = () => LEVELS[game.levelIndex];
const remaining = () => level().diffs.length - game.found.size;

// ---------- level flow ----------

function startLevel(index, shot = null) {
  game.levelIndex = index;
  game.found = new Set();
  game.foundAt = new Map();
  game.score = 0;
  game.combo = 1;
  game.streak = 0;
  game.hints = pace().hints;
  game.timeLeft = Math.round(level().time * pace().time);
  game.hintId = null;
  game.latestFound = null;
  game.ripples = [];
  game.floaters = [];
  game.lastTickSecond = -1;
  game.startedAt = performance.now();
  game.mode = 'playing';
  hideOverlays();
  if (shot) applyShot(shot);
  syncHud();
  announce(`${level().name}. Find ${level().diffs.length} differences.`);
}

function endLevel(won) {
  game.mode = won ? 'won' : 'lost';
  const lv = level();
  let stars = 0;
  if (won) {
    const timeBonus = Math.round(game.timeLeft) * 10;
    game.score += timeBonus;
    const frac = game.timeLeft / lv.time;
    stars = frac > 0.45 ? 3 : frac > 0.2 ? 2 : 1;
    if (game.hints === 3 && stars < 3) stars += 0; // hints already cost points
    const unlocked = Math.max(store.get('unlocked', 1), Math.min(LEVELS.length, game.levelIndex + 2));
    store.set('unlocked', unlocked);
    const starMap = store.get('stars', {});
    starMap[game.levelIndex] = Math.max(starMap[game.levelIndex] || 0, stars);
    store.set('stars', starMap);
    const best = store.get('best', {});
    best[game.levelIndex] = Math.max(best[game.levelIndex] || 0, game.score);
    store.set('best', best);
    sfx.playWin();
  } else {
    sfx.playLose();
  }
  $('endTitle').textContent = won ? `${lv.name} — clear!` : 'Out of light…';
  $('endStars').innerHTML = won
    ? '★★★'.split('').map((s, i) => (i < stars ? s : `<span class="off">${s}</span>`)).join('')
    : '';
  $('endText').innerHTML = won
    ? `All ${lv.diffs.length} differences found with ${formatTime(game.timeLeft)} to spare.<br>` +
      `Score <b>${game.score}</b> · best ${store.get('best', {})[game.levelIndex] || game.score}`
    : `${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden — they are ringed in dashed white.<br>Score <b>${game.score}</b>`;
  $('nextBtn').style.display = won && game.levelIndex < LEVELS.length - 1 ? '' : 'none';
  $('endOv').classList.add('show');
  syncHud();
  announce(won ? 'Level clear.' : 'Time up.');
}

// Screenshot staging: ?shot=cover|night|reef|snow|win poses a real mid-game
// state (same code paths as play, just pre-found differences and a set clock).
// The cover pose also spends a hint, so the pulsing hint ring is on show.
function applyShot(name) {
  const pose = (foundCount, timeLeft, score, combo) => {
    level().diffs.slice(0, foundCount).forEach((d, i) => {
      game.found.add(d.id); game.latestFound = d.id;
      game.foundAt.set(d.id, performance.now() - 4000 - i * 900);
    });
    game.timeLeft = timeLeft;
    game.score = score;
    game.combo = combo;
    game.streak = combo;
  };
  if (name === 'cover') {
    pose(4, 168, 1750, 5);
    const unfound = level().diffs.find((d) => !game.found.has(d.id));
    if (unfound) {
      game.hints = 2;
      game.hintId = unfound.id;
      game.hintUntil = performance.now() + 60000;
    }
    toast(level().diffs[3].label);
  }
  else if (name === 'rainbow') pose(4, 154, 1620, 5);
  else if (name === 'night') pose(3, 96, 1240, 4);
  else if (name === 'reef') pose(4, 88, 1690, 5);
  else if (name === 'snow') pose(2, 121, 980, 3);
  else if (name === 'win') { pose(level().diffs.length, 74, 1980, 6); endLevel(true); }
}

// ---------- marking differences ----------

function markAt(sceneX, sceneY, panel) {
  if (game.mode !== 'playing') return;
  const lv = level();
  const hit = lv.diffs.find((d) =>
    !game.found.has(d.id) &&
    Math.hypot(sceneX - d.x, sceneY - d.y) <= d.r);
  if (hit) {
    game.found.add(hit.id); game.latestFound = hit.id;
    game.foundAt.set(hit.id, performance.now());
    game.combo = Math.min(1 + game.streak, 8);
    const points = 100 * game.combo * pace().score;
    game.streak += 1;
    game.combo = Math.min(1 + game.streak, 8); // HUD shows the next find's multiplier
    game.score += points;
    if (game.hintId === hit.id) game.hintId = null;
    game.floaters.push({ x: hit.x, y: hit.y - hit.r, panel, text: `+${points}`, at: performance.now(), good: true });
    sfx.playFind(game.combo);
    toast(hit.label);
    announce(`Found: ${hit.label}. ${remaining()} left.`);
    if (remaining() === 0) { syncHud(); endLevel(true); return; }
  } else {
    const already = lv.diffs.some((d) => game.found.has(d.id) &&
      Math.hypot(sceneX - d.x, sceneY - d.y) <= d.r);
    if (already) return; // re-clicking a found ring is free
    game.streak = 0;
    game.combo = 1;
    const penalty = pace().penalty;
    game.timeLeft = Math.max(0, game.timeLeft - penalty);
    game.shakeUntil = performance.now() + 320;
    game.ripples.push({ x: sceneX, y: sceneY, panel, at: performance.now() });
    game.floaters.push({ x: sceneX, y: sceneY - 34, panel, text: penalty ? `−${penalty}s` : 'miss', at: performance.now(), good: false });
    sfx.playMiss();
    announce(penalty ? `Not a difference. ${penalty} seconds lost.` : 'Not a difference. Keep hunting.');
    if (game.timeLeft <= 0) { syncHud(); endLevel(false); return; }
  }
  syncHud();
}

function useHint() {
  if (game.mode !== 'playing' || game.hints <= 0) return;
  const unfound = level().diffs.filter((d) => !game.found.has(d.id));
  if (!unfound.length) return;
  game.hints -= 1;
  game.score = Math.max(0, game.score - 150);
  game.hintId = unfound[Math.floor(Math.random() * unfound.length)].id;
  game.hintUntil = performance.now() + 2600;
  sfx.playHint();
  toast('Hint: watch the pulsing ring (−150)');
  syncHud();
}

// ---------- HUD ----------

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function syncHud() {
  const lv = level();
  $('levelName').textContent = `✦ ${lv.name}`;
  $('levelSub').textContent = `Chapter ${game.levelIndex + 1} of ${LEVELS.length} · ${lv.sub} · ${pace().label}`;
  $('scoreV').textContent = game.score;
  $('foundV').textContent = `${game.found.size}/${lv.diffs.length}`;
  $('comboV').textContent = `×${game.combo}`;
  $('comboStat').classList.toggle('hot', game.combo >= 3);
  $('timeV').textContent = formatTime(game.timeLeft);
  $('timeStat').classList.toggle('low', game.mode === 'playing' && game.timeLeft <= 20);
  $('leftN').textContent = `${game.found.size} / ${lv.diffs.length} found · ${remaining()} to go`;
  $('hintN').textContent = game.hints;
  $('hintBtn').disabled = game.hints <= 0 || game.mode !== 'playing';
  $('dots').innerHTML = lv.diffs.map((d) =>
    `<span class="dot${game.found.has(d.id) ? ' found' : ''}">✓</span>`).join('');
}

let toastTimer = 0;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}
function announce(text) { $('status').textContent = text; }

function hideOverlays() {
  ['menuOv', 'endOv', 'pauseOv'].forEach((id) => $(id).classList.remove('show'));
}

function buildPaceRow() {
  document.querySelectorAll('#paceRow .pace').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.pace === game.pace);
    btn.onclick = () => {
      game.pace = btn.dataset.pace;
      store.set('pace', game.pace);
      sfx.playClick();
      buildPaceRow();
      buildLevelGrid();
    };
  });
}

function showMenu() {
  game.mode = 'menu';
  hideOverlays();
  buildPaceRow();
  buildLevelGrid();
  $('menuOv').classList.add('show');
}

function buildLevelGrid() {
  const unlocked = store.get('unlocked', 1);
  const starMap = store.get('stars', {});
  $('levelGrid').innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const locked = i >= unlocked;
    const btn = document.createElement('button');
    btn.className = 'lvl' + (locked ? ' locked' : '');
    btn.style.background = lv.card;
    const stars = starMap[i] ? ' ' + '★'.repeat(starMap[i]) : '';
    btn.innerHTML = `<div class="nm">${locked ? '🔒 ' : ''}${i + 1}. ${lv.name}${stars}</div>` +
      `<div class="mt">${lv.diffs.length} differences · ${formatTime(lv.time * pace().time)}</div>`;
    if (!locked) btn.addEventListener('click', () => { sfx.playClick(); startLevel(i); });
    $('levelGrid').appendChild(btn);
  });
}

// ---------- rendering ----------

function panelRects(w, h) {
  const gap = Math.max(26, w * 0.035);
  const margin = Math.max(18, w * 0.02);
  let pw = (w - margin * 2 - gap) / 2;
  let ph = pw * (SCENE_H / SCENE_W);
  const maxH = h - 26;
  if (ph > maxH) { ph = maxH; pw = ph * (SCENE_W / SCENE_H); }
  const totalW = pw * 2 + gap;
  const x0 = (w - totalW) / 2;
  const y0 = (h - ph) / 2;
  return [
    { x: x0, y: y0, w: pw, h: ph },
    { x: x0 + pw + gap, y: y0, w: pw, h: ph },
  ];
}

function renderScene(buffer, elements, t) {
  const c = buffer.getContext('2d');
  const lv = level();
  paintBackdrop(c, lv, t);
  const sorted = [...elements].sort((a, b) => (a.y + (a.kind === 'cloud' || a.kind === 'sun' || a.kind === 'moon' ? -400 : 0)) -
    (b.y + (b.kind === 'cloud' || b.kind === 'sun' || b.kind === 'moon' ? -400 : 0)));
  for (const el of sorted) paintElement(c, el, t);
  paintWeather(c, lv, t);
  paintFinish(c, lv, t);
}

function drawRing(c, x, y, r, now, foundAt, latest = false) {
  const age = (now - foundAt) / 1000;
  const pop = age < 0.35 ? 1 + Math.sin((age / 0.35) * Math.PI) * 0.35 : 1;
  const breathe = 1 + Math.sin(now / 420) * 0.03;
  const rr = r * pop * breathe;
  c.save();
  if (latest) { // the newest find glows gold so the eye lands on it first
    const g = c.createRadialGradient(x, y, rr * 0.4, x, y, rr * 1.55);
    g.addColorStop(0, 'rgba(255,209,102,0.34)');
    g.addColorStop(1, 'rgba(255,209,102,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, rr * 1.55, 0, Math.PI * 2); c.fill();
  }
  // outer gold dashed halo + solid green ring + white inner keyline:
  // one consistent green/gold language for "found" on both twins
  c.beginPath(); c.arc(x, y, rr + 7, 0, Math.PI * 2);
  c.strokeStyle = latest ? 'rgba(255,209,102,0.95)' : 'rgba(255,209,102,0.55)';
  c.lineWidth = 3; c.setLineDash([7, 7]); c.lineDashOffset = -now / 60; c.stroke();
  c.setLineDash([]);
  c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(20,60,35,0.55)'; c.lineWidth = 10; c.stroke();
  c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2);
  c.strokeStyle = '#3ddc84'; c.lineWidth = 5.5; c.stroke();
  c.beginPath(); c.arc(x, y, rr - 5, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.8; c.stroke();
  // sparkle burst: four-point glints orbiting the ring
  for (let i = 0; i < 4; i++) {
    const a = now / 900 + i * Math.PI / 2;
    const sx = x + Math.cos(a) * (rr + 13), sy = y + Math.sin(a) * (rr + 13);
    const s = 6 + 3 * Math.sin(now / 300 + i * 1.7);
    c.strokeStyle = 'rgba(255,243,207,0.9)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(sx - s, sy); c.lineTo(sx + s, sy);
    c.moveTo(sx, sy - s); c.lineTo(sx, sy + s);
    c.stroke();
  }
  // check badge
  const bx = x + rr * 0.72, by = y - rr * 0.72;
  c.beginPath(); c.arc(bx, by, 15, 0, Math.PI * 2);
  c.fillStyle = '#3ddc84'; c.fill();
  c.lineWidth = 2.5; c.strokeStyle = '#ffd166'; c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = 3.5; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(bx - 7, by); c.lineTo(bx - 2, by + 6); c.lineTo(bx + 8, by - 6);
  c.stroke();
  c.restore();
}

function draw(now) {
  const wrap = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(wrap.width), H = Math.round(wrap.height);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const t = now / 1000;
  const lv = level();
  renderScene(buffers[0], lv.elements, t);
  renderScene(buffers[1], twinElements(lv), t);

  const rects = panelRects(W, H);
  const shake = now < game.shakeUntil ? Math.sin(now / 18) * 5 * ((game.shakeUntil - now) / 320) : 0;

  rects.forEach((rect, panel) => {
    const x = rect.x + shake, y = rect.y;
    // frame + shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
    ctx.beginPath(); ctx.roundRect(x - 5, y - 5, rect.w + 10, rect.h + 10, 18);
    const frameGrad = ctx.createLinearGradient(x, y, x + rect.w, y + rect.h);
    if (panel === 0) { frameGrad.addColorStop(0, '#ffd27a'); frameGrad.addColorStop(1, '#ff8c42'); }
    else { frameGrad.addColorStop(0, '#ff8fab'); frameGrad.addColorStop(1, '#c65d7b'); }
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, rect.w, rect.h, 13);
    ctx.clip();
    ctx.drawImage(buffers[panel], x, y, rect.w, rect.h);
    const sx = rect.w / SCENE_W, sy = rect.h / SCENE_H;
    const toX = (v) => x + v * sx, toY = (v) => y + v * sy;

    // found rings on both twins
    for (const d of lv.diffs) {
      if (game.found.has(d.id)) {
        ctx.save();
        ctx.translate(toX(d.x), toY(d.y));
        ctx.scale(sx, sy);
        drawRing(ctx, 0, 0, Math.max(d.r * 0.82, 30), now, game.foundAt.get(d.id) || now, d.id === game.latestFound);
        ctx.restore();
      } else if (game.mode === 'lost') {
        ctx.save();
        ctx.beginPath(); ctx.arc(toX(d.x), toY(d.y), Math.max(d.r * 0.82, 30) * sx, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]); ctx.stroke();
        ctx.restore();
      }
    }
    // hint pulse on the twin only
    if (panel === 1 && game.hintId && now < game.hintUntil) {
      const d = lv.diffs.find((v) => v.id === game.hintId);
      if (d) {
        const pulse = 1 + Math.sin(now / 130) * 0.16;
        ctx.save();
        ctx.beginPath(); ctx.arc(toX(d.x), toY(d.y), d.r * 1.05 * sx * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
        ctx.beginPath(); ctx.arc(toX(d.x), toY(d.y), d.r * 0.55 * sx * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
      }
    }
    // misclick ripples
    game.ripples = game.ripples.filter((r) => now - r.at < 650);
    for (const r of game.ripples) {
      if (r.panel !== panel) continue;
      const age = (now - r.at) / 650;
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      const cx = toX(r.x), cy = toY(r.y), s = (14 + age * 12) * sx;
      ctx.beginPath();
      ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx + s, cy + s);
      ctx.moveTo(cx + s, cy - s); ctx.lineTo(cx - s, cy + s);
      ctx.stroke();
      ctx.restore();
    }
    // floating score text
    game.floaters = game.floaters.filter((f) => now - f.at < 1150);
    for (const f of game.floaters) {
      if (f.panel !== panel) continue;
      const age = (now - f.at) / 1150;
      ctx.save();
      ctx.globalAlpha = 1 - age * age;
      ctx.font = `900 ${Math.round(30 * sx + 8)}px "Avenir Next","Segoe UI",system-ui,sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,16,50,0.8)';
      const fy = toY(f.y) - age * 44;
      ctx.strokeText(f.text, toX(f.x), fy);
      ctx.fillStyle = f.good ? '#7dffb0' : '#ff8a8a';
      ctx.fillText(f.text, toX(f.x), fy);
      ctx.restore();
    }
    ctx.restore();

    // panel label
    ctx.save();
    ctx.font = '800 13px "Avenir Next","Segoe UI",system-ui,sans-serif';
    ctx.textAlign = 'center';
    const label = panel === 0 ? 'ORIGINAL' : 'THE TWIN';
    const tw = ctx.measureText(label).width + 26;
    ctx.beginPath(); ctx.roundRect(x + rect.w / 2 - tw / 2, y - 15, tw, 26, 13);
    ctx.fillStyle = panel === 0 ? '#ffb84d' : '#ff6b9d';
    ctx.fill();
    ctx.fillStyle = '#2a1430';
    ctx.fillText(label, x + rect.w / 2, y + 3);
    ctx.restore();
  });

  // centre medallion: how many remain, readable at a glance
  const cx = W / 2, cy = rects[0].y + rects[0].h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#241740'; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffb84d'; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = '900 36px "Avenir Next","Segoe UI",system-ui,sans-serif';
  ctx.fillText(game.mode === 'won' ? '✓' : String(remaining()), cx, cy + 6);
  ctx.fillStyle = '#cbb8e8';
  ctx.font = '800 11px "Avenir Next","Segoe UI",system-ui,sans-serif';
  ctx.fillText(game.mode === 'won' ? 'CLEAR' : 'TO FIND', cx, cy + 26);
  ctx.restore();

  // timer bar under the panels
  const barW = rects[1].x + rects[1].w - rects[0].x;
  const barY = rects[0].y + rects[0].h + 14;
  const frac = Math.max(0, Math.min(1, game.timeLeft / lv.time));
  ctx.save();
  ctx.beginPath(); ctx.roundRect(rects[0].x, barY, barW, 9, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(rects[0].x, barY, barW * frac, 9, 5);
  ctx.fillStyle = frac < 0.14 ? '#ff5d5d' : frac < 0.35 ? '#ffb84d' : '#3ddc84';
  ctx.fill();
  ctx.restore();

  // magnifier lens / keyboard crosshair
  if (game.mode === 'playing' && pointer.panel >= 0 && pointer.lens) {
    const rect = rects[pointer.panel];
    const R = 105, zoom = 2.1;
    ctx.save();
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, R, 0, Math.PI * 2);
    ctx.clip();
    const srcW = (R * 2) / zoom / (rect.w / SCENE_W);
    const srcH = (R * 2) / zoom / (rect.h / SCENE_H);
    ctx.drawImage(buffers[pointer.panel],
      pointer.sceneX - srcW / 2, pointer.sceneY - srcH / 2, srcW, srcH,
      pointer.x - R, pointer.y - R, R * 2, R * 2);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, R, 0, Math.PI * 2);
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffd27a'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pointer.x + R * 0.72, pointer.y + R * 0.72);
    ctx.lineTo(pointer.x + R * 1.25, pointer.y + R * 1.25);
    ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.strokeStyle = '#8a5a2b'; ctx.stroke();
    ctx.restore();
  } else if (game.mode === 'playing' && keyboard.active) {
    const rect = rects[0];
    const kx = rect.x + keyboard.x * (rect.w / SCENE_W);
    const ky = rect.y + keyboard.y * (rect.h / SCENE_H);
    ctx.save();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(kx, ky, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(kx - 38, ky); ctx.lineTo(kx - 14, ky);
    ctx.moveTo(kx + 14, ky); ctx.lineTo(kx + 38, ky);
    ctx.moveTo(kx, ky - 38); ctx.lineTo(kx, ky - 14);
    ctx.moveTo(kx, ky + 14); ctx.lineTo(kx, ky + 38);
    ctx.stroke();
    ctx.restore();
  }
}

// ---------- main loop ----------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.mode === 'playing') {
    game.timeLeft -= dt;
    const sec = Math.ceil(game.timeLeft);
    if (sec !== game.lastTickSecond) {
      game.lastTickSecond = sec;
      if (sec <= 10 && sec > 0) sfx.playTick();
      syncHud();
    }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      endLevel(false);
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

// ---------- input ----------

function locate(event) {
  const wrap = canvas.getBoundingClientRect();
  const x = event.clientX - wrap.left, y = event.clientY - wrap.top;
  const rects = panelRects(wrap.width, wrap.height);
  for (let panel = 0; panel < 2; panel++) {
    const r = rects[panel];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return {
        panel, x, y,
        sceneX: ((x - r.x) / r.w) * SCENE_W,
        sceneY: ((y - r.y) / r.h) * SCENE_H,
      };
    }
  }
  return { panel: -1, x, y, sceneX: 0, sceneY: 0 };
}

canvas.addEventListener('pointermove', (event) => {
  const loc = locate(event);
  pointer.x = loc.x; pointer.y = loc.y;
  pointer.panel = loc.panel;
  pointer.sceneX = loc.sceneX; pointer.sceneY = loc.sceneY;
  pointer.lens = event.shiftKey;
  keyboard.active = false;
});
canvas.addEventListener('pointerdown', (event) => {
  const loc = locate(event);
  if (loc.panel >= 0) markAt(loc.sceneX, loc.sceneY, loc.panel);
});
canvas.addEventListener('pointerleave', () => { pointer.panel = -1; });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'shift') pointer.lens = true;
  if (game.mode === 'playing') {
    const step = event.shiftKey ? 6 : 20;
    if (key.startsWith('arrow')) {
      keyboard.active = true;
      if (key === 'arrowleft') keyboard.x = Math.max(0, keyboard.x - step);
      if (key === 'arrowright') keyboard.x = Math.min(SCENE_W, keyboard.x + step);
      if (key === 'arrowup') keyboard.y = Math.max(0, keyboard.y - step);
      if (key === 'arrowdown') keyboard.y = Math.min(SCENE_H, keyboard.y + step);
      event.preventDefault();
    } else if (key === 'enter' || key === ' ') {
      if (keyboard.active) { markAt(keyboard.x, keyboard.y, 0); event.preventDefault(); }
    } else if (key === 'h') useHint();
    else if (key === 'p' || key === 'escape') pauseGame();
    else if (key === 'r') startLevel(game.levelIndex);
    else if (key === 'm') toggleMute();
  } else if (game.mode === 'paused' && (key === 'p' || key === 'escape' || key === 'enter')) {
    resumeGame();
  } else if (key === 'm') toggleMute();
});
window.addEventListener('keyup', (event) => {
  if (event.key.toLowerCase() === 'shift') pointer.lens = false;
});

function pauseGame() {
  if (game.mode !== 'playing') return;
  game.mode = 'paused';
  $('pauseOv').classList.add('show');
}
function resumeGame() {
  if (game.mode !== 'paused') return;
  game.mode = 'playing';
  $('pauseOv').classList.remove('show');
}
function toggleMute() {
  sfx.setMuted(!sfx.isMuted());
  $('muteBtn').textContent = sfx.isMuted() ? '🔇' : '🔊';
}

$('hintBtn').addEventListener('click', useHint);
$('pauseBtn').addEventListener('click', pauseGame);
$('restartBtn').addEventListener('click', () => startLevel(game.levelIndex));
$('levelsBtn').addEventListener('click', showMenu);
$('muteBtn').addEventListener('click', toggleMute);
$('resumeBtn').addEventListener('click', resumeGame);
$('pauseMenuBtn').addEventListener('click', showMenu);
$('againBtn').addEventListener('click', () => startLevel(game.levelIndex));
$('menuBtn').addEventListener('click', showMenu);
$('nextBtn').addEventListener('click', () => startLevel(Math.min(LEVELS.length - 1, game.levelIndex + 1)));

// ---------- boot ----------

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (PACES[store.get('pace', 'classic')]) game.pace = store.get('pace', 'classic');
if (shot === 'menu') {
  game.timeLeft = level().time;
  showMenu();
  syncHud();
} else if (shot === 'night') startLevel(2, 'night');
else if (shot === 'reef') startLevel(5, 'reef');
else if (shot === 'snow') startLevel(4, 'snow');
else if (shot === 'win') startLevel(1, 'win');
else if (shot === 'rainbow') startLevel(8, 'rainbow');
else if (shot === 'cover') startLevel(11, 'cover');
else {
  game.timeLeft = level().time;
  showMenu();
  syncHud();
}
requestAnimationFrame(frame);
