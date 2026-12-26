"""The Lamps of the Valar and the great trees of the Spring of Arda.

The Silmarillion, chapter 1: Aule wrought two mighty lamps, Varda filled them and Manwe hallowed them; they
stood on high pillars, more lofty far than any mountains of the later days. In the Spring grew mosses,
grasses and great ferns, and trees whose tops were crowned with cloud as if they were living mountains,
their feet wrapped in a green twilight. The shape of the pillars, the stairs and the courts is ours and
follows the Lamps of the map and of the artifact viewer.
"""

import math

import numpy as np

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
    for k in range(petals * (2 if fine else 1)):
        b = k * TAU / petals / (2 if fine else 1)
        long = 1 if k % 2 == 0 or not fine else 0.8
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
    c.lathe(x, y, [(r * H, z + h * H) for r, h in ball], make["core"], GLOW, 8 if cold else 28, flat=cold)
    for k in range(petals):
        b = k * TAU / petals
        c.tube(spline([(*polar(r * H, b, x, y), z + h * H) for r, h in cage], 0.012 * H), 0.0026 * H, trim, make["sheen"], 6 if fine else 4, 0.0010 * H)
    for h, r in (((0.995, 0.060), (1.031, 0.053)) if cold else ((0.992, 0.066), (1.022, 0.062))):
        c.tube([(*polar(r * H, b, x, y), z + h * H) for b in np.linspace(0, TAU, petals * 3 + 1)], 0.0017 * H, trim, make["sheen"], 5)
    if not fine:
        return
    # Light hangs round the vessel like mist.
    rng = own_numbers(x + H, y)
    n = 26
    b, up = rng.uniform(0, TAU, n), rng.uniform(-0.8, 1, n)
    r = 0.085 * np.sqrt(1 - 0.75 * up**2)
    spots = np.column_stack([x + r * H * np.cos(b), y + r * H * np.sin(b), z + (0.998 + (0.075 if cold else 0.052) * up) * H])
    c.sprays(spots, np.column_stack([np.cos(b), np.sin(b), 0.7 + 0 * b]), rng.uniform(0.05, 0.11, n) * H, make["light"], SMOKE, rng.uniform(0, TAU, n), 0.10)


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
        c.crown(*at, size, tone, rng, 0.78, int(np.clip(size * 0.9, 16, 44)))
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
