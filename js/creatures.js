// Sea creature AI: pike, electric eel, reef shark, giant moray, great white, abyssal kraken
'use strict';

const Creatures = {};

Creatures.make = function (type, x, y) {
  const def = DATA.CREATURES[type];
  return {
    type, def, x, y, vx: 0, vy: 0, radius: def.radius, hp: def.hp, maxHp: def.hp,
    alive: true, state: 'wander', timer: Math.random() * 3, angle: Math.random() * Math.PI * 2,
    facing: 1, stun: 0, frozen: 0, slow: 1, alert: 0, frenzy: 0, anchor: { x, y }, harvested: false,
    gx: 0, gy: 0, circleDir: Math.random() < 0.5 ? 1 : -1, circleAngle: Math.random() * 6.28, deathT: 0, hitFlash: 0,
  };
};

Creatures.spawn = function (world, biome, save) {
  const H = world.height, W = world.width;
  const cols = world.floorY.length;
  const freeSpot = (minFrac, maxFrac) => {
    for (let tries = 0; tries < 30; tries++) {
      const x = rand(120, W - 120), y = rand(H * minFrac, Math.min(H * maxFrac, World.floorAt(world, x) - 40));
      if (!World.pointSolid(world, x, y) && !(Math.abs(x - world.boatX) < 400 && y < 350)) return { x, y };
    }
    return { x: W / 2, y: H / 2 };
  };
  const counts = biome.creatures;
  for (let i = 0; i < counts.pike; i++) { const s = freeSpot(0.05, 0.9); world.creatures.push(Creatures.make('pike', s.x, s.y)); }
  for (let i = 0; i < counts.shark; i++) { const s = freeSpot(0.15, 0.9); world.creatures.push(Creatures.make('shark', s.x, s.y)); }
  for (let i = 0; i < counts.greatwhite; i++) { const s = freeSpot(0.45, 0.95); world.creatures.push(Creatures.make('greatwhite', s.x, s.y)); }
  // Eels & morays anchor to wreck doors / rocks
  const anchors = world.blocks.filter(b => b.type === 'wreck' || b.type === 'rock');
  for (let i = 0; i < counts.eel; i++) {
    const b = pick(anchors) || { x: W / 2, y: H / 2, w: 0, h: 0 };
    world.creatures.push(Creatures.make('eel', b.x + rand(0, b.w), b.y - 18));
  }
  for (let i = 0; i < counts.moray; i++) {
    const b = pick(anchors) || { x: W / 2, y: H / 2, w: 0, h: 0 };
    const c = Creatures.make('moray', b.x + b.w / 2, b.y + b.h + 20);
    world.creatures.push(c);
  }
  if (counts.kraken && world.arena) {
    const k = Creatures.make('kraken', world.arena.x, world.arena.y + 60);
    k.state = 'dormant'; k.phase = 0; k.tentacles = [];
    for (let i = 0; i < 4; i++) k.tentacles.push({ hp: 30, maxHp: 30, alive: true, ang: -0.6 - i * 0.65, x: 0, y: 0, len: 260, slam: 0, phase: i * 1.5 });
    k.beakT = 4; k.inkT = 0; k.dragT = 0;
    world.creatures.push(k);
  }
};

Creatures.alertAll = function (world, p) {
  world.legendaryAlert = true;
  for (const c of world.creatures) { if (c.alive) { c.alert = 40; c.frenzy = Math.max(c.frenzy, 20); } }
  // Reinforcements surge in from the map edges
  for (let i = 0; i < 3; i++) {
    const side = Math.random() < 0.5 ? 60 : world.width - 60;
    const s = Creatures.make(world.biome.id === 'lake' ? 'pike' : 'shark', side, Math.max(80, p.y + rand(-200, 200)));
    s.alert = 60; world.creatures.push(s);
  }
};

Creatures.damage = function (game, c, dmg, info) {
  if (!c.alive) return;
  info = info || {};
  if (c.type === 'kraken') return Creatures.damageKraken(game, c, dmg, info);
  if (info.gill) { dmg *= 2; }
  c.hp -= dmg;
  World.text(game.world, c.x, c.y - c.radius - 18, Math.round(dmg) + (info.gill ? ' GILLS ×2' : info.nose ? ' NOSE' : info.tail ? ' TAIL' : ''), info.gill ? '#fbbf24' : '#fff');
  c.hitFlash = 0.15;
  c.alert = 20;
  Audio.play('hit');
  if (info.nose && (c.type === 'shark' || c.type === 'greatwhite')) { c.stun = 3; c.state = 'retreat'; c.timer = 3; UI.toast('Nose hit — stunned!', 'good'); Audio.play('stun'); }
  if (info.tail && (c.type === 'shark' || c.type === 'greatwhite')) { c.slow = Math.max(0.45, c.slow - 0.2); UI.toast('Tail hit — it\'s slower now.', 'good'); }
  if (info.freeze) c.frozen = 2;
  if (c.hp <= 0) Creatures.kill(game, c, info);
};

Creatures.kill = function (game, c) {
  c.alive = false; c.deathT = 0;
  game.kills[c.type] = (game.kills[c.type] || 0) + 1;
  game.scoreKills += c.def.score;
  World.text(game.world, c.x, c.y - c.radius - 30, '+$' + c.def.score + ' bounty', '#4ade80');
  Contracts.event(game, 'kill', c.type);
  Audio.play('kill');
  if (game.player.grabbed === c) game.player.grabbed = null;
  UI.toast(c.def.name + ' killed' + (c.def.bait ? ' — press E on carcass for bait' : ''), 'good');
  if (c.type === 'greatwhite') { game.save.stats.bossKills++; UI.toast('GREAT WHITE DOWN! Ocean mid-boss defeated.', 'legendary'); }
  if (c.type === 'kraken') {
    game.save.krakenEyes = (game.save.krakenEyes || 0) + 1; game.save.stats.bossKills++;
    game.world.pull = null; game.world.kraken = null;
    UI.toast('THE ABYSSAL KRAKEN IS DEAD. Kraken Eye acquired — the Railgun awaits.', 'legendary');
  }
};

// Predators' current target: sonic decoy > bait > player (unless stealth)
Creatures.chooseTarget = function (game, c) {
  const world = game.world, p = game.player;
  for (const d of world.decoys) if (Math.hypot(d.x - c.x, d.y - c.y) < 900) return { x: d.x, y: d.y, kind: 'decoy' };
  if (c.type !== 'eel' && c.type !== 'moray') {
    for (const b of world.baits) if (Math.hypot(b.x - c.x, b.y - c.y) < 600) return { x: b.x, y: b.y, kind: 'bait', ref: b };
  }
  if (!p.alive) return null;
  const stealth = p.suit.stealth && !p.flashlight && c.alert <= 0;
  if (stealth) return null;
  let aggro = c.def.aggro * (p.tank.quiet ? 0.65 : 1) * (c.frenzy > 0 ? 1.6 : 1) + (p.flashlight ? 80 : 0);
  if (c.alert > 0) aggro = 99999;
  const d = Math.hypot(p.x - c.x, p.y - c.y);
  // Flares scare non-boss predators
  for (const f of world.flares) if (Math.hypot(f.x - c.x, f.y - c.y) < 200 && c.def.difficulty !== 'Boss') return { x: c.x - (f.x - c.x), y: c.y - (f.y - c.y), kind: 'flee' };
  if (d < aggro) return { x: p.x, y: p.y, kind: 'player', dist: d };
  return null;
};

Creatures.moveToward = function (c, tx, ty, speed) {
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1;
  c.vx += dx / d * speed * 0.18; c.vy += dy / d * speed * 0.18;
};

Creatures.update = function (game, dt) {
  const world = game.world, p = game.player;
  for (const c of world.creatures) {
    if (!c.alive) { c.deathT += dt; c.vy = Math.min(1.2, c.vy + 0.02); c.y += c.vy; c.vx *= 0.95; c.x += c.vx; if (World.pointSolid(world, c.x, c.y + c.radius)) { c.vy = 0; } continue; }
    c.timer -= dt; c.stun = Math.max(0, c.stun - dt); c.frozen = Math.max(0, c.frozen - dt);
    c.alert = Math.max(0, c.alert - dt); c.frenzy = Math.max(0, c.frenzy - dt); c.hitFlash = Math.max(0, c.hitFlash - dt);
    if (c.type === 'kraken') { Creatures.updateKraken(game, c, dt); continue; }
    if (c.frozen > 0 || c.stun > 0) { c.vx *= 0.9; c.vy *= 0.9; c.x += c.vx; c.y += c.vy; World.resolveCircle(world, c); continue; }
    const spd = c.def.speed * c.slow * (c.frenzy > 0 ? 1.35 : 1);
    const target = Creatures.chooseTarget(game, c);
    const distP = Math.hypot(p.x - c.x, p.y - c.y);

    switch (c.type) {
      case 'pike':
        if (c.state === 'retreat' && c.timer > 0) { Creatures.moveToward(c, c.x - (p.x - c.x), c.y - (p.y - c.y), spd); break; }
        if (target && target.kind !== 'flee') {
          Creatures.moveToward(c, target.x, target.y, spd);
          if (target.kind === 'bait' && Math.hypot(target.x - c.x, target.y - c.y) < 20) target.ref.t -= dt * 4;
        } else if (target && target.kind === 'flee') Creatures.moveToward(c, target.x, target.y, spd);
        else Creatures.wander(c, world, spd * 0.5, dt);
        if (Creatures.bite(game, c, 0.9)) { c.state = 'retreat'; c.timer = 1.6; }
        break;
      case 'eel':
        // Hides near its anchor; lunges to stun when the diver comes close
        if (target && target.kind === 'player' && c.state !== 'lunge' && c.timer <= 0) { c.state = 'lunge'; c.timer = 0.9; }
        if (c.state === 'lunge') { Creatures.moveToward(c, p.x, p.y, spd * 1.6); if (c.timer <= 0) { c.state = 'return'; c.timer = 2.5; } }
        else { Creatures.moveToward(c, c.anchor.x + Math.sin(world.time + c.angle) * 20, c.anchor.y, spd * 0.4); }
        if (Creatures.bite(game, c, 1.0)) { p.stun = c.def.stun; UI.toast('ELECTRIC SHOCK — controls disabled ' + c.def.stun + ' s!', 'warn'); c.state = 'return'; c.timer = 3; }
        break;
      case 'moray':
        // Anchored ambusher: grabs and holds until you mash WASD
        if (p.grabbed === c) {
          c.vx *= 0.8; c.vy *= 0.8;
          if (c.timer <= 0) { Player.takeDamage(game, c.def.dmg, 'Giant Moray', c.def.breach); c.timer = 1.1; }
        } else if (c.state === 'retreat') { Creatures.moveToward(c, c.anchor.x, c.anchor.y, spd); if (c.timer <= 0) c.state = 'wander'; }
        else if (target && target.kind === 'player' && Math.hypot(c.x - c.anchor.x, c.y - c.anchor.y) < 160) {
          Creatures.moveToward(c, p.x, p.y, spd);
          if (distP < c.radius + p.radius + 4 && p.invuln <= 0 && !p.grabbed) {
            p.grabbed = c; p.grabMash = 0; c.gx = p.x - c.x; c.gy = p.y - c.y; c.timer = 0.4;
            UI.toast('GRABBED by a Giant Moray — mash W/A/S/D to break free!', 'warn'); Audio.play('roar');
          }
        } else Creatures.moveToward(c, c.anchor.x, c.anchor.y, spd * 0.6);
        break;
      case 'shark':
      case 'greatwhite':
        Creatures.sharkAI(game, c, target, spd, dt);
        break;
    }
    c.vx *= 0.9; c.vy *= 0.9;
    c.x += c.vx; c.y += c.vy;
    if (Math.abs(c.vx) > 0.2) c.facing = c.vx > 0 ? 1 : -1;
    c.angle = Math.atan2(c.vy, c.vx);
    if (c.y < 30) c.y = 30;
    const hit = World.resolveCircle(world, c);
    // Sharks ramming a wreck stress its hull
    if (hit.hard && (c.type === 'shark' || c.type === 'greatwhite') && c.state === 'charge') {
      const w = world.wrecks.find(w => c.x > w.x - 30 && c.x < w.x + w.w + 30 && c.y > w.y - 30 && c.y < w.y + w.h + 30);
      if (w) World.damageWreck(game, w, 12);
    }
  }
  world.creatures = world.creatures.filter(c => c.alive || c.deathT < 40);
};

Creatures.wander = function (c, world, spd, dt) {
  if (c.timer <= 0) { c.timer = rand(1.5, 4); c.wx = c.x + rand(-300, 300); c.wy = Math.max(60, Math.min(World.floorAt(world, c.x) - 40, c.y + rand(-160, 160))); }
  if (c.wx !== undefined) Creatures.moveToward(c, c.wx, c.wy, spd);
};

// Circle -> charge -> retreat loop. Dodge the charge with WASD, then hit the gills.
Creatures.sharkAI = function (game, c, target, spd, dt) {
  const p = game.player, world = game.world;
  if (!target || target.kind === 'flee') {
    if (target) Creatures.moveToward(c, target.x, target.y, spd);
    else Creatures.wander(c, world, spd * 0.45, dt);
    c.state = 'wander'; return;
  }
  if (target.kind !== 'player') {
    Creatures.moveToward(c, target.x, target.y, spd);
    if (target.kind === 'bait' && Math.hypot(target.x - c.x, target.y - c.y) < 30) { target.ref.t -= dt * 3; c.vx *= 0.5; c.vy *= 0.5; }
    c.state = 'distracted'; return;
  }
  const d = target.dist;
  if (c.state === 'wander' || c.state === 'distracted') { c.state = 'circle'; c.timer = rand(2.5, 4.5); }
  if (c.state === 'circle') {
    c.circleAngle += c.circleDir * dt * 1.1;
    const R = c.type === 'greatwhite' ? 260 : 190;
    Creatures.moveToward(c, p.x + Math.cos(c.circleAngle) * R, p.y + Math.sin(c.circleAngle) * R * 0.6, spd);
    if (c.timer <= 0) { c.state = 'charge'; c.timer = 1.3; c.cx = p.x; c.cy = p.y; Audio.play('roar'); game.effects.shake = Math.max(game.effects.shake, 4); }
  } else if (c.state === 'charge') {
    // Charge straight at where the player was; dodging works
    const dx = c.cx - c.x, dy = c.cy - c.y, dd = Math.hypot(dx, dy) || 1;
    c.vx += dx / dd * spd * 0.45; c.vy += dy / dd * spd * 0.45;
    if (Creatures.bite(game, c, 1.0)) { c.state = 'retreat'; c.timer = 2; }
    if (c.timer <= 0 || dd < 20) { c.state = 'retreat'; c.timer = 1.6; }
  } else if (c.state === 'retreat') {
    Creatures.moveToward(c, c.x - (p.x - c.x), c.y - (p.y - c.y), spd * 0.8);
    if (c.timer <= 0) { c.state = 'circle'; c.timer = rand(2, 4); c.circleDir *= Math.random() < 0.4 ? -1 : 1; }
  }
};

Creatures.bite = function (game, c, mult) {
  const p = game.player;
  if (!p.alive) return false;
  const d = Math.hypot(p.x - c.x, p.y - c.y);
  if (d < c.radius + p.radius + 2 && p.invuln <= 0) {
    if (Player.takeDamage(game, c.def.dmg * mult, c.def.name, c.def.breach)) {
      p.vx += (p.x - c.x) / d * 6; p.vy += (p.y - c.y) / d * 6;
      return true;
    }
  }
  return false;
};

// ---------- KRAKEN BOSS (3 phases) ----------
Creatures.damageKraken = function (game, k, dmg, info) {
  const p = game.player;
  // Phase 1: body is invulnerable, hit the glowing suckers on embedded tentacles
  if (k.phase === 1) {
    let hit = false;
    for (const t of k.tentacles) {
      if (!t.alive) continue;
      const hx = info.hx !== undefined ? info.hx : p.x, hy = info.hy !== undefined ? info.hy : p.y;
      if (t.slam > 0 && Math.hypot(t.x - hx, t.y - hy) < 70) {
        t.hp -= dmg; hit = true; k.hitFlash = 0.15; Audio.play('hit');
        if (t.hp <= 0) { t.alive = false; UI.toast('Tentacle severed!', 'good'); World.silt(game.world, t.x, t.y, 8); }
      }
    }
    if (!hit && dmg > 0) UI.toast('Its hide shrugs it off — sever the embedded tentacles!', '');
    if (k.tentacles.filter(t => !t.alive).length >= 3) { k.phase = 2; k.inkT = 0.1; UI.toast('PHASE 2 — it\'s blinding you. Sonar visor or a flare!', 'warn'); Audio.play('roar'); }
    return;
  }
  k.hp -= dmg; k.hitFlash = 0.15; k.alert = 20; Audio.play('hit'); World.text(game.world, k.x, k.y - 120, Math.round(dmg), '#fff');
  if (k.phase === 2 && k.hp < k.maxHp * 0.4) { k.phase = 3; k.dragT = 60; UI.toast('PHASE 3 — it has the winch line! 60 s before the cables snap!', 'warn'); Audio.play('alert'); }
  if (k.hp <= 0) Creatures.kill(game, k);
};

Creatures.updateKraken = function (game, k, dt) {
  const p = game.player, world = game.world, a = world.arena;
  const inArena = Math.hypot(p.x - a.x, p.y - a.y) < a.r;
  const monolith = world.loot.find(l => l.id.startsWith('monolith'));
  if (k.phase === 0) {
    if ((monolith && monolith.picked) || (inArena && p.depth > world.biome.maxDepth * 0.7 && Math.hypot(p.x - a.x, p.y - a.y) < 200)) {
      k.phase = 1; k.state = 'active'; world.kraken = k;
      UI.toast('An ancient eye opens beneath the altar. THE ABYSSAL KRAKEN.', 'legendary'); Audio.play('roar'); game.effects.shake = 30;
    }
    return;
  }
  k.timer2 = (k.timer2 || 0) + dt;
  // Tentacles sweep & slam in rhythm; embed in the floor when slammed
  for (const t of k.tentacles) {
    if (!t.alive) continue;
    const cycle = (k.timer2 + t.phase) % 6;
    const sweep = Math.sin((k.timer2 + t.phase) * 0.9) * 300;
    t.x = a.x + sweep + (t.ang) * 80; 
    if (cycle < 4.2) { t.y = a.y - 200 + Math.abs(Math.sin(cycle * 2)) * 60; t.slam = 0; }
    else { t.y = a.y - 30; if (t.slam <= 0) { World.silt(world, t.x, t.y, 4); game.effects.shake = Math.max(game.effects.shake, 8); } t.slam = 1; }
    // contact damage from the sweeping arm
    if (p.alive && Math.hypot(p.x - t.x, p.y - t.y) < 48 + p.radius && p.invuln <= 0) {
      Player.takeDamage(game, 24, 'Kraken tentacle', 0.7); p.vx += (p.x - t.x) * 0.3; p.vy -= 4;
    }
  }
  if (k.phase >= 2) {
    // Ink bursts
    k.inkT -= dt;
    if (k.inkT <= 0) { World.ink(world, p.x, p.y, true); k.inkT = 12; Audio.play('splash'); }
    // Beak charge: kraken lunges at the player then returns to the altar
    k.beakT -= dt;
    if (k.beakT <= 0 && k.state !== 'charge') { k.state = 'charge'; k.chargeT = 1.4; k.cx = p.x; k.cy = p.y; Audio.play('roar'); }
    if (k.state === 'charge') {
      k.chargeT -= dt;
      const dx = k.cx - k.x, dy = k.cy - k.y, d = Math.hypot(dx, dy) || 1;
      k.x += dx / d * 9; k.y += dy / d * 9;
      if (p.alive && Math.hypot(p.x - k.x, p.y - k.y) < k.radius + p.radius && p.invuln <= 0) { Player.takeDamage(game, k.def.dmg, 'Kraken beak', 1.0); p.vx += (p.x - k.x) * 0.2; }
      if (k.chargeT <= 0 || d < 10) { k.state = 'return'; k.beakT = 6; }
    } else {
      const dx = a.x - k.x, dy = a.y + 60 - k.y; k.x += dx * 0.04; k.y += dy * 0.04;
    }
  }
  if (k.phase === 3) {
    k.dragT -= dt;
    // Pillars crumble, dropping stone; the line pulls the diver toward the beak
    if (Math.random() < dt * 0.5) {
      const pillars = world.blocks.filter(b => b.type === 'pillar' && !b.broken);
      if (pillars.length) World.breakBlock(game, pick(pillars));
    }
    if (p.alive) { const dx = k.x - p.x, dy = k.y - p.y, d = Math.hypot(dx, dy) || 1; world.pull = { x: dx / d * 0.35, y: dy / d * 0.35 }; }
    if (k.dragT <= 0 && k.alive) Player.die(game, 'Dragged into the abyss — the winch cables snapped');
  }
};
