"""Geometry contracts for the source-aware Caras Galadhon reconstruction."""
import gzip
import json
import math
from pathlib import Path
import struct
import unittest

import numpy as np

from kit import City, gap, polar
from places import lorien


class LorienTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.height = staticmethod(lorien.terrain(City(1980).noise))

    def test_moat_is_continuous_and_hill_dominates(self):
        a = np.linspace(0, math.tau, 96, endpoint=False)
        x, y = (lorien.rim(a)+21)*np.cos(a), (lorien.rim(a)+21)*np.sin(a)
        self.assertTrue(np.all(self.height(x, y) < -9))
        self.assertAlmostEqual(float(self.height(0, 0)), 39.2)
        self.assertGreater(np.ptp(lorien.rim(a)), 20)
        self.assertGreater(float(np.std(self.height(np.linspace(-650,-330,40), np.full(40,380)))), 1)

    def test_silverlode_and_anduin_have_a_shared_recessed_confluence(self):
        for channel in (lorien.SILVER, lorien.ANDUIN):
            self.assertTrue(np.all(self.height(*channel.T) < lorien.RIVER_LEVEL - 3))
        self.assertLess(gap(*lorien.SILVER[-1], lorien.ANDUIN)[0], 1)
        self.assertGreater(gap(0, 0, lorien.ANDUIN)[0], 650)

    def test_greatest_tree_scale_and_canopy_routes_are_plausible(self):
        self.assertEqual(lorien.GREATEST_HEIGHT, 61)
        for i, j in lorien.CANOPY_EDGES:
            a, b = lorien.CANOPY_SITES[i], lorien.CANOPY_SITES[j]
            length = math.dist(a,b)
            self.assertGreater(length, 45)
            self.assertLess(length, 90)
            self.assertLess(abs(float(self.height(*a))-float(self.height(*b))), 10)
            self.assertLess(math.hypot(*a), 90)

    def test_historic_camera_anchors_preserved(self):
        self.assertAlmostEqual(float(self.height(65,-156)), 3, delta=.2)
        self.assertEqual(lorien.CERIN, (3000,0))
        self.assertEqual(lorien.GREATEST, (-31,36))

    def test_generated_glbs_are_bounded_and_phone_lighter(self):
        counts=[]
        root=Path(__file__).resolve().parents[3]
        for suffix in ('.glb.gz','.phone.glb.gz'):
            path=root/'public/models'/('lorien'+suffix)
            data=gzip.decompress(path.read_bytes())
            self.assertEqual(struct.unpack_from('<III',data), (0x46546C67,2,len(data)))
            n,kind=struct.unpack_from('<II',data,12)
            self.assertEqual(kind,0x4E4F534A)
            doc=json.loads(data[20:20+n])
            self.assertIn('EXT_meshopt_compression',doc['extensionsRequired'])
            tris=sum(doc['accessors'][p['indices']]['count']//3
                     for m in doc['meshes'] for p in m['primitives'])
            self.assertGreater(tris,100000)
            counts.append((tris,path.stat().st_size))
        self.assertLess(counts[0][0],750000)
        self.assertLess(counts[1][0],counts[0][0])
        self.assertLess(counts[1][1],counts[0][1])
        self.assertLess(counts[1][1],3_800_000)


if __name__=='__main__':
    unittest.main()
