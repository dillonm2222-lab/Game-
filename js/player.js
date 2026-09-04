// Player (Mac the diver): stats, upgrades, weight physics, vitals
'use strict';

const Player = {};

Player.create = function (save, biome) {
  const suit = DATA.SUITS[save.suit - 1];
  const tank = DATA.TANKS[save.tank - 1];
  const fins = DATA.FINS[save.fins - 1];
  const light = DATA.LIGHTS[save.light - 1];
  const rig = DATA.RIGS[(save.rig || 1) - 1];
  const p = {
    x: 0, y: 40, vx: 0, vy: 0, radius: DATA.CONST.PLAYER_RADIUS,
    suit, tank, fins, light, rig, slots: rig.slots, drone: rig.drone ? { x: 0, y: 0 } : null,
    maxHp: suit.maxHp, hp: suit.maxHp,
    maxO2: tank.o2, o2: tank.o2,
    o2Burn: DATA.CONST.BASE_O2_BURN,
    breaches: 0,
    weight: 0, capacity: rig.capacity + suit.capacity, overloaded: false,
    baseSpeed: DATA.CONST.BASE_SPEED * fins.speedMult, speed: DATA.CONST.BASE_SPEED * fins.speedMult,
    inventory: [], bait: 0,
    panic: 0, narcosis: 0, stun: 0, grabbed: null, grabMash: 0,
    bends: 0, lastY: 40, ascentRate: 0,
    facing: 1, aim: 0,
    weapon: null, ammo: {}, cooldown: 0,
    dashCd: 0, dashTime: 0,
    flashlight: true, battery: 1,
    invuln: 0, hurtFlash: 0,
    sonarCd: 0,
    depth: 0, overPressure: false,
    alive: true, deathReason: '',
    meltdown: 0,
    tools: Object.assign({}, save.supplies),
    lastKeys: {}, tapTime: {},
  };
  // Weapons owned -> ammo
  for (const id of DATA.WEAPON_ORDER) {
    if (save.weapons[id]) {
      p.ammo[id] = DATA.WEAPONS[id].ammo;
      if (!p.weapon) p.weapon = id;
    }
  }
  return p;
};

Player.effectiveWeight = function (p, save) {
  let w = 0;
  for (const it of p.inventory) {
    let iw = it.weight;
    if (it.legendary && save.boat.winch) iw *= 0.5;
    if (iw >= 20 && p.rig && p.rig.heavyRelief) iw *= (1 - p.rig.heavyRelief);
    w += iw;
  }
  return w;
};

// Weight = Danger: more gold -> slower WASD, faster O2 burn
Player.updatePhysicsStats = function (p, save) {
  p.weight = Player.effectiveWeight(p, save);
  let ratio = Math.min(1.25, p.weight / p.capacity);
  p.overloaded = p.weight > p.capacity;
  const relief = 1 - p.suit.weightRelief;
  const speedPenalty = ratio * 0.62 * relief;
  p.speed = Math.max(p.baseSpeed * 0.28, p.baseSpeed * (1 - speedPenalty));
  const breachMult = 1 + Math.min(3, p.breaches) * 0.5;
  p.o2Burn = (DATA.CONST.BASE_O2_BURN + ratio * 1.5 * relief) * breachMult;
  if (p.narcosis > 0) p.o2Burn *= 3;
  if (p.overloaded) p.o2Burn *= 1.4;
};

Player.canCarry = function (p, item, save) {
  if (p.inventory.length >= p.slots) return false;
  let w = item.legendary && save.boat.winch ? item.weight * 0.5 : item.weight;
  if (w >= 20 && p.rig.heavyRelief) w *= (1 - p.rig.heavyRelief);
  return p.weight + w <= p.capacity * 1.25;
};

Player.takeDamage = function (game, amount, source, breachChance) {
  const p = game.player;
  if (p.invuln > 0 || !p.alive) return false;
  const dmg = amount * (1 - p.suit.armor);
  p.hp -= dmg;
  World.text(game.world, p.x, p.y - 26, '-' + Math.round(dmg), '#f87171');
  p.hurtFlash = 0.35;
  p.invuln = 0.8;
  p.panic = Math.min(100, p.panic + 14);
  game.effects.shake = Math.max(game.effects.shake, 10);
  Audio.play('hurt');
  if (Math.random() < (breachChance || 0) * (1 - p.suit.armor * 0.5)) {
    p.breaches++;
    Contracts.event(game, 'breach');
    UI.toast('SUIT BREACH — press R to patch (tape: ' + p.tools.tape + ')', 'warn');
    Audio.play('breach');
  }
  if (p.tank.meltdown && dmg >= 25 && Math.random() < 0.35) {
    p.meltdown = 6;
    UI.toast('O2 SYNTHESIZER MELTDOWN — radiation burn for 6 s!', 'warn');
  }
  if (p.hp <= 0) {
    p.hp = 0;
    Player.die(game, 'Killed by ' + source);
  }
  return true;
};

Player.die = function (game, reason) {
  const p = game.player;
  if (!p.alive) return;
  p.alive = false;
  p.deathReason = reason;
  Audio.play('death');
  setTimeout(() => Game.endDive(false, reason), 1400);
};

Player.patchLeak = function (game) {
  const p = game.player;
  if (p.breaches <= 0) { UI.toast('No breaches to patch.'); return; }
  if (p.tools.tape <= 0) { UI.toast('Out of welding tape!', 'warn'); return; }
  p.tools.tape--;
  p.breaches--;
  Contracts.event(game, 'patch');
  UI.toast('Breach patched. Tape left: ' + p.tools.tape, 'good');
  Audio.play('patch');
};

Player.update = function (game, dt) {
  const p = game.player, save = game.save, world = game.world, keys = game.keys;
  if (!p.alive) { p.vx *= 0.9; p.vy += 0.6 * dt * 60 * 0.05; p.y += p.vy; return; }

  Player.updatePhysicsStats(p, save);
  p.depth = Math.max(0, p.y / world.biome.pxPerM);
  if (p.depth > (game.diveStats ? game.diveStats.maxDepth : 0)) Contracts.event(game, 'depth', p.depth);
  // Salvage drone trails the diver
  if (p.drone) { p.drone.x += (p.x - p.facing * 42 - p.drone.x) * 0.08; p.drone.y += (p.y - 30 + Math.sin(game.time * 2) * 6 - p.drone.y) * 0.08; }

  // Timers
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.sonarCd = Math.max(0, p.sonarCd - dt);
  p.stun = Math.max(0, p.stun - dt);
  p.narcosis = Math.max(0, p.narcosis - dt);
  p.meltdown = Math.max(0, p.meltdown - dt);
  if (p.meltdown > 0) { p.hp -= 4 * dt; if (p.hp <= 0) { p.hp = 0; Player.die(game, 'O2 synthesizer meltdown'); } }

  // Flashlight battery (halogen flickers when low)
  if (p.flashlight) p.battery = Math.max(0, p.battery - dt / 240);
  else p.battery = Math.min(1, p.battery + dt / 90);

  // ---- Movement (WASD) ----
  let mx = 0, my = 0;
  if (keys.w) my -= 1; if (keys.s) my += 1;
  if (keys.a) mx -= 1; if (keys.d) mx += 1;
  if (keys[' ']) my -= 1;          // Space: ascend
  if (keys.shift && !p.fins.dash) my += 1; // Shift: descend fast (no dash fins)
  if (p.narcosis > 0) { mx = -mx; my = -my; } // Nitrogen narcosis inverts controls
  if (p.grabbed) { mx = 0; my = 0; }
  if (p.stun > 0) { mx *= 0.15; my *= 0.15; }
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  if (mx !== 0) p.facing = mx > 0 ? 1 : -1;

  // Dash (jet thrusters): Shift while moving
  if (p.fins.dash && keys.shift && p.dashCd <= 0 && (mx || my) && !p.grabbed) {
    p.dashCd = p.fins.dashCd || 5;
    p.dashTime = 0.22;
    p.invuln = 0.3;
    Audio.play('dash');
    World.spawnBubbles(world, p.x, p.y, 10);
  }
  p.dashTime = Math.max(0, p.dashTime - dt);
  const dashMult = p.dashTime > 0 ? 3.2 : 1;
  const accel = 0.32 * dashMult;
  p.vx += mx * p.speed * accel;
  p.vy += my * p.speed * accel;
  // buoyancy: heavy divers sink
  p.vy += (p.weight / p.capacity) * 0.03 + 0.01;
  // Current in storm biome
  if (world.storm) p.vx += Math.sin(game.time * 0.7) * 0.06;
  // Hazard pull (tentacles / kraken)
  if (world.pull) { p.vx += world.pull.x; p.vy += world.pull.y; }
  const drag = 0.86;
  p.vx *= drag; p.vy *= drag;
  const maxV = p.speed * dashMult;
  const v = Math.hypot(p.vx, p.vy);
  if (v > maxV) { p.vx = p.vx / v * maxV; p.vy = p.vy / v * maxV; }
  if (p.grabbed && p.grabbed.alive) { p.x = p.grabbed.x + p.grabbed.gx; p.y = p.grabbed.y + p.grabbed.gy; p.vx = 0; p.vy = 0; }
  p.x += p.vx; p.y += p.vy;

  // Surface / edges
  if (p.y < 22) { p.y = 22; if (p.vy < 0) p.vy = 0; }
  p.x = Math.max(p.radius, Math.min(world.width - p.radius, p.x));
  if (p.y > world.height - p.radius) { p.y = world.height - p.radius; p.vy = 0; }
  const hit = World.resolveCircle(world, p);
  if (hit.hard && v > p.speed * 1.4 && p.suit.tier === 1 && Math.random() < 0.15) {
    Player.takeDamage(game, 3, 'sharp wreckage', 0.4);
  }
  if (hit.any && v > 1.5) World.silt(world, p.x, p.y + p.radius, 3);

  // Bubbles
  if (!p.tank.quiet && Math.random() < 0.15) World.spawnBubbles(world, p.x, p.y - 10, 1);
  if (p.breaches > 0 && Math.random() < 0.5) World.spawnBubbles(world, p.x + (Math.random() - 0.5) * 20, p.y, 1);

  // ---- Oxygen ----
  if (p.maxO2 !== Infinity) {
    p.o2 -= p.o2Burn * dt;
    if (p.o2 <= 0) { p.o2 = 0; Player.die(game, 'Oxygen depleted'); }
  }

  // ---- Pressure ----
  p.overPressure = p.depth > p.suit.maxDepth;
  if (p.overPressure) {
    const over = p.depth - p.suit.maxDepth;
    p.hp -= (2 + over * 0.08) * dt;
    p.panic = Math.min(100, p.panic + 8 * dt);
    if (p.hp <= 0) { p.hp = 0; Player.die(game, 'Crushed by pressure'); }
  }

  // ---- Bends (ascending too fast) ----
  const ascent = (p.lastY - p.y) / world.biome.pxPerM / dt; // m/s upward
  p.ascentRate = ascent;
  p.lastY = p.y;
  const limit = DATA.CONST.BENDS_ASCENT_RATE * (p.suit.tier >= 3 ? 1.6 : 1);
  if (ascent > limit && p.depth > 8) {
    p.bends += (ascent - limit) * 3.2 * dt * (save.boat.medic ? 0.6 : 1);
    if (p.bends >= DATA.CONST.BENDS_MAX) { p.bends = DATA.CONST.BENDS_MAX; Player.die(game, 'The Bends (ascended too fast)'); }
  } else {
    p.bends = Math.max(0, p.bends - 3.5 * dt);
  }

  // ---- Panic & narcosis ----
  let threat = 0;
  for (const c of world.creatures) {
    if (!c.alive || c.def.difficulty === 'Easy') continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < 260) threat += (260 - d) / 260 * (c.def.difficulty === 'Boss' ? 2.2 : 1);
  }
  const dark = Render.darknessAt(game, p.depth) > 0.6 && !p.flashlight;
  if (dark) threat += 0.6;
  if (p.o2 < 45 && p.maxO2 !== Infinity) threat += 0.8;
  if (game.effects.inkAlpha > 0.3) threat += 1.5;
  let calm = 0;
  for (const f of world.flares) { if (Math.hypot(f.x - p.x, f.y - p.y) < 220) calm = 1; }
  if (threat > 0 && !calm) p.panic = Math.min(100, p.panic + threat * 9 * dt);
  else p.panic = Math.max(0, p.panic - DATA.CONST.PANIC_DECAY * (calm ? 3 : 1) * dt);
  if (p.panic >= 100 && p.narcosis <= 0) {
    p.narcosis = DATA.CONST.NARCOSIS_TIME;
    p.panic = 55;
    UI.toast('NITROGEN NARCOSIS — controls inverted!', 'warn');
    Audio.play('narcosis');
  }

  // Grab escape (mash WASD)
  if (p.grabbed) {
    if (!p.grabbed.alive) { p.grabbed = null; }
    else {
      for (const k of ['w', 'a', 's', 'd']) {
        if (keys[k] && !p.lastKeys[k]) p.grabMash++;
      }
      if (p.grabMash >= 12) { p.grabbed.state = 'retreat'; p.grabbed.timer = 2.5; p.grabbed = null; p.grabMash = 0; UI.toast('Broke free!', 'good'); }
    }
  }
  p.lastKeys = Object.assign({}, keys);

  // Aim
  p.aim = Math.atan2(game.mouse.wy - p.y, game.mouse.wx - p.x);
};

// Pickup / interact with loot (E)
Player.interact = function (game) {
  const p = game.player, world = game.world, save = game.save;
  if (!p.alive) return;
  // Extraction at boat
  if (p.depth < 3 && Math.abs(p.x - world.boatX) < 140) {
    Game.endDive(true, 'Extracted');
    return;
  }
  // Bait harvest from carcasses
  for (const c of world.creatures) {
    if (!c.alive && !c.harvested && c.def.bait && Math.hypot(c.x - p.x, c.y - p.y) < 50) {
      c.harvested = true; p.bait++;
      Contracts.event(game, 'bait');
      UI.toast('Harvested ' + c.def.name + ' meat as bait (Q to drop). Bait: ' + p.bait, 'good');
      return;
    }
  }
  // Loot
  let best = null, bd = 1e9;
  for (const l of world.loot) {
    if (l.picked) continue;
    const d = Math.hypot(l.x - p.x, l.y - p.y);
    if (d < 56 && d < bd) { best = l; bd = d; }
  }
  if (!best) return;
  if (best.locked && !best.opened) {
    if (p.tools.torch <= 0) { UI.toast('Locked — needs Plasma Blowtorch fuel (buy at shop).', 'warn'); return; }
    best.cutting = 0.01; // progress; completed in world update while E held
    UI.toast('Cutting... hold E', '');
    return;
  }
  Player.pickup(game, best);
};

Player.pickup = function (game, l) {
  const p = game.player, save = game.save, world = game.world;
  if (p.inventory.length >= p.slots) { UI.toast('Rig full (' + p.slots + ' slots). Drop something (G) or buy a bigger Salvage Rig.', 'warn'); return; }
  if (!Player.canCarry(p, l, save)) { UI.toast('Too heavy! Drop loot (G) or buy a bigger Salvage Rig.', 'warn'); return; }
  l.picked = true;
  p.inventory.push(l);
  Player.updatePhysicsStats(p, save);
  Audio.play('pickup', l.tier);
  const t = DATA.TIERS[l.tier];
  UI.toast('Picked up ' + t.name + ' — ' + l.name + ' (' + l.weight + ' kg)', l.tier);
  game.effects.pickupFlash = 0.4;
  if (l.legendary) {
    UI.toast('MAP-WIDE PREDATOR ALERT! Everything is coming for you.', 'warn');
    Creatures.alertAll(world, p);
    game.effects.shake = 18;
    Audio.play('alert');
  }
  if (p.overloaded) UI.toast('OVERLOADED — minimum speed, O2 burning fast', 'warn');
};

// Drop heaviest item (G) — the split-second choice when a shark is on you
Player.dropHeaviest = function (game) {
  const p = game.player, world = game.world;
  if (!p.inventory.length) { UI.toast('Nothing to drop.'); return; }
  let idx = 0;
  for (let i = 1; i < p.inventory.length; i++) if (p.inventory[i].weight > p.inventory[idx].weight) idx = i;
  const it = p.inventory.splice(idx, 1)[0];
  it.picked = false; it.x = p.x; it.y = p.y + 10; it.dropped = true; it.vy = 1;
  Player.updatePhysicsStats(p, game.save);
  UI.toast('Dropped ' + it.name + '. You can pick it back up.', 'warn');
};

Player.dropBait = function (game) {
  const p = game.player, world = game.world;
  if (p.bait <= 0) { UI.toast('No bait. Harvest a killed pike/eel with E.'); return; }
  p.bait--;
  world.baits.push({ x: p.x + p.facing * 30, y: p.y, t: 18, vy: 0.4 });
  UI.toast('Bait dropped — blood cloud spreading.', 'good');
  Audio.play('splash');
};

Player.dropFlare = function (game) {
  const p = game.player, world = game.world;
  if (p.tools.flare <= 0) { UI.toast('No flares.'); return; }
  p.tools.flare--;
  world.flares.push({ x: p.x, y: p.y + 6, t: 45, vy: 0.5 });
  UI.toast('Flare lit — safe zone for 45 s. Flares: ' + p.tools.flare, 'good');
  Audio.play('flare');
};

Player.fireDecoy = function (game) {
  const p = game.player, world = game.world;
  if (p.tools.decoy <= 0) { UI.toast('No sonic decoys.'); return; }
  p.tools.decoy--;
  world.decoys.push({ x: p.x + Math.cos(p.aim) * 320, y: p.y + Math.sin(p.aim) * 320, t: 15 });
  UI.toast('Sonic decoy pinging — predators are drawn to it for 15 s.', 'good');
  Audio.play('decoy');
};

Player.sonarPulse = function (game) {
  const p = game.player;
  if (!p.light.sonar) { UI.toast('Requires Acoustic Sonar Visor.'); return; }
  if (p.sonarCd > 0) return;
  p.sonarCd = 4;
  game.effects.sonar = 3.0;
  Audio.play('sonar');
};
