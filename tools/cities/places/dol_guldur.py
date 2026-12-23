"""Dol Guldur on the bald hill of Amon Lanc in the south of Mirkwood.

The Fellowship of the Ring, book II, chapters 2 and 6, and Unfinished Tales, "The History of
Galadriel and Celeborn". A stony height where nothing wholesome grows, over a dark forest of
fir. Its form is never described: the broken rings and the keep are a reconstruction.
"""

import math

import numpy as np

from kit import *

IRON = (0.105, 0.102, 0.098)
ROOF = (0.045, 0.045, 0.050)
SICK = (0.17, 0.30, 0.05)
S = 1.3
ROAD = [polar((226 - 172 * t) * S, -(2.2 + 3.6 * t)) for t in np.linspace(0, 1, 90)]


def build():
    c = City(1051)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        rim = r + 24 * noise(x, y, 90) + 7 * noise(x, y, 26)
        z = 118 * smooth(300, 38, rim)
        # Ledges of rock circle the hill.
        step = 23.0
        shelf = np.floor(z / step) * step + step * smooth(0.45, 1.0, (z / step) % 1)
        z = np.where(r < 330, 0.35 * z + 0.65 * shelf, z)
        d, _ = gap(x, y, ROAD)
        z += 5 * noise.broken(x, y, 50, 4) * smooth(8, 20, d) * smooth(330, 260, r) * smooth(44, 70, r)
        return z + 5 * noise.soft(x, y, 130) * smooth(250, 420, r) + 120 * smooth(900, 1700, r) * noise.broken(x, y, 500, 3)

    def extra(x, y, z, slope):
        r = np.hypot(x, y) + 20 * noise(x, y, 60)
        yield 0.9 * smooth(330, 250, r), (0.085, 0.078, 0.060), GRASS

    far = np.arange(-1500, -330, 50)
    grid = np.concatenate([far, np.arange(-330, 331, 7), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.055, 0.068, 0.034), (0.135, 0.128, 0.118), extra=extra, steep=(0.6, 0.95)))
    c.road(ROAD, 7, (0.14, 0.128, 0.105), GRASS, lift=0.5)
    rings(c)
    keep(c)
    away_ = lambda x, y: gap(x, y, ROAD)[0] > 9
    for _ in range(330):
        a, r = rng.uniform(0, TAU), rng.uniform(205, 305)
        x, y = polar(r, a)
        if away_(x, y):
            snag(c, x, y, rng.uniform(5, 13))
    # Mirkwood presses close on every side.
    count = 0
    while count < 5200:
        a, r = rng.uniform(0, TAU), 300 + 900 * rng.random() ** 1.35
        x, y = polar(r, a)
        if r + 26 * noise(x, y, 60) < 318 or not away_(x, y):
            count += 0.1
            continue
        count += 1
        near = r < 480
        size = rng.uniform(4.6, 8.6) if near else rng.uniform(6.5, 11)
        dark = np.array([0.020, 0.036, 0.021]) * rng.uniform(0.7, 1.35)
        if rng.random() < 0.72:
            z = c.at(x, y)
            h = size * 4.2
            for k in range(3 if near else 2):
                low = z + h * (0.08 + 0.27 * k)
                c.lathe(x, y, [(size * (1 - 0.26 * k), low), (0, low + h * 0.42)], dark * (0.8 + 0.25 * k), LEAVES, 6, turn=rng.uniform(0, 6))
        else:
            c.blob(x, y, c.at(x, y) + size * 1.3, size, dark * 1.25, tall=0.8, rings=3, sides=6)
    c.reach = 18
    return c


def snag(c, x, y, h):
    z = c.at(x, y)
    a = c.rng.uniform(0, TAU)
    tone = c.tint((0.12, 0.105, 0.085), 0.2)
    c.tube([(x, y, z - 0.6), (*polar(0.08 * h, a, x, y), z + 0.5 * h), (*polar(0.05 * h, a + 1, x, y), z + h)], 0.05 * h, tone, TIMBER, 5, 0.01 * h)
    for k in range(4):
        b = a + 1.7 * k
        p = np.array([*polar(0.07 * h, a, x, y), z + h * (0.38 + 0.13 * k)])
        q = np.array([*polar(h * 0.30, b, *p[:2]), p[2] + 0.12 * h])
        c.tube([p, (p + q) / 2 + (0, 0, 0.05 * h), q], 0.022 * h, tone, TIMBER, 3, 0.006 * h)


def spikes(c, x, y, r, z, n=6, tall=6.0):
    for k in range(n):
        c.lathe(*polar(r, k * TAU / n, x, y), [(0.9, z), (0.6, z + tall * 0.5), (0, z + tall)], IRON, ASHLAR, 4, flat=True)


def rings(c):
    rng = c.rng
    for n, (radius, tall, count) in enumerate(((150, 15, 15), (104, 19, 12), (64, 24, 9))):
        corner = [np.array(polar(radius * S * (1 + 0.09 * math.sin(2.7 * k + n)), k * TAU / count + 0.3 * n)) for k in range(count)]
        line = dense(corner + corner[:1], 6)
        level = np.array([c.at(*p) for p in line])
        level = np.convolve(np.pad(level, 3, mode="wrap"), np.ones(7) / 7, "valid")
        run, tops = [], []
        for p, z in [*zip(line, level), (None, 0)]:
            broken = p is None or gap(*p, ROAD)[0] < 8 or rng.random() < 0.035
            if not broken:
                run.append(p)
                tops.append(z + tall * (1 if rng.random() > 0.14 else rng.uniform(0.6, 0.9)))
                continue
            if len(run) > 2:
                q = np.array(run)
                c.wall(q, np.array(tops) - tall - 16, np.array(tops), 5, IRON, batter=0.09, merlons=2.8, tall=1.8)
            run, tops = [], []
        for p in corner:
            if gap(*p, ROAD)[0] < 9:
                continue
            z, r = c.at(*p), 7.6 - 0.8 * n
            h = tall + rng.uniform(9, 17)
            c.lathe(*p, [(r * 1.35, z - 14), (r, z + 5), (r * 0.86, z + h - 4), (r * 1.2, z + h), (r * 1.2, z + h + 1.6), (0, z + h + 1.6)], IRON, ASHLAR, 6, flat=True)
            if rng.random() < 0.55:
                c.lathe(*p, [(r * 0.95, z + h + 1.5), (r * 0.5, z + h + 8), (0, z + h + 19)], ROOF, TILES, 6, flat=True)
            else:
                spikes(c, *p, r * 1.05, z + h + 1.2)
            for a in np.arange(6) * TAU / 6 + TAU / 12:
                for u in np.arange(7, h - 4, 7):
                    if rng.random() < 0.6:
                        glow = rng.random() < 0.35
                        c.window(*polar(r * 0.84, a, *p), z + u, a, 0.9, 2.6, color=SICK if glow else (0.006, 0.007, 0.006), frame=0, out=0.4, glow=glow)
        for _ in range(int(radius * 0.4)):
            a = rng.uniform(0, TAU)
            x, y = polar((radius - rng.uniform(15, 28)) * S, a)
            if gap(x, y, ROAD)[0] < 11:
                continue
            c.house(x, y, a + math.pi / 2, rng.uniform(10, 17), rng.uniform(7, 9), c.at(x, y), 6, 5, ROOF, IRON, ASHLAR, sunk=8, chimney=0.2, door=False)


def keep(c):
    """The keep of the Necromancer."""
    z = c.at(0, 0)
    c.lathe(0, 0, [(54, z - 34), (48, z + 2), (45, z + 24), (48, z + 27), (48, z + 29), (0, z + 29)], IRON, ASHLAR, 8, flat=True)
    spikes(c, 0, 0, 46, z + 28, 24, 7)
    for k in range(8):
        a = (k + 0.5) * TAU / 8
        for u in (-9, -3, 3, 9):
            for level in (4, 13):
                glow = c.rng.random() < 0.4
                c.window(*polar(u, a + math.pi / 2, *polar(47.4 * math.cos(math.pi / 8) - level * 0.12, a)), z + level, a, 1.4, 4.4, color=SICK if glow else (0.006, 0.007, 0.006), frame=0, out=0.5, glow=glow)
    for k in range(6):
        p = polar(39, k * math.pi / 3)
        c.lathe(*p, [(11, z - 20), (9, z + 20), (7.6, z + 56), (10, z + 61), (10, z + 63), (0, z + 63)], np.asarray(IRON) * 0.85, ASHLAR, 6, flat=True)
        c.lathe(*p, [(8, z + 62), (4, z + 74), (0, z + 96)], ROOF, TILES, 6, flat=True)
        spikes(c, *p, 9, z + 62, 6, 8)
        # Ribs lean from the towers to the heart of the keep.
        c.tube(spline([(*p, z + 50), (*polar(28, k * math.pi / 3), z + 72), (*polar(16, k * math.pi / 3), z + 84)], 6), 1.6, IRON, ASHLAR, 4)
    c.lathe(0, 0, [(29, z + 28), (25, z + 60), (21, z + 98), (26, z + 103), (26, z + 105), (0, z + 105)], np.asarray(IRON) * 0.95, ASHLAR, 8, flat=True)
    spikes(c, 0, 0, 24.5, z + 104, 16, 10)
    c.lathe(0, 0, [(15, z + 104), (11, z + 128), (15, z + 134), (15, z + 136), (9, z + 137), (4, z + 154), (0, z + 176)], np.asarray(IRON) * 0.8, ASHLAR, 6, flat=True)
    spikes(c, 0, 0, 14, z + 135, 6, 16)
    for k in range(8):
        a = (k + 0.5) * TAU / 8
        for level in np.arange(36, 96, 10):
            for u in (-4, 4):
                glow = c.rng.random() < 0.5
                r = np.interp(level, [28, 60, 98], [29, 25, 21]) * math.cos(math.pi / 8)
                c.window(*polar(u, a + math.pi / 2, *polar(r, a)), z + level, a, 1.3, 4.6, color=SICK if glow else (0.006, 0.007, 0.006), frame=0, out=0.4, glow=glow)
    for k in range(6):
        a = (k + 0.5) * TAU / 6
        c.window(*polar(11.6, a), z + 112, a, 3, 10, color=SICK, frame=0, out=0.3, glow=True)
