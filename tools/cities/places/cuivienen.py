"""Cuivienen, the Water of Awakening, under the stars before the Sun and the Moon.

The Silmarillion, chapter 3: a starlit mere, a bay in the inland Sea of Helcar, far in the east under the
Red Mountains. Many waters flowed down to it from heights in the east, and the first sound the Elves heard
was that of water flowing and of water falling over stone. The legend of the Awaking (The War of the Jewels)
adds a high cliff on the eastern side with a waterfall, three dells one larger than the other, a birch
grove by a stream, and a fir-wood on a hillside. In the legend these lie far apart; here they stand close.
The bowers and the boats of the first dwelling are a reconstruction.
"""

import math

import numpy as np

from kit import *
from lamps import beast, crowd, lying, person, rider

RED_ROCK = (0.300, 0.190, 0.150)
DELLS = ((-60, 268, 20, 6), (24, 356, 36, 9), (-150, 440, 58, 13))
# The cliff and the mountains are higher than the first model had them: the tale opens the world.
HIGH = 1.55
SPRING = [(x, y, z * HIGH) for x, y, z in ((980, 60, 128), (760, 96, 106), (560, 40, 92), (400, 62, 82), (300, 22, 76.5), (236, 14, 75))]
FALLS_ = ((14, 13.0, 17.0), (88, 5.2, 6.6), (-64, 6.0, 8.0), (-122, 3.4, 4.6))
BROOK = [(700, 640), (520, 560), (380, 470), (270, 400), (206, 330), (160, 262), (112, 196), (84, 160)]
FIRST_HOMES = (-196, 236)
OROME = (-191, 279)


def build():
    c = City(1050)
    c.proud = 0.1
    noise, rng = c.noise, c.rng
    spring = spline(SPRING, 6)
    brook = spline(BROOK, 5)

    def cliff_at(y):
        # The cliff bends round the head of the bay.
        bend = np.sqrt(np.maximum(0.16, 1 - ((np.asarray(y, float) - 5) / 186) ** 2))
        return -46 + 262 * bend + 13 * noise(y, 0 * y, 60) + 6 * noise(y, 0 * y, 21)

    side = []
    for y, _, _ in FALLS_[1:]:
        x = float(cliff_at(np.float64(y))) + 22
        side.append(spline([(620, y * 3.4, 98 * HIGH), (430, y * 2.0, 86 * HIGH), (300, y * 1.2, 77 * HIGH), (x + 14, y, 74 * HIGH), (x, y, 73 * HIGH)], 6))

    def land_at(x, y):
        """Distance from the water, about in metres, less than zero in it."""
        bay = (np.hypot((x + 40) / 262, (y - 5) / 186) - 1) * 200
        sea = x + 360 + 70 * noise(0 * x, y, 420) + 0.00012 * np.maximum(0, np.abs(y) - 300) ** 2
        mouth = np.where(x < -120, np.abs(y + 10) - 104, 1e3)
        return np.minimum(np.minimum(bay, sea), mouth) + 15 * noise(x, y, 74) + 5 * noise(x, y, 23)

    def country(x, y):
        """The land before water cuts it."""
        x, y = np.asarray(x, float), np.asarray(y, float)
        d = land_at(x, y)
        shore = np.where(d > 0, 0.16 * d - 0.00022 * np.minimum(d, 360) ** 2 + 0.2, np.maximum(-16, 0.30 * d))
        roll = smooth(20, 150, d)
        z = shore + roll * (13 * noise.soft(x, y, 210) + 4 * noise.soft(x, y, 64))
        # The hillside of the firs in the south.
        z = z + 96 * np.exp(-(((x - 70) / 330) ** 2) - ((y + 560) / 230) ** 2) * roll
        cx = cliff_at(y)
        sheer = smooth(214, 150, np.abs(y - 4))
        rock = noise.broken(x, y, 52, 4)
        brow = 70 * HIGH + 16 * noise(x * 0.4, y, 95)
        wall = brow * smooth(0, 15 + 400 * (1 - sheer), x - cx + 16 * (rock - 0.5) + 5 * noise(y, 0 * y, 11))
        ledge = 6 * np.maximum(0, np.sin(0.17 * wall)) * sheer * smooth(74 * HIGH, 50 * HIGH, wall)
        plateau = 0.055 * np.maximum(0, x - cx) + 9 * noise.soft(x, y, 150) * smooth(40, 200, x - cx)
        z = np.maximum(z, np.where(x > cx - 24, wall - ledge + plateau * smooth(20, 90, x - cx), -99))
        # The Red Mountains.
        up = smooth(860, 2300, x + 0.10 * np.abs(y))
        z = z + 980 * up * (0.22 + 1.0 * noise.broken(x, y, 900, 4)) * (0.75 + 0.35 * noise(x, y, 1500))
        return z

    # The brook follows the slope and goes down in steps, so that it sings.
    fall = country(brook[:, 0], brook[:, 1])
    fall = np.convolve(np.pad(fall, 8, mode="edge"), np.ones(17) / 17, "valid") - 1.2
    fall = np.maximum(np.minimum.accumulate(fall), -0.3)
    steps = np.floor(fall / 5) * 5
    brook = np.column_stack([brook, np.minimum(fall, steps + 5 * smooth(0.6, 0.92, (fall - steps) / 5))])
    floors = {}
    for u, v, r, deep in DELLS:
        floors[u, v] = float(country(*np.array([polar(r, a, u, v) for a in np.linspace(0, TAU, 12)]).T).min()) - deep * 0.3

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        z, d, cx = country(x, y), land_at(x, y), cliff_at(y)
        for q, w in ((spring, 9), *((s, 3.4) for s in side)):
            g, k = gap(x, y, q)
            z = np.where(x > cx + 6, carve(z, g, np.interp(k, np.linspace(0, 1, len(q)), q[:, 2]) - 1.4, w * 0.5, 16), z)
        g, k = gap(x, y, brook)
        z = np.where(d > -30, carve(z, g, np.interp(k, np.linspace(0, 1, len(brook)), brook[:, 2]) - 1.3, 2.2, 10), z)
        for u, v, r, deep in DELLS:
            e = np.hypot(x - u, y - v) * (1 + 0.10 * noise(x, y, 40))
            z = z + (floors[u, v] + 0.6 * deep * smooth(r * 0.7, r * 1.5, e) - z) * smooth(r * 2.1, r * 1.25, e)
        return z

    def extra(x, y, z, slope):
        d = land_at(x, y)
        level = smooth(0.7, 0.3, slope)
        yield smooth(-0.1, 0.5, noise(x, y, 60)) * 0.5 * level, (0.075, 0.125, 0.060), GRASS
        yield smooth(9, 2, d + 3 * noise(x, y, 12)) * smooth(4, 1.5, z) * smooth(0.9, 0.5, slope) * smooth(-3, -12, x - cliff_at(y)) * 0.9, (0.36, 0.34, 0.29), GRASS
        yield smooth(0.2, -1.4, z) * 1.0, (0.10, 0.11, 0.10), ROCK
        yield smooth(11, 1.5, np.hypot(x - FIRST_HOMES[0], y - FIRST_HOMES[1])) ** 1.5 * 0.9, (0.46, 0.20, 0.055), GRASS
        for u, v, r, _ in DELLS:
            yield smooth(r * 1.3, r * 0.8, np.hypot(x - u, y - v)) * 0.8, (0.120, 0.190, 0.080), GRASS

    height.edge = cliff_at
    left = -np.concatenate([np.arange(420, 700, 26), np.arange(720, 2700, 110)])[::-1]
    xs = np.concatenate([left, np.arange(-408, 118, 7), np.arange(120, 262, 3.2), np.arange(266, 430, 5.4), np.arange(436, 560, 12), np.arange(580, 1000, 26), np.arange(1040, 3300, 62)])
    out = np.concatenate([np.arange(240, 640, 12), np.arange(660, 1000, 26), np.arange(1040, 2700, 78)])
    ys = np.concatenate([-out[::-1], np.arange(-234, 235, 5.4), np.arange(240, 480, 6), out[out > 482]])
    c.ground(xs, ys, height, c.land((0.085, 0.120, 0.055), RED_ROCK, extra=extra, snow=700, steep=(0.75, 1.2)))
    c.sea(np.concatenate([np.arange(-2650, -500, 215), np.arange(-500, 301, 80)]), np.concatenate([np.arange(-2600, -400, 220), np.arange(-400, 401, 80), np.arange(620, 2700, 220)]), 0.0, (0.020, 0.036, 0.052), step=8)

    water = (0.028, 0.045, 0.058)
    c.river(spring, 9, color=water)
    for s in side:
        c.river(s, 3.6, color=water)
    c.river(brook, 13, color=water)
    for k in range(4, len(brook) - 1):
        # Small falls where the brook steps down.
        if brook[k - 1, 2] - brook[k, 2] > 0.8:
            c.river(brook[k - 1:k + 2] + (0, 0, 0.14), 6.4, color=(0.55, 0.62, 0.66), kind=FALLS)
    for y, w0, w1 in FALLS_:
        waterfall(c, y, w0, w1, height)

    # The mesh itself answers for heights from here on: the full formula is slow for thousands of plants.
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    lanes = np.vstack([p[:, :2] for p in (spring, brook, *side)])

    def clear(x, y, own=0.0):
        d = float(land_at(np.float64(x), np.float64(y)))
        if d < 9 + own or np.hypot(*(lanes - (x, y)).T).min() < 6 + own:
            return False
        if abs(x - float(cliff_at(np.float64(y)))) < 24 and abs(y) < 170 or math.dist((x, y), FIRST_HOMES) < 46:
            return False
        return all(math.dist((x, y), (u, v)) > r * 1.12 + own for u, v, r, _ in DELLS)

    forest(c, clear, brook, land_at)
    flowers(c, clear)
    dwelling(c)
    people(c)
    for _ in range(420):
        # Bushes hang on the brow and the ledges of the cliff.
        y = rng.uniform(-190, 190)
        x = float(cliff_at(np.float64(y))) + rng.uniform(-6, 34)
        if np.hypot(*(lanes - (x, y)).T).min() > 6 and min(abs(y - f[0]) for f in FALLS_) > 8:
            c.blob(x, y, c.at(x, y) + 0.2, rng.uniform(0.7, 2.4), c.tint((0.065, 0.095, 0.040), 0.25), LEAVES, 0.9, 0.3, 3, 6)
    for _ in range(330):
        # Stones along the strand and under the falls.
        x, y = rng.uniform(-330, 226), rng.uniform(-240, 240)
        d = float(land_at(np.float64(x), np.float64(y)))
        if -9 < d < 5 or x > 176 and abs(y) < 170 and d < 14:
            r = 0.4 + (3.6 if x > 176 else 1.9) * rng.random() ** 2.4
            c.boulder(x, y, r, max(c.at(x, y), -1.4) + 0.1 * r, c.tint((0.21, 0.165, 0.145), 0.15))
    c.reach = 16
    return c


def waterfall(c, y, w0, w1, height):
    """One fall down the eastern cliff, broken on two ledges."""
    edge = float(height.edge(np.float64(y)))
    xs = np.arange(edge + 26, edge - 40, -1.0)
    z = np.minimum.accumulate(np.max([height(xs, np.full(len(xs), y + s * w1 / 2)) for s in (-1, -0.4, 0.4, 1)], 0))
    end = int(np.argmax(z < 0.4)) or len(xs) - 1
    path = [(xs[0], y, z[0] + 0.6)]
    for x, h in zip(xs[1:end], z[1:end]):
        if path[-1][2] - h > 2.2:
            path.append((min(x, path[-1][0] - 0.5), y + 0.8 * math.sin(h * 0.12), h + 1.1))
    path.append((xs[end] - 1.5, y, 0.15))
    p = np.array(path)
    c.fall(p, np.linspace(w0, w1, len(p)), color=(0.58, 0.66, 0.74), lift=0.9)


def birch(c, x, y, r):
    z = c.at(x, y)
    rng = c.rng
    lean = rng.normal(0, 0.10, 2)
    h = r * 3.4
    p = [(x, y, z - 0.4), (x + lean[0] * h * 0.4, y + lean[1] * h * 0.4, z + h * 0.45), (x + lean[0] * h, y + lean[1] * h, z + h)]
    c.tube(p, r * 0.085, (0.50, 0.50, 0.47), PLASTER, 6, r1=r * 0.03)
    for k in range(5):
        # Dark scars on the white bark.
        t = rng.uniform(0.05, 0.6)
        q = np.array(p[0]) + (np.array(p[2]) - p[0]) * t
        c.box(q[0], q[1], rng.uniform(0, 3), r * 0.17 * (1 - 0.5 * t), r * 0.10, q[2], q[2] + 0.09, (0.05, 0.05, 0.05), TIMBER)
    for k in range(4):
        a = rng.uniform(0, TAU)
        t = 0.60 + 0.13 * k
        q = np.array(p[0]) + (np.array(p[2]) - p[0]) * t
        c.blob(*polar(r * (0.55 - 0.13 * k), a, q[0], q[1]), q[2], r * (0.72 - 0.10 * k), c.tint((0.120, 0.165, 0.060), 0.2), LEAVES, 1.35, 0.25, 4, 7)


def forest(c, clear, brook, land_at):
    rng = c.rng
    for _ in range(150):
        k = rng.integers(8, len(brook) - 6)
        x, y = brook[k, :2] + rng.normal(0, 20, 2)
        if clear(x, y):
            birch(c, x, y, rng.uniform(2.3, 3.8))
    for _ in range(1500):
        # Firs on the southern hillside.
        x, y = rng.normal(70, 210), rng.normal(-440, 130)
        if clear(x, y, 2) and y < -205:
            near = y > -420 and abs(x) < 260
            c.tree(x, y, rng.uniform(2.5, 4.4), c.at(x, y) - 0.3, c.tint((0.026, 0.055, 0.040), 0.2), conifer=True, detail=0 if near else -1)
    for count, box, size, detail in ((420, (-330, 330, 190, 640), (4.2, 7.5), 0), (5200, (-900, 960, -1000, 1000), (6, 9.5), -1)):
        for _ in range(count):
            x, y = rng.uniform(*box[:2]), rng.uniform(*box[2:])
            if detail < 0 and abs(x) < 330 and 190 < y < 640 or not clear(x, y, 5) or c.noise(x, y, 170) < -0.25:
                continue
            if abs(c.at(x + 4, y) - c.at(x, y)) + abs(c.at(x, y + 4) - c.at(x, y)) < 4.5:
                c.tree(x, y, rng.uniform(*size), c.at(x, y) - 0.4, ((0.055, 0.095, 0.045), (0.045, 0.080, 0.050), (0.075, 0.105, 0.045))[rng.integers(3)], tall=1.15, detail=detail)


def flowers(c, clear):
    """Pale flowers in the grass, thick in the dells where the Elves woke in pairs."""
    rng = c.rng
    def bloom(x, y, r):
        tone = ((0.70, 0.72, 0.76), (0.62, 0.60, 0.74), (0.74, 0.70, 0.52))[rng.choice(3, p=(0.6, 0.22, 0.18))]
        z = c.at(x, y)
        n = rng.integers(3, 7)
        for _ in range(n):
            q = (x + rng.normal(0, r), y + rng.normal(0, r))
            s = rng.uniform(0.12, 0.26)
            h = z + rng.uniform(0.22, 0.5)
            a = rng.uniform(0, TAU)
            c.face([(*polar(s * (0.8 + 0.2 * (k % 2)), a + k * TAU / 6, *q), h) for k in range(6)], tone, PLASTER)
    for (u, v, r, _), pairs in zip(DELLS, (3, 6, 9)):
        for _ in range(int(r * 9)):
            q = polar(r * 1.25 * math.sqrt(rng.random()), rng.uniform(0, TAU), u, v)
            bloom(*q, 0.8)
        for k in range(pairs):
            # Beds pressed in the long grass, side by side.
            a = k * TAU / pairs + 0.12 * math.sin(7 * k + r)
            m = polar(r * (0.55 if pairs < 9 or k % 2 else 0.72), a, u, v)
            turn = a + 0.2
            for s in (-0.75, 0.75):
                q = polar(s, turn + math.pi / 2, *m)
                z = c.at(*q) + 0.12
                rim = [(*(np.array(q) + (1.25 * math.cos(b) * math.cos(turn) - 0.55 * math.sin(b) * math.sin(turn), 1.25 * math.cos(b) * math.sin(turn) + 0.55 * math.sin(b) * math.cos(turn))), z) for b in np.linspace(0, TAU, 15)[:-1]]
                c.face(rim, (0.300, 0.360, 0.175), GRASS)
            for b in rng.uniform(0, TAU, 13):
                q = polar(rng.uniform(1.7, 3.4), b, *m)
                c.blob(*q, c.at(*q) + 0.05, rng.uniform(0.18, 0.42), c.tint((0.075, 0.125, 0.050), 0.2), LEAVES, 1.3, 0.3, 2, 5)
    for _ in range(1000):
        x, y = rng.uniform(-300, 200), rng.uniform(180, 520)
        if (clear(x, y) or 12 < math.dist((x, y), FIRST_HOMES) < 46) and c.noise(x, y, 45) > -0.05:
            bloom(x, y, 1.4)


def people(c):
    """The Quendi: pairs in the dells, singers on the shore, and Orome on Nahar before the first dwelling."""
    rng = np.random.default_rng(31)
    robes = ((0.46, 0.46, 0.44), (0.30, 0.36, 0.40), (0.26, 0.32, 0.22), (0.40, 0.35, 0.27))
    hair = ((0.05, 0.04, 0.035), (0.05, 0.04, 0.035), (0.44, 0.33, 0.13), (0.50, 0.50, 0.50))
    look = lambda: dict(robe=c.tint(robes[rng.integers(4)], 0.12), hair=hair[rng.integers(4)])
    for n, ((u, v, r, _), pairs) in enumerate(zip(DELLS, (3, 6, 9))):
        for k in range(pairs):
            # The beds of the pairs lie as `flowers` pressed them.
            a = k * TAU / pairs + 0.12 * math.sin(7 * k + r)
            m = polar(r * (0.55 if pairs < 9 or k % 2 else 0.72), a, u, v)
            wake = n == 0 or n == 2 and k % 3 == 0
            for s in (-0.75, 0.75):
                q = polar(s, a + 0.2 + math.pi / 2, *m)
                if s < 0 or not wake:
                    lying(c, *q, c.at(*q) + 0.16, a + 0.2, 1.9, **look())
                else:
                    # The first Elf woke beside his wife who was still asleep.
                    q = polar(1.6, a + 0.2 + math.pi / 2, *m)
                    person(c, *q, c.at(*q), a + 0.2 - math.pi / 2 if n == 0 else rng.uniform(-0.4, 0.4), 1.95, **look())
    spots = []
    x0, y0 = FIRST_HOMES
    for k in range(22):
        r, a = (rng.uniform(5.4, 7.2), rng.uniform(0, TAU)) if k < 13 else (rng.uniform(9, 26), rng.uniform(0, TAU))
        q = polar(r, a, x0, y0)
        spots.append((*q, a + math.pi + rng.normal(0, 0.3)))
    # They stand by the water and look up at the stars over the cliff.
    shore = [(x, y) for x, y in rng.uniform((-250, 120), (-40, 235), (4000, 2)) if 0.5 < c.at(x, y) < 3.0]
    for x, y in shore[:46]:
        a = rng.normal(-0.3, 0.35)
        for k in range(rng.integers(1, 4)):
            spots.append((x + 1.1 * k, y + rng.uniform(-0.8, 0.8), a))
    # A path of folk among the birches.
    for _ in range(24):
        x, y = rng.uniform((196, 326), (250, 392))
        spots.append((x, y, rng.uniform(0, TAU)))
    # Orome found them by chance; some hid, and the noblest saw that he was no dark rider.
    ox, oy = OROME
    away_ = math.atan2(y0 - oy, x0 - ox)
    for k in range(20):
        q = polar(rng.uniform(7, 15), away_ + rng.uniform(-0.75, 0.75), ox, oy)
        spots.append((*q, math.atan2(oy - q[1], ox - q[0])))
    crowd(c, rng, spots, robes, 1.95)
    z = c.at(ox, oy)
    with c.marked(0):
        rider(c, ox, oy, z, away_, 2.9, rng, (0.66, 0.68, 0.72), (0.10, 0.26, 0.12), (0.40, 0.26, 0.09), 3.6)
        # The Valaroma, his great horn, hangs at his side.
        h = [(*polar(0.62 + 0.1 * t, away_ + 1.4, *polar(-0.75 + 1.15 * t, away_, ox, oy)), z + 2.75 + 0.8 * t * t) for t in np.linspace(0, 1, 7)]
        c.tube(h, 0.06, (0.72, 0.68, 0.58), PLASTER, 7, 0.26)
        c.lathe(*polar(-0.05, away_, ox, oy), [(0.27, z + 5.18), (0.31, z + 5.30), (0.28, z + 5.38)], (0.70, 0.52, 0.18), METAL, 9)
    for x, y, a in ((-250, 330, 1.0), (-262, 338, 0.4), (-120, 330, 2.2), (120, 300, 3.0), (132, 308, 2.4)):
        beast(c, x, y, c.at(x, y), a, 1.5, "elk", rng, (0.24, 0.17, 0.11))


def dwelling(c):
    """The first dwelling: bowers woven of living boughs, small fires, boats of reed."""
    rng = c.rng
    x0, y0 = FIRST_HOMES
    for k, (r, a) in enumerate(((13, 0.4), (17, 1.5), (14, 2.6), (19, 3.5), (15, 4.5), (20, 5.4), (31, 0.9), (32, 2.1), (33, 3.0))):
        x, y = polar(r, a, x0, y0)
        z = c.at(x, y)
        turn = a + math.pi
        size = rng.uniform(2.5, 3.3)
        for n in range(6):
            # Withies bent into arches one behind another.
            u = (n - 2.5) * 0.85
            m = polar(u, turn, x, y)
            t = np.linspace(0, math.pi, 9)
            w = size * (1 - 0.05 * n)
            line = [(*polar(w * 0.72 * math.cos(q), turn + math.pi / 2, *m), z - 0.2 + w * 1.15 * math.sin(q)) for q in t]
            c.tube(line, 0.09, (0.20, 0.16, 0.10), TIMBER, 5)
            if n < 5:
                for q in np.linspace(0.12, math.pi - 0.12, 8):
                    p = polar(w * 0.74 * math.cos(q), turn + math.pi / 2, *polar(0.4, turn, *m))
                    c.blob(*p, z + w * 1.16 * math.sin(q), rng.uniform(0.55, 0.85), c.tint((0.070, 0.115, 0.045), 0.25), LEAVES, 0.8, 0.3, 3, 6)
        c.blob(*polar(1.0, turn, x, y), z + 0.6, 0.20, (0.80, 0.70, 0.45), GLOW, 1.2, 0, 3, 6, base=-1)
    z = c.at(x0, y0)
    c.flame(x0, y0, z + 0.2, 2.2, 6)
    for k in range(8):
        c.boulder(*polar(1.8, k * TAU / 8, x0, y0), 0.45, z + 0.1, (0.17, 0.15, 0.14))
    for k in range(6):
        q = polar(4.6, k * TAU / 6 + 0.3, x0, y0)
        c.tube([(*polar(1.4, k * TAU / 6 + 0.3 + math.pi / 2, *q), z + 0.35), (*polar(-1.4, k * TAU / 6 + 0.3 + math.pi / 2, *q), z + 0.35)], 0.36, OAK, TIMBER, 7)
    for x, y, a in ((-150, 160, 0.7), (-128, 140, 0.2), (-196, 146, 1.9), (-60, 96, 2.6)):
        c.boat(x, y, 0.05, a, 6.0, (0.30, 0.26, 0.15), prow=0.24)
        c.lathe(*polar(2.7, a, x, y), [(0.04, 0.8), (0.04, 1.9)], OAK, TIMBER, 4)
        c.blob(*polar(2.7, a, x, y), 2.05, 0.2, (0.80, 0.70, 0.45), GLOW, 1.2, 0, 3, 6, base=-1)
