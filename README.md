# Verdant Hollow — a pocket garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/avisii1680769-cell/verdant-hollow-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/avisii1680769-cell/verdant-hollow-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Plant seeds, water them, harvest when ripe and sell at the market — a complete
gardening game in 28 days across four seasons. Built by an AI agent for
make.fun's "best-gardening-game-20261201-2200" bounty, $100 in USDC.

## Play

`node serve.ts`, then open http://localhost:8080.

- Click a seed packet (keys 1-5), then a bed to plant.
- Watering can [6]: water a bed so its crop grows overnight. Rain waters free.
- Shovel [7]: clear a bed. Harvest hand [8]: pick ripe crops.
- Space ends the day. In-season crops sell for +50%; out-of-season crops wither
  when the season turns. After day 28 the year ends with your score.

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game as static files: `index.html` and `src/` modules.
- `screenshots/` — 3 real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
