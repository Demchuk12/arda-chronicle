"""Hobbiton: the Hill, Bag End, Bagshot Row, the Party Tree and the mill on the Water.

The Hobbit, chapter 1, and The Fellowship of the Ring, book I, chapter 1. Bag End lies under
the Hill with a round green door, its best windows looking over the garden and meadows to
the river; Bagshot Row is dug just below; a tree stands in the field to the south; the road
runs down past the mill and over the bridge to the green. The Return of the King, book VI, chapter 8, shows
Bywater: the wide Pool with an avenue of trees beside the road, hobbit-holes in its northern bank, the
Green Dragon as the last house on the side of Hobbiton and the farm of the Cottons. The mile between the
two villages is drawn shorter here.
"""

import math

import numpy as np

from folk import hobbit, strewn, wizard
from kit import *
from lamps import beast, cart, table
from places.bree import smial

S = 1.0
WATER_ = svg("M-900-180Q-500-90-250-127Q-150-124-60-125T96-121T250-105Q520-60 900-130", S, 9)[0]
MAIN = svg("M-900-20Q-500-110-246-54Q-120-26 0 4T246 60Q520 130 900 90", S)[0]
LANES = [spline([(-10, -4), (-11, 60), (-14, 122), (-13, 148), (2, 159), (44, 160), (92, 170)], 5)] + [svg(d, S)[0] for d in ("M-112-26Q-90 24-54 48T40 62T138 40", "M-58 47Q-62 88-90 122", "M42 62Q50 96 40 130", "M-13-148Q-60-148-112-152", "M70 20Q84-44 78-84")]
HILL = (22, 214)
# Bywater lies on the same road, where the Water widens into the Pool.
POOL = spline([(500, 70), (560, 44), (640, 42), (715, 60), (742, 98), (700, 130), (620, 146), (540, 134), (496, 104)], 8, closed=True)
BYWATER = [
    spline([(462, -92), (500, -20), (560, 14), (650, 12), (730, 28), (790, 64), (850, 60)], 5),
    spline([(600, -98), (612, -160), (590, -230), (610, -330)], 5),
    spline([(560, 14), (575, -40), (586, -98)], 5),
    spline([(690, 16), (700, -40), (690, -96)], 5),
    spline([(478, 60), (470, 130), (500, 168), (600, 186), (700, 176), (770, 150)], 5),
]
EAST_ROAD = spline([(-900, -470), (-500, -400), (-100, -390), (300, -350), (610, -330), (900, -300), (1200, -330)], 9)
BAG_END = 27.0
ROOFS = ((0.29, 0.21, 0.10), (0.24, 0.105, 0.05), (0.18, 0.12, 0.07))


def build():
    c = City(1420)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d = np.hypot((x - HILL[0]) / 1.35, y - HILL[1]) + 9 * noise(x, y, 60)
        z = 48 * smooth(98, 6, d) + 3.0 * noise.soft(x, y, 110) + 22 * smooth(330, 760, np.hypot(x, y)) * (0.4 + noise.soft(x, y, 260))
        # The Party Field lies level below the Hill.
        z = z + (6.0 - z) * smooth(60, 39, np.hypot((x + 62) / 1.1, y - 172))
        shelf = smooth(35, 24, np.abs(x - 30)) * smooth(150, 167, y) * smooth(191, 183, y)
        z = z * (1 - shelf) + BAG_END * shelf
        river = water(x, y)
        z = z * smooth(8, 60, river) + 1.4 * smooth(6, 30, river)
        return carve(z, river, -2.2, 8, 7)

    lanes = [MAIN, *LANES, *BYWATER, EAST_ROAD]
    village = lambda x, y: (np.abs(x - 630) < 190) & (y > -150) & (y < 215)

    def soil(x, y):
        r = np.hypot(x, y)
        return smooth(120, 150, r) * (np.min([gap(x, y, l)[0] for l in lanes], axis=0) > 13) * (water(x, y) > 26) * (np.hypot((x - 22) / 1.35, y - 214) > 108) * (r < 900) * ~village(x, y)

    def extra(x, y, z, slope):
        for k, line in enumerate(lanes):
            yield 0.9 * smooth(4.6 if line is MAIN or line is EAST_ROAD else 2.9, 1.6, gap(x, y, line)[0]), (0.29, 0.22, 0.13), GRASS
        yield 0.5 * smooth(15, 9, water(x, y)), (0.20, 0.19, 0.10), GRASS

    far = np.arange(-1300, -320, 38)
    grid = np.concatenate([far, np.arange(-320, 321, 5.6), -far[::-1]])
    xs = np.concatenate([far, np.arange(-320, 321, 5.6), np.arange(327, 860, 7.5), np.arange(890, 1310, 38)])
    c.ground(xs, grid, height, c.land((0.155, 0.205, 0.055), extra=extra, soil=soil, steep=(1.7, 2.6)))
    wet = inside(WATER_[:, 0], WATER_[:, 1], POOL) | (gap(WATER_[:, 0], WATER_[:, 1], POOL)[0] < 3)
    first, last = np.flatnonzero(wet)[[0, -1]]
    c.river(WATER_[: first + 2], 19, -0.6, (0.05, 0.10, 0.10))
    c.river(WATER_[last - 1 :], 19, -0.6, (0.05, 0.10, 0.10))
    c.sea(np.arange(480, 761, 40), np.arange(24, 165, 35), -0.62, (0.045, 0.095, 0.10), step=7)
    c.road(EAST_ROAD, 7, (0.31, 0.25, 0.16), GRASS, lift=0.2)
    c.road(dense(MAIN, 5), 6, (0.29, 0.225, 0.14), GRASS, lift=0.2)
    for line in (*LANES, *BYWATER):
        c.road(dense(line, 3), 3.4, (0.29, 0.225, 0.14), GRASS, lift=0.2)

    bag_end(c)
    party(c)
    mill(c)
    placed = [(HILL[0], HILL[1], 92), (-56, 168, 34), (16, 100, 20), (-46, -18, 24), (56, 14, 19), (478, 20, 24), (640, 90, 70), (300, -84, 18), (660, -196, 46), (740, 0, 14)]
    bywater(c)
    people(c, lanes)
    # The Grange and the inn on the green.
    c.house(-46, -18, -0.24, 30, 11, c.at(-46, -18), 3.6, 6.2, ROOFS[0], (0.50, 0.45, 0.34), PLASTER, THATCH, arched=False, chimney=0, eaves=0.9)
    c.house(-60, -31, 1.33, 17, 8.4, c.at(-60, -31), 3.2, 4.8, ROOFS[0], (0.20, 0.13, 0.07), TIMBER, THATCH, arched=False, chimney=0, eaves=0.8)
    c.house(56, 14, -0.24, 23, 9.6, c.at(56, 14), 5.4, 5, ROOFS[1], (0.55, 0.50, 0.38), PLASTER, arched=False, chimney=1, eaves=0.7)
    ok = lambda x, y, half: math.hypot(x, y) < 235 and water(x, y) > 24 and y < 108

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
    near = lambda x, y, half: 440 < x < 850 and -140 < y < 60 and water(x, y) > 18
    c.settle([MAIN, *BYWATER[:4]], near, home, size=(12, 16), aspect=(0.55, 0.66), setback=6.5, spacing=(5, 15), skip=0.1, placed=placed)
    clear = lambda x, y: min(gap(x, y, s)[0] for s in lanes) > 6 and water(x, y) > 13 and all(math.hypot(x - u, y - v) > m + 4 for u, v, m in placed)
    c.spread(330, (-260, 260, -260, 260), lambda x, y: clear(x, y) and rng.random() < 0.55, (2.4, 4.6), 0.02, detail=1)
    for k in range(60):
        # Willows and alders by the Water.
        p = WATER_[rng.integers(20, len(WATER_) - 20)]
        x, y = p + np.array([rng.uniform(-6, 6), rng.choice([-1, 1]) * rng.uniform(14, 21)])
        if water(x, y) > 13 and min(gap(x, y, s)[0] for s in lanes) > 7 and math.hypot(x - 16, y - 100) > 24:
            c.tree(x, y, rng.uniform(3, 4.6), color=(0.10, 0.155, 0.045), detail=1)
    c.spread(1500, (-950, 950, -950, 950), lambda x, y: math.hypot(x, y) > 260 and clear(x, y) and noise(x, y, 110) > 0.1, (3.6, 6.4), 0.12)
    # Orchard rows and hedged paddocks.
    for ox, oy, a in ((-150, 60, 0.1), (150, -150, -0.2)):
        for i in range(7):
            for j in range(5):
                x, y = polar(j * 8.5, a + math.pi / 2, *polar(i * 8.5, a, ox, oy))
                if clear(x, y):
                    c.tree(x, y, 2.4, color=(0.12, 0.17, 0.05), detail=0)
    # Long grass on the Hill, round the Party Field and along the Water.
    lawn = lambda x, y: (np.min([gap(x, y, s)[0] for s in lanes], axis=0) > 5) & (water(x, y) > 11) & (np.abs(x - 30) + np.abs(y - 171) > 38)
    c.sward(-20, 165, 120, 5200, lawn, (0.22, 0.55), (0.155, 0.205, 0.055))
    c.sward(30, 60, 170, 4200, lawn, (0.25, 0.6), (0.155, 0.205, 0.055))
    c.reach = 11
    return c


def water(x, y):
    """Distance from the middle of the Water; the Pool counts as a wide stretch of it."""
    pool = np.where(inside(x, y, POOL), -1, 1) * gap(x, y, POOL)[0]
    return np.minimum(gap(x, y, WATER_)[0], np.maximum(0, pool + 9))


def sign(c, x, y, a, color):
    """A painted board on a post."""
    z = c.at(x, y)
    c.box(x, y, a, 0.25, 0.25, z - 0.5, z + 4.6, np.asarray(OAK) * 1.4, TIMBER)
    c.box(*polar(0.8, a, x, y), a, 1.9, 0.16, z + 4.2, z + 4.4, np.asarray(OAK) * 1.4, TIMBER)
    c.box(*polar(1.0, a, x, y), a, 1.2, 0.1, z + 2.9, z + 4.0, color, PLASTER)


def bywater(c):
    """The Pool, the avenue, the Green Dragon and the farm of the Cottons."""
    rng = c.rng
    lime = (0.13, 0.19, 0.05)
    road = BYWATER[0]
    for q in road[8::3]:
        # An avenue of trees along the edge of the Pool.
        i = int(np.argmin(np.hypot(*(road - q).T)))
        d = road[min(i + 1, len(road) - 1)] - road[i - 1]
        a = math.atan2(d[1], d[0])
        x, y = polar(6.2, a + math.pi / 2, *q)
        if 498 < x < 745 and water(x, y) > 10.5:
            c.tree(x, y, rng.uniform(3.2, 4.2), color=lime, detail=1, tall=1.25)
    # The inn: a long house with two wings, stables and tables in the yard.
    x, y = 478, 20
    z = c.at(x, y)
    wash = (0.58, 0.53, 0.40)
    c.house(x, y, 1.15, 26, 10, z, 5.2, 5.4, ROOFS[0], wash, PLASTER, THATCH, storeys=2, arched=True, chimney=2, eaves=0.9)
    c.house(*polar(11, 1.15, *polar(9, 1.15 + math.pi / 2, x, y)), 1.15 + math.pi / 2, 14, 8, z, 3.4, 4.6, ROOFS[0], wash, PLASTER, THATCH, storeys=1, arched=True, chimney=1, eaves=0.8)
    c.house(*polar(-13, 1.15, *polar(12, 1.15 + math.pi / 2, x, y)), 1.15, 15, 7, z, 3, 3.8, ROOFS[0], (0.24, 0.16, 0.09), TIMBER, THATCH, arched=False, windows=False, chimney=0, eaves=0.7)
    sign(c, *polar(-10, 1.15 + math.pi / 2, x, y), 1.15, (0.06, 0.24, 0.07))
    for k in range(4):
        q = polar((k - 1.5) * 5, 1.15, *polar(-8.6, 1.15 + math.pi / 2, x, y))
        h = c.at(*q)
        c.box(*q, 1.15, 2.6, 0.9, h + 0.65, h + 0.78, np.asarray(OAK) * 2, TIMBER)
        c.box(*q, 1.15, 0.3, 0.7, h, h + 0.65, np.asarray(OAK) * 1.6, TIMBER)
        for s in (-1, 1):
            c.box(*polar(s * 0.95, 1.15 + math.pi / 2, *q), 1.15, 2.6, 0.32, h, h + 0.42, np.asarray(OAK) * 1.7, TIMBER)
    # The Ivy Bush on the road between the villages.
    x, y = 300, -84
    z = c.at(x, y)
    c.house(x, y, -0.12, 19, 9, z, 3.4, 5, ROOFS[1], wash, PLASTER, storeys=1, arched=True, chimney=2, eaves=0.8)
    for k in range(16):
        c.blob(*polar(4.6, -0.12 - math.pi / 2, *polar(-9 + 1.2 * k, -0.12, x, y)), z + rng.uniform(0.6, 3), rng.uniform(0.7, 1.2), (0.06, 0.13, 0.04), LEAVES, 1.2, 0.25, 3, 6)
    sign(c, *polar(-9, -0.12 - math.pi / 2, *polar(6, -0.12, x, y)), -0.12, (0.08, 0.17, 0.05))
    # Old holes in the high bank north of the Pool.
    for x, y in ((520, 184), (556, 198), (592, 203), (628, 204), (664, 200), (700, 193), (736, 180)):
        smial(c, x, y, -math.pi / 2 + (x - 625) * 0.0022, rng.uniform(6, 7.2))
    # A jetty, boats and reeds.
    x, y = 610, 46
    c.box(x, y + 4, 0, 2, 16, 0.2, 0.45, np.asarray(OAK) * 1.9, TIMBER)
    for v in (-2, 3, 8, 11.5):
        for s in (-1, 1):
            c.box(x + s, y + v, 0, 0.24, 0.24, -3, 0.95, np.asarray(OAK) * 1.4, TIMBER)
    for u, v, a in ((604, 56, 1.4), (616, 52, 1.8), (660, 96, 0.4)):
        c.boat(u, v, -0.6, a, 5.4, np.asarray(OAK) * 1.7)
    for _ in range(260):
        q = POOL[rng.integers(len(POOL))]
        x, y = q + rng.normal(0, 2.6, 2)
        h = c.at(x, y)
        if -2 < h < 0.5 and math.hypot(x - 610, y - 46) > 9:
            for _ in range(3):
                u, v = x + rng.uniform(-0.6, 0.6), y + rng.uniform(-0.6, 0.6)
                c.lathe(u, v, [(0.09, h - 0.2), (0.06, 0.6), (0, rng.uniform(1.2, 2.1))], (0.22, 0.25, 0.08), LEAVES, 3)
    # The farm of the Cottons on South Lane: house, barns and a yard within a wall.
    x, y = 660, -196
    z = c.at(x, y)
    c.house(x, y + 14, 0.05, 24, 10, z, 4.6, 5.2, ROOFS[0], wash, PLASTER, THATCH, storeys=2, arched=True, chimney=2, eaves=0.9)
    c.house(x + 21, y - 6, 1.6, 26, 9.5, c.at(x + 21, y - 6), 4.2, 5.4, ROOFS[0], (0.22, 0.14, 0.08), TIMBER, THATCH, arched=False, windows=False, chimney=0, eaves=0.8)
    c.house(x - 4, y - 22, 0.05, 22, 8, c.at(x - 4, y - 22), 3, 4.4, ROOFS[1], (0.42, 0.24, 0.15), ASHLAR, arched=False, windows=False, chimney=0, eaves=0.6)
    yard = [(x - 24, y - 28), (x + 28, y - 28), (x + 28, y + 24), (x - 24, y + 24), (x - 24, y + 6)]
    for p, q in zip([(x - 24, y - 6), *yard], yard):
        low = min(c.at(*p), c.at(*q))
        c.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, math.atan2(q[1] - p[1], q[0] - p[0]), math.dist(p, q), 0.7, low - 1.5, max(c.at(*p), c.at(*q)) + 1.4, (0.40, 0.36, 0.28), ROCK)
    for u, v in ((-16, -6), (-12, -10), (8, -4)):
        h = c.at(x + u, y + v)
        c.lathe(x + u, y + v, [(1.9, h - 0.3), (2.4, h + 1.8), (1.4, h + 3.6), (0, h + 4.6)], (0.42, 0.33, 0.13), THATCH, 10)
    # The smithy with its open shed.
    x, y = 740, 0
    z = c.at(x, y)
    c.house(x, y, 0.3, 12, 8, z, 3, 4.2, ROOFS[2], (0.42, 0.24, 0.15), ASHLAR, arched=True, chimney=1, eaves=0.8)
    c.blob(*polar(5.2, 0.3 - math.pi / 2, x, y), z + 0.9, 0.5, (0.9, 0.35, 0.08), GLOW, 1, 0.2, 3, 6)


def allotment(c, k, x, y, a):
    """Front of a hole in Bagshot Row: a hedge, a path and a kitchen garden."""
    for s in (-1, 1):
        q = polar(s * 7.5, a + math.pi / 2, *polar(9.6, a, x, y))
        for t in np.linspace(-2.2, 2.2, 6):
            u = polar(t, a, *q)
            c.blob(*u, c.at(*u) + 0.4, 0.8, (0.08, 0.14, 0.035), LEAVES, 1.0, 0.2, 3, 6)
        q = polar(s * 4, a + math.pi / 2, *polar(9.6, a, x, y))
        for n in range(3):
            u = polar(-1.7 + 1.7 * n, a, *q)
            h = c.at(*u)
            c.box(*u, a, 1.1, 4.4, h - 0.6, h + 0.24, (0.13, 0.09, 0.055), SOIL)
            for t in np.linspace(-1.8, 1.8, 6):
                w = polar(t, a + math.pi / 2, *u)
                c.blob(*w, h + 0.35, 0.33, ((0.15, 0.24, 0.05), (0.09, 0.17, 0.05), (0.20, 0.23, 0.09), (0.33, 0.10, 0.07))[(n + k) % 4], LEAVES, 0.9, 0.2, 2, 5, base=0)
    c.road([polar(5.5, a, x, y), polar(12.4, a, x, y)], 1.6, (0.44, 0.40, 0.32), lift=0.15)


def garden(c, x, y, a, rng):
    z = c.at(x, y)
    if abs(c.at(x + 4, y) - z) > 1.6 or water(x, y) < 14:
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
        smial(c, 6 + 25 * k, 147 + 1.2 * k, a, 6.6)
        allotment(c, k, 6 + 25 * k, 147 + 1.2 * k, a)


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


def people(c, lanes):
    """Hobbits everywhere: the hundred and forty-four guests, neighbours in the lanes, and Gandalf at the gate with his cart."""
    rng = np.random.default_rng(341)
    at = lambda x, y: c.at(x, y)
    def some(spots):
        for k, (x, y, a, z) in enumerate(spots):
            with c.spare(k % 3 > 0):
                hobbit(c, x, y, z, a, rng)
    x, y = -56, 168
    level = lambda q: abs(at(q[0] + 3, q[1]) - at(q[0] - 3, q[1])) + abs(at(q[0], q[1] + 3) - at(q[0], q[1] - 3)) < 1.9 and at(*q) > 3
    seats, tables = [], 0
    for r in (17, 25.5, 34):
        n = int(r * TAU / 9.6)
        for k in range(n):
            a = k * TAU / n + 0.3 * r
            q = polar(r, a, x, y)
            if not level(q) or min(gap(*q, s)[0] for s in lanes) < 5 or away(a, -1.4) < 0.24 or r > 20 and away(a, -2.7) < 0.35 or r > 20 and away(a, -0.9) < 1.25 and 22 < r < 28:
                continue
            tables += 1
            turn, z = a + math.pi / 2, at(*q)
            with c.grown(*q, z, 0.72):
                table(c, *q, turn, 8.4, z, rng, cloth=(0.70, 0.68, 0.61), trim=((0.46, 0.13, 0.08), (0.13, 0.27, 0.10), (0.52, 0.38, 0.12))[tables % 3])
            for u in np.arange(-2.4, 2.5, 0.95):
                for s in (-1, 1):
                    if rng.random() < 0.85:
                        p = polar(s * 1.14, turn + math.pi / 2, *polar(u, turn, *q))
                        seats.append((*p, turn - s * math.pi / 2, z + 0.02))
    for _ in range(46):
        # The young ones dance and run among the tables.
        q = polar(rng.uniform(9, 40), rng.uniform(0, TAU), x, y)
        if level(q):
            a = rng.uniform(0, TAU)
            seats += [(*q, a, at(*q)), (q[0] + 0.7, q[1] + 0.3, a + math.pi, at(q[0] + 0.7, q[1] + 0.3))]
    some(seats)
    # Bilbo stands on a chair under the tree, between two lanterns.
    q = polar(5.6, -1.25, x, y)
    z = at(*q)
    c.box(*q, -1.25, 0.6, 0.6, z, z + 0.62, np.asarray(OAK) * 2, TIMBER)
    hobbit(c, *q, z + 0.62, -1.25, rng, (0.46, 0.33, 0.08), 1.08, (0.30, 0.19, 0.09))
    tones = ((0.95, 0.55, 0.14), (0.90, 0.26, 0.10), (0.40, 0.75, 0.24), (0.95, 0.72, 0.25))
    posts = [polar(13, k * TAU / 9, x, y) for k in range(9)] + [polar(30, k * TAU / 14, x, y) for k in range(14)]
    for k, q in enumerate(posts):
        if not level(q):
            continue
        z = at(*q)
        c.tube([(*q, z - 0.3), (*q, z + 3.2)], 0.07, np.asarray(OAK) * 1.7, TIMBER, 4)
        c.blob(*q, z + 3.4, 0.26, tones[k % 4], GLOW, 1.2, 0, 3, 7, base=-1)
        end = posts[(k + 1) % 9] if k < 9 else posts[9 + (k - 8) % 14]
        if level(end) and math.dist(q, end) < 16:
            for t in np.linspace(0, 1, 7)[1:-1]:
                p = np.array(q) + (np.array(end) - q) * t
                c.blob(*p, z + (at(*end) - z) * t + 3.15 - 2.6 * t * (1 - t), 0.15, tones[int(t * 6 + k) % 4], GLOW, 1.2, 0, 2, 6, base=-1)
    for k, (r, a) in enumerate(((44, -2.9), (43, 1.75), (43, 2.7))):
        # Striped tents for the kitchens and the rain.
        q = polar(r, a, x, y)
        if min(gap(*q, s)[0] for s in lanes) < 7 or at(*q) < 2.5:
            continue
        z = min(at(*polar(4.6, b, *q)) for b in np.arange(6))
        for i in range(16):
            b0, b1 = i * TAU / 16, (i + 1) * TAU / 16
            tone = (0.66, 0.62, 0.52) if i % 2 else ((0.46, 0.13, 0.08), (0.13, 0.27, 0.10), (0.52, 0.38, 0.12))[k]
            c.quads([(*polar(4.6, b0, *q), z - 0.4), (*polar(4.6, b1, *q), z - 0.4), (*polar(4.8, b1, *q), z + 2.6), (*polar(4.8, b0, *q), z + 2.6)], tone, PLASTER)
            c.face([(*polar(5.1, b0, *q), z + 2.5), (*polar(5.1, b1, *q), z + 2.5), (*q, z + 6.4)], tone, PLASTER)
        c.banner(*q, z + 6, 2.6, (0.52, 0.38, 0.12), 0.4, 1.5)
    # Gandalf has come with a cart of fireworks, and Bilbo's neighbours look over the hedge.
    x, y = 30, 157.2
    wizard(c, x + 0.4, y - 0.2, at(x, y) + 0.25, math.pi / 2, light=False)
    q = (x + 7.5, y + 2.9)
    with c.grown(*q, at(*q), 0.8):
        cart(c, *q, at(*q) + 0.25, math.pi, rng)
        beast(c, *polar(3.5, math.pi, *q), at(*q) + 0.25, math.pi, 1.5, "horse", rng, (0.34, 0.25, 0.17), graze=False)
    for k in range(7):
        p = (q[0] + rng.uniform(-1, 1), q[1] + rng.uniform(-0.4, 0.4))
        c.tube([(*p, at(*q) + 1.2), (p[0] + rng.uniform(-0.2, 0.2), p[1], at(*q) + 2.3)], 0.07, tones[k % 4], PLASTER, 5)
    some([(x + u, y + v, a, at(x + u, y + v) + 0.2) for u, v, a in ((-3.2, 1.6, 0.3), (-4.0, 0.7, 0.4), (-3.7, 2.4, 0.0), (11.4, 1.2, 2.8), (12.3, 2.6, 3.0), (-2.6, -0.7, 0.5))])
    # Sam and the Gaffer look after the garden of Bag End.
    for u, v, a in ((7.4, 171.5, 2.0), (-8.2, 168.9, 1.2)):
        hobbit(c, 30 + u, v, BAG_END + 0.05, a, rng, (0.30, 0.20, 0.10) if u > 0 else (0.36, 0.30, 0.22), hair=(0.34, 0.21, 0.09) if u > 0 else (0.52, 0.50, 0.47))
    spots = []
    for line, count in ((MAIN, 60), *((s, 14) for s in LANES), *((s, 14) for s in BYWATER)):
        p = np.array([q for q in dense(line, 4) if -260 < q[0] < 840 and -260 < q[1] < 260])
        if len(p) > 3:
            spots += [q for q in strewn(c, rng, p, count, 1.4, 0.22) if q[3] > 0.6]
    # Drinkers before the Green Dragon.
    for k in range(4):
        q = polar((k - 1.5) * 5, 1.15, *polar(-8.6, 1.15 + math.pi / 2, 478, 20))
        for u in (-0.8, 0.1, 0.9):
            for s in (-1, 1):
                p = polar(s * 0.95, 1.15 + math.pi / 2, *polar(u, 1.15, *q))
                spots.append((*p, 1.15 - s * math.pi / 2, at(*p) + 0.05))
    some(spots)
    for x, y, a, kind in ((-92, -14, 0.5, "ox"), (-100, -22, 2.2, "ox"), (-84, -26, 1.1, "ox"), (96, 40, 0.4, "horse"), (104, 48, 3.0, "horse"), (640, -160, 0.3, "ox"), (650, -152, 2.4, "ox"), (630, -148, 1.0, "horse"), (566, -60, 0.6, "horse")):
        if water(x, y) > 14:
            beast(c, x, y, at(x, y), a, 1.2, kind, rng, {"ox": (0.33, 0.17, 0.08), "horse": (0.27, 0.17, 0.09)}[kind])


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
