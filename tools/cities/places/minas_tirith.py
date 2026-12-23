"""Minas Tirith: seven walls on the Hill of Guard, a keel of rock and the White Tower.

The Return of the King, book V, chapter 1. Seven levels, each a hundred feet above the
last, the gates turned to different sides, a pier of rock cutting every circle but the
first, the tower fifty fathoms high. Radii, streets and houses are a reconstruction.
"""

import math

import numpy as np

from kit import *

RADII = (400, 344, 291, 240, 191, 144, 100)
FLOOR = [6 + 30 * k for k in range(7)]
SHIFT = [-13 * k for k in range(7)]
# The Great Gate looks east, the second south-east, the third north-east and so on.
GATES = [0.0, -0.75, 0.75, -0.8, 0.85, -0.95, 0.42]
WEST = 2.62
ROOFS = (SLATE, SLATE, (0.17, 0.20, 0.22), (0.23, 0.24, 0.24), (0.24, 0.19, 0.15), (0.20, 0.25, 0.26))
WALLS = (WHITE, WHITE, PALE, (0.62, 0.57, 0.48), (0.66, 0.64, 0.60), (0.55, 0.52, 0.46))
BANNER = (0.75, 0.75, 0.74)


def build():
    c = City(944)
    noise = c.noise

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        plain = 1.5 * noise.soft(x, y, 260) + 0.01 * np.maximum(0, -x)
        wild = noise.broken(x, y, 210, 5)
        # Mindolluin climbs in the west and sends one narrow shoulder to the hill.
        slope = np.maximum(0, -x - 330 - 70 * noise(x, y, 180))
        mountain = slope * (0.72 + 0.5 * wild) + 60 * wild * smooth(0, 160, slope)
        ridge = smooth(135, 30, np.abs(y + 14) + 26 * noise(x, y, 70)) * smooth(-150, -235, x)
        shoulder = ridge * (150 + 46 * noise.broken(x, y, 90, 4) + 0.25 * np.maximum(0, -x - 330))
        flank = smooth(330, 200, np.abs(y)) * smooth(-215, -345, x) * (74 + 62 * wild)
        return plain + np.maximum(np.maximum(mountain, shoulder), flank)

    fields = [(c.rng.uniform(-150, 900), c.rng.uniform(-900, 900)) for _ in range(300)]
    crops = [(0.22, 0.20, 0.08), (0.17, 0.19, 0.065), (0.20, 0.19, 0.08), (0.18, 0.18, 0.07), (0.19, 0.21, 0.08), (0.15, 0.18, 0.055)]
    sorts = c.rng.integers(0, len(crops), len(fields))

    def paint(x, y, z, steep):
        color = np.empty((*x.shape, 3))
        near = np.full(x.shape, 1e9)
        own = np.zeros(x.shape, int)
        for k, (u, v) in enumerate(fields):
            d = np.maximum(np.abs((x - u) * 0.94 + (y - v) * 0.34), 1.5 * np.abs((y - v) * 0.94 - (x - u) * 0.34))
            own = np.where(d < near, k, own)
            near = np.minimum(d, near)
        color[:] = np.asarray(crops)[sorts[own]]
        meadow = smooth(520, 430, np.hypot(x, y))[..., None]
        color += (np.asarray(TURF) - color) * meadow
        bare = smooth(0.42, 0.75, steep + 0.12 * noise(x, y, 30))[..., None]
        rock = np.asarray(CLIFF) * (1.05 + 0.25 * noise(x, y, 45))[..., None]
        color = color + (rock - color) * bare
        snow = smooth(390, 520, z + 50 * noise(x, y, 60))[..., None] * smooth(1.6, 0.9, steep)[..., None]
        color += (np.array((0.72, 0.75, 0.80)) - color) * snow
        kind = np.where(bare[..., 0] > 0.5, ROCK, np.where((meadow[..., 0] > 0.5) | (z > 14), GRASS, SOIL))
        return color, np.where(snow[..., 0] > 0.5, PLASTER, kind)

    west = np.concatenate([np.arange(-1150, -520, 30), np.arange(-520, -150, 11)])
    xs = np.concatenate([west, np.arange(-150, 430, 22), np.arange(430, 1000, 30)])
    ys = np.concatenate([np.arange(-1000, -420, 32), np.arange(-420, 420, 14), np.arange(420, 1001, 32)])
    hidden = lambda x, y: (np.hypot(x, y) < 382) & (x > -170)
    c.ground(xs, ys, height, paint, hidden)

    # The keel in plan: a wedge from behind the Great Gate to the citadel.
    def keel(x):
        """Half the width of the rock at a given x."""
        t = np.clip((318 - np.asarray(x, float)) / 330, 0, 1)
        return 1.5 + 46 * t**0.8

    def blocked(x, y, level, margin=6):
        if level and x > -110 and abs(y) < keel(x) + margin and x < 324:
            return True
        return c.at(x, y) > FLOOR[level] - 2

    top = FLOOR[6]
    columns = np.linspace(0, 1, 82)
    edge = [(318 - 400 * t, -float(keel(318 - 400 * t))) for t in columns[::-1]] + [(318 - 400 * t, float(keel(318 - 400 * t))) for t in columns[1:]]
    edge = np.asarray(edge)
    out = np.gradient(edge, axis=0)
    out = np.stack([out[:, 1], -out[:, 0]], 1) / np.linalg.norm(out, axis=1, keepdims=True)
    along = np.arange(len(edge)) * 5.0
    levels = np.linspace(0, 1, 30)
    rows = []
    for t in levels:
        z = 4 + (top + 1.5 - 4) * t
        # Ribs run up the face and break at ledges.
        ribs = noise.broken(along, np.full_like(along, z * 0.22), 44, 4) - 0.55
        ledge = noise.broken(along * 0.3 + 90, np.full_like(along, z), 40, 3) - 0.6
        rough = 17 * ribs + 7 * ledge + 1.6 * noise(along, np.full_like(along, z), 9)
        fade = 1 - smooth(0.9, 1, t)
        # The prow leans outward as it rises, like the bow of a ship.
        push = (7 * (1 - t) ** 1.6 + rough) * fade
        rows.append(np.column_stack([edge + out * push[:, None], np.full(len(edge), z)]))
    tone = np.asarray((0.50, 0.47, 0.42)) * (1 + 0.16 * noise(along[None], levels[:, None] * 180, 26))[..., None]
    c.surface(np.stack(rows), tone, ROCK)
    # Its flat top is a paved court with a parapet, high over the gate.
    n = len(edge) // 2
    left, right = edge[: n + 1], edge[::-1][: n + 1]
    c.surface(np.stack([np.column_stack([left, np.full(n + 1, top + 0.4)]), np.column_stack([right, np.full(n + 1, top + 0.4)])]), (0.46, 0.44, 0.39), PAVING, flat=True)
    rim = edge[(edge[:, 0] > 4)]
    c.wall(rim, top - 2, top + 0.4, 1.6, PALE, merlons=2.4, tall=0.9, batter=0)

    for k in range(7):
        r, cx, z = RADII[k], SHIFT[k], FLOOR[k]
        inner = RADII[k + 1] + SHIFT[k + 1] - cx if k < 6 else 0
        dark = k == 0
        color = (0.045, 0.045, 0.05) if dark else tuple(np.asarray(PALE) * (0.93 + 0.012 * k))
        below = -6 if dark else FLOOR[k - 1] - 3
        reach = WEST if k < 6 else math.pi
        # Paved ground of the circle.
        radii = np.linspace(1 if k == 6 else inner - 34, r, 7)
        angles = np.linspace(-reach, reach, max(40, int(2 * reach * r / 9)))
        floor = np.stack(np.broadcast_arrays(cx + radii[::-1, None] * np.cos(angles), radii[::-1, None] * np.sin(angles), float(z)), 2)[:, ::1]
        tint = (np.asarray((0.46, 0.44, 0.39)) * (1 + 0.12 * noise(floor[..., 0], floor[..., 1], 21))[..., None])
        c.surface(floor[::-1, ::-1], tint[::-1, ::-1], PAVING)
        # Its wall, broken by the gate.
        gate, half = GATES[k], (13 if dark else 8) / r
        if k < 6:
            parts = ((-reach, gate - half), (gate + half, reach))
        else:
            parts = ((gate + half, gate - half + TAU),)
        for a, b in parts:
            path = np.array(arc(r - 2.5, a, b, 7, cx))
            c.wall(path, below, z + (12 if dark else 1.2), 7 if dark else 5, color, BASALT if dark else ASHLAR, batter=0.10, merlons=3.4, tall=1.7 if dark else 1.4)
            span = abs(b - a) * r
            count = int(span / (46 if dark else 22))
            for j in range(count + 1):
                angle = a + (b - a) * (j + 0.5 * (count == 0)) / max(count, 1)
                x, y = polar(r - 2.5, angle, cx)
                if c.at(x, y) > z:
                    continue
                if dark or j % 3 == 1:
                    c.tower(x, y, below, 7.5 if dark else 4.6, z + (19 if dark else 7) - below, color, BASALT if dark else ASHLAR, sides=14, windows=0 if dark else 2)
                else:
                    x, y = polar(r + 1.2, angle, cx)
                    c.prism(c.corners(x, y, angle, 6.5, 4.2), below, z - 4, color, ASHLAR, taper=0.6)
            if not dark:
                # Two string courses bind the masonry.
                for share in (0.30, 0.72):
                    level = below + (z - below) * share
                    bulge = r + (1 - share) * 0.10 * (z + 1.2 - below)
                    band = np.array(arc(1, a, b, 7 / r))
                    ring = lambda off, h: np.column_stack([cx + (bulge + off) * band[:, 0], (bulge + off) * band[:, 1], np.full(len(band), h)])
                    c.surface(np.stack([ring(-0.3, level - 0.5), ring(0.5, level), ring(0.5, level + 0.7), ring(-0.3, level + 0.9)]), color, ASHLAR, flat=True)
                # Lights of the halls cut into the hill behind the wall.
                for level in (0.32, 0.62):
                    for j in range(int(span / 11)):
                        angle = a + (j + 0.5) * 11 / r
                        if angle < b and c.rng.random() < 0.55:
                            tall = z - below
                            lean = (1 - level) * 0.10 * tall
                            c.window(*polar(r + lean, angle, cx), below + tall * level, angle, 1.2, 3.0, out=0.14)

    gates(c)
    for k in range(6):
        circle(c, k, blocked)
    citadel(c)
    hallows(c, height)
    outskirts(c, fields)
    c.reach = 26
    return c


def gates(c):
    # The Great Gate: towers of the same black stone and doors of iron and steel.
    black = (0.05, 0.05, 0.056)
    for side in (-1, 1):
        c.tower(402, side * 19, -6, 12, 46, black, BASALT, sides=20, windows=0)
        c.box(394, side * 9.5, 0, 16, 7, -4, 32, (0.60, 0.58, 0.53))
    c.arch(397, 0, 0, 10, 17, 13, 26, 27, -0.5, (0.60, 0.58, 0.53), door=(0.09, 0.09, 0.10))
    c.wall([(403.5, -13), (403.5, 13)], 24, 27, 2, (0.60, 0.58, 0.53), merlons=2.6, tall=1.6)
    c.road([(404, 0), (470, 0), (600, 22), (800, 60), (985, 70)], 11, (0.36, 0.31, 0.23), lift=0.35)
    for k in range(1, 7):
        r, cx, z, low, angle = RADII[k], SHIFT[k], FLOOR[k], FLOOR[k - 1], GATES[k]
        white = tuple(np.asarray(PALE) * 1.0)
        x, y = polar(r - 3, angle, cx)
        c.arch(x, y, angle, 6, 9.5, 9, 17, 14, z, white, door=(0.10, 0.085, 0.07))
        for side in (-1, 1):
            u = polar(r - 1, angle + side * 10.5 / r, cx)
            c.tower(*u, low - 3, 4.8, z - low + 21, white, sides=16, windows=2)
        # A ramp climbs along the cliff to the sill of the gate.
        way = 1 if angle < 0 else -1
        run = min(150, 1.5 * (r + 9))
        a = np.linspace(0, 1, 30)
        angles = angle + way * (run * (1 - a)) / (r + 9)
        level = low + (z - low) * np.minimum(1, a * 1.06)
        for u, v, h in zip(angles, angles[1:], level[1:]):
            p = [polar(r + 0.5, u, cx), polar(r + 15, u, cx), polar(r + 15, v, cx), polar(r + 0.5, v, cx)]
            c.prism(p if way < 0 else p[::-1], low - 1, h, (0.60, 0.57, 0.50), ASHLAR, top_color=(0.42, 0.39, 0.33), top_kind=PAVING)
        outer = np.array([polar(r + 15, u, cx) for u in angles])
        flip = way > 0
        path, heights = (outer[::-1], level[::-1]) if flip else (outer, level)
        c.wall(path, heights - 1, heights, 0.9, white, merlons=0, batter=0, course=False)
        p = np.array([polar(r - 1, angle - 9 / r, cx), polar(r + 15, angle - 9 / r, cx), polar(r + 15, angle + 9 / r, cx), polar(r - 1, angle + 9 / r, cx)])
        c.prism(p, low - 1, z + 0.05, (0.60, 0.57, 0.50), ASHLAR, top_color=(0.42, 0.39, 0.33), top_kind=PAVING)
        # The way passes the rock through a lamplit tunnel on both sides.
        if k < 6:
            w = 318 - (330 * max(0.0, 0) + 0)
            for side in (-1, 1):
                x = cx + r - 22
                half = 1.5 + 46 * max(0.0, (318 - x) / 330) ** 0.8
                c.arch(x, side * (half + 3.0), side * math.pi / 2, 7, 9, 6, 15, 13, z, (0.58, 0.55, 0.49), door=(0.012, 0.011, 0.011))


def circle(c, k, blocked):
    """Streets of houses on one level."""
    r, cx, z = RADII[k], SHIFT[k], FLOOR[k]
    rng = c.rng
    depth = r + cx - RADII[k + 1] - SHIFT[k + 1]
    ramp = GATES[k + 1]
    climb = min(150, 1.5 * (RADII[k + 1] + 9)) / (RADII[k + 1] + 9)
    way = 1 if ramp < 0 else -1
    for line, back in enumerate((15.5, 28.0, depth - 2.5 if k else 44)):
        radius = r - back
        a = -WEST + 0.03
        while a < WEST - 0.03:
            length = rng.uniform(8.5, 17)
            a += (length + (0.0 if rng.random() < 0.55 else rng.uniform(1.5, 5))) / radius
            m = a - length / 2 / radius
            x, y = polar(radius, m, cx)
            if blocked(x, y, k, 9) or away(m, GATES[k]) * radius < 12:
                continue
            if line == 2:
                t = (m - ramp) * way
                if -14 / radius < t < climb + 0.05:
                    continue
            if k == 0 and away(m, 0) * radius < 34:
                continue
            turn = m + math.pi / 2
            pick = rng.random()
            if pick < 0.045:
                for _ in range(3):
                    u = polar(radius + rng.uniform(-3, 3), m + rng.uniform(-4, 4) / radius, cx)
                    c.tree(*u, rng.uniform(2, 3.4), z, detail=0)
                continue
            color, roof = WALLS[rng.integers(len(WALLS))], ROOFS[rng.integers(len(ROOFS))]
            wide = rng.uniform(8, 10.5)
            tall = rng.uniform(6.2, 11.5) - 1.2 * (line == 0)
            if pick < 0.13:
                # A turret house under a dome.
                size = rng.uniform(4.2, 5.4)
                c.box(x, y, turn, size * 2, size * 2, z - 1, z + tall * 0.75, color, PLASTER)
                c.lathe(x, y, [(size * 0.86, z + tall * 0.7), (size * 0.86, z + tall * 1.05), (size * 0.98, z + tall * 1.08)], color, PLASTER, 12)
                c.dome(x, y, z + tall * 1.08, size * 0.98, LEAD, sides=14, rings=4)
                for q in range(4):
                    u = turn + q * math.pi / 2
                    for v in (-0.45, 0.45):
                        c.window(*polar(size, u, *polar(v * size, u + math.pi / 2, x, y)), z + tall * 0.33, u, 0.9, 1.9)
            elif pick < 0.24:
                # A flat terrace with a parapet and a tent of vines.
                c.box(x, y, turn, length, wide, z - 1, z + tall, c.tint(color, 0.08), PLASTER, top_color=(0.42, 0.38, 0.32), top_kind=PAVING)
                p = c.corners(x, y, turn, length - 0.4, wide - 0.4)
                c.wall(np.vstack([p, p[:1]]), z + tall - 0.4, z + tall, 0.4, color, PLASTER, merlons=0, batter=0, course=False)
                for q, (u, run) in enumerate(((wide / 2, length), (length / 2, wide), (wide / 2, length), (length / 2, wide))):
                    face = turn - math.pi / 2 + q * math.pi / 2
                    for level in range(max(1, round(tall / 3.3))):
                        for j in range(int(run / 2.8)):
                            v = (j + 0.5) * run / int(run / 2.8) - run / 2
                            c.window(*polar(u, face, *polar(v, face + math.pi / 2, x, y)), z + 1.1 + level * 3.3, face, 0.95, 1.7)
            else:
                c.house(x, y, turn, length, wide, z, tall, rise=wide * rng.uniform(0.34, 0.5), roof=roof, color=color, hip=0.9 if rng.random() < 0.35 else 0, sunk=1, sides=(0, 2) if rng.random() < 0.6 else (0, 1, 2, 3))
    # Great houses with courts and tall gates stand among the rest.
    for m in np.linspace(-1.9, 1.9, max(3, 8 - k)) + rng.uniform(-0.05, 0.05):
        x, y = polar(r - 22, m, cx)
        if blocked(x, y, k, 16) or away(m, GATES[k]) * r < 24:
            continue
        c.tower(x, y, z - 1, 3.3, 22 + 5 * rng.random(), PALE, top="spire" if rng.random() < 0.5 else "dome", roof=SLATE, sides=12)


def citadel(c):
    z, cx = FLOOR[6] + 0.45, SHIFT[6]
    white = (0.86, 0.85, 0.82)
    # The Tower Hall, a nave with aisles running east to its porch.
    hall = cx - 8
    c.house(hall, 0, 0, 58, 15, z, 17, 7, (0.30, 0.33, 0.34), PALE, ASHLAR, storeys=1, windows=False, door=False, chimney=0, hip=0)
    for side in (-1, 1):
        c.house(hall - 2, side * 12.5, 0, 50, 10, z, 8.5, 3.0, (0.28, 0.31, 0.33), PALE, ASHLAR, storeys=1, windows=False, door=False, chimney=0)
        for j in range(9):
            x = hall - 24 + j * 5.6
            c.window(x, side * 7.5, z + 12.2, side * math.pi / 2, 1.5, 3.8)
            c.window(x, side * 17.5, z + 2.4, side * math.pi / 2, 1.5, 4.4)
            c.prism(c.corners(x + 2.8, side * 18.2, side * math.pi / 2, 1.8, 1.1), z, z + 8.8, white, ASHLAR, taper=0.75)
            c.lathe(x + 2.8, side * 18.2, [(0.45, z + 8.8), (0, z + 11.8)], white, ASHLAR, 5)
    c.window(hall + 29, 0, z, 0, 5, 9.5, color=(0.10, 0.085, 0.07))
    c.arcade([(hall + 34, -8), (hall + 34, 8)], z, 4, 9, 0.7, white)
    for side in (-1, 1):
        c.box(hall + 31.5, side * 8, 0, 6, 0.9, z + 9, z + 9.7, white, PLASTER)
        c.window(hall + 29, side * 5, z + 4, 0, 1.5, 5)
    c.box(hall + 32, 0, 0, 7.5, 18, z + 9.7, z + 10.3, white, PLASTER)
    # The White Tower of Ecthelion: a tall eight-sided shaft bound by piers and galleries.
    x, y = cx - 52, 0
    turn = math.pi / 8
    shaft = [(12.5, z - 2), (12, z + 9), (10.4, z + 10.5), (10, z + 34), (8.6, z + 36), (8.1, z + 60), (6.6, z + 62), (6.2, z + 76)]
    c.lathe(x, y, shaft, white, ASHLAR, 8, flat=True, turn=turn)
    for low, r in ((34, 11.2), (60, 9.4), (76, 7.8)):
        c.lathe(x, y, [(r - 2.4, z + low - 3), (r, z + low), (r, z + low + 1.2), (r - 0.6, z + low + 1.2), (r - 0.6, z + low + 0.1), (r - 3, z + low + 0.1)], white, ASHLAR, 16)
    for k in range(8):
        a = k * TAU / 8 + turn
        for low, high, r, w in ((-2, 40, 11.6, 2.6), (34, 66, 9.6, 2.0), (60, 81, 7.6, 1.5)):
            c.prism(c.corners(*polar(r, a, x, y), a, w, w * 0.7), z + low, z + high, white, ASHLAR, taper=0.7)
            c.lathe(*polar(r, a, x, y), [(w * 0.42, z + high), (w * 0.2, z + high + w * 1.3), (0, z + high + w * 2.6)], white, ASHLAR, 6)
        m = a + math.pi / 8
        for low, r, w, h in ((14, 9.9, 1.6, 6), (24, 9.6, 1.6, 6), (41, 8.05, 1.4, 5.5), (50, 7.9, 1.4, 5.5), (65, 6.15, 1.2, 5)):
            c.window(*polar(r * 0.985, m, x, y), z + low, m, w, h, out=0.25)
    c.lathe(x, y, [(5.6, z + 76), (5.2, z + 81), (5.9, z + 82), (3.1, z + 90), (1.1, z + 101), (0, z + 109)], (0.90, 0.90, 0.88), PLASTER, 16)
    c.banner(x, y, z + 106, 11, BANNER, 0.5, 9)
    # The court of the Fountain, with the withered tree over the pool.
    fx = cx + 58
    c.lathe(fx, 0, [(13, z), (13, z + 0.12), (0, z + 0.12)], (0.15, 0.24, 0.06), GRASS, 28)
    c.lathe(fx, 0, [(4.6, z), (4.6, z + 0.9), (4.0, z + 0.9), (4.0, z + 0.55), (0, z + 0.55)], white, ASHLAR, 24)
    c.lathe(fx, 0, [(3.98, z + 0.62), (0, z + 0.64)], (0.05, 0.12, 0.13), WATER, 24)
    c.lathe(fx, 0, [(0.5, z + 0.5), (0.35, z + 1.6), (1.3, z + 1.9), (1.2, z + 2.0), (0, z + 1.8)], white, ASHLAR, 12)
    bare = (0.62, 0.60, 0.55)
    def branch(p, d, length, r, depth):
        q = p + d * length
        side = np.cross(d, (0.3, 0.2, 0.93))
        side /= max(np.linalg.norm(side), 1e-6)
        up = np.cross(side, d)
        a = np.linspace(0, TAU, 6)
        ring = lambda o, w: o + w * (np.cos(a)[:, None] * side + np.sin(a)[:, None] * up)
        c.surface(np.stack([ring(p, r), ring(q, r * 0.66)])[:, ::-1], bare, TIMBER, True)
        if depth:
            for _ in range(3):
                e = d + c.rng.normal(0, 0.55, 3) + (0, 0, 0.12)
                branch(q, e / np.linalg.norm(e), length * c.rng.uniform(0.55, 0.8), r * 0.62, depth - 1)
    branch(np.array([fx - 5.6, 1.0, z]), np.array([0.12, -0.05, 0.99]), 2.6, 0.34, 4)
    # Merethrond and the houses of the Guard round the rim.
    c.house(cx + 6, 44, 0.12, 40, 15, z, 11, 6, (0.27, 0.30, 0.32), PALE, ASHLAR, storeys=1, chimney=0)
    c.house(cx + 6, -44, -0.12, 40, 15, z, 11, 6, (0.27, 0.30, 0.32), PALE, ASHLAR, storeys=1, chimney=0)
    for a in (1.25, 1.75, 2.2, 2.65, -1.25, -1.75, -2.2, -2.65):
        c.house(*polar(80, a, cx), a + math.pi / 2, 24, 11, z, 8, 4.4, SLATE, WHITE, hip=0.9 if abs(a) > 2 else 0)
    for a in (0.8, -0.8, 1.0, -1.0):
        c.tree(*polar(76, a, cx), 3.4, z, detail=1)
    for side in (-1, 1):
        # Clipped lawns and trees line the way from the keel to the porch.
        for x in (cx + 78, cx + 100, cx + 122, cx + 144):
            c.box(x, side * 15, 0, 15, 8, z - 0.4, z + 0.12, (0.13, 0.20, 0.06), GRASS)
            for u in (-4, 4):
                c.tree(x + u, side * 15, 2.2, z, detail=0)
        for x in (60, 120, 180, 235):
            c.banner(x, side * (0.7 * (1.5 + 46 * ((318 - x) / 330) ** 0.8)), z, 9, (0.09, 0.09, 0.10), 0.5)


def hallows(c, height):
    """Rath Dinen, the street of tombs on the saddle behind the hill."""
    path = [(-196, 58), (-232, 66), (-262, 48), (-300, 34), (-338, 22)]
    way = spline(path, 6)
    c.road(way, 7, (0.45, 0.43, 0.38), lift=0.8)
    for k, (x, y) in enumerate(way[8::5]):
        for side in (-1, 1):
            u, v = x + side * 3, y + side * 14
            z = min(c.at(u, v), c.at(x, y) + 4)
            size = 6.4 if k == 2 and side > 0 else 4.2
            c.lathe(u, v, [(size * 1.1, z - 9), (size * 1.1, z + 0.8), (size, z + 0.8), (size, z + size * 0.95), (size * 1.12, z + size)], PALE, ASHLAR, 14)
            c.dome(u, v, z + size, size * 1.08, (0.55, 0.55, 0.53), ASHLAR, sides=14, rings=4)


def outskirts(c, fields):
    rng = c.rng
    road = np.array([(404, 0), (470, 0), (600, 22), (800, 60), (985, 70)], float)
    open_ = lambda x, y: gap(x, y, road)[0] > 14 and math.hypot(x, y) > 436 and c.at(x, y) < 40
    for u, v in fields[:150]:
        if math.hypot(u, v) < 480 or not open_(u, v) or u < -60:
            continue
        pick = rng.random()
        if pick < 0.2:
            a = rng.uniform(0, 3)
            z = c.at(u, v)
            c.house(u, v, a, 15, 8, z, 4.2, 3.6, RED if pick < 0.1 else STRAW, (0.52, 0.47, 0.38), roof_kind=TILES if pick < 0.1 else THATCH)
            c.house(*polar(13, a + 1.4, u, v), a + math.pi / 2, 12, 7, z, 3.4, 3, STRAW, (0.40, 0.33, 0.25), roof_kind=THATCH, windows=False)
            c.grove(u, v, 5, 26, (2.4, 4), clear=lambda x, y: open_(x, y) and math.hypot(x - u, y - v) > 15)
        else:
            # A hedge with trees follows one side of a field.
            a = 1.92 if rng.random() < 0.5 else 0.35
            for d in np.arange(-26, 27, rng.uniform(7, 13)):
                x, y = polar(d + rng.uniform(-2, 2), a, *polar(24, a + 1.57, u, v))
                if open_(x, y):
                    c.tree(x, y, rng.uniform(1.6, 3.6), detail=0)
    for _ in range(420):
        x, y = rng.uniform(-900, -180), rng.uniform(-820, 820)
        z = c.at(x, y)
        steep = abs(c.at(x + 6, y) - z) + abs(c.at(x, y + 6) - z)
        if 8 < z < 260 and steep < 7.5 and math.hypot(x, y) > 430 and c.noise(x, y, 90) > -0.1:
            c.tree(x, y, rng.uniform(3, 5), z - 0.6, conifer=True, detail=0)
