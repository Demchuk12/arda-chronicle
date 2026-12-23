"""Osgiliath in ruin, a long city on both banks of the Great River.

The Fellowship of the Ring, book II, chapter 2, and The Return of the King, book V, chapters 1
and 4; the Dome of Stars from Of the Rings of Power and appendix A. The city was built upon the
river, with towers and houses of stone on a great bridge; the Dome burned in the Kin-strife and
its stone was lost in the water; the last bridge was broken in June 3018. The books do not place
the Dome: the island under it, the streets and the quays are a reconstruction.
"""

import math

import numpy as np

from kit import *

TURN = math.radians(37)
STONE_ = (0.42, 0.40, 0.34)
PALE_ = (0.55, 0.53, 0.47)
HALF = 98.0
DECK = 9.4


def local(u, v):
    """From the river's own axes, u across to the east and v upstream, to the map."""
    c, s = math.cos(TURN), math.sin(TURN)
    return np.array((u * c - v * s, u * s + v * c))


def move(points):
    return np.array([local(*p) for p in points], float)


# The quays are nearly straight; a dock is cut into the western one.
WEST = move([(-104, -470), (-100, -262), (-168, -254), (-168, -196), (-102, -188), (-100, 0), (-106, 210), (-122, 400),
             (-206, 392), (-262, 250), (-252, 120), (-292, 10), (-268, -140), (-238, -250), (-232, -400), (-170, -476), (-104, -470)])
EAST = move([(102, -330), (184, -318), (224, -180), (206, -60), (236, 40), (214, 190), (196, 330), (152, 452), (104, 460), (110, 200), (100, 0), (102, -330)])
BANKS = [WEST, EAST]
WALLS = [WEST[7:15], EAST[1:8]]
STREETS = [move(p) for p in (
    [(-112, -440), (-110, -272)], [(-110, -178), (-110, 0), (-116, 210), (-132, 384)], [(-146, -450), (-182, -280), (-182, -180), (-146, -120), (-150, 200), (-168, 380)],
    [(-206, -420), (-214, -220), (-200, -20), (-206, 240), (-196, 360)], [(-246, -130), (-250, 0), (-232, 120), (-236, 220)],
    [(112, -310), (110, 0), (120, 200), (116, 440)], [(148, -300), (152, -40), (160, 180), (146, 420)], [(188, -180), (184, -20), (200, 60), (186, 260)],
    [(-286, 0), (-100, 0)], [(100, 0), (226, 0)])]
STREETS += [move([(a, v), (b, v)]) for v, a, b in (
    (-370, -228, -106), (-310, -230, -106), (-120, -258, -106), (-60, -272, -106), (70, -262, -106), (130, -248, -106), (190, -250, -108), (260, -252, -112), (320, -226, -118),
    (-240, 106, 200), (-160, 106, 216), (-80, 106, 204), (80, 106, 226), (150, 110, 214), (230, 112, 206), (300, 112, 194), (370, 110, 174))]
RIVER = np.vstack([move([(60, -1900), (40, -1200), (-20, -700), (0, -470), (0, 470), (30, 760), (-60, 1200), (-40, 1900)])])
DOME = local(0, 0)
HALL = local(-206, 62)
SQUARE = local(162, 34)


def build():
    c = City(3320)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        river, _ = gap(x, y, RIVER)
        depth = np.full(np.broadcast(x, y).shape, 1e9)
        within = np.zeros(depth.shape, bool)
        for bank in BANKS:
            within |= inside(x, y, bank)
            depth = np.minimum(depth, gap(x, y, bank)[0])
        s = np.where(within, depth, -depth)
        plain = 4 + 1.8 * noise.soft(x, y, 120)
        z = plain + (3 + 5 * smooth(20, 150, s)) * smooth(-4, 3, s) + 1.1 * noise.soft(x, y, 26) * smooth(0, 20, s)
        far = np.maximum(0, np.hypot(x, y) - 1000)
        z = z + 0.16 * far * noise.broken(x, y, 420) * (x > 0)
        dock = inside(x, y, DOCK) & ~within
        z = carve(z, np.where(within, 300, np.where(dock, 0, river)), -8, HALF - 6, 14)
        return z

    def extra(x, y, z, slope):
        within = inside(x, y, BANKS[0]) | inside(x, y, BANKS[1])
        bare = smooth(0.35, -0.35, noise(x, y, 34) + 0.6 * noise(x, y, 11))
        yield within * bare * 0.9, (0.33, 0.31, 0.26), PAVING
        yield within * smooth(0.55, 0.9, noise(x, y, 19)) * 0.8, (0.10, 0.095, 0.085), GRASS

    far = np.concatenate([np.arange(-1700, -900, 60), np.arange(-900, -465, 24)])
    grid = np.concatenate([far, np.arange(-460, 461, 7.2), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.145, 0.165, 0.065), extra=extra))
    wx = np.arange(-1500, 1501, 100)
    g = np.stack(np.broadcast_arrays(*np.meshgrid(wx, wx), -1.0), 2).astype(float)
    c.surface(g, (0.040, 0.075, 0.075), WATER, uv=g[..., :2])

    within = lambda x, y, m: any(inside(x, y, b) and gap(x, y, b)[0] > m for b in BANKS)
    for line in STREETS:
        c.road(dense(line, 6), 6.0, (0.35, 0.33, 0.28), lift=0.25)
    placed = [(*HALL, 38), (*SQUARE, 26), (*local(-172, -88), 17), (*local(150, 262), 17)]

    def shell(x, y, a, l, w):
        z = c.at(x, y)
        if rng.random() < 0.12:
            c.house(x, y, a, l, w, z, rng.uniform(6, 10), w * 0.4, (0.15, 0.17, 0.18), STONE_, ASHLAR, hip=0.8, chimney=0)
        else:
            c.ruin(x, y, a, l, w, z, rng.uniform(4, 13), STONE_, rubble=4)
        if rng.random() < 0.18:
            c.tree(x + rng.uniform(-3, 3), y + rng.uniform(-3, 3), rng.uniform(2, 3.6), detail=0)

    c.settle(STREETS, lambda x, y, h: within(x, y, h + 6), shell, size=(12, 19), aspect=(0.6, 0.8), setback=3.6, spacing=(0.5, 4), skip=0.1, placed=placed)

    quays(c)
    for line in WALLS:
        broken_wall(c, line)
    dome(c)
    hall(c)
    square(c)
    # Tall towers broken off at different heights stand along both banks.
    for u, v, r, h in ((-172, -88, 9, 46), (150, 262, 9, 38), (-116, -286, 7, 30), (-118, 236, 7.5, 34), (114, -120, 7, 27), (118, 336, 7, 24), (112, 120, 6.5, 33)):
        x, y = local(u, v)
        z = c.at(x, y)
        tops = stump(c, x, y, z - 5, r, h, 1.8, color=PALE_, sides=26)
        for a in np.arange(5) * TAU / 5 + u:
            for q in np.arange(5, tops.min() - z - 7, 8.5):
                c.window(*polar(r * 1.01, a, x, y), z + q, a, 1.5, 4)
        for _ in range(9):
            q = polar(r + rng.uniform(1, 9), rng.uniform(0, TAU), x, y)
            w = rng.uniform(0.8, 2.8)
            c.box(*q, rng.uniform(0, 3), w * 1.5, w, c.at(*q) - 1, c.at(*q) + w * 0.6, c.tint(PALE_, 0.15), ASHLAR)
    bridge(c)
    clear = lambda x, y: not any(inside(x, y, b) for b in BANKS) and gap(x, y, RIVER)[0] > HALF + 22
    c.spread(1500, (-1100, 1100, -1100, 1100), lambda x, y: clear(x, y) and min(gap(x, y, b)[0] for b in BANKS) > 14 and noise(x, y, 100) > 0.05, (3, 5.6), 0.15)
    c.spread(260, (-460, 460, -460, 460), lambda x, y: within(x, y, 8) and noise(x, y, 40) > 0.1 and all(math.hypot(x - u, y - v) > m * 0.8 for u, v, m in placed), (2, 4), 0.0)
    c.reach = 15
    return c


DOCK = move([(-60, -262), (-168, -254), (-168, -196), (-60, -188)])


def quays(c):
    """Stone quays with stairs to the water, fallen in here and there."""
    rng = c.rng
    for line in (WEST[:8], EAST[7:]):
        line = dense(line, 6)
        middle = line.mean(0) + (local(300, 0) if line is not None and gap(*line.mean(0), WEST)[0] < 30 else local(-300, 0))
        if turns_right(line, middle):
            line = line[::-1]
        run = []
        for p in [*line, None]:
            if p is not None and rng.random() > 0.05:
                run.append(p)
                continue
            if len(run) > 2:
                q = np.array(run)
                c.wall(q, -9, np.full(len(q), 7.4) + np.convolve(rng.normal(0, 0.8, len(q)), np.ones(3) / 3, "same"), 4, STONE_, merlons=0, batter=0.04, both=True)
            run = []
    for u, v in ((-94, -90), (-94, 110), (94, -60), (100, 160), (-164, -226)):
        for k in range(8):
            c.box(*local(u, v + k * 1.6), TURN, 5, 1.7, -8, 6.6 - k, STONE_, ASHLAR)


def broken_wall(c, line):
    """What is left of the wall on the landward side, with square towers."""
    rng = c.rng
    corners_ = line
    line = dense(line, 5)
    if turns_right(line, DOME):
        line = line[::-1]
    level = 9.0
    run, tops = [], []
    for p in line:
        level = float(np.clip(level + rng.normal(0, 1.9), 1.5, 14))
        gate = min(np.linalg.norm(p - local(-291, 0)), np.linalg.norm(p - local(223, 0))) < 9
        if (gate or rng.random() < 0.05) and len(run) > 2:
            c.wall(np.array(run), -5, np.array(tops), 4.6, STONE_, merlons=0, batter=0.06)
        if gate or (rng.random() < 0.05 and len(run) > 2):
            run, tops = [], []
            continue
        run.append(p)
        tops.append(c.at(*p) * 0.4 + 5 + level)
        if rng.random() < 0.22:
            s = rng.uniform(1, 2.6)
            u = p + rng.normal(0, 6, 2)
            c.box(*u, rng.uniform(0, 3), s * 1.6, s, c.at(*u) - 1, c.at(*u) + s * 0.6, c.tint(STONE_, 0.15), ASHLAR)
    if len(run) > 2:
        c.wall(np.array(run), -5, np.array(tops), 4.6, STONE_, merlons=0, batter=0.06)
    for p in [*corners_, *(local(u, v) for u in (-291, 224) for v in (-14, 14))]:
        z = c.at(*p)
        c.prism(c.corners(*p, TURN, 14, 14), z - 9, z + 9, STONE_, ASHLAR, taper=0.96)
        c.ruin(*p, TURN, 13.4, 13.4, z + 9, rng.uniform(4, 17), STONE_, 3)


def stump(c, x, y, z, r, h, thick=1.6, kind=ASHLAR, color=STONE_, sides=22, openings=0):
    """A round tower broken off at an uneven height."""
    a = np.linspace(0, TAU, sides + 1)
    tops = z + h * (0.72 + 0.28 * np.sin(a + c.rng.uniform(0, 6)) + c.rng.uniform(-0.09, 0.09, sides + 1))
    tops[-1] = tops[0]
    ring = lambda q, zz: np.column_stack([x + q * np.cos(a), y + q * np.sin(a), np.broadcast_to(zz, a.shape)])
    c.surface(np.stack([ring(r * 1.04, z), ring(r, tops)]), color, kind, True)
    c.surface(np.stack([ring(r, tops), ring(r - thick, tops)]), color, kind, True, flat=True)
    c.surface(np.stack([ring(r - thick, tops), ring(r - thick, z)]), np.asarray(color) * 0.8, kind, True)
    return tops


def dome(c):
    """The Dome of Stars keeps its drum and a third of its shell."""
    x, y = DOME
    # The island is masonry down to the river bed, pointed against the stream like a pier.
    outline = [local(u, v) for u, v in ((-46, -34), (0, -78), (46, -34), (46, 34), (0, 78), (-46, 34))]
    c.prism(np.array(outline), -9, 7.4, STONE_, ASHLAR, taper=0.97)
    c.lathe(x, y, [(39, 7), (39, 8.4), (37, 8.4), (37, DECK), (0, DECK)], STONE_, ASHLAR, 32, flat=True)
    z = DECK
    c.lathe(x, y, [(29.2, z + 0.05), (0, z + 0.05)], (0.12, 0.14, 0.20), PAVING, 32)
    pale = (0.55, 0.53, 0.47)
    stump(c, x, y, z, 31, 17, 2.6, color=pale, sides=44)
    for k in range(22):
        a = k * TAU / 22 + 0.07
        h = 15 if away(a, 2.4) < 1.5 else c.rng.uniform(2, 11)
        c.lathe(*polar(33.4, a, x, y), [(1.3, z - 1), (1.0, z + 0.8), (0.9, z + h), (1.3, z + h + 0.8), (0, z + h + 0.8)], pale, ASHLAR, 8)
        if h > 13:
            c.window(*polar(31.2, a + 0.14, x, y), z + 3, a + 0.14, 3, 7.5)
    # The drum still stands to its full height under what is left of the shell.
    a = np.linspace(2.4 - 1.25, 2.4 + 1.25, 24)
    for r, tone in ((31.05, pale), (28.2, (0.40, 0.39, 0.35))):
        g = np.stack([np.column_stack([x + r * np.cos(a), y + r * np.sin(a), np.full(24, h)]) for h in (z, z + 14.4)])
        c.surface(g if r > 30 else g[:, ::-1], tone, ASHLAR)
    for inner in (0, 1):
        t = np.linspace(0, 1.18, 9)
        a = np.linspace(2.4 - 1.25, 2.4 + 1.25, 24)
        r = 31 - 1.4 * inner
        trim = 1 - 0.35 * np.abs(np.linspace(-1, 1, 24)) ** 2 + 0.05 * np.sin(np.arange(24) * 2.1)
        tt = t[:, None] * trim[None]
        g = np.stack([x + r * np.cos(tt) * np.cos(a), y + r * np.cos(tt) * np.sin(a), z + 14 + r * 0.92 * np.sin(tt)], 2)
        c.surface(g if not inner else g[:, ::-1], (0.36, 0.42, 0.44) if not inner else (0.06, 0.09, 0.20), TILES if not inner else PLASTER)
        if inner:
            # Stars of silver still shine inside the shell.
            for _ in range(60):
                u, v = c.rng.uniform(0.05, 1), c.rng.uniform(-1.15, 1.15)
                e = u * 1.05 * (1 - 0.35 * (v / 1.25) ** 2)
                p = (x + (r - 0.15) * math.cos(e) * math.cos(2.4 + v), y + (r - 0.15) * math.cos(e) * math.sin(2.4 + v), z + 14 + (r - 0.15) * 0.92 * math.sin(e))
                c.blob(*p, c.rng.uniform(0.2, 0.42), (0.75, 0.76, 0.78), METAL, rough=0, rings=2, sides=5, base=-1)
    for _ in range(50):
        q = polar(c.rng.uniform(4, 27), c.rng.uniform(-2.4, 0.9), x, y)
        s = c.rng.uniform(0.7, 2.8)
        c.box(*q, c.rng.uniform(0, 3), s * 1.5, s, z, z + s * 0.7, c.tint(pale, 0.15), ASHLAR)


def hall(c):
    """The hall of the kings, long bare of its roof, on a terrace above the western streets."""
    x, y = HALL
    z = c.at(x, y)
    side = TURN + math.pi / 2
    c.prism(c.corners(x, y, side, 66, 38), z - 6, z + 2.2, STONE_, ASHLAR)
    c.ruin(x, y, side, 58, 22, z + 2.2, 24, PALE_, 26)
    for k in range(18):
        q = polar((k // 2 - 4) * 7, side, *polar((k % 2 * 2 - 1) * 14.5, TURN, x, y))
        h = c.rng.uniform(3, 14)
        c.lathe(*q, [(1.5, z + 2), (1.1, z + 3.4), (1.0, z + 3 + h), (0, z + 3 + h)], PALE_, ASHLAR, 10)
    for t in (-1, 1):
        for w in (-1, 1):
            q = polar(t * 30, side, *polar(w * 13, TURN, x, y))
            stump(c, *q, z - 3, 4.4, c.rng.uniform(20, 38), 1.2, color=PALE_, sides=16)


def square(c):
    """A market square on the eastern bank with a dry fountain and a broken arcade."""
    x, y = SQUARE
    z = c.at(x, y)
    c.prism(c.corners(x, y, TURN, 42, 42), z - 5, z + 0.9, STONE_, PAVING)
    c.lathe(x, y, [(7, z), (7, z + 2), (6.2, z + 2), (6.2, z + 1.2), (1.4, z + 1.2), (1.1, z + 5), (2.4, z + 6), (0, z + 6)], PALE_, ASHLAR, 18)
    for k in range(4):
        a = TURN + k * math.pi / 2
        for t in np.linspace(-18, 18, 8):
            if c.rng.random() < 0.72:
                q = polar(t, a + math.pi / 2, *polar(18, a, x, y))
                h = c.rng.choice([3, 5, 8, 8])
                c.lathe(*q, [(0.9, z + 0.8), (0.75, z + 1.6), (0.7, z + h), (1.1, z + h + 0.7), (0, z + h + 0.7)], PALE_, ASHLAR, 8)


def bridge(c):
    """The great bridge with houses on its piers, open where the last span was thrown down."""
    rng = c.rng
    along = local(1, 0)
    over = local(0, 1)
    for lo, hi, n in ((-108, -42, 2), (42, 62, 1), (92, 108, 1)):
        c.bridge((*(along * lo), DECK - 0.4), (*(along * hi), DECK - 0.4), 20, 2.6, STONE_, n, 0.4, 1.2, foot=-9, pier=7)
    for u, tall in ((-100, 3), (-76, 2), (-52, 2), (56, 2), (99, 3)):
        for side in (-1, 1):
            q = along * u + over * side * 14.5
            c.prism(c.corners(*q, TURN, 13, 12), -9, DECK + 0.4, STONE_, ASHLAR, taper=0.95)
            if rng.random() < 0.35:
                c.house(*q, TURN + math.pi / 2, 10.5, 11.5, DECK + 0.4, tall * 4.6, 5, (0.15, 0.17, 0.18), STONE_, ASHLAR, hip=0.9, chimney=0)
            else:
                c.ruin(*q, TURN, 12, 11, DECK + 0.4, tall * rng.uniform(4, 7), STONE_, 3)
    # Bare piers of the lost span, and of an older bridge upstream.
    for u, v, h in ((76, 0, 3.6), (-66, 262, 4.4), (-24, 264, 1.4), (22, 262, 2.6), (66, 264, 5.4)):
        c.prism(c.corners(*local(u, v), TURN, 9, 24), -9, h, STONE_, ASHLAR, taper=0.85)
        c.ruin(*local(u, v), TURN, 7, 18, h, 2.6, STONE_, 2)
    for _ in range(46):
        p = local(rng.uniform(58, 96), 0) + rng.normal(0, 10, 2)
        s = rng.uniform(1.2, 4)
        c.box(*p, rng.uniform(0, 3), s * 1.5, s, -5, rng.uniform(-0.8, 1.4), c.tint(STONE_, 0.15), ASHLAR)
    for _ in range(16):
        # Boats of the last garrison.
        c.boat(*local(rng.choice([-86, 88]), rng.uniform(-300, 200)), -0.8, TURN + 1.5, 8, np.asarray(OAK) * 1.4, prow=0.1)
    for v in (-216, -230):
        c.boat(*local(-140, v), -0.8, TURN, 9, np.asarray(OAK) * 1.4, prow=0.1)
