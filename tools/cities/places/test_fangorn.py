"""Regression checks for the interpretive Fangorn reconstruction."""
import unittest
import numpy as np

from kit import WATER, FALLS, TIMBER
from places.fangorn import (
    BASIN, EYE, ENTWASH, TRIBUTARY, build, ground_height, tributary_levels, water_levels,
)


class FangornTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.city = build()
        cls.points = np.concatenate([p[0].reshape(-1,3) for p in cls.city.parts])
        cls.kinds = np.concatenate([p[-1].reshape(-1,4)[:,0] for p in cls.city.parts])

    def test_scale_and_finite_geometry(self):
        self.assertTrue(np.isfinite(self.points).all())
        self.assertGreater(len(self.points),100000)
        self.assertLess(len(self.points),2100000)
        self.assertGreater(np.ptp(self.points[:,0]),1000)
        self.assertGreater(np.ptp(self.points[:,1]),1100)

    def test_basin_and_join_are_real(self):
        self.assertLess(ground_height(self.city,*BASIN),3.1)
        self.assertTrue(np.any(np.linalg.norm(ENTWASH-TRIBUTARY[-1],axis=1)<3.4))
        self.assertAlmostEqual(tributary_levels(TRIBUTARY[-1,1]),water_levels(TRIBUTARY[-1,1]))
        for line,levels in ((ENTWASH,water_levels),(TRIBUTARY,tributary_levels)):
            bed=ground_height(self.city,*line.T)
            self.assertGreater(np.mean(bed<levels(line[:,1])),.95)

    def test_open_grassy_floor_and_rising_side_walls(self):
        self.assertAlmostEqual(ground_height(self.city,*EYE),4.2,places=2)
        self.assertLess(abs(ground_height(self.city,0,16)-4.2),.25)
        self.assertGreater(ground_height(self.city,26,47)-4.2,13)
        self.assertGreater(ground_height(self.city,-27,49)-4.2,13)

    def test_cave_roof_and_back_are_opaque(self):
        # Terrain stays over the cavity, while the back wall actually faces
        # the open passage. It must not reveal sky through a back-face culled cap.
        self.assertGreater(ground_height(self.city,0,75),24)
        all_p=np.concatenate([p[0] for p in self.city.parts])
        all_n=np.concatenate([p[1] for p in self.city.parts])
        back=np.all(np.abs(all_p[:,:,1]-86)<1e-6,axis=1)
        self.assertGreater(np.count_nonzero(back),15)
        self.assertTrue(np.any(np.mean(all_n[back,:,1],axis=1)<-.9))

    def test_water_and_ancient_trees(self):
        self.assertGreater(np.count_nonzero(self.kinds==WATER),1000)
        self.assertGreater(np.count_nonzero(self.kinds==FALLS),200)
        self.assertGreater(np.count_nonzero(self.kinds==TIMBER),20000)
        p=self.points[self.kinds==TIMBER]
        close=(abs(p[:,0])<16)&(abs(p[:,1]+24)<6)
        self.assertGreater(np.ptp(p[close,2]),15)


if __name__ == '__main__':
    unittest.main()
