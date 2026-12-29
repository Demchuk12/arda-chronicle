"""Dale: the rebuilt town of the Men of the North in the valley under the Lonely Mountain.

The Hobbit, chapters 1, 11 and 19, and The Fellowship of the Ring, book II, chapter 1. The town of
bells and toys, with paved ways, fountains and pools in which the dwarves had a hand. The Running
River bends sharply round it, so the town lies on a tongue of land: water and quays on three sides,
a wall only across the neck. The model is a reconstruction, not an exact plan. The Hobbit ch. 11 describes barren ground,
boulders in the Running River, two mountain arms and the remains of houses, towers and walls;
ch. 19 describes the valley returning to cultivation. Appendix B dates the destruction to
TA 2770, Smaug's death to 2941 and Bard's rebuilding to 2944. The ruined state represents the
desolation toward the end of Smaug's occupation (not the immediate attack or the three
years of recovery). The canal, civic plan, dimensions and architecture are interpretive.
"""

import math

import numpy as np

from folk import FAIR, strewn
from kit import *
from lamps import cart, dwarf, person

RIVER = spline([(96, 1010), (120, 840), (232, 600), (262, 420), (336, 250), (372, 80), (330, -70), (214, -146), (104, -150), (10, -204), (-110, -282), (-250, -268), (-318, -160), (-272, -44), (-226, 40), (-290, 130), (-420, 120), (-520, -40), (-480, -330), (-330, -640), (-220, -960), (-260, -1500)], 9)
HALF = 19.0
WATER_ = -1.6
# The neck of the tongue, from the western bank to the eastern one.
NECK = dense([(-204, 44), (-150, 92), (-128, 176), (2, 206), (96, 232), (150, 316), (246, 384)], 5)
SQUARE = (16.0, -78.0)
UPPER = (-30.0, 58.0)
KING = (-78.0, 118.0)
CANAL = spline([(372, 104), (270, 78), (170, 34), (70, -6), (-40, -30), (-130, -60), (-296, -108)], 5)
STREETS = [
    spline([(16, -182), (14, -140), (16, -78), (6, 0), (-30, 58), (-6, 130), (2, 206)], 5),
    spline([(346, 150), (260, 136), (150, 92), (50, 58), (-30, 58)], 5),
    spline([(16, -78), (110, -76), (220, -70), (296, -40)], 5),
    spline([(16, -78), (-60, -100), (-140, -130), (-262, -150)], 5),
    spline([(-30, 58), (-60, 14), (-120, -4), (-208, -10)], 5),
    spline([(150, 92), (150, 40), (120, -20), (110, -76)], 5),
    spline([(-30, 58), (40, 122), (120, 160), (200, 220), (250, 320)], 5),
    spline([(-120, -4), (-128, -60), (-140, -130), (-150, -230)], 5),
    spline([(260, 136), (250, 60), (226, 0), (220, -70)], 5),
    spline([(-150, -214), (-60, -196), (14, -140)], 5),
    spline([(200, 220), (250, 190), (260, 136), (318, 60)], 5),
    spline([(-6, 130), (60, 172), (112, 214)], 5),
    # Narrow lanes between the chief streets.
    *(dense(q, 5) for q in (
        [(66, -76), (68, -20)], [(110, -76), (112, -134)], [(170, -72), (178, 10), (176, 98)], [(296, -40), (292, 70)], [(60, -128), (14, -132)], [(60, 60), (80, 140)],
        [(160, 98), (156, 176)], [(200, 220), (150, 262)], [(-60, -100), (-76, -44)], [(-200, -142), (-204, -66), (-128, -60)], [(-120, -4), (-112, 48)], [(6, 0), (76, 14)], [(150, 40), (230, 40)], [(-60, -196), (-66, -240)])),
]
ROOFS = ((0.27, 0.10, 0.045), (0.31, 0.14, 0.06), (0.21, 0.115, 0.06), (0.14, 0.16, 0.18), (0.25, 0.16, 0.075))
WALLS = ((0.58, 0.51, 0.38), (0.62, 0.57, 0.46), (0.50, 0.36, 0.24), (0.46, 0.43, 0.36), (0.55, 0.42, 0.22), (0.40, 0.44, 0.40))
PALE_ = (0.52, 0.47, 0.37)
COPPER = (0.15, 0.27, 0.23)


HEAD, TAIL = (270, 392), (-222, 40)


def bank(lo, hi, off):
    """The line of the town's bank between two points of the river, `off` metres inland."""
    i, j = (int(np.argmin(np.linalg.norm(RIVER - p, axis=1))) for p in (lo, hi))
    p = RIVER[i : j + 1]
    d = np.gradient(p, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    return p + np.column_stack([d[:, 1], -d[:, 0]]) * (HALF + off)


QUAY = bank(HEAD, TAIL, 3)
TOWN = np.vstack([QUAY, NECK, QUAY[:1]])


def build(ruined=False):
    c = City(1541)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        within = inside(x, y, TOWN)
        d = gap(x, y, TOWN)[0]
        river = gap(x, y, RIVER)[0]
        # The tongue rises from the quays to a knoll in the north-west, where the King lives.
        rise = 4.2 + 24 * smooth(330, 60, np.hypot(x + 60, (y - 125) * 1.1)) * smooth(18, 120, river)
        town = np.where(within, 1.0, smooth(46, 0, d))
        side = np.maximum(0, np.abs(x - 20 - 0.05 * y) - 470 - 70 * noise(x, y, 210)) * smooth(-700, 100, y)
        spur = side * (0.34 + 0.42 * noise.broken(x, y, 260, 5))
        r = np.hypot((x - 80) / 1.15, y - 2150)
        ribs = noise.broken(np.arctan2(y - 2150, x - 80) * 700, r * 0.4, 420, 4)
        mount = 1000 * smooth(1500, 0, r + 90 * noise(x, y, 260)) ** 1.15 * (0.74 + 0.4 * ribs)
        # Two irregular descending arms frame the low floodplain. The western arm
        # ends in a rounded promontory while the eastern one extends further down-valley.
        west = 164 * np.exp(-((x + 735 - 0.10 * y) / 245) ** 2 - ((y - 480) / 680) ** 2)
        east = 112 * np.exp(-((x - 755 + 0.08 * y) / 285) ** 2 - ((y - 300) / 800) ** 2)
        foothills = (west + east) * (0.68 + 0.46 * noise.broken(x, y, 180, 4))
        wild = 3.4 + np.maximum(np.minimum(spur, 260), mount) + foothills + 5.0 * noise.soft(x, y, 130)
        z = wild + (rise - wild) * town
        ditch = carve(z, gap(x, y, CANAL)[0], -4, 7, 3.5)
        z = np.minimum(z, ditch)
        town_side = within | (gap(x, y, QUAY)[0] < 6)
        half, shore = np.where(town_side, HALF + 3.0, HALF), np.where(town_side, 2.6, 22.0)
        return z + (carve(z, river, -6, half, shore) - z) * smooth(1040, 1010, y)

    far = np.arange(-1500, -520, 46)
    xs = np.concatenate([far, np.arange(-520, -340, 14), np.arange(-340, 401, 5.8), np.arange(414, 640, 20), np.arange(660, 1500, 46)])
    ys = np.concatenate([far, np.arange(-520, -310, 14), np.arange(-310, 401, 5.8), np.arange(414, 520, 14), np.arange(530, 3300, 52)])
    outer = lambda x, y: ~inside(x, y, TOWN) & (gap(x, y, TOWN)[0] > 55)
    soil = lambda x, y: (0.75 * outer(x, y) if ruined else 0.0 * x)
    # Crop parcels on the alluvial flats, bounded by irregular windbreaks, rather
    # than grass covering the full valley. Keep channels and slopes uncultivated.
    def fields(x, y, z, slope):
        eligible = outer(x, y) & (gap(x, y, RIVER)[0] > 55) & (z < 42) & (slope < 0.16) & (np.hypot(x, y + 120) < 920)
        u = (x + 0.30 * y + 12 * noise(x, y, 150)) % 104
        v = (y - 0.22 * x + 9 * noise(x, y, 160)) % 78
        plot = eligible & (u > 5) & (u < 96) & (v > 4) & (v < 69)
        crop = noise(x, y, 115) > 0
        return [(plot & crop, (0.25, 0.27, 0.09), GRASS), (plot & ~crop, (0.30, 0.23, 0.10), SOIL)]
    def paved(x, y, z, slope):
        quay = inside(x, y, TOWN) * smooth(34, 26, gap(x, y, RIVER)[0]) * (gap(x, y, RIVER)[0] > HALF + 1)
        return ([] if ruined else fields(x, y, z, slope)) + [(quay, (0.28, 0.27, 0.24) if ruined else (0.42, 0.39, 0.32), PAVING)]
    base_paint = c.land((0.22, 0.20, 0.16) if ruined else (0.15, 0.185, 0.06), snow=640, soil=soil, extra=paved)
    def paint(x, y, z, slope):
        color, kind = base_paint(x, y, z, slope)
        # The SOIL shader depicts ploughed parcels, unsuitable for the desolation.
        return color, np.where(kind == SOIL, ROCK, kind) if ruined else kind
    c.ground(xs, ys, height, paint)
    c.river(RIVER, 2 * HALF + 3, WATER_)
    c.river(CANAL, 13, WATER_ + 0.05)

    paving = (0.28, 0.27, 0.24) if ruined else (0.44, 0.41, 0.34)
    for line in STREETS:
        run = []
        for p in [*dense(line, 3), None]:
            if p is not None and gap(*p, CANAL)[0] > 9:
                run.append(p)
                continue
            if len(run) > 2:
                c.road(np.array(run), 6, paving, lift=0.3)
            run = []
    out = [spline([(18, -240), (30, -330), (-60, -520), (40, -900)], 9), spline([(2, 210), (-20, 320), (40, 640), (70, 1000)], 9), spline([(400, 156), (470, 130), (660, 220), (900, 160)], 9)]
    for line in out:
        c.road(line, 6, (0.31, 0.26, 0.18), GRASS, lift=0.3)
    waterside(c, ruined)
    walls(c, ruined)
    square(c, ruined)
    upper(c, ruined)
    king(c, ruined)
    placed = [(*SQUARE, 33), (*UPPER, 24), (*KING, 34)]
    # Many towers of unlike height, for the bells that the town was known for.
    for x, y, a, r, h, sort in ((-14, -50, 0.1, 6.0, 40, 0), (150, -30, 0.5, 4.2, 25, 1), (206, 158, 0.2, 5.0, 34, 0), (-196, -112, -0.4, 4.6, 32, 1), (84, 128, 0.4, 4.0, 22, 2), (-90, -172, 0.0, 4.0, 24, 2), (-70, 40, 0.3, 4.6, 27, 2), (290, 10, 0.6, 4.0, 26, 1)):
        belfry(c, x, y, a, r, h, sort, ruined)
        placed.append((x, y, r + 4))
    c.rng = rng = np.random.default_rng(2541)  # identical settlement layout RNG in both states
    front(c, placed, ruined)

    def ok(x, y, half):
        return inside(x, y, TOWN) and gap(x, y, NECK)[0] > half + 8 and gap(x, y, RIVER)[0] > HALF + half + 24 and gap(x, y, CANAL)[0] > half + 12

    def home(x, y, a, l, w):
        merchant(c, x, y, a + (math.pi / 2 if rng.random() < 0.35 else 0), l, w, ruined=ruined)

    c.settle(STREETS, ok, home, size=(9, 14), aspect=(0.62, 0.8), setback=3.6, spacing=(0.2, 2.4), skip=0.04, placed=placed)
    clear = lambda x, y: ok(x, y, 0) and min(gap(x, y, s)[0] for s in STREETS) > 5.5 and all(math.hypot(x - u, y - v) > m + 2.5 for u, v, m in placed)
    if ruined:
        # The dragon's desolation is not a leafy abandoned city. Scattered charred
        # trunks, low grey rubble and occasional scrub are the only surviving cover.
        debris = np.random.default_rng(1404)
        for _ in range(1300):
            x, y = debris.uniform(-920, 920), debris.uniform(-800, 800)
            if not outer(x, y) or gap(x, y, RIVER)[0] < 42 or c.at(x, y) > 100:
                continue
            if debris.random() < 0.21:
                z = c.at(x, y)
                c.box(x, y, debris.uniform(0, TAU), 0.8, 0.7, z - 0.3, z + debris.uniform(0.6, 2.2), (0.11, 0.10, 0.08), TIMBER, taper=0.55)
            else:
                rubble(c, x, y, debris, debris.uniform(0.7, 2.4))
    else:
        c.spread(700, (-310, 360, -270, 380), clear, (2, 3.8), 0.1, detail=1)
        c.spread(1900, (-1000, 1000, -900, 900), lambda x, y: outer(x, y) and gap(x, y, RIVER)[0] > 26 and c.at(x, y) < 210 and noise(x, y, 100) > 0.0 and min(gap(x, y, s)[0] for s in out) > 7, (3.4, 6), 0.6)
        townsfolk(c, out)
    # The river issues from the Front Gate of the Mountain.
    c.box(94, 1050, 0, 90, 60, -12, 70, (0.30, 0.29, 0.27), ROCK, taper=0.82)
    c.arch(94, 1018, -math.pi / 2, 20, 30, 10, 34, 44, -4, (0.38, 0.36, 0.32), door=(0.012, 0.014, 0.016))
    c.reach = 12
    return c


def merchant(c, x, y, a, l, w, tall=None, ruined=False):
    """A narrow house with a steep roof, plastered or half-timbered over a stone floor."""
    rng = c.rng
    first = len(c.parts)
    z = min(c.at(*polar(l * 0.4, a + k * math.pi / 2, x, y)) for k in range(4))
    tall = rng.choice([6.2, 8.8, 9.4]) if tall is None else tall
    tone = WALLS[rng.integers(6)]
    rise = w * rng.uniform(0.75, 1.05)
    c.house(x, y, a, l, w, z, tall, rise, ROOFS[rng.integers(5)], tone, PLASTER if rng.random() < 0.7 else ASHLAR, sunk=4, eaves=0.6, chimney=0.8, arched=rng.random() < 0.5, hip=0)
    if rng.random() < 0.5:
        # Dark beams mark the floors.
        for level in (3.0, tall - 0.3):
            c.box(x, y, a, l + 0.3, w + 0.3, z + level, z + level + 0.35, OAK, TIMBER, top=False)

    if ruined:
        # Consume precisely the same layout RNG as an inhabited merchant house,
        # then replace its geometry without disturbing later settlement footprints.
        del c.parts[first:]
        ruined_house(c, x, y, a, l, w, tall)


def rubble(c, x, y, rng, size):
    z = c.at(x, y)
    c.box(x, y, rng.uniform(0, TAU), size, size * rng.uniform(0.55, 1.1), z - 0.45, z + size * rng.uniform(0.25, 0.66), (0.35, 0.33, 0.30), ROCK, taper=0.64)


def ruined_house(c, x, y, a, l, w, tall):
    # Separate coordinate-derived RNG; the ruin and active building retain the
    # same footprint. Walled rooms have gaps, jagged wall ends and open interiors.
    rng = np.random.default_rng(int(abs(x * 11713 + y * 3211)) % 2**32)
    corners = c.corners(x, y, a, l, w)
    for i in range(4):
        start, stop = corners[i], corners[(i + 1) % 4]
        n = max(2, int(np.linalg.norm(stop - start) / 2.5))
        points = np.linspace(start, stop, n + 1)
        direction = math.atan2(*(stop - start)[::-1])
        for j in range(n):
            u, v = (points[j] + points[j + 1]) / 2
            h = tall * rng.uniform(0.10, 0.73)
            if rng.random() < 0.20:
                h = rng.uniform(0.3, 0.8)
            z = c.at(u, v)
            c.box(u, v, direction, np.linalg.norm(points[j + 1] - points[j]) + 0.12, 0.85, z - 1.6, z + h, (0.39, 0.36, 0.32), ASHLAR, taper=0.90)
        for _ in range(3):
            u, v = start + (stop - start) * rng.random() + rng.normal(0, 1.6, 2)
            rubble(c, u, v, rng, rng.uniform(0.8, 2.1))


def front(c, placed, ruined):
    """Merchants' houses stand shoulder to shoulder along the quay, gables to the water."""
    line = bank(HEAD, TAIL, 21)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    s = 6.0
    while s < length[-1] - 6:
        w = c.rng.uniform(7.5, 10.5)
        s += w / 2
        x, y = (np.interp(s, length, line[:, i]) for i in (0, 1))
        k = min(len(line) - 2, max(1, int(np.searchsorted(length, s))))
        d = line[k + 1] - line[k - 1]
        s += w / 2 + 0.3
        l = c.rng.uniform(12, 16)
        near = min(gap(x, y, STREETS[i])[0] for i in range(len(STREETS)))
        if near < w / 2 + 2.6 or gap(x, y, CANAL)[0] < 14 or any(math.hypot(x - u, y - v) < m + 5 for u, v, m in placed):
            continue
        merchant(c, x, y, math.atan2(d[1], d[0]) + math.pi / 2, l, w, c.rng.choice([9.6, 11.2, 12.6]), ruined=ruined)
        placed.append((x, y, 6.6))


def belfry(c, x, y, a, r, h, sort, ruined):
    """A bell tower with an open loft: under a swept roof, a steep pyramid or a copper cupola."""
    z = c.at(x, y)
    if ruined:
        ruined_house(c, x, y, a, 2 * r, 2 * r, h * 0.78)
        return
    c.box(x, y, a, 2 * r, 2 * r, z - 5, z + h, PALE_, ASHLAR, taper=0.9)
    for level in np.arange(0.25, 0.95, 0.22):
        for k in range(4):
            c.window(*polar(r * (1 - 0.09 * level), a + k * math.pi / 2, x, y), z + h * level, a + k * math.pi / 2, r * 0.26, r * 0.62, out=0.25)
    c.box(x, y, a, 2.12 * r, 2.12 * r, z + h, z + h + 0.8, PALE_, ASHLAR)
    p = c.corners(x, y, a, 1.76 * r, 1.76 * r)
    c.arcade(np.vstack([p, p[:1]]), z + h + 0.8, r * 0.58, r, 0.07 * r, PALE_, beam=0.8, depth=1)
    top = z + h + 1.6 + r
    c.lathe(x, y, [(r * 0.5, z + h + 0.8 + r * 0.25), (r * 0.36, z + h + 0.8 + r * 0.62), (r * 0.1, z + h + 0.8 + r * 0.95)], (0.45, 0.30, 0.10), METAL, 12)
    if sort == 0:
        c.swept(x, y, a, 1.76 * r, 1.76 * r, top, r * 2.6, COPPER, 0.9, hip=1, curl=1.3)
    elif sort == 1:
        c.swept(x, y, a, 1.76 * r, 1.76 * r, top, r * 3.4, ROOFS[0], 0.6, hip=1, curl=1.0)
    else:
        c.lathe(x, y, [(r * 1.1, top), (r * 1.18, top + r * 0.5), (r * 0.9, top + r * 1.1), (r * 0.36, top + r * 1.5), (r * 0.4, top + r * 2.0), (r * 0.06, top + r * 2.5), (0, top + r * 3.2)], COPPER, METAL, 12)


def waterside(c, ruined=False):
    """Stone quays with stairs and moorings, three bridges and the boats of the river trade."""
    n = len(QUAY)
    run = []
    for k in range(n + 1):
        if k < n and gap(*QUAY[k], CANAL)[0] > 9:
            run.append(QUAY[k])
            continue
        if len(run) > 2:
            c.wall(np.array(run)[::-1], -6, 4.3, 5.2, PALE_, batter=0.05, merlons=0)
        run = []
    edge = CANAL[3:-3]
    d = np.gradient(edge, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    for side in (-1, 1):
        p = edge + np.column_stack([-d[:, 1], d[:, 0]]) * side * 7.4
        p = p[inside(p[:, 0], p[:, 1], TOWN)]
        z = np.array([c.at(*(q + np.array([-e[1], e[0]]) * side * 5)) for q, e in zip(p, d[: len(p)])])
        c.wall(p if side > 0 else p[::-1], -5, (z if side > 0 else z[::-1]) - 0.4, 1.4, PALE_, batter=0, merlons=0)
    # Humped footbridges cross the canal wherever a street meets it.
    for line in STREETS:
        far = gap(line[:, 0], line[:, 1], CANAL)[0]
        k = int(np.argmin(far))
        if far[k] < 3 and 3 < k < len(line) - 4:
            u = line[k + 1] - line[k - 1]
            u = u / np.hypot(*u)
            a, b = line[k] - u * 12, line[k] + u * 12
            if not ruined:
                c.bridge((*a, c.at(*a) + 0.2), (*b, c.at(*b) + 0.2), 6, 1.0, PALE_, 1, 1.6, 0.9, foot=-4, pier=5)
            else:
                for q in (a, b):
                    c.box(*q, math.atan2(u[1], u[0]), 3.0, 6.0, c.at(*q) - 2, c.at(*q) + 0.7, PALE_, ASHLAR)
    if ruined:
        # Only abutments and a few piers mark the river crossings.
        for x, y, a in ((14, -176, 1.57), (18, -240, 1.57), (336, 150, 0.0), (398, 156, 0.0)):
            c.box(x, y, a, 5, 9, min(-5, c.at(x, y) - 1), max(0, c.at(x, y) + 0.7), PALE_, ASHLAR)
        for x, y in ((16, -199), (17, -220), (363, 153)):
            c.box(x, y, 0, 3.2, 5, -7, 1.0, PALE_, ASHLAR, taper=0.73)
        ruined_house(c, 18, -246, 0, 15, 9, 18)
        return
    # The great southern bridge carries a gate tower on its far end.
    c.bridge((14, -176, 4.6), (18, -240, 4.6), 9, 1.8, PALE_, 4, 3.4, 1.2, foot=-6, pier=3.4)
    c.arch(18, -246, -math.pi / 2, 6, 9, 9, 15, 15, 3.6, PALE_, door=OAK)
    c.house(18, -246, 0, 15, 9, 18.6, 4, 7, ROOFS[0], PALE_, ASHLAR, sunk=0.3, chimney=0, door=False)
    for side in (-1, 1):
        c.tower(18 + side * 10.5, -245, -4, 4.8, 30, PALE_, top="spire", roof=ROOFS[3], sides=14, steep=2.6)
    c.bridge((336, 150, 4.6), (398, 156, 4.6), 7, 1.6, PALE_, 3, 2.4, 1.0, foot=-6, pier=3)
    rng = c.rng
    for k, s in enumerate(np.linspace(0.05, 0.95, 17)):
        p = QUAY[int(s * (n - 1))]
        q = QUAY[min(n - 1, int(s * (n - 1)) + 1)] - p
        a = math.atan2(q[1], q[0])
        off = polar(8, a + math.pi / 2, *p)
        if min(math.dist(off, (16, -205)), math.dist(off, (366, 152))) < 26:
            continue
        if k % 3 == 0:
            c.ship(*off, WATER_, a, 19, OAK, (0.60, 0.50, 0.32), furled=True)
        else:
            c.boat(*off, WATER_, a, 8, OAK)
        # Cranes and bales stand on the quay.
        x, y = polar(-5.5, a + math.pi / 2, *p)
        if k % 2:
            z = c.at(x, y)
            c.box(x, y, a, 1.0, 1.0, z - 1, z + 8, OAK, TIMBER)
            c.tube(np.array([(x, y, z + 7.6), (*polar(9, a + math.pi / 2, x, y), z + 10.5)]), 0.28, OAK, TIMBER, 5)
        for _ in range(4):
            u, v = rng.uniform(-6, 6), rng.uniform(-1.5, 1.5)
            bx, by = polar(v, a + math.pi / 2, *polar(u, a, x, y))
            z = c.at(bx, by)
            size = rng.uniform(0.9, 1.7)
            c.box(bx, by, a + rng.uniform(-0.3, 0.3), size, size, z - 0.5, z + size * 0.8, c.tint((0.30, 0.22, 0.12), 0.3), TIMBER)


def walls(c, ruined=False):
    """The wall across the neck, with the northern gate that looks to the Mountain."""
    gate = np.array([2.0, 206.0])
    line = NECK[::-1]
    line = np.vstack([line[:-1], QUAY[-1:]])
    k = int(np.argmin(np.linalg.norm(line - gate, axis=1)))
    if ruined:
        for i in range(0, len(line) - 2, 5):
            part = line[i : i + 3]
            ground = np.array([c.at(*p) for p in part])
            c.wall(part, ground - 4, ground + np.array([2.8, 5.5, 1.1]), 4.1, PALE_, merlons=0, course=False)
        for i in range(0, len(line), 9):
            if abs(i - k) > 4:
                ruined_house(c, *line[i], 0, 9, 9, 24)
        return
    for part in (line[: k - 1], line[k + 2 :]):
        ground = np.array([c.at(*p) for p in part])
        c.wall(part, ground - 5, ground + 12, 4.4, PALE_, batter=0.07, merlons=2.8)
    for i in range(0, len(line), 9):
        if abs(i - k) > 4:
            z = c.at(*line[i])
            c.tower(*line[i], z - 5, 5, 25 + 3 * (i % 2), PALE_, top="spire", roof=ROOFS[0], sides=14)
    a = math.pi / 2 - 0.1
    z = c.at(*gate) - 0.2
    c.arch(*gate, a, 7, 10, 10, 17, 16, z, PALE_, door=OAK)
    c.house(*gate, a + math.pi / 2, 17, 10, z + 16, 4, 8, ROOFS[0], PALE_, ASHLAR, sunk=0.3, chimney=0, door=False)
    for side in (-1, 1):
        c.tower(*polar(side * 12, a + math.pi / 2, *gate), z - 5, 6, 34, PALE_, top="spire", roof=ROOFS[3], sides=14, steep=2.6)


def upper(c, ruined=False):
    """The toy market on the hill, round a pool."""
    x, y = UPPER
    z = c.at(x, y) + 0.3
    c.lathe(x, y, [(20, z - 5), (20, z), (0, z)], (0.48, 0.44, 0.36), PAVING, 32)
    c.lathe(x, y, [(6, z), (6, z + 1), (5.3, z + 1), (5.3, z + 0.8), (0, z + 0.8)], PALE_, ASHLAR, 8, flat=True)
    if ruined:
        return
    c.lathe(x, y, [(5.28, z + 0.9), (0, z + 0.9)], (0.05, 0.13, 0.14), WATER, 8)
    for k in range(8):
        a = 0.2 + k * TAU / 8
        cloth = ((0.52, 0.42, 0.18), (0.42, 0.09, 0.05), (0.10, 0.22, 0.10), (0.08, 0.17, 0.27))[k % 4]
        c.house(*polar(13, a, x, y), a + math.pi / 2, 4.2, 3.2, z, 2.4, 1.3, cloth, OAK, TIMBER, PLASTER, windows=False, door=False, chimney=0, sunk=0, eaves=0.4)


def square(c, ruined=False):
    x, y = SQUARE
    z = c.at(x, y) + 0.3
    c.lathe(x, y, [(29, z - 4), (29, z), (0, z)], (0.48, 0.44, 0.36), PAVING, 36)
    # A fountain of the dwarves: a dragon-slaying arrow on a pillar over three basins.
    c.lathe(x, y, [(7, z), (7, z + 1), (6.3, z + 1), (6.3, z + 0.6), (0, z + 0.6)], PALE_, ASHLAR, 24)
    if ruined:
        return
    c.lathe(x, y, [(6.28, z + 0.8), (0, z + 0.8)], (0.05, 0.13, 0.14), WATER, 24)
    c.lathe(x, y, [(0.8, z + 0.5), (0.7, z + 3), (2.6, z + 3.8), (2.5, z + 4.0), (0.5, z + 3.8), (0.4, z + 6.5), (1.2, z + 7), (0, z + 7.1)], PALE_, ASHLAR, 14)
    c.lathe(x, y, [(0.12, z + 7), (0.12, z + 10), (0.4, z + 10), (0, z + 11.4)], GOLD, METAL, 6)
    for k in range(8):
        a = k * TAU / 8
        c.fall(np.array([(*polar(2.4 + 2.6 * u, a, x, y), z + 3.9 - 3.1 * u * u) for u in np.linspace(0, 1, 6)]), 0.3, lift=0)
    for k in range(12):
        a = 0.3 + k * TAU / 12
        if away(a, 2.3) < 0.5:
            continue
        q = polar(19, a, x, y)
        cloth = ((0.42, 0.09, 0.05), (0.52, 0.42, 0.18), (0.08, 0.17, 0.27), (0.10, 0.22, 0.10))[k % 4]
        c.house(*q, a + math.pi / 2, 4.2, 3.2, z, 2.4, 1.3, cloth, OAK, TIMBER, PLASTER, windows=False, door=False, chimney=0, sunk=0, eaves=0.4)


def townsfolk(c, out):
    """Men of Dale and Dwarves of the Mountain in the streets and the two markets."""
    rng = np.random.default_rng(405)
    robes = ((0.42, 0.10, 0.07), (0.10, 0.19, 0.36), (0.48, 0.35, 0.12), (0.13, 0.26, 0.11), (0.44, 0.40, 0.31), (0.30, 0.16, 0.30), (0.36, 0.23, 0.12))
    spots = []
    for line in STREETS[:12]:
        run = np.hypot(*np.diff(line, axis=0).T).sum()
        spots += [s for s in strewn(c, rng, line, int(run / 8), 2.2) if gap(*s[:2], CANAL)[0] > 11 and math.dist(s[:2], UPPER) > 19 and math.dist(s[:2], SQUARE) > 28]
    for p, far, near, count in ((SQUARE, 27, (8.5, 16.5, 21.6), 85), (UPPER, 18.6, (7.2, 10.6, 15.4), 55)):
        z = c.at(*p) + 0.32
        for _ in range(count):
            a = rng.uniform(0, TAU)
            # Before the stalls or behind them.
            r = rng.uniform(near[0], near[1]) if rng.random() < 0.6 else rng.uniform(near[2], far)
            spots.append((*polar(r, a, *p), rng.uniform(0, TAU), z))
    for p in QUAY[8:-8:7]:
        q = p + (np.array(SQUARE) - p) / np.linalg.norm(np.array(SQUARE) - p) * 5 + rng.normal(0, 1.2, 2)
        if gap(*q, CANAL)[0] > 11:
            spots.append((*q, rng.uniform(0, TAU), c.at(*q) + 0.1))
    for k, (x, y, a, z) in enumerate(spots):
        with c.spare(k % 3 > 0):
            if rng.random() < 0.2:
                dwarf(c, x, y, z, a, rng)
            else:
                # Children run about the toy market.
                child = rng.random() < (0.45 if math.dist((x, y), UPPER) < 20 else 0.12)
                person(c, x, y, z, a, rng.uniform(1.0, 1.35) if child else rng.uniform(1.62, 1.88), c.tint(robes[int(rng.integers(7))], 0.15), FAIR if rng.random() < 0.3 else (0.10, 0.06, 0.035))
    for line, start in ((out[1], 6), (out[0], 4)):
        # Dwarves come down from Erebor with laden carts.
        for k in range(start, start + 16, 4):
            p, d = line[k], line[k + 1] - line[k]
            a = math.atan2(d[1], d[0]) + (math.pi if line is out[1] else 0)
            cart(c, *p, c.at(*p) + 0.4, a, rng)
            for s in (-1, 1):
                q = polar(s * 1.8, a + math.pi / 2, *polar(1.4, a, *p))
                dwarf(c, *q, c.at(*q) + 0.3, a, rng)


def king(c, ruined=False):
    x, y = KING
    z = c.at(x, y)
    a = -0.5
    c.box(x, y, a, 58, 40, z - 9, z + 1.4, PALE_, ASHLAR, top_kind=PAVING)
    if ruined:
        ruined_house(c, x, y, a, 42, 14, 16)
        for u in (-1, 1):
            for v in (-1, 1):
                q = polar(v * 8, a + math.pi / 2, *polar(u * 22, a, x, y))
                ruined_house(c, *q, a, 7, 7, 20)
        return
    c.house(x, y, a, 42, 14, z + 1.4, 12, 9, COPPER, (0.60, 0.55, 0.44), ASHLAR, storeys=2, chimney=1, eaves=0.8, hip=0.5)
    c.house(x, y, a + math.pi / 2, 30, 12, z + 1.4, 10.5, 8, COPPER, (0.60, 0.55, 0.44), ASHLAR, storeys=2, chimney=1, eaves=0.8)
    for u in (-1, 1):
        for v in (-1, 1):
            c.tower(*polar(v * 8, a + math.pi / 2, *polar(u * 22, a, x, y)), z, 3.6, 22, PALE_, top="spire", roof=COPPER, sides=14)
    front = polar(-17, a + math.pi / 2, x, y)
    c.stairs(*polar(-8, a + math.pi / 2, *front), a + math.pi / 2, 10, c.at(*polar(-8, a + math.pi / 2, *front)), z + 1.4, 6, PALE_, 12)
    for u in (-6, 6):
        c.banner(*polar(u, a, *front), z + 1.4, 14, (0.06, 0.14, 0.26), 0.4, 7)
