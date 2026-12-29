"""The original late Third Age Umbar reconstruction: geometry and payload checks."""
import gzip
import json
import struct
import unittest
from pathlib import Path

import numpy as np

from kit import City, Noise, TIMBER, gap, polar
from places.umbar import MOLE, NORTH_SHORE, PIERS, QUAY_LEVEL, RAMP_LENGTH, inland, moorings, pier, pier_level, plank, terrain


def overlap(a, b):
    """The separating-axis test on conservative rectangular ship envelopes."""
    for box in (a, b):
        for d in np.roll(box, -1, axis=0) - box:
            n = np.array((-d[1], d[0]))
            x, y = a @ n, b @ n
            if x.max() <= y.min() or y.max() <= x.min():
                return False
    return True


class UmbarLayout(unittest.TestCase):
    def setUp(self):
        self.city = City(2281)
        self.noise = Noise(2281)

    def test_firth_has_a_deep_continuous_entrance(self):
        # The north/west passage is part of the same water body, not an isolated
        # pool trapped between the modeled land masses.
        x = np.arange(-1350., 450., 40.)
        self.assertLess(float(terrain(x, np.full_like(x, 530), self.noise).max()), -7.)
        # The inner basin can be reached between the lighthouse and the headland.
        y = np.linspace(100., 380., 26)
        self.assertLess(float(terrain(np.full_like(y, 120.), y, self.noise).max()), -8.)
        self.assertGreater(float(gap(115., 220., MOLE)[0]), 75.)
        # The banks are distinguishable from sea, with the memorial on a real hill.
        self.assertGreater(float(terrain(100., 1250., self.noise)), 12.)
        self.assertGreater(float(terrain(304., 262., self.noise)), float(terrain(272., 206., self.noise)) + 10.)
        self.assertGreater(float(terrain(-100., -260., self.noise)), QUAY_LEVEL)
        self.assertTrue(np.isfinite(NORTH_SHORE).all())

    def test_berthed_hulls_do_not_hit_other_hulls_quays_or_piers(self):
        ships = []
        for q, a, l, side, (p, length, width, deck) in moorings():
            hull = self.city.corners(*q, a, l * 1.06, l * .29)
            self.assertLess(float(inland(*hull.T).max()), -14.)
            self.assertLess(float(terrain(*hull.T, self.noise).max()), -8.)
            for other in ships:
                self.assertFalse(overlap(hull, other))
            ships.append(hull)
            for k, run, wide, _ in PIERS:
                foot, heading = pier(k)
                dock = self.city.corners(*polar(run/2, heading, *foot), heading, run, wide)
                self.assertFalse(overlap(hull, dock))
            # Ship deck and pier deck differ by less than a metre; the gap is
            # bridged by a gangplank in the actual generator.
            deck_height = .4 + l * .05
            self.assertLess(abs(deck - deck_height), 1.0)
            self.assertGreater(length * .61, RAMP_LENGTH)
        self.assertEqual(len(ships), 10)

    def test_ramps_are_continuous_with_actual_plank_geometry(self):
        for k, l, w, deck in PIERS:
            points = np.linspace(0, l, 60)
            z = pier_level(points, deck)
            self.assertAlmostEqual(z[0], QUAY_LEVEL)
            self.assertAlmostEqual(z[-1], deck)
            self.assertLessEqual(float(np.max(np.abs(np.diff(z)/np.diff(points)))), .145)
        plank(self.city, (0., 0.), (24., 0.), 10., QUAY_LEVEL, 3., (.3,.25,.17))
        p, _, _, _, k = self.city.arrays()
        self.assertTrue(np.isfinite(p).all())
        np.testing.assert_allclose(p[p[:, 0] == 0, 2].max(), QUAY_LEVEL)
        np.testing.assert_allclose(p[p[:, 0] == 24, 2].max(), 3.)
        self.assertTrue((k[:, 0] == TIMBER).all())

    def test_payload_has_mobile_detail_budget_and_meshopt(self):
        folder = Path(__file__).resolve().parents[3] / 'public' / 'models'
        measured = []
        for name in ('umbar.glb.gz', 'umbar.phone.glb.gz'):
            data = (folder / name).read_bytes()
            raw = gzip.decompress(data)
            doc = json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
            self.assertEqual(raw[:4], b'glTF')
            self.assertIn('EXT_meshopt_compression',doc['extensionsRequired'])
            primitive = doc['meshes'][0]['primitives'][0]
            count = doc['accessors'][primitive['indices']]['count'] // 3
            measured.append((count,len(data)))
        self.assertLess(measured[1][0], measured[0][0])
        self.assertLess(measured[1][1], measured[0][1])
        self.assertLess(measured[0][0], 450_000)
        self.assertLess(measured[1][0], 330_000)
        self.assertLess(measured[0][1], 2_100_000)
        self.assertLess(measured[1][1], 1_650_000)


if __name__ == '__main__':
    unittest.main()
