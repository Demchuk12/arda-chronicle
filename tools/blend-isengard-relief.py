"""Localize a deterministic Isen/Adorn rebake to the altered watercourses.

Run after `python tools/bake-terrain.py misty gondor`; the previous release is
required as the baseline (see --base). Heights, not packed RGB channels, are
mixed. Outside the 54-unit feathered river neighborhood, previous pixels are
preserved exactly, avoiding global erosion recalibration of distant mountains.
"""
import argparse
import importlib.util
import io
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt


BASE = "79c15d393cee0328ac0dc7874cb4315a026e500f"
# The old upper/lower approach is included to erase the old relief channel
# after remapping the river. The unchanged course below its Adorn confluence
# is intentionally omitted.
OLD_ISEN = (
    "M905 766 Q899 801 887 807 T876 840 "
    "C866 880 831 868 829 915 S772 944 750 986"
)
TERRAIN = Path("public/terrain")
HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location("bake_terrain", HERE / "bake-terrain.py")
baker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(baker)


def load_old(base, name):
    raw = subprocess.check_output(["git", "show", f"{base}:{TERRAIN / name}"])
    return np.asarray(Image.open(io.BytesIO(raw))).copy()


def blend_mask(paths, left, top, width, height, scale):
    mask = Image.new("L", (width, height))
    draw = ImageDraw.Draw(mask)
    for path in paths:
        for line in baker.trace(path):
            draw.line([((x - left) * scale, (y - top) * scale) for x, y in line], 1, 1)
    distance = distance_transform_edt(np.asarray(mask) == 0) / scale
    # Full replacement within 14 map units; ease the outer forty units back
    # to the baseline with a C1-continuous cubic smoothstep.
    w = np.clip((54 - distance) / 40, 0, 1)
    return w * w * (3 - 2 * w)


def unpack(im):
    # Both encodings use the high byte in R. Misty uses a 1/32-height unit,
    # other regions a 1/16-height unit; G holds the low nibble times 16.
    return im[..., 0].astype(np.float64) * 16 + im[..., 1] / 16


def pack(heights, alpha):
    packed = np.rint(heights).clip(0, 4095).astype(np.uint16)
    return np.stack([packed >> 4, (packed & 15) * 16, alpha], axis=-1).astype(np.uint8)


def localize(base, region, left, top, width, height, scale, paths):
    name = region + ".png"
    old = load_old(base, name)
    new = np.asarray(Image.open(TERRAIN / name))
    assert old.shape == new.shape == (height * scale, width * scale, 3)
    w = blend_mask(paths, left, top, width * scale, height * scale, scale)
    result = pack(
        unpack(old) * (1 - w) + unpack(new) * w,
        old[..., 2],
    )
    result[w == 0] = old[w == 0]
    assert np.array_equal(result[w == 0], old[w == 0])
    Image.fromarray(result).save(TERRAIN / name, optimize=True)
    print(f"{name}: {np.mean(w > 0):.2%} local neighborhood; outside identical")

    if region == "misty":
        return
    # The detailed Gondor raster has two samples per unit and its overview
    # one sample per two units; regenerate exact block averages inside the
    # changed footprint while preserving old far-away overview pixels.
    old_overview = load_old(base, region + "-overview.png")
    f = 2 * scale
    h, l = result.shape[:2]
    values = unpack(result).reshape(h // f, f, l // f, f).mean((1, 3))
    touched = (w > 0).reshape(h // f, f, l // f, f).any((1, 3))
    overview = pack(values, old_overview[..., 2])
    overview[~touched] = old_overview[~touched]
    assert np.array_equal(overview[~touched], old_overview[~touched])
    Image.fromarray(overview).save(TERRAIN / (region + "-overview.png"), optimize=True)
    print(f"{region}-overview.png: {np.mean(touched):.2%} local neighborhood; outside identical")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default=BASE, help="commit containing the prior height tiles")
    args = ap.parse_args()
    geography = json.loads(subprocess.check_output(
        ["node", "tools/export-geography.mjs", "TA-3019"]
    ))
    rivers = {river["id"]: river["d"] for river in geography["rivers"]}
    current_upper = rivers["isen"].split(" Q714")[0]
    assert current_upper.endswith("750 986"), "Update the focus for the changed Isen geometry"
    paths = [
        OLD_ISEN,
        current_upper,
        rivers["isen-east-ford"],
        rivers["adorn"],
    ]
    for region, _, left, top, w, h, scale, _ in baker.REGIONS:
        if region in ("misty", "gondor"):
            localize(args.base, region, left, top, w, h, scale, paths)


if __name__ == "__main__":
    main()
