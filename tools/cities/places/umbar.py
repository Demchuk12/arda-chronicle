"""Umbar, the haven of the Corsairs on the great land-locked firth.

The Return of the King, Book V, chapters 6 and 9, and Appendix A.I(iv).
The text establishes the great cape, landlocked firth, fortress haven, quays, Corsairs
and black-sailed ships. The white pillar on the highest hill of the headland was erected
by the followers of Elendil in memory of Ar-Pharazon's landing; after Sauron's second
arising it was thrown down. This is an interpretive late Third Age scene, not a dated
reconstruction of the naval attack of 2980 or the fleet captured in 3019.
The local plan, scale, buildings, terrain and ships' individual form are conjectural.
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
                (95, -52), (170, 10), (206, 84), (196, 150), (188, 188), (203, 232), (212, 256), (252, 305), (278, 323),
                (310, 312), (335, 330), (365, 304), (374, 275), (392, 253), (377, 222), (389, 190), (366, 159), (346, 128),
                (326, 62), (400, 14), (560, 30), (900, 90), (1700, 60)], 9)
LAND = np.vstack([SHORE, [(1700, -1700), (-1700, -1700)]])
# An irregular opposite shore frames the inner haven while the deep western passage
# remains open to the firth. This is local interpretive relief, not Tolkien's surveyed map.
NORTH_SHORE = spline([(-1700, 1550), (-1260, 1430), (-900, 1170), (-620, 1060),
                      (-330, 1100), (-210, 980), (35, 840), (220, 875), (440, 1070),
                      (650, 930), (890, 790), (1210, 865), (1440, 690), (1700, 570)], 20)
NORTH_LAND = np.vstack([NORTH_SHORE, [(1700, 1900), (-1700, 1900)]])
CARGO = ((-202, -30, 28, 9), (-74, -82, 31, 11), (130, -49, 31, 10))
YARD = (-281.0, 32.0)
APPROACH = spline([(-52, -284), (-60, -350), (40, -560), (-40, -1300)], 9)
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


def terrain(x, y, noise):
    """Local terrain: the natural firth, its quay shelf and the rocky cape."""
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
    w = inland(x, y)
    town = smooth(-30, 6, np.where(inside(x, y, TOWN), 1, -1) * gap(x, y, WALL)[0])
    k = np.maximum(0, w - FIRST - STEP / 2) / STEP
    lane = np.min([gap(x, y, line)[0] for line in LANES], 0)
    treads = np.floor(k) + smooth(0.0, 0.2, k - np.floor(k)) + (k > 0) - 1
    ramp = smooth(13, 5, lane)
    terraces = 6 + 7.4 * np.minimum(np.where(k > 0, treads * (1 - ramp) + (k - 0.1) * ramp, 0), 4.6)
    open_ = 4 + 0.14 * np.clip(w, 0, 260) + 4 * noise.soft(x, y, 80) * smooth(0, 60, w)
    # Folded ridges, dry gullies and a lower fertile approach instead of a circular
    # mountain wall. The transition blends into the natural foothill shoulder.
    ridges = 0.48 + 0.34 * np.cos((x + 0.37 * y) / 190 + noise(x, y, 460))
    valley = smooth(90., 260., np.abs(x + 45 + 0.11 * (y + 300)))
    hills = smooth(280, 950, w) * (24 + 122 * ridges + 69 * noise.broken(x, y, 240, 4)) * valley
    z = open_ * (1 - town) + terraces * town + hills
    rock = 34 + 6 * smooth(125, 182, y) + 2.8 * noise.soft(x, y, 32)
    # The commemorative pillar stands on a distinct hill on the cape above the quay.
    rock += 13 * smooth(58, 0, np.hypot((x - 304) * 1.05, y - 262))
    h = headland(x, y)
    z = z * (1 - h) + rock * h
    quay = town * (y < 110)
    edge = np.where(quay > 0.5, smooth(-0.5, 2.0, w), smooth(-8, 34 - 5 * h + 5 * h * noise(x, y, 18), w))
    south = z * edge - (10 + 5 * smooth(0, 140, -w)) * (1 - edge)
    d = gap(x, y, NORTH_SHORE)[0]
    n = np.where(inside(x, y, NORTH_LAND), d, -d)
    slope = smooth(-7, 72, n)
    north = -(10 + 5 * smooth(0, 140, -n)) * (1 - slope) + slope * (
        6 + smooth(12, 270, n) * (35 + 118 * noise.broken(x, y, 390, 4)
                                 + 35 * np.cos((x - y * 0.21) / 180) ** 2))
    return np.maximum(south, north)


def build():
    c = City(2281)
    noise, rng = c.noise, c.rng
    height = lambda x, y: terrain(x, y, noise)

    def extra(x, y, z, slope):
        # Tidal shelf, rusty strata on the cape, and vegetation tracking shallow valleys.
        shore = np.minimum(np.abs(inland(x, y)), gap(x, y, NORTH_SHORE)[0])
        yield smooth(18, 2, shore) * smooth(-1, 0.3, z) * smooth(0.5, 0.20, slope), (0.43, 0.35, 0.23), SOIL
        bands = (0.5 + 0.5 * np.sin(z * .67 + noise(x, y, 22) * 2.5))
        yield smooth(0.22, 0.6, slope) * (headland(x, y) > 0.01) * (0.55 + 0.45 * bands), (0.34, 0.265, 0.18), ROCK
        town = inside(x, y, TOWN) & (headland(x, y) < 0.4)
        valley = smooth(340, 50, np.abs(x + 45 + 0.11 * (y + 300)))
        fertile = smooth(-0.3, 0.6, noise(x, y, 60) + 0.4) * smooth(0.6, 0.2, slope)
        yield fertile * (0.42 + valley * 0.55) * smooth(0, 14, z) * ~town, (0.165, 0.20, 0.075), GRASS
        yield 0.8 * town, (0.52, 0.44, 0.31), PAVING
        yield 0.7 * town * smooth(0.5, 0.9, slope), (0.47, 0.38, 0.26), ASHLAR

    far = np.concatenate([np.arange(-1600, -900, 60), np.arange(-900, -480, 30)])
    grid = np.concatenate([far, np.arange(-474, 475, 6.2), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.34, 0.28, 0.17), (0.34, 0.255, 0.17), extra=extra),
             loose=lambda x, y: ~inside(x, y, TOWN) & (gap(x, y, SHORE)[0] > 25)
             & (gap(x, y, NORTH_SHORE)[0] > 25))
    c.sea(np.arange(-1600, 1601, 100), np.arange(-200, 1601, 100), 0.0, (0.021, 0.090, 0.100))
    for line in [*STREETS, *LANES]:
        c.road(line, 6.4, (0.56, 0.48, 0.34), lift=0.4)
    c.road(APPROACH, 6.4, (0.50, 0.41, 0.27), GRASS, lift=0.3)
    harbour(c)
    warehouses(c)
    walls(c)
    citadel(c)
    pillar(c)
    scree(c)
    market = (-78, -118)
    placed = [(*market, 24), (-318, 10, 17), (196, -100, 17), (*YARD, 28), *((x, y, l*.58) for x,y,l,w in CARGO)]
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
    foreland(c)
    fleet(c)
    townsfolk(c, market)
    c.reach = 16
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
    if rng.random() < .24:
        c.house(x, y, a, l, w, z, rng.uniform(4.0, 6.8), rise=rng.uniform(1.6, 2.9),
                roof=c.tint((.30,.19,.11),.25), color=c.tint(WALLS[rng.integers(4)],.14),
                kind=PLASTER, hip=.4, eaves=.35, chimney=0, sunk=3)
        for u in (-l*.25,l*.25):
            q=polar(u,a,*polar(w/2,a+math.pi/2,x,y))
            c.window(*q,z+1.2,a+math.pi/2,1.0,1.35,out=.2)
        return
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
    for k, length, width, deck in PIERS:
        p, a = pier(k)
        for _ in range(12):
            u = rng.uniform(6, length - 4)
            q = polar(rng.uniform(-width*.35, width*.35), a + math.pi / 2, *polar(u, a, *p))
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.4), pier_level(u, deck) + .04))
    for k, (x, y, a, z) in enumerate(spots):
        with c.spare(k % 3 > 0):
            person(c, x, y, z, a, rng.uniform(1.6, 1.88), c.tint(robes[int(rng.integers(6))], 0.15), robes[int(rng.integers(6))] if rng.random() < 0.5 else DARK, skins[int(rng.integers(3))])
    for k, length, width, deck in PIERS:
        p, a = pier(k)
        for s in (-1, 1):
            warrior(c, *polar(s * width*.40, a + math.pi / 2, *polar(-2.5, a, *p)), 6.05, a + math.pi, rng, (0.10, 0.03, 0.025), helm=(0.45, 0.36, 0.16), face=(0.05, 0.045, 0.045))
    for u, v, a in ((17, 9, 0.4), (19, 4, 0.8), (-18, -8, 2.0), (-20, -3, 1.6)):
        q = (market[0] + u, market[1] + v)
        beast(c, *q, c.at(*q) + 0.1, a, 1.5, "horse", rng, ((0.30, 0.19, 0.10), (0.12, 0.075, 0.05))[int(rng.integers(2))], graze=False)


def pier(k):
    """The foot of a pier on the quay and its bearing over the water."""
    line = SHORE[(SHORE[:, 1] < 70) & (np.abs(SHORE[:, 0]) < 290)]
    i = int(k * (len(line) - 1))
    d = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
    return line[i], math.atan2(d[0], -d[1])


# Not seven identical radial piers: five wharfs with distinct dimensions and
# usable low deck heights. Mooring positions reference these same dimensions.
PIERS = ((0.13, 75., 12., 2.8), (0.31, 81., 13., 3.1), (0.49, 92., 14., 3.0),
         (0.68, 78., 11., 2.7), (0.86, 74., 10., 2.6))
QUAY_LEVEL = 6.0
RAMP_LENGTH = 24.
MOLE = spline([(-404, 184), (-345, 240), (-270, 275), (-165, 281), (-68, 258), (26, 224)], 6)


def pier_level(u, deck):
    return QUAY_LEVEL + (deck - QUAY_LEVEL) * np.clip(np.asarray(u) / RAMP_LENGTH, 0, 1)


def moorings():
    """(centre, heading, hull length, pier side): the decks align with the low wharf."""
    for index, (k, length, width, deck) in enumerate(PIERS):
        p, a = pier(k)
        for j, side in enumerate((-1, 1)):
            l = ((35, 42), (45, 38), (49, 45), (35, 41), (31, 37))[index][j]
            # Leave a gangway-sized water gap between the hull rail and the wharf.
            q = polar(side * (width / 2 + l * .145 + 1.6), a + math.pi / 2, *polar(length * .61, a, *p))
            yield q, a, l, side, (p, length, width, deck)


def plank(c, a, b, width, za, zb, tone, kind=TIMBER):
    a, b = np.asarray(a), np.asarray(b)
    d = b - a
    side = np.array((-d[1], d[0])) / np.linalg.norm(d) * width / 2
    g = [(*(a - side), za), (*(b - side), zb), (*(b + side), zb), (*(a + side), za)]
    c.quads(g, tone, kind)
    c.quads([(x, y, z - .42) for x, y, z in g[::-1]], tone, kind)
    for i in range(4):
        j = (i + 1) % 4
        u, v = g[i], g[j]
        c.quads([(u[0], u[1], u[2] - .42), (v[0], v[1], v[2] - .42), v, u], tone, kind)


def harbour(c):
    quay = SHORE[(SHORE[:, 0] > -400) & (SHORE[:, 0] < 215) & (SHORE[:, 1] < 186)]
    quay = quay[: int(np.argmax(quay[:, 1] * (quay[:, 0] > 150) > 104)) or None]
    # Stone quay, weathered tidal base, wide service promenade and openings at ramps.
    for a, b in zip(quay[:-1], quay[1:]):
        m = (a + b) / 2
        angle = math.atan2(*(b-a)[::-1])
        length = np.linalg.norm(b-a)
        c.box(*m, angle, length + .8, 6.4, -10, QUAY_LEVEL, PALE_, ASHLAR, top_kind=PAVING)
        c.box(*m, angle, length + .7, 6.7, -1.8, .25, (0.30, 0.295, 0.235), ASHLAR)
    walk = quay + 6 * np.column_stack([np.sin(np.arctan2(*np.gradient(quay, axis=0).T[::-1])),
                                       -np.cos(np.arctan2(*np.gradient(quay, axis=0).T[::-1]))])
    c.road(walk, 8., (0.48, 0.41, 0.31), PAVING, lift=.23)
    # A single broad breakwater screens the inner naval basin, with an actual unblocked
    # entrance east of the lighthouse. Tumbled stones break the wave at the outer foot.
    c.wall(MOLE, -10, np.full(len(MOLE), 7.1), 13, PALE_, merlons=0, batter=0.09, both=True)
    for i, q in enumerate(MOLE[::2]):
        d = MOLE[min(2*i+1, len(MOLE)-1)] - MOLE[max(2*i-1,0)]
        a = math.atan2(d[1],d[0]) + math.pi/2
        for side in (1, -1):
            pt = polar(side*c.rng.uniform(7.7,12.6),a,*q)
            r = c.rng.uniform(2.1,4.0)
            c.blob(*pt, c.rng.uniform(-1.8,.2), r, c.tint((.29,.26,.22),.18), ROCK, c.rng.uniform(.45,.7), rings=3, sides=7)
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
    for k, length, width, deck in PIERS:
        p, a = pier(k)
        # Twenty-four metre approach and sloping deck; the working berth is close
        # to the ships' deck, so a gangplank is now possible rather than a 4m drop.
        for u,v in ((-3,0),(0,RAMP_LENGTH),(RAMP_LENGTH,length)):
            plank(c, polar(u,a,*p), polar(v,a,*p), width, pier_level(u,deck), pier_level(v,deck), (.36,.27,.17))
        for u in np.arange(3, length, 8):
            for side in (-1, 1):
                q = polar(side * (width/2-.45), a + math.pi / 2, *polar(u, a, *p))
                z = pier_level(u,deck)
                c.lathe(*q, [(0.52,-10),(0.44,z+.8),(0,z+.95)], OAK, TIMBER, 7)
            # Cross bracing under the deck stacks, not an unsupported floating slab.
            if u > RAMP_LENGTH:
                for side in (-1,1):
                    s = polar(side*(width/2-.5), a+math.pi/2,*polar(u,a,*p))
                    t = polar(-side*(width/2-.5), a+math.pi/2,*polar(u,a,*p))
                    c.tube([(*s,-1.2),(*t,deck-.8)],.18,OAK,TIMBER,4)
        # Cargo piles and capstans at the ends, leaving a middle working lane clear.
        for side in (-1,1):
            q = polar(side*(width/2-1.1),a+math.pi/2,*polar(length-3,a,*p))
            c.lathe(*q,[(.40,deck),(.32,deck+1.25),(.52,deck+1.4),(0,deck+1.4)],(.22,.20,.16),TIMBER,9)
            for u in (length*.33,length*.8):
                q = polar(side*(width/2-1.35),a+math.pi/2,*polar(u,a,*p))
                crate(c,*q,a,pier_level(u,deck),1.45)
    # Quay stairs and short service landings for small boats between the deep berths.
    for k in (.22,.40,.61,.78):
        p,a=pier(k)
        c.stairs(*polar(12,a,*p),a+math.pi,3.2,1.0,6.0,11.0,PALE_,steps=13)
        c.box(*polar(14,a,*p),a,5,4.4,-4,1.0,PALE_,ASHLAR,top_kind=PAVING)


def crate(c,x,y,a,z,size=1.2):
    c.box(x,y,a,size,size,z,z+size*.8,(.33,.24,.13),TIMBER)
    if size>1:
        for d in (-.32,.32):
            q=polar(size*d,a,x,y)
            c.box(*q,a,size*.13,size*.99,z+size*.8,z+size*.85,(.19,.13,.07),TIMBER)


def warehouses(c):
    """Port sheds in varied sizes; a working boat slip with beams and hoists."""
    for i,(x,y,l,w) in enumerate(CARGO):
        idx=np.argmin(np.linalg.norm(SHORE-(x,y),axis=1))
        d=SHORE[min(idx+1,len(SHORE)-1)]-SHORE[max(idx-1,0)]
        a=math.atan2(d[1],d[0])
        z=c.at(x,y)
        stone=c.tint(PALE_,.12)
        c.house(x,y,a,l,w,z,5.1+i*.6,rise=2.5,roof=(.24,.22,.16),color=stone,kind=ASHLAR,hip=.25,eaves=.45,sunk=3,chimney=0)
        for u in np.linspace(-l*.34,l*.34,4):
            q=polar(u,a,*polar(w*.5,a+math.pi/2,x,y))
            c.window(*q,z+.15,a+math.pi/2,3.25,3.5,color=OAK,out=.23)
        # Goods are grouped beneath awnings, not scattered in the navigation lane.
        for u in (-l*.36,-l*.19,l*.28):
            q=polar(u,a,*polar(w*.5+2,a+math.pi/2,x,y))
            crate(c,*q,a,c.at(*q)+.12,1.35)
            if i!=1:
                c.lathe(*polar(1.8,a,*q),[(.54,c.at(*q)),(.64,c.at(*q)+.45),
                        (.53,c.at(*q)+1.15),(0,c.at(*q)+1.15)],OAK,TIMBER,8)
    p,a=pier(.035)
    # Two timber slipways run to the water, long enough to haul shallow craft.
    for side in (-1,1):
        base=polar(side*7.3,a+math.pi/2,*p)
        b=polar(-18,a,*base); m=polar(3.5,a,*base); t=polar(36,a,*base)
        plank(c,b,m,5.3,6.15,6.15,(.29,.215,.13))
        plank(c,m,t,5.3,6.15,-1.60,(.29,.215,.13))
        for u in np.arange(-15,36,3.2):
            q=polar(u,a,*base)
            h=6.15-max(0,u-3.5)*7.75/32.5
            c.box(*q,a,1.0,5.4,h-.18,h+.17,OAK,TIMBER)
        for u in (-17,-9):
            for s in (-1,1):
                q=polar(s*3.2,a+math.pi/2,*polar(u,a,*base))
                c.box(*q,a,.55,.55,c.at(*q)-1,14.5,OAK,TIMBER)
            q=polar(u,a,*base)
            c.box(*q,a,.55,7.1,14.1,14.65,OAK,TIMBER)
    # Timber stock and one repairable shallow boat on the landward end of the slip.
    q=polar(-10,a,*polar(-7.3,a+math.pi/2,*p))
    # Hull resting on wooden trestles; the underside meets the cradle.
    c.boat(*q,7.12,a,11.0,(.29,.18,.095),prow=.12)
    for u in (-3.4, 3.4):
        b=polar(u,a,*q)
        c.box(*b,a,.42,3.4,6.15,6.85,OAK,TIMBER)
        for side in (-1,1):
            t=polar(side*1.1,a+math.pi/2,*b)
            c.tube([(*t,6.18),(*polar(-side*.60,a+math.pi/2,*t),7.05)],.16,OAK,TIMBER,4)
    for row in range(3):
        q=polar(-6-2*row,a+math.pi/2,*polar(-28,a,*p))
        for u in (-5,0,5):
            t=polar(u,a,*q)
            z=c.at(*t)
            c.tube([(*polar(-4.3,a,*t),z+.17),(*polar(4.3,a,*t),z+.17)],.22,OAK,TIMBER,7)


def scree(c):
    # Natural talus at the foot of the cape, broken by the sea into beds of
    # differently sized boulders. Keep the navigation corridor clear.
    rng=np.random.default_rng(1439)
    for q in SHORE[(SHORE[:,0]>201)&(SHORE[:,0]<425)&(SHORE[:,1]>128)][::2]:
        for _ in range(3):
            x,y=q+rng.normal(0,5,2)
            z=c.at(x,y)
            if -2.5<z<9 and x>205:
                r=rng.uniform(1.3,5.7)
                c.blob(x,y,z+r*.13,r,c.tint((.32,.25,.18),.26),ROCK,rng.uniform(.44,.84),rings=3,sides=8)


def foreland(c):
    """Cultivated orchards, paths and small farm enclosures on the sheltered approach."""
    # Original scale reconstruction: clustered planting follows the dry valley and
    # leaves the principal road from the city gate open.
    for ix,(x,y,w,l,a) in enumerate(((-155,-440,62,90,.08),(122,-480,82,108,-.18),
                                      (-198,-605,69,102,.13),(166,-650,76,96,-.14),
                                      (-93,-805,46,87,.15),(92,-870,51,82,.28))):
        border=c.corners(x,y,a,l,w)
        line=np.vstack([border,border[0]])
        z=c.height(line[:,0],line[:,1])
        c.wall(line,z-.45,z+1.0,.55,(.40,.32,.22),batter=.04,merlons=0,closed=True,course=False)
        for d in np.arange(-l/2+5,l/2-3,9):
            for side in np.arange(-w/2+5,w/2-3,11):
                q=polar(side,a+math.pi/2,*polar(d,a,x,y))
                if ix%2==0:
                    palm(c,*q,c.rng.uniform(4.8,8.0))
                else:
                    zz=c.at(*q)
                    c.blob(*q,zz+1.3,2.3,c.tint((.15,.185,.085),.21),LEAVES,.75,rings=4,sides=7)
        q=polar(l/2-8,a,*polar(w/2+8,a+math.pi/2,x,y))
        c.house(*q,a,10,7,c.at(*q),3.3,rise=1.4,roof=(.34,.20,.105),
                color=(.54,.43,.31),kind=PLASTER,hip=.3,eaves=.35,chimney=0)
        nearest=APPROACH[np.argmin(np.linalg.norm(APPROACH-q,axis=1))]
        c.road(dense([nearest,q],7),3.6,(.36,.29,.19),SOIL,lift=.18)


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
    square_tower(c, 318, 176, 0.2, 21, z - 10, z + 53, (0.22, .20, .18), 0.78, False)
    square_tower(c, 302, 152, 0.2, 13, z - 10, z + 34, (0.26, .23, .20), 0.8, False)
    c.lathe(318, 176, [(7.5, z + 53), (6.5, z + 55), (0, z + 65)], (0.13,.125,.115), TILES, 4, flat=True, turn=0.2)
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
    # Large Corsair ships have black sails and oars; the berthed vessels have the
    # sails furled and oars shipped rather than fouling the wharf.
    for q,a,l,side,(p,length,width,deck) in moorings():
        merchant=l<37
        color=(.29,.19,.11) if merchant else dark
        sail=(.48,.42,.32) if merchant else black
        ship(c,*q,a,l,color,sail,RED_STRIPE if not merchant else None,
             masts=(0.06,-.22) if l>38 else (0.04,),cabin=2.0 if merchant else 2.6)
        centre=polar(length*.61,a,*p)
        q1=polar(side*width/2,a+math.pi/2,*centre)
        q2=polar(-side*l*.135,a+math.pi/2,*q)
        plank(c,q1,q2,1.35,deck+.03,.4+.05*l+.04,(.37,.28,.17))
        # Bow and stern mooring warps reach bollards on the wharf.
        for forward in (-.32,.32):
            s=polar(forward*l,a,*q)
            t=polar(side*(width/2-.4),a+math.pi/2,*polar(length*.61+forward*l,a,*p))
            c.tube([(*s,.4+.08*l),(*np.mean([s,t],axis=0),deck-.55),(*t,deck+.65)],.048,(.17,.13,.08),TIMBER,4)
    for x,y,a,size in ((-45,135,1.07,52),(104,198,1.55,52),(83,353,2.4,54),
                        (-201,410,2.8,47),(-29,555,1.6,49),(237,455,1.8,50),
                        (520,617,2.6,45),(-512,616,2.72,47),(-775,800,2.8,44)):
        ship(c,x,y,a,size,dark,black,RED_STRIPE,masts=(0.06,-.22),furled=False,cabin=2.6)
        oars(c,x,y,a,size)
    for k in (.22,.40,.61,.78):
        p,a=pier(k)
        for side in (-1,1):
            q=polar(side*6,a+math.pi/2,*polar(19,a,*p))
            c.boat(*q,.3,a,6.4 if side>0 else 8.2,(.34,.23,.12),prow=.12)


def oars(c, x, y, a, l):
    for u in np.linspace(-0.26, 0.26, 9):
        for side in (-1, 1):
            p = polar(side * 0.12 * l, a + math.pi / 2, *polar(u * l, a, x, y))
            q = polar(side * 0.27 * l, a + math.pi / 2, *polar((u - 0.03) * l, a, x, y))
            c.tube([(*p, 0.09 * l), (*q, 0.2)], 0.12, (0.30, 0.22, 0.13), TIMBER, 3)
