// Rendering: side-view canvas, depth-based darkness, flashlight cone, sonar wireframe, marine snow
'use strict';

const Render = { canvas: null, ctx: null, W: 0, H: 0, light: null, lctx: null };

Render.init = function (canvas) {
  Render.canvas = canvas; Render.ctx = canvas.getContext('2d');
  Render.light = document.createElement('canvas'); Render.lctx = Render.light.getContext('2d');
  Render.resize();
  window.addEventListener('resize', Render.resize);
};
Render.resize = function () {
  Render.W = Render.canvas.width = Render.light.width = window.innerWidth;
  Render.H = Render.canvas.height = Render.light.height = window.innerHeight;
};

Render.darknessAt = function (game, depth) {
  const b = game.world.biome;
  let d = Math.pow(Math.min(1, depth / b.maxDepth), 0.65) * (1.1 - b.visibility * 0.3);
  if (game.world.blackTide > 0) d = Math.max(d, 0.97);
  return Math.min(0.94, Math.max(0, d));
};

function lerpColor(a, b, t) { return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')'; }

Render.draw = function (game) {
  const ctx = Render.ctx, W = Render.W, H = Render.H, world = game.world, p = game.player, cam = game.camera, b = world.biome;
  ctx.save();
  // Background gradient by depth
  const topFrac = Math.max(0, Math.min(1, cam.y / world.height)), botFrac = Math.max(0, Math.min(1, (cam.y + H) / world.height));
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, lerpColor(b.topColor, b.bottomColor, Math.pow(topFrac, 0.8)));
  g.addColorStop(1, lerpColor(b.topColor, b.bottomColor, Math.pow(botFrac, 0.8)));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Sky above surface
  if (cam.y < 0) { ctx.fillStyle = world.storm ? '#2b2f3a' : '#6b8fb3'; ctx.fillRect(0, 0, W, -cam.y); }

  ctx.translate(-cam.x, -cam.y);
  // God rays near the surface
  if (cam.y < 900) {
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 9; i++) {
      const x = cam.x + (i / 9) * W + Math.sin(game.time * 0.3 + i) * 40;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.moveTo(x - 30, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 140, 900); ctx.lineTo(x - 80, 900); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Surface + boat
  ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = cam.x - 20; x < cam.x + W + 20; x += 12) ctx.lineTo(x, Math.sin(x * 0.02 + game.time * 2) * (world.storm ? 9 : 4));
  ctx.stroke();
  Render.boat(ctx, world.boatX, Math.sin(game.time * 1.5) * (world.storm ? 6 : 2), game);
  // Lifeline tether from boat to diver
  ctx.strokeStyle = 'rgba(250,204,21,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(world.boatX + 20, 8); ctx.quadraticCurveTo(world.boatX + (p.x - world.boatX) * 0.3, p.y * 0.5 + 60, p.x, p.y - 10); ctx.stroke(); ctx.setLineDash([]);

  // Marine snow (lit by proximity to player light)
  for (const q of world.particles) {
    if (q.x < cam.x - 10 || q.x > cam.x + W + 10 || q.y < cam.y - 10 || q.y > cam.y + H + 10) continue;
    ctx.fillStyle = 'rgba(220,235,255,' + (q.a * 0.6) + ')'; ctx.fillRect(q.x, q.y, q.r, q.r);
  }

  // Blocks
  for (const bl of world.blocks) {
    if (bl.broken || bl.x > cam.x + W || bl.x + bl.w < cam.x || bl.y > cam.y + H || bl.y + bl.h < cam.y) continue;
    if (bl.type === 'floor') { ctx.fillStyle = b.id === 'trench' ? '#1a1418' : '#3b2f24'; ctx.fillRect(bl.x, bl.y, bl.w, bl.h); ctx.fillStyle = b.id === 'lake' ? '#6b7a3a' : '#5a4a3a'; ctx.fillRect(bl.x, bl.y, bl.w, 6); }
    else if (bl.type === 'rock') { ctx.fillStyle = '#3f4a52'; Render.roundRect(ctx, bl.x, bl.y, bl.w, bl.h, 12); ctx.fill(); ctx.fillStyle = '#556570'; ctx.fillRect(bl.x + 6, bl.y + 4, bl.w - 12, 4); }
    else if (bl.type === 'wreck') { ctx.fillStyle = bl.beam ? '#4a3a2a' : '#5b3a2a'; ctx.fillRect(bl.x, bl.y, bl.w, bl.h); ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 1; ctx.strokeRect(bl.x + 0.5, bl.y + 0.5, bl.w - 1, bl.h - 1); }
    else if (bl.type === 'pillar') { ctx.fillStyle = '#6b6b78'; ctx.fillRect(bl.x, bl.y, bl.w, bl.h); ctx.fillStyle = '#9a9aa8'; ctx.fillRect(bl.x - 6, bl.y, bl.w + 12, 10); }
    else if (bl.type === 'wall') { ctx.fillStyle = '#111'; ctx.fillRect(bl.x, bl.y, bl.w, bl.h); }
  }
  // Wreck labels + arena altar
  ctx.font = '12px monospace'; ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const w of world.wrecks) ctx.fillText(w.label + (w.collapsed ? ' (COLLAPSED)' : ' · integrity ' + Math.max(0, Math.round(w.integrity)) + '%'), w.x, w.y - 6);
  if (world.arena) { ctx.fillStyle = '#4b4b5a'; ctx.fillRect(world.arena.x - 60, world.arena.y - 10, 120, 30); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillText('Flooded Cathedral', world.arena.x - 50, world.arena.y - 260); }

  // Thermal vents
  for (const h of world.hazards) if (h.active) { ctx.fillStyle = 'rgba(255,120,40,0.25)'; ctx.fillRect(h.x - 18, h.y - 220, 36, 220); ctx.fillStyle = '#ff7a2a'; ctx.fillRect(h.x - 12, h.y - 4, 24, 4); }
  // Baits (blood clouds), flares, decoys
  for (const bt of world.baits) { ctx.fillStyle = 'rgba(180,20,30,0.22)'; ctx.beginPath(); ctx.arc(bt.x, bt.y, 30 + (18 - bt.t) * 4, 0, 6.28); ctx.fill(); ctx.fillStyle = '#c33'; ctx.fillRect(bt.x - 6, bt.y - 3, 12, 6); }
  for (const f of world.flares) { ctx.fillStyle = 'rgba(140,255,200,0.12)'; ctx.beginPath(); ctx.arc(f.x, f.y, 200, 0, 6.28); ctx.fill(); ctx.fillStyle = '#9ff'; ctx.fillRect(f.x - 3, f.y - 8, 6, 12); }
  for (const d of world.decoys) { ctx.strokeStyle = 'rgba(250,250,100,0.6)'; ctx.lineWidth = 2; const r = (game.time * 120) % 150; ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 6.28); ctx.stroke(); ctx.fillStyle = '#ff6'; ctx.fillRect(d.x - 4, d.y - 4, 8, 8); }
  // Debris
  ctx.fillStyle = '#5a5a66'; for (const d of world.debris) ctx.fillRect(d.x - d.w / 2, d.y - d.h / 2, d.w, d.h);

  // Loot
  for (const l of world.loot) {
    if (l.picked) continue;
    const t = DATA.TIERS[l.tier];
    const pulse = 0.6 + Math.sin(game.time * 3 + l.x) * 0.25;
    ctx.shadowColor = t.glow; ctx.shadowBlur = 18 * pulse;
    ctx.fillStyle = l.barnacled ? '#8a8a6a' : t.color;
    ctx.beginPath();
    if (l.legendary) { ctx.rect(l.x - 14, l.y - 12, 28, 24); }
    else if (l.locked && !l.opened) { ctx.rect(l.x - 10, l.y - 8, 20, 16); }
    else { ctx.moveTo(l.x, l.y - 9); ctx.lineTo(l.x + 9, l.y); ctx.lineTo(l.x, l.y + 9); ctx.lineTo(l.x - 9, l.y); ctx.closePath(); }
    ctx.fill(); ctx.shadowBlur = 0;
    if (l.locked && !l.opened) { ctx.fillStyle = '#222'; ctx.fillRect(l.x - 3, l.y - 3, 6, 6); }
    if (l.cutting > 0) { ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(l.x, l.y, 18, -1.57, -1.57 + l.cutting * 6.28); ctx.stroke(); }
    const near = Math.hypot(l.x - p.x, l.y - p.y) < 56;
    if (near) { ctx.fillStyle = '#fff'; ctx.font = '12px monospace'; ctx.fillText('[E] ' + l.name + ' · ' + l.weight + 'kg', l.x - 40, l.y - 22); }
  }

  // Creatures
  for (const c of world.creatures) Render.creature(ctx, c, game);
  // Projectiles & beams
  for (const pr of world.projectiles) {
    ctx.strokeStyle = pr.kind === 'torpedo' ? '#f97316' : '#e5e7eb'; ctx.lineWidth = pr.kind === 'torpedo' ? 6 : 2;
    ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x - pr.vx * 1.6, pr.y - pr.vy * 1.6); ctx.stroke();
  }
  for (const bm of world.beams) { ctx.strokeStyle = bm.color; ctx.lineWidth = bm.w * (bm.t * 4); ctx.globalAlpha = Math.min(1, bm.t * 4); ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke(); ctx.globalAlpha = 1; }
  // Bubbles
  for (const bb of world.bubbles) { ctx.strokeStyle = bb.spark ? '#fbbf24' : bb.hot ? 'rgba(255,150,80,0.7)' : 'rgba(200,230,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.r, 0, 6.28); ctx.stroke(); }
  // Silt / ink clouds (world-space)
  for (const ic of world.inkClouds) { const a = Math.min(1, ic.t / ic.max) * (ic.silt ? 0.5 : 0.85); ctx.fillStyle = 'rgba(' + ic.color + ',' + a + ')'; ctx.beginPath(); ctx.arc(ic.x, ic.y, ic.r, 0, 6.28); ctx.fill(); }

  // Floating combat text
  ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
  for (const t of world.texts) { ctx.globalAlpha = Math.min(1, t.t); ctx.fillStyle = '#000'; ctx.fillText(t.text, t.x + 1, t.y + 1); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y); }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  // Salvage drone
  if (p.drone) { ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.ellipse(p.drone.x, p.drone.y, 12, 7, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(p.drone.x + p.facing * 9, p.drone.y, 3, 0, 6.28); ctx.fill(); ctx.strokeStyle = 'rgba(148,163,184,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.drone.x, p.drone.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
  // Player
  Render.diver(ctx, p, game);
  ctx.restore();

  // ---- Darkness + lights ----
  Render.lighting(game);
  // Sonar wireframe
  if (game.effects.sonar > 0) Render.sonar(game);
  // Ink overlay (screen)
  if (game.effects.inkAlpha > 0.01) { ctx.fillStyle = 'rgba(2,0,8,' + (game.effects.inkAlpha * 0.93) + ')'; ctx.fillRect(0, 0, W, H); }
  // Black tide tint
  if (world.blackTide > 0) { ctx.fillStyle = 'rgba(10,5,0,0.35)'; ctx.fillRect(0, 0, W, H); }
  // Effects: hurt, pickup flash, explosion flash, narcosis
  if (p.hurtFlash > 0) { ctx.fillStyle = 'rgba(200,0,0,' + (p.hurtFlash * 0.8) + ')'; ctx.fillRect(0, 0, W, H); }
  if (game.effects.flash > 0) { ctx.fillStyle = 'rgba(255,220,160,' + game.effects.flash + ')'; ctx.fillRect(0, 0, W, H); game.effects.flash = Math.max(0, game.effects.flash - 0.02); }
  if (game.effects.pickupFlash > 0) { ctx.fillStyle = 'rgba(255,215,0,' + (game.effects.pickupFlash * 0.25) + ')'; ctx.fillRect(0, 0, W, H); }
  if (p.narcosis > 0) {
    ctx.fillStyle = 'rgba(120,40,200,' + (0.12 + Math.sin(game.time * 6) * 0.06) + ')'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(251,191,36,0.6)'; ctx.font = 'bold 22px monospace';
    for (let i = 0; i < 6; i++) ctx.fillText('$', (Math.sin(game.time * 1.3 + i * 2) * 0.5 + 0.5) * W, (Math.cos(game.time * 0.9 + i) * 0.5 + 0.5) * H);
  }
  // Visor vignette + glass glare
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.55 + p.panic / 100 * 0.3) + ')');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.beginPath(); ctx.ellipse(W * 0.25, H * 0.15, W * 0.3, H * 0.08, -0.2, 0, 6.28); ctx.fill();
  if (!p.alive) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#f87171'; ctx.font = 'bold 42px monospace'; ctx.textAlign = 'center'; ctx.fillText(p.deathReason.toUpperCase(), W / 2, H / 2); ctx.textAlign = 'left'; }
};

Render.roundRect = function (ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };

Render.boat = function (ctx, x, y, game) {
  const tier = Object.keys(game.save.boat).filter(k => game.save.boat[k]).length;
  const len = 160 + tier * 20;
  ctx.fillStyle = '#7c2d12'; ctx.beginPath(); ctx.moveTo(x - len / 2, y - 6); ctx.lineTo(x + len / 2, y - 6); ctx.lineTo(x + len / 2 - 24, y + 26); ctx.lineTo(x - len / 2 + 24, y + 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d6d3d1'; ctx.fillRect(x - 30, y - 40, 60, 34);
  ctx.fillStyle = '#facc15'; ctx.fillRect(x + 20, y - 60, 6, 54); ctx.fillRect(x + 20, y - 60, 40, 4);
  if (tier >= 3) { ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 70, y - 30, 30, 24); ctx.beginPath(); ctx.arc(x - 55, y - 40, 10, 0, 6.28); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = '12px monospace'; ctx.fillText('THE SEABOUND SPIRIT  [E] extract', x - 70, y - 66);
  // dive platform glow
  ctx.fillStyle = 'rgba(96,165,250,0.25)'; ctx.fillRect(x - 140, y, 280, 60);
};

Render.diver = function (ctx, p, game) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const wr = Math.min(1.2, p.weight / p.capacity);
  const tilt = wr * 0.45 * p.facing; // heavy divers tilt forward
  ctx.rotate(tilt + (p.alive ? 0 : 1.2));
  ctx.scale(p.facing, 1);
  const s = p.suit.tier;
  // tanks
  ctx.fillStyle = '#9ca3af'; ctx.fillRect(-16, -8, 8, 22); if (p.tank.tier >= 2) ctx.fillRect(-22, -6, 6, 18);
  // body
  ctx.fillStyle = s >= 4 ? '#525c6b' : s === 5 ? '#6d28d9' : s === 3 ? '#b45309' : s === 2 ? '#334155' : '#0f172a';
  ctx.beginPath(); ctx.ellipse(0, 4, 11 + s, 16 + s, 0, 0, 6.28); ctx.fill();
  // fins
  ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(-18 + Math.sin(game.time * 9) * 4, 26); ctx.lineTo(0, 22); ctx.fill();
  // helmet
  ctx.fillStyle = s >= 3 ? '#e5e7eb' : '#1e293b'; ctx.beginPath(); ctx.arc(2, -14, 9 + (s >= 3 ? 2 : 0), 0, 6.28); ctx.fill();
  ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(6, -14, 5, 0, 6.28); ctx.fill();
  if (p.suit.stealth && !p.flashlight) { ctx.strokeStyle = 'rgba(147,197,253,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 6.28); ctx.stroke(); }
  // breach sparks
  if (p.breaches > 0) { ctx.fillStyle = '#f87171'; ctx.fillRect(-4, 0, 4, 4); }
  ctx.restore();
  // weapon aim line
  if (p.weapon && p.alive) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(p.aim) * 28, p.y + Math.sin(p.aim) * 28); ctx.stroke();
  }
  if (game.effects.swing) { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 60, game.effects.swing.a - 0.8, game.effects.swing.a + 0.8); ctx.stroke(); }
  if (p.grabbed) { ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.fillText('MASH WASD ' + p.grabMash + '/12', p.x - 50, p.y - 40); }
};

Render.creature = function (ctx, c, game) {
  ctx.save(); ctx.translate(c.x, c.y);
  const col = c.hitFlash > 0 ? '#fff' : c.frozen > 0 ? '#a5f3fc' : c.def.color;
  ctx.globalAlpha = c.alive ? 1 : 0.5;
  if (c.type === 'kraken') {
    ctx.restore(); return Render.kraken(ctx, c, game);
  }
  ctx.scale(c.facing, 1);
  ctx.fillStyle = col;
  const r = c.radius;
  if (c.type === 'pike') { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 0.5, 0, 0, 6.28); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r * 1.4, 0); ctx.lineTo(-r * 2, -r * 0.6); ctx.lineTo(-r * 2, r * 0.6); ctx.fill(); }
  else if (c.type === 'eel') { ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.beginPath(); for (let i = -3; i <= 3; i++) ctx.lineTo(i * 8, Math.sin(game.time * 10 + i) * 5); ctx.stroke(); if (c.state === 'lunge') { ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 6, 0, 6.28); ctx.stroke(); } }
  else if (c.type === 'moray') { ctx.strokeStyle = col; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo((c.anchor.x - c.x) * c.facing, c.anchor.y - c.y); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(r * 0.4, -4, 5, 3); }
  else { // sharks
    ctx.beginPath(); ctx.moveTo(r * 1.9, 0); ctx.quadraticCurveTo(0, -r * 0.9, -r * 1.6, -r * 0.3); ctx.lineTo(-r * 2.2, -r * 1.1); ctx.lineTo(-r * 2, r * 0.3); ctx.quadraticCurveTo(0, r * 0.9, r * 1.9, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.7); ctx.lineTo(r * 0.1, -r * 1.6); ctx.lineTo(r * 0.7, -r * 0.6); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(r * 1.2, -r * 0.2, 3, 0, 6.28); ctx.fill();
    ctx.fillStyle = 'rgba(255,80,80,0.6)'; ctx.fillRect(r * 0.5, -2, 4, r * 0.5); // gills (weak spot)
    if (c.state === 'charge') { ctx.strokeStyle = '#f87171'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 8, 0, 6.28); ctx.stroke(); }
    if (c.stun > 0) { ctx.fillStyle = '#fef08a'; ctx.font = '14px monospace'; ctx.fillText('★', r, -r); }
  }
  ctx.restore();
  if (c.alive && c.def.difficulty !== 'Easy') {
    ctx.fillStyle = '#000'; ctx.fillRect(c.x - 24, c.y - c.radius - 14, 48, 5);
    ctx.fillStyle = c.def.difficulty === 'Boss' ? '#f43f5e' : '#fb923c'; ctx.fillRect(c.x - 24, c.y - c.radius - 14, 48 * (c.hp / c.maxHp), 5);
  }
};

Render.kraken = function (ctx, k, game) {
  if (k.phase === 0) { ctx.fillStyle = 'rgba(126,34,206,0.25)'; ctx.beginPath(); ctx.arc(k.x, k.y, 40, 0, 6.28); ctx.fill(); return; }
  for (const t of k.tentacles) {
    if (!t.alive) continue;
    ctx.strokeStyle = k.hitFlash > 0 ? '#fff' : '#6d28d9'; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.quadraticCurveTo((k.x + t.x) / 2, t.y - 160, t.x, t.y); ctx.stroke();
    ctx.fillStyle = t.slam > 0 ? '#f0abfc' : '#a78bfa';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(t.x + i * 10 - 15, t.y - 6, t.slam > 0 ? 6 : 4, 0, 6.28); ctx.fill(); }
    if (t.slam > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(t.x - 2, t.y - 30, 4, 4); }
    ctx.fillStyle = '#000'; ctx.fillRect(t.x - 20, t.y - 44, 40, 4); ctx.fillStyle = '#f0abfc'; ctx.fillRect(t.x - 20, t.y - 44, 40 * (t.hp / t.maxHp), 4);
  }
  ctx.fillStyle = k.hitFlash > 0 ? '#fff' : k.def.color; ctx.beginPath(); ctx.ellipse(k.x, k.y, k.radius, k.radius * 1.3, 0, 0, 6.28); ctx.fill();
  ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(k.x, k.y - 20, 22, 0, 6.28); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(k.x, k.y - 20, 8, 20, 0, 0, 6.28); ctx.fill();
  if (k.state === 'charge') { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(k.x - 30, k.y + 60); ctx.lineTo(k.x, k.y + 110); ctx.lineTo(k.x + 30, k.y + 60); ctx.fill(); }
};

Render.lighting = function (game) {
  const ctx = Render.ctx, W = Render.W, H = Render.H, p = game.player, world = game.world, cam = game.camera;
  const dark = Render.darknessAt(game, p.depth);
  if (dark <= 0.02) return;
  const l = Render.lctx;
  l.globalCompositeOperation = 'source-over';
  l.clearRect(0, 0, W, H);
  l.fillStyle = 'rgba(0,0,6,' + dark + ')'; l.fillRect(0, 0, W, H);
  l.globalCompositeOperation = 'destination-out';
  const sx = p.x - cam.x, sy = p.y - cam.y;
  // Suit ambient
  let amb = l.createRadialGradient(sx, sy, 5, sx, sy, p.suit.floodlight ? 150 : 70);
  amb.addColorStop(0, 'rgba(0,0,0,0.9)'); amb.addColorStop(1, 'rgba(0,0,0,0)');
  l.fillStyle = amb; l.beginPath(); l.arc(sx, sy, 150, 0, 6.28); l.fill();
  // Flashlight cone
  if (p.flashlight && p.alive) {
    let R = p.light.radius * (p.suit.floodlight ? 1.35 : 1);
    if (p.light.flicker && p.battery < 0.3 && Math.random() < 0.25) R *= 0.3;
    if (p.battery <= 0) R *= 0.15;
    const cone = p.light.cone;
    const gr = l.createRadialGradient(sx, sy, 10, sx, sy, R);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = gr; l.beginPath(); l.moveTo(sx, sy); l.arc(sx, sy, R, p.aim - cone, p.aim + cone); l.closePath(); l.fill();
  }
  if (p.drone) { const dx = p.drone.x - cam.x, dy = p.drone.y - cam.y; const g = l.createRadialGradient(dx, dy, 5, dx, dy, 170); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.beginPath(); l.arc(dx, dy, 170, 0, 6.28); l.fill(); }
  // Flares & loot glows & decoys
  for (const f of world.flares) { const fx = f.x - cam.x, fy = f.y - cam.y; const g = l.createRadialGradient(fx, fy, 5, fx, fy, 230); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.beginPath(); l.arc(fx, fy, 230, 0, 6.28); l.fill(); }
  for (const lt of world.loot) { if (lt.picked) continue; const lx = lt.x - cam.x, ly = lt.y - cam.y; if (lx < -50 || lx > W + 50 || ly < -50 || ly > H + 50) continue; const r = lt.tier === 'legendary' ? 60 : lt.tier === 'epic' ? 40 : 18; const g = l.createRadialGradient(lx, ly, 1, lx, ly, r); g.addColorStop(0, 'rgba(0,0,0,0.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.beginPath(); l.arc(lx, ly, r, 0, 6.28); l.fill(); }
  for (const h of world.hazards) if (h.active) { const hx = h.x - cam.x, hy = h.y - cam.y; const g = l.createRadialGradient(hx, hy, 5, hx, hy, 120); g.addColorStop(0, 'rgba(0,0,0,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.beginPath(); l.arc(hx, hy, 120, 0, 6.28); l.fill(); }
  for (const c of world.creatures) if (c.alive && c.type === 'kraken' && c.phase > 0) { const kx = c.x - cam.x, ky = c.y - cam.y; const g = l.createRadialGradient(kx, ky, 10, kx, ky, 260); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.beginPath(); l.arc(kx, ky, 260, 0, 6.28); l.fill(); }
  // Bioluminescent abyssal predators track your light — show faint eyes in the dark
  ctx.drawImage(Render.light, 0, 0);
  for (const c of world.creatures) {
    if (!c.alive || c.def.difficulty === 'Easy') continue;
    const cx = c.x - cam.x, cy = c.y - cam.y;
    ctx.fillStyle = 'rgba(255,60,60,' + (0.4 + Math.sin(game.time * 4) * 0.2) + ')'; ctx.fillRect(cx + c.facing * c.radius - 2, cy - 3, 3, 3);
  }
};

Render.sonar = function (game) {
  const ctx = Render.ctx, cam = game.camera, world = game.world, p = game.player;
  const a = Math.min(1, game.effects.sonar / 1.5);
  const R = (3 - game.effects.sonar) * 500;
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  ctx.strokeStyle = 'rgba(56,189,248,' + a + ')'; ctx.lineWidth = 1.5;
  for (const b of world.blocks) { if (b.broken || b.type === 'wall') continue; const d = Math.hypot(b.x + b.w / 2 - p.x, b.y + b.h / 2 - p.y); if (d < R) ctx.strokeRect(b.x, b.y, b.w, b.h); }
  for (const c of world.creatures) { if (!c.alive) continue; if (Math.hypot(c.x - p.x, c.y - p.y) < R) { ctx.strokeStyle = 'rgba(248,113,113,' + a + ')'; ctx.beginPath(); ctx.arc(c.x, c.y, c.radius, 0, 6.28); ctx.stroke(); if (c.tentacles) for (const t of c.tentacles) if (t.alive) { ctx.beginPath(); ctx.arc(t.x, t.y, 30, 0, 6.28); ctx.stroke(); } } }
  ctx.strokeStyle = 'rgba(56,189,248,' + a * 0.6 + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.28); ctx.stroke();
  ctx.restore();
};
