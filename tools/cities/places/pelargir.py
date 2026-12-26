"""Pelargir, the haven of the Faithful upon Anduin, whose name means the garth of royal ships.

The Return of the King, book V, chapter 9, and appendix A. The books name the haven, its quays
and the great fleet; three docks joined by a round inner harbour, walls and houses are a
reconstruction of a port of Gondor.
The Sirith joins Anduin beside the town, as on the maps. Down the river lies the fleet of Umbar
as Aragorn found it: great ships with black sails, and some set on fire.
"""

import math

import numpy as np

from folk import DARK, FAIR, strewn
from kit import *
from lamps import person, rider
from war import host_of, ranks

S = 1.35
WALL = svg("M-168-150L-60-196 80-186 176-104 200 12 158 128 44 192-86 184-176 138", S)[0]
RING = np.vstack([WALL, WALL[:1]])
STREETS = [svg(d, S)[0] for d in ("M66 0Q120-4 196 12", "M60-170Q92-90 66 0T54 176", "M-60-186Q-44-140 20-122T150-112", "M-70 178Q-30 134 30 128T160 116", "M130-140Q152 0 122 148")]
CANALS = [svg(d, S)[0] for d in ("M-250-84L-30-84", "M-250 0L10 0", "M-250 88L-34 88", "M-30-84Q22-60 10 0T-34 88")]
POOL = (12 * S, 0)
SIRITH = spline([(-330, 400), (-200, 372), (-60, 390), (130, 372), (330, 440), (560, 420), (820, 560), (1150, 560), (1600, 760)], 14)
CORSAIRS = (-520.0, -620.0)
QUAY = 7.0
PALE_ = (0.60, 0.57, 0.49)
ROOFS = ((0.29, 0.115, 0.05), (0.25, 0.10, 0.05), (0.13, 0.16, 0.18), (0.24, 0.19, 0.13), (0.14, 0.19, 0.22))


def water(x, y):
    """Distance to the edge of the docks, below zero on the water."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    d = np.min([gap(x, y, line)[0] for line in CANALS], axis=0) - 13 * S
    d = np.minimum(d, np.hypot(x - POOL[0], y - POOL[1]) - 38 * S)
    return np.minimum(d, x + 176 * S)


def build():
    c = City(2350)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d, _ = gap(x, y, RING)
        town = inside(x, y, RING)
        w = water(x, y)
        s = np.where(town, d, -d)
        land = 5.4 + 1.3 * noise.soft(x, y, 110) * smooth(-10, -60, s) + 6 * smooth(60, 260, x)
        land = land + 46 * smooth(700, 1500, np.hypot(x, y)) * noise.soft(x, y, 380) * (x > 0)
        bank = x + (176 + 12 * noise(x, y, 90) * smooth(170, 260, np.abs(y))) * S
        z = np.where(np.abs(y) > 160 * S, land * smooth(-14, 12, bank) - 9 * smooth(6, -22, bank), np.where(w > 0, land, -9))
        # The river is a mile wide, and low fields lie beyond it.
        z = np.minimum(z, carve(z, gap(x, y, SIRITH)[0], -7, 24, 40)) if np.ndim(z) else z
        return np.where(x < -900 + 60 * noise(x, y, 220), -9 + 14 * smooth(-880, -960, x + 60 * noise(x, y, 220)), z)

    def soil(x, y):
        return smooth(30, 60, gap(x, y, RING)[0]) * ~inside(x, y, RING) * (x > -200) * (np.hypot(x, y) < 1000)

    def extra(x, y, z, slope):
        yield 0.85 * inside(x, y, RING), (0.42, 0.40, 0.33), PAVING
        yield smooth(3.4, 1, z) * smooth(-6, 0, z), (0.36, 0.33, 0.24), GRASS

    far = np.concatenate([np.arange(-1600, -900, 60), np.arange(-900, -340, 34)])
    grid = np.concatenate([far, np.arange(-340, 341, 5.6), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.16, 0.185, 0.065), extra=extra, soil=soil))
    c.sea(np.arange(-1600, 121, 86), np.arange(-1600, 1601, 100), 0.0, (0.045, 0.085, 0.085))
    c.river(SIRITH[8:], 74, 0.05, (0.050, 0.095, 0.09))
    quays(c)
    for line in STREETS:
        c.road(dense(line, 5), 7, (0.50, 0.47, 0.39), lift=0.4)
    c.road(spline([(266, -16), (340, -30), (620, 40), (1400, 0)], 9), 7, (0.36, 0.31, 0.21), GRASS, lift=0.3)
    walls(c)
    lord(c)
    lighthouse(c)
    placed = [(112 * S, 0, 46), (-97 * S, 42 * S, 0), (-97 * S, -44 * S, 0)]
    arsenal(c)

    def ok(x, y, half):
        if -152 * S < x < -44 * S and abs(y) < 74 * S:
            return False
        return inside(x, y, RING) and gap(x, y, RING)[0] > half + 9 and float(water(x, y)) > half + 9 and x > -166 * S

    def home(x, y, a, l, w):
        tone = ((0.66, 0.60, 0.48), (0.62, 0.52, 0.38), (0.70, 0.67, 0.58), (0.55, 0.50, 0.42))[rng.integers(4)]
        c.house(x, y, a + (math.pi / 2 if rng.random() < 0.3 else 0), l, w, c.at(x, y), rng.choice([6, 8.8, 9.2]), w * rng.uniform(0.36, 0.5), ROOFS[rng.integers(5)], tone, PLASTER if rng.random() < 0.7 else ASHLAR, hip=0.8 if rng.random() < 0.5 else 0, chimney=0.5, sunk=2)

    more = []
    for y in (-118, -50, 50, 122):
        more.append(np.array([(-160 * S, y * S), (-20 * S, y * S)]))
    for x in (92, 104, 160):
        more.append(np.array([(x * S, -140 * S), (x * S, 130 * S)]))
    for y in (-152, -92, -60, 60, 92, 152):
        more.append(np.array([(-40 * S, y * S), (180 * S, y * S)]))
    c.settle([*STREETS, *more], ok, home, size=(10, 15.5), aspect=(0.62, 0.8), setback=3.4, spacing=(0.2, 1.6), skip=0.04, placed=placed)
    clear = lambda x, y: all(math.hypot(x - u, y - v) > m + 2.4 for u, v, m in placed) and min(gap(x, y, s)[0] for s in STREETS) > 6
    c.spread(330, (-220, 270, -260, 260), lambda x, y: ok(x, y, -2) and clear(x, y), (2, 3.8), 0.12, detail=1)
    c.spread(1200, (-220, 1200, -1200, 1200), lambda x, y: c.at(x, y) > 4 and not inside(x, y, RING) and gap(x, y, RING)[0] > 16 and noise(x, y, 110) > 0.02 and gap(x, y, SIRITH)[0] > 46 and gap(x, y, [(266, -16), (340, -30), (620, 40), (1400, 0)])[0] > 12, (3, 5.6), 0.12)
    fleet(c)
    corsairs(c)
    townsfolk(c)
    grey_company(c)
    c.reach = 14
    return c


def quays(c):
    """Stone faces round every dock, found by walking the edge of the water."""
    y0 = [-84 * S, 0, 88 * S]
    half = 13 * S
    left = -174 * S
    ring = arc(38 * S, 0, TAU, 5, *POOL)
    lines = []
    for y in y0:
        for side in (-1, 1):
            lines.append([(x, y + side * half) for x in np.arange(left, 60 * S, 6)])
    curve = CANALS[3]
    normal = np.gradient(curve, axis=0)
    normal = np.column_stack([-normal[:, 1], normal[:, 0]]) / np.linalg.norm(normal, axis=1, keepdims=True)
    lines += [curve + normal * half, curve - normal * half, np.array(ring)]
    for y in (-30 * S, -y0[2]):
        lines.append([(CANALS[0][-1][0], y)])
    for (x, y), turn in ((CANALS[0][-1], 1), (CANALS[2][-1], 1)):
        lines.append([polar(half, a, x, y) for a in np.linspace(-math.pi / 2, math.pi / 2, 14)])
    lines.append([(left - 2, y) for y in np.arange(-158 * S, 158 * S, 6)])
    for line in lines:
        line = np.asarray(line, float)
        run = []
        for p in [*line, None]:
            if p is not None and abs(float(water(*p))) < 2.6:
                run.append(p)
                continue
            if len(run) > 1:
                q = np.array(run)
                d = q[-1] - q[0]
                m = q[len(q) // 2]
                n = np.array([-d[1], d[0]]) / max(np.linalg.norm(d), 1e-6)
                if float(water(*(m + n * 4))) < 0:
                    q = q[::-1]
                c.wall(q, -9, np.full(len(q), QUAY), 6.5, (0.52, 0.49, 0.41), merlons=0, batter=0.02)
                for p_ in q[::3]:
                    c.lathe(*p_, [(0.3, QUAY), (0.42, QUAY + 1.4), (0, QUAY + 1.7)], (0.25, 0.23, 0.2), ASHLAR, 6)
            run = []


def walls(c):
    line = dense(WALL, 6)
    if turns_right(np.vstack([line, line[:1]]), (0, 0)):
        line = line[::-1]
    gate = np.array((198.5 * S, 12 * S))
    run = []
    for p in [*line, None]:
        if p is not None and np.linalg.norm(p - gate) > 9:
            run.append(p)
            continue
        if len(run) > 2:
            c.wall(np.array(run), -8, np.full(len(run), 23.0), 5.4, PALE_, batter=0.06, merlons=3)
        run = []
    for p in WALL:
        c.tower(*p, -8, 8.6, 41, PALE_, sides=18, windows=3)
    c.arch(*gate, 0.05, 8, 10, 12, 18, 18, c.at(*gate) - 0.4, PALE_, door=OAK)
    for side in (-1, 1):
        c.tower(gate[0], gate[1] + side * 13.5, -4, 6.6, 42, PALE_, top="spire", roof=ROOFS[4], sides=16)
    for y in (-84, 0, 88):
        # Every dock is guarded by a pair of sea towers.
        for side in (-1, 1):
            c.tower(-170 * S, (y + side * 20) * S, -9, 7.4, 44, PALE_, top="spire", roof=ROOFS[4], sides=18, windows=3)


def lord(c):
    x, y = 112 * S, 0
    z = c.at(x, y)
    white, roof = (0.70, 0.68, 0.61), (0.13, 0.19, 0.22)
    c.lathe(x, y, [(42, z - 6), (41, z + 3), (0, z + 3)], PALE_, ASHLAR, 8, flat=True)
    z += 3
    c.house(x, y, 0.06, 56, 19, z, 14, 9, roof, white, ASHLAR, storeys=2, hip=0.7, chimney=0, sunk=0.5)
    c.house(x, y, 0.06 + math.pi / 2, 46, 16, z, 12.5, 8, roof, white, ASHLAR, storeys=2, hip=0.7, chimney=0, sunk=0.5)
    c.tower(x, y, z, 7, 46, white, top="dome", roof=(0.55, 0.44, 0.18), sides=20, windows=3)
    c.stairs(x - 48, y, 0, 12, c.at(x - 50, y), z, 9, PALE_, 10)
    for k in range(6):
        c.tree(*polar(34, k * TAU / 6 + 0.5, x, y), 3.2, z=z, color=(0.07, 0.11, 0.04), detail=1)


def lighthouse(c):
    """A beacon on an islet in the round inner harbour."""
    x, y = POOL
    white = (0.70, 0.68, 0.61)
    c.lathe(x, y, [(13, -9), (12, 5), (11, 5.6), (0, 5.6)], PALE_, ASHLAR, 20)
    c.lathe(x, y, [(6.6, 5), (5.6, 12), (4.6, 44), (6.4, 47), (6.4, 48.4), (0, 48.4)], white, ASHLAR, 16)
    c.arcade([polar(4.2, a, x, y) for a in np.linspace(0, TAU, 9)], 48.4, 3, 5, 0.32, white)
    c.blob(x, y, 51, 1.7, (0.75, 0.32, 0.07), GLOW, 1.3, 0.2, 4, 8, base=-1)
    c.dome(x, y, 53.8, 5, (0.55, 0.44, 0.18), METAL, 0.8, 16)
    for level in (16, 26, 36):
        for a in np.arange(4) * math.pi / 2 + 0.4:
            c.window(*polar(5.5 - 0.03 * (level - 12), a, x, y), level, a, 1.1, 2.8)


def arsenal(c):
    """Long ship-sheds between the docks, open to the water at both ends."""
    for y in (-44, 42):
        for k in range(4):
            x = (-136 + 26 * k) * S
            c.house(x, y * S, math.pi / 2, 46, 22, c.at(x, y * S), 9, 8, (0.22, 0.16, 0.10), (0.56, 0.52, 0.44), ASHLAR, windows=False, door=False, chimney=0, sunk=2)
            for side in (-1, 1):
                c.window(x, y * S + side * 23, c.at(x, y * S), side * math.pi / 2, 9, 8.6, color=(0.03, 0.025, 0.02), frame=0.7, out=0.15)


def fleet(c):
    brown, pale = (0.27, 0.17, 0.09), (0.60, 0.57, 0.49)
    white, blue = (0.72, 0.71, 0.66), (0.10, 0.16, 0.27)
    for x, y, a, size, sail in (
        (-206, -84, 0.05, 40, True), (-128, -79, 0.0, 36, False), (-72, -89, 3.14, 34, False), (-214, 2, 3.1, 46, True), (-122, 5, 0.0, 38, False), (-68, -5, 0.0, 34, False),
        (-206, 88, -0.05, 38, True), (-122, 93, 3.14, 36, False), (-70, 83, 0.0, 32, False), (-8, 14, 1.2, 28, False), (34, -14, 1.9, 28, False),
    ):
        c.ship(x * S, y * S, 0.4, a, size, brown if sail and y else pale, white if y else blue, furled=not sail)
    for x, y, a, size in ((-430, -160, 1.2, 46), (-560, 120, 1.9, 46), (-400, 330, 1.4, 40)):
        c.ship(x, y, 0.4, a, size, brown, white)
    for _ in range(26):
        x, y = c.rng.uniform(-300, -20), c.rng.uniform(-150, 150)
        if float(water(x, y)) < -9 and math.hypot(x - POOL[0], y) > 18:
            c.boat(x, y, 0.3, c.rng.uniform(0, 3), c.rng.uniform(5, 9), np.asarray(OAK) * c.rng.uniform(1.4, 2.6), prow=0.12)


def townsfolk(c):
    """Sailors, porters and townspeople along the docks and in the streets."""
    rng = np.random.default_rng(421)
    robes = ((0.10, 0.16, 0.30), (0.60, 0.58, 0.52), (0.40, 0.12, 0.08), (0.30, 0.24, 0.14), (0.14, 0.22, 0.13), (0.42, 0.33, 0.17))
    spots = []
    for line in STREETS:
        spots += strewn(c, rng, dense(line, 5), 34, 2.6)
    for y in (-118, -50, 50, 122):
        spots += strewn(c, rng, np.array([(-160 * S, y * S), (-20 * S, y * S)]), 16, 2.2)
    for _ in range(900):
        x, y = rng.uniform(-172, 60) * S, rng.uniform(-150, 150) * S
        if 5.5 < float(water(x, y)) < 9 and len(spots) < 420:
            spots.append((x, y, rng.uniform(0, TAU), max(c.at(x, y), QUAY - 0.1)))
    for k, (x, y, a, z) in enumerate(spots):
        with c.spare(k % 3 > 0):
            person(c, x, y, z, a, rng.uniform(1.62, 1.88), c.tint(robes[int(rng.integers(6))], 0.15), DARK if rng.random() < 0.8 else FAIR)


def grey_company(c):
    """Aragorn with the Grey Company on the shore, and the Dead sweeping over the water to the black ships."""
    rng = np.random.default_rng(423)
    ghost = np.array((0.42, 0.50, 0.50))
    to = lambda p, q: math.atan2(q[1] - p[1], q[0] - p[0])
    start = np.array((-262.0, -470.0))
    a = to(start, CORSAIRS)
    spots = []
    for k in range(11):
        # They come like a grey tide, thickest in front.
        m = polar(rng.normal(0, 26), a + math.pi / 2, *(start + (np.array(CORSAIRS) - start) * (0.05 + 0.085 * k)))
        spots += ranks(rng, *m, a, 13, 7, 2.6, 0.75, 0.9)
    def dead(k, x, y, b):
        h = rng.uniform(1.8, 2.1)
        tone = ghost * rng.uniform(0.75, 1.2)
        c.lathe(x, y, [(0.10, 0.5), (0.22, 1.0), (0.24, 0.5 + 0.74 * h), (0.07, 0.5 + 0.86 * h)], tone, PLASTER, 6)
        c.lathe(x, y, [(0.13, 0.5 + 0.84 * h), (0.14, 0.5 + 0.95 * h), (0, 0.5 + 1.08 * h)], tone, PLASTER, 6)
        q = polar(0.34, b - 0.9, x, y)
        c.tube([(*q, 0.6), (*polar(0.9, b, *q), 3.4)], 0.03, tone, PLASTER, 3, 0.012)
        if k % 23 == 0:
            c.banner(x, y, 0.5, 5.5, tone * 0.8, b + 2.6, 2.8)
    host_of(c, [p for p in spots if c.at(*p[:2]) < 0], dead)
    line = np.array([(x, -470.0) for x in np.arange(-330, -100, 2.0)])
    shore = next((p for p in line if c.at(*p) > 1.2), line[-1])
    for k in range(31):
        q = shore + (5 + 3.4 * (k // 6) + rng.normal(0, 0.4), 3.2 * (k % 6 - 2.5) + rng.normal(0, 0.5))
        lead = k == 2
        rider(c, *q, c.at(*q) + 0.05, a + rng.normal(0, 0.12), 1.62, rng, ((0.20, 0.12, 0.07), (0.09, 0.06, 0.045), (0.28, 0.27, 0.25))[k % 3], (0.12, 0.15, 0.10) if lead else (0.17, 0.18, 0.17), DARK)
    q = shore + (6, -5)
    c.banner(*q, c.at(*q), 7.5, (0.03, 0.032, 0.045), a + 2.6, 4.2)


def corsairs(c):
    """The black fleet at anchor off the shore, dromunds and lesser ships."""
    rng = c.rng
    ox, oy = CORSAIRS
    hull, sail = (0.065, 0.05, 0.045), (0.030, 0.028, 0.030)
    placed = []
    for k in range(400):
        x, y = ox + rng.uniform(-230, 190), oy + rng.uniform(-330, 330)
        size = 58 if len(placed) < 9 else 36
        if len(placed) >= 24:
            break
        if any(math.hypot(x - u, (y - v) * 0.8) < size * 1.15 for u, v in placed):
            continue
        placed.append((x, y))
        a = math.pi / 2 + rng.normal(0, 0.16)
        c.ship(x, y, 0.4, a, size, hull, sail, furled=rng.random() < 0.35)
        if size > 50:
            # Many oars, that slaves pulled until that day.
            for side in (-1, 1):
                for u in np.linspace(-size * 0.27, size * 0.27, 13):
                    p, q = (polar(side * d, a + math.pi / 2, *polar(u, a, x, y)) for d in (size * 0.10, size * 0.24))
                    c.tube([(*p, 2.8), (*q, 0.2)], 0.16, np.asarray(OAK) * 1.3, TIMBER, 4)
        if len(placed) in (3, 8, 15, 21):
            for _ in range(16):
                u, v = polar(rng.uniform(-size * 0.3, size * 0.3), a, x, y)
                c.blob(u + rng.normal(0, 1.2), v + rng.normal(0, 1.2), rng.uniform(2.5, 6), rng.uniform(0.8, 2.4), (0.85, 0.24, 0.03), GLOW, 1.7, 0.4, 3, 6)
