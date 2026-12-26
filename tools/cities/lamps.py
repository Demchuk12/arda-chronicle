"""The Lamps of the Valar and the great trees of the Spring of Arda.

The Silmarillion, chapter 1: Aule wrought two mighty lamps, Varda filled them and Manwe hallowed them; they
stood on high pillars, more lofty far than any mountains of the later days. In the Spring grew mosses,
grasses and great ferns, and trees whose tops were crowned with cloud as if they were living mountains,
their feet wrapped in a green twilight. The shape of the pillars, the stairs and the courts is ours and
follows the Lamps of the map and of the artifact viewer.
"""

import math

import numpy as np

from elven import finial, leaf, slab
from kit import *

COLD = dict(stone=(0.46, 0.51, 0.58), trim=(0.62, 0.66, 0.72), light=(0.30, 0.58, 1.0), core=(0.50, 0.76, 1.0), ribs=8, sides=8, sheen=PLASTER)
WARM = dict(stone=(0.56, 0.45, 0.31), trim=(0.74, 0.50, 0.17), light=(1.0, 0.70, 0.24), core=(1.0, 0.72, 0.30), ribs=12, sides=32, sheen=METAL)


def fluted(c, x, y, rows, color, kind, flutes, deep, turns=1, z=0.0):
    """A pillar turned from (radius, height) rows, with hollows all round."""
    n = flutes * 4
    a = np.linspace(0, TAU, n + 1)
    ring = 1 - deep * np.abs(np.sin(a * flutes / 2)) ** turns
    c.surface(np.stack([np.column_stack([x + r * ring * np.cos(a), y + r * ring * np.sin(a), np.full(n + 1, z + h)]) for r, h in rows]), color, kind, True)


def lamp(c, x, y, z, H, make, fine=True):
    """One Lamp, `H` metres from the ground to the middle of the vessel."""
    stone, trim, cold = make["stone"], make["trim"], make is COLD
    # Steps of dressed stone, each as high as a tower.
    for k, (r, h) in enumerate(((0.132, 0.010), (0.116, 0.020), (0.100, 0.031), (0.086, 0.043), (0.072, 0.057), (0.060, 0.073))):
        low = (0, 0.010, 0.020, 0.031, 0.043, 0.057)[k]
        c.lathe(x, y, [(r * H, z + (low - (0.03 if k == 0 else 0.001)) * H), (r * 0.985 * H, z + h * H - 4), (r * 0.995 * H, z + h * H - 3), (r * 0.995 * H, z + h * H), (r * 0.80 * H, z + h * H)], stone, ASHLAR, make["sides"] if cold else 48, flat=cold)
    t = np.linspace(0, 1, 26 if fine else 12)
    shaft = [((0.0215 + 0.019 * (1 - q) + 0.018 * (1 - q) ** 7) * H, (0.073 + 0.832 * q) * H) for q in t]
    fluted(c, x, y, shaft, stone, PLASTER, 16 if fine else 8, 0.13, z=z)
    for h, r in ((0.10, 0.052), (0.22, 0.0395), (0.37, 0.0365), (0.52, 0.0335), (0.67, 0.0305), (0.80, 0.0275), (0.885, 0.0262)):
        c.lathe(x, y, [(r * 0.94 * H, z + (h - 0.006) * H), (r * 1.06 * H, z + (h - 0.004) * H), (r * 1.08 * H, z + h * H), (r * 1.06 * H, z + (h + 0.004) * H), (r * 0.94 * H, z + (h + 0.006) * H)], trim, make["sheen"], 32 if fine else 16)
    # Petals of stone open under the vessel.
    petals = make["ribs"]
    if fine:
        blossom(c, x, y, z, H, make)
    for k in range(0 if fine else petals):
        b = k * TAU / petals
        long = 1
        wide = TAU / petals * 0.42
        line = [(0.020, 0.890), (0.030, 0.915), (0.046 * long + 0.003, 0.936), (0.066 * long, 0.950), (0.080 * long, 0.972)]
        grid = np.stack([np.stack([np.array([*polar(r * H, b + s * wide * w, x, y), z + (h - 0.006 * abs(s) ** 2) * H]) for s in (-1, -0.5, 0, 0.5, 1)]) for (r, h), w in zip(line, (1, 1, 0.9, 0.55, 0.03))])
        c.surface(grid[:, ::-1][::-1], stone, PLASTER)
        c.surface(grid[::-1], stone, PLASTER)
    c.lathe(x, y, [(0.030 * H, z + 0.905 * H), (0.043 * H, z + 0.935 * H), (0.036 * H, z + 0.947 * H), (0, z + 0.948 * H)], trim, make["sheen"], 24)
    # The vessel, full of light.
    if cold:
        ball = [(0.026, 0.948), (0.044, 0.966), (0.050, 0.995), (0.044, 1.028), (0.024, 1.062), (0, 1.092)]
        cage = [(0.034, 0.944), (0.052, 0.964), (0.060, 0.995), (0.053, 1.031), (0.031, 1.067), (0.010, 1.098), (0.002, 1.150)]
    else:
        q = np.linspace(-1.2, math.pi / 2, 9)
        ball = [(0.055 * math.cos(v), 0.998 + 0.050 * math.sin(v)) for v in q]
        cage = [(0.036, 0.944), (0.057, 0.962), (0.066, 0.992), (0.062, 1.022), (0.044, 1.048), (0.018, 1.066), (0.003, 1.095)]
    if fine:
        light(c, x, y, z, H, make, ball)
    else:
        c.lathe(x, y, [(r * H, z + h * H) for r, h in ball], make["core"], GLOW, 8 if cold else 28, flat=cold)
    for k in range(petals):
        b = k * TAU / petals
        c.tube(spline([(*polar(r * H, b, x, y), z + h * H) for r, h in cage], 0.012 * H), 0.0026 * H, trim, make["sheen"], 6 if fine else 4, 0.0010 * H)
    for h, r in (((0.995, 0.060), (1.031, 0.053)) if cold else ((0.992, 0.066), (1.022, 0.062))):
        c.tube([(*polar(r * H, b, x, y), z + h * H) for b in np.linspace(0, TAU, petals * 3 + 1)], 0.0017 * H, trim, make["sheen"], 5)
    if not fine:
        return
    tracery(c, x, y, z, H, make, cage)
    vines(c, x, y, z, H, make)
    gallery(c, x, y, z, H, make)
    # Light hangs round the vessel like mist.
    rng = own_numbers(x + H, y)
    n = 26
    b, up = rng.uniform(0, TAU, n), rng.uniform(-0.8, 1, n)
    r = 0.085 * np.sqrt(1 - 0.75 * up**2)
    spots = np.column_stack([x + r * H * np.cos(b), y + r * H * np.sin(b), z + (0.998 + (0.075 if cold else 0.052) * up) * H])
    c.sprays(spots, np.column_stack([np.cos(b), np.sin(b), 0.7 + 0 * b]), rng.uniform(0.05, 0.11, n) * H, make["light"], SMOKE, rng.uniform(0, TAU, n), 0.10)


def girth(h):
    """Radius of the shaft at the height `h`, both in parts of the whole height."""
    q = (h - 0.073) / 0.832
    return 0.0215 + 0.019 * (1 - q) + 0.018 * (1 - q) ** 7


def both(c, grid, color, kind):
    """A thin sheet seen from both sides."""
    c.surface(grid, color, kind)
    c.surface(grid[:, ::-1], color, kind)


def blossom(c, x, y, z, H, make):
    """Three whorls of petals that curl outwards, each with a gilded rib and rim."""
    stone, trim, n = np.asarray(make["stone"]), make["trim"], make["ribs"]
    whorls = (
        ([(0.022, 0.888), (0.034, 0.906), (0.050, 0.918), (0.066, 0.923), (0.079, 0.920), (0.087, 0.911)], 0.5, 0.92),
        ([(0.022, 0.892), (0.033, 0.914), (0.048, 0.934), (0.064, 0.948), (0.078, 0.957), (0.090, 0.970), (0.099, 0.972)], 0.0, 1.08),
        ([(0.022, 0.900), (0.034, 0.926), (0.049, 0.942), (0.062, 0.955), (0.071, 0.970), (0.078, 0.986), (0.084, 0.994)], 0.5, 1.2),
    )
    for line, turn, shade in whorls:
        path = spline([(r * H, 0, h * H) for r, h in line], 0.006 * H)
        q = np.linspace(0, 1, len(path))
        wide = 0.47 * np.minimum(1, 1.15 - 0.2 * q) * np.sqrt(np.clip(1 - q**3.2, 0, 1)) * TAU / n
        for k in range(n):
            b = (k + turn) * TAU / n
            sheet = np.stack([np.column_stack([x + path[:, 0] * np.cos(b + s * wide), y + path[:, 0] * np.sin(b + s * wide), z + path[:, 2] + 0.006 * H * s * s]) for s in np.linspace(-1, 1, 7)], 1)
            both(c, sheet, stone * shade, PLASTER)
            c.tube(sheet[::2, 3] - (0, 0, 0.0008 * H), 0.0012 * H, trim, make["sheen"], 4, 0.0005 * H)
            for side in (0, 6):
                c.tube(sheet[2::2, side], 0.0007 * H, trim, make["sheen"], 3, 0.0004 * H)


def light(c, x, y, z, H, make, ball):
    """The vessel itself: a cut crystal in the north, a globe with drifting fire in the south."""
    core, cold = np.asarray(make["core"]), make is COLD
    r, h = (np.array(v) for v in zip(*ball))
    n = 16 if cold else 40
    a = np.linspace(0, TAU, n + 1)
    if cold:
        turn = np.arange(len(r))[:, None] % 2 * TAU / n / 2
        grid = np.stack([x + H * r[:, None] * np.cos(a + turn), y + H * r[:, None] * np.sin(a + turn), np.broadcast_to((z + h * H)[:, None], (len(r), n + 1))], 2)
        for i in range(len(r) - 1):
            for k in range(n):
                tone = core * (0.50, 0.68, 0.95)[(k * 7 + i * 5) % 3]
                c.surface(grid[i : i + 2, k : k + 2], tone, GLOW, flat=True)
        return
    q = np.linspace(-1.2, math.pi / 2, 22)
    swirl = 0.5 + 0.5 * np.sin(a[None] * 3 + 5 * np.sin(q)[:, None] + 1.4 * np.sin(a[None] * 5 - 7 * q[:, None]))
    swirl[:, -1] = swirl[:, 0]
    tone = np.array((0.95, 0.42, 0.06)) + (core - (0.95, 0.42, 0.06)) * swirl[..., None]
    rr, hh = 0.055 * np.cos(q)[:, None], 0.998 + 0.050 * np.sin(q)[:, None]
    grid = np.stack(np.broadcast_arrays(x + H * rr * np.cos(a), y + H * rr * np.sin(a), z + H * hh), 2)
    c.surface(grid, tone, GLOW, True)


def tracery(c, x, y, z, H, make, cage):
    """Pointed arches of metal between the ribs of the cage, stars where they cross, and a crown on top."""
    trim, sheen, n = make["trim"], make["sheen"], make["ribs"]
    r, h = (np.array(v) for v in zip(*cage))
    at = lambda b, q: (*polar(float(np.interp(q, h, r)) * H * 1.01, b, x, y), z + q * H)
    low, high = h[1], h[-3]
    step = TAU / n
    for k in range(n):
        b = k * step
        for side in (-1, 1):
            t = np.linspace(0, 1, 9)
            c.tube([at(b + side * step * (0.5 * u + 0.5 * u**3) * 0.5 + 0 * side, low + (high - low) * (0.52 * u)) for u in t], 0.0011 * H, trim, sheen, 4)
            c.tube([at(b + step / 2 + side * step * 0.5 * math.sin(math.pi * u) * 0.62, low + (high - low) * (0.30 + 0.70 * u)) for u in t], 0.0009 * H, trim, sheen, 4)
        p = at(b, 0.5 * (low + high))
        c.blob(*p, 0.0052 * H, trim, sheen, rough=0, rings=4, sides=8, base=-1)
        # A lantern hangs from every petal.
        q = polar(0.0965 * H, b, x, y)
        c.tube([(*q, z + 0.972 * H), (*q, z + 0.968 * H)], 0.0004 * H, trim, sheen, 3)
        c.lathe(*q, [(0, z + 0.955 * H), (0.0024 * H, z + 0.960 * H), (0.0017 * H, z + 0.966 * H), (0, z + 0.9685 * H)], make["core"], GLOW, 6)
    top = z + h[-1] * H
    if make is COLD:
        for k in range(4):
            b = k * TAU / 8
            for lean in (0, math.pi / 4, math.pi / 2, 3 * math.pi / 4) if k == 0 else ():
                d = np.array([math.cos(b) * math.cos(lean), math.sin(b) * math.cos(lean), math.sin(lean)])
                long = (0.026 if lean in (0, math.pi / 2) else 0.015) * H
                for s in (-1, 1):
                    c.tube([(x, y, top), tuple(np.array([x, y, top]) + s * d * long)], 0.0030 * H, trim, sheen, 4, 0.0001 * H, True)
        c.blob(x, y, top, 0.0045 * H, make["core"], GLOW, rough=0, rings=4, sides=8, base=-1)
    else:
        c.blob(x, y, top + 0.004 * H, 0.0065 * H, trim, sheen, rough=0, rings=6, sides=12, base=-1)
        for k in range(12):
            b = k * TAU / 12
            bend = [(*polar(0.0055 * H, b, x, y), top + 0.004 * H), (*polar(0.011 * H, b + 0.12, x, y), top + 0.010 * H), (*polar((0.019 if k % 2 else 0.014) * H, b - 0.05, x, y), top + (0.013 if k % 2 else 0.020) * H)]
            c.tube(bend, 0.0011 * H, trim, sheen, 4, 0.0001 * H)


def vines(c, x, y, z, H, make):
    """Two vines of metal climb the pillar from the foot to the petals, in honour of Yavanna's seeds."""
    trim, sheen = make["trim"], make["sheen"]
    n = 150
    for s in range(3):
        t = np.linspace(0, 1, n)
        up = 0.082 + 0.795 * t
        b = s * TAU / 3 + TAU * 3.2 * t
        r = girth(up) * 1.03
        c.tube(np.column_stack([x + r * H * np.cos(b), y + r * H * np.sin(b), z + up * H]), 0.0019 * H, trim, sheen, 5, 0.0010 * H)
        for k in range(2, n - 1, 2):
            side = 1 if k % 4 else -1
            size = (0.0165 - 0.006 * t[k]) * H
            rise = np.linspace(0, 1, 5)
            wide = np.sin(math.pi * rise**0.75) * size * 0.30
            lift = 1 + 0.05 * np.sin(math.pi * rise)
            middle = np.column_stack([b[k] + 0.8 * rise * size / (r[k] * H) * 0.55, up[k] * H + side * rise * size])
            row = lambda e: np.column_stack([x + r[k] * H * lift * np.cos(middle[:, 0] + e * wide / (r[k] * H)), y + r[k] * H * lift * np.sin(middle[:, 0] + e * wide / (r[k] * H)), z + middle[:, 1]])
            sheet = np.stack([row(-1), row(0) + 0.0, row(1)], 1)
            c.surface(sheet if side > 0 else sheet[:, ::-1], np.asarray(trim) * (0.86 if k % 6 else 1.1), sheen)


def gallery(c, x, y, z, H, make):
    """A walk with a balustrade under the petals, carried on brackets."""
    stone, trim = np.asarray(make["stone"]), make["trim"]
    r, h = 0.0335, 0.862
    c.lathe(x, y, [(girth(0.835) * H, z + 0.835 * H), (r * 0.86 * H, z + 0.850 * H), (r * H, z + (h - 0.005) * H), (r * H, z + h * H), (0.022 * H, z + h * H)], stone * 1.1, PLASTER, 48)
    for k in range(24):
        b = k * TAU / 24
        c.tube([(*polar(girth(0.815) * H, b, x, y), z + 0.812 * H), (*polar(0.027 * H, b, x, y), z + 0.834 * H), (*polar(r * 0.97 * H, b, x, y), z + 0.856 * H)], 0.0011 * H, trim, make["sheen"], 4)
    for k in range(48):
        c.lathe(*polar(r * 0.97 * H, k * TAU / 48, x, y), [(0.00055 * H, z + h * H), (0.0008 * H, z + (h + 0.0018) * H), (0.00035 * H, z + (h + 0.0044) * H)], trim, make["sheen"], 4)
    ring = np.linspace(0, TAU, 49)
    c.tube(np.column_stack([x + r * 0.97 * H * np.cos(ring), y + r * 0.97 * H * np.sin(ring), np.full(49, z + (h + 0.0046) * H)]), 0.0006 * H, trim, make["sheen"], 4)


def figure(c, x, y, z, a, h, color, lamp_light, trim, sheen):
    """A robed figure that lifts a light in both hands. Whom it shows is left open."""
    n = 28
    t = np.linspace(0, TAU, n + 1) + a
    fold = 1 + 0.10 * np.cos((t - a) * 7)
    fold[-1] = fold[0]
    rows = []
    for q, deep, wide in ((0, 0.150, 0.185), (0.05, 0.135, 0.165), (0.30, 0.100, 0.120), (0.50, 0.080, 0.096), (0.62, 0.090, 0.118), (0.74, 0.092, 0.150), (0.79, 0.060, 0.105), (0.82, 0.034, 0.040), (0.85, 0.032, 0.034)):
        f = 1 + (fold - 1) * max(0, 1 - q / 0.72)
        u, v = h * deep * f * np.cos(t - a), h * wide * f * np.sin(t - a)
        rows.append(np.column_stack([x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a), np.full(n + 1, z + q * h)]))
    c.surface(np.stack(rows), color, PLASTER, True)
    c.blob(x, y, z + 0.905 * h, 0.058 * h, color, PLASTER, 1.25, 0, 6, 10, base=-1)
    put = lambda u, v, q: (x + h * (u * math.cos(a) - v * math.sin(a)), y + h * (u * math.sin(a) + v * math.cos(a)), z + q * h)
    # Hair or hood falls behind, sleeves hang from the lifted arms.
    c.tube([put(-0.030, 0, 0.955), put(-0.070, 0, 0.88), put(-0.082, 0, 0.74), put(-0.088, 0, 0.55)], 0.062 * h, np.asarray(color) * 0.93, PLASTER, 7, 0.035 * h)
    for s in (-1, 1):
        c.tube([put(0, s * 0.125, 0.755), put(0.085, s * 0.150, 0.70), put(0.165, s * 0.085, 0.86), put(0.180, s * 0.040, 0.96)], 0.036 * h, color, PLASTER, 6, 0.018 * h)
        sleeve = np.array([[put(0.085, s * 0.150, 0.70), put(0.125, s * 0.118, 0.78), put(0.165, s * 0.085, 0.86)], [put(0.075, s * 0.165, 0.42), put(0.110, s * 0.135, 0.50), put(0.160, s * 0.090, 0.80)]])
        both(c, sleeve, color, PLASTER)
    if lamp_light is not None:
        c.blob(*put(0.185, 0, 1.015), 0.050 * h, lamp_light, GLOW, rough=0, rings=5, sides=8, base=-1)
    ring = np.linspace(0, TAU, 17)
    c.tube([put(-0.035, 0.098 * math.cos(v), 0.92 + 0.098 * math.sin(v)) for v in ring], 0.007 * h, trim, sheen, 4)


def person(c, x, y, z, a, h, robe, hair=(0.16, 0.10, 0.06), skin=(0.50, 0.36, 0.27)):
    """Someone seen from afar: a robe, arms and a head."""
    c.lathe(x, y, [(0.17 * h, z), (0.10 * h, z + 0.42 * h), (0.13 * h, z + 0.74 * h), (0.035 * h, z + 0.84 * h)], robe, PLASTER, 7)
    c.blob(x, y, z + 0.92 * h, 0.075 * h, skin, PLASTER, 1.2, 0, 3, 6, base=-1)
    c.blob(*polar(-0.025 * h, a, x, y), z + 0.94 * h, 0.082 * h, hair, PLASTER, 1.15, 0, 3, 6, base=-0.4)
    for s in (-1, 1):
        q = polar(s * 0.12 * h, a + math.pi / 2, x, y)
        c.tube([(*q, z + 0.76 * h), (*polar(0.03 * h, a, *q), z + 0.58 * h), (*polar(0.14 * h, a, *q), z + 0.50 * h)], 0.032 * h, robe, PLASTER, 4, 0.02 * h)


ROBES = ((0.62, 0.61, 0.58), (0.10, 0.20, 0.44), (0.50, 0.35, 0.10), (0.12, 0.27, 0.11), (0.42, 0.10, 0.08), (0.36, 0.42, 0.50), (0.30, 0.15, 0.36))


def crowd(c, rng, spots, robes=ROBES, h=1.8):
    """People at (x, y, a) places on the drawn ground, or at (x, y, a, z)."""
    for p in spots:
        x, y, a = p[:3]
        fair = rng.random() < 0.4
        person(c, x, y, p[3] if len(p) > 3 else c.at(x, y), a, h * rng.uniform(0.92, 1.08), c.tint(robes[int(rng.integers(0, len(robes)))], 0.15), (0.46, 0.33, 0.12) if fair else (0.07, 0.05, 0.04))


def lying(c, x, y, z, a, h, robe, hair=(0.16, 0.10, 0.06), skin=(0.50, 0.36, 0.27)):
    """Someone asleep on the ground, the head towards `a`."""
    at = lambda u, v, up: (*polar(v * h, a + math.pi / 2, *polar(u * h, a, x, y)), z + up * h)
    c.tube([at(-0.50, 0, 0.05), at(-0.22, 0.02, 0.09), at(0.08, 0, 0.09), at(0.30, 0, 0.08)], 0.10 * h, robe, PLASTER, 6, 0.09 * h)
    c.blob(*at(0.42, 0, 0.08), 0.075 * h, skin, PLASTER, 1.1, 0, 3, 6, base=-1)
    c.blob(*at(0.46, 0, 0.07), 0.088 * h, hair, PLASTER, 0.9, 0, 3, 6, base=-1)
    c.tube([at(0.24, 0.10, 0.08), at(0.10, 0.17, 0.05), at(0.16, 0.05, 0.17)], 0.03 * h, robe, PLASTER, 4, 0.02 * h)


def dwarf(c, x, y, z, a, rng, h=1.35):
    """A Dwarf in a hood, with a long beard."""
    robe = c.tint(((0.30, 0.10, 0.06), (0.10, 0.16, 0.30), (0.32, 0.24, 0.09), (0.12, 0.20, 0.12))[int(rng.integers(4))], 0.15)
    person(c, x, y, z, a, h, robe, robe)
    c.lathe(x, y, [(0.25 * h, z), (0.20 * h, z + 0.45 * h), (0.19 * h, z + 0.74 * h), (0.06 * h, z + 0.84 * h)], robe, PLASTER, 8)
    q = polar(0.11 * h, a, x, y)
    c.lathe(*q, [(0.015 * h, z + 0.46 * h), (0.09 * h, z + 0.72 * h), (0.07 * h, z + 0.88 * h), (0, z + 0.90 * h)], c.tint(((0.32, 0.16, 0.06), (0.09, 0.06, 0.04), (0.52, 0.50, 0.47))[int(rng.integers(3))], 0.1), PLASTER, 6)


def rider(c, x, y, z, a, s, rng, coat, robe, hair=(0.16, 0.10, 0.06), h=None):
    """A horse `s` metres high at the shoulder with someone in the saddle."""
    beast(c, x, y, z, a, s, "horse", rng, coat, graze=False)
    # A riding horse has a deeper chest and heavier quarters than the wild ones.
    loft(c, x, y, z, a, s, [(-0.55, 0.82, 0.02, 0.02), (-0.46, 0.82, 0.13, 0.17), (-0.24, 0.80, 0.15, 0.18), (0.08, 0.78, 0.155, 0.19), (0.30, 0.82, 0.145, 0.20), (0.44, 0.90, 0.08, 0.13)], coat)
    h = h or s * 1.18
    q = polar(-0.02 * s, a, x, y)
    c.box(*q, a, 0.42 * s, 0.34 * s, z + 0.80 * s, z + 0.985 * s, np.multiply(robe, 0.6), PLASTER)
    person(c, *q, z + 0.96 * s - 0.30 * h, a, h, robe, hair)
    for v in (-1, 1):
        p = polar(v * 0.17 * s, a + math.pi / 2, *q)
        c.tube([(*p, z + 0.94 * s), (*polar(0.16 * s, a, *polar(v * 0.03 * s, a + math.pi / 2, *p)), z + 0.72 * s), (*polar(0.10 * s, a, *p), z + 0.45 * s)], 0.055 * s, np.multiply(robe, 0.7), PLASTER, 5, 0.035 * s)


def eagle(c, x, y, z, a, s, bank, lift, coat=(0.20, 0.145, 0.085)):
    """An eagle on the wing; one wing is `1.15 * s` long."""
    d = np.array([math.cos(a), math.sin(a), 0.0])
    side = np.array([-math.sin(a) * math.cos(bank), math.cos(a) * math.cos(bank), math.sin(bank)])
    m = np.array([x, y, z])
    c.tube([m - d * s * 0.55, m, m + d * s * 0.42, m + d * s * 0.58], s * 0.10, coat, PLASTER, 6, s * 0.03)
    for w in (-1, 1):
        rows = []
        for t, chord, back in ((0.05, 0.40, 0.0), (0.45, 0.42, -0.06), (0.8, 0.34, 0.06), (1.15, 0.12, 0.22)):
            p = m + side * w * s * t + np.array([0, 0, s * lift * math.sin(t * 2.2)])
            rows.append(np.stack([p + d * s * (0.18 - back), p - d * s * (chord - 0.18 + back)]))
        g = np.stack(rows)
        c.surface(g, coat, PLASTER)
        c.surface(g[::-1], np.multiply(coat, 1.35), PLASTER)
    tail = np.stack([np.stack([m - d * s * 0.45 - side * s * 0.06, m - d * s * 0.45 + side * s * 0.06]), np.stack([m - d * s * 0.95 - side * s * 0.2, m - d * s * 0.95 + side * s * 0.2])])
    c.surface(tail, coat, PLASTER)
    c.surface(tail[::-1], coat, PLASTER)


def table(c, x, y, a, l, z, rng, cloth=(0.66, 0.63, 0.55), trim=(0.52, 0.36, 0.09), seats=True):
    """A long table under a cloth, laid with dishes, cups, fruit and lights, with benches."""
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(u, a, x, y))
    c.box(x, y, a, l, 1.7, z + 0.10, z + 0.98, cloth, PLASTER)
    c.box(x, y, a, l + 0.04, 1.74, z + 0.10, z + 0.22, trim, PLASTER, top=False)
    c.box(x, y, a, l + 0.02, 0.5, z + 0.9, z + 1.0, trim, PLASTER)
    for u in np.arange(-l / 2 + 0.6, l / 2 - 0.4, 1.25):
        for s in (-1, 1):
            c.lathe(*put(u, s * 0.58), [(0.10, z + 0.98), (0.21, z + 1.03), (0.0, z + 1.02)], (0.70, 0.68, 0.62), PLASTER, 7)
            c.lathe(*put(u + 0.34, s * 0.5), [(0.06, z + 0.98), (0.02, z + 1.08), (0.075, z + 1.24), (0, z + 1.20)], (0.62, 0.44, 0.14), METAL, 6)
        sort = rng.integers(0, 4)
        q = put(u + 0.2, 0)
        if sort == 0:
            c.lathe(*q, [(0.10, z + 1.0), (0.32, z + 1.13), (0, z + 1.10)], (0.62, 0.44, 0.14), METAL, 8)
            for k in range(6):
                b = k * TAU / 5
                c.blob(*(polar(0.16, b, *q) if k < 5 else q), z + (1.2 if k < 5 else 1.32), 0.105, ((0.52, 0.07, 0.05), (0.30, 0.42, 0.08), (0.62, 0.30, 0.05))[k % 3], PLASTER, 1, 0, 3, 6, base=-1)
        elif sort == 1:
            c.blob(*q, z + 1.0, 0.24, (0.46, 0.27, 0.10), PLASTER, 0.8, 0.05, 3, 7, base=0)
        elif sort == 2:
            c.lathe(*q, [(0.12, z + 1.0), (0.05, z + 1.05), (0.04, z + 1.35), (0.16, z + 1.42), (0, z + 1.42)], (0.62, 0.44, 0.14), METAL, 6)
            c.blob(*q, z + 1.52, 0.09, (0.95, 0.60, 0.18), GLOW, 1.6, 0, 3, 5, base=-1)
        else:
            c.lathe(*q, [(0.12, z + 1.0), (0.17, z + 1.18), (0.05, z + 1.36), (0.10, z + 1.48), (0, z + 1.46)], (0.42, 0.47, 0.52), METAL, 7)
    if seats:
        for s in (-1, 1):
            c.box(*put(0, s * 1.55), a, l * 0.96, 0.5, z + 0.38, z + 0.50, (0.30, 0.20, 0.10), TIMBER)
            for u in np.linspace(-l * 0.42, l * 0.42, 4):
                c.box(*put(u, s * 1.55), a, 0.14, 0.42, z, z + 0.38, (0.26, 0.17, 0.09), TIMBER)


def fountain(c, x, y, z, r, stone):
    """Three bowls one above another with falling water."""
    water = (0.06, 0.16, 0.20)
    c.lathe(x, y, [(r * 1.12, z - 1), (r * 1.12, z + 0.5), (r, z + 0.9), (r * 0.9, z + 0.9), (r * 0.88, z + 0.3)], stone, ASHLAR, 24)
    c.lathe(x, y, [(r * 0.9, z + 0.6), (0, z + 0.6)], water, WATER, 24)
    for q, h in ((0.50, 0.42), (0.27, 0.78)):
        c.lathe(x, y, [(r * 0.09, z + r * (h - 0.4)), (r * 0.06, z + r * (h - 0.1)), (r * q, z + r * h), (r * q * 0.92, z + r * h), (r * q * 0.3, z + r * (h - 0.05))], stone, PLASTER, 18)
        c.lathe(x, y, [(r * q * 0.92, z + r * h - 0.03), (0, z + r * h - 0.03)], water, WATER, 18)
        n = 9
        t = np.linspace(0, 1, 5)
        for k in range(n):
            a = k * TAU / n
            c.tube([(*polar(r * (q * 0.95 + 0.16 * s), a, x, y), z + r * h - (r * 0.36) * s**2) for s in t], r * 0.013, (0.55, 0.64, 0.68), PLASTER, 4)
    finial(c, x, y, z + r * 0.78, r * 0.5)


FLOWERS = ((0.62, 0.10, 0.12), (0.74, 0.70, 0.62), (0.66, 0.44, 0.07), (0.30, 0.22, 0.56), (0.70, 0.34, 0.42))


def parterre(c, x, y, r, rng, stone, water=True, lift=0.12):
    """A round garden: four beds of flowers behind low hedges, paths between them, a fountain or a lit tree in the middle."""
    at = lambda q, a, h: (*(p := polar(q, a, x, y)), c.at(*p) + h)
    hedge = (0.055, 0.115, 0.030)
    for k in range(4):
        a0, a1 = k * TAU / 4 + 0.16, (k + 1) * TAU / 4 - 0.16
        for n, (q0, q1) in enumerate(((0.36, 0.60), (0.66, 0.96))):
            turn = np.linspace(a0, a1, 9)
            tone = FLOWERS[(k + 2 * n) % 5]
            mid = (q0 + q1) / 2 * r
            wide = (q1 - q0) / 2 * r
            rows = [[at(mid + wide * s, a, h) for a in turn] for s, h in ((-1, 0.05), (-0.8, 0.45), (0, 0.62), (0.8, 0.45), (1, 0.05))]
            c.surface(np.array(rows)[::-1], np.multiply(tone, 0.55) + np.multiply(hedge, 0.5), PLASTER)
            with c.spare():
                for _ in range(int(9 * wide)):
                    q = at(mid + wide * rng.uniform(-0.8, 0.8), rng.uniform(a0, a1), 0.58)
                    c.blob(*q, rng.uniform(0.22, 0.42), c.tint(tone, 0.2), PLASTER, 0.7, 0.2, 2, 5, base=0)
            edge = [at((q0 - 0.012) * r, a, 0.4) for a in turn] + [at((q1 + 0.012) * r, a, 0.4) for a in turn[::-1]]
            c.tube([*edge, edge[0]], 0.42, hedge, PLASTER, 5)
        q = polar(r * 0.98, k * TAU / 4 + TAU / 8, x, y)
        z = c.at(*q)
        c.lathe(*q, [(0.7, z), (0.45, z + 0.5), (0.5, z + 0.9), (0.85, z + 1.4), (0, z + 1.3)], stone, PLASTER, 9)
        c.blob(*q, z + 1.6, 0.8, tone, PLASTER, 0.8, 0.25, 3, 7, base=-0.2)
        c.road([polar(r * 0.30, k * TAU / 4, x, y), polar(r * 0.66, k * TAU / 4, x, y), polar(r * 1.06, k * TAU / 4, x, y)], r * 0.16, stone, lift=lift)
    if water:
        fountain(c, x, y, c.at(x, y), r * 0.22, stone)


def star(c, x, y, z, a, r):
    """A star of eight rays, the device of the house in the plainest form."""
    side, up = np.array([-math.sin(a), math.cos(a), 0]), np.array([0, 0, 1.0])
    m = np.array([*polar(0.5, a, x, y), z])
    for k in range(8):
        b = k * TAU / 8
        long = r if k % 2 == 0 else r * 0.62
        ray = lambda q, t: m + side * q * math.cos(t) + up * q * math.sin(t)
        tone = (0.80, 0.52, 0.12) if k % 2 == 0 else (0.72, 0.70, 0.66)
        c.face([m + np.array([*polar(0.35, a), 0]), ray(r * 0.20, b - TAU / 16), ray(long, b), ray(r * 0.20, b + TAU / 16)], tone, METAL)


def guard(c, x, y, z, a, cloak=None):
    """A tall Elf in mail with a spear, a crested helm and a long shield; without a cloak colour he bears the star of Feanor."""
    ours, cloak = cloak is None, cloak or (0.36, 0.045, 0.030)
    steel = (0.40, 0.42, 0.46)
    c.lathe(x, y, [(0.30, z), (0.20, z + 0.9), (0.26, z + 1.5), (0.08, z + 1.72)], cloak, PLASTER, 8)
    c.lathe(x, y, [(0.27, z + 0.95), (0.29, z + 1.5), (0.09, z + 1.74)], steel, METAL, 8)
    c.lathe(x, y, [(0.13, z + 1.70), (0.15, z + 1.86), (0.10, z + 2.00), (0.0, z + 2.32)], steel, METAL, 8)
    q = polar(0.42, a - 1.2, x, y)
    c.tube([(*q, z), (*q, z + 3.1)], 0.030, (0.22, 0.14, 0.07), TIMBER, 5)
    c.lathe(*q, [(0.02, z + 3.0), (0.07, z + 3.15), (0, z + 3.5)], steel, METAL, 5)
    p = polar(0.40, a + 0.9, x, y)
    slab(c, *p, z + 0.35, a, leaf(0.34, 1.35), 0.07, cloak, METAL)
    if ours:
        star(c, *polar(-0.44, a, *p), z + 0.95, a, 0.24)


def cart(c, x, y, z, a, rng):
    wood = (0.27, 0.175, 0.09)
    at = lambda u, v, h: (*polar(v, a + math.pi / 2, *polar(u, a, x, y)), z + h)
    c.box(x, y, a, 3.6, 1.8, z + 0.95, z + 1.1, wood, TIMBER)
    for s in (-1, 1):
        c.box(*at(0, s * 0.88, 0)[:2], a, 3.6, 0.1, z + 1.1, z + 1.7, wood, TIMBER)
        c.tube([at(1.7, s * 0.6, 1.0), at(4.2, s * 0.5, 0.9)], 0.07, wood, TIMBER, 5)
        rim = np.linspace(0, TAU, 17)
        c.tube([at(-0.3 + 0.75 * math.cos(t), s * 1.08, 0.78 + 0.75 * math.sin(t)) for t in rim], 0.08, wood, TIMBER, 5)
        for t in rim[:-1:2]:
            c.tube([at(-0.3, s * 1.08, 0.78), at(-0.3 + 0.75 * math.cos(t), s * 1.08, 0.78 + 0.75 * math.sin(t))], 0.04, wood, TIMBER, 4)
    for _ in range(9):
        q = at(rng.uniform(-1.4, 1.4), rng.uniform(-0.5, 0.5), 0)
        c.blob(q[0], q[1], z + 1.4 + rng.uniform(0, 0.4), rng.uniform(0.28, 0.42), c.tint((0.38, 0.30, 0.18), 0.25), PLASTER, 0.8, 0.15, 3, 6, base=-1)


def stall(c, x, y, z, a, rng, cloth):
    """An awning over a bench of work: ingots, vessels and blades."""
    at = lambda u, v, h: (*polar(v, a + math.pi / 2, *polar(u, a, x, y)), z + h)
    for u in (-3, 3):
        for v, h in ((-1.8, 2.6), (1.8, 3.6)):
            c.tube([at(u, v, 0), at(u, v, h)], 0.10, (0.26, 0.17, 0.09), TIMBER, 5)
    v = np.linspace(-2.3, 2.1, 6)
    for k in range(8):
        u0, u1 = -3.4 + 0.85 * k, -3.4 + 0.85 * (k + 1)
        g = np.array([[at(u, w, 3.15 + 0.23 * w - 0.10 * math.sin((w + 2.3) / 4.4 * math.pi)) for u in (u0, u1)] for w in v])
        both(c, g, cloth if k % 2 else (0.50, 0.47, 0.41), PLASTER)
    c.box(*at(0, -0.6, 0)[:2], a, 5.4, 1.2, z, z + 0.95, (0.28, 0.19, 0.10), TIMBER)
    for u in np.linspace(-2.3, 2.3, 8):
        q = at(u, -0.6 + rng.uniform(-0.25, 0.25), 0)[:2]
        sort = rng.integers(0, 3)
        if sort == 0:
            c.lathe(*q, [(0.10, z + 0.95), (0.22, z + 1.15), (0.09, z + 1.38), (0.15, z + 1.5), (0, z + 1.48)], (0.42, 0.20, 0.09), METAL, 8)
        elif sort == 1:
            c.box(*q, a + rng.uniform(-0.5, 0.5), 0.5, 0.2, z + 0.95, z + 1.1, (0.62, 0.44, 0.14), METAL)
        else:
            c.box(*q, a + rng.uniform(-0.8, 0.8), 1.1, 0.08, z + 0.95, z + 1.0, (0.44, 0.46, 0.50), METAL)


def loft(c, x, y, z, a, s, rows, color, sides=8):
    """A body drawn through ovals along its length: (forward, height, half width, half height) in units of `s`."""
    p = np.asarray(rows, float)
    d = np.gradient(p[:, :2], axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    t = -np.linspace(0, TAU, sides + 1)
    side = -np.cos(t)[None] * p[:, 2:3]
    up = np.sin(t)[None] * p[:, 3:4]
    u = p[:, :1] - d[:, 1:] * up
    h = p[:, 1:2] + d[:, :1] * up
    g = np.stack([x + s * (u * math.cos(a) - side * math.sin(a)), y + s * (u * math.sin(a) + side * math.cos(a)), z + s * h], 2)
    c.surface(g, color, PLASTER, True)


def beast(c, x, y, z, a, s, sort, rng, coat, graze=True):
    """One of the first beasts, `s` metres high at the shoulder: an elk, a horse, a wild ox or an elephant."""
    put = lambda u, v, h: (*polar(u * s, a, *polar(v * s, a + math.pi / 2, x, y)), z + h * s)
    coat = np.asarray(coat)
    grazing = graze and sort != "elephant" and rng.random() < 0.4
    if sort == "elephant":
        loft(c, x, y, z, a, s, [(-0.72, 0.66, 0.02, 0.02), (-0.66, 0.68, 0.17, 0.22), (-0.35, 0.72, 0.26, 0.31), (0.05, 0.72, 0.28, 0.32), (0.38, 0.75, 0.24, 0.27), (0.55, 0.82, 0.16, 0.20)], coat)
        loft(c, x, y, z, a, s, [(0.42, 0.86, 0.10, 0.14), (0.58, 0.95, 0.16, 0.19), (0.74, 0.93, 0.14, 0.17), (0.84, 0.82, 0.08, 0.10), (0.90, 0.60, 0.055, 0.055), (0.90, 0.36, 0.042, 0.042), (0.95, 0.14, 0.032, 0.032), (1.05, 0.08, 0.022, 0.022)], coat)
        for v in (-1, 1):
            ear = np.array([[put(0.52, v * 0.14, 1.05), put(0.42, v * 0.32, 1.08), put(0.34, v * 0.40, 0.95)], [put(0.55, v * 0.15, 0.90), put(0.44, v * 0.33, 0.88), put(0.36, v * 0.38, 0.80)], [put(0.55, v * 0.13, 0.74), put(0.48, v * 0.24, 0.66), put(0.44, v * 0.27, 0.66)]])
            both(c, ear, coat * 0.9, PLASTER)
            c.tube([put(0.80, v * 0.08, 0.80), put(0.95, v * 0.13, 0.62), put(1.13, v * 0.13, 0.58), put(1.26, v * 0.09, 0.70)], 0.034 * s, (0.62, 0.57, 0.46), PLASTER, 5, 0.008 * s)
        c.tube([put(-0.71, 0, 0.74), put(-0.78, 0, 0.55), put(-0.76, 0, 0.38)], 0.022 * s, coat, PLASTER, 4, 0.012 * s)
        thick, legs, hoof = 0.095, ((-0.50, 0.15), (0.36, 0.15)), 0.62
    elif sort == "ox":
        loft(c, x, y, z, a, s, [(-0.70, 0.76, 0.02, 0.02), (-0.66, 0.76, 0.14, 0.17), (-0.36, 0.74, 0.20, 0.23), (0.05, 0.74, 0.22, 0.26), (0.36, 0.80, 0.20, 0.28), (0.56, 0.80, 0.13, 0.20)], coat)
        drop = -0.36 if grazing else 0
        loft(c, x, y, z, a, s, [(0.48, 0.80, 0.12, 0.18), (0.68, 0.80 + drop * 0.5, 0.12, 0.15), (0.80, 0.78 + drop, 0.11, 0.12), (0.93, 0.66 + drop, 0.07, 0.08), (0.99, 0.60 + drop, 0.045, 0.05)], coat * 0.85)
        for v in (-1, 1):
            c.tube([put(0.76, v * 0.08, 0.87 + drop), put(0.78, v * 0.24, 0.93 + drop), put(0.84, v * 0.29, 1.08 + drop)], 0.028 * s, (0.50, 0.44, 0.34), PLASTER, 4, 0.004 * s)
        c.tube([put(-0.69, 0, 0.82), put(-0.75, 0, 0.55), put(-0.73, 0, 0.34)], 0.018 * s, coat * 0.7, PLASTER, 3, 0.026 * s)
        thick, legs, hoof = 0.060, ((-0.52, 0.12), (0.36, 0.12)), 0.62
    else:
        loft(c, x, y, z, a, s, [(-0.56, 0.86, 0.02, 0.02), (-0.52, 0.85, 0.10, 0.12), (-0.26, 0.82, 0.13, 0.15), (0.08, 0.80, 0.14, 0.17), (0.32, 0.84, 0.12, 0.16), (0.44, 0.92, 0.07, 0.11)], coat)
        neck = [(0.34, 0.88, 0.08, 0.12), (0.56, 0.72, 0.055, 0.075), (0.72, 0.38, 0.045, 0.055), (0.78, 0.22, 0.055, 0.06), (0.88, 0.08, 0.030, 0.03)] if grazing else [(0.32, 0.88, 0.09, 0.14), (0.50, 1.04, 0.065, 0.095), (0.61, 1.18, 0.052, 0.068), (0.70, 1.23, 0.058, 0.066), (0.80, 1.18, 0.040, 0.044), (0.90, 1.12, 0.026, 0.028)]
        loft(c, x, y, z, a, s, neck, coat * 0.92)
        if sort == "horse":
            c.tube([put(-0.54, 0, 0.92), put(-0.68, 0, 0.72), put(-0.66, 0, 0.36)], 0.045 * s, coat * 0.45, PLASTER, 5, 0.015 * s)
            mane = [(0.36, 1.00), (0.52, 0.80), (0.70, 0.46)] if grazing else [(0.32, 1.02), (0.45, 1.13), (0.60, 1.27)]
            c.tube([put(u, 0, h) for u, h in mane], 0.045 * s, coat * 0.45, PLASTER, 4, 0.02 * s)
        elif rng.random() < 0.5:
            u, h, way = (0.74, 0.30, (0.30, 0.06)) if grazing else (0.66, 1.27, (-0.10, 0.36))
            for v in (-1, 1):
                p = [put(u, v * 0.035, h), put(u + way[0] * 0.5, v * 0.20, h + way[1] * 0.45), put(u + way[0] * 0.6, v * 0.28, h + way[1] * 1.2)]
                c.tube(p, 0.014 * s, (0.42, 0.34, 0.24), PLASTER, 3, 0.006 * s)
                for m in (0.35, 0.7):
                    q = np.array(p[1]) * (1 - m) + np.array(p[2]) * m
                    c.tube([q, q + np.array(put(0.13, v * 0.05, 0.12)) - (x, y, z)], 0.010 * s, (0.42, 0.34, 0.24), PLASTER, 3, 0.003 * s)
        thick, legs, hoof = 0.034, ((-0.42, 0.075), (0.28, 0.075)), 0.74
    for k, (u, v) in enumerate(legs):
        for m in (-1, 1):
            step = rng.uniform(-0.10, 0.10)
            knee = 0.36 if sort != "elephant" else 0.33
            bend = -0.05 if k == 0 else 0.02
            c.tube([put(u, m * v, hoof + 0.12), put(u + bend + step * 0.5, m * v * 1.05, knee), put(u + step, m * v, 0.06), put(u + step + 0.02, m * v, -0.03)], thick * 1.6 * s, coat * 0.88, PLASTER, 5, thick * s)


def stairs_up(c, x, y, z, H, make):
    """Four flights with lamps climb the steps of the foot, and an arcade runs round the third."""
    stone, trim = make["stone"], make["trim"]
    steps = ((0.132, 0.0), (0.116, 0.010), (0.100, 0.020), (0.086, 0.031), (0.072, 0.043), (0.060, 0.057))
    tops = (0.010, 0.020, 0.031, 0.043, 0.057, 0.073)
    for k in range(4):
        b = k * TAU / 4 + math.pi / 4 * 0
        for (r, low), high in zip(steps, tops):
            rise = (high - low) * H
            run = rise * 1.15
            foot = polar(r * H * 0.99 + run, b, x, y)
            c.stairs(*foot, b + math.pi, 46 - 180 * (high - 0.01), z + low * H + (-3 if low == 0 else 0), z + high * H + 0.2, run + 4, np.asarray(stone) * 1.1, 14)
            for s in (-1, 1):
                q = polar(s * (28 - 90 * (high - 0.01)), b + math.pi / 2, *foot)
                c.lathe(*q, [(4, z + low * H - 6), (3, z + low * H + 3), (1.6, z + low * H + 5), (1.2, z + low * H + 20), (3.2, z + low * H + 23), (0, z + low * H + 23)], trim, METAL, 8)
                c.blob(*q, z + low * H + 26, 3.4, make["core"], GLOW, rough=0, rings=4, sides=8, base=-1)
    # Pointed windows in the risers, shrubs on the terraces and figures round the foot of the pillar.
    for k, ((r, low), high) in enumerate(zip(steps[:5], tops)):
        n = 40 - 6 * k
        side = TAU / 8 if make is COLD else TAU / n
        for j in range(n):
            b = (j + 0.5) * TAU / n
            if min(away(b, i * TAU / 4) for i in range(4)) * r * H < 40:
                continue
            face = (math.floor(b / side) + 0.5) * side
            flat = math.cos(TAU / 16) / max(0.2, math.cos(b - face)) if make is COLD else 1.0
            wide, tall = 9, (high - low) * H * 0.62
            c.window(*polar(r * 0.9995 * H * flat, b, x, y), z + low * H + tall * 0.12 + 1, face if make is COLD else b, wide, tall * 0.72, out=1.2, color=np.asarray(make["core"]) * 0.8, frame=1.3, glow=(j * 5 + k) % 3 != 0, pointed=True)
    n = 8 if make is COLD else 12
    for k in range(n):
        b = (k + 0.5) * TAU / n
        if min(away(b, i * TAU / 4) for i in range(4)) < 0.14:
            continue
        q = polar(0.0655 * H, b, x, y)
        c.lathe(*q, [(15, z + 0.0570 * H - 1), (15, z + 0.0570 * H + 7), (12.5, z + 0.0570 * H + 9), (12.5, z + 0.0570 * H + 13), (0, z + 0.0570 * H + 13)], stone, ASHLAR, 12)
        figure(c, *q, z + 0.0570 * H + 13, b, 84, np.asarray(stone) * 1.16, make["core"], trim, make["sheen"])
    # Columns stand round two of the steps.
    for r, low, high, n in ((0.103, 0.0201, 0.0, 64), (0.0745, 0.0431, 0.0, 48)):
        for k in range(n):
            b = (k + 0.5) * TAU / n
            if min(away(b, j * TAU / 4) for j in range(4)) * r * H < 34:
                continue
            q = polar(r * H, b, x, y)
            c.lathe(*q, [(2.6, z + low * H), (1.5, z + low * H + 3), (1.2, z + low * H + 17), (2.4, z + low * H + 20)], np.asarray(stone) * 1.12, PLASTER, 8)
            q2 = polar(r * H, b + TAU / n, x, y)
            if min(away(b + TAU / n, j * TAU / 4) for j in range(4)) * r * H >= 34:
                c.box((q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2, b + TAU / n / 2 + math.pi / 2, math.dist(q, q2) + 0.4, 3.4, z + low * H + 20, z + low * H + 23, np.asarray(stone) * 1.12, PLASTER)


def giant(c, x, y, h, color, trunk=(0.17, 0.12, 0.08), z=None, crowns=46, clouded=True):
    """A tree as high as a hill: roots like ridges, a fluted stock and a crown of many crowns."""
    rng = own_numbers(x, y)
    z = c.at(x, y) if z is None else z
    r = h * 0.052
    a = np.linspace(0, TAU, 25)
    roots = 1 + 0.9 * np.abs(np.cos(a * 3.5 + rng.uniform(0, 6))) ** 2
    roots[-1] = roots[0]
    lean = rng.uniform(-0.05, 0.05, 2) * h
    rows = []
    for t in (-0.03, 0.02, 0.06, 0.14, 0.30, 0.46, 0.60):
        flare = 1 + 1.5 * math.exp(-max(t, 0) / 0.035)
        q = r * (1 - 0.8 * max(t, 0)) * (1 + (roots - 1) * math.exp(-max(t, 0) / 0.07)) * flare ** 0.8
        rows.append(np.column_stack([x + lean[0] * t + q * np.cos(a), y + lean[1] * t + q * np.sin(a), np.full(25, z + h * t)]))
    c.surface(np.stack(rows), trunk, TIMBER, True)
    top = np.array([x + lean[0] * 0.6, y + lean[1] * 0.6, z + 0.55 * h])
    turn = rng.uniform(0, TAU)
    for k in range(crowns):
        # Crowns lie over a flattened ball and leave the lower side open.
        up = -0.35 + 1.33 * (k + 0.5) / crowns
        b = turn + 2.39996 * k
        flat = (1 - 0.92 * max(up, 0) ** 1.7) * rng.uniform(0.72, 1.06)
        size = h * rng.uniform(0.085, 0.125)
        at = np.array([x + 0.36 * h * flat * math.cos(b), y + 0.36 * h * flat * math.sin(b), z + h * (0.52 + 0.42 * up + 0.05 * (1 - flat))])
        if k % 2 == 0:
            c.tube([top - (0, 0, h * rng.uniform(0.02, 0.2)), (top + at) / 2 + (0, 0, -0.03 * h), at - (0, 0, size * 0.4)], r * 0.36, trunk, TIMBER, 5, r * 0.08)
        tone = np.asarray(color) * (0.72 + 0.4 * (up + 0.25)) * rng.uniform(0.88, 1.12)
        c.crown(*at, size, tone, rng, 0.78, int(np.clip(0.02 * size**2, 16, 95)))
    if clouded:
        mist(c, x, y, z + h * rng.uniform(0.72, 0.95), h * 0.42, rng, 5)


def mist(c, x, y, z, reach, rng, count, tone=(0.86, 0.88, 0.90)):
    """Rags of cloud."""
    b, r = rng.uniform(0, TAU, count), reach * np.sqrt(rng.uniform(0.3, 1.2, count))
    spots = np.column_stack([x + r * np.cos(b), y + r * np.sin(b), z + rng.uniform(-0.12, 0.12, count) * reach])
    c.sprays(spots, np.tile((0, 0, 1), (count, 1)), rng.uniform(0.35, 0.65, count) * reach, tone, SMOKE, rng.uniform(0, TAU, count), 0.22)


def fern(c, x, y, h, color, z=None):
    """A great fern: arching fronds from one foot."""
    rng = own_numbers(x, y)
    z = c.at(x, y) if z is None else z
    for k in range(9):
        b = k * TAU / 9 + rng.uniform(-0.2, 0.2)
        t = np.linspace(0, 1, 6)
        reach = h * rng.uniform(0.8, 1.1)
        rib = np.column_stack([x + reach * t * math.cos(b), y + reach * t * math.sin(b), z + h * (1.5 * t - 1.25 * t**2) + 0.1])
        wide = h * 0.17 * np.sin(math.pi * (0.12 + 0.88 * t)) ** 0.8
        side = np.array([-math.sin(b), math.cos(b), 0])
        drop = np.column_stack([0 * t, 0 * t, 0.35 * wide])
        g = np.stack([rib - side * wide[:, None] - drop, rib, rib + side * wide[:, None] - drop])
        tone = np.asarray(color) * rng.uniform(0.8, 1.2)
        c.surface(g, tone, PLASTER)
        c.surface(g[::-1], tone * 0.7, PLASTER)


def stone_mountains(c, x, y, ranges, size):
    """Height of ridges along lines, for the far land."""
    z = 0
    for line, top, wide in ranges:
        d, _ = gap(x, y, line)
        z = np.maximum(z, top * np.maximum(0, 1 - d / wide) ** 1.3 * (0.35 + 1.1 * c.noise.broken(x, y, size, 5)))
    return z
