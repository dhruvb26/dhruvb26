# Pitkings: Paper project brief

Ready to run once an agent has Paper tools (remote MCP: `https://mcp.paper.design`).
Items marked **(proposal)** are suggestions awaiting the owner's taste; everything else is taken from the game's code or sprites.

## 0. Rules for the agent

- **Budget:** Paper's Free plan allows 100 MCP tool calls a week, counting reads, writes and screenshots. Write a whole artboard in one HTML call, and screenshot once per finished artboard. Setup plus the first two avatar sheets should aim for under 60 calls.
- **Pixel grid:** design at 1x logical pixels and display at whole-number scales only (4x for sprites, 2x or 3x for scenes). Hard edges: no blur, gradients, sub-pixel positions or rounded corners on game art.
- **Images:** request `image-rendering: pixelated`. If Paper does not honour it, place copies pre-scaled 4x with nearest-neighbour.
- **Role of Paper:** Paper lays out HTML/CSS. Use it for concept sheets, composition, palette and HUD. Final sprite frames are still made in a pixel-art tool and return to the game as PNGs.
- **First check:** list the tools and confirm which can create a file, create a page and place an image. How a local PNG gets in through the remote server is not documented; if there is no route, the owner drags the PNGs onto the page.

## 1. File structure

One Paper file, **Pitkings**, with four pages:

| Page | Artboards |
| --- | --- |
| Avatars | `Existing / MINAR sheet`, `Existing / LATTU sheet`, `Concept / KANCHA`, `Concept / GILLI`, `Line-up` |
| Environments | `Arena / A Dusk`, `Arena / B Torchlit night`, `Arena / C Festival`, `Props` |
| UI | `HUD / Desktop`, `HUD / Phone portrait`, `HUD / Phone landscape`, `Menu`, `Fighter select` |
| Palette & type | `Tokens`, `Type`, `Fighter ramps` |

Existing sheets (read-only sources):

- `/home/user/dhruvb26/games/pitkings/game/src/assets/minar.png`
- `/home/user/dhruvb26/games/pitkings/game/src/assets/lattu.png`

## 2. Artboard sizes

| Use | Logical px (1x) | Artboard |
| --- | --- | --- |
| MINAR frame | 68 x 72 | 272 x 288 (4x) |
| LATTU frame | 74 x 68 | 296 x 272 (4x) |
| MINAR sheet, 9 x 5 cells | 612 x 360 | 2448 x 1440 (4x) |
| LATTU sheet, 9 x 5 cells | 666 x 340 | 2664 x 1360 (4x) |
| New fighter frame **(proposal)** | 74 x 72 | 296 x 288 (4x) |
| 8-direction turnaround, 8 x 1 | 592 x 72 | 2368 x 288 (4x) |
| Arena and HUD, 1080p desktop | 480 x 270 | 1920 x 1080 (4x) |
| HUD, phone portrait (390 x 844 CSS) | 390 x 844 | 390 x 844 (1x) |
| HUD, phone landscape (844 x 390 CSS) | 633 x 293 | 1266 x 586 (2x) |

- The game has no single fixed resolution. It picks the largest whole-number zoom that still shows at least 354 x 236 logical px. The arena and HUD sizes above are what that gives at 1080p (1x pixel ratio) and on a 3x phone. Keep essentials inside a central 354 x 236 safe area.
- On portrait phones the arena centre sits 40% down the screen, leaving the lower half for touch controls. Elsewhere it sits 56% down.
- Isometric tile: 32 x 16 px per metre. The 7 m radius platform is an ellipse of about 317 x 158 px.
- Existing sheet order: row 1 is the 8-direction turnaround; rows 2-3 are movement, front and back; rows 4-5 are the attack, front and back, 9 frames each.

## 3. Starter palette

Fighter colours are exact pixels from the PNGs. World and UI colours are the game's own constants (`render/palette.ts`).

| Group | Hex, dark to light |
| --- | --- |
| Outline | `#000000` (MINAR), `#000001` (LATTU) |
| MINAR wood | `#592b2a` `#6c372b` `#8d5731` `#b88553` `#d5a96d` `#f2cd8e` `#f9e4b2` |
| MINAR flame | `#670f6c` `#bd35e2` `#cc45ee` `#e081f6` `#fce1ff` |
| LATTU hair, trousers | `#272133` `#2f314f` `#594d6b` `#3c4866` `#7b8e9e` |
| LATTU vest | `#353564` `#46558a` `#5670a9` |
| LATTU band | `#941432` `#af1431` `#da3935` |
| LATTU skin | `#8a3c27` `#d06f50` `#f1b066` `#f9c797` |
| LATTU flame | `#6a218f` `#a438ca` `#c453da` `#e87ded` |
| Metal, shoes | `#576784` `#909eb9` `#aec0d5` `#e9f1f9` |
| Sand | `#835347` `#a8744f` `#c79562` `#dcb47c` `#ecd09b` `#f8e6bd` |
| Stone | `#2b2244` `#45355a` `#66506b` `#8b6f79` `#af8f88` `#cfaf9a` |
| Night | `#0b0a1c` `#171535` `#272050` `#3d2d66` |
| Dusk | `#86447c` `#b54f74` `#dc6a66` `#f2925f` `#fbbd6e` |
| Brazier violet | `#5a2aa6` `#9a4df0` `#d6a2ff` |

UI tokens: `panel #1a1815`, `raised #2b2823`, `border #4d473f`, `text #f4efe6`, `muted #a39a8d`, `accent #d97757`, `you #74b0f4`, `rival #e4555c`.

Type: one monospace family for sheet labels; the in-game HUD uses the game's own pixel font. UI is flat and terminal-like: 1 px borders, square corners, and terracotta for the active item only.

## 4. First tasks

1. Create the file, the four pages and the colour tokens above.
2. Place both existing sheets on Avatars, and build `Line-up` with both fighters on one ground line as the scale reference.
3. **Avatar concepts (proposal).** Both continue the street-toy theme and avoid the dropped drum and kite ideas:
   - **KANCHA**, marble-shooter: a lean kid with glass-marble shoulder guards, violet flame swirling inside the glass and a flicking-finger gauntlet. Fast, ranged. Accent: bottle green `#1c6a74` / `#2f9f90`.
   - **GILLI**, gilli-danda striker: broad stance, long wooden bat, tapered peg floating in violet flame, wrapped forearms. Mid-range, big knockback. Accent: marigold `#dc9630` / `#fbce52`.
   - Each sheet has a front view at 8x, a black silhouette test at 1x, the 8-direction turnaround as labelled slots, 3 key poses (idle, charge, strike), a ramp of at most 24 colours and a one-line move idea.
4. **Colosseum arena variants (proposal),** all with the same platform and camera so they can be compared: A dusk with torches (closest to the current game), B torchlit night with violet braziers dominant, C festival day with cloth awnings and banners.
5. **HUD frames** at the three sizes: player and rival status bars, lives, charge meter, round message; touch controls on the phone frames. Then the menu and fighter select.
6. Screenshot each page and get the owner's pick before any sprite production.

**Done when:** each concept reads as a distinct silhouette at 1x next to MINAR and LATTU, fighters stay legible against all three arenas, and no HUD element covers the platform.
