"""Historical terrain, gate geometry and mobile payload regression checks for Isengard."""
import gzip
import json
import math
import struct
import unittest
from pathlib import Path

import numpy as np

from kit import BASALT, METAL, ROCK, City, Noise
from places.isengard import (
    FLOODED, GREEN, INDUSTRIAL, ISEN, INLET, LAKE_LEVEL, RING, SOUTH,
    TOWER_FLOOR, WORKS, lake_distance, orthanc, rim_radius, road_near,
    terrain, wall,
)


class IsengardLayout(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.noise = Noise(81)

    def test_same_foundation_and_exterior_mounts_in_all_periods(self):
        x = np.r_[-35:36:7] * 1.
        for state in (GREEN, INDUSTRIAL, FLOODED):
            np.testing.assert_allclose(terrain(x, np.zeros_like(x), self.noise, state), TOWER_FLOOR)
        east, north = np.array([-1450., 1400., -1700.]), np.array([1150., 1350., 270.])
        old = terrain(east, north, self.noise, GREEN)
        np.testing.assert_allclose(old, terrain(east, north, self.noise, INDUSTRIAL))
        np.testing.assert_allclose(old, terrain(east, north, self.noise, FLOODED))
        # Eastern Isen is outside the Ring, not a river cut through the fortress.
        self.assertGreater(ISEN[ISEN[:, 1] > -600, 0].min(), RING)

    def test_green_and_industry_have_the_ring_but_treegarth_does_not(self):
        a = np.linspace(SOUTH + .15, SOUTH + 2 * math.pi - .15, 150)
        radius = rim_radius(a)
        x, y = radius*np.cos(a), radius*np.sin(a)
        earlier = terrain(x, y, self.noise, GREEN)
        abandoned = terrain(x, y, self.noise, FLOODED)
        self.assertGreater(np.percentile(earlier - abandoned, 20), 35.)
        self.assertLess(np.percentile(abandoned, 90), 8.)
        # The outer rock-ring remains in the industrial state.
        self.assertGreater(float(np.percentile(terrain(x, y, self.noise, INDUSTRIAL), 20)), 36.)

    def test_tower_stays_dry_and_green_approach_crosses_its_lake(self):
        for state in (GREEN, FLOODED):
            self.assertGreater(float(terrain(0.,0.,self.noise,state)), LAKE_LEVEL+1.5)
            self.assertLess(float(terrain(-115.,90.,self.noise,state)), LAKE_LEVEL-3.0)
        y=np.arange(-250.,-47.,2.)
        self.assertGreater(float(terrain(np.zeros_like(y), y, self.noise, GREEN).min()), LAKE_LEVEL+.6)
        # The late lake has no speculative connecting causeway to the island.
        self.assertLess(float(terrain(0.,-150.,self.noise,FLOODED)), LAKE_LEVEL-2.)
        self.assertGreater(float(terrain(0.,-150.,self.noise,INDUSTRIAL)), LAKE_LEVEL+1.2)
        self.assertLess(INLET[-1,1], INLET[0,1])
        self.assertLess(float(lake_distance(*INLET[-1],GREEN,self.noise)), .86)

    def test_industrial_shafts_are_below_the_surrounding_ground(self):
        self.assertGreater(sum(kind=='open' for *_,kind in WORKS), 30)
        for x,y,r,kind in WORKS:
            if kind!='open':
                continue
            self.assertFalse(road_near(x,y,r+8))
            floor=terrain(x,y,self.noise,INDUSTRIAL)
            rim=np.array([terrain(x+r*1.25*math.cos(a),y+r*1.25*math.sin(a),
                           self.noise,INDUSTRIAL) for a in np.linspace(0,2*math.pi,8,endpoint=False)])
            self.assertGreater(float(np.median(rim)-floor), 12.)

    def test_gate_mesh_is_open_below_its_actual_vault(self):
        scene=City(81)
        scene.height=lambda x,y:terrain(x,y,self.noise,GREEN)
        wall(scene,GREEN)
        p,_,_,_,kinds=scene.arrays()
        triangles=p.reshape(-1,3,3)[np.isin(kinds.reshape(-1,3,4)[:,0,0],[BASALT,ROCK,METAL])]
        a,b,c=triangles.transpose(1,0,2)
        e1,e2=b-a,c-a
        direction=np.array([0.,1.,0.])
        cross=np.cross(direction,e2)
        det=np.einsum("ij,ij->i",e1,cross)
        safe=np.abs(det)>1e-9
        inv=np.divide(1.,det,where=safe,out=np.zeros_like(det))

        def hits(x,z):
            start=np.array([x,-RING-52,z])
            off=start-a
            u=np.einsum("ij,ij->i",off,cross)*inv
            q=np.cross(off,e1)
            v=(q@direction)*inv
            t=np.einsum("ij,ij->i",e2,q)*inv
            return np.count_nonzero(safe&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001)&(t>=0)&(t<=104))

        for x in (-4.,0.,4.):
            self.assertEqual(hits(x,3.0),0)
            self.assertEqual(hits(x,7.0),0)
        self.assertGreater(hits(0.,13.65),0)
        ys=np.arange(-RING-42,-RING+43,1.)
        self.assertLess(float(terrain(np.zeros_like(ys),ys,self.noise,GREEN).max()),2.)

    def test_orthanc_geometry_is_source_scaled(self):
        c=City(81)
        orthanc(c)
        p,_,_,_,k=c.arrays()
        triangles=p.reshape(-1,3,3)
        # Narrow roof between the horns is 500 feet above the ground to within
        # reasonable modelling precision. The horns rise still higher.
        centre=np.mean(triangles,axis=1)
        roof=triangles[(np.linalg.norm(centre[:,:2],axis=1)<7.) &
                       (centre[:,2]>TOWER_FLOOR+145.) &
                       (centre[:,2]<TOWER_FLOOR+155.)]
        self.assertGreater(len(roof),2)
        self.assertAlmostEqual(float(roof[:,:,2].max()-TOWER_FLOOR),152.4,delta=1.)
        self.assertGreater(float(p[:,2].max()-TOWER_FLOOR),167.)

    def test_all_historical_payloads_are_bounded_and_meshopt_encoded(self):
        folder=Path(__file__).resolve().parents[3] / "public" / "models"
        for slug in ("isengard","isengard-green","isengard-flooded"):
            values={}
            for side in ("desktop","phone"):
                name=slug+(".phone" if side=="phone" else "")+".glb.gz"
                packed=(folder/name).read_bytes()
                raw=gzip.decompress(packed)
                doc=json.loads(raw[20:20+struct.unpack_from("<I",raw,12)[0]])
                primitive=doc["meshes"][0]["primitives"][0]
                count=doc["accessors"][primitive["indices"]]["count"]//3
                self.assertEqual(raw[:4],b"glTF")
                self.assertIn("EXT_meshopt_compression",doc["extensionsRequired"])
                values[side]=(count,len(packed))
            self.assertLess(values["phone"][0],values["desktop"][0])
            self.assertLess(values["phone"][1],values["desktop"][1])
            self.assertLessEqual(values["desktop"][0],540000)
            self.assertLessEqual(values["desktop"][1],3400000)
            self.assertLessEqual(values["phone"][0],330000)
            self.assertLessEqual(values["phone"][1],2450000)


if __name__=="__main__":
    unittest.main()
