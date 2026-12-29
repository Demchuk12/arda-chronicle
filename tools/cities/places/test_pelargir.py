"""Pelargir confluence, port dimensions and generated model regression."""
import gzip
import json
import struct
import unittest
from pathlib import Path

import numpy as np

from kit import City, Noise, gap
from places.pelargir import (
    BRIDGE_A, BRIDGE_B, CANAL_HALVES, CANALS, OUTER_DECK, OUTER_QUAYS, SIRITH, SIRITH_WIDTH,
    mesh_height, sailing_ship, terrain, water,
)


class PelargirLayout(unittest.TestCase):
    def setUp(self):
        self.noise = Noise(2350)

    def test_sirith_channel_is_continuously_wet_in_scalar_and_grid(self):
        route = SIRITH[::3]
        z = terrain(route[:, 0], route[:, 1], self.noise)
        self.assertLess(float(z.max()), -6.5)
        np.testing.assert_allclose(z, [terrain(x, y, self.noise) for x, y in route])
        self.assertGreater(SIRITH_WIDTH, 2 * 25)
        self.assertLess(float(terrain(-500, 400, self.noise)), -4)
        self.assertGreater(float(terrain(-1450, 400, self.noise)), 4)

    def test_crossing_endpoints_are_on_dry_banks(self):
        for x, y in (BRIDGE_A, BRIDGE_B):
            self.assertGreater(float(terrain(x, y, self.noise)), 3.5)
            self.assertGreater(float(gap(x, y, SIRITH)[0]), SIRITH_WIDTH/2 + 5)
        cx, cy = (np.array(BRIDGE_A) + BRIDGE_B) / 2
        self.assertLess(float(terrain(cx, cy, self.noise)), -3)

    def test_docks_have_different_width_and_unobstructed_centerline(self):
        self.assertEqual(len(set(CANAL_HALVES[:3])), 3)
        self.assertGreater(CANAL_HALVES[1], CANAL_HALVES[0])
        self.assertGreater(CANAL_HALVES[0], CANAL_HALVES[2])
        for line in CANALS[:3]:
            point = line[len(line)//2]
            self.assertLess(float(water(*point)), -10)
            self.assertLess(float(terrain(*point, self.noise)), -6)

    def test_working_quay_decks_clear_natural_bank(self):
        for x,y,length in OUTER_QUAYS:
            xx,yy=np.meshgrid(np.linspace(x-22,x+12,16),np.linspace(y-length/2,y+length/2,30))
            self.assertLess(float(terrain(xx,yy,self.noise).max()),OUTER_DECK-.1)

    def test_road_samples_real_mesh_triangles(self):
        c = City(7)
        c.bed = (np.array([0., 4.]), np.array([0., 4.]), np.array([[0., 2.],[7.,1.]]))
        np.testing.assert_allclose(mesh_height(c, [3.,1.,2.], [1.,3.,2.]), [1.25,3.75,.5])

    def test_ship_uses_human_scale_rig_and_finite_mesh(self):
        c = City(5)
        sailing_ship(c, 0, 0, 0, 40, (.35,.19,.1), (.67,.65,.6), furled=False, large=True)
        points, normals, *_ = c.arrays()
        self.assertTrue(np.isfinite(points).all())
        self.assertTrue(np.isfinite(normals).all())
        np.testing.assert_allclose([points[:,0].min(), points[:,0].max()], [-20.,20.], atol=.1)
        self.assertLess(points[:,2].max(), 25.)
        self.assertGreater(points[:,2].max(), 20.)

    def test_mobile_payload_reduces_actual_geometry_and_bytes(self):
        folder = Path(__file__).resolve().parents[3] / "public" / "models"
        stats = []
        for suffix in (".glb.gz", ".phone.glb.gz"):
            data = (folder / ("pelargir"+suffix)).read_bytes()
            raw = gzip.decompress(data)
            doc = json.loads(raw[20:20+struct.unpack_from("<I",raw,12)[0]])
            self.assertEqual(raw[:4], b"glTF")
            self.assertIn("EXT_meshopt_compression", doc["extensionsRequired"])
            prim = doc["meshes"][0]["primitives"][0]
            stats.append((doc["accessors"][prim["indices"]]["count"]//3, len(data)))
        self.assertLess(stats[0][0], 400_000)
        self.assertLess(stats[1][0], stats[0][0])
        self.assertLess(stats[1][1], stats[0][1])
        self.assertLess(stats[1][1], 1_600_000)


if __name__ == "__main__":
    unittest.main()
