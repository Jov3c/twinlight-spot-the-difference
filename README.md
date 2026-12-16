# twinlight-spot-the-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jov3c/twinlight-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Jov3c/twinlight-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twinlight** — a spot-the-difference game of procedurally painted twins.
Twelve storybook scenes hide 111 differences between them: a dawn harbour,
an autumn hollow, a lantern festival, a desert oasis, a snowfall village,
a coral reef with a turtle and jellyfish, a cherry-blossom park, windmill
meadows, a rainbow valley with an arched footbridge, a moonlit camp, a
tropical shore with a striped lighthouse, and the Twinlight Fair finale
under a turning, bulb-lit wheel. In each scene the right-hand twin quietly
mutates — things vanish, change colour, grow stripes, swap sides or appear:
a harbour cat turns grey, festival bulbs go missing, the windmill grows a
fifth blade, the rainbow loses its inner colours, two cabins vanish from
the wheel. Layered silhouette horizons, god rays, sun glitter and
foreground detail keep every panel dense. Three paces suit three hunters —
Zen stretches the clock and forgives misclicks, Classic is the game as
designed, Blitz halves the clock for double score. Chain finds to raise
your combo multiplier, spend hints when you are stuck, hold Shift for a
magnifying lens, and mind the clock. Keyboard play (arrows + Enter), pause,
restart, synthesized sound effects, star ratings and saved progress are all
built in; everything runs offline from plain static files with no build
step and no dependencies.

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
