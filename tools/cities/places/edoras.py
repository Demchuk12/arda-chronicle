"""Edoras: the hill of the Rohirrim, its dike, palisade and golden hall.

The Two Towers, book III, chapter 6. A green hill with a dike, a wall and a thorny fence,
a paved way with a stream in a stone channel, a high platform on a green terrace, and
Meduseld thatched with gold. Sixteen mounds with white flowers stand before the gates.
"""

import math

import numpy as np

from kit import *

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
        ditch = -4.5 * np.exp(-(((r - 229) / 6) ** 2)) * smooth(9, 14, np.abs(-x * math.sin(GATE) + y * math.cos(GATE)) + 60 * (x * f[0] + y * f[1] < 0))
        far = np.maximum(0, -(x * 0.85 + y * 0.53) - 420 - 80 * noise(x, y, 260))
        mountains = far * (0.45 + 0.75 * noise.broken(x, y, 330, 5)) + 40 * smooth(0, 120, far) * noise.broken(x, y, 120, 3)
        plain = 1.6 * noise.soft(x, y, 170)
        river, _ = gap(x, y, SNOWBOURN)
        return carve(plain * smooth(180, 300, r) + hill + crags + terrace + ditch + mountains, river, -4.0, 11, 16)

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
    for lane in streets:
        for k in range(1, len(lane) - 1):
            d = lane[k + 1] - lane[k - 1]
            a = math.atan2(d[1], d[0])
            for sign in (-1, 1):
                l = c.rng.uniform(11, 19)
                w = l * c.rng.uniform(0.48, 0.6)
                off = w / 2 + 3.4 + c.rng.uniform(0, 2) + 4 * (lane is streets[0] and sign > 0)
                x, y = lane[k][0] - sign * off * math.sin(a), lane[k][1] + sign * off * math.cos(a)
                r = float(spread(x, y))
                if math.hypot(x, y) < 52 or not 62 < r < 194 or free(x, y) < w / 2 + 2.2 or gap(x, y, stream)[0] < w / 2 + 1.8:
                    continue
                if any(math.hypot(x - u, y - v) < (l + m) * 0.52 for u, v, m in placed) or c.rng.random() < 0.12:
                    continue
                ends = [c.at(*p) for p in c.corners(x, y, a, l, w)]
                if max(ends) - min(ends) > 6.5:
                    continue
                placed.append((x, y, l))
                homestead(c, x, y, a + c.rng.uniform(-0.12, 0.12), l, w)
    for k in range(26):
        x, y = place(c.rng.uniform(75, 190), c.rng.uniform(0, TAU))
        if free(x, y) > 5 and all(math.hypot(x - u, y - v) > m * 0.75 for u, v, m in placed):
            c.tree(x, y, c.rng.uniform(2.2, 3.6), detail=1)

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

    meduseld(c)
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


def stockade(c):
    line = spline([place(r, a) for a, r in WALL], 4, closed=True)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    keep = lambda x, y: away(math.atan2(y, x), GATE) * math.hypot(x, y) > 9
    # A low wall of earth and stone carries split logs with sharpened tops.
    a = np.array([math.atan2(y, x) for x, y in line])
    order = np.argsort((a - GATE) % TAU)
    ring = np.array([p for p in line[order] if keep(*p)])
    z = c.height(ring[:, 0], ring[:, 1])
    c.wall(ring, z - 2.5, z + 1.4, 4.2, (0.34, 0.31, 0.26), ASHLAR, batter=0.12, merlons=0)
    total = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))])
    for s in np.arange(0, total[-1], 0.85):
        x, y = np.interp(s, total, ring[:, 0]), np.interp(s, total, ring[:, 1])
        r = math.hypot(x, y)
        x, y = x * (1 + 1.6 / r), y * (1 + 1.6 / r)
        h = c.at(x, y) + 1.4
        top = h + 4.6 + c.rng.uniform(-0.2, 0.25)
        c.lathe(x, y, [(0.42, h - 2), (0.40, top - 0.8), (0, top)], np.asarray(OAK) * c.rng.uniform(1.0, 1.7), TIMBER, 5)
    # Gate towers of timber on stone feet, with a roofed walk over the doors.
    g = place(213, GATE)
    z = c.at(*g)
    t = GATE + math.pi / 2
    for side in (-1, 1):
        x, y = polar(side * 8, t, *g)
        c.box(x, y, GATE, 8, 7, z - 4, z + 5, (0.40, 0.37, 0.31), taper=0.92)
        c.box(x, y, GATE, 7, 6, z + 5, z + 12, OAK, TIMBER)
        c.house(x, y, GATE, 8.4, 7.4, z + 12, 0.8, 4.6, STRAW, OAK, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0.3, gable=OAK)
        c.window(*polar(3.5, GATE, x, y), z + 8, GATE, 1.0, 1.6, False)
    c.box(*g, GATE, 3.6, 12, z + 7, z + 9.6, OAK, TIMBER)
    c.house(*g, t, 13, 4.6, z + 9.6, 2.4, 2.6, STRAW, OAK, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0, gable=OAK)
    for side in (-1, 1):
        x, y = polar(side * 4.4, t, *polar(3.5, GATE, *g))
        c.box(x, y, GATE + side * 0.55, 4.4, 0.35, z - 0.5, z + 6.6, np.asarray(OAK) * 1.4, TIMBER)
        c.banner(*polar(side * 13, t, *polar(4, GATE, *g)), z, 13, (0.09, 0.22, 0.09), -0.5, 6)


def homestead(c, x, y, a, l, w):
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
    c.box(x, y, a, 1.7, 0.6, z + 0.85, z + 1.6, coat, PLASTER)
    c.box(*polar(1.05, a, x, y), a, 0.45, 0.35, z + 1.2, z + 2.2, coat, PLASTER)
    c.box(*polar(1.4, a, x, y), a, 0.7, 0.3, z + 1.85, z + 2.2, coat, PLASTER)
    for u in (-0.7, 0.7):
        for v in (-0.2, 0.2):
            c.box(*polar(v, a + math.pi / 2, *polar(u, a, x, y)), a, 0.16, 0.16, z - 0.1, z + 0.9, coat, PLASTER)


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
        c.box(*put(52, side * 6.4), a, 22, 1.2, z - 14, z + 0.6, pale, ASHLAR)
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
