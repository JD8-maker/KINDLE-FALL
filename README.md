# Kindlefall

An original sword-fighting game that runs in a web page, with a VR mode for headset browsers. Everything in it (world, enemies, models, sound) is made in code. The only library is three.js (MIT), included in this folder.

## Play
It needs a web server, because browsers won't load the scripts from a double-clicked file. With GitHub Pages: Settings > Pages > Deploy from a branch, pick the branch and `/ (root)`. Then open the Pages link on a phone, a computer or in the Quest browser and press Enter VR.
To run it on a computer: `python3 -m http.server` in this folder, then open http://localhost:8000.

## Files
- `core.js` rules: hits, damage, splitting and joining, bot thinking, waves. No graphics, so it can be tested alone.
- `gfx.js` models and the 3 stylized arenas. `maps.js` the 6 realistic arenas, with generated textures and skies. `audio.js` sound. `game.js` player, controls, menus, matches.
- `tests/core.test.mjs`: run `node tests/core.test.mjs`.

## Status
| Feature | Status |
|---|---|
| Fighting, blocking, parrying, orb deflecting | Tested in a browser |
| Six blade builds, bench, split and join | Tested in a browser and an emulated Quest 2 |
| Hilt parts: 10 slots, 20 variants each | Tested in a browser |
| 200 crystals (20 families, 10 cuts) | Tested in a browser |
| Coupler: any build joins or splits | Tested in a browser |
| 20 armor pieces, horn crown, 4 crimson bots (Vharok, Skelda, Morrun, Ixxet) | Tested in a browser |
| Shove, hold and throw, leap, dash | Tested in a browser |
| Bots: 3 bodies, 5 skill levels, 6 tempers, squads | Tested in a browser |
| Duel, Survival, Squad battle, Training; 9 arenas (3 stylized, 6 realistic) | Tested in a browser |
| VR with two controllers | Emulated Quest 2 only |
| VR bare hands | Emulated Quest 2 only |
| VR prop mode (one controller, one bare hand) | Built, not tested together. Needs the headset browser to report both at once |
| Frame rate on a real Quest 2 | Not measured |
| Guns and weapon workshop, neutral team, bot names and gear, progression | Not started |

Saves stay in the browser that made them.

## Town and space update
| Feature | State |
|---|---|
| Male / female husk pick on first launch | Done (changeable under Your husk) |
| Guns: 3 blasters, reload (V or Gun button; VR: main stick press) | Done, basic |
| Town with food, armor and weapon shops, sparks currency | Done, basic |
| Roaming NPCs: villagers, guards, raiders | Done, basic |
| Ship: manual climb, steering between 6 planets, landing | Done, basic (landing glide is automatic) |
| Your place with placeable furniture | Done, basic |
| Online multiplayer, invites, ground vehicles | Not built (online needs a server) |
