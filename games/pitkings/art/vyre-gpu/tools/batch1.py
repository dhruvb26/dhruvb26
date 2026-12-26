"""Runs on the Mac (uv run --with pillow). Builds ref.png from gen.py's embedded image and writes jobs1.json."""
import base64, io, json, re
from PIL import Image

REF = re.search(r'REF = "([^"]+)"', open("/tmp/rp/gen.py").read()).group(1)
small = Image.open(io.BytesIO(base64.b64decode(REF))).convert("RGBA")
big = small.resize((small.width * 5, small.height * 5), Image.NEAREST)
bg = Image.new("RGBA", (768, 768), (236, 236, 236, 255))
bg.alpha_composite(big, ((768 - big.width) // 2, (768 - big.height) // 2))
bg.convert("RGB").save("/tmp/rp/ref.png")

BASE = (
    "Pixel art game sprite, same isometric three-quarter high camera angle, same pixel art style, same black outline "
    "and same body proportions as the reference character. Redesign his outfit and hair: {look} He holds {egg} "
    "No flames, no fire, no weapon, no magic effects. Full body, single character centered, plain flat light grey "
    "background, crisp clean pixels, no text."
)
LOOK = "he wears a hip-length long-sleeved Chinese tang jacket in bright azure blue with a mandarin collar, gold frog buttons and gold cuffs, loose navy trousers tied at the ankle and white-soled kung fu shoes; short swept-back navy hair with an undercut."
EGG = "a large shiny golden dragon egg cradled against his chest in the crook of one arm, the other hand in a guard pose."

P = (
    "Same character, same pixel art style, same outfit (azure blue long-sleeved Chinese tang jacket with gold buttons and "
    "gold cuffs, navy trousers, white shoes, short navy hair), same body proportions, same size and same isometric high "
    "three-quarter camera angle as the reference image. {pose} Full body, single character centered, plain flat light "
    "grey background, no effects, no ground shadow, no text, crisp clean pixel art."
)
NOEGG = "He holds nothing: no egg. His left arm is bent in front of his waist with an empty loose fist, his right hand relaxed. "

jobs = [{"name": "base", "prompt": BASE.format(look=LOOK, egg=EGG), "refs": ["/workspace/ref.png"], "seed": 102}]
jobs.append({"name": "stand_se", "prompt": P.format(pose=NOEGG + "He stands upright and relaxed in a neutral idle stance, feet shoulder-width apart, body facing the lower right (three-quarter front view)."), "refs": ["base"], "seed": 11})
R = ["stand_se"]
stands = {
    "stand_s": "He stands upright in a neutral idle stance facing straight toward the viewer (front view), seen from the same high angle.",
    "stand_e": "He stands upright in a neutral idle stance turned in side profile facing the right edge of the image, seen from the same high angle.",
    "stand_ne": "He stands upright in a neutral idle stance turned away from the viewer, facing the upper right: three-quarter back view, we see his back, the back of his head and the back of his jacket.",
    "stand_n": "He stands upright in a neutral idle stance with his back to the viewer, facing straight away toward the top of the image: back view, we see the back of his head and jacket.",
}
for n, pose in stands.items():
    jobs.append({"name": n, "prompt": P.format(pose=NOEGG + pose), "refs": R, "seed": 11})

walk = [
    "Walking pose, contact: right leg stepping far forward with the heel touching down, left leg stretched back, right arm swinging back.",
    "Walking pose, weight coming down on the bent right leg, left foot lifting off behind him.",
    "Walking pose, passing: standing tall on the right leg while the left knee swings forward and up past it.",
    "Walking pose, pushing off the right toes, left leg reaching forward in the air.",
    "Walking pose, contact: left leg stepping far forward with the heel touching down, right leg stretched back, right arm swinging forward.",
    "Walking pose, weight coming down on the bent left leg, right foot lifting off behind him.",
    "Walking pose, passing: standing tall on the left leg while the right knee swings forward and up past it.",
    "Walking pose, pushing off the left toes, right leg reaching forward in the air.",
]
cast = [
    "He crouches slightly and grips the front edge of his jacket with his right hand, gathering power, jacket still closed.",
    "He crouches deeper, gripping the front of his jacket with his right hand, shoulders turned, about to throw it open.",
    "He flings his jacket wide open with his right arm thrown out to the side, the open jacket front spread like a wing toward the direction he faces, chest forward.",
    "His jacket is wide open and its tails fly up behind him, right arm fully extended outward, leaning forward.",
    "He straightens up as his open jacket falls closed again, right arm lowering.",
]
plant = [
    "He bends forward at the waist with both hands lowered toward the ground in front of his feet, knees bending.",
    "He kneels on one knee with both palms pressed flat on the ground just in front of him, head down.",
    "He kneels on one knee with both palms pressed flat on the ground just in front of him, head lifted, looking up and forward.",
]
for view, ref, facing in (("se", "stand_se", "facing the lower right (three-quarter front view)"), ("ne", "stand_ne", "seen from behind, facing the upper right (three-quarter back view)")):
    for group, poses, noegg in (("walk", walk, NOEGG), ("cast", cast, "He holds no egg. "), ("plant", plant, "He holds no egg. ")):
        for i, pose in enumerate(poses):
            jobs.append({"name": f"{group}_{view}_{i:02d}", "prompt": P.format(pose=noegg + pose + " He is " + facing + "."), "refs": [ref], "seed": 11})
# one-image sprite sheet attempt, for comparison
jobs.append({"name": "walksheet_se", "w": 1536, "h": 768, "prompt": "Pixel art sprite sheet of the same character from the reference image in the same style and camera angle: a 4-frame walk cycle in one row, four evenly spaced full-body poses of him walking toward the lower right (right foot forward, passing, left foot forward, passing), same size in every frame, no egg, plain flat light grey background, no text.", "refs": ["stand_se"], "seed": 11})
json.dump({"jobs": jobs, "sheet": "sheet1", "cols": 8, "cell": 256}, open("/tmp/rp/jobs1.json", "w"))
print(len(jobs), "jobs")
