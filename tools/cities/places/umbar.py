"""Umbar, the haven of the Corsairs on the great land-locked firth.

The Return of the King, book V, chapters 6 and 9, and appendix A. The books tell of the havens,
the Corsairs and their black-sailed ships; walls, moles, flat-roofed houses and the old
Numenorean citadel are a reconstruction.
"""

import math

import numpy as np

from kit import *

S = 1.35
WALL = svg("M-196-66L-190 44-120 138 6 176 130 142 192 44 188-70", S)[0]
RING = np.vstack([WALL, WALL[:1]])
STREETS = [svg(d, S)[0] for d in ("M0 8Q-6 90 4 170", "M-176 10Q-90 62 0 70T176 12", "M-140 96Q-50 128 4 126T140 94", "M-104 6L-70 136", "M104 6L74 136")]
SAND = (0.62, 0.52, 0.36)
WALLS = ((0.68, 0.58, 0.42), (0.60, 0.46, 0.30), (0.74, 0.67, 0.53), (0.52, 0.36, 0.22))
PALE_ = (0.60, 0.50, 0.35)
KEEP = (0, -40 * S)


def water(x, y):
    """Distance to the edge of the harbour, below zero on the water. North is the sea."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    basin = np.hypot(x / 1.45, y - 92 * S) - 74 * S
    return np.minimum(basin, np.where(np.abs(x) < 226 * S, 118 * S - y, 60))


def build():
    c = City(2281)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        w = water(x, y)
        r = np.hypot(x, y)
        coast = 118 * S - y + 30 * noise(x, y, 130) * smooth(230, 340, r) + 0.42 * np.maximum(0, np.abs(x) - 260)
        land = 6.6 + 30 * smooth(30, -220, y + 10 * noise(x, y, 80))
        hills = smooth(330, 900, r) * (30 + 170 * noise.broken(x, y, 420, 4) * smooth(400, 1100, r))
        z = land + hills + 1.6 * noise.soft(x, y, 60) * smooth(270, 330, r)
        outside = np.where(r > 250, coast, w)
        z = np.where(r > 250, z * smooth(-6, 40, outside) - 9 * smooth(8, -20, outside), np.where(w > 0, z, -9))
        # The far shore closes the firth.
        shore = y - 1050 + 90 * noise(x, y, 240)
        return np.where(y > 700, -9 + (14 + 190 * noise.broken(x, y, 400, 4)) * smooth(-10, 260, shore), z)

    def extra(x, y, z, slope):
        yield smooth(-0.2, 0.6, noise(x, y, 60) + 0.4) * 0.6 * ~inside(x, y, RING), (0.22, 0.21, 0.095), GRASS
        yield 0.75 * inside(x, y, RING), (0.52, 0.44, 0.31), PAVING

    far = np.concatenate([np.arange(-1500, -900, 60), np.arange(-900, -340, 34)])
    grid = np.concatenate([far, np.arange(-340, 341, 6.2), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.42, 0.34, 0.21), (0.36, 0.28, 0.19), extra=extra))
    g = np.stack(np.broadcast_arrays(*np.meshgrid(np.arange(-1500, 1501, 100), np.arange(0, 1501, 100)), 0.0), 2).astype(float)
    c.surface(g, (0.030, 0.105, 0.115), WATER, uv=g[..., :2])
    for line in STREETS:
        c.road(dense(line, 5), 6.4, (0.56, 0.48, 0.34), lift=0.4)
    c.road(spline([(6, -238), (0, -300), (60, -520), (-40, -1200)], 9), 6.4, (0.50, 0.41, 0.27), GRASS, lift=0.3)
    harbour(c)
    walls(c)
    citadel(c)
    placed = [(*KEEP, 47)]
    ok = lambda x, y, half: inside(x, y, RING) and gap(x, y, WALL)[0] > half + 8 and float(water(x, y)) > half + 12 and y < 100

    def home(x, y, a, l, w):
        flat_house(c, x, y, a, l, w * 1.12)

    more = [np.array([(x, y) for x in np.arange(-180, 181, 6) * S]) for y in (-14, -112, 26, -74)]
    more += [np.array([(x * S, -130 * S), (x * S, 60 * S)]) for x in (-150, -40, 40, 150, -172, 172)]
    c.settle([*STREETS, *more], ok, home, size=(10, 17), aspect=(0.66, 0.85), setback=2.8, spacing=(0.1, 1.6), skip=0.05, placed=placed)
    for _ in range(330):
        x, y = rng.uniform(-260, 260), rng.uniform(-240, 90)
        if ok(x, y, -5) and all(math.hypot(x - u, y - v) > m + 1.6 for u, v, m in placed) and min(gap(x, y, s)[0] for s in STREETS) > 4.4:
            palm(c, x, y, rng.uniform(6, 11))
    for _ in range(420):
        x, y = rng.uniform(-900, 900), rng.uniform(-900, 100)
        z = c.at(x, y)
        if 3 < z < 90 and not inside(x, y, RING) and gap(x, y, RING)[0] > 14 and noise(x, y, 90) > 0.05 and abs(x) + abs(y + 260) > 60:
            if rng.random() < 0.45:
                palm(c, x, y, rng.uniform(6, 11))
            else:
                c.blob(x, y, z + 1, rng.uniform(1.6, 3.2), c.tint((0.12, 0.14, 0.055), 0.3), LEAVES, 0.8, rings=3, sides=6)
    fleet(c)
    c.reach = 14
    return c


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


def harbour(c):
    edge = [(1.45 * 74 * S * math.cos(t), 92 * S + 74 * S * math.sin(t)) for t in np.linspace(math.pi - 0.36, TAU + 0.36, 76)]
    c.wall(np.array(edge)[::-1], -9, np.full(76, 7.4), 7, PALE_, merlons=0, batter=0.02)
    for side in (-1, 1):
        # Two moles close the basin between sea towers.
        mole = spline([(side * 190 * S, 70 * S), (side * 170 * S, 118 * S), (side * 104 * S, 152 * S), (side * 34 * S, 160 * S)], 6)
        c.wall(mole, -9, np.full(len(mole), 8.6), 12, PALE_, merlons=3, batter=0.03, both=True)
        x, y = side * 32 * S, 160 * S
        c.lathe(x, y, [(16, -9), (13.5, 9), (11.6, 32), (13.6, 35), (13.6, 36.6), (0, 36.6)], PALE_, ASHLAR, 18)
        c.boxes(*np.array([polar(12.8, a, x, y) for a in np.linspace(0, TAU, 17)[:-1]]).T, np.linspace(0, TAU, 17)[:-1], 1.2, 2.4, 36.6, 38.6, PALE_)
        c.lathe(x, y, [(6, 36.5), (5, 47), (6.4, 48), (0, 48)], PALE_, ASHLAR, 12)
        c.blob(x, y, 49.6, 2.2, (0.75, 0.28, 0.05), GLOW, 1.7, 0.3, 4, 7, base=-0.6)
        for a in np.arange(6) * TAU / 6:
            c.window(*polar(12.2, a, x, y), 22, a, 1.2, 3.4, out=0.3)
    for x, a in PIERS:
        y = 92 * S - 74 * S * math.sqrt(1 - (x / 107) ** 2)
        m = polar(30, a, x * S, y - 2)
        c.box(*m, a, 60, 7.5, 4.6, 6.4, (0.34, 0.25, 0.15), TIMBER)
        for d in np.arange(-26, 29, 9):
            for side in (-3.6, 3.6):
                c.lathe(*polar(side, a + math.pi / 2, *polar(d, a, *m)), [(0.5, -7), (0.42, 8), (0, 8.4)], OAK, TIMBER, 6)


PIERS = ((-78, 1.39), (-40, 1.52), (0, 1.57), (40, 1.62), (78, 1.74))


def walls(c):
    line = dense(WALL, 6)
    if turns_right(np.vstack([line, line[:1]]), (0, 0)):
        line = line[::-1]
    gate = np.array((4 * S, -176 * S))
    run = []
    for p in [*line, None]:
        if p is not None and np.linalg.norm(p - gate) > 9:
            run.append(p)
            continue
        if len(run) > 2:
            q = np.array(run)
            z = c.height(q[:, 0], q[:, 1])
            c.wall(q, z - 14, z + 15, 6, PALE_, batter=0.09, merlons=3, tall=1.5)
        run = []
    for p in WALL:
        z = c.at(*p)
        c.lathe(*p, [(13, z - 14), (11, z + 4), (9.4, z + 25), (11.4, z + 28), (11.4, z + 30), (0, z + 30)], PALE_, ASHLAR, 18)
        c.boxes(*np.array([polar(10.7, a, *p) for a in np.linspace(0, TAU, 15)[:-1]]).T, np.linspace(0, TAU, 15)[:-1], 1.2, 2.4, z + 30, z + 32, PALE_)
        for a in np.arange(6) * TAU / 6 + 0.3:
            c.window(*polar(9.8, a, *p), z + 17, a, 1, 3, out=0.35)
    z = c.at(*gate)
    c.arch(*gate, -math.pi / 2, 8, 12, 13, 20, 20, z - 0.4, PALE_, door=OAK)
    for side in (-1, 1):
        x = gate[0] + side * 15
        c.lathe(x, gate[1], [(9.4, z - 12), (8, z + 4), (7, z + 30), (8.6, z + 33), (8.6, z + 35), (0, z + 35)], PALE_, ASHLAR, 18)
        c.dome(x, gate[1], z + 35, 6, (0.10, 0.10, 0.12), PLASTER, 1.1)


def citadel(c):
    """The Numenorean keep, crowned with a black tower by later lords."""
    x, y = KEEP
    z = c.at(x, y)
    old = (0.50, 0.44, 0.35)
    black = (0.075, 0.072, 0.078)
    c.lathe(x, y, [(46, z - 16), (42, z + 6), (40, z + 21), (42.5, z + 24), (42.5, z + 25.6), (0, z + 25.6)], old, ASHLAR, 8, flat=True)
    for k in range(8):
        a, b = k * TAU / 8, (k + 1) * TAU / 8
        p, q = np.array(polar(41.6, a, x, y)), np.array(polar(41.6, b, x, y))
        t = np.linspace(0.04, 0.96, 10)
        c.boxes(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (a + b) / 2, 1.3, 1.7, z + 25.6, z + 27.4, old)
        m = (a + b) / 2
        for u in (-9, -3, 3, 9):
            c.window(*polar(u, m + math.pi / 2, *polar(41 * math.cos(math.pi / 8), m, x, y)), z + 11, m, 1.5, 4, out=0.6)
    for k in range(4):
        q = polar(35, k * math.pi / 2 + math.pi / 4, x, y)
        c.lathe(*q, [(11, z - 10), (9.6, z + 10), (8.6, z + 40), (10.4, z + 43), (10.4, z + 45), (0, z + 45)], old, ASHLAR, 16)
        c.dome(*q, z + 45, 8, (0.62, 0.55, 0.42), PLASTER, 1.05)
    c.lathe(x, y, [(20, z + 25), (18.4, z + 48), (21, z + 51), (21, z + 53), (0, z + 53)], (0.62, 0.54, 0.41), ASHLAR, 8, flat=True)
    c.lathe(x, y, [(11, z + 52), (9.4, z + 74), (12, z + 78), (12, z + 80), (0, z + 80)], black, ASHLAR, 8, flat=True)
    c.lathe(x, y, [(9, z + 79.6), (4, z + 90), (0, z + 104)], black, TILES, 8, flat=True)
    for k in range(8):
        a = (k + 0.5) * TAU / 8
        c.window(*polar(18.4, a, x, y), z + 33, a, 3, 8, out=0.2)
        c.window(*polar(9.8, a, x, y), z + 60, a, 1.6, 5, out=0.25)
        c.lathe(*polar(11, a, x, y), [(0.8, z + 79), (0, z + 87)], black, ASHLAR, 4, flat=True)
    for u in (-14, 14):
        c.banner(x + u, y - 39, z + 25, 13, (0.03, 0.03, 0.035), 0.5, 6)
    foot = polar(66, math.pi / 2, x, y)
    c.stairs(*foot, -math.pi / 2, 9, c.at(*foot), z + 6, 27, old, 22)
    c.window(x, y + 40 * math.cos(math.pi / 8) + 1.2, z + 6, math.pi / 2, 6, 9, color=OAK, frame=0.8, out=0.5)


def fleet(c):
    dark, black = (0.10, 0.065, 0.045), (0.035, 0.033, 0.036)
    for x, a in PIERS:
        y = 92 * S - 74 * S * math.sqrt(1 - (x / 107) ** 2)
        m = polar(34, a, x * S, y)
        for side in (-1, 1):
            c.ship(*polar(side * 11, a + math.pi / 2, *m), 0.4, a, 44, dark, black, furled=True)
            oars(c, *polar(side * 11, a + math.pi / 2, *m), a, 44)
    for x, y, a, size in ((10, 250, 1.45, 52), (150, 420, 1.9, 52), (-190, 460, 1.2, 50), (20, 640, 1.6, 50)):
        c.ship(x, y, 0.4, a, size, dark, black)
        oars(c, x, y, a, size)
    for _ in range(30):
        x, y = c.rng.uniform(-130, 130), c.rng.uniform(60, 190)
        if float(water(x, y)) < -14:
            c.boat(x, y, 0.3, c.rng.uniform(0, 3), c.rng.uniform(5, 9), np.asarray(OAK) * c.rng.uniform(1.3, 2.4), prow=0.12)


def oars(c, x, y, a, l):
    for u in np.linspace(-0.26, 0.26, 9):
        for side in (-1, 1):
            p = polar(side * 0.12 * l, a + math.pi / 2, *polar(u * l, a, x, y))
            q = polar(side * 0.27 * l, a + math.pi / 2, *polar((u - 0.03) * l, a, x, y))
            c.tube([(*p, 0.09 * l), (*q, 0.2)], 0.12, (0.30, 0.22, 0.13), TIMBER, 3)
