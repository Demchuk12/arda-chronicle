"""Offline checks of the Rivendell watercourse and shipped model budget."""
import gzip
import json
import struct
import unittest
from pathlib import Path

import numpy as np

from places.rivendell import (
    RIVER, Noise, channel_width, garden_banks, main_level, mesh_height, mileage,
    terrain_grid, valley_plan,
)


class RivendellWater(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.waters, height, _ = valley_plan(Noise(1697))
        xs, ys = terrain_grid()
        xx, yy = np.meshgrid(xs, ys)
        cls.bed = xs, ys, height(xx, yy)

    def test_exact_ground_triangle_contact(self):
        # The diagonal of City.surface is from p0 to p2, not a bilinear
        # quad. This non-coplanar example catches the old interpolation.
        bed = np.array([0, 1]), np.array([0, 1]), np.array([[0, 2], [5, 9]])
        np.testing.assert_allclose(mesh_height(bed, [0.75, 0.25, 0.5], [0.25, 0.75, 0.5]),
                                   [3.25, 4.75, 4.5])

    def test_main_channel_has_variable_width_and_descending_grade(self):
        _, share = mileage(RIVER)
        level = main_level(share)
        self.assertTrue(np.all(np.diff(level) < 0))
        widths = channel_width(share)
        self.assertGreater(float(np.ptp(widths)), 6.0)
        self.assertGreaterEqual(float(widths.min()), 11.5)
        self.assertLessEqual(float(widths.max()), 25.5)

    def test_all_eight_reaches_have_continuous_height_at_their_joins(self):
        brook = [w for w in self.waters if w.role == "brook"]
        feeders = [w for w in self.waters if w.role == "feeder"]
        mouths = [w for w in self.waters if w.role == "mouth"]
        sides = [w for w in self.waters if w.role == "side"]
        self.assertEqual((len(brook), len(feeders), len(mouths), len(sides)), (2, 2, 2, 2))
        _, share = mileage(RIVER)
        levels = main_level(share)
        for w in self.waters:
            self.assertTrue(np.all(np.isfinite(w.level)))
            self.assertTrue(np.all(np.diff(w.level) <= 1e-7))
            self.assertGreater(float(w.level[0] - w.level[-1]), 0.5)
        for b, f, m in zip(brook, feeders, mouths):
            np.testing.assert_allclose(f.line[-1], b.line[0])
            np.testing.assert_allclose(b.line[-1], m.line[0])
            self.assertAlmostEqual(f.level[-1], b.level[0])
            self.assertAlmostEqual(b.level[-1], m.level[0])
        for w in [*mouths, *sides]:
            k = np.argmin(np.linalg.norm(RIVER - w.line[-1], axis=1))
            np.testing.assert_allclose(w.line[-1], RIVER[k])
            self.assertAlmostEqual(w.level[-1], levels[k])

    def test_water_centres_and_midpoints_are_neither_buried_nor_perched(self):
        _, t = mileage(RIVER)
        channels = [("main", RIVER, main_level(t))]
        channels += [(w.role, w.line, w.level) for w in self.waters]
        for name, line, level in channels:
            points = np.vstack([line, (line[:-1] + line[1:]) / 2])
            heights = np.r_[level, (level[:-1] + level[1:]) / 2]
            with self.subTest(channel=name):
                clearance = heights - mesh_height(self.bed, *points.T)
                self.assertGreater(float(clearance.min()), 0.05)
                # Equally important: a water sheet must not hover far above
                # the ravine. A previous side route ran along a lower river,
                # leaving tens of metres of air beneath its blue ribbon.
                limit = 2.7 if name == "main" else 4.1 if name == "brook" else 6.0
                self.assertLessEqual(float(clearance.max()), limit)

    def test_narrow_garden_water_has_supported_lateral_banks(self):
        for w in self.waters:
            if w.role != "brook":
                continue
            left, right = tuple(garden_banks(self.bed, w))
            for bank in (left, right):
                # The low shoulder meets the water edge and rises above the
                # same surface on both sides, even where the coarse mesh alone
                # cannot resolve the narrow brook.
                self.assertGreaterEqual(float((bank[1, :, 2]-w.level).min()), .21)
                self.assertLessEqual(float((bank[1, :, 2]-w.level).max()), 7.0)
                np.testing.assert_allclose(
                    bank[-1, :, 2] - mesh_height(self.bed, *bank[-1, :, :2].T),
                    0.035, atol=1e-8,
                )
            self.assertTrue(np.all(np.linalg.norm(left[0, :, :2] - right[0, :, :2], axis=1) > 1.0))

    def test_main_water_banks_rise_beyond_the_channel(self):
        # Bank edge may remain low at a tributary's joining notch, but it
        # must not be a deep rectangular dry trench across the whole river.
        _, t = mileage(RIVER)
        direction = np.gradient(RIVER, axis=0)
        direction /= np.linalg.norm(direction, axis=1, keepdims=True)
        side = np.stack([direction[:, 1], -direction[:, 0]], 1)
        for sign in (-1, 1):
            points = RIVER + side * (sign*(channel_width(t)/2 + 6))[:, None]
            rise = mesh_height(self.bed, *points.T) - main_level(t)
            self.assertGreater(float(np.mean(rise > 0)), 0.96)
            self.assertGreater(float(np.median(rise)), 1.1)

    def test_model_size_and_triangle_limits(self):
        modeldir = Path(__file__).resolve().parents[3] / "public" / "models"
        for name, triangles, bytes_ in (
            ("rivendell.glb.gz", 388_116, 3_062_287),
            ("rivendell.phone.glb.gz", 230_546, 1_877_376),
        ):
            packed = (modeldir / name).read_bytes()
            raw = gzip.decompress(packed)
            self.assertEqual(raw[:4], b"glTF")
            doc = json.loads(raw[20:20 + struct.unpack_from("<I", raw, 12)[0]])
            mesh = doc["meshes"][0]["primitives"][0]
            # Real lateral banks add less than 1–2% geometry; forbid
            # unbounded growth while retaining the protected water edges.
            self.assertLessEqual(doc["accessors"][mesh["indices"]]["count"] // 3, int(triangles * 1.02))
            self.assertLessEqual(len(packed), int(bytes_ * 1.02))
            self.assertIn("EXT_meshopt_compression", doc["extensionsRequired"])


if __name__ == "__main__":
    unittest.main()
