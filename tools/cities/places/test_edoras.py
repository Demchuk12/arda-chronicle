"""Offline checks of Edoras's source-specific layout and released mesh budgets."""
import gzip
import json
import struct
import unittest
from pathlib import Path
from types import SimpleNamespace

import numpy as np

from places.edoras import (
    FIELDS, FRONT, GATE, WAY, barrows, gap, mesh_height, normals_to,
    overlap, place, polar, spline, contact_triangles,
)


class EdorasLayout(unittest.TestCase):
    def test_stone_terraces_and_road_use_actual_mesh_triangles(self):
        # A distinctly non-coplanar quadrilateral is triangulated from
        # the upper-left to lower-right corner by kit.City.surface.
        city = SimpleNamespace(bed=(np.array([0, 1]), np.array([0, 1]), np.array([[0, 2], [5, 9]])))
        heights = mesh_height(city, np.array([0.75, 0.25, 0.5]), np.array([0.25, 0.75, 0.5]))
        np.testing.assert_allclose(heights, [3.25, 4.75, 4.5])

    def test_track_subdivides_at_a_ground_fold_and_avoids_burial(self):
        # A raised diagonal ridge in the terrain must not cut through
        # a widely sampled road between its endpoint measurements.
        terrain = SimpleNamespace(bed=(np.array([0, 1, 2]), np.array([0, 1, 2]),
            np.array([[0, 1, 0], [0, 1.8, 0], [0, 1, 0]])))
        triangles = contact_triangles(terrain, np.array([[0.05, 1], [1.95, 1]]), 0.8, 0.2)
        self.assertGreater(len(triangles), 4)
        for weights in [(0.5, 0.5, 0), (0.5, 0, 0.5), (0, 0.5, 0.5), (1/3, 1/3, 1/3)]:
            point = np.einsum('nvd,v->nd', triangles, weights)
            self.assertGreater((point[:, 2] - mesh_height(terrain, point[:, 0], point[:, 1])).min(), 0.03)

    def test_barrows_keep_the_two_rows_clear_of_the_road_and_fields(self):
        road = spline(np.array([place(r, a) for r, a in WAY] + [polar(79, FRONT), polar(65, FRONT)]), 3.3)
        entrance = int(np.argmin(np.linalg.norm(road - place(213, GATE), axis=1)))
        road = road[:entrance + 1]
        mounds = np.array(barrows(road))
        self.assertEqual(len(mounds), 16)
        side = normals_to(road)
        closest = np.array([np.argmin(np.linalg.norm(road - q, axis=1)) for q in mounds])
        signs = np.sign(np.sum((mounds - road[closest]) * side[closest], axis=1))
        self.assertEqual(np.count_nonzero(signs == 1), 7)
        self.assertEqual(np.count_nonzero(signs == -1), 9)
        self.assertGreaterEqual(gap(mounds[:, 0], mounds[:, 1], road)[0].min(), 14.5)
        self.assertGreater(min(np.linalg.norm(a - b) for i, a in enumerate(mounds) for b in mounds[i + 1:]), 15.2)
        for x, y, _angle, length, width in FIELDS:
            self.assertGreater(np.linalg.norm(mounds - (x, y), axis=1).min(), np.hypot(length, width) / 2 + 7.6)

    def test_expanded_footprints_detect_overlap(self):
        a = np.array([[0, 0], [4, 0], [4, 3], [0, 3]])
        self.assertTrue(overlap(a, a + [3.9, 0]))
        self.assertFalse(overlap(a, a + [4.1, 0]))

    def test_released_model_triangle_budgets_do_not_grow(self):
        modeldir = Path(__file__).resolve().parents[3] / 'public' / 'models'
        for name, limit in [('edoras.glb.gz', 356_579), ('edoras.phone.glb.gz', 228_388)]:
            raw = gzip.decompress((modeldir / name).read_bytes())
            self.assertEqual(raw[:4], b'glTF')
            doc = json.loads(raw[20:20 + struct.unpack_from('<I', raw, 12)[0]])
            mesh = doc['meshes'][0]['primitives'][0]
            self.assertLessEqual(doc['accessors'][mesh['indices']]['count'] // 3, limit)
            self.assertIn('EXT_meshopt_compression', doc['extensionsRequired'])


if __name__ == '__main__':
    unittest.main()
