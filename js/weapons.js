// Weapons: speargun (projectile), power-lance (melee), shock-rifle (chain), torpedo (explosive), railgun (piercing)
'use strict';

const Weapons = {};

Weapons.owned = function (save) { return DATA.WEAPON_ORDER.filter(id => save.weapons[id]); };

Weapons.select = function (game, idx) {
  const list = Weapons.owned(game.save);
  if (list[idx]) { game.player.weapon = list[idx]; UI.toast('Equipped ' + DATA.WEAPONS[list[idx]].name, ''); Audio.play('click'); }
};
Weapons.cycle = function (game, dir) {
  const list = Weapons.owned(game.save); if (!list.length) return;
  const i = list.indexOf(game.player.weapon);
  game.player.weapon = list[(i + dir + list.length) % list.length];
  UI.toast('Equipped ' + DATA.WEAPONS[game.player.weapon].name, ''); Audio.play('click');
};

Weapons.fire = function (game) {
  const p = game.player, world = game.world;
  if (!p.alive || !p.weapon || p.cooldown > 0 || p.stun > 0) return;
  const w = DATA.WEAPONS[p.weapon];
  if (p.ammo[p.weapon] <= 0) { UI.toast('Out of ammo — resupplied at the boat.', 'warn'); Audio.play('deny'); p.cooldown = 0.4; return; }
  p.cooldown = w.cooldown;
  if (w.ammo !== Infinity) p.ammo[p.weapon]--;
  // Attacking breaks stealth and alerts nearby predators
  for (const c of world.creatures) if (c.alive && Math.hypot(c.x - p.x, c.y - p.y) < 500) c.alert = Math.max(c.alert, 8);
  const cos = Math.cos(p.aim), sin = Math.sin(p.aim);
  switch (w.type) {
    case 'projectile':
      world.projectiles.push({ x: p.x + cos * 22, y: p.y + sin * 22, vx: cos * w.speed + p.vx * 0.3, vy: sin * w.speed + p.vy * 0.3, dmg: w.dmg, life: 2.2, kind: p.weapon, explode: w.explode || 0 });
      Audio.play('shoot');
      if (p.weapon === 'torpedo') World.spawnBubbles(world, p.x, p.y, 6);
      break;
    case 'melee': {
      Audio.play('lance');
      game.effects.swing = { t: 0.15, a: p.aim };
      let hitAny = false;
      for (const c of world.creatures) {
        if (!c.alive) continue;
        const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy);
        if (d > w.range + c.radius) continue;
        const ang = Math.atan2(dy, dx);
        let diff = Math.abs(((ang - p.aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (diff > 0.9) continue;
        hitAny = true;
        Creatures.damage(game, c, w.dmg, Weapons.limbInfo(c, p.x + cos * 40, p.y + sin * 40));
        c.vx += cos * 5; c.vy += sin * 5;
      }
      if (hitAny) game.effects.shake = Math.max(game.effects.shake, 3);
      break;
    }
    case 'chain': {
      Audio.play('shock');
      const targets = world.creatures.filter(c => c.alive).map(c => ({ c, d: Math.hypot(c.x - p.x, c.y - p.y) }))
        .filter(o => o.d < w.range && !World.lineBlocked(world, p.x, p.y, o.c.x, o.c.y)).sort((a, b) => a.d - b.d).slice(0, 3);
      let lx = p.x, ly = p.y;
      for (const o of targets) {
        world.beams.push({ x1: lx, y1: ly, x2: o.c.x, y2: o.c.y, t: 0.25, color: '#a5f3fc', w: 3 });
        Creatures.damage(game, o.c, w.dmg, { freeze: true, hx: o.c.x, hy: o.c.y });
        lx = o.c.x; ly = o.c.y;
      }
      if (!targets.length) world.beams.push({ x1: p.x, y1: p.y, x2: p.x + cos * 120, y2: p.y + sin * 120, t: 0.15, color: '#a5f3fc', w: 2 });
      break;
    }
    case 'rail': {
      Audio.play('rail');
      game.effects.shake = Math.max(game.effects.shake, 12);
      const x2 = p.x + cos * w.range, y2 = p.y + sin * w.range;
      world.beams.push({ x1: p.x, y1: p.y, x2, y2, t: 0.5, color: '#fde68a', w: 5 });
      for (const c of world.creatures) {
        if (!c.alive) continue;
        // distance from creature center to the ray
        const t = ((c.x - p.x) * cos + (c.y - p.y) * sin);
        if (t < 0 || t > w.range) continue;
        const px = p.x + cos * t, py = p.y + sin * t;
        if (Math.hypot(c.x - px, c.y - py) < c.radius + 8) Creatures.damage(game, c, w.dmg, { hx: px, hy: py, pierce: true });
      }
      // Pierces pillars and wreck plating
      for (const b of world.blocks) {
        if (b.broken || (b.type !== 'pillar' && b.type !== 'wreck')) continue;
        for (let s = 0; s < w.range; s += 10) {
          const sx = p.x + cos * s, sy = p.y + sin * s;
          if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) { if (b.type === 'pillar') World.breakBlock(game, b); else if (b.wreck) World.damageWreck(game, b.wreck, 20); break; }
        }
      }
      p.vx -= cos * 4; p.vy -= sin * 4;
      break;
    }
  }
};

// Limb targeting: nose = front of shark (stun), tail = back (slow), else body
Weapons.limbInfo = function (c, hx, hy) {
  const info = { hx, hy };
  if (c.type !== 'shark' && c.type !== 'greatwhite') return info;
  const rel = (hx - c.x) * c.facing;
  if (rel > c.radius * 0.9) info.nose = true;
  else if (rel > c.radius * 0.25) info.gill = true;   // weak spot: just behind the head
  else if (rel < -c.radius * 0.6) info.tail = true;
  return info;
};

Weapons.update = function (game, dt) {
  const world = game.world, p = game.player;
  for (const pr of world.projectiles) {
    pr.life -= dt;
    pr.x += pr.vx; pr.y += pr.vy;
    if (pr.kind === 'spear') pr.vy += 0.03;
    if (pr.kind === 'torpedo' && Math.random() < 0.7) world.bubbles.push({ x: pr.x, y: pr.y, r: 2, vx: 0, vy: -0.8, t: 0.8 });
    // terrain
    if (World.pointSolid(world, pr.x, pr.y) || pr.x < 0 || pr.x > world.width || pr.y < 0 || pr.y > world.height) {
      pr.life = 0;
      if (pr.explode) World.explode(game, pr.x, pr.y, pr.explode, pr.dmg, 'torpedo');
      continue;
    }
    // creatures
    for (const c of world.creatures) {
      if (!c.alive) continue;
      let hitR = c.radius + 4;
      let hit = Math.hypot(c.x - pr.x, c.y - pr.y) < hitR;
      if (c.type === 'kraken' && !hit) {
        for (const t of c.tentacles) if (t.alive && Math.hypot(t.x - pr.x, t.y - pr.y) < 60) { hit = true; break; }
      }
      if (hit) {
        pr.life = 0;
        if (pr.explode) World.explode(game, pr.x, pr.y, pr.explode, pr.dmg, 'torpedo');
        else Creatures.damage(game, c, pr.dmg, Weapons.limbInfo(c, pr.x, pr.y));
        break;
      }
    }
  }
  world.projectiles = world.projectiles.filter(pr => pr.life > 0);
  for (const b of world.beams) b.t -= dt;
  world.beams = world.beams.filter(b => b.t > 0);
  if (game.effects.swing) { game.effects.swing.t -= dt; if (game.effects.swing.t <= 0) game.effects.swing = null; }
};
