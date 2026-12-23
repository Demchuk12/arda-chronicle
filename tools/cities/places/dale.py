"""Dale: the rebuilt town of the Men of the North in the valley under the Lonely Mountain.

The Hobbit, chapters 1 and 19, and The Fellowship of the Ring, book II, chapter 1. The town of
bells and toys, thirty miles of paths from the Gate, with paved ways, fountains and pools in
which the dwarves had a hand, and a bridge over the Running River. The plan is a reconstruction.
"""

import math

import numpy as np

from kit import *

S = 1.12
WALL = svg("M-140-120Q-90-190 0-184T126-128Q176-60 170 14T112 140Q40 196-60 178T-168 84Q-190-20-140-120Z", S)[0]
STREETS = [svg(d, S)[0] for d in ("M-6-184Q-16-100-8-20Q0 90-16 184", "M-176 10Q-90-10-8-20T168-10", "M-120-110Q-70-70-8-20Q60 50 104 118", "M-128 128Q-66 60-8-20Q50-90 100-128", "M-98-60Q-118 20-84 84Q-10 130 72 84Q112 20 96-60Q40-130-40-124Q-80-104-98-60")]
CANAL = svg("M64-160Q34-90 44-20T22 176", S)[0]
RIVER = spline([(96, 1010), (100, 900), (230, 560), (268, 300), (252, 60), (226, -120), (120, -262), (-60, -330), (-200, -520), (-160, -900), (-240, -1400)], 12)
SQUARE = (-8 * S, 20 * S)
KING = (-62 * S, 122 * S)
ROOFS = ((0.27, 0.10, 0.045), (0.31, 0.14, 0.06), (0.21, 0.115, 0.06), (0.14, 0.16, 0.18), (0.25, 0.16, 0.075))
PALE_ = (0.52, 0.47, 0.37)
COPPER = (0.15, 0.27, 0.23)


def build():
    c = City(1541)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d, _ = gap(x, y, WALL)
        s = np.where(inside(x, y, WALL), d, -d)
        town = 9 * smooth(-10, 10, s) + 15 * smooth(20, 170, s)
        # Two long spurs of Erebor hold the valley, and the Mountain closes it in the north.
        side = np.maximum(0, np.abs(x - 40 - 0.05 * y) - 420 - 70 * noise(x, y, 210)) * smooth(-700, 100, y)
        spur = side * (0.34 + 0.42 * noise.broken(x, y, 260, 5))
        r = np.hypot((x - 80) / 1.15, y - 2150)
        ribs = noise.broken(np.arctan2(y - 2150, x - 80) * 700, r * 0.4, 420, 4)
        mount = 1000 * smooth(1500, 0, r + 90 * noise(x, y, 260)) ** 1.15 * (0.74 + 0.4 * ribs)
        z = town + np.maximum(np.minimum(spur, 260), mount) + 2.6 * noise.soft(x, y, 130) * smooth(0, -40, s)
        return z + (carve(z, gap(x, y, RIVER)[0], -4, 13, 24) - z) * smooth(1040, 1010, y)

    far = np.arange(-1500, -280, 46)
    xs = np.concatenate([far, np.arange(-280, 281, 7), -far[::-1]])
    ys = np.concatenate([far, np.arange(-280, 281, 7), np.arange(320, 3300, 52)])
    soil = lambda x, y: smooth(290, 320, np.hypot(x, y)) * (np.hypot(x, y) < 760) * (gap(x, y, RIVER)[0] > 40)
    c.ground(xs, ys, height, c.land((0.15, 0.185, 0.06), snow=640, soil=soil))
    c.river(RIVER, 24, -1.6)

    paving = (0.44, 0.41, 0.34)
    for line in STREETS:
        c.road(dense(line, 5), 6, paving, lift=0.3)
    out = [spline([(-7, -204), (-10, -260), (40, -420), (-60, -900)], 9), spline([(-18, 206), (-30, 300), (30, 620), (70, 1000)], 9), spline([(-197, -11), (-300, -30), (-700, -10)], 9)]
    for line in out:
        c.road(line, 6, (0.31, 0.26, 0.18), GRASS, lift=0.3)
    # The dwarves' channel feeds pools beside the streets.
    canal = dense(CANAL, 4)
    c.road(canal, 6, (0.47, 0.44, 0.37), lift=0.34)
    c.road(canal, 3.6, (0.05, 0.12, 0.13), WATER, lift=0.46)
    walls(c)
    square(c)
    king(c)

    placed = [(*SQUARE, 34), (*KING, 32)]
    ok = lambda x, y, half: inside(x, y, WALL) and gap(x, y, WALL)[0] > half + 9 and gap(x, y, CANAL)[0] > half + 4.4

    def home(x, y, a, l, w):
        z = c.at(x, y)
        tall = rng.choice([5.8, 6.2, 8.8])
        plaster = rng.random() < 0.6
        tone = ((0.58, 0.51, 0.38), (0.62, 0.57, 0.46), (0.50, 0.36, 0.24), (0.46, 0.43, 0.36))[rng.integers(4)]
        c.house(x, y, a + (math.pi / 2 if rng.random() < 0.3 else 0), l, w, z, tall, w * rng.uniform(0.55, 0.8), ROOFS[rng.integers(5)], tone, PLASTER if plaster else ASHLAR, sunk=3, eaves=0.6, chimney=0.8, arched=rng.random() < 0.5, hip=0.7 if rng.random() < 0.2 else 0)

    inner = [arc(r, 0, TAU, 8, 0, 4) for r in (62, 128)]
    c.settle([*STREETS, *inner], ok, home, size=(9, 14), aspect=(0.62, 0.8), setback=3.6, spacing=(0.2, 2), skip=0.05, placed=placed)
    clear = lambda x, y: ok(x, y, 0) and min(gap(x, y, s)[0] for s in STREETS) > 5.5 and all(math.hypot(x - u, y - v) > m + 2.5 for u, v, m in placed)
    c.spread(420, (-200, 200, -210, 210), clear, (2, 3.6), 0.1, detail=1)
    c.spread(1700, (-900, 900, -800, 900), lambda x, y: math.hypot(x, y) > 250 and gap(x, y, RIVER)[0] > 18 and c.at(x, y) < 210 and noise(x, y, 100) > 0.0 and min(gap(x, y, s)[0] for s in out) > 7, (3.4, 6), 0.6)
    # The river issues from the Front Gate of the Mountain.
    c.box(94, 1050, 0, 90, 60, -12, 70, (0.30, 0.29, 0.27), ROCK, taper=0.82)
    c.arch(94, 1018, -math.pi / 2, 20, 30, 10, 34, 44, -4, (0.38, 0.36, 0.32), door=(0.012, 0.014, 0.016))
    # The bridge east of the walls.
    c.bridge((214, -6, c.at(205, -6) + 0.5), (292, -14, c.at(300, -14) + 0.6), 7, 1.4, PALE_, 3, 3, 1.0, foot=-5, pier=3)
    c.reach = 12
    return c


def walls(c):
    gates = [np.array(p) for p in ((-7, -205), (-18, 205), (-198, -11), (189, 8))]
    line = dense(WALL, 5)
    if turns_right(line, (0, 0)):
        line = line[::-1]
    line = line[:-1]
    start = int(np.argmin(np.linalg.norm(line - gates[0], axis=1)))
    line = np.roll(line, -start, axis=0)
    line = np.vstack([line, line[:1]])
    run, z = [], lambda p: c.height(p[:, 0], p[:, 1])
    for p in line:
        if min(np.linalg.norm(p - g) for g in gates) > 8:
            run.append(p)
            continue
        if len(run) > 2:
            q = np.array(run)
            c.wall(q, 0, np.full(len(q), 19.0), 4.4, PALE_, batter=0.07, merlons=2.8)
        run = []
    if len(run) > 2:
        q = np.array(run)
        c.wall(q, 0, np.full(len(q), 19.0), 4.4, PALE_, batter=0.07, merlons=2.8)
    for k in range(0, len(line) - 1, 11):
        p = line[k]
        if min(np.linalg.norm(p - g) for g in gates) > 16:
            c.tower(*p, 0, 5.2, 26, PALE_, top="spire", roof=ROOFS[0], sides=14)
    for g in gates:
        a = math.atan2(g[1], g[0])
        base = c.at(*g) - 0.4
        c.arch(*g, a, 6, 8.5, 9, 15, 13, base, PALE_, door=OAK)
        c.house(*g, a + math.pi / 2, 15, 9, base + 13, 4, 5, ROOFS[0], PALE_, ASHLAR, sunk=0.3, chimney=0, door=False)
        for side in (-1, 1):
            c.tower(*polar(side * 10.5, a + math.pi / 2, *g), base - 5, 5.4, 28, PALE_, top="spire", roof=ROOFS[3], sides=14)


def square(c):
    x, y = SQUARE
    z = c.at(x, y) + 0.3
    c.lathe(x, y, [(29, z - 4), (29, z), (0, z)], (0.48, 0.44, 0.36), PAVING, 36)
    # A fountain of the dwarves: a dragon-slaying arrow on a pillar over three basins.
    c.lathe(x, y, [(7, z), (7, z + 1), (6.3, z + 1), (6.3, z + 0.6), (0, z + 0.6)], PALE_, ASHLAR, 24)
    c.lathe(x, y, [(6.28, z + 0.8), (0, z + 0.8)], (0.05, 0.13, 0.14), WATER, 24)
    c.lathe(x, y, [(0.8, z + 0.5), (0.7, z + 3), (2.6, z + 3.8), (2.5, z + 4.0), (0.5, z + 3.8), (0.4, z + 6.5), (1.2, z + 7), (0, z + 7.1)], PALE_, ASHLAR, 14)
    c.lathe(x, y, [(0.12, z + 7), (0.12, z + 10), (0.4, z + 10), (0, z + 11.4)], GOLD, METAL, 6)
    for k in range(8):
        a = k * TAU / 8
        c.fall(np.array([(*polar(2.4 + 2.6 * u, a, x, y), z + 3.9 - 3.1 * u * u) for u in np.linspace(0, 1, 6)]), 0.3, lift=0)
    for k in range(12):
        a = 0.3 + k * TAU / 12
        if away(a, 2.3) < 0.5:
            continue
        q = polar(19, a, x, y)
        cloth = ((0.42, 0.09, 0.05), (0.52, 0.42, 0.18), (0.08, 0.17, 0.27), (0.10, 0.22, 0.10))[k % 4]
        c.house(*q, a + math.pi / 2, 4.2, 3.2, z, 2.4, 1.3, cloth, OAK, TIMBER, PLASTER, windows=False, door=False, chimney=0, sunk=0, eaves=0.4)
    # The bell tower that gave the town its voice.
    b = (x - 24, y + 23)
    h = c.at(*b)
    c.box(*b, 0.4, 11, 11, h - 3, h + 30, PALE_, ASHLAR, taper=0.9)
    for level in (8, 17, 25):
        for k in range(4):
            c.window(*polar(5.5 - level * 0.018, 0.4 + k * math.pi / 2, *b), h + level, 0.4 + k * math.pi / 2, 1.6, 3.4, out=0.2)
    p = c.corners(*b, 0.4, 9.6, 9.6)
    c.box(*b, 0.4, 11.4, 11.4, h + 30, h + 30.8, PALE_, ASHLAR)
    c.arcade(np.vstack([p, p[:1]]), h + 30.8, 3.2, 5, 0.4, PALE_, beam=0.8, depth=1)
    for u in (-2, 2):
        c.lathe(*polar(u, 0.4, *b), [(1.5, h + 32.2), (1.0, h + 33.6), (0.3, h + 34.6)], (0.45, 0.30, 0.10), METAL, 12)
    c.swept(*b, 0.4, 9.6, 9.6, h + 36.6, 13, COPPER, 0.9, hip=1, curl=1.3)


def king(c):
    x, y = KING
    z = c.at(x, y)
    a = -0.5
    c.box(x, y, a, 58, 40, z - 9, z + 1.4, PALE_, ASHLAR, top_kind=PAVING)
    c.house(x, y, a, 42, 14, z + 1.4, 12, 9, COPPER, (0.60, 0.55, 0.44), ASHLAR, storeys=2, chimney=1, eaves=0.8, hip=0.5)
    c.house(x, y, a + math.pi / 2, 30, 12, z + 1.4, 10.5, 8, COPPER, (0.60, 0.55, 0.44), ASHLAR, storeys=2, chimney=1, eaves=0.8)
    for u in (-1, 1):
        for v in (-1, 1):
            c.tower(*polar(v * 8, a + math.pi / 2, *polar(u * 22, a, x, y)), z, 3.6, 22, PALE_, top="spire", roof=COPPER, sides=14)
    front = polar(-17, a + math.pi / 2, x, y)
    c.stairs(*polar(-8, a + math.pi / 2, *front), a + math.pi / 2, 10, c.at(*polar(-8, a + math.pi / 2, *front)), z + 1.4, 6, PALE_, 12)
    for u in (-6, 6):
        c.banner(*polar(u, a, *front), z + 1.4, 14, (0.06, 0.14, 0.26), 0.4, 7)
