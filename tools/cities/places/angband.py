"""Angband under the three peaks of Thangorodrim.

The Silmarillion, chapters 9, 13, 14, 18, 19 and 20. A mighty gate south of the Iron Mountains; above
and behind it the towers of Thangorodrim, piled from the ash and slag of the furnaces, black, desolate
and exceedingly lofty, with dark smoke at their tops; pits and broken rocks before the doors; stairs
within the gate; a chair of stone on a high place where Hurin sat; the nethermost hall, upheld by
horror, lit by fire and filled with weapons of death and torment; the Iron Crown with the Silmarils;
Grond, the hammer of the underworld. Walls, bastions and the plan of the hall are ours. Distances are
drawn together so that one view holds the gate and the peaks. The hall stands apart, without its roof.
"""

import math

import numpy as np

from kit import *
from places.barad_dur import FIRE, IRON, bastion, spike

SOUTH = -math.pi / 2
ROCK_ = (0.075, 0.070, 0.070)
ASH = (0.105, 0.092, 0.084)
STEEL = (0.17, 0.165, 0.17)
PEAKS = ((60, 1700, 2750, 1680), (-1420, 1560, 2050, 1330), (1380, 1640, 2300, 1420))
SEAT = (-900.0, 620.0)
# The rock rears a thousand feet over the gate.
BROW = 320.0
# Black chasms open on both sides of the road through the dale.
CHASMS = [spline(p, 9) for p in ([(-62, -96), (-84, -190), (-66, -300), (-92, -420), (-74, -540)], [(70, -110), (58, -230), (88, -350), (72, -470), (104, -610)], [(-150, -330), (-128, -420), (-168, -540), (-140, -660)])]
HALL = (0.0, 4300.0)
PITS = ((-300, -250, 44), (250, -290, 52), (-250, -560, 40), (330, -130, 34), (-420, -1010, 62), (240, -800, 50), (560, -1080, 54), (-640, -1240, 50))
CRACKS = [spline(p, 9) for p in ([(-1150, -1150), (-900, -1100), (-640, -1240), (-420, -1010)], [(330, -130), (296, -210), (250, -290)], [(240, -800), (380, -960), (560, -1080), (900, -1180)])]


def build():
    c = City(455)
    c.proud = 0.3
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        wild = noise.broken(x, y, 210, 5)
        z = 0.0
        for px, py, top, reach in PEAKS:
            a = np.arctan2(y - py, x - px)
            r = np.hypot(x - px, y - py)
            t = np.clip(1 - (r + 60 * noise(x, y, 260)) / reach, 0, 1)
            # Slag slides down in long ribs from a broken crater.
            rib = np.abs(np.sin(5 * a + 1.6 * noise(x, y, 420) + px)) - 0.5
            body = top * (0.42 * t + 0.58 * t**2.5) + (230 * rib + 420 * (noise.broken(x, y, 330, 6) - 0.42)) * np.sin(np.pi * np.clip(t, 0, 1)) ** 0.8
            z = np.maximum(z, body - 130 * smooth(70, 22, r))
        # The mass that holds the vaults, cut to a cliff where the gate stands.
        foot = smooth(1500, 760, np.abs(x)) * (BROW + 90 * noise(x, y, 190) + 110 * (wild - 0.4)) * (1 - np.exp(-np.maximum(0, y - 8 - 26 * noise(x, y, 70) * smooth(110, 190, np.abs(x))) / 26))
        z = np.maximum(z, foot)
        range_ = np.maximum(0, y - 2400 - 200 * noise(x, y, 500)) * 0.9
        range_ = np.minimum(range_, 1100) * (0.45 + 0.9 * noise.broken(x, y, 520, 5))
        z = np.maximum(z, range_)
        z = z * smooth(-40, 34, y + 140 * smooth(300, 900, np.abs(x)))
        # On either hand the cliffs stand like embattled walls about a drear dale.
        side = np.abs(x) - 395 - 0.42 * np.maximum(0, -y - 60) - 46 * noise(x, y, 130) - 16 * noise(x, y, 40)
        teeth = 0.72 + 0.4 * wild + 0.16 * smooth(-0.1, 0.25, np.sin(y / 27 + 3 * noise(x, y, 90)))
        walls = 215 * smooth(0, 46, side) * teeth * smooth(-1050, -640, y + 90 * noise(x, y, 160)) * smooth(760, 330, side + 60 * noise(x, y, 120))
        z = np.maximum(z, walls * smooth(260, 60, y))
        plain = 5 * noise.soft(x, y, 170) + 16 * np.maximum(0, wild - 0.6)
        z = z + plain * smooth(60, 190, np.hypot(x, y + 40))
        for px, py, r in PITS:
            d = np.hypot(x - px, y - py) + 7 * noise(x, y, 40)
            z = z + 9 * smooth(r * 1.9, r * 1.1, d) - 44 * smooth(r * 1.08, r * 0.72, d)
        for line in CRACKS:
            d, _ = gap(x, y, line)
            z = z - 13 * smooth(30, 15, d)
        for line in CHASMS:
            d, t = gap(x, y, line)
            wide = 20 * np.sin(np.pi * np.clip(t, 0.04, 0.96)) ** 0.5 + 4 * noise(x, y, 24)
            z = z - 62 * smooth(wide, wide * 0.45, d)
        return z

    def extra(x, y, z, slope):
        yield 0.75 * smooth(-0.2, 0.6, noise(x, y, 90)) * smooth(0.6, 0.25, slope), (0.15, 0.135, 0.12), GRASS
        for line in CHASMS:
            yield smooth(-9, -30, z) * smooth(40, 25, gap(x, y, line)[0]), (0.012, 0.011, 0.012), ROCK
        yield 0.85 * smooth(30, 190, z), (0.030, 0.028, 0.030), ROCK
        yield 0.8 * smooth(0.66, 0.85, noise.broken(x, y, 120, 3)) * smooth(60, 160, z), (0.036, 0.031, 0.031), ROCK
        for px, py, top, _ in PEAKS:
            # The craters glow, and fire runs a little way down the gullies.
            r = np.hypot(x - px, y - py)
            yield smooth(80, 44, r), FIRE, GLOW

    near = np.arange(-420, 421, 11.0)
    wide = np.concatenate([np.arange(-4600, -2700, 150), np.arange(-2700, -1000, 42), np.arange(-990, -430, 20)])
    xs = np.concatenate([wide, near, -wide[::-1]])
    ys = np.concatenate([np.arange(-3600, -1400, 110), np.arange(-1390, -700, 26), np.arange(-690, -270, 14), np.arange(-260, 150, 9.0), np.arange(160, 700, 20), np.arange(720, 3000, 38), np.arange(3020, 4900, 130)])
    c.ground(xs, ys, height, c.land(ASH, ROCK_, extra=extra, steep=(0.5, 0.95)))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    for line in CRACKS:
        c.river(np.column_stack([line, np.convolve(np.pad(height(line[:, 0], line[:, 1]), 4, mode="edge"), np.ones(9) / 9, "valid") + 3]), 21, color=FIRE, kind=GLOW)
    for px, py, r in PITS:
        z = float(height(px, py)) + 21
        c.lathe(px, py, [(r, z), (0, z)], FIRE, GLOW, 18)
        for _ in range(12):
            u, v = polar(r * 0.8 * math.sqrt(rng.random()), rng.uniform(0, TAU), px, py)
            c.blob(u, v, z - 0.4, rng.uniform(4, 11), (0.035, 0.024, 0.02), ROCK, 0.16, 0.3, 2, 6, base=0)
        # Shafts for the smoke of the forges stand round the pit.
        for k in range(4):
            u, v = polar(r * 1.5, k * TAU / 4 + r, px, py)
            chimney(c, u, v, c.at(u, v), rng.uniform(4, 6.5), rng.uniform(34, 62))
    for px, py, top, _ in PEAKS:
        smoke(c, px, py, c.at(px, py) + 90, 110 + top * 0.045, 2.0)
    for _ in range(620):
        x, y = rng.uniform(-1300, 1300), rng.uniform(-1900, 40)
        if abs(x) < 46 and y > -900 or min(math.hypot(x - u, y - v) - r for u, v, r in PITS) < 6 or min(gap(x, y, q)[0] for q in CHASMS) < 30 or c.at(x, y) > 40:
            continue
        r = rng.uniform(1.5, 9) * (1.6 if rng.random() < 0.1 else 1)
        if rng.random() < 0.3:
            # Shards of slag stand like broken teeth.
            z = c.at(x, y)
            a, lean = rng.uniform(0, TAU), rng.uniform(0.1, 0.6)
            tip = np.array([*polar(r * 3 * lean, a, x, y), z + r * 2.8])
            c.tube([(x, y, z - 2), (np.array([x, y, z]) + tip) / 2, tip], r * 0.7, ROCK_, BASALT, 5, 0.05, flat=True)
        else:
            c.boulder(x, y, r, color=ROCK_)
    c.road(spline([(0, -62), (10, -200), (-26, -400), (20, -640), (-10, -960), (40, -1900), (-60, -3500)], 12), 30, (0.085, 0.076, 0.070), lift=0.9)
    gate(c)
    ledges(c)
    with c.grown(*SEAT, c.at(*SEAT), 1.5):
        chair(c)
    hall(c)
    c.reach = 60
    return c


def smoke(c, x, y, z, r, reach=1.0):
    """A leaning pillar of reek, thicker as it climbs."""
    t = np.linspace(0, 1, 22)[:, None]
    path = np.array([x, y, z]) + reach * np.concatenate([560 * t**1.5, 120 * t**1.3, 700 * t**0.9], 1)
    c.smoke(path, r * (0.5 + 2.0 * t[:, 0]), dense=0.75, each=6)


def chimney(c, x, y, z, r, h):
    c.lathe(x, y, [(r * 1.5, z - 6), (r, z + h * 0.4), (r * 0.8, z + h), (r * 1.05, z + h + 2), (r * 0.7, z + h + 2)], IRON, BASALT, 7, flat=True)
    c.lathe(x, y, [(r * 0.72, z + h + 1.6), (0, z + h + 1.6)], FIRE, GLOW, 7)


def maw(c, x, y, z, w, h, depth, grow, color, tall=1.0):
    """A pointed frame of black stone with leaning jambs, open below."""
    inner = [(w * 0.5, 0), (w * 0.52, h * 0.45), (w * 0.38, h * 0.78), (0, h)]
    outer = [(w * 0.5 + grow * 1.25, 0), (w * 0.52 + grow, h * 0.45), (w * 0.38 + grow * 1.05, h * 0.84), (0, h + grow * 1.7 * tall)]
    for side in (-1, 1):
        put = lambda line, v: np.array([(x + side * u, y + v, z + q) for u, q in line])
        sheets = (np.stack([put(inner, -depth / 2), put(outer, -depth / 2)], 1), np.stack([put(outer, -depth / 2), put(outer, depth / 2)], 1), np.stack([put(inner, depth / 2), put(inner, -depth / 2)], 1))
        for g in sheets:
            c.surface(g if side > 0 else g[:, ::-1], color, BASALT, flat=True)


def horn(c, points, r, color=IRON):
    c.tube(spline(points, 9), r, color, BASALT, 6, 0.2, flat=True)


def opening(c, x, y, z, w, h, color, kind, way=-1):
    """A pointed sheet across a doorway too great for a single window; `way` is the side it faces."""
    line = [(-w * 0.5, 0), (w * 0.5, 0), (w * 0.52, h * 0.45), (w * 0.38, h * 0.78), (0, h), (-w * 0.38, h * 0.78), (-w * 0.52, h * 0.45)]
    c.face([(x - way * u, y, z + q) if way < 0 else (x, y + u, z + q) for u, q in line][:: 1 if way < 0 else -1], color, kind)


def gate(c):
    """The gate at the foot of the precipice between bastions, walls and tusks of iron."""
    w, h, z = 52, 96, 14.0
    c.box(0, 34, 0, 236, 70, -30, 150, ROCK_, BASALT)
    # Broad steps climb out of the plain.
    c.stairs(0, -64, math.pi / 2, 92, -2, z, 42, (0.10, 0.092, 0.09), 14)
    c.box(0, -9, 0, 120, 28, -12, z, ROCK_, BASALT, top_color=(0.11, 0.10, 0.098), top_kind=PAVING)
    for k in range(4):
        maw(c, 0, -18 + 5.4 * k, z, w + 30 - 9 * k, h + 27 - 8 * k, 6, 15 - 2 * k, (IRON, ROCK_)[k % 2], 1.5)
    opening(c, 0, -1.4, z, w + 6, h + 4, (0.010, 0.008, 0.008), BASALT)
    # Fire of the deeps shows between the leaves of the doors.
    opening(c, 0, -1.9, z, 22, h * 0.66, FIRE, GLOW)
    for side in (-1, 1):
        a = SOUTH + side * 0.36
        m = (side * 17.5, -5)
        c.box(*m, a + math.pi / 2, 24, 2.6, z, z + h * 0.70, (0.085, 0.082, 0.085), METAL)
        for q in np.linspace(0.06, 0.62, 5):
            c.box(*polar(1.7, a, *m), a + math.pi / 2, 24.4, 0.9, z + h * q, z + h * q + 3, STEEL, METAL)
            for u in (-8.5, -3, 3, 8.5):
                p = np.array(polar(2.0, a, *polar(u, a + math.pi / 2, *m)))
                c.tube([(*p, z + h * q + 1.5), (*(p + polar(3.4, a)), z + h * q + 1.5)], 0.9, STEEL, METAL, 4, 0.02, flat=True)
        for k, (x, r, tall) in enumerate(((66, 21, 196), (112, 16, 150))):
            bastion(c, side * x, -12 + 14 * k, SOUTH, -12, r, tall, 6, 0.6)
        # Tusks curve in over the stair.
        for k in range(3):
            u = side * (50 + 5 * k)
            horn(c, [(u, -30 - 15 * k, 2), (side * (66 - 3 * k), -44 - 16 * k, 36 - 7 * k), (side * (56 - 5 * k), -52 - 17 * k, 76 - 14 * k), (side * (34 - 2 * k), -56 - 17 * k, 98 - 18 * k)], 5.4 - 0.9 * k)
        # A black wall runs out along the cliff on either hand.
        path = spline([(side * 128, 4), (side * 200, -34), (side * 290, -30), (side * 372, 24)], 11)
        line = path if side > 0 else path[::-1]
        ground = c.height(line[:, 0], line[:, 1])
        c.wall(line, ground - 14, np.full(len(line), 62.0), 13, ROCK_, BASALT, batter=0.12, merlons=9, tall=7)
        for x, y, tall in ((206, -36, 124), (292, -32, 108), (372, 22, 132)):
            bastion(c, side * x, y, SOUTH, c.at(side * x, y) - 14, 14, tall, 5, 0.55)
        for t in np.linspace(0.05, 0.95, 22):
            k = int(t * (len(path) - 1))
            d = path[min(k + 1, len(path) - 1)] - path[max(k - 1, 0)]
            a = math.atan2(d[1], d[0]) - side * math.pi / 2 * (1 if side > 0 else 1)
            a = a if math.sin(a) < 0 else a + math.pi
            p = np.array([*polar(7, a, *path[k]), 50.0])
            c.tube([p, p + (*polar(15, a), 7)], 1.7, IRON, METAL, 4, 0.05, flat=True)
            if k % 2:
                lit = c.rng.random() < 0.5
                c.window(*polar(8.6, a, *path[k]), 22, a, 2.2, 8, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0, out=1.4, glow=lit)
        chained(c, side * 30, -78)
    # A crown of blades along the brow, tallest over the door.
    for x in np.linspace(-96, 96, 17):
        t = 1 - abs(x) / 110
        spike(c, x, 4, 146, 6.5, 34 + 74 * t**1.6, sides=4)
    for level, count in ((118, 9), (134, 7)):
        for x in np.linspace(-46, 46, count):
            if abs(x) > 16:
                c.window(x * 1.0, -1, level, SOUTH, 3, 9, color=FIRE, frame=0, out=0.5, glow=True)
    # Stairs and lit slits crawl up the precipice behind.
    for _ in range(300):
        x, z = c.rng.uniform(-560, 560), c.rng.uniform(70, 420)
        ys = np.arange(-30, 760, 5.0)
        above = np.nonzero(c.height(np.full(len(ys), x), ys) > z)[0]
        if len(above) and abs(x) > 60 or len(above) and z > 200:
            y = ys[above[0]]
            c.box(x, y + 5, 0, 9, 16, z - 8, z + 11, IRON, BASALT)
            c.window(x, y - 3, z, SOUTH, 2.4, 6.5, color=FIRE, frame=0, out=0.4, glow=True)
            spike(c, x - 4, y, z + 10, 1.6, 10)
            spike(c, x + 4, y, z + 10, 1.6, 10)


def ledges(c):
    """Forts and watch-towers along the brows of the dale."""
    for side in (-1, 1):
        for y in np.arange(-60, -860, -88):
            xs = np.arange(300, 1100, 6.0)
            ground = c.height(side * xs, np.full(len(xs), float(y)))
            above = np.nonzero(ground > 120)[0]
            if not len(above):
                continue
            x = side * (xs[above[0]] + 16)
            z = c.at(x, y)
            tall = c.rng.uniform(56, 100)
            bastion(c, x, y, 0 if side < 0 else math.pi, z - 50, c.rng.uniform(11, 16), tall + 34, 5, 0.5)


def chained(c, x, y):
    """An iron post with a fire basket."""
    z = c.at(x, y)
    c.lathe(x, y, [(3.4, z - 2), (2.2, z + 2), (1.3, z + 5), (1.0, z + 20), (3.8, z + 24), (4.0, z + 27), (3.2, z + 27)], IRON, METAL, 7, flat=True)
    c.flame(x, y, z + 25.5, 14, 6, 0.3)


def chair(c):
    """The chair of stone upon a high place, whence Hurin looked over the west and south."""
    x, y = SEAT
    z = c.at(x, y) + 9
    a = SOUTH - 0.45
    c.prism([polar(r, t, x, y) for t, r in zip(np.arange(9) * TAU / 9, (20, 17, 21, 16, 19, 22, 17, 20, 16))], z - 60, z, ROCK_, BASALT, top_color=(0.10, 0.092, 0.088), top_kind=ROCK)
    stone = (0.20, 0.19, 0.185)
    put = lambda u, v: polar(v, a, *polar(u, a + math.pi / 2, x, y))
    side = a + math.pi / 2
    c.box(*put(0, 0), side, 7.4, 6.2, z - 1, z + 0.7, stone, PLASTER)
    c.box(*put(0, -0.2), side, 3.6, 3.4, z + 0.7, z + 2.5, stone, PLASTER)
    c.box(*put(0, -2.1), side, 4.4, 1.0, z + 0.7, z + 8.6, stone, ROCK, taper=0.86)
    for d, high in ((-1.9, 10.4), (-1.0, 11.6), (0, 12.6), (1.0, 11.6), (1.9, 10.4)):
        # The back ends in rough blades of the same stone.
        c.tube([(*put(d, -2.1), z + 6.5), (*put(d * 1.08, -2.2), z + high)], 0.62, stone, ROCK, 5, 0.06, flat=True)
    c.box(*put(0, 2.6), side, 9.4, 2.4, z - 1, z + 0.35, stone, ROCK)
    c.box(*put(0, 4.2), side, 11, 2.2, z - 1, z + 0.1, stone, ROCK)
    for d in (-1, 1):
        c.box(*put(d * 2.0, -0.3), side, 0.8, 3.6, z + 0.7, z + 3.9, stone, PLASTER)
        # Loose chains hang from the arms.
        p = np.array([*put(d * 2.0, 1.6), z + 3.2])
        for k in range(7):
            q = p + (*polar(0.24 * k, a), -0.42 * k)
            c.box(q[0], q[1], a if k % 2 else side, 0.42, 0.14, q[2] - 0.2, q[2] + 0.2, STEEL, METAL)
    for k in range(26):
        q = polar(c.rng.uniform(9, 17), c.rng.uniform(0, TAU), x, y)
        c.boulder(*q, c.rng.uniform(0.5, 2), z, ROCK_)


# The nethermost hall

def hall(c):
    X, Y = HALL
    rng = np.random.default_rng(7)
    l, w, h = 190, 96, 66
    dark, floor = (0.115, 0.105, 0.105), (0.15, 0.135, 0.13)
    z0 = -14.0
    p = [(X - l / 2, Y - w / 2), (X + l / 2, Y - w / 2), (X + l / 2, Y + w / 2), (X - l / 2, Y + w / 2)]
    for a, b in zip(p, p[1:] + p[:1]):
        n = max(1, round(math.dist(a, b) / 12))
        q = np.array(a) + (np.array(b) - a) * np.linspace(0, 1, n + 1)[:, None]
        for u, v in zip(q, q[1:]):
            c.quads([(*v, z0), (*u, z0), (*u, h), (*v, h)], dark, BASALT)
    # Two rivers of fire run between the middle way and the aisles.
    for y0, y1 in ((-48, -27), (-15, 15), (27, 48)):
        for k in range(12):
            u0, u1 = X - l / 2 + k * l / 12, X - l / 2 + (k + 1) * l / 12
            c.quads([(u0, Y + y0, 0), (u1, Y + y0, 0), (u1, Y + y1, 0), (u0, Y + y1, 0)], floor, PAVING)
    for s in (-1, 1):
        c.quads([(X - l / 2, Y + s * 21 - 6, -7), (X + l / 2, Y + s * 21 - 6, -7), (X + l / 2, Y + s * 21 + 6, -7), (X - l / 2, Y + s * 21 + 6, -7)], FIRE, GLOW)
        for edge, turn in ((s * 15, s), (s * 27, -s)):
            q = [(X - l / 2, Y + edge, -8), (X + l / 2, Y + edge, -8), (X + l / 2, Y + edge, 0), (X - l / 2, Y + edge, 0)]
            c.quads(q if turn < 0 else [q[1], q[0], q[3], q[2]], (0.24, 0.09, 0.045), ROCK)
            c.box(X, Y + edge - turn * 0.5, 0, l, 1.0, -0.4, 1.3, IRON, BASALT)
            for u in np.arange(-88, 89, 8):
                spike(c, X + u, Y + edge - turn * 0.5, 1.2, 0.5, 2.6, sides=4)
        for u in np.arange(-78, 79, 26):
            # Bridges of iron cross to the aisles.
            if int(u) % 52:
                c.box(X + u + 13, Y + s * 21, math.pi / 2, 13, 5, -0.9, 0.12, STEEL, METAL)
        for _ in range(26):
            u, v = rng.uniform(-90, 90), s * 21 + rng.uniform(-5, 5)
            c.blob(X + u, Y + v, -7.2, rng.uniform(1, 2.6), (0.035, 0.024, 0.02), ROCK, 0.2, 0.3, 2, 6, base=0)
    for u in np.linspace(-65, 78, 6):
        for s in (-1, 1):
            pillar(c, X + u, Y + s * 33, h)
            for t in (0, 1):
                # Ribs like those of a beast close over the hall.
                end = (X + u, Y + s * (3 if t == 0 else 48), 63 if t == 0 else 52)
                horn(c, [(X + u, Y + s * 33, 47), (X + u, Y + s * (26 if t == 0 else 41), 56 if t == 0 else 53), end], 2.2, (0.10, 0.092, 0.092))
        for s in (-1, 1):
            basket(c, X + u + 13, Y + s * 11.5)
    for s in (-1, 1):
        face = -s * math.pi / 2
        for k, u in enumerate(np.linspace(-78, 78, 7)):
            wall = Y + s * 47.8
            c.window(X + u, wall, 0, face, 9, 20, color=(0.02, 0.018, 0.018), frame=0, out=0.25, pointed=True)
            if k % 2:
                c.window(X + u, wall, 1, face, 6.4, 15, color=FIRE, frame=0, out=0.5, pointed=True, glow=True)
            for b in np.linspace(-3.6, 3.6, 7):
                c.box(X + u + b, wall - s * 0.7, 0, 0.45, 0.45, 0, 18.5 - abs(b) * 1.9, STEEL, METAL)
            rack(c, X + u + 13, wall - s * 1.6, face, rng)
        for u in (-52, 0, 52):
            cage(c, X + u, Y + s * 40, rng.uniform(15, 24), h)
    opening(c, X + l / 2 - 0.4, Y, 0, 22, 40, (0.012, 0.01, 0.01), BASALT, 1)
    throne(c, X - l / 2, Y)


def pillar(c, x, y, h):
    """A pillar twisted like a rope of slag, bound with iron."""
    a = np.linspace(0, TAU, 15)
    rows = []
    for t in np.linspace(0, 1, 13):
        r = 3.3 + 2.6 * (1 - t) ** 6 + 2.4 * t**9
        q = r * (1 + 0.13 * np.cos(5 * a + 4.2 * t))
        rows.append(np.column_stack([x + q * np.cos(a), y + q * np.sin(a), np.full(15, 48 * t)]))
    c.surface(np.stack(rows), (0.105, 0.097, 0.097), BASALT, True)
    for z in (11, 30):
        c.lathe(x, y, [(3.9, z), (4.3, z + 0.8), (3.9, z + 1.6)], STEEL, METAL, 14)
        for k in range(7):
            b = k * TAU / 7
            c.tube([(*polar(4.0, b, x, y), z + 0.8), (*polar(6.6, b, x, y), z + 2.0)], 0.42, STEEL, METAL, 4, 0.02, flat=True)


def basket(c, x, y):
    c.lathe(x, y, [(1.6, 0), (0.6, 0.6), (0.4, 5), (1.7, 6.6), (1.8, 7.6), (1.5, 7.6)], IRON, METAL, 7, flat=True)
    c.flame(x, y, 6.8, 5.2, 5, 0.3)


def rack(c, x, y, face, rng):
    """Weapons of death and torment against the wall."""
    out = np.array(polar(1, face))
    c.box(x, y, 0, 11, 1.2, 0, 0.8, IRON, METAL)
    c.box(x, y - out[1] * 0.8, 0, 11, 0.4, 7, 7.7, IRON, METAL)
    for k, u in enumerate(np.linspace(-4.6, 4.6, 6)):
        top = rng.uniform(10, 13)
        c.tube([(x + u, y + out[1] * 0.4, 0.8), (x + u, y - out[1] * 0.4, top)], 0.17, (0.10, 0.07, 0.05), TIMBER, 5)
        v = y - out[1] * 0.35
        if k % 3 == 0:
            blade = [(x + u - 0.55, v, top), (x + u, v, top - 0.6), (x + u + 0.55, v, top), (x + u, v, top + 3.4)]
            c.quads(blade, STEEL, METAL)
            c.quads(blade[::-1], STEEL, METAL)
        elif k % 3 == 1:
            for d in (-1, 1):
                blade = [(x + u, v, top - 2.0), (x + u + d * 1.7, v, top - 2.6), (x + u + d * 2.0, v, top + 0.4), (x + u, v, top - 0.6)]
                c.quads(blade, STEEL, METAL)
                c.quads(blade[::-1], STEEL, METAL)
        else:
            c.blob(x + u, v, top, 0.85, STEEL, METAL, 1, 0, 4, 8, base=-1)
            for j in range(8):
                b = j * TAU / 8
                c.tube([(x + u, v, top), (x + u + 1.7 * math.cos(b), v, top + 1.7 * math.sin(b))], 0.3, STEEL, METAL, 4, 0.02, flat=True)


def cage(c, x, y, z, h):
    c.tube([(x, y, z + 6.5), (x, y, h)], 0.16, STEEL, METAL, 4)
    for q, r in ((0, 1.7), (2.6, 2.0), (5, 1.6)):
        c.lathe(x, y, [(r, z + q), (r + 0.12, z + q + 0.15), (r, z + q + 0.3)], STEEL, METAL, 10)
    c.lathe(x, y, [(0, z - 0.1), (1.7, z)], IRON, METAL, 10)
    c.lathe(x, y, [(1.7, z + 0.05), (0, z + 0.05)], IRON, METAL, 10)
    for k in range(10):
        b = k * TAU / 10
        c.tube([(*polar(1.7, b, x, y), z), (*polar(2.05, b, x, y), z + 2.7), (*polar(1.6, b, x, y), z + 5.1), (x, y, z + 6.7)], 0.1, STEEL, METAL, 4)


def throne(c, x, y):
    stone = (0.13, 0.12, 0.12)
    for k in range(9):
        c.box(x + 14 - 1.2 * k, y, 0, 28 - 2.4 * k, 29.4 - 1.7 * k, 0, 1.25 * (k + 1), stone, BASALT, top_kind=PAVING)
    z = 11.25
    # The back is a fan of blades with fire behind it.
    c.window(x, y, z + 1, 0, 15, 25, color=FIRE, frame=0, out=0.5, pointed=True, glow=True)
    for k in range(9):
        s = (k - 4) / 4
        tall = 38 - 17 * abs(s) ** 1.3
        base, tip = np.array([x + 3.4, y + 4.3 * s, z]), np.array([x + 2.4, y + 13.5 * s, z + tall])
        c.tube([base, base + (tip - base) * 0.5 + (0.6, 0, 0), tip], 1.25, IRON, BASALT, 4, 0.05, flat=True)
    c.box(x + 6.4, y, 0, 6.4, 7.6, z, z + 4.4, IRON, BASALT, top_color=(0.05, 0.045, 0.045))
    c.box(x + 3.8, y, 0, 1.6, 8.2, z, z + 17, IRON, BASALT, taper=0.8)
    for d in (-1, 1):
        c.box(x + 6.8, y + d * 4.7, 0, 7.2, 1.7, z, z + 8.2, IRON, BASALT)
        horn(c, [(x + 10, y + d * 4.7, z + 8), (x + 12.5, y + d * 5.4, z + 9.5), (x + 13, y + d * 5.2, z + 12.5)], 0.8)
        chained_fire(c, x + 25, y + d * 17.5)
    crown(c, x + 6.9, y, z + 4.4)
    grond(c, x + 13.0, y + 8.2, z - 3.75)


def chained_fire(c, x, y):
    c.lathe(x, y, [(3.0, 0), (1.4, 1), (0.9, 9), (3.2, 12), (3.4, 14), (2.8, 14)], IRON, METAL, 8, flat=True)
    c.flame(x, y, 12.6, 8.5, 6, 0.4)


def crown(c, x, y, z):
    """The Iron Crown with the three Silmarils, far too great for any lesser head."""
    iron = (0.46, 0.455, 0.47)
    c.lathe(x, y, [(1.75, z + 0.05), (1.95, z + 0.2), (1.85, z + 0.7), (2.05, z + 1.5), (1.85, z + 1.5), (1.65, z + 0.7), (1.6, z + 0.05)], iron, METAL, 28)
    for k in range(12):
        a = k * TAU / 12
        tall = 2.9 if k % 4 == 0 else 1.7
        p = np.array([*polar(1.95, a, x, y), z + 1.3])
        c.tube([p, p + (*polar(0.5, a), tall * 0.5), p + (*polar(0.25, a), tall)], 0.30, iron, METAL, 4, 0.02, flat=True)
    for a in (-0.62, 0.0, 0.62):
        q = polar(2.12, a, x, y)
        c.lathe(*q, [(0.50, z + 0.55), (0.62, z + 0.95), (0.50, z + 1.35)], iron, METAL, 10)
        c.blob(*polar(0.5, a, *q), z + 0.95, 0.46, (0.95, 0.97, 1.0), GLOW, 1.0, 0, 6, 12, base=-1)


def grond(c, x, y, z):
    """The hammer of the underworld leans by the throne."""
    foot, top = np.array([x + 0.5, y + 0.6, z - 1.2]), np.array([x - 3.5, y + 1.4, z + 14.5])
    d = (top - foot) / np.linalg.norm(top - foot)
    c.tube([foot, (foot + top) / 2, top], 0.42, (0.10, 0.085, 0.08), METAL, 8)
    head = top - d * 1.2
    for s in (-1, 1):
        c.tube([head, head + (0, s * 1.6, 0), head + (0, s * 3.4, 0), head + (0, s * 3.6, 0)], 1.5, STEEL, METAL, 6, 2.0, flat=True)
        c.tube([head + (0, s * 3.6, 0), head + (0, s * 4.6, 0)], 2.0, STEEL, METAL, 6, 0.1, flat=True)
    for t in (0.03, 0.3, 0.5, 0.7):
        p = foot + (top - foot) * t
        c.tube([p - d * 0.25, p + d * 0.25], 0.62, STEEL, METAL, 8)
