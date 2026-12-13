# Episode One: Bellwrack Shoal

[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/kerry2803/bellwrack-shoal/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/kerry2803/bellwrack-shoal/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in the browser: **every enemy attack is
telegraphed, and every damage number is forecast exactly.** If you get hit,
the board told you so.

The tide-bells of the floating shoal have gone silent and rust is eating the
lanterns. Four keepers hold the dock against rustmoths, salthusks and chime
wraiths — and something is ringing the drowned bell from inside.

## The crew

- **Mira, Tideblade** ⚔ — curved blade, move 4. *Tide Shove* pushes enemies
  into water (+4), into reef walls (+3 slam), or out of their own attack line.
- **Bram, Harpooner** 🎯 — range 2–3, helpless point-blank. *Reel In* pulls an
  enemy closer and Marks it (+2 damage from the next hit).
- **Sela, Longlance** 🔱 — range 1–2. *Piercing Line* spears every enemy in a
  straight line for 5.
- **Pim, Flaskwright** 🧪 — splash damage on every throw. *Mend Flask* heals
  an ally for 8.

## How it plays

- **9×8 grid, turn order strip, enemy force to defeat on maps that end.**
  Three campaign maps: Lantern Dock → Kelp Chapel (protect the Lantern Bell)
  → The Bellwrack (boss: the Bellwrack Mother, whose telegraphed toll is a
  cross of 5 tiles).
- **Telegraphs, not dice.** Red ⚠ tiles show exactly where each enemy will
  strike and for how much. Move out, push the attacker (its marked tiles move
  with it — friendly fire included), or kill it first.
- **Exact forecasts.** Hover an enemy: damage, every modifier (kelp cover −2,
  high deck +1 damage/+1 range, flanking +2, Mark +2), HP after, and the
  counterattack — all before you commit. The number shown is the number that
  happens; the turn log explains why.
- **Terrain changes the plan.** Kelp costs 2 movement and grants cover, high
  decks extend range, water is a hazard you shove enemies into, reef walls
  block ranged shots, lantern shrines heal.
- Undo-move before acting, ability cooldowns, stars per map, campaign score,
  procedural WebAudio sound, keyboard + mouse, pause/help, reduced-motion
  support. Fully offline: no network, no CDN, no build step.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
python3 -m http.server -d game 8080                  # then open localhost:8080
```

Deterministic screenshot scenes: `index.html?shot=cover|range|boss|victory&seed=1`.

## Structure

One job per file under `game/src/`: `battle-state.js` (rules engine, no DOM),
`grid-board.js` (movement/LOS), `damage-forecast.js`, `enemy-intent.js`
(telegraphs), `ability-combos.js`, `terrain-rules.js`, `unit-classes.js`,
`maps-campaign.js`, `turn-order.js`, `battle-renderer.js` (canvas art),
`hud-panels.js`, `sound-effects.js`, `screenshot-scenes.js`, `main.js` (input).

MIT licensed. Built for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
