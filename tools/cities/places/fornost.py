"""Fornost Erain, the Norbury of the Kings, whole: a long fortress on a spur of the North Downs.

The Fellowship of the Ring, book II, chapter 2, and The Return of the King, appendix A. The
books name the city, its walls and dikes and the ruin called Deadmen's Dike. The three wards that
climb the spur, the towers and the royal castle over the cliff are a reconstruction in the stern
stone of the Dunedain.
"""

import math

import numpy as np

import arnor
from kit import *

# The wall round the crest, counter-clockwise from the great gate in the west.
RIM = [(-352, -16), (-318, -70), (-215, -100), (-98, -88), (-60, -84), (36, -98), (112, -76), (134, -66), (212, -80), (286, -52), (322, 2), (292, 50), (206, 66), (134, 54), (112, 66), (26, 88), (-60, 76), (-98, 80), (-195, 98), (-300, 68), (-352, 16), (-352, -16)]
LOW, MID, HIGH = 26.0, 54.0, 96.0
STEPS = (-60.0, 134.0)
WAY = spline([(-352, 0), (-270, 10), (-190, -8), (-120, 4), (-60, 0), (10, 8), (70, -4), (134, 0), (176, 0)], 5)
STREETS = [
    WAY,
    spline([(-318, 30), (-250, 56), (-180, 62), (-104, 52)], 5), spline([(-320, -36), (-250, -62), (-180, -64), (-104, -54)], 5),
    spline([(-262, 44), (-256, 8), (-262, -58)], 5), spline([(-178, 62), (-184, 0), (-176, -64)], 5),
    spline([(-34, 48), (30, 56), (100, 40)], 5), spline([(-34, -54), (30, -64), (100, -48)], 5), spline([(24, 54), (32, 0), (26, -62)], 5),
]
APPROACH = spline([(-352, 0), (-420, -6), (-520, -60), (-700, -90), (-980, -260), (-1500, -420)], 9)
SOUTH = spline([(-420, -6), (-452, -110), (-380, -260), (-250, -520), (-300, -900), (-180, -1500)], 9)
DIKES = [spline([(-392, 210), (-440, 90), (-446, -40), (-400, -150), (-250, -205), (-40, -212), (120, -200)], 7), spline([(-470, 250), (-520, 90), (-520, -70), (-450, -220), (-260, -285), (-20, -290), (180, -268)], 7)]
ROOFS = ((0.085, 0.11, 0.14), (0.13, 0.14, 0.15), (0.16, 0.135, 0.11), (0.08, 0.115, 0.155))
PALE_ = arnor.ASH


def build():
    c = City(1974)
    noise, rng = c.noise, c.rng

    def level(x, y):
        """The crest: three wards, one above the other. The high road takes the steps on long ramps."""
        near = smooth(12, 6.5, gap(x, y, WAY)[0])
        step = lambda at, run: smooth(at - 10, at + 4, x) * (1 - near) + smooth(at - run, at - 6, x) * near
        return LOW + (MID - LOW) * step(STEPS[0], 96) + (HIGH - MID) * step(STEPS[1], 112)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d, _ = gap(x, y, RIM)
        out = np.where(inside(x, y, RIM), 0, d)
        crest = level(np.clip(x, -352, 322), y)
        # The country sinks eastward under the cliff and rises to the open downs in the north.
        low = -46 * smooth(120, 420, x) * smooth(330, 40, y) + 8 * noise.soft(x, y, 190)
        low = low + smooth(180, 900, y) * (40 + 120 * noise.broken(x, y, 420, 3)) + 26 * smooth(-300, -900, y) * noise(x, y, 300)
        reach = 46 + 0.62 * (crest - LOW) + 22 * noise(x, y, 85) + 26 * smooth(100, -300, x) + 12 * noise(x, y, 48) - 34 * smooth(170, 330, x)
        fall = smooth(4, 6 + reach, out)
        rough = (10 * noise.broken(x, y, 60, 3) - 4) * smooth(8, 34, out) * smooth(reach * 1.5, reach * 0.7, out)
        z = crest * (1 - fall) + low * fall + rough * smooth(LOW, MID, crest + 6)
        # A saddle joins the spur to the downs behind it.
        saddle = smooth(150, 40, np.abs(x + 150 + 0.25 * y)) * smooth(70, 260, y)
        z = np.maximum(z, 22 * saddle * smooth(700, 300, y))
        open_ = smooth(9, 17, np.minimum(gap(x, y, APPROACH)[0], gap(x, y, SOUTH)[0]))
        for line in DIKES:
            g = gap(x, y, line)[0]
            z = z - open_ * 7 * np.exp(-((g / 11) ** 2)) * smooth(4, 40, out) + open_ * 4.5 * np.exp(-(((g - 23) / 11) ** 2)) * smooth(30, 60, out)
        for line in (APPROACH, SOUTH):
            g = gap(x, y, line)[0]
            z = np.where(out > 0, z + (np.interp(out, [0, 12, 110, 400], [LOW, LOW, 8, 4]) + 3 * noise(x, y, 160) - z) * smooth(26, 8, g) * smooth(520, 300, out), z)
        return z

    def extra(x, y, z, slope):
        yield 0.72 * inside(x, y, RIM) * smooth(0.25, -0.5, noise(x, y, 30)) * (slope < 0.5), (0.31, 0.29, 0.24), PAVING

    gx = np.concatenate([np.arange(-1700, -560, 40), np.arange(-560, 471, 6.6), np.arange(500, 1700, 40)])
    gy = np.concatenate([np.arange(-1700, -330, 40), np.arange(-330, 261, 6.6), np.arange(290, 1500, 40)])
    c.ground(gx, gy, height, c.land((0.150, 0.165, 0.070), (0.31, 0.305, 0.28), extra=extra))
    c.road(dense(WAY, 4), 8, (0.42, 0.40, 0.34), lift=0.4)
    for line in STREETS[1:]:
        c.road(dense(line, 4), 5.5, (0.38, 0.36, 0.30), lift=0.35)
    for line in (APPROACH, SOUTH):
        c.road(line, 7, (0.33, 0.29, 0.21), GRASS, lift=0.4)
    walls(c, level)
    placed = castle(c)
    placed += ward(c)

    def home(x, y, a, l, w):
        z = c.at(x, y)
        c.house(x, y, a + (math.pi / 2 if rng.random() < 0.2 else 0), l, w, z, rng.uniform(5.6, 9.5), w * 0.62, ROOFS[rng.integers(4)], np.asarray(PALE_) * rng.uniform(0.85, 1.12), ASHLAR, hip=0.7 if rng.random() < 0.3 else 0, eaves=0.5, chimney=0.8, sunk=5)

    def ok(x, y, half):
        return x < 112 and abs(x - STEPS[0] + 4) > half + 12 and inside(x, y, RIM) and gap(x, y, RIM)[0] > half + 8 and abs(c.at(x + 5, y) - c.at(x - 5, y)) + abs(c.at(x, y + 5) - c.at(x, y - 5)) < 5

    c.settle(STREETS, ok, home, size=(11, 18), aspect=(0.55, 0.7), setback=3.6, spacing=(0.4, 3.5), skip=0.06, placed=placed)
    clear = lambda x, y: min(gap(x, y, s)[0] for s in (*STREETS, APPROACH, SOUTH)) > 7 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in placed)
    c.spread(260, (-340, 110, -95, 95), lambda x, y: ok(x, y, 0) and clear(x, y), (2.2, 4), 0.25, detail=1)
    c.spread(1500, (-1200, 1200, -1000, 1000), lambda x, y: not inside(x, y, RIM) and gap(x, y, RIM)[0] > 95 and min(gap(x, y, d)[0] for d in DIKES) > 22 and clear(x, y) and noise(x, y, 130) > 0.12, (3.4, 6.2), 0.55)
    c.reach = 16
    return c


def walls(c, level):
    line = dense(RIM, 6)
    crest = np.array([float(level(np.float64(np.clip(x, -350, 320)), np.float64(y + 40 * np.sign(y)))) for x, y in line])
    # Curtains run from tower to tower; each ward keeps its own height.
    marks = [int(np.argmin(np.linalg.norm(line - p, axis=1))) for p in RIM[:-1]] + [len(line) - 1]
    for k, (i, j) in enumerate(zip(marks, marks[1:])):
        if k == len(marks) - 2:
            continue
        top = max(float(np.median(crest[i : j + 1])), min(crest[i], crest[j]))
        ground = np.array([c.at(*p) for p in line[i : j + 1]])
        arnor.curtain(c, line[i : j + 1], np.minimum(ground, top) - 9, top + 13, 5, PALE_)
    for k, p in enumerate(RIM[1:-2], 1):
        top = LOW if p[0] < -70 else MID if p[0] < 125 else HIGH
        if p[0] == 322:
            continue
        great = k in (2, 5, 8, 11, 15, 18)
        arnor.tower(c, *p, top - 6, 7.4 if great else 5.4, 33 if great else 25, PALE_, foot=26, tiers=1, turn=math.atan2(p[1], p[0] * 0.3) + math.pi / 8)
    # The great gate looks west, between two drum towers, with the kings before it.
    arnor.gatehouse(c, -352, 0, LOW, math.pi, 10, 27, 16, PALE_, reach=1.5, tall=1.75)
    for side in (-1, 1):
        arnor.pennon(c, -365.5, side * 21.5, LOW + 34, math.pi, 4.4, 11)
        for n in range(2):
            x, y = -392 - 44 * n, side * 17 - 4 * n
            arnor.king(c, x, y, c.at(x, y), -side * math.pi / 2, 15)
    # Cross walls stand on the steps between the wards.
    for at, low, top, ends, w in ((STEPS[0], LOW, MID, (-84, 76), 8), (STEPS[1], MID, HIGH, (-66, 54), 7)):
        for a, b in ((ends[0], -12), (12, ends[1])):
            path = dense([(at + 2, a), (at + 2, b)], 5)[::-1]
            arnor.curtain(c, path, low - 4, top + 11, 5, PALE_, bay=9)
        arnor.gatehouse(c, at, 0, top, math.pi, w, 18, 10, PALE_, reach=1.15, tall=1.5)


def ward(c):
    """The middle ward: the hall of the council, the armoury and the shrine of the star."""
    placed = []
    z = MID
    for x, y, a, l, w, h in ((78, 28, 0.0, 52, 15, 14), (72, -36, 0.0, 44, 14, 11), (-24, 24, math.pi / 2, 34, 13, 11)):
        arnor.hall(c, x, y, a, l, w, z, h, w * 0.95)
        placed += [(*polar(t * l, a, x, y), w * 0.9) for t in (-0.38, 0, 0.38)]
    arnor.tower(c, -32, -34, z, 6.4, 40, arnor.CHALK, tiers=2, steep=3)
    placed.append((-32, -34, 12))
    return placed


def castle(c):
    """The royal castle: a broad donjon, a long hall across the crest and the Tower of the North over the cliff."""
    z = HIGH
    # The donjon is a square mass with four unlike corner towers.
    x, y = 214, -8
    c.box(x, y, 0, 54, 58, z - 6, z + 38, PALE_, ASHLAR, taper=0.95, top_kind=PAVING)
    for off, run, face in ((27, 58, 0), (29, 54, math.pi / 2), (27, 58, math.pi), (29, 54, -math.pi / 2)):
        n = round(run / 9)
        for k in range(n + 1):
            v = (k / n - 0.5) * (run - 7)
            c.box(*polar(off - 0.3, face, *polar(v, face + math.pi / 2, x, y)), face, 3.4, 2.2, z - 6, z + 35, PALE_, ASHLAR, taper=0.8)
        for k in range(n):
            v = ((k + 0.5) / n - 0.5) * (run - 7)
            for up, tall in ((8, 7), (22, 10)):
                c.window(*polar(off - 0.45 - up * 0.025, face, *polar(v, face + math.pi / 2, x, y)), z + up, face, 2.6, tall, out=0.35, pointed=True)
        edge = [polar(off - 0.6, face, *polar(v, face + math.pi / 2, x, y)) for v in np.linspace(-run / 2 + 1, run / 2 - 1, 12)]
        c.wall(np.array(edge), z + 36, z + 41, 2.6, PALE_, merlons=3.0, tall=1.6)
        spot = np.array([polar(off + 0.6, face, *polar(v, face + math.pi / 2, x, y)) for v in np.linspace(-run / 2 + 2, run / 2 - 2, round(run / 2.2))]).T
        c.boxes(*spot, face, 1.4, 0.9, z + 34.4, z + 36.6, PALE_)
    for sx, sy, r, h in ((-1, -1, 7.6, 50), (1, -1, 6.4, 44), (1, 1, 7.6, 56), (-1, 1, 6.4, 44)):
        arnor.tower(c, x + sx * 25, y + sy * 27, z, r, h, PALE_, foot=8, tiers=1, steep=2.7)
    # A steep roof stands inside the battlements.
    arnor.hall(c, x, y, math.pi / 2, 44, 26, z + 37, 7, 24, turrets=False)
    # The hall of the kings, with its great window over the southern wall.
    arnor.hall(c, 166, -8, math.pi / 2, 84, 17, z, 20, 19)
    # The Tower of the North grows out of the last rock above the drop.
    arnor.tower(c, 306, 2, z - 4, 13, 80, arnor.CHALK, foot=40, tiers=3, steep=3.4, levels=5)
    for a in (0.9, -0.9):
        arnor.tower(c, *polar(18, a, 304, 2), z - 6, 5, 48, arnor.CHALK, foot=44, levels=3, steep=3)
    # A flying bridge joins the donjon and the tower.
    c.bridge((241, 0, z + 30), (294, 2, z + 30), 5, 3, PALE_, arches=2, foot=z - 4, pier=4)
    return [(214, -8, 46), (166, -8, 30), (306, 2, 26), (166, 30, 14), (166, -44, 14)]
