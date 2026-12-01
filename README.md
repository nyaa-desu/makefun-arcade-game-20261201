# Harbour Lights — defend Lantern Bay

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/nyaa-desu/makefun-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/nyaa-desu/makefun-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**HARBOUR LIGHTS: defend Lantern Bay's lamps from the dark tide — 8 waves, 6 foe kinds, 12 upgrades, 20 feats, 5 lamps to guard.**

Mira Sol, Lampkeeper of Lantern Bay, takes the skiff *Firefly* out against the
dark tide. One rule, learned in ten seconds: **shoot the dark, guard the lamps.**

## How it plays

- **Steer** with Arrows / WASD or the mouse; **fire** with Space or click. P pauses, M mutes.
- Foes fall from the fog: **Snuffers** dive at your lamps, **Clingers** drift and bob,
  **Squawkers** swoop in sine waves, **Dousers** spit ink, **Wreckers** crawl the pier
  in armour — and on wave 8, **Old Murk, the Fog King**, rises.
- A foe that lands on a lit lamp clings to it for a moment — **shoot it off before
  the lamp goes out**. A foe that wrecks on the boards between two lamps dies
  harmlessly. All 5 lamps dark, or all 3 lives gone, ends the run — and the end
  screen always names what killed you.
- **Bolts seek the dark:** your light-bolts bend gently toward the nearest foe
  above them, so a well-aimed shot lands even as the dark drifts — and they can
  pop a falling ink blob out of the sky before it reaches a lamp.
- **Scoring pays for risk:** near misses (+50, feeds the combo) and point-blank
  shots pay double; consecutive sinks build a combo multiplier up to x8.
- Clear a wave and pick 1 of 3 refits for the Firefly (Twin Lanterns, Wide Beam,
  Swift Skiff, Lamp Mender, Gull Magnet, Iron Hull) — 6 in the book.

## The screen shows

Score at the top, lives and lamps in the top-right corner, wave 1–8 with foe
counts, combo meter, upgrade and feat counts, and the Harbour Log — a running
record of named events ("Snuffer snuffed Lamp 3!", "Near miss — the crowd gasps!").

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

No build step, no network requests: every file the game loads lives under `game/`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
the output directory and writes `dossier.json` with the vendored make.fun library.

## Licence

MIT — see [LICENSE](LICENSE).
