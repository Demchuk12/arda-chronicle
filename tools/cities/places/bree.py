"""Bree under its hill: hedge and dike, two roads, the Prancing Pony and hobbit-holes.

The Fellowship of the Ring, book I, chapter 9. Some hundred stone houses of the Big Folk,
mostly above the Road, with windows looking west; a deep dike with a thick hedge on the
inner side in more than half a circle from the hill and back; gates where the Road pierces
it; the inn with two wings running back into the hill round an arched courtyard.
"""

import math

import numpy as np

from kit import *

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
    f = polar(r * 0.80, a, x, y)
    low = c.at(*polar(r * 1.3, a, x, y))
    base = min(z, low + 0.4)
    c.box(*f, a, r * 0.5, r * 1.35, base - 2, base + r * 0.52, (0.47, 0.41, 0.31), PLASTER, top_color=(0.14, 0.18, 0.055), top_kind=GRASS)
    spot = polar(r * 1.05, a, x, y)
    colors = ((0.05, 0.13, 0.05), (0.30, 0.19, 0.04), (0.05, 0.10, 0.17), (0.25, 0.05, 0.03))
    c.window(*spot, base + 0.1, a, 2.1, 2.1, round=True, color=colors[c.rng.integers(4)] if door is None else door, frame=0.25)
    for side in (-1, 1):
        c.window(*polar(side * r * 0.42, a + math.pi / 2, *spot), base + 0.8, a, 1.2, 1.2, round=True, frame=0.2)
    c.box(*polar(-r * 0.2, a, *polar(r * 0.35, a + 1.57, x, y)), a, 0.8, 0.8, z, z + r * 0.62 + 1.4, (0.32, 0.16, 0.10), ASHLAR)
    for k in range(5):
        c.blob(*polar((k - 2) * 1.4 + (0.9 if k > 2 else -0.9 if k < 2 else 9), a + math.pi / 2, *polar(r * 1.05 + 1.2, a, x, y)), base + 0.1, 0.55, ((0.35, 0.12, 0.10), (0.35, 0.28, 0.06), (0.12, 0.17, 0.05))[k % 3], rings=2, sides=5, base=0)
