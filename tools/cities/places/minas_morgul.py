"""Minas Morgul in its valley: pale walls, the corpse-light, the bridge and the flowers.

The Two Towers, book IV, chapter 8. The city on a rock-seat upon the black knees of the Ephel
Duath, all dark about it but lit with light paler than the moon in eclipse; walls and tower
with countless black holes looking inward; the topmost course of the tower revolving slowly;
a white bridge with carven figures at its head, and shadowy meadows of pale flowers.
"""

import math

import numpy as np

from kit import *

S = 1.35
CENTRE = (34 * S, -30 * S)
STREAM = svg("M900-60Q500-120 250-96Q150-70 82-104T-70-60Q-112-10-150 40T-250 78Q-500 160-900 120", S, 8)[0]
ROAD = svg("M-900 60Q-420 20-250 0Q-190-30-140-28L-74-6", S)[0]
PASS = svg("M-146-28Q-118-84-52-116T72-152T190-196Q300-230 420-300", S)[0]
PALE_ = (0.30, 0.36, 0.32)
ROOF = (0.085, 0.10, 0.098)
GLIMMER = (0.09, 0.26, 0.18)
GATE = math.atan2(-(-2 - 30), -46 - 34)


def build():
    c = City(2002)
    noise, rng = c.noise, c.rng
    cx, cy = CENTRE

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        town = np.hypot(x - cx, y - cy) + 6 * noise(x, y, 40)
        stream, along = gap(x, y, STREAM)
        south = np.maximum(0, -y - 90 + 0.32 * x + 30 * noise(x, y, 110))
        north = np.maximum(0, y - 210 + 0.12 * x + 30 * noise(x, y, 110))
        east = np.maximum(0, x - 260 + 30 * noise(x, y, 90)) * smooth(26, 110, stream)
        wild = noise.broken(x, y, 210, 5)
        steep = np.maximum(np.maximum(south * 1.15, north * 0.95), east) * (0.62 + 0.8 * (wild - 0.35))
        steep = steep * smooth(142, 210, town) * smooth(22, 90, stream)
        seat = 30 * smooth(176, 142, town) * smooth(14, 34, stream)
        z = np.maximum(steep, seat) + 1.6 * noise.soft(x, y, 60) * smooth(150, 180, town)
        return carve(z, stream, -5, 8, 9)

    def extra(x, y, z, slope):
        yield 0.9 * smooth(5, 2.6, gap(x, y, ROAD)[0]), (0.24, 0.26, 0.23), GRASS
        yield 0.8 * smooth(4, 2, gap(x, y, PASS)[0]), (0.16, 0.17, 0.155), GRASS

    far = np.arange(-1500, -360, 48)
    grid = np.concatenate([far, np.arange(-360, 361, 8), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.060, 0.075, 0.052), (0.075, 0.075, 0.08), extra=extra))
    c.river(STREAM, 14, -2.6, (0.05, 0.085, 0.07))
    road = dense(ROAD, 5)
    c.road(road[:-4], 7.5, (0.25, 0.27, 0.24), lift=0.3)
    c.road(dense(PASS, 5), 4, (0.17, 0.18, 0.165), lift=0.3)
    city(c)
    bridge(c)

    # Luminous white flowers fill the flats on both sides of the stream.
    count = 0
    while count < 4200:
        k = rng.integers(len(STREAM) // 4, len(STREAM) * 3 // 4)
        p = STREAM[k] + rng.normal(0, 25, 2)
        d = gap(*p, STREAM)[0]
        if d < 15 or gap(*p, ROAD)[0] < 6 or gap(*p, PASS)[0] < 4 or math.hypot(p[0] - cx, p[1] - cy) < 172:
            count += 0.2
            continue
        count += 1
        z = c.at(*p)
        if z > 14:
            continue
        s = rng.uniform(0.35, 0.8)
        c.blob(*p, z + s * 0.5, s, (0.50, 0.58, 0.48), LEAVES, 0.5, 0.2, 2, 5, base=0)
    for _ in range(420):
        # Dead thorn and twisted trunks on the lower slopes.
        x, y = rng.uniform(-420, 420, 2)
        z = c.at(x, y)
        if math.hypot(x - cx, y - cy) < 178 or gap(x, y, STREAM)[0] < 20 or gap(x, y, ROAD)[0] < 9 or z > 150:
            continue
        h = rng.uniform(4, 9)
        a = rng.uniform(0, TAU)
        c.lathe(x, y, [(0.42, z - 0.6), (0.26, z + h * 0.5), (0.05, z + h)], (0.07, 0.065, 0.06), TIMBER, 5)
        for k in range(3):
            b = a + k * 2.1
            p = np.array([x, y, z + h * (0.4 + 0.16 * k)])
            q = p + np.array([*polar(h * 0.36, b), h * 0.26])
            side = np.array([*polar(0.1, b + math.pi / 2), 0])
            for f in ([p - side, p + side, q, q], [p + side, p - side, q, q]):
                c.quads(f, (0.07, 0.065, 0.06), TIMBER)
    c.reach = 22
    return c


def holes(c, x, y, a, z, h, run, lit=0.5):
    """Rows of black windows, some with the corpse-light behind them."""
    for level in np.arange(4, h - 3, 6.5):
        for u in np.arange(-run / 2 + 2.5, run / 2 - 2, 4.2):
            if c.rng.random() < 0.6:
                glow = c.rng.random() < lit
                c.window(*polar(u, a + math.pi / 2, x, y), z + level, a, 1.1, 2.9, color=GLIMMER if glow else (0.006, 0.008, 0.008), frame=0.0, out=0.2, glow=glow)


def city(c):
    rng = c.rng
    cx, cy = CENTRE
    for n, (radius, count) in enumerate(((104 * S, 13), (72 * S, 10), (43 * S, 8))):
        base = 30 + 17 * n
        corner = np.array([polar(radius, GATE + (k + 0.5) * TAU / count, cx, cy) for k in range(count + 1)])
        high = base + 17 + 3 * n
        c.face([(*p, base) for p in corner[:-1]], (0.17, 0.195, 0.18), PAVING)
        line = np.vstack([dense(corner[k : k + 2], 7)[:-1] for k in range(count)] + [corner[:1]])
        gate = lambda p: math.dist(p, polar(radius * math.cos(math.pi / count), GATE, cx, cy)) > 7
        run = np.array([p for p in np.roll(line[:-1], -4, axis=0)])
        order = np.argsort([(math.atan2(p[1] - cy, p[0] - cx) - GATE) % TAU for p in line[:-1]])
        run = np.array([line[k] for k in order if gate(line[k])])
        c.wall(run, base - 34 if n == 0 else base - 19, high, 5, PALE_, batter=0.07, merlons=3.2, tall=1.9)
        for k in range(count):
            p, q = corner[k], corner[k + 1]
            m = (p + q) / 2
            a = math.atan2(m[1] - cy, m[0] - cx)
            c.lathe(*p, [(8.6 - n, base - 30), (7.2 - n, base + 6), (6.6 - n, high + 9), (8.4 - n, high + 12), (8.4 - n, high + 13.5), (0, high + 13.5)], PALE_, ASHLAR, 6, flat=True)
            for j in range(6):
                b = j * TAU / 6
                c.lathe(*polar(7.6 - n, b, *p), [(0.9, high + 13), (0.5, high + 17), (0, high + 22)], PALE_, ASHLAR, 4, flat=True)
            holes(c, *polar(radius * math.cos(math.pi / count) + 2.9, a, cx, cy), a, base, 17 + 3 * n, math.dist(p, q) - 18)
        for inset in (12, 27):
            a = 0.0
            while n < 2 and a < TAU:
                size = rng.uniform(9, 16)
                q = (radius - inset) * math.cos(math.pi / count)
                a += (size + rng.uniform(0.4, 3)) / q
                m = a - size / 2 / q
                if away(m, GATE) < 9 / q + 0.05:
                    continue
                x, y = polar(q, m, cx, cy)
                if rng.random() < 0.22:
                    c.ruin(x, y, m + math.pi / 2, size, 9, base, 9, PALE_, 4)
                else:
                    c.house(x, y, m + math.pi / 2, size, 9, base, rng.uniform(7, 13), 6.5, ROOF, np.asarray(PALE_) * 0.85, ASHLAR, sunk=0.5, chimney=0, door=False, hip=0.4 if rng.random() < 0.3 else 0)
        g = polar(radius * math.cos(math.pi / count), GATE, cx, cy)
        c.arch(*g, GATE, 7, 12, 8, 17, 18 + 3 * n, base, PALE_, door=(0.012, 0.014, 0.014))
        for side in (-1, 1):
            c.lathe(*polar(side * 11.5, GATE + math.pi / 2, *g), [(5.4, base - 30), (4.8, base + 4), (4.2, high + 14), (5.4, high + 16), (0, high + 30)], PALE_, ASHLAR, 6, flat=True)
    # The tower of the moon, now a place of dread.
    z = 64
    c.lathe(cx, cy, [(36, z - 4), (33, z + 4), (30, z + 24), (33, z + 27), (33, z + 29), (24, z + 29)], PALE_, ASHLAR, 8, flat=True)
    c.lathe(cx, cy, [(24, z + 27), (20, z + 60), (18, z + 96), (22, z + 101), (22, z + 104), (0, z + 104)], PALE_, ASHLAR, 8, flat=True)
    for k in range(8):
        a = k * TAU / 8
        c.prism(c.corners(*polar(24, a, cx, cy), a, 7, 3), z + 20, z + 92, PALE_, ASHLAR, taper=0.5)
        c.lathe(*polar(31, a, cx, cy), [(2.4, z + 26), (1.4, z + 40), (0, z + 54)], PALE_, ASHLAR, 5, flat=True)
        m = a + math.pi / 8
        for level in np.arange(6, 94, 8.5):
            r = np.interp(level, [0, 24, 27, 60, 96], [34, 30, 24, 20, 18]) * math.cos(math.pi / 8)
            for u in (-3.4, 0, 3.4):
                glow = c.rng.random() < 0.62
                c.window(*polar(u, m + math.pi / 2, *polar(r, m, cx, cy)), z + level, m, 1.2, 3.8, color=GLIMMER if glow else (0.006, 0.008, 0.008), frame=0.0, out=0.5, glow=glow)
    # The topmost course, a huge ghostly head leering into the night.
    c.lathe(cx, cy, [(17, z + 104), (19, z + 108), (19, z + 119), (15, z + 122), (15, z + 124)], (0.36, 0.44, 0.39), ASHLAR, 12, flat=True)
    c.lathe(cx, cy, [(15, z + 124), (12.5, z + 131), (7, z + 137), (0, z + 141)], (0.36, 0.44, 0.39), ASHLAR, 12, flat=True)
    for k in range(12):
        a = (k + 0.5) * TAU / 12
        c.window(*polar(18.4, a, cx, cy), z + 109, a, 4.2, 8.5, color=GLIMMER, frame=0.0, out=0.3, glow=True)
        c.lathe(*polar(18, a, cx, cy), [(1.5, z + 119), (0.8, z + 128), (0, z + 138)], PALE_, ASHLAR, 4, flat=True)


def bridge(c):
    a, b = np.array(ROAD[-1]) + (-62, 6), np.array(ROAD[-1])
    d = (b - a) / np.linalg.norm(b - a)
    w = math.atan2(d[1], d[0])
    p, q = a - d * 4, b + d * 14
    c.bridge((*p, c.at(*p) + 1.2), (*q, max(c.at(*q), 6) + 1.2), 9, 1.6, (0.36, 0.42, 0.38), 3, 3.6, 1.2, foot=-6, pier=3.4)
    # Carved figures, cunningly wrought in forms human and bestial, all corrupt and loathsome.
    for end, h in ((p, c.at(*p)), (q, max(c.at(*q), 6))):
        for side in (-1, 1):
            u = polar(side * 7.2, w + math.pi / 2, *end)
            c.box(*u, w, 3.6, 3.6, h - 4, h + 4, (0.36, 0.42, 0.38), ASHLAR)
            c.blob(*u, h + 6.2, 2.0, (0.33, 0.39, 0.35), ROCK, 1.3, 0.3, 4, 7, base=-0.9)
            c.blob(*polar(1.0, w + math.pi, *u), h + 9.2, 1.15, (0.33, 0.39, 0.35), ROCK, 1.0, 0.25, 3, 6, base=-0.9)
            for wing in (-1, 1):
                v = polar(wing * 2.4, w + math.pi / 2, *u)
                f = [(*u, h + 7.5), (*v, h + 10.5), (*polar(1.4, w, *v), h + 6.5), (*u, h + 5)]
                c.quads(f, (0.30, 0.36, 0.32), ROCK)
                c.quads(f[::-1], (0.30, 0.36, 0.32), ROCK)
    foot = polar(104 * S * math.cos(math.pi / 13), GATE, *CENTRE)
    c.stairs(*q, math.atan2(foot[1] - q[1], foot[0] - q[0]), 9, c.at(*q), 30, math.dist(q, foot) - 3, (0.27, 0.30, 0.27), 40)
