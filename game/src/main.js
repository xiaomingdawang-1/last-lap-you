// LAST LAP YOU — every lap you finish comes back as a shadow racer.
// Beat the rivals, beat the you from last lap, cross first.
'use strict';
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; Sfx.ensure(); if (e.key === ' ') e.preventDefault(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
let mouseSteer = 0;
cv.addEventListener('pointermove', e => {
  const r = cv.getBoundingClientRect();
  mouseSteer = ((e.clientX - r.left) / r.width - 0.5) * 2;
});
cv.addEventListener('pointerdown', () => { Sfx.ensure(); if (S.state === 'title' || S.state === 'finish') startRace(); });

const ITEMS = [
  { kind: 'boost', icon: '🚀', name: 'TURBO' },
  { kind: 'shell', icon: '🐢', name: 'SHELL' },
  { kind: 'banana', icon: '🍌', name: 'BANANA' },
  { kind: 'star', icon: '⭐', name: 'STAR' }
];
const RIVAL_DEFS = [
  { name: 'MOMO', color: '#ff2e88', color2: '#ffd76a', skill: 0.94 },
  { name: 'PIXL', color: '#2ee66b', color2: '#ffffff', skill: 0.97 },
  { name: 'NOVA', color: '#7c4dff', color2: '#37e6ff', skill: 1.0 },
  { name: 'BOBA', color: '#ff8a3d', color2: '#7c2d12', skill: 0.91 },
  { name: 'YUKI', color: '#37b6ff', color2: '#ffffff', skill: 0.99 }
];
const S = {
  state: 'title', time: 0, raceTime: 0, lap: 1, lapStart: 0, bestLap: 0,
  position: 6, item: null, countdown: 0, message: '', messageT: 0,
  camX: 0, camY: 0, camAng: 0, hookGhost: null, finishInfo: null,
  player: null, rivals: [], ghosts: [], shells: [], bananas: [], sparks: [],
  recording: [], recordT: 0
};
function gridKart(prog, off, color, color2) {
  const p = Track.at(prog);
  return {
    x: p.x - Math.sin(p.ang) * off, y: p.y + Math.cos(p.ang) * off,
    ang: p.ang, speed: 0, prog, near: Math.round(prog), lap: 1,
    color, color2, boost: 0, spin: 0, star: 0, drift: 0, finished: 0
  };
}
function reset() {
  S.player = gridKart(-26, -34, '#ffd76a', '#ff2e88');
  S.rivals = RIVAL_DEFS.map((d, i) =>
    Object.assign(gridKart(-14 - Math.floor(i / 2) * 26, (i % 2 ? 34 : -34) * (i === 4 ? 0 : 1), d.color, d.color2),
      { name: d.name, skill: d.skill, lane: (i - 2) * 26, wob: i * 1.7 }));
  S.ghosts = []; S.shells = []; S.bananas = []; S.sparks = [];
  S.lap = 1; S.raceTime = 0; S.lapStart = 0; S.bestLap = 0; S.item = null;
  S.recording = []; S.recordT = 0; S.finishInfo = null; S.position = 6;
  // The hook: a shadow of you already waits on the grid beside you.
  const hook = gridKart(-26, 40, '#37e6ff', '#bffbff');
  S.hookGhost = { lap: 3, pos: hook, samples: null, t: 0 };
  S.ghosts = [S.hookGhost];
  updateCam(1);
}
function startRace() {
  reset();
  S.state = 'count'; S.countdown = 3.2; S.hookGhost = null; S.ghosts = [];
  S.message = ''; Sfx.ensure();
}
function say(text, dur) { S.message = text; S.messageT = dur || 2.2; }
function updateCam(snap) {
  const p = S.player;
  const tx = p.x + Math.cos(p.ang) * 60, ty = p.y + Math.sin(p.ang) * 60;
  if (snap) { S.camX = tx; S.camY = ty; S.camAng = p.ang; return; }
  S.camX += (tx - S.camX) * 0.12; S.camY += (ty - S.camY) * 0.12;
  let d = p.ang - S.camAng;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  S.camAng += d * 0.09;
}
function progressOf(k) { // total progress in samples incl. laps
  return (k.lap - 1) * Track.SAMPLES + k.prog;
}
function stepPlayer(dt) {
  const p = S.player;
  const up = keys['arrowup'] || keys['w'], down = keys['arrowdown'] || keys['s'];
  const left = keys['arrowleft'] || keys['a'], right = keys['arrowright'] || keys['d'];
  const driftKey = keys['shift'];
  const near = Track.nearest(p.x, p.y, p.near);
  p.near = near.i;
  const offTrack = near.dist > Track.HALF_W;
  const maxSpeed = (p.boost > 0 ? 640 : 470) * (offTrack && p.star <= 0 ? 0.45 : 1);
  if (p.spin > 0) { p.spin -= dt; p.ang += dt * 11; p.speed *= Math.pow(0.12, dt); }
  else {
    if (up) p.speed += 340 * dt;
    if (down) p.speed -= (p.speed > 0 ? 520 : 180) * dt;
    p.speed -= p.speed * 0.55 * dt;
    p.speed = Math.max(-130, Math.min(maxSpeed, p.speed));
    let steer = (left ? -1 : 0) + (right ? 1 : 0);
    if (!steer && Math.abs(mouseSteer) > 0.55) steer = Math.sign(mouseSteer) * 0.7;
    const grip = driftKey && Math.abs(p.speed) > 220 ? 1.75 : 1.15;
    p.ang += steer * grip * dt * Math.min(1, Math.abs(p.speed) / 200) * Math.sign(p.speed || 1);
    if (driftKey && steer && Math.abs(p.speed) > 220) {
      p.drift += dt;
      for (let i = 0; i < 3; i++) S.sparks.push({
        x: p.x - Math.cos(p.ang) * 34 + (Math.random() - 0.5) * 30,
        y: p.y - Math.sin(p.ang) * 34 + (Math.random() - 0.5) * 30,
        life: 0.5, color: p.drift > 1 ? '#ff2e88' : '#37e6ff'
      });
    } else if (p.drift > 0) {
      if (p.drift > 0.55) { p.boost = Math.max(p.boost, p.drift > 1.1 ? 1.1 : 0.6); Sfx.boost(); say('DRIFT BOOST!', 1); }
      p.drift = 0;
    }
  }
  p.boost = Math.max(0, p.boost - dt); p.star = Math.max(0, p.star - dt);
  p.x += Math.cos(p.ang) * p.speed * dt;
  p.y += Math.sin(p.ang) * p.speed * dt;
  // lap progress with wrap handling (shortcut jumps forward count too)
  let delta = near.i - p.prog;
  if (delta < -Track.SAMPLES / 2) delta += Track.SAMPLES;
  if (delta > Track.SAMPLES / 2) delta -= Track.SAMPLES;
  if (Math.abs(delta) < 160) p.prog += delta; else p.prog = near.i;
  if (p.prog >= Track.SAMPLES) { p.prog -= Track.SAMPLES; completeLap(); }
  if (p.prog < -40) p.prog = -40;
  // boost pads
  for (const pad of Track.boostPads) {
    const q = Track.at(pad.prog);
    const x = q.x - Math.sin(q.ang) * pad.off, y = q.y + Math.cos(q.ang) * pad.off;
    if (Math.hypot(p.x - x, p.y - y) < 44 && p.boost <= 0.2) { p.boost = 0.9; Sfx.boost(); }
  }
  // item boxes
  for (const box of Track.itemBoxes) {
    if (box.taken > S.time || S.item) continue;
    const q = Track.at(box.prog);
    const x = q.x - Math.sin(q.ang) * box.off, y = q.y + Math.cos(q.ang) * box.off;
    if (Math.hypot(p.x - x, p.y - y) < 46) {
      box.taken = S.time + 6;
      S.item = ITEMS[Math.floor(Math.random() * ITEMS.length)];
      Sfx.pickup(); say(S.item.name + '!  SPACE to use', 1.6);
    }
  }
  if ((keys[' '] || keys['e']) && S.item) useItem();
  // record this lap for the shadow racer
  S.recordT += dt;
  if (S.recordT > 0.08) {
    S.recordT = 0;
    S.recording.push({ t: S.raceTime - S.lapStart, x: p.x, y: p.y, ang: p.ang });
  }
  Sfx.engine(Math.abs(p.speed) / 640, S.state === 'race');
}
function completeLap() {
  const lapTime = S.raceTime - S.lapStart;
  if (S.lap >= 1 && lapTime > 5) {
    if (!S.bestLap || lapTime < S.bestLap) S.bestLap = lapTime;
    // last lap's you joins the race as a shadow
    S.ghosts.push({ lap: S.lap, samples: S.recording.slice(), t: 0, pos: null });
  }
  S.recording = []; S.lapStart = S.raceTime; S.lap++;
  if (S.lap > 3) return finishRace();
  Sfx.lap();
  say(S.lap === 3 ? 'FINAL LAP — outrun yourself!' : 'LAP ' + S.lap + ' — LAP-' + (S.lap - 1) + ' YOU is on track!', 2.6);
}
function useItem() {
  const p = S.player, it = S.item; S.item = null;
  if (it.kind === 'boost') { p.boost = 1.6; Sfx.boost(); }
  if (it.kind === 'star') { p.star = 5; p.boost = Math.max(p.boost, 1); Sfx.fanfare(); say('STAR POWER!', 1.4); }
  if (it.kind === 'shell') {
    S.shells.push({ x: p.x + Math.cos(p.ang) * 50, y: p.y + Math.sin(p.ang) * 50, ang: p.ang, speed: 720, life: 4, near: p.near });
    Sfx.shell();
  }
  if (it.kind === 'banana') {
    S.bananas.push({ x: p.x - Math.cos(p.ang) * 52, y: p.y - Math.sin(p.ang) * 52, ang: p.ang });
    Sfx.pickup();
  }
}
function stepRival(r, dt) {
  if (r.spin > 0) { r.spin -= dt; r.ang += dt * 11; r.speed *= Math.pow(0.12, dt); }
  else {
    const rubber = Math.max(-0.06, Math.min(0.09, (progressOf(S.player) - progressOf(r)) * 0.00004));
    const target = 452 * r.skill * (1 + rubber);
    r.speed += Math.min(300 * dt, target - r.speed);
  }
  r.prog += (r.speed * dt) / (Track.total / Track.SAMPLES);
  if (r.prog >= Track.SAMPLES) { r.prog -= Track.SAMPLES; r.lap++; if (r.lap > 3 && !r.finished) r.finished = S.raceTime; }
  const lane = r.lane + Math.sin(S.time * 0.5 + r.wob) * 30;
  const q = Track.at(r.prog);
  r.x = q.x - Math.sin(q.ang) * lane; r.y = q.y + Math.cos(q.ang) * lane; r.ang = q.ang;
  // rival item chaos: occasional banana drops
  if (Math.random() < dt * 0.012 && S.bananas.length < 14)
    S.bananas.push({ x: r.x - Math.cos(r.ang) * 52, y: r.y - Math.sin(r.ang) * 52, ang: r.ang });
}
function stepHazards(dt) {
  for (const sh of S.shells) {
    sh.life -= dt;
    const near = Track.nearest(sh.x, sh.y, sh.near); sh.near = near.i;
    const q = Track.at(near.i + 26);
    const want = Math.atan2(q.y - sh.y, q.x - sh.x);
    let d = want - sh.ang;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    sh.ang += Math.max(-2.6 * dt, Math.min(2.6 * dt, d));
    sh.x += Math.cos(sh.ang) * sh.speed * dt;
    sh.y += Math.sin(sh.ang) * sh.speed * dt;
    for (const r of S.rivals)
      if (Math.hypot(r.x - sh.x, r.y - sh.y) < 42 && r.spin <= 0) { r.spin = 1.4; sh.life = 0; Sfx.hit(); say('SHELL HIT ' + r.name + '!', 1.6); }
  }
  S.shells = S.shells.filter(s => s.life > 0);
  const hitBanana = k => {
    for (const bn of S.bananas)
      if (Math.hypot(k.x - bn.x, k.y - bn.y) < 36) { bn.dead = true; return true; }
    return false;
  };
  if (S.player.star <= 0 && S.player.spin <= 0 && hitBanana(S.player)) { S.player.spin = 1.2; Sfx.hit(); say('BANANA! You spin once.', 1.6); }
  for (const r of S.rivals)
    if (r.spin <= 0 && hitBanana(r)) { r.spin = 1.3; say(r.name + ' slipped!', 1.4); }
  S.bananas = S.bananas.filter(b => !b.dead);
  for (const sp of S.sparks) sp.life -= dt * 1.6;
  S.sparks = S.sparks.filter(s => s.life > 0);
}
function stepGhosts(dt) {
  for (const gh of S.ghosts) {
    if (!gh.samples || !gh.samples.length) continue;
    gh.t = S.raceTime - S.lapStart;
    const sm = gh.samples;
    let lo = 0, hi = sm.length - 1;
    if (gh.t >= sm[hi].t) { gh.pos = sm[hi]; continue; }
    while (lo < hi) { const mid = (lo + hi) >> 1; (sm[mid].t < gh.t) ? lo = mid + 1 : hi = mid; }
    const b = sm[lo], a = sm[Math.max(0, lo - 1)];
    const f = b.t > a.t ? (gh.t - a.t) / (b.t - a.t) : 0;
    gh.pos = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, ang: b.ang };
  }
}
function finishRace() {
  const ahead = S.rivals.filter(r => progressOf(r) > progressOf(S.player)).length;
  S.position = ahead + 1;
  const rating = S.position === 1 ? 'S' : S.position === 2 ? 'A' : S.position === 3 ? 'B' : S.position <= 5 ? 'C' : 'D';
  S.finishInfo = { position: S.position, rating, time: S.raceTime, best: S.bestLap };
  S.state = 'finish'; Sfx.fanfare(); Sfx.engine(0, false);
}
function step(dt) {
  S.time += dt;
  if (S.messageT > 0) S.messageT -= dt;
  if (S.state === 'count') {
    const before = Math.ceil(S.countdown);
    S.countdown -= dt;
    if (Math.ceil(S.countdown) !== before && S.countdown > 0) Sfx.count(false);
    if (S.countdown <= 0) { S.state = 'race'; Sfx.count(true); say('GO! Beat last-lap you!', 1.8); }
    updateCam(false); return;
  }
  if (S.state !== 'race') { updateCam(false); return; }
  S.raceTime += dt;
  stepPlayer(dt);
  for (const r of S.rivals) stepRival(r, dt);
  stepHazards(dt); stepGhosts(dt); updateCam(false);
  S.position = 1 + S.rivals.filter(r => progressOf(r) > progressOf(S.player)).length;
}
function bigText(text, y, size, color) {
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '900 ' + size + 'px system-ui, sans-serif';
  ctx.lineWidth = size / 7; ctx.strokeStyle = 'rgba(10,4,24,0.9)';
  ctx.strokeText(text, 640, y); ctx.fillStyle = color; ctx.fillText(text, 640, y);
  ctx.restore();
}
function overlay() {
  if (S.state === 'title') {
    bigText('LAST LAP YOU', 150, 92, '#ffd76a');
    bigText("THAT'S YOU. YOUR LAST LAP.", 228, 46, '#37e6ff');
    bigText('Every lap you finish comes back as a shadow racer.', 292, 27, '#ffffff');
    bigText('Outrun the rivals. Outrun yourself. Cross first.', 330, 27, '#ffffff');
    bigText('CLICK OR PRESS ENTER TO RACE', 640, 34, '#ff2e88');
    bigText('WASD / arrows drive · SHIFT drift · SPACE item · mouse steers', 684, 22, '#e8e2ff');
  } else if (S.state === 'count') {
    bigText(S.countdown > 0.2 ? Math.ceil(S.countdown) + '' : 'GO!', 330, 150, '#ffd76a');
    bigText('3 laps · items · drift boost · neon shortcut', 430, 28, '#ffffff');
  } else if (S.state === 'finish' && S.finishInfo) {
    const f = S.finishInfo;
    ctx.fillStyle = 'rgba(10,4,24,0.55)'; ctx.fillRect(0, 0, 1280, 720);
    bigText(f.position === 1 ? '🏆 YOU WIN!' : 'FINISH ' + f.position + (['st', 'nd', 'rd'][f.position - 1] || 'th'), 210, 84, '#ffd76a');
    bigText('RATING  ' + f.rating, 310, 64, '#37e6ff');
    bigText('TIME ' + f.time.toFixed(1) + 's   BEST LAP ' + (f.best ? f.best.toFixed(1) + 's' : '—'), 390, 34, '#ffffff');
    bigText(f.position === 1 ? 'Even last-lap you could not catch you.' : 'Last-lap you sends regards. Revenge?', 448, 28, '#ffb3cd');
    bigText('CLICK OR PRESS ENTER — RACE AGAIN', 620, 34, '#ff2e88');
  }
  if (S.messageT > 0 && S.state === 'race')
    bigText(S.message, 120, 40, '#ffffff');
}
addEventListener('keydown', e => {
  if (e.key === 'Enter' && (S.state === 'title' || S.state === 'finish')) startRace();
});
// Screenshot staging: real renders of the game in its three beats.
function stageShot(kind) {
  reset();
  if (kind === 'start') { S.state = 'title'; return; }
  // mid-race: lap 2, shadow of lap-1 you alongside, item in hand, boost on
  S.state = 'race'; S.lap = 2; S.raceTime = 74.6; S.lapStart = 38.2; S.bestLap = 36.4;
  S.position = 2; S.item = ITEMS[0];
  const p = Track.at(196);
  Object.assign(S.player, { x: p.x, y: p.y, ang: p.ang, speed: 560, prog: 196, near: 196, boost: 0.8 });
  const g = Track.at(204);
  S.ghosts = [{ lap: 1, samples: null, pos: { x: g.x - Math.sin(g.ang) * 46, y: g.y + Math.cos(g.ang) * 46, ang: g.ang } }];
  S.hookGhost = S.ghosts[0];
  S.rivals.forEach((r, i) => {
    const q = Track.at(196 + [26, -18, 48, -44, 70][i]);
    const off = [-40, 38, -30, 20, 44][i];
    Object.assign(r, { x: q.x - Math.sin(q.ang) * off, y: q.y + Math.cos(q.ang) * off, ang: q.ang, prog: 196, lap: 2 });
  });
  S.bananas = [{ x: p.x + Math.cos(p.ang) * 130, y: p.y + Math.sin(p.ang) * 130, ang: p.ang }];
  say('LAP 2 — LAP-1 YOU is on track!', 9);
  updateCam(1);
  if (kind === 'end') {
    S.lap = 3; S.position = 1;
    S.finishInfo = { position: 1, rating: 'S', time: 108.4, best: 34.9 };
    S.state = 'finish';
  }
}
reset();
if (SHOT) stageShot(SHOT === 'play' ? 'play' : SHOT === 'end' ? 'end' : 'start');
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!SHOT) step(dt); else S.time += dt;
  Render.draw(ctx, S);
  overlay();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
