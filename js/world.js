// World generation: terrain blocks, wrecks, loot placement, particles, flares/bait/decoys
'use strict';

const World = {};

function rand(a, b) { return a + Math.random() * (b - a); }
function randi(a, b) { return Math.floor(rand(a, b + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

World.generate = function (biome, save, opts) {
  opts = opts || {};
  const height = biome.maxDepth * biome.pxPerM;
  const world = {
    biome, width: biome.width, height,
    blocks: [], loot: [], creatures: [], projectiles: [], particles: [], bubbles: [],
    flares: [], baits: [], decoys: [], inkClouds: [], debris: [], hazards: [], beams: [], texts: [],
    boatX: biome.width * 0.5, storm: !!opts.storm, blackTide: 0, blackTideCd: rand(60, 120),
    pull: null, wrecks: [], collapseTimer: 0, time: 0, legendaryAlert: false,
    floorY: [], seed: Math.random(),
  };
  const W = world.width, H = height;

  // ---- Seabed heightmap (columns of solid floor) ----
  const colW = 40;
  const cols = Math.ceil(W / colW);
  let y = H - rand(80, 160);
  for (let i = 0; i < cols; i++) {
    y += rand(-26, 26);
    y = Math.max(H - 260, Math.min(H - 50, y));
    world.floorY[i] = y;
    world.blocks.push({ x: i * colW, y, w: colW + 1, h: H - y + 200, type: 'floor' });
  }
  // Side walls so player cannot leave
  world.blocks.push({ x: -200, y: -200, w: 200, h: H + 400, type: 'wall' });
  world.blocks.push({ x: W, y: -200, w: 200, h: H + 400, type: 'wall' });

  // ---- Rocks / ledges scattered through the water column ----
  for (let i = 0; i < biome.rocks; i++) {
    const rw = rand(60, 220), rh = rand(28, 90);
    const rx = rand(100, W - 100 - rw), ry = rand(H * 0.18, H - 300);
    if (Math.abs(rx + rw / 2 - world.boatX) < 250 && ry < 400) continue;
    world.blocks.push({ x: rx, y: ry, w: rw, h: rh, type: 'rock' });
  }

  // ---- Wrecks: hollow rectangles with door gaps, rooms hold better loot ----
  for (let i = 0; i < biome.wrecks; i++) {
    const ww = rand(260, 460), wh = rand(120, 220);
    const wx = (W / (biome.wrecks + 1)) * (i + 1) - ww / 2 + rand(-120, 120);
    const depthFrac = 0.35 + (i / biome.wrecks) * 0.6;
    const wy = Math.min(H - 320, H * depthFrac - wh / 2);
    const t = 12;
    const wreck = { x: wx, y: wy, w: ww, h: wh, integrity: 100, collapsed: false, label: biome.wreckLabel };
    world.wrecks.push(wreck);
    // top, bottom
    world.blocks.push({ x: wx, y: wy, w: ww, h: t, type: 'wreck', wreck });
    world.blocks.push({ x: wx, y: wy + wh - t, w: ww, h: t, type: 'wreck', wreck });
    // left wall with a door gap
    const doorY = wy + rand(20, wh - 70);
    world.blocks.push({ x: wx, y: wy, w: t, h: doorY - wy, type: 'wreck', wreck });
    world.blocks.push({ x: wx, y: doorY + 50, w: t, h: wy + wh - doorY - 50, type: 'wreck', wreck });
    // right wall with a door gap
    const doorY2 = wy + rand(20, wh - 70);
    world.blocks.push({ x: wx + ww - t, y: wy, w: t, h: doorY2 - wy, type: 'wreck', wreck });
    world.blocks.push({ x: wx + ww - t, y: doorY2 + 50, w: t, h: wy + wh - doorY2 - 50, type: 'wreck', wreck });
    // an interior bulkhead
    const bx = wx + ww * rand(0.35, 0.65);
    world.blocks.push({ x: bx, y: wy + t, w: t, h: wh * 0.5, type: 'wreck', wreck });
    wreck.interiorY = wy + wh - t - 18;
  }

  // ---- Boss arena (trench): stone pillars around a central altar ----
  if (biome.boss === 'kraken') {
    const ax = W * 0.5, ay = H - 320;
    world.arena = { x: ax, y: ay, r: 420 };
    for (let k = -3; k <= 3; k++) {
      if (k === 0) continue;
      world.blocks.push({ x: ax + k * 130 - 14, y: ay - 240, w: 28, h: 240, type: 'pillar', hp: 3 });
    }
  }

  // ---- Loot placement, tier rolled by depth fraction ----
  const lootPool = (frac) => {
    const allowed = DATA.LOOT.filter(l => DATA.TIERS[l.tier].minDepth <= frac && !l.legendary);
    // weight by rarity
    const weights = { common: 10, uncommon: 6, rare: 3, epic: 1.2, legendary: 0 };
    const bag = [];
    for (const l of allowed) for (let n = 0; n < weights[l.tier] * 2; n++) bag.push(l);
    return pick(bag);
  };
  const placeLoot = (x, y, def) => {
    const item = Object.assign({}, def, { x, y, picked: false, opened: false, cutting: 0, id: def.id + '_' + world.loot.length });
    const boost = (def.tier === 'rare' || def.tier === 'epic') ? 1 + (biome.lootBoost - 1) * 0.4 : biome.lootBoost; // early sites boost cheap loot most
    item.value = Math.round(def.value * boost * rand(0.85, 1.25));
    item.barnacled = def.artifact && Math.random() < 0.6;
    world.loot.push(item);
  };
  for (let i = 0; i < biome.lootCount; i++) {
    const inWreck = world.wrecks.length && Math.random() < 0.42;
    if (inWreck) {
      const wr = pick(world.wrecks);
      const frac = wr.y / H + 0.12;
      placeLoot(rand(wr.x + 30, wr.x + wr.w - 30), wr.interiorY, lootPool(Math.min(1, frac)));
    } else {
      const ci = randi(1, cols - 2);
      const x = ci * colW + colW / 2, fy = world.floorY[ci] - 14;
      const frac = fy / H;
      placeLoot(x, fy, lootPool(frac));
    }
  }
  // Legendary: one per map, at the deepest point (or the altar)
  if (biome.id !== 'lake' || Math.random() < 0.5) {
    const def = biome.boss === 'kraken' ? DATA.LOOT.find(l => l.id === 'monolith') : DATA.LOOT.find(l => l.id === 'chest');
    let lx, ly;
    if (world.arena) { lx = world.arena.x; ly = world.arena.y - 20; }
    else {
      let deepest = 0;
      for (let i = 1; i < cols - 1; i++) if (world.floorY[i] > world.floorY[deepest]) deepest = i;
      lx = deepest * colW + colW / 2; ly = world.floorY[deepest] - 22;
    }
    placeLoot(lx, ly, def);
  }
  // Abyssal crystals only in trench fissures
  if (biome.id === 'trench') {
    for (let i = 0; i < 4; i++) {
      const ci = randi(1, cols - 2);
      placeLoot(ci * colW + colW / 2, world.floorY[ci] - 12, DATA.LOOT.find(l => l.id === 'crystal'));
    }
  }
  // Thermal vents (trench)
  if (biome.id === 'trench') {
    for (let i = 0; i < 5; i++) {
      const ci = randi(2, cols - 3);
      world.hazards.push({ type: 'vent', x: ci * colW + colW / 2, y: world.floorY[ci], t: rand(0, 6), active: false });
    }
  }

  // Marine snow particles
  for (let i = 0; i < 420; i++) {
    world.particles.push({ x: rand(0, W), y: rand(0, H), r: rand(0.6, 2.2), vx: rand(-0.1, 0.1), vy: rand(0.05, 0.35), a: rand(0.2, 0.8) });
  }
  return world;
};

World.floorAt = function (world, x) {
  const i = Math.max(0, Math.min(world.floorY.length - 1, Math.floor(x / 40)));
  return world.floorY[i];
};

// Circle vs AABB resolution. Returns {any, hard}
World.resolveCircle = function (world, e) {
  let any = false, hard = false;
  for (const b of world.blocks) {
    if (b.broken) continue;
    if (e.x + e.radius < b.x || e.x - e.radius > b.x + b.w || e.y + e.radius < b.y || e.y - e.radius > b.y + b.h) continue;
    const cx = Math.max(b.x, Math.min(e.x, b.x + b.w));
    const cy = Math.max(b.y, Math.min(e.y, b.y + b.h));
    let dx = e.x - cx, dy = e.y - cy;
    let d = Math.hypot(dx, dy);
    if (d >= e.radius) continue;
    any = true;
    if (b.type === 'wreck' || b.type === 'rock') hard = true;
    if (d === 0) {
      // inside the box: push out along smallest axis
      const l = e.x - b.x, r = b.x + b.w - e.x, t = e.y - b.y, bo = b.y + b.h - e.y;
      const m = Math.min(l, r, t, bo);
      if (m === l) { e.x = b.x - e.radius; e.vx = 0; }
      else if (m === r) { e.x = b.x + b.w + e.radius; e.vx = 0; }
      else if (m === t) { e.y = b.y - e.radius; e.vy = 0; }
      else { e.y = b.y + b.h + e.radius; e.vy = 0; }
    } else {
      const push = e.radius - d;
      e.x += dx / d * push; e.y += dy / d * push;
      // kill velocity into the surface
      const dot = e.vx * dx / d + e.vy * dy / d;
      if (dot < 0) { e.vx -= dot * dx / d; e.vy -= dot * dy / d; }
    }
  }
  return { any, hard };
};

World.pointSolid = function (world, x, y) {
  for (const b of world.blocks) {
    if (b.broken) continue;
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
};

World.lineBlocked = function (world, x1, y1, x2, y2) {
  const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 12);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (World.pointSolid(world, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return true;
  }
  return false;
};

World.text = function (world, x, y, text, color) {
  world.texts.push({ x, y, text, color: color || '#fff', t: 1.1, vy: -0.7 });
};

World.spawnBubbles = function (world, x, y, n) {
  for (let i = 0; i < n; i++) world.bubbles.push({ x: x + rand(-4, 4), y, r: rand(1.5, 4), vy: rand(-1.2, -2.4), vx: rand(-0.3, 0.3), t: rand(2, 5) });
};

World.silt = function (world, x, y, n) {
  for (let i = 0; i < n; i++) world.inkClouds.push({ x: x + rand(-20, 20), y: y + rand(-10, 10), r: rand(20, 45), t: rand(2, 5), max: 5, color: '120,100,70', silt: true });
};

World.ink = function (world, x, y, big) {
  const n = big ? 10 : 3;
  for (let i = 0; i < n; i++) world.inkClouds.push({ x: x + rand(-80, 80), y: y + rand(-60, 60), r: rand(90, 180), t: rand(7, 11), max: 11, color: '5,2,12', silt: false });
};

World.explode = function (game, x, y, radius, dmg, source) {
  const world = game.world, p = game.player;
  game.effects.shake = Math.max(game.effects.shake, 22);
  game.effects.flash = 0.25;
  Audio.play('explode');
  for (let i = 0; i < 24; i++) world.bubbles.push({ x, y, r: rand(2, 7), vx: rand(-4, 4), vy: rand(-5, 2), t: rand(1, 2) });
  for (const c of world.creatures) {
    if (!c.alive) continue;
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < radius + c.radius) Creatures.damage(game, c, dmg * (1 - d / (radius + c.radius) * 0.5), { explosive: true });
  }
  const pd = Math.hypot(p.x - x, p.y - y);
  if (pd < radius * 0.7 && source !== 'kraken') Player.takeDamage(game, 22, 'your own explosion', 0.6);
  // Explosions weaken wrecks and pillars
  for (const b of world.blocks) {
    if (b.broken) continue;
    const bx = Math.max(b.x, Math.min(x, b.x + b.w)), by = Math.max(b.y, Math.min(y, b.y + b.h));
    if (Math.hypot(bx - x, by - y) < radius) {
      if (b.wreck) World.damageWreck(game, b.wreck, 45);
      if (b.type === 'pillar') { b.hp--; if (b.hp <= 0) World.breakBlock(game, b); }
    }
  }
};

World.breakBlock = function (game, b) {
  b.broken = true;
  for (let i = 0; i < 6; i++) game.world.debris.push({ x: b.x + b.w / 2 + rand(-b.w / 2, b.w / 2), y: b.y + rand(0, b.h), w: rand(14, 30), h: rand(14, 30), vy: rand(0.5, 2), vx: rand(-1, 1), t: 6, dmg: 12 });
  World.silt(game.world, b.x + b.w / 2, b.y + b.h, 8);
  game.effects.shake = Math.max(game.effects.shake, 14);
  Audio.play('collapse');
};

// Dynamic structural collapse: hull loses integrity when you linger inside, use explosives, or sharks ram it
World.damageWreck = function (game, wreck, amount) {
  if (wreck.collapsed) return;
  wreck.integrity -= amount;
  if (wreck.integrity <= 40 && !wreck.warned) { wreck.warned = true; UI.toast('The ' + wreck.label + ' is groaning — structure unstable!', 'warn'); Audio.play('groan'); }
  if (wreck.integrity <= 0) {
    wreck.collapsed = true;
    UI.toast('STRUCTURAL COLLAPSE! Find another way out!', 'warn');
    game.effects.shake = 26;
    Audio.play('collapse');
    // Seal one door with a fallen beam and drop debris
    const doors = game.world.blocks.filter(b => b.wreck === wreck && b.h > 0 && b.w === 12);
    const side = Math.random() < 0.5 ? wreck.x : wreck.x + wreck.w - 12;
    game.world.blocks.push({ x: side, y: wreck.y, w: 12, h: wreck.h, type: 'wreck', wreck, beam: true });
    for (let i = 0; i < 10; i++) game.world.debris.push({ x: rand(wreck.x + 20, wreck.x + wreck.w - 20), y: wreck.y + 14, w: rand(12, 28), h: rand(12, 28), vy: rand(0.6, 1.6), vx: 0, t: 7, dmg: 14 });
    World.silt(game.world, wreck.x + wreck.w / 2, wreck.y + wreck.h / 2, 16);
  }
};

World.playerInWreck = function (world, p) {
  for (const w of world.wrecks) if (p.x > w.x && p.x < w.x + w.w && p.y > w.y && p.y < w.y + w.h) return w;
  return null;
};

World.update = function (game, dt) {
  const world = game.world, p = game.player;
  world.time += dt;
  world.pull = null;

  // Loot: cutting locked safes (hold E), dropped loot sinks
  for (const l of world.loot) {
    if (l.picked) continue;
    if (l.dropped) {
      l.vy = Math.min(3, (l.vy || 0) + 0.1); l.y += l.vy;
      const fy = World.floorAt(world, l.x) - 12;
      const solid = World.pointSolid(world, l.x, l.y + 8);
      if (l.y >= fy || solid) { l.y = solid ? solid.y - 8 : fy; l.dropped = false; }
    }
    if (l.cutting > 0 && !l.opened) {
      if (game.keys.e && Math.hypot(l.x - p.x, l.y - p.y) < 60 && p.alive) {
        l.cutting += dt / 3;
        if (Math.random() < 0.6) world.bubbles.push({ x: l.x + rand(-8, 8), y: l.y, r: rand(1, 3), vy: -1.5, vx: rand(-0.5, 0.5), t: 1, spark: true });
        if (l.cutting >= 1) {
          l.opened = true; l.cutting = 0; p.tools.torch--;
          UI.toast('Cut open! Press E to take it. Torch fuel: ' + p.tools.torch, 'good');
          Audio.play('unlock');
          // noise attracts nearby predators
          for (const c of world.creatures) if (c.alive && Math.hypot(c.x - l.x, c.y - l.y) < 700) c.alert = 6;
        }
      } else { l.cutting = 0; }
    }
  }

  // Lingering inside a wreck slowly stresses the hull
  const inW = World.playerInWreck(world, p);
  if (inW && p.alive) World.damageWreck(game, inW, dt * 2.2 * (p.suit.tier >= 4 ? 2 : 1));

  // Flares
  for (const f of world.flares) {
    f.t -= dt;
    const fy = World.floorAt(world, f.x) - 6;
    if (f.y < fy && !World.pointSolid(world, f.x, f.y + 6)) f.y += f.vy;
    if (Math.random() < 0.3) world.bubbles.push({ x: f.x + rand(-3, 3), y: f.y, r: rand(0.5, 1.5), vy: -0.8, vx: 0, t: 1, spark: true });
  }
  world.flares = world.flares.filter(f => f.t > 0);
  for (const b of world.baits) { b.t -= dt; const fy = World.floorAt(world, b.x) - 6; if (b.y < fy) b.y += b.vy; }
  world.baits = world.baits.filter(b => b.t > 0);
  for (const d of world.decoys) d.t -= dt;
  world.decoys = world.decoys.filter(d => d.t > 0);

  // Ink/silt clouds
  for (const c of world.inkClouds) { c.t -= dt; c.r += dt * 6; }
  world.inkClouds = world.inkClouds.filter(c => c.t > 0);
  let ink = 0;
  for (const c of world.inkClouds) {
    if (c.silt) continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < c.r) ink = Math.max(ink, Math.min(1, (c.r - d) / c.r + 0.35) * Math.min(1, c.t / 2));
  }
  game.effects.inkAlpha += (ink - game.effects.inkAlpha) * Math.min(1, dt * 4);

  // Debris falling
  for (const d of world.debris) {
    d.t -= dt; d.vy = Math.min(4, d.vy + 0.08); d.y += d.vy; d.x += d.vx;
    if (World.pointSolid(world, d.x, d.y + d.h)) { d.vy = 0; d.vx = 0; }
    if (p.alive && d.vy > 0.5 && Math.abs(d.x - p.x) < d.w / 2 + p.radius && Math.abs(d.y - p.y) < d.h / 2 + p.radius) {
      Player.takeDamage(game, d.dmg, 'falling debris', 0.5); d.t = 0;
    }
  }
  world.debris = world.debris.filter(d => d.t > 0);

  // Thermal vents (trench)
  for (const h of world.hazards) {
    h.t -= dt;
    if (h.t <= 0) { h.active = !h.active; h.t = h.active ? rand(3, 5) : rand(4, 9); }
    if (h.active) {
      if (Math.random() < 0.8) world.bubbles.push({ x: h.x + rand(-10, 10), y: h.y, r: rand(2, 5), vy: rand(-3, -5), vx: rand(-0.4, 0.4), t: 1.5, hot: true });
      if (p.alive && Math.abs(p.x - h.x) < 28 && p.y < h.y && p.y > h.y - 220) {
        p.hp -= 18 * dt; p.vy -= 0.35; p.panic = Math.min(100, p.panic + 20 * dt);
        if (p.hp <= 0) { p.hp = 0; Player.die(game, 'Boiled by a thermal vent'); }
      }
    }
  }

  // Black Tide event: blinding water, frenzied predators, richer loot exposed
  world.blackTideCd -= dt;
  if (world.blackTideCd <= 0 && world.blackTide <= 0 && world.biome.id !== 'lake') {
    world.blackTide = 25; world.blackTideCd = rand(120, 200);
    UI.toast('⚠ BLACK TIDE — methane burst! Visibility zero, predators frenzied, vaults exposed.', 'warn');
    Audio.play('alert');
    for (const c of world.creatures) if (c.alive) c.frenzy = 25;
    // expose a hidden vault
    const ci = randi(2, world.floorY.length - 3);
    const def = pick(DATA.LOOT.filter(l => l.tier === 'rare' || l.tier === 'epic'));
    world.loot.push(Object.assign({}, def, { x: ci * 40 + 20, y: world.floorY[ci] - 14, picked: false, opened: false, cutting: 0, value: Math.round(def.value * world.biome.lootBoost * 1.5), id: 'tide' + world.loot.length, tide: true }));
  }
  if (world.blackTide > 0) world.blackTide -= dt;

  // Particles
  for (const q of world.particles) {
    q.x += q.vx + (world.storm ? Math.sin(world.time) * 0.4 : 0); q.y += q.vy;
    if (q.y > world.height) { q.y = 0; q.x = rand(0, world.width); }
    if (q.x < 0) q.x = world.width; if (q.x > world.width) q.x = 0;
  }
  for (const b of world.bubbles) { b.t -= dt; b.x += b.vx; b.y += b.vy; b.vy -= 0.02; }
  for (const t of world.texts) { t.t -= dt; t.y += t.vy; }
  world.texts = world.texts.filter(t => t.t > 0);
  world.bubbles = world.bubbles.filter(b => b.t > 0 && b.y > 0);
};
