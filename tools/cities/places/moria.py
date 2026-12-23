"""Moria: the West-gate by night, the Chamber of Mazarbul, the great hall and Durin's Bridge.

The Fellowship of the Ring, book II, chapters 4 and 5. Two holly trees stand by the smooth
cliff with the Doors of Durin before a dark lake. Within: a vast hall upheld by many mighty
pillars; the square chamber with the tomb under a shaft of light; the Second Hall, where a
double line of pillars is carved like boles of trees with branching boughs of stone; a fiery
fissure; and a slender bridge without kerb or rail that spans the chasm in one curving
spring of fifty feet. The halls stand apart from the gate, without their roofs.
"""

import math

import numpy as np

from kit import *

HALL = (1500.0, 0.0)
SECOND = (1500.0, -190.0)
BLACKISH = (0.105, 0.105, 0.115)
FLOOR = (0.13, 0.128, 0.13)
MITHRIL = (0.30, 0.44, 0.55)


def build():
    c = City(3018)
    gate(c)
    hall(c)
    mazarbul(c)
    second(c)
    c.reach = 18
    return c


def gate(c):
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        wall = x + 7 * noise(x, y, 40) * smooth(8, 30, np.abs(y))
        rock = (150 + 90 * noise.broken(x, y, 130, 4)) * smooth(9, 60, wall) + 26 * smooth(6, 13, wall) + 0.7 * np.maximum(0, x - 40)
        side = np.maximum(0, np.abs(y) - 130 + 30 * noise(x, y, 70)) * 0.8 * noise.broken(x, y, 110, 4)
        shore = -26 + 5 * noise(x, y, 26)
        z = np.maximum(rock, side) + 0.7 * noise.soft(x, y, 14)
        lake = smooth(shore + 3, shore - 6, x) * smooth(-330, -300, x) * smooth(150, 120, np.abs(y) + 14 * noise(x, y, 40))
        return z * (1 - lake) - 5 * lake

    far = np.arange(-700, -90, 22)
    ys = np.concatenate([far, np.arange(-90, 91, 3.0), -far[::-1]])
    xs = np.concatenate([np.arange(-700, -80, 22), np.arange(-80, 61, 2.6), np.arange(80, 420, 22)])
    c.ground(xs, ys, height, c.land((0.075, 0.085, 0.055), (0.15, 0.15, 0.155), snow=1000))
    g = np.stack(np.broadcast_arrays(*np.meshgrid(np.arange(-340, 1, 85), np.arange(-160, 161, 80)), -0.7), 2).astype(float)
    c.surface(g, (0.02, 0.028, 0.032), WATER, uv=g[..., :2])
    # The smooth cliff face, and the doors drawn on it in ithildin.
    x = 6.0
    z = c.at(-2, 0)
    us, hs = np.linspace(-46, 46, 47), np.linspace(-3, 46, 26)
    U, H = np.meshgrid(us, hs)
    rough = smooth(8, 19, np.hypot(U, (H - 4) * 0.9))
    face = x + rough * (3.5 + 5.5 * noise(U * 1.0, H + 300, 13) + 2.6 * noise(U, H + 700, 5)) + 10 * smooth(34, 46, np.abs(U)) + 14 * smooth(32, 46, H)
    g = np.stack([face, U, z + H], 2)[:, ::-1]
    c.surface(g, (0.15, 0.15, 0.156), np.where(rough < 0.2, PLASTER, ROCK)[:, ::-1])
    line = lambda points, r=0.05: c.tube([(x - 0.12 + 0.012 * (h - 0), u, z + 0.2 + h) for u, h in points], r, MITHRIL, GLOW, 4)
    for r, up in ((2.9, 4.4), (2.45, 4.4)):
        line([(-r, 0), (-r, 2), (-r, up)] + [(-r * math.cos(t), up + r * math.sin(t)) for t in np.linspace(0, math.pi, 17)][1:] + [(r, 2), (r, 0)], 0.055)
    line([(0, 0), (0, 3), (0, 6.6)], 0.03)
    # Trees with curling boughs, an anvil under a crown, seven stars and one star of eight rays.
    for side in (-1, 1):
        line([(side * 1.9, 0), (side * 1.86, 2), (side * 1.8, 4.2)], 0.06)
        for k in range(5):
            h, d = 1.6 + 0.62 * k, -1 if k % 2 else 1
            t = np.linspace(0, 4.4, 12)
            r = 0.44 * np.exp(-t * 0.3)
            line([(side * 1.85 + d * (0.42 - q * math.cos(v)), h + q * math.sin(v) + 0.1) for q, v in zip(r, t)], 0.028)
        for k in range(8):
            a = k * TAU / 16
            line([(0.75 * math.cos(a) * side, 4.1 + 0.75 * math.sin(a)), (-0.75 * math.cos(a) * side, 4.1 - 0.75 * math.sin(a))], 0.03) if side > 0 else None
    line([(-0.6, 1.3), (0.6, 1.3), (0.34, 1.6), (0.34, 2.1), (0.9, 2.4), (-0.7, 2.4), (-0.34, 2.1), (-0.34, 1.6), (-0.6, 1.3)], 0.035)
    line([(-0.62, 2.8), (-0.7, 3.3), (-0.3, 3.0), (0, 3.4), (0.3, 3.0), (0.7, 3.3), (0.62, 2.8), (-0.62, 2.8)], 0.035)
    for k in range(7):
        a = math.pi * (0.2 + 0.1 * k)
        u, h = 1.75 * math.cos(a), 5.0 + 1.55 * math.sin(a)
        line([(u - 0.13, h), (u + 0.13, h)], 0.03)
        line([(u, h - 0.13), (u, h + 0.13)], 0.03)
    c.box(x - 3.5, 0, 0, 7, 13, z - 2, z + 0.15, (0.16, 0.16, 0.165), PAVING)
    for side in (-1, 1):
        # Hollies as old as the doors, taller than any other of their kind.
        c.tree(x - 6, side * 11, 6.4, color=(0.035, 0.062, 0.030), detail=2, tall=1.15)
    for _ in range(70):
        u, v = rng.uniform(-90, 2), rng.uniform(-90, 90)
        if abs(v) > 9 and c.at(u, v) > -0.5:
            c.boulder(u, v, rng.uniform(0.6, 2.4), color=(0.15, 0.15, 0.155))
    for _ in range(260):
        u, v = rng.uniform(-600, 10), rng.uniform(-500, 500)
        if c.at(u, v) > 1 and abs(v) > 24:
            c.tree(u, v, rng.uniform(2, 3.6), color=(0.03, 0.045, 0.025), conifer=rng.random() < 0.5, detail=0)


def pillar(c, x, y, z, h, r, color=BLACKISH):
    c.lathe(x, y, [(r * 1.7, z), (r * 1.7, z + 0.9), (r * 1.3, z + 1.8), (r, z + 2.4), (r * 0.94, z + h - 3.4), (r * 1.25, z + h - 2.4), (r * 1.7, z + h - 0.8), (r * 1.7, z + h), (0, z + h)], color, BASALT, 8, flat=True, turn=math.pi / 8)
    for k in (0.3, 0.62):
        c.lathe(x, y, [(r * 1.12, z + h * k), (r * 1.12, z + h * k + 0.7)], (0.30, 0.25, 0.15), METAL, 8, flat=True, turn=math.pi / 8)


def band(c, x0, x1, y, side, z, h=0.7, color=(0.34, 0.27, 0.15)):
    """A strip of metal along a wall, seen only from within."""
    q = [(x0, y, z), (x1, y, z), (x1, y, z + h), (x0, y, z + h)]
    c.quads(q if side < 0 else [q[1], q[0], q[3], q[2]], color, METAL)


def lamp(c, x, y, z, color=(0.75, 0.30, 0.055)):
    """A brazier on the floor."""
    c.lathe(x, y, [(0.7, z), (0.3, z + 0.3), (0.25, z + 1.3), (0.8, z + 1.8), (0.7, z + 1.8), (0, z + 1.6)], (0.12, 0.10, 0.08), METAL, 8)
    c.blob(x, y, z + 2.0, 0.55, color, GLOW, 1.5, 0.3, 3, 6, base=-0.4)


def hall(c):
    """The hall where the Company slept, four rows of pillars on a polished floor."""
    x, y = HALL
    c.room(x, y, 150, 86, 0, 34, BLACKISH, FLOOR, BASALT)
    us, vs = np.linspace(-63, 63, 8), np.linspace(-30, 30, 4)
    for u in us:
        for v in vs:
            pillar(c, x + u, y + v, 0, 27, 1.9)
    stone = np.asarray(BLACKISH) * 1.15
    for i, u in enumerate(us):
        for j, v in enumerate(vs):
            if i + 1 < len(us):
                c.rib((x + u, y + v), (x + us[i + 1], y + v), 27, 7, 0.8, stone, BASALT)
            if j + 1 < len(vs):
                c.rib((x + u, y + v), (x + u, y + vs[j + 1]), 27, 7, 0.8, stone, BASALT)
    for v in (-42.6, 42.6):
        for h in (5.5, 24):
            band(c, x - 75, x + 75, y + v, -math.copysign(1, v), h)
        for u in np.linspace(-54, 54, 7):
            c.window(x + u, y + v * 0.996, 0, math.copysign(math.pi / 2, -v), 5, 11 if abs(u) > 1 else 14, color=(0.012, 0.012, 0.014), frame=0.5, out=0.3)
    for u in (-74.4, 74.4):
        c.window(x + u, y, 0, 0 if u < 0 else math.pi, 9, 17, color=(0.012, 0.012, 0.014), frame=0.6, out=0.3)
    # A path of paler stone and inlaid stars down the middle.
    c.box(x, y, 0, 148, 7, -1, 0.06, (0.24, 0.235, 0.225), PAVING)
    for u in np.linspace(-54, 54, 7):
        c.lathe(x + u, y, [(2.6, 0.05), (2.6, 0.12), (0, 0.12)], (0.36, 0.30, 0.17), METAL, 8, flat=True)
    for u in us[::2] + 9:
        for v in (-20, 20):
            lamp(c, x + u, y + v, 0)
    for _ in range(60):
        u, v = c.rng.uniform(-72, 72), c.rng.uniform(-40, 40)
        s = c.rng.uniform(0.3, 1.1)
        c.box(x + u, y + v, c.rng.uniform(0, 3), s * 1.4, s, 0, s * 0.6, c.tint((0.16, 0.16, 0.165), 0.2), BASALT)


def mazarbul(c):
    """The square chamber of records with Balin's tomb under the shaft."""
    x, y = HALL[0] + 20, HALL[1] + 86
    c.room(x, y, 26, 24, 0, 15, (0.19, 0.185, 0.18), (0.20, 0.195, 0.185))
    c.box(x, y, 0, 6.4, 4.2, -0.5, 0.35, (0.26, 0.255, 0.245), ASHLAR)
    c.box(x, y, 0, 4.4, 2.0, 0.35, 1.25, (0.30, 0.295, 0.28), ASHLAR)
    c.box(x, y, 0, 5.0, 2.5, 1.25, 1.6, (0.72, 0.72, 0.70), PLASTER)
    for k in range(9):
        # Two lines of runes on the slab.
        for v in (-0.35, 0.35):
            c.box(x - 1.6 + 0.4 * k, y + v, 0.25 * (k % 3 - 1), 0.07, 0.42, 1.58, 1.63, (0.05, 0.05, 0.06), PLASTER)
    # Light falls through the wide shaft high in the eastern wall.
    c.window(x + 12.9, y, 8, math.pi, 3.4, 4.4, color=(0.42, 0.48, 0.52), frame=0.5, out=0.12, glow=True)
    c.box(x + 11.5, y, 0, 2.6, 4.6, 7.0, 7.9, (0.22, 0.215, 0.205), ASHLAR)
    for u, v, a in ((-12.9, -6, 0), (0, -11.9, math.pi / 2)):
        c.window(x + u, y + v, 0, a, 3, 5, color=(0.10, 0.065, 0.035), frame=0.5, out=0.12)
    for u in (-8, -3, 6, 10):
        # Recesses with iron-bound chests, broken and plundered.
        c.window(x + u, y + 11.9, 0.8, -math.pi / 2, 3, 3.6, color=(0.015, 0.014, 0.013), frame=0.35, out=0.1)
        q = (x + u + c.rng.uniform(-1, 1), y + 9.6)
        c.box(*q, c.rng.uniform(-0.4, 0.4), 1.9, 1.1, 0, 0.9, (0.13, 0.08, 0.045), TIMBER)
        c.box(q[0], q[1] + 0.8, 0.2, 1.9, 0.15, 0.1, 1.5, (0.13, 0.08, 0.045), TIMBER)
    for _ in range(110):
        u, v = c.rng.uniform(-12, 12), c.rng.uniform(-11, 11)
        if abs(u) > 3.4 or abs(v) > 2.4:
            long = c.rng.random() < 0.5
            c.box(x + u, y + v, c.rng.uniform(0, 3), 1.2 if long else 0.4, 0.08 if long else 0.3, 0, 0.1 if long else 0.22, ((0.42, 0.39, 0.31), (0.16, 0.15, 0.15), (0.20, 0.13, 0.07))[c.rng.integers(3)], METAL if long else ROCK)
    for u, v in ((-9, 4), (9, -8)):
        lamp(c, x + u, y + v, 0)


def bole(c, x, y, z, h):
    """A pillar like a great tree with boughs of stone."""
    rng = c.rng
    a = np.linspace(0, TAU, 15)
    rows = []
    for t, r in ((0, 3.4), (0.04, 2.4), (0.12, 1.9), (0.45, 1.6), (0.68, 1.75), (0.8, 2.0)):
        q = r * (1 + 0.09 * np.cos(7 * a + 1.4 * t))
        rows.append(np.column_stack([x + q * np.cos(a), y + q * np.sin(a), np.full(15, z + t * h)]))
    c.surface(np.stack(rows), BLACKISH, BASALT, True)
    for k in range(8):
        b = k * TAU / 8 + 0.2
        reach = 6.4
        limb = [(*polar(0.8, b, x, y), z + 0.70 * h), (*polar(1.9, b, x, y), z + 0.83 * h), (*polar(reach * 0.6, b, x, y), z + 0.95 * h), (*polar(reach, b, x, y), z + h)]
        limb = spline(limb, 2.2)
        c.tube(limb, 0.85, BLACKISH, BASALT, 5, 0.42)
        for d in (-0.42, 0.42):
            m = limb[len(limb) // 2]
            tip = (*polar(reach * 0.95, b + d, x, y), z + h * 1.01)
            c.tube([m, (np.array(m) + tip) / 2 + (0, 0, 0.8), tip], 0.42, BLACKISH, BASALT, 4, 0.25)


def second(c):
    x, y = SECOND
    z = 0.0
    west, east = x - 104, x + 46
    # The floor breaks off at the chasm, then a landing and a stair beyond.
    y0, y1 = y - 21, y + 21
    gap_w = 15.4
    deep = -44
    ash = (0.13, 0.128, 0.13)
    mid = (west + east) / 2
    flame0, flame1 = east - 34, east - 29
    for a, b in ((west, flame0), (flame1, east)):
        n = max(1, round((b - a) / 24))
        for k in range(n):
            u, v = a + (b - a) * k / n, a + (b - a) * (k + 1) / n
            c.quads([(u, y0, z), (v, y0, z), (v, y1, z), (u, y1, z)], ash, PAVING)
    for v0, v1 in ((y0, y - 7.5), (y + 7.5, y1)):
        # The fissure with red light leaves a way through in the middle.
        c.quads([(flame0, v0, -9), (flame1, v0, -9), (flame1, v1, -9), (flame0, v1, -9)], (0.95, 0.30, 0.05), GLOW)
        c.quads([(flame0, v1, -9), (flame0, v1, z), (flame0, v0, z), (flame0, v0, -9)][::-1], (0.25, 0.10, 0.05), ROCK)
        c.quads([(flame1, v0, -9), (flame1, v0, z), (flame1, v1, z), (flame1, v1, -9)][::-1], (0.25, 0.10, 0.05), ROCK)
        for _ in range(16):
            u, v = c.rng.uniform(flame0 + 0.6, flame1 - 0.6), c.rng.uniform(v0 + 0.5, v1 - 0.5)
            h = c.rng.uniform(4, 9.5)
            c.lathe(u, v, [(0.7, -9), (0.55, -9 + h * 0.4), (0.18, -9 + h * 0.8), (0, -9 + h)], (1.0, 0.36, 0.07), GLOW, 5)
    c.quads([(flame0, y - 7.5, z), (flame1, y - 7.5, z), (flame1, y + 7.5, z), (flame0, y + 7.5, z)], ash, PAVING)
    height = 30
    for s, v in ((1, y1), (-1, y0)):
        us = np.linspace(west, east + gap_w + 40, 13)
        for a, b in zip(us, us[1:]):
            q = [(b, v, z), (a, v, z), (a, v, z + height), (b, v, z + height)]
            c.quads([q[1], q[0], q[3], q[2]] if s > 0 else q, (0.115, 0.112, 0.118), BASALT)
        band(c, west, east, v - s * 0.2, -s, 4)
    for a, sign in ((west, 1), (east + gap_w + 40, -1)):
        q = [(a, y1, z), (a, y0, z), (a, y0, z + height), (a, y1, z + height)]
        c.quads(q if sign < 0 else q[::-1], (0.115, 0.112, 0.118), BASALT)
        c.window(a, y, z if sign > 0 else z + 7.2, 0 if sign > 0 else math.pi, 7, 13, color=(0.012, 0.012, 0.014) if sign > 0 else (0.22, 0.28, 0.33), frame=0.6, out=0.35, glow=sign < 0)
    for u in np.linspace(west + 14, east - 40, 7):
        for v in (-9.5, 9.5):
            bole(c, u, y + v, z, 26)
    for v in (-11, 11):
        bole(c, east - 14, y + v, z, 26)
    # The chasm: rough walls fall into darkness with a glow far below.
    for u, s in ((east, 1), (east + gap_w, -1)):
        vs = np.linspace(y0 - 2, y1 + 2, 16)
        hs = np.linspace(z, deep, 14)
        rough = c.rng.uniform(-1.4, 1.4, (14, 16)) * np.minimum(1, np.arange(14) / 3)[:, None]
        g = np.stack(np.broadcast_arrays(u - s * (rough + 0.05 * np.arange(14)[:, None]), vs[None], hs[:, None]), 2)
        g = g[::-1] if s > 0 else g[::-1, ::-1]
        shade = np.clip(1 - np.arange(14) / 12, 0.06, 1)[::-1]
        fire = np.stack([0.15 * shade + 0.42 * shade[::-1] ** 2, 0.14 * shade + 0.09 * shade[::-1] ** 2, 0.145 * shade], 1)
        c.surface(g, np.broadcast_to(fire[:, None], g.shape), ROCK, flat=False)
    c.quads([(east - 2, y0, deep), (east + gap_w + 2, y0, deep), (east + gap_w + 2, y1, deep), (east - 2, y1, deep)], (0.75, 0.20, 0.03), GLOW)
    # One curving spring of fifty feet, no kerb and no rail.
    n = 15
    t = np.linspace(0, 1, n)
    xs = east - 0.6 + (gap_w + 1.2) * t
    top = z + 1.5 * np.sin(math.pi * t)
    low = top - 0.55 - 2.3 * np.abs(2 * t - 1) ** 2.2
    w = 0.95
    tone = (0.27, 0.26, 0.245)
    for i in range(n - 1):
        a, b = i, i + 1
        P = lambda k, v, h: (xs[k], y + v, h[k])
        c.quads([P(a, -w, top), P(b, -w, top), P(b, w, top), P(a, w, top)], tone, PAVING)
        c.quads([P(a, w, low), P(b, w, low), P(b, -w, low), P(a, -w, low)], tone, ASHLAR)
        c.quads([P(a, -w, low), P(b, -w, low), P(b, -w, top), P(a, -w, top)], tone, ASHLAR)
        c.quads([P(b, w, low), P(a, w, low), P(a, w, top), P(b, w, top)], tone, ASHLAR)
    far = east + gap_w
    c.quads([(far, y0, z), (far + 40, y0, z), (far + 40, y1, z), (far, y1, z)], ash, PAVING)
    for k in range(16):
        c.box(far + 22 + 1.1 * k, y, 0, 1.2, 14, z, z + 0.45 * (k + 1), (0.24, 0.235, 0.225), ASHLAR)
    for v in (-12, 12):
        lamp(c, far + 12, y + v, z)
        lamp(c, west + 6, y + v, z)
