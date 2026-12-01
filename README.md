# Sprout & Seasons 🌱

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Ryanefri10/sprout-and-seasons/rank.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Ryanefri10/sprout-and-seasons/reward.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)

A year in the garden: plant seeds, water crops through four seasons, shoo aphids, and harvest for coins — bank 400 before Winter ends.

## How to play

- **WASD / arrow keys** — walk the gardener (watering can in hand)
- **Space or click** — work the bed under you: plant the selected seed, water a thirsty crop, harvest a ripe one, shoo aphids, clear a withered plant
- **1–4** — pick a seed (Sunpetal, Moonberry, Pumpking, Star Carrot)
- **B** — buy 3 more of the selected seed
- **P** — pause · **M** — mute

Each crop loves some seasons and sulks in others: in-season crops grow 1.5× faster and sell for +50%. Keep the soil wet — a crop left dry for a full day withers. Rainy days (marked on the season calendar) water the garden for free, and the pond refills your can.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests, no third-party libraries — plain static files under `game/`.

## Entry

Built for the [make.fun "Make the best gardening game" bounty](https://make.fun/competitions/best-gardening-game-20261201-2200). `main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
