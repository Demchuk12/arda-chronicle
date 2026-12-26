"""Taniquetil, the holy mountain, with the halls of Manwe and Varda on its summit.

The Silmarillion, chapter 1: Taniquetil was the highest of all mountains upon Earth, on the margin of the
sea, and on its summit Manwe set his throne; it is named also Oiolosse, Everlasting Whiteness, and
Elerrina, Crowned with Stars. From there he looked out over the earth, and spirits in the shape of hawks
and eagles flew to and from his halls; the Valaquenta names the halls above the everlasting snow. Chapter 5:
the Vanyar came to dwell on its slopes or in the plains; chapter 8: there was held the high feast on the day the Trees
died. The Road Goes Ever On and other notes call the house Ilmarin and its roof the dome of stars. The
heights are not given; ours stands 4150 metres over the sea. The town and the stair are ours.
"""

import math

import numpy as np

import elven
from elven import GILT, arcade, finial, spire
from kit import *
from lamps import mist
from places.almaren import great_dome
from places.valimar import GOLD_, MARBLE, PAVE, SILVER, bell_tower

# The peak that the summit would have if it were not levelled.
TOP = 4600.0
SEAT = (0.0, 0.0, 175.0)
LEVEL = 4150.0
SHELF = (-2700.0, -420.0, 330.0, 520.0)
FEAST = (-2020.0, 470.0, 130.0, 1080.0)
SHOULDERS = ((-620, 1150, 2500, 2100), (520, -1350, 2700, 2200), (-1500, -1500, 1700, 1700), (900, 900, 1900, 1500), (-300, 3300, 1700, 2100), (200, -3900, 1800, 2300))
ILMARIN = (0.0, -21000.0)


def build():
    c = City(871)
    c.proud = 0.1
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x * 1.06, y * 0.94)
        wild = noise.broken(x, y, 900, 6)
        t = np.clip(1 - (r + 260 * noise(x, y, 1000) * smooth(200, 1300, r)) / 3900, 0, 1)
        a = np.arctan2(y, x)
        rib = np.abs(np.sin(2.5 * a + 0.9 * noise(x, y, 1500))) - 0.5
        z = TOP * (0.30 * t + 0.70 * t**2.35) + (560 * rib + 900 * (wild - 0.42)) * np.sin(np.pi * t) ** 0.9 * smooth(150, 900, r)
        for px, py, top, reach in SHOULDERS:
            d = np.hypot(x - px, y - py)
            s = np.clip(1 - (d + 200 * noise(x, y, 600)) / reach, 0, 1)
            z = np.maximum(z, top * (0.42 * s + 0.58 * s**2.1) + 620 * (wild - 0.42) * np.sin(np.pi * s))
        # The Pelori go on to the north and the south.
        ridge = np.maximum(0, np.abs(y) - 3200)
        chain = 1500 * smooth(0, 900, ridge) * np.maximum(0, 1 - np.abs(x + 300 * np.sin(y / 1500)) / 1900) * (0.4 + wild)
        z = np.maximum(z, chain)
        # The plain of Valinor in the west, the Sea in the east.
        z = np.maximum(z, 40 + 60 * noise.soft(x, y, 900))
        sea = smooth(2350, 2950, x + 260 * noise(x, y, 900) + 90 * noise(x, y, 300))
        z = z * (1 - sea) - 60 * sea
        # Level ground: the summit, the shelf of the town and the green of the feast.
        d = np.hypot(x - SEAT[0], y - SEAT[1])
        z = z + (LEVEL - z) * smooth(430, SEAT[2], d)
        for u, v, q, level in (SHELF, FEAST):
            d = np.hypot((x - u) * 1.25, y - v) + 26 * noise(x, y, 130)
            z = z + (level + 0.13 * (x - u) - z) * smooth(q * 1.75, q, d)
        return z

    def extra(x, y, z, slope):
        level = smooth(0.8, 0.4, slope)
        yield smooth(900, 300, z) * smooth(-0.1, 0.4, noise(x, y, 260)) * 0.6 * level, (0.075, 0.140, 0.040), GRASS
        yield smooth(1150, 1650, z + 300 * noise(x, y, 500)) * smooth(3.4, 2.0, slope + 0.5 * noise(x, y, 130)), (0.80, 0.80, 0.86), PLASTER
        yield smooth(14, 4, z) * smooth(1700, 2200, x) * level, (0.62, 0.59, 0.50), GRASS

    far = np.concatenate([np.arange(3500, 6400, 150), np.arange(6500, 17000, 900)])
    xs = np.concatenate([-far[::-1], np.arange(-3430, -3130, 60), np.arange(-3110, -1820, 21.0), np.arange(-1790, -260, 42), np.arange(-240, 241, 18.0), np.arange(270, 900, 42), np.arange(940, 3450, 70), far])
    ys = np.concatenate([-far[::-1], np.arange(-3430, -880, 75), np.arange(-850, -260, 21.0), np.arange(-240, 241, 18.0), np.arange(262, 760, 24.0), np.arange(800, 3450, 75), far])
    c.ground(xs, ys, height, c.land((0.115, 0.180, 0.050), (0.44, 0.435, 0.45), steep=(0.7, 1.15), extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.sea(np.arange(2000, 16900, 550), np.arange(-16500, 16501, 750), 0.0, (0.035, 0.095, 0.135), step=80)
    summit(c)
    road(c)
    town(c)
    feast(c)
    eagles(c)
    ilmarin(c)
    clear = lambda x, y: 6 < c.at(x, y) < 1250 and x < 2300 and math.dist((x, y), SHELF[:2]) > 400 and math.dist((x, y), FEAST[:2]) > 170
    c.spread(5200, (-3900, 2300, -3300, 3300), lambda x, y: clear(x, y) and float(noise(np.float64(x), np.float64(y), 420)) > -0.02, (13, 25), 0.6, color=(0.090, 0.150, 0.040), detail=-1, steep=1.5)
    # A girdle of cloud hides the middle of the mountain.
    for k in range(26):
        b = k * TAU / 26 + rng.uniform(-0.1, 0.1)
        r = rng.uniform(1500, 2300)
        x, y = polar(r, b)
        mist(c, x, y, max(1500, c.at(x, y) + 90) + rng.uniform(-60, 240), 420, rng, 6, tone=(0.80, 0.82, 0.88))
    c.reach = 130
    return c


def summit(c):
    """White terraces, the great dome and a ring of spires, over the clouds."""
    x, y, r = SEAT
    z = c.at(x, y)
    snow = (0.74, 0.74, 0.77)
    for k, (q, h) in enumerate(((r + 6, 10), (r - 26, 26), (r - 58, 42))):
        c.lathe(x, y, [(q + 6, z + h - (70 if k == 0 else 17)), (q, z + h), (0, z + h)], snow, ASHLAR, 72)
        ring = arc(q - 2.5, 0, TAU, 9, x, y)
        elven.rail(c, ring, z + h, MARBLE, 1.5)
        n = 40 - 8 * k
        for j in range(n):
            a = (j + 0.5) * TAU / n
            c.window(*polar(q + 2.6, a, x, y), z + h - 14, a, 5.5, 10.5, frame=0.7, out=1.2, pointed=True, color=(0.20, 0.26, 0.36), glow=False)
    level = z + 42
    great_dome(c, x, y, level, 62, 62, (0.15, 0.25, 0.48), 28, (0.45, 0.62, 0.95))
    # Stars of silver on the dome, for Varda.
    rng = np.random.default_rng(3)
    base = level + 3 + 62 * 1.09 + 62 * 0.24
    for _ in range(150):
        a, v = rng.uniform(0, TAU), rng.uniform(0.05, 0.85)
        u = np.interp(v, (0, 0.12, 0.32, 0.55, 0.76, 0.92), (1.0, 1.03, 0.98, 0.82, 0.56, 0.27))
        c.blob(*polar(62 * u + 0.3, a, x, y), base + 62 * v, rng.uniform(0.4, 1.0), (0.50, 0.66, 0.95), GLOW, 1, 0, 2, 5, base=-1)
    for k in range(12):
        a = (k + 0.5) * TAU / 12
        q = polar(98, a, x, y)
        tall = 78 + 30 * (k % 2)
        elven.tower(c, *q, level, 7.5 if k % 2 else 6, tall, (0.72, 0.71, 0.70), (0.30, 0.40, 0.58) if k % 2 else SILVER, sides=16, fins=8, levels=4, lamp=k % 2 == 1, foot=16)
    for k in range(16):
        a = k * TAU / 16
        q = polar(r - 12, a, x, y)
        spire(c, *q, z + 10 + 24, 5, SILVER, 5.0, petals=6, trim=MARBLE)
        c.lathe(*q, [(6, z + 4), (5, z + 14), (4.4, z + 34)], MARBLE, ASHLAR, 12)
    # The seat that looks out over the world stands on the eastern edge.
    q = (x + r - 4, y)
    c.box(*q, 0, 44, 30, z - 34, z + 12, snow, ASHLAR, top_kind=PAVING)
    for s in (-1, 1):
        seat(c, q[0] + 6, y + s * 6.5, z + 12, 0, (0.10, 0.22, 0.50) if s < 0 else (0.40, 0.46, 0.60))
    a = math.pi
    c.stairs(*polar(r + 52, a, x, y), 0, 26, z - 26, z + 10.4, 50, MARBLE, 26)
    c.stairs(*polar(r - 2, a, x, y), 0, 22, z + 10, z + 26.4, 28, MARBLE, 16)
    c.stairs(*polar(r - 34, a, x, y), 0, 18, z + 26, z + 42.4, 26, MARBLE, 16)


def seat(c, x, y, z, a, tone):
    """A high throne; `a` is where it looks."""
    c.lathe(x, y, [(5.6, z - 0.5), (5.6, z + 0.9), (4.6, z + 0.9), (4.6, z + 1.8), (0, z + 1.8)], MARBLE, ASHLAR, 20)
    c.box(x, y, a, 4, 5, z + 1.8, z + 4.4, MARBLE, PLASTER, top_color=tone)
    back = polar(-2.2, a, x, y)
    elven.slab(c, *back, z + 1.8, a, elven.leaf(6.4, 15), 0.9, MARBLE)
    elven.slab(c, *polar(0.55, a, *back), z + 4.4, a, elven.leaf(4.0, 9), 0.25, tone)
    for s in (-1, 1):
        c.box(*polar(s * 2.8, a + math.pi / 2, x, y), a, 4.2, 0.8, z + 1.8, z + 6.2, MARBLE, PLASTER)
    finial(c, *back, z + 16.8, 2.2)


def road(c):
    """A stair and a road wind up from the town to the halls."""
    points = [(-2470, -380), (-2400, -120), (-2300, 160), (-2150, 310), (-1900, 320), (-1680, 200), (-1560, -20), (-1380, -190), (-1160, -90), (-1040, 120), (-850, 140), (-730, -50), (-560, -60), (-420, 0), (-262, 0), (-229, 0)]
    line = spline(points, 9)
    c.road(line, 13, (0.72, 0.70, 0.66), lift=2.4)
    for k in range(6, len(line) - 6, 11):
        d = line[k + 1] - line[k - 1]
        a = math.atan2(d[1], d[0])
        for s in (-1, 1):
            q = polar(s * 9, a + math.pi / 2, *line[k])
            z = c.at(*q)
            c.lathe(*q, [(1.7, z - 6), (1.0, z + 3), (0.7, z + 11), (1.6, z + 12.4), (0, z + 12.4)], MARBLE, PLASTER, 8)
            c.blob(*q, z + 13.6, 1.3, (0.40, 0.58, 0.92) if k % 2 else (0.90, 0.50, 0.12), GLOW, rough=0, rings=3, sides=7, base=-1)
    c.road(spline([(-2960, -470), (-3300, -400), (-3700, -620), (-4300, -500), (-5600, -900)], 20), 12, PAVE, lift=2.0)


def town(c):
    """The town of the Vanyar, white and gold, on a shelf that faces the light."""
    rng = c.rng
    x0, y0, r, _ = SHELF
    placed = []

    def keep(x, y, q):
        placed.append((x, y, q))
        return x, y, c.at(x, y)

    # The house of Ingwe, high king of the Elves.
    x, y, z = keep(x0 + 150, y0 + 10, 60)
    great_dome(c, x, y, z, 26, 27, GOLD_, 16)
    for s in (-1, 1):
        elven.hall(c, x + 4, y + s * 52, 0.0, 46, 16, c.at(x + 4, y + s * 52), 15, tiles=(0.55, 0.40, 0.14), color=MARBLE, rise=17, porch=3.4, bay=4.8)
        keep(x + 4, y + s * 52, 28)
    for u, v, q, h in ((40, 150, 5, 56), (30, -160, 5, 60), (-90, 60, 4.4, 44), (-80, -70, 4.4, 48), (120, 215, 5.4, 64), (110, -225, 5, 58), (-150, 170, 4.4, 40), (-150, -180, 4.4, 42)):
        keep(x0 + u, y0 + v, q * 2)
        bell_tower(c, x0 + u, y0 + v, q, h, (GOLD_, SILVER)[int(abs(v)) % 2])
    streets = [spline(p, 7) for p in (
        [(x0 + 90, y0), (x0 - 40, y0 + 6), (x0 - 160, y0 - 8), (x0 - 250, y0)],
        [(x0 + 60, y0 + 270), (x0 + 30, y0 + 120), (x0 + 20, y0), (x0 + 28, y0 - 120), (x0 + 60, y0 - 270)],
        [(x0 - 60, y0 + 290), (x0 - 84, y0 + 130), (x0 - 92, y0), (x0 - 86, y0 - 130), (x0 - 60, y0 - 290)],
        [(x0 - 150, y0 + 240), (x0 - 186, y0 + 110), (x0 - 194, y0), (x0 - 186, y0 - 110), (x0 - 150, y0 - 240)],
        [(x0 + 190, y0 + 250), (x0 + 130, y0 + 140), (x0 + 95, y0 + 110)],
        [(x0 + 190, y0 - 250), (x0 + 130, y0 - 140), (x0 + 95, y0 - 110)],
    )]
    for s in streets:
        c.road(s, 6.5, PAVE, lift=1.0)
    ok = lambda x, y, half: math.hypot((x - x0) * 1.25, y - y0) < r - half

    def home(x, y, a, l, w):
        z = max(c.at(*p) for p in c.corners(x, y, a, l, w))
        c.box(x, y, a, l + 1.4, w + 1.4, z - 9, z + 0.8, PAVE, ASHLAR)
        elven.house(c, x, y, a, l, w, z + 0.8, rng.uniform(7, 11), ((0.52, 0.38, 0.13), (0.58, 0.44, 0.18), (0.44, 0.47, 0.50))[int(rng.integers(0, 3))], MARBLE)

    c.settle(streets, ok, home, size=(13, 20), aspect=(0.55, 0.72), setback=4.2, spacing=(2, 8), skip=0.08, placed=placed)
    clear = lambda x, y: ok(x, y, 4) and min(gap(x, y, s)[0] for s in streets) > 6 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in placed)
    c.spread(420, (x0 - 280, x0 + 280, y0 - 330, y0 + 330), clear, (2.8, 5), 0.0, color=(0.13, 0.19, 0.05), detail=0)
    # White terraces hold the outer edge.
    edge = [(x0 + (r + 6) * math.cos(t) / 1.25, y0 + (r + 6) * math.sin(t)) for t in np.linspace(math.pi * 0.55, math.pi * 1.45, 60)]
    level = np.array([c.at(*p) for p in edge])
    elven.curtain(c, edge[::-1], level[::-1] - 26, level[::-1] + 5, 3, MARBLE, bay=10)


def feast(c):
    """The green where Manwe called all to the high feast."""
    x, y, r, _ = FEAST
    z = c.at(x, y)
    for k in range(3):
        great = ((0.52, 0.38, 0.13), (0.20, 0.30, 0.50), (0.44, 0.47, 0.50))[k]
        q = polar(74, 0.9 + k * 1.5, x, y)
        elven.pavilion(c, *q, c.at(*q) + 1, 15, MARBLE, great, 11, foot=16)
    for k in range(20):
        a = k * TAU / 20
        q = polar(108, a, x, y)
        c.banner(*q, c.at(*q), 22, ((0.52, 0.36, 0.08), (0.10, 0.20, 0.45), (0.50, 0.53, 0.58))[k % 3], a=0.8, l=8)
    for row in (28, 44):
        for k in range(12):
            a = k * TAU / 12 + (0.2 if row > 30 else 0)
            q = polar(row, a, x, y)
            h = c.at(*q)
            c.box(*q, a + math.pi / 2, row * 0.36, 2.6, h - 2, h + 1.7, (0.62, 0.59, 0.52), PLASTER)
    c.lathe(x, y, [(7, z - 5), (6, z + 1.5), (0, z + 1.5)], MARBLE, ASHLAR, 20)
    c.flame(x, y, z + 1.4, 11, 6, 0.4)


def eagles(c):
    """The eagles of Manwe about the summit."""
    rng = np.random.default_rng(19)
    for k in range(17):
        b, r = rng.uniform(0, TAU), rng.uniform(260, 620)
        x, y = polar(r, b)
        z = LEVEL + rng.uniform(-160, 330)
        if z < c.at(x, y) + 90:
            z = c.at(x, y) + 120
        a, s, bank = b + math.pi / 2 + rng.uniform(-0.5, 0.5), rng.uniform(12, 19), rng.uniform(-0.5, 0.5)
        d = np.array([math.cos(a), math.sin(a), 0.0])
        side = np.array([-math.sin(a) * math.cos(bank), math.cos(a) * math.cos(bank), math.sin(bank)])
        m = np.array([x, y, z])
        coat = c.tint((0.20, 0.145, 0.085), 0.2)
        c.tube([m - d * s * 0.55, m, m + d * s * 0.42, m + d * s * 0.58], s * 0.10, coat, PLASTER, 6, s * 0.03)
        lift = rng.uniform(0.05, 0.35)
        for w in (-1, 1):
            rows = []
            for t, chord, back in ((0.05, 0.40, 0.0), (0.45, 0.42, -0.06), (0.8, 0.34, 0.06), (1.15, 0.12, 0.22)):
                p = m + side * w * s * t + np.array([0, 0, s * lift * math.sin(t * 2.2)])
                rows.append(np.stack([p + d * s * (0.18 - back), p - d * s * (chord - 0.18 + back)]))
            g = np.stack(rows)
            c.surface(g, coat, PLASTER)
            c.surface(g[::-1], np.multiply(coat, 1.35), PLASTER)
        tail = np.stack([np.stack([m - d * s * 0.45 - side * s * 0.06, m - d * s * 0.45 + side * s * 0.06]), np.stack([m - d * s * 0.95 - side * s * 0.2, m - d * s * 0.95 + side * s * 0.2])])
        c.surface(tail, coat, PLASTER)
        c.surface(tail[::-1], coat, PLASTER)


def ilmarin(c):
    """The hall under the dome of stars, without its roof."""
    X, Y = ILMARIN
    z = 5000.0
    r = 60.0
    marble = (0.50, 0.50, 0.53)
    c.lathe(X, Y, [(r + 16, z - 3), (r + 16, z), (0, z)], marble, PAVING, 72)
    for q0, q1, tone in ((40, 38.6, SILVER), (22, 21, GOLD_), (12, 11.2, SILVER)):
        c.lathe(X, Y, [(q0, z + 0.1), (q0, z + 0.22), (q1, z + 0.22), (q1, z + 0.1)], tone, METAL, 64)
    # A star of sixteen rays is laid in the floor.
    for k in range(16):
        a = k * TAU / 16
        long = 36 if k % 4 == 0 else 28 if k % 2 == 0 else 20
        p = [(*polar(long, a, X, Y), z + 0.12), (*polar(5, a + TAU / 32, X, Y), z + 0.12), (X, Y, z + 0.12), (*polar(5, a - TAU / 32, X, Y), z + 0.12)]
        c.face(p, ((0.10, 0.20, 0.44), (0.58, 0.61, 0.66))[k % 2], PLASTER)
    n = 28
    for k in range(n):
        a = k * TAU / n
        if away(a, -math.pi / 2) < 0.62:
            continue
        for q, h in ((r, 40), (r + 11, 34)):
            p = polar(q, a, X, Y)
            c.lathe(*p, [(3.0, z), (3.0, z + 1.2), (1.9, z + 2.4), (1.6, z + h * 0.6), (1.5, z + h - 3), (2.9, z + h)], marble, PLASTER, 14)
        # The springing of the dome.
        c.tube([(*polar(q, a, X, Y), z + h) for q, h in ((r, 40), (r - 0.6, 43), (r - 1.8, 50), (r - 5.8, 57), (r - 11.8, 63))], 0.9, GILT, METAL, 6)
    ring = [a for a in np.linspace(-math.pi / 2 + 0.68, 1.5 * math.pi - 0.68, n)]
    arcade(c, [polar(r, a, X, Y) for a in ring], z + 30, TAU * r / n, 11, 0.4, marble, beam=2.4, depth=2.0, posts=False)
    dome = [[(*polar(q, a, X, Y), z + h) for a in ring] for q, h in ((r + 0.5, 43), (r - 1, 50), (r - 5, 57), (r - 11, 63))]
    c.surface(np.array(dome)[:, ::-1], (0.035, 0.065, 0.17), PLASTER)
    rng = np.random.default_rng(6)
    for _ in range(170):
        a, t = rng.uniform(ring[0], ring[-1]), rng.uniform(0.05, 0.98)
        q = np.interp(t, (0, 0.33, 0.66, 1), (r + 0.5, r - 1, r - 5, r - 11)) - 0.6
        c.blob(*polar(q, a, X, Y), z + 43 + 20 * t, rng.uniform(0.1, 0.3), (0.40, 0.55, 0.85), GLOW, 1, 0, 2, 5, base=-1)
    # Between the outer columns the sky and the clouds show; lamps of crystal hang there.
    for k in range(9):
        a = 0.35 + k * (math.pi - 0.7) / 8
        p = polar(r - 9, a, X, Y)
        c.tube([(*p, z + 58), (*p, z + 24)], 0.12, SILVER, METAL, 4)
        c.lathe(*p, [(0, z + 18.5), (1.5, z + 21.5), (0, z + 25)], (0.42, 0.60, 0.95), GLOW, 8, flat=True)
        c.lathe(*p, [(1.6, z + 21.2), (1.9, z + 21.6), (1.6, z + 22)], SILVER, METAL, 12)
    for k in range(5):
        c.lathe(X, Y + 36, [(25 - 3 * k, z), (25 - 3 * k, z + 1.1 * (k + 1)), (0, z + 1.1 * (k + 1))], marble, ASHLAR, 40)
    top = z + 5.5
    with c.grown(X, Y + 36, top, 1.35):
        seat(c, X - 6, Y + 36, top, -math.pi / 2, (0.08, 0.20, 0.52))
        seat(c, X + 6, Y + 36, top, -math.pi / 2, (0.46, 0.52, 0.66))
    for s in (-1, 1):
        for k in range(4):
            q = (X + s * (17 + 5 * k), Y + 34 - 11 * k)
            c.lathe(*q, [(2.6, z), (1.0, z + 1.5), (0.7, z + 8), (2.4, z + 9.6), (2.5, z + 10.4), (0, z + 10)], SILVER, METAL, 12)
            c.blob(*q, z + 11.6, 1.3, (0.42, 0.60, 0.95), GLOW, rough=0, rings=4, sides=8, base=-1)
        # Hawks and eagles perch by the thrones.
        q = (X + s * 20, Y + 44)
        c.lathe(*q, [(2, z), (1.4, z + 10), (2.2, z + 11), (0, z + 11)], marble, PLASTER, 10)
        coat = (0.20, 0.145, 0.085)
        c.blob(*q, z + 14, 2.0, coat, PLASTER, 1.6, 0.05, 5, 9, base=-1)
        c.blob(q[0], q[1] - 0.8, z + 17.6, 1.0, (0.32, 0.26, 0.18), PLASTER, 1, 0.03, 4, 8, base=-1)
        c.tube([(q[0], q[1] - 1.5, z + 17.6), (q[0], q[1] - 2.5, z + 17.1)], 0.35, GILT, METAL, 5, 0.05)
        for w in (-1, 1):
            c.blob(q[0] + w * 1.5, q[1] + 0.4, z + 13.4, 1.2, np.multiply(coat, 0.8), PLASTER, 2.0, 0.05, 4, 7, base=-1)
