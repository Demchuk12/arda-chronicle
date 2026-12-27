"""Utumno, the first stronghold of Melkor.

The Silmarillion, chapter 1: a vast fortress, deep under Earth, beneath dark mountains where the beams of
Illuin were cold and dim. Chapter 3: the siege was long and grievous, with many battles before the gates;
then the gates were broken and the halls unroofed, and Melkor took refuge in the uttermost pit. The pits
and the vaults that the Valar never found are named there too, and the Balrogs, demons with whips of flame.
Chapter 14: the Iron Mountains were raised as a fence to the citadel. The books give no plan and no
measures, so the open shaft with its galleries, the pillar in the middle and the claws round the rim are
ours. One copy apart shows the gate after the siege; another the uttermost pit, without its roof.
"""

import math

import numpy as np

from kit import *
from lamps import both, loft
from places.barad_dur import FIRE, IRON, bastion, spike

SOUTH = -math.pi / 2
ROCK_ = (0.072, 0.067, 0.076)
HEWN = (0.053, 0.049, 0.057)
SNOW = (0.655, 0.625, 0.700)
ICE = (0.30, 0.44, 0.54)
FROZEN = (0.50, 0.60, 0.66)
# Stone laid open to the day.
BROKEN = (0.155, 0.145, 0.155)
RUST = (0.085, 0.076, 0.078)
STEEL = (0.15, 0.155, 0.17)
# The whole stronghold is drawn small and grows this many times; its soldiers keep their size.
LAND = 1.55
RIM = 320.0
STOREYS = 9
STOREY = 66.0
FLOOR = -STOREYS * STOREY
# x, y, height and reach of the horns of rock over the shaft.
PEAKS = ((-120, 1420, 2700, 1150), (640, 1180, 1850, 780), (-860, 1120, 2150, 860), (1330, 860, 1500, 760), (-1480, 600, 1620, 760), (1800, 160, 1050, 620), (-1900, -40, 1000, 620), (420, 2000, 2500, 1100), (-740, 2050, 2400, 1100), (1500, 1700, 2100, 1000), (-1800, 1500, 2000, 1000))
CLIFF_TOP = 430.0
# The gate and the face over it grow about their threshold; a second curtain repeats the first, so many times wider.
WIDE_GATE, WIDE_WALL = 1.35, 1.75
GATE = 372.0
PITS = ((-560, -520, 58), (470, -640, 48), (-300, -930, 44), (820, -380, 52), (660, -930, 56), (-840, -720, 60))
AFTER = (0.0, 5200.0)
DEEP = (0.0, 8200.0)


def build():
    c = City(900)
    c.proud = 0.3
    ground(c)
    with c.grown(0, 0, 0, LAND):
        stronghold(c)
    c.reach = 90
    return c


def stronghold(c):
    strew(c)
    shaft(c)
    pillar(c)
    claws(c)
    with c.grown(0, GATE, 0, WIDE_GATE):
        gate(c)
        face(c)
    outworks(c)
    with c.grown(0, 0, 0, WIDE_WALL):
        outworks(c)
    yard(c)
    tackle(c)
    horns(c)
    after(c)
    uttermost(c)


def ground(c):
    noise = c.noise

    def shape(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        z = 7 * noise.soft(x, y, 260) + 9 * noise(x, y, 520)
        # The Iron Mountains fence the hollow on three sides.
        r, a = np.hypot(x, y), np.arctan2(y, x)
        fence = smooth(620, 1750, r + 130 * noise(x, y, 340)) * smooth(-0.80, 0.05, np.sin(a))
        wild = noise.broken(x, y, 520, 6)
        z = z + 880 * fence * (0.16 + 1.15 * wild)
        for px, py, top, reach in PEAKS:
            d = np.hypot(x - px, y - py)
            t = np.clip(1 - (d + 110 * noise(x, y, 230) + 50 * noise(x, y, 90)) / reach, 0, 1)
            b = np.arctan2(y - py, x - px)
            rib = np.abs(np.sin(3.5 * b + 1.4 * noise(x, y, 300) + px)) - 0.5
            z = np.maximum(z, top * (0.45 * t + 0.55 * t**2.2) + (190 * rib + 360 * (wild - 0.42)) * np.sin(np.pi * t) ** 0.8)
        # A cliff behind the shaft, where the great gate is cut.
        front = GATE + 12 + 26 * noise(x, y, 60) * smooth(230, 340, np.abs(x)) + 26 * smooth(250, 200, np.abs(x)) + 0.00042 * np.maximum(0, np.abs(x) - 140) ** 2
        sheer = (CLIFF_TOP + 80 * noise(x, y, 150)) * smooth(980, 520, np.abs(x)) * (1 - np.exp(-np.maximum(0, y - front) / 22))
        z = z * (1 - smooth(420, 260, np.abs(x)) * smooth(30, -4, y - front))
        z = np.maximum(z, sheer + 0.45 * np.maximum(0, y - front - 60))
        # The floor of the hollow is dressed level round the rim.
        z = z * smooth(RIM + 8, RIM + 90, r + np.where(y > 300, 900, 0))
        for px, py, q in PITS:
            d = np.hypot(x - px, y - py) + 8 * noise(x, y, 44)
            z = z + 10 * smooth(q * 1.9, q * 1.1, d) - 52 * smooth(q * 1.06, q * 0.7, d)
        for u, v in (AFTER, DEEP):
            z = np.where(np.hypot(x - u, y - v) < 1200, -900, z)
        return z

    height = lambda x, y: LAND * shape(np.asarray(x, float) / LAND, np.asarray(y, float) / LAND)

    def extra(x, y, z, slope):
        x, y = x / LAND, y / LAND
        yield smooth(0.75, 0.4, slope), SNOW, PLASTER
        # Wind has swept the ice bare in long streaks.
        yield smooth(0.05, 0.4, noise(x * 0.35, y, 120)) * smooth(0.35, 0.1, slope) * smooth(420, 520, np.hypot(x, y)) * 0.8, ICE, PLASTER
        yield smooth(520, 350, np.hypot(x, y)) * smooth(0.7, 0.4, slope) * 0.85, HEWN, BASALT
        for px, py, q in PITS:
            yield smooth(q * 2.1, q * 1.2, np.hypot(x - px, y - py)) * 0.9, (0.034, 0.031, 0.032), BASALT

    out = np.concatenate([np.arange(720, 1500, 26), np.arange(1520, 2600, 48), np.arange(2650, 5200, 160)])
    near = np.arange(-700, 701, 13.0)
    xs = np.concatenate([-out[::-1], near, out])
    ys = np.concatenate([-out[::-1], np.arange(-700, 330, 13.0), np.arange(334, 470, 8), np.arange(480, 1000, 18), np.arange(1010, 2300, 32), np.arange(2340, 4400, 130)])
    turf = c.land(SNOW, ROCK_, snow=40 * LAND, steep=(0.55, 0.95), extra=extra)
    c.ground(xs * LAND, ys * LAND, height, turf, skip=lambda x, y: np.hypot(x, y) < (RIM - 2) * LAND)
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))


def strew(c):
    """Fire in the pits, boulders and shards of ice, and the road from the gate."""
    rng = c.rng
    for px, py, q in PITS:
        z = c.at(px, py) + 20
        c.lathe(px, py, [(q, z), (0, z)], FIRE, GLOW, 18)
        for _ in range(9):
            u, v = polar(q * 0.8 * math.sqrt(rng.random()), rng.uniform(0, TAU), px, py)
            c.blob(u, v, z - 0.4, rng.uniform(5, 12), (0.035, 0.024, 0.02), ROCK, 0.16, 0.3, 2, 6, base=0)
        c.smoke(np.array([(px + 180 * t**1.4, py + 40 * t, z + 330 * t) for t in np.linspace(0, 1, 9)]), 26 + 46 * np.linspace(0, 1, 9), dense=0.5, each=4)
    for _ in range(520):
        x, y = rng.uniform(-1500, 1500), rng.uniform(-1900, 260)
        if abs(x) < 52 or math.hypot(x, y) < 520 or min(math.dist((x, y), p[:2]) - p[2] for p in PITS) < 8 or c.at(x, y) > 90:
            continue
        r = rng.uniform(2, 11)
        if rng.random() < 0.4:
            shard(c, x, y, c.at(x, y), r * 0.6, r * 3.4, ICE if rng.random() < 0.55 else ROCK_)
        else:
            c.boulder(x, y, r, color=ROCK_)
    c.road(spline([(0, -RIM - 40), (12, -520), (-30, -760), (24, -1080), (-20, -1500), (60, -2300), (-40, -4200)], 14), 36, (0.12, 0.125, 0.135), lift=1.0)


def shard(c, x, y, z, r, h, color):
    a, lean = c.rng.uniform(0, TAU), c.rng.uniform(0.05, 0.5)
    tip = np.array([*polar(h * lean, a, x, y), z + h])
    c.tube([(x, y, z - r), (np.array([x, y, z]) + tip) / 2, tip], r, color, ROCK if color == ROCK_ else PLASTER, 5, 0.05, flat=True)


def around(level):
    """Radius of the foot and of the ledge of a storey, counted from the rim down."""
    return RIM - 21.5 * level


def shaft(c):
    """Galleries go down round the open shaft into the dark."""
    noise, rng = c.noise, c.rng
    n = 168
    a = np.linspace(0, TAU, n + 1)
    rows, tones = [], []
    for k in range(STOREYS, -1, -1):
        top = -k * STOREY
        r = around(k)
        if k < STOREYS:
            # Wall of this storey, from the ledge below up to its own lip.
            for t in np.linspace(0, 1, 6):
                z = top - STOREY * (1 - t) if k else -STOREY * (1 - t)
                raw = smooth(0.05, 0.35, noise(np.cos(a) * 300, np.sin(a) * 300 + z * 0.6, 170))
                q = r - 5 * (1 - t) + raw * (5 * noise(np.cos(a) * 300, np.sin(a) * 300 + z, 24))
                q[-1] = q[0]
                rows.append(np.column_stack([q * np.cos(a), q * np.sin(a), np.full(n + 1, z)]))
                dark = 1.0 - 0.45 * k / STOREYS
                tones.append(np.outer(1 + 0.25 * noise(np.cos(a) * 300, np.sin(a) * 300 + z, 40), np.array(HEWN) * dark))
    g, tone = np.stack(rows), np.stack(tones)
    # Seen from within, columns run clockwise.
    c.surface(g[:, ::-1], tone[:, ::-1], ROCK, True)
    lip = lambda r, z: np.column_stack([r * np.cos(a), r * np.sin(a), np.full(n + 1, z)])
    c.surface(np.stack([lip(RIM - 1, 0.4), lip(RIM + 26, 0.4)])[:, ::-1], HEWN, PAVING, True)
    for k in range(1, STOREYS):
        ledge = k * STOREY
        r = around(k)
        # A parapet with blades stands on the edge of every gallery.
        c.wall(arc(r + 2.4, 0, TAU, 11)[::-1], -ledge - 6, -ledge + 3.2, 3.0, IRON, BASALT, batter=0, merlons=7, tall=3.2, closed=True)
    fire = around(STOREYS - 1)
    c.lathe(0, 0, [(fire, FLOOR + 1), (0, FLOOR + 1)], FIRE, GLOW, 40)
    for _ in range(46):
        u, v = polar(fire * math.sqrt(rng.random()), rng.uniform(0, TAU))
        c.blob(u, v, FLOOR + 0.6, rng.uniform(6, 20), (0.035, 0.024, 0.02), ROCK, 0.16, 0.3, 2, 7, base=0)
    for k in range(STOREYS):
        top, r = -k * STOREY, around(k)
        count = 44 - 2 * k
        for j in range(count):
            b = (j + 0.5 * (k % 2)) * TAU / count
            raw = float(smooth(0.05, 0.35, noise(math.cos(b) * 300, math.sin(b) * 300 + (top - 30) * 0.6, 170)))
            if raw > 0.4 or away(b, SOUTH) < 0.09 and k == 0:
                continue
            p = polar(r - 2.6, b)
            face = b + math.pi
            if j % 4 == 0:
                # Ribs of iron hold the wall and end in a claw.
                q = polar(r - 1.5, b)
                c.prism(c.corners(*q, b, 9, 7), top - STOREY, top + 2, IRON, BASALT, taper=0.8)
                hook(c, [(*polar(r - 3, b), top - 4), (*polar(r - 15, b), top + 8), (*polar(r - 22, b), top + 26)], 2.6)
            else:
                lit = rng.random() < 0.34 + 0.06 * k
                tone = FIRE if lit else (0.006, 0.006, 0.008)
                c.window(*p, top - STOREY + 1.5, face, 9.5, 27, color=tone, frame=1.5, out=2.6, pointed=True, glow=lit)
                if j % 4 == 2:
                    for d in (-1, 1):
                        c.window(*polar(r - 1.6, b + d * 5.0 / r), top - 20, face, 2.0, 8, color=FIRE if rng.random() < 0.5 else (0.006, 0.006, 0.008), frame=0, out=2.0, glow=rng.random() < 0.5)
    # Frozen falls hang from the rim where the rock was left raw.
    for b in np.sort(rng.uniform(0, TAU, 150)):
        k = int(rng.integers(0, 3))
        wide, drop = rng.uniform(0.008, 0.024), rng.uniform(0.35, 0.95)
        if float(smooth(0.05, 0.35, noise(math.cos(b) * 300, math.sin(b) * 300 + (-k * STOREY - 30) * 0.6, 170))) > 0.5:
            r = around(k)
            rows = []
            for t in np.linspace(0, 1, 7):
                s = np.linspace(-1, 1, 9)
                z = -k * STOREY + 1 - t * STOREY * drop * (1 - 0.7 * s**2) * (0.8 + 0.2 * np.cos(s * 11 + b * 70))
                q = r - 2 - 6 * np.cos(s * 1.5) * (1 - 0.6 * t) - 1.6 * np.cos(s * 14 + b)
                rows.append(np.column_stack([q * np.cos(b + s * wide), q * np.sin(b + s * wide), z]))
            c.surface(np.stack(rows), c.tint(FROZEN, 0.12), PLASTER)
    stair(c)


def stair(c):
    """Flights cling to the wall and join the galleries."""
    for k in range(STOREYS):
        for turn in (0.0, math.pi):
            b0 = turn + 0.9 + k * 0.62
            r = around(k) - 6.5
            t = np.linspace(0, 1, 15)
            b = b0 + t * 0.52
            z = -k * STOREY + 0.5 - t * STOREY * 0.97
            for s0, s1, b1, b2 in zip(z, z[1:], b, b[1:]):
                q = [polar(r - 4, b1), polar(r - 4, b2), polar(r + 7, b2), polar(r + 7, b1)]
                c.prism(q, s1 - 7, s1 + 1.5, IRON, BASALT, top_kind=PAVING, top_color=STEEL)


def hook(c, points, r, color=IRON):
    c.tube(spline(points, 7), r, color, BASALT, 6, 0.15, flat=True)


def pillar(c):
    """A pillar of living rock stands in the middle of the shaft and bears the inner ward."""
    noise, rng = c.noise, c.rng
    a = np.linspace(0, TAU, 57)
    rows = []
    for t in np.linspace(0, 1, 34):
        z = FLOOR + (-FLOOR - 2) * t
        r = 78 - 26 * math.sin(math.pi * min(1, t * 1.05)) ** 0.8 + 10 * t**8
        q = r * (1 + 0.10 * noise(np.cos(a) * 90, np.sin(a) * 90 + z * 0.4, 60) + 0.06 * noise(np.cos(a) * 90, np.sin(a) * 90 + z, 18))
        q[-1] = q[0]
        rows.append(np.column_stack([q * np.cos(a), q * np.sin(a), np.full(57, z)]))
    c.surface(np.stack(rows), HEWN, ROCK, True)
    ring = arc(76, 0, TAU, 9)
    c.lathe(0, 0, [(66, -16), (77, -2), (78, 0.6), (0, 0.6)], HEWN, BASALT, 40)
    c.wall(ring, -4, 5, 4, IRON, BASALT, batter=0, merlons=6, tall=4.5, closed=True)
    for k in range(9):
        for j in range(12):
            b = j * TAU / 12 + 0.3 * k
            if rng.random() < 0.6:
                z = -52 - 56 * k
                t = (z - FLOOR) / -FLOOR
                r = 78 - 26 * math.sin(math.pi * min(1, t * 1.05)) ** 0.8
                c.window(*polar(r - 1, b), z, b, 4.4, 14, color=FIRE, frame=1.1, out=4.5, pointed=True, glow=True)
    # The ward: a crown of towers bowed inwards over a pit of its own.
    for k in range(8):
        b = k * TAU / 8 + math.pi / 8
        x, y = polar(55, b)
        c.lathe(x, y, [(13, 0), (10, 14), (8.4, 58), (10.6, 64), (10.6, 70), (7, 70)], IRON, BASALT, 7, flat=True, turn=b)
        hook(c, [(x, y, 66), (*polar(60, b), 96), (*polar(46, b), 128), (*polar(20, b), 146)], 7)
        for z in (16, 34, 50):
            c.window(*polar(63.5 if z < 20 else 63, b), z, b, 2.6, 9, color=FIRE, frame=0, out=1.4, glow=True)
        q = polar(55, b + TAU / 8)
        c.wall([(x, y), q], 0, 34, 7, IRON, BASALT, batter=0.05, merlons=6, tall=6)
    c.lathe(0, 0, [(25, 0.5), (24, 8), (19, 8), (18, 1.4), (0, 1.4)], IRON, BASALT, 12, flat=True)
    c.lathe(0, 0, [(18, 1.8), (0, 1.8)], FIRE, GLOW, 18)
    for k in range(5):
        c.flame(*polar(9, k * TAU / 5), 1.5, rng.uniform(22, 34), 6, 0.3)


def claws(c):
    """Claws of black iron and stone bend over the shaft from its rim."""
    rng = c.rng
    count = 20
    for k in range(count):
        b = (k + 0.5) * TAU / count
        north = away(b, math.pi / 2) < 0.62
        if north:
            continue
        x, y = polar(RIM + 14, b)
        tall = 118 + 34 * math.cos(3 * b) + rng.uniform(-10, 10)
        c.lathe(x, y, [(22, -14), (17, 12), (13.5, 26), (15, 29), (0, 29)], IRON, BASALT, 7, flat=True, turn=b)
        hook(c, [(*polar(RIM + 15, b), 18), (*polar(RIM + 24, b), tall * 0.5), (*polar(RIM + 2, b), tall * 0.9), (*polar(RIM - 48, b), tall * 1.02)], 12)
        for t in (0.3, 0.5, 0.7):
            spike(c, *polar(RIM + 30 - 14 * t, b), tall * t, 3, 22)
        # A low wall between the claws.
        q = [polar(RIM + 14, b + s) for s in np.linspace(0, TAU / count, 6)]
        if away(b + TAU / count / 2, SOUTH) > 0.1 and away(b + TAU / count, math.pi / 2) > 0.62:
            c.wall(q[::-1], -4, 15, 8, HEWN, BASALT, batter=0.1, merlons=7, tall=6)
    for s in (-1, 1):
        basket(c, s * 34, -RIM - 30, 1.7)
        basket(c, s * 34, -RIM - 110, 1.7)
    # One way crosses the shaft to the pillar, another goes on to the gate.
    span(c, (0, -RIM - 20), (0, -70))
    span(c, (0, 70), (0, GATE - 6))
    for b in (0.35, math.pi - 0.35):
        for k, z in ((2, -2 * STOREY), (4, -4 * STOREY)):
            u, v = polar(48, b + 0.5 * k), polar(around(k) + 2, b + 0.5 * k)
            chain(c, (*u, z + 8), (*v, z + 20))


def span(c, a, b):
    """A bridge without a middle pier: two ribs spring from the walls and meet."""
    c.bridge((*a, 1.2), (*b, 1.2), 24, 7, HEWN, arches=1, rise=3, parapet=2.6, foot=-92, pier=8, kind=BASALT)
    for t in np.linspace(0.06, 0.94, 12):
        x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        for s in (-1, 1):
            hook(c, [(x + s * 11.5, y, 3), (x + s * 17, y, 11), (x + s * 13, y, 24)], 1.7)


def chain(c, a, b, link=9.0):
    """A chain of iron, hanging in a curve."""
    a, b = np.array(a, float), np.array(b, float)
    n = max(4, int(np.linalg.norm(b - a) / link))
    t = np.linspace(0, 1, n + 1)
    p = a + (b - a) * t[:, None] - np.column_stack([0 * t, 0 * t, 0.16 * np.linalg.norm(b - a) * 4 * t * (1 - t)])
    for k, (u, v) in enumerate(zip(p, p[1:])):
        d = v - u
        d = d / np.linalg.norm(d)
        side = np.cross(d, (0, 0, 1))
        side = side / max(np.linalg.norm(side), 1e-6)
        if k % 2:
            side = np.cross(d, side)
        w = side * link * 0.26
        m, e = (u + v) / 2, d * link * 0.62
        c.tube([m - e, m - e * 0.6 + w, m + e * 0.6 + w, m + e, m + e * 0.6 - w, m - e * 0.6 - w, m - e], link * 0.09, STEEL, METAL, 4, flat=True)


def basket(c, x, y, size=1.0, z=None):
    z = c.at(x, y) if z is None else z
    c.lathe(x, y, [(3.4 * size, z - 2), (2.0 * size, z + 3 * size), (1.2 * size, z + 18 * size), (4 * size, z + 23 * size), (4.3 * size, z + 26 * size), (3.4 * size, z + 26 * size)], IRON, METAL, 7, flat=True)
    c.flame(x, y, z + 24.6 * size, 14 * size, 6, 0.3)


def frame(c, y, z, w, h, depth, grow, color):
    """One order of the gate: a square-shouldered arch that leans together at the top."""
    inner = [(w * 0.5, 0), (w * 0.5, h * 0.55), (w * 0.34, h * 0.84), (0, h)]
    outer = [(w * 0.5 + grow * 1.3, 0), (w * 0.5 + grow, h * 0.6), (w * 0.34 + grow * 1.2, h * 0.92), (0, h + grow * 1.4)]
    for side in (-1, 1):
        put = lambda line, v: np.array([(side * u, y + v, z + q) for u, q in line])
        for g in (np.stack([put(inner, -depth / 2), put(outer, -depth / 2)], 1), np.stack([put(outer, -depth / 2), put(outer, depth / 2)], 1), np.stack([put(inner, depth / 2), put(inner, -depth / 2)], 1)):
            c.surface(g if side > 0 else g[:, ::-1], color, BASALT, flat=True)


def mouth(c, y, z, w, h, color, kind):
    line = [(-w * 0.5, 0), (w * 0.5, 0), (w * 0.5, h * 0.55), (w * 0.34, h * 0.84), (0, h), (-w * 0.34, h * 0.84), (-w * 0.5, h * 0.55)]
    c.face([(u, y, z + q) for u, q in line], color, kind)


def gate(c, broken=False):
    """The gate under the cliff, on the far side of the shaft."""
    rng = c.rng
    w, h, z, y = 74, 150, 3.0, GATE
    c.box(0, y + 40, 0, 300, 66, -40, 190, HEWN, BASALT)
    c.box(0, y - 6, 0, 200, 40, -60, z, HEWN, BASALT, top_kind=PAVING, top_color=(0.085, 0.088, 0.096))
    for k in range(5):
        frame(c, y + 8 - 7.5 * (4 - k) + 14, z, w + 11.5 * (4 - k), h + 10 * (4 - k), 8, 17 - 1.5 * k, (IRON, HEWN)[k % 2])
    mouth(c, y + 6.4, z, w + 8, h + 6, (0.006, 0.006, 0.008), BASALT)
    mouth(c, y + 5.9, z, 20, h * 0.8, FIRE, GLOW)
    for s in (-1, 1):
        a = SOUTH + s * 0.30
        m = (s * 24, y - 2)
        side = a + math.pi / 2
        c.box(*m, side, 33, 4, z, z + h * 0.72, (0.075, 0.078, 0.088), METAL)
        for q in np.linspace(0.05, 0.64, 6):
            c.box(*polar(2.4, a, *m), side, 33.6, 1.4, z + h * q, z + h * q + 4, STEEL, METAL)
            for u in (-12, -4, 4, 12):
                p = np.array(polar(3.0, a, *polar(u, side, *m)))
                c.tube([(*p, z + h * q + 2), (*(p + polar(5, a)), z + h * q + 2)], 1.3, STEEL, METAL, 4, 0.02, flat=True)
        for k, (x, r, tall) in enumerate(((98, 27, 292), (164, 21, 226), (222, 16, 164))):
            v = y - 8 + 10 * k
            bastion(c, s * x, v, SOUTH, -40, r, tall + 40, 6, 0.55)
            for t in (-1, 0, 1):
                hook(c, [(s * x + t * r * 0.7, v - 3, tall * 0.95), (s * (x + 8) + t * r * 1.1, v - r * 0.9, tall * 1.1), (s * (x - 4) + t * r * 0.9, v - r * 1.5, tall * 1.28)], r * 0.17)
        # Tusks lean over the bridge head.
        for k in range(3):
            u = s * (62 + 7 * k)
            hook(c, [(u, y - 20 - 12 * k, 0), (s * (82 - 2 * k), y - 34 - 13 * k, 62 - 12 * k), (s * (66 - 4 * k), y - 44 - 14 * k, 122 - 22 * k), (s * (34 - 2 * k), y - 50 - 15 * k, 152 - 28 * k)], 8.5 - 1.4 * k)
        basket(c, s * 44, y - 22, 1.3, z)
    for x in np.linspace(-120, 120, 17):
        t = 1 - abs(x) / 140
        spike(c, x, y + 12, 186, 8, 42 + 96 * t**1.5, sides=4)
    for level, count in ((166, 9), (178, 7)):
        for x in np.linspace(-62, 62, count):
            if abs(x) > 18:
                c.window(x, y + 7, level, SOUTH, 4, 11, color=FIRE, frame=0, out=0.6, glow=True)
    # Icicles hang from the brow.
    for x in np.arange(-150, 151, 5.5):
        h_ = rng.uniform(8, 34)
        c.lathe(x, y + 5.5, [(0, 190 - h_), (1.7, 190)], ICE, PLASTER, 5)
    # Windows and hanging forts on the cliff.
    for _ in range(260):
        x, z = rng.uniform(-620, 620), rng.uniform(40, 330)
        ys = np.arange(330, 900, 6.0)
        above = np.nonzero(c.height(np.full(len(ys), x), ys) > z)[0]
        if not len(above) or abs(x) < 250:
            continue
        v = ys[above[0]]
        c.box(x, v + 6, 0, 11, 18, z - 10, z + 13, IRON, BASALT)
        c.window(x, v - 3, z, SOUTH, 3, 8, color=FIRE, frame=0, out=0.4, glow=True)
        for d in (-5, 5):
            spike(c, x + d, v, z + 12, 1.9, 13)


def face(c):
    """A crowned head cut in the cliff over the gate, a hundred metres high, with fire behind the eyes."""
    u, h = np.meshgrid(np.linspace(-1, 1, 61), np.linspace(0, 1, 49))
    side = np.abs(u)
    bump = lambda u0, h0, a, b: np.exp(-(((side - u0) / a) ** 2) - ((h - h0) / b) ** 2)
    outline = 0.98 - 0.52 * np.clip(0.42 - h, 0, 1) / 0.42 - 0.10 * smooth(0.8, 1.0, h)
    relief = 30 * np.sqrt(np.clip(1 - (side / outline) ** 2, 0, 1)) ** 0.8
    relief = relief + 15 * bump(0.0, 0.40, 0.085, 0.13) + 9 * bump(0.0, 0.30, 0.13, 0.05)
    # A heavy brow slants down to the nose over deep sockets.
    brow = 0.60 + 0.16 * side
    relief = relief + 17 * np.exp(-(((h - brow) / 0.045) ** 2)) * smooth(0.95, 0.7, side)
    relief = relief - 22 * np.exp(-(((h - brow + 0.105) / 0.055) ** 2)) * np.exp(-(((side - 0.36) / 0.20) ** 2))
    relief = relief + 11 * bump(0.55, 0.36, 0.13, 0.10) - 15 * bump(0.72, 0.22, 0.12, 0.16)
    relief = relief - 20 * np.exp(-(((h - 0.175 - 0.10 * side) / 0.028) ** 2)) * smooth(0.42, 0.30, side) + 8 * bump(0.0, 0.07, 0.20, 0.05)
    # Furrows run up into the crown.
    relief = relief + 3.5 * np.abs(np.sin(side * 15)) * smooth(0.70, 0.80, h)
    x, z = u * 66, 196 + h * 122
    y = GATE + 30 - relief - 8 * h
    edge = np.stack([x, y, z], 2)
    c.surface(edge, HEWN, BASALT)
    for s in (-1, 1):
        eye = np.stack([np.array([(s * (14 + 21 * t), GATE + 11.5, 196 + 122 * (0.535 + 0.05 * t) + k * 5.5 * math.sin(math.pi * t) ** 0.7) for t in np.linspace(0, 1, 9)]) for k in (-0.5, 0.8)])
        c.surface(eye if s > 0 else eye[:, ::-1], FIRE, GLOW)
        # Tusks beside the mouth, horns from the temples.
        hook(c, [(s * 25, GATE + 2, 216), (s * 30, GATE - 16, 206), (s * 27, GATE - 24, 226)], 4.2)
        hook(c, [(s * 58, GATE + 18, 282), (s * 104, GATE - 4, 296), (s * 128, GATE - 26, 338), (s * 108, GATE - 48, 384)], 13)
    for k in range(9):
        t = (k - 4) / 4
        spike(c, t * 58, GATE - 2 + 14 * abs(t) ** 2, 300, 7.5, 74 - 30 * abs(t) ** 1.3, sides=5)
    for k in range(3):
        c.blob(22 * (k - 1), GATE - 10 + 3 * abs(k - 1), 312, 4.2 - abs(k - 1), (0.80, 0.86, 1.0) if k == 1 else FIRE, GLOW, rough=0, rings=4, sides=8, base=-1)


def soldier(c, x, y, z, a, rng):
    """One of the host: a hunched body, a helm and a spear."""
    h = rng.uniform(2.0, 2.6)
    c.lathe(x, y, [(0.20 * h, z), (0.24 * h, z + 0.5 * h), (0.10 * h, z + 0.82 * h)], c.tint((0.060, 0.050, 0.046), 0.3), PLASTER, 5)
    c.lathe(*polar(0.08 * h, a, x, y), [(0.10 * h, z + 0.78 * h), (0.09 * h, z + 0.92 * h), (0, z + 1.10 * h)], STEEL, METAL, 5)
    q = polar(0.26 * h, a - 1.3, x, y)
    c.tube([(*q, z), (*q, z + 2.2 * h)], 0.022 * h, (0.10, 0.07, 0.05), TIMBER, 3, 0.012 * h)


def horns(c):
    """The upper stronghold: great horned towers on the brow over the gate and round the shaft, with black halls between."""
    rng = np.random.default_rng(58)

    def great(x, y, r, tall, a):
        ground = [c.at(x + u, y + v) for u, v in ((r, 0), (-r, 0), (0, r), (0, -r), (0, 0))]
        z = min(ground) - 20
        high = max(ground) - z + tall
        bastion(c, x, y, a, z, r, high, 9, 0.6)
        top = z + high * 0.92
        c.lathe(x, y, [(r * 0.8, top), (r * 0.7, top + tall * 0.24), (r * 0.95, top + tall * 0.29), (r * 0.95, top + tall * 0.33), (0, top + tall * 0.62)], IRON, BASALT, 8, flat=True, turn=a)
        for k in range(4):
            b = a + math.pi / 4 + k * math.pi / 2
            hook(c, [(*polar(r * 0.9, b, x, y), top - 4), (*polar(r * 1.7, b, x, y), top + tall * 0.16), (*polar(r * 1.5, b, x, y), top + tall * 0.38), (*polar(r * 0.7, b, x, y), top + tall * 0.54)], r * 0.13)
            c.window(*polar(r * 0.70, a + k * math.pi / 2, x, y), top + tall * 0.06, a + k * math.pi / 2, r * 0.22, tall * 0.13, color=FIRE, frame=0, out=1.8, pointed=True, glow=True)

    # On the brow the towers climb towards the middle, behind the crowned head.
    for k, x in enumerate(np.linspace(-560, 560, 11)):
        t = 1 - abs(x) / 640
        great(x, 560 + 60 * abs(x / 560) + (k % 2) * 46, 24 + 16 * t, 150 + 230 * t**1.4, SOUTH)
    line = np.array([(x, 548 + 52 * abs(x / 560)) for x in np.linspace(-590, 590, 70)])
    low = np.array([c.at(*p) for p in line])
    smoothed = np.convolve(np.pad(low, 5, mode="edge"), np.ones(11) / 11, "valid")
    c.wall(line, low - 30, smoothed + 60, 13, HEWN, BASALT, batter=0.12, merlons=9, tall=8)
    # Twelve stand round the shaft, away from the gate and the road.
    for b in np.linspace(math.pi * 0.93, math.pi * 2.07, 12):
        if away(b, SOUTH) > 0.15:
            x, y = polar(452, b)
            if min(math.dist((x, y), p[:2]) - p[2] * 1.4 for p in PITS) > 24:
                great(x, y, 19, 172 if away(b, SOUTH) < 0.6 else 205, b)
    # Halls of the garrison crowd under the walls of the hollow.
    taken = []
    for _ in range(900):
        b, q = rng.uniform(math.pi * 0.94, math.pi * 2.06), rng.uniform(540, 940)
        x, y = polar(q, b)
        if len(taken) > 105 or abs(x) < 150 or min(math.dist((x, y), p[:2]) - p[2] * 1.6 for p in PITS) < 22 or any(math.dist((x, y), p) < 46 for p in taken):
            continue
        near = [c.at(x + u, y + v) for u, v in ((16, 0), (-16, 0), (0, 16), (0, -16))]
        if np.ptp(near) > 22 or min(near) < -20:
            continue
        taken.append((x, y))
        z, l, w, h = min(near), rng.uniform(20, 38), rng.uniform(13, 20), rng.uniform(18, 46)
        c.box(x, y, b, l, w, z - 8, z + h, (IRON, HEWN)[rng.integers(2)], BASALT, taper=0.88)
        c.box(x, y, b, l * 0.8, w * 0.8, z + h, z + h + 1.2, SNOW, PLASTER)
        for p in c.corners(x, y, b, l * 0.82, w * 0.82):
            spike(c, *p, z + h - 1, 1.7, rng.uniform(9, 22), sides=4)
        for face, reach, span_ in ((b, l / 2, w), (b + math.pi, l / 2, w), (b - math.pi / 2, w / 2, l), (b + math.pi / 2, w / 2, l)):
            for v in (-0.22, 0.22):
                c.window(*polar(v * span_, face + math.pi / 2, *polar(reach * 0.96, face, x, y)), z + h * 0.35, face, 1.8, 7, color=FIRE if rng.random() < 0.6 else (0.006, 0.006, 0.008), frame=0, out=1.0, glow=True)


def yard(c):
    """Barracks, forges, engines and the host itself, between the wall and the shaft."""
    rng = np.random.default_rng(44)
    free = lambda x, y, r: math.hypot(x, y) > RIM + 62 + r and min(math.dist((x, y), p[:2]) - p[2] * 1.5 for p in PITS) > r
    for x, y in ((-120, -520), (120, -520), (-120, -610), (120, -610), (-225, -560), (225, -520), (-225, -470), (300, -440), (-340, -430), (-130, -900), (130, -900), (-130, -1010), (130, -1010), (-250, -1080), (250, -1080), (330, -1000)):
        if not free(x, y, 18):
            continue
        for i in range(18):
            for j in range(10):
                u, v = x + (i - 8.5) * 2.7 + rng.normal(0, 0.3), y + (j - 4.5) * 3.0 + rng.normal(0, 0.3)
                z = c.at(u, v)
                with c.spare(j % 2 == 1), c.grown(u, v, z, 1 / LAND):
                    soldier(c, u, v, z, SOUTH, rng)
        q = (x + 30, y - 16)
        z = c.at(*q)
        c.tube([(*q, z), (*q, z + 24)], 0.6, IRON, METAL, 5)
        both(c, np.array([[(q[0], q[1], z + 23), (q[0] + 5, q[1] + 1, z + 23), (q[0] + 10, q[1], z + 22)], [(q[0], q[1], z + 13), (q[0] + 5, q[1] - 1, z + 11), (q[0] + 10, q[1], z + 15)]]), (0.030, 0.026, 0.028), PLASTER)
    for x, y, a, l in ((-430, -330, 0.65, 62), (-480, -270, 0.65, 62), (430, -300, -0.6, 62), (480, -235, -0.6, 62), (-520, -120, 1.3, 54), (560, -90, -1.3, 54), (-590, -190, 1.0, 54), (640, -170, -1.1, 54), (-345, -590, 0.4, 46), (350, -560, -0.4, 46), (420, -900, -0.5, 62), (470, -1000, -0.5, 62), (-470, -960, 0.5, 62), (-430, -1050, 0.4, 62), (880, -760, -0.8, 54), (960, -640, -0.9, 54), (-1010, -640, 0.9, 54), (-1080, -520, 1.0, 54), (1180, -330, -1.2, 54), (-1240, -300, 1.2, 54)):
        if not free(x, y, 26):
            continue
        z = min(c.at(*p) for p in c.corners(x, y, a, l, 22))
        c.box(x, y, a, l, 22, z - 3, z + 11, HEWN, BASALT)
        c.swept(x, y, a, l, 22, z + 11, 15, color=(0.050, 0.047, 0.054), curl=1.4, finials=False, kind=BASALT, eaves=2)
        for t in np.linspace(-0.5, 0.5, 6):
            q = polar(t * l, a, x, y)
            for s in (-1, 1):
                p = polar(s * 13, a + math.pi / 2, *q)
                hook(c, [(*p, z), (*p, z + 13), (*q, z + 30 + 5 * (abs(t) > 0.45))], 1.2)
        for t in np.linspace(-0.4, 0.4, 5):
            for s in (-1, 1):
                q = polar(s * 11, a + math.pi / 2, *polar(t * l, a, x, y))
                c.window(*q, z + 3, a + s * math.pi / 2, 2.4, 4.5, color=FIRE, frame=0.4, glow=rng.random() < 0.7)
    # Forges with tall stacks.
    for x, y in ((-300, -500), (330, -640), (-640, -330), (690, -300), (-620, -980), (560, -1080), (1060, -470), (-1130, -760)):
        if not free(x, y, 16):
            continue
        z = c.at(x, y)
        c.lathe(x, y, [(17, z - 4), (14, z + 10), (9, z + 20), (5.5, z + 52), (7, z + 55), (5, z + 55)], IRON, BASALT, 8, flat=True)
        for k in range(4):
            c.window(*polar(14.6, k * TAU / 4 + 0.3, x, y), z + 0.5, k * TAU / 4 + 0.3, 7, 8, color=FIRE, frame=0.8, out=1.6, glow=True)
        c.flame(x, y, z + 53, 13, 6, 0.4)
        t = np.linspace(0, 1, 10)
        c.smoke(np.column_stack([x + 130 * t**1.4, y + 30 * t, z + 60 + 210 * t]), 6 + 24 * t, dense=0.42, each=4)
        for _ in range(14):
            u, v = polar(rng.uniform(18, 30), rng.uniform(0, TAU), x, y)
            c.box(u, v, rng.uniform(0, 3), rng.uniform(2, 5), rng.uniform(1, 3), c.at(u, v) - 1, c.at(u, v) + rng.uniform(1, 3), (0.13, 0.085, 0.05), TIMBER)
    for x, y in ((-52, -690), (56, -680), (190, -690), (-190, -690), (-70, -1180), (80, -1190), (200, -1190), (-200, -1190)):
        engine(c, x, y, c.at(x, y), SOUTH)


def engine(c, x, y, z, a):
    """A stone-thrower of iron and timber."""
    wood = (0.105, 0.072, 0.045)
    put = lambda u, v, h: (*polar(u, a, *polar(v, a + math.pi / 2, x, y)), z + h)
    for v in (-5, 5):
        c.tube([put(-12, v, 3), put(12, v, 3)], 1.1, wood, TIMBER, 4, flat=True)
        for u in (-8, 8):
            c.tube([put(u, v, 3), put(0, v, 17)], 0.9, wood, TIMBER, 4, flat=True)
            rim = np.linspace(0, TAU, 13)
            c.tube([put(u + 3 * math.cos(t), v * 1.35, 3 + 3 * math.sin(t)) for t in rim], 0.55, IRON, METAL, 4)
            for t in rim[:-1:2]:
                c.tube([put(u, v * 1.35, 3), put(u + 3 * math.cos(t), v * 1.35, 3 + 3 * math.sin(t))], 0.25, wood, TIMBER, 3)
    c.tube([put(0, -6, 17), put(0, 6, 17)], 1.0, IRON, METAL, 6)
    c.tube([put(10, 0, 9), put(0, 0, 17), put(-17, 0, 30)], 1.1, wood, TIMBER, 5, 0.6)
    c.blob(*put(10, 0, 8), 4.2, IRON, BASALT, 1, 0.12, 4, 7, base=-1)
    c.blob(*put(-17.5, 0, 31.5), 2.0, ROCK_, ROCK, 1, 0.2, 4, 7, base=-1)


def tackle(c):
    """Cages and cranes over the shaft."""
    rng = np.random.default_rng(45)
    for k, b in enumerate((-2.6, -2.05, -0.95, -0.42, 0.12, 2.95)):
        x, y = polar(RIM - 62, b)
        foot, drop = polar(RIM + 30, b), rng.uniform(70, 260)
        z = 58.0
        side = b + math.pi / 2
        for s in (-1, 1):
            c.tube([(*polar(s * 9, side, *foot), -2), (*polar(s * 2, side, *polar(RIM - 6, b)), z * 0.72), (*polar(s * 1.2, side, x, y), z)], 2.2, IRON, METAL, 5, 1.3, flat=True)
        c.tube([(*polar(RIM + 52, b), -2), (*polar(RIM - 6, b), z * 0.72)], 1.4, IRON, METAL, 4, flat=True)
        rim = np.linspace(0, TAU, 15)
        c.tube([(*polar(RIM - 6 + 7 * math.cos(t), b), z * 0.72 + 7 * math.sin(t)) for t in rim], 0.9, STEEL, METAL, 4)
        c.tube([(x, y, z), (x, y, z - drop)], 0.7, STEEL, METAL, 4)
        z -= drop
        for t in np.arange(8) * TAU / 8:
            c.tube([(x, y, z), (*polar(9, t, x, y), z - 8), (*polar(9.6, t, x, y), z - 26), (*polar(6, t, x, y), z - 32)], 0.7, IRON, METAL, 4, flat=True)
        for q, h in ((9.2, 9), (9.7, 20)):
            c.tube([(*polar(q, t, x, y), z - h) for t in np.linspace(0, TAU, 13)], 0.7, IRON, METAL, 4)
        c.lathe(x, y, [(0, z - 33), (8.6, z - 32), (8.6, z - 31), (0, z - 31)], IRON, METAL, 10)
        if k % 2 == 0:
            c.blob(x, y, z - 27, 4.5, FIRE, GLOW, 0.7, 0.2, 4, 8, base=-1)


def demon(c, x, y, z, a, h, rng):
    """A spirit of fire in a shape of darkness, with a whip of many thongs."""
    soot, ember = np.array((0.030, 0.026, 0.028)), (0.95, 0.27, 0.03)
    put = lambda u, v, q: (*polar(u * h, a, *polar(v * h, a + math.pi / 2, x, y)), z + q * h)
    for s in (-1, 1):
        c.tube([put(0.02, s * 0.10, 0.46), put(0.09, s * 0.14, 0.26), put(-0.03, s * 0.15, 0.10), put(0.05, s * 0.15, 0.0)], 0.075 * h, soot, BASALT, 7, 0.04 * h)
        arm = [put(0, s * 0.19, 0.78), put(0.04, s * 0.32, 0.62), put(0.20, s * 0.32, 0.56 if s > 0 else 0.74)]
        c.tube(arm, 0.060 * h, soot, BASALT, 7, 0.034 * h)
        hook(c, [put(0.06, s * 0.055, 1.01), put(0.05, s * 0.16, 1.05), put(0.11, s * 0.17, 1.17)], 0.026 * h, IRON)
        c.blob(*put(0.150, s * 0.036, 0.970), 0.013 * h, ember, GLOW, 0.7, 0, 3, 6, base=-1)
        for k in range(3):
            spike(c, *put(-0.02, s * (0.17 + 0.04 * k), 0)[:2], z + (0.84 - 0.05 * k) * h, 0.022 * h, 0.13 * h, sides=4)
    c.lathe(x, y, [(0.10 * h, z + 0.42 * h), (0.13 * h, z + 0.52 * h), (0.17 * h, z + 0.70 * h), (0.19 * h, z + 0.80 * h), (0.08 * h, z + 0.88 * h), (0, z + 0.90 * h)], soot, BASALT, 9)
    c.blob(*put(0.07, 0, 0.95), 0.085 * h, soot, BASALT, 1.15, 0.05, 6, 10, base=-1)
    loft(c, *put(0, 0, 0), a, h, [(0.10, 0.95, 0.060, 0.050), (0.17, 0.92, 0.045, 0.036), (0.22, 0.90, 0.026, 0.020)], soot, 8)
    # Shadow spreads behind it like two wide wings.
    for s in (-1, 1):
        ribs = [np.array(spline([put(-0.06, s * 0.10, 0.80), put(-0.16, s * (0.20 + 0.12 * k), 1.36 - 0.13 * k), put(-0.26, s * (0.34 + 0.17 * k), 1.12 - 0.27 * k), put(-0.30, s * (0.36 + 0.12 * k), 0.70 - 0.21 * k)], 0.22 * h)) for k in range(4)]
        n = min(len(q) for q in ribs)
        ribs = [q[np.linspace(0, len(q) - 1, n).round().astype(int)] for q in ribs]
        for q in ribs:
            c.tube(q, 0.016 * h, soot, BASALT, 5, 0.004 * h)
        both(c, np.stack(ribs), soot * 0.8, PLASTER)
    # Fire shows through the breast and streams from the shoulders.
    for k in range(5):
        c.tube([put(0.165, -0.10 + 0.05 * k, 0.60 + 0.03 * (k % 2)), put(0.195, -0.08 + 0.04 * k, 0.70), put(0.165, -0.12 + 0.06 * k, 0.79)], 0.008 * h, ember, GLOW, 3, 0.004 * h)
    for u, v, q, big in ((-0.13, 0, 0.84, 0.36), (-0.14, 0.15, 0.78, 0.25), (-0.14, -0.15, 0.78, 0.25), (-0.16, 0.05, 0.56, 0.3), (0.02, 0.16, 0, 0.10), (0.02, -0.16, 0, 0.10)):
        c.flame(*put(u, v, q), big * h, 6, 0.45)
    t = np.linspace(0, 1, 9)
    c.smoke(np.array([put(-0.22 - 0.25 * k, 0.1 * math.sin(5 * k), 0.75 + 0.9 * k) for k in t]), (0.16 + 0.22 * t) * h, tone=(0.030, 0.024, 0.022), dense=0.4, each=4)
    hand = np.array(put(0.20, -0.32, 0.74))
    for k in range(5):
        far = np.array(put(0.62 + 0.10 * k, -0.42 - 0.10 * k, 0.03))
        c.tube(spline([hand, (hand * 0.55 + far * 0.45) + (0, 0, (0.30 + 0.05 * k) * h), far + (0, 0, 0.12 * h), far + (rng.normal(0, 0.05 * h), rng.normal(0, 0.05 * h), 0)], 0.1 * h), 0.012 * h, ember, GLOW, 4, 0.004 * h)
    hand = np.array(put(0.20, 0.32, 0.56))
    c.tube([hand - (0, 0, 0.05 * h), hand + np.array(put(0.10, 0.02, 0.44)) - (x, y, z)], 0.026 * h, (0.98, 0.42, 0.06), GLOW, 5, 0.003 * h)


def outworks(c):
    """A curtain across the mouth of the hollow, for the long siege."""
    for s in (-1, 1):
        path = spline([(s * 60, -760), (s * 210, -735), (s * 400, -640), (s * 640, -470), (s * 860, -200), (s * 960, 90)], 17)
        line = path if s > 0 else path[::-1]
        low = np.array([c.at(*p) for p in line])
        smoothed = np.convolve(np.pad(low, 6, mode="edge"), np.ones(13) / 13, "valid")
        c.wall(line, low - 16, smoothed + 44, 13, HEWN, BASALT, batter=0.12, merlons=9, tall=8)
        for k in range(0, len(path), 9):
            x, y = path[k]
            bastion(c, x, y, SOUTH + s * 0.5, c.at(x, y) - 14, 17 if k else 25, 92 if k else 150, 5, 0.5)
        for k in range(4, len(path), 5):
            d = path[min(k + 1, len(path) - 1)] - path[k - 1]
            a = math.atan2(d[1], d[0]) - s * math.pi / 2
            p = np.array([*polar(8, a, *path[k]), smoothed[k if s > 0 else len(path) - 1 - k] + 30])
            hook(c, [p, p + (*polar(14, a), 4), p + (*polar(20, a), 18)], 2.2)
        basket(c, s * 34, -792, 1.6)
    # The leaves of the outer gate stand open.
    for s in (-1, 1):
        c.box(s * 38, -792, math.pi / 2 - s * 0.25, 40, 4, -6, 74, (0.075, 0.078, 0.088), METAL)
    c.box(0, -760, 0, 96, 12, 84, 104, IRON, BASALT)
    for x in np.linspace(-44, 44, 9):
        spike(c, x, -760, 103, 3.4, 26 + 22 * (1 - abs(x) / 50), sides=4)
        c.tube([(x, -764, 86), (x, -764, 58)], 1.5, STEEL, METAL, 4, 0.2, flat=True)
    # Stakes of iron in the snow before the wall.
    for _ in range(170):
        x, y = c.rng.uniform(-760, 760), c.rng.uniform(-1050, -800)
        if abs(x) > 46 and min(math.dist((x, y), p[:2]) - p[2] for p in PITS) > 6:
            z = c.at(x, y)
            c.tube([(x, y + 4, z - 2), (x, y - 5, z + c.rng.uniform(8, 15))], 0.9, IRON, METAL, 4, 0.05, flat=True)


# After the siege


def after(c):
    """The gates broken and the halls unroofed, after the Valar had taken the place."""
    X, Y = AFTER
    noise, rng = c.noise, np.random.default_rng(31)
    own_height, own_at, bed = c.height, c.at, c.bed

    def land(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        u, v = x - X, y - Y
        wild = noise.broken(x, y, 150, 5)
        z = 5 * noise.soft(x, y, 90) + 13 * np.maximum(0, wild - 0.5)
        # The cliff has slid down over the gate; a breach runs back through it.
        wall = 150 * smooth(40, 210, v + 60 * noise(x, y, 170)) * (0.35 + 1.05 * wild)
        breach = np.hypot((u - 8) / 118, (v - 130) / 210)
        z = z + wall * smooth(0.75, 1.45, breach + 0.14 * noise(x, y, 50))
        z = z - 46 * smooth(1.05, 0.55, breach + 0.10 * noise(x, y, 40))
        return z * smooth(690, 520, np.hypot(u, v)) - 60 * smooth(560, 690, np.hypot(u, v))

    def extra(x, y, z, slope):
        yield smooth(0.75, 0.4, slope), np.multiply(SNOW, 0.8), PLASTER
        # Ash and trodden mud over the snow.
        yield smooth(-0.15, 0.35, noise(x, y, 60)) * 0.8 * smooth(0.6, 0.3, slope), (0.105, 0.098, 0.100), BASALT
        yield smooth(330, 120, np.hypot(x - X, y - Y)) * 0.85 * smooth(0.6, 0.3, slope), (0.085, 0.080, 0.085), BASALT
        yield smooth(-8, -40, z) * 0.9, (0.15, 0.14, 0.15), PAVING

    grid = np.arange(-690, 691, 11.0)
    c.ground(X + grid, Y + grid, land, c.land(SNOW, ROCK_, snow=80, steep=(0.6, 1.0), extra=extra), skip=lambda x, y: np.hypot(x - X, y - Y) > 680)
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    at = lambda u, v: c.at(X + u, Y + v)
    # One tower of the gate still stands, cloven; the other is a stump.
    for s, tall, r in ((-1, 142, 27), (1, 58, 28)):
        a = np.linspace(0, TAU, 17)
        z0 = at(s * 92, -6) - 14
        edge = tall * (1 + 0.17 * np.sin(a * 2 + s) + 0.13 * np.cos(a * 5) + 0.06 * np.sin(a * 8)) * (1 if s < 0 else 0.8)
        rows = [np.column_stack([X + s * 92 + q * r * np.cos(a), Y - 6 + q * r * np.sin(a), z0 + t * edge]) for t, q in ((0, 1.25), (0.2, 1.0), (0.6, 0.95), (1, 0.92))]
        shell = np.stack(rows)
        c.surface(shell, RUST, BASALT, True, flat=True)
        c.surface(shell[:, ::-1] * (1, 1, 1) + (0, 0, -0.4), (0.05, 0.047, 0.052), BASALT, True, flat=True)
        c.lathe(X + s * 92, Y - 6, [(r * 0.9, z0 + tall * 0.42), (0, z0 + tall * 0.42)], BROKEN, ROCK, 10)
    # The frame of the gate, with its head thrown down.
    for s in (-1, 1):
        for k in range(3):
            high = (118 if s < 0 else 66) - 16 * k
            c.box(X + s * (46 + 11 * k), Y - 4 - 6 * k, 0, 11, 12, -18, high, (RUST, BROKEN)[k % 2], BASALT, taper=0.9)
    # The leaves lie where the Valar cast them.
    leaf(c, X - 34, Y - 96, 0.5, at(-34, -96) + 5, 0.16)
    leaf(c, X + 58, Y - 60, 2.5, at(58, -60) + 13, 0.42)
    # Halls without roofs: rows of pillars go back into the breach, broken at any height.
    for k in range(9):
        for s in (-1, 1):
            for lane in (28, 62):
                x, y = X + s * lane, Y + 36 + 27 * k
                z = c.at(x, y) - 4
                h = rng.uniform(12, 88) if rng.random() < 0.8 else 5
                c.lathe(x, y, [(8, z), (5.4, z + 5), (4.8, z + h * 0.6), (4.7, z + h), (rng.uniform(0, 3), z + h + rng.uniform(0, 6))], BROKEN, BASALT, 9, flat=True, turn=rng.uniform(0, 1))
                if rng.random() < 0.6:
                    q = np.array(polar(rng.uniform(12, 20), rng.uniform(0, TAU), x, y))
                    d = np.array(polar(rng.uniform(9, 15), rng.uniform(0, TAU)))
                    c.tube([(*(q - d), c.at(*(q - d)) + 3), (*(q + d), c.at(*(q + d)) + 3.5)], 4.8, BROKEN, BASALT, 9, flat=True)
    # Ribs of the vault still arch on one side.
    for k in range(6):
        y = Y + 50 + 40 * k
        z = c.at(X - 96, y)
        hook(c, [(X - 98, y, z - 10), (X - 100, y, 62), (X - 78, y, 104), (X - 46 + 6 * (k % 3), y, 122)], 5.5, BROKEN)
    # Walls of the inner chambers.
    for _ in range(44):
        # Only on the floor of the breach.
        u, v = rng.uniform(-105, 120), rng.uniform(40, 300)
        if at(u, v) > 6:
            continue
        c.ruin(X + u, Y + v, rng.uniform(0, math.pi), rng.uniform(18, 44), rng.uniform(12, 26), at(u, v) - 2, rng.uniform(8, 30), BROKEN, rubble=5)
    for _ in range(620):
        b, q = rng.uniform(0, TAU), 460 * math.sqrt(rng.random())
        x, y = polar(q, b, X, Y)
        near = math.exp(-(((x - X) / 170) ** 2) - ((y - Y + 10) / 120) ** 2)
        if rng.random() > 0.25 + near:
            continue
        r = rng.uniform(1.5, 6) + 11 * near * rng.random() ** 2
        if rng.random() < 0.5:
            c.box(x, y, b, r * 1.8, r * 1.1, c.at(x, y) - r * 0.6, c.at(x, y) + r * 0.7, c.tint(BROKEN, 0.2), BASALT)
        else:
            c.boulder(x, y, r, color=ROCK_)
    for u, v, q in ((-170, -150, 13), (210, -110, 11), (4, 62, 9), (-44, 150, 12), (46, 215, 14), (6, 290, 13)):
        z = at(u, v)
        c.lathe(X + u, Y + v, [(q, z + 0.8), (0, z + 1.4)], FIRE, GLOW, 11)
        for k in range(3):
            c.flame(*polar(q * 0.5, k * 2.1 + u, X + u, Y + v), z, q * rng.uniform(0.7, 1.2), 5, 0.35)
        t = np.linspace(0, 1, 11)
        c.smoke(np.column_stack([X + u + 230 * t**1.5, Y + v + 110 * t, z + q + 260 * t]), q * (0.5 + 1.5 * t), dense=0.38, each=4)
    chain(c, (X - 92, Y - 34, 96), (X + 10, Y - 120, at(10, -120) + 3), 11)
    c.height, c.at, c.bed = own_height, own_at, bed


def leaf(c, x, y, a, z, tilt):
    """A fallen leaf of the gate."""
    d, s = np.array([*polar(1, a), 0]), np.array([*polar(math.cos(tilt), a + math.pi / 2), math.sin(tilt)])
    n = np.cross(d, s)
    m = np.array([x, y, z])
    corner = lambda u, v, w: m + d * u + s * v + n * w
    for w0, w1, u0, u1, v0, v1, tone in ((-2.5, 2.5, -54, 54, -17, 17, (0.075, 0.078, 0.088)), *((2.5, 4, u, u + 5, -17, 17, STEEL) for u in range(-48, 50, 19))):
        p = [corner(u, v, w) for w in (w0, w1) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
        c.quads([[p[4], p[5], p[6], p[7]], [p[3], p[2], p[1], p[0]], [p[0], p[1], p[5], p[4]], [p[1], p[2], p[6], p[5]], [p[2], p[3], p[7], p[6]], [p[3], p[0], p[4], p[7]]], tone, METAL)


# The uttermost pit


def uttermost(c):
    """The round hall at the bottom: a seat of rock over a well of darkness, ice above, fire below."""
    X, Y = DEEP
    rng = np.random.default_rng(12)
    R, H = 84.0, 74.0
    a = np.linspace(0, TAU, 73)
    noise = c.noise
    ring = lambda r, z: np.column_stack([X + r * np.cos(a), Y + r * np.sin(a), np.broadcast_to(z, len(a))])
    # Raw rock walls, seen from within.
    rows = []
    for t in np.linspace(0, 1, 12):
        q = R + 5 * noise(np.cos(a) * 70, np.sin(a) * 70 + t * 60, 22) - 9 * t**2
        q[-1] = q[0]
        rows.append(np.column_stack([X + q * np.cos(a), Y + q * np.sin(a), np.full(73, -2 + (H + 2) * t)]))
    c.surface(np.stack(rows)[:, ::-1], (0.115, 0.118, 0.13), ROCK, True)
    # Floor in three rings, with a moat of fire and the well in the middle.
    for r0, r1, z in ((86, 60, 0.0), (47, 17, 1.2)):
        c.surface(np.stack([ring(r0, z), ring(r1, z)]), (0.14, 0.14, 0.15), PAVING, True, flat=True)
    c.surface(np.stack([ring(60, 0), ring(60, -9)])[:, ::-1][::-1], (0.24, 0.09, 0.045), ROCK, True)
    c.surface(np.stack([ring(47, -9), ring(47, 1.2)]), (0.24, 0.09, 0.045), ROCK, True)
    c.surface(np.stack([ring(60, -7), ring(47, -7)]), FIRE, GLOW, True, flat=True)
    c.surface(np.stack([ring(17, -60), ring(17, 1.2)])[:, ::-1], (0.03, 0.03, 0.035), ROCK, True)
    c.lathe(X, Y, [(17, -40), (0, -40)], (0.004, 0.004, 0.006), BASALT, 24)
    for _ in range(40):
        b = rng.uniform(0, TAU)
        c.blob(*polar(rng.uniform(49, 58), b, X, Y), -7.2, rng.uniform(1, 3), (0.035, 0.024, 0.02), ROCK, 0.2, 0.3, 2, 6, base=0)
    for r in (18.2, 46.2, 61):
        c.lathe(X, Y, [(r + 0.8, 0), (r + 0.8, 2.4 if r < 60 else 1.4), (r - 0.8, 2.4 if r < 60 else 1.4), (r - 0.8, 0)], IRON, BASALT, 60, flat=True)
        for k in range(int(r * 1.1)):
            spike(c, *polar(r, k * TAU / int(r * 1.1), X, Y), 1.4, 0.45, 3.0, sides=4)
    for b in (SOUTH, SOUTH + 2.1, SOUTH - 2.1):
        p, q = polar(63, b, X, Y), polar(44, b, X, Y)
        c.bridge((*p, 1.5), (*q, 1.5), 9, 1.2, HEWN, arches=1, rise=1.4, parapet=1.2, foot=-8, pier=1, kind=BASALT)
    # Great ribs like the bones of a beast rise from the wall and close above.
    for k in range(12):
        b = (k + 0.5) * TAU / 12
        if away(b, SOUTH) < 0.6:
            # Broken off, so that the eye can see in.
            hook(c, [(*polar(74, b, X, Y), -2), (*polar(72.5, b, X, Y), 9), (*polar(71, b, X, Y), 17)], 5.2, (0.088, 0.085, 0.10))
            continue
        hook(c, [(*polar(74, b, X, Y), -2), (*polar(71, b, X, Y), 30), (*polar(62, b, X, Y), 56), (*polar(36, b, X, Y), 76), (*polar(22, b, X, Y), 80)], 5.2, (0.088, 0.09, 0.10))
        for t, z in ((72, 12), (69, 30), (64, 46)):
            for d in (-1, 1):
                p = np.array([*polar(t, b, X, Y), z])
                side = np.array([*polar(1, b + d * math.pi / 2), 0.5])
                c.tube([p, p + side * 4, p + side * 7.5 + (0, 0, 2)], 1.1, IRON, BASALT, 4, 0.05, flat=True)
        basket(c, *polar(66, b, X, Y), 0.42, 0)
        # Cells behind bars between the ribs.
        m = b + TAU / 24
        if away(m, SOUTH) > 0.2 and away(m, math.pi / 2) > 0.2:
            p = polar(80.5, m, X, Y)
            lit = k % 3 == 0
            c.window(*p, 1, m + math.pi, 13, 21, color=FIRE if lit else (0.006, 0.006, 0.008), frame=1.4, out=3.6, pointed=True, glow=lit)
            for u in np.linspace(-5.5, 5.5, 8):
                g = polar(76.2, m, X, Y)
                c.box(*polar(u, m + math.pi / 2, *g), m, 0.6, 0.6, 0, 19 - abs(u) * 1.3, STEEL, METAL)
    # Ice has come down the shafts and frozen in the shape of its fall.
    for _ in range(150):
        b, r = rng.uniform(-0.2, math.pi + 0.2), 79 - 9 * rng.random() ** 2
        h = rng.uniform(4, 22)
        p = polar(r, b, X, Y)
        c.lathe(*p, [(0, H - 6 - h), (0.5 + h * 0.05, H - 2)], ICE, PLASTER, 5)
    seat(c, X, Y + 33)
    for s in (-1, 1):
        demon(c, X + s * 31, Y + 24, 1.2, SOUTH - s * 0.35, 19, rng)
    # Chains cross the hall over the well.
    for b in (0.3, 1.9, 3.5, 5.0):
        chain(c, (*polar(68, b, X, Y), 52), (*polar(68, b + 2.6, X, Y), 48), 5.5)


def seat(c, x, y):
    """The seat of Melkor, hewn from one crag, with its back to the north."""
    stone = (0.12, 0.122, 0.135)
    for k in range(7):
        c.prism([polar((14.5 - 1.15 * k) * (1 + 0.05 * math.sin(3 * b + k)), b, x, y) for b in np.arange(11) * TAU / 11], 0, 1.4 * (k + 1), stone, BASALT, top_kind=PAVING)
    z = 9.8
    c.box(x, y - 0.5, 0, 9.5, 7, z, z + 5, IRON, BASALT, top_color=(0.045, 0.045, 0.05))
    for k in range(11):
        s = (k - 5) / 5
        tall = 47 - 24 * abs(s) ** 1.2
        base = np.array([x + 5.6 * s, y + 4, z])
        tip = np.array([x + 17 * s, y + 6.5 - 5 * abs(s), z + tall])
        c.tube([base, base + (tip - base) * 0.5 + (0, 1.4, 0), tip], 1.7, IRON if k % 2 else (0.16, 0.24, 0.30), BASALT if k % 2 else PLASTER, 5, 0.06, flat=True)
    for d in (-1, 1):
        c.box(x + d * 6, y - 1, 0, 2.2, 8, z, z + 9, IRON, BASALT)
        hook(c, [(x + d * 6, y - 4.6, z + 8.6), (x + d * 6.8, y - 7.6, z + 10.4), (x + d * 6.4, y - 8.4, z + 14)], 1.0)
        basket(c, x + d * 19, y - 12, 0.55, 1.2)
