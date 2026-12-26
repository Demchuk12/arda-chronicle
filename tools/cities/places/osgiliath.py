"""Osgiliath in ruin, a long city on both banks of the Great River.

The Fellowship of the Ring, book II, chapter 2, and The Return of the King, book V, chapters 1
and 4; the Dome of Stars from Of the Rings of Power and appendix A. The city was built upon the
river, with towers and houses of stone on a great bridge; the Dome burned in the Kin-strife and
its stone was lost in the water; the last bridge was broken in June 3018. The books do not place
the Dome: the island under it, the streets and the quays are a reconstruction.
"""

import math

import numpy as np

import ruins
from folk import strewn
from kit import *
from lamps import person
from war import fell_beast, orc, warrior

TURN = math.radians(37)
STONE_ = (0.36, 0.34, 0.285)
PALE_ = (0.47, 0.45, 0.39)
BURNT = (0.17, 0.155, 0.135)
HALF = 98.0
DECK = 9.4


def local(u, v):
    """From the river's own axes, u across to the east and v upstream, to the map."""
    c, s = math.cos(TURN), math.sin(TURN)
    return np.array((u * c - v * s, u * s + v * c))


def move(points):
    return np.array([local(*p) for p in points], float)


# The quays are nearly straight; a dock is cut into the western one.
WEST = move([(-104, -660), (-100, -262), (-168, -254), (-168, -196), (-102, -188), (-100, 0), (-106, 210), (-118, 400), (-132, 610),
             (-250, 640), (-372, 520), (-430, 330), (-408, 150), (-470, 10), (-440, -170), (-380, -330), (-392, -520), (-300, -668), (-104, -660)])
EAST = move([(102, -520), (230, -540), (330, -400), (372, -210), (344, -60), (392, 40), (366, 230), (322, 420), (240, 580), (112, 600), (108, 400), (110, 200), (100, 0), (102, -520)])
GATES = ((-468, 10), (390, 38))
BANKS = [WEST, EAST]
WALLS = [WEST[8:18], EAST[1:9]]
STREETS = [move(p) for p in (
    [(-112, -440), (-110, -272)], [(-110, -178), (-110, 0), (-116, 210), (-132, 384)], [(-146, -450), (-182, -280), (-182, -180), (-146, -120), (-150, 200), (-168, 380)],
    [(-206, -420), (-214, -220), (-200, -20), (-206, 240), (-196, 360)], [(-246, -130), (-250, 0), (-232, 120), (-236, 220)],
    [(112, -310), (110, 0), (120, 200), (116, 440)], [(148, -300), (152, -40), (160, 180), (146, 420)], [(188, -180), (184, -20), (200, 60), (186, 260)],
    [(-286, 0), (-100, 0)], [(100, 0), (226, 0)])]
STREETS += [move(p) for p in (
    [(-110, -640), (-112, -440)], [(-132, 384), (-146, 600)], [(-190, -640), (-206, -420)], [(-196, 360), (-210, 610)], [(-300, -640), (-310, -420), (-296, -200), (-306, 0), (-300, 220), (-310, 420), (-280, 560)],
    [(-370, -480), (-352, -300), (-380, -120), (-392, 60), (-370, 240), (-376, 400)], [(-468, 10), (-286, 0)], [(116, 440), (122, 590)], [(118, -500), (112, -310)], [(160, -520), (148, -300)],
    [(200, -500), (238, -320), (240, -100), (252, 60), (246, 260), (222, 520)], [(290, -400), (300, -180), (296, 40), (308, 240), (276, 420)], [(226, 0), (300, 14), (390, 38)])]
STREETS += [move([(a, v), (b, v)]) for v, a, b in (
    (-600, -320, -110), (-530, -380, -110), (-450, -385, -110), (-370, -370, -228), (-300, -365, -230), (-120, -430, -258), (-60, -440, -272), (70, -430, -262), (130, -400, -248), (190, -400, -250), (260, -410, -252), (320, -420, -226),
    (390, -420, -130), (460, -400, -136), (530, -350, -140), (-460, 112, 280), (-390, 112, 320), (-310, 112, 350), (-240, 200, 350), (-160, 216, 350), (-80, 204, 340), (80, 226, 375), (150, 214, 365), (230, 206, 355), (300, 194, 345), (370, 174, 330), (440, 116, 300), (520, 120, 265))]
STREETS += [move([(a, v), (b, v)]) for v, a, b in (
    (-370, -228, -106), (-310, -230, -106), (-120, -258, -106), (-60, -272, -106), (70, -262, -106), (130, -248, -106), (190, -250, -108), (260, -252, -112), (320, -226, -118),
    (-240, 106, 200), (-160, 106, 216), (-80, 106, 204), (80, 106, 226), (150, 110, 214), (230, 112, 206), (300, 112, 194), (370, 110, 174))]
RIVER = np.vstack([move([(60, -1900), (40, -1200), (-14, -860), (0, -670), (0, 620), (24, 820), (-60, 1200), (-40, 1900)])])
DOME = local(0, 0)
HALL = local(-206, 62)
SQUARE = local(162, 34)
COURT = local(262, -238)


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
        # Ithilien climbs to the Mountains of Shadow in the east; the west runs level to the Pelennor.
        z = z + 0.34 * far * (0.35 + noise.broken(x, y, 420)) * smooth(100, 900, x)
        dock = inside(x, y, DOCK) & ~within
        z = carve(z, np.where(within, 300, np.where(dock, 0, river)), -8, HALF - 6, 14)
        return z

    def extra(x, y, z, slope):
        within = inside(x, y, BANKS[0]) | inside(x, y, BANKS[1])
        bare = smooth(0.35, -0.35, noise(x, y, 34) + 0.6 * noise(x, y, 11))
        yield within * bare * 0.9, (0.33, 0.31, 0.26), PAVING
        yield within * smooth(0.55, 0.9, noise(x, y, 19)) * 0.8, (0.10, 0.095, 0.085), GRASS

    far = np.concatenate([np.arange(-1700, -1000, 60), np.arange(-1000, -700, 26)])
    grid = np.concatenate([far, np.arange(-696, 697, 8.7), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.145, 0.165, 0.065), extra=extra))
    wx = np.concatenate([np.arange(-1500, -540, 60), np.arange(-540, 540, 15), np.arange(540, 1501, 60)])
    c.sea(wx, wx, -1.0, (0.040, 0.075, 0.075))

    within = lambda x, y, m: any(inside(x, y, b) and gap(x, y, b)[0] > m for b in BANKS)
    for line in STREETS:
        c.road(dense(line, 6), 6.0, (0.35, 0.33, 0.28), lift=0.25)
    placed = [(*HALL, 38), (*COURT, 38), (*SQUARE, 26), (*local(-172, -88), 17), (*local(150, 262), 17)]

    def shell(x, y, a, l, w):
        z = c.at(x, y)
        if min(gap(x, y, q)[0] for q in AVENUE) < w / 2 + 11:
            return
        far = smooth(230, 520, math.hypot(x, y))
        if rng.random() < 0.55 * far:
            # The outer wards were left first: little more than their lower courses is standing.
            with c.spare(rng.random() < 0.8):
                ruins.shell(c, x, y, a, l, w, z, rng.uniform(1.6, 4.4), rng_tone(rng), heaps=0.35, gable=0.12, green=0.15, cross=0, step=5, bay=9)
        elif rng.random() < 0.06:
            c.house(x, y, a, l, w, z, rng.uniform(6, 10), w * 0.4, (0.15, 0.17, 0.18), STONE_, ASHLAR, hip=0.8, chimney=0)
        else:
            # Houses near the bridge stood taller.
            tall = rng.uniform(5, 11) + 7 * smooth(260, 60, math.hypot(x, y))
            ruins.shell(c, x, y, a, l, w, z, tall, rng_tone(rng), heaps=0.7, step=2.4 + 1.6 * far, bay=4.6 + 1.6 * far, cross=0.35 - 0.3 * far)
        if rng.random() < 0.12 + 0.16 * far:
            c.tree(x + rng.uniform(-3, 3), y + rng.uniform(-3, 3), rng.uniform(2, 3.6), detail=0)

    c.settle(STREETS, lambda x, y, h: within(x, y, h + 6), shell, size=(15, 25), aspect=(0.6, 0.8), setback=3.2, spacing=(0.2, 2.2), skip=0.06, placed=placed)

    quays(c)
    for line in WALLS:
        broken_wall(c, line)
    dome(c)
    hall(c, HALL)
    hall(c, COURT)
    avenue(c)
    square(c)
    # Tall towers broken off at different heights stand along both banks.
    for u, v, r, h in ((-172, -88, 9, 46), (150, 262, 9, 38), (-116, -286, 7, 30), (-118, 236, 7.5, 34), (114, -120, 7, 27), (118, 336, 7, 24), (112, 120, 6.5, 33),
                       (-300, -560, 8, 34), (-356, 360, 8, 42), (300, 330, 8, 36), (-128, 560, 7, 30), (120, -470, 7, 32), (-420, -60, 7, 26)):
        x, y = local(u, v)
        z = c.at(x, y)
        ruins.round_tower(c, x, y, z, r, h, 1.8, PALE_, 22)
        for _ in range(3):
            ruins.heap(c, *polar(r + rng.uniform(1, 6), rng.uniform(0, TAU), x, y), rng.uniform(1.6, 3.6), PALE_, blocks=5)
    bridge(c)
    clear = lambda x, y: not any(inside(x, y, b) for b in BANKS) and gap(x, y, RIVER)[0] > HALF + 22
    country(c, clear)
    outposts(c)
    c.spread(700, (-700, 700, -700, 700), lambda x, y: within(x, y, 8) and noise(x, y, 40) > 0.1 and all(math.hypot(x - u, y - v) > m * 0.8 for u, v, m in placed), (2, 4), 0.0)
    c.reach = 15
    return c


ROADS = [np.array([local(*GATES[0]), local(-560, -10), local(-760, 60), local(-1500, 40)]), np.array([local(*GATES[1]), local(480, 50), local(680, -30), local(1500, 60)])]


def rng_tone(rng):
    """Most houses are of grey stone, some of white, and some still black from the fires."""
    return (STONE_, PALE_, BURNT)[rng.choice(3, p=(0.55, 0.30, 0.15))]


def outposts(c):
    """Faramir's rangers in the western ruins, four men on the broken bridge, and the Orcs who hold the eastern shore."""
    rng = np.random.default_rng(403)
    east = TURN
    green, sable = (0.10, 0.15, 0.06), (0.035, 0.037, 0.045)
    # Boromir and Faramir stand with two others at the end of the bridge.
    for u, v, coat, arm in ((58.5, -2.2, (0.30, 0.10, 0.07), "sword"), (58.0, 1.6, green, "bow"), (55.0, -5.0, sable, "sword"), (54.6, 4.4, sable, "spear")):
        warrior(c, *local(u, v), DECK, east, rng, coat, 1.92, bears=arm)
    for u in np.arange(94, 107, 1.7):
        for v in np.arange(-6, 6.1, 1.7):
            if rng.random() < 0.85:
                orc(c, *local(u + rng.normal(0, 0.2), v + rng.normal(0, 0.2)), DECK, east + math.pi, rng, ("blade", "pike", "blade", "torch")[int(rng.integers(4)) if rng.random() < 0.4 else 0], badge=(0.48, 0.07, 0.04))
    # Bowmen watch the river from behind the fallen quay.
    for v in np.concatenate([np.arange(-250, -20, 9), np.arange(24, 300, 9)]):
        q = local(-113 + rng.normal(0, 1.2), v + rng.normal(0, 2.5))
        with c.spare(rng.random() < 0.4):
            warrior(c, *q, c.at(*q) + 0.25, east + rng.normal(0, 0.3), rng, green if rng.random() < 0.7 else sable, helm=green if rng.random() < 0.6 else (0.42, 0.44, 0.47), bears="bow")
    robes = (green, sable, (0.16, 0.15, 0.11), (0.20, 0.18, 0.13))
    for line in STREETS[1:9:2]:
        for x, y, a, z in strewn(c, rng, line, 12, 1.8):
            if local(-1, 0) @ (x, y) > 60:
                warrior(c, x, y, z, a, rng, robes[int(rng.integers(4))], helm=green, bears="spear" if rng.random() < 0.5 else "bow")
    for u, v in ((-206, 74), (-206, 40), (-232, -128), (-150, -150), (-300, 6)):
        # Small fires without smoke, and men who rest about them.
        q = local(u, v)
        z = c.at(*q) + (2.5 if abs(u + 206) < 5 else 0.3)
        c.flame(*q, z, 1.1, 3, 0.4)
        for k in range(6):
            p = polar(2.3, k * TAU / 6 + rng.normal(0, 0.15), *q)
            person(c, *p, z - (0.55 if k % 3 else 0), math.atan2(q[1] - p[1], q[0] - p[0]), 1.82, c.tint(robes[k % 4], 0.15), (0.07, 0.05, 0.04))
    # The enemy crowds down to the water with boats and rafts.
    for v in np.arange(-300, 330, 42):
        if abs(v) < 24:
            continue
        for i in range(7):
            for j in range(4):
                q = local(116 + 1.7 * j + rng.normal(0, 0.25), v + 1.8 * i + rng.normal(0, 0.3))
                with c.spare((i + j) % 3 > 0):
                    orc(c, *q, c.at(*q) + 0.25, east + math.pi, rng, "pike" if rng.random() < 0.7 else "torch" if rng.random() < 0.3 else "blade", badge=(0.48, 0.07, 0.04))
    for u, v in ((60, -150), (30, -118), (66, -92), (12, -190), (48, 128), (70, 170), (20, 152), (74, 214)):
        x, y = local(u, v)
        c.boat(x, y, -0.8, east + math.pi, 11, np.asarray(OAK) * 0.9, prow=0.08)
        for t in np.arange(-3.4, 3.5, 1.1):
            for s in (-0.55, 0.55):
                orc(c, *polar(s, east + math.pi / 2, *polar(t, east, x, y)), -0.5, east + math.pi, rng, "blade", badge=(0.48, 0.07, 0.04))
    for u, v, h, a, bank in ((40, -60, 92, 2.9, 0.3), (190, 90, 120, 3.6, -0.25)):
        fell_beast(c, *local(u, v), h, a, 12, rng, bank)


def country(c, clear):
    """The roads to Minas Tirith and to Ithilien, woods on the eastern side and fallow fields on the western."""
    noise, rng = c.noise, c.rng
    for line in ROADS:
        c.road(spline(line, 12), 9, (0.35, 0.33, 0.28), lift=0.3)
    free = lambda x, y: clear(x, y) and min(gap(x, y, b)[0] for b in BANKS) > 14 and all(gap(x, y, r)[0] > 10 for r in ROADS)
    c.spread(2600, (100, 1200, -1200, 1200), lambda x, y: free(x, y) and noise(x, y, 130) + 0.4 * noise(x, y, 40) > 0.12, (3.4, 6.6), 0.22, detail=-1)
    c.spread(700, (-1200, 300, -1200, 1200), lambda x, y: free(x, y) and noise(x, y, 110) > 0.32, (3, 5.6), 0.06, detail=-1)
    # Old hedges of the fields that the garrison left untilled.
    for u in np.arange(-1160, -500, 92):
        for v in np.arange(-900, 900, 120):
            for turn, long in ((0, 80), (math.pi / 2, 106)):
                if rng.random() < 0.35:
                    continue
                for t in np.arange(0, long, 9):
                    q = local(*polar(t, turn, u + 14 * math.sin(v * 0.01), v))
                    if rng.random() < 0.8 and free(*q):
                        c.blob(*q, c.at(*q) + 0.6, rng.uniform(2, 3.2), c.tint((0.07, 0.11, 0.035), 0.25), LEAVES, 0.8, 0.25, 2, 6)


DOCK = move([(-60, -262), (-168, -254), (-168, -196), (-60, -188)])


def quays(c):
    """Stone quays with stairs to the water, fallen in here and there."""
    rng = c.rng
    for line in (WEST[:9], EAST[9:]):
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
    line = dense(line, 6)
    if turns_right(line, DOME):
        line = line[::-1]
    gates = [local(*g) for g in GATES]
    run = []
    for p in [*line, None]:
        if p is not None and min(np.linalg.norm(p - g) for g in gates) > 9 and rng.random() > 0.035:
            run.append(p)
            continue
        if len(run) > 2:
            q = np.array(run)
            length = np.hypot(*np.diff(q, axis=0).T).sum()
            # The foot follows the ground, so the wall is laid piece by piece.
            for k in range(0, len(q) - 1, 4):
                part = q[k:k + 5]
                size = np.hypot(*np.diff(part, axis=0).T).sum()
                ruins.wall(c, part, c.at(*part.mean(0)), ruins.crest(c, size, 13, 0.25, 0.35, 3), 4.2, STONE_, foot=6, hole=None, step=3)
        run = []
    for _ in range(70):
        q = line[rng.integers(len(line))] + rng.normal(0, 5, 2)
        ruins.heap(c, *q, rng.uniform(1.2, 3), STONE_)
    for p in [*corners_, *(local(u, v + s) for u, v in GATES for s in (-14, 14))]:
        z = c.at(*p)
        c.prism(c.corners(*p, TURN, 14, 14), z - 9, z + 9, STONE_, ASHLAR, taper=0.96)
        ruins.shell(c, *p, TURN, 13.4, 13.4, z + 9, rng.uniform(6, 17), STONE_, thick=1.8, heaps=0.3, green=0.4, cross=0)


def dome(c):
    """The Dome of Stars keeps its drum and a third of its shell."""
    x, y = DOME
    # The island is masonry down to the river bed, pointed against the stream like a pier.
    t = np.linspace(-1, 1, 15)
    side = 47 * np.sqrt(np.clip(1 - np.abs(t) ** 2.4, 0, 1))
    outline = np.array([local(u, 88 * v) for u, v in [*zip(-side, t[::1])][:-1] + [*zip(side, t)][:0:-1]])
    if not turns_right(np.vstack([outline, outline[:1]]), DOME):
        outline = outline[::-1]
    face = outline[::-1]
    c.prism(face, -9, 6.4, STONE_, ASHLAR, taper=0.98)
    c.prism(DOME + (face - DOME) * 0.955, 6.4, 7.4, PALE_, ASHLAR, top_kind=PAVING, top_color=np.asarray(STONE_) * 0.95)
    for v in (-1, 1):
        # Stairs go down to the water at both points of the island.
        for k in range(8):
            c.box(*local(0, v * (80 + 1.7 * k)), TURN, 9, 1.9, -8, 6.4 - 0.9 * k, STONE_, ASHLAR)
        for u in (-13, 13):
            ruins.column(c, *local(u, v * 66), 7.4, c.rng.uniform(4, 9), 1.3, PALE_)
    for _ in range(18):
        # Weeds and saplings have taken the empty court, and the outer colonnade lies about in drums.
        q = local(c.rng.uniform(-30, 30), c.rng.choice([-1, 1]) * c.rng.uniform(44, 70))
        ruins.heap(c, *q, c.rng.uniform(0.8, 2), PALE_, 7.4, 3)
    for u, v in ((-20, 58), (17, 52), (-8, -60), (22, -56)):
        c.tree(*local(u, v), c.rng.uniform(2, 3.4), 7.4, detail=0)
    c.lathe(x, y, [(40, 7), (40, 8.1), (38.6, 8.1), (38.6, 8.8), (37, 8.8), (37, DECK), (0, DECK)], STONE_, ASHLAR, 48, flat=True)
    z = DECK
    c.lathe(x, y, [(29.2, z + 0.05), (18, z + 0.05)], (0.12, 0.14, 0.20), PAVING, 32)
    c.lathe(x, y, [(18, z + 0.06), (16.5, z + 0.06)], (0.5, 0.48, 0.42), PAVING, 32)
    c.lathe(x, y, [(16.5, z + 0.05), (0, z + 0.05)], (0.12, 0.14, 0.20), PAVING, 32)
    pale, middle, spread = (0.50, 0.48, 0.42), 2.4, 1.3
    # The drum stands to its full height under what is left of the shell and falls away on the other side.
    a = np.linspace(0, TAU, 49)
    ring = np.stack([x + 30 * np.cos(a), y + 30 * np.sin(a)], 1)
    length = np.hypot(*np.diff(ring, axis=0).T).sum()
    torn = ruins.crest(c, length, 1.0, 0.0, 0.25, 3)
    def top(s):
        off = np.array([away(v, middle) for v in np.atleast_1d(np.asarray(s) / length * TAU)])
        return np.where(off < spread, 14.4, 3 + 11 * smooth(2.6, spread, off) * (0.75 + 0.25 * torn(s)) + 1.2 * torn(s))
    ruins.wall(c, ring, z, top, 2.2, pale, foot=2, bay=length / 24, storey=30, hole=(3.0, 7.6), sill=3, step=2.0)
    for k in range(24):
        q = (k + 0.0) * TAU / 24
        whole = away(q, middle) < spread
        h = 12.6 if whole else c.rng.choice([1.5, 4, 7, 10, 12.6], p=[0.25, 0.25, 0.2, 0.2, 0.1])
        ruins.column(c, *polar(34, q, x, y), z, h, 1.05, pale, whole or h > 12)
    a = np.linspace(middle - spread, middle + spread, 26)
    band = [(35.4, z + 14), (35.4, z + 15.4), (31.2, z + 15.8)]
    c.surface(np.stack([np.stack([x + r * np.cos(a), y + r * np.sin(a), np.full(26, h)], 1) for r, h in band]), pale, ASHLAR, flat=True)
    c.surface(np.stack([np.stack([x + r * np.cos(a), y + r * np.sin(a), np.full(26, h)], 1) for r, h in ((30, z + 14), (35.4, z + 14))]), np.asarray(pale) * 0.7, ASHLAR, flat=True)
    # The torn edge of the shell steps down from rib to rib.
    n = 27
    across = np.linspace(-1, 1, n)
    height = 1.30 - 0.62 * np.abs(across) ** 2.2 - 0.10 * np.abs(np.sin(np.arange(n) * 2.1)) * (np.abs(across) > 0.15)
    a = middle + across * spread
    rows = np.linspace(0, 1, 10)
    sheet = lambda r: np.stack([x + r * np.cos(rows[:, None] * height) * np.cos(a), y + r * np.cos(rows[:, None] * height) * np.sin(a), z + 14.4 + r * 0.94 * np.sin(rows[:, None] * height)], 2)
    outer, inner = sheet(31), sheet(29.4)
    c.surface(outer, (0.36, 0.42, 0.44), TILES)
    c.surface(inner[:, ::-1], (0.045, 0.075, 0.19), PLASTER)
    c.surface(np.stack([outer[-1], inner[-1]]), pale, ASHLAR, flat=True)
    for k, turn in ((0, 1), (-1, -1)):
        c.surface(np.stack([inner[:, k], outer[:, k]])[:, ::turn], pale, ASHLAR, flat=True)
    for k in range(1, n - 1, 5):
        c.tube(outer[:, k] + (outer[:, k] - (x, y, z + 14.4)) * 0.006, 0.45, (0.5, 0.5, 0.46), METAL, 5)
        c.tube(inner[:, k], 0.3, (0.5, 0.46, 0.3), METAL, 4)
    for _ in range(90):
        # Stars of silver still shine inside the shell.
        k = c.rng.uniform(0.06, 0.94)
        tilt, turn = c.rng.uniform(0.04, 0.95) * np.interp(k * 2 - 1, across, height), middle + (2 * k - 1) * spread
        p = (x + 29.2 * math.cos(tilt) * math.cos(turn), y + 29.2 * math.cos(tilt) * math.sin(turn), z + 14.4 + 29.2 * 0.94 * math.sin(tilt))
        c.blob(*p, c.rng.choice([0.2, 0.26, 0.45]), (0.80, 0.81, 0.84), METAL, rough=0, rings=2, sides=5, base=-1)
    for _ in range(16):
        q = polar(c.rng.uniform(6, 26), c.rng.uniform(-2.2, 0.9), x, y)
        ruins.heap(c, *q, c.rng.uniform(1.2, 3.2), pale, z, 5)
    for _ in range(5):
        # Pieces of the shell lie face down where they fell.
        q = polar(c.rng.uniform(8, 24), c.rng.uniform(-2, 0.7), x, y)
        s = c.rng.uniform(3, 6)
        c.blob(*q, z - s * 0.45, s, (0.30, 0.36, 0.38), TILES, 0.8, 0.05, 3, 7, base=0)


AVENUE = [move([GATES[0], (-286, 0), (-112, 0)]), move([(112, 0), (226, 0), (300, 14), GATES[1]])]


def avenue(c):
    """Broken pillars line the great street from gate to gate."""
    rng = c.rng
    for line in AVENUE:
        points = dense(line, 11)
        side = np.gradient(points, axis=0)
        side = np.stack([-side[:, 1], side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
        for p, n in zip(points[1:-1], side[1:-1]):
            for s in (-1, 1):
                x, y = p + n * s * 7.5
                if min(math.dist((x, y), HALL) - 24, math.dist((x, y), SQUARE) - 28) < 0:
                    continue
                z = c.at(x, y)
                c.box(x, y, TURN, 3, 3, z - 2, z + 0.9, STONE_, ASHLAR)
                whole = rng.random() < 0.3
                ruins.column(c, x, y, z + 0.9, 9 if whole else rng.uniform(0.8, 7), 0.85, PALE_, whole)
                if rng.random() < 0.2:
                    ruins.heap(c, *(p + n * s * 10), rng.uniform(1, 2), PALE_, z, 3)


def hall(c, place):
    """The hall of the kings, long bare of its roof, on a terrace above the streets. A second one, across the river, is ours."""
    x, y = place
    z = c.at(x, y)
    side = TURN + math.pi / 2
    c.prism(c.corners(x, y, side, 72, 42), z - 6, z + 1.4, STONE_, ASHLAR)
    c.prism(c.corners(x, y, side, 68, 38), z + 1.4, z + 2.4, PALE_, ASHLAR, top_kind=PAVING, top_color=STONE_)
    z += 2.4
    p = c.corners(x, y, side, 58, 24)
    for k in range(4):
        q, r = p[k], p[(k + 1) % 4]
        run = math.dist(q, r)
        long = run > 30
        rise = 0 if long else 11
        torn = ruins.crest(c, run, 1.0, 0.3, 0.3, 4)
        high = c.rng.uniform(0.6, 1)
        top = lambda s, run=run, rise=rise, torn=torn: (19 + rise * (1 - np.abs(2 * np.asarray(s) / run - 1))) * (torn(s) if long else 0.35 + 0.65 * np.maximum(torn(s), 0.9 * (k == 1)))
        ruins.wall(c, [q, r], z, top, 2.0, PALE_, bay=run / (9 if long else 3), storey=30, hole=(2.6, 9.5), sill=4)
        d = math.atan2(*(r - q)[::-1])
        for t in np.linspace(0, 1, 10 if long else 4):
            # Buttresses hold what still stands.
            h = max(3, float(top(np.array([t * run * 0.98 + 0.3]))[0]) - 2)
            c.box(*polar(1.8, d - math.pi / 2, *(q + (r - q) * t)), d, 1.7, 2.6, z - 4, z + h, PALE_, ASHLAR)
    for k in range(16):
        q = polar((k // 2 - 3.5) * 7, side, *polar((k % 2 * 2 - 1) * 6.4, TURN, x, y))
        whole = c.rng.random() < 0.3
        ruins.column(c, *q, z, 13 if whole else c.rng.uniform(1, 10), 1.0, PALE_, whole)
    for t in (-1, 1):
        for w in (-1, 1):
            q = polar(t * 31, side, *polar(w * 14, TURN, x, y))
            ruins.round_tower(c, *q, z, 3.8, c.rng.uniform(24, 40), 1.2, PALE_, 14, hole=(1, 3), storey=7)
    for _ in range(14):
        q = polar(c.rng.uniform(-26, 26), side, *polar(c.rng.uniform(-9, 9), TURN, x, y))
        ruins.heap(c, *q, c.rng.uniform(1.2, 3), PALE_, z)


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
                ruins.shell(c, *q, TURN, 12, 11, DECK + 0.4, tall * rng.uniform(4.6, 7), STONE_, heaps=0.3, cross=0)
    # Bare piers of the lost span, and of an older bridge upstream.
    for u, v, h in ((76, 0, 3.6), (-66, 262, 4.4), (-24, 264, 1.4), (22, 262, 2.6), (66, 264, 5.4)):
        c.prism(c.corners(*local(u, v), TURN, 9, 24), -9, h, STONE_, ASHLAR, taper=0.85)
        ruins.heap(c, *local(u, v), 2.6, STONE_, h, 6)
    for _ in range(46):
        p = local(rng.uniform(58, 96), 0) + rng.normal(0, 10, 2)
        s = rng.uniform(1.2, 4)
        c.box(*p, rng.uniform(0, 3), s * 1.5, s, -5, rng.uniform(-0.8, 1.4), c.tint(STONE_, 0.15), ASHLAR)
    for _ in range(16):
        # Boats of the last garrison.
        c.boat(*local(rng.choice([-86, 88]), rng.uniform(-300, 200)), -0.8, TURN + 1.5, 8, np.asarray(OAK) * 1.4, prow=0.1)
    for v in (-216, -230):
        c.boat(*local(-140, v), -0.8, TURN, 9, np.asarray(OAK) * 1.4, prow=0.1)
