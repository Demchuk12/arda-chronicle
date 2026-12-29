"""Geometric invariants and independently loaded historical Dol Guldur payloads."""
import gzip
import json
import struct
import unittest
from pathlib import Path

import numpy as np

from kit import City, Noise, GRASS, SOIL, ROCK, ASHLAR
from places.dol_guldur import ACTIVE, RUINS, AMON_LANC, PITS, ROAD, WESTERN, EASTERN, terrain, mesh_height, trail, demolition


class DolGuldur(unittest.TestCase):
    def setUp(self):
        self.noise = Noise(1051)

    def test_crest_is_highest_and_broad_foothills_are_rooted(self):
        x, y = np.meshgrid(np.arange(-1600, 1601, 25), np.arange(-1600, 1601, 25))
        r = np.hypot(x, y)
        for state in (ACTIVE, RUINS, AMON_LANC):
            z = terrain(x, y, self.noise, state)
            self.assertTrue(np.isfinite(z).all())
            self.assertGreater(z[r < 145].max(), z[r > 500].max() + 30)
            self.assertGreater(z[(r > 400) & (r < 1000)].max(), 55)
            # Not a tabletop: variation continues outside the summit.
            self.assertGreater(z[(r > 450) & (r < 800)].std(), 9)
            self.assertLess(np.max(np.abs(np.diff(z, axis=0))), 58)
            self.assertLess(np.max(np.abs(np.diff(z, axis=1))), 58)

    def test_only_ruins_excavate_three_actual_pits(self):
        for px, py, radius, depth in PITS:
            active = terrain(px, py, self.noise, ACTIVE)
            after = terrain(px, py, self.noise, RUINS)
            before = terrain(px, py, self.noise, AMON_LANC)
            self.assertAlmostEqual(float(active - after), depth, delta=.15)
            self.assertAlmostEqual(float(before - active), 0., delta=.15)
            # Outside the excavation the entire landscape is unchanged.
            for angle in np.arange(0., 2*np.pi, np.pi/4):
                x = px+(radius+9)*np.cos(angle); y=py+(radius+9)*np.sin(angle)
                # Avoid a different nearby pit's influence.
                if all(np.hypot(x-u,y-v)>r+7 for u,v,r,_ in PITS):
                    self.assertAlmostEqual(float(terrain(x,y,self.noise,ACTIVE)-terrain(x,y,self.noise,RUINS)),0.,delta=.001)

    def test_ruined_masonry_is_low_and_never_floating(self):
        c = City(1051)
        axis = np.arange(-310., 311., 3.5)
        c.ground(axis, axis, lambda x,y:terrain(x,y,c.noise,RUINS), c.land())
        c.height = lambda x,y: mesh_height(c,x,y)
        initial=len(c.parts)
        demolition(c)
        for part in c.parts[initial:]:
            positions=part[0].reshape(-1,3)
            self.assertTrue(np.isfinite(positions).all())
            # No intact watchtower can survive as another mesh in ruins.
            self.assertLess(float(np.max(positions[:,2]-mesh_height(c,positions[:,0],positions[:,1]))), 18.)

    def test_trail_follows_actual_terrain_triangles(self):
        c=City(1051)
        axis=np.arange(-400.,401.,4.)
        c.ground(axis,axis,lambda x,y:terrain(x,y,c.noise,ACTIVE),c.land())
        original=len(c.parts)
        trail(c,ROAD[ROAD[:,1]>-380],7.,(.15,.135,.11))
        positions=np.concatenate([v[0].reshape(-1,3) for v in c.parts[original:]])
        self.assertTrue(np.isfinite(positions).all())
        np.testing.assert_allclose(positions[:,2]-mesh_height(c,positions[:,0],positions[:,1]),.22,atol=1e-7)

    def test_complete_distinct_mobile_and_desktop_assets(self):
        folder=Path(__file__).resolve().parents[3]/'public'/'models'
        hashes=set()
        for base in ('dol-guldur','dol-guldur-ruins','dol-guldur-amon-lanc'):
            measures=[]
            for ending in ('.glb.gz','.phone.glb.gz'):
                data=(folder/(base+ending)).read_bytes(); raw=gzip.decompress(data)
                size=struct.unpack_from('<I',raw,12)[0]
                doc=json.loads(raw[20:20+size])
                self.assertEqual(raw[:4],b'glTF')
                self.assertIn('EXT_meshopt_compression',doc['extensionsRequired'])
                primitive=doc['meshes'][0]['primitives'][0]
                indices=doc['accessors'][primitive['indices']]['count']//3
                measures.append((indices,len(data)))
                import hashlib
                hashes.add(hashlib.sha256(data).digest())
            self.assertLess(measures[1][0],measures[0][0])
            self.assertLess(measures[1][1],measures[0][1])
            self.assertLess(measures[0][0],700_000)
            self.assertLess(measures[1][0],400_000)
        self.assertEqual(len(hashes),6)


if __name__=='__main__':
    unittest.main()
