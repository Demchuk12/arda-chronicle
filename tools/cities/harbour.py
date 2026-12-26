"""Parts that havens and stepped cities share: quays, piers and the fronts of terraces.

Every function takes the city first. The outer face of a path lies to the right of its direction.
"""

import math

import numpy as np

from kit import *


def fronts(path, bay):
    """Middles of equal bays along a path, with the direction that each one faces."""
    p = np.asarray(path, float)[:, :2]
    length = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
    n = max(1, round(length[-1] / bay))
    at = lambda s: np.array([np.interp(s, length, p[:, 0]), np.interp(s, length, p[:, 1])])
    for k in range(n):
        s = (k + 0.5) * length[-1] / n
        d = at(min(length[-1], s + 1)) - at(max(0, s - 1))
        yield at(s), math.atan2(d[1], d[0]) - math.pi / 2


def quay(c, path, top, color, thick=9.0, foot=-9.0, bay=12.0, arch=(4.2, 5.2)):
    """Hewn stone along the water, with blind arches and mooring posts."""
    p = dense(path, 6)
    c.wall(p, foot, top, thick, color, batter=0.03, merlons=0)
    for q, a in fronts(p, bay):
        c.window(*polar(thick / 2, a, *q), 0.5, a, *arch, color=np.asarray(color) * 0.55, frame=0.17, out=0.42, pointed=True)
        c.lathe(*q, [(0.4, top + 0.2), (0.5, top + 1.7), (0, top + 2.0)], np.asarray(color) * 0.6, ASHLAR, 7)


def terrace(c, path, low, high, color, bay=10.0, thick=3.0):
    """The front of a terrace: tall blind arches under a parapet."""
    p = dense(path, 7)
    c.wall(p, low - 3, high, thick, color, batter=0.02, merlons=0)
    for q, a in fronts(p, bay):
        c.window(*polar(thick / 2 + 0.01 * (high - low), a, *q), low + 0.8, a, bay * 0.55, (high - low) * 0.78, color=np.asarray(color) * 0.66, frame=0.2, out=0.25, pointed=True)


def pier(c, x, y, a, reach, wide=7.5, top=5.0, lamp=True):
    """A wooden pier on piles that runs out along `a`."""
    c.box(*polar(reach / 2, a, x, y), a, reach, wide, top - 1.6, top, (0.33, 0.26, 0.17), TIMBER)
    for d in np.arange(6, reach, 11):
        for side in (-0.48, 0.48):
            c.lathe(*polar(side * wide, a + math.pi / 2, *polar(d, a, x, y)), [(0.5, -8), (0.42, top + 1.3), (0, top + 1.7)], OAK, TIMBER, 5)
    if lamp:
        q = polar(reach - 3, a, x, y)
        c.lathe(*q, [(0.3, top), (0.18, top + 6)], (0.4, 0.38, 0.34), METAL, 6)
        c.blob(*q, top + 6.5, 0.7, (0.70, 0.32, 0.08), GLOW, rough=0, rings=3, sides=6, base=-1)


def mole(c, path, top, color, thick=12.0, foot=-12.0):
    """A stone arm in the water with a paved walk and a low parapet on its outer side."""
    p = dense(path, 7)
    c.wall(p, foot, top, thick, color, batter=0.10, merlons=0)
    c.wall(p[::-1], foot, top - 0.5, thick - 1.4, color, batter=0.10, merlons=0, course=False)


def ship(c, x, y, a, l, color=(0.42, 0.30, 0.17), sail=(0.72, 0.69, 0.62), stripe=None, masts=(0.04,), furled=True, swan=False, cabin=0.0, z=0.4):
    """A sea-going ship: a round hull with strakes and rails, tall posts at both ends, yards and shrouds.

    `masts` are shares of the length ahead of the middle, and `cabin` is the height of a house on the stern.
    """
    c_, s_ = math.cos(a), math.sin(a)
    put = lambda u, v, h: np.stack(np.broadcast_arrays(x + u * c_ - v * s_, y + u * s_ + v * c_, z + h), -1)
    color = np.asarray(color, float)
    stripe = color * 0.5 if stripe is None else np.asarray(stripe, float)
    t = np.linspace(-1, 1, 17)
    beam = 0.145 * l * np.clip(1 - np.abs(t) ** 2.8, 0, 1) ** 0.7
    keel = (-0.05 + 0.11 * np.abs(t) ** 5) * l
    sheer = (0.078 + (0.10 + 0.03 * (t > 0)) * np.abs(t) ** 3) * l
    rows = np.array([0, 0.12, 0.3, 0.5, 0.68, 0.70, 0.86, 0.88, 1.0])[:, None]
    tones = np.array([color * 0.7, color * 0.8, color * 0.95, color, color, stripe, stripe, color * 1.08, color * 1.08])[:, None]
    along = t * l / 2 * (0.88 + 0.12 * rows)
    for side in (-1, 1):
        g = put(along, side * beam * rows**0.45, keel + (sheer - keel) * rows)
        turn = (lambda v: v) if side < 0 else (lambda v: v[:, ::-1])
        c.surface(turn(g), np.broadcast_to(tones, g.shape), TIMBER)
        # The bulwark seen from the deck, then a rail on top of it.
        low = put(t * l / 2 * 0.985, side * beam * 0.94, 0.045 * l + 0 * t)
        c.surface(turn(np.stack([g[-1], low])), color * 0.75, TIMBER)
        c.tube(g[-1], 0.0055 * l, color * 0.6, TIMBER, 4)
    deck = np.stack([put(t * l / 2 * 0.985, side * beam * 0.95, 0.05 * l + 0 * t) for side in (-1, 1)])
    c.surface(deck, (0.36, 0.27, 0.16), TIMBER, uv=deck[..., :2])
    for end in (-1, 1):
        top = sheer[0 if end < 0 else -1]
        if swan and end > 0:
            neck = [(0.48, top * 0.5), (0.53, top), (0.555, top + 0.09 * l), (0.525, top + 0.16 * l), (0.55, top + 0.185 * l), (0.61, top + 0.165 * l)]
        else:
            neck = [(0.47, top * 0.4), (0.505, top), (0.52, top + 0.05 * l), (0.495, top + 0.085 * l)]
        line = np.array([put(end * u * l, 0.0, h) for u, h in neck])
        c.tube(spline(line, 0.03 * l), 0.017 * l, color if not swan else (0.70, 0.69, 0.65), TIMBER, 6, r1=0.007 * l)
    if cabin:
        q = put(-0.34 * l, 0.0, 0.0)
        c.house(q[0], q[1], a, 0.18 * l, 0.17 * l, z + 0.05 * l, cabin, cabin * 0.4, tuple(stripe), tuple(color * 1.1), TIMBER, chimney=0, sunk=1, eaves=0.3)
    for k, at in enumerate(masts):
        tall = l * (0.86 if k == 0 else 0.68)
        spot = put(at * l, 0.0, 0.0)
        c.lathe(spot[0], spot[1], [(0.011 * l, z), (0.005 * l, z + tall)], OAK, TIMBER, 6)
        wide = 0.24 * l * (1 if k == 0 else 0.8)
        yard = tall * 0.86
        c.tube([put(at * l + 0.012 * l, v * wide, yard) for v in (-1, 0, 1)], 0.005 * l, OAK, TIMBER, 5)
        v = np.linspace(-1, 1, 9)
        if furled:
            # The sail hangs in rolls between its bindings.
            c.tube(put(at * l + 0.014 * l, v * wide * 0.95, yard - 0.016 * l - 0.006 * l * np.cos(v * 3 * math.pi)), 0.0125 * l, sail, PLASTER, 6)
        else:
            u = np.linspace(0, 1, 8)[:, None]
            belly = 0.12 * l * np.sin(math.pi * (0.12 + 0.75 * (1 - u))) * (1 - 0.55 * v**2)
            g = put(at * l + 0.012 * l + belly, -v * wide * (0.95 + 0.12 * (1 - u)), 0.17 * l + (yard - 0.17 * l) * u)
            c.surface(g, sail, PLASTER)
            c.surface(g[:, ::-1] - np.array([c_, s_, 0]) * 0.05, np.asarray(sail) * 0.92, PLASTER)
        for side in (-1, 1):
            for lead in (-0.05, 0.0, 0.05):
                c.tube([put(at * l + lead * l, side * 0.135 * l, 0.08 * l), put(at * l, 0.0, tall * 0.8)], 0.0018 * l, (0.12, 0.09, 0.06), TIMBER, 3)
        c.tube([put((0.47 if k == 0 or at > 0 else -0.47) * l, 0.0, 0.17 * l), put(at * l, 0.0, tall * 0.9)], 0.0018 * l, (0.12, 0.09, 0.06), TIMBER, 3)
