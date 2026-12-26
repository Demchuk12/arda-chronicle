"""Barad-dur: the Dark Tower above the plain of Gorgoroth.

The Return of the King, book VI, chapter 3, and The Fellowship of the Ring, book II,
chapter 10. Wall upon wall, battlement upon battlement, black, immeasurably strong, mountain
of iron, gate of steel, tower of adamant; towers and cruel pinnacles, dungeons with windows
staring east, and an immense iron bridge over a chasm. The size is a guess from the horror
it struck at thirty miles. The Eye is seen from a window in the topmost tower.
The books give no plan. Here the storeys climb a spur and drift eastward, away from the bridge,
with lesser towers thrust up from every terrace, so that the whole reads as a mountain range.
The Mountain of Fire has a model of its own.
"""

import math

import numpy as np

from kit import *

IRON = (0.050, 0.050, 0.056)
BASALT_ = (0.068, 0.066, 0.072)
FIRE = (0.62, 0.085, 0.010)
LEVELS = (  # middle, half-width along x and y, floor, height of the wall, sides
    ((66, 6), (396, 292), 40, 58, 23), ((104, 22), (318, 226), 92, 66, 19), ((142, 34), (238, 168), 150, 80, 16),
    ((170, 42), (166, 124), 222, 92, 13), ((186, 46), (112, 96), 304, 104, 11),
)
KEEP = np.array((190.0, 48.0))
# The storeys are drawn small and enlarged about their middle: the summit stands some 1200 m above the plain.
MIDDLE, GRAND = np.array((66.0, 6.0)), 1.6
# Lesser towers: place, radius, foot, height above the plain.
PEAKS = (
    ((-196, -104), 34, 60, 372), ((-150, 118), 30, 60, 318), ((26, -196), 38, 60, 452), ((-22, 46), 32, 120, 506), ((250, -168), 34, 60, 404),
    ((388, -60), 32, 40, 336), ((342, 126), 34, 60, 470), ((118, 190), 30, 60, 398), ((88, -92), 26, 190, 566), ((296, -26), 25, 190, 598),
)


def outline(n):
    """The corners of a storey, uneven like a rock face."""
    middle, half, _, _, sides = LEVELS[n]
    corners = []
    for k in range(sides):
        a = k * TAU / sides + 0.17 * n
        r = 1 + 0.05 * math.sin(k * 2.3 + n) + 0.04 * math.sin(k * 5.1 + 2 * n)
        corners.append((middle[0] + half[0] * r * math.cos(a), middle[1] + half[1] * r * math.sin(a)))
    return np.array(corners)


def build():
    c = City(2951)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot((x - 66) / 1.3, y) / GRAND
        wild = noise.broken(x, y, 190, 5)
        spur = smooth(560, 300, r + 50 * noise(x, y, 220)) * (36 + 110 * (wild - 0.3))
        chasm, _ = gap(x, y, CHASM)
        plain = 5 * noise.soft(x, y, 210) + 12 * np.maximum(0, wild - 0.62)
        # The tower stands on the last spur of the Ash Mountains, running north.
        north = np.maximum(0, y - 690 - 110 * noise(x, y, 260)) * smooth(-1250, -500, x)
        ridge = north * (0.30 + 0.62 * noise.broken(x, y, 420, 5))
        z = np.maximum(plain + spur, ridge + spur)
        z = np.where(r < 300, np.maximum(z, 48), z)
        return z - 165 * smooth(82, 50, chasm + 14 * noise(x, y, 52) + 5 * noise(x, y, 19))

    def extra(x, y, z, slope):
        yield smooth(0.1, 0.7, noise(x, y, 60)) * 0.6, (0.075, 0.065, 0.06), GRASS
        yield smooth(0.72, 0.86, noise.broken(x, y, 120, 3)) * smooth(840, 980, np.hypot(x - 66, y)) * smooth(0.6, 0.3, slope), (0.028, 0.024, 0.024), ROCK

    grid = np.concatenate([np.arange(-3400, -1160, 90), np.arange(-1160, 1161, 17), np.arange(1230, 3500, 90)])
    c.ground(grid, grid, height, c.land((0.095, 0.080, 0.070), (0.080, 0.070, 0.068), extra=extra))
    line = spline(CHASM, 14)
    c.river(line, 118, -93, FIRE, GLOW)
    with c.grown(*MIDDLE, 0, GRAND):
        for n, level in enumerate(LEVELS):
            terrace(c, n, *level[2:])
        for k, peak in enumerate(PEAKS):
            summit(c, k, *peak)
        spans(c)
        keep(c)
        bridge(c)
    # The road to the Mountain of Fire.
    c.road(spline([(-790, -4), (-960, -24), (-1300, 40), (-1800, 20), (-3300, 90)], 22), 24, (0.07, 0.06, 0.055), lift=1.2)
    for _ in range(190):
        x, y = rng.uniform(-1900, 1400), rng.uniform(-1700, 760)
        if math.hypot(x - 66, y) > 980 and gap(x, y, CHASM)[0] > 140 and abs(y) > 60:
            c.boulder(x, y, rng.uniform(6, 22), color=(0.06, 0.052, 0.05))
    c.reach = 60
    return c


CHASM = [(-300, 900), (-392, 520), (-420, 260), (-408, 40), (-420, -200), (-330, -400), (-120, -478), (140, -470), (360, -430), (640, -520), (1100, -470), (2600, -700)]
CHASM = [tuple(MIDDLE + (np.array(p) - MIDDLE) * GRAND) for p in CHASM]


def spike(c, x, y, z, r, h, color=IRON, sides=5):
    c.lathe(x, y, [(r, z), (r * 0.72, z + h * 0.35), (r * 0.3, z + h * 0.72), (0, z + h)], color, BASALT, sides, flat=True, turn=c.rng.uniform(0, 1))


def bastion(c, x, y, a, z, r, h, slits=5, lit=0.5):
    """A many-sided tower with a machicolated head and a ring of iron spikes."""
    c.lathe(x, y, [(r * 1.25, z), (r, z + h * 0.16), (r * 0.92, z + h * 0.82), (r * 1.22, z + h * 0.88), (r * 1.22, z + h * 0.95), (r * 0.98, z + h * 0.95), (r * 0.98, z + h * 0.92), (0, z + h * 0.92)], IRON, BASALT, 8, flat=True, turn=a + math.pi / 8)
    for k in range(8):
        b = a + k * TAU / 8 + math.pi / 8
        spike(c, *polar(r * 1.12, b, x, y), z + h * 0.94, r * 0.17, h * 0.13 + r * 0.5)
        if k % 2:
            p = polar(r * 1.02, b, x, y)
            c.prism(c.corners(*p, b, r * 0.36, r * 0.26), z, z + h * 0.8, BASALT_, BASALT, taper=0.5)
    for level in range(slits):
        for k in (-1, 0, 1):
            if c.rng.random() < 0.7:
                b = a + k * TAU / 8
                glow = c.rng.random() < lit
                c.window(*polar(r * 0.93 * math.cos(math.pi / 8) + r * 0.05, b, x, y), z + h * (0.28 + 0.5 * level / slits), b, r * 0.09 + 0.45, r * 0.27 + 1.4, color=FIRE if glow else (0.01, 0.01, 0.011), frame=0.0, out=0.5, glow=glow)


def terrace(c, n, z, h, sides):
    rng = c.rng
    middle = np.array(LEVELS[n][0], float)
    corner = outline(n)
    ring = np.vstack([corner, corner[:1]])
    top = z + h
    # The mass of the storey: a battered wall of black stone with ribs.
    low, high = middle + (ring - middle) * 1.045, ring
    c.surface(np.stack([np.column_stack([low, np.full(len(ring), z - 45)]), np.column_stack([high, np.full(len(ring), top)])]), BASALT_, BASALT, True, flat=True)
    c.face([(*p, top - 1) for p in corner], (0.11, 0.098, 0.092), PAVING)
    line = np.vstack([np.linspace(p, q, 9)[:-1] for p, q in zip(ring, ring[1:])] + [ring[:1]])
    c.wall(line, top - 6, top + 5, 7, IRON, BASALT, batter=0, merlons=6.5, tall=5, closed=True)
    above = outline(n + 1) if n < 4 else np.array([polar(72, k * TAU / 9, *KEEP) for k in range(9)])
    for k in range(sides):
        p, q = np.asarray(corner[k]), np.asarray(corner[(k + 1) % sides])
        a = math.atan2(*(p - middle)[::-1])
        gate = n == 0 and math.dist(p, (-334, 0)) < 48
        if not gate:
            bastion(c, *p, a, z - 25, 17 - 1.6 * n, h + 62 + 5 * (k % 3), 4)
        m = (p + q) / 2
        b = math.atan2(q[1] - p[1], q[0] - p[0]) - math.pi / 2
        run = math.hypot(*(q - p))
        # Ribs, iron spikes and rows of slits on every face.
        for t in np.linspace(0.2, 0.8, 4):
            e = p + (q - p) * t
            c.prism(c.corners(*(middle + (e - middle) * 1.02), b, 7, 3.4), z - 40, top - 8, IRON, BASALT, taper=0.55)
        for level in range(5):
            for t in np.linspace(0.12, 0.88, 9):
                if rng.random() < 0.62:
                    e = middle + (p + (q - p) * t - middle) * (1 + 0.045 * (1 - (0.31 + 0.13 * level)) * h / (h + 45))
                    lit = rng.random() < 0.5
                    c.window(*e, z + h * (0.15 + 0.14 * level), b, 1.4, 4.4, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, out=0.55, glow=lit)
        for t in np.linspace(0.12, 0.88, 5):
            e = p + (q - p) * t
            base = np.array([*(middle + (e - middle) * 1.012), top - 3])
            out = np.array([math.cos(b), math.sin(b), 0.5])
            side = np.array([-math.sin(b), math.cos(b), 0]) * 1.1
            tip = base + out * 13
            up = np.array([0, 0, 1.3])
            for f in ((base - side - up, base + side - up, tip, tip), (base + side + up, base - side + up, tip, tip), (base + side - up, base + side + up, tip, tip), (base - side + up, base - side - up, tip, tip)):
                c.quads(f, IRON, METAL)
    # Forges, barracks and armouries crowd the terrace.
    span = np.ptp(ring, axis=0)
    for _ in range(int(span[0] * span[1] / 460)):
        x, y = ring.min(0) + span * rng.random(2)
        if not inside(x, y, ring) or inside(x, y, above) or gap(x, y, ring)[0] < 17 or gap(x, y, np.vstack([above, above[:1]]))[0] < 13:
            continue
        if any(math.dist((x, y), peak[0]) < peak[1] + 18 for peak in PEAKS) or (n == 0 and x < -200 and abs(y) < 30):
            continue
        a = math.atan2(*(np.array((x, y)) - middle)[::-1])
        l, w, tall = rng.uniform(10, 19), rng.uniform(6, 10), rng.uniform(6, 17)
        c.house(x, y, a + math.pi / 2, l, w, top - 1, tall, w * 0.7, (0.075, 0.066, 0.066), BASALT_, BASALT, TILES, windows=False, door=False, chimney=0, sunk=1, eaves=0.6)
        for side in (-1, 1):
            face = a + (0 if side > 0 else math.pi)
            for u in np.linspace(-l * 0.32, l * 0.32, 3):
                lit = rng.random() < 0.6
                if rng.random() < 0.5:
                    c.window(*polar(w / 2, face, *polar(u, a + math.pi / 2, x, y)), top + 2, face, 1.0, 2.8, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, glow=lit)
        if rng.random() < 0.3:
            c.lathe(*polar(l * 0.36, a + math.pi / 2, x, y), [(2.4, top), (1.5, top + tall + 17), (2.0, top + tall + 18), (1.3, top + tall + 18)], IRON, BASALT, 8)
            c.lathe(*polar(l * 0.36, a + math.pi / 2, x, y), [(1.35, top + tall + 17.6), (0, top + tall + 17.6)], FIRE, GLOW, 8)


def summit(c, k, place, r, foot, top):
    """A lesser tower: a cluster of shafts of different heights round one stem."""
    x, y = place
    turn = 0.7 * k
    h = top - foot
    c.lathe(x, y, [(r * 1.3, foot), (r * 1.04, foot + h * 0.4), (r * 0.78, foot + h * 0.72), (r * 0.98, foot + h * 0.76), (r * 0.98, foot + h * 0.79), (r * 0.52, foot + h * 0.80),
                   (r * 0.42, foot + h * 0.93), (r * 0.6, foot + h * 0.95), (r * 0.6, foot + h * 0.97), (0, foot + h * 0.97)], BASALT_, BASALT, 9, flat=True, turn=turn)
    for j in range(5):
        a = turn + j * TAU / 5
        tall = h * (0.55 + 0.09 * ((j * 2 + k) % 4))
        bastion(c, *polar(r * 0.98, a, x, y), a, foot, r * 0.34, tall, 6)
        spike(c, *polar(r * 0.9, a + 0.6, x, y), foot + h * 0.77, r * 0.13, h * 0.13 + 8)
        spike(c, *polar(r * 0.52, a, x, y), foot + h * 0.96, r * 0.10, h * 0.08 + 8)
    spike(c, x, y, foot + h * 0.96, r * 0.3, h * 0.16 + 14, sides=7)
    for j in range(9):
        m = turn + (j + 0.5) * TAU / 9
        for t in (0.08, 0.16, 0.24, 0.32, 0.46, 0.51, 0.56, 0.61, 0.83, 0.87):
            lit = c.rng.random() < 0.5
            q = np.interp(t, [0, 0.4, 0.72, 0.8, 0.93], [1.3, 1.04, 0.78, 0.52, 0.42]) * r * math.cos(math.pi / 9)
            if c.rng.random() < 0.7:
                c.window(*polar(q, m, x, y), foot + h * t, m, 1.4, 4.6, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, out=0.9, glow=lit)


def spans(c):
    """High bridges join the lesser towers with the heart of the fortress."""
    for (a, za), (b, zb) in (
        (((-196, -104), 250), ((26, -196), 262)), (((-196, -104), 236), ((-22, 46), 270)), (((-150, 118), 224), ((-22, 46), 262)),
        (((-22, 46), 384), ((88, -92), 396)), (((26, -196), 330), ((88, -92), 352)), (((88, -92), 452), ((190, 48), 476)),
        (((296, -26), 470), ((190, 48), 490)), (((250, -168), 300), ((296, -26), 340)), (((342, 126), 356), ((190, 48), 400)), (((118, 190), 300), ((190, 48), 350)),
    ):
        a, b = np.array(a, float), np.array(b, float)
        n = 2 if math.dist(a, b) > 150 else 1
        c.bridge((*a, za), (*b, zb), 9, 4, IRON, n, 5, 2.2, foot=min(za, zb) - 34, pier=6, kind=BASALT)


def keep(c):
    """The inmost towers climb to the topmost chamber with its one window."""
    z = 390
    x, y = KEEP
    c.lathe(x, y, [(78, z - 30), (70, z + 70), (60, z + 130), (66, z + 136), (66, z + 142), (56, z + 142)], BASALT_, BASALT, 9, flat=True)
    c.face([(*polar(57, k * TAU / 9, x, y), z + 141) for k in range(9)], (0.11, 0.098, 0.092), PAVING)
    for k in range(9):
        a = k * TAU / 9
        bastion(c, *polar(66, a, x, y), a, z - 40, 10, 236 + 22 * (k % 3), 7)
    # Blades of stone sweep up and part round the summit.
    top = 640
    for k in range(6):
        a = k * TAU / 6 + 0.26
        rows = []
        for t in np.linspace(0, 1, 15):
            r = 44 - 21 * t + 15 * t**5 - 4 * math.sin(math.pi * t)
            w = 11 * (1 - t) ** 0.6 + 0.3
            d = 14 * (1 - t) ** 0.7 + 0.3
            h = z + 110 + (top + 74 + 26 * (k % 2) - z - 110) * t
            o = polar(r, a, x, y)
            rows.append([(*polar(u, a, *polar(v, a + math.pi / 2, *o)), h) for u, v in ((d, 0), (0, w), (-d * 0.6, 0), (0, -w), (d, 0))])
        c.surface(np.array(rows), IRON, BASALT, True, flat=True)
    c.lathe(x, y, [(36, z + 120), (29, z + 170), (24, top - 34), (30, top - 26), (30, top - 20), (21, top - 20), (19, top + 22), (25, top + 28), (25, top + 33), (0, top + 33)], BASALT_, BASALT, 10, flat=True)
    for k in range(10):
        a = k * TAU / 10
        spike(c, *polar(28, a, x, y), top - 21, 2.6, 26)
        spike(c, *polar(23, a, x, y), top + 32, 2.2, 22 + 12 * (k % 2))
        for level in (150, 178, 206):
            if c.rng.random() < 0.7:
                m, lit = a + math.pi / 10, c.rng.random() < 0.6
                c.window(*polar(27.6 - 0.035 * (level - 150), m, x, y), z + level, m, 1.6, 7, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, out=1.3, glow=lit)
    # The Window of the Eye looks west to the Mountain.
    m = math.pi
    c.window(*polar(19.2, m, x, y), top - 9, m, 7, 25, color=FIRE, frame=0.0, out=0.9, glow=True)
    spike(c, x, y, top + 32, 9, 86, sides=8)


def bridge(c):
    """The iron bridge over the chasm of fire, and the gate of steel."""
    z = 34.0
    a, b = (-486.0, 0.0), (-336.0, 0.0)
    c.bridge((*a, z), (*b, z), 22, 7, IRON, 3, 7, 3, foot=-70, pier=12, kind=BASALT)
    c.box(-500, 0, 0, 32, 30, -40, z, BASALT_, BASALT, top_kind=PAVING)
    c.stairs(-536, 0, 0, 24, c.at(-540, 0), z, 22, (0.06, 0.055, 0.054), 14)
    for x in np.linspace(-486, -346, 8):
        for side in (-1, 1):
            u = z + 3 + 7 * math.sin(math.pi * (x + 486) / 150)
            spike(c, x, side * 11.2, u, 1.5, 17, sides=4)
    for side in (-1, 1):
        bastion(c, -506, side * 24, math.pi, -30, 14, 122, 4)
        bastion(c, -342, side * 38, math.pi, -10, 25, 196, 7, 0.7)
    c.arch(-338, 0, math.pi, 24, 46, 26, 56, 84, 30, BASALT_, BASALT, door=(0.10, 0.095, 0.095))
    c.window(-352, 0, 31, math.pi, 23, 44, color=(0.085, 0.08, 0.08), frame=0.0)
    for k in range(5):
        c.box(-352.8, 0, 0, 0.8, 22 - k, 36 + k * 7, 37.6 + k * 7, (0.16, 0.15, 0.15), METAL)
    for y in np.linspace(-24, 24, 7):
        spike(c, -346, y, 113, 3.2, 30 + 14 * (abs(y) < 9))
