# Rimfall

A pixel-art ring-out brawler, v0.1. Two fighters meet on a round sand platform inside an overgrown
Roman colosseum, on a sunny day in the 1600s. Every hit adds damage, damage makes you fly further, and
falling off the rim costs one of three lives. The crowd notices. You play Vyre, a duelist who fights
with spirit flame; a bot plays a grey-clad mirror of him.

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
| Character preview, and back | Tab or P | `?preview` in the address |

The page opens straight into a match, and a finished match starts over by itself. There is no menu or
status bar. The few defaults (camera, screen shake, reduced flashes, hold to charge, touch controls)
are in `src/settings.ts`.

**Camera** has three distances: close follows the fight, normal shows the whole platform and the first
stands (most of the platform on a phone), wide shows the colosseum and the city behind it. `?cam=wide` in
the address picks one too.

## Character preview

`?preview` in the address, Tab or P. The match waits and goes on when you come back.

- **Moves**: play Vyre freely against a dummy, with no cooldowns and the dragon always ready, or pick
  a move to watch it done properly. Slow motion, looping, the dummy and its damage, and real cooldowns
  can be switched. The numbers next to a move come from its own file.
- **Sprites**: every direction and animation at game speed or frame by frame, in both outfits, plus
  the charge and the parts of the dragon.
- **Keys**: WASD moves, up and down choose, Enter or 1 to 4 plays, R resets, V switches between moves
  and sprites, left and right step through frames, Space pauses them, Esc, Tab or P goes back. On a
  phone, hide the sheet to get the stick and buttons.

## Where things are

```
src/
  game/
    heroes/
      define.ts     what a hero and a move are made of
      vyre/         everything that is Vyre
        hero.ts       START HERE: body, sprite sheet, outfits, moves
        bolt.ts cord.ts step.ts dragon.ts    one file per move, its numbers in `tune`
        brain.ts tactics.ts                  the bot
        effects.ts aura.ts dragon-art.ts     what he draws around himself
        outfits.ts    the rival's grey
    arenas/
      define.ts     what an arena is made of
      colosseum/    the platform, column, crowd, birds, light and shadows, with their pictures
    registry.ts     who can fight and where: the only shared file that names a hero or an arena
    rules.ts        what every match has in common: platform, lives, falling, knockback
    vocab.ts        units: seconds(8), metres(4.5), percent(20)
    types.ts        shared shapes
    game.ts         owns the world, the renderer and the frame loop
    engine/         pure simulation: step(world, input, dt). No DOM, no drawing
    input/          keyboard and touch, merged into one Input
    render/         canvas 2D drawing that works for any hero and arena
    preview/        the character preview's stage and its list of animations
  ui/               React: the page, the touch controls and the character preview
  settings.ts       defaults
  styles/           plain CSS
tools/
  colosseum/        paints the colosseum, the city and the crowd into arenas/colosseum
```

**A new hero** is a folder next to `vyre/` with a `hero.ts`, added to `HEROES` in `registry.ts`. The
match and the preview use the first one in the list.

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
arrives. One dragon hits once. The path, the hit and the numbers are in `heroes/vyre/dragon.ts`,
the picture in `dragon-art.ts` and the charge in `aura.ts`. `?super=1` in the address starts every
match fully charged.

## Tuning

Change a number in the `tune` block of the move's file and look at it in the preview: with
`bun run dev:game` running, saving the file is enough.

## Art

- **Vyre** was made with [PixelLab](https://pixellab.ai) and cut to a fixed palette. The sheet has 8
  standing facings, then rows for walk front, walk back, attack front and attack back. The rival uses
  the same sheet, recoloured when it loads (`greyed` in `heroes/vyre/outfits.ts`).
- **The dragon** (`dragon.png`) is a head, one straight strip of body and a claw, also from PixelLab.
  The strip is bent along the path slice by slice while it flies.
- **The platform** (`platform.png`) is a PixelLab image. `arenas/colosseum/stage.ts` holds its outline as measured
  from the picture, and the world is scaled so that the 7 m ring-out circle lands on the outer kerb. To
  swap it, measure the new outline and update that file and `PLATFORM_SIZE` in `render/view.ts`.
- **The colosseum, the city and the crowd** are painted by our own script. Run
  `bun tools/colosseum/paint.ts` in this folder after changing anything in `tools/colosseum/`. It
  writes `colosseum.png`, `colosseum-near.png` (the stands in front of the platform), `crowd.png` and
  `crowd-seats.json` (who sits where).
- **The crowd** idles, and rises in a wave when a hit lands hard or someone falls. The reactions are the
  table in `arenas/colosseum/crowd.ts`; the engine only notes the moment (`world.cheers`). With Reduce flashes on
  they raise their arms without jumping.
- **The column** is a PixelLab image repainted in the platform's travertine colours.
- **Sunlight** comes from the upper left. `arenas/colosseum/light.ts` gives sprites their sunny edge and
  `arenas/colosseum/shadows.ts` lays their silhouettes on the sand.
- **Fonts** are Geist Mono and Geist Pixel, self-hosted from the `geist` package (OFL).
- The zoom is a whole number, except for the wide camera on small screens (1.5 at 1280 x 760), where
  the frame is enlarged and then shrunk smoothly so that all pixels keep one size.

## Not done yet

- Two players, online or on one keyboard. The rival is always a bot.
- Sound and music.
- Gamepad support.
- Automated tests.
