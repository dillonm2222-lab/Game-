// ABYSSAL GOLD: RISK & RESURFACE — static game data (loot, creatures, biomes, shop)
'use strict';

const DATA = {};

// ---------- LOOT TIERS ----------
// weight in kg, value in $. Higher tiers are heavier and slow WASD movement / burn O2 faster.
DATA.TIERS = {
  common:    { name: 'Common',    color: '#e8e8e8', glow: 'rgba(232,232,232,0.6)', minDepth: 0 },
  uncommon:  { name: 'Uncommon',  color: '#4ade80', glow: 'rgba(74,222,128,0.6)',  minDepth: 0.15 },
  rare:      { name: 'Rare',      color: '#60a5fa', glow: 'rgba(96,165,250,0.7)',  minDepth: 0.35 },
  epic:      { name: 'Epic',      color: '#c084fc', glow: 'rgba(192,132,252,0.8)', minDepth: 0.6 },
  legendary: { name: 'Legendary', color: '#fbbf24', glow: 'rgba(251,191,36,0.9)',  minDepth: 0.85 },
};

DATA.LOOT = [
  // common
  { id: 'coins',     tier: 'common',   name: 'Loose Silver Coins',   value: 120,  weight: 4,  artifact: false },
  { id: 'watch',     tier: 'common',   name: 'Old Pocket Watch',      value: 180,  weight: 2,  artifact: true },
  { id: 'tackle',    tier: 'common',   name: 'Lost Tackle Box',       value: 90,   weight: 6,  artifact: false },
  { id: 'anchor',    tier: 'common',   name: 'Iron Anchor Fragment',  value: 150,  weight: 14, artifact: false },
  // uncommon
  { id: 'doubloons', tier: 'uncommon', name: 'Spanish Doubloons',     value: 550,  weight: 8,  artifact: false },
  { id: 'compass',   tier: 'uncommon', name: 'Intricate Ship Compass', value: 700, weight: 3,  artifact: true },
  { id: 'helmet',    tier: 'uncommon', name: 'Vintage Diving Helmet', value: 800,  weight: 16, artifact: true },
  { id: 'safe',      tier: 'uncommon', name: 'Vintage Cash Safe',     value: 1200, weight: 30, artifact: false, locked: true },
  // rare
  { id: 'bullion',   tier: 'rare',     name: 'Gold Bullion Bar',      value: 2600, weight: 24, artifact: false },
  { id: 'necklace',  tier: 'rare',     name: 'Emerald Necklace',      value: 3100, weight: 2,  artifact: true },
  { id: 'docs',      tier: 'rare',     name: 'Sealed Military Case',  value: 2200, weight: 12, artifact: true, locked: true },
  // epic
  { id: 'mask',      tier: 'epic',     name: 'Aztec Gold Mask',       value: 7500, weight: 28, artifact: true },
  { id: 'crystal',   tier: 'epic',     name: 'Abyssal Crystal',       value: 6000, weight: 18, artifact: false, crystal: true },
  // legendary
  { id: 'chest',     tier: 'legendary', name: "Captain's Fortune Chest", value: 22000, weight: 70, artifact: false, legendary: true, locked: true },
  { id: 'monolith',  tier: 'legendary', name: 'Solid Gold Monolith',  value: 45000, weight: 95, artifact: true, legendary: true },
];

// ---------- BIOMES ----------
// pxPerM converts world pixels to meters for the depth gauge. maxDepth is the floor depth.
DATA.BIOMES = [
  {
    id: 'lake', name: 'Blackwood Lake', subtitle: 'Beginner Zone · 0–40 m',
    maxDepth: 40, pxPerM: 42, width: 3600, requiredSuit: 1,
    topColor: [38, 110, 90], bottomColor: [8, 28, 26], visibility: 1.0,
    zones: [
      { name: 'The Shallows', from: 0, to: 15 },
      { name: 'The Murky Depths', from: 15, to: 40 },
    ],
    wrecks: 3, wreckLabel: 'Sunken Pickup', rocks: 14, lootCount: 26,
    creatures: { pike: 9, eel: 3, shark: 0, moray: 1, greatwhite: 0, kraken: 0 },
    boss: null, lootBoost: 1.8,
  },
  {
    id: 'ocean', name: 'Open Ocean', subtitle: 'Intermediate Zone · 0–200 m',
    maxDepth: 200, pxPerM: 14, width: 5200, requiredSuit: 2,
    topColor: [20, 120, 170], bottomColor: [3, 12, 30], visibility: 0.8,
    zones: [
      { name: 'The Reef', from: 0, to: 50 },
      { name: 'Twilight Shipwrecks', from: 50, to: 200 },
    ],
    wrecks: 5, wreckLabel: 'Warship Hull', rocks: 22, lootCount: 38,
    creatures: { pike: 6, eel: 5, shark: 5, moray: 3, greatwhite: 1, kraken: 0 },
    boss: 'greatwhite', lootBoost: 2.2,
  },
  {
    id: 'trench', name: 'The Abyssal Trench', subtitle: 'Endgame Zone · 0–600 m',
    maxDepth: 600, pxPerM: 6, width: 6400, requiredSuit: 3,
    topColor: [6, 40, 70], bottomColor: [0, 0, 4], visibility: 0.45,
    zones: [
      { name: 'The Midnight Floor', from: 200, to: 500 },
      { name: 'Volcanic Fissures', from: 500, to: 600 },
    ],
    wrecks: 6, wreckLabel: 'Flooded Temple', rocks: 30, lootCount: 46,
    creatures: { pike: 4, eel: 6, shark: 7, moray: 4, greatwhite: 2, kraken: 1 },
    boss: 'kraken', lootBoost: 3.2,
  },
];

// ---------- CREATURES ----------
DATA.CREATURES = {
  pike:       { name: 'Pike',            hp: 2,   speed: 3.4, dmg: 5,  breach: 0.25, radius: 14, aggro: 220, color: '#8fbf6a', difficulty: 'Easy',     bait: true,  score: 80 },
  eel:        { name: 'Electric Eel',    hp: 1,   speed: 5.5, dmg: 4,  breach: 0.1,  radius: 12, aggro: 170, color: '#d9d96a', difficulty: 'Easy',     bait: true,  score: 120, stun: 3.0 },
  shark:      { name: 'Reef Shark',      hp: 12,  speed: 4.6, dmg: 20, breach: 0.8,  radius: 30, aggro: 520, color: '#94a3b8', difficulty: 'Moderate', bait: false, score: 600 },
  moray:      { name: 'Giant Moray',     hp: 10,  speed: 7.0, dmg: 8,  breach: 0.6,  radius: 22, aggro: 150, color: '#7c5e3c', difficulty: 'Moderate', bait: false, score: 500, grab: true },
  greatwhite: { name: 'Great White',     hp: 55,  speed: 5.8, dmg: 38, breach: 1.0,  radius: 46, aggro: 800, color: '#cbd5e1', difficulty: 'Boss',     bait: false, score: 5000 },
  kraken:     { name: 'Abyssal Kraken',  hp: 260, speed: 0,   dmg: 30, breach: 1.0,  radius: 90, aggro: 700, color: '#7e22ce', difficulty: 'Boss',     bait: false, score: 20000 },
};

// ---------- WEAPONS ----------
DATA.WEAPONS = {
  speargun: { name: 'Spring-Loaded Speargun', cost: 800,   dmg: 5,  ammo: 30, cooldown: 0.55, type: 'projectile', speed: 13, desc: 'Fires single steel rods. Clears pikes and eels.' },
  lance:    { name: 'Pneumatic Power-Lance',  cost: 3200,  dmg: 9,  ammo: Infinity, cooldown: 0.5, type: 'melee', range: 70, desc: 'Heavy piston lance. Nose-hits stun sharks for 3 s.' },
  shock:    { name: 'Voltaic Shock-Rifle',    cost: 8500,  dmg: 7,  ammo: 18, cooldown: 0.9, type: 'chain', range: 260, desc: 'Electric arc jumps between up to 3 targets and freezes them.' },
  torpedo:  { name: 'High-Velocity Torpedo',  cost: 22000, dmg: 45, ammo: 6,  cooldown: 1.4, type: 'projectile', speed: 7, explode: 130, desc: 'Explosive ordnance. Cracks armored boss hides. Can trigger collapses.' },
  railgun:  { name: 'The Abyssal Railgun',    cost: 60000, dmg: 90, ammo: 8,  cooldown: 1.6, type: 'rail', range: 900, crystals: 1, desc: 'Tungsten slug pierces stone, wreckage and everything in a line.' },
};
DATA.WEAPON_ORDER = ['speargun', 'lance', 'shock', 'torpedo', 'railgun'];

// ---------- UPGRADE TRACKS ----------
DATA.SUITS = [
  { tier: 1, name: 'Sleek Neoprene Wetsuit',      cost: 0,     maxHp: 100, armor: 0,    maxDepth: 60,  capacity: 0, weightRelief: 0,   stealth: false, desc: 'High agility, zero armor. Bites cause instant O2 leaks.' },
  { tier: 2, name: 'Titanium-Mesh Diver Rig',     cost: 4500,  maxHp: 140, armor: 0.3,  maxDepth: 150, capacity: 20, weightRelief: 0,   stealth: false, desc: '-30% small-predator damage, +20 kg capacity.' },
  { tier: 3, name: 'Atmospheric Triton Suit',     cost: 12500, maxHp: 180, armor: 0.4,  maxDepth: 320, capacity: 40, weightRelief: 0.2, stealth: false, desc: 'Immune to Ocean pressure. Rated to 320 m.' },
  { tier: 4, name: 'Powered Goliath Exosuit',     cost: 35000, maxHp: 260, armor: 0.55, maxDepth: 700, capacity: 60, weightRelief: 0.5, stealth: false, floodlight: true, desc: 'Walking tank. Halves weight penalties. Built-in floodlights. Rated to 700 m.' },
  { tier: 5, name: 'Bioluminescent Phantom Suit', cost: 75000, maxHp: 260, armor: 0.55, maxDepth: 700, capacity: 60, weightRelief: 0.5, stealth: true,  floodlight: true, crystals: 5, desc: 'Flashlight off = invisible to predators until you attack.' },
];
DATA.TANKS = [
  { tier: 1, name: 'Single Tank',                cost: 0,     o2: 300,  quiet: false, desc: '5-minute baseline oxygen.' },
  { tier: 2, name: 'Twin-Scuba Pack',            cost: 2500,  o2: 480,  quiet: false, desc: '+3 minutes of oxygen.' },
  { tier: 3, name: 'Closed-Circuit Rebreather',  cost: 7000,  o2: 780,  quiet: true,  desc: '+5 minutes. No bubbles — predators aggro from 35% closer.' },
  { tier: 4, name: 'Nuclear O2 Synthesizer',     cost: 30000, o2: Infinity, quiet: true, meltdown: true, desc: 'Infinite oxygen. Heavy damage risks a localized meltdown.' },
];
DATA.FINS = [
  { tier: 1, name: 'Standard Fins',              cost: 0,     speedMult: 1.0,  dash: false, desc: 'Baseline speed.' },
  { tier: 2, name: 'Split Rubber Fins',          cost: 600,   speedMult: 1.1,  dash: false, desc: '+10% speed.' },
  { tier: 3, name: 'Carbon-Fiber Hydro-Fins',    cost: 1800,  speedMult: 1.25, dash: false, desc: '+25% speed.' },
  { tier: 4, name: 'Hip-Mounted Jet-Thrusters',  cost: 5500,  speedMult: 1.25, dash: true,  desc: 'Adds a DASH (Shift+direction / double-tap) on a 5 s cooldown.' },
  { tier: 5, name: 'Overclocked Cavitation Jets', cost: 14000, speedMult: 1.45, dash: true, dashCd: 2.5, desc: '+45% speed, dash cooldown 2.5 s.' },
];
DATA.LIGHTS = [
  { tier: 1, name: 'Halogen Torch',      cost: 0,     radius: 210, cone: 0.55, flicker: true,  uv: false, sonar: false, desc: 'Short cone. Flickers when the battery gets low.' },
  { tier: 2, name: 'LED Wide-Beam',      cost: 1200,  radius: 300, cone: 0.85, flicker: false, uv: false, sonar: false, desc: 'Wider, crisp white light. No flicker.' },
  { tier: 3, name: 'UV Searchlight',     cost: 4000,  radius: 340, cone: 0.95, flicker: false, uv: true,  sonar: false, desc: 'Reveals loot outlines through walls within the beam.' },
  { tier: 4, name: 'Acoustic Sonar Visor', cost: 16000, radius: 360, cone: 1.0, flicker: false, uv: true, sonar: true, desc: 'Press V: 360° wireframe pulse that maps terrain and creatures even through ink.' },
];
DATA.RIGS = [
  { tier: 1, name: 'Mesh Catch Bag',   cost: 0,     capacity: 100, slots: 12, heavyRelief: 0,   drone: false, desc: 'Baseline: 100 kg, 12 slots.' },
  { tier: 2, name: 'Cargo Harness',    cost: 1800,  capacity: 140, slots: 18, heavyRelief: 0,   drone: false, desc: '+40 kg capacity, 18 slots.' },
  { tier: 3, name: 'Lift-Bag Kit',     cost: 5500,  capacity: 180, slots: 24, heavyRelief: 0.5, drone: false, desc: '+80 kg, 24 slots. Heavy items float beside you: their speed penalty is halved.' },
  { tier: 4, name: 'Salvage Drone',    cost: 16000, capacity: 240, slots: 30, heavyRelief: 0.5, drone: true,  desc: '+140 kg, 30 slots. A drone follows you, holds loot and doubles as a moving headlight.' },
];
DATA.BOAT = {
  winch:   { name: 'Industrial Hydraulic Winch',  cost: 6500,  desc: 'Legendary loot counts at 50% weight while carried.' },
  decomp:  { name: 'On-Deck Decompression Chamber', cost: 11000, desc: 'No medical bill or stat penalty after a fast emergency ascent.' },
  scanner: { name: 'Advanced Bathymetric Scanner', cost: 18500, desc: 'Radar shows all loot on the map before you jump.' },
  bench:   { name: 'Restoration Bench',            cost: 3000,  desc: 'Clean barnacled artifacts after a dive for a chance at 3× value.' },
  medic:   { name: 'Crew: Ship Medic',             cost: 9000,  desc: 'Bends build 40% slower. Cheaper treatment.' },
  sonarOp: { name: 'Crew: Sonar Operator',         cost: 7500,  desc: 'Rare+ loot is marked on the radar during the dive.' },
};
DATA.SUPPLIES = {
  tape:  { name: 'Welding Tape',      cost: 150, max: 6, desc: 'Press R to patch a suit breach.' },
  flare: { name: 'Bioluminescent Flare', cost: 250, max: 6, desc: 'Press X to drop. Lights the area, calms panic, scares predators.' },
  decoy: { name: 'Sonic Decoy Ping',  cost: 600, max: 3, desc: 'Press C to fire. Pulls predators to its location for 15 s.' },
  torch: { name: 'Plasma Blowtorch Fuel', cost: 400, max: 4, desc: 'Needed to cut open locked safes and cases.' },
};

// Stat labels used by the shop's before/after table
DATA.STAT_LABELS = { maxHp: 'Health', armor: 'Armor', maxDepth: 'Depth rating', capacity: 'Suit capacity', weightRelief: 'Weight penalty relief', o2: 'Oxygen', speedMult: 'Speed', radius: 'Light range', dmg: 'Damage', ammo: 'Ammo', slots: 'Slots' };

// Market: value multiplier per tier. Selling a lot of one tier depresses its price.
DATA.MARKET_DEFAULT = { common: 1, uncommon: 1, rare: 1, epic: 1, legendary: 1 };

// Constants
DATA.CONST = {
  PLAYER_RADIUS: 16,
  BASE_SPEED: 4.2,
  BASE_O2_BURN: 1.0,       // O2 units per second (tank o2 is in seconds of air)
  PANIC_DECAY: 6,          // per second when calm
  NARCOSIS_TIME: 8,
  BENDS_ASCENT_RATE: 2.4,  // m/s beyond which bends accumulate
  BENDS_MAX: 100,
};
