"""Build the height tiles of the atlas by simulating uplift against river erosion.

Run from the repository root with NumPy, SciPy, Pillow, fastscapelib and Node:

    python3 tools/bake-terrain.py            # every tile
    python3 tools/bake-terrain.py gondor     # selected tiles
"""
import argparse
import json
import re
import subprocess
from pathlib import Path

import fastscapelib as fs
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, zoom

OUTPUT = Path("public/terrain")

# Name, date, left, top, width, height, samples per unit, crest height and range ids.
# Bounds match regional-heights.ts, the ones of misty also match landscape.ts.
REGIONS = [
    ("misty", "TA-3019", 768, 16, 384, 768, 2, [
        (92, "misty"), (50, "angmar northern-spur southern-spur")]),
    ("beleriand", "FA-450", -448, -64, 768, 864, 2, [
        (88, "ered-engrin"), (72, "ered-wethrin"), (58, "echoriath ered-gorgoroth"),
        (48, "west-hithlum nevrast"), (36, "dorthonion himring himring-uplands"), (18, "amon-ereb"),
        (30, "mithrim-mountains"), (26, "andram falas-hills taur-en-faroth")]),
    ("numenor", "SA-3300", -688, 544, 480, 448, 2, [
        (80, "meneltarma"), (52, "sorontil"),
        (30, "tarmasundar-n tarmasundar-ne tarmasundar-se tarmasundar-sw tarmasundar-w")]),
    ("aman", "SA-3300", -1248, 0, 800, 1728, 1, [
        (96, "pelori-north pelori-south"), (112, "taniquetil"),
        (42, "pelori-northern-spurs pelori-southern-spurs")]),
    ("muil", "TA-3019", 1040, 688, 304, 192, 2, [(24, "emyn-muil emyn-muil-east"), (26, "tol-brandir")]),
    ("gondor", "TA-3019", 672, 808, 608, 544, 2, [(80, "white"), (26, "belfalas-hills"), (18, "pinnath-gelin"), (14, "ciril-source")]),
    ("mordor", "TA-3019", 1280, 608, 688, 672, 2, [(72, "ash shadow"), (56, "orodruin"), (20, "emyn-arnen")]),
    ("north", "TA-3019", 1024, -96, 896, 416, 2, [
        (68, "grey"), (84, "erebor"), (34, "erebor-west-arm erebor-east-arm"), (40, "iron-hills"), (25, "emyn-duir")]),
    ("lindon", "TA-3019", 288, 128, 384, 688, 2, [(62, "blue blue-south"), (28, "emyn-uial")]),
    ("harad", "TA-3019", 1376, 1280, 544, 864, 1, [(66, "harad"), (46, "near-harad")]),
    ("east", "TA-3019", 1968, -96, 528, 1248, 1, [
        (84, "eastern"), (54, "mountains-of-the-moon")]),
    ("sun", "SA-3300", 2496, -32, 448, 1696, 1, [(94, "walls-of-sun")]),
]
# Isolated summits stay on their labelled point.
SUMMITS = ("erebor", "meneltarma", "orodruin", "taniquetil", "amon-ereb", "sorontil", "tol-brandir")
# Level ground between the slopes: x, y and radius of Tumladen, Edoras, Helm's Deep and Dale.
VALES = {
    "beleriand": [(84, 335, 21), (225, 314, 9), (225, 326, 10), (226, 338, 9), (224, 351, 10),
                  (307, 301, 22), (310, 320, 19), (203, 678, 9)],
    "numenor": [(-474, 782, 8)],
    "gondor": [(970, 889, 21), (877, 893, 9)],
    "north": [(1542, 165, 6), (1540, 176, 9)],
}


def trace(d, steps=18):
    """Sample an SVG path with absolute M, L, Q, T, C, S and Z commands."""
    lines, line, control = [], [], None
    for command, body in re.findall(r"([MLQTCSZ])([^MLQTCSZ]*)", d):
        n = [float(v) for v in re.findall(r"-?[\d.]+", body)]
        points = [np.array(n[i : i + 2]) for i in range(0, len(n), 2)]
        if command == "M":
            line = [points.pop(0)]
            lines.append(line)
            command = "L"
        if command == "Z":
            line.append(line[0])
        size = {"Q": 2, "C": 3, "S": 2}.get(command, 1)
        for i in range(0, len(points), size):
            group = points[i : i + size]
            if command in "TS":
                group = [2 * line[-1] - (line[-1] if control is None else control), *group]
            start = line[-1]
            for t in np.linspace(0, 1, 2 if command == "L" else steps + 1)[1:]:
                level = [start, *group]
                while len(level) > 1:
                    level = [a + (b - a) * t for a, b in zip(level, level[1:])]
                line.append(level[0])
            control = None if command == "L" else group[-2]
    return lines


def erode(z, uplift, base, hardness, cell, steps, dt, creep):
    """Raise the ground while streams cut it down. Water and open plains hold the base level."""
    base = base.copy()
    base[[0, -1]] = base[:, [0, -1]] = True
    grid = fs.RasterGrid(z.shape, [cell, cell], fs.NodeStatus.FIXED_VALUE)
    flow = fs.FlowGraph(grid, [fs.SingleFlowRouter(), fs.MSTSinkResolver()])
    flow.base_levels = np.flatnonzero(base)
    streams = fs.SPLEroder(flow, 0.2 * hardness, 0.5, 1.0, 1e-3)
    slopes = fs.DiffusionADIEroder(grid, creep)
    z = np.where(base, 0, z).astype(float)
    for _ in range(steps):
        z += np.where(base, 0, uplift * dt)
        flow.update_routes(z)
        z -= streams.erode(z, flow.accumulate(1.0), dt)
        z -= slopes.erode(z, dt)
        z[base] = 0
    return z


def bake(name, date, left, top, w, h, scale, groups):
    command = ["node", "tools/export-geography.mjs", date]
    geography = json.loads(subprocess.run(command, check=True, capture_output=True).stdout)
    points = {r["id"]: r["points"] for r in geography["ranges"]}
    width, height = w * scale, h * scale
    shape = height, width
    # Trunk valleys form on a grid of one sample per unit, or two units for the coarse tiles.
    small = height // 2, width // 2
    cell = 1 / scale
    rng = np.random.default_rng(sum((i + 1) * ord(c) for i, c in enumerate(name)))
    y, x = np.indices(shape, dtype=np.float32)

    def pixels(line):
        return [((px - left) * scale, (py - top) * scale) for px, py in line]

    def raster(lines, thickness=1):
        image = Image.new("L", (width, height))
        for line in lines:
            line = pixels(line)
            ImageDraw.Draw(image).line(line if len(line) > 1 else line * 2, 1, thickness)
        return np.asarray(image) > 0

    def noise(size):
        period = max(2, int(size * scale))
        grid = rng.standard_normal((height // period + 4, width // period + 4))
        return map_coordinates(grid, [y / period + 1, x / period + 1], order=3)

    def reduce(a, how=np.mean):
        return how(a.reshape(small[0], 2, small[1], 2), axis=(1, 3))

    land = np.zeros(shape, bool)
    for coast in geography["coasts"]:
        inside = np.zeros(shape, bool)
        for ring in trace(coast["d"], 6):
            image = Image.new("L", (width, height))
            ImageDraw.Draw(image).polygon(pixels(ring), 1)
            inside ^= np.asarray(image) > 0
        land |= inside
    water = ~land | raster([line for r in geography["rivers"] for line in trace(r["d"])])

    # Each spine wanders and swells into massifs.
    u = x + scale * (9 * noise(60) + 4 * noise(22) + 1.5 * noise(8))
    v = y + scale * (7 * noise(70) + 3 * noise(24) + 1.5 * noise(8))
    massif = np.clip(1 + 0.35 * noise(55) + 0.18 * noise(20), 0.55, 1.7)
    belts, crests, reach = [], [], np.full(shape, np.inf)
    for peak, ids in groups:
        spine = distance_transform_edt(~raster([points[i] for i in ids.split()])) / scale
        belt = map_coordinates(spine, [v, u], mode="nearest", order=1)
        if ids in SUMMITS:
            belt = 0.75 * spine + 0.25 * belt
        breadth = 7 + 0.27 * peak
        belts.append(massif * np.exp(-((belt / breadth) ** 1.6)))
        crests.append(reduce(spine) < 0.4 * breadth)
        reach = np.minimum(reach, belt / breadth)
    # Low hills surround the ranges and end before the open plain.
    hills = np.clip(1 + noise(30), 0, 3) * np.exp(-reach * 0.45) * (reach < 3.6)
    calm = np.ones(shape)
    for vx, vy, radius in VALES.get(name, []):
        away = np.hypot(x / scale + left - vx, y / scale + top - vy) / radius
        calm *= 1 - np.exp(-(away**4))
    base = water | (reach > 4)
    hardness = np.exp(0.5 * noise(26) + 0.35 * noise(9) + 0.18 * noise(3))

    # The model is linear, so a few short runs find the uplift behind each crest height.
    targets = [(peak / 100) ** 1.25 for peak, _ in groups]
    gains = np.array(targets)
    start = 0.01 * rng.random(small)
    coarse = reduce(base, np.any), reduce(hardness), 2 * cell
    for steps in (45, 60, 130):
        uplift = np.max([g * b for g, b in zip(gains, belts)], axis=0) + 0.025 * hills * max(gains)
        uplift = uplift * calm
        z = erode(start, reduce(uplift), *coarse, steps, 1.2, 0.1)
        measured = [np.percentile(z[c & (z > 0)], 93) for c in crests]
        factors = np.divide(targets, measured)
        if steps < 130:
            gains = gains * factors
    # A short run at full size adds the side gullies.
    total = float(np.median(factors))
    z = zoom(z, 2, order=1) + 0.002 / total * rng.random(shape)
    z = total * erode(z, uplift, base, hardness, cell, 16, 0.7, 0.045)
    z = 100 * np.maximum(z, 0) ** 0.8
    # Ease the highest summits below the limit of the encoding.
    z = np.where(z > 70, 70 + 42 * (1 - np.exp((70 - z) / 42)), z)
    z = gaussian_filter(z, 0.3 * scale)

    if name == "misty":
        # Drawn by the shader itself, so it includes the plain. Two channels hold 12 bits.
        packed = np.rint((z + 14) * 32).clip(0, 4095).astype(np.uint16)
        channels = packed >> 4, (packed & 15) * 16, np.zeros_like(packed)
        Image.fromarray(np.stack(channels, -1).astype(np.uint8)).save(
            OUTPUT / "misty.png", optimize=True)
        return
    # Blend back to the procedural field over the outer 40 map units.
    edge = np.minimum(np.minimum(x, width - 1 - x), np.minimum(y, height - 1 - y))
    blend = np.clip(edge / (40 * scale), 0, 1)
    blend *= blend * (3 - 2 * blend)
    for suffix, factor in (("", 1), ("-overview", 2 * scale)):
        def average(a):
            return a.reshape(height // factor, factor, width // factor, factor).mean((1, 3))
        packed = np.rint(average(z) * 16).astype(np.uint16)
        channels = packed >> 4, (packed & 15) * 16, average(blend) * 255
        Image.fromarray(np.stack(channels, -1).astype(np.uint8)).save(
            OUTPUT / f"{name}{suffix}.png", optimize=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("regions", nargs="*")
    chosen = parser.parse_args().regions
    for region in REGIONS:
        if not chosen or region[0] in chosen:
            bake(*region)
            print(region[0], flush=True)
