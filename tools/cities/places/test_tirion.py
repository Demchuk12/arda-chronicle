"""Tirion's reconstructed precincts, ground contact and released model budgets."""
import gzip
import json
import math
import struct
import unittest
from collections import Counter
from pathlib import Path
from types import SimpleNamespace

import numpy as np

from places.tirion import (
    FINWE, RIDGE, SQUARE, STEPS, WIDE, beside, crown_shoulder, gap, mesh_height, plinth, precinct_layout,
)


class TirionPrecincts(unittest.TestCase):
    def test_subordinate_forms_keep_the_documented_square_and_streets_open(self):
        sites = list(precinct_layout())
        self.assertEqual(sites, list(precinct_layout()))
        self.assertEqual(Counter(s[1] for s in sites), {
            "spire": 6, "hall": 10, "rotunda": 6, "court": 10,
        })
        reserve = [(*SQUARE, 57), *FINWE]
        roads = (RIDGE, beside(41)[2:-2, :2], beside(-41)[2:-2, :2])
        for _, _, x, y, a, w, d, r in sites:
            # Check a denser sample of each oriented precinct than the
            # layout's clearance pass; bounds never cover a street.
            u, v = np.meshgrid(np.linspace(-w / 2, w / 2, 37),
                               np.linspace(-d / 2, d / 2, 29))
            px = x + u * math.cos(a) - v * math.sin(a)
            py = y + u * math.sin(a) + v * math.cos(a)
            self.assertGreater(min(np.min(gap(px, py, line)[0]) for line in roads), 3.5)
            self.assertLess(np.max(gap(px, py, RIDGE)[0]), STEPS[0] - 1.0)
            for qx, qy, radius in reserve:
                self.assertGreaterEqual(math.hypot(x - qx, y - qy), r + radius + 1.5)
            reserve.append((x, y, r))

    def test_shoulder_cannot_bury_the_stair_corridor_or_change_terrace_roads(self):
        x, y = np.meshgrid(np.linspace(-70, 0, 31), np.linspace(-46, 46, 41))
        z = np.broadcast_to(80., x.shape)
        flat = lambda x, y, n: np.zeros_like(x)
        np.testing.assert_array_equal(crown_shoulder(z, x, y, np.full_like(x, 80), flat), z)
        x, y = np.meshgrid(np.linspace(-170, -20, 31), np.linspace(46, 100, 41))
        z = np.broadcast_to(90., x.shape)
        np.testing.assert_array_equal(crown_shoulder(z, x, y, np.full_like(x, STEPS[1] + 2), flat), z)
        self.assertGreater(float(crown_shoulder(80., -80., 70., 82., flat)), 90.)

    def test_base_samples_diagonal_mesh_and_analytical_height(self):
        # A terrain tile triangulated along its p0–p2 diagonal. Its actual
        # surface must not be treated as a bilinear heightfield.
        bed = tuple(np.asarray(a, float) * WIDE for a in (
            [0, 1], [0, 1], [[0, 2], [5, 9]],
        ))
        boxes = []
        c = SimpleNamespace(bed=bed, height=lambda x, y: 10 * x * y,
                            box=lambda *args, **kwargs: boxes.append(args))
        np.testing.assert_allclose(mesh_height(c, [0.75, 0.25, 0.5], [0.25, 0.75, 0.5]),
                                   [3.25, 4.75, 4.5])
        top = plinth(c, 0.5, 0.5, 0, 1, 1)
        self.assertAlmostEqual(top, 10.28)
        self.assertLessEqual(boxes[0][5], 0)
        self.assertEqual(boxes[0][6], top)

    def test_released_model_budgets_remain_bounded(self):
        directory = Path(__file__).resolve().parents[3] / 'public/models'
        for name, triangles, size in [
            ("tirion.glb.gz", 744_986, 4_200_000),
            ("tirion.phone.glb.gz", 477_443, 3_308_257),
        ]:
            asset = directory / name
            self.assertLessEqual(asset.stat().st_size, size)
            raw = gzip.decompress(asset.read_bytes())
            self.assertEqual(raw[:4], b'glTF')
            doc = json.loads(raw[20:20 + struct.unpack_from('<I', raw, 12)[0]])
            self.assertIn('EXT_meshopt_compression', doc['extensionsRequired'])
            primitive = doc['meshes'][0]['primitives'][0]
            self.assertLessEqual(doc['accessors'][primitive['indices']]['count'] // 3, triangles)
            self.assertEqual(set(primitive['attributes']), {'POSITION', 'NORMAL', '_UV', '_TINT', '_KIND'})


if __name__ == '__main__':
    unittest.main()
