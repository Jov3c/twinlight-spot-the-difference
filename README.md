# twinlight-spot-the-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jov3c/twinlight-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jov3c/twinlight-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twinlight** — a spot-the-difference game of procedurally painted twins.
Eight storybook scenes (a dawn harbour, an autumn hollow, a lantern
festival, a desert oasis, a snowfall village, a coral reef with a turtle
and jellyfish, a cherry-blossom park and windmill meadows) each hide 7–10
differences in the right-hand twin: things vanish, change colour, grow
stripes, swap sides or quietly appear — a harbour cat turns grey, festival
bulbs go missing, the windmill grows a fifth blade. Layered silhouette
horizons, god rays, sun glitter and foreground detail keep every panel
dense. Chain finds to raise your combo
multiplier, spend one of three hints when you are stuck, hold Shift for a
magnifying lens — and mind the clock, because a wrong click costs five
seconds. Keyboard play (arrows + Enter), pause, restart, synthesized sound
effects and star ratings are all built in; everything runs offline from
plain static files with no build step and no dependencies.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server. The hand-in
program copies `game/` and `screenshots/` to the output directory and
writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=jov3c&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
