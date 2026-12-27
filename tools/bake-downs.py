"""Bake a seamless tile of gently worn downland, repeated by the shader under every plain.

Run from the repository root with NumPy, SciPy, Pillow and fastscapelib:

    python3 tools/bake-downs.py

Red and green hold the slope towards the east and the south, blue the streambeds.
"""
from pathlib import Path

import fastscapelib as fs
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

SIDE = 512
OUTPUT = Path("public/terrain/downs.png")

rng = np.random.default_rng(7319)
frequency = np.hypot(*np.meshgrid(np.fft.fftfreq(SIDE, 1 / SIDE), np.fft.fftfreq(SIDE, 1 / SIDE)))


def noise(waves):
    """Noise that wraps around, with about this many swells across the tile."""
    spectrum = np.fft.fft2(rng.standard_normal((SIDE, SIDE)))
    field = np.fft.ifft2(spectrum * np.exp(-((frequency / waves) ** 2))).real
    return field / field.std()


# A few winding trunk rivers hold the base level and leave through no edge.
course = noise(3) + 0.16 * noise(14)
base = np.abs(course) < 0.02
grid = fs.RasterGrid([SIDE, SIDE], [1.0, 1.0], fs.NodeStatus.LOOPED)
flow = fs.FlowGraph(grid, [fs.SingleFlowRouter(), fs.MSTSinkResolver()])
flow.base_levels = np.flatnonzero(base)
hardness = np.exp(0.45 * noise(9) + 0.35 * noise(30))
streams = fs.SPLEroder(flow, 0.35 * hardness, 0.45, 1.0, 1e-3)
uplift = np.where(base, 0, np.exp(0.5 * noise(5)))
z = 2 * np.abs(course) + 2 * rng.random((SIDE, SIDE))
for _ in range(260):
    z += uplift
    flow.update_routes(z)
    z -= streams.erode(z, flow.accumulate(1.0), 1.0)
    # Soil creeps downhill and rounds the crests.
    z = gaussian_filter(z, 0.42, mode="wrap")
    z[base] = 0
flow.update_routes(z)
drained = np.log(flow.accumulate(1.0))
z = gaussian_filter(z, 1.3, mode="wrap")

east = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / 2
south = (np.roll(z, -1, 0) - np.roll(z, 1, 0)) / 2
# Even out the relief, or its few high spots would betray the repeating tile.
local = np.sqrt(gaussian_filter(east**2 + south**2, 22, mode="wrap"))
east, south = east / local**0.8, south / local**0.8
steep = np.percentile(np.hypot(east, south), 98)
bed = gaussian_filter(np.clip((drained - 3) / 5, 0, 1), 0.8, mode="wrap")
channels = [np.clip(0.5 + 0.5 * s / steep, 0, 1) for s in (east, south)] + [np.clip(1.6 * bed, 0, 1)]
# Coarser steps halve the file and stay below what the shading can show.
image = ((np.stack(channels, -1) * 84).round() * 3).astype(np.uint8)
Image.fromarray(image).save(OUTPUT, optimize=True)
