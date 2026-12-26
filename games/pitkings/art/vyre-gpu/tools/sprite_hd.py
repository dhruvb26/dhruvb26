"""Full-detail frames: 384x384 cells (4x the game's 96), feet at (192, 320), smooth edges, no palette."""
import glob, os, sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
K = 3
CELL, FEET, TALL = 96 * K, (48 * K, 80 * K), 62 * K


def cut(path):
    im = np.asarray(Image.open(path).convert("RGB")).astype(int)
    h, w, _ = im.shape
    mx, mn = im.max(2), im.min(2)
    soft = ((mx - mn) < 26) & (mn > 95)
    seen = np.zeros((h, w), bool)
    q = deque([(0, x) for x in range(w)] + [(h - 1, x) for x in range(w)] + [(y, 0) for y in range(h)] + [(y, w - 1) for y in range(h)])
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x] or not soft[y, x]:
            continue
        seen[y, x] = True
        q.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    alpha = Image.fromarray((~seen).astype(np.uint8) * 255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9))
    out = Image.fromarray(im.astype(np.uint8)).convert("RGBA")
    out.putalpha(alpha)
    return out


ref = cut(f"{SRC}/stand_se.png")
b = ref.getchannel("A").point(lambda v: 255 if v > 128 else 0).getbbox()
scale = TALL / (b[3] - b[1])


def frame(name):
    im = cut(f"{SRC}/{name}.png")
    hard = im.getchannel("A").point(lambda v: 255 if v > 128 else 0)
    box = hard.getbbox()
    im = im.crop(box)
    w, h = round(im.width * scale), round(im.height * scale)
    small = im.resize((w, h), Image.LANCZOS)
    a = np.asarray(small.getchannel("A")) > 128
    ys, xs = np.nonzero(a)
    top = ys < ys.min() + (ys.max() - ys.min()) * 0.55
    cx = int(round(np.median(xs[top])))
    cell = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    cell.alpha_composite(small, (max(0, min(CELL - w, FEET[0] - cx)), max(0, FEET[1] - h + 1)))
    return cell


flip = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT)
frames = {f"stand_{v}_00": frame(f"stand_{v}") for v in ("s", "se", "e", "ne", "n")}
frames["stand_sw_00"] = flip(frames["stand_se_00"])
frames["stand_w_00"] = flip(frames["stand_e_00"])
frames["stand_nw_00"] = flip(frames["stand_ne_00"])
for p in sorted(glob.glob(f"{SRC}/*_[sn]e_[0-9][0-9].png")):
    n = os.path.basename(p)[:-4]
    frames[n] = frame(n)
for n, im in frames.items():
    im.save(f"{OUT}/{n}.png", optimize=True)
names = ["stand_se_00", "stand_ne_00", "walk_se_02", "cast_se_02", "plant_se_01"]
sheet = Image.new("RGB", (len(names) * 250, 300), (190, 165, 120))
for i, n in enumerate(names):
    im = frames[n].crop((70, 40, 320, 340))
    sheet.paste(im, (i * 250, 0), im)
sheet.save(f"{OUT}/../contact-hd.png")
half = sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS)
half.save(f"{OUT}/../contact-hd-gamesize.png")
print(len(frames), "frames", sum(os.path.getsize(f"{OUT}/{n}.png") for n in frames) // 1024, "KB")
