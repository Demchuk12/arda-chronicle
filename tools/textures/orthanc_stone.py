"""Rebuild the original Orthanc-inspired UI stone tile (not a film texture).

The Three Hunters see Orthanc's many-faced, black, astonishingly hard,
gleaming stone in The Two Towers, Book III, "The Road to Isengard".
Tolkien gives no geological identification; the honed mineral fabric and
subtle graphite sheen here are a visual interpretation for UI chrome.

This RGBA tile is periodic in both axes, uses a fixed seed, and modulates
the existing graphite base rather than replacing it. No cracks, motifs,
surface photographs, or screen noise. Requires NumPy and Pillow.
"""
from pathlib import Path
import numpy as np
from PIL import Image

N = 512
seed = np.random.default_rng(1923)
y, x = np.mgrid[:N, :N].astype(np.float64) / N


def field(nx, ny, u=x, v=y):
    """Smooth tileable value noise with exact wrapped continuity."""
    values = seed.standard_normal((ny, nx))
    ux = np.mod(u, 1) * nx
    vy = np.mod(v, 1) * ny
    ix = np.floor(ux).astype(int) % nx
    iy = np.floor(vy).astype(int) % ny
    fx, fy = ux % 1, vy % 1
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = values[iy, ix] * (1 - fx) + values[iy, (ix + 1) % nx] * fx
    b = values[(iy + 1) % ny, ix] * (1 - fx) + values[(iy + 1) % ny, (ix + 1) % nx] * fx
    return a * (1 - fy) + b * fy


def unit(a):
    return (a - a.mean()) / max(a.std(), 1e-9)


# Diagonal, distorted lamination on a periodic torus, with irregular
# short mineral streaks at three scales. This is fabric, not marble veins.
warp_x = field(6, 7)
warp_y = field(8, 6)
u = x + y + .055 * warp_x
v = y - x + .045 * warp_y
grain = unit(field(15, 51, u, v))
band = unit(field(13, 27, u, v))
broad = unit(field(11, 13))
mineral = unit(field(22, 17, x + .024*warp_x, y + .021*warp_y))
# Short striations occur only in some of the dark mineral pockets, not
# across a whole tile as an obvious repeated wood-grain / marble pattern.
pockets = np.clip(.48 + .32 * field(10, 11), 0, 1)
lamination = unit((.55 * band + .45 * grain) * pockets)
micro = unit(field(95, 81))
tiny = unit(field(158, 131, x + .022 * warp_y, y + .021 * warp_x))
height = .44 * broad + .26 * mineral + .16 * lamination + .14 * micro
# A tiny satin reflection comes from the directional derivative of the
# actual height field. It does not cast shadows or create relief on controls.
sheen = unit(np.roll(height, 2, 0) - np.roll(height, -2, 0)
             + .35 * (np.roll(height, 2, 1) - np.roll(height, -2, 1)))
signal = .48 * broad + .30 * mineral + .17 * lamination + .17 * sheen + .12 * micro + .05 * tiny
signal = np.clip(signal, -2.1, 2.1) / 2.1

# A translucent neutral mineral wash allows the real surface hierarchy
# (surface, raised and paper) to remain intact. Brightest flecks modify RGB
# by only a handful of values, protecting the typography and icons.
positive = np.maximum(signal, 0)
negative = np.maximum(-signal, 0)
alpha = (2 * np.rint((48 * positive ** .9 + 64 * negative ** .95) / 2)).astype(np.uint8)
rgba = np.empty((N, N, 4), np.uint8)
# A cool-neutral highlight and very dark core, not colored marble.
rgba[..., :3] = np.where((signal >= 0)[..., None], [105, 108, 108], [3, 5, 6]).astype(np.uint8)
rgba[..., 3] = alpha
target = Path(__file__).resolve().parents[2] / 'public' / 'textures' / 'orthanc-stone.webp'
target.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(rgba, 'RGBA').save(target, 'WEBP', lossless=True, method=6, exact=True)
print(f'{target.name}: {target.stat().st_size:,} bytes; {N}x{N}, alpha {alpha.min()}–{alpha.max()}')
