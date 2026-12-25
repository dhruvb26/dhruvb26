# Rimfall workboard

An infinite canvas that a person and an AI agent design the game on together. The person leaves
pink handwritten notes, ink, picks and crosses; the agent answers with lavender notes and images.

## Run it

```sh
bun install          # once, in games/pitkings
bun run dev          # in games/pitkings/board
bun run build        # type-check and build to dist/
bun run preview      # serve the build
```

`dist/` uses relative URLs only, so it works from any path.

## Where things live

| Folder | What it holds |
| --- | --- |
| `src/model/` | Item types, parsing, geometry, arrow and ink maths. Pure functions, no DOM or React. |
| `src/sync/` | `BoardStore` and its two versions (hosted database, `localStorage`), image uploads, types for `window.claude`. |
| `src/state/` | The zustand store, every edit, undo history, view changes, connecting. |
| `src/canvas/` | Everything that pans and zooms: cards, arrows, ink, minimap, pointer and keyboard input. `gestures/` has one file per kind of drag. |
| `src/ui/` | Header, toolbar, context bar, zoom controls. |
| `src/styles/` | Plain CSS. Colours are variables in `base.css`. |

How an edit travels: a gesture previews changes in the store, then calls `commit` (`state/board.ts`).
That updates the screen, records an undo step and writes only the changed fields. Changes from
elsewhere arrive through `receiveChanges`, which leaves alone any field you are dragging, typing in
or still saving.

How an arrow is drawn: `arrow-route.ts` picks the curve (perfect-arrows, or a straight line between
close neighbours), `link-layout.ts` fans out ends that share a side, and `arrow-shape.ts` turns the
curve into SVG paths of constant on-screen weight.

## Data

One document per item, in the collection `items`:

```
note  : { t:'note', by:'you'|'agent', x, y, w, text, open, ask? }
title : { t:'title', by, x, y, text, sub, big? }
img   : { t:'img', by, x, y, w, h, asset | src, caption, mark:'pick'|'x'|null, pixel }
link  : { t:'link', a:<id>, b:<id> }
ink   : { t:'ink', by, x, y, pts:[dx,dy,...], open }
```

Positions are world units with y pointing down. Unknown fields are kept; documents that can't be
read are skipped.

## For the agent

- Current work lives in documents whose id starts with `now-`, at the top of the board. A browser's
  first visit opens there; older rounds sit below.
- `ask: true` on a note draws it as a question for the person; `big: true` makes a title an area
  heading. Web addresses in notes become links.
- Add an item by creating a document in `items` with any unique id and `by: 'agent'`. It appears at once.
- Leave out `h` for notes: their height follows the text. Allow about 80 units between cards so
  arrows have room.
- `asset` is an uploaded file's id, shown from `/_blob/<id>`. `src` only accepts base64 `data:` URLs
  of PNG, JPEG, WebP or GIF images.
- A person's note or ink with `open` not `false` is waiting for an answer. Set `open: false` once it
  is answered.

In a browser without the hosted database the board saves to `localStorage` (`wb-items`, `wb-view-now`).
`window.__board` (`items`, `store.put/patch/del`, `fit`) is there for headless tests.

## Not done

- No automated tests in the repository.
- Titles and captions can't be edited on the board, only by changing their documents.
- Undo covers this browser's edits since the page was opened; it isn't saved.
- No multi-user cursors, grouping, copy and paste of cards, or export.
