"""Almaren, the first dwelling of the Valar, in the Spring of Arda.

The Silmarillion, chapter 1: an isle in the Great Lake in the midst of the earth, where the light of the
two Lamps met and blended; there the Valar rested, and there Manwe held a great feast, at which Tulkas took
Nessa to wife and she danced before the Valar upon the green grass. The book does not describe the
dwellings. Ours stand round the green and hint each at its owner by the lore of the Valaquenta. The
Lamps are drawn near, so that one view holds the isle and one of them.
"""

import math

import numpy as np

import elven
from elven import GILT, arcade, finial, spire
from kit import *
from lamps import COLD, WARM, fern, giant, lamp, mist

MARBLE = (0.66, 0.635, 0.575)
SKY = (0.14, 0.24, 0.40)
PEARL = (0.56, 0.60, 0.62)
LAWN = (0.105, 0.195, 0.045)
SPRING = (0.090, 0.170, 0.045)
GREEN = (0.0, -20.0, 78.0)
MOUNT = (30.0, 300.0)
FAR = 6400.0


def build():
    c = City(12)
    c.proud = 0.1
    noise, rng = c.noise, c.rng

    def isle(x, y):
        """Metres from the shore of the isle, less than zero in the lake."""
        d = (1 - np.hypot(x / 690, (y - 30) / 520)) * 560
        return d + 70 * noise(x, y, 330) + 26 * noise(x, y, 120) + 7 * noise(x, y, 40)

    def main(x, y):
        """Metres into the land beyond the lake."""
        return (np.hypot(x / 3900, y / 3300) - 1) * 3300 + 330 * noise(x, y, 1500) + 120 * noise(x, y, 500)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d, far = isle(x, y), main(x, y)
        z = np.where(d > 0, 0.14 * d - 0.00013 * np.minimum(d, 500) ** 2, np.maximum(-24, 0.24 * d))
        z = z + smooth(20, 160, d) * 9 * noise.soft(x, y, 150)
        z = z + 74 * np.exp(-(((x - MOUNT[0]) / 150) ** 2) - ((y - MOUNT[1]) / 110) ** 2)
        for u, v, r, level in FLATS:
            q = np.hypot(x - u, y - v)
            z = z + (level - z) * smooth(r * 1.55, r, q)
        land = 0.10 * np.maximum(0, far) ** 0.86 + smooth(200, 1500, far) * 230 * noise.soft(x, y, 1300) - 0.5
        return np.where(far > 0, land, np.maximum(z, np.maximum(-24, 0.2 * far)))

    def extra(x, y, z, slope):
        level = smooth(0.7, 0.3, slope)
        d = isle(x, y)
        yield smooth(0.0, 0.5, noise(x, y, 90)) * 0.5 * level * smooth(0, 40, d), (0.085, 0.165, 0.040), GRASS
        yield smooth(13, 3, np.abs(d) + 4 * noise(x, y, 14)) * smooth(-6, -1, z) * 0.9, (0.52, 0.48, 0.38), GRASS
        yield smooth(-0.1, -2.0, z), (0.13, 0.16, 0.12), ROCK
        yield smooth(92, 78, np.hypot(x - GREEN[0], y - GREEN[1])) * 0.7, (0.125, 0.235, 0.050), GRASS

    near = np.arange(-792, 793, 12.0)
    out = np.concatenate([np.arange(830, 2600, 120), np.arange(2650, 5200, 105), np.arange(5300, 9000, 260), np.arange(9500, 17000, 1100)])
    line = np.concatenate([-out[::-1], near, out])
    c.ground(line, line, height, c.land(LAWN, (0.40, 0.385, 0.35), steep=(0.6, 1.0), extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.sea(np.concatenate([np.arange(-4900, -800, 300), np.arange(-800, 801, 100), np.arange(1100, 5000, 300)]), np.concatenate([np.arange(-4500, -650, 300), np.arange(-650, 751, 100), np.arange(1050, 4600, 300)]), 0.0, (0.040, 0.120, 0.150), step=14)
    lamp(c, -700, FAR, c.at(-700, FAR) - 10, 1800, COLD, fine=False)
    lamp(c, 700, -FAR, c.at(700, -FAR) - 10, 1800, WARM, fine=False)
    for x, y, make in ((-700, FAR, COLD), (700, -FAR, WARM)):
        halo = own_numbers(x, y)
        spots = np.column_stack([x + halo.normal(0, 90, 16), y + halo.normal(0, 90, 16), 1800 + c.at(x, y) + halo.normal(0, 90, 16)])
        c.sprays(spots, np.tile((0, 0, 1), (16, 1)), halo.uniform(180, 330, 16), make["light"], SMOKE, halo.uniform(0, TAU, 16), 0.10)

    green(c)
    high_hall(c)
    forge(c)
    garden(c)
    lonely(c)
    dreams(c)
    grey_hall(c)
    ring_of_strength(c)
    hunters(c)
    water_stair(c)
    paths = roads(c)

    def clear(x, y, own=0.0):
        if float(isle(np.float64(x), np.float64(y))) < 16 + own:
            return False
        if any(math.dist((x, y), (u, v)) < r * 1.12 + own for u, v, r, _ in FLATS) or math.dist((x, y), GREEN[:2]) < GREEN[2] + 26 + own:
            return False
        return np.hypot(*(paths - (x, y)).T).min() > 7 + own * 0.6

    for x, y, h in ((-330, 300, 170), (330, 350, 150), (-500, -40, 160), (490, -90, 140), (160, -330, 130), (-210, -330, 150), (300, -260, 120)):
        if clear(x, y, h * 0.06):
            giant(c, x, y, h, SPRING, clouded=False, crowns=30)
    c.spread(900, (-640, 640, -440, 520), lambda x, y: clear(x, y, 3) and float(noise(np.float64(x), np.float64(y), 130)) > -0.05, size=(4, 9), pines=0.12, color=SPRING, detail=0)
    for _ in range(170):
        x, y = rng.uniform(-620, 620), rng.uniform(-430, 500)
        if clear(x, y, 2):
            fern(c, x, y, rng.uniform(2.5, 6), c.tint((0.10, 0.19, 0.05), 0.2))
    c.spread(1500, (-4800, 4800, -4600, 4600), lambda x, y: float(main(np.float64(x), np.float64(y))) > 50, size=(30, 62), pines=0.3, color=SPRING, detail=-1)
    for k in range(9):
        b = k * TAU / 9 + 0.3
        x, y = polar(4700, b)
        if float(main(np.float64(x), np.float64(y))) > 60 and abs(x) > 1100:
            giant(c, x, y, 430, SPRING, crowns=24)
    c.reach = 60
    return c


# x, y, radius and height of the levelled ground.
FLATS = [
    (*GREEN[:2], GREEN[2] + 14, 27.0),
    (*MOUNT, 62.0, 118.0),
    (-190.0, 130.0, 52.0, 36.0),
    (250.0, 140.0, 58.0, 38.0),
    (-420.0, 120.0, 34.0, 22.0),
    (-260.0, -130.0, 48.0, 25.0),
    (240.0, -110.0, 44.0, 26.0),
    (430.0, 130.0, 40.0, 24.0),
    (30.0, -240.0, 40.0, 20.0),
]


def great_dome(c, x, y, z, r, h, cover, count=16, lit=(0.75, 0.78, 0.80)):
    """An open ring of tall columns under a dome that rises from a crown of leaves."""
    c.lathe(x, y, [(r * 1.42, z - 6), (r * 1.42, z + 0.8), (r * 1.30, z + 0.8), (r * 1.30, z + 1.9), (r * 1.18, z + 1.9), (r * 1.18, z + 3), (0, z + 3)], np.asarray(MARBLE) * 0.92, ASHLAR, 40)
    z += 3
    ring = lambda q: [polar(q, a, x, y) for a in np.linspace(0, TAU, count + 1)]
    arcade(c, ring(r * 1.05), z, TAU * r * 1.05 / count, h, 0.018 * r + 0.35, MARBLE, beam=h * 0.09, depth=1.3, sides=8)
    arcade(c, ring(r * 0.72), z, TAU * r * 0.72 / count, h * 1.08, 0.014 * r + 0.3, MARBLE, beam=h * 0.06, depth=1.0, sides=6)
    top = z + h * 1.09
    c.lathe(x, y, [(r * 1.14, top), (r * 1.17, top + h * 0.05), (r * 0.98, top + h * 0.06), (r * 0.98, top + h * 0.22), (r * 1.03, top + h * 0.25)], MARBLE, PLASTER, 40)
    line = [(1.0, 0), (1.03, 0.12), (0.98, 0.32), (0.82, 0.55), (0.56, 0.76), (0.27, 0.92), (0.09, 1.03), (0.03, 1.16)]
    c.lathe(x, y, [(r * u, top + h * 0.24 + r * v) for u, v in line], cover, METAL, 40)
    for k in range(count):
        a = k * TAU / count
        c.tube([(*polar(r * u + 0.1, a, x, y), top + h * 0.24 + r * v) for u, v in line[:-1]], 0.012 * r + 0.1, GILT, METAL, 4, flat=True)
        elven.slab(c, *polar(r * 1.02, a, x, y), top + h * 0.2, a, elven.leaf(r * 0.10, r * 0.38), 0.6, MARBLE)
    finial(c, x, y, top + h * 0.24 + r * 1.1, 0.22 * r)
    c.blob(x, y, z + h * 0.62, r * 0.09, lit, GLOW, rough=0, rings=5, sides=12, base=-1)


def green(c):
    """The green of the feast, with fourteen high seats and tables bent round the grass."""
    x, y, r = GREEN
    z = c.at(x, y)
    for k in range(14):
        a = math.pi / 2 + (k - 6.5) * 0.30
        q = polar(r + 9, a, x, y)
        c.lathe(*q, [(4.4, z - 2), (4.4, z + 1.2), (3.4, z + 1.2), (3.4, z + 2), (0, z + 2)], MARBLE, ASHLAR, 14)
        c.box(*q, a, 2.6, 3.6, z + 2, z + 3.7, MARBLE, PLASTER)
        elven.slab(c, *polar(1.4, a, *q), z + 2, a, elven.leaf(4.6, 9.5 if k in (6, 7) else 7.4), 0.6, MARBLE)
        c.box(*polar(1.0, a + math.pi, *polar(0.4, a, *q)), a, 0.4, 3.0, z + 3.7, z + 7, np.multiply((SKY, GILT, (0.10, 0.24, 0.09), (0.34, 0.12, 0.08))[k % 4], 1.0), PLASTER)
    for start in (-0.35, math.pi - 0.75):
        bend = arc(r - 9, start, start + 1.1, 7, x, y)
        for p, q in zip(bend, bend[1:]):
            m, t = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), math.atan2(q[1] - p[1], q[0] - p[0])
            c.box(*m, t, 6.6, 2.6, z + 1.5, z + 1.9, (0.36, 0.25, 0.13), TIMBER)
            for s in (-1, 1):
                c.box(*polar(2.2 * s, t, *m), t, 0.4, 1.8, z, z + 1.5, (0.30, 0.20, 0.10), TIMBER)
                c.box(*polar(2.4 * s, t + math.pi / 2, *m), t, 6, 0.9, z, z + 0.9, (0.30, 0.20, 0.10), TIMBER)
            for u in (-2, 0, 2):
                c.lathe(*polar(u, t, *m), [(0.1, z + 1.9), (0.14, z + 2.3), (0.45, z + 2.6), (0.38, z + 2.6)], GILT, METAL, 8)
    # Garlands on light masts all round.
    masts = [polar(r + 24, k * TAU / 22 + 0.05, x, y) for k in range(23)]
    for k, (p, q) in enumerate(zip(masts, masts[1:])):
        zp, zq = c.at(*p), c.at(*q)
        c.lathe(*p, [(0.7, zp - 1), (0.35, zp + 2), (0.25, zp + 13)], MARBLE, PLASTER, 6)
        finial(c, *p, zp + 13, 1.1)
        t = np.linspace(0, 1, 9)[:, None]
        line = np.column_stack([np.array(p) + (np.array(q) - p) * t, zp + 12.4 + (zq - zp) * t[:, 0] - 14 * t[:, 0] * (1 - t[:, 0])])
        c.tube(line, 0.32, (0.10, 0.20, 0.05), PLASTER, 5)
        for s in line[1:-1]:
            c.blob(*s, 0.62, ((0.80, 0.78, 0.70), (0.75, 0.55, 0.16), (0.62, 0.70, 0.80))[k % 3], PLASTER, 0.9, 0.2, 3, 6, base=-1)
    # A white ring in the grass where Nessa danced.
    c.lathe(x, y, [(13.4, z + 0.16), (12.6, z + 0.22), (12.4, z + 0.16)], (0.70, 0.66, 0.50), PAVING, 48)


def high_hall(c):
    """The hall of Manwe and Varda on the mount."""
    x, y = MOUNT
    z = c.at(x, y)
    great_dome(c, x, y, z, 40, 34, (0.24, 0.36, 0.56), 20)
    for k in range(6):
        a = (k + 0.5) * TAU / 6
        q = polar(58, a, x, y)
        c.lathe(*q, [(5, z - 6), (4, z + 6), (2.7, z + 30), (3.6, z + 33), (3.6, z + 34.5), (0, z + 34.5)], MARBLE, ASHLAR, 12)
        arcade(c, [polar(2.8, b, *q) for b in np.linspace(0, TAU, 7)], z + 34.5, 2.9, 5.5, 0.22, MARBLE, sides=5)
        spire(c, *q, z + 40.6, 3.0, SKY, 5.4, petals=6, trim=MARBLE)
        c.blob(*q, z + 37.2, 1.0, (0.70, 0.84, 1.0), GLOW, rough=0, rings=4, sides=8, base=-1)
    a = math.atan2(GREEN[1] - y, GREEN[0] - x)
    c.stairs(*polar(134, a, x, y), a + math.pi, 15, c.at(*polar(134, a, x, y)), z + 0.6, 78, MARBLE, 44)


def forge(c):
    """The hall of Aule: square stone, strong piers, a smoking forge under a copper roof."""
    x, y, r, _ = FLATS[3]
    z, a = c.at(x, y), 2.7
    stone = (0.46, 0.41, 0.34)
    c.box(x, y, a, 84, 52, z - 8, z + 2, stone, ASHLAR, top_kind=PAVING)
    c.box(x, y, a, 70, 38, z + 2, z + 26, stone, ASHLAR)
    c.box(x, y, a, 75, 43, z + 26, z + 29, np.multiply(stone, 1.15), ASHLAR)
    c.box(x, y, a, 48, 24, z + 29, z + 41, stone, ASHLAR)
    c.swept(x, y, a, 50, 26, z + 41, 13, color=(0.30, 0.17, 0.08), curl=1.2, kind=METAL, finials=False)
    for side in (-1, 1):
        for u in np.linspace(-32, 32, 9):
            q = polar(side * 21.5, a + math.pi / 2, *polar(u, a, x, y))
            c.prism(c.corners(*q, a, 4.2, 5), z + 1, z + 26, np.multiply(stone, 1.1), ASHLAR, taper=0.8)
        for u in np.linspace(-28, 28, 8):
            q = polar(side * 19, a + math.pi / 2, *polar(u, a, x, y))
            c.window(*q, z + 8, a + side * math.pi / 2, 3.2, 11, color=(0.95, 0.42, 0.10), frame=0.5, glow=True)
        q = polar(side * 35, a, x, y)
        c.window(*q, z + 2, a if side > 0 else a + math.pi, 12, 18, color=(0.95, 0.42, 0.10), frame=1.2, out=0.6, glow=True)
        for v in (-1, 1):
            p = polar(v * 13, a + math.pi / 2, *polar(side * 27, a, x, y))
            c.lathe(*p, [(3.4, z + 26), (2.6, z + 40), (2.0, z + 56), (2.7, z + 58), (1.9, z + 58)], stone, ASHLAR, 8, flat=True)
            t = np.linspace(0, 1, 10)
            c.smoke(np.column_stack([p[0] + 60 * t**1.3, p[1] + 20 * t, z + 58 + 90 * t]), 2 + 9 * t, tone=(0.42, 0.42, 0.42), dense=0.35, each=4)


def garden(c):
    """The dwelling of Yavanna and Vana: a dome of leaves carried by living trees."""
    x, y, r, _ = FLATS[2]
    z = c.at(x, y)
    for k in range(9):
        a = k * TAU / 9
        p = polar(31, a, x, y)
        t = np.linspace(0, 1, 8)
        q = 31 - 20 * t**2.6
        path = np.column_stack([x + q * np.cos(a + 0.35 * t), y + q * np.sin(a + 0.35 * t), z - 1 + 38 * t])
        c.tube(path, 2.3, (0.22, 0.16, 0.10), TIMBER, 8, 0.7)
        rng = own_numbers(*p)
        for u, size in ((0.62, 10), (0.82, 12), (1.0, 12)):
            m = [np.interp(u, t, path[:, i]) for i in range(3)]
            c.crown(m[0], m[1], m[2] + 5, size, c.tint((0.12, 0.23, 0.05), 0.15), rng, 0.7, 30)
        for _ in range(26):
            b, s = rng.uniform(0, TAU), rng.uniform(24, 50)
            f = polar(s, b, x, y)
            c.blob(*f, c.at(*f) + 0.3, rng.uniform(0.5, 1.2), ((0.72, 0.30, 0.34), (0.80, 0.74, 0.62), (0.70, 0.52, 0.12), (0.40, 0.30, 0.62))[int(rng.integers(0, 4))], PLASTER, 0.6, 0.25, 2, 6, base=-0.3)
    c.lathe(x, y, [(9, z - 1), (9, z + 1), (7.6, z + 1), (7.6, z + 0.4)], MARBLE, ASHLAR, 24)
    c.lathe(x, y, [(7.7, z + 0.7), (0, z + 0.7)], (0.08, 0.20, 0.20), WATER, 24)


def lonely(c):
    """Nienna, who dwells alone, looks to the west over the water."""
    x, y, r, _ = FLATS[4]
    z = c.at(x, y)
    great_dome(c, x, y, z, 14, 15, (0.33, 0.36, 0.41), 10, (0.5, 0.6, 0.75))


def dreams(c):
    """The pool and the arbours of Irmo and Este."""
    x, y, r, _ = FLATS[5]
    z = c.at(x, y)
    rng = own_numbers(x, y)
    a = np.linspace(0, TAU, 41)
    q = 22 * (1 + 0.14 * np.sin(2 * a + 1) + 0.07 * np.sin(5 * a))
    ring = lambda s, h: np.column_stack([x + q * s * np.cos(a), y + q * s * np.sin(a), np.full(41, z + h)])
    c.surface(np.stack([ring(1.10, -0.6), ring(1.08, 0.7), ring(1.0, 0.7), ring(1.0, 0.0)]), MARBLE, ASHLAR, True, flat=True)
    c.surface(np.stack([ring(1.01, 0.4), ring(0.02, 0.4)]), (0.07, 0.15, 0.21), WATER, True)
    c.lathe(x + 3, y, [(7, z - 1), (6.4, z + 1.1), (0, z + 1.3)], (0.12, 0.21, 0.06), GRASS, 18)
    elven.pavilion(c, x + 3, y, z + 1.0, 4.2, MARBLE, PEARL, 5.4, foot=1)
    for k in range(13):
        b = k * TAU / 13
        p = polar(37 + rng.uniform(-3, 5), b, x, y)
        c.tree(*p, rng.uniform(5.5, 8), color=(0.19, 0.22, 0.19) if k % 2 else (0.10, 0.17, 0.07), detail=1, tall=1.2)


def grey_hall(c):
    """The hall of Namo and Vaire: long, grey, hung with webs."""
    x, y, r, _ = FLATS[7]
    z, a = c.at(x, y), 1.9
    stone = (0.36, 0.36, 0.38)
    elven.hall(c, x, y, a, 50, 18, z, 17, tiles=(0.13, 0.14, 0.18), color=stone, rise=16, porch=4, bay=5)
    for s in (-1, 1):
        for u in (-18, -6, 6, 18):
            q = polar(s * 13.4, a + math.pi / 2, *polar(u, a, x, y))
            c.box(*q, a, 4.4, 0.2, z + 3, z + 13, ((0.30, 0.10, 0.09), (0.10, 0.17, 0.32), (0.36, 0.27, 0.10))[int(u) % 3], PLASTER)


def ring_of_strength(c):
    """The wrestling ground of Tulkas, with a hall of bronze pillars."""
    x, y, r, _ = FLATS[6]
    z = c.at(x, y)
    c.lathe(x, y, [(34, z - 3), (34, z + 4.4), (30, z + 4.4), (30, z + 2.9), (27, z + 2.9), (27, z + 1.4), (24, z + 1.4), (24, z + 0.2), (0, z + 0.2)], (0.50, 0.44, 0.34), ASHLAR, 40)
    c.lathe(x, y, [(16, z + 0.34), (0, z + 0.34)], (0.56, 0.47, 0.30), PLASTER, 32)
    for k in range(12):
        a = k * TAU / 12
        q = polar(32, a, x, y)
        c.lathe(*q, [(1.5, z + 4.4), (1.0, z + 6), (0.9, z + 17), (1.7, z + 19), (0, z + 19)], (0.38, 0.22, 0.09), METAL, 10)
        c.flame(*q, z + 18.6, 5, 5, 0.4)


def hunters(c):
    """The lodge of Orome and Nessa under tall boughs."""
    x, y, r, _ = FLATS[8]
    z = c.at(x, y)
    elven.hall(c, x, y, 0.2, 40, 15, z, 11, tiles=(0.10, 0.16, 0.07), color=(0.42, 0.31, 0.18), rise=15, porch=3.4, bay=4.4)
    rng = own_numbers(x, y)
    for k in range(10):
        q = polar(33 + rng.uniform(-2, 5), k * TAU / 10 + 0.2, x, y)
        c.tree(*q, rng.uniform(7, 10), color=SPRING, detail=1, tall=1.35)


def water_stair(c):
    """Steps go down into the lake for Ulmo, who had no dwelling on land."""
    x = 60.0
    ys = np.arange(-330, -700, -3.0)
    low = np.array([c.at(x, y) for y in ys])
    y = float(ys[np.nonzero(low < 0.5)[0][0]])
    for k in range(9):
        c.lathe(x, y + 26, [(24 + 5 * k, -14), (24 + 5 * k, 5.4 - 1.0 * k), (18 + 5 * k, 5.4 - 1.0 * k)], MARBLE, PAVING, 40)
    c.lathe(x, y + 26, [(20, 5.38), (0, 5.38)], MARBLE, PAVING, 40)
    for s in (-1, 1):
        q = (x + s * 25, y + 12)
        c.lathe(*q, [(2.6, -6), (2.2, 8), (1.4, 12), (1.1, 25), (2.6, 27), (0, 27)], PEARL, PLASTER, 12)
        c.blob(*q, 29, 1.9, (0.55, 0.85, 0.95), GLOW, rough=0, rings=5, sides=10, base=-1)
    c.lathe(x, y + 26, [(7, 5), (7, 6.6), (6, 6.6), (6, 6)], MARBLE, ASHLAR, 24)
    c.lathe(x, y + 26, [(6.1, 6.3), (0, 6.3)], (0.06, 0.20, 0.24), WATER, 24)


def roads(c):
    """White paths from the green to every hall."""
    lines = []
    for u, v, r, _ in FLATS[2:]:
        a = math.atan2(v - GREEN[1], u - GREEN[0])
        p = np.array(polar(GREEN[2] + 26, a, *GREEN[:2]))
        q = np.array(polar(r * 0.9, a + math.pi, u, v))
        side = np.array([-(q - p)[1], (q - p)[0]]) * 0.10
        line = spline([p, (p + q) / 2 + side, q], 7)
        c.road(line, 6, (0.60, 0.56, 0.46), lift=0.9)
        lines.append(line)
    line = spline([polar(GREEN[2] + 26, math.pi / 2, *GREEN[:2]), (6, 130), (18, 160)], 7)
    c.road(line, 9, (0.60, 0.56, 0.46), lift=0.9)
    lines.append(line)
    line = spline([(30, -282), (52, -330), (60, -370)], 7)
    c.road(line, 6, (0.60, 0.56, 0.46), lift=0.9)
    lines.append(line)
    return np.vstack(lines)
