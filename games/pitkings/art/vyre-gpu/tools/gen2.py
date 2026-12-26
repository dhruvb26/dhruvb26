"""Runs on the pod. Reads /workspace/jobs.json: {"jobs": [{name, prompt, refs, seed, w, h}], "sheet": name, "cols": n}.
refs are paths of earlier outputs, so jobs run in order. Skips outputs that already exist."""
import json, os, sys, torch
from PIL import Image
from diffusers import Flux2KleinPipeline

OUT = "/workspace/out"
os.makedirs(OUT, exist_ok=True)
spec = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "/workspace/jobs.json"))
pipe = Flux2KleinPipeline.from_pretrained("black-forest-labs/FLUX.2-klein-4B", torch_dtype=torch.bfloat16)
if torch.cuda.get_device_properties(0).total_memory > 20e9:
    pipe.to("cuda")
else:
    pipe.enable_model_cpu_offload()
names = []
for j in spec["jobs"]:
    path = f"{OUT}/{j['name']}.png"
    names.append(j["name"])
    if os.path.exists(path):
        continue
    refs = [Image.open(r if r.startswith("/") else f"{OUT}/{r}.png").convert("RGB") for r in j.get("refs", [])]
    im = pipe(
        prompt=j["prompt"], image=refs or None, height=j.get("h", 768), width=j.get("w", 768),
        guidance_scale=1.0, num_inference_steps=j.get("steps", 4),
        generator=torch.Generator("cuda").manual_seed(j.get("seed", 1)),
    ).images[0]
    im.save(path)
    print("done", j["name"], flush=True)

cols = spec.get("cols", 6)
cell = spec.get("cell", 320)
shown = [n for n in names if Image.open(f"{OUT}/{n}.png").size == (768, 768)]
rows = (len(shown) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cell, rows * cell), (40, 40, 40))
for i, n in enumerate(shown):
    sheet.paste(Image.open(f"{OUT}/{n}.png").resize((cell, cell), Image.LANCZOS), ((i % cols) * cell, (i // cols) * cell))
sheet.save(f"{OUT}/{spec.get('sheet', 'sheet')}.jpg", quality=86)
print("sheet", shown)
