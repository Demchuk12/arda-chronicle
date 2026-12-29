"""Original UI-only honed ivory stone; reproducible seamless transparent WebP.

Run with NumPy/Pillow from the repository root. No external image or source artwork.
"""
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 512
RNG = np.random.default_rng(1618)
Y, X = np.mgrid[0:SIZE, 0:SIZE] / SIZE


def field(nx, ny, x=X, y=Y):
    """Periodic, cosine-interpolated value noise; the tile has no joined edges."""
    values = RNG.standard_normal((ny, nx))
    xx, yy = (x % 1) * nx, (y % 1) * ny
    i, j = np.floor(xx).astype(int), np.floor(yy).astype(int)
    tx, ty = (1 - np.cos((xx - i) * np.pi)) / 2, (1 - np.cos((yy - j) * np.pi)) / 2
    a = values[j % ny, i % nx] * (1 - tx) + values[j % ny, (i + 1) % nx] * tx
    b = values[(j + 1) % ny, i % nx] * (1 - tx) + values[(j + 1) % ny, (i + 1) % nx] * tx
    f = a * (1 - ty) + b * ty
    return (f - f.mean()) / max(f.std(), 0.001)


warp_x = X + 0.065 * field(3, 4)
warp_y = Y + 0.075 * field(4, 3)
broad = field(5, 6, warp_x, warp_y)
medium = field(13, 17, warp_x, warp_y)
fine = field(42, 49)
grain = field(151, 153)

# Broken, gently warped seams in natural stone; a trace of silver-grey
# mineral concentration, not the long continuous ink-black veins of polished marble.
disturbance = field(4, 5, warp_x, warp_y) * 0.088 + field(9, 11) * 0.026
wave = np.sin(2 * np.pi * (1 * X + 2 * Y + disturbance))
vein = np.exp(-((wave / 0.14) ** 2))
mask = np.clip((field(5, 7, warp_x, warp_y) + 0.65) / 1.65, 0, 1)
mineral = vein * mask
core = np.exp(-((wave / 0.042) ** 2)) * mask
halo = np.exp(-((wave / 0.37) ** 2)) * mask
second = np.sin(2 * np.pi * (2 * X - Y + field(5, 4) * 0.16))
detail_vein = np.exp(-((second / 0.06) ** 2)) * np.clip((field(7, 8) - 0.25) / 1.5, 0, 1)

# Pixel difference at an ivory #f6f3ec substrate. Sparse dark mineral strokes,
# satin highlights and microstructure are encoded in alpha rather than painting
# a fixed opaque ground over every panel, preserving surface hierarchy.
shade = (
    broad * 2.15
    + medium * 1.0
    + fine * 0.62
    + grain * 0.55
    + halo * 0.9
    - mineral * 10.8
    - core * 3.3
    - detail_vein * 4.2
)
shade = np.clip(shade, -15.5, 5.0)
dark = np.array([139, 141, 141], dtype=np.uint8)
bright = np.array([255, 255, 253], dtype=np.uint8)
alpha = np.where(shade < 0, -shade / 103.0, shade / 13.0) * 255
# Four-alpha-step quantization saves bytes while keeping the visible color
# steps below two RGB values on the intended base.
alpha = np.clip(np.round(alpha / 4) * 4, 0, 104).astype(np.uint8)
rgb = np.where((shade < 0)[..., None], dark, bright)
rgba = np.dstack([rgb, alpha])
output = Path(__file__).resolve().parents[1] / "public/textures/white-tower.webp"
output.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(rgba).save(output, "WEBP", lossless=True, method=6, exact=True)
print(f"{output.name}: {output.stat().st_size:,} bytes, {SIZE}x{SIZE}, alpha mean {alpha.mean():.2f}")
