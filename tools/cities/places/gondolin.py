"""Gondolin on the hill of Amon Gwareth in the plain of Tumladen.

The Silmarillion, chapters 13, 15, 16 and 23, and Unfinished Tales, part one, chapter 1. A level
green valley in a ring of mountains, a hill of stone in its midst, high white walls, the tall Tower
of the King, fountains, images of the Two Trees in gold and silver, and the black precipice of
Caragdur on the north side. The books give no plan. In ours the whole city climbs in rings to a
crag, with the King's house and the great tower on top. A causeway bends over the plain and the
water at the foot of the hill to the gate.
"""

import math

import numpy as np

import elven
from kit import *

BROW = spline([(-112, -186), (10, -216), (120, -188), (196, -118), (292, -84), (322, 34), (276, 160), (168, 214), (66, 184), (-10, 146), (-86, 148), (-196, 152), (-300, 88), (-318, -34), (-236, -92), (-196, -168)], 6, closed=True)
GATE = (-112.0, -186.0)
SOUTH = -math.pi / 2
CRAG = (52.0, 34.0)
# Heights of the streets behind the wall, at the foot of the crag and of the court on it.
LOW, HIGH, COURT = 46.0, 108.0, 136.0
FOOT = 84.0
RISER = 8.9
WAY = spline([GATE, (-108, -140), (-44, -128), (44, -140), (128, -104), (178, -30), (180, 54), (138, 122), (64, 132), (2, 96), (-14, 52), (8, 26), CRAG], 4)
CAUSEWAY = [(-300, -760, 0.6), (-268, -610, 6.0), (-226, -480, 15.0), (-178, -368, 27.0), (-136, -272, 39.0), (-112, -196, LOW)]
MERE = (182.0, -520.0)
WHITE_ = (0.755, 0.72, 0.65)
PAVE = (0.60, 0.58, 0.53)
# Most roofs are pale stone or lead, a few are blue slate.
ROOFS = ((0.43, 0.485, 0.52), (0.33, 0.405, 0.455), (0.59, 0.56, 0.50), (0.15, 0.225, 0.275))


def brow_at(a):
    """How far the brow lies from the crag in the direction `a`."""
    r = np.arange(FOOT, 460, 2.0)
    return float(r[np.argmin(inside(CRAG[0] + r * math.cos(a), CRAG[1] + r * math.sin(a), BROW))])


def lanes():
    """Rings of streets round the crag and lanes that climb between them."""
    turns = np.linspace(0, TAU, 73)
    rim = np.array([brow_at(a) for a in turns[:-1]])
    rim = np.convolve(np.concatenate([rim[-3:], rim, rim[:3]]), np.ones(7) / 7, "valid")
    at = lambda a, share: polar(FOOT + share * (np.interp(a % TAU, turns, np.append(rim, rim[0])) - FOOT), a, *CRAG)
    rings = [spline([at(a, share + 0.05 * math.sin(3 * a + 9 * share)) for a in turns[::3]], 5) for share in (0.22, 0.42, 0.62, 0.82)]
    climbs = []
    for k in range(17):
        a = k * TAU / 17 + 0.12
        low, high = (0.86, 0.36) if k % 2 else (0.64, 0.20)
        climbs.append(spline([at(a + 0.14 * q, low + (high - low) * q) for q in np.linspace(0, 1, 5)], 5))
    return [WAY, *rings, *climbs]


STREETS = lanes()


def build():
    c = City(510)
    # The wide valley leaves coarser steps between points, so openings stand further out.
    c.proud = 0.17
    noise, rng = c.noise, c.rng

    def level(x, y):
        """The streets climb in soft steps to a crag; the high way winds up on an even ramp."""
        near = np.hypot(x - CRAG[0], y - CRAG[1])
        edge = gap(x, y, BROW)[0]
        share = np.clip((near - FOOT) / np.maximum(near - FOOT + edge, 1), 0, 1)
        z = LOW + (HIGH - LOW) * (1 - share) ** 1.15 + 3.5 * noise(x, y, 60) * smooth(0, 40, edge)
        step = np.floor(z / RISER)
        z = RISER * (step + smooth(0.52, 0.98, z / RISER - step))
        z = np.maximum(z, LOW)
        # Spurs and clefts break the round of the crag.
        ragged = near + 13 * noise(x, y, 38) * smooth(64, 76, near)
        rock = 15 * (noise.broken(x, y, 30, 4) - 0.5) * smooth(68, 78, near)
        z = z + (COURT - z + rock) * smooth(FOOT + 14, 70, ragged)
        d, t = gap(x, y, WAY)
        ramp = LOW + (COURT - LOW) * smooth(-0.12, 1.0, t) ** 1.1
        return z + (np.minimum(ramp, COURT) - z) * smooth(17, 9.5, d) * smooth(0.0, 0.06, t)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        within = inside(x, y, BROW)
        out = np.where(within, 0, gap(x, y, BROW)[0])
        north = smooth(-60, 60, y) * smooth(-160, -40, x)
        top = np.where(within, level(x, y), LOW)
        # The hill falls in crags, sheer in the north.
        foot = np.maximum(17, 54 - 34 * north + 24 * noise(x, y, 80))
        t = smooth(foot, 3, out)
        crag = 17 * (noise.broken(x, y, 46, 4) - 0.5) * smooth(0, 14, out) * smooth(foot + 30, foot * 0.4, out)
        hill = top * t**1.25 + crag
        plain = 0.8 * noise.soft(x, y, 220)
        # Springs of the hill gather in still water round its foot and in a mere on the plain.
        ditch = smooth(24, 9, np.abs(out - foot - 24 - 12 * noise(x, y, 150)))
        mere = smooth(1.12, 0.92, np.hypot((x - MERE[0]) / 84, (y - MERE[1]) / 52) + 0.10 * noise(x, y, 60))
        leat = smooth(9, 5, gap(x, y, LEAT)[0])
        water = np.maximum(np.maximum(ditch, mere), leat)
        d = r + 130 * noise(x, y, 460)
        # Spurs and gullies run down from a crest of separate peaks.
        wild = noise.broken(x, y, 560, 5)
        spur = noise.broken(x + 900, y, 210, 4)
        peaks = 0.5 + 0.5 * noise(x, y, 430)
        ring = smooth(940, 1750, d) ** 1.15 * (130 + 360 * peaks + 470 * (wild - 0.3)) + 120 * (spur - 0.45) * smooth(980, 1300, d)
        talus = 26 * smooth(860, 1120, d) * (0.5 + 0.5 * noise(x, y, 160))
        return (np.maximum(plain, 0) + np.maximum(hill, 0)) * (1 - water) - 3.4 * water + np.maximum(ring, 0) + talus

    def soil(x, y):
        """Fields fill the plain between the water and the woods under the mountains."""
        out = gap(x, y, BROW)[0]
        return ~inside(x, y, BROW) * smooth(112, 124, out) * (np.hypot(x, y) + 90 * noise(x, y, 300) < 850) * (np.hypot((x - MERE[0]) / 118, (y - MERE[1]) / 84) > 1)

    def extra(x, y, z, slope):
        within = inside(x, y, BROW)
        out = gap(x, y, BROW)[0]
        # Whole stretches of the fields are ripe.
        yield 0.75 * soil(x, y) * smooth(-0.1, 0.35, noise(x, y, 130)), (0.30, 0.245, 0.055), SOIL
        # Caragdur is black among the grey crags.
        yield 0.93 * (~within) * smooth(20, 90, y) * smooth(60, 40, out) * smooth(0, 40, x) * (slope > 0.5), (0.035, 0.035, 0.04), ROCK
        yield 0.9 * within * smooth(0.62, 0.42, slope) * smooth(-0.6, -0.4, noise(x, y, 60)), PAVE, PAVING

    fine = np.arange(-416, 417, 6.4)
    far = np.concatenate([np.arange(-2050, -820, 41), np.arange(-820, -420, 20)])
    grid = np.concatenate([far, fine, -far[::-1]])
    c.ground(grid, grid, height, c.land((0.105, 0.170, 0.045), (0.29, 0.29, 0.28), snow=350, extra=extra, soil=soil, steep=(0.5, 0.9)))
    span = np.arange(-720, 721, 60.0)
    c.sea(span, span, -0.8, (0.045, 0.10, 0.115), step=10)
    for k, line in enumerate(STREETS):
        if k == 0:
            c.road(line, 8, (0.66, 0.64, 0.58), lift=0.4)
            continue
        # Lanes stop where the rock is too steep to pave.
        z = [[c.at(x + u, y + v) for u, v in ((0, 0), (3, 0), (-3, 0), (0, 3), (0, -3))] for x, y in line]
        good = np.array([max(q) - min(q) < 3.4 for q in z])
        for run in np.split(np.arange(len(line)), np.flatnonzero(~good)):
            run = run[good[run]]
            if len(run) > 3:
                c.road(line[run], 4.6, (0.66, 0.64, 0.58), lift=0.4)

    walls(c)
    causeway(c)
    springs(c)
    placed = crown(c, level)
    # Towers of the great houses, each of its own height.
    for k in range(11):
        x, y = polar(108 + (k * 47) % 118, k * 2.4 + 0.5, *CRAG)
        if not inside(x, y, BROW) or gap(x, y, BROW)[0] < 22 or min(gap(x, y, s)[0] for s in STREETS) < 5:
            continue
        around = [c.at(*polar(9, q * TAU / 8, x, y)) for q in range(8)]
        if max(around) - min(around) > 11:
            continue
        elven.tower(c, x, y, c.at(x, y) - 1, 4.2 + k % 3 * 0.5, 38 + (k * 17) % 27, WHITE_, ROOFS[k % 4], levels=3, foot=20)
        placed.append((x, y, 11))
    for k in range(260):
        # Thin spires rise everywhere between the roofs.
        x, y = rng.uniform(-300, 310), rng.uniform(-205, 205)
        if len(placed) > 48 or not inside(x, y, BROW) or gap(x, y, BROW)[0] < 14 or math.hypot(x - CRAG[0], y - CRAG[1]) < FOOT + 8:
            continue
        if min(gap(x, y, s)[0] for s in STREETS) < 5.5 or any(math.hypot(x - u, y - v) < m + 13 for u, v, m in placed):
            continue
        needle(c, x, y, c.at(x, y), rng.uniform(1.7, 2.7), rng.uniform(26, 50))
        placed.append((x, y, 4))
    # Halls of the lords and round halls break the rows of houses.
    for a, r, l, w in ((3.5, 150, 34, 12), (4.4, 128, 32, 11), (5.3, 160, 32, 11), (0.3, 150, 30, 11), (2.7, 190, 32, 11)):
        x, y = polar(r, a, *CRAG)
        z = max(c.at(*q) for q in c.corners(x, y, a + math.pi / 2, l, w))
        elven.hall(c, x, y, a + math.pi / 2, l, w, z, 11, ROOFS[0], WHITE_, rise=12)
        placed += [(*polar(t * l, a + math.pi / 2, x, y), w * 1.05) for t in (-0.36, 0, 0.36)]
    for a, r, size in ((3.1, 210, 7), (4.0, 190, 6.4), (5.7, 140, 6), (1.2, 128, 6), (3.9, 255, 5.5)):
        x, y = polar(min(r, brow_at(a) - 22), a, *CRAG)
        elven.dome(c, x, y, c.at(x, y), size, 10, WHITE_, ROOFS[2], bays=8)
        placed.append((x, y, size * 1.6))
    for a, r in ((3.75, 165), (4.75, 175), (2.95, 270), (0.0, 205), (2.2, 150)):
        x, y = polar(min(r, brow_at(a) - 24), a, *CRAG)
        z = c.at(x, y)
        c.lathe(x, y, [(9, z - 6), (9, z + 0.8), (0, z + 0.8)], (0.62, 0.60, 0.54), PAVING, 20)
        fountain(c, x, y, z + 0.8, 4.0, 8)
        placed.append((x, y, 10))

    def home(x, y, a, l, w):
        z = max(c.at(*p) for p in c.corners(x, y, a, l, w))
        if rng.random() < 0.3:
            c.box(x, y, a, l + 1, w + 1, z - 7, z + 0.5, PAVE, ASHLAR)
            elven.house(c, x, y, a, l, w, z + 0.5, rng.uniform(6.5, 11), ROOFS[rng.integers(4)], WHITE_)
        else:
            terrace(c, x, y, a, l, w, z)

    def ok(x, y, half):
        if not inside(x, y, BROW) or gap(x, y, BROW)[0] < half + 6 or math.hypot(x - CRAG[0], y - CRAG[1]) < FOOT + 2 + half:
            return False
        z = [c.at(x + u, y + v) for u, v in ((6, 0), (-6, 0), (0, 6), (0, -6))]
        return max(z) - min(z) < 6.5 and all(gap(x, y, s)[0] > half + 1.2 for s in STREETS)

    c.settle(STREETS, ok, home, size=(9, 15), aspect=(0.6, 0.8), setback=2.6, spacing=(0.3, 2.2), skip=0.03, placed=placed)
    clear = lambda x, y: ok(x, y, 2) and all(math.hypot(x - u, y - v) > m + 2.5 for u, v, m in placed)
    c.spread(900, (-320, 320, -220, 210), clear, (2.2, 3.8), 0.0, color=(0.10, 0.155, 0.045), steep=1.4)
    c.spread(1100, (-1250, 1250, -1250, 1250), lambda x, y: 880 < math.hypot(x, y) + 90 * noise(x, y, 300) and noise(x, y, 170) > -0.1, (6, 10), 0.6, detail=-1)
    # Trees ring the mere.
    for k in range(30):
        a = k * TAU / 30
        x, y = MERE[0] + 106 * math.cos(a), MERE[1] + 74 * math.sin(a)
        if gap(x, y, LEAT)[0] > 12:
            c.tree(x, y, rng.uniform(4, 5.6), detail=0)
    c.reach = 22
    return c


LEAT = spline([(118, -262), (128, -330), (156, -400), (176, -470)], 6)


def terrace(c, x, y, a, l, w, z):
    """A white house of two or three stepped blocks with flat roofs behind parapets."""
    rng = c.rng
    tone = c.tint(WHITE_, 0.08)
    h = rng.uniform(5.5, 9)
    blocks = [(0.0, l, w, z - 7, z + h)]
    shift = rng.choice([-1, 1]) * l * 0.18
    blocks.append((shift, l * 0.6, w * 0.78, z + h, z + h + rng.uniform(3, 5.5)))
    for k, (off, length, width, low, high) in enumerate(blocks):
        spot = polar(off, a, x, y)
        c.box(*spot, a, length, width, low, high, tone, PLASTER, top_color=np.asarray(ROOFS[2]) * 0.95, top_kind=PAVING)
        floor = z if k == 0 else low
        for n, (reach, run) in enumerate(((width / 2, length), (length / 2, width), (width / 2, length), (length / 2, width))):
            face = a - math.pi / 2 + n * math.pi / 2
            count = max(1, round(run / 3.6))
            for i in range(count):
                q = polar(reach, face, *polar((i + 0.5) * run / count - run / 2, face + math.pi / 2, *spot))
                door = k == 0 and n % 2 == 0 and i == count // 2
                c.window(*q, floor + (0 if door else (high - floor) * 0.28), face, 1.3 if door else 1.1, (high - floor) * 0.48, color=(0.12, 0.10, 0.08) if door else None, pointed=True)
    if rng.random() < 0.3:
        spot = polar(shift, a, x, y)
        c.dome(*spot, blocks[1][4], w * 0.3, ROOFS[rng.integers(3)], PLASTER, 0.9, 10, 3)


def needle(c, x, y, z, r, h):
    """A thin white spire on a square foot."""
    a = c.rng.uniform(0, TAU)
    c.box(x, y, a, r * 3.2, r * 3.2, z - 6, z + h * 0.16, WHITE_, ASHLAR)
    c.lathe(x, y, [(r * 1.25, z + h * 0.16), (r, z + h * 0.22), (r * 0.82, z + h * 0.70), (r * 1.15, z + h * 0.72), (r * 1.15, z + h * 0.74), (r * 0.7, z + h * 0.75), (0, z + h * 1.12)], WHITE_, PLASTER, 8)
    for k in range(4):
        face = a + k * math.pi / 2
        c.window(*polar(r * 1.6, face, x, y), z + h * 0.03, face, r * 0.9, h * 0.09, pointed=True)
        c.window(*polar(r * 0.95, face, x, y), z + h * 0.55, face, r * 0.45, h * 0.1, pointed=True)


def walls(c):
    """The high white wall follows the crooked brow."""
    line = BROW if not turns_right(BROW, (0, 0)) else BROW[::-1]
    k = int(np.argmin(np.linalg.norm(line - GATE, axis=1)))
    line = np.roll(line[:-1], -k, axis=0)
    line = line[4:-3]
    foot = np.min([c.height(line[:, 0] + u, line[:, 1] + v) for u, v in ((0, 0), (10, 0), (-10, 0), (0, 10), (0, -10))], axis=0)
    elven.curtain(c, line, np.minimum(foot, LOW) - 22, np.full(len(line), LOW + 25), 5, WHITE_, bay=11)
    n = len(line)
    for i, k in enumerate(np.linspace(0, n - 1, 23).astype(int)[1:-1]):
        # Round towers flare at the foot and need level ground.
        if i % 3 == 1 and LOW - foot[k] < 10:
            elven.tower(c, *line[k], LOW - 6, 6.4, 54, WHITE_, ROOFS[i % 2], foot=LOW - foot[k] + 12, levels=3)
            continue
        # Square buttressed towers with a tall cap stand between the round ones.
        d = line[min(k + 1, n - 1)] - line[k - 1]
        a = math.atan2(d[1], d[0])
        c.box(*line[k], a, 11, 11, foot[k] - 18, LOW + 34, WHITE_, ASHLAR)
        c.box(*line[k], a, 12.6, 12.6, LOW + 34, LOW + 37, WHITE_, PLASTER)
        c.prism(c.corners(*line[k], a, 8.4, 8.4), LOW + 37, LOW + 60, WHITE_, PLASTER, taper=0.04)
        for q in range(4):
            face = a + q * math.pi / 2
            c.window(*polar(5.5, face, *line[k]), LOW + 25, face, 1.8, 6, pointed=True)


def causeway(c):
    """A long road on arches bends over the plain and the water and climbs to the gate."""
    white = (0.68, 0.665, 0.62)
    c.road(spline([(-420, -1500), (-300, -1150), (-330, -900), CAUSEWAY[0][:2]], 9), 13, white, lift=0.35)
    path = spline(CAUSEWAY, 30)
    for k, (a, b) in enumerate(zip(path, path[1:])):
        run = math.hypot(*(b - a)[:2])
        c.bridge(tuple(a), tuple(b), 13, 2.2, WHITE_, 1, 0, 1.4, foot=-5, pier=5.5)
        if k % 2 == 0:
            d = (b - a)[:2] / run
            for side in (-1, 1):
                x, y = a[:2] + np.array([-d[1], d[0]]) * side * 7.4
                c.box(x, y, math.atan2(d[1], d[0]), 3.2, 3.2, -5, a[2] + 3, WHITE_, ASHLAR)
                c.lathe(x, y, [(1.0, a[2] + 3), (0.7, a[2] + 8), (1.1, a[2] + 8.4), (0, a[2] + 12)], WHITE_, PLASTER, 6)
    gx, gy = GATE
    c.box(gx, gy - 4, 0, 30, 24, LOW - 40, LOW + 0.3, WHITE_, ASHLAR, top_kind=PAVING)
    # The gate stands between two great towers of unequal height.
    elven.gate(c, gx, gy + 3, LOW, SOUTH, 15, 27, 5, WHITE_)
    for side, h in ((-1, 62), (1, 78)):
        elven.tower(c, gx + side * 25, gy + 4, LOW - 4, 9.5, h, WHITE_, ROOFS[0], sides=16, levels=4, foot=30)
        leafs = polar(side * 4.6, SOUTH + math.pi / 2, gx, gy + 9)
        c.box(*leafs, SOUTH + math.pi / 2 + side * 0.9, 7.6, 0.5, LOW, LOW + 15, (0.44, 0.45, 0.46), METAL)
    # The guard-house of the lower end.
    x, y, _ = CAUSEWAY[0]
    for side in (-1, 1):
        elven.tower(c, x + side * 13, y - 6, c.at(x + side * 13, y - 6), 3.4, 24, WHITE_, ROOFS[0], levels=2, foot=5)


def springs(c):
    """Springs break from the rock under the wall and fall into the water below."""
    for a, width in ((4.72, 5), (5.25, 7), (5.9, 5), (3.55, 6), (4.12, 4)):
        r = brow_at(a) + np.linspace(9, 78, 24)
        line = np.column_stack([CRAG[0] + r * math.cos(a), CRAG[1] + r * math.sin(a)])
        side = np.array([-math.sin(a), math.cos(a)]) * width * 0.4
        z = np.max([c.height(*(line + side * q).T) for q in (-1, 0, 1)], axis=0)
        z = np.maximum(np.maximum.accumulate(z[::-1])[::-1], -1.4)
        end = int(np.argmax(z <= -1.0)) or len(z) - 1
        c.fall(np.column_stack([line, z])[: end + 2], width, lift=0.8)


def crown(c, level):
    """The crag: the King's house, the court of the Trees, and the Tower of the King above all."""
    z = COURT + 0.4
    x, y = CRAG
    ring = [polar(70 if k % 2 else 62, k * TAU / 14, x, y) for k in range(14)]
    c.prism(ring, z - 16, z, (0.62, 0.60, 0.55), ASHLAR, top_kind=PAVING)
    # The front of the court looks over the city to the gate.
    face = math.atan2(GATE[1] - y, GATE[0] - x)
    elven.rail(c, [*ring, ring[0]], z, WHITE_)
    a = face - math.pi / 2
    put = lambda u, v: polar(v, face, *polar(u, a, x, y))
    elven.hall(c, *put(0, -10), a, 66, 18, z, 21, ROOFS[0], WHITE_, rise=20, porch=3.2, bay=4.6)
    elven.hall(c, *put(-40, 8), face, 34, 12, z, 13, ROOFS[1], WHITE_, rise=13)
    elven.dome(c, *put(42, 4), z, 10, 16, WHITE_, ROOFS[2], bays=10)
    for u, v, r, h in ((-38, -26, 5.0, 58), (-18, -46, 3.8, 40), (38, -24, 4.6, 48), (26, 40, 3.0, 24), (-26, 40, 3.0, 24)):
        elven.tower(c, *put(u, v), z, r, h, WHITE_, ROOFS[0], levels=3, foot=44)
    # The Tower of the King: a slender shaft in three stages.
    tx, ty = put(10, -36)
    c.box(tx, ty, a, 30, 30, z, z + 26, WHITE_, ASHLAR)
    for q in range(4):
        corner = polar(20, a + math.pi / 4 + q * math.pi / 2, tx, ty)
        needle(c, *corner, z + 6, 2.4, 46)
        for u in (-7, 0, 7):
            side = a + q * math.pi / 2
            c.window(*polar(15, side, *polar(u, side + math.pi / 2, tx, ty)), z + 6, side, 3, 14, pointed=True)
    elven.tower(c, tx, ty, z + 26, 10.5, 112, WHITE_, ROOFS[0], sides=20, fins=10, levels=7, steep=6.0, foot=4)
    for u, color in ((-18, (0.78, 0.50, 0.12)), (18, (0.66, 0.70, 0.74))):
        tree(c, *put(u, 25), z, color)
    fountain(c, *put(0, 32), z, 8, 13)
    # A great stair on arches climbs the crag from the streets to the court.
    x0, y0 = put(0, FOOT + 24)
    low = c.at(x0, y0)
    run = FOOT + 24 - 66
    c.stairs(x0, y0, face + math.pi, 13, low, z, run, (0.68, 0.665, 0.62), 34)
    for side in (-7.6, 7.6):
        a_, b_ = put(side, FOOT + 24), put(side, 66)
        c.bridge((*a_, low + 1.6), (*b_, z + 1.6), 2.4, 1.6, WHITE_, 3, 0, 0, foot=low - 6, pier=3)
        elven.tower(c, *put(side * 1.35, FOOT + 24), low, 2.4, 20, WHITE_, ROOFS[0], levels=1, foot=8)
    # Houses cling to the ledges of the crag.
    for k in range(13):
        q = face + 0.5 + k * (TAU - 1.0) / 12
        r = 80 + 5 * math.sin(k * 2.1)
        px, py = polar(r, q, x, y)
        if gap(px, py, WAY)[0] > 11:
            terrace(c, px, py, q + math.pi / 2, 11, 7.5, c.at(*polar(r + 3, q, x, y)) + 2)
    return [(*CRAG, FOOT)]


def tree(c, x, y, z, color):
    """A tree wrought of metal, with thin leaves on every bough."""
    rng = np.random.default_rng(9 if color[0] > color[2] else 23)
    c.lathe(x, y, [(6, z), (6, z + 0.8), (5.4, z + 0.8), (5.4, z + 0.5), (0, z + 0.5)], WHITE_, ASHLAR, 24)
    c.lathe(x, y, [(1.5, z + 0.4), (0.85, z + 1.8), (0.6, z + 6), (0.42, z + 11)], color, METAL, 9)
    for k in range(15):
        a, start = k * 2.4, 5.2 + 0.45 * k
        reach = (6.6 - 0.27 * k) * rng.uniform(0.85, 1.1)
        t = np.linspace(0, 1, 6)
        bough = np.column_stack([x + reach * t * math.cos(a), y + reach * t * math.sin(a), z + start + (4.6 - 0.05 * k) * t**0.75 - 1.6 * t**3])
        c.tube(bough, 0.24, color, METAL, 5, r1=0.05)
        for u in np.linspace(0.32, 1, 11):
            p = [np.interp(u, t, bough[:, i]) for i in range(3)]
            for _ in range(3):
                q = p + rng.normal(0, 0.55, 3)
                b, lean, size = rng.uniform(0, TAU), rng.uniform(-0.9, 0.9), rng.uniform(0.6, 1.0)
                out = np.array([math.cos(b) * math.cos(lean), math.sin(b) * math.cos(lean), math.sin(lean)])
                side = np.array([-math.sin(b), math.cos(b), 0]) * size * 0.3
                blade = [q, q + out * size * 0.5 + side, q + out * size, q + out * size * 0.5 - side]
                tone = np.asarray(color) * rng.uniform(0.75, 1.2)
                c.quads(blade, tone, METAL)
                c.quads(blade[::-1], tone, METAL)


def fountain(c, x, y, z, r, h):
    c.lathe(x, y, [(r, z), (r, z + 1), (r * 0.92, z + 1), (r * 0.92, z + 0.5), (0, z + 0.5)], WHITE_, ASHLAR, 32)
    c.lathe(x, y, [(r * 0.92, z + 0.8), (0, z + 0.8)], (0.06, 0.14, 0.15), WATER, 32)
    c.lathe(x, y, [(r * 0.13, z + 0.5), (r * 0.07, z + h * 0.2), (r * 0.36, z + h * 0.3), (r * 0.34, z + h * 0.33), (r * 0.05, z + h * 0.3), (r * 0.04, z + h * 0.42)], WHITE_, PLASTER, 16)
    t = np.linspace(0, 1, 9)
    for k in range(12):
        a = k * TAU / 12
        d = r * 0.72 * t
        c.fall(np.column_stack([x + d * math.cos(a), y + d * math.sin(a), z + h * (0.42 + 2.3 * t - 2.66 * t**2)]), 0.32, lift=0)
