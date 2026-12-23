"""Fornost Erain, the Norbury of the Kings, whole on the southern end of the North Downs.

The Fellowship of the Ring, book II, chapter 2, and The Return of the King, appendix A. The
books name the city, its walls and dikes and the ruin called Deadmen's Dike; its streets, towers
and royal hall are a reconstruction in the stern stone of the Dunedain.
"""

import math

import numpy as np

from kit import *

S = 1.2
WALL = svg("M-168-104L-96-176 22-190 132-150 186-46 170 78 96 160-30 186-142 134-190 18Z", S)[0]
STREETS = [svg(d, S)[0] for d in ("M20 178Q10 120 4 60T-14-24", "M-184 26Q-90 30 2 48T172 30", "M-132-108Q-120 0-96 104", "M118-134Q104-20 100 126", "M-108 96Q0 128 104 92", "M-120-60Q-96-140-14-150T108-84")]
KEEP = (-14 * S, 62 * S)
PALE_ = (0.47, 0.45, 0.40)
ROOFS = ((0.12, 0.14, 0.16), (0.17, 0.17, 0.165), (0.21, 0.15, 0.10), (0.13, 0.17, 0.20))


def build():
    c = City(1974)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d, _ = gap(x, y, WALL)
        s = np.where(inside(x, y, WALL), d, -d)
        keep = np.hypot((x - KEEP[0]) / 1.2, y - KEEP[1]) + 8 * noise(x, y, 60)
        z = 8 * smooth(-5, 7, s) + 34 * smooth(165, 46, keep)
        z = z - 7 * np.exp(-(((s + 21) / 7) ** 2)) + 3.4 * np.exp(-(((s + 36) / 7) ** 2))
        # The bare downs roll away northward and sink to the south.
        downs = smooth(30, 420, -s) * (26 + 66 * smooth(-500, 700, y) * noise.broken(x, y, 360, 3) + 16 * noise.soft(x, y, 170))
        ways = np.min([gap(x, y, w)[0] for w in OUT], axis=0)
        return z * 1.0 + downs + np.where(s < 0, 7 * np.exp(-(((s + 21) / 7) ** 2)) * smooth(11, 6, ways), 0)

    def extra(x, y, z, slope):
        yield 0.7 * inside(x, y, WALL) * smooth(0.2, -0.5, noise(x, y, 30)), (0.31, 0.29, 0.24), PAVING

    far = np.arange(-1500, -330, 40)
    grid = np.concatenate([far, np.arange(-330, 331, 6.6), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.150, 0.165, 0.070), (0.30, 0.295, 0.27), extra=extra))
    for line in STREETS:
        c.road(dense(line, 5), 7, (0.40, 0.38, 0.32), lift=0.35)
    for line in OUT:
        c.road(line, 7, (0.33, 0.29, 0.21), GRASS, lift=0.35)
    walls(c)
    keep(c)
    placed = [(*KEEP, 58)]

    def home(x, y, a, l, w):
        z = c.at(x, y)
        c.house(x, y, a + (math.pi / 2 if rng.random() < 0.2 else 0), l, w, z, rng.uniform(5.6, 9), w * 0.55, ROOFS[rng.integers(4)], np.asarray(PALE_) * rng.uniform(0.85, 1.12), ASHLAR, hip=0.7 if rng.random() < 0.4 else 0, eaves=0.5, chimney=0.8, sunk=4)

    ok = lambda x, y, half: inside(x, y, WALL) and gap(x, y, WALL)[0] > half + 9
    rings = [arc(r, 0, TAU, 8, *KEEP) for r in (78, 104)]
    c.settle([*STREETS, *rings], ok, home, size=(11, 17), aspect=(0.58, 0.72), setback=4, spacing=(0.5, 4), skip=0.08, placed=placed)
    clear = lambda x, y: min(gap(x, y, s)[0] for s in (*STREETS, *OUT)) > 7 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in placed)
    c.spread(240, (-220, 220, -230, 230), lambda x, y: ok(x, y, 0) and clear(x, y), (2.2, 4), 0.2, detail=1)
    c.spread(1300, (-1100, 1100, -1100, 1100), lambda x, y: not inside(x, y, WALL) and gap(x, y, WALL)[0] > 60 and clear(x, y) and noise(x, y, 130) > 0.18, (3.4, 6.2), 0.55)
    c.reach = 14
    return c


OUT = [spline([(24, -214), (30, -300), (-20, -480), (70, -760), (40, -1400)], 9), spline([(-226, -30), (-300, -40), (-520, 10), (-900, -60), (-1400, 20)], 9)]


def walls(c):
    line = dense(WALL, 6)
    if turns_right(line, (0, 0)):
        line = line[::-1]
    line = line[:-1]
    gates = [np.array(line[int(np.argmin(np.linalg.norm(line - g, axis=1)))]) for g in ((24, -214), (-226, -30))]
    line = np.roll(line, -int(np.argmin(np.linalg.norm(line - gates[0], axis=1))), axis=0)
    line = np.vstack([line, line[:1]])
    run = []
    for p in [*line, None]:
        if p is not None and min(np.linalg.norm(p - g) for g in gates) > 9:
            run.append(p)
            continue
        if len(run) > 2:
            c.wall(np.array(run), -3, np.full(len(run), 25.0), 6, PALE_, batter=0.07, merlons=3, tall=1.5)
        run = []
    for p in WALL[:-1]:
        c.lathe(*p, [(11.4, -6), (10, 10), (9.4, 31), (10.8, 33.5), (10.8, 34.5), (0, 34.5)], PALE_, ASHLAR, 8, flat=True)
        c.boxes(*np.array([polar(10, a, *p) for a in np.linspace(0, TAU, 13)[:-1]]).T, np.linspace(0, TAU, 13)[:-1], 1.2, 2.6, 34.5, 36.4, PALE_)
        c.lathe(*p, [(7.4, 34.4), (7.4, 38), (8.4, 38), (0, 49)], ROOFS[0], TILES, 8, flat=True)
        for a in np.linspace(0, TAU, 9)[:-1] + 0.39:
            c.window(*polar(9.0, a, *p), 20, a, 0.9, 3, out=0.35)
    for g in gates:
        a = math.atan2(g[1], g[0])
        z = c.at(*g)
        c.arch(*g, a, 8, 11, 13, 20, 20, z - 0.4, PALE_, door=OAK)
        c.boxes(*np.array([polar(u, a + math.pi / 2, *polar(6, a, *g)) for u in np.arange(-8.4, 8.5, 2.8)]).T, a, 1, 1.5, z + 19.6, z + 21, PALE_)
        for side in (-1, 1):
            c.lathe(*polar(side * 15, a + math.pi / 2, *g), [(8.6, -6), (7.6, z + 4), (7, 36), (8.4, 38.5), (8.4, 39.5), (0, 39.5)], PALE_, ASHLAR, 8, flat=True)
            c.lathe(*polar(side * 15, a + math.pi / 2, *g), [(6.6, 39.4), (6.6, 42), (7.4, 42), (0, 53)], ROOFS[3], TILES, 8, flat=True)
            c.banner(*polar(9.4, a, *polar(side * 11, a + math.pi / 2, *g)), z, 13, (0.05, 0.06, 0.09), a + 1.6)


def keep(c):
    x, y = KEEP
    z = c.at(x, y)
    c.lathe(x, y, [(47, z - 22), (46, z), (0, z)], (0.37, 0.35, 0.30), ASHLAR, 32)
    start = -1.35
    ring = [polar(47, start + t, x, y) for t in np.linspace(0.15, TAU - 0.15, 40)]
    c.wall(ring, z - 22, z + 9, 4.4, PALE_, merlons=2.8)
    g = polar(47, start, x, y)
    c.arch(*g, start, 6, 8, 9, 15, 13, z - 0.2, PALE_, door=OAK)
    c.stairs(*polar(64, start, x, y), start + math.pi, 7, c.at(*polar(64, start, x, y)), z, 14, PALE_, 24)
    a = 0.1
    roof = (0.12, 0.17, 0.21)
    white = (0.62, 0.60, 0.54)
    c.house(x, y, a, 58, 20, z, 16, 12, roof, white, ASHLAR, storeys=2, hip=0.5, chimney=0, eaves=0.9)
    c.house(x, y, a + math.pi / 2, 44, 16, z, 14, 10, roof, white, ASHLAR, storeys=2, hip=0.5, chimney=0, eaves=0.9)
    for k in range(4):
        q = polar(35, a + math.pi / 4 + k * math.pi / 2, x, y)
        c.lathe(*q, [(6, z - 6), (5.4, z + 6), (4.8, z + 30), (6, z + 32), (6, z + 33), (0, z + 33)], PALE_, ASHLAR, 8, flat=True)
        c.lathe(*q, [(5.6, z + 33), (0, z + 46)], roof, TILES, 8, flat=True)
        for level in (9, 18, 26):
            for b in np.arange(4) * math.pi / 2 + math.pi / 8:
                c.window(*polar(4.9, b, *q), z + level, b, 1, 2.8, out=0.3)
    c.lathe(x, y, [(9, z), (8, z + 20), (7, z + 54), (8.8, z + 57), (8.8, z + 58.4), (0, z + 58.4)], white, ASHLAR, 8, flat=True)
    c.lathe(x, y, [(6.6, z + 58.3), (6.6, z + 63), (7.6, z + 63), (0, z + 82)], roof, TILES, 8, flat=True)
    for level in (30, 40, 49):
        for b in np.arange(8) * math.pi / 4 + math.pi / 8:
            c.window(*polar(7.1 - (level - 30) * 0.02, b, x, y), z + level, b, 1.5, 4.4, out=0.35)
