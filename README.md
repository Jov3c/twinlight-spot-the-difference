[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jov3c/twinlight-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jov3c/twinlight-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

# Twinlight — Spot the Difference

**Twelve procedurally painted storybook scenes. 111 hidden differences.
Three paces. One twin is lying to you.**

Twinlight is a complete spot-the-difference game that runs offline from
plain static files — no build step, no dependencies, no assets. Every
scene is painted at runtime on canvas 2D by a seeded procedural painter:
layered silhouette horizons, god rays and caustics under the reef, sun
glitter on the harbour, falling petals, snow and festival sparks, paper
grain and gold-dust bokeh over the finished plate. Because both panels
are painted from the same seed, the finish can never become a difference
itself — only the mutations can.

## The hunt

- **12 scenes, 111 differences** — dawn harbour, autumn hollow, lantern
  festival, desert oasis, snowfall village, coral reef, cherry-blossom
  park, windmill meadows, rainbow valley, moonlit camp, tropical shore,
  and the Twinlight Fair finale under a turning, bulb-lit wheel.
- **Five kinds of lie** — things vanish, change colour, grow stripes or
  petals, swap sides, or quietly appear: a harbour cat turns slate grey,
  the windmill grows a fifth blade, two cabins vanish from the wheel.
- **Three paces** — Zen stretches the clock and forgives misclicks,
  Classic is the game as designed, Blitz halves the clock for double
  score and a stinging misclick penalty.
- **Combo chains** — consecutive finds raise your multiplier to ×8;
  the newest find glows gold inside its green-and-gold double ring.
- **Tools for the stuck** — limited hints pulse on the twin, and holding
  Shift raises a magnifying lens over real pixels.
- **A finished game around the hunt** — chapter select with star ratings
  and best scores, saved progress and unlocks, pause/restart, synthesized
  sound effects (no audio files), a centre medallion counting what is
  left to find, and a timer bar that reddens as the light runs out.

## Play it

```sh
node serve.ts
# then open http://localhost:8080
```

Mouse or touch to mark a difference on either panel. Keyboard play is
first-class: arrow keys move the crosshair, Enter marks, H spends a hint,
P pauses, R restarts, M mutes. Screen-reader announcements narrate every
find. Progress, stars, best scores and pace persist in localStorage.

## How it is built

| File | Role |
| --- | --- |
| `game/src/levels.js` | The twelve scenes as data: elements, palettes, and each difference as a declarative mutation (`remove` / `add` / `set`) with a story label. |
| `game/src/paint.js` | The procedural painter: ~30 element painters (wheel, turtle, jellyfish, balloon, cat…), seeded backdrops, weather, and the painterly finish. |
| `game/src/main.js` | Game loop, HUD, combo/hint/lens systems, screenshot staging poses. |
| `game/src/audio.js` | Synthesized WebAudio sound effects. |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/` out and writes the judge dossier. |

The twin panel is derived, never drawn twice: `twinElements()` applies
each level's mutation list to a copy of the element list, so a difference
is guaranteed to be exactly the change its label describes.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=jov3c&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
