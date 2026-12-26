"""People with names and kinds of their own: wizards, hobbits, the Fellowship, and folk strewn along streets."""

import math

import numpy as np

from kit import *
from lamps import crowd, dwarf, person

DARK, FAIR = (0.06, 0.045, 0.035), (0.50, 0.37, 0.14)
HOBBITS = ((0.36, 0.30, 0.09), (0.12, 0.24, 0.09), (0.40, 0.15, 0.08), (0.16, 0.22, 0.32), (0.44, 0.36, 0.20), (0.30, 0.18, 0.10))


def wizard(c, x, y, z, a, robe=(0.33, 0.34, 0.35), light=True, hat=True):
    """Gandalf, with his staff and pointed hat."""
    h = 1.86
    person(c, x, y, z, a, h, robe, (0.52, 0.52, 0.51))
    q = polar(0.10, a, x, y)
    c.lathe(*q, [(0.01, z + 1.02), (0.13, z + 1.40), (0.11, z + 1.66), (0, z + 1.68)], (0.60, 0.60, 0.59), PLASTER, 6)
    if hat:
        blue = (0.13, 0.17, 0.27)
        c.lathe(x, y, [(0.36, z + 1.77), (0.15, z + 1.82), (0.10, z + 2.05), (0, z + 2.36)], blue, PLASTER, 10)
    p = polar(0.42, a - 0.9, x, y)
    c.tube([(*p, z), (*p, z + 1.98)], 0.03, OAK, TIMBER, 5)
    if light:
        c.blob(*p, z + 2.06, 0.10, (0.75, 0.86, 0.98), GLOW, 1, 0, 3, 7, base=-1)


def hobbit(c, x, y, z, a, rng, coat=None, h=None, hair=None):
    """A hobbit: short and broad, bright clothes, curls and bare feet."""
    h = h or rng.uniform(0.98, 1.14)
    coat = c.tint(coat if coat is not None else HOBBITS[int(rng.integers(len(HOBBITS)))], 0.12)
    hair = hair or ((0.17, 0.09, 0.04), (0.10, 0.055, 0.03), (0.34, 0.21, 0.09))[int(rng.integers(3))]
    for s in (-1, 1):
        q = polar(s * 0.10, a + math.pi / 2, x, y)
        c.tube([(*q, z + 0.40 * h), (*q, z + 0.03)], 0.055, (0.24, 0.17, 0.10), PLASTER, 5, 0.045)
        c.blob(*polar(0.05, a, *q), z + 0.03, 0.075, (0.42, 0.28, 0.19), PLASTER, 0.6, 0, 2, 5, base=-0.5)
    c.lathe(x, y, [(0.17, z + 0.32 * h), (0.19, z + 0.48 * h), (0.16, z + 0.70 * h), (0.05, z + 0.79 * h)], coat, PLASTER, 7)
    c.blob(x, y, z + 0.88 * h, 0.115, (0.52, 0.37, 0.27), PLASTER, 1.1, 0, 3, 6, base=-1)
    c.blob(*polar(-0.03, a, x, y), z + 0.92 * h, 0.135, hair, PLASTER, 0.95, 0.12, 3, 7, base=-0.3)
    for s in (-1, 1):
        q = polar(s * 0.17, a + math.pi / 2, x, y)
        c.tube([(*q, z + 0.72 * h), (*polar(0.05, a, *q), z + 0.55 * h), (*polar(0.18, a, *q), z + 0.50 * h)], 0.045, coat, PLASTER, 4, 0.03)


def fellowship(c, spots, rng, z=None):
    """Aragorn, Boromir, Legolas, Gimli, Frodo, Sam, Merry and Pippin at (x, y, a), in that order; None leaves one out."""
    for k, spot in enumerate(spots):
        if spot is None:
            continue
        x, y, a = spot[:3]
        level = spot[3] if len(spot) > 3 else c.at(x, y) if z is None else z
        if k == 0:
            person(c, x, y, level, a, 1.98, (0.12, 0.15, 0.10), DARK)
        elif k == 1:
            person(c, x, y, level, a, 1.93, (0.30, 0.10, 0.07), (0.15, 0.09, 0.05))
        elif k == 2:
            person(c, x, y, level, a, 1.92, (0.14, 0.26, 0.10), (0.30, 0.20, 0.08))
        elif k == 3:
            dwarf(c, x, y, level, a, rng)
        else:
            hobbit(c, x, y, level, a, rng, ((0.16, 0.22, 0.13), (0.30, 0.20, 0.10), (0.38, 0.31, 0.10), (0.14, 0.21, 0.30))[k - 4])


def strewn(c, rng, line, count, wide, lift=0.3, z=None):
    """Places for `count` people who walk along a street, as (x, y, a, z)."""
    line, spots = np.asarray(line, float), []
    for _ in range(count):
        k = int(rng.integers(0, len(line) - 1))
        d = line[k + 1] - line[k]
        a = math.atan2(d[1], d[0])
        q = polar(rng.uniform(-wide, wide), a + math.pi / 2, *(line[k] + d * rng.random())[:2])
        spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.35), (c.at(*q) if z is None else z) + lift))
    return spots


def thinned(c, rng, spots, robes, h=1.9):
    """A crowd of which phones draw one in three."""
    for k in range(3):
        with c.spare(k > 0):
            crowd(c, rng, spots[k::3], robes, h)
