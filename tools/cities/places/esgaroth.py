"""Esgaroth, the Lake-town: a town of timber on piles in the Long Lake.

The Hobbit, chapters 10, 14 and 19. A great bridge of wood ran out to huge piles made of forest
trees on which a busy wooden town was built, with many quays and steps and ladders, and in
the middle a wide circular pool like a market-place, ringed by the greater houses. Stumps of
an older and greater town show along the shore when the waters are low. The five quarters of
uneven length round the pool are a reconstruction.
A promontory of rock shelters the bay from the Forest River, which comes in to the north of it
through a gate of stone; there the raft-elves moor and make up their rafts of barrels.
"""

import math

import numpy as np

from lamps import crowd

from kit import *

DECK = 4.2
CUTS = [-0.55, -1.75, -2.75, -4.05, -5.2]
PLANK = (0.25, 0.19, 0.125)
MASTER = (64, 68)
NEW_Y = 810
CHAR = (0.071, 0.061, 0.052)
FOREST = spline([(-1300, 640), (-900, 560), (-640, 590), (-430, 520), (-300, 500), (-190, 520)], 10)
CAPE = [(-330, 350), (-230, 334), (-130, 340), (-40, 318)]
ROOFS = ((0.17, 0.115, 0.07), (0.13, 0.10, 0.075), (0.20, 0.13, 0.07), (0.115, 0.105, 0.09), (0.22, 0.165, 0.09))


# Each quarter ends in a straight quay; the town grew longest along the lake.
REACH = [(-0.55, 1.083, 134), (1.083, 2.233, 206), (2.233, 3.533, 131), (3.533, 4.533, 112), (4.533, 5.733, 214)]


def edge(a):
    """How far the deck runs out on a bearing."""
    a = (np.asarray(a, float) + 0.55) % TAU - 0.55
    out = np.zeros_like(a)
    for low, high, far in REACH:
        out = np.where((a >= low) & (a < high + 1e-9), far / np.cos(a - (low + high) / 2), out)
    return out


def build(state="intact"):
    if state not in ("intact", "ruins", "rebuilt"):
        raise ValueError("Unknown Esgaroth state")
    c = City(2941)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        shore = -232 + 26 * noise(x, y, 110) + 9 * noise(x, y, 34) - 0.10 * np.abs(y)
        west = np.maximum(0, shore - x)
        east = np.maximum(0, x - 980 - 60 * noise(x, y, 150))
        cliff = smooth(0, 60, east) * (50 + 30 * noise.broken(x, y, 110)) + 0.30 * east
        land = 3.2 * smooth(0, 16, west) + 0.045 * west + 2.6 * noise.soft(x, y, 90) * smooth(10, 90, west) + 46 * smooth(330, 760, west) * noise.broken(x, y, 200)
        # The Lonely Mountain far beyond the northern end of the lake.
        peak = np.hypot((x - 260) / 1.1, y - 2700)
        far = 760 * smooth(1000, 0, peak + 90 * noise(x, y, 240)) ** 1.25 * (0.84 + 0.3 * noise.broken(x, y, 340))
        north = np.maximum(0, y - 1150 - 90 * noise(x, y, 160))
        z = -7 + smooth(-3, 12, west) * 7 + land + cliff + far + smooth(0, 60, north) * 10 + 0.012 * north
        d, t = gap(x, y, CAPE)
        z = np.maximum(z, -7 + (33 - 13 * t) * smooth(46 - 14 * t, 9, d + 13 * noise(x, y, 38)) + 7 * noise.broken(x, y, 30, 3) * smooth(44, 20, d))
        d, _ = gap(x, y, FOREST)
        # Two shoulders of rock stand like gates where the river leaves the wood.
        z = z + 30 * smooth(60, 30, d) * smooth(110, 50, np.abs(x + 470)) * noise.broken(x, y, 44, 3)
        return np.where(x < -200, carve(z, d, -5, 13, 34), z)

    def extra(x, y, z, slope):
        yield smooth(1.6, 0.6, z) * smooth(-3, -0.5, z), (0.30, 0.26, 0.19), GRASS

    xs = np.concatenate([np.arange(-1300, -420, 50), np.arange(-420, -190, 9), np.arange(-180, 460, 50), np.arange(480, 1800, 50)])
    ys = np.concatenate([np.arange(-1100, -260, 60), np.arange(-260, 261, 14), np.arange(272, 640, 12), np.arange(660, 1200, 28), np.arange(1240, 3500, 90)])
    c.ground(xs, ys, height, c.land((0.13, 0.155, 0.055), snow=560, extra=extra))
    # Open water.
    wx = np.concatenate([np.arange(-420, 20, 15), np.arange(30, 600, 60), np.arange(620, 1800, 100)])
    wy = np.concatenate([np.arange(-1100, 250, 100), np.arange(262, 600, 15), np.arange(640, 1500, 100)])
    c.sea(wx, wy, 0.0, (0.028, 0.060, 0.068))

    lane = lambda x, y: min(away(math.atan2(y, x), q) for q in CUTS) * math.hypot(x, y)
    # A hand above the lake: closer, the two waters would flicker through each other.
    c.river(FOREST[:-9], 44, 0.22, (0.030, 0.060, 0.062))
    # Reeds stand in the shallows, grass on the banks.
    deep = lambda x, y: c.sounding(x, y, 0.0)
    for x, y, reach, count in ((-300, 500, 130, 5200), (-262, -20, 120, 3600)):
        c.sward(x, y, reach, count, lambda u, v: (np.abs(deep(u, v)) < 0.9) & (noise(u, v, 26) > -0.12), (0.7, 1.5), (0.15, 0.17, 0.06))
        c.sward(x + 1, y, reach, count // 2, lambda u, v: (deep(u, v) < -1.0) & (deep(u, v) > -14), (0.3, 0.7), (0.13, 0.155, 0.055))
    rafts(c)
    if state == "intact":
        quarters(c)
        bridge(c)
        market(c)

        placed = [(*MASTER, 30), (-134, -6, 19)]
        for q, size in ((50.5, 11), (68, 11.5), (86, 12), (104, 12), (123, 11.5), (142, 12), (160, 11.5), (179, 12), (197, 11.5), (214, 12)):
            t = 0.0
            while t < TAU - 0.12:
                w = size * rng.uniform(0.95, 1.4)
                t += (w + rng.uniform(0.2, 2.6)) / q
                x, y = polar(q + rng.uniform(-1.2, 1.2), t - w / 2 / q)
                if lane(x, y) < 5.5 + w * 0.42 or (abs(y + 6) < 8.5 and x < -44) or q + 8 > edge(t):
                    continue
                if any(math.hypot(x - u, y - v) < d + w * 0.32 for u, v, d in placed):
                    continue
                dwelling(c, x, y, t + (math.pi / 2 if rng.random() < 0.74 else 0), w, size * 0.7, 7.4 if q < 60 else rng.uniform(3.6, 6.8))
        master(c)
        clutter(c, lane)
        intact_folk(c)
    else:
        wreck(c, state == "ruins")
        if state == "rebuilt":
            rebuilt(c)

    # Preserve identical terrain vegetation across the three reconstructions.
    c.rng = rng = np.random.default_rng(294101)
    # Rotting stumps of the older town.
    for _ in range(170):
        a, d = rng.uniform(2.35, 3.75), rng.uniform(165, 236)
        x, y = polar(d, a)
        if abs(y + 6) > 12 and c.at(x, y) < -1:
            c.lathe(x, y, [(0.5, -3), (0.42, rng.uniform(0.3, 2.4)), (0, rng.uniform(1.5, 2.6))], (0.10, 0.085, 0.065), TIMBER, 5)
    c.spread(900, (-1000, -236, -700, 900), lambda x, y: c.at(x, y) > 2.6 and gap(x, y, FOREST)[0] > 24 and abs(y + 6) > 16 and noise(x, y, 90) > -0.25, (3.6, 6.4), 0.55)
    c.reach = 10
    return c


def quarters(c):
    """Decks on piles, parted by water lanes, with rails, steps and footbridges."""
    for k, low in enumerate(sorted(CUTS)):
        high = sorted(CUTS)[(k + 1) % 5] + (TAU if k == 4 else 0)
        t = np.linspace(0, 1, 26)
        rows = []
        for s in np.linspace(0, 1, 5):
            row = []
            for u in t:
                a = low + (high - low) * u
                q = 41 + (edge(a) - 41) * s
                a = np.clip(a, low + 4.6 / q, high - 4.6 / q)
                row.append((*polar(q, a), DECK))
            rows.append(row)
        g = np.array(rows)[::-1]
        c.surface(g, PLANK, TIMBER, uv=g[..., :2])
        rimline = np.vstack([g[0], g[1:, -1], g[-1][::-1][1:], g[::-1, 0][1:]])
        for p, q in zip(rimline, rimline[1:]):
            c.quads([(p[0], p[1], DECK - 0.9), (q[0], q[1], DECK - 0.9), (q[0], q[1], DECK), (p[0], p[1], DECK)], np.asarray(PLANK) * 0.7, TIMBER)
        c.surface((g - (0, 0, 0.9))[::-1], np.asarray(PLANK) * 0.45, TIMBER)
        length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rimline[:, :2], axis=0), axis=1))])
        for s in np.arange(0, length[-1], 3.3):
            x, y = (np.interp(s, length, rimline[:, i]) for i in (0, 1))
            tall = DECK + (1.5 if c.rng.random() < 0.6 else 0.1)
            pile(c, x, y, tall)
            if s > 3.3 and tall > DECK + 1:
                # Low handrails enclose the edge without closing boat access.
                px, py = (np.interp(s - 3.3, length, rimline[:, i]) for i in (0, 1))
                c.tube([(px, py, DECK + 0.95), (x, y, DECK + 0.95)], 0.105, OAK, TIMBER, 5)
        for q in np.arange(52, 225, 13):
            for a in np.arange(low + 9 / q, high - 9 / q, 13 / q):
                if q < edge(a) - 4:
                    x, y = polar(q, a)
                    pile(c, x, y, DECK - 0.8)
                    if q + 13 < edge(a) - 4 and c.rng.random() < 0.4:
                        brace(c, (x, y), polar(q + 13, a), DECK - 0.9)
        # Steps go down to the water, and piers run out for the boats.
        for s in np.linspace(0.16, 0.86, 3):
            a = low + (high - low) * s
            q = float(edge(a))
            reach = c.rng.uniform(15, 27)
            x, y = polar(q + reach / 2, a)
            c.box(x, y, a, reach, 3.2, 1.6, 2.1, np.asarray(PLANK) * 1.1, TIMBER)
            for d in np.arange(4, reach, 4.6):
                for side in (-1.7, 1.7):
                    c.lathe(*polar(side, a + math.pi / 2, *polar(q + d, a)), [(0.26, -3), (0.24, 3.1), (0, 3.2)], OAK, TIMBER, 5)
            c.stairs(*polar(q + 3.4, a), a + math.pi, 2.4, 1.9, DECK, 3.4, PLANK, 6)
            for side in (-1, 1):
                if c.rng.random() < 0.85:
                    size = c.rng.uniform(7, 14)
                    c.boat(*polar(side * (2.9 + size * 0.15), a + math.pi / 2, *polar(q + reach * 0.62, a)), 0.35, a, size, np.asarray(OAK) * c.rng.uniform(1.1, 2), prow=0.09)
    for a in CUTS:
        for q in (62, 118):
            x, y = polar(q, a)
            p, r = polar(-7, a + math.pi / 2, x, y), polar(7, a + math.pi / 2, x, y)
            n = 9
            for k in range(n):
                u = (k + 0.5) / n
                c.box(p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u, a + math.pi / 2, 14 / n + 0.05, 4, DECK - 0.4 + 1.5 * math.sin(math.pi * u), DECK + 0.1 + 1.5 * math.sin(math.pi * u), PLANK, TIMBER)
            for side in (-2, 2):
                for u in (0, 0.33, 0.67, 1):
                    m = polar(side, a, p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u)
                    c.box(*m, a, 0.22, 0.22, DECK, DECK + 1.2 + 1.5 * math.sin(math.pi * u), OAK, TIMBER)


def bridge(c):
    """The great bridge to the western shore with its guard-house."""
    y = -6
    c.box(-190, y, 0, 122, 9.5, DECK - 0.7, DECK, np.asarray(PLANK) * 1.1, TIMBER)
    for k in range(26):
        x = -250 + k * 4.8
        for side in (-1, 1):
            c.lathe(x, y + side * 4.9, [(0.55, -5), (0.45, DECK + 1.6), (0, DECK + 1.8)], np.asarray(OAK) * c.rng.uniform(0.8, 1.4), TIMBER, 6)
        if k:
            for side in (-1, 1):
                c.box(x - 2.4, y + side * 4.8, 0, 4.8, 0.2, DECK + 0.95, DECK + 1.2, OAK, TIMBER)
                c.box(x - 2.4, y + side * 4.8, 0, 4.8, 0.14, DECK + 0.4, DECK + 0.56, OAK, TIMBER)
    for side in (-1, 1):
        c.house(-134, y + side * 9.6, 0, 10, 8.6, DECK, 9, 5.4, ROOFS[0], np.asarray(OAK) * 1.5, TIMBER, TILES, storeys=3, arched=False, sunk=0.4, gable=OAK)
    c.box(-134, y, 0, 4, 11, DECK + 6, DECK + 9, np.asarray(OAK) * 1.3, TIMBER)
    c.house(-134, y, math.pi / 2, 11.4, 5, DECK + 9, 1.2, 3.2, ROOFS[1], np.asarray(OAK) * 1.4, TIMBER, TILES, windows=False, door=False, sunk=0, chimney=0, gable=OAK)
    for side in (-1, 1):
        c.box(-136.4, y + side * 3.4, side * 0.9, 3.8, 0.3, DECK, DECK + 5.4, np.asarray(OAK) * 1.7, TIMBER)
    landing(c, -251, y, 9.5)
    # Huts of the watch on the shore, and the road north.
    c.house(-262, y + 16, 0.2, 10, 6, c.at(-262, y + 16), 3, 2.8, STRAW, np.asarray(OAK) * 1.5, TIMBER, THATCH, arched=False)
    c.road(spline([(-248, y), (-280, y + 4), (-330, 60), (-352, 190), (-330, 420), (-380, 800)], 9), 5, (0.23, 0.18, 0.11), GRASS, lift=0.3)


def dwelling(c, x, y, a, l, w, wall):
    rng = c.rng
    tone = np.asarray(OAK) * rng.uniform(1.0, 2.6)
    plaster = rng.random() < 0.3
    roof = ROOFS[rng.integers(5)]
    c.house(x, y, a, l, w, DECK, wall, w * rng.uniform(0.62, 0.85), roof, (0.50, 0.44, 0.33) if plaster else tone, PLASTER if plaster else TIMBER, TILES, storeys=max(1, round(wall / 2.9)), arched=False, sunk=0.3, eaves=0.7, gable=tone, chimney=0.75, frame=None)
    beam = np.asarray(OAK) * 0.8
    if plaster:
        # Dark framing on the plastered walls.
        for v in (-1, 1):
            for u in np.linspace(-l / 2 + 0.15, l / 2 - 0.15, max(3, int(l / 2.6))):
                c.box(*polar(v * (w / 2 + 0.04), a + math.pi / 2, *polar(u, a, x, y)), a, 0.28, 0.2, DECK, DECK + wall, beam, TIMBER)
            c.box(*polar(v * (w / 2 + 0.04), a + math.pi / 2, x, y), a, l, 0.2, DECK + wall / 2 - 0.15, DECK + wall / 2 + 0.15, beam, TIMBER)
    if wall > 5 and rng.random() < 0.5:
        # An upper storey leans out on brackets.
        side = rng.choice([-1, 1])
        c.box(*polar(side * (w / 2 + 0.6), a + math.pi / 2, x, y), a, l * 0.5, 1.5, DECK + 3.1, DECK + wall - 0.1, tone, TIMBER)
        face = a + side * math.pi / 2
        for u in (-l * 0.13, l * 0.13):
            c.window(*polar(w / 2 + 1.35, face, *polar(u, a, x, y)), DECK + 4, face, 0.9, 1.3, False)
    if rng.random() < 0.25:
        end = rng.choice([-1, 1])
        q = polar(end * (l / 2 + 0.9), a, x, y)
        c.box(*q, a, 1.8, 0.25, DECK + wall + w * 0.42, DECK + wall + w * 0.42 + 0.25, OAK, TIMBER)
        c.box(*polar(end * 0.7, a, *q), a, 0.09, 0.09, DECK + 1, DECK + wall + w * 0.42, (0.3, 0.25, 0.17), PLASTER)


def market(c):
    """Stairs down into the round pool, stalls and swan-boats by the steps."""
    for k in range(12):
        a = k * TAU / 12 + 0.1
        if min(away(a, q) for q in CUTS) * 41 < 7:
            continue
        c.stairs(*polar(37.4, a), a, 3.4, 0.6, DECK, 3.8, PLANK, 7)
    for k in range(16):
        a = k * TAU / 16 + 0.05
        if min(away(a, q) for q in CUTS) * 44 < 6:
            continue
        x, y = polar(44, a)
        cloth = ((0.45, 0.12, 0.08), (0.55, 0.45, 0.22), (0.12, 0.22, 0.30), (0.50, 0.48, 0.42))[k % 4]
        for u in (-1.5, 1.5):
            for v in (-0.9, 0.9):
                c.box(*polar(v, a, *polar(u, a + math.pi / 2, x, y)), a, 0.12, 0.12, DECK, DECK + 2.3, OAK, TIMBER)
        p = [(*polar(v, a, *polar(u, a + math.pi / 2, x, y)), DECK + h) for u, v, h in ((-1.8, -1.3, 2.1), (1.8, -1.3, 2.1), (1.8, 1.2, 2.7), (-1.8, 1.2, 2.7))]
        c.quads(p, cloth, PLASTER)
        c.quads(p[::-1], cloth, PLASTER)
        c.box(x, y, a, 1.0, 2.8, DECK, DECK + 0.9, np.asarray(OAK) * 1.8, TIMBER)
    for x, y, a, l, sail in ((-12, 14, -0.5, 9, None), (15, -12, -2.2, 11, None), (3, 26, 0.1, 8, None), (-20, -16, 1.2, 9, None), (20, 14, 0.8, 7, None), (-2, -4, 2.6, 13, (0.52, 0.46, 0.34)), (-8, -29, 0.2, 8, None)):
        c.boat(x, y, 0.35, a, l, np.asarray(OAK) * c.rng.uniform(1.2, 2.2), sail, 0.12)
    for a, d, l in ((-0.4, 236, 16), (-2.2, 226, 13), (0.95, 282, 15), (0.2, 262, 18), (2.4, 225, 12), (-1.4, 312, 15), (2.0, 330, 16)):
        c.boat(*polar(d, a), 0.4, a + 1.2, l, np.asarray(OAK) * 1.5, (0.55, 0.49, 0.37) if l != 13 else (0.40, 0.14, 0.09), 0.12)


def master(c):
    """The great house where the feast was held."""
    x, y = MASTER
    a = math.atan2(y, x)
    oak = np.asarray(OAK) * 1.35
    b = a + math.pi / 2
    c.house(x, y, b, 40, 15, DECK, 10.5, 9.5, ROOFS[0], oak, TIMBER, TILES, storeys=3, sunk=0.3, eaves=1.2, gable=oak, chimney=1)
    c.house(*polar(5, a, x, y), a, 27, 11, DECK, 9, 8, ROOFS[0], oak, TIMBER, TILES, storeys=3, sunk=0.3, eaves=1.1, gable=oak, chimney=1)
    front = polar(-9.8, a, x, y)
    c.arcade([polar(d, b, *front) for d in (-17, 17)], DECK, 3.4, 4.0, 0.26, np.asarray(OAK) * 1.8, beam=0.5, depth=0.6, kind=TIMBER, sides=7)
    p = [(*polar(d, b, *polar(e, a, *front)), DECK + h) for d, e, h in ((-18, -1, 4.4), (18, -1, 4.4), (18, 2.6, 6.2), (-18, 2.6, 6.2))]
    c.quads(p[::-1], ROOFS[0], TILES)
    c.quads(p, OAK, TIMBER)
    for k in range(5):
        u = polar(-15 + k * 7.5, b, *polar(-7.6, a, x, y))
        c.house(*u, a, 3.4, 2.6, DECK + 11.5, 1.6, 1.8, ROOFS[2], oak, TIMBER, TILES, storeys=1, door=False, chimney=0, sunk=1.5, eaves=0.3, gable=oak, sides=(3,), arched=False)
    # A watch-tower with a bell and a gilded vane.
    t = polar(13, b, *polar(9, a, x, y))
    c.box(*t, a, 6, 6, DECK, DECK + 23, oak, TIMBER, taper=0.86)
    c.arcade(np.vstack([c.corners(*t, a, 5.6, 5.6), c.corners(*t, a, 5.6, 5.6)[:1]]), DECK + 23, 2.8, 3, 0.16, oak, beam=0.35, depth=0.4, kind=TIMBER, sides=5)
    c.swept(*t, a, 5.6, 5.6, DECK + 26.3, 7.5, ROOFS[3], 0.9, hip=1, curl=1.35)
    c.lathe(*t, [(0.8, DECK + 23.8), (0.55, DECK + 24.8), (0.15, DECK + 25.4)], (0.42, 0.29, 0.10), METAL, 10)
    for level in (7, 13, 18):
        for k in range(4):
            c.window(*polar(3.0 - level * 0.018, a + k * math.pi / 2, *t), DECK + level, a + k * math.pi / 2, 0.9, 1.7, False, out=0.15)
    c.banner(*polar(-10, a, *polar(-19, b, x, y)), DECK, 12, (0.10, 0.20, 0.30), 0.4, 6)
    c.banner(*polar(-10, a, *polar(19, b, x, y)), DECK, 12, (0.10, 0.20, 0.30), 0.4, 6)


def clutter(c, lane):
    rng = c.rng
    for _ in range(260):
        a = rng.uniform(0, TAU)
        q = rng.choice([rng.uniform(42, 45), rng.uniform(58, 62), rng.uniform(76, 79), rng.uniform(94, 97), min(rng.uniform(130, 210), float(edge(a)) - 6), float(edge(a)) - rng.uniform(1.5, 5)])
        x, y = polar(q, a)
        if lane(x, y) < 6.5 or (abs(y + 6) < 6 and x < -44) or math.hypot(x - MASTER[0], y - MASTER[1]) < 26:
            continue
        pick = rng.random()
        if pick < 0.5:
            for k in range(rng.integers(1, 4)):
                u, v = x + rng.normal(0, 0.8), y + rng.normal(0, 0.8)
                c.lathe(u, v, [(0.38, DECK), (0.46, DECK + 0.5), (0.38, DECK + 1.05), (0, DECK + 1.05)], np.asarray(OAK) * rng.uniform(1.3, 2.4), TIMBER, 7)
        elif pick < 0.85:
            s = rng.uniform(0.8, 1.4)
            c.box(x, y, rng.uniform(0, 3), s, s, DECK, DECK + s * 0.8, np.asarray(OAK) * rng.uniform(1.4, 2.6), TIMBER)
        else:
            # Nets dry on racks.
            for u in (-1.6, 1.6):
                c.box(*polar(u, a, x, y), a, 0.14, 0.14, DECK, DECK + 2, OAK, TIMBER)
            p = [(*polar(u, a, x, y), DECK + h) for u, h in ((-1.6, 0.5), (1.6, 0.5), (1.6, 1.9), (-1.6, 1.9))]
            c.quads(p, (0.24, 0.20, 0.14), THATCH)
            c.quads(p[::-1], (0.24, 0.20, 0.14), THATCH)


def rafts(c):
    """The huts of the raft-elves at the river's mouth, and barrels bound together."""
    rng = c.rng
    green = (0.10, 0.17, 0.09)
    for x, y, a in ((-296, 452, 0.3), (-318, 436, 0.1), (-286, 556, -0.4), (-312, 566, -0.2), (-338, 448, 0.5)):
        z = c.at(x, y)
        c.house(x, y, a, 11, 6.5, z, 3.0, 4.2, green, np.asarray(OAK) * 1.9, TIMBER, TILES, arched=True, chimney=0, sunk=2, eaves=0.9)
    for x, y, a, l in ((-262, 470, 0.35, 34), (-256, 540, -0.35, 30)):
        c.box(x, y, a, l, 3.4, 1.5, 2.0, np.asarray(PLANK) * 1.2, TIMBER)
        for u in np.arange(-l / 2 + 1, l / 2, 4.5):
            for v in (-1.7, 1.7):
                c.lathe(*polar(v, a + math.pi / 2, *polar(u, a, x, y)), [(0.26, -4), (0.24, 3.0), (0, 3.1)], OAK, TIMBER, 5)
    barrel = [(0.44, -0.35), (0.56, 0.12), (0.45, 0.6), (0.40, 0.58), (0, 0.58)]
    for x, y, a, n, m in ((-232, 492, 0.3, 11, 5), (-222, 520, -0.2, 9, 4), (-150, 452, -0.9, 12, 5), (-128, 262, -1.45, 12, 5)):
        for i in range(n):
            for j in range(m):
                p = polar((j - (m - 1) / 2) * 1.16, a + math.pi / 2, *polar((i - (n - 1) / 2) * 1.16, a, x, y))
                c.lathe(*p, [(r, 0.25 + h) for r, h in barrel], c.tint(np.asarray(OAK) * 1.7, 0.25), TIMBER, 9)
        for j in (-1, 1):
            c.box(*polar(j * m * 0.36, a + math.pi / 2, x, y), a, n * 1.18, 0.2, 0.84, 0.98, OAK, TIMBER)
        for u in (-0.3, 0.32):
            # An elf with a pole at each end.
            q = polar(u * n * 1.16, a, x, y)
            c.lathe(*q, [(0.26, 0.9), (0.30, 1.5), (0.24, 2.25), (0.08, 2.4), (0.15, 2.5), (0.14, 2.72), (0, 2.8)], green, PLASTER, 7)
            c.tube([(*polar(0.4, a + 1.4, *q), 4.2), (*polar(1.4, a + 1.4, *q), -0.6)], 0.05, OAK, TIMBER, 4)
    for x, y, a in ((-240, 545, 0.8), (-206, 478, 1.7), (-60, 420, 2.4)):
        c.boat(x, y, 0.35, a, 9, (0.42, 0.40, 0.34), prow=0.2)


def pile(c, x, y, top, color=OAK, radius=0.48):
    """Tree trunks reach below the bed rather than hanging in the water."""
    base = min(-1.0, c.at(x, y) - 0.4)
    c.lathe(x, y, [(radius, base), (radius * 0.85, top), (0, top + 0.14)],
            c.tint(color, 0.14), TIMBER, 6)


def brace(c, first, second, top):
    c.tube([(*first, -1.2), (*second, top)], 0.23, OAK, TIMBER, 5)


def landing(c, east, y, width):
    """A sloping, staked timber landing follows the uneven western bank."""
    west = east
    while c.at(west, y) < DECK - 0.5 and west > -560:
        west -= 2
    end_z = max(DECK - 0.4, c.at(west, y) + 0.1)
    n = max(1, round((east - west) / 2))
    for j in range(n):
        t = (j + 0.5) / n
        x = west + (east - west) * t
        z = end_z + (DECK - end_z) * t
        c.box(x, y, 0, (east - west) / n + 0.1, width, z - 0.4, z, PLANK, TIMBER)
        for v in (-width / 2 + 0.4, width / 2 - 0.4):
            if c.at(x, y + v) < z - 0.5:
                pile(c, x, y + v, z)


def intact_folk(c):
    spots = [(x, -6 + c.rng.uniform(-3.3, 3.3), 0.0, DECK)
             for x in np.linspace(-218, -146, 22)]
    # The inner promenade is narrow; keep people on the decking, not in channels.
    for a in np.linspace(0, TAU, 42, endpoint=False):
        if min(away(a, q) for q in CUTS) * 46 > 8:
            x, y = polar(43.0, a)
            spots.append((x, y, a + math.pi / 2, DECK))
    crowd(c, c.rng, spots, h=1.82)


def wreck(c, survivors):
    """The old settlement is gone: the old timber footprint survives in the water.

    The cut bridge and submerged remains are attested (Hobbit 14, 19); the
    pattern of collapsed decks and the encampment are reconstructions.
    """
    rng = c.rng
    for low, high, _ in REACH:
        for q in np.arange(45, 250, 9):
            for a in np.arange(low + 6 / q, high - 6 / q, 9 / q):
                if q >= edge(a) - 3 or min(away(a, k) for k in CUTS) * q < 5:
                    continue
                x, y = polar(q + rng.normal(0, 0.7), a)
                top = rng.uniform(-1.8, 4.0)
                pile(c, x, y, top, CHAR, rng.uniform(.30, .62))
                if rng.random() < .19:
                    b = rng.uniform(0, TAU)
                    p = polar(rng.uniform(3.4, 8.5), b, x, y)
                    c.tube([(x,y,top), (*p,rng.uniform(-1.1,1.1))], .22, CHAR, TIMBER, 5)
                if rng.random() < .12 and top > 0.7:
                    c.box(x, y, a, rng.uniform(2, 5), rng.uniform(1.5, 4.5),
                          top-.35, top, c.tint(CHAR, .35), TIMBER)
    # Rafts of fallen floors and heavy roof beams still cling to the piles,
    # irregularly scattered rather than a second intact deck.
    for x, y, angle in ((-106,-35,.4),(-75,-51,1.2),(64,68,.8),
                         (82,54,-.4),(108,-65,1.1),(-39,91,1.7),
                         (-111,104,-.2),(33,-148,.7),(136,34,.1)):
        for j in range(6):
            u,v = polar(rng.uniform(0,10),rng.uniform(0,TAU),x,y)
            z = rng.uniform(.25,1.6)
            c.box(u,v,angle+rng.uniform(-.35,.35),rng.uniform(3,10),
                  rng.uniform(2,5),z-.45,z,c.tint(CHAR,.28),TIMBER)
            a = angle+rng.uniform(-.6,.6)
            q = polar(rng.uniform(6,12),a,u,v)
            c.tube([(u,v,z+1.0),(*q,rng.uniform(.2,3.7))],.35,CHAR,TIMBER,6)
    # Broken roof frames and cross timbers along what had been the approach.
    for x in (-147,-138,-124,-112,-98,-85):
        for y in (-16,9):
            q = (x+rng.uniform(-5,5),y+rng.uniform(-4,4))
            pile(c,*q,rng.uniform(3.2,5.1),CHAR,.68)
            c.tube([(*q,3.0),(x+rng.uniform(4,11),y+rng.uniform(3,10),.5)],
                   .42,CHAR,TIMBER,6)
    # Two bridge remnants, with no way across in the middle.
    for x in np.arange(-250, -136, 4.8):
        for v in (-4.8,4.8):
            pile(c, x, -6+v, rng.uniform(.1, 4.1), CHAR)
    for x in np.arange(-248, -217, 3.5):
        c.box(x,-6,0,3.5,9.0,DECK-.6,DECK,CHAR,TIMBER)
    for x in np.arange(-148, -130, 3.5):
        if rng.random() < .65:
            c.box(x,-6,0,3.5,7.0,DECK-.6,DECK,CHAR,TIMBER)
    landing(c, -250, -6, 8.0)
    if survivors:
        # Low temporary canvas shelters near—but not in—the river.
        people = []
        for i in range(12):
            x, y = -335 - i % 4 * 12, -48 - i // 4 * 18
            z = c.at(x, y) + .2
            p = [(x-3,y-2,z),(x+3,y-2,z),(x+3,y,z+2.4),(x-3,y,z+2.4)]
            q = [(x-3,y+2,z),(x+3,y+2,z),(x+3,y,z+2.4),(x-3,y,z+2.4)]
            for face in (p, q):
                c.quads(face, (0.38,.35,.28), PLASTER)
                c.quads(face[::-1], (0.38,.35,.28), PLASTER)
            people.append((x+4, y, 0, c.at(x+4,y)))
        crowd(c, rng, people, h=1.82)
        for x,y,a in ((-238,-24,.3),(-214,-34,.8),(-228,-49,1.3),(-191,-32,-.2)):
            c.boat(x,y,.35,a,8.5,OAK,prow=.1)


def quay(c, x, y, width, length):
    """Wide working platform, with braced foundations against the lakebed."""
    c.box(x,y,0,width,length,DECK-.8,DECK,PLANK,TIMBER)
    rows = np.linspace(y-length/2+1,y+length/2-1,max(2,int(length/8)))
    cols = np.linspace(x-width/2+1,x+width/2-1,max(2,int(width/8)))
    for v in rows:
        for j,u in enumerate(cols):
            pile(c,u,v,DECK-.8)
            if j+1 < len(cols) and (v == rows[0] or v == rows[-1]):
                brace(c,(u,v),(cols[j+1],v),DECK-.9)


def rebuilt(c):
    """A new timber town farther north after Smaug; its plan is not described."""
    # Four districts, with a wide central harbor and an open eastern approach.
    rng = c.rng
    # Distinct, irregularly expanded neighborhoods; lengths reflect needs of
    # working quays rather than four copies of the same housing block.
    districts = ((-85.5,NEW_Y-85,113,114), (34,NEW_Y-83,98,96),
                 (-98,NEW_Y+85,88,120), (32,NEW_Y+90,119,106))
    for x,y,width,length in districts:
        quay(c,x,y,width,length)
        side = 1 if y<NEW_Y else -1
        # Warehouses along waterfront, homes set back from loading areas.
        for u in (x-width*.22,x+width*.2):
            c.house(u,y+side*(length/2-14),0,17,11,DECK,6.0,5.1,
                    ROOFS[1],np.asarray(OAK)*1.6,TIMBER,TILES,
                    storeys=2,arched=False)
        for i,u in enumerate(np.arange(x-width/2+11,x+width/2-8,16.5)):
            for v in np.arange(y-length/2+12,y+length/2-12,15.5):
                if side*(v-y)>length/2-29 or rng.random()<.15:
                    continue
                dwelling(c,u+rng.uniform(-1.6,1.6),v+rng.uniform(-1.2,1.2),
                        rng.choice((0,math.pi/2)) + rng.uniform(-.12,.12),
                        rng.uniform(8.8,12.5),rng.uniform(7.4,9.6),rng.uniform(3.8,7.2))
        edge_y=y+side*length/2
        for u in (x-width*.29,x,x+width*.29):
            c.box(u,edge_y+side*6.5,0,4.0,13,1.6,2.1,PLANK,TIMBER)
            for v in (edge_y+side*3.,edge_y+side*10.):
                pile(c,u-1.7,v,2.8)
                pile(c,u+1.7,v,2.8)
            c.stairs(u,edge_y,math.pi/2*(-side),3.3,1.0,DECK,3.4,PLANK,6)
            c.boat(u+5,edge_y+side*9,.35,math.pi/2,10.5,OAK,prow=.09)
            for v in (edge_y-side*3,edge_y-side*7):
                c.box(u+3,v,0.2,1.7,1.4,DECK,DECK+rng.uniform(.7,1.5),
                      np.asarray(OAK)*1.65,TIMBER)
        # Irregular side jetties and mooring bollards.
        if x > 0:
            for v in (y-26,y+29):
                edge_x=x+width/2
                c.box(edge_x+10,v,0,20,5.6,DECK-.6,DECK,PLANK,TIMBER)
                for u in (edge_x+3,edge_x+10,edge_x+18):
                    for w in (-2.5,2.5):
                        pile(c,u,v+w,DECK+1.)
                c.boat(edge_x+10,v+7,.35,0,13.0,OAK,prow=.1)
    # Continuous west promenade and shore bridge; unequal short links.
    quay(c,-152,NEW_Y,20,284)
    quay(c,-211,NEW_Y,104,11)
    landing(c,-263,NEW_Y,11)
    quay(c,-22,NEW_Y-85,14,7)
    quay(c,-40.75,NEW_Y+85,26.5,7)
    # Great hall with an open forecourt on the western harbor promenade.
    c.house(-151,NEW_Y+22,math.pi/2,24,12,DECK,9,6.8,ROOFS[0],
            np.asarray(OAK)*1.7,TIMBER,TILES,storeys=3,arched=False)
    spots = [(-155,float(y),1.57,DECK) for y in np.arange(NEW_Y-105,NEW_Y+105,6)
             if abs(y-NEW_Y-22)>15]
    spots += [(float(x),NEW_Y,0,DECK) for x in np.arange(-261,-151,6)]
    crowd(c,rng,spots,h=1.82)
    for x,y,a in ((128,NEW_Y,.3),(155,NEW_Y-57,.8),(194,NEW_Y+39,1.3),
                  (110,NEW_Y+150,-.2),(140,NEW_Y-140,2.2)):
        c.boat(x,y,.4,a,rng.uniform(12,18),np.asarray(OAK)*1.5,(.54,.48,.36),.12)
