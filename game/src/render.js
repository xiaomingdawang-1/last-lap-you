// Rendering: sunset bay, neon-edged track, karts, ghosts, HUD.
'use strict';
const Render = (() => {
  const W = 1280, H = 720;
  function kart(ctx, k, ghost, lookBack) {
    ctx.save();
    ctx.translate(k.x, k.y); ctx.rotate(k.ang + Math.PI / 2);
    if (ghost) ctx.globalAlpha = 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(3, 6, 30, 40, 0, 0, 7); ctx.fill();
    // wheels
    ctx.fillStyle = '#14141c';
    [[-26, -22], [26, -22], [-28, 20], [28, 20]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.roundRect(x - 8, y - 12, 16, 24, 6); ctx.fill();
    });
    // body
    const body = ghost ? '#37e6ff' : k.color;
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.roundRect(-24, -38, 48, 76, 16); ctx.fill();
    ctx.fillStyle = ghost ? '#bffbff' : k.color2;
    ctx.beginPath(); ctx.roundRect(-15, -44, 30, 26, 10); ctx.fill(); // nose
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.roundRect(-24, 26, 48, 10, 5); ctx.fill(); // rear wing stripe
    // driver
    ctx.fillStyle = ghost ? '#e8feff' : '#ffd9b3';
    ctx.beginPath(); ctx.arc(0, 2, 13, 0, 7); ctx.fill();
    ctx.fillStyle = ghost ? '#37e6ff' : k.color2; // helmet cap
    ctx.beginPath(); ctx.arc(0, lookBack ? 6 : -1, 13.5, Math.PI, 0); ctx.fill();
    if (lookBack) { // eyes turned to camera: the hook
      ctx.fillStyle = '#14141c';
      ctx.beginPath(); ctx.arc(-5, 8, 2.4, 0, 7); ctx.arc(5, 8, 2.4, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  function label(ctx, x, y, text, color) {
    ctx.save();
    ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,4,24,0.85)';
    ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
    ctx.restore();
  }
  function draw(ctx, S) {
    // sunset sky / sea backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2b1055'); sky.addColorStop(0.45, '#7597de');
    sky.addColorStop(0.72, '#ff9a5a'); sky.addColorStop(1, '#ff5e78');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // sun + distant peaks (parallax by heading)
    const px = W / 2 - Math.sin(S.camAng) * 260;
    const sun = ctx.createRadialGradient(px, 300, 10, px, 300, 240);
    sun.addColorStop(0, 'rgba(255,236,170,0.95)'); sun.addColorStop(0.25, 'rgba(255,170,90,0.55)');
    sun.addColorStop(1, 'rgba(255,120,90,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(px, 300, 52, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(43,16,85,0.55)';
    ctx.beginPath(); ctx.moveTo(0, 430);
    for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 430 - 70 - 60 * Math.abs(Math.sin(x * 0.011 + S.camAng * 2)));
    ctx.lineTo(W, 720); ctx.lineTo(0, 720); ctx.fill();

    // world: rotate so the player kart points up-screen
    ctx.save();
    ctx.translate(W / 2, H * 0.62);
    ctx.rotate(-S.camAng - Math.PI / 2);
    ctx.translate(-S.camX, -S.camY);
    const view = 1050;
    // infield grass glow
    ctx.fillStyle = '#1d5c46';
    ctx.beginPath();
    Track.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); ctx.fill();
    // shortcut cut (glowing dirt)
    const a = Track.at(Track.shortcut.from), b = Track.at(Track.shortcut.to);
    ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = 110; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2 + 60, (a.y + b.y) / 2 - 40, b.x, b.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(55,230,255,0.8)'; ctx.lineWidth = 5; ctx.setLineDash([26, 20]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2 + 60, (a.y + b.y) / 2 - 40, b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
    // houses + trees under track edges
    for (const h of Track.houses) {
      if (Math.abs(h.x - S.camX) > view || Math.abs(h.y - S.camY) > view) continue;
      ctx.fillStyle = '#3a2b5c'; ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
      ctx.fillStyle = h.lit > 0.4 ? '#ffd76a' : '#8f7fc9';
      ctx.fillRect(h.x - h.w / 4, h.y - 6, 10, 10); ctx.fillRect(h.x + 6, h.y + 4, 10, 10);
    }
    // track ribbon: neon edges, asphalt, centre dashes
    const ribbon = (width, style) => {
      ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineJoin = 'round';
      ctx.beginPath();
      Track.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.closePath(); ctx.stroke();
    };
    ribbon(Track.HALF_W * 2 + 26, '#ff2e88');
    ribbon(Track.HALF_W * 2 + 14, '#f5f0ff');
    ribbon(Track.HALF_W * 2, '#33334a');
    ribbon(Track.HALF_W * 2 - 30, '#3d3d5c');
    ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 6; ctx.setLineDash([34, 30]);
    ctx.beginPath();
    Track.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    // start/finish checker
    const sf = Track.at(0);
    ctx.save(); ctx.translate(sf.x, sf.y); ctx.rotate(sf.ang);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#14141c' : '#ffffff';
      ctx.fillRect(-14 + r * 14, -Track.HALF_W + c * (Track.HALF_W * 2 / 12), 14, Track.HALF_W * 2 / 12);
    }
    ctx.restore();
    // boost pads
    for (const pad of Track.boostPads) {
      const p = Track.at(pad.prog);
      const x = p.x - Math.sin(p.ang) * pad.off, y = p.y + Math.cos(p.ang) * pad.off;
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.ang);
      ctx.fillStyle = '#37e6ff';
      ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-16, -26); ctx.lineTo(-4, 0); ctx.lineTo(-16, 26); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // item boxes (spinning rainbow cubes)
    for (const box of Track.itemBoxes) {
      if (box.taken > S.time) continue;
      const p = Track.at(box.prog);
      const x = p.x - Math.sin(p.ang) * box.off, y = p.y + Math.cos(p.ang) * box.off;
      if (Math.abs(x - S.camX) > view || Math.abs(y - S.camY) > view) continue;
      const bob = Math.sin(S.time * 4 + box.prog) * 5;
      ctx.save(); ctx.translate(x, y + bob); ctx.rotate(S.time * 2.4 + box.prog);
      const g = ctx.createLinearGradient(-18, -18, 18, 18);
      g.addColorStop(0, '#ff2e88'); g.addColorStop(0.5, '#ffd76a'); g.addColorStop(1, '#37e6ff');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('?', 0, 9); ctx.restore();
    }
    // bananas + shells
    for (const bn of S.bananas) {
      ctx.save(); ctx.translate(bn.x, bn.y); ctx.rotate(bn.ang);
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(0, 0, 13, 0.4, 2.6); ctx.lineTo(0, 0); ctx.fill();
      ctx.restore();
    }
    for (const sh of S.shells) {
      ctx.fillStyle = '#2ee66b'; ctx.beginPath(); ctx.arc(sh.x, sh.y, 15, 0, 7); ctx.fill();
      ctx.fillStyle = '#eaffea'; ctx.beginPath(); ctx.arc(sh.x - 4, sh.y - 4, 6, 0, 7); ctx.fill();
    }
    // trees + lamps over edges
    for (const t of Track.trees) {
      if (Math.abs(t.x - S.camX) > view || Math.abs(t.y - S.camY) > view) continue;
      ctx.fillStyle = t.hue > 0.75 ? '#ff8fb3' : '#14532d';
      ctx.beginPath(); ctx.arc(t.x, t.y, 26 * t.s, 0, 7); ctx.fill();
      ctx.fillStyle = t.hue > 0.75 ? '#ffb3cd' : '#1f7a44';
      ctx.beginPath(); ctx.arc(t.x - 7 * t.s, t.y - 8 * t.s, 17 * t.s, 0, 7); ctx.fill();
    }
    for (const l of Track.lamps) {
      if (Math.abs(l.x - S.camX) > view || Math.abs(l.y - S.camY) > view) continue;
      const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 46);
      g.addColorStop(0, 'rgba(255,215,106,0.85)'); g.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.y, 46, 0, 7); ctx.fill();
    }
    // rivals, ghosts (past laps of you), player; labels drawn upright later
    const labels = [];
    for (const r of S.rivals) { kart(ctx, r, false, false); labels.push([r.x, r.y, r.name, '#fff']); }
    for (const gh of S.ghosts) {
      if (!gh.pos) continue;
      kart(ctx, gh.pos, true, S.hookGhost === gh);
      labels.push([gh.pos.x, gh.pos.y, 'LAP-' + gh.lap + ' YOU', '#37e6ff']);
    }
    if (S.player.boost > 0) { // boost flames
      ctx.save(); ctx.translate(S.player.x, S.player.y); ctx.rotate(S.player.ang + Math.PI / 2);
      const fl = 34 + Math.random() * 26;
      const g = ctx.createLinearGradient(0, 36, 0, 36 + fl);
      g.addColorStop(0, '#bffbff'); g.addColorStop(0.5, '#37e6ff'); g.addColorStop(1, 'rgba(255,46,136,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-16, 36); ctx.lineTo(0, 36 + fl); ctx.lineTo(16, 36); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    kart(ctx, S.player, false, false);
    labels.push([S.player.x, S.player.y, 'YOU', '#ffd76a']);
    S._labels = labels;
    // drift sparks
    for (const sp of S.sparks) {
      ctx.fillStyle = sp.color; ctx.globalAlpha = Math.max(0, sp.life);
      ctx.beginPath(); ctx.arc(sp.x, sp.y, 4, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.restore();
    // upright name labels in screen space
    const ca = Math.cos(-S.camAng - Math.PI / 2), sa = Math.sin(-S.camAng - Math.PI / 2);
    for (const [x, y, text, color] of (S._labels || [])) {
      const dx = x - S.camX, dy = y - S.camY;
      label(ctx, W / 2 + dx * ca - dy * sa, H * 0.62 + dx * sa + dy * ca - 56, text, color);
    }

    // vignette + speed lines
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,2,24,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    hud(ctx, S);
  }
  function hud(ctx, S) {
    ctx.save();
    ctx.textAlign = 'left';
    // position + lap, big and readable small
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(10,4,24,0.85)';
    const pos = S.position + (['st', 'nd', 'rd'][S.position - 1] || 'th');
    ctx.strokeText(pos, 34, 84); ctx.fillStyle = '#ffd76a'; ctx.fillText(pos, 34, 84);
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.strokeText('LAP ' + Math.min(S.lap, 3) + '/3', 36, 134);
    ctx.fillStyle = '#fff'; ctx.fillText('LAP ' + Math.min(S.lap, 3) + '/3', 36, 134);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.strokeText('TIME ' + S.raceTime.toFixed(1), 36, 172);
    ctx.fillStyle = '#bffbff'; ctx.fillText('TIME ' + S.raceTime.toFixed(1), 36, 172);
    if (S.bestLap) {
      ctx.strokeText('BEST ' + S.bestLap.toFixed(1), 36, 204);
      ctx.fillStyle = '#ffb3cd'; ctx.fillText('BEST ' + S.bestLap.toFixed(1), 36, 204);
    }
    // speed
    ctx.textAlign = 'right';
    ctx.font = '900 54px system-ui, sans-serif';
    const kmh = Math.round(Math.abs(S.player.speed) * 0.55);
    ctx.strokeText(kmh + '', W - 110, H - 34); ctx.fillStyle = '#fff'; ctx.fillText(kmh + '', W - 110, H - 34);
    ctx.font = 'bold 22px system-ui'; ctx.fillText('km/h', W - 34, H - 34);
    // item slot
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(10,4,24,0.65)';
    ctx.beginPath(); ctx.roundRect(W - 118, 28, 84, 84, 16); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = '52px system-ui';
    ctx.fillText(S.item ? S.item.icon : '·', W - 76, 92);
    ctx.font = 'bold 17px system-ui'; ctx.fillStyle = '#fff';
    ctx.fillText(S.item ? 'SPACE' : 'ITEM', W - 76, 134);
    // minimap
    const mx = W - 196, my = H - 216, sc = 0.085;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
    ctx.beginPath();
    Track.pts.forEach((p, i) => i ? ctx.lineTo(mx + p.x * sc, my + p.y * sc) : ctx.moveTo(mx + p.x * sc, my + p.y * sc));
    ctx.closePath(); ctx.stroke();
    for (const r of S.rivals) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(mx + r.x * sc, my + r.y * sc, 5, 0, 7); ctx.fill(); }
    for (const gh of S.ghosts) if (gh.pos) { ctx.fillStyle = '#37e6ff'; ctx.beginPath(); ctx.arc(mx + gh.pos.x * sc, my + gh.pos.y * sc, 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(mx + S.player.x * sc, my + S.player.y * sc, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#14141c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  return { draw, label, W, H };
})();
