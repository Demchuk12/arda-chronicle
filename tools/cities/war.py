"""Hosts in arms: Orcs with ladders and rams, Men with spears, Trolls, and the beasts of the Nazgul."""

import math

import numpy as np

from kit import *
from lamps import both, person

BLACK, SMOKED = (0.040, 0.036, 0.034), (0.060, 0.050, 0.046)
IRON_, BRIGHT = (0.10, 0.10, 0.105), (0.42, 0.44, 0.47)


def shield(c, x, y, z, a, r, color, boss=BRIGHT, tall=1.0, sides=8):
    """A shield that faces `a`; `tall` stretches it."""
    m, out, along = np.array([x, y, z]), np.array([*polar(1, a), 0]), np.array([*polar(1, a + math.pi / 2), 0])
    t = np.linspace(0, TAU, sides + 1)[:, None]
    ring = lambda q, o: m + out * o + q * (np.cos(t) * along + tall * np.sin(t) * np.array([0, 0, 1]))
    c.surface(np.stack([ring(r, 0), ring(r * 0.34, 0.07)]), color, METAL, True)
    c.surface(np.stack([ring(r * 0.34, 0.08), ring(0.01, 0.12)]), boss, METAL, True)


def orc(c, x, y, z, a, rng, bears="pike", h=None, badge=(0.55, 0.55, 0.52)):
    """An Orc in arms: hunched, helmed, with a pike, a blade and a shield, or a torch."""
    h = h or rng.uniform(1.55, 1.95)
    hide = c.tint(SMOKED, 0.35)
    for s in (-1, 1):
        q = polar(s * 0.13, a + math.pi / 2, x, y)
        c.tube([(*q, z + 0.46 * h), (*polar(0.10 * s * rng.choice((-1, 1)), a, *q), z)], 0.085, hide, PLASTER, 4, 0.06)
    c.lathe(x, y, [(0.23, z + 0.34 * h), (0.27, z + 0.66 * h), (0.10, z + 0.82 * h)], hide, METAL, 6)
    q = polar(0.10, a, x, y)
    c.lathe(*q, [(0.10, z + 0.76 * h), (0.15, z + 0.86 * h), (0.12, z + 0.96 * h), (0, z + 1.06 * h)], IRON_, METAL, 6)
    hand = polar(0.30, a - 1.1, x, y)
    if bears == "pike":
        lean = polar(0.25, a, *hand)
        c.tube([(*hand, z), (*lean, z + 3.1)], 0.028, OAK, TIMBER, 3, 0.012)
    elif bears == "torch":
        c.tube([(*hand, z + 0.55 * h), (*polar(0.12, a, *hand), z + 1.2 * h)], 0.035, OAK, TIMBER, 3)
        c.flame(*polar(0.13, a, *hand), z + 1.18 * h, 0.75, 2, 0.3)
    else:
        c.tube([(*hand, z + 0.55 * h), (*polar(0.35, a, *hand), z + 1.15 * h)], 0.045, BRIGHT, METAL, 3, 0.015)
    if bears != "torch":
        shield(c, *polar(0.30, a + 0.7, x, y), z + 0.55 * h, a, 0.34, BLACK, badge, 1.25, 6)


def far_orc(c, x, y, z, a, rng):
    """One of thousands, only seen from afar: a body, a helm and a pike."""
    h = rng.uniform(1.6, 1.95)
    c.lathe(x, y, [(0.20, z), (0.27, z + 0.66 * h), (0, z + 0.86 * h)], c.tint(SMOKED, 0.35), METAL, 5)
    c.lathe(*polar(0.10, a, x, y), [(0.15, z + 0.80 * h), (0, z + 1.06 * h)], IRON_, METAL, 5)
    q = polar(0.30, a - 1.1, x, y)
    c.tube([(*q, z), (*polar(0.25, a, *q), z + 3.1)], 0.028, OAK, TIMBER, 3, 0.012)


def warrior(c, x, y, z, a, rng, coat, h=None, helm=BRIGHT, face=None, bears="spear"):
    """A Man in arms: coat, helm, shield and a spear, a bow or a sword."""
    h = h or rng.uniform(1.74, 1.92)
    coat = c.tint(coat, 0.15)
    c.lathe(x, y, [(0.27, z), (0.18, z + 0.46 * h), (0.24, z + 0.76 * h), (0.07, z + 0.86 * h)], coat, PLASTER, 6)
    c.blob(x, y, z + 0.91 * h, 0.12, (0.50, 0.36, 0.27), PLASTER, 1.1, 0, 2, 5, base=-1)
    c.lathe(*polar(-0.02, a, x, y), [(0.145, z + 0.91 * h), (0.14, z + 0.97 * h), (0, z + 1.09 * h)], helm, METAL, 6)
    hand = polar(0.34, a - 1.0, x, y)
    if bears == "spear":
        c.tube([(*hand, z), (*hand, z + 2.6)], 0.028, OAK, TIMBER, 3, 0.014)
    elif bears == "bow":
        m = np.array([*polar(0.5, a, x, y), z + 0.75 * h])
        t = np.linspace(-1, 1, 6)
        c.tube([m + np.array([*polar(-0.28 * k * k, a), 0.85 * k]) for k in t], 0.022, OAK, TIMBER, 3)
        c.tube([(x, y, z + 0.78 * h), tuple(m)], 0.05, coat, PLASTER, 4)
    else:
        c.tube([(*hand, z + 0.55 * h), (*polar(0.4, a, *hand), z + 1.25 * h)], 0.04, BRIGHT, METAL, 3, 0.012)
    if bears != "bow":
        shield(c, *polar(0.32, a + 0.7, x, y), z + 0.60 * h, a, 0.40, face if face is not None else np.multiply(coat, 0.7), BRIGHT, 1.0, 7)


def ranks(rng, x, y, a, wide, deep, gap_, keep=1.0, mess=0.25):
    """Places of a company that faces `a`: `wide` abreast and `deep` ranks, as (x, y, a)."""
    spots = []
    for i in range(deep):
        for j in range(wide):
            if rng.random() < keep:
                q = polar((j - (wide - 1) / 2) * gap_ + rng.normal(0, mess), a + math.pi / 2, *polar(-i * gap_ * 1.15 + rng.normal(0, mess), a, x, y))
                spots.append((*q, a + rng.normal(0, mess * 0.6)))
    return spots


def ladder(c, foot, top, rng, climbers=4):
    """A scaling ladder from `foot` to `top` with Orcs on its rungs."""
    foot, top = np.asarray(foot, float), np.asarray(top, float)
    d = top - foot
    a = math.atan2(d[1], d[0])
    side = np.array([*polar(0.38, a + math.pi / 2), 0])
    for s in (-1, 1):
        c.tube([foot + s * side, top + s * side + d / np.linalg.norm(d) * 0.9], 0.07, np.asarray(OAK) * 1.6, TIMBER, 4)
    n = int(np.linalg.norm(d) / 0.55)
    for t in np.linspace(0.03, 0.98, n):
        c.tube([foot + d * t - side, foot + d * t + side], 0.045, np.asarray(OAK) * 1.4, TIMBER, 3)
    back = np.array([*polar(-0.32, a), 0.12])
    for t in np.sort(rng.uniform(0.08, 0.9, climbers)):
        orc(c, *(foot + d * t + back), a, rng, "blade")


def ram(c, line, level, s, length, rng):
    """A great trunk carried by two files of Orcs along a road, its head `s` metres down the line."""
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line[:, :2], axis=0).T))])
    at = lambda q: np.array([np.interp(q, run, line[:, 0]), np.interp(q, run, line[:, 1]), np.interp(q, run, level)])
    head, tail = at(s), at(s + length)
    a = math.atan2(*(head - tail)[1::-1])
    up = np.array([0, 0, 1.25])
    c.tube([tail + up, head + up], 0.55, np.asarray(OAK) * 1.3, TIMBER, 9, 0.48)
    c.tube([head + up, head + up + np.array([*polar(0.9, a), 0])], 0.56, IRON_, METAL, 9, 0.2)
    for q in np.arange(1.0, length, 1.15):
        m = at(s + q)
        for v in (-1, 1):
            orc(c, *polar(v * 0.95, a + math.pi / 2, *m[:2]), m[2], a, rng, "blade")


def troll(c, x, y, z, a, h, rng, hide=(0.11, 0.13, 0.11)):
    """A hill-troll with a heavy hammer."""
    put = lambda u, v, q: (*polar(u * h, a, *polar(v * h, a + math.pi / 2, x, y)), z + q * h)
    c.lathe(x, y, [(0.17 * h, z + 0.30 * h), (0.25 * h, z + 0.50 * h), (0.28 * h, z + 0.72 * h), (0.14 * h, z + 0.88 * h), (0, z + 0.9 * h)], hide, ROCK, 9)
    c.blob(*put(0.13, 0, 0.90), 0.12 * h, hide, ROCK, 1.0, 0.08, 5, 8, base=-1)
    c.lathe(*put(0, 0, 0)[:2], [(0.27 * h, z + 0.26 * h), (0.25 * h, z + 0.46 * h)], np.asarray(OAK) * 0.7, PLASTER, 9)
    for t in (-1, 1):
        step = 0.10 * t
        c.tube([put(0, 0.11 * t, 0.38), put(step + 0.04, 0.13 * t, 0.2), put(step, 0.13 * t, 0)], 0.10 * h, hide, ROCK, 7, 0.08 * h)
        hand = put(0.30, 0.24 * t, 0.40) if t > 0 else put(0.24, -0.34, 0.80)
        c.tube([put(0, 0.26 * t, 0.76), put(0.08, 0.37 * t, 0.56), hand], 0.08 * h, hide, ROCK, 7, 0.055 * h)
    c.tube([put(0.20, -0.34, 0.62), put(0.32, -0.34, 1.18)], 0.028 * h, OAK, TIMBER, 5)
    c.tube([put(0.32, -0.46, 1.18), put(0.32, -0.22, 1.18)], 0.075 * h, IRON_, METAL, 7)


def fell_beast(c, x, y, z, a, s, rng, bank=0.0):
    """A Nazgul on a winged beast: a naked body, a long neck and webs of hide between horned fingers."""
    hide, robe = (0.055, 0.050, 0.052), (0.014, 0.013, 0.016)
    d = np.array([math.cos(a), math.sin(a), 0.0])
    side = np.array([-math.sin(a) * math.cos(bank), math.cos(a) * math.cos(bank), math.sin(bank)])
    up = np.array([0, 0, 1.0])
    m = np.array([x, y, z], float)
    put = lambda u, v, q: m + d * u * s + side * v * s + up * q * s
    c.tube(spline([put(-1.5, 0.1, -0.10), put(-0.9, 0, 0), put(-0.45, 0, 0.02)], 0.1 * s), 0.02 * s, hide, PLASTER, 6, 0.09 * s)
    c.tube([put(-0.48, 0, 0.02), put(-0.1, 0, 0.03), put(0.3, 0, 0.05)], 0.13 * s, hide, PLASTER, 8, 0.10 * s)
    c.tube(spline([put(0.26, 0, 0.05), put(0.55, 0, 0.20), put(0.80, 0, 0.18), put(0.98, 0, 0.06)], 0.08 * s), 0.09 * s, hide, PLASTER, 7, 0.05 * s)
    c.tube([put(0.94, 0, 0.09), put(1.05, 0, 0.03), put(1.22, 0, -0.04)], 0.07 * s, hide, PLASTER, 6, 0.02 * s)
    for t in (-1, 1):
        wrist = put(0.42, 0.62 * t, 0.34)
        root = [put(0.22, 0.08 * t, 0.08), wrist]
        c.tube(root, 0.045 * s, hide, PLASTER, 5, 0.03 * s)
        tips = [put(0.40, 1.75 * t, 0.20), put(-0.15, 1.55 * t, 0.10), put(-0.55, 1.10 * t, 0.02), put(-0.62, 0.55 * t, 0.0), put(-0.42, 0.06 * t, 0.02)]
        for q in tips[:4]:
            c.tube([wrist, (wrist + q) / 2 + up * 0.05 * s, q], 0.022 * s, hide, PLASTER, 4, 0.005 * s)
        for p, q in zip(tips, tips[1:]):
            # The web sags between two fingers.
            hem = (p + q) / 2 * 0.86 + wrist * 0.14
            both(c, np.stack([np.stack([wrist, wrist, wrist]), np.stack([p, hem, q])]), np.multiply(hide, 0.8), PLASTER)
    q = put(0.02, 0, 0.10)
    person(c, *q, a, 0.52 * s if s < 5 else 2.4, robe, robe, robe)


def host_of(c, spots, make, thin=3):
    """Set someone on every place of a host; phones get one in `thin`."""
    for k, spot in enumerate(spots):
        with c.spare(k % thin > 0):
            make(k, *spot)
