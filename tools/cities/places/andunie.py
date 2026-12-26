"""Andunie, the Haven of the Sunset on the western shore of Numenor.

Unfinished Tales, part II, chapter 1: a bay that opens to the west, the chief haven of the island in
its first ages, the town beside the shore and many dwellings that climb the steep slopes behind it.
Ships of the Eldar came here from Eressea. Akallabeth names the lords of Andunie and the Seeing
Stones that they kept. The terraces, stairs, moles and the house of the lords are ours.
"""

import math

import numpy as np

import arnor
import elven
import harbour
from kit import *
from lamps import crowd, person, stall, table

CHALK_ = (0.70, 0.68, 0.62)
WARM = (0.66, 0.615, 0.53)
ROOFS = ((0.10, 0.20, 0.24), (0.33, 0.175, 0.10), (0.38, 0.235, 0.13), (0.14, 0.24, 0.26))
BAY = 165.0
# Radii where one terrace steps up to the next.
STEPS = (204.0, 242.0, 280.0, 318.0, 356.0, 394.0)
RISE, SHORE = 14.0, 5.0
STAIRS = tuple(math.radians(a) for a in (-74, -38, 0, 38, 74))
HOUSE = (-40.0, 372.0)
CREST = 112.0


def build():
    c = City(3319)
    noise, rng = c.noise, c.rng

    def coast(y):
        y = np.asarray(y, float)
        return -40 - 150 * np.exp(-(((np.abs(y) - 250) / 115) ** 2)) + 0.05 * np.maximum(0, np.abs(y) - 400) + 34 * noise(y, y * 0.3, 120)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        shore = np.minimum(r - BAY, x - coast(y) + 14 * noise.broken(x, y, 46, 3) - 7)
        z = SHORE + sum(RISE * smooth(s + 3, s + 9, r) for s in STEPS)
        # Beyond the last terrace the slopes go on as open hills.
        wild = noise.broken(x, y, 330, 4)
        z = z + smooth(400, 1100, r) * (60 + 210 * wild) + 5 * noise.soft(x, y, 80) * smooth(410, 480, r)
        natural = 14 + 0.21 * r + 16 * noise.soft(x, y, 110)
        z = z + (natural - z) * smooth(1.55, 1.85, np.abs(np.arctan2(y, x)))
        d = np.hypot(x - HOUSE[0], y - HOUSE[1])
        z = z + (CREST - z) * smooth(112, 66, d)
        # The rock breaks off at the open sea; hewn stone takes its place in the haven.
        cliff = smooth(0, np.where(r < BAY + 12, 1.0, 17.0), shore)
        return -16 + (z + 16) * cliff

    def extra(x, y, z, slope):
        r = np.hypot(x, y)
        a = np.abs(np.arctan2(y, x))
        yield smooth(BAY - 2, BAY + 2, r) * (r < STEPS[0]) * (a < 1.9) * 1.0, (0.52, 0.49, 0.42), PAVING
        yield smooth(2, 0.2, z) * smooth(-7, -1, z), (0.40, 0.35, 0.26), GRASS
        yield 0.8 * smooth(70, 44, np.hypot(x - HOUSE[0], y - HOUSE[1])), (0.55, 0.52, 0.45), PAVING
        yield 0.7 * smooth(480, 560, r) * smooth(0.3, 0.16, slope) * smooth(0.0, 0.2, noise(x, y, 170)), (0.28, 0.25, 0.09), GRASS

    grid = np.concatenate([np.arange(-1700, -430, 60), np.arange(-430, 431, 6.6), np.arange(460, 1701, 60)])
    c.ground(grid, grid, height, c.land((0.135, 0.19, 0.06), (0.40, 0.375, 0.325), extra=extra, steep=(0.7, 1.1)))
    c.sea(np.arange(-1700, 401, 100), np.arange(-1700, 1701, 100), 0.0, (0.035, 0.085, 0.105))

    ring = lambda r, reach: np.array(arc(r, reach, -reach, 6))
    harbour.quay(c, ring(BAY + 4, 1.80), SHORE + 0.4, CHALK_)
    lanes = []
    for k, step in enumerate(STEPS):
        low = SHORE + RISE * k
        reach = 1.72 - 0.045 * k
        harbour.terrace(c, ring(step + 5.5, reach), low, low + RISE + 0.3, WARM if k % 2 else CHALK_, thick=11)
        lane = np.array(arc(step + 12, -reach + 0.03, reach - 0.03, 6))
        lanes.append(lane)
        c.road(lane, 5.5, (0.56, 0.53, 0.45), lift=0.3)
        c.balustrade(ring(step + 1.0, reach), low + RISE + 0.3, CHALK_, 0.9)
        for a in STAIRS:
            if abs(a) < reach - 0.1:
                c.stairs(*polar(step - 21, a), a, 7, low, low + RISE + 0.3, 22, (0.62, 0.60, 0.53), 26)
                for side in (-1, 1):
                    for i in range(4):
                        u = step - 21 + (i + 0.5) * 5.5
                        c.box(*polar(side * 4, a + math.pi / 2, *polar(u, a)), a, 5.52, 1.0, low - 1, low + (i + 1) * RISE / 4 + 1.0, CHALK_, ASHLAR)
    shore = np.array(arc(BAY + 23, -1.7, 1.7, 6))

    def ok(x, y, half):
        r, a = math.hypot(x, y), math.atan2(y, x)
        if any(abs(math.remainder(a - s, TAU)) * r < half + 7.5 for s in STAIRS) or math.hypot(x - HOUSE[0], y - HOUSE[1]) < 92:
            return False
        # Houses stand on the hill side of their lane and look over the parapet to the sea.
        k = sum(r > s for s in STEPS)
        inner = (BAY + 23) if k == 0 else STEPS[k - 1] + 12
        outer = STEPS[k] if k < len(STEPS) else 440
        return r > inner and r + half < outer - 0.5 and c.at(x, y) > 4

    def home(x, y, a, l, w):
        z = c.at(x, y)
        roof = ROOFS[rng.choice(4, p=(0.3, 0.27, 0.23, 0.2))]
        # The door looks to the bay.
        turn = math.atan2(y, x) - math.pi / 2
        if rng.random() < 0.42:
            elven.house(c, x, y, turn, l, w, z, rng.uniform(5.5, 9), roof, np.asarray(CHALK_) * rng.uniform(0.92, 1.05))
        else:
            c.house(x, y, turn, l, w, z, rng.uniform(6, 10), w * 0.42, roof, np.asarray(CHALK_) * rng.uniform(0.9, 1.06), PLASTER, hip=0.8 if rng.random() < 0.5 else 0, eaves=0.6, chimney=0.15, sunk=4)

    placed = c.settle([shore, *lanes], ok, home, size=(10, 15), aspect=(0.6, 0.76), setback=2.8, spacing=(0.8, 5), skip=0.06)
    # Slender towers mark the heads of three stairs.
    for a, r, h in ((-0.33, 292, 40), (0.33, 330, 46), (-1.0, 368, 38), (0.92, 254, 34)):
        q = polar(r, a)
        elven.tower(c, *q, c.at(*q), 4.0, h, CHALK_, ROOFS[0], levels=4)
        placed.append((*q, 8))
    haven(c)
    lords(c)
    people(c, lanes)
    far = lambda x, y: c.at(x, y) > 9 and all(math.hypot(x - u, y - v) > m + 1.5 for u, v, m in placed) and math.hypot(x - HOUSE[0], y - HOUSE[1]) > 74
    garden = lambda x, y: far(x, y) and any(s + 17 < math.hypot(x, y) < s + 36 for s in STEPS) and all(abs(math.atan2(y, x) - s) * math.hypot(x, y) > 6 for s in STAIRS) and abs(math.atan2(y, x)) < 1.75
    c.spread(4200, (-130, 430, -430, 430), garden, (1.4, 2.7), 0.3, color=(0.11, 0.17, 0.05), detail=0, steep=4)
    c.spread(3300, (-250, 1250, -1250, 1250), lambda x, y: far(x, y) and (math.hypot(x, y) > 436 or abs(math.atan2(y, x)) > 1.85) and noise(x, y, 130) > -0.15, (3.2, 6), 0.3, color=(0.10, 0.155, 0.045), detail=-1)
    c.reach = 14
    return c


def haven(c):
    """Two arms of stone close the bay but for a gate to the west, where the lamps stand."""
    for side in (-1, 1):
        path = [polar(BAY + 6, side * t) for t in np.linspace(1.86, 2.86, 14)]
        harbour.mole(c, path if side > 0 else path[::-1], 6.0, WARM)
        q = path[-1]
        c.lathe(*q, [(13, -12), (12, 6.4), (0, 6.4)], WARM, ASHLAR, 24)
        elven.tower(c, *q, 6.4, 4.6, 34, CHALK_, ROOFS[0], lamp=True, foot=2)
    for a, reach in ((-1.05, 62), (-0.52, 70), (0.12, 74), (0.70, 66), (1.25, 56)):
        x, y = polar(BAY + 1, a)
        harbour.pier(c, x, y, a + math.pi, reach)
        for side, l in ((-1, 34), (1, 27)):
            q = polar(side * 10.5, a + math.pi / 2, *polar(BAY - reach * 0.58, a))
            white = (l == 34) == (a > 0)
            harbour.ship(c, *q, a + math.pi, l, (0.64, 0.62, 0.57) if white else (0.40, 0.30, 0.18), stripe=(0.55, 0.38, 0.10) if white else (0.10, 0.22, 0.27), swan=white)
    # A white ship of the Eldar comes from Eressea with the evening wind.
    harbour.ship(c, -300, -10, 0.12, 62, (0.70, 0.69, 0.65), (0.78, 0.77, 0.72), (0.55, 0.38, 0.10), furled=False, swan=True)
    harbour.ship(c, -560, 120, -0.1, 58, (0.70, 0.69, 0.65), (0.78, 0.77, 0.72), (0.55, 0.38, 0.10), furled=False, swan=True)
    for x, y, a in ((-60, 40, 1.0), (-20, -30, 2.2), (-92, -18, 0.3), (30, 84, 2.9)):
        c.boat(x, y, 0.4, a, 9, (0.46, 0.38, 0.26), prow=0.2)


def people(c, lanes):
    """The townsfolk on the lanes and stairs, and the Eldar who bring gifts out of the West."""
    rng = np.random.default_rng(91)
    robes = ((0.60, 0.58, 0.52), (0.10, 0.21, 0.34), (0.44, 0.15, 0.09), (0.48, 0.35, 0.14), (0.14, 0.27, 0.21), (0.32, 0.22, 0.32))
    spots = []
    deck = SHORE + 0.5
    for _ in range(210):
        a = rng.uniform(-1.65, 1.65)
        q = polar(BAY + rng.uniform(8, 19), a)
        turn = a + rng.choice((math.pi, math.pi / 2, -math.pi / 2)) + rng.normal(0, 0.4)
        for k in range(rng.integers(1, 3)):
            spots.append((q[0] + 0.9 * k, q[1] + 0.3 * k, turn, deck))
    for line in lanes:
        for _ in range(34):
            k = rng.integers(0, len(line) - 1)
            d = line[k + 1] - line[k]
            a = math.atan2(d[1], d[0])
            q = polar(rng.uniform(-2.2, 2.2), a + math.pi / 2, *(line[k] + d * rng.random()))
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.4), c.at(*q) + 0.35))
    for k, step in enumerate(STEPS):
        for a in STAIRS:
            if abs(a) < 1.62 - 0.045 * k:
                for _ in range(3):
                    t = rng.random()
                    q = polar(rng.uniform(-2.6, 2.6), a + math.pi / 2, *polar(step - 21 + 22 * t, a))
                    spots.append((*q, a + rng.choice((0, math.pi)), SHORE + RISE * (k + t) + 0.2))
    for a, reach in ((-1.05, 62), (-0.52, 70), (0.70, 66), (1.25, 56)):
        for _ in range(11):
            q = polar(rng.uniform(-2.6, 2.6), a + math.pi / 2, *polar(BAY - rng.uniform(4, reach - 6), a))
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.4), 5.0))
    for a in (-1.5, -1.36, -0.86, -0.72, 0.36, 0.50, 0.96, 1.10, 1.46):
        q = polar(BAY + 17.5, a)
        stall(c, *q, deck - 0.05, a - math.pi / 2, rng, ((0.10, 0.24, 0.34), (0.48, 0.15, 0.09), (0.52, 0.38, 0.14))[int(a * 100) % 3])
    # The Eldar come up the middle pier in two files and the people of the haven stand on both sides.
    a = 0.12
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(u, a))
    for k in range(13):
        for side in (-1, 1):
            q = put(BAY - 62 + 5.2 * k, side * 1.3)
            person(c, *q, 5.0 if 5.2 * k < 63 else deck, a, 2.12, c.tint(((0.70, 0.69, 0.66), (0.42, 0.50, 0.58), (0.56, 0.47, 0.24))[k % 3], 0.08), ((0.50, 0.37, 0.14), (0.05, 0.04, 0.035), (0.52, 0.53, 0.54))[(k + (side > 0)) % 3])
            # Flowers, herbs and caged song-birds are in their hands.
            p = polar(0.42, a, *q)
            z = 6.15 if 5.2 * k < 63 else deck + 1.15
            if k % 3 == 1:
                c.lathe(*p, [(0.16, z), (0.20, z + 0.30), (0.02, z + 0.52)], (0.60, 0.44, 0.15), METAL, 7)
            else:
                c.blob(*p, z, 0.24, (0.12, 0.24, 0.07), LEAVES, 1, 0.3, 3, 6)
                for t in range(6):
                    c.blob(*polar(0.17, t * TAU / 6, *p), z + 0.16, 0.075, ((0.74, 0.66, 0.28), (0.72, 0.70, 0.74), (0.62, 0.22, 0.34))[t % 3], PLASTER, 1, 0, 2, 5, base=-1)
    for k in range(34):
        side = 1 if k % 2 else -1
        q = put(BAY + 6 + 0.9 * (k % 17), side * rng.uniform(3.6, 5.6))
        if math.hypot(*q) < BAY + 21:
            spots.append((*q, a - side * math.pi / 2 + rng.normal(0, 0.2), deck))
    for k in range(3):
        with c.spare(k > 0):
            crowd(c, rng, spots[k::3], robes, 1.95)
    # A feast is laid before the house of the lords.
    x, y = HOUSE
    for side in (-1, 1):
        table(c, x - 43, y + side * 27, math.pi / 2, 15, CREST + 1.2, rng)
        crowd(c, rng, [(x - 43 + s * 2.1, y + side * 27 + u, 0 if s < 0 else math.pi, CREST + 0.75) for s in (-1, 1) for u in np.arange(-6.5, 6.6, 1.65)], robes, 1.85)


def lords(c):
    """The house of the lords of Andunie on the northern headland, open to the west."""
    x, y = HOUSE
    z = CREST
    c.box(x, y, 0, 104, 96, z - 14, z + 1.2, CHALK_, ASHLAR, top_kind=PAVING)
    z += 1.2
    p = c.corners(x, y, 0, 102, 94)
    c.balustrade([*p, p[0]], z, CHALK_, 1.0)
    elven.hall(c, x + 14, y, math.pi / 2, 58, 18, z, 14, ROOFS[0], CHALK_, rise=16)
    for side in (-1, 1):
        elven.hall(c, x - 14, y + side * 32, 0, 38, 12, z, 10, ROOFS[3], CHALK_, rise=11)
    # A round court of columns looks towards the Undying Lands.
    elven.dome(c, x - 30, y, z, 9, 11, CHALK_, ROOFS[0], bays=10, foot=4)
    elven.tower(c, x + 36, y + 32, z, 6.6, 70, CHALK_, ROOFS[0], levels=5, foot=8)
    elven.tower(c, x + 36, y - 32, z, 4.4, 42, CHALK_, ROOFS[3], levels=4, foot=8)
    for k in range(5):
        for side in (-1, 1):
            c.tree(x - 42 + 11 * k, y + side * 14, 2.8, z, color=(0.13, 0.19, 0.06), detail=1)
    # A paved way leads down to the upper lane.
    c.road(spline([(x + 30, y - 46), (x + 44, y - 70), (x + 86, y - 86), (x + 150, y - 60)], 5), 6, (0.56, 0.53, 0.45), lift=0.35)
