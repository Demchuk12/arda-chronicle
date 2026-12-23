"""Fornost Erain, the Norbury of the Kings, whole on the southern end of the North Downs.

The Fellowship of the Ring, book II, chapter 2, and The Return of the King, appendix A. The
books name the city, its walls and dikes and the ruin called Deadmen's Dike; its streets, towers
and royal hall are a reconstruction in the stern stone of the Dunedain.
"""

import math

import numpy as np

import arnor
from kit import *

S = 1.2
WALL = svg("M-168-104L-96-176 22-190 132-150 186-46 170 78 96 160-30 186-142 134-190 18Z", S)[0]
STREETS = [svg(d, S)[0] for d in ("M20 178Q10 120 4 60T-14-24", "M-184 26Q-90 30 2 48T172 30", "M-132-108Q-120 0-96 104", "M118-134Q104-20 100 126", "M-108 96Q0 128 104 92", "M-120-60Q-96-140-14-150T108-84")]
KEEP = (-14 * S, 62 * S)
PALE_ = arnor.ASH
ROOFS = ((0.085, 0.11, 0.14), (0.13, 0.14, 0.15), (0.16, 0.135, 0.11), (0.08, 0.115, 0.155))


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
    c.spread(1150, (-1100, 1100, -1100, 1100), lambda x, y: not inside(x, y, WALL) and gap(x, y, WALL)[0] > 60 and clear(x, y) and noise(x, y, 130) > 0.18, (3.4, 6.2), 0.55)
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
            arnor.curtain(c, run, -3, 25.0, 6, PALE_)
        run = []
    for p in WALL[:-1]:
        arnor.tower(c, *p, 6, 10, 32, PALE_, foot=12, tiers=1)
    for k, g in enumerate(gates):
        a = math.atan2(g[1], g[0])
        z = c.at(*g)
        arnor.gatehouse(c, *g, z, a, 9 - k, 25 - 2 * k, 14, PALE_, reach=1.4)
        for side in (-1, 1):
            r = (9 - k) * 0.868
            tower = polar(side * (r * 1.095 + r * 0.8), a + math.pi / 2, *polar(1.5, a, *g))
            arnor.pennon(c, *polar(r * 1.06, a, *tower), z + 31, a, r * 0.42, 9)
            q = polar(side * 10, a + math.pi / 2, *polar(27, a, *g))
            arnor.king(c, *q, c.at(*q), a, 15)


def keep(c):
    x, y = KEEP
    z = c.at(x, y)
    c.lathe(x, y, [(49, z - 24), (47, z), (0, z)], (0.40, 0.385, 0.34), ASHLAR, 32)
    start = -1.35
    ring = [polar(46, start + t, x, y) for t in np.linspace(0.2, TAU - 0.2, 40)]
    arnor.curtain(c, ring, z - 24, z + 9, 4.4, PALE_, bay=12)
    for t in np.linspace(0, TAU, 9)[1:-1]:
        arnor.tower(c, *polar(47, start + t, x, y), z - 12, 4.6, 27, PALE_, foot=12, turn=start + t + math.pi / 8, levels=2)
    g = polar(46, start, x, y)
    arnor.gatehouse(c, *g, z, start, 6.4, 15, 9, PALE_, reach=1.1)
    c.stairs(*polar(64, start, x, y), start + math.pi, 7, c.at(*polar(64, start, x, y)), z, 14, PALE_, 24)
    a = 0.1
    # The royal halls cross under the great tower.
    arnor.hall(c, x, y, a, 62, 20, z, 18, 17)
    arnor.hall(c, x, y, a + math.pi / 2, 50, 17, z, 16, 15)
    arnor.tower(c, x, y, z, 10.5, 54, arnor.CHALK, turn=a + math.pi / 8, tiers=3, steep=3.2, foot=0)
    for k in range(4):
        q = polar(20, a + math.pi / 4 + k * math.pi / 2, x, y)
        arnor.tower(c, *q, z, 4.4, 36, arnor.CHALK, turn=a + math.pi / 8, levels=3, steep=3)
