"""Edoras: the hill of the Rohirrim, its dike, palisade and golden hall.

The Two Towers, book III, chapter 6. A green hill with a dike, a wall and a thorny fence,
a paved way with a stream in a stone channel, a high platform on a green terrace, and
Meduseld thatched with gold. Sixteen mounds with white flowers stand before the gates. Within, the hall
is long and wide: mighty pillars, louvers under the roof, a floor of many-hued stones with branching runes,
carved pillars gleaming with gold, woven cloths with the picture of Eorl on his horse, a long hearth and
the gilded chair on a dais of three steps.
"""

import math

import numpy as np

from folk import FAIR, fellowship, strewn, thinned, wizard
from kit import *
from lamps import beast, person
from lamps import rider as horseman

GATE = -1.26
WALL = [(-0.3, 214), (0.35, 205), (0.95, 212), (1.6, 202), (2.2, 215), (2.85, 206), (3.45, 214), (4.1, 204), (4.6, 212), (5.05, 211), (5.6, 205)]
WAY = [(900, -0.35), (600, -0.62), (400, -0.92), (300, -1.05), (246, -1.2), (216, GATE), (186, -1.34), (160, -1.0), (140, -0.45), (120, 0.0), (100, -0.35), (88, -0.9), (76, -1.35), (62, -1.32)]
FRONT = -1.30


def stretch(x, y):
    """The town runs down a long spur towards the gate; behind the hall the hill breaks off."""
    u, v = x * math.cos(GATE) + y * math.sin(GATE), -x * math.sin(GATE) + y * math.cos(GATE)
    u, v = u * (1.52 if u > 0 else 0.74), v * 0.84
    return u * math.cos(GATE) - v * math.sin(GATE), u * math.sin(GATE) + v * math.cos(GATE)


def spread(x, y):
    """The distance from the hall as it was before `stretch`."""
    u, v = x * math.cos(GATE) + y * math.sin(GATE), -x * math.sin(GATE) + y * math.cos(GATE)
    return np.hypot(u / np.where(u > 0, 1.52, 0.74), v / 0.84)


def place(r, a):
    return stretch(*polar(r, a))


def build():
    c = City(750)
    noise = c.noise
    # The horse-lords' hall is long, so the crown of the hill is an oval turned along it.
    f = (math.cos(FRONT), math.sin(FRONT))

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = spread(x, y)
        u, v = x * f[0] + y * f[1], -x * f[1] + y * f[0]
        crown = np.hypot(np.maximum(np.abs(u + 9) - 16, 0), v)
        warp = r + 13 * noise(x, y, 95)
        back = smooth(20, -40, x * math.cos(GATE) + y * math.sin(GATE))
        hill = 48 * (smooth(226, 50, warp) ** 1.05 * (1 - back) + smooth(208, 96, warp) * back)
        crags = (7 - 3 * back) * smooth(0.5, 0.8, noise.broken(x, y, 60, 3)) * smooth(60, 95, r) * smooth(200, 150, r) * smooth(9, 24, gap(x, y, way)[0])
        terrace = 9.5 * smooth(41, 34.5, crown + 0.7 * noise(x, y, 9))
        ditch = -7 * np.exp(-(((r - 231) / 7) ** 2)) * smooth(9, 14, np.abs(-x * math.sin(GATE) + y * math.cos(GATE)) + 60 * (x * f[0] + y * f[1] < 0))
        far = np.maximum(0, -(x * 0.85 + y * 0.53) - 420 - 80 * noise(x, y, 260))
        mountains = far * (0.45 + 0.75 * noise.broken(x, y, 330, 5)) + 40 * smooth(0, 120, far) * noise.broken(x, y, 120, 3)
        plain = 1.6 * noise.soft(x, y, 170)
        river, _ = gap(x, y, SNOWBOURN)
        hill = hill + crags + terrace
        # A green ramp carries the stair of Meduseld.
        ramp = smooth(17, 9, np.abs(v)) * smooth(74, 66, u) * smooth(28, 36, u)
        hill = hill + ramp * np.maximum(0, np.interp(u, [42, 65], [57.0, 46.5]) - hill)
        return carve(plain * smooth(180, 300, r) + hill + ditch + mountains, river, -4.0, 11, 16)

    way = spline([place(r, a) for r, a in WAY], 5)
    mounds = [place(252 + 17 * (k % 2) + 9 * k, -1.24 + 0.075 + 0.012 * k) for k in range(9)] + [place(252 + 17 * (k % 2) + 9 * k, -1.0 + 0.11 + 0.02 * k) for k in range(7)]

    def extra(x, y, z, slope):
        r = spread(x, y)
        d, _ = gap(x, y, way)
        yard = smooth(9, 4, d) * 0.8
        u, v = x * f[0] + y * f[1], -x * f[1] + y * f[0]
        worn = 0.55 * smooth(0.1, 0.6, noise(x, y, 22)) * smooth(212, 190, r) * smooth(70, 80, r)
        river, _ = gap(x, y, SNOWBOURN)
        yield worn, (0.19, 0.15, 0.085), GRASS
        yield yard, (0.22, 0.17, 0.10), GRASS
        yield smooth(17, 11, river), (0.30, 0.27, 0.22), GRASS

    far = np.arange(-1250, -300, 32)
    near = np.concatenate([far, np.arange(-300, 300, 6.5), np.arange(300, 1100, 32)])
    c.ground(near, near, height, c.land((0.17, 0.19, 0.06), snow=330, extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.river(SNOWBOURN_CURVE, 17, -2.2)

    # The paved way climbs beside a stream in a channel of stone.
    c.road(way, 6.5, (0.30, 0.27, 0.22), lift=0.35)
    side = np.gradient(way, axis=0)
    side = np.stack([-side[:, 1], side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
    stream = way + side * 5.0
    c.road(stream, 2.8, (0.36, 0.34, 0.29), lift=0.5)
    c.road(stream, 1.5, (0.06, 0.12, 0.12), WATER, lift=0.62)

    stockade(c)
    lanes = [spline([place(r, a) for r, a in lane], 5) for lane in (
        [(186, -1.34), (183, -1.9), (178, -2.6), (184, 2.9), (180, 2.2), (176, 1.4), (182, 0.7), (172, 0.1), (160, -1.0)],
        [(140, -0.45), (143, 0.3), (136, 1.1), (142, 1.9), (138, 2.7), (140, -2.8), (132, -2.1), (126, -1.5), (88, -0.9)],
        [(100, -0.35), (98, 0.6), (104, 1.5), (98, 2.4), (102, -2.9), (96, -2.1), (76, -1.35)],
        [(190, -1.28), (189, -0.8), (186, -0.3), (182, 0.1)], [(166, -1.1), (164, -0.6), (150, -0.3)],
        [(142, 1.9), (182, 1.75)], [(98, 2.4), (138, 2.55)], [(132, -2.1), (180, -2.3)], [(98, 0.6), (140, 0.75)],
    )]
    for lane in lanes:
        c.road(lane, 3.6, (0.21, 0.16, 0.095), GRASS, lift=0.3)
    streets = [way, *lanes]
    free = lambda x, y: min(float(gap(x, y, s)[0]) for s in streets)

    placed = []
    for lane, small in [(lane, small) for small in (False, True) for lane in streets]:
        for k in range(1, len(lane) - 1):
            d = lane[k + 1] - lane[k - 1]
            a = math.atan2(d[1], d[0])
            for sign in (-1, 1):
                l = c.rng.uniform(7.5, 11) if small else c.rng.uniform(11, 19)
                w = l * c.rng.uniform(0.48, 0.6)
                off = w / 2 + 3.4 + c.rng.uniform(0, 11 if small else 2) + 4 * (lane is streets[0] and sign > 0)
                x, y = lane[k][0] - sign * off * math.sin(a), lane[k][1] + sign * off * math.cos(a)
                r = float(spread(x, y))
                if math.hypot(x, y) < 52 or not 62 < r < 197 or free(x, y) < w / 2 + 2.2 or gap(x, y, stream)[0] < w / 2 + 1.8:
                    continue
                if any(math.hypot(x - u, y - v) < (l + m) * 0.49 for u, v, m in placed) or c.rng.random() < 0.05:
                    continue
                ends = [c.at(*p) for p in c.corners(x, y, a, l, w)]
                if max(ends) - min(ends) > 6.5:
                    continue
                placed.append((x, y, l))
                homestead(c, x, y, a + c.rng.uniform(-0.12, 0.12), l, w, sign if min(free(*polar(sign * (w / 2 + 4), a + math.pi / 2, *polar(u, a, x, y))) for u in (-l / 2, 0, l / 4)) > 3.5 else 0)
    for k in range(90):
        x, y = place(c.rng.uniform(75, 190), c.rng.uniform(0, TAU))
        if free(x, y) > 5 and all(math.hypot(x - u, y - v) > m * 0.75 for u, v, m in placed):
            c.tree(x, y, c.rng.uniform(2.4, 4.4), color=((0.085, 0.13, 0.035), (0.12, 0.15, 0.045))[k % 2], detail=1)
            placed.append((x, y, 6))

    # Simbelmyne whitens the mounds of the kings.
    for k, (x, y) in enumerate(mounds):
        z = c.at(x, y)
        c.lathe(x, y, [(7.6, z - 0.6), (6.9, z + 1.2), (5.2, z + 2.9), (2.7, z + 4.0), (0, z + 4.4)], (0.17, 0.21, 0.07), GRASS, 18)
        for _ in range(46):
            q, a = 7.0 * math.sqrt(c.rng.random()), c.rng.uniform(0, TAU)
            if math.cos(a - 2.2) < -0.35:
                continue
            u, v = polar(q, a, x, y)
            h = z + 4.45 * (1 - (q / 7.7) ** 2.1)
            c.blob(u, v, h, 0.42, (0.80, 0.82, 0.76), LEAVES, 0.5, rings=2, sides=5, base=0)
        c.window(*polar(6.9, -2.2 + math.pi, x, y), z, -2.2 + math.pi, 1.5, 1.7, color=(0.30, 0.28, 0.25))

    # The long grass of Rohan stands high beside the road.
    clear = lambda x, y: (gap(x, y, way)[0] > 9) & (spread(x, y) > 222)
    for (x, y), reach, count in ((place(330, -1.12), 95, 6500), (place(262, -1.1), 80, 3000), (place(420, -1.16), 90, 3500)):
        c.sward(x, y, reach, count, clear, (0.35, 0.85), (0.17, 0.19, 0.06))

    meduseld(c)
    golden_hall(c)
    audience(c)
    people(c, way, lanes)
    paddocks(c, way, mounds)
    # Herds graze on the plain, and willows stand along the Snowbourn.
    for _ in range(150):
        x, y = c.rng.uniform(-420, 520), c.rng.uniform(-620, 420)
        r = math.hypot(x, y)
        d = float(gap(x, y, SNOWBOURN)[0])
        if float(spread(x, y)) < 262 or min(math.hypot(x - u, y - v) for u, v in mounds) < 14 or free(x, y) < 12 or c.at(x, y) > 30:
            continue
        if 14 < d < 34:
            c.tree(x, y, c.rng.uniform(3, 5), color=(0.10, 0.14, 0.05), detail=1)
        elif d > 34 and c.rng.random() < 0.5:
            horse(c, x, y, c.rng.uniform(0, TAU))
    c.spread(500, (-900, 200, -900, 200), lambda x, y: math.hypot(x, y) > 330 and float(spread(x, y)) > 330 and 12 < c.at(x, y) < 210 and noise(x, y, 100) > -0.05, (3, 5.5), 0.85)
    c.reach = 16
    return c


SNOWBOURN = [(-1000, 420), (-640, 380), (-420, 330), (-250, 300), (-60, 318), (130, 296), (290, 210), (370, 60), (390, -120), (520, -300), (760, -420), (1100, -460)]
SNOWBOURN_CURVE = spline(SNOWBOURN, 14)
SNOWBOURN = SNOWBOURN_CURVE[::2]


# Height of the stone under the pales.
STONE_WALL = 4.6


def stockade(c):
    line = spline([place(r, a) for a, r in WALL], 4, closed=True)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    keep = lambda x, y: away(math.atan2(y, x), GATE) * math.hypot(x, y) > 9
    # A low wall of earth and stone carries split logs with sharpened tops.
    a = np.array([math.atan2(y, x) for x, y in line])
    order = np.argsort((a - GATE) % TAU)
    ring = np.array([p for p in line[order] if keep(*p)])
    z = c.height(ring[:, 0], ring[:, 1])
    c.wall(ring, z - 2.5, z + STONE_WALL, 5.6, (0.34, 0.31, 0.26), ASHLAR, batter=0.12, merlons=0)
    total = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))])
    for s in np.arange(0, total[-1], 0.85):
        x, y = np.interp(s, total, ring[:, 0]), np.interp(s, total, ring[:, 1])
        r = math.hypot(x, y)
        x, y = x * (1 + 2.0 / r), y * (1 + 2.0 / r)
        h = c.at(x, y) + STONE_WALL
        top = h + 3.4 + c.rng.uniform(-0.2, 0.25)
        c.lathe(x, y, [(0.42, h - 2), (0.40, top - 0.8), (0, top)], np.asarray(OAK) * c.rng.uniform(1.0, 1.7), TIMBER, 5)
    for s in np.arange(70, total[-1] - 60, 118):
        # Watch-platforms on stone feet stand along the wall.
        x, y = np.interp(s, total, ring[:, 0]), np.interp(s, total, ring[:, 1])
        q = polar(-3.6, math.atan2(y, x), x, y)
        turn, h = math.atan2(y, x), c.at(*q)
        c.box(*q, turn, 7, 7, h - 5, h + 7, (0.38, 0.35, 0.29), ASHLAR, taper=0.94)
        c.box(*q, turn, 6.4, 6.4, h + 7, h + 9.4, OAK, TIMBER)
        c.house(*q, turn, 7.6, 7.2, h + 9.4, 2.2, 4.2, STRAW, OAK, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0.2, gable=OAK)
        c.window(*polar(3.2, turn, *q), h + 9.3, turn, 3.0, 1.4, False, color=(0.02, 0.018, 0.015), frame=0.2)
    # Thorns grow thick on the outer lip of the dike.
    for s in np.arange(0, total[-1], 3.4):
        x, y = np.interp(s, total, ring[:, 0]), np.interp(s, total, ring[:, 1])
        a = math.atan2(y, x)
        if away(a, GATE) * math.hypot(x, y) < 24:
            continue
        for k in range(2):
            q = polar(math.hypot(x, y) * 1.02 + 24 + 3.4 * k + c.rng.uniform(-1.4, 1.4), a + c.rng.uniform(-0.006, 0.006))
            if min(gap(*q, SNOWBOURN)[0], 99) > 14:
                c.blob(*q, c.at(*q) + 0.5, c.rng.uniform(1.6, 2.7), c.tint((0.075, 0.095, 0.04), 0.25), LEAVES, 0.75, 0.35, 2, 6)
    # Gate towers of timber on stone feet, with a roofed walk over the doors.
    g = place(213, GATE)
    z = c.at(*g)
    t = GATE + math.pi / 2
    for side in (-1, 1):
        x, y = polar(side * 8, t, *g)
        c.box(x, y, GATE, 9, 7.6, z - 4, z + 8, (0.40, 0.37, 0.31), taper=0.93)
        c.box(x, y, GATE, 7, 6, z + 8, z + 13, OAK, TIMBER)
        c.house(x, y, GATE, 8.4, 7.4, z + 13, 0.8, 4.8, STRAW, OAK, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0.3, gable=OAK)
        c.window(*polar(3.5, GATE, x, y), z + 9.6, GATE, 1.0, 1.6, False)
    c.box(*g, GATE, 3.6, 12, z + 7, z + 9.6, OAK, TIMBER)
    c.house(*g, t, 13, 4.6, z + 9.6, 2.4, 2.6, STRAW, OAK, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0, gable=OAK)
    for side in (-1, 1):
        x, y = polar(side * 4.4, t, *polar(3.5, GATE, *g))
        c.box(x, y, GATE + side * 0.55, 4.4, 0.35, z - 0.5, z + 6.6, np.asarray(OAK) * 1.4, TIMBER)
        c.banner(*polar(side * 13, t, *polar(4, GATE, *g)), z, 13, (0.09, 0.22, 0.09), -0.5, 6)


def homestead(c, x, y, a, l, w, side):
    z = c.at(x, y)
    low = min(c.at(*p) for p in c.corners(x, y, a, l, w))
    high = max(c.at(*p) for p in c.corners(x, y, a, l, w))
    z = low * 0.6 + high * 0.4
    c.box(x, y, a, l + 0.5, w + 0.5, low - 1.5, z + 0.5, (0.33, 0.30, 0.25), ASHLAR)
    timber = np.asarray(OAK) * c.rng.uniform(1.1, 2.0)
    pick = c.rng.random()
    wall = timber if pick < 0.7 else (0.46, 0.40, 0.29)
    c.house(x, y, a, l, w, z + 0.4, 2.9, w * 0.62, np.asarray((0.29, 0.215, 0.115)) * c.rng.uniform(0.6, 1.15), wall, TIMBER if pick < 0.7 else PLASTER, THATCH, eaves=0.9, arched=False, storeys=1, chimney=0, sunk=0.6, gable=timber)
    # Crossed gable boards, the mark of the horse-lords' carpenters.
    for end in (-1, 1):
        u, v = polar(end * (l / 2 + 0.75), a, x, y)
        for lean in (-1, 1):
            h = z + 0.4 + 2.9 + w * 0.62
            p, q = (np.array([*polar(lean * d, a + math.pi / 2, u, v), h + e]) for d, e in ((-0.9, -0.5), (0.8, 1.5)))
            e = np.array([*polar(0.16, a), 0])
            c.quads([p - e, p + e, q + e, q - e], timber, TIMBER)
            c.quads([q - e, q + e, p + e, p - e], timber, TIMBER)
    # A roll of darker straw binds the ridge, held by crossed rods.
    top = z + 3.3 + w * 0.62
    ridge = [(*polar(u, a, x, y), top + 0.02) for u in (-l / 2 - 0.8, l / 2 + 0.8)]
    c.tube(ridge, 0.34, (0.20, 0.145, 0.075), THATCH, 6)
    rng = own_numbers(x, y)
    if side and rng.random() < 0.7:
        # A yard with a woven fence, a stack of wood and rows of greens.
        yard = [polar(side * v, a + math.pi / 2, *polar(u, a, x, y)) for u, v in ((-l / 2, w / 2), (-l / 2, w / 2 + 4.4), (l * 0.2, w / 2 + 4.4), (l * 0.2, w / 2))]
        ground = lambda p: -float(c.sounding(*p, 0.0))
        for p, q in zip(yard, yard[1:]):
            line = np.linspace(p, q, 4)
            low = [(*m, ground(m)) for m in line]
            for m, n in zip(low, low[1:]):
                e, d = np.array([0, 0, 1.0]), timber * 1.3
                board = [np.array(m), np.array(n), np.array(n) + e, np.array(m) + e]
                c.quads(board, d, TIMBER)
                c.quads(board[::-1], d, TIMBER)
        for k in range(3):
            for u in np.linspace(-l / 2 + 1, l * 0.2 - 1, 5):
                p = polar(side * (w / 2 + 1.4 + k), a + math.pi / 2, *polar(u, a, x, y))
                c.sprays([(*p, ground(p) + 0.25)], [(0, 0, 1)], 0.42, np.asarray((0.11, 0.17, 0.05)) * rng.uniform(0.7, 1.3), turn=[rng.uniform(0, TAU)])
    if c.rng.random() < 0.4:
        # A louver lets the smoke out.
        c.house(x, y, a, 2.4, 1.6, z + 2.7 + w * 0.62, 0.9, 0.8, (0.25, 0.185, 0.1), timber, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=1, gable=timber, eaves=0.3)
    if c.rng.random() < 0.35:
        u, v = polar(w / 2 + 1.6, a + math.pi / 2 * c.rng.choice([-1, 1]), x, y)
        for k in range(3):
            c.lathe(*polar(k * 1.1 - 1, a, u, v), [(0.42, z - 0.6), (0.5, z + 0.4), (0.42, z + 1.0), (0, z + 1.0)], OAK, TIMBER, 7)


def horse(c, x, y, a):
    z = c.at(x, y)
    coat = [(0.55, 0.52, 0.46), (0.13, 0.065, 0.03), (0.07, 0.045, 0.03), (0.24, 0.14, 0.06)][c.rng.integers(4)]
    beast(c, x, y, z, a, 1.6, "horse", own_numbers(x, y), coat)


def meduseld(c):
    a = FRONT
    z = c.at(0, 0) - 0.1
    pale = (0.46, 0.43, 0.36)
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(u, a))
    # The platform of stone on the green terrace, and the broad stair.
    c.box(*put(0, 0), a, 74, 31, z - 6, z + 2.2, pale, ASHLAR, top_color=(0.36, 0.33, 0.28), top_kind=PAVING)
    c.box(*put(39, 0), a, 7, 22, z - 6, z + 2.2, pale, ASHLAR, top_color=(0.36, 0.33, 0.28), top_kind=PAVING)
    foot = put(64, 0)
    c.stairs(*foot, a + math.pi, 11, c.at(*foot), z + 2.2, 21.5, pale)
    for side in (-1, 1):
        # Stone seats for the guards at the stair head.
        c.box(*put(41, side * 7.6), a, 1.6, 4, z + 2.2, z + 3.1, pale, ASHLAR)
        for k in range(6):
            # The kerb goes down with the steps, a block at a time.
            c.box(*put(44.2 + 3.6 * k, side * 6.4), a, 3.7, 1.3, z - 16, z + 2.9 - 1.9 * k, pale, ASHLAR)
        c.lathe(*put(43, side * 6.4), [(0.5, z + 2.8), (0.4, z + 4.6), (0.9, z + 5.2), (0.7, z + 5.2), (0, z + 5.0)], (0.10, 0.09, 0.08), METAL, 8)
    # A carved horse's head pours the spring into a basin.
    b = put(60, 10)
    h = c.at(*b)
    c.lathe(*b, [(3.2, h - 1), (3.2, h + 1), (2.7, h + 1), (2.7, h + 0.7), (0, h + 0.7)], pale, ASHLAR, 14)
    c.lathe(*b, [(2.68, h + 0.8), (0, h + 0.8)], (0.06, 0.12, 0.12), WATER, 14)
    c.box(*put(56.6, 10), a, 1.4, 1.6, h - 1, h + 3, pale, ASHLAR)
    c.box(*put(57.6, 10), a, 2.0, 0.8, h + 2.2, h + 3.2, (0.62, 0.60, 0.55), PLASTER)
    z += 2.2
    oak, bright = (0.20, 0.11, 0.05), (0.62, 0.42, 0.13)
    gold = (0.74, 0.50, 0.15)
    # The hall: a high nave over low aisles, all under gilded thatch.
    c.house(0, 0, a, 58, 23, z, 5.2, 0.01, gold, oak, TIMBER, THATCH, windows=False, door=False, chimney=0, eaves=0, gable=oak)
    c.house(0, 0, a, 60, 13, z, 11, 9.5, gold, oak, TIMBER, THATCH, windows=False, door=False, chimney=0, eaves=1.5, gable=oak)
    for side in (-1, 1):
        low = [put(u, side * 13.4) for u in (-31.5, 31.5)]
        high = [put(u, side * 6.2) for u in (-31.5, 31.5)]
        q = [(*low[0], z + 4.6), (*low[1], z + 4.6), (*high[1], z + 10.2), (*high[0], z + 10.2)]
        c.quads(q if side < 0 else q[::-1], gold, THATCH)
        q = [(*low[0], z + 4.0), (*low[1], z + 4.0), (*low[1], z + 4.6), (*low[0], z + 4.6)]
        c.quads(q if side < 0 else q[::-1], np.asarray(gold) * 0.6, THATCH)
        for end in (-1, 1):
            p = [(*put(end * 29.5, side * 11.5), z), (*put(end * 29.5, side * 6.2), z), (*put(end * 29.5, side * 6.2), z + 10), (*put(end * 29.5, side * 11.5), z + 5.6)]
            for q in (p, p[::-1]):
                c.quads(q, oak, TIMBER)
        for k in range(12):
            u = -27.5 + k * 5
            # Carved posts under the eaves, painted and gilt.
            c.lathe(*put(u, side * 13.0), [(0.5, z - 0.2), (0.34, z + 0.8), (0.32, z + 3.6), (0.62, z + 4.5)], np.asarray(oak) * 1.5, TIMBER, 7)
            c.lathe(*put(u, side * 13.0), [(0.4, z + 2.0), (0.4, z + 2.4)], bright, METAL, 7)
            c.window(*put(u + 2.5, side * 11.5), z + 1.9, a + side * math.pi / 2, 0.9, 1.7, False)
            c.window(*put(u + 2.5, side * 6.5), z + 8.6 + 0.6, a + side * math.pi / 2, 0.9, 1.1, False)
    # Gilded crests along the ridge, and gold on the edges of both roofs.
    c.tube([(*put(u, 0), z + 20.6) for u in (-31.6, 31.6)], 0.42, bright, METAL, 6)
    for k in range(25):
        u = -30 + 2.5 * k
        if abs(u + 3) > 4:
            c.lathe(*put(u, 0), [(0.13, z + 20.8), (0.30, z + 21.4), (0, z + 22.3)], bright, METAL, 5)
    for side in (-1, 1):
        for end in (-1, 1):
            c.tube([(*put(end * 31.6, side * 7.9), z + 9.9), (*put(end * 31.6, side * 0.2), z + 20.9)], 0.30, bright, METAL, 5)
            c.tube([(*put(end * 31.7, side * 13.5), z + 4.4), (*put(end * 31.7, side * 6.4), z + 10.0)], 0.26, bright, METAL, 5)
        c.tube([(*put(u, side * 13.5), z + 4.5) for u in (-31.7, 31.7)], 0.20, bright, METAL, 5)
        for k in range(11):
            # Painted shields hang between the windows.
            m = np.array([*put(-25 + 5 * k, side * 11.72), z + 3.2])
            out = np.array([*polar(side, a + math.pi / 2), 0])
            along = np.array([*polar(1, a), 0])
            turn = np.linspace(0, TAU, 13)[:, None]
            rim = lambda q, o: m + out * o + q * (np.cos(turn) * along + np.sin(turn) * np.array([0, 0, 1]))
            tone = ((0.07, 0.20, 0.09), (0.36, 0.09, 0.05), (0.13, 0.17, 0.32), (0.55, 0.50, 0.40))[k % 4]
            for r0, r1, o0, o1, paint in ((0.95, 0.82, 0.0, 0.12, bright), (0.82, 0.24, 0.12, 0.22, tone), (0.24, 0.01, 0.22, 0.40, bright)):
                g = np.stack([rim(r0, o0), rim(r1, o1)])
                c.surface(g if side < 0 else g[:, ::-1], paint, METAL if paint is bright else PLASTER, True)
    # Two serpents of gilt wood cross in knots over the great doors.
    for d in (-1, 1):
        t = np.linspace(0, 1, 26)
        knot = [(*put(31.05, d * (5.6 * (1 - s) ** 0.8) * math.cos(3.5 * math.pi * s)), z + 11.4 + 7.2 * s) for s in t]
        c.tube(knot, 0.20, bright, METAL, 5, 0.09)
    # Front and back gables: great doors, crossed beams with horses' heads, carved boards.
    for end in (-1, 1):
        c.window(*put(end * 30, 0), z, a if end > 0 else a + math.pi, 3.6, 5.2, True, color=(0.16, 0.08, 0.035), frame=0.4)
        for u, v in ((33.5, 7.5), (33.5, 2.8)) if end > 0 else ():
            for side in (-1, 1):
                x, y = put(u, side * v)
                c.lathe(x, y, [(0.75, z - 0.1), (0.5, z + 1), (0.46, z + 7.5), (0.9, z + 8.6)], np.asarray(oak) * 1.6, TIMBER, 8)
                for h in (2.2, 6.6):
                    c.lathe(x, y, [(0.56, z + h), (0.56, z + h + 0.5)], bright, METAL, 8)
        top = z + 20.5
        for lean in (-1, 1):
            def beam(p, q, w, tone, kind):
                p, q = (np.array([*put(end * 31.7, v), h]) for v, h in (p, q))
                d = (q - p) / np.linalg.norm(q - p)
                out = np.array([*polar(1, a), 0])
                s = np.cross(d, out) * w / 2
                for face in (1, -1):
                    r = [p - s + out * 0.2 * face, p + s + out * 0.2 * face, q + s + out * 0.2 * face, q - s + out * 0.2 * face]
                    c.quads(r[::-1] if face > 0 else r, tone, kind)
            beam((lean * 8.2, z + 9.6), (-lean * 1.7, top + 2.6), 0.9, np.asarray(oak) * 1.7, TIMBER)
            beam((-lean * 1.5, top + 2.3), (-lean * 3.2, top + 3.3), 1.1, bright, METAL)
            beam((-lean * 1.8, top + 2.9), (-lean * 1.6, top + 4.2), 0.5, bright, METAL)
    # The porch roof and the louver over the hearth.
    c.house(*put(32.4, 0), a + math.pi / 2, 17, 5.5, z + 8.6, 0.5, 2.6, gold, oak, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0.2, eaves=0.8, gable=oak)
    c.house(*put(-3, 0), a, 7, 4, z + 19, 2.6, 2.6, gold, oak, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=1.5, eaves=0.8, gable=oak)
    for side in (-1, 1):
        c.banner(*put(38, side * 9), z, 15, (0.09, 0.22, 0.09), -0.5, 8)
        c.house(*put(-6, side * 24), a, 26, 9, z - 3.2, 3.6, 5, STRAW, oak, TIMBER, THATCH, storeys=1, chimney=0, gable=oak)


GREEN = (0.07, 0.17, 0.07)


def spearman(c, x, y, z, a):
    """A guard of the Mark with helm, spear and round shield."""
    person(c, x, y, z, a, 1.9, GREEN, FAIR)
    c.lathe(x, y, [(0.16, z + 1.68), (0.17, z + 1.80), (0.10, z + 1.98), (0, z + 2.08)], (0.52, 0.42, 0.20), METAL, 8)
    q = polar(0.42, a - 1.1, x, y)
    c.tube([(*q, z), (*q, z + 2.7)], 0.03, OAK, TIMBER, 4, 0.02)
    p = polar(0.36, a + 0.8, x, y)
    m, out, along = np.array([*p, z + 1.05]), np.array([*polar(1, a), 0]), np.array([*polar(1, a + math.pi / 2), 0])
    t = np.linspace(0, TAU, 13)[:, None]
    disc = lambda r, o: m + out * o + r * (np.cos(t) * along + np.sin(t) * np.array([0, 0, 1]))
    c.surface(np.stack([disc(0.42, 0), disc(0.36, 0.06), disc(0.01, 0.16)]), (0.10, 0.24, 0.11), METAL, True)


def people(c, way, lanes):
    """The folk of the Mark in their town, guards at the gate and the stair, and an eored that rides out."""
    rng = np.random.default_rng(321)
    robes = ((0.38, 0.30, 0.17), (0.13, 0.25, 0.12), (0.30, 0.17, 0.09), (0.46, 0.42, 0.32), (0.36, 0.12, 0.07), (0.17, 0.21, 0.27))
    town = np.array([p for p in way if float(spread(*p)) < 205])
    spots = strewn(c, rng, town, 95, 2.4, 0.4)
    for lane in lanes:
        spots += strewn(c, rng, lane, 20, 1.4)
    thinned(c, rng, spots, robes, 1.82)
    put = lambda u, v: polar(v, FRONT + math.pi / 2, *polar(u, FRONT))
    z = c.at(0, 0) + 2.1
    for side in (-1, 1):
        for u, v in ((39.6, 7.6), (38, 3.4), (41, 9.8)):
            spearman(c, *put(u, side * v), z, FRONT)
        q = polar(side * 4.6, GATE + math.pi / 2, *place(219, GATE))
        spearman(c, *q, c.at(*q) + 0.2, GATE)
    out = way if float(spread(*way[0])) < float(spread(*way[-1])) else way[::-1]
    out = np.array([p for p in out if 238 < float(spread(*p)) < 420])
    length = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(out, axis=0).T))])
    along = lambda s: np.array([np.interp(s, length, out[:, 0]), np.interp(s, length, out[:, 1])])
    for k in range(36):
        # Two by two, with tall ash spears.
        s = 92 - 3.6 * (k // 2)
        x, y = along(s)
        u, v = along(s + 3) - (x, y)
        a = math.atan2(v, u)
        q = polar(1.5 * (1 if k % 2 else -1), a + math.pi / 2, x, y)
        h = c.at(*q) + 0.35
        horseman(c, *q, h, a, 1.65, rng, c.tint(((0.52, 0.50, 0.45), (0.16, 0.09, 0.05), (0.28, 0.17, 0.08))[k % 3], 0.15), GREEN, FAIR, 1.95)
        p = polar(0.36, a - 1.2, *q)
        c.tube([(*p, h + 1.3), (*polar(-0.3, a, *p), h + 4.6)], 0.032, OAK, TIMBER, 4, 0.015)
        c.lathe(*q, [(0.16, h + 2.72), (0.17, h + 2.85), (0.09, h + 3.02), (0, h + 3.12)], (0.52, 0.42, 0.20), METAL, 7)
        if k in (0, 14, 28):
            c.banner(*polar(-0.3, a, *p), h + 1.2, 4.2, (0.09, 0.24, 0.09), a + math.pi, 2.2)


def audience(c):
    """Theoden in his chair with Grima at his feet and Eowyn behind him; the four travellers stand before the dais."""
    x, y = 3000.0, 0.0
    rng = np.random.default_rng(323)
    person(c, x + 24.75, y, 1.42, math.pi, 1.75, (0.24, 0.08, 0.05), (0.72, 0.71, 0.67))
    c.lathe(x + 24.55, y, [(0.02, 2.05), (0.17, 2.55), (0.12, 2.90), (0, 2.92)], (0.72, 0.71, 0.67), PLASTER, 7)
    c.lathe(x + 24.75, y, [(0.15, 3.06), (0.17, 3.12), (0.15, 3.15)], (0.80, 0.58, 0.18), METAL, 9)
    person(c, x + 22.9, y - 1.7, 0.45, math.pi - 0.3, 1.62, (0.035, 0.033, 0.036), DARK_)
    person(c, x + 25.7, y + 1.75, 1.05, math.pi, 1.76, (0.74, 0.73, 0.68), (0.66, 0.49, 0.18))
    wizard(c, x + 15.6, y + 0.4, 0.06, 0.0, light=False)
    fellowship(c, [(x + 13.8, y + 2.1, 0), None, (x + 13.6, y - 1.0, 0), (x + 13.2, y + 0.6, 0)], rng, 0.06)
    for s in (-1, 1):
        for u in (19.0, 16.4, -20, -26):
            spearman(c, x + u, y + s * 6.9, 0.05, math.pi if u > 0 else -s * math.pi / 2)
    robes = ((0.38, 0.30, 0.17), (0.13, 0.25, 0.12), (0.30, 0.17, 0.09), (0.36, 0.12, 0.07))
    thinned(c, rng, [(x + u + e, y + s * (9 + v), -math.copysign(math.pi / 2, v) * 1.0, -0.42) for u in (-19, -8, 3) for s in (-1, 1) for v in (-1.2, 1.2) for e in rng.choice(np.arange(-3, 3.1, 1.2), 3, replace=False)], robes, 1.85)


DARK_ = (0.05, 0.045, 0.04)


def paddocks(c, way, mounds):
    """Fenced meadows, stables and hayricks of the horse-lords by the Snowbourn."""
    rng = c.rng
    for x, y, a, l, w in ((235, -60, 0.9, 74, 46), (262, 40, 1.2, 66, 44), (150, 236, 2.4, 80, 44), (-190, 226, 0.2, 76, 42), (330, -235, 0.6, 72, 50), (40, 246, 0.1, 60, 40)):
        if gap(x, y, SNOWBOURN)[0] < w / 2 + 18 or float(spread(x, y)) < 236 + w / 2:
            x, y = polar(26, math.atan2(y, x), x, y) if gap(x, y, SNOWBOURN)[0] > 80 else (x, y)
        wood = np.asarray(OAK) * 2.0
        p = c.corners(x, y, a, l, w)
        for u, v in zip(p, np.roll(p, -1, 0)):
            n = max(2, round(math.dist(u, v) / 3.4))
            line = u + (v - u) * np.linspace(0, 1, n + 1)[:, None]
            for q, e in zip(line, line[1:]):
                h, k = c.at(*q), c.at(*e)
                c.box(*q, 0, 0.24, 0.24, h - 0.5, h + 1.5, wood, TIMBER)
                for up in (0.65, 1.25):
                    c.tube([(*q, h + up), (*e, k + up)], 0.08, wood, TIMBER, 4)
        for _ in range(9):
            horse(c, *polar(rng.uniform(-w / 2 + 4, w / 2 - 4), a + math.pi / 2, *polar(rng.uniform(-l / 2 + 4, l / 2 - 4), a, x, y)), rng.uniform(0, TAU))
        u, v = polar(l / 2 + 9, a, x, y)
        c.house(u, v, a + math.pi / 2, 30, 9.5, c.at(u, v), 3.8, 5.6, STRAW, np.asarray(OAK) * 1.5, TIMBER, THATCH, storeys=1, windows=False, arched=False, chimney=0, eaves=0.9)
        for k in range(3):
            q = polar(16 + 6 * k, a + math.pi / 2, u, v)
            h = c.at(*q)
            c.lathe(*q, [(2, h - 0.4), (2.5, h + 2), (1.4, h + 4), (0, h + 5)], (0.44, 0.35, 0.14), THATCH, 10)


def golden_hall(c):
    """Meduseld from within, without its roof."""
    x, y = 3000.0, 0.0
    long, wide, high = 58, 25, 10.5
    oak, bright, gold = (0.17, 0.095, 0.045), (0.55, 0.37, 0.11), (0.62, 0.43, 0.13)
    c.room(x, y, long, wide, 0, high, oak, (0.27, 0.245, 0.20), TIMBER)
    # A floor of many hues: rings and branching runes under the feet.
    tones = ((0.34, 0.20, 0.13), (0.19, 0.25, 0.20), (0.36, 0.31, 0.21), (0.20, 0.21, 0.26))
    for k, u in enumerate(np.arange(-24, 20, 4)):
        for j, v in enumerate((-9.2, -6.6, 6.6, 9.2)):
            c.box(x + u, y + v, 0, 3.3, 2.1, -0.2, 0.04, tones[(k + j) % 4], PAVING)
            c.box(x + u, y + v, math.pi / 4, 1.0, 1.0, -0.2, 0.055, gold, PLASTER)
        for s in (-1, 1):
            c.box(x + u, y + s * 3.7, 0, 3.7, 0.5, -0.2, 0.05, tones[k % 4], PAVING)
            for lean in (-0.7, 0.7):
                c.box(x + u + 1.9, y + s * 3.7, lean, 1.3, 0.14, -0.2, 0.065, gold, PLASTER)
    posts = np.linspace(-24, 16, 7)
    for u in posts:
        for v in (-5.2, 5.2):
            # Carved pillars, gleaming dully with gold and half-seen colours.
            px, py = x + u, y + v
            a = np.linspace(0, TAU, 17)
            hs = np.linspace(0.9, 8.6, 24)
            r = 0.62 * (1 + 0.10 * np.cos(4 * a[None] + hs[:, None] * 1.5)) * (1 + 0.16 * np.exp(-((hs[:, None] - 1.2) ** 2)))
            tone = np.where((np.arange(17) % 4 == 0)[None, :, None], np.asarray(gold), np.asarray(oak) * 1.6)
            c.surface(np.stack(np.broadcast_arrays(px + r * np.cos(a), py + r * np.sin(a), hs[:, None]), 2), np.broadcast_to(tone, (24, 17, 3)), TIMBER, True)
            c.lathe(px, py, [(1.15, 0), (1.15, 0.5), (0.8, 0.95)], (0.36, 0.33, 0.27), ASHLAR, 12)
            for h, tone in ((2.0, bright), (4.6, (0.30, 0.08, 0.05)), (4.95, bright), (7.4, (0.08, 0.20, 0.09)), (7.75, bright)):
                c.lathe(px, py, [(0.66, h), (0.76, h + 0.06), (0.76, h + 0.26), (0.66, h + 0.32)], tone, METAL, 14)
            c.lathe(px, py, [(0.62, 8.5), (1.15, 9.5), (1.15, 9.9)], np.asarray(oak) * 1.7, TIMBER, 8)
        # Tie beams and curved braces; the roof itself is left out.
        c.box(x + u, y, 0, 0.6, wide, 9.9, 10.5, np.asarray(oak) * 1.4, TIMBER)
        for s in (-1, 1):
            c.tube([(x + u, y + s * 5.2, 7.9), (x + u, y + s * 3.9, 9.2), (x + u, y + s * 2.3, 9.9)], 0.2, np.asarray(oak) * 1.6, TIMBER, 5)
            c.tube([(x + u, y + s * 5.2, 7.9), (x + u, y + s * 7, 9.2), (x + u, y + s * 9, 9.9)], 0.2, np.asarray(oak) * 1.6, TIMBER, 5)
    for v in (-5.2, 5.2):
        c.box(x - 4, y + v, 0, 42, 0.6, 9.4, 9.95, np.asarray(oak) * 1.5, TIMBER)
    # The long hearth, with clear fire.
    c.box(x - 4, y, 0, 15, 3.4, -0.2, 0.5, (0.33, 0.30, 0.25), ASHLAR)
    c.box(x - 4, y, 0, 14, 2.4, 0.3, 0.56, (0.05, 0.04, 0.035), ROCK)
    for k in range(17):
        u, v = c.rng.uniform(-6.4, 6.4), c.rng.uniform(-0.8, 0.8)
        c.tube([(x - 4 + u - 0.9, y + v, 0.75), (x - 4 + u + 0.9, y + v + c.rng.uniform(-0.5, 0.5), 0.8)], 0.17, (0.10, 0.06, 0.035), TIMBER, 5)
        c.flame(x - 4 + u, y + v * 0.7, 0.55, c.rng.uniform(1.1, 2.1))
    # Woven cloths on the walls; on the greatest, Eorl rides out of the North.
    cloths = ((0.07, 0.19, 0.09), (0.32, 0.10, 0.06), (0.12, 0.15, 0.27), (0.34, 0.25, 0.08))
    for k, u in enumerate((-23.5, -17, -10.3, -3.7, 3, 9.7, 16)):
        for s in (-1, 1):
            great = k == 3 and s > 0
            w = 5.8 if great else 3.4
            face = y + s * (wide / 2 - 0.12)
            tone = (0.09, 0.22, 0.10) if great else cloths[(k + (s > 0)) % 4]
            us = np.linspace(-w / 2, w / 2, 13)
            fold = 0.09 * np.sin(us * 5)
            sheet = np.stack([np.column_stack([x + u + us, face - s * (0.12 + fold), np.full(13, h)]) for h in (2.2, 8.2)])
            c.surface(sheet if s < 0 else sheet[:, ::-1], tone, PLASTER)
            for h in (2.4, 7.7):
                c.box(x + u, face - s * 0.24, 0, w, 0.05, h, h + 0.3, gold, PLASTER)
            c.box(x + u, face - s * 0.25, 0, w + 0.6, 0.16, 8.2, 8.4, bright, METAL)
            if great:
                rider(c, x + u, face - s * 0.3, 4.6, (0.70, 0.68, 0.60), gold)
            else:
                c.box(x + u, face - s * 0.24, 0, 0.5, 0.05, 3.4, 7, gold, PLASTER)
                c.box(x + u, face - s * 0.24, 0, 1.9, 0.05, 5.6, 6.0, gold, PLASTER)
    # Benches and boards along the aisles.
    for u in (-19, -8, 3):
        for s in (-1, 1):
            c.box(x + u, y + s * 9, 0, 8, 1.2, 0.85, 1.0, np.asarray(OAK) * 2, TIMBER)
            for e in (-3.2, 3.2):
                c.box(x + u + e, y + s * 9, 0, 0.3, 1.0, 0, 0.85, np.asarray(OAK) * 1.6, TIMBER)
            for v in (-1.2, 1.2):
                c.box(x + u, y + s * 9 + v, 0, 7.6, 0.4, 0.4, 0.52, np.asarray(OAK) * 1.8, TIMBER)
                c.boxes(x + u + np.array([-3, 3]), np.full(2, y + s * 9 + v), 0, 0.3, 0.36, 0, 0.42, np.asarray(OAK) * 1.6, TIMBER)
            for e in np.arange(-3, 3.1, 1.2):
                c.lathe(x + u + e, y + s * 9 + 0.3, [(0.07, 1.0), (0.05, 1.15), (0.12, 1.2), (0.12, 1.36), (0, 1.3)], bright, METAL, 7)
    # The dais of three steps and the gilded chair.
    for k in range(3):
        c.box(x + 24 + 0.45 * k, y, 0, 10 - 0.9 * k, 13 - 1.6 * k, 0, 0.35 * (k + 1), (0.36, 0.33, 0.27), ASHLAR, top_kind=PAVING)
    sx = x + 25
    c.box(sx, y, 0, 1.5, 1.8, 1.05, 1.95, gold, METAL)
    c.box(sx + 0.75, y, 0, 0.25, 1.9, 1.05, 4.6, gold, METAL)
    c.prism([(sx + 0.62, y - 0.95), (sx + 0.88, y - 0.95), (sx + 0.88, y + 0.95), (sx + 0.62, y + 0.95)], 4.6, 5.5, gold, METAL, taper=0.2)
    for s in (-1, 1):
        c.box(sx, y + s * 0.85, 0, 1.5, 0.2, 1.95, 2.5, gold, METAL)
        c.box(sx - 0.7, y + s * 0.85, 0, 0.5, 0.24, 2.5, 2.95, gold, METAL)
        c.lathe(x + 22, y + s * 4.6, [(0.4, 0.7), (0.12, 0.9), (0.1, 2.7), (0.42, 3.0), (0, 2.95)], bright, METAL, 8)
        c.blob(x + 22, y + s * 4.6, 3.2, 0.34, (0.95, 0.45, 0.1), GLOW, 1.4, 0.3, 3, 6, base=-0.4)
        c.banner(x + 28, y + s * 4, 0, 8.6, (0.09, 0.22, 0.09), math.pi, 3)
    # Three windows in the eastern gable, high behind the dais, and the great doors.
    for v in (-4, 0, 4):
        c.window(x + long / 2 - 0.1, y + v, 5.4 + (v == 0), math.pi, 1.5, 3.4, color=(0.45, 0.47, 0.44), frame=0.25, out=0.15, glow=True)
    c.window(x - long / 2 + 0.1, y, 0, 0, 4.2, 6.4, color=(0.14, 0.07, 0.03), frame=0.5, out=0.2)
    for s in (-1, 1):
        for h in (1.2, 3.8):
            c.box(x - long / 2 + 0.42, y + s * 1.0, 0, 0.1, 1.7, h, h + 0.3, bright, METAL)


def rider(c, x, y, z, coat, gold):
    """A young man on a white horse, blowing a great horn, woven flat into the cloth."""
    flat = lambda points, tone: c.tube([(x + u, y, z + h) for u, h in points[0]], points[1], tone, PLASTER, 6, points[2])
    flat(([(-1.2, 0.5), (-0.3, 0.6), (0.7, 0.75)], 0.42, 0.40), coat)
    flat(([(0.7, 0.8), (1.2, 1.5), (1.45, 1.95)], 0.36, 0.17), coat)
    flat(([(1.4, 1.95), (2.0, 1.6)], 0.2, 0.12), coat)
    for u, v in ((-1.2, -1.75), (-0.85, -0.6), (0.65, 1.3), (0.85, 1.75)):
        flat(([(u, 0.4), ((u + v) / 2 + 0.1, -0.5), (v, -1.3)], 0.17, 0.08), coat)
    flat(([(-1.5, 0.75), (-2.1, 0.6), (-2.5, -0.2)], 0.2, 0.05), coat)
    flat(([(1.05, 1.75), (0.6, 1.5), (0.3, 1.1)], 0.16, 0.05), coat)
    flat(([(-0.2, 1.0), (-0.1, 1.9)], 0.27, 0.22), (0.25, 0.09, 0.05))
    flat(([(-0.1, 1.95), (-0.08, 2.3)], 0.19, 0.17), gold)
    flat(([(0.05, 2.2), (0.55, 2.3), (0.95, 2.6)], 0.06, 0.2), gold)
