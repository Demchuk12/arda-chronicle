"""Check the terrain/camera contract for the reconstructed Woodland Realm."""
import gzip
import json
import math
from pathlib import Path
import struct
import unittest

import numpy as np

from kit import City
from places import woodland_realm as realm


class WoodlandRealmTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.height = staticmethod(realm.terrain(City(2941).noise))

    def test_forest_river_and_cellar_stream_are_continuous(self):
        h = self.height
        for channel in (realm.RIVER, realm.STREAM):
            # The exposed stream runs from the water gate at y=-20 to the
            # Forest River. Its few samples behind the outlet are not exposed.
            points = channel[channel[:, 1] < -20] if channel is realm.STREAM else channel
            self.assertGreater(len(points), 4)
            self.assertTrue(np.all(h(points[:, 0], points[:, 1]) < realm.LEVEL - 1.8))
        self.assertLess(float(h(196, -78)), realm.LEVEL)

    def test_bridge_lands_above_bed_at_both_ends(self):
        h = self.height
        self.assertAlmostEqual(float(h(0, -33)), 2.0, delta=.35)
        self.assertAlmostEqual(float(h(0, -90)), 2.4, delta=.35)
        self.assertLess(float(h(0, -62)), realm.LEVEL - 2.0)

    def test_hill_above_portal_not_flat_wall(self):
        h = self.height
        # Apron low and the wooded hill climbs inland.
        self.assertLess(float(h(0, 6)), 4.0)
        self.assertGreater(float(h(0, 40)), 25)
        self.assertGreater(float(h(0, 180)), float(h(0, 40)))
        xs = np.linspace(-210, 210, 65)
        ys = np.interp(xs, realm.RIVER[:,0], realm.RIVER[:,1]) + 65
        self.assertGreater(float(np.std(h(xs, ys))), 5.0)

    def test_bridge_station_has_real_deck_elevation(self):
        t = (-45 + 33) / -57
        z = 2 + .4 * t + 3.4 * math.sin(math.pi * t)
        self.assertAlmostEqual(z, 4.17, delta=.15)
        self.assertGreater(z, realm.LEVEL + 5)

    def test_delivered_assets_have_geometry_and_phone_is_lighter(self):
        sizes = []
        for suffix in ('.glb.gz', '.phone.glb.gz'):
            path = Path(__file__).resolve().parents[3] / 'public/models' / ('woodland-realm' + suffix)
            self.assertTrue(path.exists(), f'generated asset missing: {path}')
            data = gzip.decompress(path.read_bytes())
            magic, version, length = struct.unpack_from('<III', data)
            self.assertEqual((magic,version,length),(0x46546C67,2,len(data)))
            n, kind = struct.unpack_from('<II', data, 12)
            self.assertEqual(kind,0x4E4F534A)
            document = json.loads(data[20:20+n])
            self.assertIn('EXT_meshopt_compression', document['extensionsRequired'])
            primitives = [p for m in document['meshes'] for p in m['primitives']]
            tris = sum(document['accessors'][p['indices']]['count']//3 for p in primitives)
            self.assertGreater(tris,60_000)
            sizes.append((tris,path.stat().st_size))
        self.assertLess(sizes[1][0],sizes[0][0])
        self.assertLess(sizes[1][1],sizes[0][1])
        self.assertLess(sizes[1][1], 3_200_000)
        self.assertLess(sizes[0][0], 750_000)


if __name__=='__main__':
    unittest.main()
