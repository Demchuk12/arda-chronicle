"""Armenelos the Golden, the city of the Kings of Numenor, in the days before the temple.

Akallabeth and Unfinished Tales, part II, chapter 1. A hill not far from the Meneltarma, the tower and
the citadel of Elros upon it, Nimloth in the courts of the King; the mountain with its five ridges,
the winding road and the flat hollow summit; the road that leaves eastward for Romenna. The walls,
streets, statues and roofs are ours, and the mountain stands nearer than it should.
"""

import math

import numpy as np

import arnor
import elven
from kit import *

STONE_ = (0.66, 0.64, 0.585)
PALE_ = (0.71, 0.69, 0.635)
GOLD = (0.50, 0.345, 0.095)
BLUE_ = (0.085, 0.15, 0.225)
ROOFS = (GOLD, BLUE_, (0.36, 0.215, 0.12), (0.42, 0.28, 0.11))
PAVE = (0.55, 0.53, 0.47)
LEVELS = ((248, 20.0), (158, 46.0), (76, 82.0))
MOUNT = (-1420.0, 330.0)
SPOKES = 8


def winding():
    """The road that winds up the Meneltarma."""
    t = np.linspace(0, 1, 700)
    a, r = -0.28 + t * 2.4 * TAU, 640 - 545 * t**0.8
    return np.column_stack([MOUNT[0] + r * np.cos(a), MOUNT[1] + r * np.sin(a)])


MOUNTAIN_WAY = winding()


def build():
    c = City(3262)
    c.proud = 0.12
    noise, rng = c.noise, c.rng

    def land(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        z = 6 + 11 * noise.soft(x, y, 240) * smooth(260, 420, r)
        # The Meneltarma: long roots in five ridges, a steep cone and a flat hollow top.
        u, v = x - MOUNT[0], y - MOUNT[1]
        d, a = np.hypot(u, v), np.arctan2(v, u)
        ridge = 0.5 + 0.5 * np.cos(5 * (a + 0.23) + 0.25 * noise(x, y, 400))
        root = 95 * smooth(1080, 300, d) * ridge**2
        cone = 620 * np.clip(1 - (d - 78) / 560, 0, 1) ** 2.0
        wild = noise.broken(x, y, 210, 5)
        z = z + root + cone * (0.86 + 0.14 * smooth(500, 90, d)) + smooth(90, 210, d) * smooth(720, 330, d) * 120 * (wild - 0.4)
        z = np.minimum(z, 612 + 6 * wild)
        z = np.where(d < 104, z + (610 - 6 * smooth(80, 20, d) - z) * smooth(104, 84, d), z)
        z = z + (6 - z) * smooth(330, 262, r)
        for q, top in LEVELS:
            z = z + (top - z) * smooth(q + 1, q - 4, r)
        # Inside each ring the streets climb a little toward the next wall.
        z = z + 9 * smooth(236, 166, r) * (r > 159) + 11 * smooth(148, 84, r) * (r > 77) * (r < 156)
        return z

    # The road up the Meneltarma is cut into the slope and never goes down.
    climb = np.column_stack([MOUNTAIN_WAY, np.maximum.accumulate(land(*MOUNTAIN_WAY.T))])
    climb[:, 2] = np.convolve(np.pad(climb[:, 2], 12, "edge"), np.ones(25) / 25, "valid")

    def height(x, y):
        z = np.array(land(x, y))
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        near = np.hypot(x - MOUNT[0], y - MOUNT[1]) < 700
        if not near.any():
            return z
        p = np.column_stack([x[near], y[near]])
        off, level_ = np.empty(len(p)), np.empty(len(p))
        for i in range(0, len(p), 4000):
            d = np.hypot(p[i : i + 4000, 0, None] - climb[:, 0], p[i : i + 4000, 1, None] - climb[:, 1])
            k = d.argmin(1)
            off[i : i + 4000], level_[i : i + 4000] = d[np.arange(len(k)), k], climb[k, 2]
        z[near] += (level_ - z[near]) * smooth(24, 11, off)
        return z

    def extra(x, y, z, slope):
        r = np.hypot(x, y)
        yield smooth(250, 244, r), PAVE, PAVING
        far = np.hypot(x - MOUNT[0], y - MOUNT[1])
        farm = smooth(300, 340, r) * smooth(1050, 1150, far) * smooth(0.22, 0.12, slope) * smooth(-0.25, 0.0, noise(x, y, 330))
        yield 0.85 * farm, (0.29, 0.255, 0.085), GRASS
        yield 0.9 * farm * smooth(0.25, 0.4, noise(x + 900, y, 120)), (0.22, 0.17, 0.085), SOIL

    fine = np.arange(-300, 301, 6.6)
    left = np.concatenate([np.arange(-2300, -2060, 40), np.arange(-2060, -780, 14), np.arange(-780, -305, 19)])
    xs = np.concatenate([left, fine, np.arange(318, 600, 26), np.arange(600, 1900, 70)])
    south = np.concatenate([np.arange(306, 1000, 27), np.arange(1000, 1900, 70)])
    north = np.concatenate([np.arange(306, 960, 14), np.arange(960, 1900, 60)])
    ys = np.concatenate([-south[::-1], fine, north])
    c.ground(xs, ys, height, c.land((0.150, 0.215, 0.065), (0.37, 0.36, 0.335), extra=extra, steep=(0.75, 1.15)))

    rings = [np.array(arc(q, step=6)) for q in (222, 188, 134, 106)]
    spokes = []
    for k in range(SPOKES):
        a = k * TAU / SPOKES
        spokes.append(np.array([polar(q, a) for q in np.arange(163 if k % 2 else 181, 243, 6)]))
        if k % 2 == 0:
            spokes.append(np.array([polar(q, a) for q in np.arange(100, 153, 6)]))
    for line in (*rings, *spokes):
        c.road(line, 7, (0.62, 0.60, 0.53), lift=0.3)
    walls(c)
    citadel(c)
    placed = []
    # Noble houses with towers and domes break the line of the roofs.
    for k in range(12):
        a = (k + 0.5) * TAU / 12
        q = polar(205 if k % 2 else 121, a)
        z = level(c, *q, 6)
        if k % 3 == 0:
            rotunda(c, *q, z, 8, 11)
            placed.append((*q, 12))
        else:
            arnor.tower(c, *q, z, 4.6, 34 + 5 * (k % 4), PALE_, ROOFS[k % 2], levels=3)
            placed.append((*q, 9))
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2 + 0.2
        q = polar(205, a)
        arnor.hall(c, *q, a + math.pi / 2, 34, 13, level(c, *q, 14), 13, color=PALE_, slate=ROOFS[k % 2])
        placed.append((*q, 21))
    for k in range(4):
        q = polar(121, k * math.pi / 2 + 0.36)
        arnor.hall(c, *q, k * math.pi / 2 + 0.36 + math.pi / 2, 24, 10, level(c, *q, 10), 11, color=PALE_, slate=ROOFS[(k + 1) % 2])
        placed.append((*q, 15))

    def ok(x, y, half):
        r = math.hypot(x, y)
        if abs(y) < half + 8 or abs(x) < half + 8:
            return False
        return 163 + half < r < 243 - half or 81 + half < r < 153 - half

    def home(x, y, a, l, w):
        z = level(c, x, y, w * 0.4)
        roof = ROOFS[rng.choice(4, p=(0.42, 0.18, 0.2, 0.2))]
        wall = np.asarray(PALE_) * rng.uniform(0.9, 1.06)
        h = rng.uniform(7, 12)
        c.house(x, y, a, l, w, z, h, w * 0.5, roof, wall, ASHLAR, hip=0.7 if rng.random() < 0.45 else 0, eaves=0.6, chimney=0, sunk=6)
        if rng.random() < 0.16:
            arnor.cap(c, *polar(l * 0.32, a, x, y), z + h + w * 0.3, 2.0, roof, 2.4, mark=False)

    c.settle([*rings, *spokes], ok, home, size=(11, 17), aspect=(0.58, 0.74), setback=4.4, spacing=(0.6, 4), skip=0.06, placed=placed)
    lines = [*rings, *spokes]
    free = lambda x, y: ok(x, y, 2) and min(gap(x, y, s)[0] for s in lines) > 5 and all(math.hypot(x - u, y - v) > m + 2 for u, v, m in placed)
    c.spread(330, (-240, 240, -240, 240), free, (2, 3.8), 0.15, color=(0.12, 0.17, 0.05), detail=1)
    ways = roads(c)
    wide = lambda x, y: math.hypot(x, y) > 285 and noise(x, y, 150) > 0.12 and c.at(x, y) < 330 and min(gap(x, y, w)[0] for w in ways) > 9
    c.spread(1900, (-2000, 1300, -1200, 1300), wide, (4, 7.5), 0.25, color=(0.115, 0.17, 0.045), detail=-1, steep=0.9)
    c.reach = 18
    return c


def level(c, x, y, r=8):
    return max(c.at(*polar(r, a, x, y)) for a in np.arange(8) * TAU / 8)


def rotunda(c, x, y, z, r, h, cover=GOLD, stars=True):
    """A round hall with piers and a gilded dome."""
    c.lathe(x, y, [(r * 1.3, z - 8), (r * 1.3, z + 0.8), (0, z + 0.8)], STONE_, ASHLAR, 32)
    c.lathe(x, y, [(r, z), (r, z + h), (r * 1.12, z + h + 0.5), (r * 1.12, z + h + 1.3), (r * 0.95, z + h + 1.3), (r * 0.95, z + h + 2.6)], PALE_, ASHLAR, 32)
    n = 12
    for k in range(n):
        a = k * TAU / n
        c.box(*polar(r * 1.05, a, x, y), a, r * 0.16, r * 0.14, z, z + h + 0.4, PALE_, ASHLAR, taper=0.9)
        a += math.pi / n
        c.window(*polar(r * 0.995, a, x, y), z + (0.8 if k == 0 else h * 0.2), a, r * 0.24, h * (0.6 if k == 0 else 0.55), color=(0.10, 0.07, 0.04) if k == 0 else None, pointed=True, frame=0.2)
    c.dome(x, y, z + h + 2.6, r * 0.97, cover, METAL if stars else TILES, rise=0.95, sides=32, rings=8, tip=False)
    top = z + h + 2.6 + r * 0.92
    c.lathe(x, y, [(r * 0.16, top - 0.2), (r * 0.13, top + r * 0.22), (r * 0.18, top + r * 0.25), (0, top + r * 0.62)], arnor.SILVER, METAL, 10)


def roads(c):
    ways = [
        spline([(258, 0), (330, 0), (430, -14), (700, -90), (1100, -60), (1850, -140)], 10),
        spline([(-258, 0), (-330, 6), (-470, 60), (-640, 90), (-800, 150)], 10),
        spline([(0, -258), (10, -340), (-60, -560), (40, -900), (0, -1850)], 10),
        spline([(0, 258), (-10, 340), (50, 560), (190, 900), (240, 1850)], 10),
    ]
    for line in ways:
        c.road(line, 8, (0.60, 0.565, 0.46), lift=0.5)
    c.road(MOUNTAIN_WAY, 11, (0.53, 0.50, 0.41), GRASS, lift=1.2)
    return [*ways, MOUNTAIN_WAY]


def ring_wall(c, q, foot, top, gates, thick, half, bay):
    edges = sorted(gates)
    for low, high in zip(edges, [*edges[1:], edges[0] + TAU]):
        t = np.linspace(low + half / q, high - half / q, 26)
        arnor.curtain(c, [polar(q, a) for a in t], foot, top, thick, STONE_, bay=bay)


def walls(c):
    q, z = LEVELS[0]
    four = [k * math.pi / 2 for k in range(4)]
    ring_wall(c, q, 2, z + 9, four, 5, 13, 13)
    for k in range(16):
        if k % 4:
            a = k * TAU / 16
            arnor.tower(c, *polar(q + 1, a), 5, 7, 38, STONE_, GOLD if k % 2 else BLUE_, foot=8, turn=a + math.pi / 8)
    for k, a in enumerate(four):
        g = polar(q + 1, a)
        c.stairs(*polar(q + 34, a), a + math.pi, 13, 6, z, 30, PAVE, 30)
        c.box(*polar(q + 2, a), a, 12, 14, 0, z, STONE_, ASHLAR, top_kind=PAVING)
        arnor.gatehouse(c, *g, z, a, 10 if k == 0 else 8, 27 if k == 0 else 23, 13, PALE_, slate=GOLD, reach=1.35, tall=1.75)
        for side in (-1, 1):
            r = 10 if k == 0 else 8
            for n in range(3 if k == 0 else 1):
                s = polar(side * 14, a + math.pi / 2, *polar(q + 44 + 21 * n, a))
                arnor.king(c, *s, c.at(*s), a + side * -math.pi / 2, 17, PALE_)
            face = polar(side * (r * 0.95 + r * 1.08), a + math.pi / 2, *polar(1.5 + r * 0.98, a, *g))
            arnor.pennon(c, *face, z + 27, a, r * 0.45, 11, (0.05, 0.10, 0.22))
    q, z = LEVELS[1]
    ring_wall(c, q, 20, z + 7, four, 4, 10, 12)
    for k in range(12):
        if k % 3:
            a = k * TAU / 12
            arnor.tower(c, *polar(q + 1, a), 27, 5, 34, STONE_, BLUE_ if k % 2 else GOLD, foot=8, turn=a + math.pi / 8, levels=2)
    for a in four:
        c.stairs(*polar(q + 24, a), a + math.pi, 11, c.at(*polar(q + 25, a)), z, 21, PAVE, 26)
        c.box(*polar(q + 1, a), a, 10, 12, 20, z, STONE_, ASHLAR, top_kind=PAVING)
        arnor.gatehouse(c, *polar(q + 1, a), z, a, 7.5, 20, 10, PALE_, slate=GOLD, reach=1.2, tall=1.7)


def citadel(c):
    """The citadel of Elros: the court of Nimloth, the King's house and the tower."""
    q, z = LEVELS[2]
    z += 0.2
    c.lathe(0, 0, [(q + 3.5, z - 38), (q + 1, z - 4), (q + 1, z), (0, z)], STONE_, ASHLAR, 72)
    c.lathe(0, 0, [(q, z + 0.08), (0, z + 0.08)], (0.63, 0.61, 0.55), PAVING, 72)
    n = 36
    for k in range(n):
        a = (k + 0.5) * TAU / n
        if away(a, 0) > 0.2:
            c.window(*polar(q + 3.0, a), z - 27, a, 6.5, 17, color=np.asarray(STONE_) * 0.7, frame=0.2, out=0.3, pointed=True)
            c.box(*polar(q + 2.4, a + math.pi / n), a + math.pi / n, 5, 2.4, z - 38, z - 3, STONE_, ASHLAR, taper=0.8)
    ring_wall(c, q - 1, z - 5, z + 5, [0.0], 3, 9, 13)
    for k in range(1, 10):
        a = k * TAU / 10
        arnor.tower(c, *polar(q, a), z - 6, 4.2, 25, PALE_, GOLD, foot=30, turn=a + math.pi / 8, levels=2)
    # A great stair climbs to the court from the east.
    low = c.at(q + 34, 0)
    c.stairs(q + 36, 0, math.pi, 15, low, z, 34, (0.66, 0.64, 0.58), 50)
    for side in (-1, 1):
        for i in range(8):
            c.box(q + 36 - (i + 0.5) * 34 / 8, side * 9, 0, 34 / 8 + 0.02, 3, low - 8, low + (z - low) * (i + 1) / 8 + 1.6, STONE_, ASHLAR)
        arnor.king(c, q + 40, side * 11, c.at(q + 40, side * 11), 0, 16, PALE_)
    arnor.gatehouse(c, q - 1, 0, z, 0, 7, 17, 8, PALE_, slate=GOLD, reach=1.1)
    # Nimloth stands in a round lawn with water about it.
    x = 35.0
    c.lathe(x, 0, [(12.4, z), (12.4, z + 0.9), (11.7, z + 0.9), (11.7, z + 0.4)], PALE_, ASHLAR, 40)
    c.lathe(x, 0, [(11.7, z + 0.6), (8.6, z + 0.6)], (0.06, 0.15, 0.17), WATER, 40)
    c.lathe(x, 0, [(9, z), (9, z + 0.9), (8.5, z + 0.9), (0, z + 1.3)], (0.12, 0.21, 0.06), GRASS, 40)
    elven.white_tree(c, x, 0, z + 1.1, 19, 11)
    # The King's house in two wings, a rotunda at the end of each, the tower between them.
    x = -14.0
    arnor.hall(c, x, 0, math.pi / 2, 84, 20, z, 20, 17, PALE_, GOLD)
    arnor.hall(c, x - 18, 0, 0, 52, 18, z, 18, 15, PALE_, GOLD)
    for side in (-1, 1):
        rotunda(c, 6, side * 41, z, 10, 13)
        arnor.tower(c, x + 10, side * 17, z, 4.4, 46, PALE_, BLUE_, levels=3, steep=3)
        arnor.tower(c, x - 10, side * 17, z, 4.4, 46, PALE_, BLUE_, levels=3, steep=3)
        arnor.pennon(c, x + 10.8, side * 8, z + 18, 0, 3.2, 13, (0.05, 0.10, 0.22))
    c.arch(x + 13, 0, 0, 6, 11, 6, 11, 17, z, PALE_, door=(0.34, 0.23, 0.08))
    arnor.star(c, x + 16.4, 0, z + 14, 0, 1.7, (0.75, 0.55, 0.2))
    arnor.tower(c, x, 0, z, 11.5, 92, PALE_, GOLD, tiers=3, steep=3.6, foot=0, levels=6)
