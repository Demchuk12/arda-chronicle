"""Barad-dur: the Dark Tower above the plain of Gorgoroth.

The Return of the King, book VI, chapter 3, and The Fellowship of the Ring, book II,
chapter 10. Wall upon wall, battlement upon battlement, black, immeasurably strong, mountain
of iron, gate of steel, tower of adamant; towers and cruel pinnacles, dungeons with windows
staring east, and an immense iron bridge over a chasm. The size is a guess from the horror
it struck at thirty miles. The Eye is seen from a window in the topmost tower.
"""

import math

import numpy as np

from kit import *

IRON = (0.050, 0.050, 0.056)
BASALT_ = (0.068, 0.066, 0.072)
FIRE = (0.62, 0.085, 0.010)
LEVELS = (  # radius, floor, height of the wall, sides
    (330, 40, 62, 22), (268, 92, 70, 19), (210, 150, 82, 16), (158, 222, 92, 13), (112, 304, 104, 11),
)


def build():
    c = City(2951)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        wild = noise.broken(x, y, 150, 5)
        spur = smooth(560, 300, r + 60 * noise(x, y, 160)) * (22 + 60 * (wild - 0.3))
        chasm, _ = gap(x, y, CHASM)
        plain = 5 * noise.soft(x, y, 210) + 12 * np.maximum(0, wild - 0.62)
        # The tower stands on the last spur of the Ash Mountains, running north.
        north = np.maximum(0, y - 420 - 90 * noise(x, y, 220)) * smooth(-900, -300, x)
        ridge = north * (0.30 + 0.62 * noise.broken(x, y, 330, 5))
        z = np.maximum(plain + spur, ridge + spur)
        z = np.where(r < 300, np.maximum(z, 30), z)
        return z - 105 * smooth(52, 30, chasm + 9 * noise(x, y, 34))

    def extra(x, y, z, slope):
        yield smooth(0.1, 0.7, noise(x, y, 60)) * 0.6, (0.075, 0.065, 0.06), GRASS
        yield smooth(0.72, 0.86, noise.broken(x, y, 120, 3)) * smooth(520, 620, np.hypot(x, y)) * smooth(0.6, 0.3, slope), (0.028, 0.024, 0.024), ROCK

    grid = np.concatenate([np.arange(-2600, -760, 70), np.arange(-760, 761, 17), np.arange(820, 2600, 70)])
    c.ground(grid, grid, height, c.land((0.095, 0.080, 0.070), (0.080, 0.070, 0.068), extra=extra))
    line = spline(CHASM, 14)
    c.river(line, 74, -58, FIRE, GLOW)
    for _ in range(420):
        # Crusts of slag drift on the fire.
        k = rng.integers(0, len(line))
        x, y = line[k] + rng.normal(0, 17, 2)
        c.blob(x, y, -58.4, rng.uniform(4, 13), (0.035, 0.022, 0.018), ROCK, 0.14, 0.3, 2, 6, base=0)

    for n, level in enumerate(LEVELS):
        terrace(c, n, *level)
    keep(c)
    bridge(c)
    # The road to the Mountain of Fire.
    c.road(spline([(-470, 0), (-620, -14), (-900, 40), (-1300, 20), (-2500, 90)], 18), 17, (0.07, 0.06, 0.055), lift=1.2)
    for _ in range(90):
        x, y = rng.uniform(-1200, 900), rng.uniform(-1100, 500)
        if math.hypot(x, y) > 600 and gap(x, y, CHASM)[0] > 90 and abs(y) > 60:
            c.boulder(x, y, rng.uniform(6, 22), color=(0.06, 0.052, 0.05))
    c.reach = 60
    return c


CHASM = [(-300, 900), (-392, 520), (-420, 260), (-408, 40), (-420, -200), (-330, -400), (-120, -478), (140, -470), (360, -430), (640, -520), (1100, -470), (2600, -700)]


def spike(c, x, y, z, r, h, color=IRON, sides=5):
    c.lathe(x, y, [(r, z), (r * 0.72, z + h * 0.35), (r * 0.3, z + h * 0.72), (0, z + h)], color, BASALT, sides, flat=True, turn=c.rng.uniform(0, 1))


def bastion(c, x, y, a, z, r, h, slits=4, lit=0.5):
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
                c.window(*polar(r * 0.93 * math.cos(math.pi / 8) + r * 0.05, b, x, y), z + h * (0.28 + 0.5 * level / slits), b, r * 0.10 + 0.5, r * 0.3 + 1.6, color=FIRE if glow else (0.01, 0.01, 0.011), frame=0.0, out=0.5, glow=glow)


def terrace(c, n, r, z, h, sides):
    rng = c.rng
    corner = [polar(r * (1 + 0.035 * math.sin(k * 2.3 + n)), k * TAU / sides + 0.17 * n) for k in range(sides)]
    ring = np.array(corner + corner[:1])
    top = z + h
    # The mass of the storey: a battered wall of black stone with ribs.
    low, high = ring * 1.045, ring
    c.surface(np.stack([np.column_stack([low, np.full(len(ring), z - 45)]), np.column_stack([high, np.full(len(ring), top)])]), BASALT_, BASALT, True, flat=True)
    c.face([(*p, top - 1) for p in corner], (0.11, 0.098, 0.092), PAVING)
    line = np.vstack([np.linspace(p, q, 9)[:-1] for p, q in zip(ring, ring[1:])] + [ring[:1]])
    c.wall(line, top - 6, top + 5, 7, IRON, BASALT, batter=0, merlons=6.5, tall=5, closed=True)
    inner = LEVELS[n + 1][0] if n < 4 else 70
    for k in range(sides):
        p, q = np.asarray(corner[k]), np.asarray(corner[(k + 1) % sides])
        a = math.atan2(p[1], p[0])
        gate = n == 0 and away(a, math.pi) < 0.2
        if not gate:
            bastion(c, *p, a, z - 25, 17 - 1.6 * n, h + 62 + 5 * (k % 3), 4)
        m = (p + q) / 2
        b = math.atan2(m[1], m[0])
        run = math.hypot(*(q - p))
        # Ribs, iron spikes and rows of slits on every face.
        for t in np.linspace(0.2, 0.8, 4):
            e = p + (q - p) * t
            c.prism(c.corners(*(e * 1.02), b, 7, 3.4), z - 40, top - 8, IRON, BASALT, taper=0.55)
        for level in range(3):
            for t in np.linspace(0.14, 0.86, 7):
                if rng.random() < 0.75:
                    e = (p + (q - p) * t) * (1 + 0.045 * (1 - (0.35 + 0.2 * level)) * h / (h + 45))
                    lit = rng.random() < 0.42
                    c.window(*e, z + h * (0.2 + 0.22 * level), b, 1.6, 5.2, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, out=0.55, glow=lit)
        for t in np.linspace(0.12, 0.88, 5):
            e = p + (q - p) * t
            base = np.array([*(e * 1.012), top - 3])
            out = np.array([math.cos(b), math.sin(b), 0.5])
            side = np.array([-math.sin(b), math.cos(b), 0]) * 1.1
            tip = base + out * 13
            up = np.array([0, 0, 1.3])
            for f in ((base - side - up, base + side - up, tip, tip), (base + side + up, base - side + up, tip, tip), (base + side - up, base + side + up, tip, tip), (base - side + up, base - side - up, tip, tip)):
                c.quads(f, IRON, METAL)
        # A flying rib leans from the terrace against the wall above.
        if n < 4:
            u = polar(inner * 1.0, b)
            v = polar((r + inner) / 2 + 8, b)
            t = np.array([-math.sin(b), math.cos(b)]) * 3.2
            for s_ in (-1, 1):
                f = [(*(np.array(v) + t * s_), top - 1), (*(np.array(v) * 0.9 + t * s_), top - 1), (*(np.array(u) + t * s_), top + 52), (*(np.array(u) * 1.04 + t * s_), top + 66)]
                c.quads(f if s_ > 0 else f[::-1], IRON, BASALT)
            c.quads([(*(np.array(v) - t), top - 1), (*(np.array(v) + t), top - 1), (*(np.array(u) * 1.04 + t), top + 66), (*(np.array(u) * 1.04 - t), top + 66)], IRON, BASALT)
    # Forges, barracks and armouries crowd the terrace.
    for _ in range(int((r - inner) * r / 210)):
        q, a = rng.uniform(inner + 16, r - 22), rng.uniform(0, TAU)
        if n == 0 and away(a, math.pi) < 0.12:
            continue
        x, y = polar(q, a)
        l, w, tall = rng.uniform(13, 26), rng.uniform(9, 14), rng.uniform(8, 20)
        c.house(x, y, a + math.pi / 2, l, w, top - 1, tall, w * 0.7, (0.075, 0.066, 0.066), BASALT_, BASALT, TILES, windows=False, door=False, chimney=0, sunk=1, eaves=0.6)
        for side in (-1, 1):
            face = a + (0 if side > 0 else math.pi)
            for u in np.linspace(-l * 0.32, l * 0.32, 3):
                lit = rng.random() < 0.6
                if rng.random() < 0.5:
                    c.window(*polar(w / 2, face, *polar(u, a + math.pi / 2, x, y)), top + 2, face, 1.5, 4, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, glow=lit)
        if rng.random() < 0.35:
            c.lathe(*polar(l * 0.36, a + math.pi / 2, x, y), [(2.4, top), (1.5, top + tall + 17), (2.0, top + tall + 18), (1.3, top + tall + 18)], IRON, BASALT, 8)
            c.lathe(*polar(l * 0.36, a + math.pi / 2, x, y), [(1.35, top + tall + 17.6), (0, top + tall + 17.6)], FIRE, GLOW, 8)


def keep(c):
    """The inmost towers climb to the topmost chamber with its one window."""
    z = 390
    c.lathe(0, 0, [(78, z - 30), (70, z + 70), (60, z + 130), (66, z + 136), (66, z + 142), (56, z + 142)], BASALT_, BASALT, 9, flat=True)
    c.face([(*polar(57, k * TAU / 9), z + 141) for k in range(9)], (0.11, 0.098, 0.092), PAVING)
    for k in range(9):
        a = k * TAU / 9
        bastion(c, *polar(66, a), a, z - 40, 10, 236 + 22 * (k % 3), 7)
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
            o = polar(r, a)
            rows.append([(*polar(u, a, *polar(v, a + math.pi / 2, *o)), h) for u, v in ((d, 0), (0, w), (-d * 0.6, 0), (0, -w), (d, 0))])
        c.surface(np.array(rows), IRON, BASALT, True, flat=True)
    c.lathe(0, 0, [(36, z + 120), (29, z + 170), (24, top - 34), (30, top - 26), (30, top - 20), (21, top - 20), (19, top + 22), (25, top + 28), (25, top + 33), (0, top + 33)], BASALT_, BASALT, 10, flat=True)
    for k in range(10):
        a = k * TAU / 10
        spike(c, *polar(28, a), top - 21, 2.6, 26)
        spike(c, *polar(23, a), top + 32, 2.2, 22 + 12 * (k % 2))
        for level in (150, 178, 206):
            if c.rng.random() < 0.7:
                m, lit = a + math.pi / 10, c.rng.random() < 0.6
                c.window(*polar(27.6 - 0.035 * (level - 150), m), z + level, m, 1.6, 7, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, out=1.3, glow=lit)
    # The Window of the Eye looks west to the Mountain.
    m = math.pi
    c.window(*polar(19.2, m), top - 9, m, 7, 25, color=FIRE, frame=0.0, out=0.9, glow=True)
    spike(c, 0, 0, top + 32, 9, 86, sides=8)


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
