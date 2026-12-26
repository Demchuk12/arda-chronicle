"""Orodruin, the Mountain of Fire, in the midst of the plain of Gorgoroth.

The Return of the King, book VI, chapter 3. Tumbled shoulders for three thousand feet above the plain,
and half as much again of a tall cone like a vast oast or chimney with a jagged crater. Sauron's Road
runs for a league between two smoking chasms, goes up a long causeway to the eastern side, encircles
the girth from south to north and comes, high in the upper cone, to a dark entrance that looks back
east to the Window of the Eye. Behind the door runs the cave with the Crack of Doom. The plain is pocked
with holes, as if smitten by bolts and huge slingstones while it was still soft mud, the largest rimmed
with broken rock and fissured all round. The heights are those of the book; the streams of fire, the
length of the road and the shape of the ridges are a reconstruction.
"""

import math

import numpy as np

from folk import hobbit
from kit import *
from lamps import lying
from places.angband import smoke
from places.barad_dur import BASALT_, FIRE, IRON
from war import fell_beast

CAVE = (0.0, 5000.0)
RIM = 3700
# Radius and height: the plain, the shoulders at 914 m, the cone up to 1370 m, the crater.
SLOPE = ((0, 1180), (120, 1196), (178, 1385), (232, 1360), (640, 960), (900, 890), (1080, 830), (1750, 560), (2500, 210), (3150, 30), (3600, 0))


def build():
    c = City(3441)
    mountain(c)
    crack(c)
    quest(c)
    c.reach = 70
    return c


def gollum(c, x, y, z, a, up=0.0):
    """A thin bowed creature on all fours, or rearing with its arms stretched out."""
    skin = (0.27, 0.26, 0.21)
    put = lambda u, v, q: (*polar(v, a + math.pi / 2, *polar(u, a, x, y)), z + q)
    c.tube([put(-0.28, 0, 0.42), put(0.02, 0, 0.52 + 0.2 * up), put(0.26, 0, 0.50 + 0.45 * up)], 0.11, skin, PLASTER, 7, 0.09)
    c.blob(*put(0.40, 0, 0.60 + 0.5 * up), 0.12, skin, PLASTER, 1.0, 0, 4, 8, base=-1)
    for s in (-1, 1):
        c.blob(*put(0.49, 0.05 * s, 0.63 + 0.5 * up), 0.022, (0.55, 0.62, 0.20), GLOW, 1, 0, 2, 5, base=-1)
        c.tube([put(-0.26, 0.09 * s, 0.42), put(-0.06, 0.24 * s, 0.30), put(-0.26, 0.20 * s, 0.03)], 0.05, skin, PLASTER, 5, 0.035)
        c.tube([put(0.22, 0.11 * s, 0.50 + 0.4 * up), put(0.34, 0.22 * s, 0.32 + 0.6 * up), put(0.52, 0.12 * s, 0.02 + 1.1 * up)], 0.042, skin, PLASTER, 5, 0.03)


def quest(c):
    """The end of the Quest: Frodo at the brink, Gollum behind him, Sam on the ground; and Nazgul in haste from the west."""
    rng = np.random.default_rng(401)
    ox, oy = CAVE
    x, y = ox + 58.5, oy + 0.4
    rags = (0.30, 0.17, 0.10)
    hobbit(c, x, y, 0.35, 0.25, rng, rags, 1.08, (0.17, 0.09, 0.04))
    # He holds up the Ring.
    c.tube([(x, y - 0.15, 1.10), (x + 0.16, y - 0.18, 1.32), (x + 0.24, y - 0.16, 1.62)], 0.045, rags, PLASTER, 5, 0.03)
    t = np.linspace(0, TAU, 11)
    c.tube(np.column_stack([np.full(11, x + 0.25), y - 0.16 + 0.055 * np.cos(t), 1.72 + 0.055 * np.sin(t)]), 0.014, (0.95, 0.70, 0.20), GLOW, 5)
    gollum(c, x - 2.6, y + 0.9, 0.35, -0.35, 1.0)
    lying(c, x - 7.5, y - 2.4, 0.35, 2.7, 1.06, (0.20, 0.18, 0.12), (0.34, 0.21, 0.09))
    # A wind of wings: the Nazgul come too late.
    for u, v, h, a, bank in ((-620, -520, 1560, 0.75, 0.3), (-820, -330, 1640, 0.45, -0.2), (-560, 640, 1600, -0.8, 0.25), (-980, 160, 1700, -0.1, 0.1)):
        fell_beast(c, u, v, h, a, 26, rng, bank)


def mountain(c):
    noise, rng = c.noise, c.rng
    profile = lambda r: np.interp(r, *zip(*SLOPE))
    # Once round from the east by the south, the west and the north.
    t = np.linspace(0, 1, 230)
    turn = [(*polar(1010 - 610 * k, -TAU * k), 852 + 372 * k) for k in t]
    ramp = [(x, 18 * math.sin(x / 420), float(np.interp(x, (1010, 2950, 3700), (852, 12, 8)))) for x in np.linspace(3700, 1040, 90)]
    road = np.array(ramp + turn)
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(road[:, :2], axis=0), axis=1))])
    chasms = [spline([(3700, s * 190), (3480, s * 228), (3240, s * 205), (2960, s * 290), (2790, s * 330)], 18) for s in (-1, 1)]
    starts = ((-0.62, 190, 960), (0.55, 190, 380), (2.1, 190, 700), (-2.3, 190, 860), (-0.42, 1450, 2500), (0.34, 1250, 2300), (-1.35, 1180, 2200), (1.5, 1090, 2050), (2.75, 1200, 2350), (-2.75, 1300, 1900))
    flows = [[polar(q, a + 0.22 * math.sin(q / 160 + n) + 0.05 * math.sin(q / 47 + 2 * n)) for q in np.arange(start, stop, 17)] for n, (a, start, stop) in enumerate(starts)]
    pits, beds = [], []
    for _ in range(520):
        q = polar(rng.uniform(2650, 5000), rng.uniform(0, TAU))
        r = 9 + 44 * rng.random() ** 3.2
        if max(map(abs, q)) < RIM - r and abs(q[1]) > (60 + r if q[0] > 0 else 0) and all(math.dist(q, p[:2]) > r + p[2] for p in pits):
            pits.append((*q, r))

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r, a = np.hypot(x, y), np.arctan2(y, x)
        rough = smooth(760, 1200, r) * smooth(3500, 2500, r)
        # Shoulders are heaped spurs with hollows between them, not one smooth slope.
        spurs = noise.broken(x, y, 620, 6)
        z = profile(r * (1 + 0.07 * noise(x, y, 700) * smooth(500, 1400, r))) + rough * 420 * (spurs - 0.44)
        z = z + 34 * smooth(280, 600, r) * (noise.broken(x, y, 130, 4) - 0.5)
        # The rim of the crater is jagged and torn open towards the south-east.
        z = z + np.exp(-(((r - 196) / 44) ** 2)) * (38 * np.sin(5 * a + 2 * np.sin(3 * a)) + 26 * np.sin(13 * a + 1) - 78 * np.exp(-((away_(a, -0.62) / 0.34) ** 2)))
        z = z + 10 * noise.soft(x, y, 330) * smooth(2500, 3400, r)
        # Gullies furrow the cone, deeper towards its foot.
        z = z - 74 * noise.broken(470 * np.cos(a), 470 * np.sin(a) + 0.12 * r, 80, 4) * smooth(230, 480, r) * smooth(1200, 760, r)
        for flow, level, share in beds:
            d, k = gap(x, y, flow)
            z = z + (np.interp(k, share, level) - 4 - z) * smooth(96, 40, d)
        for u, v, q in pits:
            d = np.hypot(x - u, y - v) / q
            z = z + np.where(d < 2.2, q * (0.34 * np.exp(-(((d - 1.05) / 0.28) ** 2)) - 0.62 * smooth(1.0, 0.35, d)), 0)
        d, k = gap(x, y, road[:, :2])
        level = np.interp(k, run / run[-1], road[:, 2])
        z = z + (level - z) * smooth(60, 18, d)
        for line in chasms:
            z = z - 120 * smooth(46, 24, gap(x, y, line)[0] + 14 * noise(x, y, 44))
        return z

    # Each stream falls all the way, in a bed that it has cut for itself.
    laid = []
    for flow in flows:
        q = np.array(flow)
        level = np.minimum.accumulate(height(q[:, 0], q[:, 1]) - 0.02 * np.arange(len(q)))
        length = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(q, axis=0).T))])
        laid.append((q, np.convolve(np.pad(level, 3, mode="edge"), np.ones(7) / 7, "valid"), length / length[-1]))
    beds.extend(laid)

    def extra(x, y, z, slope):
        r = np.hypot(x, y)
        yield smooth(0.1, 0.7, noise(x, y, 140)) * 0.6, (0.045, 0.040, 0.038), GRASS
        # Beds of old slag, darker and bare.
        yield smooth(0.50, 0.66, noise.broken(x, y, 240, 4)) * smooth(700, 1200, r) * 0.85, (0.024, 0.021, 0.021), ROCK
        yield smooth(420, 170, r) * 0.8, (0.095, 0.042, 0.030), ROCK
        # The rock about the streams glows with their light.
        near = np.min([gap(x, y, q)[0] for q, *_ in beds] + [gap(x, y, line)[0] for line in chasms], 0)
        yield smooth(85, 20, near) * 0.7, (0.11, 0.022, 0.010), ROCK

    outer = np.concatenate([np.arange(-RIM, -1330, 58), [-1330 - 20]])
    grid = np.concatenate([outer, np.arange(-1310, 1311, 18.0), -outer[::-1]])
    c.ground(grid, grid, height, c.land((0.058, 0.051, 0.048), (0.046, 0.041, 0.040), extra=extra))
    c.road(road[:, :2], 17, (0.13, 0.12, 0.112), lift=2.0)
    # The road of Sauron was kept in repair: a kerb runs along both sides of it.
    d = np.gradient(road[:, :2], axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    out = np.stack([d[:, 1], -d[:, 0]], 1)
    for side in (-1, 1):
        rows = [np.column_stack([road[:, :2] + out * side * off, road[:, 2] + up]) for off, up in ((10.4, -9), (9.6, 4.6), (8.4, 4.6), (8.4, 0))]
        c.surface(np.stack(rows if side > 0 else [r[::-1] for r in rows]), BASALT_, BASALT, flat=True)
    # Fire stands in the crater.
    a = np.linspace(0, TAU, 33)
    rings = np.linspace(1, 0, 6)
    disc = np.stack([np.stack([170 * s * np.cos(a), 170 * s * np.sin(a), np.full(33, 1212.0)], 1) for s in rings])
    c.surface(disc, FIRE, GLOW, True, uv=disc[..., :2], mark=foam_mark(np.broadcast_to(1 - 0.75 * rings[:, None], (6, 33))))
    for n, (path, level, _) in enumerate(beds):
        k = np.linspace(0, 1, len(path))
        width = (0.8 if n < 4 else 1.1) * (44 + 12 * np.sin(17 * k + n) + 7 * np.sin(41 * k)) * np.minimum(1, 5 * (1 - k) + 0.05)
        c.river(np.column_stack([path, level + 3]), width, color=FIRE, kind=GLOW)
    for line in chasms:
        c.river(np.column_stack([line, np.full(len(line), -20.0)]), 80, color=FIRE, kind=GLOW)
    door(c, 376, 1226.0)
    for _ in range(420):
        x, y = polar(rng.uniform(1150, 3600), rng.uniform(0, TAU))
        if gap(x, y, road[:, :2])[0] > 50:
            c.boulder(x, y, rng.uniform(5, 26), color=(0.036, 0.032, 0.031))
    smoke(c, 0, 0, 1330, 190, 1.7)
    for line in chasms:
        # Both chasms smoke.
        for x, y in line[8::22]:
            smoke(c, x, y, 8, 17, 0.26)


def away_(a, b):
    return np.abs((a - b + math.pi) % TAU - math.pi)


def door(c, x, z):
    """The door, a bare arch of masonry let into the cone."""
    c.box(x - 26, 0, 0, 60, 52, z - 60, z + 31, BASALT_, BASALT, taper=0.8)
    c.arch(x + 8, 0, 0, 15, 25, 10, 38, 37, z, IRON, BASALT, door=(0.045, 0.012, 0.007))
    c.box(x + 22, 0, 0, 34, 40, z - 60, z + 0.3, BASALT_, BASALT, top_kind=PAVING)
    for side in (-1, 1):
        c.prism(c.corners(x + 13, side * 14, 0, 9, 7), z - 12, z + 42, IRON, BASALT, taper=0.6)


def crack(c):
    """The cave of the Sammath Naur, cloven across by the fissure."""
    noise, rng = c.noise, c.rng
    ox, oy = CAVE
    xs = np.arange(0, 171, 5.0)
    lip = lambda y, side: 78 + side * 13 + 3.4 * np.sin(np.asarray(y) / 4.1 + side) + 2.2 * np.sin(np.asarray(y) / 1.7)
    red = lambda x: np.exp(-(((np.asarray(x) - 78) / 34) ** 2))[..., None]
    paint = lambda x: np.array((0.17, 0.068, 0.045)) * (1 - red(x)) + np.array((0.36, 0.085, 0.030)) * red(x)
    # Walls and vault, seen from within; the fissure runs on into both sides.
    a = np.linspace(-0.32, math.pi + 0.32, 25)
    x, b = np.meshgrid(xs, a)
    wide = 17 + 3 * np.sin(x / 23) + 26 * np.exp(-(((x - 78) / 13) ** 2)) * (1 - 0.55 * np.sin(b).clip(0)) + 3.4 * noise(x * 1.0, b * 24, 13) + 1.6 * noise(x, b * 24, 5)
    grid = np.stack([ox + x, oy + wide * np.cos(b), 1.5 * wide * np.sin(b)], 2)
    c.surface(grid, paint(x), ROCK, flat=True)
    # The far end, still in the dark.
    end = grid[:, -1]
    c.surface(np.stack([end, np.broadcast_to(end.mean(0) + (6, 0, 0), end.shape)], 1), (0.075, 0.05, 0.045), ROCK, flat=True)
    # The two floors end at the fissure, and its sides fall to the fire.
    ys = np.linspace(-48, 48, 33)
    for side, end in ((-1, -30.0), (1, 176.0)):
        edge = lip(ys, side)
        t = np.linspace(0, 1, 12)[:, None]
        fx = edge + (end - edge) * t
        fy = np.broadcast_to(ys, fx.shape)
        floor = np.stack([ox + fx, oy + fy, 0.5 * noise(fx, fy, 9) * (t > 0)], 2)
        c.surface(floor if side < 0 else floor[::-1], paint(fx), ROCK)
        down = np.linspace(0, 1, 7)[:, None]
        wx = edge - side * 3 * np.sin(down * 5 + ys / 6) * down
        cliff = np.stack([ox + wx, oy + np.broadcast_to(ys, wx.shape), -62.0 * np.broadcast_to(down, wx.shape)], 2)
        glare = np.array((0.30, 0.075, 0.028)) * (1 - down[..., None]) + np.array((0.55, 0.12, 0.025)) * down[..., None]
        glare = np.broadcast_to(glare, (*wx.shape, 3))
        c.surface(cliff if side > 0 else cliff[::-1], glare, ROCK, flat=True)
    c.river(np.array([(ox + 78, oy + y, -9.0) for y in np.linspace(-60, 60, 13)]), 62, color=(0.85, 0.16, 0.02), kind=GLOW)
    for _ in range(80):
        x, y = rng.uniform(4, 160), rng.uniform(-15, 15)
        if abs(x - 78) > 20 and abs(y) > 5:
            c.blob(ox + x, oy + y, 0, rng.uniform(0.4, 2.0), tuple(paint(x)), ROCK, 0.7, 0.3, 3, 6, base=0)
