"""Tirion upon Tuna in the pass of the Calacirya.

The Silmarillion, chapters 5, 7, 9 and 24. A gap in the walls of the Pelori, a deep valley that runs
down to the sea, a high green hill in it; white walls and terraces on the crown; the Mindon
Eldalieva, highest of the towers, whose silver lamp shone far over the sea; Galathilion in the courts
beneath it; a great square, long white stairs. Light falls from the west, where the Two Trees stand.
Streets, gates, houses and the hall of Finwe are ours.
"""

import math

import numpy as np

import elven
from kit import *

LEVELS = ((154, 92.0), (103, 107.0), (58, 121.0))
WHITE_ = (0.74, 0.725, 0.69)
PAVE = (0.62, 0.60, 0.55)
SILVER = (0.36, 0.41, 0.45)
ROOFS = (SILVER, (0.29, 0.36, 0.42), (0.43, 0.46, 0.47), (0.44, 0.33, 0.14))
FLIGHTS, RUN, REST = 5, 28.0, 9.0
FOOT = 150 + FLIGHTS * (RUN + REST)


def build():
    c = City(1133)
    c.proud = 0.12
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        hill = LEVELS[0][1] * smooth(352 + 34 * noise(x, y, 150), 146, r) ** 0.9
        z = 5 + 3 * noise.soft(x, y, 170) * smooth(330, 480, r)
        # The walls of the Pelori stand north and south of the pass.
        wild = noise.broken(x, y, 430, 5)
        d = np.abs(y - 60 * np.sin(x / 520)) + 150 * noise(x, y, 380)
        wall = np.maximum(0, d - 440) * (0.75 + 0.75 * (wild - 0.3))
        wall = np.minimum(wall, 560 + 300 * noise(x, y, 500)) * smooth(1350, 760, x + 0.25 * np.abs(y)) * smooth(-1900, -1000, x)
        z = z + np.maximum(wall, 0) + 150 * smooth(470, 900, d) * (wild - 0.42) * smooth(1200, 700, x)
        sea = smooth(560, 660, x + 70 * noise(x, y, 210) - 0.10 * np.abs(y))
        z = z * (1 - sea) - 14 * sea
        z = z + (hill - z) * smooth(360, 330, r) * (hill > z)
        for q, top in LEVELS[1:]:
            z = np.where(r < q + 4, z + (top - z) * smooth(q + 1.5, q - 2.5, r), z)
        # The stair is let into the eastern slope.
        ramp = LEVELS[0][1] * np.clip((FOOT - x) / (FOOT - 150), 0, 1) - 2
        return np.where((np.abs(y) < 17) & (x > 150) & (x < FOOT + 6), np.minimum(z, np.maximum(ramp, 3)), z)

    def extra(x, y, z, slope):
        r = np.hypot(x, y)
        yield smooth(156, 150, r), PAVE, PAVING
        yield smooth(4.5, 1.5, z) * smooth(480, 540, x), (0.62, 0.58, 0.48), GRASS
        # Flowers whiten the green of the hill.
        yield 0.4 * smooth(0.25, 0.7, noise(x, y, 26)) * smooth(150, 170, r) * smooth(480, 380, r), (0.36, 0.38, 0.22), GRASS

    fine = np.arange(-372, 373, 7.0)
    far = np.concatenate([np.arange(-2000, -900, 62), np.arange(-900, -375, 27)])
    grid = np.concatenate([far, fine, -far[::-1]])
    c.ground(grid, grid, height, c.land((0.115, 0.205, 0.055), (0.36, 0.355, 0.35), snow=390, extra=extra, steep=(0.95, 1.3)))
    g = np.stack(np.broadcast_arrays(*np.meshgrid(np.arange(440, 2001, 120), np.arange(-2000, 2001, 160)), 0.0), 2).astype(float)
    c.surface(g, (0.04, 0.10, 0.125), WATER, uv=g[..., :2])

    rings = [np.array(arc(q, step=5)) for q in (128, 81)]
    spokes = [np.array([polar(q, a) for q in np.arange(106, 146, 5)]) for a in np.arange(12) * TAU / 12] + [np.array([polar(q, a) for q in np.arange(62, 98, 5)]) for a in np.arange(8) * TAU / 8]
    for line in (*rings, *spokes):
        c.road(line, 5.4, (0.68, 0.665, 0.62), lift=0.3)
    walls(c)
    stair(c)
    crown(c)
    placed = []
    for ring, count, r, h in ((104 + 26, 9, 4.0, 30), (80, 6, 4.4, 38)):
        for k in range(count):
            a = (k + 0.5) * TAU / count
            q = polar(ring + 13 if ring > 100 else ring + 12, a)
            elven.tower(c, *q, c.at(*q), r, h + 8 * (k % 3), WHITE_, ROOFS[k % 4], levels=3)
            placed.append((*q, r * 2.1 + 2))
    for k in range(7):
        a = (k + 0.25) * TAU / 7
        q = polar(116, a)
        elven.dome(c, *q, c.at(*q), 5.4, 8, WHITE_, ROOFS[(k + 1) % 4], bays=8)
        placed.append((*q, 9))

    def ok(x, y, half):
        r = math.hypot(x, y)
        if x > 0 and abs(y) < half + 9:
            return False
        return 105 + half < r < 148 - half or 60 + half < r < 98 - half

    def home(x, y, a, l, w):
        z = max(c.at(*p) for p in c.corners(x, y, a, l, w))
        c.box(x, y, a, l + 1, w + 1, z - 4, z + 0.5, PAVE, ASHLAR)
        elven.house(c, x, y, a, l, w, z + 0.5, rng.uniform(6.5, 11), ROOFS[rng.integers(3) if rng.random() < 0.85 else 3], WHITE_)

    c.settle([*rings, *spokes], ok, home, size=(10, 15), aspect=(0.55, 0.7), setback=3.6, spacing=(1.2, 5), skip=0.08, placed=placed)
    busy = [*rings, *spokes]
    clear = lambda x, y: ok(x, y, 2) and min(gap(x, y, s)[0] for s in busy) > 4.4 and all(math.hypot(x - u, y - v) > m + 2 for u, v, m in placed)
    c.spread(420, (-150, 150, -150, 150), clear, (1.8, 3.2), 0.0, color=(0.11, 0.18, 0.05), detail=1)
    c.spread(260, (-360, 360, -360, 360), lambda x, y: 170 < math.hypot(x, y) < 350 and not (x > 0 and abs(y) < 24) and noise(x, y, 80) > 0.15, (3, 5), 0.0, color=(0.13, 0.19, 0.05), detail=0, steep=1.4)
    c.spread(2200, (-1800, 900, -900, 900), lambda x, y: math.hypot(x, y) > 380 and 5 < c.at(x, y) < 260 and noise(x, y, 170) > 0.0 and not abs(y - 60 * math.sin(x / 520)) < 26, (5, 9), 0.35, color=(0.11, 0.17, 0.045), detail=-1, steep=1.0)
    c.road(spline([(FOOT + 8, 0), (440, 10), (520, -10), (590, 0)], 8), 9, (0.66, 0.64, 0.58), lift=0.4)
    c.road(spline([(-160, 0), (-250, 30), (-360, 20), (-640, -40), (-1100, -60), (-1900, 20)], 9), 8, (0.62, 0.60, 0.52), lift=0.5)
    c.reach = 20
    return c


def walls(c):
    r, top = LEVELS[0]
    half = 0.085
    for low, high in ((half, math.pi - half), (math.pi + half, TAU - half)):
        t = np.linspace(low, high, 80)
        line = np.array([polar(r, q) for q in t])
        elven.curtain(c, line, c.height(line[:, 0] * 1.03, line[:, 1] * 1.03) - 9, np.full(len(t), top + 7.0), 3.4, WHITE_, bay=9)
    for k in range(12):
        a = (k + 0.5) * TAU / 12
        elven.tower(c, *polar(r + 1, a), top - 6, 4.6, 27, WHITE_, ROOFS[k % 3], foot=14, levels=2)
    for a in (0, math.pi):
        elven.gate(c, *polar(r - 1, a), top, a, 13, 21, 4, WHITE_)
        for side in (-1, 1):
            elven.tower(c, *polar(side * 17, a + math.pi / 2, *polar(r, a)), top - 3, 5.4, 42, WHITE_, ROOFS[0], foot=16, levels=3, fins=8)
    for q, up in LEVELS[1:]:
        c.lathe(0, 0, [(q + 2.4, up - 20), (q + 1.6, up + 0.35), (q - 3, up + 0.35)], WHITE_, ASHLAR, 72)
        n = round(TAU * q / 9)
        for k in range(n):
            a = (k + 0.5) * TAU / n
            if away(a, 0) > 0.17 and away(a, math.pi) > 0.17:
                c.window(*polar(q + 1.95, a), up - 13.5, a, 5, 10.5, color=np.asarray(WHITE_) * 0.72, frame=0.2, out=0.3, pointed=True)
        gap_ = 7.5 / q
        for low, high in ((gap_, math.pi - gap_), (math.pi + gap_, TAU - gap_)):
            elven.rail(c, [polar(q + 0.6, a) for a in np.linspace(low, high, n // 2 + 1)], up + 0.3, WHITE_)
        for a in (0, math.pi):
            # Stairs join the terraces on the east and on the west.
            s = polar(q + 17, a)
            c.stairs(*s, a + math.pi, 12, up - LEVELS[1][1] + LEVELS[0][1] if q > 60 else LEVELS[1][1], up + 0.35, 17, (0.70, 0.685, 0.64), 26)
            for side in (-1, 1):
                elven.tower(c, *polar(side * 8.6, a + math.pi / 2, *polar(q + 1, a)), up - 5, 2.1, 12, WHITE_, ROOFS[0], levels=0, lamp=True, foot=11)


def stair(c):
    """The long white stairs from the side of the sea."""
    white = (0.72, 0.705, 0.66)
    x, top = FOOT, LEVELS[0][1]
    for k in range(FLIGHTS):
        low, high = 3 + (top - 3) * k / FLIGHTS, 3 + (top - 3) * (k + 1) / FLIGHTS
        c.stairs(x, 0, math.pi, 16, low, high, RUN, white, 34)
        for side in (-1, 1):
            for i in range(9):
                c.box(x - (i + 0.5) * RUN / 9, side * 9.3, 0, RUN / 9 + 0.02, 2.6, low - 14, low + (high - low) * (i + 1) / 9 + 1.5, WHITE_, ASHLAR)
        x -= RUN
        c.box(x - REST / 2, 0, 0, REST, 24, low - 10, high, white, ASHLAR, top_kind=PAVING)
        for side in (-1, 1):
            elven.rail(c, [(x - 0.8, side * 11.6), (x - REST + 0.8, side * 11.6)], high, WHITE_)
            if k < FLIGHTS - 1:
                elven.tower(c, x - REST / 2, side * 15, high, 2.6, 13, WHITE_, SILVER, levels=1, lamp=True, foot=16)
        x -= REST


def crown(c):
    """The great square with the Mindon, Galathilion and the hall of Finwe."""
    z = LEVELS[2][1] + 0.35
    c.lathe(0, 0, [(56, z), (0, z)], (0.70, 0.685, 0.63), PAVING, 64)
    for k in range(16):
        # Rays of silver and gold cross the pavement.
        a = k * TAU / 16
        tone = (0.52, 0.55, 0.58) if k % 2 else (0.58, 0.45, 0.18)
        c.quads([(*polar(21, a), z + 0.06), (*polar(29, a - 0.045), z + 0.06), (*polar(40, a), z + 0.06), (*polar(29, a + 0.045), z + 0.06)], tone, PAVING)
    # Mindon Eldalieva.
    c.lathe(0, 0, [(21, z), (21, z + 1), (20, z + 1), (20, z + 2), (0, z + 2)], WHITE_, ASHLAR, 40)
    elven.arcade(c, [polar(12, a) for a in np.linspace(0, TAU, 13)], z + 2, 6.2, 9, 0.4, WHITE_)
    c.lathe(0, 0, [(13, z + 11.6), (10.5, z + 14), (7.6, z + 21)], SILVER, TILES, 24)
    elven.tower(c, 0, 0, z + 2, 8.4, 124, WHITE_, SILVER, sides=20, fins=10, levels=8, steep=5.4)
    up = z + 2 + 124
    c.blob(0, 0, up + 8.6, 6.3, (0.62, 0.72, 0.80), GLOW, 1.25, 0, 6, 14, base=-1)
    # The White Tree grows in a round lawn before the tower.
    x, y = -31, 0
    c.lathe(x, y, [(9.5, z - 0.2), (9.5, z + 0.7), (8.9, z + 0.7), (8.9, z + 0.45)], WHITE_, ASHLAR, 36)
    c.lathe(x, y, [(8.9, z + 0.45), (0, z + 0.8)], (0.11, 0.21, 0.06), GRASS, 36)
    elven.white_tree(c, x, y, z + 0.6, 21, 7)
    # The king's house in the north and a hall of the Vanyar in the south.
    elven.hall(c, 2, 35, 0, 40, 13, z, 13, SILVER, WHITE_, rise=16, porch=2.6, bay=4.4)
    elven.hall(c, 2, -36, 0, 34, 12, z, 12, ROOFS[3], WHITE_, rise=14, porch=2.4, bay=4.2)
    for side in (-1, 1):
        elven.tower(c, 29, side * 33, z, 3.8, 40, WHITE_, ROOFS[0 if side > 0 else 3], levels=3)
        elven.tower(c, -26, side * 34, z, 3.4, 33, WHITE_, ROOFS[0 if side > 0 else 3], levels=3)
        elven.dome(c, 38, side * 14, z, 5, 8, WHITE_, SILVER, bays=8, foot=1)
        x = 24
        c.lathe(x, side * 15, [(4.6, z), (4.6, z + 0.9), (4.1, z + 0.9), (4.1, z + 0.5)], WHITE_, ASHLAR, 28)
        c.lathe(x, side * 15, [(4.1, z + 0.7), (0, z + 0.7)], (0.06, 0.16, 0.17), WATER, 28)
        t = np.linspace(0, 1, 8)
        for k in range(10):
            a = k * TAU / 10
            c.fall(np.column_stack([x + 3 * t * math.cos(a), side * 15 + 3 * t * math.sin(a), z + 0.7 + 14 * t * (1 - t) + 1.2 * (1 - t)]), 0.24, lift=0)
