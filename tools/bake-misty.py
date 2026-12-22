"""Build the Misty Mountains height tile by simulating uplift against river erosion.

Run from the repository root with NumPy, SciPy, Pillow and fastscapelib:

    node tools/export-geography.mjs TA-3019 > geography.json
    python3 tools/bake-misty.py geography.json
"""
import argparse
import json
import re
from pathlib import Path

import fastscapelib as fs
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, zoom

parser = argparse.ArgumentParser()
parser.add_argument("geography", type=Path)
parser.add_argument("--output", type=Path, default=Path("public/terrain/misty.png"))
args = parser.parse_args()
geography = json.loads(args.geography.read_text())

# Two samples per map unit in the window of mistyMap in landscape.ts.
LEFT, TOP, SCALE = 768, 16, 2
WIDTH, HEIGHT = 384 * SCALE, 768 * SCALE
rng = np.random.default_rng(395)
y, x = np.indices((HEIGHT, WIDTH), dtype=np.float32)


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


def raster(lines):
    image = Image.new("L", (WIDTH, HEIGHT))
    draw = ImageDraw.Draw(image)
    for line in lines:
        draw.line([((px - LEFT) * SCALE, (py - TOP) * SCALE) for px, py in line], fill=1)
    return np.asarray(image) > 0


def noise(size):
    period = int(size * SCALE)
    grid = rng.standard_normal((HEIGHT // period + 4, WIDTH // period + 4))
    return map_coordinates(grid, [y / period + 1, x / period + 1], order=3)


def distance(*names):
    lines = [r["points"] for r in geography["ranges"] if r["id"] in names]
    return distance_transform_edt(~raster(lines)) / SCALE


def erode(z, uplift, river, hardness, cell, steps, dt, creep):
    """Raise the ground while streams cut it down. Mapped rivers hold the base level."""
    rows, cols = z.shape
    free = ~river
    free[[0, -1]] = free[:, [0, -1]] = False
    inner = np.argwhere(river[1:-1, 1:-1]) + 1
    status = {(int(i), int(j)): fs.NodeStatus.FIXED_VALUE for i, j in inner}
    grid = fs.RasterGrid([rows, cols], [cell, cell], fs.NodeStatus.FIXED_VALUE, status)
    flow = fs.FlowGraph(grid, [fs.SingleFlowRouter(), fs.MSTSinkResolver()])
    streams = fs.SPLEroder(flow, 0.2 * hardness, 0.5, 1.0, 1e-3)
    slopes = fs.DiffusionADIEroder(grid, creep)
    z = np.where(free, z, 0).astype(float)
    for _ in range(steps):
        z[free] += uplift[free] * dt
        flow.update_routes(z)
        z -= streams.erode(z, flow.accumulate(1.0), dt)
        z -= slopes.erode(z, dt)
    return z


def coarse(a, reduce):
    return reduce(a.reshape(HEIGHT // 2, 2, WIDTH // 2, 2), axis=(1, 3))


# The spine wanders and swells into massifs. Three spurs leave it to the west and north.
u = x + SCALE * (9 * noise(60) + 4 * noise(22) + 1.5 * noise(8))
v = y + SCALE * (7 * noise(70) + 3 * noise(24) + 1.5 * noise(8))
spine, spurs = (
    map_coordinates(d, [v, u], mode="nearest", order=1)
    for d in (distance("misty"), distance("angmar", "northern-spur", "southern-spur"))
)
massif = np.clip(1 + 0.35 * noise(55) + 0.18 * noise(20), 0.35, 1.8)
uplift = massif * np.exp(-((spine / 31) ** 1.6)) + 0.42 * np.exp(-((spurs / 17) ** 1.6))
uplift += 0.035 * np.clip(1 + noise(30), 0, 3) * np.exp(-spine / 70) + 0.004
hardness = np.exp(0.5 * noise(26) + 0.35 * noise(9) + 0.18 * noise(3))
river = raster([line for r in geography["rivers"] for line in trace(r["d"])])

# Trunk valleys form on a coarse grid. A short run at full size adds the side gullies.
z = erode(
    2 * rng.random((HEIGHT // 2, WIDTH // 2)), coarse(uplift, np.mean), coarse(river, np.any),
    coarse(hardness, np.mean), 1.0, 130, 1.2, 0.1,
)
z = zoom(z, 2, order=1) + 0.15 * rng.random((HEIGHT, WIDTH))
z = erode(z, uplift, river, hardness, 0.5, 16, 0.7, 0.045)

# Fit the relative heights of the atlas: 14 for the plain, about 47 for the snow line.
z = 14 + 78 * np.clip(z / np.percentile(z, 99.95), 0, 1.3) ** 0.8
z += 22 * np.exp(-((spine / 25) ** 2))
z = gaussian_filter(np.clip(z, 6, 122), 0.6)
# Store 12 significant bits in two channels, preserving linear interpolation.
packed = np.rint(z * 32).astype(np.uint16)
rgb = np.stack((packed >> 4, (packed & 15) * 16, np.zeros_like(packed)), axis=-1)
Image.fromarray(rgb.astype(np.uint8)).save(args.output, optimize=True)
