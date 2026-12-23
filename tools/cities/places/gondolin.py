"""Gondolin on the hill of Amon Gwareth in the plain of Tumladen.

The Silmarillion, chapters 13, 15, 16 and 23, and Unfinished Tales, part one, chapter 1. A level
green valley in a ring of mountains, a hill of stone in its midst, high white walls, the tall Tower
of the King, fountains, images of the Two Trees in gold and silver, and the black precipice of
Caragdur on the north side. The books give no plan: gate, stairs, streets and palace are ours.
"""

import math

import numpy as np

import elven
from kit import *

TOP = 62.0
COURT = 92.0
GATE = -math.pi / 2
WHITE_ = (0.71, 0.695, 0.65)
PAVE = (0.56, 0.54, 0.49)
ROOFS = ((0.115, 0.18, 0.225), (0.15, 0.215, 0.25), (0.10, 0.165, 0.19), (0.20, 0.235, 0.25))


def rim(t):
    """Distance from the heart of the city to the brow of the hill at an angle."""
    t = np.asarray(t, float)
    return 236 + 26 * np.cos(2 * t) + 7 * np.sin(3 * t + 0.6) + 4 * np.cos(5 * t)


def build():
    c = City(510)
    # The wide valley leaves coarser steps between points, so openings stand further out.
    c.proud = 0.17
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r, a = np.hypot(x, y), np.arctan2(y, x)
        e = r - rim(a)
        north = smooth(1.15, 0.45, away(a, math.pi / 2))
        # The hill falls in crags, sheer in the north and longest towards the gate.
        foot = np.maximum(16, 56 - 34 * north + 26 * noise(x, y, 80))
        t = smooth(foot, 3, e)
        crag = 13 * (noise.broken(x, y, 46, 4) - 0.5) * smooth(0, 14, e) * smooth(foot + 30, foot * 0.4, e)
        hill = TOP * t**1.25 + crag + 15 * smooth(-20, -120, e)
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
        r, a = np.hypot(x, y), np.arctan2(y, x)
        e = r - rim(a)
        # Caragdur is black among the grey crags.
        yield 0.93 * smooth(0.85, 0.5, away(a, math.pi / 2)) * smooth(-2, 3, e) * smooth(60, 40, e), (0.035, 0.035, 0.04), ROCK
        yield 0.9 * smooth(-1, -8, e), PAVE, PAVING

    fine = np.arange(-352, 353, 7.4)
    far = np.concatenate([np.arange(-2050, -800, 40), np.arange(-800, -360, 40)])
    grid = np.concatenate([far, fine, -far[::-1]])
    c.ground(grid, grid, height, c.land((0.115, 0.165, 0.055), (0.27, 0.27, 0.265), snow=330, extra=extra, steep=(0.55, 0.95)))

    ring = lambda q, n=96: np.array([polar(rim(t) * q, t) for t in np.linspace(GATE, GATE + TAU, n + 1)])
    spokes = [np.array([polar(q, t) for q in np.arange(100, rim(t) - 14, 6)]) for t in GATE + np.arange(10) * TAU / 10]
    rings = [ring(0.60), ring(0.79)]
    for line in rings:
        c.road(line, 6, (0.62, 0.60, 0.54), lift=0.35)
    for k, line in enumerate(spokes):
        c.road(line, 12 if k == 0 else 5, (0.64, 0.62, 0.56), lift=0.4)

    walls(c)
    ascent(c)
    court(c)
    placed = [(*polar(rim(t) * 0.70, t), 15) for t in TOWERS]
    for n, t in enumerate(TOWERS):
        q = polar(rim(t) * 0.70, t)
        elven.tower(c, *q, c.at(*q), 4.2 + n % 2, 40 + 13 * (n % 3), WHITE_, ROOFS[n % 4], levels=4)
    squares(c, placed)

    def home(x, y, a, l, w):
        z = max(c.at(*p) for p in c.corners(x, y, a, l, w))
        tiles = ROOFS[rng.integers(4)]
        c.box(x, y, a, l + 1, w + 1, z - 4, z + 0.5, PAVE, ASHLAR)
        elven.house(c, x, y, a, l, w, z + 0.5, rng.uniform(6.5, 11), tiles, WHITE_)

    def ok(x, y, half):
        r = math.hypot(x, y)
        return r > 98 + half and r < rim(math.atan2(y, x)) - half - 11 and not (abs(x) < half + 13 and y < 0)

    c.settle([*rings, *spokes[1:]], ok, home, size=(12, 19), aspect=(0.55, 0.7), setback=4.5, spacing=(2, 8), skip=0.12, placed=placed)
    busy = [*rings, *spokes]
    clear = lambda x, y: ok(x, y, 2) and min(gap(x, y, s)[0] for s in busy) > 5.5 and all(math.hypot(x - u, y - v) > m + 2.5 for u, v, m in placed)
    c.spread(420, (-270, 270, -270, 270), clear, (2.6, 4.4), 0.0, color=(0.10, 0.155, 0.045), detail=1)
    c.spread(900, (-1150, 1150, -1150, 1150), lambda x, y: 340 < math.hypot(x, y) and noise(x, y, 170) > 0.25 and not (abs(x) < 26 and y < 0), (5, 8.5), 0.25, detail=-1)
    c.reach = 22
    return c


TOWERS = GATE + (np.arange(5) + 1) * TAU / 6


def walls(c):
    t = np.linspace(GATE + 0.075, GATE + TAU - 0.075, 190)
    line = np.array([polar(rim(q) - 3, q) for q in t])
    foot = c.height(line[:, 0], line[:, 1])
    elven.curtain(c, line, foot - 12, np.full(len(t), TOP + 24.0), 5, WHITE_, bay=10)
    for k in range(14):
        q = GATE + (k + 0.5) * TAU / 14
        x, y = polar(rim(q) - 2, q)
        elven.tower(c, x, y, TOP - 6, 6, 42, WHITE_, ROOFS[k % 3], foot=16, levels=3)


def ascent(c):
    """The great stair climbs in four flights between lamps to the gate."""
    white = (0.63, 0.615, 0.57)
    y0 = -rim(GATE)
    c.road([(0, y0 - 1400), (22, y0 - 900), (-18, y0 - 480), (0, y0 - 190), (0, y0 - 152)], 11, white, lift=0.35)
    flights, run, rest = 4, 27.0, 11.0
    y = y0 - flights * (run + rest) + 2
    for k in range(flights):
        low, high = 1.0 + (TOP - 1) * k / flights, 1.0 + (TOP - 1) * (k + 1) / flights
        c.stairs(0, y, math.pi / 2, 18, low, high, run, white, 30)
        # Solid cheeks carry the flight.
        n = 9
        for side in (-1, 1):
            for i in range(n):
                c.box(side * 10.4, y + (i + 0.5) * run / n, math.pi / 2, run / n + 0.02, 2.8, -4, low + (high - low) * (i + 1) / n + 1.6, WHITE_, ASHLAR)
        y += run
        c.box(0, y + rest / 2, math.pi / 2, rest, 27, -4, high, white, ASHLAR, top_kind=PAVING)
        for side in (-1, 1):
            elven.rail(c, [(side * 13, y + 1.0), (side * 13, y + rest - 1.0)], high, WHITE_)
            q = (side * 11.2, y + rest / 2)
            if k < flights - 1:
                elven.tower(c, side * 17.5, y + rest / 2, high, 3.0, 17 + 2 * k, WHITE_, ROOFS[0], foot=high + 4, levels=1, lamp=True)
        y += rest
    # The gate stands between two great towers.
    elven.gate(c, 0, y0 + 3, TOP, GATE, 15, 27, 5, WHITE_)
    for side in (-1, 1):
        elven.tower(c, side * 25, y0 + 4, TOP - 4, 9.5, 62, WHITE_, ROOFS[0], sides=16, levels=4, foot=26)
        leafs = polar(side * 4.6, GATE + math.pi / 2, 0, y0 + 9)
        c.box(*leafs, GATE + math.pi / 2 + side * 0.9, 7.6, 0.5, TOP, TOP + 15, (0.44, 0.45, 0.46), METAL)


def court(c):
    """The upper court with the king's house, his tower, the fountains and the images of the Trees."""
    edge = [polar(86, t) for t in np.linspace(GATE + 0.13, GATE + TAU - 0.13, 72)]
    c.lathe(0, 0, [(88, TOP), (86, COURT - 0.02), (0, COURT)], PAVE, ASHLAR, 72)
    c.lathe(0, 0, [(85.8, COURT + 0.05), (0, COURT + 0.05)], (0.60, 0.58, 0.53), PAVING, 72)
    elven.curtain(c, edge, TOP + 8, COURT + 0.4, 1.6, WHITE_, bay=11)
    base = c.at(0, -128)
    c.stairs(0, -128, math.pi / 2, 20, base, COURT, 43, (0.63, 0.615, 0.57), 36)
    for side in (-1, 1):
        for i in range(12):
            c.box(side * 11.2, -128 + (i + 0.5) * 43 / 12, math.pi / 2, 43 / 12 + 0.02, 2.4, base - 6, base + (COURT - base) * (i + 1) / 12 + 1.4, WHITE_, ASHLAR)
        elven.tower(c, side * 17, -86, COURT - 8, 3.8, 34, WHITE_, ROOFS[1], foot=22, levels=3)
    z = COURT
    # The king's house: a great hall, two wings and the tower over all the city.
    elven.hall(c, 0, 24, 0, 62, 20, z, 17, ROOFS[0], WHITE_, rise=21, porch=3.4, bay=4.6)
    for side in (-1, 1):
        elven.hall(c, side * 47, 20, math.pi / 2 - side * 0.42, 40, 13, z, 12, ROOFS[2], WHITE_, rise=14)
        elven.tower(c, side * 39, 47, z, 5.4, 52, WHITE_, ROOFS[0], levels=4)
        elven.tower(c, side * 67, -8, z, 3.6, 28, WHITE_, ROOFS[1], levels=3)
        elven.pavilion(c, side * 44, -40, z, 5.5, WHITE_, ROOFS[1])
    elven.tower(c, 0, 56, z, 11.5, 118, WHITE_, ROOFS[0], sides=20, fins=10, levels=7, steep=5.2)
    # A lower gallery girdles the tower.
    elven.arcade(c, [polar(17, a, 0, 56) for a in np.linspace(0, TAU, 17)], z, 6.6, 11, 0.5, WHITE_)
    c.lathe(0, 56, [(18.4, z + 11.5), (15, z + 14.5), (11.4, z + 21)], ROOFS[2], TILES, 24)
    for side, color in ((-1, (0.78, 0.50, 0.12)), (1, (0.66, 0.70, 0.74))):
        tree(c, side * 21, -34, z, color)
    fountain(c, 0, -34, z, 8, 13)
    for side in (-1, 1):
        fountain(c, side * 26, -62, z, 4, 7)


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


def squares(c, placed):
    """Small squares with fountains open where streets meet."""
    for t in GATE + (np.arange(5) + 0.5) * TAU / 5:
        q = polar(rim(t) * 0.695, t)
        if min(math.dist(q, p[:2]) for p in placed) < 22:
            continue
        z = c.at(*q)
        c.lathe(*q, [(11, z - 3), (11, z + 0.6), (0, z + 0.6)], (0.62, 0.60, 0.54), PAVING, 24)
        fountain(c, *q, z + 0.6, 4.4, 8)
        placed.append((*q, 12))
