"""Formenos, the stronghold of Feanor in the north of Valinor.

The Silmarillion, chapter 7: banished from Tirion for twelve years, Feanor made in the hills of the north,
with his seven sons, a strong place and treasury; there a multitude of gems were laid in hoard, and weapons
also, and the Silmarils were shut in a chamber of iron. Finwe came to dwell there too. Melkor came to the
doors and was turned away. Chapter 9: he broke the stronghold, slew Finwe before its doors and took the
jewels. The book says no more of its look, so the prow of rock, the stepped wards and the seven towers,
one for each son, are ours. The iron chamber stands apart, without its roof.
"""

import math

import numpy as np

import elven
from elven import GILT
from kit import *
from lamps import beast, both, crowd, stone_mountains
from places.nargothrond import blade, chest, shield

STONE_ = (0.40, 0.375, 0.355)
PALE_ = (0.52, 0.49, 0.46)
IRON = (0.115, 0.118, 0.128)
ROOF = (0.20, 0.075, 0.055)
COPPER = (0.42, 0.20, 0.09)
CRIMSON = (0.36, 0.045, 0.030)
TOR = (0.27, 0.255, 0.245)
# The stronghold and its crag are drawn small and grow this many times.
WIDE = 1.45
# The crag runs from its prow in the south-west up to the neck in the north-east. Along it lie three wards.
AXIS = math.radians(48)
WARDS = (
    # outline along and across the axis, level
    ([(-262, 0), (-226, -30), (-150, -62), (-70, -84), (10, -92), (10, 92), (-70, 84), (-150, 62), (-226, 30)], 78.0),
    ([(10, -92), (90, -96), (150, -84), (150, 84), (90, 96), (10, 92)], 96.0),
    ([(150, -84), (214, -70), (262, -38), (270, 0), (262, 38), (214, 70), (150, 84)], 116.0),
)
RANGE = [(spline([(-4200, 2900), (-1900, 2100), (200, 2500), (2300, 1500), (4400, 2300)], 160), 980, 1400), (spline([(1500, -600), (2300, -1500), (3400, -2300)], 160), 620, 1000)]
BECK = spline([(900, 1500), (520, 980), (330, 560), (420, 180), (250, -160), (60, -420), (-160, -800), (-120, -1500), (-420, -2600)], 14) * WIDE
CHAMBER = (0.0, -6000.0)


def put(u, v):
    """From the axis of the crag to the map: `u` along it, `v` to its left."""
    return u * math.cos(AXIS) - v * math.sin(AXIS), u * math.sin(AXIS) + v * math.cos(AXIS)


def build():
    c = City(1490)
    c.proud = 0.2
    noise, rng = c.noise, c.rng
    whole = np.array([put(*p) for p in WARDS[0][0][:5] + WARDS[1][0][1:3] + WARDS[2][0][1:6] + WARDS[1][0][3:5] + WARDS[0][0][5:]])
    ring = np.vstack([whole, whole[:1]])
    split = [put(10, 0), put(150, 0)]

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        z = 30 * noise.soft(x, y, 330) + 90 * smooth(500, 1600, r) * noise.soft(x, y, 760) + 12
        z = np.maximum(z, stone_mountains(c, x, y, RANGE, 560))
        d, _ = gap(x, y, BECK)
        z = z + (np.minimum(z, 5) - z) * smooth(170, 24, d)
        z = z - 6 * smooth(13, 5, d)
        # The crag with its three levels.
        x, y, z = x / WIDE, y / WIDE, z / WIDE
        u = x * math.cos(AXIS) + y * math.sin(AXIS)
        out = gap(x, y, ring)[0] * np.where(inside(x, y, whole), -1, 1)
        level = np.where(u < 10, WARDS[0][1], np.where(u < 150, WARDS[1][1], WARDS[2][1]))
        rough = 9 * noise(x, y, 60) + 14 * (noise.broken(x, y, 70, 4) - 0.5)
        fall = smooth(-1, 74, out + rough * smooth(2, 18, out))
        rock = level + (z - level) * fall
        # A neck joins it to the hills behind, cut by a ditch.
        return WIDE * np.where(out < 90, np.maximum(rock, np.minimum(z, level + 40)), z)

    def extra(x, y, z, slope):
        level = smooth(0.7, 0.3, slope)
        yield smooth(0.0, 0.5, noise(x, y, 120)) * 0.6 * level, (0.155, 0.135, 0.075), GRASS
        yield smooth(0.3, 0.6, noise(x, y, 70)) * 0.4 * level, (0.150, 0.090, 0.110), GRASS
        yield inside(x / WIDE, y / WIDE, whole) * 1.0, (0.36, 0.34, 0.315), PAVING

    out = np.concatenate([np.arange(560, 1000, 26), np.arange(1020, 2700, 62), np.arange(2750, 5200, 170)])
    line = np.concatenate([-out[::-1], np.arange(-549, 550, 9.0), out])
    c.ground(line, line[line > -4300], height, c.land((0.110, 0.140, 0.055), TOR, snow=560, steep=(0.6, 1.0), extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    level = np.convolve(np.pad(c.height(BECK[:, 0], BECK[:, 1]), 5, mode="edge"), np.ones(11) / 11, "valid")
    c.river(np.column_stack([BECK, np.minimum.accumulate(level) + 2.6]), 17, color=(0.05, 0.10, 0.12))
    with c.grown(0, 0, 0, WIDE):
        walls(c, whole)
        towers(c)
        lower(c)
        middle(c)
        upper(c)
        way(c)
        life(c)
    chamber(c)
    lines = np.vstack([BECK])

    def clear(x, y):
        u, v = x / WIDE, y / WIDE
        return gap(u, v, ring)[0] > 26 and not bool(inside(np.array([u]), np.array([v]), whole)[0]) and np.hypot(*(lines - (x, y)).T).min() > 20 and np.hypot(*(c.path - (u, v)).T).min() > 11

    c.spread(4200, (-1900, 1900, -1900, 1900), lambda x, y: clear(x, y) and c.at(x, y) < 420 and float(noise(np.float64(x), np.float64(y), 230)) > 0.0, (5, 10), 0.86, color=(0.12, 0.13, 0.04), detail=-1, steep=1.1)
    for _ in range(300):
        x, y = rng.uniform(-900, 900), rng.uniform(-900, 900)
        if clear(x, y):
            c.boulder(x, y, 1 + 7 * rng.random() ** 3, color=TOR)
    c.reach = 30
    return c


def thick_wall(c, path, z, top, thick=7.0, gate=False):
    """Courses of pale and dark stone with a leaning foot, swallow-tailed merlons above."""
    p = np.asarray(path, float)
    c.wall(p, z, top, thick, STONE_, ASHLAR, batter=0.09, merlons=5.2, tall=2.6)
    c.wall(p, top - 5.0, top - 3.4, thick + 1.0, PALE_, ASHLAR, batter=0, merlons=0)


def buttress(c, x, y, a, z, h, w=5.0):
    c.prism(c.corners(*polar(2.5, a, x, y), a, 9, w), z, z + h, PALE_, ASHLAR, taper=0.62)
    elven.slab(c, *polar(3.0, a, x, y), z + h - 1, a, elven.leaf(w * 0.5, w * 1.5), 1.6, PALE_)


def walls(c, whole):
    ring = np.vstack([whole, whole[:1]])
    # Straight walls with sharp corners, unlike the round towns of the other Elves.
    for p, q in zip(ring, ring[1:]):
        u = ((p + q) / 2) @ (math.cos(AXIS), math.sin(AXIS))
        base = WARDS[0][1] if u < 8 else WARDS[1][1] if u < 150 else WARDS[2][1]
        thick_wall(c, [q, p][::-1], base - 20, base + 15)
        n = max(1, round(math.dist(p, q) / 27))
        a = math.atan2(*(q - p)[::-1]) - math.pi / 2
        for k in range(n):
            m = p + (q - p) * (k + 0.5) / n
            buttress(c, *polar(3.4, a, *m), a, base - 24, 36)
    # Cross walls between the wards, each with a gate.
    for u, w, low, high in ((10, 92, WARDS[0][1], WARDS[1][1]), (150, 84, WARDS[1][1], WARDS[2][1])):
        for s in (-1, 1):
            line = [put(u, s * 12), put(u, s * w)] if s < 0 else [put(u, s * w), put(u, s * 12)]
            thick_wall(c, line, low - 4, high + 13, 6)
            for k in range(3):
                buttress(c, *put(u - 3.2, s * (28 + 22 * k)), AXIS + math.pi, low - 2, 25, 4)
        x, y = put(u, 0)
        for s in (-1, 1):
            tower(c, *put(u - 2, s * 15), low, 7, high - low + 26, small=True)
        elven.gate(c, x, y, low, AXIS + math.pi, 13, 24, 5, PALE_)
        c.stairs(*put(u - 6, 0), AXIS, 11, low, high + 0.3, 1.9 * (high - low), PALE_, 24)


def tower(c, x, y, z, r, h, small=False, lit=0.45):
    """Eight-sided, ribbed at the corners, under a steep red roof with a copper crest."""
    t = AXIS + math.pi / 8
    c.lathe(x, y, [(r * 1.42, z - 34), (r * 1.18, z), (r, z + h * 0.16), (r * 0.94, z + h * 0.78), (r * 1.20, z + h * 0.86), (r * 1.20, z + h), (0, z + h)], STONE_, ASHLAR, 8, flat=True, turn=t)
    for k in range(8):
        a = t + k * TAU / 8
        c.tube([(*polar(r * 1.40, a, x, y), z - 30), (*polar(r * 1.05, a, x, y), z + h * 0.2), (*polar(r * 1.0, a, x, y), z + h * 0.78), (*polar(r * 1.26, a, x, y), z + h * 0.9), (*polar(r * 1.24, a, x, y), z + h * 1.04)], r * 0.13, PALE_, PLASTER, 5, r * 0.05, flat=True)
        b = a + TAU / 16
        for level in range(1 if small else 3):
            q = polar(r * 0.94 * math.cos(math.pi / 8) - 0.05, b, x, y)
            glow = c.rng.random() < lit
            c.window(*q, z + h * (0.26 + 0.18 * level), b, r * 0.24, r * 0.85 + 1, frame=0.22, out=0.25 + r * 0.05, pointed=True, glow=glow, color=(0.95, 0.42, 0.08) if glow else None)
        c.window(*polar(r * 1.20 * math.cos(math.pi / 8), b, x, y), z + h * 0.885, b, r * 0.42, h * 0.085, frame=0.18, pointed=True)
    steep = r * (2.7 if small else 3.3)
    c.lathe(x, y, [(r * 1.40, z + h - 0.4), (r * 0.86, z + h + steep * 0.24), (r * 0.42, z + h + steep * 0.60), (0.1, z + h + steep)], ROOF, TILES, 8, flat=True, turn=t)
    c.lathe(x, y, [(r * 0.16, z + h + steep * 0.9), (r * 0.05, z + h + steep * 1.1), (r * 0.13, z + h + steep * 1.18), (0, z + h + steep * 1.42)], COPPER, METAL, 8)


def towers(c):
    """Seven towers for the seven sons of Feanor along the edge of the rock."""
    for (u, v), level, r, h in (((-256, 0), 0, 15, 76), ((-112, -72), 0, 11, 56), ((-112, 72), 0, 11, 60), ((62, -96), 1, 12, 66), ((62, 96), 1, 12, 62), ((236, -56), 2, 11, 60), ((236, 56), 2, 11, 64)):
        x, y = put(u, v)
        z = WARDS[level][1]
        tower(c, x, y, z, r, h)
        star(c, *polar(r * 0.98, AXIS + math.pi, x, y), z + h * 0.66, AXIS + math.pi, r * 0.52)


def star(c, x, y, z, a, r):
    """A star of eight rays, the device of the house in the plainest form."""
    side, up = np.array([-math.sin(a), math.cos(a), 0]), np.array([0, 0, 1.0])
    m = np.array([*polar(0.5, a, x, y), z])
    for k in range(8):
        b = k * TAU / 8
        long = r if k % 2 == 0 else r * 0.62
        ray = lambda q, t: m + side * q * math.cos(t) + up * q * math.sin(t)
        tone = (0.80, 0.52, 0.12) if k % 2 == 0 else (0.72, 0.70, 0.66)
        c.face([m + np.array([*polar(0.35, a), 0]), ray(r * 0.20, b - TAU / 16), ray(long, b), ray(r * 0.20, b + TAU / 16)], tone, METAL)


def banner_on(c, x, y, z, a, w, h):
    """A long crimson cloth down a wall."""
    s = np.linspace(0, 1, 7)
    side = np.array([-math.sin(a), math.cos(a), 0])
    rows = []
    for t in s:
        m = np.array([*polar(0.7 + 0.5 * math.sin(t * 7) * t, a, x, y), z - h * t])
        rows.append(np.stack([m - side * w / 2, m, m + side * w / 2]))
    rows[-1][1] -= (0, 0, w * 0.5)
    c.surface(np.stack(rows)[::-1], CRIMSON, PLASTER)
    star(c, *polar(0.9, a, x, y), z - h * 0.30, a, w * 0.36)


def forge(c, x, y, z, a, l, w):
    c.box(x, y, a, l, w, z - 1, z + 9, STONE_, ASHLAR)
    elven.roof(c, x, y, a, l, w, z + 9, 8, ROOF, eaves=1.4, trim=PALE_)
    for s in (-1, 1):
        q = polar(s * w / 2, a + math.pi / 2, x, y)
        for u in np.linspace(-l / 2 + 5, l / 2 - 5, 4):
            c.window(*polar(u, a, *q), z + 1, a + s * math.pi / 2, 3.2, 6, color=(0.95, 0.40, 0.07), frame=0.4, glow=True, pointed=True)
    q = polar(l * 0.38, a, x, y)
    c.lathe(*q, [(3, z), (2.4, z + 16), (1.9, z + 27), (2.5, z + 28), (1.7, z + 28)], STONE_, ASHLAR, 8, flat=True)
    t = np.linspace(0, 1, 9)
    c.smoke(np.column_stack([q[0] + 60 * t**1.3, q[1] + 34 * t, z + 29 + 64 * t]), 1.6 + 8 * t, tone=(0.20, 0.19, 0.19), dense=0.4, each=4)


def lower(c):
    """The outer ward: smithies, stables and houses of the household."""
    z = WARDS[0][1]
    forge(c, *put(-60, -52), z, AXIS, 46, 17)
    forge(c, *put(-60, 52), z, AXIS, 46, 17)
    for u, v, l in ((-160, -28, 26), (-160, 28, 26), (-196, 0, 20), (-14, -58, 24), (-14, 58, 24)):
        elven.house(c, *put(u, v), AXIS if abs(v) > 1 else AXIS + math.pi / 2, l, 13, z, 9, ROOF, PALE_)
    x, y = put(-104, 0)
    c.lathe(x, y, [(9, z - 1), (9, z + 1.4), (7.8, z + 1.4), (7.8, z + 0.6)], PALE_, ASHLAR, 8, flat=True)
    c.lathe(x, y, [(7.9, z + 1.0), (0, z + 1.0)], (0.06, 0.13, 0.16), WATER, 8)
    for u in (-226, -130, -84, -34):
        for s in (-1, 1):
            q = put(u, s * 14)
            c.lathe(*q, [(0.7, z), (0.4, z + 1), (0.3, z + 6), (0.8, z + 6.6), (0, z + 6.6)], IRON, METAL, 8)
            c.blob(*q, z + 7.5, 0.8, (0.35, 0.55, 0.90), GLOW, rough=0, rings=4, sides=8, base=-1)


def middle(c):
    """The hall of Finwe and the houses of the sons round the second ward."""
    z = WARDS[1][1]
    x, y = put(96, 48)
    great_hall(c, x, y, AXIS, 72, 25, z, 22)
    x, y = put(96, -50)
    great_hall(c, x, y, AXIS, 60, 21, z, 17)
    x, y = put(80, 0)
    c.lathe(x, y, [(14, z), (14, z + 0.9), (11, z + 0.9), (11, z + 1.8), (0, z + 1.8)], PALE_, ASHLAR, 16)
    # Gem-light burns in a great lantern in the middle of the court.
    c.lathe(x, y, [(2.6, z + 1.8), (1.4, z + 4), (1.1, z + 12), (3.4, z + 14), (0, z + 14)], IRON, METAL, 8)
    c.blob(x, y, z + 17, 2.8, (0.35, 0.58, 0.95), GLOW, 1.2, 0, 5, 10, base=-1)
    for k in range(8):
        a = k * TAU / 8
        c.tube([(*polar(3.2, a, x, y), z + 14), (*polar(3.7, a, x, y), z + 17), (*polar(0.4, a, x, y), z + 22)], 0.28, COPPER, METAL, 5)


def great_hall(c, x, y, a, l, w, z, h):
    c.box(x, y, a, l + 6, w + 6, z - 3, z + 1.6, PALE_, ASHLAR, top_kind=PAVING)
    c.box(x, y, a, l, w, z + 1.6, z + h, STONE_, ASHLAR, top=False)
    c.box(x, y, a, l + 1.2, w + 1.2, z + h - 2.6, z + h - 0.8, PALE_, ASHLAR)
    elven.roof(c, x, y, a, l, w, z + h, w * 1.05, ROOF, eaves=2.0, trim=PALE_, hip=0.5)
    n = round(l / 9)
    for s in (-1, 1):
        for k in range(n + 1):
            u = -l / 2 + k * l / n
            q = polar(s * (w / 2 + 0.8), a + math.pi / 2, *polar(u, a, x, y))
            c.prism(c.corners(*q, a, 1.9, 3.6), z, z + h * 0.92, PALE_, ASHLAR, taper=0.7)
            if k < n:
                q = polar(s * w / 2, a + math.pi / 2, *polar(u + l / n / 2, a, x, y))
                c.window(*q, z + 4.5, a + s * math.pi / 2, 3.6, h * 0.6, frame=0.45, pointed=True, color=(0.62, 0.32, 0.09), glow=True)
    for s in (-1, 1):
        b = a if s > 0 else a + math.pi
        q = polar(s * l / 2, a, x, y)
        elven.slab(c, *q, z + 1.6, b, [(w * 0.5, 0), (w * 0.5, h), (w * 0.36, h + w * 0.44), (w * 0.15, h + w * 0.85), (0, h + w * 1.22)], 1.4, STONE_, ASHLAR)
        c.window(*polar(0.7, b, *q), z + 1.6, b, w * 0.24, h * 0.62, color=(0.10, 0.055, 0.03), frame=0.7, pointed=True)
        star(c, *polar(0.8, b, *q), z + h * 1.02, b, w * 0.17)


def upper(c):
    """The treasury: a keep of dark stone banded with iron, with the doors that Melkor stood before."""
    z = WARDS[2][1]
    x, y = put(206, 0)
    front = AXIS + math.pi
    keep = [put(206 + u, v) for u, v in ((-31, -18), (-18, -31), (18, -31), (31, -18), (31, 18), (18, 31), (-18, 31), (-31, 18))]
    dark = (0.255, 0.240, 0.235)
    c.prism(keep, z - 6, z + 62, dark, ASHLAR, taper=0.90)
    grown = lambda k, h: [((px - x) * k + x, (py - y) * k + y) for px, py in keep]
    for h, k in ((10, 0.995), (26, 0.972), (42, 0.950)):
        c.prism(grown(k + 0.018, h), z + h, z + h + 2.0, IRON, METAL)
        for j, (p, q) in enumerate(zip(grown(k + 0.018, h), grown(k + 0.018, h)[1:] + grown(k + 0.018, h)[:1])):
            a = math.atan2(q[1] - p[1], q[0] - p[0]) - math.pi / 2
            for t in np.arange(0.1, 1, 0.2):
                m = (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
                c.lathe(*m, [(0.9, z + h + 0.1), (0.9, z + h + 1.9)], COPPER, METAL, 6)
    c.prism(grown(1.0, 0), z + 60, z + 66, PALE_, ASHLAR)
    for p, q in zip(keep, keep[1:] + keep[:1]):
        c.wall([p, q], z + 65, z + 69, 2.4, dark, ASHLAR, batter=0, merlons=4, tall=2.6)
        a = math.atan2(q[1] - p[1], q[0] - p[0]) - math.pi / 2
        m = ((p[0] + q[0]) / 2 * 0.96 + x * 0.04, (p[1] + q[1]) / 2 * 0.96 + y * 0.04)
        for h in (31, 47):
            c.window(*m, z + h, a, 2.4, 9, frame=0.5, out=1.2, pointed=True, color=(0.95, 0.42, 0.08), glow=h > 40)
    # A high lantern roof where the light of the treasury shows.
    c.lathe(x, y, [(19, z + 64), (17, z + 82), (20, z + 84), (20, z + 86), (0, z + 86)], PALE_, ASHLAR, 8, flat=True, turn=AXIS + math.pi / 8)
    for k in range(8):
        a = AXIS + k * TAU / 8
        c.window(*polar(16.4, a, x, y), z + 67, a, 6, 13, frame=0.6, out=0.8, pointed=True, color=(0.55, 0.62, 0.80), glow=True)
    c.lathe(x, y, [(22, z + 85.6), (13.5, z + 98), (6.4, z + 116), (0.2, z + 138)], ROOF, TILES, 8, flat=True, turn=AXIS + math.pi / 8)
    c.lathe(x, y, [(2.4, z + 131), (0.8, z + 142), (2.0, z + 145), (0, z + 154)], COPPER, METAL, 8)
    # The doors.
    door = put(206 - 31, 0)
    for k in range(4):
        c.box(*put(206 - 33 - 2.3 * k, 0), AXIS, 4 + 2 * k, 30 + 4 * k, z - 3, z + 3.2 - 0.8 * k, PALE_, PAVING)
    elven.slab(c, *polar(0.4, front, *door), z + 3, front, [(9.5, 0), (9.5, 15), (7.8, 20), (4.6, 25), (0, 30)], 3.4, PALE_)
    c.window(*polar(2.3, front, *door), z + 3.2, front, 11.5, 21, color=(0.075, 0.075, 0.083), frame=0.9, out=0.4, pointed=True)
    for h in (6.5, 11, 15.5):
        c.box(*polar(2.9, front, *door), front + math.pi / 2, 11, 0.5, z + h, z + h + 0.9, IRON, METAL)
    star(c, *polar(2.8, front, *door), z + 25.4, front, 2.8)
    for s in (-1, 1):
        q = put(206 - 31.2, s * 13.6)
        banner_on(c, *q, z + 40, front, 7, 26)
        for u in (0, 12):
            p = put(206 - 40 - u, s * 15)
            c.lathe(*p, [(1.7, z), (0.9, z + 1.4), (0.6, z + 6), (1.8, z + 7.4), (1.6, z + 7.4)], IRON, METAL, 8)
            c.flame(*p, z + 7, 4.4, 5, 0.35)


def way(c):
    """The road climbs along the northern face to a gate behind the first tower."""
    points = [put(u, v) for u, v in ((-196, 46), (-190, 84), (-120, 132), (20, 160), (170, 150), (300, 120), (392, 60), (430, -60), (470, -240), (420, -480), (300, -800), (60, -1300), (-300, -2300), (-200, -3600))]
    line = spline(points, 7)
    z = np.array([c.at(*p) for p in line])
    # The ramp ends where the crag does; from there the road keeps to the ground.
    foot = int(np.argmin(np.hypot(*(line - put(392, 60)).T)))
    top = np.linspace(WARDS[0][1] + 0.4, float(z[foot]) + 1, foot)
    level = np.concatenate([np.maximum(top, z[: len(top)] + 0.8), z[len(top):] + 1.0])
    level = np.convolve(np.pad(level, 6, mode="edge"), np.ones(13) / 13, "valid")
    c.road(line, 10, (0.38, 0.35, 0.31), z=level)
    d = np.gradient(line, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    side = np.column_stack([-d[:, 1], d[:, 0]])[:foot]
    z, level = z[:foot], level[:foot]
    for s in (-1, 1):
        edge = line[:foot] + side * s * 5.6
        c.wall(edge if s < 0 else edge[::-1], (np.minimum(z, level) - 16)[:: 1 if s < 0 else -1], (level + 1.6)[:: 1 if s < 0 else -1], 1.4, STONE_, ASHLAR, merlons=0)
    c.path = line
    # The outer gate.
    x, y = put(-188, 46.4)
    a = AXIS + math.pi / 2 + 0.36
    base = WARDS[0][1]
    for s in (-1, 1):
        tower(c, *polar(s * 13, a + math.pi / 2, x, y), base, 7.4, 34, small=True)
    c.box(x, y, a, 11, 16, base + 15, base + 27, PALE_, ASHLAR)
    elven.gate(c, *polar(5, a, x, y), base, a, 11, 21, 4, PALE_)
    c.box(*polar(1, a, x, y), a, 12, 11, base - 12, base + 0.5, PALE_, PAVING)
    star(c, *polar(7.4, a, x, y), base + 22, a, 2.6)


def life(c):
    """The household in its wards: people, horses, carts, awnings, banners and trees in the shelter of the walls."""
    rng = np.random.default_rng(77)
    low, mid, high = (w[1] for w in WARDS)
    robes = (CRIMSON, (0.30, 0.10, 0.04), (0.10, 0.13, 0.24), (0.33, 0.31, 0.29), (0.42, 0.27, 0.08), (0.13, 0.12, 0.13))
    spots = []

    def group(u, v, z, n, wide=1.5):
        m = put(u, v)
        for k in range(n):
            t = k * TAU / n + rng.uniform(-0.3, 0.3)
            spots.append((*polar(wide * rng.uniform(0.7, 1.2), t, *m), t + math.pi, z))

    for u, v, n in ((-210, 12, 3), (-182, -10, 4), (-150, 4, 3), (-128, -14, 2), (-86, 10, 4), (-72, -22, 3), (-40, 6, 3), (-24, -20, 4), (-30, 26, 3), (-116, 30, 2)):
        group(u, v, low, n)
    for u, v, n in ((34, 10, 3), (50, -14, 4), (112, 8, 3), (130, -12, 3), (60, 18, 3), (118, 20, 4)):
        group(u, v, mid, n)
    group(162, 24, high, 3)
    # A guard before the doors of the treasury and on the ramparts.
    for k in range(5):
        for s in (-1, 1):
            guard(c, *put(166, s * (8 + 2.4 * k)), high, AXIS + math.pi)
    for (px, py), z in ((put(-226, 27), low), (put(-226, -27), low), (put(-40, 85), low), (put(-40, -85), low), (put(84, 93), mid), (put(84, -93), mid)):
        guard(c, px, py, z + 14.6, math.atan2(py, px))
    crowd(c, rng, spots, robes, 1.95 / WIDE)
    # Horses at the rail by the stables, a cart, awnings of the craftsmen.
    for k in range(7):
        coat = c.tint(((0.16, 0.085, 0.045), (0.36, 0.34, 0.32), (0.07, 0.055, 0.050), (0.26, 0.145, 0.07))[k % 4], 0.12)
        beast(c, *put(-176 + 5.5 * k, 9.5 + rng.uniform(-0.4, 0.4)), low, AXIS + math.pi / 2, 1.3, "horse", rng, coat)
    c.tube([(*put(-180, 13), low + 1.2), (*put(-138, 13), low + 1.2)], 0.10, (0.24, 0.16, 0.08), TIMBER, 5)
    for u in np.arange(-180, -137, 6.0):
        c.tube([(*put(u, 13), low), (*put(u, 13), low + 1.4)], 0.13, (0.24, 0.16, 0.08), TIMBER, 5)
    for u, v, z, a in ((-138, -8, low, 0.3), (-52, 24, low, 1.9), (40, -26, mid, 0.7)):
        cart(c, *put(u, v), z, AXIS + a, rng)
    for k, (u, v, z) in enumerate(((-84, -36, low), (-68, -36, low), (-52, -36, low), (-36, -36, low), (-84, 36, low), (-68, 36, low), (-36, 36, low), (36, 24, mid), (36, -40, mid), (128, 28, mid))):
        stall(c, *put(u, v), z, AXIS + (0 if v > 0 else math.pi), rng, (CRIMSON, (0.44, 0.40, 0.34), (0.40, 0.24, 0.07))[k % 3])
    for u, v, z, h in ((-14, 14, low, 15), (-14, -14, low, 15), (28, 16, mid, 15), (28, -16, mid, 15), (134, 18, mid, 14), (134, -18, mid, 14), (182, 62, high, 13), (182, -62, high, 13)):
        c.banner(*put(u, v), z, h, CRIMSON if v > 0 else (0.42, 0.28, 0.06), a=AXIS + 0.6, l=5.5)
    for u, v, z, q in ((-206, 26, low, 3.6), (-204, -26, low, 3.4), (-122, 52, low, 4.2), (-122, -52, low, 4.0), (-30, 78, low, 3.6), (-30, -78, low, 3.4), (24, 80, mid, 4.0), (24, -80, mid, 4.0), (136, 76, mid, 3.8), (136, -76, mid, 3.8), (240, 20, high, 3.6), (240, -20, high, 3.6)):
        c.tree(*put(u, v), q, z=z, color=(0.15, 0.17, 0.045), tall=1.15)
    # Clipped beds round the lantern of the middle court.
    for k in range(8):
        a = (k + 0.5) * TAU / 8
        q = polar(17.5, a, *put(80, 0))
        c.box(*q, a, 2.2, 6.5, mid, mid + 0.8, PALE_, ASHLAR)
        for t in np.linspace(-2.6, 2.6, 6):
            c.blob(*polar(t, a + math.pi / 2, *q), mid + 0.9, 0.62, ((0.10, 0.17, 0.045), (0.46, 0.06, 0.05))[int(t * 10) % 2], PLASTER, 0.8, 0.25, 3, 6, base=0)


def guard(c, x, y, z, a):
    """A tall Noldo in mail with a spear, a crested helm and a long shield."""
    steel = (0.40, 0.42, 0.46)
    c.lathe(x, y, [(0.30, z), (0.20, z + 0.9), (0.26, z + 1.5), (0.08, z + 1.72)], CRIMSON, PLASTER, 8)
    c.lathe(x, y, [(0.27, z + 0.95), (0.29, z + 1.5), (0.09, z + 1.74)], steel, METAL, 8)
    c.lathe(x, y, [(0.13, z + 1.70), (0.15, z + 1.86), (0.10, z + 2.00), (0.0, z + 2.32)], steel, METAL, 8)
    q = polar(0.42, a - 1.2, x, y)
    c.tube([(*q, z), (*q, z + 3.1)], 0.030, (0.22, 0.14, 0.07), TIMBER, 5)
    c.lathe(*q, [(0.02, z + 3.0), (0.07, z + 3.15), (0, z + 3.5)], steel, METAL, 5)
    p = polar(0.40, a + 0.9, x, y)
    elven.slab(c, *p, z + 0.35, a, elven.leaf(0.34, 1.35), 0.07, CRIMSON, METAL)
    star(c, *polar(-0.44, a, *p), z + 0.95, a, 0.24)


def cart(c, x, y, z, a, rng):
    wood = (0.27, 0.175, 0.09)
    at = lambda u, v, h: (*polar(v, a + math.pi / 2, *polar(u, a, x, y)), z + h)
    c.box(x, y, a, 3.6, 1.8, z + 0.95, z + 1.1, wood, TIMBER)
    for s in (-1, 1):
        c.box(*at(0, s * 0.88, 0)[:2], a, 3.6, 0.1, z + 1.1, z + 1.7, wood, TIMBER)
        c.tube([at(1.7, s * 0.6, 1.0), at(4.2, s * 0.5, 0.9)], 0.07, wood, TIMBER, 5)
        rim = np.linspace(0, TAU, 17)
        c.tube([at(-0.3 + 0.75 * math.cos(t), s * 1.08, 0.78 + 0.75 * math.sin(t)) for t in rim], 0.08, wood, TIMBER, 5)
        for t in rim[:-1:2]:
            c.tube([at(-0.3, s * 1.08, 0.78), at(-0.3 + 0.75 * math.cos(t), s * 1.08, 0.78 + 0.75 * math.sin(t))], 0.04, wood, TIMBER, 4)
    for _ in range(9):
        q = at(rng.uniform(-1.4, 1.4), rng.uniform(-0.5, 0.5), 0)
        c.blob(q[0], q[1], z + 1.4 + rng.uniform(0, 0.4), rng.uniform(0.28, 0.42), c.tint((0.38, 0.30, 0.18), 0.25), PLASTER, 0.8, 0.15, 3, 6, base=-1)


def stall(c, x, y, z, a, rng, cloth):
    """An awning over a bench of work: ingots, vessels and blades."""
    at = lambda u, v, h: (*polar(v, a + math.pi / 2, *polar(u, a, x, y)), z + h)
    for u in (-3, 3):
        for v, h in ((-1.8, 2.6), (1.8, 3.6)):
            c.tube([at(u, v, 0), at(u, v, h)], 0.10, (0.26, 0.17, 0.09), TIMBER, 5)
    v = np.linspace(-2.3, 2.1, 6)
    for k in range(8):
        u0, u1 = -3.4 + 0.85 * k, -3.4 + 0.85 * (k + 1)
        g = np.array([[at(u, w, 3.15 + 0.23 * w - 0.10 * math.sin((w + 2.3) / 4.4 * math.pi)) for u in (u0, u1)] for w in v])
        both(c, g, cloth if k % 2 else (0.50, 0.47, 0.41), PLASTER)
    c.box(*at(0, -0.6, 0)[:2], a, 5.4, 1.2, z, z + 0.95, (0.28, 0.19, 0.10), TIMBER)
    for u in np.linspace(-2.3, 2.3, 8):
        q = at(u, -0.6 + rng.uniform(-0.25, 0.25), 0)[:2]
        sort = rng.integers(0, 3)
        if sort == 0:
            c.lathe(*q, [(0.10, z + 0.95), (0.22, z + 1.15), (0.09, z + 1.38), (0.15, z + 1.5), (0, z + 1.48)], COPPER, METAL, 8)
        elif sort == 1:
            c.box(*q, a + rng.uniform(-0.5, 0.5), 0.5, 0.2, z + 0.95, z + 1.1, (0.62, 0.44, 0.14), METAL)
        else:
            c.box(*q, a + rng.uniform(-0.8, 0.8), 1.1, 0.08, z + 0.95, z + 1.0, (0.44, 0.46, 0.50), METAL)


# The chamber of iron


def chamber(c):
    """A vault plated with iron, with the three Silmarils in the middle and the hoard along the walls."""
    X, Y = CHAMBER
    rng = np.random.default_rng(5)
    z, l, w, h = 0.0, 46.0, 30.0, 17.0
    plate = (0.155, 0.158, 0.17)
    corner = [(X - l / 2, Y - w / 2), (X + l / 2, Y - w / 2), (X + l / 2, Y + w / 2), (X - l / 2, Y + w / 2)]
    # The wall towards the eye is left out with the roof.
    for p, q in list(zip(corner, corner[1:] + corner[:1]))[1:]:
        n = round(math.dist(p, q) / 5)
        s = np.array(p) + (np.array(q) - p) * np.linspace(0, 1, n + 1)[:, None]
        a = math.atan2(q[1] - p[1], q[0] - p[0]) + math.pi / 2
        for u, v in zip(s, s[1:]):
            for k in range(3):
                c.quads([(*v, z + h * k / 3), (*u, z + h * k / 3), (*u, z + h * (k + 1) / 3), (*v, z + h * (k + 1) / 3)], c.tint(plate, 0.12), METAL)
        for u in s[1:-1]:
            c.box(*polar(0.12, a, *u), a, 0.24, 0.6, z, z + h, IRON, METAL)
            for k in range(12):
                c.blob(*polar(0.28, a, *u), z + 0.8 + k * 1.4, 0.13, COPPER, METAL, 1, 0, 2, 6, base=-1)
        for k in (1, 2):
            m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
            c.box(*polar(0.14, a, *m), a, 0.28, math.dist(p, q), z + h * k / 3 - 0.3, z + h * k / 3 + 0.3, IRON, METAL)
    n, m = 12, 8
    for i in range(n):
        for j in range(m):
            u, v = X - l / 2 + l * i / n, Y - w / 2 + w * j / m
            c.quads([(u, v, z), (u + l / n, v, z), (u + l / n, v + w / m, z), (u, v + w / m, z)], c.tint((0.20, 0.195, 0.20), 0.14), METAL if (i + j) % 2 else PAVING)
    # Ribs that carried the vault.
    for u in np.linspace(-l / 2 + 7.6, l / 2 - 7.6, 5):
        c.tube(spline([(X + u, Y + w / 2 - 0.5, z), (X + u, Y + w / 2 - 0.6, z + 11), (X + u, Y + w / 2 - 2.6, z + 16), (X + u, Y + w / 2 - 6.4, z + 19.4)], 1.6), 0.55, IRON, METAL, 6, 0.34)
    # The shrine of the jewels.
    c.lathe(X, Y + 3, [(6.2, z), (6.2, z + 0.5), (4.9, z + 0.5), (4.9, z + 1), (3.6, z + 1), (3.6, z + 1.5), (0, z + 1.5)], (0.26, 0.25, 0.26), ASHLAR, 8, flat=True)
    x, y, z1 = X, Y + 3, z + 1.5
    c.lathe(x, y, [(1.7, z1), (1.0, z1 + 0.7), (0.75, z1 + 2.4), (2.1, z1 + 3.4), (2.3, z1 + 3.8), (0, z1 + 3.8)], IRON, METAL, 8, flat=True)
    casket = (0.36, 0.35, 0.36)
    c.box(x, y, 0, 3.4, 1.7, z1 + 3.8, z1 + 4.7, casket, METAL)
    c.box(x, y + 0.85, 0, 3.4, 0.16, z1 + 4.7, z1 + 6.4, casket, METAL)
    star(c, x, y + 0.9, z1 + 5.6, SOUTH, 0.7)
    for k in (-1, 0, 1):
        c.blob(x + 0.98 * k, y - 0.05, z1 + 5.02, 0.36, (0.60, 0.70, 0.95), GLOW, 1, 0, 6, 14, base=-1)
        spots = np.array([[x + 0.98 * k, y - 0.2, z1 + 5.05]] * 3) + rng.normal(0, 0.15, (3, 3))
        c.sprays(spots, np.tile((0, -1, 0.4), (3, 1)), (0.8, 1.3, 2.0), (0.80, 0.86, 1.0), SMOKE, rng.uniform(0, TAU, 3), 0.16)
    # Seven coffers for the sons, open chests of gems, arms along the walls.
    for k in range(7):
        a = math.pi * (0.06 + 0.88 * k / 6)
        chest(c, *polar(11.2, a, X, Y + 1), z, a + math.pi, rng)
    for _ in range(620):
        side = rng.choice((-1, 1))
        q = (X + side * (l / 2 - 1.2 - 5.5 * rng.random() ** 1.6), Y + rng.uniform(-w / 2 + 2, w / 2 - 1.5))
        heap = 1.7 * max(0, 1 - (l / 2 - abs(q[0] - X)) / 5.6)
        tone = ((0.55, 0.05, 0.05), (0.06, 0.16, 0.55), (0.05, 0.42, 0.18), (0.70, 0.46, 0.10), (0.68, 0.70, 0.76), (0.38, 0.10, 0.45))[int(rng.integers(0, 6))]
        c.lathe(*q, [(0, z + heap * 0.96), (0.17, z + heap + 0.10), (0.10, z + heap + 0.22), (0, z + heap + 0.23)], tone, METAL, 6, flat=True)
    for side in (-1, 1):
        g = [(X + side * (l / 2 - 5.8 * t), Y + v, z + 1.65 * (1 - t) ** 1.2 * (1 - (abs(v) / (w / 2)) ** 4)) for v in np.linspace(-w / 2, w / 2, 14) for t in np.linspace(0, 1, 5)]
        g = np.array(g).reshape(14, 5, 3)
        c.surface(g if side < 0 else g[:, ::-1], (0.50, 0.33, 0.09), METAL)
    # Coins, cups and crowns lie in heaps; suits of mail stand between the ribs; cloths hang from the cornice.
    for side in (-1, 1):
        for _ in range(520):
            q = (X + side * (l / 2 - 0.4 - 7.2 * rng.random() ** 1.7), Y + rng.uniform(-w / 2 + 1, w / 2 - 1))
            deep = max(0, 1 - (l / 2 - abs(q[0] - X)) / 5.8)
            heap = 1.65 * deep**1.2 * (1 - (abs(q[1] - Y) / (w / 2)) ** 4)
            c.lathe(*q, [(0.17, z + heap + 0.02), (0.17, z + heap + 0.09), (0, z + heap + 0.09)], c.tint((0.66, 0.46, 0.14), 0.2), METAL, 7)
        for v in np.linspace(-w / 2 + 3, w / 2 - 4, 7):
            q = (X + side * (l / 2 - rng.uniform(2.0, 4.6)), Y + v)
            h = z + 1.65 * max(0, 1 - (l / 2 - abs(q[0] - X)) / 5.8) ** 1.2
            if rng.random() < 0.5:
                c.lathe(*q, [(0.30, h), (0.08, h + 0.12), (0.07, h + 0.5), (0.42, h + 0.75), (0.46, h + 1.15), (0.40, h + 1.15), (0.3, h + 0.8)], (0.66, 0.46, 0.14), METAL, 12)
            else:
                c.lathe(*q, [(0.52, h + 0.1), (0.55, h + 0.42), (0.50, h + 0.42), (0.48, h + 0.12)], (0.66, 0.48, 0.16), METAL, 16)
                for k in range(8):
                    t = k * TAU / 8
                    c.lathe(*polar(0.53, t, *q), [(0.09, h + 0.38), (0, h + 0.86)], (0.66, 0.48, 0.16), METAL, 4)
                    c.blob(*polar(0.56, t, *q), h + 0.28, 0.07, ((0.55, 0.05, 0.05), (0.06, 0.16, 0.55), (0.05, 0.42, 0.18))[k % 3], METAL, 1, 0, 3, 6, base=-1)
        for u in (3.8, 11.4, 18.6):
            armour(c, X + side * u, Y + w / 2 - 2.4, z)
    for u in (-19.2, -11.5, 11.5, 19.2):
        banner_on(c, X + u, Y + w / 2 - 0.2, z + 16, SOUTH, 4.2, 8.4)
    for s in (-1, 1):
        for v in (-7, 2, 10):
            q = (X + s * (l / 2 - 0.2), Y + v)
            a = math.pi if s > 0 else 0.0
            banner_on(c, *q, z + 16, a, 4.4, 9)
    for k, u in enumerate(np.linspace(-15.5, 15.5, 8)):
        q = (X + u, Y + w / 2 - 0.5)
        if k % 2:
            shield(c, *q, z + 7.4, SOUTH, 1.7, (CRIMSON, (0.12, 0.16, 0.34), (0.30, 0.31, 0.33))[k % 3])
        else:
            for lean in (-0.5, 0.5):
                blade(c, *q, z + 5.2, SOUTH, lean, 4.6, (0.42, 0.43, 0.46))
    for s in (-1, 1):
        for u in (-9, 9):
            q = (X + u, Y + 3 + s * 7.5)
            c.lathe(*q, [(0.8, z), (0.3, z + 0.5), (0.2, z + 5), (0.7, z + 5.6), (0, z + 5.6)], IRON, METAL, 8)
            c.blob(*q, z + 6.3, 0.55, (0.30, 0.50, 0.88), GLOW, 1, 0, 4, 9, base=-1)


def armour(c, x, y, z):
    """A suit of mail on a stand, with a tall helm and a sword before it."""
    steel, gold = (0.42, 0.44, 0.48), (0.62, 0.42, 0.13)
    c.lathe(x, y, [(0.8, z), (0.8, z + 0.25), (0.6, z + 0.25), (0.6, z + 0.45), (0, z + 0.45)], (0.24, 0.23, 0.24), ASHLAR, 10)
    c.tube([(x, y, z + 0.4), (x, y, z + 1.6)], 0.08, IRON, METAL, 6)
    c.lathe(x, y, [(0.62, z + 1.0), (0.46, z + 1.5), (0.36, z + 1.95), (0.46, z + 2.5), (0.50, z + 2.75), (0.16, z + 3.0)], steel, METAL, 14, squash=0.7)
    c.lathe(x, y, [(0.39, z + 1.86), (0.40, z + 2.0)], gold, METAL, 14, squash=0.72)
    for s in (-1, 1):
        c.blob(x + s * 0.52, y, z + 2.72, 0.24, gold, METAL, 0.9, 0, 4, 8, base=-0.4)
        c.tube([(x + s * 0.55, y, z + 2.6), (x + s * 0.66, y - 0.08, z + 2.0), (x + s * 0.34, y - 0.42, z + 1.75)], 0.13, steel, METAL, 7, 0.09)
    c.lathe(x, y, [(0.20, z + 3.0), (0.25, z + 3.25), (0.22, z + 3.5), (0.10, z + 3.8), (0, z + 4.2)], steel, METAL, 12)
    c.lathe(x, y, [(0.26, z + 3.18), (0.26, z + 3.28)], gold, METAL, 12)
    c.surface(np.array([[(x, y + 0.24 + 0.2 * t, z + 3.3 + 0.9 * math.sin(t * 2.6)) for t in np.linspace(0, 1, 6)], [(x, y + 0.1 + 0.1 * t, z + 3.3 + 0.45 * math.sin(t * 2.6)) for t in np.linspace(0, 1, 6)]]), CRIMSON, PLASTER)
    star(c, x, y - 0.02, z + 2.35, SOUTH, 0.28)
    c.box(x, y - 0.48, 0, 0.10, 0.03, z + 0.45, z + 1.9, (0.50, 0.52, 0.57), METAL)
    c.box(x, y - 0.48, 0, 0.52, 0.08, z + 1.9, z + 1.98, gold, METAL)
    c.tube([(x, y - 0.48, z + 1.98), (x, y - 0.48, z + 2.3)], 0.045, (0.16, 0.05, 0.03), PLASTER, 6)
    c.blob(x, y - 0.48, z + 2.36, 0.07, gold, METAL, 1, 0, 3, 6, base=-1)


SOUTH = -math.pi / 2
