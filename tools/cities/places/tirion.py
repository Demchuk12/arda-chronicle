"""Tirion upon Tuna in the pass of the Calacirya.

The Silmarillion, chapters 5, 7, 9 and 24. A gap in the walls of the Pelori, a deep valley that runs
down to the sea, a high green hill in it; white walls and terraces on the crown; the Mindon
Eldalieva, highest of the towers, whose silver lamp shone far over the sea; Galathilion in the courts
beneath it; a great square, long white stairs; gems that the Noldor cut and gave away freely, and the
horses of the house of Finwe. Light falls from the west, where the Two Trees stand.
The horseshoe of terraces round a stair of water, the houses, rooflines, precincts and hall of Finwe are ours.
"""

import math

import numpy as np

import elven
from kit import *
from lamps import beast, crowd, parterre, stall

# The crest of the hill, from the end of the southern arm round to the end of the northern one, with its level.
CREST = spline([(292, -138, 44), (170, -196, 60), (20, -186, 80), (-104, -118, 98), (-150, -4, 112), (-112, 104, 128), (0, 164, 116), (122, 168, 90), (206, 124, 68)], 5)
RIDGE = CREST[:, :2]
STEPS = (27.0, 56.0)
DROP = 14.0
WHITE_ = (0.74, 0.725, 0.69)
PAVE = (0.62, 0.60, 0.55)
SILVER = (0.36, 0.41, 0.45)
ROOFS = (SILVER, (0.29, 0.36, 0.42), (0.43, 0.46, 0.47), (0.44, 0.33, 0.14))
SQUARE = (-100.0, 92.0)
# The stair of water: pools from the heart of the city down to the road by the sea.
POOLS = [(-52 + 47 * k, -6 + 5 * math.sin(k * 0.9), 86 - 10.6 * k) for k in range(8)]
WHITE_STAIR = (0.72, 0.705, 0.66)
# The hill and the city are drawn small and grow this many times, the people do not.
WIDE = 2.1
FOLK = 1.95 / WIDE
# Houses, trees and stalls grow less than the hill, so that there are more of them.
HOME = 0.72
# Preserve the hall and the crown square when laying out the smaller precincts.
FINWE = tuple((-150 + 0.07 * t, -14 + t, 17) for t in (-22, 0, 22))
PRECINCT_FORMS = {
    "spire": (17, 17),
    "rotunda": (15, 15),
    "hall": (23, 13),
    "court": (20, 12),
}


def beside(off):
    """A line `off` metres outside (positive) or inside the horseshoe, with the level of the crest."""
    d = np.gradient(RIDGE, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    # The crest runs clockwise, so outside is on its left.
    return np.column_stack([RIDGE + np.column_stack([-d[:, 1], d[:, 0]]) * off, CREST[:, 2]])


def valley(x):
    """The floor of the hollow steps down beside the pools."""
    k = np.clip((np.asarray(x, float) + 52) / 47, 0, 7.6)
    return 86 - 10.6 * (np.floor(k) + smooth(0.14, 0.42, k - np.floor(k))) - 0.4


def crown_shoulder(z, x, y, off, noise):
    """A restrained rock/grass shoulder outside the square's retaining wall.

    The central stair corridor includes the fountains, their steps and their
    flanking lamp towers. Keep its baseline ground exactly unchanged: raising
    it would cover the feet of the reconstructed stairs or lights.
    """
    square = np.hypot(x - SQUARE[0], y - SQUARE[1])
    shoulder = smooth(96, 64, square) * smooth(STEPS[1] + 2, STEPS[1] + 20, off)
    shoulder *= smooth(46, 70, np.abs(y)) * (0.78 + 0.10 * noise(x, y, 24))
    return z + np.maximum(0, 118 - z) * shoulder


def build():
    c = City(1133)
    c.proud = 0.12
    noise, rng = c.noise, c.rng

    def shape(x, y):
        z = 5 + 3 * noise.soft(x, y, 170) * smooth(330, 480, np.hypot(x, y))
        # The walls of the Pelori stand north and south of the pass.
        wild = noise.broken(x, y, 430, 5)
        d = np.abs(y - 60 * np.sin(x / 520)) + 150 * noise(x, y, 380)
        wall = np.maximum(0, d - 440) * (0.75 + 0.75 * (wild - 0.3))
        wall = np.minimum(wall, 560 + 300 * noise(x, y, 500)) * smooth(1350, 760, x + 0.25 * np.abs(y)) * smooth(-1250, -620, x)
        z = z + np.maximum(wall, 0) + 150 * smooth(470, 900, d) * (wild - 0.42) * smooth(1200, 700, x)
        sea = smooth(560, 660, x + 70 * noise(x, y, 210) - 0.10 * np.abs(y))
        z = z * (1 - sea) - 14 * sea
        # The horseshoe: a broad crest and one lower shelf on either side.
        off, t = gap(x, y, RIDGE)
        top = np.interp(t, np.linspace(0, 1, len(CREST)), CREST[:, 2])
        shelf = top - DROP * smooth(STEPS[0] - 1.5, STEPS[0] + 1.5, off)
        # The hollow between the arms opens gently towards the sea.
        hollow = inside(x, y, np.vstack([RIDGE, [(330, 40), (330, -90)]])) * smooth(306, 236, x)
        floor = np.maximum(valley(x), z - 2) + 0.004 * np.maximum(np.abs(y) - 38, 0) ** 2
        inner = shelf + (floor - shelf) * smooth(STEPS[1] - 1, STEPS[1] + 44, off)
        slope = smooth(STEPS[1] - 1, STEPS[1] + 62 + 1.35 * top + 20 * noise(x, y, 90), off)
        outer = z + (shelf - z) * (1 - slope) ** 1.15
        hill = outer + (inner - outer) * hollow
        near = smooth(420, 330, off)
        z = z + (np.maximum(hill, z - 2) - z) * near
        square = np.hypot(x - SQUARE[0], y - SQUARE[1])
        # Where the square overlooks the green hollow, a natural shoulder
        # meets the retaining stone beneath it. Keep the level streets and
        # white terraces themselves untouched; unlike a free-standing plinth
        # the square should rise out of the hillside.
        z = crown_shoulder(z, x, y, off, noise)
        return z + (128 - z) * smooth(58, 54, square)

    height = lambda x, y: WIDE * shape(np.asarray(x, float) / WIDE, np.asarray(y, float) / WIDE)

    def extra(x, y, z, slope):
        x, y, z = x / WIDE, y / WIDE, z / WIDE
        off = gap(x, y, RIDGE)[0]
        yield smooth(STEPS[1] + 1, STEPS[1] - 2, off), PAVE, PAVING
        yield smooth(4.5, 1.5, z) * smooth(480, 540, x), (0.62, 0.58, 0.48), GRASS
        # Flowers whiten the green of the hill.
        yield 0.4 * smooth(0.25, 0.7, noise(x, y, 26)) * smooth(60, 70, off) * smooth(330, 240, off), (0.36, 0.38, 0.22), GRASS

    xs = np.concatenate([np.arange(-2000, -900, 62), np.arange(-900, -330, 27), np.arange(-330, 401, 5.2), np.arange(416, 900, 27), np.arange(920, 2000, 62)])
    ys = np.concatenate([np.arange(-2000, -900, 62), np.arange(-900, -360, 27), np.arange(-350, 341, 5.2), np.arange(356, 900, 27), np.arange(920, 2000, 62)])
    c.ground(xs * WIDE, ys * WIDE, height, c.land((0.115, 0.205, 0.055), (0.36, 0.355, 0.35), snow=390 * WIDE, extra=extra, steep=(0.95, 1.3)))
    c.sea(np.arange(440, 2001, 120) * WIDE, np.arange(-2000, 2001, 160) * WIDE, 0.0, (0.04, 0.10, 0.125))
    with c.grown(0, 0, 0, WIDE):
        city(c)
    c.reach = 20
    return c


def precinct_layout():
    """Deterministic street-facing forms, subordinate to the Mindon.

    The dimensions include porches and roofs; clearances are conservative
    bounding circles. Setting out the major buildings separately from the
    houses preserves open streets and the documented square.
    """
    chosen = [(*SQUARE, 57), *FINWE]
    roads = (RIDGE, beside(41)[2:-2, :2], beside(-41)[2:-2, :2])
    for k, s in enumerate(np.linspace(0.04, 0.97, 21)):
        i = int(s * (len(CREST) - 1))
        delta = RIDGE[min(i + 1, len(RIDGE) - 1)] - RIDGE[max(0, i - 1)]
        a = math.atan2(delta[1], delta[0])
        # The lower shelves carry their own roads at ±41. Keep broad civic
        # buildings on the upper terrace, not directly over those road axes.
        for n, off in enumerate((-15, 15)):
            x, y, _ = beside(off)[i]
            # Tall towers punctuate both arms, with lower civil buildings
            # between them. Their shapes and exact sites are reconstruction.
            form = ("spire", "hall", "court", "rotunda", "court", "hall")[(k + n * 3) % 6]
            w, d = PRECINCT_FORMS[form]
            radius = math.hypot(w, d) / 2
            run, cross = np.meshgrid(np.linspace(-w / 2, w / 2, 9), np.linspace(-d / 2, d / 2, 7))
            px = x + run * math.cos(a) - cross * math.sin(a)
            py = y + run * math.sin(a) + cross * math.cos(a)
            if min(np.min(gap(px, py, road)[0]) for road in roads) < 3.6:
                continue
            if np.max(gap(px, py, RIDGE)[0]) > STEPS[0] - 1.2:
                continue
            if any(math.hypot(x - u, y - v) < radius + r + 1.5 for u, v, r in chosen):
                continue
            chosen.append((x, y, radius))
            yield k, form, float(x), float(y), a, w, d, radius


def mesh_height(c, x, y):
    """Height of the actual rendered ground triangle, in city-local metres."""
    xs, ys, z = c.bed
    x, y = np.broadcast_arrays(np.asarray(x) * WIDE, np.asarray(y) * WIDE)
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2)
    u, v = (x - xs[i]) / (xs[i + 1] - xs[i]), (y - ys[j]) / (ys[j + 1] - ys[j])
    a, b, d, e = z[j, i], z[j, i + 1], z[j + 1, i], z[j + 1, i + 1]
    return np.where(v <= u, a + u * (b - a) + v * (e - b), a + v * (d - a) + u * (e - d)) / WIDE


def plinth(c, x, y, a, w, d):
    """A low base follows the terrain under the whole rectangular footprint."""
    # Use both the actual tessellated ground and analytical height, so central
    # terrain ridges cannot pierce a wall and dropped corners never float.
    run, cross = np.meshgrid(np.linspace(-w / 2, w / 2, 7), np.linspace(-d / 2, d / 2, 5))
    px = x + run * math.cos(a) - cross * math.sin(a)
    py = y + run * math.sin(a) + cross * math.cos(a)
    heights = np.stack([mesh_height(c, px, py), c.height(px, py)])
    top, bottom = float(heights.max()) + 0.28, float(heights.min()) - 1.8
    c.box(x, y, a, w, d, bottom, top, PAVE, ASHLAR, top_kind=PAVING)
    return top


def precinct(c, k, form, x, y, a, w, d):
    z = plinth(c, x, y, a, w, d)
    roof = ROOFS[(k + 1) % 3]
    walls = np.asarray(WHITE_) * (0.96 + 0.025 * (k % 4))
    if form == "spire":
        r = 3.2 + 0.3 * (k % 3)
        h = 29 + 5 * (k % 4)
        elven.tower(c, x, y, z, r, h, walls, roof, levels=2, fins=4 + 2 * (k % 2), steep=3.6, foot=1)
    elif form == "rotunda":
        elven.dome(c, x, y, z, 5.5, 7.6 + 0.8 * (k % 3), walls, roof, bays=8, foot=1, rise=0.8)
    elif form == "hall":
        elven.hall(c, x, y, a, w - 5, d - 5, z, 7.3 + k % 3,
                   roof, walls, rise=5 + k % 2, porch=1.5, plinth=0.3, bay=4, fronts=False)
    else:
        # An open court between two short houses, set back from its street.
        wing = (w - 3.5) / 2
        for side in (-1, 1):
            u, v = polar(side * (wing + 2.5) / 2, a, x, y)
            elven.house(c, u, v, a, wing, d - 3, z, 6.6 + (side > 0) * 1.6,
                        roof if side < 0 else ROOFS[0], walls)
        # A low planted pot in the open gap, not a tower filling it.
        c.lathe(x, y, [(1.15, z), (1.15, z + 0.45), (0, z + 0.45)], walls, ASHLAR, 10)
        c.tree(x, y, 1.0, z=z + 0.45, detail=1)


def city(c):
    noise, rng = c.noise, c.rng
    streets = [RIDGE, beside(41)[2:-2, :2], beside(-41)[2:-2, :2]]
    for line in streets:
        run = [p for p in line if math.dist(p, SQUARE) > 56]
        parts = np.split(np.array(run), np.flatnonzero(np.linalg.norm(np.diff(np.array(run), axis=0), axis=1) > 20) + 1)
        for part in parts:
            if len(part) > 3:
                c.road(part, 5.4, (0.68, 0.665, 0.62), lift=0.35)
    terraces(c)
    water_stair(c)
    crown(c)
    # The great Mindon and the terrace-end towers are unchanged. Subordinate
    # buildings now form distinct precincts along the streets instead of
    # repeating the same tall silhouette at almost every junction.
    placed = [(*SQUARE, 57), *FINWE]
    for k, form, x, y, a, w, d, radius in precinct_layout():
        precinct(c, k, form, x, y, a, w, d)
        placed.append((x, y, radius))
    # The hall of Finwe closes the head of the hollow under the square.
    elven.hall(c, -150, -14, 1.5, 58, 17, c.at(-150, -14), 16, SILVER, WHITE_, rise=20, porch=3, bay=4.6)

    def ok(x, y, half):
        off = gap(x, y, RIDGE)[0]
        return off + half < STEPS[0] - 2.5 or (STEPS[0] + 3 + half < off < STEPS[1] - 3 - half)

    def home(x, y, a, l, w):
        z = plinth(c, x, y, a, l + 1, w + 1)
        h = HOME * rng.uniform(7.5, 14)
        roof = ROOFS[rng.integers(3) if rng.random() < 0.85 else 3]
        # Lower rooflines, leaf-shaped fronts and quieter secondary roofs
        # share a palette, not the same repeated high gable on every house.
        if l > 11.3 and int(abs(x * 0.31 + y * 0.17)) % 4 == 0:
            # Short shop/house row, two joined roof volumes on one grounded base.
            elven.house(c, *polar(-l * 0.24, a, x, y), a, l * 0.52, w, z, h * 0.94, roof, WHITE_)
            elven.house(c, *polar(l * 0.24, a, x, y), a, l * 0.48, w * 0.83, z, h * 0.7, ROOFS[0], WHITE_)
        else:
            elven.house(c, x, y, a, l, w, z, h, roof, WHITE_)

    c.settle(streets, ok, home, size=(8.6, 13.5), aspect=(0.55, 0.75), setback=3.0, spacing=(0.5, 2.6), skip=0.03, placed=placed)
    clear = lambda x, y: ok(x, y, 2) and min(gap(x, y, s)[0] for s in streets) > 4.4 and all(math.hypot(x - u, y - v) > m + 2 for u, v, m in placed)
    c.spread(620, (-220, 320, -260, 240), clear, (1.4, 2.5), 0.0, color=(0.11, 0.18, 0.05), detail=1)
    green = lambda x, y: gap(x, y, RIDGE)[0] > STEPS[1] + 6 and min(math.hypot(x - u, (y - v) * 0.8) for u, v, _ in POOLS) > 27 and abs(y) > 17
    c.spread(800, (-420, 420, -420, 420), lambda x, y: green(x, y) and noise(x, y, 80) > 0.05, (2.3, 4), 0.0, color=(0.13, 0.19, 0.05), detail=0, steep=1.4)
    c.spread(2900, (-1800, 900, -900, 900), lambda x, y: math.hypot(x, y) > 430 and 5 < c.at(x, y) < 260 and noise(x, y, 170) > 0.0 and not abs(y - 60 * math.sin(x / 520)) < 26, (4, 7), 0.35, color=(0.11, 0.17, 0.045), detail=-1, steep=1.0)
    c.road(spline([(352, -2), (440, 10), (520, -10), (590, 0)], 8), 9, (0.66, 0.64, 0.58), lift=0.4)
    c.road(spline([(-310, 20), (-400, 20), (-640, -40), (-1100, -60), (-1900, 20)], 9), 8, (0.62, 0.60, 0.52), lift=0.5)
    life(c, streets)


def terraces(c):
    """White arcaded fronts hold the crest and its shelves on both sides."""
    for off, up in ((STEPS[0], 0.0), (-STEPS[0], 0.0), (STEPS[1], -DROP), (-STEPS[1], -DROP)):
        line = beside(off)
        # Short of the crossing where the inner line would fold over itself.
        far = gap(line[:, 0], line[:, 1], RIDGE)[0]
        line = line[far > abs(off) - 1.5]
        line = line[np.hypot(line[:, 0] - SQUARE[0], line[:, 1] - SQUARE[1]) > 55]
        for part in np.split(line, np.flatnonzero(np.linalg.norm(np.diff(line[:, :2], axis=0), axis=1) > 22) + 1):
            if len(part) < 4:
                continue
            part = part[::-1] if off > 0 else part
            tall = DROP + 1 if up == 0 else 13
            elven.curtain(c, part[:, :2], part[:, 2] + up - tall, part[:, 2] + up + (0.6 if up == 0 else 3.2), 2.6, WHITE_, bay=10)
    # Bastions with great towers end both arms.
    for (x, y, z), a, h in ((CREST[0], -0.3, 58), (CREST[-1], -0.6, 46)):
        c.lathe(x, y, [(34, z - 40), (30, z - 1), (30, z + 0.4), (0, z + 0.4)], WHITE_, ASHLAR, 40)
        elven.rail(c, [polar(29, a + t, x, y) for t in np.linspace(-1.9, 1.9, 18)], z + 0.4, WHITE_)
        elven.tower(c, x, y, z, 7.4, h, WHITE_, SILVER, sides=16, fins=8, levels=4)
        for t in (-1.0, 1.0):
            elven.tower(c, *polar(24, a + t, x, y), z, 3.2, 24, WHITE_, ROOFS[1], levels=2)


def water_stair(c):
    """Long white stairs climb beside falling water from the road to the heart of the city."""
    for k, (x, y, z) in enumerate(POOLS):
        r = 15 - 0.4 * k
        c.lathe(x, y, [(r + 1.4, z - 14), (r + 1.4, z + 1.1), (r, z + 1.1), (r, z + 0.4)], WHITE_, ASHLAR, 36)
        c.lathe(x, y, [(r, z + 0.7), (0, z + 0.7)], (0.06, 0.16, 0.17), WATER, 36)
        t = np.linspace(0, 1, 8)
        for j in range(8):
            a = j * TAU / 8
            c.fall(np.column_stack([x + 4 * t * math.cos(a), y + 4 * t * math.sin(a), z + 0.7 + 22 * t * (1 - t) + 1.2 * (1 - t)]), 0.26, lift=0)
        if k + 1 < len(POOLS):
            nx, ny, low = POOLS[k + 1]
            q = np.linspace(0, 1, 9)
            # The basin spills over its eastern lip.
            sx = x + r + 0.6
            c.fall(np.column_stack([sx + 9 * q, y + (ny - y) * q * 0.4, z + 0.9 + (low - z - 0.4) * q**2]), 9, lift=0.1)
        for side in (-1, 1):
            run = 30.0
            low = (POOLS[k + 1][2] if k + 1 < len(POOLS) else 5) + 0.4
            u = x + 38
            c.stairs(u, side * 24, math.pi, 9, low, z + 0.4, run, WHITE_STAIR, 24)
            c.box(u - run - 8.5, side * 24, 0, 17, 9, z - 14, z + 0.4, WHITE_STAIR, ASHLAR, top_kind=PAVING)
            for edge in (-5, 5):
                for i in range(8):
                    c.box(u - (i + 0.5) * run / 8, side * 24 + edge, 0, run / 8 + 0.02, 1.4, low - 10, low + (z + 0.4 - low) * (i + 1) / 8 + 1.2, WHITE_, ASHLAR)
            elven.tower(c, u - run - 2, side * 32, z, 2.3, 12, WHITE_, SILVER, levels=0, lamp=True, foot=14)
    # A gateway without doors stands at the foot.
    elven.gate(c, 344, -2, 4.6, 0, 17, 27, 4, WHITE_)
    for side in (-1, 1):
        elven.tower(c, 344, side * 22 - 2, 4, 5.4, 44, WHITE_, SILVER, levels=3, fins=8, foot=10)


def life(c, streets):
    """The Noldor in their streets, gardens beside the falling water, tables of gems and white horses."""
    rng = np.random.default_rng(71)
    spots = []
    for line, count in zip(streets, (260, 110, 110)):
        for _ in range(count):
            k = rng.integers(0, len(line) - 1)
            d = line[k + 1] - line[k]
            a = math.atan2(d[1], d[0])
            q = polar(rng.uniform(-3.4, 3.4), a + math.pi / 2, *(line[k] + d * rng.random()))
            if math.dist(q, SQUARE) > 58:
                spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.4), c.at(*q) + 0.35))
    turn = -0.65
    put = lambda u, v: polar(v, turn + math.pi / 2, *polar(u, turn, *SQUARE))
    z = 128.4
    for _ in range(230):
        # Groups stand and talk about the great square.
        q = polar(rng.uniform(26, 50), turn + rng.uniform(-1.5, 1.5), *SQUARE)
        if math.dist(q, put(29, 0)) < 11 or math.dist(q, put(-14, 0)) < 23:
            continue
        a = rng.uniform(0, TAU)
        for k in range(rng.integers(1, 4)):
            spots.append((*polar(0.8, a + k * 2.1, *q), a + k * 2.1 + math.pi, z))
    for x, y, high in POOLS[:-1]:
        for side in (-1, 1):
            for _ in range(10):
                spots.append((x + rng.uniform(-10, 8), side * (24 + rng.uniform(-3.4, 3.4)), rng.choice((0, math.pi)), high + 0.45))
    for _ in range(60):
        x = rng.uniform(300, 420)
        spots.append((x, -2 + 0.1 * (x - 352) + rng.uniform(-3, 3), rng.choice((0, math.pi)), c.at(x, 0) + 0.5))
    robes = ((0.66, 0.65, 0.62), (0.08, 0.16, 0.42), (0.46, 0.08, 0.07), (0.56, 0.40, 0.12), (0.14, 0.26, 0.20), (0.34, 0.38, 0.46), (0.28, 0.13, 0.34))
    for k in range(3):
        with c.spare(k > 0):
            crowd(c, rng, spots[k::3], robes, FOLK)
    # Round gardens lie on every step of the hollow.
    for k in range(1, 6):
        for side, off in ((-1, 60), (1, 53)):
            x, y = -52 + 47 * (k + 0.74), side * off
            if gap(x, y, RIDGE)[0] > STEPS[1] + 14:
                parterre(c, x, y, 11.5, rng, PAVE, lift=0.3)
    # Craftsmen show their work at the edge of the square.
    for k, a in enumerate((-1.42, -1.18, -0.94, 0.94, 1.18, 1.42)):
        q = polar(45, turn + a, *SQUARE)
        with c.grown(*q, z, 0.64):
            stall(c, *q, z, turn + a + math.pi / 2, rng, ((0.09, 0.16, 0.40), (0.42, 0.08, 0.07), (0.50, 0.36, 0.10))[k % 3])
        for _ in range(26):
            u = polar(rng.uniform(-2, 2), turn + a + math.pi / 2, *polar(42.6 + rng.normal(0, 0.5), turn + a, *SQUARE))
            r = rng.uniform(0.06, 0.15)
            c.lathe(*u, [(r * 0.5, z), (r, z + r * 0.8), (0, z + r * 1.9)], ((0.75, 0.10, 0.12), (0.10, 0.45, 0.25), (0.12, 0.24, 0.70), (0.80, 0.82, 0.85), (0.80, 0.55, 0.12))[rng.integers(5)], METAL, 5, flat=True)
    for x, y, a in ((372, 6, 0.2), (380, -9, 0.1), (392, 10, 0.3), (366, -16, 2.6), (408, -4, 3.0), (330, 26, 1.2), (322, -30, 5.0), (338, -40, 4.0)):
        beast(c, x, y, c.at(x, y), a, 1.65 / WIDE * 1.15, "horse", rng, c.tint((0.62, 0.60, 0.56), 0.1))


def crown(c):
    """The great square on the northern height with the Mindon and Galathilion."""
    z = 128.35
    ox, oy = SQUARE
    # The square looks south-east, over the hollow to the sea.
    turn = -0.65
    put = lambda u, v: polar(v, turn + math.pi / 2, *polar(u, turn, ox, oy))
    c.lathe(ox, oy, [(57, z - 44), (54, z), (0, z)], (0.70, 0.685, 0.63), ASHLAR, 72)
    c.lathe(ox, oy, [(53.4, z + 0.05), (0, z + 0.05)], (0.70, 0.685, 0.63), PAVING, 64)
    elven.rail(c, [polar(53, a, ox, oy) for a in np.linspace(turn - 1.1, turn + 1.1, 24)], z, WHITE_)
    # Mindon Eldalieva.
    x, y = put(-14, 0)
    for k in range(16):
        # Rays of silver and gold cross the pavement.
        a = k * TAU / 16
        tone = (0.52, 0.55, 0.58) if k % 2 else (0.58, 0.45, 0.18)
        c.quads([(*polar(22, a, x, y), z + 0.1), (*polar(28, a - 0.045, x, y), z + 0.1), (*polar(37, a, x, y), z + 0.1), (*polar(28, a + 0.045, x, y), z + 0.1)], tone, PAVING)
    c.lathe(x, y, [(21, z), (21, z + 1), (20, z + 1), (20, z + 2), (0, z + 2)], WHITE_, ASHLAR, 40)
    elven.arcade(c, [polar(12, a, x, y) for a in np.linspace(0, TAU, 13)], z + 2, 6.2, 9, 0.4, WHITE_)
    c.lathe(x, y, [(13, z + 11.6), (10.5, z + 14), (7.6, z + 21)], SILVER, TILES, 24)
    elven.tower(c, x, y, z + 2, 8.8, 172, WHITE_, SILVER, sides=20, fins=10, levels=10, steep=5.4)
    c.blob(x, y, z + 2 + 172 + 9.0, 6.3, (0.62, 0.72, 0.80), GLOW, 1.25, 0, 6, 14, base=-1)
    # The White Tree grows in a round lawn before the tower.
    x, y = put(29, 0)
    c.lathe(x, y, [(9.5, z - 0.2), (9.5, z + 0.7), (8.9, z + 0.7), (8.9, z + 0.45)], WHITE_, ASHLAR, 36)
    c.lathe(x, y, [(8.9, z + 0.45), (0, z + 0.8)], (0.11, 0.21, 0.06), GRASS, 36)
    elven.white_tree(c, x, y, z + 0.6, 21, 7)
    # Two curved wings of slender towers stand behind the Mindon.
    for a, r, h in ((2.2, 3.4, 33), (2.7, 3.8, 42), (-2.7, 3.8, 42), (-2.2, 3.4, 33)):
        elven.tower(c, *polar(45, turn + a, ox, oy), z, r, h, WHITE_, ROOFS[0], levels=3)
    for side in (-1, 1):
        elven.dome(c, *put(12, side * 38), z, 6.4, 9, WHITE_, SILVER, bays=8, foot=1)
