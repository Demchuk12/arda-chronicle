"""The Black Gate, Morannon, across the mouth of the Haunted Pass.

The Two Towers, book IV, chapter 3, and The Return of the King, book V, chapter 10. Two arms of the
mountains leave a deep defile between high cliffs. Two sheer hills, black-boned and bare, are thrust
forward from its mouth, and on them stand the Teeth of Mordor, towers strong and tall that the Men of
Gondor built: stony-faced, with dark window-holes staring north and east and west. A rampart of stone
runs from cliff to cliff with a single gate of iron under a frowning arch. The rock beneath the hills is
bored into a hundred caves and maggot-holes. Three roads meet before the gate. North of it lie gasping
pools, and mounds of crushed rock and blasted earth stand in rows; on two great hills of slag the Captains
of the West drew up their host. The books give no measures: all sizes here are a guess.
"""

import math

import numpy as np

from kit import *
from places.angband import smoke
from places.barad_dur import BASALT_, FIRE, IRON, spike
from folk import FAIR, fellowship, wizard
from lamps import eagle, rider
from war import far_orc, fell_beast, host_of, orc, ranks, troll, warrior

RAMPART = (0.105, 0.098, 0.094)
TOOTH = (0.150, 0.142, 0.134)
HOLE = (0.008, 0.008, 0.009)
NORTH, SOUTH = math.pi / 2, -math.pi / 2
# The rampart stands as high as a cliff, and the gate, half as great again, in the middle of it.
WALL = 44.0
GRAND = 1.55
TEETH = [(-262.0, 92.0), (262.0, 92.0)]
CROWN = 128.0
HOSTS = [(-168.0, 540.0), (146.0, 556.0)]
ROADS = [
    [(0, 8), (0, 120), (-6, 330), (30, 640), (-40, 1100), (20, 1700)],
    [(0, 200), (120, 262), (310, 360), (540, 560), (860, 860), (1260, 1200), (1700, 1540)],
    [(0, 170), (-130, 240), (-330, 360), (-560, 580), (-900, 900), (-1280, 1210), (-1700, 1500)],
    [(0, -8), (0, -140), (-20, -420), (60, -900), (40, -1700)],
]


def build():
    c = City(3019)
    noise, rng = c.noise, c.rng
    roads = [spline(r, 10) for r in ROADS]
    mounds = []
    for row in range(17):
        for k in range(34):
            x, y = -1500 + 92 * k + 30 * (row % 2) + rng.normal(0, 12), 380 + 74 * row + rng.normal(0, 10)
            r = rng.uniform(17, 40)
            if min(gap(x, y, q)[0] for q in roads) > r + 12 and all(math.dist((x, y), h) > 150 for h in HOSTS) and rng.random() < 0.84 and abs(x) < 480 + 0.9 * y:
                mounds.append((x, y, r, r * rng.uniform(0.62, 0.9)))
    spot = np.array(mounds)

    def width(y):
        return np.interp(y, (-1500, -700, -260, -40, 30, 260, 700, 1300), (1300, 900, 440, 338, 338, 470, 950, 1500))

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        shape = np.broadcast(x, y).shape
        side = np.abs(x) - width(y) - 26 * noise(x, y, 90) * smooth(30, 120, np.abs(y))
        wild = noise.broken(x, y, 300, 6)
        # Cliffs stand over the pass, and the mountains climb behind them.
        z = 190 * smooth(-6, 58, side) * (0.75 + 0.5 * noise.broken(x, y, 85, 5)) + np.maximum(0, side - 30) * (0.35 + 0.95 * wild) * smooth(-10, 120, side)
        z = z + 2.6 * noise.soft(x, y, 130) * smooth(20, 90, np.abs(y))
        for tx, ty in TEETH:
            a = np.arctan2(y - ty, x - tx)
            # Sheer and black-boned: ribs of naked rock run down from under the tower.
            bone = np.abs(np.sin(6.5 * a + 1.4 * noise(x, y, 60))) - 0.6
            d = np.hypot((x - tx) / 1.06, y - ty) + 9 * noise(x, y, 44) + 4 * noise(x, y, 17)
            d = d - 13 * bone * smooth(48, 80, d)
            z = np.maximum(z, CROWN * (0.62 * smooth(88, 56, d) + 0.38 * smooth(122, 74, d)) + 14 * smooth(176, 100, d))
        for hx, hy in HOSTS:
            d = np.hypot((x - hx) / 1.25, y - hy) + 9 * noise(x, y, 44)
            z = np.maximum(z, 40 * smooth(120, 38, d))
        # Heaps of slag in endless rows.
        heap = np.zeros(shape)
        near = y > 300
        if near.any():
            u, v = np.broadcast_to(x, shape)[near], np.broadcast_to(y, shape)[near]
            best = np.zeros(len(u))
            for a in range(0, len(spot), 40):
                part = spot[a:a + 40]
                d = np.hypot(u[:, None] - part[:, 0], v[:, None] - part[:, 1]) / part[:, 2]
                best = np.maximum(best, (part[:, 3] * np.maximum(0, 1 - d) ** 0.9).max(1))
            heap[near] = best
        z = z + heap * (0.86 + 0.3 * noise(x, y, 9))
        # Hollows between them hold pools that gasp and choke with ash.
        hollow = smooth(0.16, 0.42, noise(x, y, 105) + 0.35 * noise(x, y, 40)) * smooth(150, 260, y) * smooth(4, 0, heap) * smooth(0, -40, side)
        z = z - 7.5 * hollow * smooth(18, 40, np.min([gap(x, y, q)[0] for q in roads], 0))
        return z

    def extra(x, y, z, slope):
        yield smooth(0.0, 0.6, noise(x, y, 70)) * 0.55, (0.115, 0.108, 0.100), GRASS
        for tx, ty in TEETH:
            yield smooth(150, 120, np.hypot(x - tx, y - ty)) * smooth(10, 26, z), (0.040, 0.038, 0.039), ROCK
        north = smooth(200, 330, y) * smooth(0.75, 0.3, slope * 0.4)
        # Poison stains the ground white, ochre and a sickly green.
        yield north * smooth(0.12, 0.4, noise(x + 300, y, 60)) * 0.8, (0.245, 0.235, 0.215), GRASS
        yield north * smooth(0.20, 0.45, noise(x, y + 500, 48)) * 0.7, (0.170, 0.108, 0.050), GRASS
        yield north * smooth(0.28, 0.5, noise(x - 700, y, 52)) * 0.6, (0.105, 0.118, 0.048), GRASS
        yield smooth(-0.6, -2.2, z) * 0.85, (0.050, 0.046, 0.036), PAVING
        yield smooth(30, 8, np.min([gap(x, y, q)[0] for q in roads], 0)) * 0.5, (0.145, 0.132, 0.118), PAVING

    far = np.concatenate([np.arange(-1640, -930, 46), np.arange(-920, -458, 17)])
    xs = np.concatenate([far, np.arange(-455, 456, 9.0), -far[::-1]])
    ys = np.concatenate([np.arange(-1640, -420, 52), np.arange(-410, 660, 9.5), np.arange(675, 1700, 24)])
    c.ground(xs, ys, height, c.land((0.120, 0.113, 0.104), (0.062, 0.060, 0.060), extra=extra))
    c.sea(np.arange(-1600, 1601, 80), np.arange(150, 1631, 80), -2.4, (0.050, 0.052, 0.034), step=10)
    for line in roads:
        c.road(line, 15, (0.185, 0.170, 0.152), lift=0.7)

    rampart(c)
    with c.grown(0, 0, 0, GRAND):
        gate(c)
    for k, (x, y) in enumerate(TEETH):
        with c.grown(x, y, CROWN, 1.22):
            tooth(c, x, y, k)
        curtain(c, x, y)
        burrows(c, x, y)
    host(c)
    udun(c, roads[3])
    captains(c)
    mordor(c, roads[3])
    for _ in range(420):
        x, y = rng.uniform(-900, 900), rng.uniform(-300, 1300)
        if min(gap(x, y, q)[0] for q in roads) > 16 and c.at(x, y) < 60 and abs(y) > 36:
            c.boulder(x, y, 1.2 + 6 * rng.random() ** 3, color=(0.080, 0.074, 0.070))
    for x, y in ((-620, 960), (380, 900), (-700, 1180), (90, 1250), (700, 640)):
        # Fumes hang over the pits.
        smoke(c, x, y, c.at(x, y), 16, 0.16)
    c.reach = 45
    return c


def rampart(c):
    """The wall from cliff to cliff, manned on both sides."""
    for side in (-1, 1):
        line = np.array([(side * 48, 0), (side * 170, 0), (side * 280, -8), (side * 430, -14)], float)
        line = dense(line, 9)
        path = line[::-1] if side > 0 else line[::-1]
        path = path if (path[-1] - path[0])[0] < 0 else path[::-1]
        # The outer face looks north, to the right of a path that runs west.
        c.wall(path, -14, WALL, 21, RAMPART, batter=0.16, merlons=6, tall=4, both=True)
        c.wall(path[::-1], -14, WALL - 0.4, 20, RAMPART, batter=0.10, merlons=0, course=False)
        for n, x in enumerate(np.arange(84, 338, 28)):
            y = float(np.interp(x, np.abs(line[:, 0]), line[:, 1]))
            for face, turn in ((12, NORTH), (-12, SOUTH)):
                # Buttresses lean on the wall, and spikes of iron stand out from its brow.
                c.prism(c.corners(side * x, y + face * 1.1, turn, 10, 8.4), -14, WALL - 4, BASALT_, BASALT, taper=0.72)
            for d in (-7, 0, 7):
                tip = np.array([side * x + d, y + 28, WALL + 9])
                base = np.array([side * x + d, y + 11.5, WALL - 2])
                c.tube([base, tip], 0.8, IRON, METAL, 4, r1=0.05)
            for level in (10, 24):
                c.window(side * (x + 14), y + 14.6 - 0.16 * level, level, NORTH, 1.8, 6.5, color=HOLE, frame=0, out=0.6)
            if n % 2:
                # Watch-fires in cages of iron.
                c.lathe(side * (x + 14), y, [(0.5, WALL), (0.4, WALL + 5), (1.8, WALL + 6.4), (1.8, WALL + 7), (0, WALL + 7)], IRON, METAL, 7)
                c.flame(side * (x + 14), y, WALL + 6.8, 5)
        # Stairs climb to the walk from within.
        for foot in (118, 236):
            c.stairs(side * foot, -16, math.pi if side > 0 else 0, 8, 0, WALL, 62, RAMPART, 40)


def gate(c):
    """One gate of iron with two vast doors under a frowning arch."""
    for side in (-1, 1):
        x = side * 33
        c.prism(c.corners(x, 0, 0, 34, 46), -14, 56, RAMPART, ASHLAR, taper=0.86)
        c.prism(c.corners(x, 0, 0, 34, 44), 56, 60, BASALT_, BASALT, taper=1.05)
        for u in (-12.4, -4.2, 4.2, 12.4):
            for v in (-19, 19):
                spike(c, x + u, v, 60, 2.6, 17 + 5 * (abs(u) < 5), sides=4)
        for level in range(4):
            for u in (-8, 0, 8):
                for v, turn in ((23 - 0.8 * level, NORTH), (-23 + 0.8 * level, SOUTH)):
                    lit = c.rng.random() < 0.45
                    c.window(x + u, v, 11 + 11 * level, turn, 1.6, 5.4, color=FIRE if lit else HOLE, frame=0, out=0.5, glow=lit)
        for v in (-24, 24):
            c.prism(c.corners(x + side * 11, v, 0, 5, 5), -14, 44, BASALT_, BASALT, taper=0.6)
            c.prism(c.corners(x - side * 11, v, 0, 5, 5), -14, 44, BASALT_, BASALT, taper=0.6)
    # The arch frowns: a deep vault under a brow of black stone.
    for y, turn in ((9, NORTH), (-9, SOUTH)):
        c.arch(0, y, turn, 27, 33, 10, 38, 48, 0, BASALT_, BASALT)
        front = y + math.copysign(5.4, y)
        c.box(0, front, 0, 34, 5, 40, 45, IRON, BASALT)
        c.prism(c.corners(0, front, 0, 38, 6), 45, 52, BASALT_, BASALT, taper=0.9)
        for u in np.linspace(-15, 15, 7):
            spike(c, u, front, 51, 1.7, 11 + 5 * (abs(u) < 6), sides=4)
        leaf = y - math.copysign(3.4, y)
        for side in (-1, 1):
            c.box(side * 6.9, leaf - math.copysign(0.7, y), 0, 13.6, 0.9, -1, 33.5, (0.075, 0.071, 0.070), BASALT)
            for u in (2.6, 6.9, 11.2):
                c.box(side * u, leaf, 0, 0.8, 0.6, 0, 33, (0.105, 0.098, 0.095), METAL)
        for level in range(6):
            # Bands of iron cross the doors, studded with bolts.
            c.box(0, leaf, 0, 27, 0.9, 3 + 5.2 * level, 4.4 + 5.2 * level, (0.13, 0.12, 0.115), METAL)
        c.box(0, leaf, 0, 0.9, 1.2, 0, 31, (0.02, 0.02, 0.02), METAL)
        for u in (-8, 8):
            c.lathe(u, leaf + math.copysign(0.4, y), [(0.6, 12), (2.0, 12.4), (2.0, 13.2), (0.6, 13.6)], IRON, METAL, 9)
    c.box(0, 0, 0, 33, 30, 44, 47, BASALT_, BASALT)


def tooth(c, x, y, k):
    """One of the Teeth: a tower of Gondor, grown grim under other masters."""
    rng = c.rng
    z = CROWN - 3
    sides, r, h = 8, 25.0, 108.0
    turn = math.pi / 8
    c.lathe(x, y, [(r * 1.42, z - 26), (r * 1.3, z + 5), (r * 1.12, z + 9), (r * 1.02, z + 34), (r * 1.08, z + 36), (r * 1.08, z + 38.5), (r * 0.98, z + 40),
                   (r * 0.92, z + 72), (r * 0.98, z + 74), (r * 0.98, z + 76.5), (r * 0.9, z + 78), (r * 0.86, z + h - 9), (r * 1.10, z + h - 3), (r * 1.10, z + h), (0, z + h)], TOOTH, ASHLAR, sides, flat=True, turn=turn)
    face = lambda s: np.interp(s, (9, 34, 40, 72, 78, h - 9), (1.12, 1.02, 0.98, 0.92, 0.9, 0.86)) * r
    for n in range(sides):
        a = turn + n * TAU / sides
        # A rib on every corner ends in a turret under the crown.
        for low, high, wide in ((-26, 36, 7.4), (36, 74, 6.0), (74, h - 6, 5.0)):
            q = polar(face(max(9, (low + high) / 2)) * 1.0, a, x, y)
            c.prism(c.corners(*q, a, wide, wide * 0.8), z + low, z + high, np.asarray(TOOTH) * 0.86, ASHLAR, taper=0.84)
        q = polar(r * 1.08, a, x, y)
        c.lathe(*q, [(1.2, z + h - 20), (4.4, z + h - 10), (4.4, z + h + 7), (5.0, z + h + 8), (5.0, z + h + 10), (0, z + h + 10)], TOOTH, ASHLAR, 8, flat=True)
        spike(c, *q, z + h + 9, 3.2, 21, sides=5)
        m = a + math.pi / sides
        inner = math.cos(math.pi / sides)
        for level, s in enumerate((14, 24, 45, 55, 64, 82, 91)):
            # Every window is full of sleepless eyes.
            for u in (-5.4, 0, 5.4) if level < 5 else (-4, 4):
                lit = rng.random() < 0.34
                c.window(*polar(u, m + math.pi / 2, *polar(face(s) * inner, m, x, y)), z + s, m, 1.9, 5.6, color=FIRE if lit else HOLE, frame=0.17 if not lit else 0, out=0.35, glow=lit)
        for t in (-0.3, 0, 0.3):
            q = polar(t * r * 0.8, m + math.pi / 2, *polar(r * 1.08 * inner, m, x, y))
            c.box(*q, m, 2.2, 3.6, z + h, z + h + 4.6, TOOTH, ASHLAR)
    # The upper keep.
    c.lathe(x, y, [(r * 0.62, z + h), (r * 0.56, z + h + 26), (r * 0.72, z + h + 30), (r * 0.72, z + h + 34), (0, z + h + 34)], TOOTH, ASHLAR, sides, flat=True, turn=turn)
    for n in range(sides):
        a = turn + n * TAU / sides
        spike(c, *polar(r * 0.68, a, x, y), z + h + 33, 2.4, 24, sides=4)
        m = a + math.pi / sides
        c.window(*polar(r * 0.575, m, x, y), z + h + 8, m, 3.0, 9, color=FIRE, frame=0, out=0.5, glow=True)
    spike(c, x, y, z + h + 33, 6.5, 44, sides=6)


def curtain(c, x, y):
    """A ring of wall with small towers holds the crown of the hill, and a covered stair goes down to the rampart."""
    spots = [polar(50, a, x, y) for a in np.linspace(0, TAU, 49)]
    level = CROWN + 1.0
    c.wall(np.array(spots), level - 26, level + 9, 4, RAMPART, batter=0.1, merlons=4, tall=2.4, closed=True)
    for k in range(9):
        a = k * TAU / 9 + 0.2
        q = polar(50, a, x, y)
        c.prism(c.corners(*q, a, 9, 9), level - 34, level + 19, TOOTH, ASHLAR, taper=0.86)
        for u, v in ((-3.2, -3.2), (3.2, -3.2), (-3.2, 3.2), (3.2, 3.2)):
            spike(c, *polar(v, a + math.pi / 2, *polar(u, a, *q)), level + 18.6, 1.5, 9, sides=4)
        c.window(*polar(4.2, a, *q), level + 7, a, 1.5, 5, color=FIRE if k % 3 == 0 else HOLE, frame=0, out=0.4, glow=k % 3 == 0)
    top, foot = np.array((x, y - 48.0)), np.array((x * 0.97, -8.0))
    for t in np.linspace(0, 1, 16):
        q = top + (foot - top) * t
        c.box(*q, NORTH, 6.4, 11, c.at(*q) - 12, level + 7 + (WALL + 6 - level - 7) * t, RAMPART, ASHLAR)


def burrows(c, x, y):
    """Caves and maggot-holes at the foot of a hill, with galleries of timber before some."""
    rng = c.rng
    for ring, count in ((124, 30), (114, 30), (104, 28), (94, 24), (84, 20), (74, 16)):
        for k in range(count):
            a = k * TAU / count + rng.uniform(-0.12, 0.12) + ring
            q = np.array(polar(ring, a, x, y))
            z = c.at(*q)
            if q[1] < 16 or abs(q[0]) > 345 or z > CROWN - 10:
                continue
            w, h = rng.uniform(2.4, 4.6), rng.uniform(3.4, 6)
            c.blob(*polar(ring - 4.5, a, x, y), z + 1.5, w * 1.7, (0.070, 0.067, 0.066), ROCK, 1.0, 0.18, 4, 9, base=-0.4)
            c.window(*polar(ring - 4.5 + w * 1.55, a, x, y), z - 0.6, a, w, h, color=HOLE if rng.random() < 0.5 else (0.30, 0.055, 0.012), frame=0, out=0.6, glow=True)
            if rng.random() < 0.35:
                for u in (-w * 0.7, w * 0.7):
                    c.box(*polar(u, a + math.pi / 2, *polar(ring + w, a, x, y)), a, 0.5, 0.5, z - 4, z + h + 1, OAK, TIMBER)
                c.box(*polar(ring + w, a, x, y), a, 0.7, w * 2, z + h + 0.6, z + h + 1.2, OAK, TIMBER)


def host(c):
    """The standards of the West on the two hills."""
    x, y = HOSTS[0]
    c.banner(x, y, c.at(x, y), 26, (0.03, 0.032, 0.045), 0.6, 15)
    for (hx, hy), tones in zip(HOSTS, (((0.05, 0.07, 0.16), (0.42, 0.42, 0.44)), ((0.05, 0.16, 0.07), (0.05, 0.07, 0.16), (0.40, 0.38, 0.32)))):
        for k, tone in enumerate(tones):
            for turn in (0.4, 2.2, 3.9):
                q = polar(26 + 9 * k, turn + k, hx, hy)
                c.banner(*q, c.at(*q), 13, tone, 0.6, 7)
        # A ring of stakes and shields.
        for a in np.linspace(0, TAU, 72, endpoint=False):
            q = polar(1, a)
            q = (hx + 74 * q[0], hy + 58 * q[1])
            z = c.at(*q)
            c.box(*q, a, 0.25, 1.1, z, z + 1.7, c.tint((0.20, 0.19, 0.18), 0.3), TIMBER)


def captains(c):
    """The last host of the West in rings about its two hills, and the parley before the Gate."""
    rng = np.random.default_rng(391)
    sable, blue, green, grey = (0.035, 0.037, 0.045), (0.09, 0.15, 0.30), (0.09, 0.19, 0.08), (0.17, 0.18, 0.16)
    gold = (0.48, 0.39, 0.20)
    spots = []
    for n, (hx, hy) in enumerate(HOSTS):
        for ring, share in ((1.0, 1.7), (0.965, 1.7), (0.93, 1.7), (0.72, 1.9), (0.69, 1.9)):
            count = int(TAU * 66 * ring / share)
            for k in range(count):
                a = (k + rng.uniform(-0.2, 0.2)) * TAU / count
                x, y = hx + 70 * ring * math.cos(a), hy + 54 * ring * math.sin(a)
                # Each people holds its own part of the ring.
                kin = int(a / TAU * 5 + n) % 5
                spots.append((x, y, math.atan2(math.sin(a) / 54, math.cos(a) / 70), (sable, green, sable, blue, grey)[kin], gold if kin == 1 else (0.42, 0.44, 0.47), "bow" if ring in (0.93, 0.69) and k % 3 == 0 else "spear"))
    host_of(c, spots, lambda k, x, y, a, coat, helm, arm: warrior(c, x, y, c.at(x, y), a, rng, coat, helm=helm, bears=arm))
    x, y = HOSTS[0]
    top = lambda u, v: (x + u, y + v)
    fellowship(c, [(*top(2.4, -3.2), SOUTH), None, (*top(-1.2, -3.4), SOUTH), (*top(-3.2, -2.6), SOUTH)], rng)
    q = top(4.6, -2.4)
    wizard(c, *q, c.at(*q), SOUTH, (0.66, 0.66, 0.65), hat=False)
    for u, v, coat, helm in ((7.2, -1.6, green, gold), (9.2, -0.4, blue, (0.62, 0.64, 0.68)), (-5.6, -1.6, grey, (0.5, 0.5, 0.5)), (-7.0, -0.9, grey, (0.5, 0.5, 0.5))):
        q = top(u, v)
        warrior(c, *q, c.at(*q), SOUTH, rng, coat, 1.95, helm=helm, bears="sword")
    # The Captains ride up to the Gate, and the Mouth of Sauron comes out to them.
    coats = ((0.30, 0.29, 0.27), (0.10, 0.06, 0.04), (0.17, 0.09, 0.05))
    at = lambda u, v: (u, 74 + v)
    for k, (u, v, robe, hair, coat) in enumerate(((-1.4, 9, (0.12, 0.15, 0.10), (0.06, 0.045, 0.035), coats[1]), (1.8, 9.4, (0.68, 0.68, 0.67), (0.62, 0.62, 0.61), (0.64, 0.64, 0.62)), (5.0, 11, green, FAIR, coats[0]), (-4.6, 11, blue, (0.06, 0.045, 0.035), coats[0]), (-7.4, 13, grey, (0.05, 0.04, 0.035), coats[2]), (-9.6, 14, grey, (0.05, 0.04, 0.035), coats[2]), (8.0, 13, (0.14, 0.26, 0.10), (0.30, 0.20, 0.08), coats[0]))):
        q = at(u, v)
        rider(c, *q, c.at(*q) + 0.75, SOUTH + rng.normal(0, 0.1), 1.65, rng, coat, robe, hair)
    q = at(-3.4, 15.5)
    c.banner(*q, c.at(*q), 7.5, (0.03, 0.032, 0.045), 0.5, 4.2)
    black = (0.020, 0.018, 0.020)
    q = at(0, -1)
    rider(c, *q, c.at(*q) + 0.75, NORTH, 1.95, rng, (0.030, 0.028, 0.030), black, black, 2.25)
    c.lathe(*q, [(0.17, c.at(*q) + 3.72), (0.19, c.at(*q) + 3.95), (0.30, c.at(*q) + 4.25), (0, c.at(*q) + 4.35)], (0.10, 0.10, 0.11), METAL, 7)
    for u in range(-5, 6):
        for v in (-5.0, -6.8):
            q = at(u * 1.5, v)
            orc(c, *q, c.at(*q) + 0.7, NORTH, rng, "pike", badge=(0.48, 0.07, 0.04))
    q = at(6, -8)
    c.banner(*q, c.at(*q), 9, black, 0.5, 4.6)
    c.blob(*polar(2.0, 0.5, *q), c.at(*q) + 7.7, 0.42, (0.55, 0.07, 0.03), PLASTER, 0.7, 0, 3, 7, base=-1)
    # Eagles come out of the North.
    for u, v, h, s, bank in ((-110, 800, 210, 17, 0.12), (10, 860, 235, 15, -0.10), (95, 905, 215, 15, 0.05), (-230, 930, 250, 13, 0.15), (200, 1000, 255, 13, -0.12)):
        eagle(c, u, v, h, SOUTH + rng.normal(0, 0.08), s, bank, rng.uniform(0.08, 0.3), (0.21, 0.14, 0.075))


def mordor(c, road):
    """Hosts that wait behind the Gate, sentinels on the rampart, and the Nazgul over the Teeth."""
    rng = np.random.default_rng(393)
    for side in (-1, 1):
        for x in np.arange(56, 330, 3.6):
            if rng.random() < 0.8:
                y = float(np.interp(x, (170, 280, 430), (0, -8, -14)))
                orc(c, side * (x + rng.uniform(-0.8, 0.8)), y + 6.2, WALL, NORTH, rng, "pike", badge=(0.48, 0.07, 0.04))
    spots = []
    for k, y in enumerate((-52, -84, -116, -148, -180, -214, -250, -288)):
        for u in ((-58, -30, 0, 30, 58) if k < 3 else (-28, 0, 28) if k < 6 else (0,)):
            m = float(np.interp(-y, -road[::1, 1], road[:, 0])) if k > 2 else 0
            if c.at(u + m, y) < 8:
                spots += ranks(rng, u + m, y, NORTH, 15, 13, 1.75, 0.94, 0.18)
                if rng.random() < 0.5:
                    q = (u + m + 6, y + 1)
                    c.banner(*q, c.at(*q), 9, (0.020, 0.018, 0.020), 0.5, 4.4)
    host_of(c, spots, lambda k, x, y, a: far_orc(c, x, y, c.at(x, y) + 0.5, a, rng))
    for u, v in ((-20, -44), (-7, -41), (7, -41), (20, -44), (-44, -46), (44, -46)):
        troll(c, u, v, c.at(u, v) + 0.4, NORTH, rng.uniform(4.0, 4.8), rng, (0.10, 0.105, 0.10))
    for x, y, h, a, bank in ((-262, 210, 285, 0.4, 0.25), (-60, 170, 250, 1.9, -0.2), (150, 260, 270, 2.6, 0.3), (330, 150, 300, 3.4, -0.25), (40, -60, 330, 1.4, 0.1)):
        fell_beast(c, x, y, h, a, 13, rng, bank)


def udun(c, road):
    """Behind the gate: barracks, forges and the camps of Udun."""
    rng = c.rng
    for row in range(9):
        for k in range(-9, 10):
            x, y = k * 44 + rng.normal(0, 4), -120 - 48 * row + rng.normal(0, 4)
            if gap(x, y, road)[0] < 24 or c.at(x, y) > 14 or rng.random() < 0.15:
                continue
            z = c.at(x, y)
            if rng.random() < 0.62:
                c.house(x, y, rng.choice([0, NORTH]) + rng.normal(0, 0.06), rng.uniform(22, 32), rng.uniform(9, 13), z, rng.uniform(4, 6), 5.5, (0.060, 0.050, 0.047), (0.090, 0.078, 0.070), TIMBER, TILES, windows=False, chimney=0)
            else:
                for _ in range(5):
                    q = x + rng.uniform(-15, 15), y + rng.uniform(-15, 15)
                    r = rng.uniform(3, 5)
                    c.lathe(*q, [(r, z), (r * 0.15, z + r * 1.25), (0, z + r * 1.3)], c.tint(rng.choice([(0.12, 0.030, 0.022), (0.055, 0.050, 0.048), (0.115, 0.090, 0.066)]), 0.2), TIMBER, 8, flat=True)
            if rng.random() < 0.4:
                c.blob(x + 18, y + 14, z + 0.5, 1.8, (0.85, 0.28, 0.05), GLOW, 1.2, 0.25, 3, 6, base=-0.2)
    for x, y in ((-440, -330), (430, -420), (-330, -660)):
        z = c.at(x, y)
        c.lathe(x, y, [(17, z - 4), (13, z + 22), (9, z + 52), (11, z + 54), (8.6, z + 54)], IRON, BASALT, 9, flat=True)
        c.lathe(x, y, [(8.8, z + 53), (0, z + 53)], FIRE, GLOW, 9)
        smoke(c, x, y, z + 56, 22, 0.30)
