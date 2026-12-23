"""Rivendell: the Last Homely House above the ford-river in its hidden valley.

The Fellowship of the Ring, book II, chapter 1, and The Hobbit, chapter 3. A steep valley,
pines above and beech and oak below, a stone bridge without a parapet, falls and running
water on all sides, a big house with many rooms, porches, terraced gardens and a bell.
The plan of the house is a reconstruction.
"""

import math

import numpy as np

import elven
from kit import *

RIVER = spline([(520, 330), (330, 270), (232, 190), (196, 60), (110, -40), (10, -78), (-69, -104), (-130, -140), (-190, -222), (-260, -380), (-300, -640)], 7)
SHELF = [(-190, 8), (-150, 150), (-40, 196), (80, 190), (170, 150), (182, 60), (134, -8), (70, -34), (0, -50), (-80, -62), (-150, -48)]
HOUSE = (5, 66)
ROOF = (0.095, 0.16, 0.16)
AUTUMN = ((0.26, 0.16, 0.035), (0.20, 0.17, 0.04), (0.30, 0.13, 0.03), (0.12, 0.15, 0.04), (0.09, 0.13, 0.035))


def build():
    c = City(1697)
    noise = c.noise
    fall_line = np.linspace(9, -17, len(RIVER))

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        river, along = gap(x, y, RIVER)
        water = 9 - 26 * along
        edge, _ = gap(x, y, [*SHELF, SHELF[0]])
        signed = np.where(inside(x, y, SHELF), edge, -edge) + 7 * noise(x, y, 34)
        shelf = 20 * smooth(-10, 8, signed) + 5 * smooth(20, 90, signed)
        r = np.hypot(x / 1.12, y - 28)
        wild = noise.broken(x, y, 130, 5)
        out = np.maximum(0, r - 196 - 34 * noise(x, y, 85) - 190 * smooth(-20, -150, y))
        # Cliffs close the valley, lowest where the river leaves it.
        gate = 1 - 0.85 * smooth(130, 40, gap(x, y, RIVER[-60:])[0])
        cliff = smooth(0, 46, out) * (74 + 46 * (wild - 0.5)) + np.maximum(0, out - 30) * (0.62 + 0.62 * wild)
        near = 6 * smooth(0, 60, river - 16) + 2.6 * noise.soft(x, y, 46)
        z = np.maximum(near + cliff * gate * (1 - 0.45 * smooth(-60, -260, y)), shelf)
        gorge = smooth(10, 30, river)
        return water - 2.6 + (z - water + 2.6) * gorge

    path = spline([(-330, -300), (-230, -230), (-152, -176), (-118, -152)], 5)
    drive = spline([(-84, -84), (-66, -44), (-46, 4), (-20, 26), (6, 34)], 4)
    walks = [spline(p, 4) for p in ([(-20, 26), (-90, 40), (-140, 60), (-120, 110)], [(6, 34), (70, 20), (126, 40), (140, 90), (96, 134)], [(70, 20), (30, -20), (-30, -34)])]

    def extra(x, y, z, slope):
        river, _ = gap(x, y, RIVER)
        yield 0.75 * smooth(19, 11, river), (0.30, 0.29, 0.26), ROCK
        for line in (path, drive, *walks):
            yield 0.0 * river, (0, 0, 0), GRASS
        yield 0.5 * smooth(0.0, 0.7, noise(x, y, 19)) * smooth(26, 60, river) * smooth(70, 30, z), (0.17, 0.13, 0.05), GRASS

    grid = np.concatenate([np.arange(-1000, -290, 26), np.arange(-290, 291, 5.6), np.arange(310, 1000, 26)])
    c.ground(grid, grid, height, c.land((0.125, 0.165, 0.048), (0.29, 0.28, 0.255), snow=330, extra=extra, steep=(0.62, 1.05)))
    c.river(np.column_stack([RIVER, fall_line]), 17, color=(0.045, 0.095, 0.09))
    # Rapids break white between boulders.
    side = np.gradient(RIVER, axis=0)
    side = np.stack([side[:, 1], -side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
    for k in range(6, len(RIVER) - 14, 3):
        n = int(c.rng.integers(5, 11))
        p = RIVER[k : k + n] + side[k : k + n] * c.rng.uniform(-6, 6)
        width = 0.1 + c.rng.uniform(1.5, 4.5) * np.sin(np.linspace(0, math.pi, n)) ** 0.7
        c.river(np.column_stack([p, fall_line[k : k + n] + 0.14 + 0.02 * (k % 5)]), width, color=(0.42, 0.48, 0.48), kind=FALLS)
    for _ in range(230):
        k = c.rng.integers(4, len(RIVER) - 4)
        x, y = RIVER[k] + c.rng.normal(0, 7, 2)
        c.boulder(x, y, c.rng.uniform(0.8, 2.8), fall_line[k] - 0.3, (0.30, 0.29, 0.265))
    c.road(path, 4, (0.32, 0.29, 0.23), lift=0.25)
    for line in (drive, *walks):
        c.road(line, 3.4, (0.42, 0.38, 0.30), lift=0.25)

    # One narrow arch of stone, without parapet, wide enough for a pony.
    a, b = path[-1], drive[0]
    c.bridge((*a, c.at(*a) + 0.3), (*b, c.at(*b) + 0.3), 3.4, 1.3, (0.44, 0.42, 0.37), 1, 3.0, 0, foot=-12, pier=5)

    # Falls leap from the cliffs and thread the gardens on their way down.
    for line, width in (
        ([(262, 214), (238, 200), (222, 186)], 9), ([(-6, 268), (-14, 238), (-22, 214), (-26, 200)], 6),
        ([(-212, 116), (-196, 104), (-180, 96)], 5), ([(150, 226), (142, 206), (136, 190)], 6),
        ([(172, 20), (184, 14), (196, 6)], 7), ([(-60, -56), (-66, -72), (-72, -94)], 5), ([(74, -30), (80, -42), (84, -54)], 5),
        ([(300, 60), (268, 58), (240, 60), (206, 62)], 8),
    ):
        c.fall(line, width)
    brook = [spline(p, 4) for p in ([(-26, 200), (-40, 170), (-52, 130), (-62, 80), (-70, 20), (-60, -20), (-60, -56)], [(136, 190), (128, 160), (112, 120), (104, 70), (88, 20), (74, -30)])]
    for line in brook:
        c.road(line, 3.4, (0.30, 0.29, 0.26), PAVING, lift=0.16)
        c.road(line, 2.2, (0.05, 0.10, 0.095), WATER, lift=0.3)

    house(c)
    busy = [path, drive, *walks, *brook]

    def clear(x, y):
        if gap(x, y, RIVER)[0] < 15 or min(gap(x, y, line)[0] for line in busy) < 4.5:
            return False
        if math.hypot((x - HOUSE[0]) / 1.35, y - HOUSE[1] + 2) < 56:
            return False
        return all(math.hypot(x - u, y - v) > w for u, v, w in LODGES)

    count = 0
    while count < 900:
        x, y = c.rng.uniform(-330, 330, 2)
        if not clear(x, y) or c.rng.random() > 0.55 + 0.7 * noise(x, y, 46):
            continue
        z = c.at(x, y)
        if abs(c.at(x + 3, y) - z) + abs(c.at(x, y + 3) - z) > 5.5:
            continue
        count += 1
        pine = c.rng.random() < 0.18 + 0.8 * float(smooth(28, 80, z))
        tone = PINE if pine else AUTUMN[c.rng.integers(len(AUTUMN))]
        c.tree(x, y, c.rng.uniform(3.2, 6) * (0.75 if pine else 1), z - 0.3, tone, pine, detail=0 if math.hypot(x, y - 40) > 150 else 1)
    c.spread(900, (-800, 800, -800, 800), lambda x, y: math.hypot(x, y) > 330 and c.at(x, y) < 330, (4.5, 8), 1.0, steep=1.7)
    c.reach = 16
    return c


LODGES = [(-128, 34, 21), (128, 118, 22), (130, 34, 19), (-104, 112, 21), (66, -2, 14), (-34, 156, 20), (-104, -28, 16)]


def house(c):
    x, y = HOUSE
    z = 28.4
    pale, warm = elven.IVORY, (0.60, 0.545, 0.45)
    base = (0.50, 0.48, 0.42)
    # A terrace in three steps carries the house and its courts.
    for k, (l, w, h) in enumerate(((150, 84, 0), (132, 66, 2.2))):
        c.box(x, y - 4 + 3 * k, 0.04, l, w, z - 16, z - 2 + h, base, ASHLAR, top_color=(0.44, 0.41, 0.34), top_kind=PAVING)
        p = c.corners(x, y - 4 + 3 * k, 0.04, l - 1, w - 1)
        for i, j in ((0, 1), (1, 2), (3, 0)):
            line = [p[i] + (p[j] - p[i]) * t for t in np.linspace(0, 1, 14)]
            for part in (line[:6], line[8:]) if i == 0 else (line,):
                elven.rail(c, part, z - 2 + h, pale)
    # Blind arches lighten the tall face of the terrace.
    p = c.corners(x, y - 4, 0.04, 150, 84)
    for i, j, n in ((0, 1, 26), (1, 2, 14), (3, 0, 14)):
        for t in (np.arange(n) + 0.5) / n:
            q = p[i] + (p[j] - p[i]) * t
            if i or abs(t - 0.5) > 0.07:
                c.window(*q, z - 7.4, math.atan2(*(p[j] - p[i])[::-1]) - math.pi / 2, 3.4, 4.8, color=(0.30, 0.285, 0.25), frame=0.17, pointed=True)
    c.stairs(x, y - 57, math.pi / 2, 14, c.at(x, y - 57), z - 2, 12, base)
    c.stairs(x, y - 36, math.pi / 2, 14, z - 2, z + 0.2, 5, base)
    elven.gate(c, x - 0.3, y - 44, z - 2, -math.pi / 2, 9, 11, color=pale)
    z += 0.2
    # The great hall and its wings. The Hall of Fire closes the northern court.
    elven.hall(c, x, y + 4, 0.04, 46, 15, z, 12, ROOF, pale, rise=15)
    elven.hall(c, x - 42, y + 2, math.pi / 2 + 0.10, 38, 12, z, 9, ROOF, warm, rise=12)
    elven.hall(c, x + 42, y + 2, math.pi / 2 - 0.02, 38, 12, z, 9, ROOF, warm, rise=12)
    elven.hall(c, x, y + 28, 0.04, 30, 13, z, 9, ROOF, warm, rise=11, porch=0)
    # A round porch before the great door, crowned with a spire.
    elven.arcade(c, [polar(5.4, a, x, y - 9) for a in np.linspace(0, TAU, 9)], z, 4, 8.4, 0.26, pale)
    elven.spire(c, x, y - 9, z + 9.2, 5.6, ROOF, 2.3, trim=pale)
    for side in (-1, 1):
        # Covered walks join the wings, with round pavilions at the corners.
        for v in (-8, -4):
            elven.arcade(c, [(x + side * 24, y + v), (x + side * 36, y + v - 0.5)], z, 3, 5, 0.2, pale)
        elven.roof(c, x + side * 30, y - 6, 0, 13, 4.4, z + 5.7, 2.8, ROOF, 0.6, trim=pale, crest=False)
        elven.pavilion(c, x + side * 58, y - 27, z - 2.2, 5.2, pale, ROOF)
        elven.pavilion(c, x + side * 24, y - 24, z, 3.6, pale, ROOF)
        elven.tower(c, x + side * 57, y + 25, z - 2, 3.7, 27 if side < 0 else 21, pale, ROOF, levels=3)
    # The bell tower stands over all the roofs.
    t = (x + 19, y + 19)
    elven.tower(c, *t, z, 4.4, 38, pale, ROOF, levels=4, steep=5, bell=True)
    # Garden in the southern court: a pool, clipped beds and seats.
    c.lathe(x, y - 21, [(5, z - 0.1), (5, z + 0.6), (4.5, z + 0.6), (4.5, z + 0.3), (0, z + 0.3)], pale, ASHLAR, 24)
    c.lathe(x, y - 21, [(4.48, z + 0.38), (0, z + 0.38)], (0.05, 0.12, 0.11), WATER, 24)
    c.lathe(x, y - 21, [(0.8, z + 0.3), (0.35, z + 1.6), (1.7, z + 2.3), (0.3, z + 2.2), (0.2, z + 3.4), (0, z + 3.6)], pale, PLASTER, 12)
    for side in (-1, 1):
        for u in (13, 34, 46):
            c.box(x + side * u, y - 20 + 0.04 * side * u, 0.04, 9, 7, z - 0.2, z + 0.25, (0.11, 0.17, 0.05), GRASS)
            c.tree(x + side * u, y - 20, 2.4, z, AUTUMN[int(u) % 5], detail=1)
    # Guest houses stand among the trees.
    for k, (u, v, w) in enumerate(LODGES):
        h = max(c.at(*p) for p in c.corners(u, v, 0, 12, 12))
        a = math.atan2(v - 60, u) + 0.5
        if w < 17:
            elven.pavilion(c, u, v, h, 4.4, pale, ROOF)
        else:
            elven.hall(c, u, v, a, 17 + 2 * (k % 3), 9, h, 6.4, ROOF, warm if k % 2 else pale, rise=9, porch=2)
            elven.tower(c, *polar(10.5, a, *polar(5.5, a + math.pi / 2, u, v)), h, 2.0, 12 + 2 * (k % 3), pale, ROOF, fins=4, levels=2)
