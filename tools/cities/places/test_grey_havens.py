"""Geographic continuity and infrastructure scale for the Grey Havens reconstruction."""
import unittest

import numpy as np

from kit import City, Noise, polar
from places.grey_havens import (
    LHUN, NORTH, SOUTH, QUAY, PIERS, PIER_LENGTH, PIER_WIDTH, S,
    terrain_height, sailing_ship, pier,
)


class GreyHavensLayout(unittest.TestCase):
    def setUp(self):
        self.noise = Noise(511)

    def height(self, x, y):
        return terrain_height(self.noise, x, y)

    def test_tidal_lhun_is_connected_to_the_gulf_without_land_sill(self):
        y = np.linspace(100, 1900, 361)
        x = np.interp(y, LHUN[:, 1], LHUN[:, 0])
        for shift in (-12, 0, 12):
            self.assertLess(float(self.height(x + shift, y).max()), -4)
        x = np.linspace(-1880, 10, 380)
        self.assertLess(float(self.height(x, np.zeros_like(x)).max()), -6)
        self.assertLess(float(self.height(np.linspace(-420, -350, 20), 140).max()), -3)

    def test_both_quay_copings_remain_dry_and_piers_enter_deep_water(self):
        for centre, sign in ((SOUTH, -1), (NORTH, 1)):
            x = np.linspace(centre[0]-205, centre[0]+205, 81)
            self.assertGreater(float(self.height(x, sign*252).min()), 5)
            self.assertLess(float(self.height(x, sign*226).max()), -3)
        for (x, y, a), length in zip(PIERS, PIER_LENGTH):
            x, y = x * S, y * S
            self.assertGreater(self.height(*polar(-9, a, x, y)), 5)
            self.assertLess(self.height(*polar(length*.55, a, x, y)), -4)

    def test_fleet_and_departure_pier_use_human_scale(self):
        c = City(511)
        h = sailing_ship(c, 0, 0, 0, 39, white=True, furled=True, grand=True)
        p, n, uv, _, kinds = c.arrays()
        self.assertTrue(np.isfinite(p).all() and np.isfinite(n).all() and np.isfinite(uv).all())
        self.assertGreater(h, 2)
        self.assertLess(h, 3)
        self.assertLess(p[:,2].max(), 34)
        self.assertGreater(p[:,0].max()-p[:,0].min(), 39)
        c = City(511)
        pier(c, 0, 0, 0, PIER_LENGTH[0], PIER_WIDTH[0])
        p, *_ = c.arrays()
        self.assertLessEqual(p[:,2].min(), -15)
        self.assertGreaterEqual(p[:,0].max(), PIER_LENGTH[0])
        self.assertGreaterEqual(p[:,1].max()-p[:,1].min(), 8)


if __name__ == '__main__':
    unittest.main()
