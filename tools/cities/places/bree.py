"""Bree under its hill: hedge and dike, two roads, the Prancing Pony and hobbit-holes.

The Fellowship of the Ring, book I, chapter 9. Some hundred stone houses of the Big Folk,
mostly above the Road, with windows looking west; a deep dike with a thick hedge on the
inner side in more than half a circle from the hill and back; gates where the Road pierces
it; the inn with two wings running back into the hill round an arched courtyard.
The common room stands apart: big and low, a blazing log-fire, three lamps
on the beams half veiled in smoke, long tables, and a dark corner by the wall.
"""

import math

import numpy as np

from folk import DARK, hobbit, strewn
from kit import *
from lamps import beast, cart, dwarf, person

S = 1.15
# The hill closes the ring that dike and hedge leave open.
HILL = (184.0, 214.0)
HEDGE = np.array([(-236, -4), (-222, 82), (-176, 128), (-150, 214), (-92, 246), (10, 262), (60, 330), (300, 330), (330, 120), (262, 78),
                  (258, 12), (206, -40), (212, -112), (150, -176), (96, -196), (12, -164), (-60, -196), (-128, -150), (-196, -118), (-236, -4)], float)
HEDGE = spline(HEDGE[:-1], 9, closed=True)
MAIN = [svg(d, S)[0] for d in ("M-238 11Q-111 3 0 0L229-48", "M-115-208L-40-73 0 0 98 209")]
OUT = [svg(d, S)[0] for d in ("M-900 60Q-500 20-238 11", "M229-48Q500-110 900-90", "M-115-208L-420-800", "M98 209L330 800")]
LANES = [svg(d, S)[0] for d in ("M-162 5Q-123-42-74-65T-14-143", "M-80-61L-93-11", "M-55 4Q-82 72-26 115L61 131", "M-62 71L13 44", "M50-10Q42-73 11-125", "M40-56Q80-92 140-86", "M25 52Q128 79 156-28")]
INN = (-38 * S, -24 * S)
WALLS = ((0.42, 0.38, 0.31), (0.47, 0.42, 0.33), (0.36, 0.33, 0.28), (0.52, 0.47, 0.37))
ROOFS = ((0.23, 0.10, 0.05), (0.17, 0.115, 0.07), (0.27, 0.20, 0.10), (0.145, 0.13, 0.11), (0.25, 0.13, 0.07))


def build():
    c = City(496)
    noise, rng = c.noise, c.rng
    roads = [*MAIN, *OUT]

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        top = np.hypot((x - HILL[0]) / 1.25, y - HILL[1]) + 22 * noise(x, y, 80)
        hill = 88 * smooth(236, 6, top)
        hill += 17 * smooth(0.45, 0.75, noise.broken(x, y, 54, 3)) * smooth(110, 60, top)
        d, _ = gap(x, y, HEDGE)
        within = inside(x, y, HEDGE)
        cut = smooth(6, 11, np.min([gap(x, y, r)[0] for r in roads], axis=0))
        cut = cut * smooth(128, 150, np.hypot(x - HILL[0], y - HILL[1]))
        dike = np.where(within, 2.0 * smooth(12, 3, d), -4.0 * np.exp(-(((d - 7) / 4) ** 2))) * cut
        return hill + dike + 2.2 * noise.soft(x, y, 120) + 26 * smooth(420, 900, np.hypot(x, y)) * noise.soft(x, y, 330)

    fields = lambda x, y: np.where(inside(x, y, HEDGE), 0, 1) * smooth(24, 40, gap(x, y, HEDGE)[0]) * (np.hypot(x, y) < 640) * (np.hypot(x - HILL[0], y - HILL[1]) > 250)

    def extra(x, y, z, slope):
        for line, w, share in [(r, 5.6, 0.95) for r in roads] + [(r, 2.8, 0.85) for r in LANES]:
            yield share * smooth(w, w - 2.4, gap(x, y, line)[0]), (0.27, 0.21, 0.13), GRASS

    far = np.arange(-1300, -300, 38)
    grid = np.concatenate([far, np.arange(-300, 301, 5.5), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.15, 0.185, 0.06), extra=extra, soil=fields, steep=(0.72, 1.1)))
    for r in roads:
        c.road(dense(r, 5), 7, (0.27, 0.215, 0.135), GRASS, lift=0.22)
    for r in LANES:
        c.road(dense(r, 4), 3.6, (0.27, 0.215, 0.135), GRASS, lift=0.2)

    streets = [*MAIN, *LANES]
    allowed = lambda x, y, half: inside(x, y, HEDGE) and gap(x, y, HEDGE)[0] > 13 and math.hypot(x - INN[0] - 6, y - INN[1]) > 34

    def home(x, y, a, l, w):
        z = min(c.at(*p) for p in c.corners(x, y, a, l, w)) * 0.5 + c.at(x, y) * 0.5
        roof = ROOFS[rng.integers(5)]
        thatch = roof[0] > 0.26
        c.house(x, y, a + (math.pi / 2 if rng.random() < 0.18 else 0), l, w, z + 0.2, rng.choice([2.9, 2.9, 5.4]), w * 0.55, roof, WALLS[rng.integers(4)], ASHLAR if rng.random() < 0.65 else PLASTER, THATCH if thatch else TILES, storeys=None, arched=False, sunk=2.5, eaves=0.6, chimney=0.95, gable=None)
        b = a + math.pi / 2 * rng.choice([-1, 1])
        q = polar(w / 2 + 5.5, b, x, y)
        if allowed(*q, 2) and min(gap(*q, s)[0] for s in streets) > 6 and rng.random() < 0.7:
            # A kitchen garden behind a low wall.
            h = c.at(*q)
            for k in range(4):
                c.box(*polar((k - 1.5) * 1.5, a, *q), a, 0.8, 5, h - 0.4, h + 0.25, ((0.10, 0.15, 0.04), (0.18, 0.19, 0.05), (0.13, 0.10, 0.06), (0.09, 0.14, 0.06))[k], GRASS)
            if rng.random() < 0.6:
                c.tree(*polar(5, a, *q), rng.uniform(1.6, 2.8), detail=1)

    placed = c.settle(streets, allowed, home, size=(9.5, 15), aspect=(0.6, 0.74), setback=3.4, spacing=(1.5, 7), skip=0.12, placed=[(200, 0, 0)])
    pony(c)
    holes(c, streets, placed)

    # The hedge on the inner side of the dike, and gates with keepers' lodges.
    line = dense(HEDGE, 3.1)
    middle = np.array([20, 0])
    for p in line:
        if min(gap(*p, r)[0] for r in roads) < 6.5 or math.dist(p, HILL) < 136:
            continue
        q = p + (middle - p) / np.linalg.norm(middle - p) * 2.5
        c.blob(*q, c.at(*q) + 1.6, rng.uniform(2.0, 2.7), c.tint((0.065, 0.10, 0.03), 0.25), rings=3, sides=6, tall=1.1)
    for r in MAIN:
        for p, q in zip(r, r[1:]):
            for t in np.linspace(0, 1, 40):
                m = p + (q - p) * t
                if gap(*m, HEDGE)[0] < 0.8 * math.dist(p, q) / 40 + 0.4:
                    gatehouse(c, m, math.atan2(*(q - p)[::-1]))
                    break
    clear = lambda x, y: min(gap(x, y, s)[0] for s in (*streets, *OUT)) > 6 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in placed) and gap(x, y, HEDGE)[0] > 12
    c.spread(620, (20, 400, 90, 420), lambda x, y: clear(x, y) and c.at(x, y) > 30 and noise(x, y, 40) > -0.25, (3, 5.4), 0.1, detail=1)
    c.spread(120, (-220, 220, -230, 200), lambda x, y: clear(x, y) and inside(x, y, HEDGE), (2.2, 4), 0.05, detail=1)
    c.spread(1100, (-900, 900, -900, 900), lambda x, y: clear(x, y) and not inside(x, y, HEDGE) and (noise(x, y, 130) > 0.12 or math.hypot(x, y) > 640), (3.5, 6), 0.25)
    common_room(c)
    guests(c)
    street(c)
    c.reach = 11
    return c


def gatehouse(c, p, a):
    if any(math.dist(p, q) < 20 for q in c.__dict__.setdefault("gates", [])):
        return
    c.gates.append(tuple(p))
    z = c.at(*p)
    for side in (-1, 1):
        x, y = polar(side * 5.2, a + math.pi / 2, *p)
        c.box(x, y, a, 1.0, 1.0, z - 1, z + 5.6, OAK, TIMBER)
        c.box(*polar(side * 2.9, a + math.pi / 2, *polar(2.2, a, *p)), a + side * 0.7, 0.25, 4.6, z + 0.1, z + 4.2, np.asarray(OAK) * 1.6, TIMBER)
    c.box(*p, a, 0.8, 11.2, z + 5.0, z + 5.7, OAK, TIMBER)
    q = polar(11.5, a + math.pi / 2, *p)
    c.house(*q, a, 9, 6.6, c.at(*q), 3, 3.4, ROOFS[0], WALLS[0], ASHLAR, arched=False, chimney=1)


def pony(c):
    """Three storeys, two wings running back round a court, and a sign over the steps."""
    x, y = INN
    a = 0.05
    z = c.at(x, y) + 0.3
    wall, roof = (0.55, 0.49, 0.38), (0.24, 0.10, 0.05)
    c.house(x, y, a, 38, 11, z, 8.6, 6.2, roof, wall, PLASTER, storeys=3, arched=False, chimney=1, eaves=0.8)
    for side in (-1, 1):
        u = polar(side * 14.2, a, x, y)
        v = polar(18, a + math.pi / 2, *u)
        c.house(*v, a + math.pi / 2, 28, 9.4, z + 0.6, 7.2, 5.4, roof, wall, PLASTER, storeys=3 if side < 0 else 2, arched=False, chimney=1, eaves=0.7)
        beam = np.asarray(OAK) * 0.9
        for d in np.linspace(-18.6, 18.6, 15):
            c.box(*polar(side * 5.55, a + math.pi / 2, *polar(d, a, x, y)), a, 0.3, 0.2, z, z + 8.6, beam, TIMBER)
    for level in (2.9, 5.8):
        for side in (-1, 1):
            c.box(*polar(side * 5.55, a + math.pi / 2, x, y), a, 38, 0.2, z + level - 0.15, z + level + 0.15, np.asarray(OAK) * 0.9, TIMBER)
    front = polar(-5.7, a + math.pi / 2, x, y)
    c.window(*polar(-0.05, a + math.pi / 2, *front), z, a - math.pi / 2, 4.4, 4.6, True, out=0.25, color=(0.02, 0.016, 0.012), frame=0.4)
    door = polar(8.5, a, *front)
    c.stairs(*polar(-3.6, a + math.pi / 2, *door), a + math.pi / 2, 3.4, z - 1, z + 0.2, 3.4, (0.38, 0.35, 0.29), 5)
    sign = polar(4.4, a, *polar(-2.6, a + math.pi / 2, *front))
    c.box(*polar(1.3, a + math.pi / 2, *sign), a + math.pi / 2, 2.8, 0.16, z + 6.0, z + 6.2, OAK, TIMBER)
    c.box(*sign, a + math.pi / 2, 1.5, 0.12, z + 4.4, z + 5.8, (0.12, 0.17, 0.10), PLASTER)
    for u, h in ((0.0, 0.62), (0.35, 0.95)):
        c.box(*polar(-u, a + math.pi / 2, *sign), a + math.pi / 2, 0.42, 0.2, z + 4.4 + h, z + 4.8 + h, (0.68, 0.66, 0.60), PLASTER)
    # Stables, carts and barrels in the yard.
    c.house(*polar(35, a + math.pi / 2, x, y), a, 20, 6, c.at(*polar(35, a + math.pi / 2, x, y)), 2.8, 3, ROOFS[2], (0.18, 0.12, 0.07), TIMBER, THATCH, arched=False, chimney=0)
    for k in range(9):
        q = polar(c.rng.uniform(10, 28), a + math.pi / 2 + c.rng.uniform(-0.25, 0.25), x, y)
        h = c.at(*q)
        c.lathe(*q, [(0.36, h - 0.1), (0.46, h + 0.5), (0.36, h + 1.1), (0, h + 1.1)], np.asarray(OAK) * 2, TIMBER, 8)


def holes(c, streets, placed):
    """Hobbit-holes on the lower slopes of the hill."""
    for k in range(60):
        a = c.rng.uniform(3.2, 5.0)
        x, y = polar(c.rng.uniform(104, 190), a, *HILL)
        if min(gap(x, y, s)[0] for s in streets) < 9 or any(math.hypot(x - u, y - v) < m + 8 for u, v, m in placed) or gap(x, y, HEDGE)[0] < 14 or not inside(x, y, HEDGE):
            continue
        placed.append((x, y, 7))
        smial(c, x, y, a, 6.5)


def smial(c, x, y, a, r, door=None):
    """A turfed mound with a round door and round windows facing `a`."""
    z = c.at(x, y)
    c.lathe(x, y, [(r * 1.15, z - 2.5), (r * 1.05, z + r * 0.1), (r * 0.86, z + r * 0.42), (r * 0.5, z + r * 0.62), (0, z + r * 0.7)], (0.14, 0.18, 0.055), GRASS, 18)
    f = polar(r * 0.93, a, x, y)
    base = min(z, c.at(*polar(r * 1.25, a, x, y)) + 0.1)
    c.box(*f, a, r * 0.5, r * 1.35, base - 2, base + r * 0.52, (0.47, 0.41, 0.31), PLASTER, top_color=(0.14, 0.18, 0.055), top_kind=GRASS)
    spot = polar(r * 1.18, a, x, y)
    colors = ((0.05, 0.13, 0.05), (0.30, 0.19, 0.04), (0.05, 0.10, 0.17), (0.25, 0.05, 0.03))
    c.window(*spot, base + 0.1, a, 2.1, 2.1, round=True, color=colors[c.rng.integers(4)] if door is None else door, frame=0.25)
    for side in (-1, 1):
        c.window(*polar(side * r * 0.42, a + math.pi / 2, *spot), base + 0.8, a, 1.2, 1.2, round=True, frame=0.2)
    c.box(*polar(-r * 0.2, a, *polar(r * 0.35, a + 1.57, x, y)), a, 0.8, 0.8, z, z + r * 0.62 + 1.4, (0.32, 0.16, 0.10), ASHLAR)
    for k in range(5):
        c.blob(*polar((k - 2) * 1.4 + (0.9 if k > 2 else -0.9 if k < 2 else 9), a + math.pi / 2, *polar(r * 1.18 + 1.1, a, x, y)), base + 0.1, 0.55, ((0.35, 0.12, 0.10), (0.35, 0.28, 0.06), (0.12, 0.17, 0.05))[k % 3], rings=2, sides=5, base=0)


def street(c):
    """Big Folk and Little Folk in the lanes, ponies in the yard of the inn and a keeper at the gate."""
    rng = np.random.default_rng(397)
    robes = ((0.30, 0.21, 0.12), (0.17, 0.20, 0.11), (0.36, 0.30, 0.20), (0.21, 0.16, 0.13), (0.36, 0.14, 0.08), (0.15, 0.18, 0.25))
    spots = strewn(c, rng, np.array([p for p in dense(MAIN[0], 3) if inside(*p, HEDGE)]), 34, 2.4) + strewn(c, rng, np.array([p for p in dense(MAIN[1], 3) if inside(*p, HEDGE)]), 26, 2.4)
    for lane in LANES:
        spots += strewn(c, rng, dense(lane, 3), 7, 1.2)
    for k, (x, y, a, z) in enumerate(spots):
        with c.spare(k % 3 > 0):
            if rng.random() < 0.34:
                hobbit(c, x, y, z, a, rng)
            else:
                person(c, x, y, z, a, rng.uniform(1.6, 1.85), c.tint(robes[int(rng.integers(6))], 0.15), (0.13, 0.075, 0.04))
    x, y = INN
    put = lambda u, v: polar(v, 0.05 + math.pi / 2, *polar(u, 0.05, x, y))
    for u, v, a, s in ((-6, 24, 0.4, 1.15), (-3, 25, 0.2, 1.2), (3, 27, 2.9, 1.1), (6, 24, 2.6, 1.15), (0, 29.5, 1.6, 1.5)):
        q = put(u, v)
        beast(c, *q, c.at(*q) + 0.1, a, s, "horse", rng, ((0.17, 0.10, 0.06), (0.30, 0.22, 0.14), (0.12, 0.08, 0.06))[int(rng.integers(3))])
    for u, v, a in ((-1, 23, 2.8), (8.4, 25, 2.2)):
        q = put(u, v)
        hobbit(c, *q, c.at(*q) + 0.1, a, rng)
    q = put(17, -11)
    cart(c, *q, c.at(*q) + 0.2, 0.2, rng)
    for p in c.gates:
        # The keeper and a neighbour talk beside the lodge.
        for d, a in ((6.8, -0.6), (8.2, 2.4)):
            q = polar(d, 0.9, *p)
            person(c, *q, c.at(*q) + 0.1, a, 1.74, c.tint(robes[int(rng.integers(6))], 0.15), (0.42, 0.40, 0.37))


def guests(c):
    """The evening of the twenty-ninth of September: Frodo on the table, and Strider in his corner."""
    rng = np.random.default_rng(399)
    x, y = 2600.0, 0.0
    drab = ((0.30, 0.21, 0.12), (0.17, 0.20, 0.11), (0.36, 0.30, 0.20), (0.21, 0.16, 0.13), (0.30, 0.12, 0.07))
    def sit(u, v, a, who):
        if who == "hobbit":
            hobbit(c, x + u, y + v, 0.05, a, rng)
        elif who == "dwarf":
            dwarf(c, x + u, y + v, -0.10, a, rng)
        else:
            person(c, x + u, y + v, -0.34, a, rng.uniform(1.68, 1.82), c.tint(drab[int(rng.integers(5))], 0.2), DARK if rng.random() < 0.6 else (0.20, 0.12, 0.06))
    for u, v, l, who in ((-3.4, 1.5, 4.6, "man"), (2.6, 2.5, 3.8, "hobbit"), (1.8, -1.7, 3.6, "hobbit"), (-4.6, -1.6, 3.2, "dwarf")):
        for s in (-1, 1):
            for d in np.arange(-l / 2 + 0.45, l / 2 - 0.3, 0.72):
                if rng.random() < 0.8:
                    sit(u + d, v + s * 0.83, -s * math.pi / 2, who if rng.random() < 0.85 else "man")
    # The song about the inn and the Moon: he is about to leap too high.
    hobbit(c, x + 1.5, y - 1.7, 0.80, 1.9, rng, (0.16, 0.22, 0.13), 1.08, (0.17, 0.09, 0.04))
    # Barliman hurries with a tray.
    person(c, x - 0.4, y + 3.2, 0.02, -1.2, 1.66, (0.34, 0.25, 0.16), (0.24, 0.14, 0.08))
    c.lathe(x - 0.4, y + 3.2, [(0.24, 0.5), (0.36, 0.85), (0.30, 1.2), (0.08, 1.38)], (0.62, 0.59, 0.50), PLASTER, 10)
    c.lathe(x - 0.15, y + 2.75, [(0.26, 1.05), (0.27, 1.08), (0, 1.08)], np.asarray(OAK) * 2, TIMBER, 10)
    for d in (-0.1, 0.1):
        c.lathe(x - 0.15 + d, y + 2.75, [(0.055, 1.08), (0.06, 1.24), (0, 1.22)], (0.30, 0.18, 0.09), TIMBER, 7)
    # Strider sits hooded with his legs stretched out.
    u, v = x - 7.2, y - 5.5 + 0.42
    person(c, u, v, -0.36, math.pi / 2, 1.98, (0.075, 0.09, 0.055), (0.075, 0.09, 0.055))
    c.lathe(u, v - 0.03, [(0.30, 0.95), (0.23, 1.25), (0.20, 1.45), (0.15, 1.66), (0, 1.72)], (0.075, 0.09, 0.055), PLASTER, 9)
    c.blob(u, v + 0.11, 1.45, 0.105, (0.20, 0.14, 0.10), PLASTER, 1.25, 0, 6, 10, base=-1)
    for s in (-1, 1):
        c.tube([(u + 0.14 * s, v + 0.1, 0.55), (u + 0.17 * s, v + 0.55, 0.50), (u + 0.22 * s, v + 1.1, 0.08)], 0.09, (0.09, 0.07, 0.05), PLASTER, 6, 0.07)
    # Bill Ferny and the squint-eyed southerner whisper by the door.
    person(c, x - 7.3, y + 2.1, 0.02, -0.5, 1.72, (0.22, 0.17, 0.11), DARK)
    person(c, x - 6.8, y + 2.7, 0.02, -2.2, 1.70, (0.15, 0.13, 0.11), DARK, (0.42, 0.31, 0.20))
    # Two of the locals lean on the bar.
    for u, a in ((-4.4, 1.4), (-3.5, 1.8)):
        person(c, x + u, y + 3.55, 0.02, a, 1.76, c.tint(drab[int(rng.integers(5))], 0.2), (0.20, 0.12, 0.06))


def common_room(c):
    """The Prancing Pony of an evening, before the guests come in."""
    rng = c.rng
    x, y = 2600.0, 0.0
    long, wide, high = 17.0, 11.0, 3.3
    oak, pale = np.asarray(OAK) * 1.3, (0.52, 0.44, 0.31)
    c.room(x, y, long, wide, 0, high, pale, (0.23, 0.17, 0.11), PLASTER)
    for v in np.arange(-wide / 2 + 0.25, wide / 2, 0.5):
        c.box(x, y + v, math.pi / 2, 0.46, long, -0.2, 0.02, c.tint((0.20, 0.135, 0.08), 0.18), TIMBER)
    # Posts, rails and the low beams with three lamps.
    for u in np.arange(-8, 8.1, 2.0):
        for s in (-1, 1):
            c.box(x + u, y + s * (wide / 2 - 0.08), 0, 0.24, 0.16, 0, high, oak, TIMBER)
    for s in (-1, 1):
        c.box(x, y + s * (wide / 2 - 0.07), 0, long, 0.14, 0.9, 1.06, oak, TIMBER)
        c.box(x, y + s * (wide / 2 - 0.10), 0, long, 0.2, high - 0.25, high, oak, TIMBER)
        for v in np.arange(-5, 5.1, 2.0):
            c.box(x + s * (long / 2 - 0.08), y + v, 0, 0.16, 0.24, 0, high, oak, TIMBER)
    for u in (-5.5, -1.8, 1.9, 5.6):
        c.box(x + u, y, 0, 0.32, wide, high - 0.1, high + 0.25, oak * 0.9, TIMBER)
    # The ceiling shows from below alone, so an eye above it looks in.
    p = [(x + u * long / 2, y + v * wide / 2, high + 0.24) for u, v in ((-1, -1), (-1, 1), (1, 1), (1, -1))]
    c.quads(p, (0.36, 0.30, 0.21), PLASTER)
    for u, v in ((-5.5, 0.4), (-1.8, -0.6), (1.9, 0.5)):
        c.lathe(x + u, y + v, [(0.015, high - 0.5), (0.015, high - 0.1)], IRON_, METAL, 4)
        c.lathe(x + u, y + v, [(0.05, high - 0.45), (0.2, high - 0.58), (0.2, high - 0.62)], IRON_, METAL, 8)
        c.lathe(x + u, y + v, [(0.09, high - 0.98), (0.15, high - 0.8), (0.12, high - 0.6)], (0.95, 0.55, 0.16), GLOW, 8)
        c.lathe(x + u, y + v, [(0, high - 1.02), (0.15, high - 1.0), (0.15, high - 0.96)], IRON_, METAL, 8)
    # The hearth in the end wall.
    hx = x + long / 2 - 0.7
    stone = (0.30, 0.275, 0.235)
    for s in (-1, 1):
        c.box(hx, y + s * 1.75, 0, 1.4, 0.8, 0, 1.9, stone, ASHLAR)
    c.box(hx, y, 0, 1.4, 4.3, 1.75, 2.25, stone, ASHLAR)
    c.box(hx, y, 0, 1.6, 4.6, 2.25, 2.37, oak, TIMBER)
    c.box(hx + 0.1, y, 0, 1.2, 3.4, 2.37, high + 0.9, stone, ASHLAR, taper=0.8)
    c.box(hx + 0.55, y, 0, 0.2, 2.7, 0, 1.75, (0.03, 0.026, 0.023), ROCK)
    c.box(hx - 0.2, y, 0, 1.8, 2.8, -0.1, 0.1, stone, ASHLAR)
    for k in range(6):
        v = -0.75 + 0.3 * k
        c.tube([(hx + 0.1, y + v - 0.35, 0.24 + 0.12 * (k % 2)), (hx + 0.2, y + v + 0.45, 0.3 + 0.1 * (k % 3))], 0.11, (0.10, 0.06, 0.035), TIMBER, 6)
        c.flame(hx + 0.15, y + v, 0.3, rng.uniform(0.8, 1.3))
    for k, tone in enumerate(((0.52, 0.42, 0.20), (0.33, 0.35, 0.36), (0.52, 0.42, 0.20), (0.28, 0.12, 0.07))):
        c.lathe(hx - 0.35, y - 1.5 + k, [(0.1, 2.37), (0.13, 2.5), (0.09, 2.62), (0.11, 2.68), (0, 2.66)], tone, METAL, 8)

    def table(u, v, l, w=0.95):
        c.box(x + u, y + v, 0, l, w, 0.70, 0.78, np.asarray(OAK) * 2.0, TIMBER)
        for e in (-l / 2 + 0.3, l / 2 - 0.3):
            c.box(x + u + e, y + v, 0, 0.12, w * 0.8, 0, 0.7, np.asarray(OAK) * 1.6, TIMBER)
        for s in (-1, 1):
            c.box(x + u, y + v + s * (w / 2 + 0.35), 0, l * 0.94, 0.3, 0.40, 0.46, np.asarray(OAK) * 1.8, TIMBER)
            for e in (-l * 0.4, l * 0.4):
                c.box(x + u + e, y + v + s * (w / 2 + 0.35), 0, 0.08, 0.26, 0, 0.4, np.asarray(OAK) * 1.5, TIMBER)
        for _ in range(int(l * 2)):
            q = (x + u + rng.uniform(-l / 2 + 0.2, l / 2 - 0.2), y + v + rng.uniform(-0.3, 0.3))
            if rng.random() < 0.7:
                c.lathe(*q, [(0.055, 0.78), (0.06, 0.92), (0.05, 0.92), (0.045, 0.88), (0, 0.88)], c.tint((0.30, 0.18, 0.09), 0.3), TIMBER, 8)
            else:
                c.lathe(*q, [(0.05, 0.78), (0.13, 0.81), (0.12, 0.815), (0, 0.79)], (0.42, 0.38, 0.30), PLASTER, 10)

    table(-3.4, 1.5, 4.6)
    table(2.6, 2.5, 3.8)
    table(1.8, -1.7, 3.6)
    table(-4.6, -1.6, 3.2)
    # The bar with its barrels.
    c.box(x - 2.4, y + 4.2, 0, 6.4, 0.7, 0, 1.05, np.asarray(OAK) * 1.5, TIMBER)
    c.box(x - 2.4, y + 4.15, 0, 6.7, 0.9, 1.05, 1.13, np.asarray(OAK) * 2.1, TIMBER)
    for k in range(5):
        u = x - 5 + 1.25 * k
        rim = [0.30, 0.40, 0.43, 0.40, 0.30]
        turn = np.linspace(0, TAU, 15)
        for h in ((1.0,) if k % 2 else (1.0, 1.9)):
            rows = [np.column_stack([u + r * np.cos(turn), np.full(15, y + 4.72 + 0.17 * i), h + r * np.sin(turn)]) for i, r in enumerate(rim)]
            c.surface(np.stack(rows)[::-1], np.asarray(OAK) * 1.9, TIMBER, True)
            c.face([tuple(p) for p in rows[0][:-1]], np.asarray(OAK) * 2.3, TIMBER)
            c.tube([(u, y + 4.72, h - 0.2), (u, y + 4.55, h - 0.2), (u, y + 4.55, h - 0.29)], 0.025, (0.5, 0.38, 0.14), METAL, 5)
            for i in (1, 3):
                c.surface(np.stack([np.column_stack([u + (rim[i] + 0.012) * np.cos(turn), np.full(15, y + 4.72 + 0.17 * i + d), h + (rim[i] + 0.012) * np.sin(turn)]) for d in (-0.03, 0.03)]), IRON_, METAL, True)
        c.box(u, y + 5.05, 0, 0.7, 0.7, 0, 0.6, np.asarray(OAK) * 1.4, TIMBER)
    # The corner where a traveller sat: a small table, a tall tankard, a long pipe and a cloak.
    u, v = x - 7.2, y - 4.1
    c.lathe(u, v, [(0.24, 0), (0.05, 0.12), (0.05, 0.66), (0.42, 0.70), (0.42, 0.76), (0, 0.76)], np.asarray(OAK) * 1.8, TIMBER, 14)
    c.lathe(u + 0.12, v + 0.05, [(0.07, 0.76), (0.06, 1.0), (0.05, 1.0), (0, 0.96)], (0.36, 0.37, 0.38), METAL, 10)
    c.tube([(u - 0.28, v + 0.1, 0.78), (u + 0.05, v - 0.2, 0.79)], 0.012, (0.45, 0.36, 0.22), TIMBER, 5)
    c.lathe(u - 0.29, v + 0.11, [(0.022, 0.77), (0.03, 0.82), (0, 0.81)], (0.36, 0.25, 0.14), TIMBER, 7)
    c.box(u, y - wide / 2 + 0.35, 0, 1.7, 0.42, 0.42, 0.48, np.asarray(OAK) * 1.6, TIMBER)
    for e in (-0.7, 0.7):
        c.box(u + e, y - wide / 2 + 0.35, 0, 0.1, 0.36, 0, 0.42, np.asarray(OAK) * 1.4, TIMBER)
    t, f = np.meshgrid(np.linspace(0, 1, 9), np.linspace(-1, 1, 13))
    sheet = np.stack([u + 1.35 + (0.05 + 0.27 * t) * f, y - wide / 2 + 0.2 + 0.05 * np.sin(f * 9) * t + 0.06, 1.95 - 1.45 * t], 2)
    c.surface(sheet, (0.075, 0.09, 0.055), PLASTER)
    c.surface(sheet[::-1], (0.075, 0.09, 0.055), PLASTER)
    # Small windows with red curtains, and the door.
    for w_ in (-4, 0, 4):
        c.box(x + w_, y - wide / 2 + 0.05, 0, 1.2, 0.1, 1.2, 2.2, (0.02, 0.025, 0.04), PLASTER)
        c.box(x + w_, y - wide / 2 + 0.12, 0, 0.06, 0.06, 1.2, 2.2, oak, TIMBER)
        for s in (-1, 1):
            c.box(x + w_ + s * 0.68, y - wide / 2 + 0.16, 0, 0.36, 0.1, 1.1, 2.3, (0.34, 0.06, 0.04), PLASTER)
    c.box(x - long / 2 + 0.08, y + 0.6, 0, 0.12, 1.3, 0, 2.2, np.asarray(OAK) * 1.7, TIMBER)
    c.lathe(x - long / 2 + 0.2, y + 0.1, [(0.05, 1.0), (0.05, 1.08), (0, 1.1)], (0.5, 0.38, 0.14), METAL, 7)


IRON_ = (0.07, 0.065, 0.06)
