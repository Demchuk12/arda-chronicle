"""Rebake only the modified harbor neighborhoods.

Run the usual terrain baker for gondor, lindon, harad, then run this script.
Locality matters: erosion rebalances whole regional tiles even after a small
shoreline edit, but unrelated mountain relief must not change. Feather new
heights over the geographic neighborhoods, retaining the old tile's alpha.
"""

import argparse
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image

BASE = "77e9b95839a9c5f6bf3017524fc514377289d886"
HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location("blend_isengard", HERE / "blend-isengard-relief.py")
blend = importlib.util.module_from_spec(spec)
spec.loader.exec_module(blend)

# Cover both old and new branches, the two little Lindon coves and Umbar's
# eastern shores. The cape west of 1376 is procedural, outside the Harad tile.
REGIONS = {
    "gondor": (
        672, 808, 608, 544, 2,
        ["M1248 1176 Q1220 1200 1205 1203 L1200.125 1203.25"],
    ),
    "lindon": (
        288, 128, 384, 688, 2,
        [
            "M348 422 Q333 439 316 443 T297 459 Q281 465 285 474 T279 488",
            "M269 493 L284 501 L294 497",
            "M307 518 Q315 529 321 526 L326 515",
        ],
    ),
    "harad": (
        1376, 1280, 544, 864, 1,
        ["M1378 1534 Q1397 1527 1406 1509 Q1394 1501 1371 1518"],
    ),
}

def localize(base, name, left, top, width, height, scale, paths):
    tile = name + ".png"
    old = blend.load_old(base, tile)
    new = np.asarray(Image.open(blend.TERRAIN / tile))
    assert old.shape == new.shape == (height * scale, width * scale, 3)
    w = blend.blend_mask(paths, left, top, width * scale, height * scale, scale)
    result = blend.pack(blend.unpack(old) * (1 - w) + blend.unpack(new) * w, old[..., 2])
    result[w == 0] = old[w == 0]
    changed = np.any(result != old, axis=-1)
    assert not np.any(changed & (w == 0))
    Image.fromarray(result).save(blend.TERRAIN / tile, optimize=True)
    print(f"{tile}: {np.mean(changed):.3%} changed; outside mask byte-identical")

    overview_file = name + "-overview.png"
    old_overview = blend.load_old(base, overview_file)
    f = 2 * scale
    h, l = result.shape[:2]
    values = blend.unpack(result).reshape(h // f, f, l // f, f).mean((1, 3))
    touched = changed.reshape(h // f, f, l // f, f).any((1, 3))
    overview = blend.pack(values, old_overview[..., 2])
    overview[~touched] = old_overview[~touched]
    assert np.array_equal(overview[~touched], old_overview[~touched])
    Image.fromarray(overview).save(blend.TERRAIN / overview_file, optimize=True)
    print(f"{overview_file}: {np.mean(np.any(overview != old_overview, axis=-1)):.3%} changed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default=BASE)
    opts = parser.parse_args()
    for name, (left, top, width, height, scale, paths) in REGIONS.items():
        localize(opts.base, name, left, top, width, height, scale, paths)
