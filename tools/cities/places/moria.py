"""Moria: the West-gate by night, the halls within, Durin's Bridge and Dimrill Dale beyond the Great Gates.

The Fellowship of the Ring, book II, chapters 4 and 5. Two holly trees stand by the smooth
cliff with the Doors of Durin before a dark lake. Within: a vast hall upheld by many mighty
pillars; the square chamber with the tomb under a shaft of light; the Second Hall, where a
double line of pillars is carved like boles of trees with branching boughs of stone; a fiery
fissure; and a slender bridge without kerb or rail that spans the chasm in one curving
spring of fifty feet. The Second Hall is loftier and far longer than the resting hall; its western reaches
fade into darkness. Dimensions of either hall and the depth of the unmeasured chasm are
interpretive, not distances established by the book. The roofless cutaways stand apart
from the gate. In the west the dammed
Sirannon fills the valley, and stairs climb beside its old falls. Chapter 6 leads out by worn steps to
the Mirrormere, a long oval pointing north, Durin's Stone by the road, the torrent of the Dimrill Stair,
the three white peaks and the separate spring of the Silverlode below the lake.
"""

import math

import numpy as np

from folk import fellowship, wizard
from kit import *
from lamps import beast
from places.utumno import demon, soldier

HALL = (1500.0, 0.0)
SECOND = (1500.0, -240.0)
DALE = (620.0, 1650.0)
BLACKISH = (0.093, 0.101, 0.113)
FLOOR = (0.115, 0.122, 0.134)
GREAT_HALL_SIZE = (260, 132, 48)
SECOND_WEST, SECOND_EAST = SECOND[0] - 320, SECOND[0] + 46
SECOND_HALF_WIDTH, SECOND_HEIGHT = 38, 66
BRIDGE_SPAN, BRIDGE_WIDTH, CHASM_DEPTH = 15.4, 1.35, -104
MITHRIL = (0.30, 0.44, 0.55)


def build():
    c = City(3018)
    gate(c)
    hall(c)
    mazarbul(c)
    second(c)
    journey(c)
    dale(c)
    c.reach = 18
    return c


def gate(c):
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        wall = x + 7 * noise(x, y, 40) * smooth(8, 30, np.abs(y))
        rock = (150 + 90 * noise.broken(x, y, 130, 4)) * smooth(9, 60, wall) + 26 * smooth(6, 13, wall) + 0.7 * np.maximum(0, x - 40)
        side = np.maximum(0, np.abs(y) - 130 + 30 * noise(x, y, 70)) * 0.8 * noise.broken(x, y, 110, 4)
        shore = -26 + 5 * noise(x, y, 26)
        z = np.maximum(rock, side) + 0.7 * noise.soft(x, y, 14)
        # The lake fills the valley up to a fallen ledge in the west, where the stream once ran.
        lake = smooth(shore + 3, shore - 6, x) * smooth(-452, -430, x + 10 * noise(x, y, 30)) * smooth(212, 176, np.abs(y - 26) + 26 * noise(x, y, 60))
        below = -14 * smooth(-462, -486, x + 9 * noise(x, y, 26)) * smooth(230, 190, np.abs(y))
        z = z + below + 1.6 * smooth(-470, -455, x) * smooth(-425, -445, x) * (1 + noise(x, y, 9))
        bed = smooth(9, 4, np.abs(y - 30 - 14 * np.sin(x / 60))) * smooth(-480, -492, x)
        return z * (1 - lake) - 5 * lake - 1.6 * bed

    far = np.arange(-700, -90, 22)
    ys = np.concatenate([far, np.arange(-90, 91, 3.0), -far[::-1]])
    xs = np.concatenate([np.arange(-760, -520, 20), np.arange(-520, -410, 5), np.arange(-400, -80, 20), np.arange(-80, 61, 2.6), np.arange(80, 420, 22)])
    c.ground(xs, ys, height, c.land((0.075, 0.085, 0.055), (0.15, 0.15, 0.155), snow=1000))
    c.sea(np.arange(-470, 1, 47), np.arange(-220, 261, 80), -0.7, (0.02, 0.028, 0.032))
    falls_of_sirannon(c)
    at_the_doors(c)
    # The smooth cliff face, and the doors drawn on it in ithildin.
    x = 6.0
    z = c.at(-2, 0)
    us, hs = np.linspace(-46, 46, 47), np.linspace(-3, 46, 26)
    U, H = np.meshgrid(us, hs)
    rough = smooth(8, 19, np.hypot(U, (H - 4) * 0.9))
    face = x + rough * (3.5 + 5.5 * noise(U * 1.0, H + 300, 13) + 2.6 * noise(U, H + 700, 5)) + 10 * smooth(34, 46, np.abs(U)) + 14 * smooth(32, 46, H)
    g = np.stack([face, U, z + H], 2)[:, ::-1]
    c.surface(g, (0.15, 0.15, 0.156), np.where(rough < 0.2, PLASTER, ROCK)[:, ::-1])
    line = lambda points, r=0.05: c.tube([(x - 0.12 + 0.012 * (h - 0), u, z + 0.2 + h) for u, h in points], r + 0.012, MITHRIL, GLOW, 4)
    for r, up in ((2.9, 4.4), (2.45, 4.4)):
        line([(-r, 0), (-r, 2), (-r, up)] + [(-r * math.cos(t), up + r * math.sin(t)) for t in np.linspace(0, math.pi, 17)][1:] + [(r, 2), (r, 0)], 0.055)
    line([(0, 0), (0, 3), (0, 6.6)], 0.03)
    # Trees with curling boughs, an anvil under a crown, seven stars and one star of eight rays.
    for side in (-1, 1):
        line([(side * 1.9, 0), (side * 1.86, 2), (side * 1.8, 4.2)], 0.06)
        for k in range(5):
            h, d = 1.6 + 0.62 * k, -1 if k % 2 else 1
            t = np.linspace(0, 4.4, 12)
            r = 0.44 * np.exp(-t * 0.3)
            line([(side * 1.85 + d * (0.42 - q * math.cos(v)), h + q * math.sin(v) + 0.1) for q, v in zip(r, t)], 0.028)
        for k in range(8):
            a = k * TAU / 16
            line([(0.75 * math.cos(a) * side, 4.1 + 0.75 * math.sin(a)), (-0.75 * math.cos(a) * side, 4.1 - 0.75 * math.sin(a))], 0.03) if side > 0 else None
    line([(-0.6, 1.3), (0.6, 1.3), (0.34, 1.6), (0.34, 2.1), (0.9, 2.4), (-0.7, 2.4), (-0.34, 2.1), (-0.34, 1.6), (-0.6, 1.3)], 0.035)
    line([(-0.62, 2.8), (-0.7, 3.3), (-0.3, 3.0), (0, 3.4), (0.3, 3.0), (0.7, 3.3), (0.62, 2.8), (-0.62, 2.8)], 0.035)
    for k in range(7):
        a = math.pi * (0.2 + 0.1 * k)
        u, h = 1.75 * math.cos(a), 5.0 + 1.55 * math.sin(a)
        line([(u - 0.13, h), (u + 0.13, h)], 0.03)
        line([(u, h - 0.13), (u, h + 0.13)], 0.03)
    c.box(x - 3.5, 0, 0, 7, 13, z - 2, z + 0.15, (0.16, 0.16, 0.165), PAVING)
    for side in (-1, 1):
        # Hollies as old as the doors, taller than any other of their kind.
        c.tree(x - 6, side * 11, 6.4, color=(0.035, 0.062, 0.030), detail=2, tall=1.15)
    for _ in range(70):
        u, v = rng.uniform(-90, 2), rng.uniform(-90, 90)
        if abs(v) > 9 and c.at(u, v) > -0.5:
            c.boulder(u, v, rng.uniform(0.6, 2.4), color=(0.15, 0.15, 0.155))
    for _ in range(260):
        u, v = rng.uniform(-600, 10), rng.uniform(-500, 500)
        if c.at(u, v) > 1 and abs(v) > 24:
            c.tree(u, v, rng.uniform(2, 3.6), color=(0.03, 0.045, 0.025), conifer=rng.random() < 0.5, detail=0)


def at_the_doors(c):
    """The Company waits before the Doors while Gandalf tries his words; Bill the pony stands by."""
    rng = np.random.default_rng(331)
    wizard(c, 0.2, 2.2, c.at(-2, 0) + 0.15, -0.35)
    fellowship(c, [(-4.6, -5.6, 0.5), (-9.5, 5.4, 2.8), (-6.2, -7.6, 0.3), (-3.4, 5.4, -0.3), (-7.4, -3.4, 0.2), (-11.2, -6.4, 0.9), (-6.6, 6.6, -0.6), (-8.0, 7.6, -0.4)], rng)
    x, y = -12.6, -8.2
    z = c.at(x, y)
    beast(c, x, y, z, 1.0, 1.15, "horse", rng, (0.20, 0.12, 0.06))
    for s in (-1, 1):
        c.blob(*polar(s * 0.24, 1.0 + math.pi / 2, x, y), z + 0.95, 0.24, (0.30, 0.24, 0.15), PLASTER, 1.1, 0.1, 3, 6, base=-1)


def journey(c):
    """The Company in the great hall, at Balin's tomb and on the far side of the Bridge, where Gandalf stands before the Balrog."""
    rng = np.random.default_rng(333)
    x, y = HALL[0] - 44, HALL[1]
    wizard(c, x + 4, y, 0.02, 0.0)
    c.blob(*polar(0.42, -0.9, x + 4, y), 2.1, 0.22, (0.75, 0.86, 0.98), GLOW, 1, 0, 3, 7, base=-1)
    fellowship(c, [(x - 9, y + 0.4, 0), (x - 6.6, y - 1.0, 0), (x - 0.6, y + 1.6, 0), (x + 3.0, y + 1.6, 0), (x - 2.0, y - 0.9, 0), (x - 2.4, y + 0.6, 0), (x - 4.6, y - 0.3, 0), (x - 4.8, y + 1.0, 0)], rng, 0.02)
    x, y = HALL[0] + 20, HALL[1] + 120
    # Gandalf reads from the book, and Gimli has cast his hood over his face by the tomb.
    wizard(c, x - 3.9, y - 0.3, 0.02, 0.0, light=True, hat=False)
    c.box(x - 3.45, y - 0.3, 0, 0.42, 0.62, 1.04, 1.10, (0.52, 0.46, 0.33), PLASTER)
    fellowship(c, [(x - 0.8, y - 3.4, 1.4), (x + 2.2, y - 3.3, 1.9), (x - 9, y - 5.4, 2.8), (x - 0.6, y + 2.5, -math.pi / 2), (x - 4.8, y + 1.3, -0.4), (x - 5.4, y + 2.6, -0.5), (x + 4.2, y - 0.6, math.pi), (x + 4.6, y + 1.0, math.pi)], rng, 0.02)
    x, y = SECOND
    east = x + 46
    wizard(c, east + 7.8, y, 1.5, math.pi)
    # Glamdring glitters white in his other hand.
    q = polar(0.4, math.pi + 0.9, east + 7.8, y)
    c.tube([(*q, 2.5), (*polar(0.75, math.pi, *q), 3.35)], 0.035, (0.80, 0.90, 1.0), GLOW, 4, 0.008)
    demon(c, east - 3.6, y, 0.0, 0.0, 6.6, rng)
    fellowship(c, [(east + 18.6, y - 1.2, math.pi), (east + 19.8, y + 1.4, math.pi), (east + 27, y + 2.4, 2.9, 2.3), (east + 26, y - 1.4, 3.2, 1.9), (east + 23.0, y + 0.4, math.pi, 0.5), (east + 29, y - 2.6, 3.3, 3.2), (east + 30.4, y + 0.6, 3.1, 3.7), (east + 31.6, y - 0.8, 3.1, 4.2)], rng, 0.02)
    for k in range(120):
        # Orcs crowd the hall beyond the fire, and give way before what comes.
        u, v = east - 38 - abs(rng.normal(0, 17)), y + rng.uniform(-18, 18)
        if u > x - 100 and (abs(v - y) > 4.4 or u < east - 60):
            with c.spare(k % 3 > 0):
                soldier(c, u, v, 0, rng.normal(0, 0.3), rng)
    for s in (-1, 1):
        # Two trolls have thrown slabs across the fissure.
        c.box(east - 31.5, y + s * 12.5, 0.05 * s, 9.6, 4.2, 0.02, 0.7, (0.20, 0.195, 0.20), BASALT)
        u, v = east - 38.4, y + s * 12.2
        hide = (0.11, 0.13, 0.11)
        c.lathe(u, v, [(0.75, 1.2), (1.05, 2.0), (1.2, 3.0), (0.6, 3.7), (0, 3.8)], hide, ROCK, 9)
        c.blob(*polar(0.5, 0, u, v), 3.75, 0.52, hide, ROCK, 1.0, 0.08, 5, 8, base=-1)
        for t in (-1, 1):
            c.tube([(u, v + 0.45 * t, 1.6), (u + 0.25, v + 0.55 * t, 0.8), (u, v + 0.55 * t, 0.0)], 0.42, hide, ROCK, 7, 0.34)
            c.tube([(u, v + 1.1 * t, 3.2), (u + 0.3, v + 1.5 * t, 2.2), (u + 1.0, v + 1.3 * t, 1.3)], 0.34, hide, ROCK, 7, 0.24)


def falls_of_sirannon(c):
    """The Stair Falls: a dry ledge with a thin trickle, steps beside it, stumps in the shallows and one long arm."""
    rng = c.rng
    x0, x1 = -494, -458
    low, high = c.at(x0, 52), c.at(x1, 52)
    c.stairs(x0, 52, 0, 9, low, high + 0.4, x1 - x0, (0.17, 0.17, 0.175), 26)
    for side in (-5.4, 5.4):
        c.box((x0 + x1) / 2, 52 + side, 0, x1 - x0, 1.4, low - 3, high + 1.0, (0.15, 0.15, 0.155), ASHLAR)
    c.road([(-760, 40), (-640, 60), (-560, 48), (x0, 52)], 7, (0.15, 0.15, 0.15), lift=0.25)
    c.fall([(-452, 30, -0.4), (-468, 30, -1.6), (-476, 30, -6), (-486, 30, low + 1.4), (-500, 28, low - 0.4)], 5)
    for _ in range(46):
        # Drowned stumps of the hollies that once lined the road.
        x, y = rng.uniform(-420, -34), rng.uniform(-130, 180)
        h = rng.uniform(0.6, 4.5)
        r = rng.uniform(0.4, 0.8)
        c.lathe(x, y, [(r * 1.3, -4), (r, h * 0.6), (r * 0.7, h), (0, h - 0.2)], (0.085, 0.075, 0.062), TIMBER, 6)
        if h > 2.6:
            a = rng.uniform(0, TAU)
            c.tube([(x, y, h * 0.7), (*polar(1.6, a, x, y), h * 1.1), (*polar(2.8, a + 0.4, x, y), h * 1.7)], r * 0.32, (0.085, 0.075, 0.062), TIMBER, 4, 0.05)
    for x, y, turn, tall in ((-44, 26, 0.3, 11), (-52, 20, 1.4, 8), (-41, 15, -0.6, 13), (-58, 30, 2.4, 6), (-55, 9, -1.6, 9), (-47, 35, 0.9, 9), (-64, 18, 3.0, 5)):
        # Pale arms of the Watcher break the water.
        t = np.linspace(0, 1, 26)
        reach = 7 * t + 2.2 * np.sin(t * 5.5)
        sway = 1.6 * np.sin(t * 6 + turn)
        rise = -2 + (tall + 2) * np.sin(np.minimum(t * 1.9, 2.6)) - 1.5 * smooth(0.7, 1, t)
        line = np.column_stack([x + reach * math.cos(turn) - sway * math.sin(turn), y + reach * math.sin(turn) + sway * math.cos(turn), rise])
        c.tube(line, 0.72, (0.15, 0.21, 0.155), PLASTER, 7, 0.1)


def pillar(c, x, y, z, h, r, color=BLACKISH):
    """A mighty pillar of the Dwarves: a stepped foot, sixteen flutes, bands of metal and a head like an anvil."""
    # Beveled plinths feel cut from heavy stone rather than stacked boxes.
    c.prism(c.corners(x, y, 0, r * 4.0, r * 4.0), z, z + 0.7, color, BASALT, taper=0.93)
    c.prism(c.corners(x, y, 0, r * 3.3, r * 3.3), z + 0.7, z + 1.5, color, BASALT, taper=0.92)
    a = np.linspace(0, TAU, 33)
    flute = np.where(np.arange(33) % 2, 0.9, 1.0)
    levels = ((1.5, 1.35), (2.4, 1.12), (3.0, 1.0), (h - 5.2, 0.94), (h - 4.4, 1.12))
    rows = [np.column_stack([x + r * q * flute * np.cos(a), y + r * q * flute * np.sin(a), np.full(33, z + up)]) for up, q in levels]
    c.surface(np.stack(rows), color, BASALT, True, flat=True)
    for k, wide in enumerate((2.5, 3.1, 3.8)):
        c.box(x, y, math.pi / 4 * (k == 0), r * wide, r * wide, z + h - 4.5 + 1.5 * k, z + h - 3.0 + 1.5 * k, color, BASALT)
    for k in (0.16, 0.78):
        c.lathe(x, y, [(r * 1.0, z + h * k), (r * 1.09, z + h * k + 0.1), (r * 1.09, z + h * k + 0.8), (r * 1.0, z + h * k + 0.9)], (0.22, 0.19, 0.145), METAL, 16, flat=True)


def band(c, x0, x1, y, side, z, h=0.7, color=(0.34, 0.27, 0.15)):
    """A strip of metal along a wall, seen only from within."""
    q = [(x0, y, z), (x1, y, z), (x1, y, z + h), (x0, y, z + h)]
    c.quads(q if side < 0 else [q[1], q[0], q[3], q[2]], color, METAL)


def lamp(c, x, y, z, color=(0.75, 0.30, 0.055)):
    """A brazier on the floor."""
    c.lathe(x, y, [(0.7, z), (0.3, z + 0.3), (0.25, z + 1.3), (0.8, z + 1.8), (0.7, z + 1.8), (0, z + 1.6)], (0.12, 0.10, 0.08), METAL, 8)
    c.blob(x, y, z + 2.0, 0.55, color, GLOW, 1.5, 0.3, 3, 6, base=-0.4)


def hall(c):
    """The vast hall where the Company slept: rows of mighty pillars within polished black walls."""
    x, y = HALL
    long, wide, high = GREAT_HALL_SIZE
    first = len(c.parts)
    c.room(x, y, long, wide, 0, high, BLACKISH, FLOOR, BASALT)
    # The dark hewn hall has a polished, nearly continuous floor, not tiled
    # street pavers. Keep the wide slab intact in the compact asset as well.
    c.parts[first][4][..., 0] = BASALT
    c.parts[first][4][..., 3] |= WHOLE
    us, vs = np.linspace(-114, 114, 11), np.array([-50.0, -30.0, -10.5, 10.5, 30.0, 50.0])
    stone = np.asarray(BLACKISH) * 1.15
    for i, u in enumerate(us):
        for j, v in enumerate(vs):
            pillar(c, x + u, y + v, 0, 36, 2.3)
            if i + 1 < len(us):
                c.rib((x + u, y + v), (x + us[i + 1], y + v), 36, 9, 1.18, stone, BASALT, n=12)
            if j + 1 < len(vs):
                c.rib((x + u, y + v), (x + u, y + vs[j + 1]), 36, 9, 1.18, stone, BASALT, n=12)
                if i + 1 < len(us):
                    # Cross ribs meet over every bay.
                    c.rib((x + u, y + v), (x + us[i + 1], y + vs[j + 1]), 36, 11, 0.65, stone, BASALT, n=10)
                    c.rib((x + us[i + 1], y + v), (x + u, y + vs[j + 1]), 36, 11, 0.65, stone, BASALT, n=10)
    for v in (-wide / 2, wide / 2):
        s = math.copysign(1, v)
        for h in (4.6, 20, 36):
            band(c, x - long / 2, x + long / 2, y + v - s * 0.35, -s, h)
        for k, u in enumerate(np.linspace(-102.6, 102.6, 10)):
            face = -s * math.pi / 2
            spot = (x + u, y + v - s * 0.2)
            if k % 3 == 1:
                # Black archways lead on to other halls.
                c.window(*spot, 0, face, 8, 15, color=(0.012, 0.012, 0.014), frame=1.0, out=0.4)
            else:
                # Kings of old in niches between the pilasters.
                c.window(*spot, 3.4, face, 6, 13, color=(0.03, 0.03, 0.033), frame=0.8, out=0.3)
                dwarf(c, x + u, y + v - s * 2.6, 0, face)
            c.window(*spot, 23, face, 5.4, 8.5, color=(0.02, 0.02, 0.022), frame=0.6, out=0.3)
        for u in us:
            c.box(x + u, y + v - s * 0.9, 0, 3.6, 1.8, 0, 40, stone, BASALT)
    for s in (-1, 1):
        a = 0 if s < 0 else math.pi
        c.window(x + s * (long / 2 - 0.3), y, 0, a, 13, 24, color=(0.008, 0.009, 0.012), frame=0.8, out=0.3)
        # A dimensional stone archivolt projects toward the hall around the
        # dark portal. The cutaway still leaves the far passage in shadow.
        c.arch(x + s * (long / 2 - 1.8), y, a, 13.1, 24.1, 3.0, 18.5, 28.5, 0,
               (0.14, 0.14, 0.15), BASALT, sides=16)
        for v in (-30, 30):
            # Shafts cut through the mountain let in a pale morning.
            c.window(x + s * (long / 2 - 0.3), y + v, 25, a, 4.2, 9, color=(0.40, 0.47, 0.54) if s > 0 else (0.02, 0.02, 0.022), frame=0.8, out=0.3, glow=s > 0)
    # A path of paler stone with inlaid stars runs down the middle, narrow ones cross it.
    c.box(x, y, 0, long - 2, 9, -1, 0.06, (0.17, 0.177, 0.185), PAVING)
    for u in us[::2]:
        c.box(x + u + 11.4, y, 0, 3, wide - 6, -1, 0.05, (0.145, 0.15, 0.16), PAVING)
    for u in us[:-1] + 11.4:
        star = [polar(3.6 if k % 2 == 0 else 1.5, k * TAU / 16, x + u, y) for k in range(16)]
        for p, q in zip(star, star[1:] + star[:1]):
            c.quads([(x + u, y, 0.14), (*p, 0.14), (*q, 0.14), (*q, 0.14)], (0.27, 0.25, 0.19), METAL)
    for u in us[:-1:2] + 11.4:
        for v in (-20, 20, -40, 40):
            lamp(c, x + u, y + v, 0)
    for _ in range(130):
        u, v = c.rng.uniform(-126, 126), c.rng.uniform(-63, 63)
        s = c.rng.uniform(0.3, 1.2)
        # The central walking lane stays open. Small chips accumulate by
        # the supports or against walls instead of floating through the aisle.
        if abs(v) < 5.0:
            v = math.copysign(11.5 + abs(v), v)
        a = c.rng.uniform(0, 3)
        tone = c.tint((0.12, 0.13, 0.14), 0.2)
        c.prism(c.corners(x + u, y + v, a, s * 1.4, s), 0, s * 0.55, tone, BASALT, taper=0.73)


def dwarf(c, x, y, z, a, tall=11.0, color=(0.17, 0.168, 0.17)):
    """A squat king of stone who leans on his axe."""
    k = tall / 11
    put = lambda u, v: polar(v * k, a, *polar(u * k, a + math.pi / 2, x, y))
    c.box(x, y, a, 4.6 * k, 5.4 * k, z, z + 3.2 * k, color, BASALT)
    z += 3.2 * k
    c.prism(c.corners(*put(0, 0), a, 2.6 * k, 4.0 * k), z, z + 3.4 * k, color, BASALT, taper=0.86)
    c.prism(c.corners(*put(0, 0), a, 2.5 * k, 4.4 * k), z + 3.4 * k, z + 5.4 * k, color, BASALT, taper=0.8)
    c.lathe(*put(0, 0.1), [(0.95 * k, z + 5.2 * k), (1.15 * k, z + 6.0 * k), (1.0 * k, z + 6.9 * k), (1.1 * k, z + 7.0 * k), (0.5 * k, z + 7.9 * k), (0, z + 8.2 * k)], color, BASALT, 8, flat=True)
    c.prism(c.corners(*put(0, 1.25), a, 0.8 * k, 1.8 * k), z + 2.6 * k, z + 5.9 * k, color, BASALT, taper=1.1)
    for side in (-1, 1):
        c.tube([(*put(side * 2.0, 0), z + 5.0 * k), (*put(side * 2.0, 0.9), z + 3.8 * k), (*put(side * 0.35, 2.1), z + 3.7 * k)], 0.5 * k, color, BASALT, 5, flat=True)
    c.box(*put(0, 2.2), a, 0.34 * k, 0.34 * k, z, z + 4.1 * k, (0.30, 0.25, 0.15), METAL)
    c.box(*put(0, 2.2), a, 0.3 * k, 2.8 * k, z + 0.1 * k, z + 1.4 * k, (0.30, 0.25, 0.15), METAL)


def mazarbul(c):
    """The square chamber of records with Balin's tomb under the shaft."""
    x, y = HALL[0] + 20, HALL[1] + 120
    c.room(x, y, 26, 24, 0, 15, (0.19, 0.185, 0.18), (0.20, 0.195, 0.185))
    c.box(x, y, 0, 6.4, 4.2, -0.5, 0.35, (0.26, 0.255, 0.245), ASHLAR)
    c.box(x, y, 0, 4.4, 2.0, 0.35, 1.25, (0.30, 0.295, 0.28), ASHLAR)
    c.box(x, y, 0, 5.0, 2.5, 1.25, 1.6, (0.72, 0.72, 0.70), PLASTER)
    for k in range(9):
        # Two lines of runes on the slab.
        for v in (-0.35, 0.35):
            c.box(x - 1.6 + 0.4 * k, y + v, 0.25 * (k % 3 - 1), 0.07, 0.42, 1.58, 1.63, (0.05, 0.05, 0.06), PLASTER)
    # Light falls through the wide shaft high in the eastern wall.
    c.window(x + 12.9, y, 8, math.pi, 3.4, 4.4, color=(0.42, 0.48, 0.52), frame=0.5, out=0.12, glow=True)
    c.box(x + 11.5, y, 0, 2.6, 4.6, 7.0, 7.9, (0.22, 0.215, 0.205), ASHLAR)
    for u, v, a in ((-12.9, -6, 0), (0, -11.9, math.pi / 2)):
        c.window(x + u, y + v, 0, a, 3, 5, color=(0.10, 0.065, 0.035), frame=0.5, out=0.12)
    for u in (-8, -3, 6, 10):
        # Recesses with iron-bound chests, broken and plundered.
        c.window(x + u, y + 11.9, 0.8, -math.pi / 2, 3, 3.6, color=(0.015, 0.014, 0.013), frame=0.35, out=0.1)
        q = (x + u + c.rng.uniform(-1, 1), y + 9.6)
        c.box(*q, c.rng.uniform(-0.4, 0.4), 1.9, 1.1, 0, 0.9, (0.13, 0.08, 0.045), TIMBER)
        c.box(q[0], q[1] + 0.8, 0.2, 1.9, 0.15, 0.1, 1.5, (0.13, 0.08, 0.045), TIMBER)
    stone = (0.225, 0.22, 0.21)
    for u in (-12.6, -5.4, 1.6, 8, 12.6):
        # Pilasters and a cornice give the walls their depth.
        c.box(x + u, y + 11.5, 0, 1.2, 1.0, 0, 12.6, stone, ASHLAR)
        c.box(x + u, y + 11.4, 0, 1.6, 1.3, 0, 1.0, stone, ASHLAR)
    for v in (-11.4, -4.2, 4.2, 11.4):
        c.box(x + 12.5, y + v, 0, 1.0, 1.2, 0, 12.6, stone, ASHLAR)
        c.box(x + 12.4, y + v, 0, 1.3, 1.6, 0, 1.0, stone, ASHLAR)
    c.box(x, y + 11.4, 0, 26, 1.2, 12.6, 13.6, stone, ASHLAR)
    c.box(x + 12.4, y, 0, 1.2, 24, 12.6, 13.6, stone, ASHLAR)
    band(c, x - 13, x + 13, y + 11.85, -1, 7.4, 0.5)
    for u in (-8, -3, 6, 10):
        for h in (1.5, 2.5, 3.5):
            # A few books are left on the shelves.
            c.box(x + u, y + 11.7, 0, 2.6, 0.5, h, h + 0.1, (0.16, 0.10, 0.055), TIMBER)
            for k in range(c.rng.integers(1, 6)):
                c.box(x + u - 1.1 + 0.3 * k, y + 11.65, 0, 0.2, 0.4, h + 0.1, h + c.rng.uniform(0.5, 0.75), ((0.20, 0.06, 0.04), (0.07, 0.10, 0.08), (0.22, 0.17, 0.09))[c.rng.integers(3)], PLASTER)
    for u, v in ((3.6, -1.2), (3.9, 0.9), (-3.8, 2.2), (-7, -3), (7.5, 4), (1, -6)):
        # Round shields and helms of the last defenders.
        c.lathe(x + u, y + v, [(0.75, 0.02), (0.7, 0.14), (0.2, 0.26), (0, 0.34)], (0.30, 0.24, 0.13), METAL, 12)
        c.lathe(x + u + 1.1, y + v + 0.5, [(0.27, 0), (0.27, 0.2), (0.16, 0.38), (0, 0.44)], (0.22, 0.21, 0.21), METAL, 8)
    # The torn Book of Mazarbul by the tomb.
    c.box(x - 2.9, y - 1.5, 0.4, 0.9, 0.65, 0.35, 0.47, (0.50, 0.44, 0.31), PLASTER)
    for _ in range(170):
        u, v = c.rng.uniform(-12, 12), c.rng.uniform(-11, 11)
        if abs(u) > 3.4 or abs(v) > 2.4:
            long = c.rng.random() < 0.5
            c.box(x + u, y + v, c.rng.uniform(0, 3), 1.2 if long else 0.4, 0.08 if long else 0.3, 0, 0.1 if long else 0.22, ((0.42, 0.39, 0.31), (0.16, 0.15, 0.15), (0.20, 0.13, 0.07))[c.rng.integers(3)], METAL if long else ROCK)
    for u, v in ((-9, 4), (9, -8)):
        lamp(c, x + u, y + v, 0)


def bole(c, x, y, z, h, along=13.2, across=13.5):
    """Carved stone trees, tapering trunks and structural boughs meeting the bays.

    Their angular stone sections are an interpretation of the description, not
    organic trees or a reproduction of a film design. The roof plane remains
    open so the original aerial cutaway can still be inspected.
    """
    a = np.linspace(0, TAU, 21)
    rows = []
    for t, r in ((0, 4.75), (0.025, 4.4), (0.075, 3.05), (0.18, 2.48),
                 (0.47, 2.22), (0.66, 2.45), (0.80, 2.92)):
        q = r * (1 + 0.08 * np.cos(8 * a + 0.6 * t))
        rows.append(np.column_stack([x + q * np.cos(a), y + q * np.sin(a), np.full(len(a), z + t * h)]))
    c.surface(np.stack(rows), BLACKISH, BASALT, True, flat=True)
    # Four massive load-bearing boughs follow the bay axes; a second, finer
    # set of carved forks joins the upper ribs. Their tips meet the arch level.
    for k in range(4):
        bearing = k * TAU / 4
        reach = along if k % 2 == 0 else across
        limb = [(*polar(1.25, bearing, x, y), z + 0.60 * h),
                (*polar(3.25, bearing, x, y), z + 0.73 * h),
                (*polar(reach * 0.67, bearing, x, y), z + 0.90 * h),
                (*polar(reach, bearing, x, y), z + h)]
        c.tube(spline(limb, 3.2), 1.75, BLACKISH, BASALT, 6, 1.02, flat=True)
        for side in (-1, 1):
            fork = [limb[1], (*polar(reach * 0.53, bearing + side * 0.4, x, y), z + 0.86 * h),
                    (*polar(reach * 0.88, bearing + side * 0.44, x, y), z + 0.99 * h)]
            c.tube(spline(fork, 3.5), 0.90, (0.105, 0.112, 0.123), BASALT, 5, 0.52, flat=True)
    # A low beveled footing emphasises the human scale without a gilded band.
    c.prism(c.corners(x, y, math.pi / 4, 7.8, 7.8), z, z + 0.85, BLACKISH, BASALT, taper=0.92)


def second(c):
    x, y = SECOND
    z = 0.0
    # Tolkien makes this hall loftier and far longer than the one where the
    # Company rested. Extend its western reaches while preserving the eastern
    # bridge, characters and the ascent toward the First Hall.
    west, east = SECOND_WEST, SECOND_EAST
    y0, y1 = y - SECOND_HALF_WIDTH, y + SECOND_HALF_WIDTH
    gap_w = BRIDGE_SPAN
    deep = CHASM_DEPTH
    ash = (0.105, 0.115, 0.128)
    flame0, flame1 = east - 34, east - 29
    for a, b in ((west, flame0), (flame1, east)):
        n = max(1, round((b - a) / 24))
        for k in range(n):
            u, v = a + (b - a) * k / n, a + (b - a) * (k + 1) / n
            c.quads([(u, y0, z), (v, y0, z), (v, y1, z), (u, y1, z)], ash, PAVING)
    for v0, v1 in ((y0, y), (y, y1)):
        # The cleft crosses the entire floor. The troll-thrown slabs in
        # journey(c) make crossings; no convenient unbroken central path.
        c.quads([(flame0, v0, -9), (flame1, v0, -9), (flame1, v1, -9), (flame0, v1, -9)], (0.95, 0.30, 0.05), GLOW)
        c.quads([(flame0, v1, -9), (flame0, v1, z), (flame0, v0, z), (flame0, v0, -9)], (0.25, 0.10, 0.05), ROCK)
        c.quads([(flame1, v0, -9), (flame1, v0, z), (flame1, v1, z), (flame1, v1, -9)], (0.25, 0.10, 0.05), ROCK)
        for _ in range(16):
            u, v = c.rng.uniform(flame0 + 0.6, flame1 - 0.6), c.rng.uniform(v0 + 0.5, v1 - 0.5)
            h = c.rng.uniform(4, 9.5)
            c.lathe(u, v, [(0.7, -9), (0.55, -9 + h * 0.4), (0.18, -9 + h * 0.8), (0, -9 + h)], (1.0, 0.36, 0.07), GLOW, 5)
    height = SECOND_HEIGHT
    for s, v in ((1, y1), (-1, y0)):
        us = np.linspace(west, east + gap_w + 40, 26)
        for a, b in zip(us, us[1:]):
            q = [(b, v, z), (a, v, z), (a, v, z + height), (b, v, z + height)]
            c.quads([q[1], q[0], q[3], q[2]] if s > 0 else q, (0.095, 0.106, 0.12), BASALT)
        band(c, west, east, v - s * 0.2, -s, 4)
    for a, sign in ((west, 1), (east + gap_w + 40, -1)):
        q = [(a, y1, z), (a, y0, z), (a, y0, z + height), (a, y1, z + height)]
        c.quads(q if sign < 0 else q[::-1], (0.095, 0.106, 0.12), BASALT)
        c.window(a, y, z if sign > 0 else z + 7.2, 0 if sign > 0 else math.pi, 7, 13, color=(0.012, 0.012, 0.014) if sign > 0 else (0.22, 0.28, 0.33), frame=0.6, out=0.35, glow=sign < 0)
    columns = np.linspace(west + 22, east - 54, 12)
    along = (columns[1] - columns[0]) / 2
    for u in columns:
        for v in (-13.5, 13.5):
            bole(c, u, y + v, z, 58, along=along, across=13.5)
    for v in (-13.5, 13.5):
        bole(c, east - 14, y + v, z, 58, along=13.5, across=13.5)
    # The terminal bay by the chasm is larger. Thick ribs span its upper
    # masonry; the rest of the great roof is left off for the map-like view.
    for v in (-13.5, 13.5):
        c.rib((columns[-1], y + v), (east - 14, y + v), 55, 7.2, 1.2, BLACKISH, BASALT, n=13)
    # The chasm: rough walls fall into darkness behind shadowed rock strata.
    for u, s in ((east, 1), (east + gap_w, -1)):
        vs = np.linspace(y0 - 2, y1 + 2, 16)
        hs = np.linspace(z, deep, 14)
        # Strata and broken ledges emerge below the lip, then taper into the
        # black depths. Keep the top fixed at the actual bridge abutments.
        rough = c.rng.uniform(-1.4, 1.4, (14, 16))
        level = np.arange(14)[:, None]
        ribs = 1.3 * np.sin(vs[None] * .19 + level * .68) + .85 * np.sin(vs[None] * .42 - level * .4)
        shelves = 2.4 * (np.sin(level * 1.85) > .55)
        offset = (rough + ribs + shelves) * np.minimum(1, level / 3)
        g = np.stack(np.broadcast_arrays(u - s * (offset + 0.12 * level), vs[None], hs[:, None]), 2)
        g = g[::-1] if s > 0 else g[::-1, ::-1]
        shade = np.clip(1 - np.arange(14) / 9, 0.035, 1)[::-1]
        dark = np.stack([.125 * shade, .124 * shade, .145 * shade], 1)
        c.surface(g, np.broadcast_to(dark[:, None], g.shape), ROCK, flat=False)
    # The abyss's true depth is not known; hide the cutaway limit in darkness
    # rather than inventing a visible floor of lava.
    c.quads([(east - 5, y0, deep), (east + gap_w + 5, y0, deep), (east + gap_w + 5, y1, deep), (east - 5, y1, deep)], (0.0025, 0.003, 0.0045), BASALT)
    for v, s in ((y1, 1), (y0, -1)):
        # The side walls go down with it.
        us = np.linspace(east - 2.5, east + gap_w + 2.5, 8)
        hs = np.linspace(deep, z, 12)
        rough = c.rng.uniform(0, 1.5, (12, 8)) * np.minimum(1, (11 - np.arange(12)) / 3)[:, None]
        g = np.stack(np.broadcast_arrays(us[None], v - s * rough, hs[:, None]), 2)
        shade = np.clip(np.linspace(0.035, 1, 12), 0.035, 1)
        dark = np.stack([.125 * shade, .124 * shade, .145 * shade], 1)
        c.surface(g if s > 0 else g[:, ::-1], np.broadcast_to(dark[:, None], g.shape), ROCK, flat=False)
    for u in np.append(np.linspace(west + 2, east - 40, 16), (east - 20, east - 3, east + gap_w + 3, east + gap_w + 38)):
        for v, s in ((y1, 1), (y0, -1)):
            # Half pillars and dark side doors along the walls.
            c.box(u, v - s * 0.7, 0, 2.6, 1.4, z, z + 58, (0.11, 0.117, 0.13), BASALT)
            c.box(u, v - s * 0.9, 0, 3.4, 1.8, z, z + 1.6, (0.13, 0.127, 0.132), BASALT)
            c.box(u, v - s * 0.9, 0, 3.4, 1.8, z + 57, z + 60, (0.11, 0.117, 0.13), BASALT)
    for u in np.linspace(west + 2, east - 40, 16)[:-1] + 4.6:
        for v, s in ((y1, 1), (y0, -1)):
            c.window(u, v - s * 0.1, z, -s * math.pi / 2, 4, 8, color=(0.012, 0.012, 0.014), frame=0.6, out=0.25)
    for _ in range(60):
        # Arrows, slabs and dust: the hall was fought over.
        # Preserve the previous random draw sequence (the exterior dale
        # follows this function in the same seeded generator).
        old_west = x - 104
        u0, v0 = c.rng.uniform(old_west + 4, east - 2), c.rng.uniform(y - 19, y + 19)
        if not flame0 - 1 < u0 < flame1 + 1:
            q = c.rng.uniform(0.2, 0.9)
            a = c.rng.uniform(0, 3)
            tone = c.tint((0.13, 0.136, 0.145), 0.2)
            u = west + 4 + (u0 - old_west - 4) * (east - west - 6) / (east - old_west - 6)
            v = y + (v0 - y) * 1.76
            if flame0 - 1 < u < flame1 + 1:
                u = flame0 - 2
            if abs(v - y) < 4.5:
                v = y + math.copysign(8 + abs(v - y), v - y)
            c.prism(c.corners(u, v, a, q * 1.6, q), z, z + q * 0.55, tone, BASALT, taper=.7)
    # One curving spring of fifty feet, no kerb and no rail.
    # Single-file passage on a slender, continuous curving spring. The clear
    # span stays very close to the fifty-foot description; width is an artistic
    # reconstruction. No parapet, kerb or visible invented support in the gulf.
    n = 28
    t = np.linspace(0, 1, n)
    xs = east - 0.6 + (gap_w + 1.2) * t
    top = z + 1.5 * np.sin(math.pi * t)
    low = top - 0.38 - 1.65 * np.abs(2 * t - 1) ** 2.2
    w = BRIDGE_WIDTH / 2
    tone = (0.15, 0.157, 0.169)
    for i in range(n - 1):
        a, b = i, i + 1
        P = lambda k, v, h: (xs[k], y + v, h[k])
        c.quads([P(a, -w, top), P(b, -w, top), P(b, w, top), P(a, w, top)], tone, BASALT)
        c.quads([P(a, w, low), P(b, w, low), P(b, -w, low), P(a, -w, low)], tone, ASHLAR)
        c.quads([P(a, -w, low), P(b, -w, low), P(b, -w, top), P(a, -w, top)], tone, ASHLAR)
        c.quads([P(b, w, low), P(a, w, low), P(a, w, top), P(b, w, top)], tone, ASHLAR)
    far = east + gap_w
    c.quads([(far, y0, z), (far + 40, y0, z), (far + 40, y1, z), (far, y1, z)], ash, PAVING)
    for k in range(16):
        c.box(far + 22 + 1.1 * k, y, 0, 1.2, 14, z, z + 0.45 * (k + 1), (0.24, 0.235, 0.225), ASHLAR)
    for v in (-12, 12):
        lamp(c, far + 12, y + v, z)
        lamp(c, west + 6, y + v, z)


LAKE = spline([(-58, -92), (-92, -10), (-96, 110), (-70, 220), (-20, 330), (30, 412), (56, 330), (76, 220), (78, 90), (58, -20), (6, -96)], 9, closed=True)
ROAD = spline([(-292, -96), (-240, -112), (-170, -120), (-90, -142), (10, -190), (120, -290), (210, -450), (330, -760)], 8)
STAIR = np.array([(30, 408, 1.0), (28, 452, 12), (36, 500, 30), (30, 548, 48), (40, 600, 70), (30, 652, 96), (36, 706, 124), (22, 762, 158)], float)
# The Silverlode rises in a spring south of the mere, rather than at its shore.
SPRING = (30.0, -158.0)
MIRRORMERE_LEVEL = 2.6
RILL = spline([SPRING, (35, -172), (50, -190), (96, -240), (150, -330), (196, -470), (300, -760)], 8)
RILL_RUN = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(RILL, axis=0).T))])
RILL_GRADE = 0.034


def dale(c):
    """Dimrill Dale by day: the Great Gates, the Mirrormere, Durin's Stone and the Dimrill Stair."""
    ox, oy = DALE
    noise, rng = c.noise, c.rng
    sx, sy = SPRING
    # A lower water level than the mere; the road descends to the spring.
    grade = float(5 + 4 * noise.soft(sx, sy, 90) - 26 * smooth(-150, -760, sy))
    spring_level = min(MIRRORMERE_LEVEL - 1.2, grade - 0.3)
    stream_level = lambda run: spring_level - RILL_GRADE * run - 0.45 * smooth(5, 9, run)

    def local(u, v):
        u, v = np.asarray(u, float), np.asarray(v, float)
        bend = 0.16 * np.maximum(0, -v - 200)
        west = -286 + 16 * noise(u + 90, v, 90) * smooth(74, 130, np.abs(v + 96)) - 0.10 * np.maximum(0, v - 100) * -1
        east = 250 + 34 * noise(u, v + 40, 120) + bend - 0.24 * np.maximum(0, v - 60)
        wild = noise.broken(u + 500, v, 330, 5)
        # Walls stand on both sides; the northern glen narrows and climbs between them.
        left = np.maximum(0, west - u) * smooth(900, 300, v)
        right = np.maximum(0, u - east)
        # Over the gates the wall goes up sheer.
        z = 150 * smooth(0, 90 - 66 * smooth(120, 60, np.abs(v + 96)), left) + 0.8 * left * (0.55 + 0.9 * wild)
        z = np.maximum(z, 60 * smooth(0, 130, right) + 0.8 * right * (0.4 + 1.0 * wild))
        glen = np.maximum(0, v - 430)
        z = z + 0.46 * glen * (0.7 + 0.6 * wild) * smooth(430, 760, v)
        # Three white peaks: Celebdil, Caradhras and Fanuidhol.
        for pu, pv, high, wide in ((-560, 520, 400, 430), (-70, 1040, 450, 470), (600, 760, 400, 430)):
            d = np.hypot(u - pu, v - pv) / wide
            z = np.maximum(z, high * np.maximum(0, 1 - d) ** 1.25 * (0.72 + 0.56 * wild) * 1.2)
        ground = 5 + 4 * noise.soft(u, v, 90) - 26 * smooth(-150, -760, v)
        z = z + ground
        # The torrent has cut a gully with steps.
        d, t = gap(u, v, STAIR)
        run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(STAIR[:, :2], axis=0).T))])
        bed = np.interp(t, run / run[-1], STAIR[:, 2])
        z = z + (bed - 1 - z) * smooth(46, 12, d) * smooth(400, 430, v)
        d, t = gap(u, v, ROAD)
        z = z + (5 - 26 * smooth(-150, -760, v) - z) * smooth(26, 9, d) * smooth(-262, -240, u)
        # The channel bed and water follow the same continuously falling profile.
        d, t = gap(u, v, RILL)
        channel_bed = stream_level(RILL_RUN[-1] * t) - 1.2
        z += (channel_bed - z) * smooth(10, 3, d)
        # A natural rock-lined hollow, with a narrow spillway facing down the valley.
        well = np.hypot((u - sx) / 1.1, v - sy)
        hollow = smooth(10, 6, well)
        floor = spring_level - 2.2 + 0.35 * well
        z += (floor - z) * hollow
        z -= 1.05 * smooth(3.5, 1.5, d) * smooth(sy - 3, sy - 5, v) * hollow
        d = np.where(inside(u, v, LAKE), -gap(u, v, LAKE)[0], gap(u, v, LAKE)[0])
        shore = smooth(34, 4, d)
        z = z + (3.4 + 0.05 * np.maximum(d, 0) - z) * shore
        return np.where(d < 0, np.maximum(MIRRORMERE_LEVEL + d * 0.8, -26), z)

    def height(x, y):
        return local(np.asarray(x, float) - ox, np.asarray(y, float) - oy)

    def extra(x, y, z, slope):
        u, v = x - ox, y - oy
        yield 0.55 * smooth(60, 6, gap(u, v, LAKE)[0]) * (slope < 0.6), (0.10, 0.20, 0.045), GRASS
        yield 0.92 * smooth(14, 7, np.hypot((u - sx) / 1.1, v - sy)), (0.25, 0.28, 0.29), ROCK

    # A finer mesh around the source leaves an actual hollow in the terrain, rather than a bowl on it.
    us = np.unique(np.concatenate([np.arange(-900, -420, 32), np.arange(-420, 321, 8.6), np.arange(350, 1000, 34), sx + np.arange(-12, 13, 2)]))
    vs = np.unique(np.concatenate([np.arange(-760, -260, 26), np.arange(-260, 480, 8.6), np.arange(490, 1200, 26), sy + np.arange(-15, 14, 2)]))
    before = c.height
    first_ground = len(c.parts)
    c.ground(us + ox, vs + oy, height, c.land((0.11, 0.15, 0.05), (0.27, 0.26, 0.255), snow=265, extra=extra, steep=(0.55, 0.95)))
    # Do not let mobile simplification fill the small source with ground again. Keep the
    # detailed hollow and the first part of its channel, not the whole surrounding mountain.
    for points, _, _, _, marks in c.parts[first_ground:]:
        u, v = (points.mean(1)[:, :2] - (ox, oy)).T
        dist, along = gap(u, v, RILL)
        keep = (np.hypot(u - sx, v - sy) < 36) | ((dist < 18) & (along * RILL_RUN[-1] < 65))
        marks[keep, :, 3] |= WHOLE
    c.sea(np.arange(-110, 91, 40) + ox, np.arange(-110, 451, 40) + oy, MIRRORMERE_LEVEL, (0.016, 0.045, 0.105), step=10)
    c.road(ROAD + (ox, oy), 9, (0.36, 0.34, 0.29), lift=0.35)
    # Confine the flat surface to the irregular oval. A rectangular water tile would
    # project over the lower outflow channel and leave a floating straight edge.
    angle = np.linspace(0, TAU, 49)[None, :]
    radius = np.linspace(6.8, 0.015, 9)[:, None] * (1 + 0.045 * np.sin(3 * angle) + 0.035 * np.cos(5 * angle))
    x = ox + sx + 1.1 * radius * np.cos(angle)
    y = oy + sy + radius * np.sin(angle)
    pool = np.stack([x, y, np.full(x.shape, spring_level)], 2)
    c.surface(pool, (0.04, 0.16, 0.20), WATER, closed=True, uv=pool[..., :2], mark=depth_mark(c.sounding(*c.world(x, y, spring_level))))
    # Begin the stream just inside the pool (below its surface) and drop it through the stone lip.
    outside = RILL_RUN >= 3.5
    levels = stream_level(RILL_RUN[outside])
    c.river(np.column_stack([RILL[outside] + (ox, oy), levels]), 2.8 + 2.2 * smooth(6, 30, RILL_RUN[outside]), color=(0.05, 0.13, 0.15))
    lip_run = np.linspace(5, 11, 9)
    lip = np.column_stack([np.interp(lip_run, RILL_RUN, RILL[:, i]) for i in range(2)])
    c.fall(np.column_stack([lip + (ox, oy), stream_level(lip_run)]), 2.7, color=(0.54, 0.68, 0.72), lift=0.03, spray=False)
    stair = spline(STAIR, 6)
    # White lace over an endless ladder of short falls.
    steps = stair.copy()
    order = np.arange(len(steps))
    steps[:, 2] = steps[:, 2] + 2.4 * ((order * 0.5) % 1 > 0.4)
    c.fall((steps + (ox, oy, 0))[::-1], 17, lift=1.0)
    with c.grown(ox - 281, oy - 96, 13, 1.45):
        great_gates(c, ox - 281, oy - 96)
    # Durin's Stone: a lone column, its top broken, where he first looked into the water.
    x, y = ox - 96, oy - 86
    z = c.at(x, y)
    c.lathe(x, y, [(3.4, z - 2), (3.4, z + 0.5), (2.6, z + 0.5), (2.6, z + 1.0)], (0.40, 0.39, 0.36), ASHLAR, 10)
    c.lathe(x, y, [(1.5, z + 1.0), (1.3, z + 4), (1.22, z + 11), (0.9, z + 12.2), (0.2, z + 11.6)], (0.44, 0.43, 0.40), ASHLAR, 9, flat=True)
    # Gimli would not pass without a look into the water; Frodo and Sam went with him.
    fellowship(c, [None, None, None, (x + 9, y + 6.4, 0.5), (x + 7.4, y + 8.0, 0.45), (x + 6.6, y + 5.0, 0.55)], np.random.default_rng(337))
    for k, (u, v) in enumerate(((4.4, 1.0), (5.6, -2.0), (3.6, -3.4))):
        c.box(x + u, y + v, 0.6 * k, 1.8, 1.4, z - 0.4, z + 0.9, (0.42, 0.41, 0.38), ASHLAR)
    # Broken rock at the edge of the source. Leave the opening on the south side clear.
    original_rng = c.rng
    c.rng = np.random.default_rng(725)
    with c.marked(WHOLE):
        for angle in np.linspace(0, TAU, 22, endpoint=False):
            if math.sin(angle) < -0.7:
                continue
            q = polar(7.5 + c.rng.uniform(-0.6, 0.6), angle, ox + sx, oy + sy)
            c.boulder(*q, c.rng.uniform(0.65, 1.7), color=(0.28, 0.30, 0.31))
    c.rng = original_rng
    free = lambda x, y: not (x < ox - 180 and abs(y - oy + 96) < 42) and 5 < c.at(x, y) < 150 and gap(x - ox, y - oy, ROAD)[0] > 12 and gap(x - ox, y - oy, LAKE)[0] > 42 and gap(x - ox, y - oy, STAIR)[0] > 24 and gap(x - ox, y - oy, RILL)[0] > 12 and math.hypot(x - ox - sx, y - oy - sy) > 14
    c.spread(900, (ox - 420, ox + 620, oy - 700, oy + 640), lambda x, y: free(x, y) and noise(x, y, 110) > 0, (3.2, 6), 0.85, detail=-1)
    c.spread(260, (ox + 60, ox + 640, oy - 760, oy - 420), lambda x, y: c.at(x, y) < 60 and noise(x, y, 90) > -0.2, (5, 8), 0, color=(0.36, 0.25, 0.05), detail=-1)
    for _ in range(90):
        x, y = ox + rng.uniform(-300, 250), oy + rng.uniform(-300, 420)
        if free(x, y):
            c.boulder(x, y, rng.uniform(1, 4.4), color=(0.27, 0.26, 0.255))
    c.height = before


def great_gates(c, x, y):
    """The eastern doors: a huge arch under the shadow of the mountain, its broken leaves and worn steps."""
    stone, dark = (0.33, 0.32, 0.31), (0.012, 0.012, 0.014)
    z = 13.0
    c.box(x - 26, y, 0, 52, 94, -8, z + 58, (0.27, 0.262, 0.255), ASHLAR, taper=0.96)
    c.box(x + 8, y, 0, 36, 62, -8, z, stone, ASHLAR, top_kind=PAVING)
    for k in range(4):
        # The frame steps inward four times.
        w, h, d = 40 - 5 * k, 52 - 5 * k, 7 - 2 * k
        c.arch(x + d / 2, y, 0, w - 7, h - 8, d, w, h, z, np.asarray(stone) * (1.05 - 0.07 * k), ASHLAR, sides=12)
    c.window(x + 0.4, y, z, 0, 18, 29, color=dark, frame=0.0, out=0.35)
    for side in (-1, 1):
        for k, (u, h) in enumerate(((25, 60), (34, 50), (43, 40))):
            c.box(x + 2.2, y + side * u, 0, 6 - k, 5.6, -8, z + h, stone, ASHLAR, taper=0.92)
            c.box(x + 2.2, y + side * u, 0, 7.4 - k, 7, z + h, z + h + 2.4, stone, ASHLAR)
            c.box(x + 2.2, y + side * u, math.pi / 4, 4, 4, z + h + 2.4, z + h + 8, stone, ASHLAR, taper=0.05)
        for h in (22, 38):
            c.window(x + 0.1, y + side * 29.5, z + h, 0, 3, 7, color=dark, frame=0.5, out=0.4)
            c.window(x + 0.1, y + side * 38.5, z + h - 8, 0, 3, 7, color=dark, frame=0.5, out=0.4)
        dwarf(c, x + 15, y + side * 24, z, 0, 21, stone)
        # One leaf hangs from its hinge, the other lies on the steps.
        if side > 0:
            c.box(x + 4, y + side * 8.4, 0.75, 9, 0.8, z, z + 21, (0.20, 0.19, 0.18), METAL)
    fallen = c.corners(x + 17, y - 7, 0.5, 17, 8.6)
    c.prism(fallen, z, z + 0.9, (0.20, 0.19, 0.18), METAL)
    for k in range(5):
        c.box(*polar(-6 + 3 * k, 0.5, x + 17, y - 7), 0.5, 0.7, 8.8, z + 0.9, z + 1.3, (0.30, 0.25, 0.16), METAL)
    c.stairs(x + 58, y, math.pi, 30, c.at(x + 60, y) - 0.5, z, 32, stone, 22)
    for _ in range(34):
        u, v = c.rng.uniform(4, 74), c.rng.uniform(-34, 34)
        s = c.rng.uniform(0.7, 2.6)
        h = z if u < 25 else c.at(x + u, y + v)
        if abs(v) > 8:
            c.box(x + u, y + v, c.rng.uniform(0, 3), s * 1.5, s, h - 1, h + s * 0.7, c.tint(stone, 0.2), ASHLAR)
    # Broken towers of the old watch flank the road.
    for v, h in ((-62, 26), (58, 18)):
        c.ruin(x + 60, y + v, 0.2, 15, 15, c.at(x + 60, y + v), h, stone, 8, 0.2)
