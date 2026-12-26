"""Helm's Deep: the Hornburg on its rock, the Deeping Wall and the Dike.

The Two Towers, book III, chapter 7. A gorge between cliffs, a heel of rock with high walls
of ancient stone and a lofty tower, a wall twenty feet high across the gorge with a wide
culvert for the stream, a causeway up to the great gate, a trench and rampart across the
coomb, and the caves behind. Chapter 8 gives Gimli's words on the Glittering Caves: columns of white,
saffron and dawn-rose, curtains thin as frozen clouds, gems in the walls and still lakes that mirror them.
One hall of them stands apart, open at the top. Distances and plans are a reconstruction.
"""

import math

import numpy as np

from kit import *

SCALE = 2.2
# The Hornburg on its rock, against the sizes in which its parts are given.
BURG = 1.35
ROCK_TOP = 42.0
AXIS = math.radians(138)
UX, UY = math.cos(AXIS), math.sin(AXIS)
HORN = (50 * SCALE, 38 * SCALE)
STONE_ = (0.35, 0.325, 0.28)
CAVE = (2600.0, 0.0)


def rim(a):
    """The wall follows the heel of rock: long towards the coomb, pinched beside the Deep."""
    b = np.asarray(a) - AXIS
    return 47 + 9 * np.cos(2 * (b + 0.5)) + 3.4 * np.cos(3 * b + 1.1) + 1.6 * np.cos(5 * b)


def at(p, q):
    """From gorge coordinates: `p` out of the gorge, `q` towards the Hornburg's cliff."""
    return p * UX + q * -UX * 0 + q * 0.669, p * UY + q * 0.743


# Where the causeway reaches the floor of the coomb.
FOOT = polar(123 * BURG, AXIS - 0.42 - 0.55, *at(*HORN))


def build():
    c = City(3019)
    noise = c.noise
    stream = spline([at(p * SCALE, q * SCALE) for p, q in ((-136, 6), (-150, 8), (-110, -8), (-60, 6), (-10, -10), (32, -16), (70, -14), (104, 10), (140, 4), (190, 14), (260, 6), (420, 40), (640, 10))], 5)
    # Near a mile from end to end, two furlongs below the Gate.
    dike = np.array([at(490 + 45 * math.cos(q / 330), q) for q in range(-780, 781, 12)])
    trench = np.array([at(512 + 45 * math.cos(q / 330), q) for q in range(-780, 781, 12)])
    road = spline([at(p, q) for p, q in ((1500, 90), (1100, 40), (800, 78), (600, 62), (530, 58), (440, 70), (330, 130), (260, 190))] + [FOOT], 6)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        u, v = x * UX + y * UY, x * 0.669 + y * 0.743
        half = SCALE * (33 + 8 * np.sin(u / 60)) + 1.15 * np.clip(u - 60, 0, 470) * 1.35 + 34 * smooth(-160, -230, u) * smooth(-325, -280, u)
        over = np.abs(v) + 14 * noise(x, y, 38) + 20 * noise(x, y, 95) - half
        wild = noise.broken(x, y, 95, 5)
        cliff = smooth(0, 17, over) * (62 + 34 * (wild - 0.5)) + np.maximum(0, over - 14) * (0.42 + 0.5 * wild)
        back = -u - 296 + 16 * noise(x, y, 46)
        cliff = np.maximum(cliff, smooth(0, 20, back) * (66 + 34 * (wild - 0.5)) + np.maximum(0, back - 14) * (0.55 + 0.5 * wild))
        cliff *= smooth(1150, 700, u + 90 * noise(x, y, 200))
        floor = 2.0 * noise.soft(x, y, 60) + 9 * smooth(190, -110, u) - 0.008 * np.maximum(0, u - 200)
        hx, hy = at(*HORN)
        r = np.hypot(x - hx, y - hy) * 50 / BURG / rim(np.arctan2(y - hy, x - hx))
        # The Hornrock: a spur thrust out from the northern cliff.
        rock = smooth(67, 55, r + 5 * noise(x, y, 17)) * (ROCK_TOP + 0.8 * noise(x, y, 25))
        spur = smooth(27, 12, np.abs(u - HORN[0] + 18) + 6 * noise(x, y, 24)) * smooth(HORN[1], HORN[1] + 26, v) * 54
        z = np.maximum(np.maximum(floor + cliff * smooth(58, 78, r), rock), np.minimum(spur, 74))
        water, _ = gap(x, y, stream)
        bank, _ = gap(x, y, dike)
        ditch, _ = gap(x, y, trench)
        breach = smooth(12, 20, water) * smooth(9, 15, gap(x, y, road)[0])
        open_ = 1 - smooth(2, 14, cliff)
        z = z + (13 * np.exp(-((bank / 11) ** 2)) - 7 * np.exp(-((ditch / 9) ** 2))) * breach * open_
        z = carve(z, water, np.minimum(z, floor - 2.4), 3.2, 8)
        # Level ground inside the walls of the Hornburg.
        return np.where(r < 51, ROCK_TOP, z)

    def extra(x, y, z, slope):
        water, _ = gap(x, y, stream)
        way, _ = gap(x, y, road)
        yield smooth(11, 6, water), (0.25, 0.23, 0.19), GRASS
        yield smooth(34, 20, gap(x, y, dike)[0]) * (z < 40), (0.15, 0.175, 0.06), GRASS
        yield 0.8 * smooth(6, 3, way), (0.22, 0.18, 0.12), GRASS
        u, v = x * UX + y * UY, x * 0.669 + y * 0.743
        yield 0.6 * smooth(0.1, 0.6, noise(x, y, 26)) * smooth(-300, -80, -np.abs(u)) * 0.7, (0.20, 0.17, 0.10), GRASS

    xs = np.concatenate([np.arange(-1700, -960, 36), np.arange(-950, -290, 10.5), np.arange(-285, 341, 7.0), np.arange(370, 1200, 36)])
    ys = np.concatenate([np.arange(-1250, -360, 36), np.arange(-345, 341, 7.0), np.arange(350, 960, 10.5), np.arange(990, 1700, 36)])
    c.ground(xs, ys, height, c.land((0.145, 0.165, 0.06), (0.27, 0.26, 0.235), snow=420, extra=extra, steep=(0.5, 0.85)))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    level = np.array([c.at(*p) for p in stream]) + 0.9
    c.river(np.column_stack([stream, np.minimum.accumulate(level)]), 6.2)
    deeping(c)
    with c.grown(*at(*HORN), ROCK_TOP, BURG):
        hornburg(c)
    caves(c)
    aglarond(c)
    defences(c, dike, stream, road)

    # Tents, wagons and folds of the Westfold folk in the gorge.
    for _ in range(460):
        u, v = c.rng.uniform(-270, 60), c.rng.uniform(-60, 60)
        x, y = at(u, v)
        if gap(x, y, stream)[0] < 10 or c.at(x, y) > 13 or c.rng.random() < 0.55:
            continue
        z, a = c.at(x, y), c.rng.uniform(0, TAU)
        pick = c.rng.random()
        if pick < 0.55:
            c.house(x, y, a, c.rng.uniform(4, 6), 3.4, z, 0.4, 2.3, np.asarray((0.44, 0.38, 0.27)) * c.rng.uniform(0.7, 1.2), (0.4, 0.35, 0.26), PLASTER, PLASTER, windows=False, door=False, chimney=0, eaves=0.1, sunk=0.5)
        else:
            c.box(x, y, a, 3.4, 1.7, z + 0.7, z + 1.5, np.asarray(OAK) * 1.6, TIMBER)
            for p in (-1, 1):
                for q in (-1, 1):
                    c.box(*polar(q * 1.0, a + math.pi / 2, *polar(p * 1.1, a, x, y)), a, 1.0, 0.16, z, z + 1.0, OAK, TIMBER)
    for p, q in ((380, -165), (420, -230), (360, -260), (400, 300), (440, 240), (350, 330), (640, -190), (690, -240), (660, 220), (720, 300), (610, 330)):
        x, y = at(p, q)
        c.house(x, y, c.rng.uniform(0, 3), 13, 8, c.at(x, y), 3, 4.6, (0.28, 0.21, 0.11), np.asarray(OAK) * 1.6, TIMBER, THATCH, storeys=1, arched=False, eaves=0.8)
    clear = lambda x, y: gap(x, y, stream)[0] > 9 and gap(x, y, road)[0] > 8 and math.hypot(x * UX + y * UY - HORN[0], x * 0.669 + y * 0.743 - HORN[1]) > 104 and (c.at(x, y) > 60 or x * UX + y * UY > 300) and gap(x, y, dike)[0] > 20
    c.spread(3000, (-1050, 420, -420, 1050), lambda x, y: clear(x, y) and noise(x, y, 60) > -0.2, (3.4, 7), 0.75)
    c.spread(700, (-1000, -150, 150, 950), lambda x, y: clear(x, y) and c.at(x, y) < 24 and noise(x, y, 44) > 0.1, (4, 7), 0.2)
    c.reach = 18
    return c


def deeping(c):
    path = [at(p * SCALE, q * SCALE) for p, q in ((40, 16), (36, 4), (32, -14), (32, -34), (36, -58))]
    line = spline(path, 4)
    c.wall(line, -4, 13.4, 8.5, STONE_, merlons=2.9, tall=1.5, batter=0.09, both=False)
    # The parapet leans out over the smooth face like a sea-delved cliff.
    side = np.gradient(line, axis=0)
    side = np.stack([side[:, 1], -side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
    side *= np.sign(side @ np.array((UX, UY)))[:, None]
    row = lambda out, h: np.column_stack([line + side * out, np.full(len(line), h)])
    lip = np.stack([row(4.1, 8.8), row(5.1, 10.9), row(5.5, 12.6), row(5.5, 14.4), row(4.6, 14.4)])
    c.surface(lip if (line[-1] - line[0])[1] < 0 else lip[:, ::-1], STONE_, ASHLAR, flat=True)
    # The culvert lets the stream out, with an iron grating.
    x, y = at(32.3 * SCALE, -16 * SCALE)
    c.window(*polar(4.7, AXIS, x, y), 0.4, AXIS, 4.4, 3.4, out=0.45, color=(0.02, 0.02, 0.022), frame=0.4)
    c.window(*polar(-3.9, AXIS, x, y), 2.2, AXIS + math.pi, 4.4, 3.0, out=0.25, color=(0.02, 0.02, 0.022), frame=0.4)
    # Stairs go down to the Deep behind the wall.
    for q in (-4, -26):
        x, y = at(29.2 * SCALE, q * SCALE)
        c.stairs(*polar(-15, AXIS - math.pi / 2, x, y), AXIS - math.pi / 2, 3, c.at(x, y), 13.4, 26, STONE_, 30)
    for k, q in enumerate((-32, -52)):
        x, y = at(32.5 * SCALE, q * SCALE)
        c.tower(x, y, -3, 5.4, 21.5, STONE_, sides=14)
        c.banner(x, y, 18.5, 8, (0.09, 0.22, 0.09), AXIS - 1.2, 5)


def hornburg(c):
    x, y = at(*HORN)
    z = ROCK_TOP
    edge = lambda a, out=0.0: polar(float(rim(a)) + out, a, x, y)
    turns = np.linspace(0, TAU, 97)
    gate = AXIS - 0.42
    c.wall(np.array([edge(a) for a in turns]), z - 17, z + 10.5, 5, STONE_, batter=0.10, merlons=3.0, tall=1.4, closed=True)
    # Towers differ in girth and height; two stout ones hold the gate.
    for turn, r, h in ((-0.24, 6.6, 37), (0.24, 6.6, 37), (0.95, 5.2, 32), (1.62, 7.4, 41), (2.5, 5.2, 31), (3.5, 6.2, 34), (4.3, 5.0, 31), (5.15, 7.0, 36)):
        c.tower(*edge(gate + turn), z - 18, r, h, STONE_, sides=16, windows=3)
        c.lathe(*edge(gate + turn), [(r * 1.5, z - 24), (r * 1.12, z - 12)], STONE_, ASHLAR, 16)
    for k in range(26):
        # Buttresses grow out of the rock between them.
        a = gate + 0.42 + k * (TAU - 0.84) / 25
        c.box(*edge(a, 2.6), a, 2.6, 2.2, z - 20, z + 5, STONE_, ASHLAR, taper=0.72)
    g = edge(gate, 1)
    # The great gate at the head of the causeway.
    c.arch(*g, gate, 5.6, 8, 11, 15, 16.5, z, STONE_, door=OAK)
    c.wall([polar(d, gate - math.pi / 2, *polar(5, gate, *g)) for d in (7, -7)], z + 16, z + 16.6, 1.2, STONE_, merlons=2.4, batter=0)
    # The causeway turns down along the rock to the coomb.
    top = polar(5, gate, *g)
    line = spline([top, polar(16, gate - 0.02, *g), polar(84, gate - 0.24, x, y), polar(101, gate - 0.42, x, y), polar(123, gate - 0.55, x, y)], 3)
    n = len(line)
    level = np.interp(np.linspace(0, 1, n), [0, 0.12, 1], [z, z - 0.5, c.at(*line[-1]) + 0.3])
    side = np.gradient(line, axis=0)
    side = np.stack([-side[:, 1], side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
    for s in (-1, 1):
        kerb = line + side * s * 4.6
        order = slice(None) if s < 0 else slice(None, None, -1)
        c.wall(kerb[order], level[order] - 32, level[order], 0.9, STONE_, merlons=0, batter=0.03, course=False)
    c.surface(np.stack([np.column_stack([line - side * 4.4, level]), np.column_stack([line + side * 4.4, level])]), (0.27, 0.25, 0.22), PAVING)
    # The court, with stables, a smithy and barracks leaning on the wall.
    c.quads(np.array([[(*edge(a, -1), z + 0.05), (*edge(b, -1), z + 0.05), (x, y, z + 0.05), (x, y, z + 0.05)] for a, b in zip(turns, turns[1:])]), (0.27, 0.25, 0.22), PAVING)
    for k in range(13):
        a = gate + 0.42 + k * (TAU - 0.84) / 12
        roof, wide = (((0.28, 0.21, 0.11), 7.0), (SLATE, 7.5))[k % 2]
        c.house(*edge(a, -7.4), a + math.pi / 2, c.rng.uniform(11, 15), wide, z, 4.4, 3.8, roof, (0.36, 0.34, 0.30), ASHLAR, THATCH if k % 2 == 0 else TILES, hip=0.8 if k % 3 == 0 else 0, sides=(0, 2), arched=False)
    for _ in range(40):
        # Carts, barrels and stacked spears of the garrison.
        q = polar(c.rng.uniform(24, 34), gate + c.rng.uniform(-2.6, 2.6), x, y)
        if c.rng.random() < 0.6:
            c.lathe(*q, [(0.42, z), (0.52, z + 0.6), (0.42, z + 1.2), (0, z + 1.2)], (0.20, 0.13, 0.07), TIMBER, 8)
        else:
            c.box(*q, c.rng.uniform(0, 3), 2.6, 1.4, z + 0.5, z + 1.2, (0.20, 0.13, 0.07), TIMBER)
    keep(c, x, y, z, gate)
    # A long stair climbs from the Deep to the rear gate.
    a = AXIS + math.pi - 0.62
    c.window(*edge(a, 2.8), z, a, 3, 4.5, color=OAK, frame=0.4, out=1.0)
    foot = edge(a, 42)
    c.stairs(*foot, a + math.pi, 4.6, c.at(*foot), z, 39, STONE_, 60)
    # The postern in an angle of the wall, over a narrow ledge above the gate road.
    a = gate + 0.62
    c.window(*edge(a, 2.9), z, a, 1.8, 3.0, color=OAK, frame=0.35, out=1.0)
    c.wall(np.array([edge(gate + t, 6.2) for t in np.linspace(0.3, 0.72, 9)]), z - 14, z, 3.4, STONE_, merlons=0, batter=0.08)


def caves(c):
    """Dark mouths of the Glittering Caves at the head of the gorge."""
    face = AXIS
    for p, q, w, h in ((-296, 0, 24, 19), (-268, 52, 13, 11), (-270, -56, 15, 13)):
        x, y = at(p, q)
        d = face - math.atan2(q, 260) * 0.9
        z = c.at(*polar(12, d, x, y)) - 1
        # The mouth stands in a jambs of fallen rock.
        c.window(*polar(3, d, x, y), z, d, w, h, color=(0.006, 0.006, 0.008), frame=0.0)
        for k in range(26):
            t = math.pi * k / 25
            u = polar(w * 0.56 * math.cos(t), d + math.pi / 2, *polar(2, d, x, y))
            r = c.rng.uniform(2.2, 4.4) * h / 15
            c.boulder(*u, r, z + max(0.4, (h - w / 2) * min(1, 3 * math.sin(t)) + w * 0.52 * math.sin(t)), (0.27, 0.26, 0.235))
        for _ in range(7):
            u = polar(c.rng.uniform(-w / 2, w / 2) * 0.8, d + math.pi / 2, *polar(3.6, d, x, y))
            c.lathe(*u, [(0.03, z + h * 0.6), (0.6, z + h * 0.92)], (0.42, 0.40, 0.44), ROCK, 6)


def keep(c, x, y, z, gate):
    """The upper ward on its terrace, the king's hall and the lofty tower where the horn of Helm is blown."""
    a = gate
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(u, a, x, y))
    ward = [put(15, -17), put(18, -9), put(18, 9), put(15, 17), put(-14, 21), put(-25, 13), put(-25, -13), put(-14, -21)]
    up = z + 5
    c.prism(ward, z - 1, up, STONE_, ASHLAR, top_color=(0.27, 0.25, 0.22), top_kind=PAVING, taper=0.985)
    line = np.array(ward + ward[:1])
    c.wall(line, z - 1, up + 9, 2.8, STONE_, batter=0.05, merlons=2.5, tall=1.2, closed=True)
    for k, (u, v) in enumerate(((16, 17), (16, -17), (-14, 21), (-14, -21))):
        c.tower(*put(u, v), z - 1, 4.2 if k < 2 else 3.6, 23 if k < 2 else 19, STONE_, sides=12, windows=2)
    c.arch(*put(18.6, 0), a, 4, 6, 6.5, 10, 13, up, STONE_, door=OAK)
    c.stairs(*put(32, 0), a + math.pi, 7, z, up, 12.6, STONE_, 14)
    for v in (-4.4, 4.4):
        c.box(*put(25.5, v), a, 13, 1.2, z - 1, up + 0.6, STONE_, ASHLAR)
    # The hall with buttresses, tall windows and a steep roof.
    c.house(*put(-1, -8), a, 27, 12, up, 11, 8.5, SLATE, (0.38, 0.35, 0.30), ASHLAR, storeys=2, chimney=2)
    for u in np.linspace(-13, 11, 6):
        for v in (-14.6, -1.4):
            c.box(*put(u, v), a, 1.3, 1.5, up, up + 9.5, STONE_, ASHLAR, taper=0.7)
    c.house(*put(4, 10), a + math.pi / 2, 9, 7, up, 6, 4.6, SLATE, (0.38, 0.35, 0.30), ASHLAR, chimney=1)
    # The tower: a broad foot, string courses, a gallery on corbels and a slim watch-tower on top.
    t = put(-13, 7)
    prof = [(13, z - 1), (11.4, up + 3), (10.2, up + 9), (10.2, up + 9.8), (9.7, up + 10), (9.4, up + 24), (9.9, up + 24.2), (9.9, up + 25), (9.2, up + 25.2), (8.9, up + 41), (11, up + 45), (11, up + 46)]
    c.lathe(*t, prof, STONE_, ASHLAR, 12, flat=True)
    for k in range(24):
        c.box(*polar(10.2, k * TAU / 24, *t), k * TAU / 24, 2.0, 0.8, up + 42.4, up + 45, STONE_, ASHLAR)
    c.tower(*t, up + 40, 9.6, 10.5, STONE_, sides=24, windows=0)
    for k in range(6):
        b = a + k * TAU / 6
        c.box(*polar(9.6, b, *t), b, 2.4, 2.2, up, up + 33, STONE_, ASHLAR, taper=0.6)
    c.tower(*polar(3, a, *t), up + 44, 5.2, 22, STONE_, sides=14, windows=2)
    for h, w, tall in ((5, 1.0, 2.6), (14, 1.2, 3.2), (18.5, 1.0, 2.6), (29, 1.3, 3.8), (35, 1.0, 2.6)):
        for k in range(6):
            b = a + (k + 0.5) * TAU / 6
            c.window(*polar(9.75 if h < 24 else 9.2, b, *t), up + h, b, w, tall, out=0.3)
    c.banner(*polar(3, a, *t), up + 65, 14, (0.09, 0.22, 0.09), AXIS - 1.2, 9)


def defences(c, dike, stream, road):
    """A palisade on Helm's Dike, stakes in the trench, folds and ricks in the coomb."""
    rng = c.rng
    for (x0, y0), (x1, y1) in zip(dike, dike[1:]):
        for t in np.linspace(0, 1, 11)[:-1]:
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            z = c.at(x, y)
            if gap(x, y, stream)[0] > 17 and gap(x, y, road)[0] > 12 and z < 34:
                h = rng.uniform(2.2, 2.9)
                c.box(x, y, rng.uniform(0, 1), 0.95, 0.95, z - 1, z + h + 0.6, c.tint((0.21, 0.15, 0.09), 0.15), TIMBER, taper=0.6)
    for p, q in ((360, -90), (420, -120), (580, 160), (620, -200), (680, 140), (740, -110), (800, 210), (560, -330), (420, 380), (650, 420)):
        # Stone-walled sheepfolds and hayricks.
        x, y = at(p, q)
        if gap(x, y, stream)[0] < 26 or gap(x, y, dike)[0] < 36 or gap(x, y, road)[0] < 22:
            continue
        w = rng.uniform(11, 17)
        ring = np.array([polar(w * rng.uniform(0.9, 1.1), a, x, y) for a in np.linspace(0, TAU * 0.92, 15)])
        for m, n in zip(ring, ring[1:]):
            z = min(c.at(*m), c.at(*n))
            c.box(*(m + n) / 2, math.atan2(n[1] - m[1], n[0] - m[0]), math.dist(m, n) + 0.3, 0.8, z - 1, max(c.at(*m), c.at(*n)) + 1.1, (0.30, 0.29, 0.26), ROCK)
        for _ in range(3):
            u, v = polar(w + rng.uniform(5, 14), rng.uniform(0, TAU), x, y)
            z = c.at(u, v)
            c.lathe(u, v, [(1.9, z - 0.5), (2.3, z + 1.8), (1.2, z + 3.6), (0, z + 4.4)], (0.42, 0.33, 0.14), THATCH, 9)


def aglarond(c):
    """A hall of the Glittering Caves, open at the top so that the eye can look in."""
    x0, y0 = CAVE
    rng, noise = c.rng, c.noise
    tones = ((0.60, 0.585, 0.55), (0.56, 0.47, 0.31), (0.57, 0.44, 0.40))
    shape = lambda a: 46 + 13 * np.cos(2 * a) + 5 * np.cos(3 * a + 0.8) + 3 * np.cos(5 * a)
    n, m = 120, 26
    a = np.linspace(0, TAU, n + 1)
    hs = np.linspace(-4, 50, m)
    A, H = np.meshgrid(a, hs)
    # The walls lean over like folded marble, with ribs of flowstone.
    lean = 1 - 0.34 * smooth(14, 50, H) ** 1.4 + 0.07 * smooth(8, -2, H)
    px, py = np.cos(A) * 60, np.sin(A) * 60
    folds = 1.7 * np.abs(np.sin(A * 23 + 2 * np.sin(A * 5) + H * 0.02)) + 6 * noise(px + H * 0.5, py + 900, 24) + 2.4 * noise(px, py + H * 2 + 300, 9)
    folds[:, -1] = folds[:, 0]
    R = shape(A) * lean - folds
    grid = np.stack([x0 + R * np.cos(A), y0 + R * np.sin(A), H], 2)
    k = smooth(-0.35, 0.35, noise(px * 1.0, py + H * 1.5, 26))[..., None]
    warm = smooth(0.1, 0.5, noise(px + 400, py + H, 18))[..., None]
    paint = (np.asarray(tones[0]) * (1 - k) + np.asarray(tones[1]) * k) * (1 - warm) + np.asarray(tones[2]) * warm
    c.surface(grid[:, ::-1], paint[:, ::-1] * 0.55, ROCK)
    # A floor of many colours with a still lake.
    lake = spline([(-34, -6), (-20, -18), (2, -15), (18, -20), (34, -8), (30, 8), (10, 5), (-6, 14), (-26, 10)], 3, closed=True)
    xs = np.arange(-66, 67, 2.4)
    X, Y = np.meshgrid(xs, xs)
    d = np.where(inside(X, Y, lake), -1, 1) * gap(X, Y, lake)[0]
    Z = 0.9 + 0.7 * noise(X, Y, 9) + 0.10 * np.maximum(0, d) + 7 * smooth(-12, 4, np.hypot(X, Y) - shape(np.arctan2(Y, X)))
    Z = np.where(d < 2, -2.5 + 3.2 * smooth(-3, 2, d), Z)
    k = smooth(-0.3, 0.3, noise(X, Y + 50, 14))[..., None]
    floor = np.asarray((0.34, 0.31, 0.27)) * (1 - k) + np.asarray((0.36, 0.23, 0.17)) * k
    c.surface(np.stack([X + x0, Y + y0, Z], 2), floor, ROCK)
    c.quads([(x0 - 38, y0 - 24, 0.0), (x0 + 38, y0 - 24, 0.0), (x0 + 38, y0 + 18, 0.0), (x0 - 38, y0 + 18, 0.0)], (0.02, 0.07, 0.085), WATER)
    ground = lambda u, v: float(np.interp(v, xs, [np.interp(u, xs, row) for row in Z]))
    free = lambda u, v, room: gap(u, v, lake)[0] > room and not inside(u, v, lake)

    def drip(u, v, z, r, h, tone):
        """A stalagmite, or with a negative height a pendant from the roof."""
        s = 1 if h > 0 else -1
        w = [1, 0.84, 0.70, 0.56, 0.46, 0.30, 0.13, 0]
        t = [0, 0.12, 0.2, 0.42, 0.5, 0.72, 0.92, 1]
        prof = [(r * p, z + h * q) for p, q in zip(w, t)]
        c.lathe(x0 + u, y0 + v, prof if s > 0 else prof[::-1], tone, PLASTER, 9)

    pillars = ((-30, 24, 3.4), (-10, 27, 2.6), (12, 20, 3.6), (31, 22, 2.8), (43, 4, 3.4), (-44, 5, 3.0), (-38, -22, 2.6), (20, -31, 3.0), (-14, -33, 2.4))
    tops = []
    for i, (u, v, r) in enumerate(pillars):
        # Fluted and twisted columns, white, saffron and dawn-rose.
        tone = np.asarray(tones[i % 3])
        z, h = ground(u, v) - 1, 40 + 5 * math.sin(i * 2.1)
        t = np.linspace(0, 1, 26)[:, None]
        b = np.linspace(0, TAU, 25)[None]
        wide = r * 0.8 * (0.62 + 1.1 * np.exp(-t * 11) + 1.7 * np.exp(-(1 - t) * 7) + 0.10 * np.sin(t * 40))
        q = wide * (1 + 0.13 * np.cos(8 * b + 7 * t * (-1) ** i))
        g = np.stack(np.broadcast_arrays(x0 + u + q * np.cos(b), y0 + v + q * np.sin(b), z + t * h), 2)
        c.surface(g, tone * (0.86 + 0.14 * np.sin(t * 60))[..., None], PLASTER, True)
        tops.append((u, v, z + h, tone))
    for i, j in ((0, 1), (1, 2), (2, 3), (3, 4), (5, 0), (5, 6), (7, 4), (6, 8), (8, 7)):
        # Bows of stone join the heads; curtains and spears hang from them.
        (u0, v0, h0, tone), (u1, v1, h1, _) = tops[i], tops[j]
        line = [(x0 + u0 + (u1 - u0) * t, y0 + v0 + (v1 - v0) * t, h0 + (h1 - h0) * t - 3 + 7 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 13)]
        c.tube(line, 2.0, tone * 0.9, PLASTER, 7)
        t = np.linspace(0.12, 0.88, 40)
        deep = 5 + 5 * np.abs(np.sin(t * 9 + i)) + 1.6 * np.sin(t * 57)
        wave = 0.7 * np.sin(t * 60)
        nx, ny = -(v1 - v0), u1 - u0
        size = math.hypot(nx, ny)
        head = h0 + (h1 - h0) * t - 3 + 7 * np.sin(math.pi * t)
        px, py = x0 + u0 + (u1 - u0) * t + wave * nx / size, y0 + v0 + (v1 - v0) * t + wave * ny / size
        sheet = np.stack([np.column_stack([px, py, head - deep]), np.column_stack([px, py, head])])
        for g in (sheet, sheet[:, ::-1]):
            c.surface(g, np.asarray((0.66, 0.60, 0.52)), PLASTER)
        for t in rng.uniform(0.1, 0.9, 9):
            h = h0 + (h1 - h0) * t - 4 + 7 * math.sin(math.pi * t)
            drip(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, h, rng.uniform(0.4, 0.9), -rng.uniform(5, 15), tones[rng.integers(3)])
    count = 0
    while count < 170:
        u, v = rng.uniform(-60, 60), rng.uniform(-60, 60)
        edge = shape(math.atan2(v, u)) - math.hypot(u, v)
        if not free(u, v, 0.8) or edge < 3:
            continue
        near = edge < 14
        r = rng.uniform(0.5, 1.9) if near else rng.uniform(0.25, 0.8)
        drip(u, v, ground(u, v) - 0.6, r, r * rng.uniform(1.6, 5.5), c.tint(tones[rng.integers(3)], 0.12))
        count += 1
    for _ in range(700):
        # Gems and crystals glint in the polished walls. Seen from behind, they vanish with the wall.
        i, j = rng.integers(3, m - 4), rng.integers(0, n)
        q = rng.uniform(0.05, 0.17)
        px, py, pz = grid[i, j]
        px, py = polar(-0.35, a[j], px, py)
        tx, ty = -math.sin(a[j]) * q, math.cos(a[j]) * q
        tone = ((0.35, 0.55, 0.75), (0.75, 0.60, 0.35), (0.65, 0.30, 0.38), (0.32, 0.65, 0.48))[rng.integers(4)]
        c.quads([(px, py, pz - q * 1.7), (px - tx, py - ty, pz), (px, py, pz + q * 1.7), (px + tx, py + ty, pz)], tone, GLOW)
    for u, v in ((-22, 19), (4, 15), (24, 14), (38, -14), (-16, -23), (10, -25), (-42, -8)):
        # Torches of those who hid here.
        z = ground(u, v)
        c.lathe(x0 + u, y0 + v, [(0.12, z - 0.5), (0.1, z + 2.4), (0.3, z + 2.6), (0, z + 2.6)], OAK, TIMBER, 6)
        c.blob(x0 + u, y0 + v, z + 3.0, 0.42, (0.95, 0.45, 0.10), GLOW, 1.5, 0.3, 3, 6, base=-0.4)
