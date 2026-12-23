"""Gondolin on the hill of Amon Gwareth in the plain of Tumladen.

The Silmarillion, chapters 13, 15, 16 and 23, and Unfinished Tales, part one, chapter 1. A level
green valley in a ring of mountains, a hill of stone in its midst, high white walls, the tall Tower
of the King, fountains, images of the Two Trees in gold and silver, and the black precipice of
Caragdur on the north side. The books give no plan. Ours follows the rock: a crooked brow, three
shelves of stone that climb to a crag in the north-east, and the King's house on the crag.
"""

import math

import numpy as np

import elven
from kit import *

BROW = spline([(-112, -186), (10, -216), (120, -188), (196, -118), (292, -84), (322, 34), (276, 160), (168, 214), (66, 184), (6, 112), (-86, 128), (-196, 152), (-300, 88), (-318, -34), (-236, -92), (-196, -168)], 6, closed=True)
SHELVES = (44.0, 68.0, 106.0)
GATE = (-112.0, -186.0)
SOUTH = -math.pi / 2
CRAG = (196.0, 92.0)
NEEDLE = (-26.0, 262.0)
WAY = spline([GATE, (-104, -130), (-60, -84), (6, -72), (74, -96), (130, -62), (150, -6), (128, 40), (150, 80), CRAG], 4)
STREETS = [
    WAY,
    spline([(-104, -130), (-170, -110), (-220, -40), (-226, 30), (-180, 96)], 5),
    spline([(-172, -108), (-140, -50), (-136, 20), (-96, 92)], 5),
    spline([(-226, 30), (-136, 20)], 5),
    spline([(6, -72), (-10, 0), (-34, 60), (-96, 92)], 5),
    spline([(-10, 0), (60, 4), (74, 70), (60, 140)], 5),
    spline([(-60, -84), (-20, -140), (60, -164), (130, -140), (170, -90)], 5),
    spline([(60, -164), (74, -96)], 5),
    spline([(60, 4), (74, -96)], 5),
    spline([(-158, -152), (-206, -76), (-284, -22), (-274, 72), (-196, 124), (-92, 102)], 5),
    spline([(-68, -178), (10, -190), (112, -164), (184, -102)], 5),
    spline([(262, -56), (296, 36), (256, 142)], 5),
]
WHITE_ = (0.71, 0.695, 0.65)
PAVE = (0.56, 0.54, 0.49)
ROOFS = ((0.115, 0.18, 0.225), (0.15, 0.215, 0.25), (0.10, 0.165, 0.19), (0.20, 0.235, 0.25))


def build():
    c = City(510)
    # The wide valley leaves coarser steps between points, so openings stand further out.
    c.proud = 0.17
    noise, rng = c.noise, c.rng

    def level(x, y):
        """The shelves of the hill. The high way climbs from one to the next on ramps."""
        p = 0.72 * x + 0.69 * y + 16 * noise(x, y, 70) + 7 * noise(x, y, 26)
        low, middle, high = SHELVES
        z = low + (middle - low) * smooth(-62, -52, p) + (high - middle) * smooth(116, 128, p)
        d, t = gap(x, y, WAY)
        ramp = low + (middle - low) * smooth(0.18, 0.40, t) + (high - middle) * smooth(0.58, 0.93, t)
        return z + (ramp - z) * smooth(13, 7, d)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        out = np.where(inside(x, y, BROW), 0, gap(x, y, BROW)[0])
        north = smooth(-60, 60, y) * smooth(-160, -40, x)
        top = level(x, y)
        # The hill falls in crags, sheer in the north and longest towards the gate.
        foot = np.maximum(17, 58 - 34 * north + 0.35 * (top - 44) + 28 * noise(x, y, 80))
        t = smooth(foot, 3, out)
        crag = 15 * (noise.broken(x, y, 46, 4) - 0.5) * smooth(0, 14, out) * smooth(foot + 30, foot * 0.4, out)
        hill = top * t**1.25 + crag
        # A needle of rock stands apart from the precipice.
        n = np.hypot(x - NEEDLE[0], y - NEEDLE[1])
        hill = np.maximum(hill, 92 * smooth(46 + 12 * noise(x, y, 30), 11, n) ** 0.8 + 8 * (noise.broken(x, y, 24, 3) - 0.5) * smooth(11, 18, n) * smooth(50, 34, n))
        plain = 0.8 * noise.soft(x, y, 220)
        d = r + 130 * noise(x, y, 460)
        # Spurs and gullies run down from a crest of separate peaks.
        wild = noise.broken(x, y, 560, 5)
        spur = noise.broken(x + 900, y, 210, 4)
        peaks = 0.5 + 0.5 * noise(x, y, 430)
        ring = smooth(860, 1750, d) ** 1.2 * (90 + 330 * peaks + 430 * (wild - 0.3)) + 120 * (spur - 0.45) * smooth(900, 1250, d)
        talus = 26 * smooth(780, 1050, d) * (0.5 + 0.5 * noise(x, y, 160))
        return np.maximum(plain, 0) + hill + np.maximum(ring, 0) + talus

    def extra(x, y, z, slope):
        within = inside(x, y, BROW)
        out = gap(x, y, BROW)[0]
        # Caragdur is black among the grey crags.
        yield 0.93 * (~within) * smooth(20, 90, y) * smooth(60, 40, out) * smooth(0, 40, x) * (slope > 0.5), (0.035, 0.035, 0.04), ROCK
        yield 0.9 * within * smooth(0.7, 0.5, slope) * smooth(-0.55, -0.35, noise(x, y, 60)), PAVE, PAVING

    fine = np.arange(-400, 401, 6.6)
    far = np.concatenate([np.arange(-2050, -800, 40), np.arange(-800, -405, 36)])
    grid = np.concatenate([far, fine, -far[::-1]])
    c.ground(grid, grid, height, c.land((0.115, 0.165, 0.055), (0.29, 0.29, 0.28), snow=330, extra=extra, steep=(0.55, 0.95)))
    c.road(WAY, 11, (0.64, 0.62, 0.56), lift=0.45)
    for line in STREETS[1:]:
        run = []
        for a, b in zip(line, line[1:]):
            # Lanes stop at the rock between two shelves.
            if abs(c.at(*a) - c.at(*b)) < 1.6:
                run.append(a)
            else:
                if len(run) > 3:
                    c.road(np.array(run), 5.5, (0.62, 0.60, 0.54), lift=0.35)
                run = []
        if len(run) > 3:
            c.road(np.array(run), 5.5, (0.62, 0.60, 0.54), lift=0.35)

    walls(c, level)
    ascent(c)
    placed = crown(c)
    # Towers of the great houses, each of its own height.
    for k, (x, y, r, h) in enumerate(((-262, 34, 5.0, 46), (-168, -60, 4.4, 38), (-160, 70, 5.4, 60), (-58, 30, 4.6, 44), (-40, -118, 5.0, 40), (30, -20, 5.2, 58), (110, -160, 4.4, 36), (226, -76, 5.0, 44), (30, 112, 4.6, 40), (-206, 116, 4.2, 34))):
        elven.tower(c, x, y, c.at(x, y) - 1, r, h, WHITE_, ROOFS[k % 4], levels=4)
        placed.append((x, y, r * 2 + 3))
    # Halls of the lords and round halls break the rows of houses.
    for x, y, a, l, w in ((-186, 10, 1.4, 34, 12), (22, 46, 0.2, 32, 11), (30, -128, 0.3, 32, 11), (-86, -20, 1.2, 30, 11)):
        z = max(c.at(*q) for q in c.corners(x, y, a, l, w))
        elven.hall(c, x, y, a, l, w, z, 11, ROOFS[2], WHITE_, rise=12)
        placed += [(*polar(t * l, a, x, y), w * 1.05) for t in (-0.36, 0, 0.36)]
    for x, y, r in ((-258, -36, 7), (118, -112, 6.4), (-20, 82, 6)):
        elven.dome(c, x, y, c.at(x, y), r, 10, WHITE_, ROOFS[1], bays=8)
        placed.append((x, y, r * 1.6))
    for x, y in ((-120, -100), (-128, 52), (62, -34), (-216, -6), (150, -128)):
        z = c.at(x, y)
        c.lathe(x, y, [(11, z - 5), (11, z + 0.6), (0, z + 0.6)], (0.62, 0.60, 0.54), PAVING, 24)
        fountain(c, x, y, z + 0.6, 4.4, 8)
        placed.append((x, y, 12))

    def home(x, y, a, l, w):
        z = max(c.at(*p) for p in c.corners(x, y, a, l, w))
        c.box(x, y, a, l + 1, w + 1, z - 6, z + 0.5, PAVE, ASHLAR)
        elven.house(c, x, y, a, l, w, z + 0.5, rng.uniform(6.5, 12), ROOFS[rng.integers(4)], WHITE_)

    def ok(x, y, half):
        if not inside(x, y, BROW) or gap(x, y, BROW)[0] < half + 9 or math.hypot(x - CRAG[0], y - CRAG[1]) < 84 + half:
            return False
        z = [c.at(x + u, y + v) for u, v in ((7, 0), (-7, 0), (0, 7), (0, -7))]
        return max(z) - min(z) < 4 and gap(x, y, WAY)[0] > half + 6.5

    c.settle(STREETS, ok, home, size=(11, 18), aspect=(0.55, 0.7), setback=4.0, spacing=(1.2, 6), skip=0.06, placed=placed)
    clear = lambda x, y: ok(x, y, 2) and min(gap(x, y, s)[0] for s in STREETS) > 5.5 and all(math.hypot(x - u, y - v) > m + 2.5 for u, v, m in placed)
    c.spread(900, (-320, 320, -220, 210), clear, (2.6, 4.4), 0.0, color=(0.10, 0.155, 0.045), detail=1)
    c.spread(900, (-1150, 1150, -1150, 1150), lambda x, y: 420 < math.hypot(x, y) and noise(x, y, 170) > 0.25 and abs(x - GATE[0]) > 30, (5, 8.5), 0.25, detail=-1)
    c.reach = 22
    return c


def walls(c, level):
    """The white wall follows the crooked brow, up and down with the rock."""
    line = BROW if not turns_right(BROW, (0, 0)) else BROW[::-1]
    k = int(np.argmin(np.linalg.norm(line - GATE, axis=1)))
    line = np.roll(line[:-1], -k, axis=0)
    line = line[4:-3]
    foot = c.height(line[:, 0], line[:, 1])
    crest = level(line[:, 0] * 0.97, line[:, 1] * 0.97)
    crest = np.convolve(np.pad(crest, 5, "edge"), np.ones(11) / 11, "valid")
    elven.curtain(c, line, np.minimum(foot, crest) - 22, crest + 21, 5, WHITE_, bay=10)
    n = len(line)
    for i, k in enumerate(np.linspace(0, n - 1, 17).astype(int)[1:-1]):
        great = i % 4 == 1
        elven.tower(c, *line[k], crest[k] - 6, 7 if great else 5, 52 if great else 36, WHITE_, ROOFS[i % 3], foot=20, levels=3)


def ascent(c):
    """The great stair climbs in four flights between lamps to the gate."""
    white = (0.63, 0.615, 0.57)
    gx, y0 = GATE
    top = SHELVES[0]
    c.road(spline([(gx + 60, y0 - 1400), (gx + 80, y0 - 900), (gx - 30, y0 - 480), (gx, y0 - 190), (gx, y0 - 130)], 9), 11, white, lift=0.35)
    flights, run, rest = 3, 27.0, 13.0
    y = y0 - flights * (run + rest) + 2
    for k in range(flights):
        low, high = 1.0 + (top - 1) * k / flights, 1.0 + (top - 1) * (k + 1) / flights
        c.stairs(gx, y, math.pi / 2, 18, low, high, run, white, 30)
        # Solid cheeks carry the flight.
        n = 9
        for side in (-1, 1):
            for i in range(n):
                c.box(gx + side * 10.4, y + (i + 0.5) * run / n, math.pi / 2, run / n + 0.02, 2.8, -4, low + (high - low) * (i + 1) / n + 1.6, WHITE_, ASHLAR)
        y += run
        c.box(gx, y + rest / 2, math.pi / 2, rest, 27, -4, high, white, ASHLAR, top_kind=PAVING)
        for side in (-1, 1):
            elven.rail(c, [(gx + side * 13, y + 1.0), (gx + side * 13, y + rest - 1.0)], high, WHITE_)
            if k < flights - 1:
                elven.tower(c, gx + side * 17.5, y + rest / 2, high, 3.0, 17 + 2 * k, WHITE_, ROOFS[0], foot=high + 4, levels=1, lamp=True)
        y += rest
    # The gate stands between two great towers of unequal height.
    elven.gate(c, gx, y0 + 3, top, SOUTH, 15, 27, 5, WHITE_)
    for side, h in ((-1, 60), (1, 74)):
        elven.tower(c, gx + side * 25, y0 + 4, top - 4, 9.5, h, WHITE_, ROOFS[0], sides=16, levels=4, foot=30)
        leafs = polar(side * 4.6, SOUTH + math.pi / 2, gx, y0 + 9)
        c.box(*leafs, SOUTH + math.pi / 2 + side * 0.9, 7.6, 0.5, top, top + 15, (0.44, 0.45, 0.46), METAL)


def crown(c):
    """The crag: the King's house, the court of the Trees, and the Tower of the King over the black drop."""
    z = SHELVES[2] + 0.4
    x, y = CRAG
    c.prism([polar(74 if k % 2 else 66, k * TAU / 14, x, y) for k in range(14)], z - 12, z, (0.60, 0.58, 0.53), ASHLAR, top_kind=PAVING)
    # The front of the court looks over the whole city.
    face = math.pi + 0.76
    elven.rail(c, [polar(74 if k % 2 else 66, k * TAU / 14, x, y) for k in range(5, 12)], z, WHITE_)
    a = face - math.pi / 2
    put = lambda u, v: polar(v, face, *polar(u, a, x, y))
    elven.hall(c, *put(0, -14), a, 74, 20, z, 19, ROOFS[0], WHITE_, rise=22, porch=3.4, bay=4.6)
    elven.hall(c, *put(-42, 10), face, 42, 13, z, 12, ROOFS[2], WHITE_, rise=14)
    elven.dome(c, *put(46, 6), z, 11, 15, WHITE_, ROOFS[1], bays=10)
    for u, v, r, h in ((-34, -34, 5.4, 62), (-52, -22, 4.2, 44), (42, -28, 4.8, 50), (30, 34, 3.4, 26), (-26, 36, 3.4, 26)):
        elven.tower(c, *put(u, v), z, r, h, WHITE_, ROOFS[0], levels=4, foot=18)
    # The Tower of the King grows from the outermost rock.
    tx, ty = put(12, -52)
    elven.tower(c, tx, ty, z - 6, 12.5, 132, WHITE_, ROOFS[0], sides=20, fins=10, levels=7, steep=5.2, foot=60)
    elven.arcade(c, [polar(18, q, tx, ty) for q in np.linspace(0, TAU, 17)], z, 6.9, 11, 0.5, WHITE_)
    c.lathe(tx, ty, [(19.4, z + 11.5), (16, z + 14.5), (12.4, z + 21)], ROOFS[2], TILES, 24)
    for u, color in ((-20, (0.78, 0.50, 0.12)), (20, (0.66, 0.70, 0.74))):
        tree(c, *put(u, 24), z, color)
    fountain(c, *put(0, 30), z, 8, 13)
    # The springs of the hill leap from the court down to the middle shelf.
    q = put(40, 62)
    low = c.at(*put(40, 90))
    t = np.linspace(0, 1, 9)
    c.fall(np.column_stack([q[0] + 11 * t * math.cos(face), q[1] + 11 * t * math.sin(face), z - 1 + (low - z + 1) * t**1.7]), 5, lift=0)
    c.lathe(*put(40, 79), [(11, low - 3), (11, low + 1), (10, low + 1), (10, low + 0.5), (0, low + 0.5)], WHITE_, ASHLAR, 24)
    c.lathe(*put(40, 79), [(10, low + 0.8), (0, low + 0.8)], (0.06, 0.14, 0.15), WATER, 24)
    # A slender bridge leads to a watch-tower on the needle of rock.
    n = NEEDLE
    top = 92.0
    c.lathe(*n, [(15, top - 26), (13, top), (0, top)], WHITE_, ASHLAR, 20)
    elven.tower(c, *n, top, 6, 58, WHITE_, ROOFS[1], levels=4, foot=10)
    p, q = np.array([60.0, 184.0]), np.array(n)
    u = (q - p) / np.hypot(*(q - p))
    start = c.at(*(p - u * 8))
    c.bridge((*(p - u * 6), start + 14), (*(q - u * 11), top), 5, 2.4, WHITE_, arches=2, rise=5, parapet=1.3, foot=-6, pier=5)
    return [(*CRAG, 80), (*put(40, 79), 13)]


def tree(c, x, y, z, color):
    """A tree wrought of metal, with thin leaves on every bough."""
    rng = np.random.default_rng(9 if color[0] > color[2] else 23)
    c.lathe(x, y, [(6, z), (6, z + 0.8), (5.4, z + 0.8), (5.4, z + 0.5), (0, z + 0.5)], WHITE_, ASHLAR, 24)
    c.lathe(x, y, [(1.5, z + 0.4), (0.85, z + 1.8), (0.6, z + 6), (0.42, z + 11)], color, METAL, 9)
    for k in range(15):
        a, start = k * 2.4, 5.2 + 0.45 * k
        reach = (6.6 - 0.27 * k) * rng.uniform(0.85, 1.1)
        t = np.linspace(0, 1, 6)
        bough = np.column_stack([x + reach * t * math.cos(a), y + reach * t * math.sin(a), z + start + (4.6 - 0.05 * k) * t**0.75 - 1.6 * t**3])
        c.tube(bough, 0.24, color, METAL, 5, r1=0.05)
        for u in np.linspace(0.32, 1, 11):
            p = [np.interp(u, t, bough[:, i]) for i in range(3)]
            for _ in range(3):
                q = p + rng.normal(0, 0.55, 3)
                b, lean, size = rng.uniform(0, TAU), rng.uniform(-0.9, 0.9), rng.uniform(0.6, 1.0)
                out = np.array([math.cos(b) * math.cos(lean), math.sin(b) * math.cos(lean), math.sin(lean)])
                side = np.array([-math.sin(b), math.cos(b), 0]) * size * 0.3
                blade = [q, q + out * size * 0.5 + side, q + out * size, q + out * size * 0.5 - side]
                tone = np.asarray(color) * rng.uniform(0.75, 1.2)
                c.quads(blade, tone, METAL)
                c.quads(blade[::-1], tone, METAL)


def fountain(c, x, y, z, r, h):
    c.lathe(x, y, [(r, z), (r, z + 1), (r * 0.92, z + 1), (r * 0.92, z + 0.5), (0, z + 0.5)], WHITE_, ASHLAR, 32)
    c.lathe(x, y, [(r * 0.92, z + 0.8), (0, z + 0.8)], (0.06, 0.14, 0.15), WATER, 32)
    c.lathe(x, y, [(r * 0.13, z + 0.5), (r * 0.07, z + h * 0.2), (r * 0.36, z + h * 0.3), (r * 0.34, z + h * 0.33), (r * 0.05, z + h * 0.3), (r * 0.04, z + h * 0.42)], WHITE_, PLASTER, 16)
    t = np.linspace(0, 1, 9)
    for k in range(12):
        a = k * TAU / 12
        d = r * 0.72 * t
        c.fall(np.column_stack([x + d * math.cos(a), y + d * math.sin(a), z + h * (0.42 + 2.3 * t - 2.66 * t**2)]), 0.32, lift=0)
