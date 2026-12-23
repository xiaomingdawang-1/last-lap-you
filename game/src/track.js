// Sunset Bay circuit: a closed spline with a neon shortcut cut.
'use strict';
const Track = (() => {
  // Control points of the racing loop (world units, y down).
  const CTRL = [
    [0, -520], [420, -500], [700, -300], [640, -40], [820, 180],
    [700, 460], [340, 560], [60, 420], [-160, 620], [-560, 560],
    [-780, 260], [-620, -60], [-800, -340], [-460, -540], [-160, -380]
  ];
  const SAMPLES = 720;
  const pts = [];
  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
    ];
  }
  for (let i = 0; i < SAMPLES; i++) {
    const u = (i / SAMPLES) * CTRL.length;
    const k = Math.floor(u), t = u - k, n = CTRL.length;
    const [x, y] = catmull(CTRL[(k - 1 + n) % n], CTRL[k % n], CTRL[(k + 1) % n], CTRL[(k + 2) % n], t);
    pts.push({ x, y, ang: 0, len: 0 });
  }
  let total = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const a = pts[i], b = pts[(i + 1) % SAMPLES];
    a.ang = Math.atan2(b.y - a.y, b.x - a.x);
    total += Math.hypot(b.x - a.x, b.y - a.y);
    a.len = total;
  }
  const HALF_W = 92; // half track width
  function at(progress) { // progress in samples, wraps
    const i = ((Math.floor(progress) % SAMPLES) + SAMPLES) % SAMPLES;
    const j = (i + 1) % SAMPLES, f = progress - Math.floor(progress);
    return {
      x: pts[i].x + (pts[j].x - pts[i].x) * f,
      y: pts[i].y + (pts[j].y - pts[i].y) * f,
      ang: pts[i].ang
    };
  }
  function nearest(x, y, hint) { // search near hint index, return {i, dist, side}
    let best = hint, bd = 1e18;
    for (let d = -90; d <= 90; d++) {
      const i = ((hint + d) % SAMPLES + SAMPLES) % SAMPLES;
      const dx = x - pts[i].x, dy = y - pts[i].y, q = dx * dx + dy * dy;
      if (q < bd) { bd = q; best = i; }
    }
    const p = pts[best];
    const side = Math.sign((x - p.x) * -Math.sin(p.ang) + (y - p.y) * Math.cos(p.ang)) || 1;
    return { i: best, dist: Math.sqrt(bd), side };
  }
  // Item boxes and boost pads placed along the lap (progress, lateral offset).
  const itemBoxes = [];
  for (let s = 60; s < SAMPLES; s += 72) {
    itemBoxes.push({ prog: s, off: -42, taken: 0 }, { prog: s + 8, off: 0, taken: 0 }, { prog: s + 16, off: 42, taken: 0 });
  }
  const boostPads = [150, 330, 512, 668].map(p => ({ prog: p, off: (p % 3 - 1) * 34 }));
  // Shortcut: a glowing cut across the infield near samples 300..392.
  const shortcut = { from: 296, to: 396 };
  const trees = [], lamps = [], houses = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    const p = at(rnd() * SAMPLES), side = rnd() < 0.5 ? -1 : 1, d = HALF_W + 60 + rnd() * 420;
    trees.push({ x: p.x - Math.sin(p.ang) * d * side, y: p.y + Math.cos(p.ang) * d * side, s: 0.45 + rnd() * 0.6, hue: rnd() });
  }
  for (let i = 0; i < SAMPLES; i += 36) {
    const p = pts[i];
    lamps.push({ x: p.x - Math.sin(p.ang) * (HALF_W + 16), y: p.y + Math.cos(p.ang) * (HALF_W + 16) });
    lamps.push({ x: p.x + Math.sin(p.ang) * (HALF_W + 16), y: p.y - Math.cos(p.ang) * (HALF_W + 16) });
  }
  for (let i = 0; i < 34; i++) {
    const p = at(rnd() * SAMPLES), side = rnd() < 0.5 ? -1 : 1, d = HALF_W + 240 + rnd() * 380;
    houses.push({ x: p.x - Math.sin(p.ang) * d * side, y: p.y + Math.cos(p.ang) * d * side, w: 46 + rnd() * 50, h: 34 + rnd() * 40, lit: rnd() });
  }
  return { pts, SAMPLES, HALF_W, total, at, nearest, itemBoxes, boostPads, shortcut, trees, lamps, houses };
})();
