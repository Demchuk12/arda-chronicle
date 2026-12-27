"""Nargothrond in the gorge of the river Narog.

The Silmarillion, chapters 13, 14, 19 and 21, and Unfinished Tales, Narn i Hin Hurin. Caves in the
steep western shore under the wooded High Faroth, widened by Finrod with help of the dwarves into
deep halls and armouries after the fashion of Menegroth; the stream Ringwil that tumbles headlong
into Narog; the Doors of Felagund and, in the last years, the great bridge that Turin counselled.
The front in the cliff, the terrace, the balconies and the plan of the halls are ours. The halls
stand apart, without their roofs.
"""

import math

import numpy as np

import elven
from kit import *
from lamps import beast, crowd, guard, table
from places.menegroth import lamp, lantern, true_size

WATER_ = -23.0
GOLDEN = (0.62, 0.555, 0.435)
BRONZE = (0.21, 0.175, 0.10)
CRYSTAL = (0.10, 0.30, 0.72)
GREEN_ = (0.045, 0.13, 0.085)
RIVER = spline([(20, 920), (90, 640), (30, 400), (66, 230), (62, 100), (58, 0), (62, -110), (50, -230), (90, -420), (20, -640), (60, -920)], 8)
RINGWIL = spline([(-900, 420), (-640, 330), (-440, 350), (-260, 250), (-130, 205), (-40, 178), (52, 172)], 7)
ROAD = spline([(98, 0), (140, 4), (230, -40), (360, 10), (560, -60), (900, 20)], 8)
HALL = (0.0, -1750.0)
ARMOURY = (0.0, -1860.0)
# The gorge, the hills and the front are drawn small and grow this many times, the halls below them less;
# people, beasts, tables and the wood keep their size.
WIDE = 1.8
DEEP = 1.35
FOLK = 1.95 / WIDE
OAKS = ((0.10, 0.15, 0.04), (0.085, 0.13, 0.04), (0.125, 0.155, 0.045), (0.07, 0.115, 0.04))


def build():
    c = City(495)
    c.proud = 0.12
    noise, rng = c.noise, c.rng

    def shape(x, y):
        river, _ = gap(x, y, RIVER)
        middle = np.interp(y, RIVER[::-1, 1], RIVER[::-1, 0])
        open_ = smooth(120, 76, np.abs(y))
        # The cliff stands back from the water only before the doors.
        cliff = (middle - 34) * (1 - open_) - 3 * open_ + 9 * noise(x, y, 48) * (1 - smooth(74, 50, np.abs(y)))
        # Behind the great arch the rock is cut away.
        cliff = cliff - 17 * smooth(23, 18, np.abs(y))
        e = np.maximum(0, cliff - x)
        wild = noise.broken(x, y, 95, 4)
        # The crag leans close over the doors, so that they read as hewn in it.
        brow = smooth(64, 44, np.abs(y))
        west = (58 + 26 * brow) * (1 - np.exp(-e / (11 - 5.5 * brow))) * (0.84 + 0.34 * wild) + 105 * smooth(25, 460, e) * (0.55 + 0.9 * noise.broken(x, y, 300, 4)) + 14 * (wild - 0.45) * smooth(6, 60, e)
        east = 1.4 + 4.5 * (0.5 + 0.5 * noise.soft(x, y, 130)) * smooth(100, 190, x) + 0.03 * np.maximum(0, x - 150)
        z = np.where(x < middle, west, east)
        stream, _ = gap(x, y, RINGWIL)
        z = z - 13 * smooth(17, 5, stream) * smooth(0, 14, z)
        bank = 11 + 5 * noise(x, y, 40) * smooth(60, 90, np.abs(y))
        return np.where(river < 60, carve(z, river, WATER_ - 3, 13, bank), z)

    height = lambda x, y: WIDE * shape(np.asarray(x, float) / WIDE, np.asarray(y, float) / WIDE)

    def extra(x, y, z, slope):
        x, y, z = x / WIDE, y / WIDE, z / WIDE
        yield 0.8 * smooth(0.42, 0.24, slope) * smooth(80, 70, np.abs(y)) * smooth(36, 30, x) * smooth(-6, 0, x), (0.43, 0.40, 0.33), PAVING
        yield 0.5 * smooth(0.1, 0.6, noise(x, y, 24)) * smooth(0.5, 0.9, slope) * smooth(-4, 8, z), (0.11, 0.14, 0.05), GRASS
        yield 0.35 * smooth(0, 0.6, noise(x, y, 60)) * smooth(110, 170, x), (0.24, 0.22, 0.085), GRASS

    fine = np.arange(-84, 121, 3.2)
    xs = np.concatenate([np.arange(-920, -400, 40), np.arange(-400, -90, 13), fine, np.arange(130, 400, 18), np.arange(410, 930, 40)])
    ys = np.concatenate([np.arange(-920, -260, 40), np.arange(-250, -176, 9), np.arange(-172, 235, 3.8), np.arange(244, 420, 16), np.arange(430, 930, 40)])
    c.ground(xs * WIDE, ys * WIDE, height, c.land((0.13, 0.155, 0.05), (0.33, 0.30, 0.245), extra=extra, steep=(0.7, 1.15)))
    with c.grown(0, 0, 0, WIDE):
        c.river(np.column_stack([RIVER, np.full(len(RIVER), WATER_)]), 32, color=(0.04, 0.085, 0.085))
        for k in range(4, len(RIVER) - 14, 11):
            n = int(rng.integers(4, 8))
            side = np.gradient(RIVER[k : k + n], axis=0)
            side = np.stack([side[:, 1], -side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
            p = RIVER[k : k + n] + side * rng.uniform(-10, 10)
            c.river(np.column_stack([p, np.full(n, WATER_ + 0.14)]), 0.1 + rng.uniform(0.8, 3) * np.sin(np.linspace(0, math.pi, n)) ** 0.7, color=(0.36, 0.43, 0.43), kind=FALLS)
        c.road(ROAD, 5, (0.38, 0.34, 0.26), lift=0.3)
        # Ringwil runs quiet through the hills, then leaps down the wall of the gorge.
        brink = int(np.argmax(RINGWIL[:, 0] > -60))
        bed = np.minimum.accumulate(shape(RINGWIL[:, 0], RINGWIL[:, 1]))
        c.river(np.column_stack([RINGWIL[: brink + 1], bed[: brink + 1] + 1.5]), 11, color=(0.05, 0.10, 0.095))
        c.fall(RINGWIL[brink - 1 :], 12, lift=2.2)
        c.fall(RINGWIL[brink + 1 :] + (0, 4), 5, lift=3.0)

        doors(c)
        balconies(c)
        life(c)
        for _ in range(170):
            k = rng.integers(4, len(RIVER) - 4)
            x, y = RIVER[k] + rng.normal(0, 11, 2)
            if abs(y) > 10:
                c.boulder(x, y, rng.uniform(0.9, 3.4), WATER_ - 0.4, (0.32, 0.295, 0.245))

    def clear(x, y):
        x, y = x / WIDE, y / WIDE
        if gap(x, y, RIVER)[0] < 26 or gap(x, y, RINGWIL)[0] < 10 or gap(x, y, ROAD)[0] < 9:
            return False
        return not (-26 < x < 125 and abs(y) < 92)

    for count, reach, size, detail in ((2700, 330 * WIDE, (5, 9), 0), (3300, 900 * WIDE, (13, 20), -1)):
        for _ in range(count):
            x, y = rng.uniform(-reach, reach, 2)
            if not clear(x, y) or (detail < 0 and max(abs(x), abs(y)) < 325 * WIDE):
                continue
            # Thick woods on the Faroth, open grass of the Guarded Plain in the east.
            if x > 60 * WIDE and noise(x, y, 150) < 0.42:
                continue
            z = c.at(x, y)
            if abs(c.at(x + 3, y) - z) + abs(c.at(x, y + 3) - z) > 5:
                continue
            pine = x < 0 and rng.random() < 0.22
            c.tree(x, y, rng.uniform(*size) * (0.75 if pine else 1), z - 0.4, PINE if pine else OAKS[rng.integers(4)], pine, detail=detail)
    with c.grown(*HALL, 0, DEEP):
        hall(c)
        feast(c)
    with c.grown(*ARMOURY, 0, DEEP):
        armoury(c)
        smiths(c)
    c.reach = 18
    return c


def pylon(c, x, y, z, h, w=4.0):
    """A tapering pillar hewn from the rock, with a crystal lamp in a crown of leaves."""
    c.lathe(x, y, [(w * 0.85, z - 24), (w * 0.8, z), (w * 0.62, z + 2), (w * 0.42, z + h * 0.8), (w * 0.62, z + h)], GOLDEN, ASHLAR, 8, flat=True, turn=math.pi / 8)
    c.lathe(x, y, [(w * 0.62, z + h), (0, z + h)], GOLDEN, PAVING, 8, turn=math.pi / 8)
    for k in range(4):
        a = k * TAU / 4
        elven.slab(c, *polar(w * 0.5, a, x, y), z + h - 0.3, a, elven.leaf(w * 0.30, w * 1.35), w * 0.1, GOLDEN)
    c.blob(x, y, z + h + w * 0.42, w * 0.30, CRYSTAL, GLOW, 1.5, 0, 4, 6, base=-1)
    elven.spire(c, x, y, z + h + w * 1.15, w * 0.5, BRONZE, 2.0, sides=8, petals=0, trim=GOLDEN)
    for k in range(4):
        a = (k + 0.5) * TAU / 4
        c.tube([(*polar(w * 0.44, a, x, y), z + h - 0.2), (*polar(w * 0.44, a, x, y), z + h + w * 1.15)], w * 0.05, GOLDEN, PLASTER, 5)


def great_door(c, bronze):
    """One mighty arch in the living rock, ring within ring, between two carved trees.

    Over the leaves hang a harp and a torch, the device that Tolkien drew for Finrod Felagund.
    """
    rock, dim = (0.42, 0.375, 0.295), np.asarray(GOLDEN) * 0.62
    wide, tall = 50, 52
    put = lambda u, v, h: (v, u, h)
    for k in range(5):
        # Five rings go back into the cliff, plain and carved in turn.
        w, h, d = 38 - 5 * k, 42 - 3 * k, 3.2
        c.arch(2.2 - 2.4 * k, 0, 0, w, h, d, wide - 4 * k, tall - 2.5 * k, 0, np.asarray(rock if k == 0 else GOLDEN) * (1.04 - 0.06 * k), ROCK if k == 0 else ASHLAR, sides=18)
        r = w / 2 + 0.9
        t = np.linspace(0, math.pi, 25)
        c.tube([put(r, 3.9 - 2.4 * k, 0), *(put(r * math.cos(q), 3.9 - 2.4 * k, h - w / 2 + r * math.sin(q)) for q in t), put(-r, 3.9 - 2.4 * k, 0)], 0.42, GOLDEN if k % 2 else elven.GILT, PLASTER if k % 2 else METAL, 6)
    back = -9.6
    c.box(back - 6, 0, 0, 12, 34, -5, 40, GOLDEN, ASHLAR)
    c.window(back, 0, 0, 0, 12.4, 15.0, color=(0.02, 0.02, 0.022), frame=0.0, pointed=True)
    elven.gate(c, back + 0.8, 0, 0, 0, 12.6, 15.4, 1.8, np.asarray(GOLDEN) * 1.05)
    for side in (-1, 1):
        # The leaves of the doors stand open; lamps burn beside them.
        c.box(back + 3.0, side * 6.6, side * 0.16, 5.4, 0.5, 0, 10.4, bronze, METAL)
        for h in (3, 6, 9):
            c.box(back + 3.0, side * 6.3, side * 0.16, 5.5, 0.4, h, h + 0.5, elven.GILT, METAL)
        lantern(c, back + 7, side * 8.3, 0, 5.4, 0.8, CRYSTAL)
        # A tree of stone on either side holds up the brow with its boughs.
        y = side * 23.5
        trunk = [(5.0, y, -3), (4.6, y, 6), (4.9, y - side * 0.8, 16), (4.6, y - side * 0.2, 27), (4.4, y - side * 1.4, 36)]
        c.tube(spline(trunk, 1.6), 2.0, GOLDEN, PLASTER, 9, 1.2)
        for k in range(5):
            a = side * (0.5 + 0.1 * k)
            c.tube([(4.8, y, -1), (6.2 + 0.6 * math.cos(k), y + 1.5 * (k - 2), -0.6), (7.6, y + 2.4 * (k - 2), -1.4)], 0.8, GOLDEN, PLASTER, 5, 0.3)
        for k, (h, reach, rise) in enumerate(((24, 9, 13), (28, 15, 15), (32, 20, 14), (20, 5, 13), (30, -5, 12), (25, -6, 9))):
            t = np.linspace(0, 1, 8)
            bough = np.column_stack([4.7 + 0.5 * np.sin(t * math.pi), y - side * (0.8 + reach * t), h + rise * np.sin(t * math.pi / 2)])
            c.tube(bough, 0.8, GOLDEN, PLASTER, 6, 0.22)
            for q in bough[3:]:
                for turn in (-1, 1):
                    # Gilded leaves lie along the boughs.
                    elven.slab(c, q[0] + 0.5, q[1] + turn * 0.7, q[2] + (0.2 if turn > 0 else -1.9), 0, elven.leaf(0.55, 2.0), 0.2, elven.GILT, METAL)
    # Harp and torch over the doors.
    x, z = back + 1.4, 22.2
    gilt = (0.66, 0.50, 0.17)
    with c.grown(x, 0, z, 0.72):
        t = np.linspace(0, 1, 14)
        c.tube([(x, 1.2 - 5.6 * q + 2.2 * math.sin(q * math.pi), z + 7.4 * q ** 1.5) for q in t], 0.42, gilt, METAL, 6)
        c.tube([(x, 1.2 + 0.5 * math.sin(q * math.pi), z + 7.6 * q) for q in t], 0.36, gilt, METAL, 6)
        c.tube([(x, 1.2 - 5.6 * q, z + 7.6 - 0.2 * q + 1.0 * math.sin(q * TAU)) for q in t], 0.36, gilt, METAL, 6)
        for k in range(1, 9):
            q = k / 9
            c.tube([(x, 1.2 - 5.6 * q + 2.2 * math.sin(q * math.pi), z + 7.4 * q ** 1.5), (x, 1.2 - 5.6 * q, z + 7.6 - 0.2 * q + 1.0 * math.sin(q * TAU))], 0.07, gilt, METAL, 4)
        c.tube([(x, 4.0, z), (x, 4.0, z + 5)], 0.4, gilt, METAL, 6, 0.75)
        c.blob(x + 0.4, 4.0, z + 6.2, 1.1, (0.75, 0.32, 0.06), GLOW, 1.6, 0, 4, 7)
    # Windows of the upper halls look out of the rock over the arch.
    for u in (-15, -9, 9, 15):
        c.window(3.9, u, 45.4 - 0.22 * abs(u), 0, 2.0, 4.2, color=(0.62, 0.38, 0.12), frame=0.22, out=0.3, pointed=True, glow=True)


def doors(c):
    """The Doors of Felagund, their terrace over the gorge and the bridge."""
    bronze = (0.34, 0.25, 0.11)
    great_door(c, bronze)
    for side in (-1, 1):
        # Lesser doors on both sides, set back under the crag.
        elven.front(c, -3.5, side * 50, 0, 0, 30, 29, (7, 11.5), GOLDEN, leafs=bronze, deep=24, bays=2, lit=(0.62, 0.38, 0.12))
        pylon(c, 2.5, side * 30.5, 0, 46, 5.4)
        pylon(c, 1, side * 69, 0, 30, 4.4)
        pylon(c, 30, side * 10.5, 0, 13, 3.0)
        pylon(c, 31, side * 60, 0, 10, 2.6)
    edge = [(33, -72), (33, -40), (35.5, -20), (36, 0), (35.5, 20), (33, 40), (33, 72)]
    c.prism([(4, -72), *edge, (4, 72)], WATER_ - 3, 0.25, GOLDEN, ASHLAR, top_color=(0.46, 0.425, 0.345), top_kind=PAVING)
    for side in (-1, 1):
        line = dense([p for p in edge if p[1] * side > 5] + ([] if side > 0 else []), 6)
        if side < 0:
            line = np.vstack([line, [(36, -6.5)]])
        else:
            line = np.vstack([[(36, 6.5)], line])
        elven.rail(c, line, 0.25, GOLDEN)
        for k in range(6):
            y = side * (13 + 10.5 * k)
            x = float(np.interp(abs(y), (0, 20, 40, 72), (36, 35.5, 33, 33)))
            c.window(x, y, WATER_ + 7, 0, 6, 13, color=np.asarray(GOLDEN) * 0.6, frame=0.2, out=0.45, pointed=True)
        # Clipped trees and a long pool lighten the terrace.
        c.box(20, side * 34, NORTH_, 22, 5.5, 0, 0.9, GOLDEN, ASHLAR, top_color=(0.05, 0.12, 0.12), top_kind=WATER)
        for v in (18, 50):
            c.tree(22, side * v, 2.8, 0.2, OAKS[2], tall=1.25, detail=2)
    # The bridge that opened the hidden city to its foes.
    c.bridge((36, 0, 0.25), (100, 0, 1.6), 11, 2.0, GOLDEN, 3, 1.6, 0, foot=WATER_ - 4, pier=5)
    t = np.linspace(0, 1, 13)
    for side in (-1, 1):
        line = np.column_stack([36 + 64 * t, np.full(13, side * 5.2)])
        level = 0.25 + 1.35 * t + 1.6 * np.sin(math.pi * t)
        elven.rail(c, line[::-side], level[::-side], GOLDEN)
        for u in (1 / 3, 2 / 3):
            q = 36 + 64 * u
            c.lathe(q, side * 6.4, [(2.4, WATER_ - 4), (1.9, WATER_ + 12), (1.8, 0.5), (2.2, 2.4), (0, 2.4)], GOLDEN, ASHLAR, 8, flat=True)
            lantern(c, q, side * 6.4, 2.4, 4.2, 0.6, CRYSTAL)
        pylon(c, 103, side * 10, 1.6, 17, 3.8)
    elven.gate(c, 102, 0, 1.6, 0, 9.5, 14, 2.2, GOLDEN)


NORTH_ = math.pi / 2


ROBES = ((0.10, 0.24, 0.15), (0.52, 0.42, 0.20), (0.56, 0.54, 0.47), (0.12, 0.17, 0.32), (0.34, 0.12, 0.09), (0.30, 0.32, 0.30))


def sentry(c, x, y, z, a, times=WIDE):
    with true_size(c, x, y, z, times):
        guard(c, x, y, z, a, GREEN_)


def life(c):
    """The people of Finrod before the doors, on the bridge and on the road."""
    rng = np.random.default_rng(76)
    spots = [(rng.uniform(7, 15), rng.choice((-1, 1)) * rng.uniform(4, 66), rng.uniform(0, TAU), 0.3) for _ in range(130)]
    spots += [(rng.uniform(25, 31.5), rng.choice((-1, 1)) * rng.uniform(14, 56), rng.uniform(0, TAU), 0.3) for _ in range(60)]
    for _ in range(60):
        t = rng.random()
        spots.append((36 + 64 * t, rng.uniform(-3.8, 3.8), rng.choice((0, math.pi)), 0.35 + 1.35 * t + 1.6 * math.sin(math.pi * t)))
    for _ in range(50):
        k = rng.integers(3, len(ROAD) - 14)
        q = ROAD[k] + rng.uniform(-1.8, 1.8, 2)
        spots.append((*q, rng.choice((0, math.pi)), c.at(*q) + 0.2))
    crowd(c, rng, spots, ROBES, FOLK)
    for s in (-1, 1):
        for k in range(7):
            sentry(c, 5.5 + 2.4 * k, s * 6.6, 0.3, -s * NORTH_)
        for k in range(5):
            sentry(c, 106 + 2.4 * k, s * 5.4, c.at(106 + 2.4 * k, s * 5.4), 0)
    for x, y, a in ((126, 14, 2.8), (129, 16, 3.4), (134, -12, 2.6), (137, -14, 3.0), (150, 22, 1.0), (154, 25, 0.4), (147, 28, 5.0), (160, 20, 2.0), (158, 30, 0.9)):
        beast(c, x, y, c.at(x, y), a, 1.65 / WIDE, "horse", rng, c.tint(((0.30, 0.19, 0.10), (0.52, 0.49, 0.43), (0.12, 0.08, 0.05))[rng.integers(3)], 0.15))


def feast(c):
    """Long tables stand in the side aisles, and people talk along the nave."""
    rng = np.random.default_rng(78)
    spots = []
    X, Y = HALL
    for s in (-1, 1):
        for k, u in enumerate((-37, -7.4, 22.3, 51.5)):
            x, y = X + u, Y + s * 14
            with true_size(c, x, y, 0.06, DEEP):
                table(c, x, y, 0, 14, 0.06, rng, ((0.52, 0.50, 0.42), (0.10, 0.20, 0.14))[k % 2])
            for v in (-1, 1):
                for m in np.linspace(-6, 6, 8) / DEEP:
                    if rng.random() < 0.8:
                        spots.append((x + m, y + v * 1.75 / DEEP, -v * NORTH_, 0.06 - 0.48 / DEEP))
        for _ in range(50):
            spots.append((X + rng.uniform(-42, 58), Y + s * rng.uniform(4.5, 9.6), rng.uniform(0, TAU), 0.12))
        for k in range(3):
            sentry(c, X - 45 + 0.5 * k, Y + s * (9.4 + 2.4 * k), 0.06, 0, DEEP)
    crowd(c, rng, spots, ROBES, 1.95 / DEEP)


def smiths(c):
    X, Y = ARMOURY
    spots = [(X + u, Y + v, a, 0.08) for u, v, a in ((-12, 2.6, -1.5), (-6, -2.6, 1.6), (9, 2.7, -1.6), (13, -2.6, 1.4), (22, 1.0, 3.1), (-20, 4.6, 1.2), (-1, 1.4, 0.4), (3, -1.8, 2.2), (17, 2.4, -2.2))]
    crowd(c, np.random.default_rng(79), spots, ROBES, 1.95 / DEEP)


def balconies(c):
    """Galleries run along the wall of the gorge in tiers, and lit balconies look out between them."""
    spot = lambda u, v: (v, u)
    taken = [(0, 28, 34), *((s * y, z, r) for s in (-1, 1) for y, z, r in ((50, 16, 21), (69, 16, 10), (30, 30, 10))), *((172, z, 15) for z in (-10, 5, 20, 35, 50))]
    for low, high, z, h in ((-26, 26, 60, 5.4), (38, 66, 44, 5.0), (-66, -38, 44, 5.0), (78, 146, 27, 5.0), (-150, -78, 27, 5.0), (72, 122, 44, 4.8), (-132, -72, 46, 4.8), (80, 128, 9, 4.6), (-138, -80, 9, 4.6)):
        path = elven.brink(c, np.linspace(low, high, max(3, round((high - low) / 9))), z, spot)
        if path:
            elven.gallery(c, path[::-1], z, h, 3.0, GOLDEN, lit=(0.62, 0.38, 0.12))
            taken += [(q[1], z + 2, 11) for q in path]
    rng = np.random.default_rng(80)
    for _ in range(600):
        y, z = rng.uniform(-190, 215), rng.uniform(-8, 78)
        if any(math.hypot(y - u, z - v) < m for u, v, m in taken):
            continue
        xs = np.arange(60, -140, -1.0)
        above = np.nonzero(c.height(xs, np.full(len(xs), y)) > z)[0]
        # A balcony needs a steep face under it and over it.
        if not len(above) or c.at(xs[above[0]] - 7, y) < z + 6:
            continue
        elven.loggia(c, xs[above[0]] + 1.2, y, z, 0, rng.uniform(4.4, 6.4), rng.uniform(4.2, 5.6), GOLDEN, deep=14, lit=(0.62, 0.38, 0.12))
        taken.append((y, z, 12))


# The halls

WALL = (0.30, 0.275, 0.225)
MARBLE = (0.55, 0.52, 0.45)


def column(c, x, y, z, h, r):
    """A fluted pillar that opens at the top like a bud."""
    a = np.linspace(0, TAU, 33)
    rows = []
    for t, q, flute in ((0, 1.75, 0), (0.03, 1.7, 0), (0.05, 1.15, 0.0), (0.07, 1.0, 0.07), (0.80, 0.86, 0.07), (0.84, 0.95, 0.0), (0.93, 1.35, 0.05), (1.0, 2.1, 0.08)):
        k = r * q * (1 + flute * np.cos(8 * a))
        rows.append(np.column_stack([x + k * np.cos(a), y + k * np.sin(a), np.full(33, z + t * h)]))
    c.surface(np.stack(rows), MARBLE, PLASTER, True)
    for t, q in ((0.80, 0.98), (0.045, 1.3)):
        c.lathe(x, y, [(r * q, z + t * h), (r * q * 1.06, z + t * h + 0.25), (r * q, z + t * h + 0.5)], elven.GILT, METAL, 20)


def standard(c, x, y, z, face, w, h, ground):
    """A long banner with a golden sun of leaves, our own device."""
    put = lambda u, v, q: (*polar(v, face, *polar(u, face + NORTH_, x, y)), z + q)
    patch = lambda points, off, color, kind=PLASTER: c.quads([put(u, off, q) for u, q in points], color, kind)
    c.tube([put(-w / 2 - 0.6, 0.35, h + 0.1), put(w / 2 + 0.6, 0.35, h + 0.1)], 0.15, elven.GILT, METAL, 5)
    for grow, off, color in ((0, 0.2, elven.GILT), (0.35, 0.28, ground)):
        half = w / 2 - grow
        patch([(-half, h * 0.16 + grow), (half, h * 0.16 + grow), (half, h - grow), (-half, h - grow)], off, color)
        patch([(0, grow * 1.6), (half, h * 0.16 + grow), (-half, h * 0.16 + grow), (-half, h * 0.16 + grow)], off, color)
    m, r = h * 0.60, w * 0.36
    for k in range(12):
        a = k * TAU / 12
        far = r if k % 2 == 0 else r * 0.7
        q = lambda d, b: (d * math.cos(b), m + d * math.sin(b))
        patch([q(r * 0.22, a), q(far * 0.55, a - 0.2), q(far, a), q(far * 0.55, a + 0.2)], 0.36, (0.66, 0.50, 0.17))
    patch([(-r * 0.16, m), (0, m - r * 0.16), (r * 0.16, m), (0, m + r * 0.16)], 0.4, (0.66, 0.66, 0.60))


def hall(c):
    X, Y = HALL
    l, w, h = 128, 50, 31
    c.room(X, Y, l, w, 0, h, WALL, (0.27, 0.255, 0.215), PLASTER)
    floor(c, X, Y, l)
    us = np.linspace(-52, 52, 8)
    step = us[1] - us[0]
    for u in us:
        for v in (-14, 14):
            column(c, X + u, Y + v, 0, 21, 1.45)
        for v in (-14, 14):
            # Pointed ribs cross the nave high over the pillars and lean on the walls.
            out = math.copysign(w / 2, v)
            t = np.linspace(0, 1, 6)
            c.tube(np.column_stack([np.full(6, X + u), Y + v * (1 - t), 21 + 11 * np.sin(t * math.pi / 2) ** 0.8]), 0.7, MARBLE, PLASTER, 5, 0.5, flat=True)
            c.tube(np.column_stack([np.full(6, X + u), Y + v + (out - v) * t, 21 + 5 * np.sin(t * math.pi) + 1 * t]), 0.55, MARBLE, PLASTER, 5, 0.5, flat=True)
        c.tube([(X + u, Y, 32), (X + u, Y, 21.6)], 0.05, elven.GILT, METAL, 3)
        lamp(c, X + u, Y, 18.2, 1.15, CRYSTAL)
    for v in (-14, 14):
        elven.arcade(c, [(X + us[0], Y + v), (X + us[-1], Y + v)][:: 1 if v > 0 else -1], 12.4, step, 8.6, 0.6, MARBLE, beam=1.2, depth=0.9, posts=False)
    for side in (-1, 1):
        # A gallery runs along each wall over pointed niches.
        wall = Y + side * w / 2
        c.box(X, wall - side * 2.1, 0, l, 4.2, 11.4, 12.2, MARBLE, PLASTER)
        path = [(X - l / 2, wall - side * 4), (X + l / 2, wall - side * 4)][:: 1 if side < 0 else -1]
        elven.arcade(c, path, 0, step / 2, 10.6, 0.3, MARBLE, beam=0.8, depth=0.7)
        elven.rail(c, dense(path, 7.4), 12.2, MARBLE, 0.9)
        face = -side * NORTH_
        for k, u in enumerate(np.linspace(-l / 2 + step / 2, l / 2 - step / 2, 8)):
            standard(c, X + u, wall, 14.2, face, 6, 13.5, (GREEN_, (0.05, 0.07, 0.17))[k % 2])
            c.window(X + u, wall, 0, face, 5, 8.6, color=(0.16, 0.145, 0.115), frame=0.24, out=0.25, pointed=True)
            if k % 2:
                lantern(c, X + u, wall - side * 1.6, 0, 3.6, 0.55, CRYSTAL)
            else:
                urn(c, X + u, wall - side * 1.9, 0)
    elven.gate(c, X + l / 2 - 1.8, Y, 0, math.pi, 12, 17, 2, GOLDEN)
    c.window(X + l / 2, Y, 0, math.pi, 12, 17, color=(0.015, 0.015, 0.017), frame=0, out=0.2, pointed=True)
    throne(c, X - l / 2, Y)


def floor(c, X, Y, l):
    """Bands of dark green stone and a golden sun in the middle of the nave."""
    green, pale = (0.10, 0.17, 0.13), (0.50, 0.475, 0.40)
    c.box(X, Y, 0, l - 1, 20, -0.5, 0.06, pale, PAVING)
    for v in (-9.4, -7.8, 7.8, 9.4):
        c.box(X, Y + v, 0, l - 1, 0.7, -0.5, 0.1, green, PAVING)
    for u in np.arange(-48, 49, 12):
        some = [[(X + u + d, Y - 6.6 * s, 0.1), (X + u + d + 4.2 * s, Y, 0.1), (X + u + d, Y + 6.6 * s, 0.1), (X + u + d - 4.2 * s, Y, 0.1)] for d, s in ((0, 1.0),)]
        c.quads(np.array(some), green, PAVING)
        c.quads(np.array(some) * (1, 1, 0) * 0.0 + [[(X + u, Y - 4.4, 0.14), (X + u + 2.8, Y, 0.14), (X + u, Y + 4.4, 0.14), (X + u - 2.8, Y, 0.14)]], pale, PAVING)
        for k in range(8):
            a = k * TAU / 8
            r = 2.6 if k % 2 == 0 else 1.6
            c.quads([(X + u, Y, 0.18), (*polar(r * 0.5, a - 0.35, X + u, Y), 0.18), (*polar(r, a, X + u, Y), 0.18), (*polar(r * 0.5, a + 0.35, X + u, Y), 0.18)], (0.60, 0.44, 0.15), METAL)


def urn(c, x, y, z):
    c.lathe(x, y, [(0.9, z), (0.9, z + 0.3), (0.35, z + 0.6), (1.15, z + 1.8), (1.0, z + 2.6), (0.5, z + 3.0), (0.75, z + 3.3), (0.6, z + 3.3), (0, z + 3.0)], (0.50, 0.42, 0.25), METAL, 16)


def throne(c, x, y):
    """The seat of Finrod with his silver crown, his harp and the treasures out of Tirion."""
    rng = np.random.default_rng(13)
    for k in range(6):
        c.lathe(x + 0.5, y, [(17 - 1.9 * k, 0), (17 - 1.9 * k, 0.45 * (k + 1)), (0, 0.45 * (k + 1))], MARBLE, PLASTER, 40)
    z = 2.7
    for k, (tall, wide, back) in enumerate(((15, 3.6, 0.9), (11.5, 2.7, 1.3))):
        elven.slab(c, x + 1.6 + 0.5 * k, y, z, 0, elven.leaf(wide, tall), back, (GOLDEN, elven.GILT)[k], (PLASTER, METAL)[k])
    for side in (-1, 1):
        elven.slab(c, x + 1.6, y + side * 4.2, z, 0, elven.leaf(1.7, 9), 0.8, GOLDEN)
        c.box(x + 4.2, y + side * 1.75, 0, 3.2, 0.5, z, z + 2.7, GOLDEN, PLASTER)
        lantern(c, x + 14.5, y + side * 11.5, 0, 6.5, 0.85, CRYSTAL)
        chest(c, x + 9.5, y + side * 11.4, 0.9, side * 0.6 - NORTH_, rng)
        chest(c, x + 5, y + side * 13.4, 0.9, side * 0.3 - NORTH_, rng)
    c.box(x + 4.2, y, 0, 3.2, 3.2, z, z + 1.5, GOLDEN, PLASTER, top_color=GREEN_)
    # The silver crown lies upon the seat.
    silver = (0.66, 0.68, 0.70)
    c.lathe(x + 4.6, y, [(0.62, z + 1.55), (0.68, z + 1.95), (0.60, z + 1.95), (0.55, z + 1.55)], silver, METAL, 20)
    for k in range(8):
        a = k * TAU / 8
        elven.slab(c, *polar(0.64, a, x + 4.6, y), z + 1.85, a, elven.leaf(0.13, 0.62 if k % 2 == 0 else 0.42), 0.06, silver, METAL)
    necklace(c, x + 9.6, y + 6.6, z - 1.8)
    harp(c, x + 9.4, y - 6.8, z - 1.8)


def necklace(c, x, y, z):
    """Nauglamir on a stand of dark stone: a net of gold set with gems from Valinor."""
    c.lathe(x, y, [(1.3, z - 2), (1.1, z + 0.3), (0.6, z + 0.6), (0.5, z + 1.8), (0.8, z + 2.0), (0, z + 2.0)], (0.10, 0.12, 0.11), PLASTER, 12)
    c.lathe(x, y, [(0.42, z + 2.0), (0.95, z + 2.4), (0.80, z + 3.0), (0.36, z + 3.4), (0.33, z + 3.9), (0, z + 4.0)], (0.12, 0.10, 0.10), PLASTER, 16, squash=1.25)
    gems = ((0.75, 0.80, 0.85), (0.10, 0.45, 0.25), (0.55, 0.08, 0.08), (0.12, 0.22, 0.60))
    for j, (r, up) in enumerate(((0.50, 3.32), (0.70, 3.12), (0.88, 2.88))):
        t = np.linspace(-2.2, 2.2, 21)
        drop = (0.10 + 0.16 * j) * np.cos(t / 2) ** 2
        line = np.column_stack([x + (r + 0.05) * np.cos(t), y + (r + 0.05) * 1.25 * np.sin(t), z + up - drop])
        c.tube(line, 0.035, (0.75, 0.52, 0.16), METAL, 4)
        for k, p in enumerate(line[1:-1:2]):
            c.blob(*p, 0.07 + 0.02 * j, gems[(k + j) % 4], METAL, 1, 0, 3, 6, base=-1)
    c.blob(x + 1.0, y, z + 2.38, 0.15, (0.85, 0.88, 0.92), GLOW, 1.3, 0, 3, 6, base=-1)


def harp(c, x, y, z):
    gold = (0.66, 0.46, 0.15)
    at = lambda u, h: (x + u * 0.35, y + u, z + h)
    c.tube(spline([at(-1.1, 0.2), at(-0.9, 2.4), at(-1.25, 4.6), at(-0.8, 5.4)], 0.5), 0.17, gold, METAL, 7)
    c.tube(spline([at(-0.8, 5.4), at(-0.2, 4.7), at(0.7, 4.9), at(1.35, 4.2)], 0.4), 0.17, gold, METAL, 7)
    c.tube(spline([at(-1.1, 0.2), at(0.4, 1.6), at(1.35, 4.2)], 0.5), 0.26, (0.30, 0.17, 0.07), TIMBER, 7)
    for u in np.linspace(-0.6, 1.1, 10):
        low = 0.2 + 1.0 * (u + 1.1) + 0.25 * (u + 1.1) ** 2
        c.tube([at(u, low), at(u, 4.85)], 0.018, (0.75, 0.75, 0.72), METAL, 3)


def chest(c, x, y, z, a, rng):
    wood = (0.17, 0.10, 0.05)
    c.box(x, y, a, 2.6, 1.5, z, z + 1.2, wood, TIMBER)
    for u in (-0.9, 0.9):
        c.box(*polar(u, a, x, y), a, 0.22, 1.58, z, z + 1.22, elven.GILT, METAL)
    c.box(*polar(0.85, a - NORTH_, x, y), a, 2.6, 0.2, z + 1.1, z + 2.4, wood, TIMBER)
    for _ in range(60):
        q = (x + rng.normal(0, 0.9), y + rng.normal(0, 0.7))
        near = math.dist(q, (x, y)) < 0.75
        h = z + (1.15 + rng.uniform(0, 0.35) if near else 0.1)
        tone = ((0.75, 0.52, 0.16), (0.70, 0.72, 0.74), (0.75, 0.52, 0.16), (0.10, 0.45, 0.25), (0.55, 0.08, 0.08))[rng.integers(5)]
        c.blob(*q, h, rng.uniform(0.12, 0.24), tone, METAL, 0.7, 0.2, 2, 5, base=-1)


# Weapons, harness and their tables were drawn for the walls and stand this many times smaller.
ARMS = 0.55


def armoury(c):
    """Racks of bright weapons between short pillars."""
    X, Y = ARMOURY
    rng = np.random.default_rng(21)
    l, w = 62, 30
    c.room(X, Y, l, w, 0, 15, WALL, (0.27, 0.255, 0.215), PLASTER)
    c.box(X, Y, 0, l - 1, 7, -0.5, 0.06, (0.47, 0.445, 0.38), PAVING)
    steel = (0.52, 0.55, 0.58)
    for u in np.linspace(-24, 24, 5):
        for v in (-7, 7):
            column(c, X + u, Y + v, 0, 12.5, 0.95)
            c.tube([(X + u, Y + v, 12.5), (X + u, Y + v * 0.6, 15), (X + u, Y, 16)], 0.45, MARBLE, PLASTER, 5)
        lamp(c, X + u + 6 if u < 24 else X - 28, Y, 9.5, 0.8, CRYSTAL)
        c.tube([(X + u + 6 if u < 24 else X - 28, Y, 12), (X + u + 6 if u < 24 else X - 28, Y, 18)], 0.04, elven.GILT, METAL, 3)
    for side in (-1, 1):
        wall, face = Y + side * w / 2, -side * NORTH_
        for k, u in enumerate(np.linspace(-26, 26, 9)):
            x = X + u
            if k % 2 == 0:
                shield(c, x, wall - side * 0.35, 8.2, face, 2.0, (GREEN_, (0.05, 0.08, 0.22), (0.30, 0.05, 0.05))[k // 2 % 3])
                for d in (-1, 1):
                    blade(c, x, wall - side * 0.25, 8.2, face, d * 0.75, 6.2, steel)
                for d in (-1.5, 1.5):
                    with c.grown(x + d, wall - side * 2.4, 0, ARMS):
                        armour(c, x + d, wall - side * 2.4, face, steel if (k // 2 + (d > 0)) % 3 else (0.60, 0.44, 0.16))
            else:
                # Spears stand in a rack.
                for near in (-1.4, 1.4):
                    x = X + u + near
                    with c.grown(x, wall, 0, ARMS):
                        c.box(x, wall - side * 1.0, 0, 4.6, 0.8, 0, 0.5, OAK, TIMBER)
                        c.box(x, wall - side * 0.7, 0, 4.6, 0.2, 3.2, 3.5, OAK, TIMBER)
                        for d in np.linspace(-1.9, 1.9, 7):
                            top = 8 + rng.uniform(-0.3, 0.3)
                            c.tube([(x + d, wall - side * 1.15, 0.4), (x + d, wall - side * 0.55, top)], 0.06, (0.30, 0.20, 0.10), TIMBER, 4)
                            elven.slab(c, x + d, wall - side * 0.53, top - 0.1, face, elven.leaf(0.17, 1.4), 0.07, steel, METAL)
        for u in (6, 14, 22):
            x = X + side * u
            with c.grown(x, Y, 0, ARMS):
                c.box(x, Y, 0, 12, 2.6, 1.4, 1.65, (0.24, 0.14, 0.07), TIMBER)
                for d in (-5, 5):
                    c.box(x + d, Y, 0, 0.5, 2.2, 0, 1.4, (0.24, 0.14, 0.07), TIMBER)
                for d in np.linspace(-4.8, 4.8, 7):
                    sword(c, x + d, Y - 1.0, 1.7, steel)
    for end, face in ((-l / 2, 0), (l / 2, math.pi)):
        c.window(X + end, Y, 0, face, 5.5, 9.5, color=(0.015, 0.015, 0.017), frame=0.24, out=0.2, pointed=True)
        for v in (-9.5, 9.5):
            standard(c, X + end, Y + v, 2.5, face, 4.6, 10.5, GREEN_)


def shield(c, x, y, z, face, r, color):
    """A round shield hung flat on a wall."""
    s, k = math.sin(face), math.cos(face)
    a = np.linspace(0, TAU, 25)
    for lo, hi, tone, kind, v0, v1 in ((0.86, 1.0, elven.GILT, METAL, 0.12, 0.0), (0.28, 0.86, color, PLASTER, 0.34, 0.12), (0.0, 0.28, elven.GILT, METAL, 0.62, 0.34)):
        rows = [[(x + v * k - q * r * math.cos(b) * s, y + v * s + q * r * math.cos(b) * k, z + q * r * math.sin(b)) for b in a] for q, v in ((hi, v1), (lo, v0))]
        c.surface(np.array(rows), tone, kind, True)
    for j in range(8):
        b = j * TAU / 8
        p = [(q * r, b + d) for q, d in ((0.3, 0), (0.55, -0.16), (0.8, 0), (0.55, 0.16))]
        c.quads([(x + 0.42 * k - q * math.cos(e) * s, y + 0.42 * s + q * math.cos(e) * k, z + q * math.sin(e)) for q, e in p], (0.66, 0.50, 0.17), METAL)


def blade(c, x, y, z, face, lean, l, color):
    """A sword crossed behind a shield."""
    s, k = math.sin(face), math.cos(face)
    at = lambda q, off: (x + 0.1 * k - (q * math.sin(lean) + off * math.cos(lean)) * s, y + 0.1 * s + (q * math.sin(lean) + off * math.cos(lean)) * k, z + q * math.cos(lean) - off * math.sin(lean))
    c.quads([at(-l * 0.30, -0.13), at(-l * 0.30, 0.13), at(l * 0.48, 0.09), at(l * 0.55, 0)], color, METAL)
    c.quads([at(-l * 0.30, -0.13), at(l * 0.48, 0.09), at(l * 0.55, 0), at(l * 0.48, -0.09)], color, METAL)
    c.tube([at(-l * 0.30, -0.65), at(-l * 0.32, 0), at(-l * 0.30, 0.65)], 0.09, elven.GILT, METAL, 5)
    c.tube([at(-l * 0.31, 0), at(-l * 0.45, 0)], 0.09, OAK, TIMBER, 5, 0.12)


def sword(c, x, y, z, color):
    c.quads([(x - 0.09, y + 0.6, z), (x + 0.09, y + 0.6, z), (x + 0.06, y + 2.3, z), (x - 0.06, y + 2.3, z)], color, METAL)
    c.quads([(x - 0.06, y + 2.3, z), (x + 0.06, y + 2.3, z), (x, y + 2.55, z), (x, y + 2.55, z)], color, METAL)
    c.box(x, y + 0.56, 0, 0.6, 0.09, z - 0.03, z + 0.07, elven.GILT, METAL)
    c.box(x, y + 0.28, 0, 0.09, 0.5, z - 0.02, z + 0.06, OAK, TIMBER)


def armour(c, x, y, face, color):
    """A mail coat, a tall helm and a cloak on a stand."""
    c.lathe(x, y, [(0.9, 0), (0.9, 0.25), (0.12, 0.35), (0.12, 1.6)], OAK, TIMBER, 10)
    c.lathe(x, y, [(0.62, 1.5), (0.50, 2.5), (0.66, 3.4), (0.74, 3.9), (0.25, 4.3), (0.2, 4.5)], color, METAL, 14)
    side = face + NORTH_
    for d in (-1, 1):
        q = polar(d * 0.78, side, x, y)
        c.blob(*q, 3.85, 0.36, color, METAL, 0.8, 0, 3, 8, base=-0.6)
        c.tube([(*q, 3.8), (*polar(d * 0.98, side, x, y), 2.9), (*polar(d * 0.86, side, *polar(0.25, face, x, y)), 2.1)], 0.2, color, METAL, 6, 0.13)
    c.lathe(x, y, [(0.36, 4.45), (0.40, 5.0), (0.30, 5.5), (0.06, 6.1), (0, 6.5)], color, METAL, 12)
    c.window(*polar(0.36, face, x, y), 4.65, face, 0.34, 0.5, color=(0.02, 0.02, 0.02), frame=0, out=0.06, pointed=True)
    c.lathe(x, y, [(0.42, 4.95), (0.45, 5.05), (0.42, 5.15)], elven.GILT, METAL, 12)
