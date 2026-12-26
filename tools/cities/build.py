"""Build city models as GLB files for the site.

    python3 tools/cities/build.py minas-tirith [slug ...]

Needs NumPy, Blender as a Python module (`pip install bpy`) and, for pack.mjs, the
npm packages listed in tools/README.md. Run from the repository root.
"""

import gzip
import importlib
import json
import struct
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

from kit import LEAVES

HERE = Path(__file__).parent
OUTPUT = Path("public/models")
RAW = Path("tmp/models")
UV_STEP = 0.02
# Metres between two places a corner can take.
WIDEST_STEP = 0.08
FINE_STEP = 0.04


def shade(points, faces, distance, samples=48):
    """How much open sky every corner sees, traced by Cycles."""
    import bpy

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.world = bpy.data.worlds.new("sky")
    scene.world.light_settings.distance = distance
    mesh = bpy.data.meshes.new("city")
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set("co", points.astype(np.float32).ravel())
    mesh.loops.add(faces.size)
    mesh.loops.foreach_set("vertex_index", faces.astype(np.int32).ravel())
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set("loop_start", np.arange(0, faces.size, 3, dtype=np.int32))
    mesh.update()
    layer = mesh.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
    mesh.color_attributes.active_color = layer
    thing = bpy.data.objects.new("city", mesh)
    scene.collection.objects.link(thing)
    bpy.context.view_layer.objects.active = thing
    thing.select_set(True)
    material = bpy.data.materials.new("plain")
    mesh.materials.append(material)
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    out = np.zeros(len(points) * 4, np.float32)
    thing.data.color_attributes["ao"].data.foreach_get("color", out)
    return out.reshape(-1, 4)[:, 0]


def uncover(light, faces):
    """Corners buried in other parts see no sky. They take the light of the open corners of their faces."""
    light = light.copy()
    buried = light < 0.04
    for _ in range(2):
        total, count = np.zeros(len(light)), np.zeros(len(light))
        share = np.where(buried, 0, light)[faces].sum(1)
        opened = (~buried)[faces].sum(1)
        for k in range(3):
            np.add.at(total, faces[:, k], share)
            np.add.at(count, faces[:, k], opened)
        found = buried & (count > 0)
        light[found] = np.maximum(total[found] / count[found], 0.42)
        buried &= ~found
    light[buried] = 0.42
    return light


def pack(city, slug, quick=False):
    p, n, uv, c, kind = city.arrays()
    corner, size = p.min(0), (p.max(0) - p.min(0)).max()
    # Sixteen bits do unless the land is so wide that a step would show on people and rails; then floats hold the count.
    fine = size / 65535 <= WIDEST_STEP
    step = size / 65535 if fine else FINE_STEP
    whole = np.uint16 if fine else np.float32
    # The site has Y up and south towards the viewer.
    q = np.round((p - corner) / step).astype(np.int32)
    m = np.round(n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9) * 127).astype(np.int8)
    # Only differences inside a face matter, so far corners come back by whole rows of the pattern.
    tri = uv.reshape(-1, 3, 2)
    tri = tri - np.round(tri.mean(1, keepdims=True) / 480) * 480
    w = np.clip(np.round(tri.reshape(-1, 2) / UV_STEP), -32767, 32767).astype(np.int16)
    t = np.round(np.sqrt(np.clip(c, 0, 1)) * 255).astype(np.uint8)
    row = np.zeros(len(p), dtype=[("q", "i4", 3), ("n", "i1", 3), ("w", "i2", 2), ("t", "u1", 3), ("k", "u1", 4)])
    row["q"], row["n"], row["w"], row["t"], row["k"] = q, m, w, t, kind
    _, first, index = np.unique(row.view(np.dtype((np.void, row.itemsize))).ravel(), return_index=True, return_inverse=True)
    faces = index.reshape(-1, 3)
    faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
    row, points = row[first], p[first]
    start = time.time()
    if quick:
        light = np.ones(len(points))
    else:
        # Corners start a little off their own surface.
        seeds = points + n[first] * 0.03
        spray = (row["k"][:, 0] == LEAVES) & (row["k"][:, 1] > 0)
        # The corners of a spray share one place. For the light it is a small square across its way out.
        out = n[first][spray]
        side = np.cross(out, np.where(np.abs(out[:, 2:]) > 0.9, (1.0, 0, 0), (0, 0, 1.0)))
        seeds[spray] += 0.04 * (np.sign(row["w"][spray][:, :1]) * side + np.sign(row["w"][spray][:, 1:]) * np.cross(out, side))
        light = shade(seeds, faces, city.reach)
        light = uncover(light, faces)
        # A white crown shades itself too much for its thin leaves, light passes through them.
        for x, y, z, r in city.airy:
            light = np.where(np.linalg.norm(points - (x, y, z), axis=1) < r, np.maximum(light, 0.8), light)
    print(f"{slug}: {len(faces)} triangles, {len(points)} corners, sky {time.time() - start:.0f}s")
    flip = lambda v, sign: np.stack([v[:, 0], v[:, 2], sign - v[:, 1] if sign else -v[:, 1]], 1)
    top = int(row["q"][:, 1].max())
    place = flip(row["q"].astype(np.int32), top).astype(whole)
    pad = lambda v, k: np.pad(v, ((0, 0), (0, k)))
    tint = np.column_stack([row["t"], np.round(np.clip(light, 0, 1) * 255).astype(np.uint8)])
    extra = np.ascontiguousarray(row["k"])
    normal = np.stack([row["n"][:, 0], row["n"][:, 2], -row["n"][:, 1]], 1).astype(np.int8)
    buffers = [
        (pad(place, 1), "POSITION", 5123, "VEC3", False, 8) if fine else (place, "POSITION", 5126, "VEC3", False, 12),
        (pad(normal, 1), "NORMAL", 5120, "VEC3", True, 4),
        (row["w"], "_UV", 5122, "VEC2", False, 4),
        (tint, "_TINT", 5121, "VEC4", True, 4),
        (extra, "_KIND", 5121, "VEC4", False, 4),
    ]
    blob, views, accessors, attributes = b"", [], [], {}
    for data, name, component, sort, unit, stride in buffers:
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": data.nbytes, "byteStride": stride, "target": 34962})
        accessor = {"bufferView": len(views) - 1, "componentType": component, "count": len(row), "type": sort}
        if unit:
            accessor["normalized"] = True
        if name == "POSITION":
            accessor["min"], accessor["max"] = place.min(0).tolist(), place.max(0).tolist()
        attributes[name] = len(accessors)
        accessors.append(accessor)
        blob += data.tobytes()
    order = faces.astype(np.uint32).ravel()
    views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": order.nbytes, "target": 34963})
    accessors.append({"bufferView": len(views) - 1, "componentType": 5125, "count": len(order), "type": "SCALAR"})
    blob += order.tobytes()
    node = {
        "mesh": 0,
        "scale": [step] * 3,
        "translation": [corner[0], corner[2], -corner[1] - top * step],
    }
    document = {
        "asset": {"version": "2.0", "generator": "arda-chronicle tools/cities"},
        "extensionsUsed": ["KHR_mesh_quantization"],
        "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [node],
        "meshes": [{"primitives": [{"attributes": attributes, "indices": len(accessors) - 1}]}],
        "accessors": accessors,
        "bufferViews": views,
        "buffers": [{"byteLength": len(blob)}],
    }
    text = json.dumps(document).encode()
    text += b" " * (-len(text) % 4)
    RAW.mkdir(parents=True, exist_ok=True)
    raw = RAW / f"{slug}.glb"
    raw.write_bytes(
        struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(blob))
        + struct.pack("<II", len(text), 0x4E4F534A) + text
        + struct.pack("<II", len(blob), 0x004E4942) + blob
    )
    OUTPUT.mkdir(parents=True, exist_ok=True)
    small = RAW / f"{slug}.min.glb"
    subprocess.run(["node", str(HERE / "pack.mjs"), str(raw), str(small)], check=True)
    # Hosts do not compress GLB on the way, so the site unpacks it itself.
    packed = gzip.compress(small.read_bytes(), 9, mtime=0)
    (OUTPUT / f"{slug}.glb.gz").write_bytes(packed)
    print(f"{slug}: {len(packed) // 1024} kB")


if __name__ == "__main__":
    sys.path.insert(0, str(HERE))
    quick = "--quick" in sys.argv
    for slug in [a for a in sys.argv[1:] if not a.startswith("--")]:
        pack(importlib.import_module(f"places.{slug.replace('-', '_')}").build(), slug, quick)
