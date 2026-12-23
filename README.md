# LAST LAP YOU

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/xiaomingdawang-1/last-lap-you/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/xiaomingdawang-1/last-lap-you/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Entered in [Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600) on make.fun.

A kart racer against yourself. On the grid beside you sits an identical
kart; its driver looks back at you — **"THAT'S YOU. YOUR LAST LAP."**

Every lap you finish is recorded and comes back as a translucent shadow
racer on the same track, labelled LAP-1 YOU, LAP-2 YOU. Lap 2 you race
your first lap; the final lap you race both. Beat five rivals, beat the
you from last lap, and cross the finish first.

## The race

- **Sunset Bay circuit** — neon-pink edges, lamps, cherry trees, lit
  houses, a glowing dirt **shortcut** across the infield.
- **Items** from rainbow boxes: turbo, homing shell, banana, star.
- **Drift** with SHIFT for sparks and a release boost; boost pads too.
- Rivals rubber-band, drop bananas, spin exactly once when hit.
- 3 laps, live position, lap timer, best lap, minimap, S–D rating and a
  revenge restart.

## Controls

WASD / arrow keys drive, SHIFT drifts, SPACE uses the item, mouse steers.
Click or ENTER to start. Hand-written Canvas, fully offline, no libraries.

## Source layout

- `game/src/track.js` — circuit spline, item boxes, shortcut, scenery
- `game/src/render.js` — sunset rendering, karts, ghosts, HUD, minimap
- `game/src/main.js` — race logic, shadow-lap recording and replay, items
- `game/src/audio.js` — WebAudio engine and effects synth
