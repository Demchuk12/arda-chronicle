"""Helm's Deep: the Hornburg on its rock, the Deeping Wall and the Dike.

The Two Towers, book III, chapter 7. A gorge between cliffs, a heel of rock with high walls
of ancient stone and a lofty tower, a wall twenty feet high across the gorge with a wide
culvert for the stream, a causeway up to the great gate, a trench and rampart across the
coomb, and the caves behind. Distances are a reconstruction.
"""

import math

import numpy as np

from kit import *

SCALE = 1.75
AXIS = math.radians(138)
UX, UY = math.cos(AXIS), math.sin(AXIS)
HORN = (50 * SCALE, 38 * SCALE)
STONE_ = (0.33, 0.315, 0.285)


def at(p, q):
    """From gorge coordinates: `p` out of the gorge, `q` towards the Hornburg's cliff."""
    return p * UX + q * -UX * 0 + q * 0.669, p * UY + q * 0.743


def build():
    c = City(3019)
    noise = c.noise
    stream = spline([at(p * SCALE, q * SCALE) for p, q in ((-172, 6), (-150, 8), (-110, -8), (-60, 6), (-10, -10), (32, -16), (70, -14), (104, 10), (140, 4), (190, 14), (260, 6), (420, 40), (640, 10))], 5)
    dike = np.array([at((172 + 16 * math.cos(q / 95)) * SCALE, q * SCALE) for q in range(-190, 191, 6)])
    trench = np.array([at((184 + 16 * math.cos(q / 95)) * SCALE, q * SCALE) for q in range(-190, 191, 6)])
    road = spline([at(p, q) for p, q in ((800, 70), (560, 40), (430, 56), (330, 50), (262, 46), (222, 58), (200, 66))], 6)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        u, v = x * UX + y * UY, x * 0.669 + y * 0.743
        half = SCALE * (33 + 8 * np.sin(u / 60)) + 1.15 * np.clip(u - 60, 0, 330) + 34 * smooth(-160, -230, u) * smooth(-325, -280, u)
        over = np.abs(v) + 14 * noise(x, y, 38) + 20 * noise(x, y, 95) - half
        wild = noise.broken(x, y, 95, 5)
        cliff = smooth(0, 17, over) * (62 + 34 * (wild - 0.5)) + np.maximum(0, over - 14) * (0.42 + 0.5 * wild)
        back = -u - 296 + 16 * noise(x, y, 46)
        cliff = np.maximum(cliff, smooth(0, 20, back) * (66 + 34 * (wild - 0.5)) + np.maximum(0, back - 14) * (0.55 + 0.5 * wild))
        cliff *= smooth(620, 330, u + 60 * noise(x, y, 150))
        floor = 2.0 * noise.soft(x, y, 60) + 9 * smooth(190, -110, u) - 0.012 * np.maximum(0, u - 200)
        r = np.hypot(u - HORN[0], v - HORN[1])
        # The Hornrock: a spur thrust out from the northern cliff.
        rock = smooth(67, 55, r + 5 * noise(x, y, 17)) * (31 + 0.8 * noise(x, y, 25))
        spur = smooth(20, 9, np.abs(u - HORN[0] + 14) + 5 * noise(x, y, 20)) * smooth(HORN[1], HORN[1] + 20, v) * 40
        z = np.maximum(np.maximum(floor + cliff * smooth(58, 78, r), rock), np.minimum(spur, 60))
        water, _ = gap(x, y, stream)
        bank, _ = gap(x, y, dike)
        ditch, _ = gap(x, y, trench)
        breach = smooth(12, 20, water) * smooth(9, 15, gap(x, y, road)[0])
        open_ = 1 - smooth(2, 14, cliff)
        z = z + (11 * np.exp(-((bank / 7) ** 2)) - 6 * np.exp(-((ditch / 6) ** 2))) * breach * open_
        z = carve(z, water, np.minimum(z, floor - 2.4), 3.2, 8)
        # Level ground inside the walls of the Hornburg.
        return np.where(r < 51, 31.0, z)

    def extra(x, y, z, slope):
        water, _ = gap(x, y, stream)
        way, _ = gap(x, y, road)
        yield smooth(11, 6, water), (0.25, 0.23, 0.19), GRASS
        yield 0.8 * smooth(6, 3, way), (0.22, 0.18, 0.12), GRASS
        u, v = x * UX + y * UY, x * 0.669 + y * 0.743
        yield 0.6 * smooth(0.1, 0.6, noise(x, y, 26)) * smooth(-300, -80, -np.abs(u)) * 0.7, (0.20, 0.17, 0.10), GRASS

    grid = np.concatenate([np.arange(-1100, -340, 30), np.arange(-340, 341, 6.5), np.arange(370, 1100, 30)])
    c.ground(grid, grid, height, c.land((0.145, 0.165, 0.06), (0.27, 0.26, 0.235), snow=420, extra=extra, steep=(0.5, 0.85)))
    level = np.array([c.at(*p) for p in stream]) + 0.9
    c.river(np.column_stack([stream, np.minimum.accumulate(level)]), 6.2)
    deeping(c)
    hornburg(c)
    caves(c)

    # Tents, wagons and folds of the Westfold folk in the gorge.
    for _ in range(300):
        u, v = c.rng.uniform(-270, 20), c.rng.uniform(-46, 46)
        x, y = at(u, v)
        if gap(x, y, stream)[0] < 10 or c.at(x, y) > 13 or c.rng.random() < 0.55:
            continue
        z, a = c.at(x, y), c.rng.uniform(0, TAU)
        pick = c.rng.random()
        if pick < 0.55:
            c.house(x, y, a, c.rng.uniform(4, 6), 3.4, z, 0.4, 2.3, np.asarray((0.44, 0.38, 0.27)) * c.rng.uniform(0.7, 1.2), (0.4, 0.35, 0.26), PLASTER, PLASTER, windows=False, door=False, chimney=0, eaves=0.1, sunk=0.5)
        else:
            c.box(x, y, a, 3.4, 1.7, z + 0.7, z + 1.5, np.asarray(OAK) * 1.6, TIMBER)
            for p in (-1, 1):
                for q in (-1, 1):
                    c.box(*polar(q * 1.0, a + math.pi / 2, *polar(p * 1.1, a, x, y)), a, 1.0, 0.16, z, z + 1.0, OAK, TIMBER)
    for p, q in ((215, -95), (238, -128), (206, -140), (236, 146), (258, 118), (200, 150)):
        x, y = at(p, q)
        c.house(x, y, c.rng.uniform(0, 3), 13, 8, c.at(x, y), 3, 4.6, (0.28, 0.21, 0.11), np.asarray(OAK) * 1.6, TIMBER, THATCH, storeys=1, arched=False, eaves=0.8)
    clear = lambda x, y: gap(x, y, stream)[0] > 9 and gap(x, y, road)[0] > 8 and math.hypot(x * UX + y * UY - HORN[0], x * 0.669 + y * 0.743 - HORN[1]) > 76 and (c.at(x, y) > 50 or x * UX + y * UY > 250) and gap(x, y, dike)[0] > 14
    c.spread(1700, (-620, 420, -420, 620), lambda x, y: clear(x, y) and noise(x, y, 60) > -0.2, (2.6, 5), 0.9)
    c.reach = 18
    return c


def deeping(c):
    path = [at(p * SCALE, q * SCALE) for p, q in ((40, 16), (36, 4), (32, -14), (32, -34), (36, -58))]
    line = spline(path, 4)
    c.wall(line[::-1], -4, 13.4, 7.5, STONE_, merlons=2.9, tall=1.35, batter=0.09, both=False)
    # The culvert lets the stream out, with an iron grating.
    x, y = at(32.3 * SCALE, -16 * SCALE)
    c.window(*polar(4.7, AXIS, x, y), 0.4, AXIS, 4.4, 3.4, out=0.45, color=(0.02, 0.02, 0.022), frame=0.4)
    c.window(*polar(-3.9, AXIS, x, y), 2.2, AXIS + math.pi, 4.4, 3.0, out=0.25, color=(0.02, 0.02, 0.022), frame=0.4)
    # Stairs go down to the Deep behind the wall.
    for q in (-4, -44):
        x, y = at(29.2 * SCALE, q * SCALE)
        c.stairs(*polar(-15, AXIS - math.pi / 2, x, y), AXIS - math.pi / 2, 3, c.at(x, y), 13.4, 26, STONE_, 30)
    for k, q in enumerate((-32, -52)):
        x, y = at(32.5 * SCALE, q * SCALE)
        c.tower(x, y, -3, 5.4, 21.5, STONE_, sides=14)
        c.banner(x, y, 18.5, 8, (0.09, 0.22, 0.09), AXIS - 1.2, 5)


def hornburg(c):
    x, y = at(*HORN)
    z = 31.0
    # The outer wall follows the rim of the rock.
    ring = [polar(49 + 2.5 * math.sin(3 * a + 1), a, x, y) for a in np.linspace(0, TAU, 73)]
    gate = AXIS - 0.42
    keep = [p for p in ring]
    c.wall(np.array(keep), z - 17, z + 10.5, 5, STONE_, batter=0.10, merlons=3.0, tall=1.4, closed=True)
    for k in range(8):
        a = gate + 0.24 + k * (TAU - 0.48) / 7
        c.tower(*polar(50, a, x, y), z - 18, 6.2, 34, STONE_, sides=14, windows=2)
    # The great gate at the head of the causeway.
    g = polar(51, gate, x, y)
    c.arch(*g, gate, 5.6, 8, 11, 15, 16.5, z, STONE_, door=OAK)
    c.wall([polar(d, gate - math.pi / 2, *polar(5, gate, *g)) for d in (7, -7)], z + 16, z + 16.6, 1.2, STONE_, merlons=2.4, batter=0)
    # The causeway turns down along the rock to the coomb.
    top = polar(56, gate, x, y)
    line = spline([top, polar(66, gate - 0.02, x, y), polar(84, gate - 0.22, x, y), polar(100, gate - 0.42, x, y), polar(122, gate - 0.55, x, y)], 3)
    n = len(line)
    level = np.interp(np.linspace(0, 1, n), [0, 0.12, 1], [z, z - 0.5, c.at(*line[-1]) + 0.3])
    side = np.gradient(line, axis=0)
    side = np.stack([-side[:, 1], side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
    for s in (-1, 1):
        edge = (line + side * s * 4.6)
        order = slice(None) if s < 0 else slice(None, None, -1)
        c.wall(edge[order], level[order] - 32, level[order], 0.9, STONE_, merlons=0, batter=0.03, course=False)
    c.surface(np.stack([np.column_stack([line - side * 4.4, level]), np.column_stack([line + side * 4.4, level])]), (0.27, 0.25, 0.22), PAVING)
    # The court, with stables, a smithy and barracks leaning on the wall.
    c.lathe(x, y, [(48, z + 0.05), (0, z + 0.05)], (0.27, 0.25, 0.22), PAVING, 40)
    for k in range(13):
        a = gate + 0.42 + k * (TAU - 0.84) / 12
        c.house(*polar(41.5, a, x, y), a + math.pi / 2, c.rng.uniform(12, 16), 7.5, z, 4.4, 3.6, SLATE, (0.36, 0.34, 0.30), ASHLAR, hip=0.8 if k % 3 == 0 else 0, sides=(0, 2), arched=False)
    # The inner ring and the lofty tower where the horn of Helm is blown.
    inner = [polar(25, a, x, y) for a in np.linspace(0, TAU, 49)]
    c.wall(np.array(inner), z - 1, z + 15, 3.6, STONE_, batter=0.05, merlons=2.7, tall=1.3, closed=True)
    c.arch(*polar(26, gate, x, y), gate, 4, 6, 6, 9, 17, z, STONE_, door=OAK)
    hall = polar(-7, gate, x, y)
    c.house(*hall, gate + math.pi / 2, 28, 13, z, 13, 7, SLATE, (0.36, 0.34, 0.30), ASHLAR, storeys=3, chimney=1)
    t = polar(7, gate + 2.2, x, y)
    c.lathe(*t, [(10.5, z - 1), (9.6, z + 12), (9.2, z + 46), (10.6, z + 49), (10.6, z + 51)], STONE_, ASHLAR, 10, flat=True)
    c.tower(*t, z + 40, 9.4, 12, STONE_, sides=20, windows=0)
    c.tower(*polar(3.5, gate, *t), z + 45, 4.6, 22, STONE_, sides=14, windows=1)
    for level_ in (10, 19, 28, 37):
        for k in range(5):
            a = k * TAU / 5 + level_ * 0.21
            c.window(*polar(9.35, a, *t), z + level_, a, 1.0, 2.6, out=0.2)
    c.banner(*polar(3.5, gate, *t), z + 67, 14, (0.09, 0.22, 0.09), AXIS - 1.2, 9)
    # A long stair climbs from the Deep to the rear gate.
    a = AXIS + math.pi - 0.62
    c.window(*polar(52.6, a, x, y), z, a, 3, 4.5, color=OAK, frame=0.4, out=1.0)
    foot = polar(92, a, x, y)
    c.stairs(*foot, a + math.pi, 4.6, c.at(*foot), z, 39, STONE_, 60)


def caves(c):
    """Dark mouths of the Glittering Caves at the head of the gorge."""
    face = AXIS
    for p, q, w, h in ((-296, 0, 24, 19), (-268, 52, 13, 11), (-270, -56, 15, 13)):
        x, y = at(p, q)
        d = face - math.atan2(q, 260) * 0.9
        z = c.at(*polar(12, d, x, y)) - 1
        # The mouth stands in a jambs of fallen rock.
        c.window(*polar(3, d, x, y), z, d, w, h, color=(0.006, 0.006, 0.008), frame=0.0)
        for k in range(26):
            t = math.pi * k / 25
            u = polar(w * 0.56 * math.cos(t), d + math.pi / 2, *polar(2, d, x, y))
            r = c.rng.uniform(2.2, 4.4) * h / 15
            c.boulder(*u, r, z + max(0.4, (h - w / 2) * min(1, 3 * math.sin(t)) + w * 0.52 * math.sin(t)), (0.27, 0.26, 0.235))
        for _ in range(7):
            u = polar(c.rng.uniform(-w / 2, w / 2) * 0.8, d + math.pi / 2, *polar(3.6, d, x, y))
            c.lathe(*u, [(0.03, z + h * 0.6), (0.6, z + h * 0.92)], (0.42, 0.40, 0.44), ROCK, 6)
