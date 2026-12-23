"""Osgiliath in ruin on both banks of the Great River.

The Fellowship of the Ring, book II, chapter 2, and The Return of the King, book V, chapters 1
and 4; the Dome of Stars from The Silmarillion. The city was built on the river with towers
and houses of stone on a great bridge; ruined after the plague and the assault of 2475, its
last bridge broken in June 3018. Streets and squares are a reconstruction.
"""

import math

import numpy as np

from kit import *

TURN = math.radians(37)
STONE_ = (0.42, 0.40, 0.34)


def move(d, scale=2.6):
    c, s = math.cos(TURN), math.sin(TURN)
    return [np.array([(x * c - y * s, x * s + y * c) for x, y in line]) for line in svg(d, scale)]


BANKS = move("M-29-82L-56-79-84-56-100-22-106 9-88 38-72 63-43 76-31 49-24 9-25-32Z M34-72L61-69 81-50 95-25 101 5 88 32 67 60 32 79 16 65 23 40 28 15 28-38Z")
STREETS = move("M-106 0L-24 0M26 0L104 0M-83-56L-53-25-61 17-43 75M-95 29L-39 16M33-45L75-28 64 12 37 73M28 23L78 38M35-70L46-7M-29-69L-25 15-35 53M34-55L28 18 19 61")
RIVER = move("M2-460Q6-240 6-120T-2 20T-8 130Q-20 260 0 460")[0]
DOME = move("M-54 24L0 0")[0][0]
HALL = move("M63 18L0 0")[0][0]


def build():
    c = City(3320)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        river, _ = gap(x, y, RIVER)
        depth = np.full(np.broadcast(x, y).shape, 1e9)
        within = np.zeros(depth.shape, bool)
        for bank in BANKS:
            within |= inside(x, y, bank)
            depth = np.minimum(depth, gap(x, y, bank)[0])
        s = np.where(within, depth, -depth)
        plain = 4 + 1.8 * noise.soft(x, y, 120)
        z = plain + 3 * smooth(-4, 12, s) + 1.1 * noise.soft(x, y, 26) * smooth(0, 20, s)
        far = np.maximum(0, np.hypot(x, y) - 1000)
        z = z + 0.16 * far * noise.broken(x, y, 420) * (x > 0)
        bed = np.where(within, 1e9, river)
        return carve(z, np.where(within, 200, bed), -7, 62, 16)

    def extra(x, y, z, slope):
        within = inside(x, y, BANKS[0]) | inside(x, y, BANKS[1])
        bare = smooth(0.35, -0.35, noise(x, y, 34) + 0.6 * noise(x, y, 11))
        yield within * bare * 0.9, (0.33, 0.31, 0.26), PAVING
        yield within * smooth(0.55, 0.9, noise(x, y, 19)) * 0.8, (0.10, 0.095, 0.085), GRASS

    far = np.concatenate([np.arange(-1700, -900, 60), np.arange(-900, -345, 24)])
    grid = np.concatenate([far, np.arange(-340, 341, 7.5), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.145, 0.165, 0.065), extra=extra))
    wx = np.arange(-1500, 1501, 100)
    g = np.stack(np.broadcast_arrays(*np.meshgrid(wx, wx), -1.0), 2).astype(float)
    c.surface(g, (0.040, 0.075, 0.075), WATER, uv=g[..., :2])

    within = lambda x, y, m: any(inside(x, y, b) and gap(x, y, b)[0] > m for b in BANKS)
    for line in STREETS:
        c.road(dense(line, 6), 6.5, (0.35, 0.33, 0.28), lift=0.25)
    placed = [(*DOME, 46), (*HALL, 36)]

    def shell(x, y, a, l, w):
        z = c.at(x, y)
        if rng.random() < 0.14:
            c.house(x, y, a, l, w, z, rng.uniform(6, 9), w * 0.4, (0.15, 0.17, 0.18), STONE_, ASHLAR, hip=0.8, chimney=0)
        else:
            c.ruin(x, y, a, l, w, z, rng.uniform(4, 11), STONE_, rubble=5)
        if rng.random() < 0.25:
            c.tree(x + rng.uniform(-3, 3), y + rng.uniform(-3, 3), rng.uniform(2, 3.6), detail=0)

    more = [arc(r, 0, TAU, 9, *centre) for centre, rs in ((DOME, (62, 86)), (HALL, (52, 76, 100))) for r in rs]
    c.settle([*STREETS, *more], lambda x, y, h: within(x, y, h + 9), shell, size=(11, 18), aspect=(0.6, 0.8), setback=4, spacing=(0.5, 4), skip=0.12, placed=placed)

    for b, bank in enumerate(BANKS):
        broken_wall(c, bank)
    dome(c)
    c.lathe(*HALL, [(27, c.at(*HALL) - 3), (27, c.at(*HALL) + 1.2), (0, c.at(*HALL) + 1.2)], STONE_, ASHLAR, 8, flat=True)
    c.ruin(*HALL, TURN, 40, 20, c.at(*HALL) + 1.2, 17, STONE_, 22)
    for k in range(10):
        q = polar((k // 2 - 2) * 7.5, TURN, *polar((k % 2 * 2 - 1) * 5, TURN + math.pi / 2, *HALL))
        h = c.at(*q) + 1.2
        c.lathe(*q, [(1.0, h), (0.8, h + 1), (0.75, h + rng.uniform(3, 12)), (0, h + 12.2 if k == 3 else h + 3)], STONE_, ASHLAR, 10)
    bridge(c)
    clear = lambda x, y: not any(inside(x, y, b) for b in BANKS) and gap(x, y, RIVER)[0] > 84
    c.spread(1300, (-1100, 1100, -1100, 1100), lambda x, y: clear(x, y) and min(gap(x, y, b)[0] for b in BANKS) > 14 and noise(x, y, 100) > 0.05, (3, 5.6), 0.15)
    c.spread(200, (-300, 300, -300, 300), lambda x, y: within(x, y, 8) and noise(x, y, 40) > 0.1 and all(math.hypot(x - u, y - v) > m * 0.8 for u, v, m in placed), (2, 4), 0.0)
    c.reach = 15
    return c


def broken_wall(c, bank):
    rng = c.rng
    line = dense(bank, 5)
    if turns_right(line, bank.mean(0)):
        line = line[::-1]
    level = 9.0
    run, tops = [], []
    for k, p in enumerate(line):
        level = float(np.clip(level + rng.normal(0, 1.9), 1.5, 14))
        if rng.random() < 0.05 and len(run) > 2:
            q = np.array(run)
            c.wall(q, -5, np.array(tops), 4.6, STONE_, merlons=0, batter=0.06)
            run, tops = [], []
            continue
        run.append(p)
        tops.append(c.at(*p) * 0.3 + 5 + level)
        if rng.random() < 0.22:
            s = rng.uniform(1, 2.6)
            u = p + rng.normal(0, 6, 2)
            c.box(*u, rng.uniform(0, 3), s * 1.6, s, c.at(*u) - 1, c.at(*u) + s * 0.6, c.tint(STONE_, 0.15), ASHLAR)
    if len(run) > 2:
        c.wall(np.array(run), -5, np.array(tops), 4.6, STONE_, merlons=0, batter=0.06)
    for p in bank[:-1]:
        h = rng.uniform(8, 27)
        if h > 20:
            c.tower(*p, -5, 7, h + 5, STONE_, sides=14, windows=2)
        else:
            stump(c, *p, -5, 7.5, h + 5)


def stump(c, x, y, z, r, h, thick=1.6, kind=ASHLAR, color=STONE_, sides=22, openings=0):
    """A round tower broken off at an uneven height."""
    a = np.linspace(0, TAU, sides + 1)
    tops = z + h * (0.72 + 0.28 * np.sin(a + c.rng.uniform(0, 6)) + c.rng.uniform(-0.09, 0.09, sides + 1))
    tops[-1] = tops[0]
    ring = lambda q, zz: np.column_stack([x + q * np.cos(a), y + q * np.sin(a), np.broadcast_to(zz, a.shape)])
    c.surface(np.stack([ring(r * 1.04, z), ring(r, tops)]), color, kind, True)
    c.surface(np.stack([ring(r, tops), ring(r - thick, tops)]), color, kind, True, flat=True)
    c.surface(np.stack([ring(r - thick, tops), ring(r - thick, z)]), np.asarray(color) * 0.8, kind, True)
    return tops


def dome(c):
    """The Dome of Stars keeps its drum and a third of its shell."""
    x, y = DOME
    z = c.at(x, y)
    c.lathe(x, y, [(40, z - 4), (40, z + 1), (37, z + 1), (37, z + 2), (0, z + 2)], STONE_, ASHLAR, 32, flat=True)
    z += 2
    c.lathe(x, y, [(29.2, z + 0.05), (0, z + 0.05)], (0.12, 0.14, 0.20), PAVING, 32)
    pale = (0.55, 0.53, 0.47)
    stump(c, x, y, z, 31, 17, 2.6, color=pale, sides=44)
    for k in range(22):
        a = k * TAU / 22 + 0.07
        h = 15 if away(a, 2.4) < 1.5 else c.rng.uniform(2, 11)
        c.lathe(*polar(33.4, a, x, y), [(1.3, z - 1), (1.0, z + 0.8), (0.9, z + h), (1.3, z + h + 0.8), (0, z + h + 0.8)], pale, ASHLAR, 8)
        if h > 13:
            c.window(*polar(31.2, a + 0.14, x, y), z + 3, a + 0.14, 3, 7.5)
    for inner in (0, 1):
        t = np.linspace(0, 1.18, 9)
        a = np.linspace(2.4 - 1.25, 2.4 + 1.25, 24)
        r = 31 - 1.4 * inner
        trim = 1 - 0.35 * np.abs(np.linspace(-1, 1, 24)) ** 2 + 0.05 * np.sin(np.arange(24) * 2.1)
        tt = t[:, None] * trim[None]
        g = np.stack([x + r * np.cos(tt) * np.cos(a), y + r * np.cos(tt) * np.sin(a), z + 14 + r * 0.92 * np.sin(tt)], 2)
        c.surface(g if not inner else g[:, ::-1], (0.36, 0.42, 0.44) if not inner else (0.06, 0.09, 0.20), TILES if not inner else PLASTER)
        if inner:
            # Stars of silver still shine inside the shell.
            for _ in range(60):
                u, v = c.rng.uniform(0.05, 1), c.rng.uniform(-1.15, 1.15)
                e = u * 1.05 * (1 - 0.35 * (v / 1.25) ** 2)
                p = (x + (r - 0.15) * math.cos(e) * math.cos(2.4 + v), y + (r - 0.15) * math.cos(e) * math.sin(2.4 + v), z + 14 + (r - 0.15) * 0.92 * math.sin(e))
                c.blob(*p, c.rng.uniform(0.2, 0.42), (0.75, 0.76, 0.78), METAL, rough=0, rings=2, sides=5, base=-1)
    for _ in range(50):
        q = polar(c.rng.uniform(4, 27), c.rng.uniform(-2.4, 0.9), x, y)
        s = c.rng.uniform(0.7, 2.8)
        c.box(*q, c.rng.uniform(0, 3), s * 1.5, s, z, z + s * 0.7, c.tint(pale, 0.15), ASHLAR)


def bridge(c):
    """Stumps of the great bridge, with a gap where the last span was thrown down."""
    d = np.array([math.cos(TURN), math.sin(TURN)])
    left, right = -62.0, 68.0
    z = 7.5
    for lo, hi, n in ((left - 8, -22, 2), (26, right + 8, 2)):
        a, b = d * lo, d * hi
        c.bridge((*a, z), (*b, z), 17, 2.4, STONE_, n, 0.8, 1.2, foot=-7, pier=7)
        for u in np.linspace(lo + 8, hi - 6, 3):
            for side in (-1, 1):
                q = d * u + np.array([-d[1], d[0]]) * side * 11.5
                c.prism(c.corners(*q, TURN, 9, 9), -8, z + 1, STONE_, ASHLAR, taper=0.92)
                c.ruin(*q, TURN, 8, 7.4, z + 1, c.rng.uniform(4, 11), STONE_, 2)
    for u in (-14, 1, 16):
        p = d * u + c.rng.normal(0, 2, 2)
        c.prism(c.corners(*p, TURN, 7, 19), -8, c.rng.uniform(-0.2, 2.6), STONE_, ASHLAR, taper=0.85)
    for _ in range(38):
        p = d * c.rng.uniform(-24, 28) + c.rng.normal(0, 9, 2)
        s = c.rng.uniform(1.2, 4)
        c.box(*p, c.rng.uniform(0, 3), s * 1.5, s, -4, c.rng.uniform(-0.8, 1.2), c.tint(STONE_, 0.15), ASHLAR)
    for _ in range(9):
        # Boats of the last garrison.
        p = d * c.rng.choice([-52, 57]) + np.array([-d[1], d[0]]) * c.rng.uniform(-60, 60)
        c.boat(*p, -0.8, TURN + 1.5, 8, np.asarray(OAK) * 1.4, prow=0.1)
