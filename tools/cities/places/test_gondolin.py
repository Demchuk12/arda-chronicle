"""Geometry regressions for the drained Tumladen basin, not a canonical survey."""
import unittest

import numpy as np

from kit import FALLS, ROCK, WATER
from places import gondolin as g


class GondolinHydrologyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # The exact terrain and water are retained; skip unchanged city buildings.
        cls.city = g.build(terrain_only=True)

    def height(self, x, y):
        return self.city.height(np.asarray(x) * g.WIDE, np.asarray(y) * g.WIDE) / g.WIDE

    def test_separated_rocky_pools_retain_water_in_the_meshed_terrain(self):
        centers = np.array([(x, y) for x, y, _, _ in g.SPRING_POOLS])
        self.assertTrue(np.isfinite(centers).all())
        self.assertTrue((self.height(*centers.T) < g.POOL_LEVEL - 0.8).all())
        self.assertLess(self.height(*g.MERE), g.POOL_LEVEL - 0.8)
        # The old lake is gone, but a shallow pool is still visible at each spring.
        self.assertTrue((self.height(*centers.T) > -4.0).all())

    def test_no_continuous_water_ring_separates_the_hill_from_the_plain(self):
        turns = np.linspace(0, 2 * np.pi, 144, endpoint=False)
        r = np.arange(80, 1051, 10)
        x = g.CRAG[0] + r[:, None] * np.cos(turns)
        y = g.CRAG[1] + r[:, None] * np.sin(turns)
        wet = ~g.inside(x, y, g.BROW) & (self.height(x, y) < g.POOL_LEVEL)
        dry = ~wet.any(axis=0)
        self.assertGreaterEqual(np.count_nonzero(dry), 0.70 * len(turns))
        self.assertGreater(np.count_nonzero(~dry), 8)
        # Require at least a broad open sector, not merely single dry pixels.
        self.assertTrue(any(np.roll(dry, i)[:18].all() for i in range(len(dry))))

    def test_grounded_road_remains_dry_and_reaches_original_west_stair(self):
        p = g.APPROACH
        height = self.height(*p[:, :2].T)
        self.assertGreater(height.min(), 2)
        self.assertLess(np.max(np.abs(height - p[:, 2])), 0.8)
        self.assertLess(np.max(np.abs(np.diff(height)) /
                               np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1)), 0.12)
        tangent = np.gradient(p[:, :2], axis=0)
        normal = np.column_stack([-tangent[:, 1], tangent[:, 0]])
        normal /= np.linalg.norm(normal, axis=1, keepdims=True)
        for side in (-1, 1):
            edge = p[:, :2] + side * 7.5 * normal
            self.assertTrue((self.height(*edge.T) > g.POOL_LEVEL + 1).all())
        self.assertLess(np.linalg.norm(p[-1, :2] - g.LANDINGS[0][:2]), 10)
        self.assertAlmostEqual(height[-1], g.LANDINGS[0][2], delta=0.8)

    def test_foam_is_confined_to_short_lips_not_the_entire_spring(self):
        before = len(self.city.parts)
        try:
            with self.city.grown(0, 0, 0, g.WIDE):
                g.springs(self.city)
            parts = self.city.parts[before:]
            points = np.concatenate([p[0].reshape(-1, 3) for p in parts])
            kinds = np.concatenate([p[-1].reshape(-1, 4)[:, 0] for p in parts])
            self.assertTrue(np.isfinite(points).all())
            water = np.count_nonzero(kinds == WATER)
            foam = np.count_nonzero(kinds == FALLS)
            self.assertGreater(water, 1000)
            self.assertGreater(np.count_nonzero(kinds == ROCK), 1000)
            self.assertGreater(foam, 0)
            self.assertLess(foam, water * 0.22)
        finally:
            del self.city.parts[before:]

    def test_springs_descend_to_wet_margins_over_the_actual_rock(self):
        with self.city.grown(0, 0, 0, g.WIDE):
            for i in range(len(g.SPRING_LINES)):
                p, widths = g.spring_surface(self.city, i)
                bed = self.city.height(*p[:, :2].T)
                self.assertTrue(np.isfinite(p).all())
                self.assertTrue((widths > 0).all())
                self.assertLessEqual(np.diff(p[:, 2]).max(), 1e-7)
                self.assertLessEqual(bed[-1], g.POOL_LEVEL + 0.16)
                self.assertLess(abs(p[-1, 2] - bed[-1]), 0.2)
                # Narrow falling sheets may bridge short clifftop dips, but
                # should remain close to their bed on average.
                self.assertLess(np.mean(p[:, 2] - bed), 0.8)
                self.assertLess(np.max(p[:, 2] - bed), 4.2)


if __name__ == "__main__":
    unittest.main()
