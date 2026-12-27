"""Elvish building parts: ivory stone, leaf-shaped arches, sweeping roofs with raised corners.

Every function takes the city first. Angles name the direction that a face looks to.
"""

import math

import numpy as np

from kit import *

IVORY = (0.63, 0.595, 0.515)
TEAL = (0.09, 0.165, 0.17)
GILT = (0.62, 0.42, 0.14)


def lancet(half, n=4):
    """Half of a pointed arch as (offset, height) pairs, from its foot to its tip."""
    t = np.linspace(0, math.pi / 3, n + 1)
    return [(2 * half * math.cos(q) - half, 2 * half * math.sin(q)) for q in t]


def slab(c, x, y, z, a, rows, depth, color=IVORY, kind=PLASTER):
    """An upright panel with mirrored sides, given as (half width, height) from its foot up."""
    s, k = math.sin(a), math.cos(a)
    at = lambda u, v, h: (x + v * k - u * s, y + v * s + u * k, z + h)
    d = depth / 2
    strip = lambda p, q: c.surface(np.array([[at(*p(w), h), at(*q(w), h)] for w, h in rows]), color, kind, flat=True)
    strip(lambda w: (-w, d), lambda w: (w, d))
    strip(lambda w: (w, -d), lambda w: (-w, -d))
    strip(lambda w: (w, d), lambda w: (w, -d))
    strip(lambda w: (-w, -d), lambda w: (-w, d))


def leaf(w, h):
    """The outline of a leaf standing on its stalk."""
    return [(w * r, h * t) for r, t in ((0.42, 0), (0.80, 0.13), (0.98, 0.28), (0.94, 0.42), (0.70, 0.60), (0.40, 0.76), (0.16, 0.89), (0.0, 1))]


def arcade(c, path, z, bay, height, r, color=IVORY, beam=0.6, depth=0.45, sides=6, posts=True):
    """Slender columns that carry pointed arches under a beam."""
    p = np.asarray(path, float)[:, :2]
    for k, (a, b) in enumerate(zip(p, p[1:])):
        run = np.hypot(*(b - a))
        n = max(1, round(run / bay))
        d = (b - a) / run
        out = np.array([d[1], -d[0]]) * depth / 2
        step = run / n
        half = step / 2 - r
        curve = lancet(half, 3)
        foot = height - curve[-1][1] * 0.92
        edge = [(-step / 2, foot), *((-u, foot + 0.92 * v) for u, v in curve), *((u, foot + 0.92 * v) for u, v in curve[-2::-1]), (step / 2, foot)]
        for i in range(n):
            m = a + d * (i + 0.5) * step
            line = np.array([m + d * u for u, _ in edge])
            low = np.array([v for _, v in edge]) + z
            row = lambda side, h: np.column_stack([line + out * side, np.broadcast_to(h, len(line))])
            top = z + height + beam
            c.surface(np.stack([row(1, low), row(1, top)]), color, PLASTER, flat=True)
            c.surface(np.stack([row(-1, low), row(-1, top)])[:, ::-1], color, PLASTER, flat=True)
            c.surface(np.stack([row(-1, low), row(1, low)]), color, PLASTER, flat=True)
        if posts:
            for i in range(n + (k == len(p) - 2)):
                q = a + d * i * step
                c.lathe(*q, [(r * 1.7, z), (r * 1.1, z + r * 1.6), (r * 0.85, z + foot * 0.7), (r * 1.5, z + foot + 0.05)], color, PLASTER, sides)


def roof(c, x, y, a, l, w, z, rise, color=TEAL, eaves=1.0, hip=0.6, curl=1.7, lift=0.35, trim=IVORY, steps=5, crest=True, across=6):
    """A steep hipped roof: slopes hollow like a sail, corners raised, pale ribs along the hips."""
    s, k = math.sin(a), math.cos(a)
    L, W = l / 2 + eaves, w / 2 + eaves
    color = c.tint(color, 0.1)
    lift = lift * W
    t = np.linspace(0, 1, steps + 1)
    side = np.linspace(-1, 1, across + 1)
    put = lambda u, v, h: np.stack(np.broadcast_arrays(x + u * k - v * s, y + u * s + v * k, h), -1)
    height = lambda q, e: z + rise * q**curl + lift * (1 - q) ** 3 * np.abs(e) ** 3
    T, E = t[:, None], side[None]
    p, q, h = L - hip * W * T, W * (1 - T), height(T, E)
    for sheet in (put(p * E, -q, h), put(p, q * E, h), put(-p * E, q, h), put(-p, -q * E, h)):
        c.surface(sheet, color, TILES)
        # A pale board follows the eaves, seen from outside and from below.
        rim = sheet[0]
        c.surface(np.stack([rim - (0, 0, 0.28), rim + (0, 0, 0.05)]), trim, PLASTER)
        middle = np.array([x, y, 0]) * (1, 1, 0) + (rim - (x, y, 0)) * (0.8, 0.8, 0) + (0, 0, z - 0.1)
        c.surface(np.stack([middle, rim - (0, 0, 0.28)]), np.asarray(OAK) * 1.6, TIMBER)
    r = 0.05 + 0.012 * W
    for i in (-1, 1):
        for j in (-1, 1):
            c.tube(put(i * (L - hip * W * t), j * W * (1 - t), height(t, 1) + 0.06), r, trim, PLASTER, 3, flat=True)
    if hip * W < L - 0.2:
        c.tube(put(np.linspace(-1, 1, 3) * (L - hip * W), np.zeros(3), z + rise + 0.08), r, trim, PLASTER, 4, flat=True)
    if crest:
        for i in {-1, 1} if hip * W < L - 0.2 else {1}:
            finial(c, *put(i * (L - hip * W), 0.0, z + rise)[:2], z + rise, 0.7 + 0.16 * W)


def finial(c, x, y, z, h):
    """A gilded bud on a long stem."""
    c.lathe(x, y, [(0.13 * h, z - 0.2 * h), (0.05 * h, z + 0.4 * h), (0.12 * h, z + 0.62 * h), (0.045 * h, z + 0.9 * h), (0, z + 1.9 * h)], GILT, METAL, 6)


def gable(c, x, y, z, a, w, h, color=IVORY, door=False, glow=False):
    """A tall leaf-shaped front with one pointed window or door."""
    slab(c, x, y, z, a, [(w / 2, 0), (w / 2, h * 0.52), (w * 0.44, h * 0.62), (w * 0.27, h * 0.76), (w * 0.10, h * 0.89), (0, h)], 0.7, color)
    spot = polar(0.35, a, x, y)
    if door:
        c.window(*spot, z, a, w * 0.42, h * 0.5, color=(0.14, 0.09, 0.05), frame=0.24, pointed=True)
        c.window(*spot, z + h * 0.58, a, w * 0.2, w * 0.2, frame=0.16, round=True)
    else:
        c.window(*spot, z + h * 0.1, a, w * 0.42, h * 0.55, frame=0.24, pointed=True, glow=glow, color=(0.5, 0.28, 0.08) if glow else None)
    finial(c, x, y, z + h, 0.10 * h)


def hall(c, x, y, a, l, w, z, h, tiles=TEAL, color=IVORY, rise=None, porch=2.6, plinth=1.0, bay=3.6, fronts=True):
    """Tall pointed windows behind an open arcade, under a two-tiered roof with leaf-shaped gables."""
    rise = w * 0.9 if rise is None else rise
    c.box(x, y, a, l + 2 * porch + 1, w + 2 * porch + 1, z - 5, z + plinth, (0.52, 0.50, 0.44), ASHLAR, top_kind=PAVING)
    z += plinth
    up = h + rise * 0.16 if porch else h
    c.box(x, y, a, l, w, z, z + up, color, PLASTER, top=False)
    for n, (off, run) in enumerate(((w / 2, l), (l / 2, w), (w / 2, l), (l / 2, w))):
        face = a - math.pi / 2 + n * math.pi / 2
        count = max(1, round(run / bay))
        for k in range(count):
            v = (k + 0.5) * run / count - run / 2
            spot = polar(off, face, *polar(v, face + math.pi / 2, x, y))
            if k == count // 2 and n % 2 == 0:
                c.window(*spot, z, face, min(2.6, bay * 0.62), h * 0.76, color=(0.15, 0.09, 0.045), frame=0.25, pointed=True)
            else:
                c.window(*spot, z + h * 0.12, face, min(1.8, bay * 0.46), h * 0.70, frame=0.2, pointed=True)
        if fronts and (n % 2 == 0 or run > 9):
            # The front rises through the upper roof.
            width = min(run * 0.3, w * 0.42)
            gable(c, *polar(off + 0.3, face, x, y), z + h * 0.92, face, width, rise * 0.95 if n % 2 == 0 else rise * 0.8, color)
    if porch:
        p = c.corners(x, y, a, l + 2 * porch, w + 2 * porch)
        arcade(c, [*p, p[0]], z, bay, h * 0.72, 0.2, color)
        skirt(c, x, y, a, l, w, porch, z + h * 0.72 + 0.6, z + h * 1.0, tiles)
    roof(c, x, y, a, l, w, z + up, rise, tiles, 0.9 + 0.04 * w, trim=color)


def house(c, x, y, a, l, w, z, h, tiles=TEAL, color=IVORY, lit=None):
    """A plain dwelling: pointed windows, one leaf-shaped gable over the door, a sweeping roof.

    With a colour in `lit` two windows of three shine by night.
    """
    c.box(x, y, a, l, w, z, z + h, c.tint(color, 0.08), PLASTER, top=False)
    for n, (off, run) in enumerate(((w / 2, l), (l / 2, w), (w / 2, l), (l / 2, w))):
        face = a - math.pi / 2 + n * math.pi / 2
        count = max(1, round(run / 3.4))
        for k in range(count):
            spot = polar(off, face, *polar((k + 0.5) * run / count - run / 2, face + math.pi / 2, x, y))
            door = k == count // 2 and n % 2 == 0
            glow = lit is not None and not door and (n + k) % 3 > 0
            c.window(*spot, z + (0 if door else h * 0.2), face, 1.4 if door else 1.2, h * 0.55, color=(0.12, 0.10, 0.08) if door else lit if glow else None, frame=0.17, pointed=True, glow=glow)
    gable(c, *polar(w / 2 + 0.2, a - math.pi / 2, x, y), z + h * 0.8, a - math.pi / 2, w * 0.4, w * 0.75, color)
    roof(c, x, y, a, l, w, z + h, w * 0.85, tiles, 0.9, trim=color, steps=3, across=4)


def curtain(c, path, z0, z1, thick, color=IVORY, bay=9.0):
    """A smooth white wall with tall blind arches and a crest of stone leaves. Its outer face is to the right."""
    p = np.asarray(path, float)[:, :2]
    c.wall(p, z0, z1, thick, color, batter=0.03, merlons=0)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    d = np.gradient(p, axis=0)
    low, high = (np.broadcast_to(np.asarray(v, float), len(p)) for v in (z0, z1))
    get = lambda s, v: np.interp(s, length, v)
    put = lambda s, off: polar(off, math.atan2(get(s, d[:, 1]), get(s, d[:, 0])) - math.pi / 2, get(s, p[:, 0]), get(s, p[:, 1]))
    turn = lambda s: math.atan2(get(s, d[:, 1]), get(s, d[:, 0])) - math.pi / 2
    n = max(1, round(length[-1] / bay))
    for k in range(n):
        s = (k + 0.5) * length[-1] / n
        tall = get(s, high) - get(s, low)
        w = min(bay * 0.52, 9.5)
        slope = 0.03 * tall * 0.55
        c.window(*put(s, thick / 2 + slope), get(s, low) + tall * 0.42, turn(s), w, min(tall * 0.48, 24), color=np.asarray(color) * 0.72, frame=0.17, out=0.25, pointed=True)
    m = max(1, round(length[-1] / (bay / 3)))
    w, tall = bay / 9, bay / 3.6
    # The crest of a long wall is seen from afar, so its leaves have fewer corners.
    crest = leaf(w, tall)[1::2] + [(0.0, tall)] if bay < 12 else [(w * 0.9, 0.0), (w * 0.8, tall * 0.5), (0.0, tall)]
    for k in range(m):
        s = (k + 0.5) * length[-1] / m
        slab(c, *put(s, thick / 2 + 0.05), get(s, high) + 0.9, turn(s), crest, 0.5, color)


def skirt(c, x, y, a, l, w, porch, low, high, color):
    """The lower roof over a porch, ending at the wall."""
    outer, inner = (c.corners(x, y, a, l + 2 * d, w + 2 * d) for d in (porch + 0.7, 0))
    for k in range(4):
        t = np.linspace(0, 1, 7)[:, None]
        far, near = (p[k] + (p[(k + 1) % 4] - p[k]) * t for p in (outer, inner))
        rise = 0.6 * np.abs(2 * t[:, 0] - 1) ** 4
        rows = [np.column_stack([far + (near - far) * q, low + (high - low) * q**1.4 + rise * (1 - q) ** 2]) for q in (0, 0.5, 1)]
        c.surface(np.stack(rows), c.tint(color, 0.08), TILES)
        c.surface(np.stack([rows[0] - (0, 0, 0.25), rows[0] + (0, 0, 0.04)]), IVORY, PLASTER)
        c.surface(np.stack([np.column_stack([near, 0 * rise + low]), rows[0] - (0, 0, 0.25)]), np.asarray(OAK) * 1.6, TIMBER)
        c.tube([rows[i][0] + (0, 0, 0.05) for i in range(3)], 0.13, IVORY, PLASTER, 4, flat=True)


def spire(c, x, y, z, r, color=TEAL, steep=4.6, sides=16, petals=8, trim=IVORY):
    """A hollow-sided pointed roof with leaves of stone standing round its foot."""
    h = r * steep
    c.lathe(x, y, [(r * 0.9, z - r * 0.12), (r * 1.18, z)], trim, PLASTER, sides)
    line = [(1.18, 0), (0.86, 0.07), (0.60, 0.19), (0.38, 0.36), (0.20, 0.60), (0.07, 0.85), (0.02, 1)]
    c.lathe(x, y, [(r * u, z + h * v) for u, v in line], c.tint(color, 0.08), TILES, sides)
    for k in range(petals):
        a = k * TAU / petals
        slab(c, *polar(r * 1.0, a, x, y), z - r * 0.08, a, leaf(r * 0.25, r * 1.15), r * 0.07, trim)
    finial(c, x, y, z + h, r * 0.5)


def tower(c, x, y, z, r, h, color=IVORY, tiles=TEAL, sides=12, fins=6, steep=4.6, lamp=False, bell=False, levels=3, foot=4):
    """A slender tower that grows from its fins, opens in a gallery of arches and ends in a spire."""
    c.lathe(x, y, [(r * 1.5, z - foot), (r * 1.42, z), (r * 1.12, z + h * 0.13), (r * 0.97, z + h * 0.34), (r * 0.86, z + h)], color, ASHLAR, sides)
    for k in range(fins):
        a = k * TAU / fins
        t = np.linspace(0, 1, 7)
        bend = r * (2.1 - 1.2 * np.sin(t * math.pi / 2) ** 0.8)
        c.tube(np.column_stack([x + bend * math.cos(a), y + bend * math.sin(a), z - 1 + (h * 0.62) * t**1.5]), r * 0.2, color, PLASTER, 5, r1=r * 0.06)
    top = z + h
    c.lathe(x, y, [(r * 0.86, top - r * 1.3), (r * 0.98, top - r * 0.7), (r * 1.42, top - r * 0.08), (r * 1.42, top + r * 0.12), (0, top + r * 0.12)], color, PLASTER, sides)
    ring = lambda q, n: [polar(q, a, x, y) for a in np.linspace(0, TAU, n + 1)]
    for k in range(8):
        a = (k + 0.5) * TAU / 8
        slab(c, *polar(r * 1.36, a, x, y), top + r * 0.05, a, leaf(r * 0.30, r * 0.62), r * 0.07, color)
    arcade(c, ring(r * 1.04, 8), top + r * 0.12, r * 0.79, r * 1.75, r * 0.07, color, beam=r * 0.2, depth=r * 0.14, sides=5)
    if lamp:
        c.blob(x, y, top + r * 1.0, r * 0.42, (0.70, 0.32, 0.08), GLOW, rough=0, rings=4, sides=8, base=-1)
    elif bell:
        c.lathe(x, y, [(r * 0.42, top + r * 0.75), (r * 0.30, top + r * 1.15), (r * 0.12, top + r * 1.42), (r * 0.04, top + r * 2.0)], (0.45, 0.30, 0.10), METAL, 12)
    else:
        c.lathe(x, y, [(r * 0.6, top), (r * 0.56, top + r * 2.0)], color, PLASTER, 8)
    spire(c, x, y, top + r * 2.1, r * 1.12, tiles, steep, trim=color)
    for level in range(levels):
        for k in range(3):
            a = (k + 0.5 * (level % 2) + 0.25) * TAU / 3
            # The highest window stays below the flare of the gallery.
            t = 0.36 + (1 - (2.4 * r + 1.4) / h - 0.36) * level / max(1, levels - 1)
            c.window(*polar(r * (1.0 - 0.17 * (t - 0.34) / 0.66 * 0.86) - 0.02, a, x, y), z + h * t, a, r * 0.28 + 0.25, r * 0.9 + 1.0, frame=0.16, pointed=True)


def pavilion(c, x, y, z, r, color=IVORY, tiles=TEAL, h=4.4, foot=4):
    """A round open pavilion under a tall pointed cap."""
    c.lathe(x, y, [(r + 1.2, z - foot), (r + 1.2, z + 0.5), (0, z + 0.5)], (0.50, 0.48, 0.42), ASHLAR, 16)
    arcade(c, [polar(r, a, x, y) for a in np.linspace(0, TAU, 9)], z + 0.5, 0.76 * r, h, 0.17, color, depth=0.35)
    spire(c, x, y, z + 1.2 + h, r * 0.98, tiles, 1.75, petals=0, trim=color)


def rail(c, path, z, color=IVORY, h=1.0):
    """A low parapet of small pointed arches with a leaf on every post."""
    p = np.asarray(path, float)[:, :2]
    z = np.broadcast_to(np.asarray(z, float), len(p))
    for a, b, u, v in zip(p, p[1:], z, z[1:]):
        d = b - a
        t = math.atan2(d[1], d[0])
        c.box(*((a + b) / 2), t, np.hypot(*d) + 0.2, 0.32, min(u, v) - 0.8, max(u, v) + h, color, ASHLAR)
        slab(c, *a, u - 0.4, t - math.pi / 2, leaf(0.55, h + 1.7), 0.5, color)


def gate(c, x, y, z, a, w, h, depth=1.6, color=IVORY):
    """A free-standing pointed gateway between two leaf-shaped fins."""
    n = lancet(w / 2, 5)
    foot = h - n[-1][1]
    s, k = math.sin(a), math.cos(a)
    at = lambda u, v, q: (x + v * k - u * s, y + v * s + u * k, z + q)
    edge = [(w / 2, 0.0), *((u, foot + v) for u, v in n)]
    rim = [(w / 2 + w * 0.22, 0.0), *((u * 1.18 + w * 0.12 * (1 - i / 5), foot + v * (1.12 + 0.09 * i / 5)) for i, (u, v) in enumerate(n))]
    rim[-1] = (0.0, h * 1.32)
    for side in (-1, 1):
        q = lambda line, v: np.array([at(side * u, v, t) for u, t in line])
        turn = lambda g: g if side > 0 else g[:, ::-1]
        front = np.stack([q(edge, depth / 2), q(rim, depth / 2)], 1)
        back = np.stack([q(rim, -depth / 2), q(edge, -depth / 2)], 1)
        c.surface(turn(front), color, PLASTER, flat=True)
        c.surface(turn(back), color, PLASTER, flat=True)
        c.surface(turn(np.stack([q(rim, depth / 2), q(rim, -depth / 2)], 1)), color, PLASTER, flat=True)
        c.surface(turn(np.stack([q(edge, -depth / 2), q(edge, depth / 2)], 1)), color, PLASTER, flat=True)
        slab(c, *at(side * w * 0.86, 0, 0)[:2], z, a, leaf(w * 0.16, h * 0.95), depth * 0.7, color)
    finial(c, x, y, z + h * 1.3, h * 0.09)


def front(c, x, y, z, a, w, h, door, color=IVORY, leafs=(0.30, 0.22, 0.10), deep=14.0, bays=3, lit=(0.55, 0.32, 0.10), foot=6.0):
    """A palace front hewn from a cliff: a deep doorway, an open gallery over it and a crest of leaves.

    `door` is the (width, height) of the opening. The rock behind hides the back of the block.
    """
    put = lambda u, v: polar(v, a, *polar(u, a + math.pi / 2, x, y))
    side_ = a + math.pi / 2
    dw, dh = door
    floor = max(h * 0.56, dh * 1.36)
    pale, dim = np.asarray(color), np.asarray(color) * 0.62
    c.box(*put(0, -deep / 2), side_, w, deep, z - foot, z + h, color, ASHLAR)
    # The doorway stands forward in three rings, each smaller than the last.
    for k in range(3):
        grow = 1 + 0.17 * k
        gate(c, *put(0, 2.8 - 1.3 * k), z, a, dw * (1.34 - 0.17 * k), dh * (1.17 - 0.085 * k), 1.5, pale * (1.04 - 0.05 * k))
    c.window(*put(0, 0.25), z, a, dw * 0.98, dh * 0.98, color=(0.02, 0.02, 0.022), frame=0.0, pointed=True)
    for side in (-1, 1):
        # Tall leaves of the doors stand open.
        c.box(*put(side * dw * 0.50, dw * 0.21), a + side * 0.12, dw * 0.42, 0.5, z, z + dh * 0.62, leafs, METAL)
        run = (w / 2 - dw * 0.95) / bays
        for k in range(bays):
            u = side * (dw * 0.95 + (k + 0.5) * run)
            c.window(*put(u, 0), z + 1.2, a, run * 0.62, floor * 0.74, color=dim, frame=0.24, out=0.2, pointed=True)
            c.window(*put(u, 0.22), z + floor * 0.30, a, run * 0.26, floor * 0.30, color=lit, frame=0.2, pointed=True, glow=True)
            q = side * (dw * 0.95 + k * run)
            c.tube([(*put(q, 1.7), z - 1), (*put(q, 1.0), z + floor * 0.3), (*put(q, 0.6), z + floor * 0.75), (*put(q, 1.9), z + floor)], 0.62, pale, PLASTER, 6, 0.42)
    # The gallery: a floor on the brackets, slender arches and lit windows behind them.
    c.box(*put(0, 1.2), side_, w + 1.4, 3.4, z + floor - 0.7, z + floor, pale, ASHLAR, top_kind=PAVING)
    rail(c, [put(w / 2 + 0.4, 2.6), put(0, 2.6), put(-w / 2 - 0.4, 2.6)], z + floor, pale)
    tall = (h - floor) * 0.80
    arcade(c, [put(w / 2 - 0.2, 1.5), put(-w / 2 + 0.2, 1.5)], z + floor, w / round(w / 5.2), tall, 0.24, pale, beam=(h - floor) * 0.2, depth=0.9)
    c.box(*put(0, 0.95), side_, w, 1.9, z + h - 0.4, z + h + 0.5, pale, ASHLAR)
    n = round(w / 5.2)
    for k in range(n):
        u = (k + 0.5) * w / n - w / 2
        c.window(*put(u, 0), z + floor, a, 2.2, tall * 0.72, color=lit if k % 2 == 0 else (0.05, 0.045, 0.04), frame=0.22, pointed=True, glow=k % 2 == 0)
    # Leaves of stone rise along the brow, tallest over the door.
    m = max(3, round(w / 6.5) | 1)
    for k in range(m):
        u = (k - (m - 1) / 2) * w / m
        t = 1 - abs(u) / (w / 2)
        if k == m // 2:
            gable(c, *put(u, 1.2), z + h, a, w * 0.17, h * 0.30, pale, glow=True)
        else:
            slab(c, *put(u, 1.2), z + h + 0.3, a, leaf(w / m * 0.40, h * (0.09 + 0.12 * t)), 0.9, pale)


def brink(c, stations, z, spot, reach=(110, -150)):
    """Where a cliff first rises over `z` at each station, evened out for a gallery.

    Only the longest run with rock over the gallery counts; None if there is hardly any.

    `spot(u, v)` gives the point `v` before the cliff at the station `u`.
    """
    v = np.arange(*reach, -1.0)
    runs, found = [], []
    for u in stations:
        above = np.nonzero(c.height(*spot(np.full(len(v), float(u)), v)) > z)[0]
        if len(above) and c.at(*spot(float(u), v[above[0]] - 9.0)) > z + 5:
            found.append((u, v[above[0]]))
        else:
            runs.append(found)
            found = []
    stations, found = np.array(max([*runs, found], key=len) or [(0, 0)]).T
    if len(found) < 3:
        return None
    wide = np.max([np.r_[found[:1], found[:-1]], found, np.r_[found[1:], found[-1:]]], axis=0)
    even = np.convolve(np.r_[wide[:1], wide, wide[-1:]], (0.25, 0.5, 0.25), "valid")
    return [tuple(float(q) for q in spot(u, w)) for u, w in zip(stations, even)]


def gallery(c, path, z, h=5.0, bay=3.0, color=IVORY, deep=11.0, lit=(0.55, 0.32, 0.10)):
    """A long gallery hewn along a cliff: lit doorways behind arches, a rail and a crest of leaves.

    The open side is on the left of the path.
    """
    p = np.asarray(path, float)[:, :2]
    pale = np.asarray(color)
    d = np.gradient(p, axis=0)
    out = np.column_stack([-d[:, 1], d[:, 0]]) / np.linalg.norm(d, axis=1, keepdims=True)
    for a, b in zip(p, p[1:]):
        run = b - a
        t, length = math.atan2(run[1], run[0]), float(np.hypot(*run))
        face = t + math.pi / 2
        c.box(*polar(-deep / 2, face, *((a + b) / 2)), t, length + 0.8, deep, z - 0.7, z + h, pale * 0.94, ASHLAR)
        c.box(*polar(1.1, face, *((a + b) / 2)), t, length + 0.9, 2.6, z - 0.7, z, pale, ASHLAR, top_kind=PAVING)
        c.box(*polar(0.9, face, *((a + b) / 2)), t, length + 0.9, 1.7, z + h - 0.1, z + h + 0.5, pale, ASHLAR)
        n = max(1, round(length / bay))
        for k in range(n):
            q = a + run * (k + 0.5) / n
            glow = (k * 7 + int(abs(a[0]) + abs(a[1]))) % 5 < 3
            c.window(*q, z, face, 0.44 * length / n, h * 0.62, color=lit if glow else (0.05, 0.045, 0.04), frame=0.16, pointed=True, glow=glow)
            foot = a + run * k / n
            c.tube([(*polar(0.1, face, *foot), z - 2.8), (*polar(1.0, face, *foot), z - 1.5), (*polar(2.1, face, *foot), z - 0.5)], 0.34, pale, PLASTER, 5, 0.26)
            slab(c, *polar(1.4, face, *q), z + h + 0.4, face, leaf(length / n * 0.36, h * (0.34 if k % 2 else 0.24)), 0.5, pale)
    arcade(c, p + out * 1.5, z, bay, h * 0.84, 0.15, pale, beam=h * 0.16, depth=0.6)
    rail(c, p + out * 2.15, z, pale, 0.8)


def loggia(c, x, y, z, a, w=7.0, h=6.0, color=IVORY, deep=9.0, lit=(0.55, 0.32, 0.10)):
    """A small balcony with three arches in the face of a cliff."""
    put = lambda u, v: polar(v, a, *polar(u, a + math.pi / 2, x, y))
    c.box(*put(0, -deep / 2), a + math.pi / 2, w, deep, z - 0.6, z + h, color, ASHLAR)
    c.lathe(*put(0, 0), [(0.3, z - w * 0.55), (w * 0.22, z - w * 0.38), (w * 0.5, z - 0.6), (w * 0.52, z), (0, z)], color, ASHLAR, 14)
    c.box(*put(0, 0.8), a + math.pi / 2, w + 0.6, 2.4, z - 0.6, z, color, ASHLAR)
    rail(c, [put(w / 2, 1.8), put(-w / 2, 1.8)], z, color, 0.8)
    arcade(c, [put(w / 2, 0.9), put(-w / 2, 0.9)], z, w / 3, h * 0.82, 0.16, color, beam=h * 0.18, depth=0.6)
    for k in (-1, 0, 1):
        c.window(*put(k * w / 3, 0), z, a, w * 0.17, h * 0.58, color=lit, frame=0.16, pointed=True, glow=True)
    gable(c, *put(0, 0.9), z + h, a, w * 0.55, h * 0.62, color)


def dome(c, x, y, z, r, h, color=IVORY, cover=TEAL, bays=10, foot=5, rise=1.0, lit=None):
    """A round hall: an open ring of arches, a tall drum with windows and a dome that ends in a bud."""
    c.lathe(x, y, [(r * 1.34, z - foot), (r * 1.34, z + 0.7), (0, z + 0.7)], np.asarray(color) * 0.88, ASHLAR, 28)
    z += 0.7
    ring = lambda q, n: [polar(q, a, x, y) for a in np.linspace(0, TAU, n + 1)]
    arcade(c, ring(r * 1.18, bays), z, TAU * r * 1.18 / bays, h * 0.66, 0.05 * r * 0.55 + 0.12, color, beam=0.7, depth=0.6)
    c.lathe(x, y, [(r * 1.24, z + h * 0.66 + 0.7), (r * 0.98, z + h * 0.86)], cover, TILES, 28)
    c.lathe(x, y, [(r, z), (r, z + h), (r * 1.07, z + h + 0.5), (r * 1.07, z + h + 1.1)], color, PLASTER, 28)
    for k in range(bays):
        a = (k + 0.5) * TAU / bays
        door = k == 0
        c.window(*polar(r * 0.995, a, x, y), z + (0 if door else h * 0.10), a, min(2.6, r * 0.24), h * 0.5, color=(0.30, 0.22, 0.12) if door else lit, pointed=True, frame=0.2, glow=lit is not None and not door)
        slab(c, *polar(r * 1.05, k * TAU / bays, x, y), z + h + 0.9, k * TAU / bays, leaf(r * 0.10, r * 0.34), 0.35, color)
    line = [(1.02, 0), (1.05, 0.14), (1.0, 0.34), (0.84, 0.56), (0.58, 0.76), (0.28, 0.92), (0.09, 1.04), (0.03, 1.2)]
    c.lathe(x, y, [(r * u, z + h + 1.0 + r * rise * v) for u, v in line], c.tint(cover, 0.06), TILES, 28)
    for k in range(bays):
        a = k * TAU / bays
        c.tube([(*polar(r * u + 0.05, a, x, y), z + h + 1.0 + r * rise * v) for u, v in line[:-1]], 0.05 + 0.012 * r, color, PLASTER, 4, flat=True)
    finial(c, x, y, z + h + 1.0 + r * rise * 1.15, 0.8 + 0.18 * r)


def white_tree(c, x, y, z, h, seed=1):
    """The white tree in the courts of Tuna and its seedlings: pale bark, leaves dark above and silver beneath, white flowers."""
    rng = np.random.default_rng(seed)
    c.airy.append((x, y, z + h * 0.62, h * 0.55))
    bark = (0.66, 0.665, 0.65)
    a = np.linspace(0, TAU, 13)
    rows = [np.column_stack([x + h * r * (1 + f * np.cos(5 * a)) * np.cos(a), y + h * r * (1 + f * np.cos(5 * a)) * np.sin(a), np.full(13, z + h * t)]) for t, r, f in ((-0.02, 0.10, 0.25), (0.04, 0.055, 0.2), (0.14, 0.036, 0.08), (0.4, 0.028, 0), (0.75, 0.012, 0))]
    c.surface(np.stack(rows), bark, PLASTER, True)
    for k in range(18):
        b, low = k * 2.4, h * (0.24 + 0.027 * k)
        reach = h * (0.44 - 0.015 * k) * rng.uniform(0.85, 1.1)
        t = np.linspace(0, 1, 7)
        bough = np.column_stack([x + reach * t * math.cos(b), y + reach * t * math.sin(b), z + low + h * (0.24 * t**0.8 - 0.07 * t**3)])
        c.tube(bough, h * 0.014, bark, PLASTER, 5, h * 0.003)
        dark, pale, bloom = [], [], []
        for u in np.linspace(0.3, 1, 15):
            p = np.array([np.interp(u, t, bough[:, i]) for i in range(3)])
            for j in range(6):
                q = p + rng.normal(0, h * 0.026, 3)
                g, lean, size = rng.uniform(0, TAU), rng.uniform(-0.5, 0.5), h * rng.uniform(0.042, 0.066)
                out = np.array([math.cos(g) * math.cos(lean), math.sin(g) * math.cos(lean), math.sin(lean)])
                side = np.array([-math.sin(g), math.cos(g), 0]) * size * 0.28
                blade = np.array([q, q + out * size * 0.5 - side, q + out * size, q + out * size * 0.5 + side])
                if j >= 4:
                    bloom += [blade, blade[::-1]]
                else:
                    dark.append(blade[::-1])
                    pale.append(blade)
        for some, tone in ((dark, (0.10, 0.19, 0.10)), (pale, (0.56, 0.60, 0.58)), (bloom, (0.80, 0.80, 0.76))):
            c.quads(np.array(some), tone, PLASTER, mark=(0, 0, WHOLE))
