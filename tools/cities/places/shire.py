"""Hobbiton: the Hill, Bag End, Bagshot Row, the Party Tree and the mill on the Water.

The Hobbit, chapter 1, and The Fellowship of the Ring, book I, chapter 1. Bag End lies under
the Hill with a round green door, its best windows looking over the garden and meadows to
the river; Bagshot Row is dug just below; a tree stands in the field to the south; the road
runs down past the mill and over the bridge to the green.
"""

import math

import numpy as np

from kit import *
from places.bree import smial

S = 1.0
WATER_ = svg("M-900-180Q-500-90-250-127Q-150-124-60-125T96-121T250-105Q520-60 900-130", S, 9)[0]
MAIN = svg("M-900-20Q-500-110-246-54Q-120-26 0 4T246 60Q520 130 900 90", S)[0]
LANES = [svg(d, S)[0] for d in ("M-10 4Q-6-60-14-122T-4-152Q12-160 44-158T92-168", "M-112-26Q-90 24-54 48T40 62T138 40", "M-58 47Q-62 88-90 122", "M42 62Q50 96 40 130", "M-14-146Q-60-150-112-160", "M70 20Q84-44 78-84")]
HILL = (22, 214)
BAG_END = 27.0
ROOFS = ((0.29, 0.21, 0.10), (0.24, 0.105, 0.05), (0.18, 0.12, 0.07))


def build():
    c = City(1420)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d = np.hypot((x - HILL[0]) / 1.35, y - HILL[1]) + 9 * noise(x, y, 60)
        z = 48 * smooth(98, 6, d) + 3.0 * noise.soft(x, y, 110) + 22 * smooth(330, 760, np.hypot(x, y)) * (0.4 + noise.soft(x, y, 260))
        shelf = smooth(35, 24, np.abs(x - 30)) * smooth(150, 167, y) * smooth(191, 183, y)
        z = z * (1 - shelf) + BAG_END * shelf
        river, _ = gap(x, y, WATER_)
        z = z * smooth(8, 60, river) + 1.4 * smooth(6, 30, river)
        return carve(z, river, -2.2, 8, 7)

    lanes = [MAIN, *LANES]

    def soil(x, y):
        r = np.hypot(x, y)
        return smooth(120, 150, r) * (np.min([gap(x, y, l)[0] for l in lanes], axis=0) > 13) * (gap(x, y, WATER_)[0] > 26) * (np.hypot((x - 22) / 1.35, y - 214) > 108) * (r < 620)

    def extra(x, y, z, slope):
        for k, line in enumerate(lanes):
            yield 0.9 * smooth(4.6 if k == 0 else 2.9, 1.6, gap(x, y, line)[0]), (0.29, 0.22, 0.13), GRASS
        yield 0.5 * smooth(15, 9, gap(x, y, WATER_)[0]), (0.20, 0.19, 0.10), GRASS

    far = np.arange(-1300, -320, 38)
    grid = np.concatenate([far, np.arange(-320, 321, 5.6), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.155, 0.205, 0.055), extra=extra, soil=soil, steep=(1.7, 2.6)))
    c.river(WATER_, 19, -0.6, (0.05, 0.10, 0.10))
    c.road(dense(MAIN, 5), 6, (0.29, 0.225, 0.14), GRASS, lift=0.2)
    for k, line in enumerate(LANES):
        c.road(dense(line, 3), 3.4, (0.29, 0.225, 0.14), GRASS, lift=0.2)

    bag_end(c)
    party(c)
    mill(c)
    placed = [(HILL[0], HILL[1], 92), (-56, 168, 34), (16, 100, 20), (-46, -18, 24), (56, 14, 19)]
    # The Grange and the inn on the green.
    c.house(-46, -18, -0.24, 30, 11, c.at(-46, -18), 3.6, 6.2, ROOFS[0], (0.50, 0.45, 0.34), PLASTER, THATCH, arched=False, chimney=0, eaves=0.9)
    c.house(-60, -31, 1.33, 17, 8.4, c.at(-60, -31), 3.2, 4.8, ROOFS[0], (0.20, 0.13, 0.07), TIMBER, THATCH, arched=False, chimney=0, eaves=0.8)
    c.house(56, 14, -0.24, 23, 9.6, c.at(56, 14), 5.4, 5, ROOFS[1], (0.55, 0.50, 0.38), PLASTER, arched=False, chimney=1, eaves=0.7)
    ok = lambda x, y, half: math.hypot(x, y) < 235 and gap(x, y, WATER_)[0] > 24 and y < 108

    def home(x, y, a, l, w):
        side = 1 if rng.random() < 0.5 else -1
        face = a + side * math.pi / 2
        # Doors look towards the lane they stand on.
        near = min(lanes, key=lambda s: gap(x, y, s)[0])
        if gap(*polar(5, face, x, y), near)[0] > gap(x, y, near)[0]:
            face += math.pi
        if rng.random() < 0.55:
            smial(c, x, y, face, rng.uniform(6, 7.6))
        else:
            z = c.at(x, y)
            thatch = rng.random() < 0.5
            c.house(x, y, a, l, w, z, 2.4, w * 0.5, ROOFS[0] if thatch else ROOFS[1 + rng.integers(2)], (0.55, 0.50, 0.38) if rng.random() < 0.6 else (0.33, 0.17, 0.11), PLASTER, THATCH if thatch else TILES, storeys=1, arched=True, chimney=1, eaves=0.8)
        garden(c, *polar(w / 2 + 6.5, face + math.pi, x, y), a, rng)

    c.settle(lanes, ok, home, size=(12, 16), aspect=(0.55, 0.66), setback=6.5, spacing=(9, 24), skip=0.18, placed=placed)
    clear = lambda x, y: min(gap(x, y, s)[0] for s in lanes) > 6 and gap(x, y, WATER_)[0] > 13 and all(math.hypot(x - u, y - v) > m + 4 for u, v, m in placed)
    c.spread(330, (-260, 260, -260, 260), lambda x, y: clear(x, y) and rng.random() < 0.55, (2.4, 4.6), 0.02, detail=1)
    for k in range(60):
        # Willows and alders by the Water.
        p = WATER_[rng.integers(20, len(WATER_) - 20)]
        x, y = p + np.array([rng.uniform(-6, 6), rng.choice([-1, 1]) * rng.uniform(14, 21)])
        if min(gap(x, y, s)[0] for s in lanes) > 7 and math.hypot(x - 16, y - 100) > 24:
            c.tree(x, y, rng.uniform(3, 4.6), color=(0.10, 0.155, 0.045), detail=1)
    c.spread(1500, (-950, 950, -950, 950), lambda x, y: math.hypot(x, y) > 260 and clear(x, y) and noise(x, y, 110) > 0.1, (3.6, 6.4), 0.12)
    # Orchard rows and hedged paddocks.
    for ox, oy, a in ((-150, 60, 0.1), (150, -150, -0.2)):
        for i in range(7):
            for j in range(5):
                x, y = polar(j * 8.5, a + math.pi / 2, *polar(i * 8.5, a, ox, oy))
                if clear(x, y):
                    c.tree(x, y, 2.4, color=(0.12, 0.17, 0.05), detail=0)
    c.reach = 11
    return c


def garden(c, x, y, a, rng):
    z = c.at(x, y)
    if abs(c.at(x + 4, y) - z) > 1.6 or gap(x, y, WATER_)[0] < 14:
        return
    tones = ((0.10, 0.16, 0.04), (0.19, 0.20, 0.05), (0.30, 0.10, 0.08), (0.32, 0.25, 0.06), (0.13, 0.10, 0.06))
    for k in range(5):
        c.box(*polar((k - 2) * 1.5, a, x, y), a, 0.85, 5.4, z - 0.5, z + 0.28, tones[rng.integers(5)], GRASS)
    p = c.corners(x, y, a, 10, 7.5)
    for k in range(4):
        q, r = p[k], p[(k + 1) % 4]
        m = (q + r) / 2
        c.box(*m, math.atan2(*(r - q)[::-1]), math.dist(q, r), 0.14, z + 0.5, z + 0.75, (0.40, 0.35, 0.26), TIMBER)
        for t in np.linspace(0, 1, 5)[:-1]:
            c.box(*(q + (r - q) * t), 0, 0.16, 0.16, z - 0.6, z + 0.95, (0.40, 0.35, 0.26), TIMBER)


def bag_end(c):
    x, y = 30, 180
    a = -math.pi / 2
    z = BAG_END
    turf, wall = (0.15, 0.20, 0.055), (0.58, 0.52, 0.40)
    # The front bows gently out from under a deep brow of turf.
    front = lambda u: (x + u, y - 3.2 + 0.0075 * u * u)
    us = np.linspace(-20, 20, 17)
    line = np.array([front(u) for u in us])
    g = np.stack([np.column_stack([line, np.full(17, z + h) - (0.0035 * us**2 if h > 0 else 0)]) for h in (-1, 3.5)])
    c.surface(g, wall, PLASTER)
    rows = []
    for back, high in ((-0.9, 3.3), (-0.7, 3.9), (0.4, 4.6), (2.5, 5.2), (6, 5.4), (12, 5.0)):
        rows.append(np.column_stack([line + (0, back), np.full(17, z + high) + 0.25 * np.sin(us * 0.8) - 0.0035 * us**2]))
    c.surface(np.stack(rows), turf, GRASS, True)
    c.surface(np.stack([np.column_stack([line, np.full(17, z + 3.1)]), rows[0]])[:, ::-1], np.asarray(OAK) * 1.3, TIMBER)
    for side in (-1, 1):
        q = front(side * 20)
        c.blob(q[0] + side * 3.4, q[1] + 1.5, z + 1.2, 6.2, turf, GRASS, 0.75, 0.08, 4, 12, base=-0.5)
    for u in us[1::3]:
        q = front(u)
        c.box(q[0], q[1] - 0.05, 0, 0.35, 0.3, z - 0.3, z + 3.5, np.asarray(OAK) * 1.8, TIMBER)
    c.window(*front(0), z, a, 2.4, 2.4, round=True, color=(0.035, 0.16, 0.045), frame=0.4, out=0.25)
    c.blob(front(0)[0], front(0)[1] - 0.32, z + 1.2, 0.14, GOLD, METAL, 1, 0, 2, 6, base=-1)
    for u in (-16.2, -11.4, -6, 6, 11.4, 16.2):
        slope = math.atan(0.015 * u)
        c.window(*front(u), z + 0.9, a + slope, 1.8, 1.8, round=True, frame=0.3, out=0.12)
        c.box(front(u)[0], front(u)[1] - 0.35, slope, 2.0, 0.5, z + 0.35, z + 0.75, np.asarray(OAK) * 1.8, TIMBER)
        for k in (-0.6, 0, 0.6):
            c.blob(front(u)[0] + k, front(u)[1] - 0.4, z + 0.85, 0.32, ((0.36, 0.08, 0.08), (0.40, 0.31, 0.06), (0.24, 0.12, 0.30))[int(k * 2 + 1) % 3], LEAVES, 0.8, 0.2, 2, 5, base=0)
    for u, back in ((-12, 9), (8, 11), (15, 7)):
        h = c.at(x + u, y + back)
        c.box(x + u, y + back, 0, 1.0, 1.0, h - 1, h + 2.4, (0.33, 0.16, 0.10), ASHLAR)
        c.lathe(x + u, y + back, [(0.32, h + 2.4), (0.25, h + 3.2), (0, h + 3.2)], (0.36, 0.17, 0.09), PLASTER, 8)
    # A flagged path crosses the garden to the gate, then steps go down to the lane.
    c.road([(x, y - 3.4), (x, y - 13)], 1.9, (0.44, 0.40, 0.32), lift=0.12)
    top, foot = y - 13, y - 22
    for k in range(12):
        q = top - (top - foot) * k / 12
        h = z + (c.at(x, foot) - z) * (k + 1) / 12
        c.box(x, q - 0.38, 0, 2.1, 0.8, h - 1.2, h + 0.1, (0.42, 0.39, 0.32), ASHLAR)
    bloom = ((0.36, 0.07, 0.07), (0.42, 0.33, 0.06), (0.26, 0.13, 0.33), (0.55, 0.50, 0.42), (0.11, 0.18, 0.045))
    for side in (-1, 1):
        for row in range(2):
            v = y - 6.9 - 3.6 * row
            c.box(x + side * 9, v, 0, 14, 1.5, z - 0.5, z + 0.16, (0.12, 0.085, 0.055), SOIL)
            for u in np.arange(-6.6, 6.7, 0.95):
                s = c.rng.uniform(0.35, 0.62)
                c.blob(x + side * 9 + u, v + c.rng.uniform(-0.35, 0.35), z + 0.15, s, bloom[c.rng.integers(5)], LEAVES, 0.9, 0.25, 2, 5, base=0)
        # A picket fence round the garden.
        run = [(x + side * 1.4, y - 13.4), (x + side * 18, y - 13.4), (x + side * 21, y - 8)]
        for p, q in zip(run, run[1:]):
            d = math.atan2(q[1] - p[1], q[0] - p[0])
            m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            c.box(*m, d, math.dist(p, q), 0.1, z + 0.35, z + 0.5, (0.58, 0.54, 0.45), TIMBER)
            c.box(*m, d, math.dist(p, q), 0.1, z + 0.8, z + 0.95, (0.58, 0.54, 0.45), TIMBER)
            n = round(math.dist(p, q) / 0.9)
            t = np.linspace(0, 1, n)
            c.boxes(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, d, 0.22, 0.12, z - 0.8, z + 1.2, (0.58, 0.54, 0.45), TIMBER)
    c.tree(20, 214, 7.2, color=(0.10, 0.145, 0.04), detail=1, tall=0.8)
    # Bagshot Row in the bank below.
    for k in range(3):
        smial(c, 2 + 25 * k, 139 - 3 * abs(k - 1), a, 6.2)


def party(c):
    """The Party Tree in its field."""
    x, y = -56, 168
    c.tree(x, y, 12.5, color=(0.105, 0.155, 0.04), detail=2, tall=0.62)
    z = c.at(x, y)
    for k in range(5):
        a = -1.9 + k * 0.5
        q = polar(25, a, x, y)
        h = c.at(*q)
        c.box(*q, a, 5, 1.1, h, h + 0.8, np.asarray(OAK) * 2, TIMBER)
        for side in (-1, 1):
            c.box(*polar(side * 1.2, a + math.pi / 2, *q), a, 5, 0.4, h, h + 0.45, np.asarray(OAK) * 1.6, TIMBER)
    q = polar(30, -2.7, x, y)
    c.lathe(*q, [(5, c.at(*q) - 0.5), (5, c.at(*q) + 2.6), (2.6, c.at(*q) + 4.6), (0, c.at(*q) + 7.6)], (0.62, 0.56, 0.42), PLASTER, 14)


def mill(c):
    x, y = 16, 101
    z = 1.7
    c.house(x, y, -0.05, 15, 10, z, 7.4, 5.6, ROOFS[1], (0.45, 0.40, 0.31), ASHLAR, storeys=3, arched=False, chimney=1)
    c.house(x + 15, y - 5, 1.5, 11, 8, z, 3.6, 4.4, ROOFS[0], (0.52, 0.47, 0.35), PLASTER, THATCH, arched=False, chimney=1)
    wx, wy = x - 1, y + 7.0
    for k in range(16):
        a = k * TAU / 16
        u, h = 3.8 * math.cos(a), z + 1.6 + 3.8 * math.sin(a)
        c.box(wx + u, wy, 0, 0.8, 1.8, h - 0.5, h + 0.5, np.asarray(OAK) * 1.5, TIMBER)
        c.box(wx + u * 0.55, wy, 0, 0.5, 0.3, z + 1.6 + 2.1 * math.sin(a) - 0.6, z + 1.6 + 2.1 * math.sin(a) + 0.6, np.asarray(OAK) * 1.2, TIMBER)
    c.box(wx, wy, 0, 1.0, 3.4, z + 1.1, z + 2.1, OAK, TIMBER)
    # The bridge on the lane from the green to the Hill.
    c.bridge((-11.5, 107, 1.9), (-14.2, 146, 2.2), 5.2, 1.0, (0.43, 0.39, 0.32), 2, 1.5, 0.9, foot=-3, pier=2.4)
