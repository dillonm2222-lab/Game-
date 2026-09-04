// Game state machine, input, save system, dive lifecycle, main loop
'use strict';

const Game = {
  state: 'menu', save: null, player: null, world: null, biome: null,
  camera: { x: 0, y: 0 }, keys: {}, mouse: { x: 0, y: 0, wx: 0, wy: 0, down: false },
  time: 0, last: 0, diveTime: 0, effects: {}, kills: {}, scoreKills: 0, paused: false,
};
const SAVE_KEY = 'abyssalGoldSave_v1';

Game.defaultSave = function () {
  return {
    wallet: 600, suit: 1, tank: 1, fins: 1, light: 1, rig: 1, weapons: { speargun: true }, boat: {}, contracts: [], contractsDone: [],
    supplies: { tape: 2, flare: 1, decoy: 0, torch: 0 }, crystals: 0, krakenEyes: 0,
    market: Object.assign({}, DATA.MARKET_DEFAULT),
    stats: { dives: 0, deaths: 0, earned: 0, kills: 0, bossKills: 0, best: 0 }, storySeen: false,
  };
};
Game.load = function () {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s || !s.stats) return null;
    const d = Game.defaultSave();   // fill fields added after the save was written
    for (const k in d) if (s[k] === undefined) s[k] = d[k];
    return s;
  } catch (e) { return null; }
};
Game.persist = function () { try { localStorage.setItem(SAVE_KEY, JSON.stringify(Game.save)); } catch (e) { } };

Game.init = function () {
  Render.init($('game'));
  Game.effects = { shake: 0, inkAlpha: 0, sonar: 0, flash: 0, pickupFlash: 0, swing: null };
  $('btn-new').onclick = () => { Audio.init(); Audio.play('click'); Game.save = Game.defaultSave(); Contracts.refill(Game.save); Game.persist(); UI.showStory(() => { Game.save.storySeen = true; Game.persist(); UI.renderShop(Game); }); };
  $('btn-continue').onclick = () => { Audio.init(); Audio.play('click'); Game.save = Game.load() || Game.defaultSave(); Contracts.refill(Game.save); UI.renderShop(Game); };
  $('btn-controls').onclick = () => { $('controls-box').classList.toggle('hidden'); };
  $('btn-dive').onclick = () => { Audio.init(); Game.startDive(UI.site, $('storm-chk').checked); };
  $('btn-menu').onclick = () => { Game.persist(); Game.state = 'menu'; UI.showScreen('menu'); };
  $('btn-abort').onclick = () => { Game.paused = false; $('pause').classList.add('hidden'); Game.endDive(false, 'Dive aborted'); };
  $('btn-continue').disabled = !Game.load();
  Game.bindInput();
  UI.showScreen('menu');
  requestAnimationFrame(Game.loop);
};

Game.bindInput = function () {
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
    if (k === 'tab') e.preventDefault();
    if (k === ' ') e.preventDefault();
    if (Game.state === 'dive') {
      if (k === 'escape') { Game.paused = !Game.paused; $('pause').classList.toggle('hidden', !Game.paused); return; }
      if (Game.paused) return;
      if (Game.keys[k]) return; // ignore auto-repeat for one-shot keys below
      Game.keys[k] = true;
      if (k === 'e') Player.interact(Game);
      if (k === 'r') Player.patchLeak(Game);
      if (k === 'g') Player.dropHeaviest(Game);
      if (k === 'q') Player.dropBait(Game);
      if (k === 'x') Player.dropFlare(Game);
      if (k === 'c') Player.fireDecoy(Game);
      if (k === 'v') Player.sonarPulse(Game);
      if (k === 'f') { Game.player.flashlight = !Game.player.flashlight; UI.toast('Flashlight ' + (Game.player.flashlight ? 'ON' : 'OFF' + (Game.player.suit.stealth ? ' — phantom camouflage active' : ''))); Audio.play('click'); }
      if (k >= '1' && k <= '5') Weapons.select(Game, parseInt(k) - 1);
    } else if (Game.state === 'summary' && k === 'enter') { $('btn-summary-ok').click(); }
  });
  window.addEventListener('keyup', (e) => { Game.keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { Game.keys = {}; });
  const cv = $('game');
  window.addEventListener('mousemove', (e) => { Game.mouse.x = e.clientX; Game.mouse.y = e.clientY; });
  cv.addEventListener('mousedown', (e) => { if (e.button === 0) { Game.mouse.down = true; if (Game.state === 'dive' && !Game.paused) Weapons.fire(Game); } });
  window.addEventListener('mouseup', () => { Game.mouse.down = false; });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('wheel', (e) => { if (Game.state === 'dive') Weapons.cycle(Game, e.deltaY > 0 ? 1 : -1); }, { passive: true });
};

// ---------- SHOP ----------
Game.buy = function (kind, it) {
  const s = Game.save;
  if (s.wallet < it.cost) { Audio.play('deny'); UI.toast('Insufficient funds on your Salvage Boat account.', 'warn'); return; }
  if (it.crystals && kind !== 'weapon') { if ((s.crystals || 0) < it.crystals) { Audio.play('deny'); return; } s.crystals -= it.crystals; }
  if (kind === 'weapon' && DATA.WEAPONS[it.id].crystals) { if ((s.krakenEyes || 0) < 1) { Audio.play('deny'); return; } s.krakenEyes -= 1; }
  s.wallet -= it.cost;
  if (kind === 'weapon') s.weapons[it.id] = true;
  else if (kind === 'boat') s.boat[it.id] = true;
  else if (kind === 'supply') s.supplies[it.id] = Math.min(DATA.SUPPLIES[it.id].max, s.supplies[it.id] + 1);
  else s[kind] = it.tier;
  Audio.play('buy'); Game.persist();
};

// ---------- DIVE LIFECYCLE ----------
Game.startDive = function (biomeId, storm) {
  const biome = DATA.BIOMES.find(b => b.id === biomeId) || DATA.BIOMES[0];
  if (Game.save.suit < biome.requiredSuit) { UI.toast('Suit not rated for this site.', 'warn'); return; }
  Game.biome = biome;
  Game.world = World.generate(biome, Game.save, { storm });
  if (storm) { biome._lootBoost = biome.lootBoost; for (const l of Game.world.loot) l.value = Math.round(l.value * 1.6); }
  Creatures.spawn(Game.world, biome, Game.save);
  Game.player = Player.create(Game.save, biome);
  Game.player.x = Game.world.boatX; Game.player.y = 40; Game.player.lastY = 40;
  Game.effects = { shake: 0, inkAlpha: 0, sonar: 0, flash: 0, pickupFlash: 0, swing: null };
  Game.kills = {}; Game.scoreKills = 0; Game.diveTime = 0; Game.paused = false; Game.keys = {};
  Game.camera.x = Game.player.x - Render.W / 2; Game.camera.y = 0;
  Contracts.startDive(Game);
  Game.state = 'dive';
  UI.showScreen('dive');
  UI.toast('Dive site: ' + biome.name + (storm ? ' — HEAVY STORM' : '') + '. WASD to swim, mouse to aim. Return to the boat and press E to extract.', '');
  if (Game.save.stats.dives === 0) setTimeout(() => UI.toast('Tutorial: the heavier your haul, the slower you swim and the faster you burn O2. Ascend slowly.', 'good'), 3500);
  Audio.play('splash');
};

Game.endDive = function (success, reason) {
  if (Game.state !== 'dive') return;
  Game.state = 'summary';
  const s = Game.save, p = Game.player;
  s.stats.dives++;
  if (!success) s.stats.deaths++;
  s.stats.kills += Object.values(Game.kills).reduce((a, b) => a + b, 0);
  // supplies consumed
  s.supplies = Object.assign({}, p.tools);
  const result = { success, reason, items: [], extra: [], penalty: 0 };
  if (success) {
    for (const it of p.inventory) {
      const mult = s.market[it.tier];
      result.items.push({ name: it.name, tier: it.tier, base: it.value, mult, sale: it.value * mult, barnacled: it.barnacled, restored: 0 });
      s.market[it.tier] = Math.max(0.4, s.market[it.tier] * 0.96); // flooding the market drops prices
      if (it.crystal) s.crystals = (s.crystals || 0) + 1;
    }
    if (Game.scoreKills) result.extra.push(['Predator bounties', fmt(Game.scoreKills)]);
    Contracts.event(Game, 'extract', { items: p.inventory, value: p.inventory.reduce((a, i) => a + i.value, 0) });
    const pay = Contracts.payout(Game);
    for (const l of pay.lines) result.extra.push([l[0], fmt(l[1])]);
    result.contractPay = pay.total;
    if (p.bends > 35 && !s.boat.decomp) {
      const pct = s.boat.medic ? 0.1 : 0.25; result.penalty = pct;
      result.extra.push(['Medical bill (decompression sickness)', '-' + Math.round(pct * 100) + '% of haul']);
    }
  }
  if (!success) for (const c of s.contracts || []) if (c.perDive) { c.progress = 0; c.done = false; }
  // market recovers toward 100% each dive
  for (const t in s.market) s.market[t] = Math.min(1.3, s.market[t] + (1 - s.market[t]) * 0.12 + 0.02);
  Game.persist();
  setTimeout(() => UI.renderSummary(Game, result), success ? 400 : 1600);
};

Game.summaryTotal = function (r) {
  let t = r.items.reduce((a, i) => a + i.sale, 0) + (r.success ? Game.scoreKills : 0);
  t *= (1 - r.penalty);
  t += r.contractPay || 0;
  for (const e of r.extra) if (typeof e[1] === 'string' && e[1].startsWith('-$')) t -= parseInt(e[1].slice(2));
  return Math.max(0, t);
};

Game.finishSummary = function (r) {
  const total = Math.round(Game.summaryTotal(r));
  Game.save.wallet += total; Game.save.stats.earned += total; Game.save.stats.best = Math.max(Game.save.stats.best, total);
  Game.persist();
  Game.state = 'shop';
  UI.renderShop(Game);
};

// ---------- MAIN LOOP ----------
Game.loop = function (ts) {
  requestAnimationFrame(Game.loop);
  const dt = Math.min(0.05, (ts - Game.last) / 1000 || 0.016);
  Game.last = ts;
  if (Game.state !== 'dive' || Game.paused) return;
  Game.time += dt; Game.diveTime += dt;
  const p = Game.player, w = Game.world;
  Game.mouse.wx = Game.mouse.x + Game.camera.x; Game.mouse.wy = Game.mouse.y + Game.camera.y;
  Player.update(Game, dt);
  World.update(Game, dt);
  Creatures.update(Game, dt);
  Weapons.update(Game, dt);
  if (Game.mouse.down && p.weapon && DATA.WEAPONS[p.weapon].type === 'projectile') Weapons.fire(Game);
  Audio.update(Game, dt);
  // effects decay
  Game.effects.shake = Math.max(0, Game.effects.shake - dt * 40);
  Game.effects.sonar = Math.max(0, Game.effects.sonar - dt);
  Game.effects.pickupFlash = Math.max(0, Game.effects.pickupFlash - dt);
  // camera follows the diver; tighter in silt-outs, shakes with panic
  const tx = p.x - Render.W / 2, ty = p.y - Render.H / 2;
  Game.camera.x += (tx - Game.camera.x) * 0.12; Game.camera.y += (ty - Game.camera.y) * 0.12;
  Game.camera.x = Math.max(0, Math.min(w.width - Render.W, Game.camera.x));
  Game.camera.y = Math.max(-120, Math.min(w.height - Render.H, Game.camera.y));
  const sh = Game.effects.shake + p.panic / 100 * 3;
  if (sh > 0) { Game.camera.x += (Math.random() - 0.5) * sh; Game.camera.y += (Math.random() - 0.5) * sh; }
  Render.draw(Game);
  UI.updateHUD(Game);
};

window.addEventListener('DOMContentLoaded', Game.init);
