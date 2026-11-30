# Emberfall Hollow

![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)
![rank](https://make.fun/badge/best-survival-game-20261130-2200/hudobeld/best-survival-game-20261130-2200/rank.svg)
![reward](https://make.fun/badge/best-survival-game-20261130-2200/hudobeld/best-survival-game-20261130-2200/reward.svg)

An original top-down survival game built for the make.fun bounty
[Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200).
You are Wren, a lone forager in a rain-lit hollow. Gather by day, build a
camp that holds back the dark, and survive three nights to reach dawn —
then keep going for score.

## Run it locally

Serve the `game/` folder with any static HTTP server and open it in a
desktop browser:

```sh
cd game
python3 -m http.server 8080
# then open http://localhost:8080
```

The game is plain static files: no build step and no network requests.

To hand the entry in the make.fun way:

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json`.

## How it plays

Each day lasts a few minutes. Daylight is for gathering and building;
dusk is the warning to get a campfire lit and barricades up; at night
Gloomfangs circle the firelight looking for a way in. Berries keep hunger
away, cooked berries keep it away longer, and glowshards from defeated
Gloomfangs become lanterns that hold the dark back without a fire. Score
comes from gathering, building, defeating creatures and surviving nights.

## Controls

- **WASD / arrow keys** — move
- **Shift** — sprint (drains stamina)
- **Mouse** — aim; the camera looks ahead toward the cursor
- **E or left click** — gather from a nearby tree, rock, reed, bush or crystal
- **Space or left click** — attack toward the cursor
- **Q** — eat (cooked berries first, then raw)
- **C** — open or close the crafting panel
- **1–7** — choose a recipe in the crafting panel
- **B** — build mode: place the chosen structure with a click
- **P** — pause · **M** — mute · **R** — restart after a run ends

## Features

- A day–dusk–night–dawn cycle with a clock, shifting light and weather
  (clear, rain, fog) that changes what is safe.
- Health, hunger and stamina readouts; hunger falls faster when you sprint,
  and an empty stomach drains health.
- Gathering: wood, stone, fiber, berries and glowshards from trees, rocks,
  reeds, berry bushes and glow crystals.
- Crafting and building: campfire (cook berries, heal nearby), spear,
  barricade, spike snare, lantern post and lean-to.
- Threats: Gloomfangs hunt at night but shy from firelight and chew through
  barricades; Thornbacks guard berry patches by day.
- A camera with mouse lookahead and edge arrows that warn of off-screen
  danger before it arrives.
- Procedural WebAudio sound effects, hit flashes, damage numbers, pickup
  toasts and particles. Survive three nights to win, then play endless for
  score; the run ends when health reaches zero.

## License

MIT — see `LICENSE`.
