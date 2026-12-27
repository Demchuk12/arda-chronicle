"""Menegroth, the Thousand Caves, over the river Esgalduin.

The Silmarillion, chapters 10, 19 and 22. A rocky hill between the woods of Neldoreth and Region
with the river at its feet; gates that only a bridge of stone reaches; pillars hewn in the likeness
of beeches, stock, bough and leaf, with lanterns of gold; fountains of silver, basins of marble,
floors of many-coloured stones, carven beasts and birds, woven hangings; Thingol and Melian on their
thrones, Daeron's music and the dance of Luthien. Hirilorn, a beech with
three trunks, stands in the wood near the gates with a wooden house high among its boughs. The front
in the cliff, the balconies and the plan of the hall are ours. The hall stands apart, without its roof.
"""

import math

import numpy as np

import elven
from kit import *
from lamps import beast, crowd, guard, person, table

NORTH = math.pi / 2
WATER_ = -9.0
STONE_ = (0.56, 0.555, 0.49)
MOSS = (0.085, 0.15, 0.095)
RIVER = spline([(900, 250), (640, 190), (420, 120), (240, 86), (110, 50), (0, 46), (-110, 54), (-210, 22), (-300, -80), (-420, -150), (-640, -160), (-900, -230)], 8)
ROAD = spline([(0, 78), (4, 120), (-24, 190), (30, 300), (-10, 460), (60, 900)], 8)
HIRILORN = (-112.0, 128.0)
HALL = (0.0, -1750.0)
# The lesser doors stand at this distance on both sides, on this line.
LESSER = (113.0, -10.0)
BEECH = ((0.115, 0.18, 0.045), (0.14, 0.195, 0.05), (0.095, 0.155, 0.045), (0.17, 0.19, 0.05))
# The hill, the river and the front are drawn small and grow this many times, the hall below them less;
# people, beasts, tables and the wood keep their size.
WIDE = 1.8
DEEP = 1.35
FOLK = 1.95 / WIDE
HOLLY = ((0.04, 0.085, 0.035), (0.055, 0.105, 0.04), (0.05, 0.075, 0.035))


def build():
    c = City(1300)
    c.proud = 0.12
    noise, rng = c.noise, c.rng

    def shape(x, y):
        rr = np.hypot((x - 8) / 235, (y + 150) / 150) + 0.10 * noise(x, y, 85) + 0.05 * noise(x, y, 32)
        round_ = (1 - rr) * 150
        # The rock is cut straight where the front stands.
        e = round_ + (-(y + 3) * 1.4 - round_) * smooth(78, 46, np.abs(x)) * smooth(-70, -30, y)
        # Beyond the falls the lesser doors have their own cuts.
        for side in (-1, 1):
            near = smooth(30, 20, np.abs(x - side * LESSER[0])) * smooth(-90, -50, y)
            e = e + (-(y - LESSER[1] - 1) * 1.4 - e) * near
        wild = noise.broken(x, y, 70, 4)
        in_ = np.maximum(e, 0)
        hill = 80 * (1 - np.exp(-in_ / 13)) * (0.86 + 0.3 * wild) + 34 * smooth(18, 125, e) + 22 * (wild - 0.45) * smooth(8, 60, e)
        plain = 2.6 * noise.soft(x, y, 120) * smooth(20, 90, np.hypot(x, (y - 40) * 0.8)) + 12 * smooth(420, 900, np.hypot(x, y)) * (0.6 + noise(x, y, 300))
        z = np.maximum(hill, 0) + plain
        river, _ = gap(x, y, RIVER)
        return np.where(river < 40, carve(z, river, WATER_ - 3, 11, 9 + 5 * smooth(40, 120, np.abs(x))), z)

    height = lambda x, y: WIDE * shape(np.asarray(x, float) / WIDE, np.asarray(y, float) / WIDE)

    def extra(x, y, z, slope):
        x, y, z = x / WIDE, y / WIDE, z / WIDE
        yield 0.85 * smooth(3, 0, np.abs(y - 13) - 14) * smooth(46, 40, np.abs(x)), (0.40, 0.39, 0.35), PAVING
        # Beech mast and old leaves lie under the northern wood.
        yield 0.45 * smooth(-0.1, 0.6, noise(x, y, 33)) * smooth(60, 90, y) * smooth(0.5, 0.2, slope), (0.20, 0.135, 0.055), GRASS
        yield 0.45 * smooth(0.1, 0.6, noise(x, y, 21)) * smooth(0.5, 0.9, slope) * smooth(2, 10, z), (0.10, 0.14, 0.055), GRASS

    fine = np.arange(-208, 209, 3.6)
    far = np.concatenate([np.arange(-920, -400, 40), np.arange(-400, -210, 15)])
    xs = np.concatenate([far, fine, -far[::-1]])
    ys = np.concatenate([np.arange(-920, -330, 40), np.arange(-330, -80, 7), np.arange(-80, 175, 3.4), np.arange(180, 400, 15), np.arange(410, 930, 40)])
    c.ground(xs * WIDE, ys * WIDE, height, c.land((0.105, 0.145, 0.045), (0.27, 0.265, 0.235), extra=extra, steep=(0.7, 1.15)))
    with c.grown(0, 0, 0, WIDE):
        c.river(np.column_stack([RIVER, np.full(len(RIVER), WATER_)]), 27, color=(0.04, 0.09, 0.085))
        for k in range(5, len(RIVER) - 14, 13):
            n = int(rng.integers(4, 8))
            side = np.gradient(RIVER[k : k + n], axis=0)
            side = np.stack([side[:, 1], -side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
            p = RIVER[k : k + n] + side * rng.uniform(-8, 8)
            c.river(np.column_stack([p, np.full(n, WATER_ + 0.14)]), 0.1 + rng.uniform(0.7, 2.2) * np.sin(np.linspace(0, math.pi, n)) ** 0.7, color=(0.36, 0.43, 0.43), kind=FALLS)
        c.road(ROAD, 5, (0.38, 0.35, 0.28), lift=0.3)
        gates(c)
        balconies(c)
        hirilorn(c)
        life(c)
        for _ in range(130):
            k = rng.integers(4, len(RIVER) - 4)
            x, y = RIVER[k] + rng.normal(0, 9, 2)
            if abs(x) > 14:
                c.boulder(x, y, rng.uniform(0.8, 3), WATER_ - 0.4, (0.27, 0.265, 0.24))

    def clear(x, y):
        x, y = x / WIDE, y / WIDE
        if gap(x, y, RIVER)[0] < 21 or gap(x, y, ROAD)[0] < 7 or math.hypot(x - HIRILORN[0], y - HIRILORN[1]) < 27:
            return False
        return not (abs(x) < 142 and -34 < y < 40) and not (abs(x) < 64 and y < 96 and y > -34) and not (abs(x) < 26 and 0 < y < 150)

    # Beeches of Neldoreth in the north, hollies and oaks of Region in the south.
    for count, reach, size, detail in ((2500, 330 * WIDE, (6, 10.5), 0), (3000, 900 * WIDE, (14, 22), -1)):
        for _ in range(count):
            x, y = rng.uniform(-reach, reach, 2)
            if not clear(x, y) or (detail < 0 and max(abs(x), abs(y)) < 325 * WIDE):
                continue
            z = c.at(x, y)
            if abs(c.at(x + 3, y) - z) + abs(c.at(x, y + 3) - z) > 5:
                continue
            north = y > WIDE * float(np.interp(x / WIDE, RIVER[::-1, 0], RIVER[::-1, 1]))
            tone = BEECH[rng.integers(4)] if north else HOLLY[rng.integers(3)]
            c.tree(x, y, rng.uniform(*size) * (1 if north else 0.72), z - 0.4, tone, tall=1.5 if north else 0.95, trunk=(0.27, 0.27, 0.25) if north else OAK, detail=detail)
    with c.grown(*HALL, 0, DEEP):
        hall(c)
        feast(c)
    c.reach = 18
    return c


def gates(c):
    """The front in the rock, its terrace and the only bridge."""
    elven.front(c, 0, 0, 0, NORTH, 62, 47, (12, 22), STONE_, leafs=(0.36, 0.36, 0.33), deep=22)
    for side in (-1, 1):
        elven.tower(c, side * 38, 1, 0, 6.0, 50, STONE_, MOSS, sides=14, levels=4, foot=14, fins=7)
        elven.tower(c, side * 52, -13, 20, 4.0, 26, STONE_, MOSS, levels=3, foot=44, fins=0)
        elven.tower(c, side * 27, 24, 0, 2.2, 11, STONE_, MOSS, levels=0, lamp=True, foot=12)
        # The water keeps above every ledge that it crosses.
        line = spline([(side * 72, -52), (side * 70, -30), (side * 67, -8), (side * 64, 14), (side * 62, 27), (side * 61, 38), (side * 60, 47)], 3)
        level = np.max([c.height(line[:, 0], line[:, 1] + d) for d in (-4.5, 0, 4.5)], axis=0)
        level = np.maximum(np.maximum.accumulate(level[::-1])[::-1], WATER_ - 0.9)
        c.fall(np.column_stack([line, level]), 6, lift=1.2)
        c.tree(side * 19, 15, 3.4, 0, BEECH[1], tall=1.5, trunk=(0.30, 0.30, 0.28), detail=2)
    # A revetment holds the terrace over the water.
    p = [(-45, 27.5), (-18, 29.5), (18, 29.5), (45, 27.5)]
    c.prism([(-45, 2), (45, 2), (45, 27.5), (18, 29.5), (-18, 29.5), (-45, 27.5)], WATER_ - 4, 0.15, STONE_, ASHLAR, top_color=(0.44, 0.43, 0.38), top_kind=PAVING)
    for a, b in ((p[3], p[2]), (p[2], (6, 29.5)), ((-6, 29.5), p[1]), (p[1], p[0])):
        line = [np.array(a) + (np.array(b) - a) * t for t in np.linspace(0, 1, 5)]
        elven.rail(c, line, 0.15, STONE_)
    for k in range(9):
        u = -40 + 10 * k
        if abs(u) > 6:
            c.window(u, 29.5 - 2 * smooth(18, 45, abs(u)), WATER_ + 0.6, NORTH, 5, 6.4, color=np.asarray(STONE_) * 0.6, frame=0.2, out=0.3, pointed=True)
    c.bridge((0, 29, 0.3), (0, 79, 0.5), 9, 1.5, STONE_, 3, 2.4, 0, foot=WATER_ - 3, pier=3.4)
    t = np.linspace(0, 1, 11)
    for side in (-1, 1):
        elven.rail(c, np.column_stack([np.full(11, side * 4.2), 29 + 50 * t])[:: side], (0.3 + 0.2 * t + 2.4 * np.sin(math.pi * t))[:: side], STONE_)
        for y, h in ((45.8, 2.7), (62.4, 2.6)):
            c.lathe(side * 5.0, y, [(1.5, WATER_ - 3), (1.2, 1), (1.5, h), (0, h)], STONE_, ASHLAR, 8)
            lantern(c, side * 5.0, y, h, 3.4)
        elven.tower(c, side * 9, 83, 0.4, 2.9, 17, STONE_, MOSS, levels=1, lamp=True, foot=7)
    elven.gate(c, 0, 83, 0.4, NORTH, 8, 12, 2, STONE_)
    for side in (-1, 1):
        # Lesser doors beyond the falls, each with a court over the bank and a bridge across the brook.
        x, y = side * LESSER[0], LESSER[1]
        low = court(c, side)
        elven.front(c, x, y, low, NORTH, 34, 27, (6.4, 11.5), STONE_, leafs=(0.36, 0.36, 0.33), deep=24, bays=2)
        c.prism([(x - 21, y - 4), (x + 21, y - 4), (x + 19, y + 17), (x, y + 20), (x - 19, y + 17)], low - 14, low + 0.15, STONE_, ASHLAR, top_color=(0.44, 0.43, 0.38), top_kind=PAVING)
        elven.rail(c, [(x + 19, y + 17), (x, y + 20), (x - 19, y + 17)], low + 0.15, STONE_)
        for d, h in ((-21, 36), (21, 30)):
            elven.tower(c, x + d, y, low, 3.6, h, STONE_, MOSS, levels=3, foot=16, fins=6)
        for d in (-9, 9):
            lantern(c, x + d, y + 14, low, 4.2)
        c.bridge((side * 44, 14, 0.2), (side * (LESSER[0] - 18), y + 10, low + 0.1), 4.4, 2.2, STONE_, 2, 1.0, 0, foot=WATER_ - 3, pier=2.2)


def court(c, side):
    """The level before the lesser doors, clear of the grass."""
    x, y = side * LESSER[0], LESSER[1]
    return float(np.max(c.height(*np.meshgrid(x + np.linspace(-17, 17, 7), y + np.linspace(6, 17, 4))))) + 0.2


def true_size(c, x, y, z, times=WIDE):
    """Undoes the growth of the place for something that stands at one point."""
    return c.grown(x, y, z, 1 / times)


def sentry(c, x, y, z, a, times=WIDE):
    with true_size(c, x, y, z, times):
        guard(c, x, y, z, a, (0.10, 0.17, 0.11))


ROBES = ((0.44, 0.46, 0.44), (0.14, 0.24, 0.12), (0.26, 0.30, 0.33), (0.36, 0.28, 0.14), (0.12, 0.20, 0.30), (0.52, 0.50, 0.44))


def life(c):
    """Grey-elves on the bridge and the terrace, guards by the gate, deer in the glades."""
    rng = np.random.default_rng(74)
    spots = [(rng.uniform(-40, 40), rng.uniform(9, 26), rng.uniform(0, TAU), 0.2) for _ in range(120)]
    for _ in range(34):
        t = rng.random()
        spots.append((rng.uniform(-3, 3), 29 + 50 * t, rng.choice((-1, 1)) * NORTH, 0.35 + 0.2 * t + 2.4 * math.sin(math.pi * t)))
    for _ in range(60):
        k = rng.integers(3, len(ROAD) - 12)
        q = ROAD[k] + rng.uniform(-1.8, 1.8, 2)
        spots.append((*q, rng.choice((-1, 1)) * NORTH, c.at(*q) + 0.2))
    for side in (-1, 1):
        x, y = side * LESSER[0], LESSER[1]
        for _ in range(26):
            spots.append((x + rng.uniform(-16, 16), y + rng.uniform(4, 15), rng.uniform(0, TAU), court(c, side) + 0.2))
    crowd(c, rng, [p for p in spots if abs(abs(p[0]) - 19) > 3.4], ROBES, FOLK)
    for s in (-1, 1):
        for k in range(4):
            sentry(c, s * (6.4 + 2 * k), 5.5, 0.2, NORTH)
        for k in range(3):
            sentry(c, s * 5.4, 87 + 3 * k, c.at(s * 5.4, 87 + 3 * k), NORTH)
    for x, y, a in ((46, 92, 2.6), (52, 97, 2.2), (41, 98, 3.3), (-62, 84, 0.4), (-70, 90, 5.6), (-58, 93, 1.2), (72, 88, 0.6), (30, 122, 4.0)):
        if gap(x, y, RIVER)[0] > 16:
            beast(c, x, y, c.at(x, y), a, 1.5 / WIDE, "elk", rng, c.tint((0.26, 0.15, 0.07), 0.15))
    for x, y in ((17, 100), (20, 104)):
        beast(c, x, y, c.at(x, y), 2.4, 1.65 / WIDE, "horse", rng, (0.50, 0.48, 0.44))


def feast(c):
    """The people of Doriath at long tables between the stone beeches, and the dance before the thrones."""
    X, Y = HALL
    rng = np.random.default_rng(75)
    spots = []
    for s in (-1, 1):
        for k, u in enumerate((-41.5, -20.5, 0, 20.5, 41.5)):
            x, y = X + u, Y + s * 15.5
            with true_size(c, x, y, 0.06, DEEP):
                table(c, x, y, 0, 18.5, 0.06, rng, ((0.50, 0.49, 0.43), (0.16, 0.25, 0.17))[k % 2])
            for v in (-1, 1):
                for m in np.linspace(-8.2, 8.2, 11) / DEEP:
                    if rng.random() < 0.8:
                        spots.append((x + m, y + v * 1.75 / DEEP, -v * NORTH, 0.06 - 0.48 / DEEP))
    for _ in range(90):
        # Others stand along the walls and round the great fountain.
        s = rng.choice((-1, 1))
        spots.append((X + rng.uniform(-40, 58), Y + s * rng.uniform(9.6, 12.2), rng.uniform(0, TAU), 0.08))
    for k in range(14):
        a = k * TAU / 14
        spots.append((*polar(6.2, a, X - 33, Y), a + math.pi / 2, 0.3))
    crowd(c, rng, spots, ROBES, 1.95 / DEEP)
    # Luthien in blue with dark hair dances in the ring, and Daeron plays beside the steps.
    person(c, X - 33, Y, 0.3, 0.3, 2.0 / DEEP, (0.06, 0.12, 0.42), (0.012, 0.010, 0.012))
    with true_size(c, X - 45, Y - 7.4, 0.06, DEEP):
        person(c, X - 45, Y - 7.4, 0.06, 0.5, 1.95, (0.12, 0.26, 0.16), (0.06, 0.04, 0.03))
        c.tube([(X - 44.75, Y - 7.3, 1.62), (X - 44.35, Y - 7.05, 1.48)], 0.035, elven.GILT, METAL, 5)
    # Thingol the tall, with silver hair, and Melian beside him.
    x = X - 66 + 6.5
    person(c, x, Y - 3.2, 3.5, 0, 2.6, (0.30, 0.32, 0.34), (0.55, 0.56, 0.56))
    person(c, x, Y + 3.2, 3.5, 0, 2.35, (0.12, 0.24, 0.17), (0.05, 0.04, 0.035))
    for v, h in ((-3.2, 2.6), (3.2, 2.35)):
        c.lathe(x, Y + v, [(0.105 * h, 3.5 + 0.955 * h), (0.115 * h, 3.5 + 1.01 * h)], (0.70, 0.72, 0.74), METAL, 9)
    for s in (-1, 1):
        for k in range(3):
            sentry(c, X - 49 - 2.6 * k, Y + s * (12.8 + 0.6 * k), 0.06, 0, DEEP)


FLAME = (0.95, 0.56, 0.16)


def lantern(c, x, y, z, h, r=0.42, color=FLAME):
    """A lantern of gold on a slender stem."""
    c.lathe(x, y, [(r * 0.6, z), (r * 0.2, z + h * 0.15), (r * 0.16, z + h * 0.7)], elven.GILT, METAL, 6)
    lamp(c, x, y, z + h * 0.7, r, color)


def lamp(c, x, y, z, r, color=FLAME):
    c.lathe(x, y, [(0, z), (r * 0.7, z + r * 0.3), (r * 0.8, z + r * 0.6)], elven.GILT, METAL, 6)
    c.blob(x, y, z + r * 1.3, r * 0.75, color, GLOW, 1.2, 0, 3, 6, base=-1)
    c.lathe(x, y, [(r * 0.95, z + r * 2.0), (r * 0.35, z + r * 2.5), (0, z + r * 3.4)], elven.GILT, METAL, 6)


def balconies(c):
    """Galleries run along the crags in tiers, and lit balconies look out between them."""
    spot = lambda u, v: (u, v)
    taken = [(0, 25, 58), *((side * LESSER[0], 14, 27) for side in (-1, 1)), *((side * 70, z, 9) for side in (-1, 1) for z in (0, 25, 50))]
    for low, high, z, h in ((-42, 42, 60, 5.6), (-26, 26, 76, 5.0), (80, 146, 45, 5.2), (-146, -80, 45, 5.2), (86, 134, 60, 4.8), (-134, -86, 62, 4.8), (142, 186, 22, 4.8), (-190, -142, 24, 4.8)):
        path = elven.brink(c, np.linspace(low, high, max(3, round((high - low) / 9))), z, spot)
        if path:
            elven.gallery(c, path, z, h, 3.0, STONE_)
            taken += [(q[0], z + 2, 11) for q in path]
    rng = np.random.default_rng(77)
    for _ in range(600):
        x, z = rng.uniform(-205, 205), rng.uniform(9, 88)
        if any(math.hypot(x - u, z - v) < m for u, v, m in taken):
            continue
        ys = np.arange(90, -130, -1.0)
        above = np.nonzero(c.height(np.full(len(ys), x), ys) > z)[0]
        # A balcony needs a steep face under it and over it.
        if not len(above) or c.at(x, ys[above[0]] - 7) < z + 6:
            continue
        a = NORTH - x * 0.0022
        elven.loggia(c, *polar(1.2, a, x, ys[above[0]]), z, a, rng.uniform(4.4, 6.2), rng.uniform(4.2, 5.4), STONE_, deep=14)
        taken.append((x, z, 12))


def hirilorn(c):
    """The queen of the northern wood: three smooth trunks and one crown, with Luthien's house."""
    x, y = HIRILORN
    with c.grown(x, y, float(c.at(x, y)), 1.4 / WIDE):
        great_beech(c, x, y, c.at(x, y))


def great_beech(c, x, y, z):
    bark = (0.31, 0.31, 0.285)
    rng = np.random.default_rng(19)
    tops = []
    for k in range(3):
        a = k * TAU / 3 + 0.5
        t = np.linspace(0, 1, 9)
        r = 5.2 + 5.5 * t**1.6
        line = np.column_stack([x + r * np.cos(a + 0.3 * t), y + r * np.sin(a + 0.3 * t), z - 1 + 62 * t])
        c.tube(line, 3.1, bark, PLASTER, 11, 1.5)
        for j in range(6):
            b = a + j * TAU / 6
            c.tube([(*polar(1.6, b, *line[0, :2]), z + 5.5), (*polar(3.6, b, *line[0, :2]), z + 1.6), (*polar(7.0, b, *line[0, :2]), z - 1.2)], 1.3, bark, PLASTER, 5, 0.5)
        for j in range(8):
            b = a + rng.uniform(-1.5, 1.5)
            start = line[5 + j % 4]
            reach = rng.uniform(13, 25)
            tip = np.array([*polar(reach, b, *start[:2]), start[2] + rng.uniform(3, 15)])
            c.tube(spline([start, (start + tip) / 2 + (0, 0, 2.5), tip], 6), 0.95, bark, PLASTER, 5, 0.25)
            tops.append(tip)
        tops.append(line[-1])
    for p in tops:
        for _ in range(5):
            q = p + rng.normal(0, 4.0, 3)
            c.blob(*q, rng.uniform(4.6, 7.8), c.tint(BEECH[rng.integers(4)], 0.2), tall=0.72, rough=0.3, rings=4, sides=8)
    # The house of wood hangs between the shafts, far above the ground.
    h = z + 31
    wood = (0.33, 0.215, 0.11)
    c.lathe(x, y, [(3, h - 2.2), (9.6, h - 0.5), (9.6, h), (0, h)], wood, TIMBER, 18)
    elven.rail(c, [polar(9.3, a, x, y) for a in np.linspace(0, TAU, 19)], h, wood, 0.7)
    c.lathe(x, y, [(4.9, h), (4.9, h + 5)], (0.42, 0.29, 0.155), TIMBER, 12)
    for k in range(6):
        a = k * TAU / 6 + 0.2
        c.window(*polar(4.85, a, x, y), h + (0 if k == 0 else 1.2), a, 1.3, 3.6 if k == 0 else 2.6, color=(0.80, 0.46, 0.14) if k else (0.10, 0.06, 0.03), frame=0.17, pointed=True, glow=k > 0)
    elven.arcade(c, [polar(7.4, a, x, y) for a in np.linspace(0, TAU, 13)], h, 3.8, 4.4, 0.13, wood, beam=0.4, depth=0.3)
    elven.spire(c, x, y, h + 4.9, 7.4, MOSS, 1.05, petals=0, trim=wood)
    a = 1.55
    q = polar(9.4, a, x, y)
    for side in (-0.45, 0.45):
        s = polar(side, a + math.pi / 2, *q)
        c.tube([(*s, z), (*s, h + 1)], 0.09, OAK, TIMBER, 4)
    for k in range(34):
        c.box(*q, a + math.pi / 2, 0.9, 0.09, z + 0.9 * k, z + 0.9 * k + 0.09, OAK, TIMBER)


# The hall

BARK = (0.40, 0.385, 0.34)
WALL = (0.27, 0.265, 0.235)
FLOORS = ((0.40, 0.37, 0.29), (0.12, 0.21, 0.17), (0.33, 0.17, 0.10), (0.13, 0.17, 0.26), (0.46, 0.44, 0.39))


def beech(c, x, y, z, h, reach, rng):
    """A pillar in the likeness of a beech: stock, bough and leaf."""
    a = np.linspace(0, TAU, 19)
    rows = []
    for t, r, rough in ((0, 3.3, 0.24), (0.04, 2.4, 0.20), (0.11, 1.75, 0.12), (0.4, 1.4, 0.05), (0.62, 1.45, 0.06), (0.74, 1.1, 0.05), (1.0, 0.45, 0.0)):
        q = r * (1 + rough * np.cos(6 * a + 0.8))
        rows.append(np.column_stack([x + q * np.cos(a), y + q * np.sin(a), np.full(19, z + t * h)]))
    c.surface(np.stack(rows), BARK, PLASTER, True)
    perch = []
    for k in range(11):
        b = k * 2.4 + rng.uniform(-0.15, 0.15)
        start = z + h * (0.50 + 0.036 * k)
        r = reach * (1.05 - 0.045 * k)
        t = np.linspace(0, 1, 7)
        bough = np.column_stack([x + r * t * math.cos(b), y + r * t * math.sin(b), start + h * 0.30 * t**0.7 - 0.10 * h * t**3])
        c.tube(bough, 0.55, BARK, PLASTER, 6, 0.10)
        ends = [bough]
        for d in (-0.6, 0.55):
            m = bough[3]
            twig = np.array([m, (*polar(r * 0.22, b + d, *m[:2]), m[2] + 0.9), (*polar(r * 0.45, b + d * 0.8, *m[:2]), m[2] + 1.0)])
            c.tube(twig, 0.22, BARK, PLASTER, 4, 0.06)
            ends.append(twig)
        for line in ends:
            leaves(c, line, 13 if line is bough else 8, rng)
        perch.append(bough[4])
    return perch


def leaves(c, line, count, rng):
    s = np.linspace(0, 1, len(line))
    blades, tones = [], []
    for u in np.linspace(0.35, 1, count):
        p = np.array([np.interp(u, s, line[:, i]) for i in range(3)])
        for _ in range(2):
            b, lean, size = rng.uniform(0, TAU), rng.uniform(-0.7, 0.5), rng.uniform(0.9, 1.5)
            out = np.array([math.cos(b) * math.cos(lean), math.sin(b) * math.cos(lean), math.sin(lean)])
            side = np.array([-math.sin(b), math.cos(b), 0.15]) * size * 0.30
            q = p + rng.normal(0, 0.18, 3)
            blades.append([q, q + out * size * 0.5 + side, q + out * size, q + out * size * 0.5 - side])
            tones.append(rng.integers(3))
    blades, tones = np.array(blades), np.array(tones)
    for k, (tone, kind) in enumerate((((0.17, 0.27, 0.11), PLASTER), ((0.24, 0.31, 0.12), PLASTER), ((0.62, 0.50, 0.20), METAL))):
        some = blades[tones == k]
        if len(some):
            c.quads(some, tone, kind)
            c.quads(some[:, ::-1], tone, kind)


def bird(c, x, y, z, a, s, color):
    at = lambda u, h: (*polar(u * s, a, x, y), z + h * s)
    c.tube([at(-1.5, 0.35), at(-0.7, 0.45), at(0, 0.6), at(0.5, 0.9), at(0.75, 1.1), at(1.1, 1.05)], 0.12 * s, color, PLASTER, 5, 0.02 * s)
    c.blob(*at(0, 0.6), 0.36 * s, color, PLASTER, 0.9, 0, 3, 6, base=-1)
    c.blob(*at(0.72, 1.12), 0.2 * s, color, PLASTER, 1, 0, 3, 6, base=-1)


def stag(c, x, y, z, face, s, way, color):
    """A running beast in relief on a wall that looks towards `face`."""
    at = lambda u, h: (*polar(0.15 * s, face, *polar(way * u * s, face + math.pi / 2, x, y)), z + h * s)
    tube = lambda points, r, r1: c.tube([at(*p) for p in points], r * s, color, PLASTER, 6, r1 * s)
    tube([(-0.95, 1.25), (-0.5, 1.42), (0, 1.36), (0.5, 1.42), (0.85, 1.6)], 0.30, 0.24)
    tube([(0.75, 1.5), (1.0, 1.95), (1.15, 2.35)], 0.22, 0.12)
    tube([(1.08, 2.36), (1.3, 2.36), (1.6, 2.2)], 0.15, 0.06)
    for u, points in ((0.75, ((0.35, -0.55), (0.95, -0.75))), (0.55, ((0.55, -0.35), (0.8, -1.0))), (-0.8, ((-0.45, -0.55), (-0.95, -0.95))), (-0.65, ((0.05, -0.65), (-0.45, -1.15)))):
        tube([(u, 1.3), *((u + p, 1.3 + q) for p, q in points)], 0.14, 0.05)
    for d in (0, 0.22):
        tube([(1.1 - d * 0.4, 2.45), (0.92 - d, 2.85), (1.02 - d, 3.3)], 0.05, 0.02)
        tube([(0.92 - d, 2.85), (0.62 - d, 3.0)], 0.04, 0.02)


def hanging(c, x, y, z, face, w, h, ground, rng):
    """A woven hanging: a tree in flower inside a border of gold."""
    put = lambda u, v, q: (*polar(v, face, *polar(u, face + math.pi / 2, x, y)), z + q)
    def patch(points, off, color):
        c.quads([put(u, off, q) for u, q in points], color, PLASTER)
    box = lambda u0, u1, q0, q1: [(u0, q0), (u1, q0), (u1, q1), (u0, q1)]
    c.tube([put(-w / 2 - 0.5, 0.3, h + 0.1), put(w / 2 + 0.5, 0.3, h + 0.1)], 0.14, elven.GILT, METAL, 5)
    patch(box(-w / 2, w / 2, 0, h), 0.18, elven.GILT)
    patch(box(-w / 2 + 0.35, w / 2 - 0.35, 0.35, h - 0.35), 0.26, ground)
    silver = (0.55, 0.56, 0.52)
    patch([(-0.32, 0.8), (0.32, 0.8), (0.12, h * 0.62), (-0.12, h * 0.62)], 0.34, silver)
    for k in range(7):
        side, q = (-1) ** k, h * (0.30 + 0.07 * k)
        r = w * (0.34 - 0.025 * k)
        tip = (side * r, q + h * 0.13)
        line = [(0, q), tip, (tip[0] - side * 0.1, tip[1] + 0.16), (0, q + 0.26)]
        patch(line if side > 0 else line[::-1], 0.36 + 0.01 * k, silver)
        for u in (0.45, 0.75, 1.0):
            m, n = side * r * u, q + h * 0.13 * u + 0.25
            patch([(m - 0.26, n), (m, n - 0.32), (m + 0.26, n), (m, n + 0.32)], 0.46, ((0.62, 0.50, 0.20), (0.62, 0.58, 0.50))[k % 2])
    patch([(-0.5, h * 0.66), (0, h * 0.60), (0.5, h * 0.66), (0, h * 0.78)], 0.48, (0.62, 0.50, 0.20))


def hall(c):
    X, Y = HALL
    rng = np.random.default_rng(10)
    l, w, h = 132, 60, 27
    c.room(X, Y, l, w, 0, h, WALL, (0.30, 0.285, 0.24), PLASTER)
    # Floors of many-coloured stones: a field of lozenges and great roses down the middle.
    s = 3.0
    groups = {}
    for i in range(int(l / s)):
        for j in range(int(w / s)):
            u, v = X - l / 2 + (i + 0.5) * s, Y - w / 2 + (j + 0.5) * s
            groups.setdefault((i * 2 + j * j) % 5 if abs(v - Y) > 9 else (i + j) % 2 * 4, []).append([(u - s * 0.46, v, 0.05), (u, v - s * 0.46, 0.05), (u + s * 0.46, v, 0.05), (u, v + s * 0.46, 0.05)])
    for k, some in groups.items():
        c.quads(np.array(some), FLOORS[k], PAVING)
    for u in (-42, -21, 21, 42):
        rose(c, X + u, Y, 7.6)
    perch = []
    for u in np.linspace(-52, 52, 6):
        for v in (-15.5, 15.5):
            perch.extend(beech(c, X + u, Y + v, 0, 25.5, 11.5, rng)[1::2])
    for k, p in enumerate(perch):
        if k % 3 == 0:
            # Lanterns of gold hang from the boughs.
            drop = rng.uniform(3.5, 6)
            c.tube([p, p - (0, 0, drop)], 0.04, elven.GILT, METAL, 3)
            lamp(c, p[0], p[1], p[2] - drop - 1.9, 0.62)
        else:
            bird(c, p[0], p[1], p[2] + 0.1, rng.uniform(0, TAU), rng.uniform(0.8, 1.15), ((0.42, 0.38, 0.30), (0.34, 0.25, 0.14), (0.50, 0.49, 0.45))[k % 3])
    grounds = ((0.05, 0.13, 0.10), (0.07, 0.09, 0.19), (0.19, 0.06, 0.055), (0.10, 0.07, 0.15))
    for side in (-1, 1):
        face = -side * NORTH
        for k, u in enumerate(np.linspace(-54, 54, 7)):
            wall = (X + u, Y + side * (w / 2 - 0.1))
            if k % 2 == 0:
                hanging(c, *wall, 4, face, 8.4, 13.5, grounds[(k // 2 + side) % 4], rng)
                continue
            # Carven beasts run along the wall between the hangings.
            for d, up, size in ((-3.6, 4.6, 2.0), (3.4, 5.6, 1.7), (-0.4, 11.2, 1.5)):
                stag(c, X + u + d, Y + side * (w / 2 - 0.15), up, face, size, side, (0.46, 0.44, 0.37))
        for q in (18.6, 24.6):
            c.box(X, Y + side * (w / 2 - 0.2), 0, l, 0.5, q, q + 0.35, elven.GILT, METAL)
        for u in np.linspace(-45, 45, 6):
            basin(c, X + u, Y + side * 25.5)
    # The way in from the gates.
    elven.gate(c, X + l / 2 - 1.6, Y, 0, math.pi, 11, 17, 1.8, STONE_)
    c.window(X + l / 2 - 0.1, Y, 0, math.pi, 11, 17, color=(0.015, 0.015, 0.017), frame=0, out=0.2, pointed=True)
    for v in (-19, 19):
        hanging(c, X + l / 2 - 0.1, Y + v, 4, math.pi, 9, 14, grounds[1], rng)
    great(c, X, Y)
    thrones(c, X - l / 2, Y, rng)


def rose(c, x, y, r):
    for k, (q, tone) in enumerate(((1, FLOORS[4]), (0.94, FLOORS[1]), (0.66, FLOORS[0]), (0.60, FLOORS[3]), (0.24, elven.GILT))):
        c.lathe(x, y, [(r * q, 0.06 + 0.03 * k), (0, 0.06 + 0.03 * k)], tone, PAVING if k < 4 else METAL, 32)
    for k in range(12):
        a = k * TAU / 12
        for lo, hi, wide, tone, z in ((0.68, 0.92, 0.13, FLOORS[4], 0.16), (0.24, 0.58, 0.10, FLOORS[2 if k % 2 else 4], 0.20)):
            m = r * (lo + hi) / 2
            c.quads([(*polar(r * lo, a, x, y), z), (*polar(m, a - wide, x, y), z), (*polar(r * hi, a, x, y), z), (*polar(m, a + wide, x, y), z)], tone, PAVING)


def basin(c, x, y):
    marble = (0.62, 0.61, 0.57)
    c.lathe(x, y, [(1.0, 0), (0.45, 0.5), (0.4, 1.3), (1.9, 2.0), (2.0, 2.2), (1.8, 2.2), (1.6, 2.02), (0, 2.02)], marble, PLASTER, 18)
    c.lathe(x, y, [(1.7, 2.1), (0, 2.1)], (0.06, 0.16, 0.16), WATER, 18)


def great(c, x, y):
    """The great fountain of silver in the middle of the hall."""
    silver = (0.58, 0.60, 0.62)
    c.lathe(x, y, [(9, 0), (9, 0.4), (8.2, 0.4), (8.2, 1.2), (7.5, 1.2), (7.5, 0.7), (0, 0.7)], (0.62, 0.61, 0.57), PLASTER, 40)
    c.lathe(x, y, [(7.5, 0.95), (0, 0.95)], (0.06, 0.15, 0.16), WATER, 40)
    c.lathe(x, y, [(1.4, 0.7), (0.7, 1.8), (0.6, 3.0), (3.6, 4.2), (3.8, 4.5), (3.4, 4.4), (0.5, 4.2), (0.35, 6.2), (1.7, 7.0), (1.85, 7.2), (1.5, 7.15), (0.25, 7.0), (0.15, 8.6), (0, 9)], silver, METAL, 24)
    t = np.linspace(0, 1, 8)
    for k in range(12):
        a = k * TAU / 12
        for r0, r1, z0, z1, up, wide in ((3.7, 6.2, 4.45, 0.95, 0.6, 0.5), (0.1, 2.7, 8.8, 4.5, 2.4, 0.22)):
            d = r0 + (r1 - r0) * t
            c.fall(np.column_stack([x + d * math.cos(a), y + d * math.sin(a), z0 + (z1 - z0) * t**2 + up * 4 * t * (1 - t) * 0.5]), wide, lift=0)


def thrones(c, x, y, rng):
    for k in range(5):
        c.box(x + 9 - 1.1 * k, y, 0, 18 - 2.2 * k, 30 - 3 * k, 0, 0.5 * (k + 1), (0.50, 0.485, 0.43), ASHLAR, top_kind=PAVING)
    z = 2.5
    for v, tall in ((-3.2, 9.4), (3.2, 8.4)):
        elven.slab(c, x + 5, y + v, z, 0, elven.leaf(2.4, tall), 0.8, (0.55, 0.54, 0.48))
        elven.slab(c, x + 5.45, y + v, z + 0.8, 0, elven.leaf(1.7, tall * 0.8), 0.25, elven.GILT, METAL)
        c.box(x + 6.6, y + v, 0, 2.6, 3, z, z + 1.5, (0.55, 0.54, 0.48), PLASTER, top_color=(0.20, 0.06, 0.06), top_kind=PLASTER)
        for d in (-1.6, 1.6):
            c.box(x + 6.6, y + v + d, 0, 2.8, 0.4, z, z + 2.6, (0.55, 0.54, 0.48), PLASTER)
    # Two living-looking trees of stone lean together over the seats.
    for side in (-1, 1):
        t = np.linspace(0, 1, 9)
        trunk = np.column_stack([np.full(9, x + 3.4), y + side * (9.5 - 7.6 * t**2.2), z - 1 + 17 * t**0.9])
        c.tube(trunk, 1.1, BARK, PLASTER, 8, 0.3)
        for k in (4, 5, 6, 7):
            for d in (-0.9, 0.5):
                tip = trunk[k] + (3.4, side * 3.4 * d + side, 2.2)
                line = np.array([trunk[k], (trunk[k] + tip) / 2 + (0, 0, 0.8), tip])
                c.tube(line, 0.26, BARK, PLASTER, 4, 0.06)
                leaves(c, line, 9, rng)
        lantern(c, x + 13, y + side * 11, 1.5, 5.5, 0.7)
        hanging(c, x + 0.1, y + side * 21, 4, 0, 9, 14, (0.05, 0.13, 0.10), rng)
