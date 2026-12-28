---
type: project
status: prototype-playable
owner: Dillon
created: 2026-12-28
tags: [game, abyssal-gold, html5, side-project]
repo: https://github.com/dillonm2222-lab/Game-
branch: claude/ai-video-game-prompts-atadnj
---

# Abyssal Gold: Risk & Resurface

> [!summary]
> Extraction-survival diving game. Core loop: **Treasure = Weight = Danger.** Dive, grab loot, every kilogram slows you and burns O2 faster, surface before you die, sell, upgrade, dive deeper.
> Built as a vanilla HTML5 Canvas + JS prototype. No build step, no dependencies. Open `index.html` or host on GitHub Pages.

## Status (2026-12-28)
- Two commits pushed to `claude/ai-video-game-prompts-atadnj`: `5c5a116` initial prototype, `d14f033` shop redesign + rigs + contracts + balance.
- Dillon playtested v1 and asked for: shop that looks like upgrades not a billboard, easier enemies, more early money, a storage upgrade, easy-to-understand money tasks. All five shipped in `d14f033`.
- Headless Playwright smoke tests pass with zero console errors (new career, lake dive, extraction, shop buy, contract payout, kraken kill, save reload).
- **Not yet done:** Dillon has not playtested the `d14f033` build. GitHub Pages not enabled (manual: repo Settings → Pages → branch root).

## How to play
- WASD swim, mouse aim, click fire, E pick up, Q drop, R patch breach, X flare, C decoy, V sonar, Shift dash (jets), Space surface boost.
- Shop on the boat between dives. Contracts board shows 3 jobs at a time.
- Save key in localStorage: `abyssalGoldSave_v1`.

## Code map (`/js`)
| File | Owns |
|---|---|
| data.js | Every number: loot, biomes, creatures, weapons, suits, tanks, fins, lights, rigs, boat, supplies |
| world.js | Procedural seabed, wrecks with integrity/collapse, kraken arena, vents, Black Tide, particles |
| player.js | Movement, weight physics, O2, HP, bends, panic/narcosis, breach, pickups |
| creatures.js | Pike, eel, shark, great white, moray, kraken (3 phases) AI |
| weapons.js | Projectile / melee / chain / rail fire modes, limb targeting (nose stun, gill x2, tail slow) |
| render.js | Canvas draw, depth darkness, lights, sonar, floating damage text |
| contracts.js | Contract templates, progress, payout at extraction |
| ui.js | HUD, toasts, story, summary |
| shop.js | Category nav, tier rails, before→after stat tables, diver preview, contracts board |
| main.js | Game state machine, save/load/migrate, buy, market, dive start/end |
| audio.js | Procedural Web Audio (heartbeat scales with panic, hum deepens with depth) |

## Current balance (key numbers)
- Starting wallet $600. First dive with 3 tutorial contracts pays ~$1,700–2,600.
- Speargun: 5 dmg, 30 spears. Pike 2 HP (one shot), reef shark 12 HP (3 shots, 2 on gills).
- Market drops 4% per sale (was 7%), floor 40%. Bounties doubled. Rare/epic loot gets only 40% of biome boost.
- Biomes: Lake 40 m (boost 1.8), Ocean 200 m (2.2, boss great white), Trench 600 m (3.2, boss kraken).
- Salvage Rigs: Mesh Bag 100 kg/12 slots → Cargo Harness $1,800 140/18 → Lift-Bag Kit $5,500 180/24 (heavy items half penalty) → Salvage Drone $16,000 240/30 + follower light.
- Suits $0 / 4,500 / 12,500 / 35,000 / 75,000. Depth 60 / 150 / 320 / 700 / 700.
- Weapons: speargun 800, lance 3,200, shock 8,500, torpedo 22,000, railgun 60,000 (needs Kraken Eye).

## Open questions / next ideas
- Does the new economy still feel slow after dive 3? Watch wallet after 5 dives.
- Contracts: are the mid-game ones (Ocean, minSuit 2) findable enough?
- Later: real art pass, sound design, Steam page copy already drafted in [[Abyssal Gold - GDD]].

## Links
- [[Abyssal Gold - GDD]] (full design doc lives in repo at `docs/GDD.md`)
- Session log: [[2026-12-28-Abyssal-Gold]]
