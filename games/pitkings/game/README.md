# Rimfall

A pixel-art ring-out brawler, v0.1. Two fighters meet on a round sand platform inside an overgrown
Roman colosseum, on a sunny day in the 1600s. Every hit adds damage, damage makes you fly further, and
falling off the rim costs one of three lives. The crowd notices. You play Vyre, a duelist who fights with spirit flame; a bot plays a grey-clad mirror of him.

## Run it

From `games/pitkings/` (the folder keeps the project's first name):

```sh
bun install
bun run dev:game            # dev server
cd game && bun run build    # type-check, then build to game/dist
cd game && bun run preview  # serve the build
```

Asset paths are relative, so `dist/` works from any URL or folder on a web server. It does not run
from `file://`, because browsers refuse to load module scripts from there.

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Move | WASD or arrows | left stick |
| A (tap or hold) | J or Z | A |
| B | K or X | B |
| Super (full meter) | E, L or Shift | S |
| Camera: close, normal, wide | 1, 2, 3 | |

The page opens straight into a match, and a finished match starts over by itself. There is no menu or
status bar at the moment: the old interface is parked in `src/ui/_parked/` and `?ui=1` in the address
brings it back, with the settings screen and the practice room. The game still reads the saved
settings, so what you change there also counts without it.

**Camera** has three distances: close follows the fight, normal shows the whole platform and the first
stands (most of the platform on a phone), wide shows the colosseum and the city behind it. `?cam=wide` in
the address picks one too.

## Where things are

```
src/
  game/
    rules.ts      every tunable number, in metres and seconds: START HERE to change the feel
    types.ts      shared shapes
    tuning.ts     the practice room's sliders (they write to rules.ts live)
    game.ts       owns the world, the renderer and the frame loop
    engine/       pure simulation: step(world, input, dt). No DOM, no drawing
    input/        keyboard and touch, merged into one Input
    render/       canvas 2D drawing: camera, sprites, effects, lighting
      arena/      the colosseum, platform, crowd, column, sunlight and shadows
  ui/             React: the page and the touch controls
    _parked/      the old menus, settings, status bar and practice room (`?ui=1`)
  settings.ts     saved preferences
  styles/         plain CSS
  assets/         platform, colosseum, crowd, fighter, dragon and column (PNG)
tools/
  colosseum/      paints the colosseum, the city and the crowd into src/assets
```

- The simulation runs in fixed 1/60 s steps and the renderer blends between the last two, so the
  game plays the same at any refresh rate.
- React never holds per-frame state. What it shows of the game it samples a few times
  a second.
- There is no physics library: the game only needs circles pushing circles and one "are you still on
  the platform" test, which is `engine/collision.ts`.
- `window.__game` exposes `fighters`, `keys` and `game` for the console.

## The super: Spirit Dragon

Dealing and taking damage charges it: a second ring at the feet fills and flames grow round the
fighter, and a bright outline with two circling spirits means ready. Vyre then plants himself and a
ghost dragon rushes along a winding path from behind him, through the rival and off the far edge.
The path is marked on the sand for the whole wind-up: step out of it, or Flash Step as the head
arrives. One dragon hits once. The path and the hit are in `engine/dragon.ts`, the picture in
`render/draw-dragon.ts`, the charge in `render/draw-aura.ts`, the numbers in `rules.ts` under
`special`. In practice the charge refills by itself, and `?super=1` in the address starts every
match fully charged.

## Tuning

Open `?ui=1`, choose Practice, move the sliders until it feels right, then copy the numbers into `rules.ts`. Slider
changes last until you press Defaults or reload.

## Art

- **Vyre** was made with [PixelLab](https://pixellab.ai) and cut to a fixed palette. The sheet has 8
  standing facings, then rows for walk front, walk back, attack front and attack back. The rival uses
  the same sheet, recoloured when it loads (`inRivalColours` in `render/sprites.ts`).
- **The dragon** (`dragon.png`) is a head, one straight strip of body and a claw, also from PixelLab.
  The strip is bent along the path slice by slice while it flies.
- **The platform** (`platform.png`) is a PixelLab image. `arena/stage.ts` holds its outline as measured
  from the picture, and the world is scaled so that the 7 m ring-out circle lands on the outer kerb. To
  swap it, measure the new outline and update that file.
- **The colosseum, the city and the crowd** are painted by our own script. Run
  `bun tools/colosseum/paint.ts` in this folder after changing anything in `tools/colosseum/`. It
  writes `colosseum.png`, `colosseum-near.png` (the stands in front of the platform), `crowd.png` and
  `crowd-seats.json` (who sits where).
- **The crowd** idles, and rises in a wave when a hit lands hard or someone falls. The reactions are the
  table in `arena/crowd.ts`; the engine only notes the moment (`world.cheers`). With Reduce flashes on
  they raise their arms without jumping.
- **The column** is a PixelLab image repainted in the platform's travertine colours.
- **Sunlight** comes from the upper left. `arena/light.ts` gives sprites their sunny edge and
  `arena/shadows.ts` lays their silhouettes on the sand.
- **Fonts** are Geist Mono and Geist Pixel, self-hosted from the `geist` package (OFL).
- The zoom is a whole number, except for the wide camera on small screens (1.5 at 1280 x 760), where
  the frame is enlarged and then shrunk smoothly so that all pixels keep one size.

## Not done yet

- Two players, online or on one keyboard. The rival is always a bot.
- Sound and music. The two volume settings are saved, but nothing plays yet.
- Gamepad support.
- Automated tests.
