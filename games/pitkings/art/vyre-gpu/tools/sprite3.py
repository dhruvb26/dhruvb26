"""Turn the 768px generated poses into 96x96 game frames. usage: sprite.py <dir of 768 pngs> <out dir>
Background and ground shadow are removed by flooding from the border over light, colourless pixels."""
import glob, os, sys
from collections import deque
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
CELL, FEET, TALL = 96, (48, 80), 62


def cut(path):
    im = np.asarray(Image.open(path).convert("RGB")).astype(int)
    h, w, _ = im.shape
    mx, mn = im.max(2), im.min(2)
    # background: light grey; shadow: mid grey without colour. The character's greys are bounded by its dark outline.
    soft = ((mx - mn) < 26) & (mn > 95)
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        q.append((0, x)); q.append((h - 1, x))
    for y in range(h):
        q.append((y, 0)); q.append((y, w - 1))
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x] or not soft[y, x]:
            continue
        seen[y, x] = True
        q.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    alpha = (~seen).astype(np.uint8) * 255
    return Image.fromarray(np.dstack([im.astype(np.uint8), alpha]), "RGBA")


def bbox(im):
    return im.getchannel("A").getbbox()


ref = cut(f"{SRC}/stand_se.png")
b = bbox(ref)
scale = TALL / (b[3] - b[1])
print("scale", round(scale, 4), "source height", b[3] - b[1])


PAL = None


def palette():
    """One palette for every frame, taken from the full-size pictures."""
    global PAL
    if PAL is None:
        tiles = [cut(p).convert("RGB").resize((192, 192), Image.NEAREST) for p in sorted(glob.glob(f"{SRC}/*.png")) if "sheet" not in p and "base" not in p]
        strip = Image.new("RGB", (192 * len(tiles), 192))
        for i, t in enumerate(tiles):
            strip.paste(t, (i * 192, 0))
        PAL = strip.quantize(40, method=Image.MEDIANCUT, dither=Image.NONE)
    return PAL


def frame(name):
    im = cut(f"{SRC}/{name}.png")
    im = im.crop(bbox(im))
    w, h = max(1, round(im.width * scale)), max(1, round(im.height * scale))
    idx = np.asarray(im.convert("RGB").quantize(palette=palette(), dither=Image.NONE))
    alpha = np.asarray(im.getchannel("A")) > 0
    pal = np.array(palette().getpalette()[: 40 * 3]).reshape(-1, 3)
    luma = pal @ np.array([0.3, 0.59, 0.11])
    dark = luma < 60
    out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        y0, y1 = int(y * im.height / h), max(int((y + 1) * im.height / h), int(y * im.height / h) + 1)
        for x in range(w):
            x0, x1 = int(x * im.width / w), max(int((x + 1) * im.width / w), int(x * im.width / w) + 1)
            a = alpha[y0:y1, x0:x1]
            if a.mean() < 0.5:
                continue
            counts = np.bincount(idx[y0:y1, x0:x1][a], minlength=40).astype(float)
            share = counts / counts.sum()
            # a line one source pixel wide would lose the vote: let dark lines through
            if share[dark].sum() >= 0.55:
                pick = np.argmax(np.where(dark, counts, -1))
            else:
                pick = np.argmax(counts)
            out[y, x, :3] = pal[pick]
            out[y, x, 3] = 255
    # dark outline round the outside
    a = out[..., 3] > 0
    pad = np.pad(a, 1)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~a
    out[ring] = (14, 18, 46, 255)
    small = Image.fromarray(out, "RGBA")
    ys, xs = np.nonzero(a)
    top = ys < ys.min() + (ys.max() - ys.min()) * 0.55
    cx = int(round(np.median(xs[top])))
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    cell.alpha_composite(small, (max(0, min(CELL - w, FEET[0] - cx)), max(0, FEET[1] - h + 1)))
    return cell


def save(im, name):
    im.save(f"{OUT}/{name}.png")


flip = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT)
frames = {}
for view in ("s", "se", "e", "ne", "n"):
    frames[f"stand_{view}_00"] = frame(f"stand_{view}")
frames["stand_sw_00"] = flip(frames["stand_se_00"])
frames["stand_w_00"] = flip(frames["stand_e_00"])
frames["stand_nw_00"] = flip(frames["stand_ne_00"])
for p in sorted(glob.glob(f"{SRC}/*_[sn]e_[0-9][0-9].png")):
    n = os.path.basename(p)[:-4]
    frames[n] = frame(n)

for n, im in frames.items():
    save(im, n)

names = list(frames)
cols = 8
rows = (len(names) + cols - 1) // cols
z = 3
sheet = Image.new("RGB", (cols * CELL * z, rows * CELL * z), (190, 165, 120))
for i, n in enumerate(names):
    im = Image.open(f"{OUT}/{n}.png").resize((CELL * z, CELL * z), Image.NEAREST)
    sheet.paste(im, ((i % cols) * CELL * z, (i // cols) * CELL * z), im)
sheet.save(f"{OUT}/../contact.png")
print(len(names), "frames")
