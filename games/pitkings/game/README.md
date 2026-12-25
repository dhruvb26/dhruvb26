# Pitkings

A pixel-art ring-out brawler, v0.1. Two fighters on a round sand stage above a dark pit: every hit adds damage, damage makes you fly further, and falling off costs one of three
lives. You play Minar (heavy block tower) or Lattu (light spinner); a bot plays the other.

## Run it

From `games/pitkings/`:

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
| Pause | Esc | Pause button |
| Menus | arrows or WASD, Enter, Esc | tap |

Settings (stick side, button size, hold to charge, vibration, pixel scale, shake, flashes) are in the
main menu and the pause menu, and are saved on the device.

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
      arena/      the arena picture, its measurements, relit copies, braziers, column
  ui/             React: menus, fighter select, pause, settings, status bar, touch, practice
  settings.ts     saved preferences; the settings screen is generated from the list in here
  store.ts        zustand: which screen is up and how the next match is set up
  styles/         plain CSS
  assets/         arena picture, fighter sheets and column (PNG)
```

- The simulation runs in fixed 1/60 s steps and the renderer blends between the last two, so the
  game plays the same at any refresh rate.
- React never holds per-frame state. The status bar and practice strip sample the game
  a few times a second.
- There is no physics library: the game only needs circles pushing circles and one "are you still on
  the platform" test, which is `engine/collision.ts`.
- `window.__game` exposes `fighters`, `keys` and `game` for the console.

## Tuning

Open Practice, move the sliders until it feels right, then copy the numbers into `rules.ts`. Slider
changes last until you press Defaults or reload.

## Art

- **Fighters** were made with [PixelLab](https://pixellab.ai) and cut to a fixed palette. Each sheet
  has 8 standing facings, then rows for walk front, walk back, attack front and attack back.
- **The arena** (`arena-pit.png`, 512 x 288) is a PixelLab image, drawn one image pixel to one art
  pixel. `arena/stage.ts` holds the platform's outline as measured from it, and the world is scaled
  so that the 7 m ring-out circle lands exactly on the outer kerb. To swap the picture, measure the
  new outline and update that file (and the brazier positions in `arena/flames.ts`).
- **The column** is a PixelLab image reduced to the colours in `render/palette.ts`; unknown colours
  turn transparent.
- **Light** is relit copies of the picture (shadows, the Topple dimming, its lit circle) and tinted
  copies of the sprites, chosen by distance from the middle of the spotlight.
- **Fonts** are Geist Mono and Geist Pixel, self-hosted from the `geist` package (OFL).
- Everything is drawn at a whole-number zoom, and the camera follows the fight where the picture is
  larger than the screen.

## Not done yet

- Two players, online or on one keyboard. The rival is always a bot.
- Mirror matches.
- Sound and music. The two volume settings are saved, but nothing plays yet.
- Balance: in bot against bot, Minar wins most matches.
- Gamepad support.
- Automated tests.
