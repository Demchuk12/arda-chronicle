"""Rebuild the original Orthanc-inspired UI stone tile (not a film texture).

The Three Hunters see Orthanc's many-faced, black, astonishingly hard,
gleaming stone in The Two Towers, Book III, "The Road to Isengard".
Tolkien gives no geological identification; the honed mineral fabric and
subtle graphite sheen and pale mineral veins here are an artistic
interpretation for UI chrome, not a claim about Orthanc's material.

This RGBA tile is periodic in both axes, uses a fixed seed, and modulates
the existing graphite base rather than replacing it. Fine pale inclusions
follow organic branching paths, not open cracks, glowing lines, motifs,
surface photographs or screen noise. Requires NumPy and Pillow.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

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


# Silver-grey mineral seams: two imperfect, oblique parent veins, with
# short tapering forks and intermittently gleaming cores. Draw the actual
# paths at 3x resolution and repeat every tile in both axes before downsampling
# so even a seam that crosses an edge remains truly seamless.
S = 3
core = Image.new('L', (N*S, N*S))
draw = ImageDraw.Draw(core)
vein_rng = np.random.default_rng(8327)


def mineral_curve(points, width, intensity, taper_ends=False):
    points = np.asarray(points, dtype=np.float64)
    span = len(points)-1
    for i, (a, b) in enumerate(zip(points[:-1], points[1:])):
        t = (i+.5)/span
        taper = min(1., 7*t, 7*(1-t)) if taper_ends else 1.
        fine = .77 + .23*np.sin(i*.29) + .12*np.sin(i*.61+1.2)
        size = max(.25, width * taper * fine)
        shade = int(np.clip(intensity*(.82+.16*np.sin(i*.18+1.4)+.13*vein_rng.random())*min(1., .4+2*taper), 0, 255))
        for tx in (-N,0,N):
            for ty in (-N,0,N):
                ax, ay = (a + [tx,ty])*S
                bx, by = (b + [tx,ty])*S
                # A small overlap of round endpoints makes each vein
                # continuous despite natural variations in width.
                w = max(1, round(size*S))
                draw.line((ax, ay, bx, by), fill=shade, width=w)
                r = (w-1)*.5
                draw.ellipse((bx-r, by-r, bx+r, by+r), fill=shade)


def path_a(t):
    return (t, 34 + .57*t + 17*np.sin(t/67+.8) + 7*np.sin(t/22+1.5)
            + 2.3*np.sin(t/7.2) + 1.15*np.sin(t/3.3+1.7))


def path_b(t):
    return (t, 386 - .33*t + 21*np.sin(t/83+.6) + 5*np.sin(t/20.3)
            + 1.6*np.sin(t/6.8) + .95*np.sin(t/3.7+.9))


# The seams are purposefully asymmetrical and not perfectly straight.
mineral_curve([path_a(t) for t in np.arange(-80, 595, 3)], 2.70, 255)
mineral_curve([path_b(t) for t in np.arange(-50, 570, 3)], 1.82, 230)
for anchor, length, rise, path, width in [
    (104, 94, -28, path_a, 1.24),
    (257, 112, 34, path_a, 1.30),
    (406, 66, -26, path_a, .92),
    (59, 135, -33, path_b, 1.10),
    (327, 96, 46, path_b, 1.18),
]:
    px, py = path(anchor)
    points = []
    for t in np.linspace(0, 1, 34):
        x0, y0 = path(px + length*t)
        # Start at the parent smoothly, spread, then fade into the grain.
        points.append((x0, y0 + rise*t**1.15 + 5*np.sin(t*3.8)*t))
    mineral_curve(points, width, 211, True)
# A short independent, pale inclusion in the opposite shoulder, not a
# tiled grid of fractures.
mineral_curve([(205+152*t, 19+31*t+8*np.sin(t*4.8)+2*np.sin(t*19))
               for t in np.linspace(0, 1, 48)], 1.18, 212, True)

# Use a padded copy from the periodic raster to keep the gentle outer
# mineral halo seamless too (Pillow blur itself is not toroidal).
mask = np.asarray(core.resize((N,N), Image.Resampling.LANCZOS), dtype=np.uint8)
padded = np.pad(mask, 10, mode='wrap')
halo = np.asarray(Image.fromarray(padded, 'L').filter(ImageFilter.GaussianBlur(1.35)), dtype=float)[10:-10,10:-10]/255
mineral_mask = np.clip(mask.astype(float)/255 + .30*halo, 0, 1)

# The source mineral is pale pearl-grey, but the UI still has to be read.
# Cap its *composited* result against the lightest dark raised graphite
# surface. This preserves normal text above WCAG AA and control outlines above 3:1,
# unlike literal white streaks running behind labels.
base_a = rgba[..., 3].astype(float)/255
base_rgb = rgba[..., :3].astype(float)
raised = np.array([43, 46, 47.], dtype=float)
current = base_rgb*base_a[...,None] + raised*(1-base_a[...,None])
silver = np.array([218., 217., 205.], dtype=float)
cap = np.array([67.8, 68., 67.], dtype=float)
available = np.clip(np.min((cap-current)/(silver-current), axis=2),0,1)
vein_a = available * mineral_mask
new_a = base_a*(1-vein_a) + vein_a
new_color = np.divide(base_rgb*base_a[...,None]*(1-vein_a[...,None]) + silver*vein_a[...,None],
                      new_a[...,None], out=base_rgb.copy(), where=new_a[...,None]>1e-9)
rgba[..., :3] = np.rint(new_color).astype(np.uint8)
rgba[..., 3] = np.rint(new_a*255).astype(np.uint8)
target = Path(__file__).resolve().parents[2] / 'public' / 'textures' / 'orthanc-stone.webp'
target.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(rgba, 'RGBA').save(target, 'WEBP', lossless=True, method=6, exact=True)
print(f'{target.name}: {target.stat().st_size:,} bytes; {N}x{N}, alpha {rgba[...,3].min()}–{rgba[...,3].max()}')
