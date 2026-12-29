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

# Sparse graphite-grey mineral seams in honed ivory stone. A warped periodic
# course and a variable-width dense core produce irregular, tapering veins.
# The occasional finer, offset split stays local to each outcrop rather than
# turning the surface into a repeated mesh of black cracks.
disturbance = field(4, 5, warp_x, warp_y) * 0.088 + field(9, 11) * 0.026
course = 1 * X + 2 * Y + disturbance
wave = np.sin(2 * np.pi * course)
mask = np.clip((field(5, 7, warp_x, warp_y) + 0.45) / 1.4, 0, 1)
width = 0.040 + np.clip((field(7, 9, warp_x, warp_y) + 0.7) / 1.6, 0, 1) * 0.055
mineral = np.exp(-((wave / (width * 2.8)) ** 2)) * mask
core = np.exp(-((wave / width) ** 2)) * np.sqrt(mask)
# A thinner intermittent graphite thread inside selected vein lengths delivers
# the darker-on-ivory contrast without darkening the broad stone base.
spine = np.exp(-((wave / (width * 0.60)) ** 2)) * np.clip((mask - 0.22) / 0.78, 0, 1)
halo = np.exp(-((wave / 0.37) ** 2)) * mask

# Short offshoots open out from the main vein and join it again; periodic
# noise tapers the split and breaks the secondary line into isolated lengths.
split = np.clip((field(5, 6, warp_x, warp_y) - 0.10) / 1.35, 0, 1)
branch_wave = np.sin(2 * np.pi * (course + split * 0.060))
branch = np.exp(-((branch_wave / 0.044) ** 2)) * split * mask
second = np.sin(2 * np.pi * (2 * X - Y + field(5, 4) * 0.16))
detail_vein = np.exp(-((second / 0.047) ** 2)) * np.clip((field(7, 8) - 0.35) / 1.5, 0, 1)

# Pixel difference at an ivory #f6f3ec substrate. Sparse dark mineral strokes,
# satin highlights and microstructure are encoded in alpha rather than painting
# a fixed opaque ground over every panel, preserving surface hierarchy.
shade = (
    broad * 2.15
    + medium * 1.0
    + fine * 0.62
    + grain * 0.55
    + halo * 0.9
    - mineral * 6.2
    - core * 22.0
    - branch * 9.4
    - detail_vein * 5.0
)
# Dark pigment is charcoal, but its transparent application is capped: the
# deepest seam remains readable beneath body text and a control outline.
shade = np.clip(shade, -21.0, 5.0)
shade = np.clip(shade - 7.0 * spine, -27.0, 5.0)
dark = np.array([103, 106, 112], dtype=np.uint8)
bright = np.array([255, 255, 253], dtype=np.uint8)
alpha = np.where(shade < 0, -shade / 137.0, shade / 13.0) * 255
# A two-step alpha quantization along graphite veining keeps narrow edges
# smooth (about one RGB step); the brighter, quieter substrate retains four
# steps. The darkest graphite is confined to the thin spine; the capped base
# behind it keeps the rest of the surface quiet.
alpha = np.where(shade < 0, np.minimum(np.round(alpha / 2) * 2, 50), np.round(alpha / 4) * 4)
alpha = np.clip(alpha, 0, 104).astype(np.uint8)
rgb = np.where((shade < 0)[..., None], dark, bright)
rgba = np.dstack([rgb, alpha])
output = Path(__file__).resolve().parents[1] / "public/textures/white-tower.webp"
output.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(rgba).save(output, "WEBP", lossless=True, method=6, exact=True)
print(f"{output.name}: {output.stat().st_size:,} bytes, {SIZE}x{SIZE}, alpha mean {alpha.mean():.2f}")
