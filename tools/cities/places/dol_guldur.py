"""Dol Guldur on the bald hill of Amon Lanc in the south of Mirkwood.

The Fellowship of the Ring, book II, chapters 2 and 6, and Unfinished Tales, "The History of
Galadriel and Celeborn". A stony height where nothing wholesome grows, over a dark forest of
fir. Its form is never described: the hill cloven by a ravine, the squat keep on one crag, the
riven tower on the other, the ditches and the stakes are a reconstruction.
The pits stand apart: there Thrain was held and Gandalf found him (The Council of Elrond and
Unfinished Tales, "The Quest of Erebor"). No book describes them.
"""

import math

import numpy as np

from kit import *

IRON = (0.105, 0.102, 0.098)
ROOF = (0.045, 0.045, 0.050)
SICK = (0.17, 0.30, 0.05)
DARK = (0.006, 0.007, 0.006)
CLEFT = spline([(34, -260), (26, -180), (12, -70), (4, 20), (-14, 90), (-46, 210)], 6)
ROAD = spline([(420, -1300), (260, -760), (90, -520), (-60, -400), (10, -320), (30, -250), (26, -180), (14, -84), (6, 6)], 7)
WESTERN, EASTERN = (-70.0, 16.0), (84.0, 6.0)
# The wall runs in salients along the south and the east; crags guard the north.
FRONT = [np.array(p, float) for p in (
    [(-262, 44), (-246, -58), (-184, -66), (-150, -150), (-78, -136), (-34, -196), (14, -190)],
    [(40, -186), (92, -214), (124, -146), (206, -150), (218, -62), (286, -30), (262, 60), (196, 92)])]
INNER = [np.array(p, float) for p in ([(-152, 10), (-128, -62), (-62, -76), (-18, -52)], [(34, -62), (92, -86), (150, -48), (156, 24)])]


def ditch(line):
    line = dense(line, 6)
    d = np.gradient(line, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    line = line + 27 * np.column_stack([d[:, 1], -d[:, 0]])
    return np.vstack([line[::4], line[-1:]])


DITCHES = [ditch(line) for line in FRONT]


def build():
    c = City(1051)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x / 1.32, y / 0.96)
        rim = r + 26 * noise(x, y, 90) + 8 * noise(x, y, 26)
        z = 112 * smooth(290, 46, rim)
        # Ledges of rock, sheer on the north side.
        step = 26.0
        shelf = np.floor(z / step) * step + step * smooth(0.5, 1.0, (z / step) % 1)
        z = np.where(r < 330, 0.35 * z + 0.65 * shelf, z)
        trench = np.min([gap(x, y, line)[0] for line in DITCHES], 0)
        z = z - 9 * smooth(11, 4, trench + 2 * noise(x, y, 20))
        west = np.hypot((x - WESTERN[0]) / 1.2, y - WESTERN[1])
        east = np.hypot(x - EASTERN[0], y - EASTERN[1])
        z = np.maximum(z, 134 * smooth(74, 46, west + 5 * noise(x, y, 30)))
        z = np.maximum(z, 116 * smooth(60, 34, east + 5 * noise(x, y, 30)))
        d, along = gap(x, y, CLEFT)
        floor = 10 + 88 * smooth(0.05, 0.62, along) - 60 * smooth(0.75, 1, along)
        z = np.minimum(z, floor + 2.6 * np.maximum(0, d - 8 - 3 * noise(x, y, 24)))
        road, _ = gap(x, y, ROAD)
        z = z + 6 * noise.broken(x, y, 50, 4) * smooth(8, 20, road) * smooth(330, 260, r) * smooth(44, 62, np.minimum(west, east + 14))
        return z + 5 * noise.soft(x, y, 130) * smooth(250, 420, r) + 120 * smooth(900, 1700, r) * noise.broken(x, y, 500, 3)

    def extra(x, y, z, slope):
        r = np.hypot(x / 1.32, y) + 20 * noise(x, y, 60)
        yield 0.9 * smooth(330, 250, r), (0.085, 0.078, 0.060), GRASS

    far = np.arange(-1500, -355, 50)
    grid = np.concatenate([far, np.arange(-350, 351, 6.2), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.055, 0.068, 0.034), (0.135, 0.128, 0.118), extra=extra, steep=(0.40, 0.70)))
    c.road(ROAD, 7, (0.14, 0.128, 0.105), GRASS, lift=0.5)
    for line in FRONT:
        broken(c, line, 17, 1.0)
    for line in INNER:
        broken(c, line, 14, 0.8)
    gate(c)
    stakes(c)
    hovels(c)
    squat_keep(c)
    riven_tower(c)
    away_ = lambda x, y: gap(x, y, ROAD)[0] > 9
    for _ in range(300):
        a, r = rng.uniform(0, TAU), rng.uniform(215, 320)
        x, y = polar(r, a)
        if away_(x, y) and min(gap(x, y, line)[0] for line in FRONT) > 8:
            snag(c, x, y, rng.uniform(5, 13))
    # Mirkwood presses close on every side.
    count = 0
    while count < 5000:
        a, r = rng.uniform(0, TAU), 330 + 900 * rng.random() ** 1.35
        x, y = polar(r, a)
        if r + 30 * noise(x, y, 60) < 345 or not away_(x, y):
            count += 0.1
            continue
        count += 1
        near = r < 480
        size = rng.uniform(4.6, 8.6) if near else rng.uniform(6.5, 11)
        dark = np.array([0.020, 0.036, 0.021]) * rng.uniform(0.7, 1.35)
        if rng.random() < 0.72:
            z = c.at(x, y)
            h = size * 4.2
            for k in range(3 if near else 2):
                low = z + h * (0.08 + 0.27 * k)
                c.lathe(x, y, [(size * (1 - 0.26 * k), low), (0, low + h * 0.42)], dark * (0.8 + 0.25 * k), LEAVES, 6, turn=rng.uniform(0, 6))
        else:
            c.blob(x, y, c.at(x, y) + size * 1.3, size, dark * 1.25, tall=0.8, rings=3, sides=6)
    pits(c)
    c.reach = 18
    return c


def snag(c, x, y, h):
    z = c.at(x, y)
    a = c.rng.uniform(0, TAU)
    tone = c.tint((0.12, 0.105, 0.085), 0.2)
    c.tube([(x, y, z - 0.6), (*polar(0.08 * h, a, x, y), z + 0.5 * h), (*polar(0.05 * h, a + 1, x, y), z + h)], 0.05 * h, tone, TIMBER, 5, 0.01 * h)
    for k in range(4):
        b = a + 1.7 * k
        p = np.array([*polar(0.07 * h, a, x, y), z + h * (0.38 + 0.13 * k)])
        q = np.array([*polar(h * 0.30, b, *p[:2]), p[2] + 0.12 * h])
        c.tube([p, (p + q) / 2 + (0, 0, 0.05 * h), q], 0.022 * h, tone, TIMBER, 3, 0.006 * h)


def spikes(c, x, y, r, z, n=6, tall=6.0):
    for k in range(n):
        c.lathe(*polar(r, k * TAU / n, x, y), [(0.9, z), (0.6, z + tall * 0.5), (0, z + tall)], IRON, ASHLAR, 4, flat=True)


def slit(c, x, y, z, a, w, h, lit):
    glow = c.rng.random() < lit
    c.window(x, y, z, a, w, h, color=SICK if glow else DARK, frame=0, out=0.45, glow=glow)


def broken(c, line, tall, size):
    """A wall of black stone, breached and sunk in places, with square towers on its salients."""
    rng = c.rng
    path = dense(line, 6)
    level = c.height(path[:, 0], path[:, 1])
    level = np.convolve(np.pad(level, 4, mode="edge"), np.ones(9) / 9, "valid")
    run, tops, drop = [], [], 0.0
    for p, z in [*zip(path, level), (None, 0)]:
        drop = float(np.clip(drop + rng.normal(0, 1.5), 0, tall * 0.7))
        if p is not None and rng.random() > 0.045:
            run.append(p)
            tops.append(z + tall - drop)
            continue
        if len(run) > 2:
            q = np.array(run)
            c.wall(q, np.array(tops) - tall - 18, np.array(tops), 5 * size, IRON, batter=0.1, merlons=2.8, tall=1.8)
        run, tops = [], []
    for i, p in enumerate(line):
        d = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
        a = math.atan2(d[1], d[0])
        z, w, h = c.at(*p), 15 * size, (tall + rng.uniform(4, 24)) * size
        c.prism(c.corners(*p, a, w, w), z - 20, z + h, IRON, ASHLAR, taper=0.84)
        if rng.random() < 0.5:
            c.ruin(*p, a, w * 0.84, w * 0.84, z + h, 9, IRON, 3)
        else:
            c.prism(c.corners(*p, a, w * 0.98, w * 0.98), z + h, z + h + 2, IRON, ASHLAR)
            horns(c, c.corners(*p, a, w * 0.9, w * 0.9), z + h + 1.5, 9 * size)
        for k in range(4):
            b = a + k * math.pi / 2
            for u in np.arange(6, h - 4, 8):
                slit(c, *polar(w * (0.5 - 0.08 * u / h), b, *p), z + u, b, 1.0, 3.2, 0.3)


def horns(c, corners, z, tall):
    """Crooked iron spikes at the corners, bent inward."""
    middle = np.mean(corners, axis=0)
    for p in corners:
        d = (p - middle) / np.linalg.norm(p - middle)
        path = [(*(p + d * 0.2), z), (*(p + d * tall * 0.3), z + tall * 0.5), (*(p + d * tall * 0.05), z + tall)]
        c.tube(spline(path, tall / 4), tall * 0.11, IRON, ASHLAR, 4, 0.05)


def gate(c):
    """The way in leads up the ravine, under a wall thrown across it."""
    z = c.at(27, -188)
    c.arch(27, -188, -math.pi / 2 - 0.08, 8, 11, 10, 22, 24, z - 0.5, IRON, door=DARK)
    for side in (-1, 1):
        x = 27 + side * 17
        c.prism(c.corners(x, -188, 0.08 * side, 15, 17), z - 14, z + 38 + 9 * side, IRON, ASHLAR, taper=0.8)
        horns(c, c.corners(x, -188, 0.08 * side, 12, 13), z + 37 + 9 * side, 12)
        for u in (10, 20, 30):
            slit(c, x, -196.2 + 0.05 * u, z + u, -math.pi / 2, 1.2, 4, 0.6)


def stakes(c):
    """Rows of sharpened trunks lean out over the ditches."""
    rng = c.rng
    for line in DITCHES:
        for p in dense(line, 3.2):
            if gap(*p, ROAD)[0] < 13 or rng.random() < 0.12:
                continue
            near = min((q for wall_ in FRONT for q in dense(wall_, 8)), key=lambda q: math.dist(p, q))
            d = (p - near) / max(1e-6, math.dist(p, near))
            for off in (-8, 9):
                q = p + d * off + rng.normal(0, 0.8, 2)
                z, h = c.at(*q), rng.uniform(4, 7)
                c.tube([(*q, z - 1), (*(q + d * h * 0.55), z + h * 0.8)], 0.32, c.tint((0.12, 0.10, 0.075), 0.2), TIMBER, 4, 0.03)


def hovels(c):
    rng = c.rng
    count = 0
    while count < 74:
        x, y = rng.uniform(-250, 260), rng.uniform(-180, 60)
        inside_ = gap(x, y, np.vstack([FRONT[0], FRONT[1]]))
        south = any(inside(x, y, np.vstack([line, [(0, 40)]])) for line in FRONT)
        count += 0.05
        if not south or inside_[0] < 14 or gap(x, y, CLEFT)[0] < 26 or min(gap(x, y, line)[0] for line in INNER) < 14:
            continue
        if math.dist((x, y), WESTERN) < 84 or math.dist((x, y), EASTERN) < 60:
            continue
        count += 1
        a = rng.uniform(0, math.pi)
        c.house(x, y, a, rng.uniform(10, 17), rng.uniform(7, 9), c.at(x, y), 5, 5, ROOF, IRON, ASHLAR, sunk=8, chimney=0.2, door=False)


def squat_keep(c):
    """The keep on the western crag: heavy slabs heaped on one another, each set askew."""
    x, y = WESTERN
    z = c.at(x, y)
    slabs = ((0, 0, 0.12, 96, 60, -40, 34, 0.92), (-14, 4, 0.0, 62, 46, 34, 66, 0.9), (-20, 6, -0.16, 40, 36, 66, 92, 0.88))
    for n, (dx, dy, a, l, w, lo, hi, taper) in enumerate(slabs):
        p = (x + dx, y + dy)
        c.prism(c.corners(*p, a, l, w), z + lo, z + hi, np.asarray(IRON) * (1 - 0.07 * n), ASHLAR, taper=taper)
        c.prism(c.corners(*p, a, l * taper + 3, w * taper + 3), z + hi, z + hi + 2, IRON)
        line = dense([*c.corners(*p, a, l * taper + 1, w * taper + 1), c.corners(*p, a, l * taper + 1, w * taper + 1)[0]], 6)
        c.wall(line[::-1] if not turns_right(line, p) else line, z + hi, z + hi + 4.5, 2.4, IRON, merlons=3, tall=2.4)
        for k in range(4):
            b = a + k * math.pi / 2
            run, half = (w, l / 2) if k % 2 == 0 else (l, w / 2)
            for u in np.arange(-run / 2 + 6, run / 2 - 4, 8.5):
                for level in np.arange(max(lo, 0) + 6, hi - 6, 11):
                    h = 1 - (1 - taper) * (level - lo) / (hi - lo)
                    slit(c, *polar(u * h, b + math.pi / 2, *polar(half * h, b, *p)), z + level, b, 1.5, 5, 0.42)
            # Buttresses like roots grip the crag.
            if n == 0:
                for u in np.arange(-run / 2 + 2, run / 2, 13):
                    q = polar(u, b + math.pi / 2, *polar(half + 1, b, *p))
                    c.prism(c.corners(*q, b, 13, 4), z - 44, z + 24, IRON, ASHLAR, taper=0.3)
        horns(c, c.corners(*p, a, l * taper + 2, w * taper + 2), z + hi + 3, 20 - 3 * n)
    p = (x + 34, y - 14)
    c.lathe(*p, [(11, z - 20), (9, z + 40), (7.5, z + 78), (10.5, z + 84), (10.5, z + 86), (0, z + 86)], IRON, ASHLAR, 6, flat=True)
    horns(c, [np.array(polar(9.5, k * TAU / 5, *p)) for k in range(5)], z + 85, 17)
    for k in range(6):
        for level in (44, 56, 68):
            slit(c, *polar(7.8, (k + 0.5) * TAU / 6, *p), z + level, (k + 0.5) * TAU / 6, 1.1, 4, 0.5)


def riven_tower(c):
    """The tower on the eastern crag, split from its crown to the third storey, lit from within."""
    x, y = EASTERN
    z = c.at(x, y)
    rng = c.rng
    c.lathe(x, y, [(38, z - 34), (32, z), (29, z + 16), (31, z + 18), (31, z + 20), (0, z + 20)], IRON, ASHLAR, 9, flat=True)
    horns(c, [np.array(polar(30, k * TAU / 9, x, y)) for k in range(9)], z + 19, 14)
    top = 158.0
    for start, tall in ((0.5, 1.0), (0.5 + math.pi, 0.70)):
        # Each half is a thick shell; the two lean apart over the cleft between them.
        a = np.linspace(start + 0.16, start + math.pi - 0.16, 15)
        lean = np.array(polar(1, start + math.pi / 2))
        ragged = rng.uniform(-9, 5, 15) - 16 * np.abs(np.linspace(-1, 1, 15)) ** 3
        rows = np.linspace(0, 1, 9)

        def skin(radius):
            grid = np.empty((9, 15, 3))
            for i, t in enumerate(rows):
                r = radius * (1.06 - 0.34 * t + 0.10 * t**4)
                h = 18 + (top * tall - 18 + ragged) * t
                grid[i] = np.column_stack([x + lean[0] * (1 + 9 * t**2) + r * np.cos(a), y + lean[1] * (1 + 9 * t**2) + r * np.sin(a), z + h])
            return grid

        outer, inner = skin(25), skin(19)
        c.surface(outer, IRON, ASHLAR, flat=True)
        c.surface(inner[:, ::-1], np.asarray(IRON) * 0.7, ASHLAR, flat=True)
        c.surface(np.stack([outer[-1], inner[-1]]), IRON, ASHLAR, flat=True)
        c.surface(np.stack([inner[:, 0], outer[:, 0]], 1), IRON, ASHLAR, flat=True)
        c.surface(np.stack([outer[:, -1], inner[:, -1]], 1), IRON, ASHLAR, flat=True)
        for i in range(1, 8):
            for k in range(1, 14, 2):
                if rng.random() < 0.6:
                    q = outer[i, k]
                    m = (a[k] + a[k - 1]) / 2
                    slit(c, *((outer[i, k] + outer[i, k - 1]) / 2)[:2], q[2] - 5, m, 1.3, 5, 0.5)
        for k in range(1, 14, 3):
            q = outer[-1, k]
            c.tube(spline([q, q + np.array([*polar(6, a[k]), 9]), q + np.array([*polar(1, a[k]), 22 * tall])], 5), 1.9, IRON, ASHLAR, 4, 0.05)
    # The light of the Necromancer stands in the cleft.
    c.lathe(x, y, [(5, z + 20), (2.6, z + 52), (3.4, z + 74), (0, z + 104)], SICK, GLOW, 6)
    # A bridge without a parapet joins the two crags high over the ravine.
    west = np.array((WESTERN[0] + 42, WESTERN[1] - 13))
    east = np.array((x - 28, y - 2))
    h = z + 18
    c.bridge((*west, h + 8), (*east, h), 6, 2, IRON, 2, 3, 0.6, foot=c.at(4, 20) - 6, pier=5)


def pits(c):
    """The dungeons under the hill: a round shaft, cells behind bars, and one that stands open."""
    rng = c.rng
    x, y = 3000.0, 0.0
    rock, wall, iron = (0.115, 0.112, 0.105), (0.15, 0.146, 0.136), (0.055, 0.052, 0.05)
    glow = (0.22, 0.55, 0.20)
    n, r, h = 16, 15.0, 9.0
    corner = lambda q, k: polar(q, (k + 0.5) * TAU / n, x, y)
    # The floor is a ring round the shaft.
    for k in range(n):
        c.quads([(*corner(5.2, k), 0), (*corner(r + 3, k), 0), (*corner(r + 3, k + 1), 0), (*corner(5.2, k + 1), 0)], rock, PAVING)
        c.quads([(*corner(5.2, k + 1), 0), (*corner(5.2, k + 1), -16), (*corner(5.2, k), -16), (*corner(5.2, k), 0)], (0.085, 0.09, 0.08), ASHLAR)
        a = (k + 1) * TAU / n
        side = r * math.cos(math.pi / n)
        half = r * math.sin(math.pi / n)
        put = lambda u, v: polar(v, a + math.pi / 2, *polar(side + u, a, x, y))
        cell = k % 2 == 0 and k != 8
        if k == 8:
            # A stair comes down from the keep.
            c.stairs(*put(0.4, 0), a, 2 * half, 0, 7.5, 12, rock, 24)
            for s in (-1, 1):
                p, q = put(0, s * half), put(13, s * half)
                line = [(*p, 0), (*q, 0), (*q, h + 3), (*p, h + 3)]
                c.quads(line if s > 0 else line[::-1], wall, ASHLAR)
            continue
        if not cell:
            c.quads([(*put(0, half), 0), (*put(0, -half), 0), (*put(0, -half), h), (*put(0, half), h)], wall, ASHLAR)
            c.lathe(*put(-0.5, 0), [(0.05, 3.3), (0.42, 3.7), (0.38, 3.8), (0, 3.7)], iron, METAL, 8)
            c.lathe(*put(-0.5, 0), [(0.28, 3.72), (0.2, 4.2), (0, 4.9)], glow, GLOW, 7)
            c.box(*put(-0.25, 0), a, 0.6, 0.1, 3.3, 3.42, iron, METAL)
            continue
        # A cell: low, deep, with bars across its mouth.
        w = half * 0.72
        for s in (-1, 1):
            v0, v1 = s * half, s * w
            line = [(*put(0, max(v0, v1)), 0), (*put(0, min(v0, v1)), 0), (*put(0, min(v0, v1)), h), (*put(0, max(v0, v1)), h)]
            c.quads(line, wall, ASHLAR)
            line = [(*put(0, v1), 0), (*put(5, v1), 0), (*put(5, v1), 3.4), (*put(0, v1), 3.4)]
            c.quads(line if s > 0 else line[::-1], rock, ROCK)
        c.quads([(*put(0, w), 3.4), (*put(0, -w), 3.4), (*put(0, -w), h), (*put(0, w), h)], wall, ASHLAR)
        c.quads([(*put(5, w), 0), (*put(5, -w), 0), (*put(5, -w), 3.4), (*put(5, w), 3.4)], np.asarray(rock) * 0.6, ROCK)
        c.quads([(*put(0, -w), 3.4), (*put(0, w), 3.4), (*put(5, w), 3.4), (*put(5, -w), 3.4)], np.asarray(rock) * 0.5, ROCK)
        c.quads([(*put(0, -w), 0.02), (*put(5, -w), 0.02), (*put(5, w), 0.02), (*put(0, w), 0.02)], np.asarray(rock) * 0.7, ROCK)
        open_ = k == 4
        for v in np.linspace(-w + 0.1, w - 0.1, 13):
            if open_ and v > 0:
                # The door of one cell has swung out.
                c.box(*put(-(v + 0.1), w * 0.02), a, 0.09, 0.09, 0, 3.0, iron, METAL)
            else:
                c.box(*put(0.1, v), a, 0.1, 0.1, 0, 3.4, iron, METAL)
        for level in (0.4, 1.7, 2.9):
            c.box(*put(0.1, -w / 2 if open_ else 0), a, 0.12, w if open_ else 2 * w, level, level + 0.12, iron, METAL)
            if open_:
                c.box(*put(-w / 2, w * 0.02), a, w, 0.12, level, level + 0.12, iron, METAL)
        c.box(*put(4.2, 0.6), a, 0.9, 2.0, 0, 0.35, (0.16, 0.13, 0.07), THATCH)
        for u in (-0.9, 0.9):
            c.tube([(*put(4.9, u), 2.3), (*put(4.6, u), 1.5), (*put(4.3, u * 1.1), 0.5), (*put(3.7, u), 0.08)], 0.05, iron, METAL, 5)
    # Ribs of black stone, and a chain with a cage over the shaft.
    for k in range(0, n, 2):
        a = (k + 0.5) * TAU / n
        c.prism(c.corners(*polar(r - 0.3, a, x, y), a, 1.7, 1.5), 0, h + 0.8, (0.075, 0.073, 0.072), BASALT, taper=0.8)
    for k in range(8):
        a = (k + 0.5) * TAU / 8
        c.box(*polar(5.4, a, x, y), a, 0.7, 4.3, 0, 0.55, wall, ASHLAR)
        c.lathe(*polar(5.4, a + TAU / 16, x, y), [(0.34, 0), (0.26, 1.2), (0, 1.9)], iron, METAL, 4, flat=True)
    c.lathe(x, y, [(5.2, -5.5), (0, -5.5)], (0.06, 0.14, 0.05), GLOW, 16)
    for k in range(30):
        z = 2.7 + 0.3 * k
        c.box(x, y, k % 2 * math.pi / 2, 0.05, 0.16, z, z + 0.34, iron, METAL)
    for k in range(12):
        a = k * TAU / 12
        c.tube([(*polar(0.1, a, x, y), 2.7), (*polar(0.95, a, x, y), 2.0), (*polar(1.0, a, x, y), 0.6), (*polar(0.6, a, x, y), 0.1)], 0.05, iron, METAL, 4)
    for z in (0.1, 1.2, 2.0):
        c.tube([(*polar((0.62, 1.03, 0.98)[(0.1, 1.2, 2.0).index(z)], a, x, y), z) for a in np.linspace(0, TAU, 17)], 0.05, iron, METAL, 4)
    for _ in range(60):
        a, q = rng.uniform(0, TAU), rng.uniform(7, 14)
        c.blob(*polar(q, a, x, y), 0, rng.uniform(0.08, 0.35), rock, ROCK, 0.6, 0.35, 3, 5, base=0)
