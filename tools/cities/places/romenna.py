"""Romenna, the Haven of the East at the head of a long firth of Numenor.

Unfinished Tales, part II, chapters 1 and 2: the firth, the island Tol Uinen in the bay and on it the
light-tower Calmindon that Tar-Aldarion raised, the shipyards, and Eambar, the ship that was the house
of the Guild of Venturers. Akallabeth: the Faithful were moved here, and Elendil's nine ships lay off
the eastern coast. The fan of the moles and the streets, the hall like a hull and the yards are ours.
The island and the Meneltarma stand nearer than they should.
"""

import math

import numpy as np

import arnor
import elven
import harbour
from kit import *
from lamps import beast, cart, crowd, stall

PALE_ = (0.64, 0.61, 0.54)
SAND = (0.55, 0.50, 0.41)
ROOFS = ((0.36, 0.17, 0.09), (0.42, 0.24, 0.12), (0.30, 0.13, 0.075), (0.20, 0.16, 0.12))
DECK = (0.33, 0.25, 0.15)
CLOTH = ((0.055, 0.085, 0.17), (0.60, 0.60, 0.57), (0.05, 0.05, 0.055))
STRIPES = ((0.36, 0.09, 0.05), (0.08, 0.17, 0.28), (0.55, 0.38, 0.10), (0.14, 0.09, 0.05))
# The streets of the town spread like a fan from a point out in the water.
EYE = (300.0, 0.0)
QUAY = 380.0
HALF = 0.98
RINGS = (416.0, 470.0, 528.0, 590.0, 652.0, 716.0, 782.0)
EDGE = 846.0
SPOKES = tuple(math.pi + a for a in (-0.80, -0.48, -0.16, 0.16, 0.48, 0.80))
MOLES = ((-0.74, 200), (-0.38, 250), (0.0, 285), (0.38, 250), (0.74, 200))
ISLE = (980.0, 70.0)
SHORE = 5.0
YARD = (330.0, -420.0)


def firth(x):
    """Half of the width of the firth at an easting."""
    return 330 + 0.16 * np.maximum(0, np.asarray(x, float)) + 0.00022 * np.maximum(0, np.asarray(x, float) - 500) ** 2


def build():
    c = City(883)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r, a = np.hypot(x - EYE[0], y - EYE[1]), np.arctan2(y - EYE[1], x - EYE[0])
        town = np.abs(np.abs(a) - math.pi) < HALF + 0.05
        # On both sides of the town the shore is natural and turns out to sea.
        bank = np.abs(y) - firth(x) + 30 * noise(x, y, 130) * smooth(60, 200, x)
        shore = np.where(town, r - QUAY, np.maximum(bank, np.where(x < 60, r - QUAY, -1e3)))
        back = np.where(town | (x < 60), r - QUAY, bank)
        z = SHORE + 20 * smooth(60, 260, back) + 0.03 * np.maximum(0, back - 240)
        far = smooth(280, 900, back)
        z = z + far * (30 + 90 * noise.broken(x, y, 420, 4)) + 5 * noise.soft(x, y, 90) * smooth(230, 330, back)
        # The yards lie flat by the southern water.
        yard = smooth(150, 105, np.abs(x - YARD[0])) * smooth(250, 180, -y - firth(x)) * (y < 0)
        z = z + (3.4 - z) * yard
        z = -15 + (z + 15) * smooth(-1, np.where(town, 1.0, 26.0), shore)
        d = np.hypot((x - ISLE[0]) * 0.8, y - ISLE[1])
        rock = -15 + 50 * smooth(150, 30, d + 26 * noise.broken(x, y, 60, 3) - 10)
        z = np.maximum(z, rock)
        # The Pillar of Heaven far inland.
        u, v = x + 2700, y - 260
        peak = 760 * np.clip(1 - np.hypot(u, v) / 1150, 0, 1) ** 2.1 * (0.86 + 0.2 * noise.broken(x, y, 330, 4))
        return np.where(x < -900, z + np.minimum(peak, 560), z)

    def extra(x, y, z, slope):
        r = np.hypot(x - EYE[0], y - EYE[1])
        yield smooth(QUAY - 2, QUAY + 2, r) * smooth(QUAY + 34, QUAY + 24, r) * (x < 120), (0.50, 0.46, 0.38), PAVING
        yield smooth(3.2, 0.8, z) * smooth(-7, -1, z), (0.44, 0.38, 0.27), SOIL
        yard = smooth(140, 115, np.abs(x - YARD[0])) * smooth(150, 110, -y - firth(x)) * (y < 0) * (z > 1)
        yield 0.9 * yard, (0.36, 0.30, 0.20), SOIL
        farm = smooth(EDGE, EDGE + 100, r) * (x < 100) * smooth(0.2, 0.1, slope) * smooth(-0.1, 0.1, noise(x, y, 260))
        yield 0.85 * farm, (0.32, 0.27, 0.09), GRASS
        yield 0.9 * farm * smooth(0.2, 0.35, noise(x + 700, y, 110)), (0.23, 0.17, 0.09), SOIL

    xs = np.concatenate([np.arange(-3700, -900, 90), np.arange(-900, -580, 32), np.arange(-576, 180, 9), np.arange(180, 480, 10), np.arange(480, 830, 40), np.arange(830, 1130, 9), np.arange(1160, 2700, 90)])
    ys = np.concatenate([np.arange(-2000, -730, 69), np.arange(-720, 721, 9), np.arange(760, 2001, 74)])
    c.ground(xs, ys, height, c.land((0.145, 0.20, 0.065), (0.36, 0.33, 0.28), extra=extra, snow=None))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.sea(np.arange(-140, 2701, 100), np.arange(-2000, 2001, 100), 0.0, (0.035, 0.080, 0.092))

    ring = lambda r, reach=HALF: np.array(arc(r, math.pi + reach, math.pi - reach, 7, *EYE))
    harbour.quay(c, ring(QUAY + 4, HALF + 0.03), SHORE + 0.4, SAND)
    streets = [ring(QUAY + 20)] + [ring(r, HALF - 0.05) for r in RINGS]
    streets += [np.array([polar(r, a, *EYE) for r in (QUAY + 14, EDGE)]) for a in SPOKES]
    # Farther from the water every ward has a lane of its own.
    streets += [np.array([polar(r, math.pi + a, *EYE) for r in (RINGS[3], EDGE)]) for a in (-0.88, -0.64, -0.32, 0.0, 0.32, 0.64, 0.88)]
    for line in streets[1:]:
        c.road(dense(line, 6), 7.5, (0.50, 0.46, 0.37), lift=0.3)
    c.road(spline([(300 - EDGE, 0), (-660, 10), (-900, -30), (-1500, 60), (-2300, 200)], 14), 9, (0.50, 0.44, 0.33), lift=0.6)
    guild(c)
    taken = [(-190 + t, 0, 17) for t in (-34, -17, 0, 17, 34)]
    for a, r, h in ((-0.64, 560, 34), (0.32, 498, 38), (0.64, 446, 30), (-0.24, 684, 44), (0.40, 750, 36), (-0.72, 748, 34), (0.80, 622, 32)):
        q = polar(r, math.pi + a, *EYE)
        arnor.tower(c, *q, c.at(*q), 5, h, PALE_, ROOFS[0], tiers=1)
        taken.append((*q, 9))

    def ok(x, y, half):
        r, a = math.hypot(x - EYE[0], y - EYE[1]), abs(math.remainder(math.atan2(y - EYE[1], x - EYE[0]) - math.pi, TAU))
        return QUAY + 26 + half < r < EDGE - 6 and a < HALF - 0.02 and not (abs(y) < 34 + half and -262 < x < -118)

    def home(x, y, a, l, w):
        z = c.at(x, y)
        r = math.hypot(x - EYE[0], y - EYE[1])
        # Tall storehouses face the water, dwellings stand behind them.
        store = r < 452
        h = rng.uniform(9, 13) if store else rng.uniform(5.5, 9)
        wall = np.asarray(PALE_ if rng.random() < 0.6 else SAND) * rng.uniform(0.92, 1.1)
        c.house(x, y, a + (math.pi / 2 if store and l < 1.2 * w else 0), l, w, z, h, w * 0.52, ROOFS[rng.choice(4, p=(0.4, 0.25, 0.2, 0.15))], wall, PLASTER, hip=0.5 if rng.random() < 0.3 else 0, eaves=0.6, chimney=0.3, sunk=4)

    placed = c.settle(streets, ok, home, size=(11, 19), aspect=(0.58, 0.78), setback=4.2, spacing=(0.5, 3.5), skip=0.05, placed=taken)
    moles(c)
    isle(c)
    yards(c)
    faithful(c)
    people(c, streets)
    lone = lambda x, y: c.at(x, y) > 6 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in placed) and min(gap(x, y, s)[0] for s in streets) > 6
    c.spread(620, (-560, 100, -700, 700), lambda x, y: ok(x, y, 2) and lone(x, y), (2, 3.6), 0.1, color=(0.12, 0.175, 0.05), detail=0)
    wide = lambda x, y: c.at(x, y) > 7 and math.hypot(x - EYE[0], y - EYE[1]) > EDGE + 24 and noise(x, y, 170) > -0.12 and abs(y) > 24 and not (abs(x - YARD[0]) < 160 and -640 < y < 0)
    c.spread(5200, (-1700, 1500, -1150, 1150), wide, (4, 7.5), 0.4, color=(0.10, 0.155, 0.045), detail=-1)
    c.reach = 15
    return c


def people(c, streets):
    """Sailors, porters and buyers on the quay and the moles, shipwrights on the stagings."""
    rng = np.random.default_rng(57)
    robes = ((0.60, 0.57, 0.50), (0.09, 0.19, 0.34), (0.42, 0.14, 0.08), (0.46, 0.33, 0.14), (0.16, 0.26, 0.20), (0.26, 0.18, 0.11), (0.34, 0.36, 0.38))
    at = lambda r, a: polar(r, math.pi + a, *EYE)
    spots = []
    for _ in range(330):
        a = rng.uniform(-0.93, 0.93)
        q = at(QUAY + rng.uniform(7, 25), a)
        turn = rng.choice((0, math.pi / 2, math.pi, -math.pi / 2), p=(0.15, 0.35, 0.15, 0.35)) + math.pi + a + rng.normal(0, 0.4)
        for k in range(rng.integers(1, 3)):
            spots.append((q[0] + 0.9 * k, q[1] + 0.4 * k, turn, SHORE + 0.5))
    cloths = ((0.46, 0.13, 0.08), (0.10, 0.20, 0.36), (0.52, 0.38, 0.13), (0.14, 0.27, 0.20))
    for k, a in enumerate(np.arange(-0.86, 0.87, 0.072)):
        # The market of the quay stands with its back to the storehouses.
        if min(abs(a + math.pi - s) for s in SPOKES) < 0.03:
            continue
        q = at(QUAY + 27, a)
        stall(c, *q, SHORE + 0.45, math.pi + a - math.pi / 2, rng, cloths[k % 4])
        for _ in range(3):
            q = at(QUAY + rng.uniform(20, 23), a + rng.normal(0, 0.012))
            spots.append((*q, math.pi + a + rng.normal(0, 0.4), SHORE + 0.5))
    for k in range(11):
        a, back = rng.uniform(-0.85, 0.85), rng.choice((-1, 1))
        q, turn = at(QUAY + rng.uniform(11, 16), a), math.pi + a + back * math.pi / 2
        cart(c, *q, SHORE + 0.45, turn, rng)
        beast(c, *polar(3.4, turn, *q), SHORE + 0.45, turn, 1.5, "ox" if k % 3 == 0 else "horse", rng, (0.24, 0.15, 0.09))
    for turn, reach in MOLES:
        x, y = polar(QUAY + 2, math.pi + turn, *EYE)
        out = turn * 0.30
        for _ in range(int(reach * 0.26)):
            q = polar(rng.uniform(-4.6, 4.6), out + math.pi / 2, *polar(rng.uniform(6, reach - 9), out, x, y))
            spots.append((*q, out + rng.choice((0, math.pi)) + rng.normal(0, 0.6), SHORE + 0.05))
        for _ in range(16):
            # At the heads of the moles they look after the ships that leave.
            q = polar(rng.uniform(7.5, 10.4), out + rng.uniform(-1.3, 1.3), *polar(reach, out, x, y))
            spots.append((*q, out + rng.normal(0, 0.4), SHORE + 0.42))
    for line in streets[1:]:
        p = dense(line, 6)
        for _ in range(9):
            k = rng.integers(0, len(p) - 1)
            d = p[k + 1] - p[k]
            a = math.atan2(d[1], d[0])
            q = polar(rng.uniform(-2.6, 2.6), a + math.pi / 2, *(p[k] + d * rng.random()))
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.3), c.at(*q) + 0.32))
    x0, y0 = YARD
    for dx in (-96, -32, 32, 96):
        for side in (-1, 1):
            for _ in range(5):
                spots.append((x0 + dx + side * 17, y0 - 30 + rng.uniform(-26, 26), math.pi / 2 - side * -math.pi / 2, 12.8))
        for _ in range(9):
            x, y = x0 + dx + rng.uniform(-26, 26), y0 - 30 + rng.uniform(-36, 34)
            spots.append((x, y, rng.uniform(0, TAU), c.at(x, y)))
    for _ in range(30):
        x, y = x0 + rng.uniform(-125, 125), y0 - rng.uniform(64, 96)
        spots.append((x, y, rng.uniform(0, TAU), c.at(x, y)))
    for k in range(3):
        with c.spare(k > 0):
            crowd(c, rng, spots[k::3], robes, 1.95)


def guild(c):
    """The hall of the shipwrights: a roof like the keel of a great ship turned to the sky."""
    x, y, l, w = -190.0, 0.0, 96.0, 30.0
    z = c.at(x, y) + 1
    c.box(x, y, 0, l + 14, w + 14, z - 8, z + 1, PALE_, ASHLAR, top_kind=PAVING)
    z += 1
    t = np.linspace(-1, 1, 19)
    half = w / 2 * (1 - np.abs(t) ** 3.2 * 0.92)
    h = 11.0
    for side in (-1, 1):
        base = np.column_stack([x + t * l / 2, y + side * half])
        g = np.stack([np.column_stack([base, np.full(19, z)]), np.column_stack([base, np.full(19, z + h)])])
        c.surface(g if side < 0 else g[:, ::-1], PALE_, ASHLAR)
        rows = []
        for u in np.linspace(0, 1, 9):
            lean = math.cos(u * math.pi / 2) ** 0.8
            sheer = 5.5 * np.abs(t) ** 2.6
            rows.append(np.column_stack([x + t * (l / 2 + 2.5), y + side * (half + 1.6) * lean, z + h - 0.6 + 20 * math.sin(u * math.pi / 2) + sheer * (0.35 + 0.65 * u)]))
        g = np.stack(rows)
        c.surface(g if side < 0 else g[:, ::-1], DECK, TIMBER)
        # Ribs run up to the keel.
        for k in range(1, 18, 2):
            c.tube(np.stack(rows)[:, k] + (0, side * 0.12, 0.1), 0.34, (0.55, 0.42, 0.24), TIMBER, 5)
        for k in range(2, 17):
            q = base[k]
            d = base[min(18, k + 1)] - base[k - 1]
            a = math.atan2(d[1], d[0]) - math.pi / 2 if side < 0 else math.atan2(d[1], d[0]) + math.pi / 2
            c.window(*q, z + 1.6, a, 2.2, 7.4, pointed=True, frame=0.25)
    keel = np.column_stack([x + t * (l / 2 + 4), np.zeros(19) + y, z + h + 19.6 + 5.5 * np.abs(t) ** 2.6])
    c.tube(keel, 0.8, (0.50, 0.36, 0.18), TIMBER, 6)
    for end in (-1, 1):
        c.arch(x + end * (l / 2 - 0.6), y, 0 if end > 0 else math.pi, 5.4, 9.5, 5, 10, 15.5, z, PALE_, door=(0.16, 0.09, 0.05))
        elven.finial(c, x + end * (l / 2 + 4), y, z + h + 25, 5)


def moles(c):
    """Five long arms of stone reach into the firth, with ships on both sides."""
    rng = c.rng
    for k, (turn, reach) in enumerate(MOLES):
        a = math.pi + turn
        x, y = polar(QUAY + 2, a, *EYE)
        out = a + math.pi
        # The arms run almost side by side, as fingers do.
        out = turn * 0.30
        line = np.array([polar(s, out, x, y) for s in (0, reach)])
        harbour.mole(c, line[::-1], SHORE, SAND, 15)
        end = line[1]
        c.lathe(*end, [(12, -14), (11, SHORE + 0.4), (0, SHORE + 0.4)], SAND, ASHLAR, 20)
        if k == 2:
            arnor.tower(c, *end, SHORE, 5.4, 34, PALE_, ROOFS[0], tiers=2, foot=2)
        else:
            c.lathe(*end, [(1.6, SHORE), (1.1, SHORE + 9), (1.7, SHORE + 9.6), (0, SHORE + 9.6)], PALE_, ASHLAR, 10)
            c.blob(*end, SHORE + 11, 1.3, (0.75, 0.36, 0.09), GLOW, rough=0, rings=4, sides=8, base=-1)
        for i, s in enumerate(np.arange(42, reach - 20, 56)):
            for side in (-1, 1):
                if rng.random() < 0.14:
                    continue
                l = rng.uniform(32, 48)
                q = polar(side * (9 + 0.17 * l), out + math.pi / 2, *polar(s + rng.uniform(-5, 5), out, x, y))
                tone = [(0.36, 0.26, 0.15), (0.48, 0.36, 0.20), (0.26, 0.18, 0.11), (0.55, 0.50, 0.42)][rng.integers(4)]
                sail = [(0.72, 0.69, 0.62), (0.50, 0.16, 0.09), (0.16, 0.24, 0.36)][rng.integers(3)]
                harbour.ship(c, *q, out + (math.pi if rng.random() < 0.5 else 0), l, tone, sail, STRIPES[rng.integers(4)], (0.08, -0.26) if l > 42 else (0.04,), cabin=2.6 if l > 38 else 0)
            # Bales and casks on the stone.
            q = polar(s + 24, out, x, y)
            for _ in range(5):
                p = (q[0] + rng.uniform(-7, 7), q[1] + rng.uniform(-3, 3))
                c.box(*p, rng.uniform(0, 3), 1.8, 1.3, SHORE, SHORE + rng.uniform(1, 2.2), c.tint((0.38, 0.28, 0.16), 0.2), TIMBER)
    harbour.ship(c, 470, -60, 0.05, 58, (0.42, 0.30, 0.17), (0.72, 0.69, 0.62), STRIPES[1], (0.10, -0.24), furled=False, cabin=3)
    harbour.ship(c, 640, 40, 3.0, 54, (0.36, 0.26, 0.15), (0.50, 0.16, 0.09), STRIPES[2], (0.10, -0.24), furled=False, cabin=3)


def isle(c):
    """Tol Uinen with Calmindon, the Light-tower, and Eambar at anchor beside it."""
    x, y = ISLE
    z = c.at(x, y)
    c.lathe(x, y, [(32, z - 14), (30, z + 3), (26, z + 3), (25, z + 9), (0, z + 9)], SAND, ASHLAR, 32, flat=False)
    z += 9
    r, h = 11.0, 104.0
    c.lathe(x, y, [(r * 1.55, z - 1), (r * 1.25, z + 9), (r, z + 24), (r * 0.72, z + h)], PALE_, ASHLAR, 28)
    # A stair winds about the tower.
    t = np.linspace(0, 1, 170)
    a = 3.6 * TAU * t
    q = np.interp(z + 6 + (h - 10) * t, [z, z + 9, z + 24, z + h], [r * 1.55, r * 1.25, r, r * 0.72]) + 1.1
    c.tube(np.column_stack([x + q * np.cos(a), y + q * np.sin(a), z + 6 + (h - 10) * t]), 0.85, (0.52, 0.49, 0.42), ASHLAR, 4, flat=True)
    for k in range(15):
        u = (k + 0.5) / 15
        w = 3.6 * TAU * u + 0.5
        up = z + 9 + (h - 16) * u
        c.window(*polar(np.interp(up, [z, z + 9, z + 24, z + h], [r * 1.55, r * 1.25, r, r * 0.72]), w, x, y), up, w, 1.7, 4.2, pointed=True, frame=0.25)
    top = z + h
    c.lathe(x, y, [(r * 0.72, top - 3), (r * 1.08, top), (r * 1.08, top + 1.2), (r * 0.95, top + 1.2), (0, top + 1.0)], PALE_, ASHLAR, 28)
    elven.arcade(c, [polar(r * 0.76, b, x, y) for b in np.linspace(0, TAU, 11)], top + 1.2, 5, 9, 0.5, PALE_, beam=1.2, depth=1.0)
    c.blob(x, y, top + 6, 3.8, (0.95, 0.52, 0.14), GLOW, rough=0, rings=7, sides=14, base=-1)
    c.dome(x, y, top + 11.6, r * 0.86, (0.50, 0.345, 0.095), METAL, rise=1.0, sides=24)
    for b in (0.6, 2.3, 4.2):
        p = polar(44, b, x, y)
        c.house(*p, b, 14, 9, c.at(*p) + 0.2, 6, 4.4, ROOFS[0], PALE_, PLASTER, chimney=0.5, sunk=6)
    harbour.pier(c, x - 88, y - 10, math.pi, 58, 8)
    c.grove(x + 10, y - 60, 26, 50, (3, 5), 0.6, clear=lambda u, v: c.at(u, v) > 5 and math.hypot(u - x, v - y) > 42)
    eambar(c, x - 176, y - 52)


def eambar(c, x, y):
    """A ship as large as a hall, with a house on her deck."""
    l, a = 104.0, 2.9
    harbour.ship(c, x, y, a, l, (0.46, 0.33, 0.18), (0.72, 0.69, 0.62), (0.09, 0.18, 0.34), (0.03, 0.31, -0.30))
    for u, h, long in ((-0.14, 5.6, 25), (0.18, 4.4, 19)):
        q = polar(u * l, a, x, y)
        c.house(*q, a, long, 11, 0.4 + 0.05 * l, h, 4.8, (0.12, 0.20, 0.26), (0.62, 0.50, 0.30), TIMBER, chimney=0, sunk=1)
    c.banner(*polar(0.03 * l, a, x, y), 0.84 * l, 12, (0.09, 0.18, 0.34), a, 13)


def yards(c):
    """Hulls on the stocks along the southern shore, in frames and in planks."""
    rng = c.rng
    x0, y0 = YARD
    for k, (dx, done) in enumerate(((-96, 0.25), (-32, 0.6), (32, 0.0), (96, 1.0))):
        x, y = x0 + dx, y0 - 30
        a = math.pi / 2
        z = 4.6
        l = 62.0
        t = np.linspace(-1, 1, 23)
        beam = 0.17 * l * np.sqrt(np.clip(1 - np.abs(t) ** 2.4, 0, 1)) + 0.05
        sheer = 0.13 * l + 0.22 * l * np.abs(t) ** 3.5
        put = lambda u, v, h: np.column_stack(np.broadcast_arrays(x + v, y + u, z + h))
        c.tube(put(t * l * 0.47, 0 * t, 1.0 + 0.20 * l * np.abs(t) ** 7), 0.6, (0.45, 0.32, 0.17), TIMBER, 5)
        for i, (u, b, s) in enumerate(zip(t, beam, sheer)):
            if abs(u) > 0.95:
                continue
            w = np.linspace(-1, 1, 11)
            rib = put(np.full(11, u * l / 2), b * np.sign(w) * np.abs(w) ** 0.55, 1.2 + (s - 1.2) * np.abs(w) ** 2.2)
            c.tube(rib, 0.32, (0.50, 0.37, 0.20), TIMBER, 4)
        if done:
            q = np.linspace(0, done, 7)[:, None]
            for side in (-1, 1):
                g = np.stack(np.broadcast_arrays(x + side * (beam + 0.2) * q**0.25, y + t * l / 2, z + 1.2 + (sheer - 1.2) * q), 2)
                c.surface(g if side > 0 else g[:, ::-1], (0.44, 0.32, 0.18), TIMBER)
                c.surface(g[:, ::-1] if side > 0 else g, (0.33, 0.24, 0.13), TIMBER)
        for side in (-1, 1):
            for u in np.linspace(-0.42, 0.42, 6):
                foot = (x + side * 17, y + u * l, 3)
                c.tube([foot, (x + side * 9.4, y + u * l, z + 8)], 0.28, OAK, TIMBER, 4)
                c.lathe(*foot[:2], [(0.36, 3), (0.28, 21)], OAK, TIMBER, 5)
            c.box(x + side * 17, y, a, l * 0.9, 1.6, 12.4, 12.8, DECK, TIMBER)
        # A slip leads into the water.
        c.box(x, y + 52, a, 58, 11, -6, 2.6, (0.35, 0.28, 0.18), TIMBER)
    for _ in range(26):
        p = (x0 + rng.uniform(-125, 125), y0 - rng.uniform(68, 88))
        for i in range(4):
            c.box(p[0], p[1] + (i - 1.5) * 1.1, 0, 15, 0.9, 3, 4.3 + 0.9 * (i % 3), c.tint((0.42, 0.30, 0.17), 0.2), TIMBER)
    for dx in (-110, -40, 45, 112):
        c.house(x0 + dx, y0 - 108, 0, 34, 15, c.at(x0 + dx, y0 - 108), 8, 7, ROOFS[3], SAND, PLASTER, chimney=0.6, sunk=6)


def faithful(c):
    """Elendil's ships at anchor off the northern shore: four, three and two."""
    spots = [(560, 268), (640, 292), (722, 262), (804, 300), (600, 212), (686, 216), (770, 226), (650, 330), (742, 338)]
    for k, (x, y) in enumerate(spots):
        harbour.ship(c, x, y, 0.25 + 0.06 * (k % 3), 54, (0.46, 0.36, 0.23), (0.74, 0.73, 0.69), CLOTH[0 if k < 4 else 1 if k < 7 else 2], (0.09, -0.24), cabin=3.2)
        q = polar(-20, 0.25, x, y)
        c.banner(*q, 9, 14, CLOTH[0 if k < 4 else 1 if k < 7 else 2], 0.5, 9)
