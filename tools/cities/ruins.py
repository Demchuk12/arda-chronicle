"""Broken masonry: walls with a torn crest and open windows, heaps of fallen stone, ivy.

Every function takes the city first. The outer face of a wall lies to the right of its path.
"""

import math

import numpy as np

from kit import *

COURSE = 0.55


def crest(c, length, high, low=0.15, calm=0.5, step=2.2):
    """A torn line of heights along a wall, between `low` and 1 of `high`. It falls in steps of whole courses."""
    n = max(3, round(length / step))
    level, knots = c.rng.uniform(0.45, 1.0), []
    for _ in range(n + 1):
        if c.rng.random() > calm:
            level = np.clip(level + c.rng.normal(0, 0.28), low, 1.0)
        knots.append(level)
    s = np.linspace(0, length, n + 1)
    return lambda t: np.round(np.interp(t, s, knots) * high / COURSE) * COURSE


def wall(c, path, floor, top, thick=0.9, color=STONE, kind=ASHLAR, foot=2.0, bay=3.4, storey=4.2, hole=(1.15, 2.1), sill=1.2, step=1.5, inner=None):
    """A wall of a ruin. `top(s)` is its height over the floor, and its windows are true openings to the sky."""
    p = np.asarray(path, float)[:, :2]
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    length = run[-1]
    if length < 0.5:
        return
    inner = np.asarray(color) * 0.82 if inner is None else inner
    count = int(length / bay) if hole else 0
    middles = (np.arange(count) + 0.5) * length / max(1, count)
    jambs = np.concatenate([middles - hole[0] / 2, middles + hole[0] / 2]) if count else np.zeros(0)
    marks = np.unique(np.round(np.concatenate([run, jambs, np.arange(step, length, step)]), 3))
    marks = marks[np.concatenate([[True], np.diff(marks) > 0.12])]
    marks[-1] = length
    heights = np.maximum(0.3, np.asarray(top(marks), float))
    at = lambda s: np.array([np.interp(s, run, p[:, 0]), np.interp(s, run, p[:, 1])])
    faces, backs, edges = [], [], []
    before = None
    for s0, s1, h0, h1 in zip(marks, marks[1:], heights, heights[1:]):
        a, b = at(s0), at(s1)
        d = (b - a) / max(1e-6, np.hypot(*(b - a)))
        off = np.array([d[1], -d[0]]) * thick / 2
        middle, spans, low = (s0 + s1) / 2, [], -foot
        if count and np.abs(middles - middle).min() < hole[0] / 2:
            for k in range(12):
                bottom = k * storey + sill
                if bottom > max(h0, h1):
                    break
                spans.append((low, bottom))
                low = bottom + hole[1]
        if low < min(h0, h1) - 0.4:
            spans.append((low, None))
        q = lambda e, side, h: (*(e + off * side), floor + h)
        for z0, z1 in spans:
            t0, t1 = (h0, h1) if z1 is None else (min(z1, h0), min(z1, h1))
            faces.append([q(a, 1, z0), q(b, 1, z0), q(b, 1, t1), q(a, 1, t0)])
            backs.append([q(b, -1, z0), q(a, -1, z0), q(a, -1, t0), q(b, -1, t1)])
            edges.append([q(a, 1, t0), q(b, 1, t1), q(b, -1, t1), q(a, -1, t0)])
            if z0 > -foot:
                edges.append([q(a, -1, z0), q(b, -1, z0), q(b, 1, z0), q(a, 1, z0)])
        # Jambs close the thickness of the wall wherever its neighbour stops short.
        if before is None or before != len(spans) or len(spans) > 1:
            for z0, z1 in spans:
                t = h0 if z1 is None else min(z1, h0)
                edges.append([q(a, -1, z0), q(a, 1, z0), q(a, 1, t), q(a, -1, t)])
                t = h1 if z1 is None else min(z1, h1)
                edges.append([q(b, 1, z0), q(b, -1, z0), q(b, -1, t), q(b, 1, t)])
        before = len(spans)
    for s, turn in ((0, 1), (length, -1)):
        e, f = at(s), at(np.clip(s + turn * 0.1, 0, length))
        d = (f - e) / np.hypot(*(f - e)) * turn
        off = np.array([d[1], -d[0]]) * thick / 2 * turn
        h = heights[0] if turn > 0 else heights[-1]
        edges.append([(*(e - off), floor - foot), (*(e + off), floor - foot), (*(e + off), floor + h), (*(e - off), floor + h)])
    c.quads(faces, color, kind)
    c.quads(backs, inner, kind)
    c.quads(edges, np.asarray(color) * 1.06, kind)


def heap(c, x, y, r, color=STONE, z=None, blocks=4):
    """Fallen stone: a low mound with squared blocks on it."""
    z = c.at(x, y) if z is None else z
    c.blob(x, y, z - 0.15 * r, r, c.tint(np.asarray(color) * 0.72, 0.15), ROCK, 0.42, 0.25, 3, 8, base=-0.2)
    for _ in range(blocks):
        q = polar(r * c.rng.uniform(0.3, 1.5), c.rng.uniform(0, TAU), x, y)
        s = c.rng.uniform(0.35, 1.0)
        c.box(*q, c.rng.uniform(0, 3), s * 1.7, s, z - 0.6, z + s * c.rng.uniform(0.3, 1.0), c.tint(color, 0.15), ASHLAR)


def ivy(c, x, y, z, a, wide, tall, color=(0.055, 0.095, 0.03)):
    """Green that climbs a wall whose outward side faces `a`."""
    for k in range(max(2, round(wide * tall / 5))):
        u, v = c.rng.uniform(-wide / 2, wide / 2), c.rng.uniform(0, 1) ** 1.5 * tall
        c.blob(*polar(u, a + math.pi / 2, x, y), z + v, c.rng.uniform(0.5, 1.1), c.tint(color, 0.25), LEAVES, 1.3, 0.3, 2, 6)


def shell(c, x, y, a, l, w, z, h, color=STONE, storey=4.2, thick=0.9, heaps=1.0, gable=0.35, green=0.25, cross=0.5, step=1.5, bay=3.4):
    """A stone house open to the sky: four torn walls, sometimes with a gable that still stands."""
    p = c.corners(x, y, a, l, w)
    tone = c.tint(color, 0.13)
    for k in range(4):
        q, r = p[k], p[(k + 1) % 4]
        run = math.dist(q, r)
        torn = crest(c, run, h)
        if run < (l + w) / 2 and c.rng.random() < gable:
            rise = run * 0.55
            top = lambda s, run=run: h + rise * (1 - np.abs(2 * np.asarray(s) / run - 1))
        else:
            top = torn
        wall(c, [q, r], z, top, thick, tone, storey=storey, step=step, bay=bay)
        d = math.atan2(*(r - q)[::-1])
        for _ in range(c.rng.poisson(heaps * run / 14)):
            m = q + (r - q) * c.rng.uniform(0.1, 0.9)
            heap(c, *polar(c.rng.uniform(-2.2, 1.8), d - math.pi / 2, *m), c.rng.uniform(1.0, 2.3), color, z, 3)
        if c.rng.random() < green:
            m = q + (r - q) * c.rng.uniform(0.2, 0.8)
            ivy(c, *polar(thick / 2, d - math.pi / 2, *m), z, d - math.pi / 2, c.rng.uniform(2, 5), min(h * 0.7, c.rng.uniform(3, 7)))
    if l > 13 and c.rng.random() < cross:
        # An inner wall still parts the rooms.
        u = c.rng.uniform(-0.2, 0.2) * l
        m = np.array(polar(u, a, x, y))
        e = np.array(polar(w / 2 - thick, a + math.pi / 2))
        wall(c, [m - e, m + e], z, crest(c, w, h * 0.8), 0.6, np.asarray(tone) * 0.9, storey=storey, bay=w * 0.9)
    if c.rng.random() < 0.3:
        # Charred beams lean where the floors fell.
        for _ in range(3):
            u, v = c.rng.uniform(-0.35, 0.35) * l, c.rng.uniform(-0.3, 0.3) * w
            m = polar(v, a + math.pi / 2, *polar(u, a, x, y))
            t = polar(w * 0.45, a + math.pi / 2 * c.rng.choice([-1, 1]) + c.rng.normal(0, 0.4), *m)
            c.tube([(*m, z), (*t, z + min(h * 0.7, 5))], 0.2, (0.05, 0.042, 0.036), TIMBER, 4)


def round_tower(c, x, y, z, r, h, thick=1.6, color=STONE, sides=20, foot=5, bay=None, storey=8.0, hole=(1.4, 3.4), low=0.45, bands=2):
    """A round tower broken off, higher on one side."""
    a = np.linspace(0, TAU, sides + 1)
    ring = np.stack([x + r * np.cos(a), y + r * np.sin(a)], 1)
    length = np.hypot(*np.diff(ring, axis=0).T).sum()
    turn = c.rng.uniform(0, TAU)
    torn = crest(c, length, 1.0, 0.0, 0.2, 2.4)

    def top(s):
        s = np.asarray(s) % length
        share = 0.5 + 0.5 * np.cos(s / length * TAU - turn)
        return np.round(h * (low + (1 - low) * share ** 1.3 * (0.45 + 0.55 * torn(s))) / COURSE) * COURSE

    wall(c, ring, z, top, thick, color, foot=foot, bay=bay or length / 5, storey=storey, hole=hole, sill=3.0, step=1.7)
    for k in range(1, bands + 1):
        # Bands of dressed stone ring the part that is still whole.
        up = z + h * low * k / (bands + 0.6)
        out = r + thick / 2
        c.lathe(x, y, [(out, up), (out + 0.3, up + 0.15), (out + 0.3, up + 0.75), (out, up + 1.0)], np.asarray(color) * 1.08, ASHLAR, sides, flat=True)


def column(c, x, y, z, h, r=0.9, color=PALE, whole=False, sides=10):
    """A column, broken off or still with its capital; the drums of a fallen one lie beside it."""
    rows = [(r * 1.5, z - 1), (r * 1.5, z + 0.5), (r * 1.1, z + 0.9), (r, z + h)]
    rows += [(r * 1.5, z + h + 0.9), (r * 1.5, z + h + 1.4), (0, z + h + 1.4)] if whole else [(0, z + h + c.rng.uniform(-0.2, 0.4))]
    c.lathe(x, y, rows, color, ASHLAR, sides)
