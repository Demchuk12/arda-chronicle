"""Annuminas, the first seat of the High Kings of Arnor, on the shore of Lake Evendim.

Of the Rings of Power and the Third Age; The Lord of the Rings, appendix A, I (iii): Elendil's city beside
the lake and the Seeing Stone that was kept there. Appendix B: King Elessar built it again and lodged
there when he came north. The Baranduin leaves the lake close by. The terraces, the round basin with
its two kings, the palace and the tower on the isle with its long bridge are ours.
"""

import math

import numpy as np

import arnor
import harbour
from kit import *

PALE_ = (0.55, 0.535, 0.49)
ASH_ = (0.47, 0.455, 0.41)
ROOFS = ((0.075, 0.105, 0.145), (0.10, 0.13, 0.16), (0.13, 0.13, 0.135), (0.085, 0.13, 0.15))
# Terraces from the lake to the palace: half width, near and far edge, level.
TERRACES = ((345.0, 0.0, -150.0, 7.0), (290.0, -150.0, -286.0, 25.0), (205.0, -286.0, -440.0, 48.0))
BASIN = 86.0
AXIS = 11.0
ISLE = (-355.0, 330.0)


def rim():
    east = [p for w, near, far, _ in TERRACES for p in ((w, near), (w, far))]
    return np.array([*[(-x, y) for x, y in east], *east[::-1], (-TERRACES[0][0], 0.0)])


RIM = rim()


def build():
    c = City(3320)
    noise, rng = c.noise, c.rng
    outflow = spline([(560, 260), (640, 60), (690, -120), (640, -330), (760, -620), (900, -1000), (860, -1900)], 16)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        within = inside(x, y, RIM)
        out = np.where(within, 0, gap(x, y, RIM)[0])
        z = np.full(np.broadcast(x, y).shape, TERRACES[0][3])
        for (_, near, _, up), (*_, low) in zip(TERRACES[1:], TERRACES):
            z = z + (up - low) * smooth(near - 3, near - 9, y)
        # The Hills of Evendim stand behind the city and along the western shore.
        shore = -y + 26 * noise(x, y, 170) * smooth(330, 420, np.abs(x)) - 0.10 * np.maximum(0, np.abs(x) - 380)
        west = smooth(-200, -900, x)
        wild = noise.broken(x, y, 380, 4)
        hills = 5 + 13 * smooth(20, 240, shore) + smooth(330, 1050, shore + 330 * west) * (46 + 118 * wild) + 6 * noise.soft(x, y, 110) * smooth(30, 120, shore)
        far = smooth(900, 1700, y) * (30 + 110 * wild)
        natural = np.where(shore > 0, hills, 5.0)
        z = z + (natural - z) * smooth(2, np.maximum(26, 1.3 * (z - 5)), out)
        z = -13 + (z + 13) * smooth(-1, np.where(np.abs(x) < 350, 1.0, 22.0), shore)
        z = np.maximum(z, np.where(y > 850, far - 13 * smooth(1300, 900, y), -13))
        # A round basin for the ships of the King.
        z = np.where(np.hypot(x, y) < BASIN, -8.0, z)
        d, _ = gap(x, y, outflow)
        z = np.where((y < 120) & (x > 400), carve(z, d, -5.0, 26, 34), z)
        q = np.hypot(x - ISLE[0], y - ISLE[1])
        rock = -13 + 40 * smooth(88, 38, q + 20 * noise.broken(x, y, 42, 3) - 8)
        return np.maximum(z, rock)

    def extra(x, y, z, slope):
        within = inside(x, y, RIM)
        yield within * smooth(-42, -36, -np.abs(x)) * 0.0 + within * (y > -40) * 1.0, (0.47, 0.455, 0.40), PAVING
        yield within * (y < TERRACES[2][1] - 6) * 1.0, (0.47, 0.455, 0.40), PAVING
        yield smooth(2.4, 0.4, z) * smooth(-7, -1, z), (0.36, 0.33, 0.27), GRASS
        farm = (~within) * smooth(60, 110, gap(x, y, RIM)[0]) * smooth(0.2, 0.1, slope) * (y < -20) * smooth(-0.1, 0.1, noise(x, y, 230))
        yield 0.8 * farm, (0.25, 0.23, 0.09), GRASS

    side = np.concatenate([np.arange(470, 760, 24), np.arange(780, 2400, 78)])
    xs = np.concatenate([-side[::-1], np.arange(-450, 451, 7.4), side])
    ys = np.concatenate([np.arange(-2400, -640, 80), np.arange(-640, -460, 20), np.arange(-456, 110, 7.2), np.arange(118, 230, 22), np.arange(236, 430, 7.4), np.arange(450, 2400, 85)])
    c.ground(xs, ys, height, c.land((0.115, 0.155, 0.055), (0.29, 0.285, 0.265), extra=extra, steep=(0.75, 1.15)))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.sea(np.arange(-2360, 2361, 118), np.arange(-600, 2361, 95), 0.0, (0.040, 0.080, 0.098))

    # The waterfront opens in the middle into the basin.
    turn = math.asin(8 / BASIN)
    bowl = [polar(BASIN + 4, a) for a in np.linspace(math.pi - 0.01, TAU + 0.01, 30)]
    edge = [(-345, -3), (-BASIN - 4, -3), *bowl[1:-1], (BASIN + 4, -3), (345, -3)]
    harbour.quay(c, np.array(edge)[::-1], 7.4, ASH_)
    waterfront(c)
    streets = []
    for w, near, far, z in TERRACES[:2]:
        rows = (near - 46, near - 100) if near == 0 else (near - 34, near - 98)
        for hand in (-1, 1):
            for y in rows:
                streets.append(np.array([(hand * (AXIS + 4 if near else 100), y), (hand * (w - 16), y)]))
            for x in (0.36, 0.68):
                streets.append(np.array([(hand * w * x, near - 24), (hand * w * x, far + 14)]))
    for line in streets:
        c.road(dense(line, 7), 7, (0.46, 0.45, 0.40), lift=0.3)
    c.road(dense([(0, -BASIN - 8), (0, -300)], 6), 2 * AXIS, (0.52, 0.51, 0.46), lift=0.4)
    taken = walls(c)
    palace(c)
    isle(c)

    def ok(x, y, half):
        if abs(x) < AXIS + half + 6 or math.hypot(x, y) < BASIN + 26 + half:
            return False
        return any(abs(x) < w - 9 - half and far + 9 + half < y < near - (26 if near == 0 else 14) - half for w, near, far, _ in TERRACES[:2])

    def home(x, y, a, l, w):
        z = c.at(x, y)
        wall = np.asarray(PALE_ if rng.random() < 0.7 else ASH_) * rng.uniform(0.92, 1.08)
        roof = ROOFS[rng.choice(4, p=(0.4, 0.25, 0.15, 0.2))]
        h = rng.uniform(7, 12)
        c.house(x, y, a, l, w, z, h, w * 0.68, roof, wall, ASHLAR, hip=0.4 if rng.random() < 0.35 else 0, eaves=0.5, chimney=0.5, sunk=5)
        if rng.random() < 0.10:
            q = polar(l * 0.42, a, x, y)
            c.lathe(*q, [(2.3, z - 4), (2.1, z + h + 3)], wall, ASHLAR, 8, flat=True)
            arnor.cap(c, *q, z + h + 3, 2.3, roof, 2.6, mark=False)

    placed = c.settle(streets, ok, home, size=(11, 18), aspect=(0.56, 0.72), setback=4.2, spacing=(0.6, 4), skip=0.05, placed=taken)
    lone = lambda x, y: all(math.hypot(x - u, y - v) > m + 2 for u, v, m in placed) and min(gap(x, y, s)[0] for s in streets) > 5
    c.spread(520, (-340, 340, -286, -20), lambda x, y: ok(x, y, 2) and lone(x, y), (2.2, 4), 0.25, color=(0.10, 0.145, 0.045), detail=1)
    for hand in (-1, 1):
        for y in np.arange(-108, -286, -15.0):
            if abs(y + 150) > 24 and min(abs(y + 110), abs(y + 246)) > 9:
                c.tree(hand * (AXIS + 4), y, 3.1, c.at(hand * (AXIS + 4), y), color=(0.10, 0.15, 0.045), detail=1)
    ways = [spline([(345, -80), (450, -90), (560, -210), (700, -205), (1100, -420), (2200, -500)], 14), spline([(-345, -80), (-470, -70), (-800, -160), (-1300, -120), (-2200, -260)], 14)]
    c.road(ways[0], 8, (0.42, 0.39, 0.32), lift=0.5)
    c.road(ways[1], 7, (0.42, 0.39, 0.32), lift=0.5)
    c.bridge((604, -208, 9), (704, -206, 9), 9, 2.4, ASH_, arches=4, rise=2.5, foot=-6, pier=4)
    wide = lambda x, y: c.at(x, y) > 6 and not inside(x, y, RIM) and gap(x, y, RIM)[0] > 34 and noise(x, y, 170) > -0.08 and min(gap(x, y, w)[0] for w in ways) > 12 and c.at(x, y) < 230
    c.spread(5200, (-1700, 1500, -1500, 500), wide, (4, 7.5), 0.55, color=(0.085, 0.125, 0.045), detail=-1)
    c.reach = 16
    return c


def waterfront(c):
    """Two crowned kings guard the mouth of the basin; colonnades run along the lake."""
    for hand in (-1, 1):
        x = hand * (BASIN + 2)
        c.lathe(x, 14, [(15, -13), (14, 7.4), (0, 7.4)], ASH_, ASHLAR, 8, flat=True, turn=math.pi / 8)
        arnor.king(c, x, 14, 7.4, math.pi / 2, 42, PALE_)
        line = [(hand * 120, -18), (hand * 330, -18)]
        for y in (-18, -27):
            c.arcade([(u, y) for u, _ in line], 7.2, 7, 8, 0.6, PALE_, beam=1.4, depth=1.4, kind=ASHLAR)
        m = hand * 225
        c.house(m, -22.5, 0, 214, 11, 16.6, 0.4, 4.6, ROOFS[0], PALE_, ASHLAR, windows=False, chimney=0, eaves=0.7, sunk=0.2)
        for u in (150, 215, 280):
            harbour.pier(c, hand * u, 0, math.pi / 2, 58, 7, 5.4)
            harbour.ship(c, hand * u + 10.5, 34, math.pi / 2, 30, (0.36, 0.27, 0.16), (0.66, 0.65, 0.60), (0.06, 0.10, 0.19), cabin=2.2)
        c.stairs(hand * 46, -BASIN * 0.80, -math.pi / 2 - hand * 0.5, 14, -2.5, 7.4, 13, PALE_, 16)
    harbour.ship(c, 0, -26, math.pi / 2, 46, (0.60, 0.58, 0.52), (0.70, 0.69, 0.65), (0.06, 0.10, 0.19), (0.09, -0.24), swan=True, cabin=3)
    harbour.ship(c, 150, 220, 2.6, 40, (0.36, 0.27, 0.16), (0.70, 0.69, 0.65), (0.06, 0.10, 0.19), furled=False)
    harbour.ship(c, 330, 330, 0.4, 36, (0.36, 0.27, 0.16), (0.70, 0.69, 0.65), (0.06, 0.10, 0.19), furled=False)
    for x, y, a in ((60, 120, 0.4), (-60, 190, 2.0), (230, 130, 1.2)):
        c.boat(x, y, 0.3, a, 9, sail=(0.62, 0.58, 0.50))


def walls(c):
    """Terrace fronts, the royal stair between them, and the city wall on the three landward sides."""
    taken = []
    for (w, near, _, z), (*_, low) in zip(TERRACES[1:], TERRACES):
        for hand in (-1, 1):
            path = [(hand * (AXIS + 4), near - 5.5), (hand * w, near - 5.5)]
            harbour.terrace(c, path if hand < 0 else path[::-1], low, z + 0.3, PALE_ if hand else ASH_, bay=11, thick=11)
            c.balustrade([(hand * (AXIS + 4), near - 0.8), (hand * w, near - 0.8)], z + 0.3, PALE_, 1.2)
            arnor.star(c, hand * (AXIS + 6.5), near + 0.6, z - 4, math.pi / 2, 2.2)
            arnor.king(c, hand * (AXIS + 6), near + 40, low, math.pi / 2, 15, PALE_)
        c.box(0, near - 5.5, 0, 2 * AXIS + 10, 11, low - 3, z + 0.3, PALE_, ASHLAR, top_kind=PAVING)
        c.stairs(0, near + 34, -math.pi / 2, 2 * AXIS, low, z + 0.3, 34, (0.53, 0.52, 0.47), 40)
        for hand in (-1, 1):
            for i in range(6):
                c.box(hand * (AXIS + 1.4), near + 34 - (i + 0.5) * 34 / 6, 0, 2.8, 34 / 6 + 0.02, low - 3, low + (z - low) * (i + 1) / 6 + 1.6, PALE_, ASHLAR)
    for hand in (-1, 1):
        for k, (w, near, far, z) in enumerate(TERRACES):
            path = dense([(hand * w, near), (hand * w, far)], 8)
            path = path if hand < 0 else path[::-1]
            if k == 0:
                # Roads from both shores of the lake enter the lowest terrace.
                for lo, hi in ((0, -64), (-96, -150)):
                    part = dense([(hand * w, lo), (hand * w, hi)], 8)
                    arnor.curtain(c, part if hand < 0 else part[::-1], -1, z + 10, 5, ASH_, bay=12)
                arnor.gatehouse(c, hand * w, -80, z, 0 if hand > 0 else math.pi, 9, 20, 11, PALE_)
            else:
                ground = np.array([c.at(x + hand * 16, y) for x, y in path])
                arnor.curtain(c, path, np.minimum(ground, z) - 6, z + 10, 5, ASH_, bay=12)
            arnor.tower(c, hand * w, near - (4 if k else -2), z - 3, 7.4, 34 + 3 * k, ASH_, ROOFS[0], foot=30, tiers=1 + k % 2)
            if k < 2:
                step = TERRACES[k + 1][0]
                line = dense([(hand * w, far), (hand * step, far)], 8)
                arnor.curtain(c, line if hand < 0 else line[::-1], np.minimum([c.at(x, y - 14) for x, y in line], z) - 6, z + 10, 5, ASH_, bay=12)
                taken.append((hand * w, far, 14))
    w, _, far, z = TERRACES[2]
    back = dense([(-w, far), (w, far)], 8)
    arnor.curtain(c, back, np.minimum([c.at(x, y - 14) for x, y in back], z) - 6, z + 11, 5, ASH_, bay=12)
    for x in (-w, -70, 70, w):
        arnor.tower(c, x, far, z - 3, 7.4, 36, ASH_, ROOFS[0], foot=26)
    # Great houses with halls and towers stand among the streets.
    for x, y, sort in ((-205, -74, 0), (205, -74, 0), (-160, -216, 0), (160, -216, 0), (-250, -218, 1), (250, -218, 1), (-300, -122, 1), (296, -24 - 98, 1)):
        z = c.at(x, y)
        if sort:
            arnor.tower(c, x, y, z, 6, 40, PALE_, ROOFS[0], tiers=2)
            taken.append((x, y, 11))
        else:
            arnor.hall(c, x, y, 0, 46, 15, z, 14, color=PALE_, slate=ROOFS[0])
            taken += [(x + t, y, 13) for t in (-17, 0, 17)]
    return taken


def palace(c):
    """The house of the High King looks down the stair to the lake."""
    z = TERRACES[2][3] + 0.3
    y = -374.0
    c.box(0, y, 0, 190, 84, z - 3, z + 3, PALE_, ASHLAR, top_kind=PAVING)
    c.stairs(0, y + 54, -math.pi / 2, 34, z - 0.3, z + 3, 12, (0.53, 0.52, 0.47), 9)
    z += 3
    # The throne hall lies along the axis; its northern front is a wall of tall windows under one star.
    arnor.hall(c, 0, y - 2, math.pi / 2, 72, 27, z, 27, 27, PALE_, ROOFS[0], bay=6)
    front = y + 34.6
    c.arch(0, front, math.pi / 2, 8, 14, 5, 16, 20, z, PALE_, door=(0.12, 0.075, 0.04))
    arnor.star(c, 0, front + 2.8, z + 17, math.pi / 2, 2.2)
    for hand in (-1, 1):
        arnor.hall(c, hand * 52, y + 14, 0, 70, 17, z, 17, 15, PALE_, ROOFS[0])
        arnor.hall(c, hand * 80, y - 22, math.pi / 2, 46, 15, z, 15, 13, PALE_, ROOFS[3])
        arnor.tower(c, hand * 22, y + 28, z, 6.2, 52, PALE_, ROOFS[0], tiers=2, levels=4, steep=3)
        arnor.tower(c, hand * 88, y + 14, z, 7.6, 34, PALE_, ROOFS[0], tiers=1)
        for k in range(3):
            arnor.pennon(c, hand * (38 + 14 * k), y + 23.4, z + 14.5, math.pi / 2, 2.8, 10)
        for u in (30, 60, 90, 120, 150, 180):
            for v in (-300, -318):
                c.tree(hand * u, v, 3.0, z - 3, color=(0.095, 0.145, 0.045), detail=1)
    gardens(c, z - 3)
    arnor.tower(c, 0, y - 46, z, 11, 74, PALE_, ROOFS[0], tiers=3, levels=5, steep=3)


def gardens(c, z):
    """Lawns and pools on both sides of the royal way."""
    for hand in (-1, 1):
        for x, w in ((66, 84), (156, 76)):
            c.box(hand * x, -309, 0, w, 27, z - 1, z + 0.7, PALE_, ASHLAR, top=False)
            c.box(hand * x, -309, 0, w - 1.6, 25.4, z - 1, z + 0.6, (0.105, 0.15, 0.05), GRASS)
            c.box(hand * x, -309, 0, w - 34, 7.6, z, z + 1.1, PALE_, ASHLAR, top=False)
            c.box(hand * x, -309, 0, w - 35.2, 6.4, z, z + 0.9, (0.05, 0.11, 0.13), WATER)
        c.box(hand * 150, -372, 0, 82, 66, z - 1, z + 0.5, (0.105, 0.15, 0.05), GRASS)
        for k in range(4):
            for v in (-350, -372, -394):
                c.tree(hand * (122 + 18 * k), v, 3.4, z + 0.4, color=(0.095, 0.145, 0.045), detail=1)


def isle(c):
    """The tower of the Seeing Stone on a rock in the lake, joined to the city by a long bridge."""
    x, y = ISLE
    z = 28.0
    c.lathe(x, y, [(30, z - 24), (28, z), (0, z)], ASH_, ASHLAR, 8, flat=True, turn=math.pi / 8)
    c.lathe(x, y, [(26.5, z - 0.5), (26.5, z + 1.6), (25.6, z + 1.6), (25.6, z - 0.2)], PALE_, ASHLAR, 8, flat=True, turn=math.pi / 8)
    arnor.tower(c, x, y, z, 13, 84, PALE_, ROOFS[0], tiers=3, levels=6, steep=3.2, foot=4)
    for k in range(4):
        q = polar(23, k * math.pi / 2, x, y)
        arnor.tower(c, *q, z, 3.6, 24, ASH_, ROOFS[0], levels=2, steep=3, foot=6)
    a = np.array([-300.0, 6.0])
    d = np.array(ISLE) - a
    d /= np.hypot(*d)
    b = np.array(ISLE) - d * 31
    c.bridge((*a, 7.6), (*b, z), 9, 2.6, ASH_, arches=14, parapet=1.4, foot=-13.0, pier=4)
    t = math.atan2(d[1], d[0])
    c.arch(*(a + d * 6), t + math.pi, 6, 9, 5, 13, 13, 7.4, PALE_)
    arnor.star(c, *(a + d * 3.3), 18, t + math.pi, 1.6)
