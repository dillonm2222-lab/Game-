# Abyssal Gold: Risk & Resurface

> The heavier your pockets, the deeper your grave.

A playable HTML5 Canvas prototype of a **third-person-style (2D side-view) extraction-survival diving game**.
You play Mac, a broke salvage captain who dives into lakes, reefs and abyssal trenches to haul up gold,
fights or sneaks past the things that live down there, and spends the money upgrading his diver and his boat.

**Core hook: Treasure = Weight = Danger.** Every item you pick up slows your WASD movement, tilts your
diver forward, makes you sink, and burns oxygen faster. Drop the gold and live, or hold it and gamble.

## Play it

No build step. No dependencies.

```
git clone <this repo>
open index.html        # or double-click it, or serve the folder with any static server
```

Works in Chrome, Edge and Firefox. Progress (wallet, upgrades, market prices, career stats) is saved in `localStorage`.

## Controls

| Key | Action |
|---|---|
| W A S D | Swim (look with the mouse) |
| SPACE | Ascend (slowly, or you get the bends) |
| SHIFT | Descend fast, or DASH once you own jet-thrusters |
| Mouse / Left click | Aim / fire equipped weapon (hold to auto-fire projectiles) |
| E | Pick up loot, hold to cut open locked safes, harvest bait from carcasses, extract at the boat |
| R | Patch a suit breach with welding tape |
| G | Drop your heaviest item |
| Q / X / C | Drop bait / drop flare / fire sonic decoy |
| F | Flashlight on/off (with the Phantom Suit, lights-off = invisible to predators) |
| V | Sonar pulse (Acoustic Sonar Visor) |
| 1-5 / wheel | Switch weapon |
| ESC | Pause / abort dive |

## What is in the prototype

**Three dive sites, six depth zones.** Blackwood Lake (0-40 m), Open Ocean (0-200 m) and the Abyssal Trench (0-600 m).
Each site needs a suit rated for its pressure. Go deeper than your suit's rating and the hull starts crushing.

**Five loot tiers.** Common, Uncommon, Rare, Epic and Legendary. Higher tiers are worth more and weigh more.
Locked safes need blowtorch fuel. Legendary loot triggers a map-wide predator alert and reinforcements from the map edges.

**Six creatures across three difficulty bands.**
- Easy: Pike (nips and tears the suit), Electric Eel (lunges and disables your controls for 3 s). Both can be harvested for bait.
- Moderate: Reef Shark (circles, then charges; dodge and hit the gills for double damage; nose hits stun, tail hits slow), Giant Moray (ambushes from wrecks and holds you until you mash WASD).
- Boss: Great White (ocean mid-boss), Abyssal Kraken (three-phase trench boss: sever embedded tentacles, survive the ink blind with sonar or flares, then win a 60-second DPS race before the winch cables snap).

**Vitals that matter.** Oxygen (tank tiers), health with armor, suit breaches that leak O2 until patched, a panic meter that
triggers Nitrogen Narcosis (inverted controls, hallucinated gold, triple O2 burn) at 100 %, and decompression sickness if you ascend too fast.

**A deep shop.** Upgrade rails with drawn icons and before/after stat tables: 5 suits, 4 Salvage Rigs (carry capacity and slots,
up to a loot-holding drone), 5 weapons, 4 O2 tanks, 5 propulsion tiers, 4 lights (including UV and sonar), 6 boat and crew
upgrades, and 4 consumables. A live diver preview changes as you buy. The endgame suit and railgun need Abyssal Crystals and a Kraken Eye you can only get by diving.

**Contracts.** Three plain-English paid jobs are always posted on the boat ("Kill 2 Pikes", "Dive down to 25 m", "Bring back 2 green items").
Progress shows on the HUD during the dive and completed contracts pay out at extraction. Harder sites unlock bigger contracts.

**Systems that keep it interesting.**
- Dynamic structural collapse: linger in a wreck, ram it with a shark, or set off a torpedo and doors seal while debris falls.
- Black Tide events: methane bursts blind the water, frenzy predators, and expose a hidden vault.
- Storm dives: rogue currents and a rocking boat for +60 % loot value.
- Thermal vents in the trench that boil and launch you.
- Fluctuating black market: flood one tier and its price drops, recovering slowly each dive.
- Restoration bench: clean barnacled artifacts for a shot at 3x value.
- Depth-based darkness, a real flashlight cone, volumetric marine snow, silt-outs, ink clouds, and a visor HUD with acoustic radar.
- Procedural audio: heartbeat that speeds up with panic, ambient hum that deepens with depth, and weapon and pickup sounds, all synthesized in the browser.

## Project layout

```
index.html        page shell: canvas, HUD, menu, story, shop, summary screens
css/style.css     visor-style HUD and menu styling
js/data.js        every number: loot, biomes, creatures, weapons, upgrade tracks, supplies
js/player.js      diver stats, weight physics, oxygen, pressure, bends, panic, interactions
js/world.js       procedural terrain, wrecks, loot placement, collapse, black tide, particles
js/creatures.js   AI for each creature and the kraken boss phases
js/weapons.js     projectile, melee, chain-lightning, explosive and railgun weapons, limb targeting
js/render.js      canvas rendering, depth darkness, flashlight, sonar wireframe, post effects
js/ui.js          HUD, radar, story scene, dive summary
js/shop.js        upgrade rails, icons, stat deltas, diver preview, contracts board
js/contracts.js   contract templates, progress tracking, payouts
js/main.js        state machine, input, save system, dive lifecycle, main loop
docs/GDD.md       full game design document
```

## Tuning

Almost every balance value lives in `js/data.js`. To make weight harsher, edit `updatePhysicsStats` in `js/player.js`
(the `0.62` speed penalty and `1.5` O2 multiplier). To add a creature, add a definition to `DATA.CREATURES`, a case in
`Creatures.update`, and a sprite in `Render.creature`.

## Roadmap

1. Playtest and tune the weight and oxygen curves.
2. Crew and aquarium meta-progression, cursed artifact lore logs with side quests.
3. Port the proven mechanics to a 3D engine (Godot or Unity) for the true third-person version.
