"""Isengard under Saruman: the Ring of stone, the pits and the tower of Orthanc.

The Two Towers, book III, chapter 8. A great ring-wall of stone like towering cliffs, one
arch hollowed in its southern side, a plain a mile across, slightly hollow, with paved
roads running between pillars to the centre, shafts with domes, and Orthanc: four mighty
piers of many-sided stone welded into one, opening near the top into horns, with a narrow
floor between them five hundred feet above the plain.
The valley without is a waste of weeds and thorns with the stumps of old groves, some acres that
slaves till under the walls, and by the road a black pillar with the White Hand upon it.
"""

import math

import numpy as np

from kit import *

# Half a mile from the midst to the rim.
RING = 800
SOUTH = -math.pi / 2


def build():
    c = City(81)
    noise = c.noise

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r, a = np.hypot(x, y), np.arctan2(y, x)
        bowl = -15 * smooth(RING - 60, 90, r)
        # The wall is a natural rampart that stands out from the mountain on both sides.
        cliff = noise.broken(x, y, 62, 5)
        edge = RING + 15 * noise(x, y, 95) + 6 * noise(x, y, 38)
        rim = smooth(edge - 30, edge - 12, r) * smooth(edge + 46, edge + 18, r)
        gate = smooth(15, 23, np.abs(x)) + (y > 0)
        ring = rim * (50 + 26 * (cliff - 0.5)) * np.clip(gate, 0, 1)
        # Methedras behind, with the valley open to the south.
        out = np.maximum(0, r - RING - 50 - 70 * noise(x, y, 170))
        north = smooth(-0.55, 0.35, np.sin(a) + 0.35 * np.abs(np.cos(a)))
        peaks = out * north * (0.62 + 0.75 * noise.broken(x, y, 340, 6)) + 70 * north * smooth(0, 90, out) * noise.broken(x, y, 120, 4)
        flat = 1.2 * noise.soft(x, y, 90) + 1.6 * (1 - north) * noise.soft(x, y, 200)
        river, _ = gap(x, y, ISEN)
        return carve(flat + bowl + ring + peaks, river, -4.5, 14, 26)

    spokes = [SOUTH + k * TAU / 8 for k in range(8)]
    circles = (130, 290, 450, 610)

    def extra(x, y, z, slope):
        r, a = np.hypot(x, y), np.arctan2(y, x)
        within = smooth(RING - 8, RING - 22, r)
        # No green thing grows inside the ring.
        yield within, (0.128, 0.110, 0.088), GRASS
        yield within * smooth(-0.5, 0.4, noise(x, y, 46) + 0.5 * noise(x, y, 15)) * 0.8, (0.098, 0.084, 0.068), GRASS
        yield within * smooth(0.35, 0.6, noise(x, y, 30)) * 0.7, (0.07, 0.065, 0.06), GRASS
        river, _ = gap(x, y, ISEN)
        yield smooth(24, 14, river), (0.26, 0.24, 0.20), GRASS
        waste = smooth(RING + 20, RING + 70, r) * smooth(0.25, -0.35, np.sin(a))
        yield waste * (0.55 + 0.4 * smooth(-0.3, 0.4, noise(x, y, 70))), (0.150, 0.130, 0.068), GRASS
        for u, v, l, w, turn in FIELDS:
            du, dv = x - u, y - v
            p, q = du * math.cos(turn) + dv * math.sin(turn), dv * math.cos(turn) - du * math.sin(turn)
            yield 0.85 * smooth(l / 2 + 4, l / 2 - 6, np.abs(p)) * smooth(w / 2 + 4, w / 2 - 6, np.abs(q)), (0.125, 0.088, 0.055), GRASS

    far = np.concatenate([np.arange(-2600, -930, 60), np.arange(-930, 931, 12.4), np.arange(985, 2600, 60)])
    c.ground(far, far, height, c.land((0.13, 0.15, 0.055), (0.21, 0.20, 0.185), snow=640, extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.river(ISEN, 24, -2.6)

    paving = (0.20, 0.19, 0.175)
    for k, a in enumerate(spokes):
        end = 2500 if k == 0 else RING - 20
        c.road([polar(q, a) for q in np.arange(52, end, 9)], 14 if k == 0 else 9, paving, lift=0.35)
        for q in np.arange(78, RING - 30, 26):
            with c.spare(k % 2 == 1):
                for side in (-1, 1):
                    x, y = polar(q, a + side * (10 if k == 0 else 7) / q)
                    z = c.at(x, y)
                    # Pillars of marble by the southern road, of copper and iron elsewhere, joined by chains.
                    if k % 2 == 0:
                        c.lathe(x, y, [(1.0, z - 1), (1.0, z + 0.7), (0.62, z + 1.1), (0.55, z + 6.2), (0.85, z + 6.8), (0.85, z + 7.3), (0, z + 7.5)], (0.36, 0.35, 0.33), ASHLAR, 8)
                    else:
                        c.lathe(x, y, [(0.8, z - 1), (0.42, z + 0.6), (0.36, z + 5.6), (0.6, z + 6.2), (0, z + 7)], (0.17, 0.085, 0.045), METAL, 7)
        for q in np.arange(78, RING - 56, 26):
            with c.spare():
                for side in (-1, 1):
                    ends = [polar(p, a + side * (10 if k == 0 else 7) / p) for p in (q, q + 26)]
                    t = np.linspace(0, 1, 7)
                    x, y = (ends[0][i] + (ends[1][i] - ends[0][i]) * t for i in (0, 1))
                    z = c.height(x, y) + 5.4 - 6 * t * (1 - t)
                    c.surface(np.stack([np.column_stack([x, y, z]), np.column_stack([x, y, z + 0.22])]), (0.06, 0.05, 0.045), METAL)
                    c.surface(np.stack([np.column_stack([x, y, z]), np.column_stack([x, y, z + 0.22])])[:, ::-1], (0.06, 0.05, 0.045), METAL)
    for r in circles:
        c.road(arc(r, 0, TAU, 10), 8, paving, lift=0.3)

    works(c, spokes, circles)
    wall(c)
    orthanc(c)
    clear = lambda x, y: math.hypot(x, y) > RING + 60 and c.at(x, y) < 480 and noise(x, y, 80) > -0.25 and abs(x) > 18 and gap(x, y, ISEN)[0] > 22 and (y > 200 or c.at(x, y) > 80)
    valley(c)
    c.spread(2600, (-1700, 1700, -1500, 1700), clear, (3.4, 6.5), 0.8, steep=1.0)
    c.reach = 26
    return c


ISEN = spline([(-1180, 1700), (-1060, 1000), (-985, 480), (-1010, 0), (-960, -420), (-800, -800), (-560, -1150), (-440, -1750), (-500, -2600)], 18)


# Tilled acres below the southern wall: middle, length, breadth and turn.
FIELDS = ((160, -1010, 170, 90, 0.1), (370, -970, 150, 96, 0.25), (210, -1140, 190, 84, 0.06), (-150, -1010, 130, 90, -0.12), (-160, -1135, 150, 80, -0.05), (440, -1100, 140, 90, 0.3), (640, -920, 150, 90, 0.5), (-370, -1000, 140, 84, -0.3))


def valley(c):
    """Nan Curunir laid waste, and the pillar of the White Hand."""
    rng = c.rng
    tilled = lambda x, y: any(math.hypot(x - u, y - v) < l * 0.55 for u, v, l, *_ in FIELDS)
    for u, v, l, w, turn in FIELDS:
        for k in np.arange(-w / 2 + 5, w / 2 - 3, 6.5):
            # Meagre rows under the plough.
            row = [polar(k, turn + math.pi / 2, *polar(d, turn, u, v)) for d in np.linspace(-l / 2 + 5, l / 2 - 5, 9)]
            c.road(row, 2.2, (0.10, 0.115, 0.045) if rng.random() < 0.6 else (0.095, 0.065, 0.042), GRASS, lift=0.35)
        for k in range(2):
            x, y = polar(l * 0.5 + 9, turn + rng.uniform(-0.3, 0.3) + k * math.pi, u, v)
            if abs(x) > 16:
                c.house(x, y, turn + rng.uniform(-0.3, 0.3), 8, 5, c.at(x, y), 2.3, 2.4, (0.14, 0.12, 0.085), np.asarray(OAK) * 1.2, TIMBER, windows=False, chimney=0)
    for _ in range(2600):
        x, y = rng.uniform(-1100, 1100), rng.uniform(-1900, -820)
        if math.hypot(x, y) < RING + 50 or abs(x) < 16 or gap(x, y, ISEN)[0] < 18 or tilled(x, y) or c.at(x, y) > 80:
            continue
        z = c.at(x, y)
        if c.noise(x, y, 110) > 0.05 and rng.random() < 0.6:
            # Burned and axe-hewn stumps of ancient groves.
            r, h = rng.uniform(0.6, 1.4), rng.uniform(0.6, 1.8)
            burnt = rng.random() < 0.4
            c.lathe(x, y, [(r * 1.5, z - 0.4), (r, z + 0.4), (r * 0.9, z + h), (0, z + h + 0.1)], (0.045, 0.038, 0.034) if burnt else np.asarray(OAK) * 1.5, TIMBER, 7)
        else:
            c.blob(x, y, z, rng.uniform(0.9, 2.6), ((0.10, 0.095, 0.045), (0.085, 0.10, 0.04), (0.13, 0.105, 0.055))[rng.integers(3)], LEAVES, 0.55, 0.4, 3, 6, base=0)
    # The pillar, black, and the long white hand whose finger points north.
    x, y = 19.0, -1420.0
    z = c.at(x, y)
    black, white = (0.035, 0.035, 0.038), (0.50, 0.49, 0.46)
    c.lathe(x, y, [(3.6, z - 1), (3.6, z + 0.8), (2.6, z + 0.8), (2.6, z + 1.6), (1.5, z + 1.9), (1.15, z + 12), (2.3, z + 12.6), (2.3, z + 13.3), (0, z + 13.3)], black, BASALT, 8, flat=True)
    y += 0.8
    h = z + 13.2
    c.tube([(x, y - 1.6, h - 0.6), (x, y - 1.4, h + 1.2), (x, y - 0.5, h + 2.4)], 0.78, white, PLASTER, 10, 0.86)
    c.blob(x, y - 0.3, h + 2.6, 1.0, white, PLASTER, 1.05, 0.02, 6, 11)
    for k in range(4):
        c.tube([(x, y - 0.7, h + 2.7 - 0.2 * k), (x, y + 0.4, h + 3.3 - 0.45 * k), (x, y + 1.5, h + 3.5 - 0.6 * k)], 0.62, white, PLASTER, 9, 0.46)
    fingers = [[(0, 1.2, 3.5), (0, 3.2, 3.75), (0, 5.4, 3.7)]]
    fingers += [[(0, 1.3, 2.9 - 0.62 * k), (0, 2.5 - 0.2 * k, 2.95 - 0.62 * k), (-0.7, 2.5 - 0.2 * k, 2.6 - 0.62 * k), (-0.95, 1.5, 2.5 - 0.62 * k)] for k in range(3)]
    fingers += [[(-0.4, 0.2, 3.7), (-0.6, 1.0, 4.6), (-0.6, 1.9, 5.2)]]
    for n, line in enumerate(fingers):
        line = [(x + u, y + v, h + w) for u, v, w in line]
        c.tube(line, 0.42, white, PLASTER, 8, 0.27)
        if n in (0, 4):
            # A nearer look shows that the nails are red.
            u, v, w = line[-1]
            c.blob(u, v - 0.1, w + 0.12, 0.3, (0.42, 0.03, 0.02), PLASTER, 0.8, 0.02, 4, 8)
    for _ in range(26):
        b, d = rng.uniform(0, TAU), rng.uniform(3.8, 12)
        u, v = polar(d, b, x, y)
        if u > 8:
            c.blob(u, v, c.at(u, v), rng.uniform(0.5, 1.3), (0.10, 0.10, 0.045), LEAVES, 0.6, 0.4, 3, 6, base=0)


def reek(c, x, y, z, wide, tone, dense):
    """Smoke or steam of one vent, bent by the wind from the vale."""
    t = np.linspace(0, 1, 9)
    c.smoke(np.column_stack([x + 34 * t**1.5, y + 13 * t**1.4, z + 46 * t**0.9]), wide * (0.8 + 4.2 * t), tone, dense, 3)


def works(c, spokes, circles):
    """Shafts, vents, forges and the houses of the soldiers."""
    rng = c.rng
    on_road = lambda x, y, d: min(min(away(math.atan2(y, x), a) for a in spokes) * math.hypot(x, y), min(abs(math.hypot(x, y) - r) for r in circles)) < d
    placed = []
    def free(x, y, d):
        return not on_road(x, y, d + 7) and all(math.hypot(x - u, y - v) > d + w for u, v, w in placed)
    iron, brick = (0.085, 0.075, 0.07), (0.17, 0.155, 0.14)
    for _ in range(2600):
        r, a = (RING - 60) * math.sqrt(rng.uniform(0.012, 1)), rng.uniform(0, TAU)
        x, y = polar(r, a)
        size = rng.uniform(8, 16)
        if len(placed) >= 170 or not free(x, y, size + 3):
            continue
        placed.append((x, y, size + 2))
        z = c.at(x, y)
        pick = rng.random()
        if pick < 0.42:
            # An open shaft with a kerb, a glow from the forges below and spoil round it.
            c.lathe(x, y, [(size * 1.5, z - 0.6), (size * 1.12, z + 1.5), (size, z + 1.5)], (0.10, 0.09, 0.08), ROCK, 20)
            c.lathe(x, y, [(size * 0.86, z + 0.35), (size, z + 1.5)][::-1], (0.05, 0.045, 0.04), ROCK, 20)
            c.lathe(x, y, [(size * 0.98, z + 0.45), (size * 0.6, z + 0.42)], (0.035, 0.03, 0.028), BASALT, 20)
            c.lathe(x, y, [(size * 0.6, z + 0.44), (0, z + 0.44)], (0.62, 0.13, 0.02), GLOW, 20)
            if len(placed) % 2:
                # Vapour steams from the vents, lit from beneath.
                reek(c, x, y, z + 3, size * 0.55, (0.30, 0.22, 0.17), 0.30)
            for k in range(3):
                b = rng.uniform(0, TAU)
                u, v = polar(size * 1.2, b, x, y)
                c.box(u, v, b, 1, 1, z, z + 7, OAK, TIMBER)
                c.box(*polar(size * 0.7, b, x, y), b, size * 1.2, 0.5, z + 6.6, z + 7.2, OAK, TIMBER)
                c.box(*polar(size * 0.25, b, x, y), b, 0.12, 0.12, z + 0.5, z + 6.6, iron, METAL)
        elif pick < 0.75:
            # A low stone dome over a shaft, with a vent.
            c.lathe(x, y, [(size, z - 1), (size, z + 2.2), (size * 1.06, z + 2.5)], brick, ASHLAR, 18)
            c.dome(x, y, z + 2.5, size, (0.14, 0.13, 0.125), ASHLAR, 0.62, 18, 4, False)
            c.lathe(x, y, [(1.5, z + 2 + size * 0.55), (1.3, z + size * 0.62 + 6), (1.6, z + size * 0.62 + 6.4), (1.1, z + size * 0.62 + 6.4)], iron, METAL, 10)
            c.lathe(x, y, [(1.15, z + size * 0.62 + 6.2), (0, z + size * 0.62 + 6.2)], (0.5, 0.10, 0.015), GLOW, 10)
            reek(c, x, y, z + size * 0.62 + 7, 1.6, (0.20, 0.19, 0.18), 0.38)
            b = rng.uniform(0, TAU)
            c.window(*polar(size, b, x, y), z, b, 2.2, 2.1, color=iron)
        else:
            # A forge with a wheel and chimneys.
            b = a + math.pi / 2
            c.house(x, y, b, size * 2, size * 1.1, z, 5, 3, (0.10, 0.10, 0.10), brick, ASHLAR, storeys=1, chimney=0)
            for u in (-0.6, 0.55):
                q = polar(u * size, b, *polar(size * 0.42, a, x, y))
                c.lathe(*q, [(1.3, z), (0.85, z + 15), (1.05, z + 15.4), (0.7, z + 15.4)], brick, ASHLAR, 10)
                c.lathe(*q, [(0.75, z + 15.2), (0, z + 15.2)], (0.55, 0.12, 0.015), GLOW, 8)
                reek(c, *q, z + 16, 1.5, (0.045, 0.041, 0.038), 0.7)
            w = polar(-size * 0.62, a, x, y)
            for q in range(12):
                p = q * TAU / 12
                u = polar(4.2 * math.cos(p), b, *w)
                c.box(*u, b, 1.6, 0.7, z + 4.2 + 4.2 * math.sin(p) - 0.8, z + 4.2 + 4.2 * math.sin(p) + 0.8, OAK, TIMBER)
    # Barracks stand in ranks along the ring roads.
    for r, count in ((715, 150), (634, 128), (586, 118), (474, 96), (426, 86), (314, 62), (266, 52), (154, 30)):
        for k in range(count):
            a = k * TAU / count + 0.02
            x, y = polar(r, a)
            if not free(x, y, 5.0) or rng.random() < 0.12:
                continue
            z = c.at(x, y)
            with c.spare(r > 400 and k % 2 == 1):
                c.house(x, y, a + math.pi / 2, rng.uniform(16, 24), 9, z, 4.2, 3.2, (0.105, 0.10, 0.10), brick if rng.random() < 0.6 else np.asarray(OAK) * 1.3, ASHLAR, storeys=1, arched=False, chimney=0.7, sides=(0, 2))
    # Stacks of timber from Fangorn, wagons and stumps of the old gardens.
    with c.spare():
        for _ in range(230):
            x, y = polar(rng.uniform(80, RING - 50), rng.uniform(0, TAU))
            if not free(x, y, 3):
                continue
            z, a = c.at(x, y), rng.uniform(0, 3)
            if rng.random() < 0.5:
                for h, row in enumerate((3, 2, 1)):
                    for k in range(row):
                        u = polar((k - (row - 1) / 2) * 1.0, a + math.pi / 2, x, y)
                        c.box(*u, a, 8, 0.85, z + h * 0.8, z + h * 0.8 + 0.8, np.asarray(OAK) * rng.uniform(1.2, 2), TIMBER)
            else:
                for k in range(4):
                    u = polar(rng.uniform(1, 6), rng.uniform(0, TAU), x, y)
                    c.lathe(*u, [(0.75, z - 0.4), (0.5, z + 0.7), (0, z + 0.72)], np.asarray(OAK) * 1.5, TIMBER, 7)


def wall(c):
    """Númenórean stonework crowns the natural ring; its one gate is a tunnel."""
    stone = (0.25, 0.24, 0.225)
    ring = np.array(arc(RING, SOUTH + 0.05, SOUTH + TAU - 0.05, 9))
    z = c.height(ring[:, 0], ring[:, 1])
    k = np.exp(-0.5 * (np.arange(-6, 7) / 3) ** 2)
    level = np.convolve(np.pad(z, 6, mode="edge"), k / k.sum(), "valid") + 4
    c.wall(ring, level - 20, level, 11, stone, merlons=3.6, tall=1.6, both=True)
    for t in np.arange(0.22, TAU - 0.1, 0.196):
        x, y = polar(RING, SOUTH + t)
        h = float(np.interp(t, np.linspace(0.05, TAU - 0.05, len(level)), level))
        c.tower(x, y, h - 22, 9, 36, stone, sides=12, windows=2)
    # The gate-house: an arch with doors of iron on both ends; the tunnel grows with the cliff.
    with c.grown(0, -RING, 0, 1.4):
        for q in (RING - 21, RING + 21):
            face = SOUTH if q > RING else SOUTH + math.pi
            c.arch(*polar(q, SOUTH), face, 9, 13, 6, 34, 30, -1.5, stone, door=(0.07, 0.065, 0.06))
            for side in (-1, 1):
                c.tower(*(np.array(polar(q, SOUTH)) + (side * 17, 0)), -4, 8.5, 41, stone, sides=14, windows=2)
        c.box(0, -RING, 0, 34, 42, 14, 29, stone, ASHLAR, top_kind=PAVING)
        for side in (-1, 1):
            c.box(side * 13, -RING, 0, 16, 42, -4, 15, stone)
            c.wall([(side * 17, -RING - 21 * side), (side * 17, -RING + 21 * side)], 27, 29, 1.2, stone, merlons=2.8)
        for side in (-1, 1):
            # The guard-room beside the arch, where two hobbits once feasted.
            c.banner(side * 11, -RING - 27, -1, 16, (0.72, 0.72, 0.70), -1.2, 8)
    burrows(c)


def burrows(c):
    """Chambers and passages with windows are hewn in the inner side of the Ring, so that it is honeycombed."""
    rng = c.rng
    dark = (0.012, 0.011, 0.011)
    for low, count in ((7, 150), (19, 130), (30, 90)):
        for k in range(count):
            a = SOUTH + 0.09 + (TAU - 0.18) * (k + rng.uniform(0.2, 0.8)) / count
            reach = np.arange(RING - 44, RING + 10, 1.0)
            ground = c.height(reach * math.cos(a), reach * math.sin(a))
            floor = c.at(*polar(RING - 52, a))
            above = np.nonzero(ground > floor + low)[0]
            if not len(above) or rng.random() < 0.15:
                continue
            x, y = polar(reach[above[0]] - 1.4, a)
            z, lit = floor + low - 2, rng.random() < 0.3
            tall = 5.5 if low < 10 else 3.4
            with c.spare(k % 2 == 1):
                c.box(*polar(2.2, a, x, y), a, 5.4, 6.4, z - 2.5, z + tall + 1.6, (0.20, 0.19, 0.175), ASHLAR)
                c.window(x, y, z, a + math.pi, 3.4 if low < 10 else 2.2, tall, color=(0.75, 0.30, 0.06) if lit else dark, frame=0.3, out=0.6, glow=lit)


def orthanc(c):
    black = (0.020, 0.021, 0.024)
    z = c.at(0, 0) - 1
    # A broad base of steps, then four piers that lean together and part again as horns.
    c.lathe(0, 0, [(50, z), (50, z + 2.2), (46, z + 2.2), (46, z + 4.2), (42, z + 4.2), (42, z + 6), (0, z + 6)], (0.055, 0.055, 0.06), BASALT, 8, flat=True, turn=math.pi / 8)
    z += 6
    tall = 152
    centre = [(0, 15.5, 14.5), (0.06, 14.2, 13.4), (0.3, 12.2, 11.2), (0.55, 11.0, 9.6), (0.72, 10.8, 9.0), (0.86, 11.6, 8.8), (0.94, 12.8, 8.4), (1.0, 14.0, 7.2)]
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        ts = np.linspace(0, 1, 26)
        off, wide = (np.interp(ts, [q[0] for q in centre], [q[i] for q in centre]) for i in (1, 2))
        rows = []
        sides = 9
        for t, o, w in zip(ts, off, wide):
            x, y = polar(o, a)
            p = [polar(w * (1 + 0.09 * (n % 2)), a + n * TAU / sides, x, y) for n in range(sides + 1)]
            rows.append(np.column_stack([p, np.full(sides + 1, z + tall * t)]))
        c.surface(np.stack(rows), black, BASALT, True, flat=True)
        # Each pier splits into a tall horn and two lesser ones.
        x, y = polar(off[-1], a)
        c.face([(*polar(7.2 * (1 + 0.09 * (n % 2)), a + n * TAU / sides, x, y), z + tall) for n in range(sides)], black, BASALT)
        for turn, reach, high, r in ((0, 3.2, 29, 4.6), (0.75, 5.6, 13, 2.1), (-0.75, 5.6, 13, 2.1)):
            base = np.array([*polar(reach, a + turn, x, y), z + tall - 1])
            rows = []
            for t in np.linspace(0, 1, 7):
                bend = np.array([*polar(high * 0.20 * t * t, a + turn * 0.6), high * t])
                q = base + bend
                w = r * (1 - t) ** 0.8 + 0.02
                rows.append(np.column_stack([[polar(w, a + n * TAU / 5, q[0], q[1]) for n in range(6)], np.full(6, q[2])]))
            c.surface(np.stack(rows), black, BASALT, True, flat=True)
        # Keen edges run up the outer faces like blades.
        for turn in (-0.9, 0.9):
            line = []
            for t, o, w in zip(ts[1:-1:2], off[1:-1:2], wide[1:-1:2]):
                q = polar(o, a)
                line.append([(*polar(w * r_, a + turn + d, *q), z + tall * t) for r_, d in ((1.0, -0.16), (1.2, 0), (1.0, 0.16))])
            c.surface(np.array(line), black, BASALT, flat=True)
        for level in np.linspace(0.12, 0.9, 11):
            o, w = np.interp(level, ts, off), np.interp(level, ts, wide)
            for turn in (-0.35, 0.35):
                if c.rng.random() < 0.8:
                    c.window(*polar(w * 1.03, a + turn, *polar(o, a)), z + tall * level, a + turn, 1.0, 3.4, out=0.4, color=(0.012, 0.012, 0.014), frame=0.0)
    # The narrow floor between the horns, of polished stone cut with signs.
    c.lathe(0, 0, [(13, z + tall - 2.5), (13, z + tall), (0, z + tall)], (0.05, 0.05, 0.055), BASALT, 8, flat=True)
    # The door stands high above the plain at the head of a stair, under a balcony.
    front = SOUTH
    c.stairs(*polar(52, front), front + math.pi, 11, z - 6, z + 8, 30, (0.055, 0.055, 0.06), steps=27)
    c.arch(*polar(21, front), front, 5.5, 9, 7, 13, 15, z + 8, black, BASALT, door=(0.05, 0.05, 0.055))
    c.box(*polar(21, front), front, 9, 15, z - 2, z + 8, black, BASALT)
    c.box(*polar(23, front), front, 12, 16, z + 23, z + 24, black, BASALT)
    p = [polar(d, front + math.pi / 2, *polar(28.6, front)) for d in (-7.6, 7.6)]
    c.wall(p[::-1], z + 23.6, z + 24, 0.8, black, BASALT, merlons=1.6, tall=0.9, batter=0, course=False)
    c.window(*polar(20.5, front), z + 24, front, 3, 6, out=0.5, color=(0.02, 0.02, 0.022), frame=0.3)
