"""Umbar, the haven of the Corsairs on the great land-locked firth.

The Return of the King, book V, chapters 6 and 9, and appendix A. The books tell of the havens,
the Corsairs and their black-sailed ships, and of a white pillar on the headland above the
haven, set up where Ar-Pharazon landed and thrown down when Umbar fell to Sauron's servants.
The terraces round the bay, the flat-roofed houses, the moles and the citadel are a reconstruction.
"""

import math

import numpy as np

from harbour import ship
from folk import DARK, strewn
from kit import *
from lamps import beast, person
from war import warrior

# The shore from west to east, the sea lying north of it, with the headland on the right.
SHORE = spline([(-1700, 330), (-900, 300), (-560, 240), (-410, 190), (-320, 110), (-245, 20), (-150, -48), (-20, -78),
                (95, -52), (170, 10), (206, 84), (196, 150), (204, 232), (258, 306), (338, 296), (374, 214), (346, 128),
                (326, 62), (400, 14), (560, 30), (900, 90), (1700, 60)], 9)
LAND = np.vstack([SHORE, [(1700, -1700), (-1700, -1700)]])
# The town wall on the landward side, from the western shore to the eastern one.
WALL = np.array([(-438, 196), (-462, 60), (-396, -92), (-250, -204), (-52, -276), (150, -262), (302, -178), (404, -66), (418, 10)], float)
TOWN = np.vstack([WALL, [(430, 400), (-430, 400)]])
GATE = np.array((-52.0, -276.0))
SAND = (0.62, 0.52, 0.36)
WALLS = ((0.68, 0.58, 0.42), (0.60, 0.46, 0.30), (0.74, 0.67, 0.53), (0.52, 0.36, 0.22))
PALE_ = (0.60, 0.50, 0.35)
OLD = (0.47, 0.42, 0.35)
BLACK = (0.075, 0.072, 0.078)
HEAD = np.array((284.0, 214.0))
STEP, FIRST = 37.0, 24.0


def inland(x, y):
    """Distance from the shore, below zero on the water."""
    d, _ = gap(x, y, SHORE)
    return np.where(inside(x, y, LAND), d, -d)


def headland(x, y):
    """1 on the rock that carries the citadel."""
    return smooth(112, 70, np.hypot((x - HEAD[0]) * 1.12, (y - HEAD[1]) * 0.86))


def contour(off):
    """A street that keeps one distance from the shore."""
    d = np.gradient(SHORE, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    line = SHORE + off * np.column_stack([d[:, 1], -d[:, 0]])
    keep = (inland(line[:, 0], line[:, 1]) > off - 1.5) & inside(line[:, 0], line[:, 1], TOWN) & (gap(line[:, 0], line[:, 1], WALL)[0] > 12)
    keep &= ~((line[:, 1] > 96) & (line[:, 0] > 150))
    return line[keep]


STREETS = [contour(FIRST + STEP * k) for k in range(5)]
LANES = [dense(line, 7) for line in (
    [(-20, -62), (-34, -150), (-52, -276)], [(-205, 0), (-300, -76), (-380, -90)], [(-300, 92), (-440, 90)],
    [(-110, -58), (-176, -150), (-230, -190)], [(80, -44), (112, -150), (140, -248)], [(168, 24), (258, -70), (330, -130)], [(206, 80), (268, 96), (276, 150)])]


def build():
    c = City(2281)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        w = inland(x, y)
        r = np.hypot(x, y)
        town = smooth(-30, 6, np.where(inside(x, y, TOWN), 1, -1) * gap(x, y, WALL)[0])
        k = np.maximum(0, w - FIRST - STEP / 2) / STEP
        lane = np.min([gap(x, y, line)[0] for line in LANES], 0)
        treads = np.floor(k) + smooth(0.0, 0.2, k - np.floor(k)) + (k > 0) - 1
        ramp = smooth(13, 5, lane)
        terraces = 6 + 7.4 * np.minimum(np.where(k > 0, treads * (1 - ramp) + (k - 0.1) * ramp, 0), 4.6)
        open_ = 4 + 0.17 * np.clip(w, 0, 260) + 3 * noise.soft(x, y, 80) * smooth(0, 60, w)
        hills = smooth(360, 1000, r) * (24 + 190 * noise.broken(x, y, 420, 4) * smooth(420, 1100, r)) * smooth(20, 240, w)
        z = open_ * (1 - town) + terraces * town + hills
        rock = 39 + 9 * smooth(236, 268, y) + 2.4 * noise.soft(x, y, 30)
        h = headland(x, y)
        z = z * (1 - h) + rock * h
        quay = town * (y < 110)
        edge = np.where(quay > 0.5, smooth(-0.5, 1.5, w), smooth(-7, 26 - 20 * h, w))
        z = z * edge - 10 * (1 - edge)
        shore = y - 1150 + 90 * noise(x, y, 240)
        return np.where(y > 800, -10 + (15 + 190 * noise.broken(x, y, 400, 4)) * smooth(-10, 260, shore), z)

    def extra(x, y, z, slope):
        # The headland is bare rock all round.
        yield smooth(0.25, 0.5, slope) * (headland(x, y) > 0.01), (0.34, 0.265, 0.18), ROCK
        town = inside(x, y, TOWN) & (headland(x, y) < 0.4)
        yield smooth(-0.2, 0.6, noise(x, y, 60) + 0.4) * 0.6 * ~town, (0.22, 0.21, 0.095), GRASS
        yield 0.8 * town, (0.52, 0.44, 0.31), PAVING
        yield 0.7 * town * smooth(0.5, 0.9, slope), (0.47, 0.38, 0.26), ASHLAR

    far = np.concatenate([np.arange(-1600, -900, 60), np.arange(-900, -480, 30)])
    grid = np.concatenate([far, np.arange(-474, 475, 6.2), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.42, 0.34, 0.21), (0.36, 0.28, 0.19), extra=extra))
    c.sea(np.arange(-1600, 1601, 100), np.arange(-200, 1601, 100), 0.0, (0.030, 0.105, 0.115))
    for line in [*STREETS, *LANES]:
        c.road(line, 6.4, (0.56, 0.48, 0.34), lift=0.4)
    c.road(spline([(-52, -284), (-60, -350), (40, -560), (-40, -1300)], 9), 6.4, (0.50, 0.41, 0.27), GRASS, lift=0.3)
    harbour(c)
    walls(c)
    citadel(c)
    pillar(c)
    market = (-78, -118)
    placed = [(*market, 24), (-318, 10, 17), (196, -100, 17)]
    c.lathe(*market, [(15, c.at(*market) - 3), (15, c.at(*market) + 0.8), (0, c.at(*market) + 0.8)], PALE_, ASHLAR, 24)
    # A fountain from the days of the King's Men.
    level = c.at(*market) + 0.8
    c.lathe(*market, [(6.6, level), (6.6, level + 1.1), (5.9, level + 1.1), (5.9, level + 0.4), (0, level + 0.4)], WHITE, ASHLAR, 20)
    c.lathe(*market, [(5.9, level + 0.8), (0, level + 0.8)], (0.05, 0.13, 0.14), WATER, 20)
    c.lathe(*market, [(1.0, level), (0.7, level + 2.6), (2.6, level + 3.5), (2.6, level + 3.8), (0.5, level + 3.7), (0.35, level + 5.6), (1.2, level + 6.0), (0, level + 6.2)], WHITE, PLASTER, 14)
    for k in range(6):
        q = polar(2.5, k * TAU / 6, *market)
        c.fall([(*q, level + 3.8), (*polar(3.2, k * TAU / 6, *market), level + 2.9), (*polar(3.7, k * TAU / 6, *market), level + 0.9)], 0.35, lift=0.0, spray=False)
    for x, y, r in ((-318, 10, 11), (196, -100, 12)):
        domed(c, x, y, r)
    for _ in range(26):
        x, y = polar(rng.uniform(9.5, 21), rng.uniform(0, TAU), *market)
        cloth = ((0.45, 0.10, 0.06), (0.10, 0.12, 0.17), (0.58, 0.42, 0.14), (0.62, 0.56, 0.44))[rng.integers(4)]
        z, a = c.at(x, y), rng.uniform(0, 3)
        c.box(x, y, a, 3.6, 2.6, z + 2.6, z + 2.8, cloth, PLASTER)
        c.box(x, y, a, 2.8, 1.2, z - 1, z + 1, OAK, TIMBER)
    ok = lambda x, y, half: bool(inside(x, y, TOWN)) and gap(x, y, WALL)[0] > half + 7 and float(inland(x, y)) > half + 9 and float(headland(x, y)) < 0.02

    def home(x, y, a, l, w):
        flat_house(c, x, y, a, l, w * 1.12)

    # The main streets first, then the lanes that climb between them.
    c.settle([*STREETS, *LANES], ok, home, size=(10, 17), aspect=(0.66, 0.85), setback=2.8, spacing=(0.1, 1.6), skip=0.05, placed=placed)
    for _ in range(420):
        x, y = rng.uniform(-430, 400), rng.uniform(-260, 190)
        if ok(x, y, -5) and all(math.hypot(x - u, y - v) > m + 1.6 for u, v, m in placed) and min(gap(x, y, s)[0] for s in (*STREETS, *LANES)) > 4.4:
            palm(c, x, y, rng.uniform(6, 11))
    for _ in range(460):
        x, y = rng.uniform(-1000, 1000), rng.uniform(-1000, 200)
        z = c.at(x, y)
        if 3 < z < 90 and not inside(x, y, TOWN) and gap(x, y, WALL)[0] > 16 and noise(x, y, 90) > 0.05 and abs(x + 40) > 40:
            if rng.random() < 0.45:
                palm(c, x, y, rng.uniform(6, 11))
            else:
                c.blob(x, y, z + 1, rng.uniform(1.6, 3.2), c.tint((0.12, 0.14, 0.055), 0.3), LEAVES, 0.8, rings=3, sides=6)
    fleet(c)
    townsfolk(c, market)
    c.reach = 14
    return c


def domed(c, x, y, r):
    """A hall under a low dome, a landmark among the flat roofs."""
    z = c.at(x, y)
    c.box(x, y, 0.4, r * 2.1, r * 2.1, z - 6, z + 9, PALE_, ASHLAR)
    c.lathe(x, y, [(r * 0.86, z + 9), (r * 0.86, z + 13)], PALE_, ASHLAR, 20)
    c.dome(x, y, z + 13, r * 0.86, (0.10, 0.24, 0.25), PLASTER, 0.9, 20)
    for k in range(4):
        a = 0.4 + k * math.pi / 2
        c.window(*polar(r * 1.05, a, x, y), z + 1, a, 3, 6, out=0.2)


def palm(c, x, y, h):
    z = c.at(x, y)
    a = c.rng.uniform(0, TAU)
    top = (*polar(0.14 * h, a, x, y), z + h)
    c.tube([(x, y, z - 0.4), (*polar(0.04 * h, a, x, y), z + 0.5 * h), top], 0.26, (0.26, 0.19, 0.12), TIMBER, 5, 0.17)
    green = c.tint((0.10, 0.155, 0.045), 0.25)
    for k in range(9):
        b = a + k * TAU / 9 + c.rng.uniform(-0.2, 0.2)
        reach = 0.36 * h + 0.6
        side = np.array([*polar(0.42, b + math.pi / 2), 0])
        t = np.linspace(0, 1, 5)
        mid = np.column_stack([top[0] + t * reach * math.cos(b), top[1] + t * reach * math.sin(b), top[2] + reach * (0.55 * t - 1.05 * t**2)])
        wide = np.array([0.3, 1, 1, 0.75, 0.05])[:, None]
        g = np.stack([mid - side * wide - (0, 0, 0.2), mid, mid + side * wide - (0, 0, 0.2)], 1)
        c.surface(g, green, LEAVES)
        c.surface(g[:, ::-1], np.asarray(green) * 0.7, LEAVES)


def flat_house(c, x, y, a, l, w):
    """A house with a flat roof behind a parapet."""
    rng = c.rng
    z = c.at(x, y)
    h = rng.choice([4.4, 7.4, 7.4, 10.6])
    tone = c.tint(WALLS[rng.integers(4)], 0.12)
    p = c.corners(x, y, a, l, w)
    c.prism(p, z - 3, z + h + 0.9, tone, PLASTER, top=False)
    q = c.corners(x, y, a, l - 0.7, w - 0.7)
    c.face([(*v, z + h) for v in q], np.asarray(tone) * 0.85, PLASTER)
    for i in range(4):
        u, v = i, (i + 1) % 4
        c.quads([(*p[u], z + h + 0.9), (*p[v], z + h + 0.9), (*q[v], z + h + 0.9), (*q[u], z + h + 0.9)], tone, PLASTER)
        c.quads([(*q[v], z + h), (*q[u], z + h), (*q[u], z + h + 0.9), (*q[v], z + h + 0.9)], tone, PLASTER)
        m, d = (p[u] + p[v]) / 2, p[v] - p[u]
        run = np.linalg.norm(d)
        out = math.atan2(d[1], d[0]) - math.pi / 2
        for level in np.arange(1.2, h - 1.6, 3.1):
            n = max(1, int(run / 3.4))
            for k in range(n):
                if rng.random() < 0.7:
                    s = (k + 0.5) / n - 0.5
                    c.window(*(m + d * s), z + level, out, 0.8, 1.5, frame=0.14)
        if i == 0:
            c.window(*(m + d * 0.12), z, out, 1.2, 2.3, color=((0.10, 0.20, 0.22), (0.24, 0.11, 0.05), (0.14, 0.09, 0.05))[rng.integers(3)])
    pick = rng.random()
    if pick < 0.14:
        r = w * 0.36
        c.lathe(x, y, [(r, z + h - 0.2), (r, z + h + 1.6)], tone, PLASTER, 14)
        c.dome(x, y, z + h + 1.6, r, ((0.62, 0.55, 0.42), (0.10, 0.24, 0.25))[rng.integers(2)], PLASTER, 0.95, 14)
    elif pick < 0.42:
        # An awning on poles.
        u = polar(l * 0.16, a, x, y)
        cloth = ((0.45, 0.10, 0.06), (0.10, 0.12, 0.17), (0.58, 0.42, 0.14), (0.62, 0.56, 0.44))[rng.integers(4)]
        for s in (-1, 1):
            for t in (-1, 1):
                c.box(*polar(t * w * 0.28, a + math.pi / 2, *polar(s * l * 0.19, a, *u)), a, 0.12, 0.12, z + h, z + h + 2.4, OAK, TIMBER)
        c.box(*u, a, l * 0.42, w * 0.62, z + h + 2.35, z + h + 2.5, cloth, PLASTER)
        f = [(*v, z + h + 2.35) for v in c.corners(*u, a, l * 0.42, w * 0.62)]
        c.quads(f[::-1], np.asarray(cloth) * 0.6, PLASTER)
    elif pick < 0.7:
        c.box(*polar(l * 0.26, a, x, y), a, l * 0.36, w * 0.8, z + h, z + h + 2.8, tone, PLASTER)


def townsfolk(c, market):
    """Traders and horses at the market, crews and guards on the piers."""
    rng = np.random.default_rng(425)
    robes = ((0.55, 0.12, 0.06), (0.62, 0.55, 0.42), (0.50, 0.33, 0.10), (0.10, 0.12, 0.17), (0.34, 0.18, 0.09), (0.70, 0.66, 0.56))
    skins = ((0.30, 0.19, 0.12), (0.22, 0.135, 0.085), (0.38, 0.25, 0.17))
    spots = []
    for line in STREETS:
        run = np.hypot(*np.diff(line, axis=0).T).sum()
        spots += [s for s in strewn(c, rng, line, int(run / 9), 2.4) if inside(*s[:2], TOWN)]
    for line in LANES:
        spots += [s for s in strewn(c, rng, line, 8, 1.6) if inside(*s[:2], TOWN)]
    for _ in range(90):
        q = polar(rng.uniform(7.4, 21), rng.uniform(0, TAU), *market)
        spots.append((*q, rng.uniform(0, TAU), c.at(*q) + (0.82 if math.dist(q, market) < 15 else 0.05)))
    for k in PIERS:
        p, a = pier(k)
        for _ in range(13):
            q = polar(rng.uniform(-2.8, 2.8), a + math.pi / 2, *polar(rng.uniform(3, 62), a, *p))
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.4), 6.42))
    for k, (x, y, a, z) in enumerate(spots):
        with c.spare(k % 3 > 0):
            person(c, x, y, z, a, rng.uniform(1.6, 1.88), c.tint(robes[int(rng.integers(6))], 0.15), robes[int(rng.integers(6))] if rng.random() < 0.5 else DARK, skins[int(rng.integers(3))])
    for k in PIERS:
        p, a = pier(k)
        for s in (-1, 1):
            warrior(c, *polar(s * 5.2, a + math.pi / 2, *polar(-2.5, a, *p)), 7.05, a + math.pi, rng, (0.10, 0.03, 0.025), helm=(0.45, 0.36, 0.16), face=(0.05, 0.045, 0.045))
    for u, v, a in ((17, 9, 0.4), (19, 4, 0.8), (-18, -8, 2.0), (-20, -3, 1.6)):
        q = (market[0] + u, market[1] + v)
        beast(c, *q, c.at(*q) + 0.1, a, 1.5, "horse", rng, ((0.30, 0.19, 0.10), (0.12, 0.075, 0.05))[int(rng.integers(2))], graze=False)


def pier(k):
    """The foot of a pier on the quay and its bearing over the water."""
    line = SHORE[(SHORE[:, 1] < 70) & (np.abs(SHORE[:, 0]) < 290)]
    i = int(k * (len(line) - 1))
    d = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
    return line[i], math.atan2(d[0], -d[1])


PIERS = (0.13, 0.25, 0.37, 0.49, 0.61, 0.73, 0.86)


def harbour(c):
    quay = SHORE[(SHORE[:, 0] > -400) & (SHORE[:, 0] < 215) & (SHORE[:, 1] < 186)]
    quay = quay[: int(np.argmax(quay[:, 1] * (quay[:, 0] > 150) > 104)) or None]
    c.wall(quay[::-1], -10, np.full(len(quay), 7.0), 5, PALE_, merlons=0, batter=0.02)
    # One long mole from the western shore shields the bay.
    mole = spline([(-404, 184), (-330, 236), (-210, 262), (-80, 256), (26, 224)], 6)
    c.wall(mole, -10, np.full(len(mole), 8.6), 13, PALE_, merlons=3, batter=0.03, both=True)
    x, y = 32, 221
    c.prism(c.corners(x, y, 0.3, 32, 32), -10, 10, PALE_, ASHLAR, taper=0.94)
    c.prism(c.corners(x, y, 0.3, 21, 21), 10, 40, PALE_, ASHLAR, taper=0.86)
    c.prism(c.corners(x, y, 0.3, 21.5, 21.5), 40, 42.5, PALE_)
    c.lathe(x, y, [(6.5, 42), (5.4, 54), (7, 55), (0, 55)], PALE_, ASHLAR, 12)
    c.blob(x, y, 56.8, 2.4, (0.75, 0.28, 0.05), GLOW, 1.7, 0.3, 4, 7, base=-0.6)
    for k in range(4):
        a = 0.3 + k * math.pi / 2
        for z in (14, 25):
            c.window(*polar(10.4 - 0.06 * (z - 10), a, x, y), z, a, 1.4, 4, out=0.35)
    for k in PIERS:
        p, a = pier(k)
        m = polar(32, a, *p)
        c.box(*m, a, 66, 7.5, 4.6, 6.4, (0.34, 0.25, 0.15), TIMBER)
        for d in np.arange(-26, 32, 9):
            for side in (-3.6, 3.6):
                c.lathe(*polar(side, a + math.pi / 2, *polar(d, a, *m)), [(0.5, -8), (0.42, 8), (0, 8.4)], OAK, TIMBER, 6)


def square_tower(c, x, y, a, size, z0, z1, color, taper=0.88, spikes=False):
    """A battered four-sided tower with a heavy parapet."""
    c.prism(c.corners(x, y, a, size, size), z0, z1, color, ASHLAR, taper=taper)
    top = size * taper + 2.2
    c.prism(c.corners(x, y, a, top - 1.6, top - 1.6), z1 - 2.4, z1, color, ASHLAR, taper=top / (top - 1.6))
    c.prism(c.corners(x, y, a, top, top), z1, z1 + 1.2, color)
    for k in range(4):
        b = a + k * math.pi / 2
        n = max(2, round(top / 4))
        for t in (np.arange(n) + 0.5) / n - 0.5:
            q = polar(t * top, b + math.pi / 2, *polar(top / 2 - 0.6, b, x, y))
            c.box(*q, b, 1.2, top / n * 0.55, z1 + 1.2, z1 + 3, color)
        if spikes:
            c.lathe(*polar(top * 0.66, b + math.pi / 4, x, y), [(1.1, z1), (0, z1 + 10)], color, ASHLAR, 4, flat=True)
        for z in np.arange(z1 - 9, max(z0 + 8, z1 - 40), -11):
            half = size / 2 * (1 - (1 - taper) * (z - z0) / (z1 - z0))
            c.window(*polar(half, b, x, y), z, b, 1.2, 3.8, out=0.35)


def walls(c):
    line = dense(WALL, 6)
    run = []
    for p in [*line, None]:
        if p is not None and np.linalg.norm(p - GATE) > 9:
            run.append(p)
            continue
        if len(run) > 2:
            q = np.array(run)
            z = c.height(q[:, 0], q[:, 1])
            z = np.convolve(np.pad(np.maximum(z, 3), 3, mode="edge"), np.ones(7) / 7, "valid")
            c.wall(q, z - 14, z + 15, 6, PALE_, batter=0.09, merlons=3, tall=1.5)
        run = []
    for i, p in enumerate(WALL):
        a = math.atan2(*(WALL[min(i + 1, len(WALL) - 1)] - WALL[max(i - 1, 0)])[::-1])
        if i != 4:
            z = max(c.at(*p), 3)
            square_tower(c, *p, a, 20, z - 15, z + 27, PALE_)
    a = math.atan2(*(WALL[5] - WALL[3])[::-1])
    z = c.at(*GATE)
    c.arch(*GATE, a - math.pi / 2, 8, 12, 13, 20, 20, z - 0.4, PALE_, door=OAK)
    for side in (-1, 1):
        q = polar(side * 17, a, *GATE)
        square_tower(c, *q, a, 15, z - 12, z + 31, PALE_)


def citadel(c):
    """The Numenorean fort on the headland, long and low, with the black towers of later lords."""
    z = 39.0
    ring = spline([(222, 152), (216, 232), (262, 288), (330, 280), (352, 214), (330, 146), (276, 128), (222, 152)], 6)[::-1]
    if not turns_right(ring, HEAD):
        ring = ring[::-1]
    cut = np.array((276.0, 128.0))
    order = np.argmin(np.linalg.norm(ring - cut, axis=1))
    ring = np.vstack([ring[order:], ring[1:order + 1]])
    ring = ring[np.linalg.norm(ring - cut, axis=1) > 9]
    top = np.convolve(np.pad(c.height(ring[:, 0], ring[:, 1]), 3, mode="edge"), np.ones(7) / 7, "valid")
    c.wall(ring, top - 26, np.maximum(top + 11, z + 9), 5, OLD, batter=0.07, merlons=3, tall=1.4)
    g = c.at(*cut)
    c.arch(*cut, -math.pi / 2, 7, 11, 11, 18, 17, g - 0.5, OLD, door=OAK)
    for side in (-1, 1):
        square_tower(c, cut[0] + side * 16, cut[1] + 2, 0, 15, g - 14, g + 28, OLD)
    for x, y in ((222, 160), (222, 238), (346, 200)):
        square_tower(c, x, y, 0.2, 14, c.at(x, y) - 24, z + 21, OLD)
    # The old hall lies along the rock in two receding storeys.
    x, y, a = 272, 206, 1.35
    c.prism(c.corners(x, y, a, 82, 34), z - 8, z + 17, OLD, ASHLAR, taper=0.95)
    c.prism(c.corners(x, y, a, 80, 32), z + 17, z + 18.4, OLD)
    c.prism(c.corners(x, y, a, 58, 21), z + 18, z + 31, (0.58, 0.51, 0.40), ASHLAR, taper=0.95)
    c.prism(c.corners(x, y, a, 58, 21), z + 31, z + 32.6, OLD)
    for side in (-1, 1):
        for t in np.linspace(-33, 33, 8):
            c.window(*polar(t, a, *polar(side * 16.6, a + math.pi / 2, x, y)), z + 3, a + side * math.pi / 2, 3, 9, out=0.4)
        for t in np.linspace(-23, 23, 6):
            c.window(*polar(t, a, *polar(side * 10.2, a + math.pi / 2, x, y)), z + 20.5, a + side * math.pi / 2, 1.8, 6, out=0.4)
    # Buttresses, battlements and the vaulted stone roof keep the Numenorean bones of the hall.
    for l, w, low, high, n in ((82, 34, z - 8, z + 18.4, 9), (58, 21, z + 18, z + 32.6, 7)):
        for side in (-1, 1):
            for t in np.linspace(-l / 2 + 1.4, l / 2 - 1.4, n):
                q = polar(t, a, *polar(side * (w / 2 + 0.2), a + math.pi / 2, x, y))
                c.box(*q, a, 1.7, 2.6, low, high + 1.2, OLD)
                c.lathe(*q, [(1.1, high + 1.2), (0, high + 4.2)], OLD, ASHLAR, 4, flat=True, turn=a + math.pi / 4)
        c.wall(c.corners(x, y, a, l - 1, w - 1), high - 0.4, high + 0.6, 1.0, OLD, batter=0, merlons=2.2, tall=1.0, closed=True)
    v = np.linspace(0, math.pi, 13)
    rows = [np.column_stack([*[np.asarray(k) for k in zip(*(polar(t, a, *polar(8.6 * math.cos(b), a + math.pi / 2, x, y)) for b in v))], z + 32.4 + 6.4 * np.sin(v)]) for t in (-27, 27)]
    c.surface(np.stack(rows), (0.20, 0.235, 0.235), TILES)
    for row, turn in zip(rows, (1, -1)):
        c.face(row[::turn], OLD, ASHLAR)
    for end in (-1, 1):
        q = polar(end * 41, a, x, y)
        c.window(*q, z + 0.4, a if end > 0 else a + math.pi, 7, 12, color=OAK, frame=0.25, out=0.4)
        for side in (-1, 1):
            m = polar(side * 9, a + math.pi / 2, *polar(end * 42.4, a, x, y))
            c.box(*m, a, 0.3, 4, z + 4, z + 15.5, (0.032, 0.030, 0.034), PLASTER)
            c.box(*polar(end * 0.06, a, *m), a, 0.3, 1.0, z + 8, z + 12.5, (0.30, 0.045, 0.030), PLASTER)
    square_tower(c, 318, 176, 0.2, 21, z - 10, z + 62, BLACK, 0.74, True)
    square_tower(c, 302, 152, 0.2, 13, z - 10, z + 38, BLACK, 0.8, True)
    c.lathe(318, 176, [(7, z + 62), (3, z + 73), (0, z + 86)], BLACK, TILES, 4, flat=True, turn=0.2)
    for u in (-6, 6):
        c.banner(276 + u, 119, g + 17, 11, (0.03, 0.03, 0.035), 0, 4)


def pillar(c):
    """The stump and the fallen drums of the white pillar of the landing."""
    x, y = 304, 262
    z = c.at(x, y)
    white = (0.74, 0.73, 0.69)
    for k in range(4):
        c.box(x, y, 0.4, 22 - 4 * k, 22 - 4 * k, z - 6, z + 1.3 * (k + 1), white, ASHLAR)
    z += 5.2
    a = np.linspace(0, TAU, 21)
    tops = z + 11 + 2.6 * np.sin(a + 1) + c.rng.uniform(-0.7, 0.7, 21)
    tops[-1] = tops[0]
    ring = lambda r, h: np.column_stack([x + r * np.cos(a), y + r * np.sin(a), np.broadcast_to(h, a.shape)])
    c.surface(np.stack([ring(4.2, z), ring(3.9, tops)]), white, ASHLAR, True)
    c.surface(np.stack([ring(3.9, tops), ring(0.1, z + 10)]), white, ASHLAR, True, flat=True)
    way = 3.05
    for k in range(4):
        q = np.array(polar(15 + 8.4 * k, way, x, y)) + c.rng.normal(0, 0.8, 2)
        b = way + c.rng.uniform(-0.25, 0.25)
        r = 3.7 - 0.14 * k
        h = c.at(*q) + r * 0.72
        e = np.array([*polar(3.6, b), 0])
        c.tube([np.array([*q, h]) - e, np.array([*q, h]) + e], r, white, ASHLAR, 16)
        for side in (-1, 1):
            n = np.array([*polar(1, b + math.pi / 2), 0])
            t = np.linspace(0, TAU, 17)[:-1] * side
            c.face([np.array([*q, h]) + side * e + r * (n * math.cos(u) + np.array([0, 0, 1]) * math.sin(u)) for u in t], white, ASHLAR)


RED_STRIPE = (0.17, 0.035, 0.025)


def fleet(c):
    dark, black = (0.125, 0.080, 0.052), (0.040, 0.037, 0.040)
    for k in PIERS:
        p, a = pier(k)
        m = polar(37, a, *p)
        for side in (-1, 1):
            q = polar(side * 11.5, a + math.pi / 2, *m)
            ship(c, *q, a, 44, dark, black, RED_STRIPE, masts=(0.06, -0.22), cabin=2.6)
            oars(c, *q, a, 44)
    for x, y, a, size in ((-40, 150, 1.2, 52), (96, 196, 1.5, 52), (60, 330, 1.9, 54), (-170, 420, 1.2, 50), (20, 560, 1.6, 50), (210, 470, 1.8, 50)):
        ship(c, x, y, a, size, dark, black, RED_STRIPE, masts=(0.06, -0.22), furled=False, cabin=3.0)
        oars(c, x, y, a, size)
    for _ in range(60):
        x, y = c.rng.uniform(-260, 190), c.rng.uniform(-40, 230)
        if float(inland(x, y)) < -14 and min(math.hypot(x - polar(37, a, *p)[0], y - polar(37, a, *p)[1]) for p, a in map(pier, PIERS)) > 40:
            c.boat(x, y, 0.3, c.rng.uniform(0, 3), c.rng.uniform(5, 9), np.asarray(OAK) * c.rng.uniform(1.3, 2.4), prow=0.12)


def oars(c, x, y, a, l):
    for u in np.linspace(-0.26, 0.26, 9):
        for side in (-1, 1):
            p = polar(side * 0.12 * l, a + math.pi / 2, *polar(u * l, a, x, y))
            q = polar(side * 0.27 * l, a + math.pi / 2, *polar((u - 0.03) * l, a, x, y))
            c.tube([(*p, 0.09 * l), (*q, 0.2)], 0.12, (0.30, 0.22, 0.13), TIMBER, 3)
