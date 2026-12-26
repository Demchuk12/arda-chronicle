"""Valmar of many bells, the mound of Ezellohar with the Two Trees and the Ring of Doom.

The Silmarillion, chapter 1: Valmar stood in the midst of the plain beyond the mountains; before its
western gate was a green mound, Ezellohar, that Yavanna hallowed. Telperion had leaves of dark green, as
shining silver beneath, and a dew of silver light fell from his flowers. Laurelin bore leaves of a young
green like the opening beech, edged with gold, and flowers in clusters of yellow flame, each like a
glowing horn that spilled a golden rain. Varda hoarded the dews in great vats like shining lakes. The
Mahanaxar, the Ring of Doom, stood near the golden gates, with the thrones of the Valar. Chapter 8 names
the Wells of Varda, which Ungoliant drank dry, and the death of the Trees. The Book of Lost Tales tells of
the separate houses of the gods in the city: the forges and the court of Aule, the bronze house of Tulkas
with many storeys, Orome's halls with trees for pillars. The plan, open to the west, is ours.
"""

import math

import numpy as np

import elven
from elven import GILT, arcade, finial, spire
from kit import *
from places.almaren import great_dome
from lamps import beast, crowd, figure, parterre, stone_mountains

MARBLE = (0.68, 0.655, 0.60)
SILVER = (0.44, 0.49, 0.53)
GOLD_ = (0.66, 0.46, 0.14)
BRONZE = (0.36, 0.21, 0.09)
PAVE = (0.60, 0.575, 0.50)
LAWN = (0.105, 0.190, 0.045)
# The mound stands before the western gate; the Trees are given by their places on it and their heights.
EZELLOHAR = (-520.0, 0.0)
MOUND, FOOT, BROW = 52.0, 345.0, 150.0
FEET = ((-108.0, 60.0, 410.0), (112.0, -52.0, 375.0))
VATS = 440.0
RING = (250.0, 0.0, 56.0)
GATE = (470.0, 0.0)
# The plan of the city is drawn small and grows this many times about its gate, the Ring of Doom about its middle.
WIDE, WIDE_RING = 1.6, 1.35
# The curtain of the city bends open towards the west like a pair of arms.
WALL = spline([(300, 560), (395, 420), (452, 240), (470, 26)], 9)
BACK = spline([(300, 560), (420, 720), (700, 790), (1010, 700), (1230, 430), (1300, 0), (1230, -430), (1010, -700), (700, -790), (420, -720), (300, -560)], 12)
DARK = (-9600.0, 0.0)
PELORI = [(spline([(4300, -9000), (3900, -5200), (4200, -2400), (3700, -900)], 200), 1500, 1700), (spline([(3800, 1100), (4300, 2600), (3900, 5400), (4500, 9000)], 200), 1400, 1700)]


def build():
    c = City(1100)
    c.proud = 0.12
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        town = smooth(2600, 2100, np.hypot(x - 934, y))
        z = 12 * noise.soft(x, y, 500) * (1 - town) * smooth(300, 700, r) + 3
        z = np.maximum(z, stone_mountains(c, x, y, PELORI, 900) * smooth(2300, 3300, x))
        # Taniquetil, whitest and highest, in the south-east.
        d = np.hypot(x - 4300, y + 3300)
        t = np.clip(1 - (d + 160 * noise(x, y, 500)) / 2500, 0, 1)
        z = np.maximum(z, 3300 * (0.4 * t + 0.6 * t**2.3) + 420 * (noise.broken(x, y, 640, 5) - 0.4) * np.sin(np.pi * t))
        z = z + MOUND * smooth(FOOT, BROW, np.hypot(x - EZELLOHAR[0], y - EZELLOHAR[1]) + 14 * noise(x, y, 120))
        # The city rises a little towards the east.
        z = z + 42 * smooth(610, 1560, x) * smooth(1380, 1020, np.abs(y)) * town
        g = np.hypot(x - DARK[0], y - DARK[1])
        z = np.where(g < 1900, 3 + 9 * noise.soft(x, y, 300) * smooth(300, 700, g) + MOUND * smooth(FOOT, BROW, g + 14 * noise(x, y, 120)), z)
        return z

    def extra(x, y, z, slope):
        level = smooth(0.7, 0.3, slope)
        r, g = np.hypot(x - EZELLOHAR[0], y - EZELLOHAR[1]), np.hypot(x - DARK[0], y - DARK[1])
        yield smooth(-0.1, 0.5, noise(x, y, 130)) * 0.5 * level, (0.080, 0.155, 0.040), GRASS
        yield smooth(0.2, 0.6, noise(x, y, 70)) * 0.45 * level, (0.30, 0.27, 0.075), GRASS
        yield smooth(380, 280, r) * 0.7, (0.115, 0.225, 0.055), GRASS
        yield smooth(1300, 450, g) * 0.9 * level, (0.085, 0.078, 0.060), GRASS
        yield smooth(390, 230, g + 34 * noise(x, y, 60)) * 0.9, (0.042, 0.038, 0.035), BASALT

    xs = np.concatenate([DARK[0] + np.concatenate([np.arange(-2900, -520, 150), np.arange(-500, 501, 20.0), np.arange(540, 2700, 150)]), np.arange(-6600, -1700, 300), np.arange(-1650, -950, 60), np.arange(-920, -130, 15.0), np.arange(-118, 1860, 25.0), np.arange(1890, 3000, 60), np.arange(3060, 6600, 95), np.arange(6900, 14000, 700)])
    ys = np.concatenate([np.arange(-14000, -5200, 800), np.arange(-5000, -1330, 110), np.arange(-1290, -400, 28.0), np.arange(-390, 391, 15.0), np.arange(408, 1300, 28.0), np.arange(1340, 5100, 110), np.arange(5300, 14000, 800)])
    c.ground(xs, ys, height, c.land(LAWN, (0.37, 0.365, 0.37), snow=1050, steep=(0.6, 1.0), extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    (u, v, h), (p, q, k) = FEET
    telperion(c, EZELLOHAR[0] + u, EZELLOHAR[1] + v, h)
    laurelin(c, EZELLOHAR[0] + p, EZELLOHAR[1] + q, k)
    wells(c)
    with c.grown(*RING[:2], c.at(*RING[:2]), WIDE_RING):
        ring_of_doom(c)
    with c.grown(*GATE, c.at(*GATE), WIDE):
        gates(c)
        placed = halls(c)
        town(c, placed)
    c.road(spline([(EZELLOHAR[0] + FOOT - 10, 0), (0, 0), (158, 0)], 12), 14, PAVE, lift=0.6)
    c.road(spline([(342, 0), (400, 0), (464, 0)], 8), 24, PAVE, lift=0.6)
    country(c)
    darkened(c)
    c.reach = 30
    return c


# The Two Trees


def trunk(c, x, y, z, h, bark, twist, girth=0.052, rows=(-0.03, 0.0, 0.02, 0.05, 0.10, 0.18, 0.28, 0.40, 0.50)):
    """A fluted stock that spreads into roots; returns the place where the limbs part."""
    a = np.linspace(0, TAU, 85)
    out = []
    for t in rows:
        flare = 1 + 1.9 * math.exp(-max(t, 0) / 0.028)
        deep = 0.10 + 0.42 * math.exp(-max(t, 0) / 0.05)
        q = h * girth * flare * (1 - 0.75 * max(t, 0)) * (1 + deep * np.cos(7 * a + twist * t * 9))
        lean = h * 0.03 * math.sin(4 * t) * (1 if twist > 0 else -1)
        out.append(np.column_stack([x + lean + q * np.cos(a), y + q * np.sin(a), np.full(85, z + h * t)]))
    c.surface(np.stack(out), bark, PLASTER, True)
    return np.array([x + h * 0.03 * math.sin(4 * rows[-1]) * (1 if twist > 0 else -1), y, z + h * rows[-1]])


def limbs(c, rng, fork, h, bark, count, spread, droop):
    """Boughs from the stock with their boughs; returns twig ends as (point, direction, rank)."""
    ends = []
    for k in range(count):
        t = (k + 0.5) / count
        b = k * 2.39996 + rng.uniform(-0.25, 0.25)
        low = fork - (0, 0, h * (0.20 * (1 - t) - 0.02))
        reach = h * spread * (1.05 - 0.75 * t) * rng.uniform(0.9, 1.1)
        rise = h * (0.10 + 0.40 * t)
        q = np.linspace(0, 1, 9)
        path = low + np.column_stack([reach * q * math.cos(b), reach * q * math.sin(b), rise * q**0.75 - droop * h * q**3 * (1 - 0.5 * t)])
        path += np.cumsum(rng.normal(0, h * 0.006, (9, 3)), 0) * q[:, None]
        c.tube(path, h * 0.019 * (1.15 - 0.6 * t), bark, PLASTER, 7, h * 0.004)
        for j in range(11):
            u = 0.30 + 0.70 * (j + 0.5) / 11
            p = np.array([np.interp(u, q, path[:, i]) for i in range(3)])
            d = b + (1 if j % 2 else -1) * rng.uniform(0.5, 1.2)
            long = h * rng.uniform(0.09, 0.15) * (1.2 - 0.5 * u)
            tip = p + (long * math.cos(d), long * math.sin(d), long * rng.uniform(0.1, 0.55) - droop * long)
            c.tube([p, (p + tip) / 2 + (0, 0, long * 0.08), tip], h * 0.0055, bark, PLASTER, 4, h * 0.0014)
            ends += [((p + tip) / 2, d, 0), (tip, d, 1)]
        ends.append((path[-1], b, 1))
    return ends


def leaves(c, rng, ends, h, top, under, size):
    """Sprays round every twig: one tone above, another that shows beneath."""
    spots, out, tones = [], [], []
    for p, b, _ in ends:
        for _ in range(17):
            q = rng.normal(0, 1, 3)
            q /= np.linalg.norm(q)
            below = q[2] < -0.15
            spots.append(p + q * h * rng.uniform(0.022, 0.044) * (1, 1, 0.7) + (0, 0, h * 0.006))
            out.append(q if not below else (q[0], q[1], -0.4))
            tones.append(np.asarray(under if below or rng.random() < 0.16 else top) * rng.uniform(0.78, 1.18) * (1 if below else 0.85 + 0.3 * q[2]))
    n = len(spots)
    c.sprays(np.array(spots), np.array(out), rng.uniform(*size, n), np.array(tones), BROAD, rng.uniform(0, TAU, n))


def halo(c, x, y, z, r, tone, count, seed, dense=0.09):
    """Light that hangs in the air round a tree."""
    rng = np.random.default_rng(seed)
    q = rng.normal(0, 1, (count, 3))
    q *= (r * rng.uniform(0.2, 1.0, count) / np.linalg.norm(q, axis=1))[:, None]
    c.sprays(np.array([x, y, z]) + q * (1, 1, 0.7), np.tile((0, 0, 1), (count, 1)), rng.uniform(0.4, 0.75, count) * r, tone, SMOKE, rng.uniform(0, TAU, count), dense)


def telperion(c, x, y, h):
    rng = np.random.default_rng(42)
    z = c.at(x, y) - 1
    bark = (0.40, 0.43, 0.45)
    fork = trunk(c, x, y, z, h, bark, 1)
    ends = limbs(c, rng, fork, h, bark, 31, 0.40, 0.03)
    leaves(c, rng, ends, h, (0.055, 0.135, 0.085), (0.50, 0.59, 0.64), (3.3, 6.6))
    # Silver flowers without number, and the dew that falls from them.
    for p, b, _ in ends:
        for _ in range(3):
            q = p + rng.normal(0, h * 0.024, 3) - (0, 0, h * 0.012)
            c.blob(*q, rng.uniform(1.2, 2.2), (0.34, 0.54, 0.88), GLOW, 0.8, 0.1, 2, 5, base=-1)
        if rng.random() < 0.22:
            c.lathe(p[0], p[1], [(0, p[2] - h * rng.uniform(0.07, 0.13)), (0.36, p[2] - h * 0.05), (0, p[2] - h * 0.02)], (0.34, 0.54, 0.88), GLOW, 4)
    halo(c, x, y, z + h * 0.68, h * 0.52, (0.36, 0.60, 1.0), 20, 5, 0.13)
    pool_of_light(c, x, y, z, (0.34, 0.52, 0.85), rng)


def laurelin(c, x, y, h):
    rng = np.random.default_rng(77)
    z = c.at(x, y) - 1
    bark = (0.42, 0.33, 0.19)
    fork = trunk(c, x, y, z, h, bark, -1, girth=0.058)
    ends = limbs(c, rng, fork, h, bark, 29, 0.52, 0.17)
    leaves(c, rng, ends, h, (0.235, 0.300, 0.055), (0.66, 0.44, 0.09), (3.3, 6.8))
    # Flowers hang in clusters of yellow flame, each like a glowing horn.
    for p, b, rank in ends:
        for k in range(4 if rank else 2):
            m = p + (*rng.normal(0, h * 0.018, 2), -h * (0.022 + 0.016 * k))
            s = rng.uniform(1.6, 2.7)
            c.lathe(m[0], m[1], [(1.05 * s, m[2] - 3.1 * s), (0.50 * s, m[2] - 1.9 * s), (0.22 * s, m[2])], (0.92, 0.40, 0.035), GLOW, 5)
        if rng.random() < 0.2:
            c.lathe(p[0], p[1], [(0, p[2] - h * rng.uniform(0.12, 0.2)), (0.34, p[2] - h * 0.09), (0, p[2] - h * 0.06)], (0.92, 0.42, 0.05), GLOW, 4)
    halo(c, x, y, z + h * 0.62, h * 0.55, (1.0, 0.62, 0.12), 20, 6, 0.13)
    pool_of_light(c, x, y, z, (0.90, 0.45, 0.07), rng)


def pool_of_light(c, x, y, z, tone, rng):
    """Dew that lies on the grass under a tree, and flowers in its light."""
    for _ in range(420):
        b, r = rng.uniform(0, TAU), 165 * math.sqrt(rng.random())
        q = polar(r, b, x, y)
        if r < 27:
            continue
        c.blob(*q, c.at(*q) + 0.2, rng.uniform(0.35, 1.0), tone, GLOW if rng.random() < 0.6 else PLASTER, 0.5, 0.1, 2, 5, base=0)


def wells(c):
    """Great vats like shining lakes, where Varda hoarded the dews."""
    for k in range(10):
        a = (k + 0.5) * TAU / 10
        if away(a, 0) < 0.5:
            continue
        x, y = polar(VATS, a, *EZELLOHAR)
        silver = math.cos(a) * (FEET[0][0] - FEET[1][0]) + math.sin(a) * (FEET[0][1] - FEET[1][1]) > 0
        tone, rim = ((0.07, 0.19, 0.46), SILVER) if silver else ((0.60, 0.21, 0.010), GOLD_)
        z = c.at(x, y)
        with c.grown(x, y, z, 1.9):
            c.lathe(x, y, [(25, z - 3), (25, z + 1), (22.5, z + 1), (21.5, z + 5.6), (23.4, z + 6.8), (23.4, z + 7.6), (20.6, z + 7.6), (20.6, z + 6)], MARBLE, ASHLAR, 56)
            c.lathe(x, y, [(23.7, z + 6.6), (24.1, z + 7.2), (23.7, z + 7.9)], rim, METAL, 56)
            c.lathe(x, y, [(20.7, z + 6.9), (0, z + 6.9)], tone, GLOW, 40)
            for j in range(20):
                b = j * TAU / 20
                elven.slab(c, *polar(22.6, b, x, y), z + 1, b, elven.leaf(1.5, 7), 0.6, MARBLE)
        halo(c, x, y, z + 20, 38, (0.45, 0.68, 1.0) if silver else (1.0, 0.68, 0.22), 4, 30 + k, 0.08)
        c.road(spline([polar(336, a, *EZELLOHAR), polar(394, a, *EZELLOHAR)], 8), 11, PAVE, lift=0.5)


def ring_of_doom(c):
    """Mahanaxar: fourteen thrones in a ring, open to the sky."""
    x, y, r = RING
    z = c.at(x, y)
    c.lathe(x, y, [(r + 17, z - 4), (r + 17, z + 0.9), (r + 13, z + 0.9), (r + 13, z + 1.8), (r + 9, z + 1.8), (r + 9, z + 2.7), (r - 11, z + 2.7), (r - 11, z + 1.6), (0, z + 1.6)], PAVE, PAVING, 64)
    c.lathe(x, y, [(r * 0.45, z + 1.75), (r * 0.42, z + 1.75), (r * 0.42, z + 1.6)], GOLD_, METAL, 48)
    tones = ((0.10, 0.20, 0.42), (0.55, 0.60, 0.68), (0.07, 0.25, 0.28), (0.12, 0.26, 0.07), (0.36, 0.17, 0.06), (0.17, 0.16, 0.19), (0.33, 0.09, 0.07))
    for k in range(14):
        a = (k + 0.5) * TAU / 14
        p = polar(r, a, x, y)
        great = k in (0, 13)
        tall = 21 if great else 15
        c.lathe(*p, [(7, z + 2.6), (7, z + 4), (5.6, z + 4), (5.6, z + 5.2), (0, z + 5.2)], MARBLE, ASHLAR, 16)
        c.box(*p, a, 4.4, 6.4, z + 5.2, z + 8.2, MARBLE, PLASTER, top_color=tones[k // 2])
        back = polar(2.6, a, *p)
        elven.slab(c, *back, z + 5.2, a, elven.leaf(7.6, tall), 1.1, MARBLE)
        elven.slab(c, *polar(-0.62, a, *back), z + 8, a, elven.leaf(4.8, tall * 0.62), 0.3, tones[k // 2])
        for s in (-1, 1):
            c.box(*polar(s * 3.5, a + math.pi / 2, *p), a, 4.8, 1.0, z + 5.2, z + 10.2, MARBLE, PLASTER)
        finial(c, *back, z + 5.2 + tall, 2.4)
    # The Valar sit in council.
    robes = ((0.14, 0.26, 0.56), (0.62, 0.65, 0.74), (0.10, 0.30, 0.36), (0.18, 0.34, 0.12), (0.45, 0.22, 0.08), (0.24, 0.22, 0.28), (0.42, 0.12, 0.08))
    for k in range(14):
        a = (k + 0.5) * TAU / 14
        figure(c, *polar(r - 7.6, a, x, y), z + 2.7, a + math.pi, 7.6 if k in (0, 13) else 6.6, robes[k // 2], None, GILT, METAL)


# The city


def bell_tower(c, x, y, r, h, cap):
    """An open lantern with a great bell under a gilded or silver cap."""
    z = c.at(x, y)
    c.lathe(x, y, [(r * 1.5, z - 4), (r * 1.35, z + 2), (r * 1.08, z + h * 0.10), (r * 0.94, z + h * 0.5), (r * 0.90, z + h)], MARBLE, ASHLAR, 12)
    for k in range(8):
        a = k * TAU / 8
        c.tube([(*polar(r * 1.45, a, x, y), z - 1), (*polar(r * 1.10, a, x, y), z + h * 0.16), (*polar(r * 0.96, a, x, y), z + h * 0.96)], r * 0.11, MARBLE, PLASTER, 4, flat=True)
    for t in (0.34, 0.66):
        c.lathe(x, y, [(r * 0.98, z + h * t), (r * 1.10, z + h * t + 0.5), (r * 1.10, z + h * t + 1.3), (r * 0.98, z + h * t + 1.8)], cap, METAL, 12)
        for k in range(4):
            a = k * TAU / 4 + t
            c.window(*polar(r * 0.95, a, x, y), z + h * (t - 0.20), a, r * 0.34, h * 0.13, frame=0.2, pointed=True)
    top = z + h
    c.lathe(x, y, [(r * 0.9, top - r * 0.4), (r * 1.36, top), (r * 1.36, top + r * 0.2), (0, top + r * 0.2)], MARBLE, PLASTER, 12)
    arcade(c, [polar(r * 1.12, a, x, y) for a in np.linspace(0, TAU, 9)], top + r * 0.2, r * 0.86, r * 2.5, r * 0.08, MARBLE, beam=r * 0.22, depth=r * 0.16, sides=4)
    c.lathe(x, y, [(r * 0.62, top + r * 0.75), (r * 0.52, top + r * 0.9), (r * 0.40, top + r * 1.5), (r * 0.18, top + r * 1.9), (0.06 * r, top + r * 2.6)], GOLD_, METAL, 10)
    base = top + r * 2.9
    c.lathe(x, y, [(r * u, base + r * v) for u, v in ((1.30, 0), (1.34, 0.2), (1.22, 0.62), (0.86, 1.12), (0.46, 1.55), (0.20, 2.1), (0.07, 3.0), (0.02, 4.2))], cap, METAL, 14)
    finial(c, x, y, base + r * 4.0, r * 0.5)


def gates(c):
    """The golden gates in the western wall, with the wall bending away on both sides."""
    x, y = GATE
    for s in (-1, 1):
        line = WALL * (1, s)
        line = line[::-1] if s > 0 else line
        level = np.array([c.at(*p) for p in line])
        elven.curtain(c, line, level - 4, level + 17, 4.2, MARBLE, bay=11)
        for k in (6, 21, 36, 51):
            p = WALL[k] * (1, s)
            bell_tower(c, *p, 5.4, 34 + 6 * (k % 4), (SILVER, GOLD_)[(k // 15) % 2])
    z = c.at(x, y)
    for s in (-1, 1):
        bell_tower(c, x, y + s * 25, 9, 62, GOLD_)
        # The leaves stand open; they are of gold, pierced with the shapes of the Trees.
        c.box(x - 11, y + s * 15.2, 0, 24, 1.0, z, z + 33, GOLD_, METAL)
        for k in range(5):
            c.box(x - 20 + 4.6 * k, y + s * 14.4, 0, 0.8, 0.7, z + 1, z + 32, (0.80, 0.60, 0.24), METAL)
        c.tube([(x - 11, y + s * 14.2, z + 2), (x - 11, y + s * 14.2, z + 17)], 0.8, (0.86, 0.70, 0.34), METAL, 6)
        for k in range(8):
            b = 0.35 + k * 0.35
            c.tube([(x - 11, y + s * 14.2, z + 13 + k * 0.5), (x - 11 + 8 * math.cos(b), y + s * 14.2, z + 20 + 7 * math.sin(b))], 0.32, (0.86, 0.70, 0.34), METAL, 4)
    elven.gate(c, x, y, z, math.pi, 30, 46, 5, MARBLE)
    spire(c, x, y, z + 62, 5, GOLD_, 3.4, petals=8, trim=MARBLE)


def halls(c):
    """The houses of the Valar along the great court and the avenue."""
    placed = []

    def keep(x, y, r):
        placed.append((x, y, r))
        return x, y, c.at(x, y)

    # Manwe and Varda, when they came down from the mountain.
    x, y, z = keep(1120, 0, 88)
    c.lathe(x, y, [(84, z - 5), (84, z + 3), (76, z + 3), (76, z + 6), (0, z + 6)], PAVE, PAVING, 56)
    great_dome(c, x, y, z + 6, 44, 42, (0.20, 0.33, 0.56), 22)
    for s in (-1, 1):
        great_dome(c, x - 8, y + s * 66, z + 3, 15, 20, SILVER, 10)
    # Aule: a square court with forges.
    x, y, z = keep(800, 410, 84)
    stone = (0.47, 0.42, 0.35)
    for u, v, l, w, h in ((0, 46, 120, 26, 26), (0, -46, 120, 26, 26), (-47, 0, 26, 66, 20), (47, 0, 26, 66, 34)):
        c.box(x + u, y + v, 0, l, w, z - 5, z + h, stone, ASHLAR, top=False)
        c.box(x + u, y + v, 0, l + 3, w + 3, z + h, z + h + 2, np.multiply(stone, 1.2), ASHLAR)
        c.swept(x + u, y + v, 0 if l > w else math.pi / 2, max(l, w) - 2, min(l, w) - 2, z + h + 2, 11, color=BRONZE, curl=1.2, kind=METAL, finials=False)
        for q in np.linspace(-max(l, w) / 2 + 8, max(l, w) / 2 - 8, max(4, round(max(l, w) / 13))):
            for s in (-1, 1):
                p = (x + u + q, y + v + s * w / 2) if l > w else (x + u + s * l / 2, y + v + q)
                a = s * math.pi / 2 if l > w else (0 if s > 0 else math.pi)
                c.window(*p, z + 5, a, 4, h * 0.55, color=(0.95, 0.42, 0.10), frame=0.6, glow=True)
    for u, v in ((-56, 56), (56, 56), (56, -56), (-56, -56)):
        c.lathe(x + u, y + v, [(8, z - 4), (6.4, z + 24), (5.2, z + 58), (6.4, z + 61), (4.6, z + 61)], stone, ASHLAR, 8, flat=True)
        t = np.linspace(0, 1, 9)
        c.smoke(np.column_stack([x + u + 70 * t**1.3, y + v + 20 * t, z + 62 + 90 * t]), 3 + 10 * t, tone=(0.44, 0.43, 0.42), dense=0.3, each=3)
    # Tulkas: a house of bronze in many storeys.
    x, y, z = keep(840, -420, 58)
    for k in range(6):
        r = 40 - 5.4 * k
        c.lathe(x, y, [(r, z + 15 * k - (4 if k == 0 else 0)), (r, z + 15 * k + 11), (r + 3, z + 15 * k + 12.5), (r + 3, z + 15 * k + 14), (r - 6, z + 15 * k + 15)], BRONZE if k % 2 else MARBLE, METAL if k % 2 else ASHLAR, 24)
        n = 16 - 2 * k
        for j in range(n):
            a = (j + 0.5) * TAU / n
            c.window(*polar(r, a, x, y), z + 15 * k + 1.5, a, 3.4, 8, frame=0.4, color=(0.5, 0.28, 0.08), glow=j % 3 == 0)
            c.lathe(*polar(r + 2.2, j * TAU / n, x, y), [(0.8, z + 15 * k), (0.6, z + 15 * k + 12)], BRONZE, METAL, 6)
    c.flame(x, y, z + 91, 12, 6, 0.4)
    # Orome: a hall whose pillars are living trees.
    x, y, z = keep(620, -560, 60)
    c.box(x, y, 0.5, 92, 44, z - 4, z + 1, PAVE, PAVING)
    for u in np.linspace(-40, 40, 7):
        for s in (-1, 1):
            p = polar(s * 17, 0.5 + math.pi / 2, *polar(u, 0.5, x, y))
            c.tree(*p, 9.5, z, color=(0.12, 0.21, 0.05), tall=2.1, detail=1)
    c.box(x, y, 0.5, 60, 14, z + 1, z + 12, (0.36, 0.26, 0.15), TIMBER)
    c.swept(x, y, 0.5, 66, 19, z + 12, 10, color=(0.10, 0.16, 0.07))
    # Yavanna and Vana: gardens under a dome of glass and leaves.
    x, y, z = keep(620, 570, 62)
    great_dome(c, x, y, z, 26, 22, (0.13, 0.27, 0.12), 14)
    for k in range(16):
        q = polar(46 + 5 * (k % 2), k * TAU / 16, x, y)
        c.tree(*q, 6.5, color=((0.14, 0.24, 0.05), (0.42, 0.30, 0.34), (0.36, 0.30, 0.08))[k % 3], detail=1)
    # Vaire, whose webs clothe the halls of Mandos; Este and Irmo; Nessa; Ulmo's empty seat has no house.
    x, y, z = keep(1010, -215, 46)
    elven.hall(c, x, y, 1.2, 62, 20, z, 22, tiles=(0.16, 0.15, 0.24), color=(0.50, 0.49, 0.52), rise=22, porch=4.6, bay=6)
    x, y, z = keep(1000, 215, 44)
    great_dome(c, x, y, z, 20, 19, (0.42, 0.44, 0.50), 12)
    x, y, z = keep(620, -200, 40)
    great_dome(c, x, y, z, 17, 17, GOLD_, 12)
    x, y, z = keep(620, 215, 40)
    elven.hall(c, x, y, 0, 54, 19, z, 19, tiles=(0.20, 0.32, 0.38), color=MARBLE, rise=21, porch=4.2, bay=5.6)
    # The great court with bells, where the avenue widens.
    x, y, z = keep(820, 0, 92)
    c.lathe(x, y, [(88, z - 3), (88, z + 0.8), (0, z + 0.8)], PAVE, PAVING, 64)
    c.lathe(x, y, [(16, z), (16, z + 3), (14, z + 3), (14, z + 2)], MARBLE, ASHLAR, 32)
    c.lathe(x, y, [(14.1, z + 2.5), (0, z + 2.5)], (0.07, 0.19, 0.22), WATER, 32)
    for k in range(12):
        a = (k + 0.5) * TAU / 12
        q = polar(76, a, x, y)
        bell_tower(c, *q, 3.8 + 0.8 * (k % 2), 40 + 11 * ((k * 5) % 4), (GOLD_, SILVER, SILVER)[k % 3])
    for k, (x, y, r, h) in enumerate(((530, 330, 5, 58), (540, -330, 5.4, 66), (720, 640, 5, 52), (740, -650, 5, 56), (930, 560, 5.6, 72), (950, -560, 5.4, 64), (1160, 330, 6, 78), (1170, -330, 6, 74), (1220, 150, 5, 60), (1225, -150, 5, 62), (690, 90, 4.6, 50), (690, -90, 4.6, 54))):
        keep(x, y, r * 1.6)
        bell_tower(c, x, y, r, h, (SILVER, GOLD_)[k % 2])
    return placed


def town(c, placed):
    """Streets with white houses between the great halls, for the Maiar and the Vanyar."""
    rng = c.rng
    # The eastern wall has gardens and many openings.
    level = np.array([c.at(*p) for p in BACK])
    line = BACK[::-1]
    elven.curtain(c, line, level[::-1] - 4, level[::-1] + 9, 3.0, MARBLE, bay=12)
    # Gardens with fountains lie on both sides of the avenue and before the houses of the Valar.
    for x, y, r in ((648, 62, 32), (648, -62, 32), (724, 74, 26), (724, -74, 26), (900, 96, 30), (900, -96, 30), (980, 84, 26), (980, -84, 26), (690, 440, 26), (980, 420, 26), (980, -420, 26), (1120, 150, 26), (1120, -150, 26), (740, -430, 24)):
        if all(math.dist((x, y), p[:2]) > p[2] + r * 0.6 for p in placed):
            placed.append((x, y, r + 3))
            parterre(c, x, y, r, rng, PAVE, lift=0.3)
    robes = ((0.68, 0.66, 0.60), (0.60, 0.44, 0.14), (0.42, 0.52, 0.66), (0.20, 0.32, 0.14), (0.40, 0.12, 0.09))
    spots = []
    for _ in range(150):
        m = (rng.uniform(490, 1030), rng.uniform(-7, 7)) if rng.random() < 0.6 else (rng.uniform(425, 466), rng.uniform(-6, 6))
        for k in range(int(rng.integers(1, 4))):
            q = (m[0] + rng.normal(0, 1.5), m[1] + rng.normal(0, 1.5))
            spots.append((*q, rng.uniform(0, TAU), c.at(*q) + 0.7))
    crowd(c, rng, spots, robes, 1.5)
    for k in range(9):
        q = polar(rng.uniform(240, 330), rng.uniform(3.4, 5.0), *EZELLOHAR)
        beast(c, *q, c.at(*q), rng.uniform(0, TAU), rng.uniform(2.0, 2.8), "elk", rng, c.tint((0.62, 0.58, 0.52), 0.1))
    streets = [
        spline([(484, 0), (600, 0), (728, 0)], 8),
        spline([(910, 0), (980, 0), (1030, 0)], 8),
        spline([(520, 0), (560, 160), (560, 300), (480, 430), (420, 560)], 8),
        spline([(520, 0), (560, -160), (560, -300), (480, -430), (420, -560)], 8),
        spline([(560, 300), (680, 330), (830, 270), (960, 290), (1100, 230), (1200, 60)], 8),
        spline([(560, -300), (680, -330), (830, -270), (960, -300), (1100, -230), (1200, -60)], 8),
        spline([(480, 430), (560, 470), (700, 520), (900, 640), (1080, 500), (1190, 260)], 8),
        spline([(480, -430), (560, -470), (740, -520), (900, -640), (1080, -500), (1190, -260)], 8),
        spline([(820, 92), (820, 190), (830, 270)], 8),
        spline([(820, -92), (820, -190), (830, -270)], 8),
        spline([(420, 560), (520, 670), (720, 720), (900, 640)], 8),
        spline([(420, -560), (520, -670), (720, -720), (900, -640)], 8),
    ]
    for s in streets:
        c.road(s, 7.5, PAVE, lift=0.7)
    ring = np.vstack([WALL, (WALL * (1, -1))[::-1]])
    outline = np.vstack([WALL[::-1], BACK[1:], (WALL * (1, -1))])

    def ok(x, y, half):
        return bool(inside(np.array([x]), np.array([y]), outline)[0]) and gap(x, y, ring)[0] > 14 + half and gap(x, y, BACK)[0] > 12 + half

    def home(x, y, a, l, w):
        z = min(c.at(*p) for p in c.corners(x, y, a, l, w))
        c.box(x, y, a, l + 1, w + 1, z - 4, z + 1.2, PAVE, ASHLAR)
        elven.house(c, x, y, a, l, w, z + 1.2, rng.uniform(5.5, 10), ((0.36, 0.42, 0.46), (0.42, 0.46, 0.48), (0.50, 0.37, 0.13), (0.17, 0.27, 0.30))[int(rng.integers(0, 4))], MARBLE)

    c.settle(streets, ok, home, size=(11, 17), aspect=(0.55, 0.72), setback=4.6, spacing=(4, 11), skip=0.12, placed=placed)
    roads = [s[::3] for s in streets]
    clear = lambda x, y: ok(x, y, 2) and min(gap(x, y, s)[0] for s in roads) > 7 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in placed)
    c.spread(820, (320, 1290, -780, 780), clear, (2.6, 4.8), 0.05, color=(0.12, 0.195, 0.05), detail=0)
    c.spread(120, (320, 1290, -780, 780), clear, (2.4, 3.6), 0.0, color=(0.46, 0.38, 0.12), detail=0)


def country(c):
    """The plain of Valinor: groves, gardens and white roads."""
    noise = c.noise
    c.road(spline([(EZELLOHAR[0] - FOOT, 0), (-1050, 40), (-1300, -50), (-1700, 40), (-3000, 0)], 14), 10, PAVE, lift=0.8)
    for s in (-1, 1):
        c.road(spline([(-1000, s * 30), (-960, s * 420), (-560, s * 800), (-40, s * 1010), (420, s * 1330), (1300, s * 1560), (2600, s * 1200)], 14), 8, PAVE, lift=0.8)
    clear = lambda x, y: math.dist((x, y), EZELLOHAR) > 540 and not (180 < x < 1840 and abs(y) < 1320) and math.hypot(x - RING[0], y) > 100 and abs(y) > 24
    c.spread(2100, (-1500, 3000, -2000, 2000), lambda x, y: clear(x, y) and float(noise(np.float64(x), np.float64(y), 260)) > 0.12, (6, 13), 0.15, color=(0.105, 0.175, 0.045), detail=-1)


def darkened(c):
    """The mound on the day the light failed: both Trees dead, the Wells dry."""
    X, Y = DARK
    ash = (0.050, 0.047, 0.045)
    for (x, y, h), seed, twist, spread, droop in ((FEET[0], 42, 1, 0.40, 0.10), (FEET[1], 77, -1, 0.52, 0.26)):
        rng = np.random.default_rng(seed)
        z = c.at(X + x, Y + y) - 1
        fork = trunk(c, X + x, Y + y, z, h, ash, twist, girth=0.054)
        ends = limbs(c, rng, fork, h, ash, 20, spread, droop)
        # A few leaves hang like rags; the rest lies on the ground.
        few = [e for e in ends if rng.random() < 0.16]
        leaves(c, rng, few, h * 0.7, (0.060, 0.052, 0.040), (0.075, 0.070, 0.066), (3.4, 6.2))
        # The wound of the spear, and the sap run dry below it.
        b = -2.2 if twist > 0 else -1.2
        q = polar(h * 0.062, b, X + x, Y + y)
        for k in range(5):
            g = b + (k - 2) * 0.09
            top = z + h * (0.15 + 0.02 * (k % 2))
            c.tube([(*polar(h * 0.060, g, X + x, Y + y), top), (*polar(h * 0.066, g, X + x, Y + y), z + h * 0.07), (*polar(h * 0.115, g, X + x, Y + y), z + 0.5)], 2.0, (0.012, 0.010, 0.012), PLASTER, 5, 1.0)
        c.blob(*q, z + h * 0.16, 7.0, (0.012, 0.010, 0.012), BASALT, 1.6, 0.3, 4, 8, base=-1)
        for _ in range(260):
            q = polar(h * 0.55 * math.sqrt(rng.random()), rng.uniform(0, TAU), X + x, Y + y)
            c.blob(*q, c.at(*q), rng.uniform(0.7, 2.0), (0.085, 0.072, 0.052), PLASTER, 0.25, 0.3, 2, 5, base=0)
    for k in range(10):
        a = (k + 0.5) * TAU / 10
        if away(a, 0) < 0.5:
            continue
        x, y = polar(VATS, a, X, Y)
        z = c.at(x, y)
        c.lathe(x, y, [(q * 1.9, z + 1.9 * h) for q, h in ((25, -3), (25, 1), (22.5, 1), (21.5, 5.6), (23.4, 6.8), (23.4, 7.6), (20.6, 7.6), (20.2, 0.6), (0, 0.4))], (0.20, 0.19, 0.18), ASHLAR, 32)
        rng = np.random.default_rng(k)
        # Threads of the Unlight still hang from rim to rim.
        for _ in range(5):
            u, v = rng.uniform(0, TAU, 2)
            p, q = (*polar(42, u, x, y), z + 14), (*polar(42, v, x, y), z + 14)
            c.tube([p, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z + 8.5), q], 0.42, (0.02, 0.018, 0.022), PLASTER, 4)
    rng = np.random.default_rng(8)
    for _ in range(16):
        t = np.linspace(0, 1, 8)
        b = rng.uniform(0, TAU)
        c.smoke(np.column_stack([*polar(rng.uniform(80, 400), b, X, Y), 0]) + np.column_stack([190 * t * math.cos(b + 1.6), 190 * t * math.sin(b + 1.6), c.at(X, Y) - 34 + 50 * t]), 32 + 46 * t, tone=(0.012, 0.011, 0.014), dense=0.5, each=3)
