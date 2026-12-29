"""Offline geometry checks for Moria's source-specific interior and the released mesh."""
import gzip
import json
import struct
import unittest
from pathlib import Path

import numpy as np

from kit import BASALT, GLOW, PAVING, City
from places.moria import (
    BRIDGE_SPAN, BRIDGE_WIDTH, CHASM_DEPTH, GREAT_HALL_SIZE, SECOND,
    SECOND_EAST, SECOND_HEIGHT, SECOND_WEST, SECOND_HALF_WIDTH, second,
)


class MoriaInterior(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        scene = City(3018)
        second(scene)
        cls.points = np.concatenate([part[0] for part in scene.parts])
        cls.kinds = np.concatenate([part[4][:, 0, 0] for part in scene.parts])

    def test_second_hall_is_loftier_and_far_longer_than_resting_hall(self):
        # Fellowship II.5, not a claim about exact dimensions in the book.
        self.assertGreater(SECOND_EAST - SECOND_WEST, GREAT_HALL_SIZE[0] * 1.3)
        self.assertGreater(SECOND_HEIGHT, GREAT_HALL_SIZE[2] * 1.25)
        self.assertGreaterEqual(self.points[:, :, 2].max(), SECOND_HEIGHT)
        self.assertLessEqual(self.points[:, :, 0].min(), SECOND_WEST)
        self.assertGreaterEqual(self.points[:, :, 1].max(), SECOND[1] + SECOND_HALF_WIDTH)

    def test_fissure_cuts_the_floor_across_the_entire_hall(self):
        floors = self.points[(self.kinds == PAVING) & (np.abs(self.points[:, :, 2]).max(1) < 0.01)]
        start, end = SECOND_EAST - 34, SECOND_EAST - 29
        self.assertGreater(len(floors), 10)
        self.assertFalse(np.any((floors[:, :, 0].min(1) < end - 0.01) & (floors[:, :, 0].max(1) > start + 0.01)))

    def test_bridge_is_a_single_narrow_curved_stone_span_without_rail(self):
        # Fifty feet between banks, no kerb or rail. Its width is interpretive.
        self.assertAlmostEqual(BRIDGE_SPAN, 50 * 0.3048, delta=0.25)
        self.assertLess(BRIDGE_WIDTH, 1.5)
        p = self.points
        x, y, z = p[:, :, 0], p[:, :, 1], p[:, :, 2]
        mask = ((self.kinds == BASALT) & (x.min(1) >= SECOND_EAST - .61)
                & (x.max(1) <= SECOND_EAST + BRIDGE_SPAN + .61)
                & (np.abs(y - SECOND[1]).max(1) <= BRIDGE_WIDTH / 2 + .001)
                & (z.min(1) >= -.01) & (z.max(1) <= 1.51))
        deck = p[mask]
        self.assertGreater(len(deck), 30)
        self.assertAlmostEqual(deck[:, :, 1].max() - deck[:, :, 1].min(), BRIDGE_WIDTH, places=5)
        self.assertAlmostEqual(deck[:, :, 0].max() - deck[:, :, 0].min(), BRIDGE_SPAN + 1.2, places=5)
        self.assertGreater(deck[:, :, 2].max(), 1.4)
        self.assertLessEqual(deck[:, :, 2].max(), 1.5)

    def test_abyss_fades_into_darkness_without_a_glowing_lava_floor(self):
        below = self.points[:, :, 2].min(1) < -10
        self.assertTrue(np.any(below))
        self.assertFalse(np.any(below & (self.kinds == GLOW)))
        self.assertLessEqual(self.points[:, :, 2].min(), CHASM_DEPTH)

    def test_released_compact_asset_stays_in_the_budget(self):
        modeldir = Path(__file__).resolve().parents[3] / 'public' / 'models'
        for name, triangle_limit, byte_limit in [('moria.glb.gz', 250_000, 1_500_000), ('moria.phone.glb.gz', 165_000, 990_000)]:
            packed = (modeldir / name).read_bytes()
            self.assertLessEqual(len(packed), byte_limit)
            raw = gzip.decompress(packed)
            self.assertEqual(raw[:4], b'glTF')
            doc = json.loads(raw[20:20 + struct.unpack_from('<I', raw, 12)[0]])
            mesh = doc['meshes'][0]['primitives'][0]
            self.assertLessEqual(doc['accessors'][mesh['indices']]['count'] // 3, triangle_limit)
            self.assertIn('EXT_meshopt_compression', doc['extensionsRequired'])


if __name__ == '__main__':
    unittest.main()
