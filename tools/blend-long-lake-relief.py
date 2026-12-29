"""Localize an Erebor/Long Lake rebake to the changed northern basin.

Run the north tile baker then this script. The earlier Mirkwood channel /
forest relief and all unrelated world pixels are preserved outside the mask.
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
spec = importlib.util.spec_from_file_location('blend_harbors', HERE / 'blend-harbor-relief.py')
blend = importlib.util.module_from_spec(spec)
spec.loader.exec_module(blend)

BASE = '500ebef613944b706bc91446fa471c84d76a9877'


def close_mask(paths, left, top, width, height, scale):
    mask = Image.new('L', (width, height))
    draw = ImageDraw.Draw(mask)
    for path in paths:
        for line in blend.blend.baker.trace(path):
            draw.line([((x - left) * scale, (y - top) * scale) for x, y in line], 1, 1)
    distance = distance_transform_edt(np.asarray(mask) == 0) / scale
    # Only the changed channel and its immediate banks, with a gentle fallback.
    w = np.clip((18 - distance) / 11, 0, 1)
    return w * w * (3 - 2 * w)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default=BASE)
    args = parser.parse_args()
    geography = json.loads(subprocess.check_output(['node', 'tools/export-geography.mjs', 'TA-3019']))
    rivers = {r['id']: r['d'] for r in geography['rivers']}
    paths = [
        'M1544 140 L1532 153 L1532 168',
        'M1544 140 L1558 151 L1563 166',
        'M1544.1 145.6 Q1556 156 1549 166 Q1543 176 1548 187 Q1555 204 1548 224 Q1541 246 1567 265',
        rivers['running-river'],
        'M1549 253 Q1552 259 1567 265',
        rivers['celduin-mirkwood-tributary'],
    ]
    blend.blend.blend_mask = close_mask
    blend.localize(args.base, 'north', 1024, -96, 896, 416, 2, paths)
