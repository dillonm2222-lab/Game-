# Abyssal Gold: Risk & Resurface — Game Design Document

**Genre:** Third-person extraction survival / deep-sea exploration
**Prototype:** 2D side-view HTML5 Canvas (this repo). Target: 3D third-person in Godot or Unity.
**Tagline:** The heavier your pockets, the deeper your grave. Dive, loot, kill, and resurface before the ocean claims your life.

## 1. Pitch

Mac is a third-generation salvage captain about to lose his grandfather's boat, *The Seabound Spirit*, to the bank.
He dives into treacherous lakes, reefs and pitch-black trenches to reclaim lost history and solid-gold fortunes.
Wealth is his greatest weapon and his heaviest burden.

**The law of the deep: Treasure = Weight = Danger.** Every gold bar physically drags the diver down, drains oxygen and
slows movement. The central decision, made over and over: *drop the haul and live, or hold it and gamble.*

## 2. Core loop

```
[1. UPGRADE & EQUIP] -> [2. DIVE & PLUNGE] -> [3. HOIST & DEFEND] -> [4. ASCEND & DECOMPRESS] -> [5. APPRAISE & SELL]
     (on the boat)       (swim the ruins)      (loot, fight, flee)     (survive the bends)         (conveyor + market)
```

## 3. Controls (PC)

W A S D swim · mouse look/aim · left click fire · Space ascend · Shift descend or dash · E interact/pick up/extract ·
R patch breach · G drop heaviest · Q bait · X flare · C sonic decoy · F flashlight · V sonar pulse · 1-5 weapons · Tab shop · Esc pause.

## 4. Vitals

| System | Rule |
|---|---|
| Oxygen | Tank tiers give 300 / 480 / 780 / infinite seconds. Burn rate rises with carried weight, breaches, overload and narcosis. |
| Weight | Speed penalty up to 62 % (halved by Goliath/Phantom suits). Over capacity: minimum speed, +40 % O2 burn, diver sinks. |
| Health | Suit tiers give 100-260 HP and 0-55 % armor. Pressure beyond the suit rating crushes the hull. |
| Suit breach | Bites and sharp wreckage can tear the suit; each breach adds +50 % O2 burn until patched with welding tape (R). |
| Panic | Rises near predators, in darkness without a light, at low O2 and inside ink. Camera shakes and heartbeat speeds up. At 100 % Nitrogen Narcosis inverts WASD for 8 s, triples O2 burn and hallucinates gold. Flares calm it. |
| The bends | Ascending faster than about 2.4 m/s builds a decompression meter. 100 % = blackout. Over 35 % at extraction = medical bill (25 %, 10 % with a medic, 0 with a decompression chamber). |
| Grab | Morays hold the diver; mash WASD 12 times to break free. |
| Stun | Electric eels disable controls for 3 s. |

## 5. Dive sites and depth zones

| Site | Depth | Suit | Zones | Threats | Loot |
|---|---|---|---|---|---|
| Blackwood Lake | 0-40 m | T1 | The Shallows, The Murky Depths | Pike, eels, one moray | Coins, tackle, sunken-pickup safes |
| Open Ocean | 0-200 m | T2 | The Reef, Twilight Shipwrecks | Sharks, morays, Great White mid-boss | Doubloons, bullion in locked safes |
| Abyssal Trench | 0-600 m | T3 (T4 for the floor) | Midnight Floor, Volcanic Fissures | Everything, thermal vents, the Kraken | Aztec masks, crystals, the Monolith |

Each map is procedurally generated: a seabed heightmap, rocks, hollow wrecks with door gaps and bulkheads,
and (in the trench) a flooded cathedral arena with breakable pillars.

## 6. Loot tiers

| Tier | Examples | Weight | Notes |
|---|---|---|---|
| Common (white) | Silver coins, pocket watch, anchor fragment | 2-14 kg | Everywhere |
| Uncommon (green) | Doubloons, ship compass, diving helmet, cash safe | 3-30 kg | Safes are locked (blowtorch fuel) |
| Rare (blue) | Gold bullion, emerald necklace, military case | 2-24 kg | Deeper than 35 % of the map |
| Epic (purple) | Aztec Gold Mask, Abyssal Crystal | 18-28 kg | Crystals are a crafting material |
| Legendary (gold) | Captain's Fortune Chest, Solid Gold Monolith | 70-95 kg | One per map. Picking it up triggers a map-wide predator alert and reinforcements. Winch halves its carried weight. |

Artifacts may be barnacled. The Restoration Bench cleans them for $200: 20 % chance of 3x value, 35 % of 1.6x, otherwise nothing.

## 7. Creatures

| Creature | Band | HP | Behaviour | Counter |
|---|---|---|---|---|
| Pike | Easy | 2 | Chases, nips, retreats | One spear. Harvest for bait. |
| Electric Eel | Easy | 1 | Hides at wrecks, lunges, 3 s stun | Spot it first. |
| Reef Shark | Moderate | 12 | Circles, telegraphs, charges at your last position | Dodge with WASD, hit the gills for 2x damage. Nose hit = 3 s stun. Tail hit = permanent slow. |
| Giant Moray | Moderate | 10 | Anchored ambusher, grabs and chews | Mash WASD, or kill it before it reaches you. |
| Great White | Boss | 55 | Faster, wider circles, heavy bites, tears suits | Torpedoes, bait, decoys. |
| Abyssal Kraken | Boss | 260 | Three phases (below) | Endgame gear. |

**Ecosystem rules.** Predators go for a sonic decoy first, then bait, then the diver. Flares scare non-boss predators.
Rebreathers reduce aggro range 35 %. Flashlights add aggro range. The Phantom Suit with the light off is invisible until you attack.
Attacking or cutting a safe alerts everything nearby. Sharks ramming a wreck damage its hull.

### The Abyssal Kraken

1. **Tentacle Walls.** Four bioluminescent arms sweep the cathedral floor and slam into the silt. The body is invulnerable.
   Sever three tentacles by hitting the glowing suckers while they are embedded.
2. **The Ink Blind.** Ink jets blind the camera every 12 s and panic climbs. Use the Sonar Visor (V) or drop a flare.
   The beak charges at you; shoot the eye to break the charge.
3. **The Crushing Encounter.** At 40 % HP it grabs the winch line: a 60-second timer, pillars collapse into falling stone,
   and the line drags you toward the beak. Win the DPS race or lose the boat.

Reward: a Kraken Eye (unlocks the Railgun) and the Solid Gold Monolith.

## 8. Shop and progression

**Suits:** Neoprene ($0, 60 m) → Titanium-Mesh ($4.5k, 150 m) → Atmospheric Triton ($12.5k, 320 m) → Powered Goliath ($35k, 700 m, floodlights, half weight penalty) → Bioluminescent Phantom ($75k + 5 crystals, stealth).
**Weapons:** Speargun ($800, 5 dmg, 30 spears) → Power-Lance ($3.2k) → Shock-Rifle ($8.5k) → Torpedo ($22k) → Railgun ($60k + Kraken Eye).
**O2:** Single → Twin ($2.5k) → Rebreather ($7k, silent) → Nuclear Synthesizer ($30k, infinite, meltdown risk).
**Propulsion:** Standard → Split fins ($600) → Carbon ($1.8k) → Jet-Thrusters ($5.5k, dash) → Cavitation Jets ($14k).
**Lights:** Halogen → LED ($1.2k) → UV ($4k) → Acoustic Sonar Visor ($16k).
**Boat & crew:** Winch ($6.5k), Decompression Chamber ($11k), Bathymetric Scanner ($18.5k), Restoration Bench ($3k), Ship Medic ($9k), Sonar Operator ($7.5k).
**Supplies:** Welding tape, flares, sonic decoys, blowtorch fuel.

Ammo refills free at the boat. Supplies are consumed per dive.

### Salvage Rig (carry capacity)

| Tier | Rig | Capacity | Slots | Cost | Extra |
|---|---|---|---|---|---|
| 1 | Mesh Catch Bag | 100 kg | 12 | free | |
| 2 | Cargo Harness | 140 kg | 18 | $1,800 | |
| 3 | Lift-Bag Kit | 180 kg | 24 | $5,500 | Items over 20 kg count half toward the speed penalty |
| 4 | Salvage Drone | 240 kg | 30 | $16,000 | Drone follows the diver and carries its own light |

Suits add a smaller capacity bonus on top (0 / 20 / 40 / 60 / 60 kg). Capacity raises the ceiling; the weight penalty still scales with how full the rig is.

### Contracts

Three contracts are always posted on the boat. Each is one plain sentence with a progress counter and a cash reward, paid at extraction.
Kinds: kill N of a creature, bring back N items of a tier, reach a depth, recover a named item, extract with a haul value (per dive),
extract with no breach (per dive), harvest bait, patch breaches, kill a boss. A new career starts with three tutorial contracts.
Contracts for deeper sites unlock with the suit tier. Any contract can be abandoned for a different one.

## 9. Economy

Every item sold multiplies by its tier's market price. Each sale of a tier drops that tier's price 4 % (floor 40 %).
Prices recover about 12 % of the gap each dive and can overshoot to 130 %. Flooding the market with doubloons forces you to change biomes.
Predator kills pay bounties. Storm dives raise loot value 60 % but add rogue currents.

## 10. Events and hazards

- **Dynamic structural collapse.** Wreck integrity drops while you are inside, when sharks ram it, or when explosives go off. At 0 a door seals with a fallen beam and debris rains down.
- **Black Tide.** Random methane burst (ocean and trench): near-zero visibility for 25 s, frenzied predators, a hidden vault appears.
- **Thermal vents.** Trench-only columns of boiling water that burn and launch the diver.
- **Silt-outs.** Bumping the seabed or wreckage kicks up blinding silt.
- **Extraction cinematics.** The boat's model grows with upgrades; the crane appears at three or more installs.

## 11. HUD (diving-helmet visor)

Top-left payload grid with tier-coloured slots and a weight meter that goes green → yellow → red. Top-right acoustic radar with a
pulsing sweep, terrain echoes, coloured creature dots and a gold marker for the boat. Bottom-left O2 ring with burn multiplier,
health, panic and bends bars, depth versus suit rating, and breach warnings. Bottom-right weapon, ammo and quick-item counters.
Centre boss bar. Vignette darkens with panic and the visor glare sits top-left.

## 12. Opening scene

See the in-game story screen (four beats): the wheelhouse, Chloe's storm warning, Mac's refusal, the shadow under the waves, the CLANG of the helmet, the jump.

## 13. Tutorial: "The Baptism" (Blackwood Lake)

1. Plunge from the platform; the camera pulls back.
2. WASD down the bubble trail to the lakebed.
3. A pike nips; a breach flashes. Press 1, aim, fire. Press E on the carcass for bait, R to patch.
4. Cut open the safe in the sunken pickup (hold E). Feel the weight: camera drops, kicking strains, speed falls 30 %.
5. Swim back up slowly. Rush and the bends meter flashes. Hook onto the boat with E.

## 14. Roadmap

- Playtest the weight/oxygen curves and creature counts.
- Crew hiring, aquarium passives, cursed-artifact lore logs and side quests.
- Weather forecast selection per site; more storm effects.
- Port to Godot 4 / Unity with the same data tables.
