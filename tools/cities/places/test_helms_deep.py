"""Offline tests of the Hornburg reconstruction and shipped GLB limits."""
import gzip
import json
import math
import struct
import unittest
from pathlib import Path
from types import SimpleNamespace

import numpy as np

from places.helms_deep import (
    ASHLAR, BURG, HORN, ROCK_TOP, RIVER_WIDTH, UX, UY, City, Noise, at, deeping, deeping_line,
    gap, mesh_height, rim, stream_line, terrain_grid, valley_plan, wall_opening,
    water_level,
)


class HelmsDeepLayout(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.stream, cls.road, cls.dike, cls.trench, height, _ = valley_plan(Noise(3019))
        cls.height = staticmethod(height)
        xs, ys = terrain_grid()
        x, y = np.meshgrid(xs, ys)
        cls.ground = SimpleNamespace(bed=(xs, ys, cls.height(x, y)))

    def test_gorge_coordinates_are_orthonormal(self):
        p, q = at(175, -38)
        self.assertAlmostEqual(p * UX + q * UY, 175)
        self.assertAlmostEqual(p * UY - q * UX, -38)

    def test_surface_contact_samples_actual_ground_triangles(self):
        city = SimpleNamespace(bed=(np.array([0, 1]), np.array([0, 1]), np.array([[0, 2], [5, 9]])))
        np.testing.assert_allclose(mesh_height(city, [0.75, 0.25, 0.5], [0.25, 0.75, 0.5]), [3.25, 4.75, 4.5])

    def test_stream_has_a_descending_grade_and_unobstructed_mesh_centre(self):
        stream = stream_line()
        level = water_level(stream @ np.array((UX, UY)))
        self.assertTrue(np.all(np.diff(level) < 0))
        self.assertGreater((level - mesh_height(self.ground, *stream.T)).min(), 0.3)

    def test_culvert_cuts_the_wall_at_the_actual_crossing(self):
        lo, hi, centre, face = wall_opening(self.stream)
        line, _ = deeping_line()
        self.assertLess(float(gap(*centre, self.stream)[0]), 0.10)
        self.assertLess(float(gap(*centre, line)[0]), 0.05)
        self.assertGreater(np.linalg.norm(lo[-1] - hi[0]), RIVER_WIDTH + 4)
        self.assertGreater(math.cos(face)*UX + math.sin(face)*UY, 0.94)
        # Both wall ends retain their original anchors in the Hornrock and cliff.
        np.testing.assert_allclose(lo[0], line[0])
        np.testing.assert_allclose(hi[-1], line[-1])

    def test_actual_culvert_masonry_is_open_below_the_vault(self):
        city = City(3019)
        city.at = lambda x, y: 0.0
        deeping(city, self.stream)
        p, _, _, _, kinds = city.arrays()
        triangles = p.reshape(-1, 3, 3)[kinds.reshape(-1, 3, 4)[:, 0, 0] == ASHLAR]
        _, _, centre, face = wall_opening(self.stream)
        direction = np.array([math.cos(face), math.sin(face), 0.0])
        base = water_level(centre @ np.array((UX, UY))) - 1.9
        a, b, d = triangles.transpose(1, 0, 2)
        e1, e2 = b - a, d - a
        cross = np.cross(direction, e2)
        det = np.einsum("ij,ij->i", e1, cross)
        safe = abs(det) > 1e-9
        inv = np.divide(1.0, det, out=np.zeros_like(det), where=safe)

        def masonry_hits(z):
            # A finite segment crossing the actual triangle mesh; iron bars
            # do not count as stone closing the passage.
            start = np.r_[centre, z] - direction * 7
            off = start - a
            u = np.einsum("ij,ij->i", off, cross) * inv
            q = np.cross(off, e1)
            v = (q @ direction) * inv
            t = np.einsum("ij,ij->i", e2, q) * inv
            return np.count_nonzero(
                safe & (u >= -1e-6) & (v >= -1e-6) & (u+v <= 1.000001) & (t >= 0) & (t <= 14)
            )

        self.assertEqual(masonry_hits(base+2.2), 0)
        self.assertEqual(masonry_hits(base+5.0), 0)
        self.assertGreater(masonry_hits(base+7.0), 0)

    def test_hornrock_crest_and_lower_shoulder_are_not_flat_pedestal(self):
        hx, hy = at(*HORN)
        angle = math.atan2(UY, UX)
        radius = BURG * float(rim(angle))
        inner = self.height(hx + 0.93*radius*math.cos(angle), hy + 0.93*radius*math.sin(angle))
        outer = self.height(hx + 1.46*radius*math.cos(angle), hy + 1.46*radius*math.sin(angle))
        self.assertAlmostEqual(float(inner), ROCK_TOP)
        self.assertLess(float(outer), ROCK_TOP-8)

    def test_the_stream_and_road_pass_through_one_dike_opening(self):
        # The intermediate strip does not create another high bank between the
        # stream and road where they cross the earthwork.
        x, y = at(535, 36)
        values = [self.height(*at(535, q)) for q in (-30, 36, 105)]
        self.assertLess(float(values[1]), max(values[0], values[2])-5)
        self.assertLess(float(self.height(x, y)), 12)

    def test_shipped_model_budgets(self):
        modeldir = Path(__file__).resolve().parents[3] / "public" / "models"
        for name, triangles, bytes_ in (
            ("helms-deep.glb.gz", 1_052_164, 4_545_854),
            ("helms-deep.phone.glb.gz", 379_202, 2_967_100),
        ):
            compressed = (modeldir / name).read_bytes()
            raw = gzip.decompress(compressed)
            self.assertEqual(raw[:4], b"glTF")
            doc = json.loads(raw[20:20 + struct.unpack_from("<I", raw, 12)[0]])
            mesh = doc["meshes"][0]["primitives"][0]
            self.assertLessEqual(doc["accessors"][mesh["indices"]]["count"] // 3, triangles)
            self.assertLessEqual(len(compressed), bytes_)
            self.assertIn("EXT_meshopt_compression", doc["extensionsRequired"])


if __name__ == "__main__":
    unittest.main()
