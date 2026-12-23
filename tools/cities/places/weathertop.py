"""Weathertop, Amon Sul, as Strider's company found it, and again with its tower whole.

The Fellowship of the Ring, book I, chapter 11, and The Return of the King, appendix A. A tall hill with a
conical top slightly flattened, a little apart from the others at the southern end of the line; a path
that winds like a snake below the ridge, under grass-grown walls and dikes; on the summit a wide ring of
ancient stonework, crumbling or covered with age-long grass, and in the middle a cairn of broken stones,
blackened as if with fire. On the western flank lies a bowl-shaped dell with a spring and a fire.
The hill stands a second time as it was before 1409: a tower "tall and fair" that held the chief
palantir of the North. The books give a height of about a thousand feet; the plan of the tower is ours.
"""

import math

import numpy as np

import arnor
import ruins
from kit import *

THEN = 3400.0
TOP = 300.0
FLAT = 40.0
GREY_ = (0.29, 0.28, 0.245)
MOSSY = (0.235, 0.245, 0.175)
DELL = (-236.0, -74.0)
ROAD = [(-2100, -640), (-1150, -760), (-700, -800), (-260, -742), (120, -770), (520, -700), (1150, -790), (2100, -700)]
# The path keeps under the ridge from the north, then climbs the western slope and goes round to the top.
PATH = [(-150, 1130), (-60, 900), (-118, 700), (-52, 560), (-104, 430), (-132, 330), (-196, 220), (-236, 90), (-196, -30), (-128, -104), (-30, -118), (60, -74), (58, 0), (26, 22)]


def build():
    c = City(1409)
    noise, rng = c.noise, c.rng
    path = spline(PATH, 6)
    road = spline(ROAD, 14)
    dikes = [spline(p, 8) for p in ([(-215, 420), (-262, 300), (-318, 120), (-322, -60), (-250, -210)], [(130, 660), (176, 470), (232, 300), (262, 120), (240, -60)], [(-226, 900), (-180, 760), (-206, 600)], [(90, 960), (120, 820), (70, 700)])]

    def shape(x, y):
        r = np.hypot(x, y)
        a = np.arctan2(y, x)
        q = r * (1 + 0.10 * np.sin(2 * a + 0.6) + 0.05 * np.sin(5 * a) + 0.10 * noise(x, y, 260) * smooth(60, 200, r))
        cone = np.interp(q, (0, FLAT, FLAT + 9, 120, 220, 340, 480, 640, 900), (TOP, TOP, TOP - 5, 236, 158, 92, 42, 14, 0))
        # The Weather Hills run off to the north, lower and with a saddle between.
        crest = 150 * smooth(330, 760, y) * (0.72 + 0.42 * noise(x * 0.3, y, 260)) * np.exp(-(((x + 30 + 46 * np.sin(y / 210)) / (150 + 0.05 * np.maximum(0, y))) ** 2))
        z = np.maximum(cone, crest) + 0.28 * np.minimum(cone, crest)
        z = z + (9 * noise.soft(x, y, 170) + 2.4 * noise.soft(x, y, 46)) * smooth(FLAT, 170, r)
        # Grey ribs break out of the turf on the steeper sides.
        z = z + 9 * np.maximum(0, noise.broken(x, y, 84, 4) - 0.52) * 3 * smooth(FLAT + 8, 100, r) * smooth(520, 260, r)
        return z

    lane = np.array([shape(*p) for p in path])
    lane = np.convolve(np.pad(lane, 6, mode="edge"), np.ones(13) / 13, "valid")

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        x = np.where(x > THEN / 2, x - THEN, x)
        z = shape(x, y)
        for line in dikes:
            # Old dikes and walls lie under the grass.
            g = gap(x, y, line)[0]
            z = z - 5.5 * np.exp(-(((g - 11) / 6) ** 2)) + 6.5 * np.exp(-((g / 6) ** 2))
        d, k = gap(x, y, path)
        z = z + (np.interp(k, np.linspace(0, 1, len(lane)), lane) - z) * smooth(13, 3.5, d) * smooth(FLAT - 12, FLAT + 4, np.hypot(x, y))
        e = np.hypot(x - DELL[0], y - DELL[1])
        z = z + (shape(*DELL) - 11 + 15 * smooth(7, 27, e) ** 1.4 - z) * smooth(50, 24, e)
        g = gap(x, y, road)[0]
        return z + (6 + 3 * noise(x, y, 300) - z) * smooth(46, 12, g)

    def extra(x, y, z, slope):
        u = np.where(x > THEN / 2, x - THEN, x)
        then = x > THEN / 2
        r = np.hypot(u, y)
        yield smooth(-0.1, 0.5, noise(x, y, 70)) * 0.55, (0.215, 0.185, 0.080), GRASS
        yield smooth(0.25, 0.6, noise(x, y, 36)) * 0.4 * smooth(420, 120, r), (0.145, 0.120, 0.065), GRASS
        yield smooth(30, 14, r) * ~then * 0.55, (0.120, 0.108, 0.080), GRASS
        yield smooth(9, 4, r) * ~then * 0.8, (0.045, 0.042, 0.038), PAVING
        # The fire lights the bowl of the dell.
        yield smooth(17, 3, np.hypot(u - DELL[0], y - DELL[1])) ** 1.6 * ~then * 0.9, (0.52, 0.215, 0.050), GRASS
        yield smooth(FLAT - 1, FLAT - 5, r) * then, (0.34, 0.325, 0.28), PAVING

    far = np.arange(-1160, -420, 26)
    xs = np.concatenate([far, np.arange(-410, 411, 6.6), -far[::-1]])
    ys = np.concatenate([np.arange(-1160, -420, 26), np.arange(-410, 700, 6.6), np.arange(716, 1170, 22)])
    paint = c.land((0.150, 0.160, 0.064), (0.27, 0.262, 0.235), extra=extra, steep=(0.95, 1.35))
    more = np.arange(-2100, -1170, 78)
    for shift in (0.0, THEN):
        # The country goes on farther round the hill of the later days, which is seen from below.
        wide = (np.concatenate([more, v, -more[::-1]]) for v in (xs, ys)) if not shift else (xs + shift, ys)
        c.ground(*wide, height, paint)
        at = np.array((shift, 0.0))
        c.road(path[:-3] + at, 3.4, (0.235, 0.205, 0.140), GRASS, lift=0.25)
        lane_ = road if not shift else road[np.abs(road[:, 0]) < 1140]
        c.road(lane_ + at, 10, (0.300, 0.265, 0.190), GRASS, lift=0.3)
        lines = (path, road)
        clear = lambda x, y: min(gap(x - shift, y, q)[0] for q in lines) > 7 and math.hypot(x - shift, y) > FLAT + 26 and math.dist((x - shift, y), DELL) > 24
        c.spread(1500, (shift - 1100, shift + 1100, -1100, 1100), lambda x, y: clear(x, y) and noise(x, y, 120) > 0.2 and math.hypot(x - shift, y) > 330, (2.6, 5), 0.18, color=(0.125, 0.115, 0.034), detail=-1)
        for _ in range(420):
            # Thorn and heather creep up the slopes.
            x, y = shift + rng.uniform(-520, 520), rng.uniform(-520, 900)
            if clear(x, y) and noise(x, y, 60) > 0.05:
                c.blob(x, y, c.at(x, y) + 0.3, rng.uniform(0.9, 2.6), c.tint(((0.10, 0.105, 0.035), (0.155, 0.105, 0.045), (0.115, 0.075, 0.060))[rng.integers(3)], 0.2), LEAVES, 0.7, 0.3, 2, 6)
        for _ in range(230):
            a, r = rng.uniform(0, TAU), rng.uniform(FLAT + 8, 420)
            x, y = polar(r, a, shift, 0)
            if clear(x, y) or r < 70:
                c.boulder(x, y, 0.7 + 3.2 * rng.random() ** 3, color=(0.27, 0.262, 0.235))
        for line in dikes:
            # Stumps of masonry stand here and there on the old walls.
            for k in range(4, len(line) - 4, 6):
                if rng.random() < 0.72:
                    part = line[k:k + 4] + at
                    z = c.at(*part.mean(0))
                    size = math.dist(part[0], part[-1])
                    if shift:
                        c.wall(line[k - 2:k + 5] + at, z - 5, z + 5.5, 2.4, arnor.ASH, merlons=2.6, tall=1.0)
                    else:
                        ruins.wall(c, part, z, ruins.crest(c, size, rng.uniform(2.2, 5.5), 0.2), 2.0, MOSSY, hole=None)
    summit(c)
    dell(c)
    tower(c)
    c.reach = 12
    return c


def summit(c):
    """The ring of old stonework and the blackened cairn."""
    rng = c.rng
    z = TOP
    a = np.linspace(0, TAU, 73)
    for r, high, thick, tone in ((35.5, 3.4, 2.0, GREY_), (15.5, 1.9, 1.7, MOSSY)):
        ring = np.array([polar(r + 0.5 * math.sin(5 * q), q) for q in a])
        run = []
        for k, p in enumerate([*ring, None]):
            entry = p is not None and away(a[min(k, 72)], 0.35) < 0.10
            if p is not None and not entry and rng.random() > 0.075:
                run.append(p)
                continue
            if len(run) > 2:
                q = np.array(run)
                length = np.hypot(*np.diff(q, axis=0).T).sum()
                ruins.wall(c, q, z, ruins.crest(c, length, high, 0.12, 0.25, 1.8), thick, c.tint(tone, 0.08), foot=5, hole=None, step=1.0)
            run = []
        for _ in range(int(r * 2.2)):
            q = polar(r + rng.normal(0, 2.4), rng.uniform(0, TAU))
            s = 0.4 + 0.9 * rng.random() ** 2
            c.box(*q, rng.uniform(0, 3), s * 1.7, s, z - 0.6, z + s * rng.uniform(0.3, 0.8), c.tint(tone, 0.18), ASHLAR)
    # Stubs of the piers that once carried the tower.
    for k in range(8):
        q = polar(23.5, TAU * k / 8 + 0.2)
        h = rng.choice([0.8, 1.6, 2.6, 5.4], p=[0.3, 0.3, 0.25, 0.15])
        ruins.column(c, *q, z, h, 1.25, GREY_, sides=8)
        c.blob(*polar(1.6, rng.uniform(0, 6), *q), z, 1.3, c.tint((0.12, 0.13, 0.05), 0.2), GRASS, 0.5, 0.25, 2, 7)
    for q, turn in ((polar(26, 2.4), 0.5), (polar(20, 4.3), 1.9)):
        # Two columns lie where they fell, broken into drums.
        for k in range(5):
            m = polar(k * 2.7 + rng.uniform(0, 0.4), turn, *q)
            e = polar(2.2, turn + rng.normal(0, 0.06), *m)
            c.tube([(*m, z + 0.75), (*e, z + 0.75)], 1.05, GREY_, ASHLAR, 9, flat=False)
    # The cairn, black as if with fire. One flat stone on it bears three strokes.
    for ring in range(5):
        for k in range(13 - 2 * ring):
            q = polar((4.3 - 0.95 * ring) * math.sqrt(rng.uniform(0.4, 1)), rng.uniform(0, TAU))
            c.blob(*q, z + 0.1 + 0.62 * ring, rng.uniform(0.6, 1.15), c.tint((0.062, 0.058, 0.054), 0.35), ROCK, 0.75, 0.25, 3, 6, base=-0.7)
    c.box(0.3, -0.2, 0.7, 1.2, 0.9, z + 3.3, z + 3.55, (0.40, 0.39, 0.35), PLASTER)
    for k in range(3):
        c.box(*polar(0.18 * (k - 1), 0.7, 0.3, -0.2), 0.7, 0.05, 0.5, z + 3.55, z + 3.57, (0.05, 0.05, 0.05), PLASTER)


def dell(c):
    """The bowl under the western slope, with the fire, the spring and the bundles of wood that Rangers left."""
    rng = c.rng
    x, y = DELL
    z = c.at(x, y)
    c.blob(x, y, z + 0.35, 0.75, (0.95, 0.36, 0.06), GLOW, 1.7, 0.3, 4, 7, base=-0.2)
    for k in range(9):
        a = k * TAU / 9
        c.boulder(*polar(1.5, a, x, y), 0.42, z + 0.1, (0.16, 0.15, 0.14))
    for k in range(5):
        a = k * 1.3
        c.tube([(*polar(1.0, a, x, y), z + 0.15), (*polar(0.9, a + 2.6, x, y), z + 0.5)], 0.13, OAK, TIMBER, 5)
    for k in range(5):
        # Packs and blankets of the five travellers.
        q = polar(rng.uniform(3.6, 5), 0.6 + k * 0.9, x, y)
        c.blob(*q, c.at(*q) + 0.2, 0.7, c.tint(((0.12, 0.13, 0.07), (0.16, 0.11, 0.06), (0.09, 0.10, 0.12))[k % 3], 0.2), PLASTER, 0.6, 0.15, 3, 7)
    for k in range(12):
        q = polar(7.5 + 0.35 * (k % 4), 3.4 + 0.02 * k, x, y)
        c.tube([(*q, c.at(*q) + 0.2 + 0.22 * (k // 4)), (*polar(2.4, 1.2, *q), c.at(*q) + 0.25 + 0.22 * (k // 4))], 0.12, OAK, TIMBER, 5)
    for _ in range(26):
        q = polar(rng.uniform(13, 30), rng.uniform(0, TAU), x, y)
        c.boulder(*q, rng.uniform(0.6, 2.6), color=(0.26, 0.25, 0.225))
    for a, r in ((2.0, 21), (2.5, 25), (1.3, 24), (5.9, 27), (0.4, 26)):
        q = polar(r, a, x, y)
        c.tree(*q, rng.uniform(1.8, 2.8), color=(0.15, 0.10, 0.03), detail=1)


def tower(c):
    """Amon Sul whole: a tall fair tower in a ring wall, with the hall of the seeing-stone under its crown."""
    x, z = THEN, TOP
    white, slate = (0.52, 0.51, 0.465), arnor.BLUE
    a = np.linspace(0, TAU, 49)
    ring = np.array([polar(36, q, x, 0) for q in a])
    keep = np.array([away(q, 0.35) > 0.16 for q in a])
    start = int(np.argmin(keep))
    line = np.roll(ring[:-1], -start, 0)[np.roll(keep[:-1], -start)]
    arnor.curtain(c, line, z - 9, z + 8.5, 2.6, white, bay=7)
    arnor.gatehouse(c, *polar(36, 0.35, x, 0), z, 0.35, 5.2, 11, 7, white, reach=0.85, tall=1.5)
    for k in range(1, 6):
        arnor.tower(c, *polar(36.5, 0.35 + k * TAU / 6, x, 0), z, 3.4, 13, white, foot=12, turn=0.35 + k * TAU / 6 + math.pi / 8, levels=2)
    # Steps and a round terrace under the great shaft.
    for k in range(4):
        c.lathe(x, 0, [(19 - 1.3 * k, z - 3), (19 - 1.3 * k, z + 0.5 * (k + 1)), (0, z + 0.5 * (k + 1))], white, ASHLAR, 40, flat=True)
    z += 2
    arnor.tower(c, x, 0, z, 10.5, 72, white, foot=4, tiers=2, levels=6, steep=2.7)
    for k in range(8):
        # Buttress turrets climb with the shaft and end one after another.
        q = math.pi / 8 + k * TAU / 8
        h = 20 + 9 * (k % 4)
        p = polar(13.1, q, x, 0)
        c.lathe(*p, [(2.0, z - 4), (1.7, z + h), (2.1, z + h + 0.6), (2.1, z + h + 1.8)], white, ASHLAR, 8, flat=True)
        arnor.cap(c, *p, z + h + 1.8, 2.0, slate, 2.8, mark=False)
        c.bridge((*polar(12, q, x, 0), z + h * 0.8), (*polar(9.5, q, x, 0), z + h * 0.92), 0.9, 0.8, white, 1, 0.4, 0, foot=z + h * 0.6, pier=0.4)
    for k in range(4):
        q = 0.35 + k * TAU / 4
        c.window(*polar(11.3, q, x, 0), z + 57, q, 2.4, 9, color=(0.62, 0.46, 0.20), frame=0.2, out=0.4, pointed=True, glow=True)
        arnor.pennon(c, *polar(12.2, q + math.pi / 4, x, 0), z + 40, q + math.pi / 4, 3.4, 15)
    # Quarters of the guard and the stables under the ring wall.
    for q, l in ((1.6, 15), (2.6, 13), (3.7, 16), (4.8, 12), (5.6, 11)):
        p = polar(27.6, q, x, 0)
        c.house(*p, q + math.pi / 2, l, 7.5, TOP, 5.2, 5, slate, white, ASHLAR, eaves=0.5, chimney=1, sunk=3)
