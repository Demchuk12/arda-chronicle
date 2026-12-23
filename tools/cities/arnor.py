"""Building parts of the North-kingdom: massive pale stone, piers, deep crowns, steep blue slate, stars.

Every function takes the city first. Angles name the direction that a face looks to.
"""

import math

import numpy as np

from kit import *

ASH = (0.44, 0.425, 0.38)
CHALK = (0.54, 0.52, 0.47)
BLUE = (0.075, 0.105, 0.145)
SILVER = (0.62, 0.66, 0.70)


def star(c, x, y, z, a, r, color=SILVER):
    """A star of eight points on both sides of a thin plate."""
    s, k = math.sin(a), math.cos(a)
    t = np.arange(17) * TAU / 16
    d = np.where(np.arange(17) % 2, 0.30, np.where(np.arange(17) % 4, 0.66, 1.0)) * r
    u, h = d * np.sin(t), z + d * np.cos(t)
    for side in (1, -1):
        mid = (x + side * 0.12 * r * k, y + side * 0.12 * r * s, z)
        p = np.column_stack([x - u * s, y + u * k, h])
        quads = [(mid, p[i + 1], p[i], p[i]) for i in range(16)]
        c.quads(quads if side > 0 else [(q[0], q[2], q[1], q[1]) for q in quads], color, METAL)


def cap(c, x, y, z, r, color=BLUE, steep=2.5, sides=8, turn=0.0, mark=True):
    """A steep slate roof, bell-shaped at the eaves, under a star or a plain point."""
    h = r * steep
    c.lathe(x, y, [(r * 1.0, z - 0.1), (r * 1.13, z), (r * 0.80, z + h * 0.17), (r * 0.07, z + h)], c.tint(color, 0.08), TILES, sides, flat=True, turn=turn)
    c.lathe(x, y, [(r * 0.09, z + h * 0.96), (r * 0.05, z + h * 1.06), (0, z + h * 1.14)], SILVER, METAL, 6)
    if mark:
        for a in (0.0, math.pi / 2):
            star(c, x, y, z + h * 1.14 + r * 0.24, a + turn, r * 0.3)


def crown(c, x, y, z, r, color, sides=8, turn=0.0, merlon=None):
    """Corbels, a jutting gallery and broad merlons."""
    n = sides * 3
    a = np.arange(n) * TAU / n + turn
    lean = lambda q: np.cos(math.pi / sides) / np.cos((q - turn) % (TAU / sides) - math.pi / sides)
    ring = lambda d: np.array([polar(d * v, q, x, y) for q, v in zip(a, lean(a))]).T
    c.boxes(*ring(r * 1.05), a, r * 0.26, r * 0.13, z - r * 0.42, z, color)
    c.lathe(x, y, [(r * 1.0, z - 0.05), (r * 1.2, z), (r * 1.2, z + r * 0.34), (r * 1.06, z + r * 0.34), (r * 1.06, z + r * 0.06), (0, z + r * 0.06)], color, ASHLAR, sides, flat=True, turn=turn)
    c.boxes(*ring(r * 1.13), a, r * 0.14, r * 0.24, z + r * 0.34, z + r * 0.34 + (merlon or r * 0.26), color)


def tower(c, x, y, z, r, h, color=ASH, slate=BLUE, sides=8, foot=6, turn=math.pi / 8, tiers=1, steep=2.5, levels=3):
    """An eight-sided tower with a pier on every edge, a deep crown and a set-back lantern."""
    c.lathe(x, y, [(r * 1.34, z - foot), (r * 1.28, z + h * 0.05), (r * 1.1, z + h * 0.1), (r, z + h)], color, ASHLAR, sides, flat=True, turn=turn)
    for level in (0.34, 0.68):
        at = r * (1.1 - 0.11 * level)
        c.lathe(x, y, [(at, z + h * level - 0.3), (at + 0.35, z + h * level), (at + 0.35, z + h * level + 0.45), (at - 0.1, z + h * level + 0.8)], color, ASHLAR, sides, flat=True, turn=turn)
    for k in range(sides):
        a = turn + k * TAU / sides
        c.box(*polar(r * 1.1, a, x, y), a, r * 0.50, r * 0.30, z - foot, z + h * 0.34, color, ASHLAR, taper=0.86)
        c.box(*polar(r * 1.03, a, x, y), a, r * 0.32, r * 0.24, z + h * 0.34, z + h * 0.86, color, ASHLAR, taper=0.8)
    face = math.cos(math.pi / sides)
    for level in range(levels):
        t = (0.18, 0.44, 0.76)[level % 3]
        for k in range(level % 2, sides, 2):
            a = turn + (k + 0.5) * TAU / sides
            c.window(*polar(r * (1.1 - 0.11 * t) * face, a, x, y), z + h * t, a, r * 0.14 + 0.4, r * 0.4 + 1.4, out=0.12, pointed=True)
    top = z + h
    crown(c, x, y, top, r, color, sides, turn)
    for tier in range(tiers):
        r *= 0.76
        low = top + r * 0.05
        top = low + r * (1.5 if tier == tiers - 1 else 2.6)
        c.lathe(x, y, [(r, low), (r * 0.97, top)], color, ASHLAR, sides, flat=True, turn=turn)
        for k in range(sides):
            a = turn + (k + 0.5) * TAU / sides
            c.window(*polar(r * 0.985 * face, a, x, y), low + r * 0.45, a, r * 0.3, r * 0.75, out=0.08, pointed=True)
        if tier < tiers - 1:
            crown(c, x, y, top, r, color, sides, turn)
    cap(c, x, y, top, r, slate, steep, sides, turn)


def curtain(c, path, z0, z1, thick, color=ASH, bay=11.0, inward=False):
    """A wall stiffened with piers, blind arches between them, under a crown of corbels."""
    p = np.asarray(path, float)[:, :2]
    c.wall(p, z0, z1, thick, color, batter=0.06, merlons=3.4, tall=1.7)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    d = np.gradient(p, axis=0)
    n = max(1, round(length[-1] / bay))
    low, high = (np.broadcast_to(np.asarray(v, float), len(p)) for v in (z0, z1))
    get = lambda s, v: np.interp(s, length, v)
    for k in range(n + 1):
        s = length[-1] * k / n
        a = math.atan2(get(s, d[:, 1]), get(s, d[:, 0])) - math.pi / 2
        q = (get(s, p[:, 0]), get(s, p[:, 1]))
        bottom, top = get(s, low), get(s, high)
        tall = top - bottom
        for depth, share in ((1.5, 0.52), (0.8, 0.88)):
            c.box(*polar(thick / 2 + 0.06 * tall * (1 - share) + depth / 2 - 0.2, a, *q), a, depth + 0.06 * tall * share + 0.8, 1.9, bottom, bottom + tall * share, color, ASHLAR, taper=0.9)
    m = int(length[-1] / 2.1)
    s = (np.arange(m) + 0.5) * length[-1] / m
    a = np.arctan2(get(s, d[:, 1]), get(s, d[:, 0])) - math.pi / 2
    x, y = (get(s, p[:, i]) + (thick / 2 + 0.25) * f(a) for i, f in enumerate((np.cos, np.sin)))
    c.boxes(x, y, a, 1.0, 0.7, get(s, high) - 1.3, get(s, high) + 0.3, color)


def gatehouse(c, x, y, z, a, w, h, depth=12, color=ASH, door=OAK, slate=BLUE, reach=1.0, tall=1.6):
    """A deep pointed gate under a star, between two great towers."""
    c.arch(x, y, a, w, h * 0.66, depth, w * 1.9, h, z - 0.4, color, door=door)
    front = polar(depth / 2, a, x, y)
    n = max(4, int(w * 1.9 / 2.4))
    v = (np.arange(n) + 0.5) / n * w * 1.9 - w * 0.95
    spot = np.array([polar(u, a + math.pi / 2, *polar(-0.6, a, *front)) for u in v]).T
    c.boxes(*spot, a, 1.0, 1.4, z + h - 0.4, z + h + 1.7, color)
    spot = np.array([polar(u, a + math.pi / 2, *polar(0.3, a, *front)) for u in v]).T
    c.boxes(*spot, a, 1.0, 0.8, z + h - 2.2, z + h - 0.4, color)
    star(c, *polar(0.35, a, *front), z + h * 0.80, a, w * 0.17)
    for side in (-1, 1):
        r = w * 0.62 * reach
        tower(c, *polar(side * (w * 0.95 + r * 0.8), a + math.pi / 2, *polar(1.5, a, x, y)), z, r, h * tall, color, slate, turn=a + math.pi / 8)


def hall(c, x, y, a, l, w, z, h, rise=None, color=CHALK, slate=BLUE, bay=5.2, turrets=True):
    """A long royal hall: piers between tall pointed windows, a steep slate roof, corner turrets."""
    rise = w * 0.85 if rise is None else rise
    c.house(x, y, a, l, w, z, h, rise, slate, color, ASHLAR, windows=False, chimney=0, eaves=0.5, sunk=6)
    for n, (off, run) in enumerate(((w / 2, l), (l / 2, w), (w / 2, l), (l / 2, w))):
        face = a - math.pi / 2 + n * math.pi / 2
        if n % 2:
            spot = polar(off, face, x, y)
            c.window(*spot, z + h * 0.32, face, w * 0.26, h * 0.8, frame=0.17, out=0.1, pointed=True)
            star(c, *polar(0.2, face, *spot), z + h + rise * 0.45, face, w * 0.09)
            continue
        count = max(1, round(run / bay))
        for k in range(count + 1):
            q = polar(off + 0.35, face, *polar(k * run / count - run / 2, face + math.pi / 2, x, y))
            c.box(*q, face, 1.8, 1.3, z - 6, z + h * 0.92, color, ASHLAR, taper=0.85)
        for k in range(count):
            q = polar(off, face, *polar((k + 0.5) * run / count - run / 2, face + math.pi / 2, x, y))
            c.window(*q, z + h * 0.2, face, bay * 0.36, h * 0.62, out=0.1, pointed=True)
    if turrets:
        for q in c.corners(x, y, a, l, w):
            c.lathe(*q, [(1.9, z - 6), (1.7, z + h * 0.9), (2.1, z + h + 0.4), (2.1, z + h + 1.4)], color, ASHLAR, 8, flat=True)
            cap(c, *q, z + h + 1.4, 2.0, slate, 2.9, mark=False)


def pennon(c, x, y, z, a, w, h, color=(0.045, 0.07, 0.15)):
    """A long cloth hung on a wall, cut to a point, with a silver star. `z` is its upper edge."""
    s, k = math.sin(a), math.cos(a)
    rows = [(1, 0), (1, 0.3), (1, 0.6), (1, 0.86), (0.02, 1)][::-1]
    at = lambda u, t: (x - u * s + 0.12 * k * math.sin(5 * t + u), y + u * k + 0.12 * s * math.sin(5 * t + u), z - h * t)
    c.surface(np.array([[at(u * w / 2 * v, t) for u in (-1, 0, 1)] for v, t in rows]), color, PLASTER)
    c.box(x, y, a, 0.3, w * 1.16, z - 0.1, z + 0.18, SILVER, METAL)
    star(c, *polar(0.3, a, x, y), z - h * 0.32, a, w * 0.36)


def king(c, x, y, z, a, h, color=CHALK):
    """A crowned stone king in a long cloak, both hands on the hilt of a lowered sword, on a plinth."""
    c.box(x, y, a, h * 0.40, h * 0.40, z - 3, z + h * 0.10, color, ASHLAR, taper=0.94)
    c.box(x, y, a, h * 0.32, h * 0.32, z + h * 0.10, z + h * 0.16, color, ASHLAR, taper=0.94)
    z += h * 0.16
    r = h * 0.12
    s, k = math.sin(a), math.cos(a)
    put = lambda f, u, v: np.stack(np.broadcast_arrays(x + f * k - u * s, y + f * s + u * k, v), -1)
    t = np.linspace(0, TAU, 37)
    # Folds run down the robe and fade towards the shoulders.
    rows = []
    for size, up, fold in ((1.05, 0, 0.10), (0.92, 0.16, 0.10), (0.80, 0.32, 0.08), (0.74, 0.43, 0.04), (0.90, 0.54, 0.02), (0.98, 0.61, 0), (0.88, 0.665, 0), (0.50, 0.70, 0), (0.28, 0.72, 0), (0.26, 0.76, 0)):
        q = r * size * (1 + fold * np.cos(9 * t))
        rows.append(put(q * np.cos(t) * 0.78, q * np.sin(t), z + h * up))
    c.surface(np.stack(rows), color, PLASTER, True)
    head = [(0.24, 0.745), (0.34, 0.77), (0.37, 0.81), (0.36, 0.845), (0.40, 0.85), (0.40, 0.875), (0.30, 0.90), (0.0, 0.915)]
    c.lathe(x, y, [(r * u, z + h * v) for u, v in head], color, PLASTER, 12)
    # The beard, the nose and the points of the crown.
    c.lathe(*polar(r * 0.24, a, x, y), [(0.01, z + h * 0.70), (r * 0.17, z + h * 0.74), (r * 0.2, z + h * 0.78), (0, z + h * 0.80)], color, PLASTER, 8)
    c.box(*polar(r * 0.37, a, x, y), a, r * 0.12, r * 0.08, z + h * 0.795, z + h * 0.825, color, PLASTER)
    for q in np.arange(8) * TAU / 8 + a:
        c.lathe(*polar(r * 0.38, q, x, y), [(r * 0.09, z + h * 0.86), (0, z + h * 0.935)], color, PLASTER, 4)
    # A cloak falls from the shoulders.
    q = np.linspace(-1.75, 1.75, 22)
    rows = []
    for size, up, fold in ((1.42, 0, 0.09), (1.22, 0.25, 0.07), (1.08, 0.48, 0.04), (1.06, 0.62, 0), (0.62, 0.70, 0)):
        d = r * size * (1 + fold * np.cos(11 * q))
        rows.append(put(-d * np.cos(q) * 0.85, -d * np.sin(q), z + h * up))
    c.surface(np.stack(rows), color, PLASTER)
    c.surface(np.stack(rows)[:, ::-1], np.asarray(color) * 0.8, PLASTER)
    for side in (-1, 1):
        p = put(r * np.array([0.0, 0.35, 0.95]), side * r * np.array([0.92, 0.95, 0.10]), z + h * np.array([0.63, 0.50, 0.475]))
        c.tube(p, r * 0.30, color, PLASTER, 7, r1=r * 0.16)
    blade = polar(r * 1.08, a, x, y)
    c.box(*blade, a, r * 0.10, r * 0.24, z, z + h * 0.41, color, PLASTER)
    c.box(*blade, a, r * 0.16, r * 0.95, z + h * 0.41, z + h * 0.435, color, PLASTER)
    c.box(*blade, a, r * 0.13, r * 0.14, z + h * 0.43, z + h * 0.53, color, PLASTER)
