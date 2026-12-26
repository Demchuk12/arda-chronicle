"""Ost-in-Edhil, the city of the Elven-smiths in Eregion.

Unfinished Tales, part II, chapter 4: the chief city of the Noldor of Eregion, the House of the Mirdain where
their smithies and treasures were, and the steps before its doors on which Celebrimbor withstood Sauron.
The Silmarillion, "Of the Rings of Power": the road and the friendship with Moria. The Fellowship of the
Ring, book II, chapter 3: the holly that marked the borders of the land and its western gate. The
outline of a holly leaf, the streets, the domes and chimneys are ours, and the mountains stand nearer.
"""

import math

import numpy as np

import elven
import harbour
from kit import *
from lamps import beast, cart, crowd, dwarf, guard, person, stall

STONE_ = (0.60, 0.575, 0.51)
COPPER = (0.35, 0.165, 0.075)
VERDI = (0.13, 0.255, 0.215)
ROOFS = (COPPER, VERDI, (0.27, 0.12, 0.065), (0.16, 0.22, 0.17))
LIT = (0.75, 0.40, 0.12)
HOLLY = (0.022, 0.060, 0.026)
BASE, HEART = 14.0, 34.0
# Points of the leaf from the stalk in the east to the tip in the west.
SPINES = ((338.0, 24.0), (262.0, 150.0), (112.0, 214.0), (-56.0, 206.0), (-208.0, 150.0), (-398.0, 0.0))
WAY = 9.0


def outline():
    """The wall, counter-clockwise: hollow curves between sharp points, as on a holly leaf."""
    north = []
    for (x0, y0), (x1, y1) in zip(SPINES, SPINES[1:]):
        t = np.linspace(0, 1, 13)[:-1, None]
        a, b = np.array([x0, y0]), np.array([x1, y1])
        m = (a + b) / 2 * (1, 1) - (0, 2 * (26 if x1 > -300 else 6))
        north.append((1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * b)
    north = np.vstack([*north, [SPINES[-1]]])
    south = north[::-1][1:] * (1, -1)
    return np.vstack([north, south])


RIM = outline()
SIRANNON = spline([(2300, 700), (1300, 420), (760, 330), (420, 330), (150, 292), (-120, 276), (-330, 200), (-500, 50), (-680, -20), (-1100, 60), (-2300, -60)], 13)
GLANDUIN = spline([(2300, -900), (1300, -560), (740, -340), (400, -330), (140, -290), (-120, -282), (-320, -216), (-500, -90), (-680, -20)], 13)
ROAD = spline([(338, 0), (430, 6), (620, -30), (900, 60), (1200, 45), (1480, 80)], 12)


def build():
    c = City(1697)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        out = np.where(inside(x, y, RIM), 0, gap(x, y, RIM)[0])
        wild = noise.broken(x, y, 520, 5)
        plain = 7 + 9 * noise.soft(x, y, 210) + 0.012 * np.hypot(x, y)
        # Three great peaks stand over Moria in the east.
        rise = smooth(1300, 2900, x + 160 * noise(x, y, 500)) * (170 + 520 * wild)
        for px, py, h in ((3000, 620, 900), (2900, -260, 760), (3300, 60, 820)):
            rise = np.maximum(rise, h * np.clip(1 - np.hypot(x - px, y - py) / 1250, 0, 1) ** 1.25 * (0.72 + 0.5 * wild))
        plain = plain + rise
        z = BASE + (plain - BASE) * smooth(3, 40, out)
        for line, half in ((SIRANNON, 13), (GLANDUIN, 18)):
            d, _ = gap(x, y, line)
            # Upstream the valleys widen between the feet of the mountains.
            z = carve(z, d, -4.0, half, 26 + 0.5 * np.maximum(0, x - 1150))
        return z

    def extra(x, y, z, slope):
        within = inside(x, y, RIM)
        r = np.hypot(x - 10, y)
        yield within * smooth(128, 120, r) * 1.0, (0.50, 0.475, 0.41), PAVING
        yield smooth(2.2, 0.2, z) * smooth(-7, -1, z), (0.36, 0.34, 0.28), GRASS
        meadow = (~within) * smooth(0.0, 0.2, noise(x, y, 260)) * smooth(0.25, 0.12, slope)
        yield 0.5 * meadow, (0.22, 0.225, 0.075), GRASS

    fine = np.arange(-450, 451, 7.6)
    out_ = np.concatenate([np.arange(470, 760, 21), np.arange(790, 2100, 62)])
    xs = np.concatenate([-out_[::-1], fine, out_, np.arange(2150, 4300, 70)])
    ys = np.concatenate([-out_[::-1], fine, out_])
    c.ground(xs, ys, height, c.land((0.13, 0.17, 0.055), (0.30, 0.27, 0.245), extra=extra, steep=(0.6, 1.0), snow=560))
    for line, wide in ((SIRANNON, 42), (GLANDUIN, 50)):
        c.river(line, wide, 0.0, (0.045, 0.085, 0.085))

    # Veins run from the middle rib to the points of the leaf.
    rib = [dense([(330, 0), (112, 0)], 6), dense([(-96, 0), (-376, 0)], 6)]
    ribs, veins = rib, []
    for (x0, x1, y1) in ((150, 238, 122), (40, 104, 184), (-60, -56, 176), (-120, -196, 122)):
        for hand in (-1, 1):
            veins.append(spline([(x0 if abs(x0 - 10) > 92 else 10 + (x0 - 10) * 1.0, hand * (12 if abs(x0 - 10) > 100 else 98)), ((x0 + x1) / 2 + 6, hand * (y1 * 0.62)), (x1, hand * y1)], 6))
    cross = [np.array(arc(q, lo, hi, 7, 10, 0)) for q in (112, 158) for lo, hi in ((0.20, math.pi - 0.16), (math.pi + 0.16, TAU - 0.20))]
    side = [spline([(-150, h * 44), (-230, h * 52), (-320, h * 26)], 6) for h in (-1, 1)] + [spline([(180, h * 40), (250, h * 52), (312, h * 26)], 6) for h in (-1, 1)]
    streets = [*ribs, *veins, *cross, *side]
    for line in ribs:
        c.road(line, 2 * WAY - 4, (0.52, 0.495, 0.43), lift=0.35)
    for line in streets[2:]:
        c.road(line, 6, (0.48, 0.455, 0.39), lift=0.3)
    walls(c)
    taken = mirdain(c)
    smiths(c)
    taken += people(c, streets)

    def ok(x, y, half):
        if not inside(x, y, RIM) or gap(x, y, RIM)[0] < half + 9 or math.hypot(x - 10, y) < 104 + half:
            return False
        return abs(y) > WAY + half + 2

    def home(x, y, a, l, w):
        z = c.at(x, y)
        roof = ROOFS[rng.choice(4, p=(0.34, 0.30, 0.18, 0.18))]
        elven.house(c, x, y, a, l, w, z, rng.uniform(6, 9.5), roof, np.asarray(STONE_) * rng.uniform(0.94, 1.08), LIT if rng.random() < 0.6 else None)
        if rng.random() < 0.16:
            # The chimney of a small smithy.
            q = polar(l * 0.36, a, x, y)
            chimney(c, *q, z, 1.3, rng.uniform(17, 23))

    placed = c.settle(streets, ok, home, size=(11, 17), aspect=(0.6, 0.76), setback=3.6, spacing=(1.2, 6), skip=0.06, placed=taken)
    free = lambda x, y: inside(x, y, RIM) and gap(x, y, RIM)[0] > 7 and all(math.hypot(x - u, y - v) > m + 2 for u, v, m in placed) and min(gap(x, y, s)[0] for s in streets) > 5 and math.hypot(x - 10, y) > 108
    c.spread(460, (-390, 330, -205, 205), free, (2.2, 4.0), 0.0, color=HOLLY, detail=1, tall=1.35)
    # Holly on both sides of the road to Moria and of the main street.
    for line in (ROAD, *ribs):
        d = np.gradient(line, axis=0)
        for i in range(1, len(line) - 1, 2):
            t = math.atan2(d[i][1], d[i][0]) + math.pi / 2
            for hand in (-1, 1):
                q = polar(hand * 11, t, *line[i])
                if q[0] < 1500 and (math.hypot(q[0] - 10, q[1]) > 112) and not 322 < q[0] < 372:
                    holly(c, *q, 3.3 if line is ROAD else 2.6)
    c.road(ROAD, 9, (0.44, 0.40, 0.32), lift=0.45)
    for x, line in ((-56, 1), (-56, -1)):
        y = line * 279
        c.bridge((x, line * 212, BASE), (x - 4, line * 340, c.at(x - 4, line * 340) + 0.6), 8, 2, STONE_, arches=3, rise=3.5, foot=-6, pier=4)
    wide = lambda x, y: gap(x, y, RIM)[0] > 34 and c.at(x, y) > 3.5 and noise(x, y, 190) > -0.02 and gap(x, y, ROAD)[0] > 26 and c.at(x, y) < 260 and not inside(x, y, RIM)
    c.spread(2900, (-1500, 2000, -1300, 1300), wide, (3.6, 6.6), 0.12, color=(0.045, 0.085, 0.032), detail=-1, tall=1.15)
    c.reach = 14
    return c


def holly(c, x, y, r):
    """A dark tree with red berries."""
    z = c.at(x, y)
    c.tree(x, y, r, z, color=HOLLY, detail=1, tall=1.4)
    with c.marked(WHOLE):
        for _ in range(15):
            a, up = c.rng.uniform(0, TAU), c.rng.uniform(-0.2, 0.8)
            q = polar(r * 1.0 * math.cos(up * 1.2), a, x, y)
            c.blob(*q, z + r * (1.95 + 0.8 * up), 0.075 * r, (0.42, 0.03, 0.02), LEAVES, rough=0.1, rings=2, sides=4, base=-1)


def chimney(c, x, y, z, r, h, glow=True):
    """A slender flue with fire at its mouth."""
    c.lathe(x, y, [(r * 1.5, z - 3), (r * 1.3, z + h * 0.12), (r, z + h * 0.3), (r * 0.72, z + h - r * 2), (r * 1.05, z + h - r * 0.7), (r * 1.05, z + h), (r * 0.72, z + h), (r * 0.72, z + h - r * 0.7)], STONE_, ASHLAR, 12)
    if glow:
        c.lathe(x, y, [(r * 0.74, z + h - r * 0.6), (0, z + h - r * 0.4)], (0.95, 0.34, 0.05), GLOW, 10)


def walls(c):
    n = len(RIM)
    start = 0
    corners = [12 * k for k in range(len(SPINES))]
    corners += [n - 1 - k for k in corners[-2::-1]]
    for a, b in zip(corners, corners[1:]):
        path = dense(RIM[a : b + 1], 7)
        # Counter-clockwise, so the outer face is on the right.
        elven.curtain(c, path, -2, BASE + 11, 4.6, STONE_, bay=9.5)
    for k, (x, y) in enumerate(SPINES):
        for hand in (-1, 1) if y else (1,):
            tip = k == len(SPINES) - 1
            h = 52 if tip else 30 if k == 0 else 40
            elven.tower(c, x, hand * y, BASE, 5.6 if tip else 4.8, h, STONE_, VERDI if k else COPPER, lamp=True, foot=16, levels=4)
    x = SPINES[0][0]
    # The eastern gate stands open: Dwarves come and go.
    c.box(x + 2, 0, 0, 30, 34, -2, BASE + 0.2, STONE_, ASHLAR, top_kind=PAVING)
    elven.gate(c, x, 0, BASE, 0, 12, 19, 5, STONE_)
    for hand in (-1, 1):
        elven.curtain(c, [(x, hand * 24), (x, hand * 9)] if hand > 0 else [(x, -9), (x, -24)][::-1][::-1], -2, BASE + 11, 4.6, STONE_, bay=8)
    line = np.array([(x + 16 + 5 * k, 0) for k in range(9)])
    top = np.linspace(BASE + 0.2, c.at(x + 58, 0) + 0.4, 9)
    c.road(line, 13, STONE_, z=top)


ROBES_ = ((0.58, 0.57, 0.53), (0.10, 0.20, 0.34), (0.40, 0.13, 0.08), (0.46, 0.32, 0.11), (0.10, 0.25, 0.18), (0.30, 0.34, 0.40), (0.26, 0.15, 0.30))
CLOAK = (0.06, 0.17, 0.12)


def people(c, streets):
    """The Noldor in their streets, the market on the way to the gate, and the Dwarves of Khazad-dum on the holly road."""
    rng = np.random.default_rng(73)
    spots, taken, z = [], [], BASE + 0.5
    for x in np.arange(140, 322, 11.5):
        for side in (-1, 1):
            if rng.random() < 0.75:
                stall(c, x, side * 9.6, BASE + 0.1, math.pi / 2 - side * math.pi / 2, rng, ((0.40, 0.12, 0.07), (0.09, 0.24, 0.17), (0.50, 0.35, 0.11), (0.10, 0.18, 0.34))[rng.integers(4)])
                taken.append((x, side * 9.6, 5))
                for _ in range(3):
                    spots.append((x + rng.uniform(-3, 3), side * rng.uniform(4.2, 6.4), side * math.pi / 2 + rng.normal(0, 0.5), z))
    for k, line in enumerate(streets):
        p = dense(line, 6)
        for _ in range(70 if k < 2 else 13):
            i = rng.integers(0, len(p) - 1)
            d = p[i + 1] - p[i]
            a = math.atan2(d[1], d[0])
            q = polar(rng.uniform(-3.4, 3.4) if k < 2 else rng.uniform(-2, 2), a + math.pi / 2, *(p[i] + d * rng.random()))
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.4), z))
    for _ in range(80):
        # The court about the steps.
        a = rng.uniform(0, TAU)
        spots.append((*polar(rng.uniform(100, 107) if min(away(a, 0), away(a, math.pi)) > 0.4 else rng.uniform(119, 124), a, 10, 0), rng.uniform(0, TAU), BASE + 0.1))
    for a in (0.0, math.pi):
        for _ in range(18):
            t = rng.random()
            q = polar(rng.uniform(-9, 9), a + math.pi / 2, *polar(118 - 36 * t, a, 10, 0))
            spots.append((*q, a + rng.choice((0, math.pi)), BASE + (HEART - BASE) * t + 0.1))
    d = np.gradient(ROAD, axis=0)
    for i in range(9, 46):
        a = math.atan2(d[i][1], d[i][0])
        for _ in range(2):
            q = polar(rng.uniform(-3.4, 3.4), a + math.pi / 2, *ROAD[i])
            turn = a + rng.choice((0, math.pi)) + rng.normal(0, 0.2)
            if rng.random() < 0.55:
                dwarf(c, *q, c.at(*q) + 0.45, turn, rng)
            else:
                spots.append((*q, turn, c.at(*q) + 0.45))
        if i % 5 == 0:
            back = i % 2
            q = polar(2.0 * (1 - 2 * back), a + math.pi / 2, *ROAD[i])
            turn = a + back * math.pi
            cart(c, *q, c.at(*q) + 0.45, turn, rng)
            beast(c, *polar(3.2, turn, *q), c.at(*q) + 0.45, turn, 1.15, "horse", rng, (0.24, 0.15, 0.09))
    for x in rng.uniform(150, 330, 26):
        # Dwarves in the market as well.
        dwarf(c, x, rng.uniform(-6, 6), z, rng.uniform(0, TAU), rng)
    for k in range(3):
        with c.spare(k > 0):
            crowd(c, rng, spots[k::3], ROBES_, 2.0)
    for side in (-1, 1):
        for x in (346, 351):
            guard(c, x, side * 6.6, BASE + 0.25, 0, CLOAK)
        for q in ((125, 13), (-105, 13)):
            guard(c, q[0], side * q[1], BASE + 0.1, 0 if q[0] > 0 else math.pi, CLOAK)
    return taken


def anvil(c, x, y, z, a):
    c.lathe(x, y, [(0.42, z), (0.38, z + 0.55), (0, z + 0.55)], OAK, TIMBER, 9)
    c.box(x, y, a, 0.5, 0.26, z + 0.55, z + 0.74, (0.09, 0.09, 0.10), METAL, taper=0.7)
    c.box(x, y, a, 0.95, 0.30, z + 0.74, z + 0.92, (0.13, 0.13, 0.14), METAL)
    c.tube([(*polar(0.45, a, x, y), z + 0.84), (*polar(0.85, a, x, y), z + 0.88)], 0.09, (0.13, 0.13, 0.14), METAL, 6, 0.02)


def smiths(c):
    """An open forge in the court, where Annatar teaches and Celebrimbor listens."""
    rng = np.random.default_rng(61)
    z = HEART + 0.05
    for side in (-1, 1):
        ox, oy = 10.0, side * 59.0
        # A round hearth under a copper hood on six posts.
        c.lathe(ox, oy, [(3.4, z), (3.1, z + 1.1), (2.6, z + 1.1), (2.5, z + 0.9)], STONE_, ASHLAR, 24)
        c.lathe(ox, oy, [(2.6, z + 0.95), (0, z + 1.15)], (0.95, 0.30, 0.04), GLOW, 16)
        c.flame(ox, oy, z + 0.9, 1.9, 5)
        for k in range(6):
            q = polar(3.9, k * TAU / 6, ox, oy)
            c.lathe(*q, [(0.34, z), (0.20, z + 0.5), (0.17, z + 4.6), (0.36, z + 5.0)], (0.30, 0.17, 0.07), METAL, 8)
        c.lathe(ox, oy, [(4.7, z + 4.9), (4.5, z + 5.2), (2.3, z + 7.0), (0.9, z + 9.2), (0.8, z + 13), (1.1, z + 13.2)], COPPER, METAL, 24)
        for k in range(9):
            a = k * TAU / 9 + 0.2
            q = polar(8.6, a, ox, oy)
            if side < 0 and away(a, -math.pi / 2) < 0.6:
                continue
            anvil(c, *q, z, a + math.pi / 2)
            hot = polar(0.1, a + math.pi / 2, *q)
            c.box(*hot, a + 0.4, 0.55, 0.07, z + 0.93, z + 0.98, (0.95, 0.42, 0.08), GLOW)
            p = polar(9.7, a, ox, oy)
            person(c, *p, z, a + math.pi, 1.98, c.tint((0.24, 0.14, 0.08), 0.2), ((0.05, 0.04, 0.035), (0.28, 0.13, 0.06))[k % 2])
            c.tube([(*polar(-0.5, a, *polar(0.22, a + math.pi / 2, *p)), z + 1.1), (*polar(-0.75, a, *polar(0.25, a + math.pi / 2, *p)), z + 1.72)], 0.03, OAK, TIMBER, 4)
            c.box(*polar(-0.76, a, *polar(0.25, a + math.pi / 2, *p)), a, 0.34, 0.15, z + 1.66, z + 1.82, (0.16, 0.16, 0.17), METAL)
    # Annatar, the Lord of Gifts, stands fair and tall; Celebrimbor looks at the ring in his hand.
    ox, oy = 10.0, -59.0 - 7.4
    c.box(ox, oy - 1.4, 0, 3.4, 1.2, z, z + 0.96, (0.30, 0.20, 0.10), TIMBER)
    c.box(ox, oy - 1.4, 0, 3.5, 0.7, z + 0.95, z + 0.99, CLOAK, PLASTER)
    for k in range(9):
        q = (ox - 1.4 + 0.35 * k, oy - 1.4 + 0.12 * (-1) ** k)
        rim = np.linspace(0, TAU, 13)
        c.tube(np.column_stack([q[0] + 0.085 * np.cos(rim), q[1] + 0 * rim, z + 1.09 + 0.085 * np.sin(rim)]), 0.02, (0.85, 0.62, 0.20), METAL, 5)
        c.blob(*q, z + 1.19, 0.035, ((0.75, 0.05, 0.06), (0.85, 0.87, 0.92), (0.08, 0.20, 0.75))[k % 3], METAL, 1, 0, 3, 6, base=-1)
    person(c, ox + 1.3, oy + 0.1, z, math.pi + 0.35, 2.3, (0.74, 0.70, 0.58), (0.62, 0.45, 0.16))
    c.lathe(ox + 1.3, oy + 0.1, [(0.16, z + 2.20), (0.18, z + 2.27), (0.16, z + 2.31)], (0.80, 0.58, 0.20), METAL, 9)
    c.lathe(ox + 1.3, oy + 0.1, [(0.40, z), (0.41, z + 0.12)], (0.70, 0.50, 0.16), METAL, 9)
    person(c, ox - 0.9, oy + 0.1, z, -0.3, 2.08, (0.10, 0.13, 0.30), (0.05, 0.04, 0.035))
    c.lathe(ox - 0.9, oy + 0.1, [(0.15, z + 1.96), (0.165, z + 2.02), (0.15, z + 2.05)], (0.60, 0.62, 0.66), METAL, 9)
    for k, (dx, dy) in enumerate(((-3.0, 0.4), (-3.4, -1.2), (3.2, -0.2), (3.0, -1.6), (-2.2, -3.0), (0.0, -3.4), (1.9, -3.2))):
        person(c, ox + dx, oy + dy, z, math.atan2(-0.6 - dy, -dx), 2.0, c.tint(ROBES_[k], 0.1), ((0.05, 0.04, 0.035), (0.28, 0.13, 0.06))[k % 2])


def mirdain(c):
    """The House of the Mirdain: a copper dome among four forge halls and a ring of flues, over broad steps."""
    x, y, z = 10.0, 0.0, HEART
    # Three rings of steps lead up to the court.
    for r, up in ((98, BASE + 6.5), (92, BASE + 13), (86, HEART)):
        c.lathe(x, y, [(r + 1.2, BASE - 6), (r, up), (0, up)], STONE_, ASHLAR, 48)
        for k in range(24):
            a = (k + 0.5) * TAU / 24
            if min(away(a, 0), away(a, math.pi)) > 0.3:
                c.window(*polar(r + 0.25, a, x, y), up - 5.4, a, 4.4, 4.6, color=np.asarray(STONE_) * 0.62, out=0.25, pointed=True)
    for a in (0.0, math.pi):
        c.stairs(*polar(118, a, x, y), a + math.pi, 24, BASE, z + 0.1, 36, (0.56, 0.54, 0.48), 40)
        for hand in (-1, 1):
            q = polar(hand * 14.5, a + math.pi / 2, *polar(100, a, x, y))
            c.box(*q, a, 38, 4, BASE - 4, z + 1.2, STONE_, ASHLAR)
            for d in (-15, 0, 15):
                p = polar(d, a, *q)
                c.lathe(*p, [(1.3, z + 1.2), (0.6, z + 2.4), (0.5, z + 6), (1.4, z + 7.4), (0, z + 7.4)], (0.30, 0.17, 0.07), METAL, 10)
                c.blob(*p, z + 8.2, 1.05, (0.95, 0.45, 0.10), GLOW, rough=0, rings=4, sides=8, base=-1)
    elven.dome(c, x, y, z, 25, 25, STONE_, COPPER, bays=16, foot=4, rise=1.12, lit=LIT)
    # A lantern of glass crowns the dome.
    top = z + 0.7 + 25 + 1 + 25 * 1.12 * 1.02
    c.lathe(x, y, [(4.2, top - 2.4), (3.8, top + 0.4)], STONE_, PLASTER, 16)
    c.lathe(x, y, [(3.0, top + 0.4), (3.0, top + 6)], LIT, GLOW, 12)
    elven.arcade(c, [polar(3.8, a, x, y) for a in np.linspace(0, TAU, 9)], top + 0.4, 2.9, 5.4, 0.22, STONE_, depth=0.4)
    elven.spire(c, x, y, top + 6.6, 3.9, VERDI, 3.2, petals=8, trim=STONE_)
    for a in (0.0, math.pi):
        q = polar(31.5, a, x, y)
        elven.gate(c, *q, z, a, 9, 17, 3, STONE_)
        c.window(*polar(29.6, a, x, y), z, a, 8.4, 15.6, color=(0.24, 0.11, 0.045), frame=0.0, pointed=True)
    for k in range(4):
        # Forge halls stretch out between the stairs, open at their ends where the fire shows.
        a = math.pi / 4 + k * math.pi / 2
        q = polar(55, a, x, y)
        elven.hall(c, *q, a, 40, 16, z, 13, COPPER if k % 2 else VERDI, STONE_, rise=13, porch=0)
        end = polar(75.6, a, x, y)
        c.window(*end, z + 0.4, a, 7, 10, color=(0.95, 0.40, 0.07), frame=0.3, pointed=True, glow=True, out=0.3)
        for hand in (-1, 1):
            for d in (44, 62):
                p = polar(hand * 13, a + math.pi / 2, *polar(d, a, x, y))
                chimney(c, *p, z, 2.2 if d == 62 else 1.8, 44 if d == 62 else 34)
    for k in range(4):
        a = k * math.pi / 2 + (0.36 if k % 2 == 0 else 0)
        for hand in (-1, 1):
            q = polar(64, (k // 2) * math.pi + hand * (0.36 if k < 2 else 1.25), x, y)
            if k % 2 == 0:
                elven.tower(c, *q, z, 3.4, 46 if k else 52, STONE_, VERDI, foot=3, levels=4)
    return []
