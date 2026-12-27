"""Alqualonde, the Haven of the Swans.

The Silmarillion, chapters 5 and 9. A harbour of the Teleri north of the Calacirya under clear stars;
its gate is an arch of living rock carved by the sea; ships like swans with beaks of gold and eyes of
gold and jet; the mansions of Olwe of pearl, lit with many lamps; opals, diamonds and pale crystals
strewn on the shores and in the pools; the swans that Osse brought, and music by the water. The plan of the town, quays and stairs is ours.
"""

import math

import numpy as np

import elven
from kit import *
from lamps import crowd, loft
from places.nargothrond import harp

PEARL = (0.72, 0.69, 0.69)
ROSE = (0.66, 0.60, 0.62)
NACRE = ((0.44, 0.50, 0.58), (0.50, 0.46, 0.56), (0.38, 0.50, 0.54), (0.56, 0.54, 0.58))
LAMP = (0.85, 0.62, 0.30)
LIT = (0.62, 0.40, 0.16)
R = 178.0
LAND = 6.0
# The haven is drawn small and grows this many times, its people do not.
WIDE = 2.0
FOLK = 1.95 / WIDE
# Houses, ships and lamps grow less than the haven, so that there are more of them.
HOME = 0.73


def shore(a):
    """Radius of the lagoon at an angle."""
    a = np.asarray(a, float)
    return R + 13 * np.cos(2 * a + 0.4) + 7 * np.sin(5 * a)


def build():
    c = City(1161)
    c.proud = 0.12
    noise, rng = c.noise, c.rng

    def shape(x, y):
        r, a = np.hypot(x, y), np.arctan2(y, x)
        e = r - shore(a)
        wild = noise.broken(x, y, 90, 4)
        # Three broad terraces climb westward, then the feet of the Pelori.
        town = LAND + 11 * smooth(47, 51, e) + 13 * smooth(97, 101, e)
        back = np.maximum(0, -x - 330 - 60 * noise(x, y, 160))
        town = town + np.minimum(back * (0.45 + 0.75 * noise.broken(x, y, 330, 5)), 620)
        # Arms of rock bend round the lagoon to the gate in the east.
        bend = np.abs(e - 24 - 9 * noise(x, y, 60))
        arm = smooth(46, 9, bend) * (24 + 30 * smooth(1.25, 0.35, np.abs(a)) + 26 * (wild - 0.4)) * smooth(0.13, 0.26, np.abs(a))
        coast = x - 40 + 45 * noise(x, y, 170) + 0.30 * np.maximum(0, np.abs(y) - 260)
        west = smooth(40, -50, coast)
        z = town * west - 16 * (1 - west)
        z = np.where(np.abs(a) < 1.9, np.maximum(z, arm * smooth(1.9, 1.45, np.abs(a)) - 16 * (arm < 1)), z)
        floor = smooth(3, -4, e)
        return z * (1 - floor) - 12 * floor

    height = lambda x, y: WIDE * shape(np.asarray(x, float) / WIDE, np.asarray(y, float) / WIDE)

    def extra(x, y, z, slope):
        x, y, z = x / WIDE, y / WIDE, z / WIDE
        e = np.hypot(x, y) - shore(np.arctan2(y, x))
        # The walls of the Pelori are bare above the last trees.
        yield 0.85 * smooth(66, 84, z + 22 * noise(x, y, 90)), (0.33, 0.325, 0.335), ROCK
        yield 0.95 * smooth(5.2, 2.5, z) * smooth(-7, -2, z), (0.62, 0.59, 0.54), GRASS
        yield 0.85 * smooth(150, 135, e) * smooth(60, -30, x) * (z > 5) * smooth(0.6, 0.3, slope), (0.52, 0.505, 0.49), PAVING

    fine = np.arange(-352, 285, 5.4)
    xs = np.concatenate([np.arange(-1900, -1300, 68), np.arange(-1300, -800, 36), np.arange(-800, -360, 20), fine, np.arange(300, 700, 40)])
    far = np.concatenate([np.arange(-1700, -800, 68), np.arange(-800, -325, 26)])
    ys = np.concatenate([far, np.arange(-320, 321, 5.4), -far[::-1]])
    c.ground(xs * WIDE, ys * WIDE, height, c.land((0.10, 0.155, 0.07), (0.33, 0.325, 0.335), snow=380 * WIDE, extra=extra, steep=(0.6, 1.0)))
    c.sea(np.arange(-240, 2201, 122) * WIDE, np.arange(-1900, 1901, 118) * WIDE, 0.0, (0.035, 0.075, 0.105))
    with c.grown(0, 0, 0, WIDE):
        haven(c)
    c.reach = 16
    return c


def haven(c):
    noise = c.noise
    arch(c)
    quays(c)
    placed = mansions(c)
    town(c, placed)
    ships(c)
    gems(c)
    c.spread(1300, (-900, -60, -900, 900), lambda x, y: math.hypot(x, y) - float(shore(math.atan2(y, x))) > 158 and c.at(x, y) > 9 and noise(x, y, 110) > 0.0, (3, 5.6), 0.4, color=(0.075, 0.125, 0.06), detail=-1)
    life(c)


def arch(c):
    """The gate of the harbour: an arch of living rock, carved by the sea."""
    rng = np.random.default_rng(5)
    x = float(shore(0)) + 24
    stone = (0.36, 0.35, 0.355)
    a = np.linspace(0, TAU, 19)
    rows = []
    for t in np.linspace(-0.10, 1.10, 27):
        q = np.clip(t, 0, 1)
        y, z = -47 * math.cos(math.pi * q), 58 * math.sin(math.pi * q) ** 0.8
        z -= 34 * max(0, -t, t - 1) * 5
        up = np.array([-math.cos(math.pi * q) * 0.9, 0.35 + math.sin(math.pi * q)])
        up /= np.linalg.norm(up)
        thick = 11 + 15 * abs(2 * q - 1) ** 2.6
        wave = 1 + 0.15 * np.sin(3 * a + 9 * t) + 0.10 * np.sin(5 * a - 14 * t) + rng.uniform(-0.07, 0.07, 19)
        wave[-1] = wave[0]
        ring = thick * wave
        rows.append(np.column_stack([x + 1.25 * ring * np.cos(a), y + ring * np.sin(a) * up[0], z + ring * np.sin(a) * up[1]]))
    g = np.stack(rows)
    c.surface(g[:, ::-1], stone, ROCK, True)
    # Lamps burn on both sides of the way in, and gulls' ledges carry a little green.
    for s in (-1, 1):
        # Each light stands on the crown of the rock.
        spot = max(((x + u, s * v) for u in range(-30, 25, 5) for v in range(56, 81, 4)), key=lambda q: min(c.at(q[0] + d, q[1] + e) for d, e in ((5, 0), (-5, 0), (0, 5), (0, -5))))
        elven.tower(c, *spot, c.at(*spot) - 1, 3.6, 24, PEARL, NACRE[0], lamp=True, levels=2, foot=14)
        for _ in range(16):
            c.boulder(x + rng.normal(6, 16), s * rng.uniform(38, 74), rng.uniform(2, 6.5), rng.uniform(-3, 1), stone)


def quays(c):
    white = (0.62, 0.605, 0.60)
    t = np.linspace(1.72, TAU - 1.72, 120)
    line = np.array([polar(float(shore(a)) - 3, a) for a in t])[::-1]
    c.wall(line, -12, np.full(len(line), LAND + 0.1), 9, white, merlons=0, batter=0.02)
    for p, q in zip(line[::3], line[1::3]):
        face = math.atan2(*(q - p)[::-1]) - math.pi / 2
        c.window(*polar(4.55, face, *p), 0.5, face, 4, 4.6, color=np.asarray(white) * 0.6, frame=0.2, out=0.3, pointed=True)
    for k, p in enumerate(line[2::3]):
        lampost(c, *(p * 1.0), LAND + 1.2, 4.6)
    for a in PIERS:
        q = polar(float(shore(a)), a)
        d = a + math.pi
        c.box(*polar(40, d, *q), d, 86, 7, 2.6, 4.2, white, ASHLAR, top_kind=PAVING)
        for u in np.arange(6, 82, 12):
            for side in (-3.0, 3.0):
                c.lathe(*polar(side, d + math.pi / 2, *polar(u, d, *q)), [(1.1, -12), (0.8, 2.6)], white, ASHLAR, 7)
        for u in (22, 50, 80):
            lampost(c, *polar(-2.6 if u != 80 else 0, d + math.pi / 2, *polar(u, d, *q)), 4.2, 5)
        elven.gate(c, *polar(3, d, *q), LAND + 0.9, a + math.pi, 5, 8, 1.2, PEARL)


PIERS = (1.95, 2.45, 2.92, 3.36, 3.83, 4.33)


def lampost(c, x, y, z, h):
    h *= HOME
    c.lathe(x, y, [(0.3, z), (0.12, z + 0.8), (0.09, z + h)], elven.GILT, METAL, 6)
    c.blob(x, y, z + h + 0.4, 0.46, LAMP, GLOW, 1.15, 0, 3, 7, base=-1)
    c.lathe(x, y, [(0.45, z + h + 0.78), (0, z + h + 1.4)], elven.GILT, METAL, 6)


def level(c, x, y, r=8):
    return max(c.at(*polar(r, a, x, y)) for a in np.arange(8) * TAU / 8)


def mansions(c):
    """The mansions of Olwe rise over the middle quay, all of pearl."""
    placed = []
    x, y = -326.0, 0.0
    z = 30.0
    c.lathe(x, y, [(48, 0), (46.5, z), (0, z)], PEARL, ASHLAR, 56)
    c.lathe(x, y, [(46, z + 0.06), (0, z + 0.06)], (0.60, 0.585, 0.58), PAVING, 56)
    elven.rail(c, [polar(45.5, a, x, y) for a in np.linspace(0.24, TAU - 0.24, 34)], z, PEARL)
    c.stairs(-226 - 34, 0, math.pi, 17, c.at(-258, 0), z, 22, (0.64, 0.625, 0.62), 26)
    elven.dome(c, x + 2, y, z, 15.5, 17, PEARL, NACRE[3], bays=14, foot=2, rise=1.15, lit=LIT)
    for side in (-1, 1):
        elven.dome(c, x + 10, y + side * 28, z, 8.4, 11, PEARL, NACRE[1], bays=10, foot=2, rise=1.15, lit=LIT)
        elven.dome(c, x - 18, y + side * 27, z, 7, 10, ROSE, NACRE[0], bays=10, foot=2, rise=1.15, lit=LIT)
        elven.tower(c, x + 24, y + side * 15, z, 3.6, 38, PEARL, NACRE[0], levels=3)
        elven.tower(c, x - 24, y + side * 10, z, 4.6, 58, PEARL, NACRE[2], levels=4, lamp=True)
        lampost(c, x + 40, y + side * 9.5, z, 5)
        lampost(c, x + 30, y + side * 32, z, 5)
        # Two swans of pearl keep the stair.
        swan(c, -258, side * 13, c.at(-258, side * 13), 0, 8)
    placed.append((x, y, 52))
    placed.append((-252, 0, 20))
    return placed


def swan(c, x, y, z, a, h):
    at = lambda u, v: (*polar(u * h, a, x, y), z + v * h)
    c.box(x, y, a, h * 1.1, h * 0.7, z - 3, z + h * 0.22, PEARL, ASHLAR)
    c.blob(*at(-0.05, 0.42), h * 0.36, PEARL, PLASTER, 0.72, 0, 6, 14, base=-1)
    c.tube(spline([at(0.18, 0.42), at(0.40, 0.62), at(0.30, 0.86), at(0.22, 1.06), at(0.34, 1.20), at(0.47, 1.14)], 0.6), h * 0.105, PEARL, PLASTER, 10, h * 0.065)
    c.tube([at(0.46, 1.145), at(0.55, 1.10), at(0.64, 1.05)], h * 0.05, (0.75, 0.52, 0.16), METAL, 8, h * 0.012)
    for side in (-1, 1):
        s = polar(side * h * 0.27, a + math.pi / 2, x, y)
        elven.slab(c, *polar(-h * 0.12, a, *s), z + h * 0.32, a + math.pi / 2, elven.leaf(h * 0.26, h * 0.62), h * 0.09, PEARL)


def town(c, placed):
    rng = c.rng
    ring = lambda e, lo=1.95, hi=TAU - 1.95: np.array([polar(float(shore(a)) + e, a) for a in np.linspace(lo, hi, 70)])
    streets = [ring(26), ring(73), ring(122)]
    for line in streets:
        c.road(line, 6, (0.60, 0.585, 0.565), lift=0.3)
    # White walls hold the terraces.
    for e, top in ((49, 17.0), (99, 30.0)):
        line = ring(e)
        c.wall(line[::-1], top - 15, np.full(len(line), top + 0.2), 3.4, PEARL, merlons=0, batter=0.02)
        for k, p in enumerate(line[1::2]):
            a = math.atan2(p[1], p[0]) + math.pi
            if abs(p[1]) > 16:
                c.window(*polar(1.9, a, *p), top - 9.6, a, 4.6, 7.8, color=np.asarray(PEARL) * 0.68, frame=0.2, out=0.3, pointed=True)
    for a in (2.2, 2.65, 3.63, 4.08):
        for e, low, high in ((34, LAND, 17.2), (82, 17.0, 30.2)):
            q = polar(float(shore(a)) + e, a)
            c.stairs(*q, a, 9, low, high, 17, (0.64, 0.625, 0.62), 22)
            placed.append((*polar(8, a, *q), 11))
            for side in (-1, 1):
                lampost(c, *polar(side * 5.4, a + math.pi / 2, *q), low + 0.2, 4.4)
    for a in (2.04, 2.18, 2.32, 2.52, 2.78, 2.94, 3.34, 3.5, 3.76, 3.95, 4.1, 4.22):
        q = polar(float(shore(a)) + 62, a)
        elven.tower(c, *q, level(c, *q, 5), 4, 34 + 7 * (int(a * 10) % 3), PEARL, NACRE[int(a * 10) % 4], levels=3, lamp=int(a * 10) % 2 == 0)
        placed.append((*q, 9))
    for k, (a, e, r) in enumerate(((2.12, 88, 7), (2.45, 112, 8), (2.88, 62, 6.4), (3.4, 62, 6.4), (3.8, 112, 8), (4.15, 88, 7), (2.3, 13, 5), (3.95, 13, 5))):
        q = polar(float(shore(a)) + e, a)
        elven.dome(c, *q, level(c, *q, r * 0.8), r, r * 1.15, (PEARL, ROSE)[k % 2], NACRE[k % 4], bays=10, lit=LIT)
        placed.append((*q, r * 1.5))

    def ok(x, y, half):
        a = math.atan2(y, x)
        e = math.hypot(x, y) - float(shore(a))
        return x < -40 and (13 + half < e < 45 - half or 53 + half < e < 96 - half or 103 + half < e < 142 - half) and abs(y) > half + 12

    def home(x, y, a, l, w):
        z = level(c, x, y, w * 0.4)
        tiles, stone = NACRE[rng.integers(4)], PEARL if rng.random() < 0.6 else ROSE
        c.box(x, y, a, l + 1, w + 1, z - 5, z + 0.5, (0.56, 0.545, 0.54), ASHLAR)
        if rng.random() < 0.24:
            elven.dome(c, x, y, z, w * 0.42, w * 0.6, stone, tiles, bays=8, lit=LIT)
            return
        elven.house(c, x, y, a, l, w, z + 0.5, HOME * rng.uniform(6.5, 11.5), tiles, stone, lit=LIT if rng.random() < 0.7 else None)
        if rng.random() < 0.5:
            lampost(c, *polar(w / 2 + 2, a - math.pi / 2, *polar(l * 0.36, a, x, y)), z, 3.8)

    c.settle(streets, ok, home, size=(7.6, 12), aspect=(0.58, 0.76), setback=3.2, spacing=(0.8, 3.4), skip=0.07, placed=placed)
    clear = lambda x, y: ok(x, y, 2) and min(gap(x, y, s)[0] for s in streets) > 5 and all(math.hypot(x - u, y - v) > m + 2 for u, v, m in placed)
    c.spread(560, (-340, -40, -330, 330), clear, (1.5, 2.7), 0.0, color=(0.085, 0.14, 0.065), detail=1)


def ships(c):
    gold, jet = (0.75, 0.52, 0.16), (0.02, 0.02, 0.022)

    def ship(x, y, a, l, furled):
        c.ship(x, y, 0.5, a, l, (0.74, 0.73, 0.71), (0.74, 0.73, 0.72), swan=True, furled=furled)
        # Beaks of gold, eyes of gold and jet.
        at = lambda u, h, v=0.0: (*polar(v * l, a + math.pi / 2, *polar(u * l, a, x, y)), 0.5 + h * l)
        c.tube([at(0.565, 0.482), at(0.60, 0.466), at(0.645, 0.440)], 0.019 * l, gold, METAL, 7, 0.004 * l)
        for side in (-1, 1):
            c.blob(*at(0.553, 0.492, side * 0.019), 0.0085 * l, gold, METAL, 1, 0, 3, 7, base=-1)
            c.blob(*at(0.556, 0.492, side * 0.024), 0.0055 * l, jet, METAL, 1, 0, 3, 7, base=-1)
        c.blob(*at(-0.40, 0.23), 0.016 * l, LAMP, GLOW, 1, 0, 3, 6, base=-1)

    for k, a in enumerate(PIERS):
        d = a + math.pi
        for out in (28, 66):
            q = polar(float(shore(a)) - out, a)
            for side in (-1, 1):
                ship(*polar(side * 9, d + math.pi / 2, *q), d, 28 + 2.5 * (k % 3), True)
    for x, y, a, l in ((-20, 30, 0.12, 50), (36, -78, -0.5, 46), (104, -40, 0.3, 54), (330, 40, 0.3, 54), (470, -90, -0.2, 54), (640, 130, 0.4, 54), (-60, 92, 0.9, 40), (118, 84, -0.7, 44), (400, 150, 0.1, 54), (560, -10, 0.2, 54), (820, -120, 0.0, 54), (930, 60, 0.1, 54)):
        ship(x, y, a, 0.8 * l, False)
    for x, y, a in ((20, 96, 1.0), (-52, -84, 2.3), (70, 60, 0.4), (4, -20, 2.9)):
        c.boat(x, y, 0.4, a, 6.6, (0.62, 0.60, 0.57), prow=0.24)


def life(c):
    """The Teleri on the quays, a concert before the mansions, swans on the still water."""
    rng = np.random.default_rng(72)
    spots = []
    for _ in range(320):
        a = rng.uniform(1.9, TAU - 1.9)
        q = polar(float(shore(a)) + rng.uniform(0, 9), a)
        spots.append((*q, a + rng.choice((-1, 1)) * math.pi / 2 + rng.normal(0, 0.5), max(LAND + 0.15, c.at(*q)) + 0.05))
    for a in PIERS:
        q = polar(float(shore(a)), a)
        for _ in range(22):
            u = polar(rng.uniform(-2.6, 2.6), a + math.pi / 2, *polar(rng.uniform(8, 80), a + math.pi, *q))
            spots.append((*u, rng.uniform(0, TAU), 4.25))
        for k in range(9):
            # Baskets, jars and coils of rope wait by the ships.
            u = polar(rng.choice((-2.8, 2.8)), a + math.pi / 2, *polar(rng.uniform(8, 78), a + math.pi, *q))
            r = rng.uniform(0.2, 0.44)
            c.lathe(*u, [(r * 0.8, 4.2), (r, 4.2 + r * 0.8), (r * 0.7, 4.2 + r * 1.5), (0, 4.2 + r * 1.3)], c.tint(((0.36, 0.25, 0.13), (0.52, 0.49, 0.47), (0.30, 0.36, 0.42))[k % 3], 0.15), PLASTER, 8)
    for e in (26, 73, 122):
        for _ in range(130):
            a = rng.uniform(1.98, TAU - 1.98)
            q = polar(float(shore(a)) + e + rng.uniform(-2.4, 2.4), a)
            spots.append((*q, a + rng.choice((-1, 1)) * math.pi / 2, c.at(*q) + 0.3))
    # Harpers and singers in the court of Olwe, listeners in a half ring.
    x, y, z = -283.0, 0.0, 30.1
    for k in (-1, 0, 1):
        q = (x - 1.1 * abs(k), y + 1.9 * k)
        with c.grown(*q, z, 0.175):
            harp(c, *q, z)
        spots.append((q[0] - 0.5, q[1] + 0.15, 0.0, z))
    for r, n in ((5.4, 12), (6.5, 14), (7.6, 17), (8.7, 19)):
        for k in range(n):
            a = -1.25 + 2.5 * k / (n - 1)
            q = polar(r, a + math.pi, x + 2, y)
            spots.append((*q, a, z))
    robes = ((0.66, 0.67, 0.70), (0.40, 0.50, 0.62), (0.22, 0.32, 0.46), (0.56, 0.50, 0.58), (0.34, 0.50, 0.50), (0.60, 0.58, 0.54))
    for k in range(3):
        with c.spare(k > 0):
            crowd(c, rng, spots[k::3], robes, FOLK)
    for _ in range(16):
        # Swans keep together in small flocks.
        m = polar(rng.uniform(20, 150), rng.uniform(1.6, TAU - 1.6))
        way = rng.uniform(0, TAU)
        for _ in range(rng.integers(3, 8)):
            q = (m[0] + rng.normal(0, 4.5), m[1] + rng.normal(0, 4.5))
            living_swan(c, *q, way + rng.normal(0, 0.4), HOME * rng.uniform(1.0, 1.25))


def living_swan(c, x, y, a, s):
    white = (0.78, 0.77, 0.75)
    at = lambda u, h: (*polar(u * s, a, x, y), 0.1 + h * s)
    loft(c, x, y, 0.1, a, s, [(-0.75, 0.34, 0.02, 0.02), (-0.50, 0.20, 0.22, 0.16), (-0.10, 0.18, 0.30, 0.24), (0.30, 0.16, 0.22, 0.18), (0.50, 0.18, 0.05, 0.06)], white, 7)
    c.tube([at(0.36, 0.20), at(0.58, 0.42), at(0.46, 0.72), at(0.44, 0.92), at(0.56, 1.0), at(0.68, 0.94)], 0.085 * s, white, PLASTER, 5, 0.05 * s)
    c.tube([at(0.66, 0.95), at(0.82, 0.88)], 0.04 * s, (0.70, 0.34, 0.06), PLASTER, 4, 0.01 * s)


def gems(c):
    """Opals, diamonds and pale crystals lie on the shore and in the pools."""
    rng = np.random.default_rng(3)
    tones = ((0.70, 0.76, 0.82), (0.72, 0.62, 0.70), (0.55, 0.72, 0.72), (0.80, 0.80, 0.78))
    for s in (-1, 1):
        for _ in range(420):
            a = s * rng.uniform(1.42, 1.70)
            q = polar(float(shore(a)) + rng.uniform(-3, 15), a)
            z = c.at(*q)
            if -2 < z < 8:
                r = rng.uniform(0.2, 0.62)
                c.lathe(*q, [(r * 0.5, z - r * 0.3), (r, z + r * 0.3), (0, z + r * 1.3)], tones[rng.integers(4)], METAL if rng.random() < 0.6 else GLOW, 5, flat=True)
