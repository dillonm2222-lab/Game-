// Contracts: plain-English paid tasks posted on the boat. Three active at a time; completed ones pay at extraction.
'use strict';

const Contracts = {};

// Templates. perDive contracts reset every dive; the rest keep progress across dives.
Contracts.TEMPLATES = [
  { kind: 'collect', tier: 'any',      n: 3, reward: 250,  text: 'Pick up 3 items of any kind', tut: true },
  { kind: 'kill',    type: 'pike',     n: 2, reward: 300,  text: 'Kill 2 Pikes', tut: true },
  { kind: 'depth',   m: 25,            reward: 250,  text: 'Dive down to 25 m', tut: true },
  { kind: 'kill',    type: 'pike',     n: 4, reward: 450,  text: 'Kill 4 Pikes' },
  { kind: 'kill',    type: 'eel',      n: 2, reward: 500,  text: 'Kill 2 Electric Eels' },
  { kind: 'bait',    n: 2,             reward: 350,  text: 'Harvest bait from 2 dead fish (press E on the body)' },
  { kind: 'collect', tier: 'uncommon', n: 2, reward: 600,  text: 'Bring back 2 green (Uncommon) items' },
  { kind: 'collect', tier: 'common',   n: 5, reward: 500,  text: 'Bring back 5 white (Common) items' },
  { kind: 'find',    loot: 'safe',     reward: 900,  text: 'Cut open and recover a Vintage Cash Safe (needs torch fuel)' },
  { kind: 'haul',    value: 1500,      reward: 700,  text: 'Come back with $1,500 of loot in one dive', perDive: true },
  { kind: 'noBreach',                  reward: 600,  text: 'Finish a dive without a single suit breach', perDive: true },
  { kind: 'patch',   n: 2,             reward: 300,  text: 'Patch 2 suit breaches (press R)' },
  { kind: 'depth',   m: 38,            reward: 500,  text: 'Touch the bottom of the lake (38 m)' },
  // ocean+
  { kind: 'kill',    type: 'shark',    n: 2, reward: 1800, text: 'Kill 2 Reef Sharks', minSuit: 2 },
  { kind: 'kill',    type: 'moray',    n: 1, reward: 1200, text: 'Kill a Giant Moray', minSuit: 2 },
  { kind: 'collect', tier: 'rare',     n: 2, reward: 2500, text: 'Bring back 2 blue (Rare) items', minSuit: 2 },
  { kind: 'find',    loot: 'bullion',  reward: 2200, text: 'Recover a Gold Bullion Bar', minSuit: 2 },
  { kind: 'depth',   m: 150,           reward: 1500, text: 'Dive down to 150 m', minSuit: 2 },
  { kind: 'haul',    value: 8000,      reward: 3000, text: 'Come back with $8,000 of loot in one dive', perDive: true, minSuit: 2 },
  { kind: 'boss',    type: 'greatwhite', reward: 8000, text: 'Kill the Great White', minSuit: 2 },
  // trench
  { kind: 'collect', tier: 'epic',     n: 1, reward: 6000, text: 'Bring back a purple (Epic) item', minSuit: 3 },
  { kind: 'find',    loot: 'crystal',  reward: 5000, text: 'Recover an Abyssal Crystal', minSuit: 3 },
  { kind: 'depth',   m: 450,           reward: 5000, text: 'Dive down to 450 m', minSuit: 3 },
  { kind: 'boss',    type: 'kraken',   reward: 30000, text: 'Kill the Abyssal Kraken', minSuit: 3 },
  { kind: 'find',    loot: 'monolith', reward: 40000, text: 'Recover the Solid Gold Monolith', minSuit: 3 },
];

Contracts.make = function (t) {
  return { id: Math.random().toString(36).slice(2, 8), kind: t.kind, type: t.type, tier: t.tier, loot: t.loot, m: t.m, value: t.value, n: t.n || 1, reward: t.reward, text: t.text, perDive: !!t.perDive, progress: 0, done: false };
};

// Keep three contracts on the board. Never two of the same text.
Contracts.refill = function (save) {
  if (!save.contracts) save.contracts = [];
  if (!save.contractsDone) save.contractsDone = [];
  const first = save.stats.dives === 0 && save.contracts.length === 0;
  while (save.contracts.length < 3) {
    let pool = Contracts.TEMPLATES.filter(t => (t.minSuit || 1) <= save.suit && !save.contracts.some(c => c.text === t.text) && !save.contractsDone.includes(t.text));
    if (first) pool = pool.filter(t => t.tut);
    if (!pool.length) pool = Contracts.TEMPLATES.filter(t => (t.minSuit || 1) <= save.suit && !save.contracts.some(c => c.text === t.text));
    if (!pool.length) break;
    // prefer contracts for the best site the player can reach
    const best = pool.filter(t => (t.minSuit || 1) === Math.min(save.suit, 3));
    const t = (best.length && Math.random() < 0.6 ? best : pool)[Math.floor(Math.random() * (best.length && Math.random() < 0.6 ? best : pool).length)];
    save.contracts.push(Contracts.make(t));
  }
};

Contracts.startDive = function (game) {
  for (const c of game.save.contracts) if (c.perDive) { c.progress = 0; c.done = false; }
  game.diveStats = { breaches: 0, patches: 0, maxDepth: 0 };
};

Contracts.progressText = function (c) {
  switch (c.kind) {
    case 'kill': case 'collect': case 'bait': case 'patch': return c.progress + '/' + c.n;
    case 'depth': return c.done ? 'done' : 'reach ' + c.m + ' m';
    case 'haul': return c.done ? 'done' : 'in one dive';
    case 'noBreach': return c.done ? 'done' : 'no breaches yet';
    default: return c.done ? 'done' : 'not yet';
  }
};

// Events fired by gameplay: kill, bait, patch, breach, depth, pickup, extract
Contracts.event = function (game, type, payload) {
  const save = game.save; if (!save || !save.contracts) return;
  const ds = game.diveStats || (game.diveStats = { breaches: 0, patches: 0, maxDepth: 0 });
  if (type === 'breach') ds.breaches++;
  if (type === 'patch') ds.patches++;
  if (type === 'depth') ds.maxDepth = Math.max(ds.maxDepth, payload);
  for (const c of save.contracts) {
    if (c.done) continue;
    let was = c.progress;
    if (c.kind === 'kill' && type === 'kill' && payload === c.type) c.progress++;
    if (c.kind === 'boss' && type === 'kill' && payload === c.type) c.progress = 1;
    if (c.kind === 'bait' && type === 'bait') c.progress++;
    if (c.kind === 'patch' && type === 'patch') c.progress++;
    if (c.kind === 'depth' && type === 'depth' && payload >= c.m) c.progress = 1;
    if (c.kind === 'collect' && type === 'extract') c.progress += payload.items.filter(i => c.tier === 'any' || i.tier === c.tier).length;
    if (c.kind === 'find' && type === 'extract' && payload.items.some(i => i.id.startsWith(c.loot))) c.progress = 1;
    if (c.kind === 'haul' && type === 'extract' && payload.value >= c.value) c.progress = 1;
    if (c.kind === 'noBreach' && type === 'extract' && ds.breaches === 0) c.progress = 1;
    if (c.progress >= c.n) { c.done = true; if (type !== 'extract') { UI.toast('CONTRACT COMPLETE: ' + c.text + ' — $' + c.reward.toLocaleString() + ' paid at the boat', 'legendary'); Audio.play('pickup', 'legendary'); } }
    else if (c.progress !== was && type !== 'extract') UI.toast('Contract: ' + c.text + ' (' + Contracts.progressText(c) + ')', 'good');
  }
};

// Called on successful extraction. Returns [[label, amount]] lines and total; replaces finished contracts.
Contracts.payout = function (game) {
  const save = game.save, lines = []; let total = 0;
  const done = save.contracts.filter(c => c.done);
  for (const c of done) { lines.push(['Contract: ' + c.text, c.reward]); total += c.reward; save.contractsDone.push(c.text); save.stats.contracts = (save.stats.contracts || 0) + 1; }
  save.contracts = save.contracts.filter(c => !c.done);
  Contracts.refill(save);
  return { lines, total };
};

Contracts.abandon = function (save, id) {
  save.contracts = save.contracts.filter(c => c.id !== id);
  Contracts.refill(save);
};
