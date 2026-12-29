"""Localize the misty tile rebake to the newly connected upper Entwash streams.

Run the normal terrain baker for misty first. No other river basins or
previously refined Isengard/Moria relief are included in this narrow mask.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt

HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location("blend_isengard", HERE / "blend-isengard-relief.py")
blend = importlib.util.module_from_spec(spec)
spec.loader.exec_module(blend)

BASE = "91b9131069743af3a2cf33556cf13f6a15ea09df"
if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default=BASE)
    args = parser.parse_args()
    geo = json.loads(subprocess.check_output(["node", "tools/export-geography.mjs", "TA-3019"]))
    rivers = {r["id"]: r["d"] for r in geo["rivers"]}
    paths = [rivers["entwash"].split(" C980", 1)[0], rivers["entwash-north-spring"], rivers["wellinghall-stream"]]
    old = blend.load_old(args.base, "misty.png")
    new = np.asarray(Image.open(blend.TERRAIN / "misty.png"))
    assert old.shape == new.shape == (1536, 768, 3)
    left, top, scale = 768, 16, 2
    mask = Image.new("L", (768, 1536))
    draw = ImageDraw.Draw(mask)
    for path in paths:
        for line in blend.baker.trace(path):
            draw.line([((x - left) * scale, (y - top) * scale) for x, y in line], 1, 1)
    distance = distance_transform_edt(np.asarray(mask) == 0) / scale
    w = np.clip((24 - distance) / 18, 0, 1)
    w = w * w * (3 - 2 * w)
    result = blend.pack(blend.unpack(old) * (1 - w) + blend.unpack(new) * w, old[..., 2])
    result[w == 0] = old[w == 0]
    changed = np.any(result != old, axis=-1)
    assert not np.any(changed & (w == 0))
    Image.fromarray(result).save(blend.TERRAIN / "misty.png", optimize=True)
    print(f"misty.png: {np.mean(changed):.3%} changed; outside limited catchment byte-identical")
