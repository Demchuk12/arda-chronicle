"""Run with PYTHONPATH=tools/cities python -m unittest discover -s tools/cities/tests -p 'test_dale.py'."""

import unittest
from unittest.mock import patch

import numpy as np

from kit import City, SOIL, TILES
from places import dale


class TerrainDone(Exception):
    pass


class DaleTest(unittest.TestCase):
    def test_shared_land_and_wet_channels(self):
        """Topography doesn't change with the city, only cultivation and buildings."""
        beds = []
        soil_faces = []

        def sample(city, *args, **kwargs):
            real_ground(city, *args, **kwargs)
            beds.append(city.bed[2])
            soil_faces.append(sum(np.count_nonzero(p[-1][..., 0] == SOIL) for p in city.parts))
            river_depth = city.sounding(*dale.RIVER.T, dale.WATER_)
            # The first two path stations are inside the mountain portal.
            self.assertTrue(np.all(river_depth[2:] > 0))
            self.assertTrue(np.all(city.sounding(*dale.CANAL.T, dale.WATER_ + 0.05) > 0))
            raise TerrainDone()

        real_ground = City.ground
        with patch.object(City, "ground", sample):
            for ruined in (False, True):
                with self.assertRaises(TerrainDone):
                    dale.build(ruined)
        np.testing.assert_array_equal(beds[0], beds[1])
        self.assertGreater(soil_faces[0], 0)  # cultivated parcels
        self.assertEqual(soil_faces[1], 0)  # barren desolation must not use crop shader

    def test_merchant_footprint_and_random_state(self):
        """The ruined house has no roof; it consumes exactly the same layout RNG."""
        alive, ruined = City(2541), City(2541)
        for city, state in ((alive, False), (ruined, True)):
            dale.merchant(city, 10, 22, 0.1, 14, 8, ruined=state)
            self.assertTrue(city.parts)
        self.assertEqual(alive.rng.bit_generator.state, ruined.rng.bit_generator.state)
        self.assertTrue(any(np.any(p[-1][..., 0] == TILES) for p in alive.parts))
        self.assertFalse(any(np.any(p[-1][..., 0] == TILES) for p in ruined.parts))
        self.assertTrue(all(np.isfinite(p[0]).all() for p in ruined.parts))


if __name__ == "__main__":
    unittest.main()
