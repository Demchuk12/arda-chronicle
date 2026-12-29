"""Historical and geometric checks for the Long Lake reconstructions."""
import unittest

import numpy as np

from kit import TIMBER, WATER
from places.esgaroth import DECK, NEW_Y, build


class EsgarothTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.models = {}
        for state in ("intact", "ruins", "rebuilt"):
            city = build(state)
            points = np.concatenate([p[0].reshape(-1, 3) for p in city.parts])
            kinds = np.concatenate([p[-1].reshape(-1, 4)[:, 0] for p in city.parts])
            cls.models[state] = (city, points, kinds)

    def test_finite_and_bounded(self):
        for _, points, kinds in self.models.values():
            self.assertTrue(np.isfinite(points).all())
            self.assertGreater(len(points), 200000)
            self.assertLess(len(points), 1000000)
            self.assertGreater(np.count_nonzero(kinds == WATER), 500)

    def timber(self, state):
        _, points, kinds = self.models[state]
        return points[kinds == TIMBER]

    def test_old_town_has_buildings_and_piles_in_deep_water(self):
        p = self.timber("intact")
        near = p[(abs(p[:, 0]) < 160) & (abs(p[:, 1]) < 165)]
        self.assertGreater(np.count_nonzero(near[:, 2] > DECK + 6), 1200)
        self.assertGreater(np.count_nonzero(near[:, 2] < -6), 100)
        self.assertLess(self.models["intact"][0].at(0, 0), -5)

    def test_old_site_is_ruined_in_both_later_states(self):
        for state in ("ruins", "rebuilt"):
            p = self.timber(state)
            near = p[(abs(p[:, 0]) < 160) & (abs(p[:, 1]) < 165)]
            self.assertGreater(np.count_nonzero(near[:, 2] < -4), 1000)
            self.assertLess(near[:, 2].max(), 6)
            # The gap in the cut bridge has no rail or decking above water.
            centers = p.reshape(-1, 3, 3).mean(axis=1)
            gap = (centers[:, 0] > -208) & (centers[:, 0] < -155) & (abs(centers[:, 1] + 6) < 3) & (abs(centers[:, 2] - DECK) < .13)
            self.assertLess(np.count_nonzero(gap), 5)

    def test_rebuilt_farther_north_and_only_in_last_state(self):
        for state in ("intact", "ruins", "rebuilt"):
            p = self.timber(state)
            built = (abs(p[:, 0]) < 150) & (abs(p[:, 1] - NEW_Y) < 132) & (p[:, 2] > DECK + 2)
            if state == "rebuilt":
                self.assertGreater(np.count_nonzero(built), 2000)
            else:
                self.assertEqual(np.count_nonzero(built), 0)
        self.assertLess(self.models["rebuilt"][0].at(-89, NEW_Y + 85), -5)

    def test_open_waterway_in_rebuilt_city(self):
        p = self.timber("rebuilt")
        center = p.reshape(-1, 3, 3).mean(axis=1)
        clear = (center[:, 0] > -130) & (center[:, 0] < 95) & (abs(center[:, 1] - NEW_Y) < 9) & (abs(center[:, 2] - DECK) < .13)
        self.assertEqual(np.count_nonzero(clear), 0)


if __name__ == "__main__":
    unittest.main()
