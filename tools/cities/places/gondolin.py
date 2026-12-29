"""Gondolin on the hill of Amon Gwareth in the plain of Tumladen.

The Silmarillion, chapters 13, 15, 16 and 23; Unfinished Tales, part one, chapter 1; and, as the
owner asked, the early tale "The Fall of Gondolin", the only text that names streets and squares.
It gives a gate of iron in the west and another in the north, winding stairs up the hill, the
Square of the Palace in the middle, the Road of Arches to the Place of the Well in the north-west,
the Alley of Roses in the north, the Road of Pomps south to Gar Ainion, the Way of Running Waters,
the Great Market in the east and fountains of twenty-seven fathoms. All distances and shapes are
ours. The districts, field paths, roof palette and eroded mountain profiles are reconstructions,
not a claim that the texts give a measured street plan. Tumladen is the drained bed of an
ancient lake (Quenta ch. 15), with open turf, scattered smooth boulders and separate rocky
pools in the early tale. No continuous moat is described. The spring courses, pool outlines
and graded road across the valley are our reconstruction, not surveyed waterworks.
"""

import math

import numpy as np

import elven
from kit import *
from lamps import beast, cart, crowd, guard

BROW = spline([(-600, -60), (-588, -190), (-476, -300), (-330, -392), (-150, -430), (0, -458), (150, -462), (290, -404), (420, -310), (545, -250), (640, -110), (655, 60), (590, 220), (470, 330), (330, 385), (190, 350), (60, 318), (-60, 330), (-190, 372), (-330, 385), (-455, 318), (-552, 215), (-612, 80)], 9, closed=True)
GATE = (-600.0, -60.0)
NORTH_GATE = (-258.0, 382.0)
WEST = math.pi
CRAG = (50.0, 30.0)
# Gar Ainion, the Place of the Gods, on the southern spur of the crag.
AINION = (48.0, -225.0)
# Heights of the streets behind the wall, at the foot of the crag, of the King's court and of Gar Ainion.
LOW, HIGH, COURT, HOLY = 84.0, 148.0, 186.0, 199.0
FOOT = 150.0
RISER = 9.4
# The valley, the hill and the city are drawn small and grow this many times; people do not, and houses grow less.
WIDE = 1.75
FOLK = 1.95 / WIDE
HOUSE = 0.68
WALL = 34.0

# Squares as (x, y, radius, height).
SQUARES = {
    "gate": (-545.0, -62.0, 34.0, LOW + 0.5),
    "stair": (-142.0, 26.0, 33.0, HIGH),
    "well": (-222.0, 196.0, 44.0, 134.0),
    "market": (352.0, 72.0, 54.0, 126.0),
    "lesser": (-112.0, -188.0, 30.0, 126.0),
    "south": (-172.0, -352.0, 34.0, 98.0),
    "roses": (44.0, 232.0, 24.0, 128.0),
}
# Streets that climb on an even slope through (x, y, height).
AVENUE = spline([(*GATE, LOW), (-545, -62, LOW), (-440, -96, 98), (-335, -62, 114), (-240, -66, 131), (-170, -8, 146), (-142, 26, HIGH)], 9)
ARCHES = spline([(-142, 26, HIGH), (-158, 78, 145), (-196, 134, 137), (-222, 196, 134)], 9)
NORTH = spline([(-222, 196, 134), (-250, 262, 112), (-246, 326, 92), (*NORTH_GATE, LOW)], 9)
WATERS = spline([(-142, 26, HIGH), (-126, -60, 142), (-112, -188, 126), (-122, -270, 112), (-172, -352, 98)], 9)
EAST = spline([(214, 40, HIGH - 4), (280, 58, 136), (352, 72, 126), (450, 60, 106), (560, 20, 90)], 9)
ROSES = spline([(50, 192, 140), (44, 232, 128), (30, 292, 100)], 9)
RAMP = spline([(*polar(172, 2.62, *CRAG), HIGH - 4), (*polar(158, 2.1, *CRAG), 154), (*polar(146, 1.5, *CRAG), 163), (*polar(138, 0.85, *CRAG), 172), (*polar(128, 0.25, *CRAG), 180), (*polar(106, -0.15, *CRAG), COURT)], 9)
POMPS = np.array([(50.0, -72.0), (49.0, -110.0), (48.0, -150.0), (48.0, -180.0)])
SHELF = spline([(*NORTH_GATE, LOW), (-272, 410, 80), (-350, 440, 62), (-462, 404, 42), (-585, 340, 20), (-690, 300, 2), (-800, 330, 0.6)], 9)
MAIN = (AVENUE, ARCHES, NORTH, WATERS, EAST, ROSES)

# The road from the last gate rises on the ground to the stairs at the western gate.
LANDINGS = [(-706.0, -176.0, 25.0), (-706.0, 34.0, 46.0), (-672.0, 34.0, 46.0), (-672.0, -176.0, 66.0), (-640.0, -176.0, 66.0), (-640.0, -60.0, LOW)]
# The western causeway meets the raised grass bank at its first landing.
CAUSEWAY = [(-1085, -585, 3.0), (-985, -470, 4.0), (-880, -335, 11.0), (-790, -235, 19.0), (-712, -178, 25.0)]
APPROACH = spline(CAUSEWAY, 10)
LAST_GATE = (-1392.0, -1172.0, 14.0)
RAVINE = np.array([(-1120.0, -930.0), (-1260.0, -1062.0), (-1392.0, -1172.0), (-1530.0, -1290.0), (-1720.0, -1390.0), (-1930.0, -1610.0), (-2300.0, -1780.0), (-2700.0, -2100.0)])
FLOOR = (0.0, 5.0, 14.0, 26.0, 44.0, 70.0, 120.0, 170.0)
MERE = (330.0, -900.0)
LEAT = spline([(196, -560), (230, -660), (300, -760), (322, -850)], 8)
POOLS = [(-900, -60, 26), (-1010, -210, 17), (-860, 180, 21), (-700, -560, 24), (-560, -760, 18), (-1080, 60, 15), (-420, 720, 24), (120, 800, 20), (820, 520, 22), (980, -160, 27)]

# Springs issue from the hill but drain to separate low pockets. Their number, courses
# and reconstructed dimensions are artistic estimates. A few sinks are broad rock pools;
# other trickles end in shallow, wet grass rather than a symmetric moat.
# (angle, width, reach beyond brow, lateral bend, pool radius x/y)
SPRING_LAYOUT = (
    (3.52, 5.2, 219, 45, 27, 23),
    (3.86, 7.2, 228, 16, 47, 30),
    (4.32, 4.6, 190, -18, 23, 24),
    (4.78, 6.7, 233, 26, 43, 32),
    (5.36, 4.3, 200, -14, 22, 26),
    (5.86, 6.2, 227, 19, 52, 37),
    (0.42, 5.8, 221, -16, 41, 32),
)
POOL_LEVEL = -0.8


def spring_line(angle, reach, bend):
    r = np.arange(80, 800, 4.0)
    origin = np.asarray(CRAG)
    forward = np.array([math.cos(angle), math.sin(angle)])
    side = np.array([-forward[1], forward[0]])
    points = origin + r[:, None] * forward
    start = r[np.flatnonzero(inside(*points.T, BROW))[-1]]
    # Irregular courses widen and turn where they leave the steep rock.
    controls = [(13, 0), (42, 0.13), (82, 0.43), (124, 0.8),
                (reach * 0.82, 0.55), (reach, 1)]
    return spline([origin + (start + u) * forward + v * bend * side
                   for u, v in controls], 4)


SPRING_LINES = tuple(spring_line(a, reach, bend)
                     for a, _, reach, bend, _, _ in SPRING_LAYOUT)
SPRING_POOLS = tuple((*line[-1], rx, ry)
                    for line, (_, _, _, _, rx, ry) in zip(SPRING_LINES, SPRING_LAYOUT))


def basin_water(x, y, noise):
    """Depress discrete pools and the short lower part of their feeding rills.

    Nothing depends on distance from the whole wall or forms a circular channel.
    Every wet patch is under the existing water plane of the meshed valley.
    """
    water = smooth(1.12, 0.76, np.hypot((x - MERE[0]) / 150, (y - MERE[1]) / 84)
                   + 0.12 * noise(x, y, 90))
    water = np.maximum(water, smooth(15, 8, gap(x, y, LEAT)[0]))
    for i, (u, v, rx, ry) in enumerate(SPRING_POOLS):
        # Elliptical, uneven banks are wide enough to survive the terrain grid.
        angle = i * 1.71
        dx, dy = x - u, y - v
        a = dx * math.cos(angle) + dy * math.sin(angle)
        b = -dx * math.sin(angle) + dy * math.cos(angle)
        r = np.hypot(a / rx, b / ry) + 0.15 * noise(x + i * 32, y, 48)
        water = np.maximum(water, smooth(1.14, 0.65, r))
        d, t = gap(x, y, SPRING_LINES[i][::3])
        # A short seep connects spring to basin, not a stream around the whole hill.
        water = np.maximum(water, 0.68 * smooth(24, 7, d) * smooth(0.64, 0.94, t))
    for u, v, m in POOLS:
        water = np.maximum(water, smooth(1.2, 0.8, np.hypot(x - u, (y - v) * 1.3) / m
                                        + 0.2 * noise(x, y, 26)))
    return water


WHITE_ = (0.755, 0.72, 0.65)
MARBLE = (0.80, 0.785, 0.74)
PAVE = (0.60, 0.58, 0.53)
# Most roofs are pale stone or lead, a few are blue slate.
ROOFS = ((0.36, 0.43, 0.47), (0.24, 0.33, 0.38), (0.48, 0.44, 0.37), (0.12, 0.18, 0.23))
# Distinct but subdued roofing and pale stone: the white city is not monochrome.
PALE_GOLD = (0.62, 0.58, 0.47)
PALE_GREY = (0.64, 0.68, 0.67)
BLUE_SLATE = (0.19, 0.32, 0.37)
AGED_LEAD = (0.29, 0.35, 0.33)
ROSE = (0.42, 0.06, 0.09)
# Houses of the lords as (direction from the crag, metres behind the brow, colours of the banner).
LORDS = [
    (3.62, 62, (0.80, 0.80, 0.78)), (4.02, 92, (0.03, 0.03, 0.035)), (2.88, 118, (0.10, 0.12, 0.30)), (2.55, 66, (0.10, 0.36, 0.55)),
    (3.32, 196, (0.55, 0.52, 0.46)), (0.92, 62, (0.72, 0.76, 0.84)), (0.36, 78, (0.06, 0.26, 0.07)), (-0.34, 120, (0.74, 0.50, 0.08)),
    (4.42, 66, (0.45, 0.58, 0.68)), (-0.72, 74, (0.40, 0.22, 0.48)), (-0.05, 62, (0.45, 0.05, 0.04)),
]


def swell(x, y):
    """Distance from the middle of the crag, stretched so that its southern spur belongs to it."""
    ridge = gap(x, y, [CRAG, AINION])[0] + 96
    return np.minimum(np.minimum(np.hypot(x - CRAG[0], y - CRAG[1]), ridge), np.hypot(x - AINION[0], y - AINION[1]) + 60)


def on(path, x, y):
    """Distance to a climbing street and its height at the nearest spot."""
    d, t = gap(x, y, path)
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(path[:, :2], axis=0).T))])
    return d, np.interp(t, run / run[-1], path[:, 2])


def lanes():
    """Streets that follow the wall at even distances, and lanes that climb between them."""
    turns = np.linspace(0, TAU, 241)
    r = np.arange(60, 740, 3.0)
    x, y = CRAG[0] + r[:, None] * np.cos(turns), CRAG[1] + r[:, None] * np.sin(turns)
    depth = np.where(inside(x, y, BROW), gap(x, y, BROW)[0], 0)
    rock = swell(x, y)
    square = np.min([np.hypot(x - u, y - v) - m for u, v, m, _ in SQUARES.values()], axis=0)
    good = (rock > FOOT + 16) & (square > 1)
    out = []
    def keep(line, fine):
        for run in np.split(np.arange(len(line)), np.flatnonzero(~fine)):
            run = run[fine[run]]
            if len(run) > 4:
                out.append(line[run])
    for n, back in enumerate(np.arange(22, 460, 26.0)):
        wave = back + 4 * np.sin(5 * turns + 1.7 * n) * min(1, n)
        k = np.array([np.flatnonzero(depth[:, j] >= wave[j])[-1] if (depth[:, j] >= wave[j]).any() else 0 for j in range(len(turns))])
        j = np.arange(len(turns))
        keep(np.column_stack([x[k, j], y[k, j]]), good[k, j] & (k > 0))
    for n in range(46):
        j = (n * 240 // 46 + 3) % 240
        span = np.flatnonzero(good[:, j] & (depth[:, j] > 24))
        if len(span) < 8:
            continue
        low = 0 if n % 3 else len(span) // 2
        bend = 7 * np.sin(np.linspace(0, math.pi, len(span)) + n)
        line = np.column_stack([x[span, j] - bend * math.sin(turns[j]), y[span, j] + bend * math.cos(turns[j])])[low:]
        keep(line[::4], good[span[low:], j][::4])
    return out


STREETS = lanes()


def build(terrain_only=False):
    """Build the city; terrain_only exercises the exact final bed and water for tests."""
    c = City(510)
    # The wide valley leaves coarser steps between points, so openings stand further out.
    c.proud = 0.24
    noise, rng = c.noise, c.rng

    def level(x, y):
        """The streets climb in soft steps; the great streets keep an even slope and squares lie flat."""
        near = swell(x, y)
        edge = gap(x, y, BROW)[0]
        share = np.clip((near - FOOT) / np.maximum(near - FOOT + edge, 1), 0, 1)
        z = LOW + (HIGH - LOW) * (1 - share) ** 1.1 + 4 * noise(x, y, 90) * smooth(0, 60, edge)
        step = np.floor(z / RISER)
        z = RISER * (step + smooth(0.45, 0.98, z / RISER - step))
        z = np.maximum(z, LOW)
        for path in MAIN:
            d, high = on(path, x, y)
            z = z + (high - z) * smooth(24, 10, d)
        for u, v, r, high in SQUARES.values():
            z = z + (high - z) * smooth(r + 14, r + 3, np.hypot(x - u, y - v))
        # Spurs and clefts break the round of the crag.
        ragged = near + 14 * noise(x, y, 46) * smooth(114, 130, near)
        rock = 16 * (noise.broken(x, y, 36, 4) - 0.5) * smooth(116, 130, near)
        top = COURT + (HOLY - COURT) * smooth(-92, -176, y)
        z = z + (top - z + rock) * smooth(FOOT + 4, 118, ragged)
        d, high = on(RAMP, x, y)
        return z + (high - z) * smooth(19, 9, d)

    def shape(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        within = inside(x, y, BROW)
        out = np.where(within, 0, gap(x, y, BROW)[0])
        north = smooth(-60, 60, y) * smooth(-130, 10, x)
        top = np.where(within, level(x, y), LOW)
        # The hill falls in crags, sheer in the north.
        foot = np.maximum(38, 122 - 82 * north + 32 * noise(x, y, 140))
        t = smooth(foot, 4, out)
        crag = 24 * (noise.broken(x, y, 64, 4) - 0.5) * smooth(0, 20, out) * smooth(foot + 40, foot * 0.4, out)
        hill = top * t**1.25 + crag
        # Amon Gwareth is an isolated rocky hill on open turf, not a plinth in a flat water tank.
        # A thin apron of scree feathers out at its foot; the northern Caragdur stays sheer.
        apron = 8 * smooth(foot + 55, foot - 25, out) * smooth(4, 48, out) * (1 - 0.85 * north)
        hill += apron * (0.45 + 0.55 * noise.broken(x, y, 96, 3))
        plain = 1.3 * noise.soft(x, y, 290) + 2.5 * smooth(880, 1240, r) * (0.65 + 0.35 * noise(x, y, 360))
        # The old lake has drained: separate pools occupy the low ground, with dry
        # turf between them. No artificial ring of water follows the brow.
        a = np.arctan2(y, x)
        road_gap, _ = gap(x, y, APPROACH[:, :2])
        water = basin_water(x, y, noise) * (~within) * smooth(foot + 10, foot + 48, out)
        # The road's graded bank stays dry even where a spring passes nearby.
        water *= smooth(16, 48, road_gap)
        # Two scales of relief: overlapping foothill spurs and the distant high, enclosing ridge.
        # Vary the mountain foot/crest independently, so different slopes do not read as
        # segments of a uniform circular cliff. The lawn itself remains wide and level.
        wild = noise.broken(x, y, 810, 5)
        spur = noise.broken(x + 900, y, 310, 4)
        peaks = 0.5 + 0.5 * noise(x, y, 610)
        sector = 95 * np.cos(3 * a + 0.8) + 140 * np.sin(2 * a - 0.45)
        foot_d = r + sector + 115 * noise(x, y, 620)
        ridge_d = r - sector * 0.48 + 100 * noise(x, y, 740)
        foothill = smooth(1320, 2080, foot_d)
        ridge = smooth(1610, 2520, ridge_d) ** 1.35
        open_ = 1 - 0.65 * smooth(650, 140, np.hypot(x - LAST_GATE[0], y - LAST_GATE[1]))
        shoulder = foothill * (65 + 180 * spur + 38 * noise(x, y, 190))
        summits = ridge * (160 + 450 * peaks + 480 * (wild - 0.23))
        # Smaller rock ribs are felt on the high slopes, not across the grass.
        ribs = 52 * (noise.broken(x - 310, y + 110, 165, 4) - 0.38) * ridge
        ring = open_ * np.maximum(shoulder + summits + ribs, 0)
        talus = 15 * smooth(1270, 1770, foot_d) * (0.65 + 0.35 * noise(x, y, 250))
        z = (np.maximum(plain, 0) + np.maximum(hill, 0)) * (1 - water) - 2.8 * water + ring + talus
        # A low, continuous graded road carries the approach to the first stair
        # landing, blending into the plain instead of standing on an aqueduct.
        d, high = on(APPROACH, x, y)
        z = np.where(within, z, z + (high - z) * smooth(76, 18, d))
        # A road leaves the northern gate along the slope.
        d, high = on(SHELF, x, y)
        z = np.where(within, z, z + (high - z) * smooth(20, 9, d))
        # Orfalch Echor, the ravine of the seven gates, opens on the plain in the south-west.
        d, t = gap(x, y, RAVINE)
        run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(RAVINE, axis=0).T))])
        floor = np.interp(t, run / run[-1], FLOOR)
        wide = 74 + 14 * noise(x, y, 120)
        walls_ = 120 * smooth(50, 170, d) * smooth(0.04, 0.12, t) * smooth(420, 190, d)
        z = np.where(walls_ > 1, np.maximum(z, walls_ * (0.7 + 0.6 * spur)), z)
        return z + (floor - z) * smooth(wide, 36, d) * smooth(0.0, 0.03, t)

    height = lambda x, y: WIDE * shape(np.asarray(x, float) / WIDE, np.asarray(y, float) / WIDE)

    def soil(x, y):
        """Fields lie in the south and the east; the western road crosses a level lawn."""
        x, y = np.asarray(x, float) / WIDE, np.asarray(y, float) / WIDE
        out = gap(x, y, BROW)[0]
        r = np.hypot(x, y) + 110 * noise(x, y, 380)
        lawn = smooth(-260, -120, x + 0.35 * y + 90 * noise(x, y, 300))
        # Cultivation is in discrete blocks separated by grazing ground, not one grid on the plain.
        breaks = smooth(-0.27, 0.12, noise(x, y, 160) + 0.32 * noise(x, y, 315))
        dry = 1 - smooth(0.03, 0.36, basin_water(x, y, noise))
        return ~inside(x, y, BROW) * smooth(205, 240, out) * smooth(1210, 1070, r) * lawn * breaks * dry * (np.hypot((x - MERE[0]) / 220, (y - MERE[1]) / 155) > 1)

    def extra(x, y, z, slope):
        tilled = soil(x, y)
        x, y = x / WIDE, y / WIDE
        within = inside(x, y, BROW)
        out = gap(x, y, BROW)[0]
        # Wet grass near springs, richer pasture on the plain, ochre fields and grey talus.
        above = z / WIDE
        moist = smooth(0.09, 0.48, basin_water(x, y, noise))
        wet = (~within) * smooth(9, 0.3, above) * smooth(-0.5, 2.2, above) * smooth(0.18, 0.035, slope) * (0.28 + 0.72 * moist)
        yield 0.68 * wet, (0.055, 0.123, 0.041), GRASS
        meadow = (~within) * smooth(1500, 1030, np.hypot(x, y)) * smooth(0.3, 0.1, slope) * smooth(-0.34, 0.36, noise(x, y, 270))
        yield 0.50 * meadow, (0.19, 0.22, 0.079), GRASS
        yield 0.80 * tilled * smooth(-0.21, 0.18, noise(x, y, 170)), (0.29, 0.235, 0.071), SOIL
        scree = (~within) * smooth(25, 115, above) * smooth(470, 260, above) * smooth(0.32, 0.68, slope) * smooth(-0.05, 0.42, noise(x, y, 103))
        yield 0.7 * scree, (0.22, 0.214, 0.18), ROCK
        # Caragdur is black among the grey crags.
        yield 0.93 * (~within) * smooth(60, 170, y) * smooth(90, 62, out) * smooth(-10, 50, x) * smooth(330, 260, x) * (slope > 0.5), (0.035, 0.035, 0.04), ROCK
        yield 0.9 * within * smooth(0.66, 0.46, slope) * smooth(-0.55, -0.35, noise(x, y, 70)), PAVE, PAVING

    def loose(x, y):
        x, y = np.asarray(x, float) / WIDE, np.asarray(y, float) / WIDE
        roads = np.min([gap(x, y, line)[0] for line in (CAUSEWAY, RAVINE, SHELF[:, :2], [(-1120, -930), (-1110, -800), (-1130, -690), (-1085, -585)])], axis=0)
        return ~inside(x, y, BROW) & (gap(x, y, BROW)[0] > 150) & (roads > 60)

    xs = np.concatenate([np.arange(-2600, -1640, 70), np.arange(-1640, -1200, 27), np.arange(-1200, -810, 36), np.arange(-810, 811, 9.4), np.arange(850, 1300, 45), np.arange(1300, 2650, 72)])
    ys = np.concatenate([np.arange(-2600, -1430, 70), np.arange(-1430, -960, 27), np.arange(-960, -610, 36), np.arange(-610, 561, 9.4), np.arange(600, 1200, 45), np.arange(1200, 2650, 72)])
    c.ground(xs * WIDE, ys * WIDE, height, c.land((0.095, 0.155, 0.055), (0.255, 0.258, 0.245), snow=635 * WIDE, extra=extra, soil=soil, steep=(0.5, 0.95)), loose=loose)
    # Everything stands on the ground as it is meshed.
    c.height = lambda x, y: -c.sounding(np.asarray(x, float), np.asarray(y, float), 0.0)
    span = np.arange(-1140, 1141, 76.0)
    c.sea(span * WIDE, span * WIDE, POOL_LEVEL * WIDE, (0.047, 0.105, 0.108), step=12)
    if not terrain_only:
        with c.grown(0, 0, 0, WIDE):
            city(c)
    c.reach = 20
    return c


def city(c):
    noise, rng = c.noise, c.rng
    pave(c)
    walls(c)
    approach(c)
    last_gate(c)
    springs(c)
    placed = crown(c)
    placed += squares(c)
    placed += lords(c)
    distance = nearest([*STREETS, *MAIN, RAMP])
    brow = nearest([BROW])
    rock = lambda x, y: float(swell(np.float64(x), np.float64(y)))
    square = lambda x, y: min(math.hypot(x - u, y - v) - r for u, v, r, _ in SQUARES.values())
    spires = 0
    for _ in range(4000):
        # Thin spires rise everywhere between the roofs.
        x, y = rng.uniform(-620, 660), rng.uniform(-450, 390)
        # Hierarchy: neighbourhood towers are concentrated in the old civic/upper town;
        # lower quarters are mostly houses, so the royal tower dominates the skyline.
        high = c.at(x, y)
        if spires >= 63 or high < 105 or (high < 126 and rng.random() < 0.66) or not inside(x, y, BROW) or brow(x, y) < 16 or rock(x, y) < FOOT + 10 or square(x, y) < 5 or distance(x, y) < 6:
            continue
        if any(math.hypot(x - u, y - v) < m + 17 for u, v, m in placed):
            continue
        needle(c, x, y, high, rng.uniform(1.8, 3.0), rng.uniform(24, 45) + 0.14 * (high - 105))
        placed.append((x, y, 5))
        spires += 1

    def home(x, y, a, l, w):
        z = max(c.at(*p) for p in c.corners(x, y, a, l, w))
        kind = rng.random()
        # Character of each quarter follows the named streets and squares. These are invented
        # households, not a claim that the surviving tale records their plans.
        verdant = y > 110 and x < 165
        merchants = x > 210 and abs(y - 72) < 180
        lower = z < 111 or (x < -265 and y < 70)
        garden_share = 0.31 if verdant else 0.09 if merchants else 0.14
        stone = PALE_GOLD if lower else PALE_GREY if merchants else WHITE_
        # In the garden quarter, slate and patinated metal frame green courtyards.
        roof_choices = (BLUE_SLATE, ROOFS[1], AGED_LEAD, ROOFS[0]) if verdant else (ROOFS[2], ROOFS[1], ROOFS[3], AGED_LEAD) if lower else ROOFS
        roof = roof_choices[rng.integers(len(roof_choices))]
        if kind < garden_share:
            c.box(x, y, a, l, w, z - 8, z + 0.4, stone, ASHLAR, top_color=(0.105, 0.19, 0.045), top_kind=GRASS)
            # Stone enclosure with an actual opening to the lane, not a green cube.
            q = c.corners(x, y, a, l, w)
            for side in (0, 1, 3):
                u, v = q[side], q[(side + 1) % 4]
                mid, diff = (u + v) * 0.5, v - u
                c.box(*mid, math.atan2(diff[1], diff[0]), math.hypot(*diff), 0.42, z + 0.35, z + 1.15, stone, ASHLAR)
            for u in (-0.3, 0.05, 0.33):
                pos = polar(u * l, a, *polar(rng.uniform(-0.22, 0.22) * w, a + math.pi / 2, x, y))
                with c.spare(u > 0.3):
                    c.tree(*pos, rng.uniform(2.3, 3.8), z + 0.4, (0.085, 0.153, 0.045), detail=-1)
        elif lower and kind < 0.43:
            workshop(c, x, y, a, l, w, z, stone, roof)
        elif merchants and kind < 0.49:
            workshop(c, x, y, a, l, w, z, stone, roof)
        elif kind < (0.81 if verdant else 0.59):
            hipped(c, x, y, a, l, w, z, stone=stone, roof=roof, lower=lower)
        else:
            terrace(c, x, y, a, l, w, z, stone=stone, roof=roof, garden=verdant)

    def ok(x, y, half):
        if not inside(x, y, BROW) or distance(x, y) < half + 1.4 or brow(x, y) < half + 7 or square(x, y) < half + 2 or rock(x, y) < FOOT + 3 + half:
            return False
        z = [c.at(x + u, y + v) for u, v in ((6, 0), (-6, 0), (0, 6), (0, -6))]
        return max(z) - min(z) < 7.5

    lined = [line[:, :2] for line in MAIN]
    c.settle([*lined, *STREETS], ok, home, size=(7.6, 13), aspect=(0.6, 0.85), setback=2.6, spacing=(0.2, 1.8), skip=0.03, placed=placed)
    # Gardens fill the courts between the houses.
    spots = np.array([(u, v) for u, v, _ in placed])
    sizes = np.array([m for *_, m in placed])
    clear = lambda x, y: ok(x, y, 1.5) and bool((np.hypot(*(spots - (x, y)).T) > sizes + 2.4).all())
    c.spread(3600, (-630, 660, -460, 390), clear, (2.4, 4.2), 0.0, color=(0.10, 0.155, 0.045), detail=-1, steep=1.4)
    # Irregular copses in the moist foothills. Deciduous trees below, small conifers higher up.
    # Phones omit the extra stands; detail=-1 avoids heavy crowns in both versions.
    access = nearest([CAUSEWAY, RAVINE, SHELF[:, :2], [(-1120, -930), (-1110, -800), (-1130, -690), (-1085, -585)]])
    dry = lambda x, y: access(x, y) > 38 and c.at(x, y) > 1
    woods = lambda x, y: noise(x, y, 235) + 0.36 * noise(x, y, 80)
    for half in (False, True):
        with c.spare(half):
            c.spread(1150, (-2100, 2100, -2100, 2100),
                     lambda x, y: math.hypot(x, y) + 110 * noise(x, y, 380) > 1130 and 2 < c.at(x, y) < 165 and woods(x, y) > -0.03 and dry(x, y),
                     (6.5, 11), 0.22, color=(0.067, 0.123, 0.045), detail=-1)
            c.spread(550, (-2150, 2150, -2150, 2150),
                     lambda x, y: 90 < c.at(x, y) < 400 and woods(x, y) > 0.21 and dry(x, y),
                     (4.2, 7.8), 0.88, detail=-1)
    # Fields lie inside the enclosing valley. Their paths do not turn the woodland into a road grid.
    farm_tracks = (
        spline([(610, -785), (710, -800), (845, -724), (970, -748), (1040, -665)], 17),
        spline([(750, -835), (882, -916), (976, -870)], 17),
        spline([(905, 185), (1020, 290), (1110, 425)], 17),
        spline([(-310, 720), (-130, 755), (115, 706), (330, 650)], 18),
    )
    for path in farm_tracks:
        good = c.height(path[:, 0], path[:, 1]) > 0.45
        for run in np.split(np.arange(len(path)), np.flatnonzero(~good)):
            run = run[good[run]]
            if len(run) > 3:
                c.road(path[run], 2.6, (0.205, 0.18, 0.115), SOIL, lift=0.24)
    # Riparian willow-like clumps and boulders grow in patches rather than a planted ring.
    for x, y, spread in ((-820, 245, 52), (-730, -520, 60), (670, -420, 50), (430, 545, 65), (-100, 620, 65), (750, 220, 50)):
        for half in (False, True):
            with c.spare(half):
                c.spread(38, (x - spread, x + spread, y - spread, y + spread),
                         lambda u, v: dry(u, v) and c.at(u, v) < 10 and gap(u, v, BROW)[0] > 120,
                         (3.1, 6.0), 0.0, color=(0.083, 0.14, 0.038), detail=-1)
    # Trees ring the mere, and round boulders lie in the lawn by clear pools.
    for k in range(46):
        a = k * TAU / 46 + rng.uniform(-0.08, 0.08)
        if math.sin(3 * a + 0.4) < -0.28:
            continue
        x, y = MERE[0] + rng.uniform(172, 207) * math.cos(a), MERE[1] + rng.uniform(105, 140) * math.sin(a)
        if gap(x, y, LEAT)[0] > 18 and c.at(x, y) > 0.6:
            c.tree(x, y, rng.uniform(4.5, 7.5), detail=0)
    for u, v, m in POOLS:
        for k in range(9):
            x, y = polar(m * rng.uniform(1.15, 2.6), rng.uniform(0, TAU), u, v)
            if c.at(x, y) > -0.2:
                c.boulder(x, y, rng.uniform(1.4, 4.2), color=(0.42, 0.42, 0.40))
        for k in range(2):
            c.tree(*polar(m * 1.9, rng.uniform(0, TAU), u, v), rng.uniform(4.5, 7), detail=0)
    # Individual spring pools have small, irregular rocky margins. Use a
    # separate seed so adding valley detail does not alter the city's layout.
    rng2 = own_numbers(-770, -315)
    for i, (u, v, rx, ry) in enumerate(SPRING_POOLS):
        for k in range(9):
            a = rng2.uniform(0, TAU)
            x = u + rx * rng2.uniform(0.8, 1.45) * math.cos(a)
            y = v + ry * rng2.uniform(0.8, 1.45) * math.sin(a)
            if c.at(x, y) > POOL_LEVEL + 0.1 and access(x, y) > 20:
                c.boulder(x, y, rng2.uniform(1.8, 4.2), color=(0.40, 0.42, 0.39))
    life(c)


def true_size(c, x, y, z):
    """Undoes the growth of the city for a figure that stands at one point."""
    return c.grown(x, y, z, 1 / WIDE)


def sentry(c, x, y, z, a, cloak):
    with true_size(c, x, y, z):
        guard(c, x, y, z, a, cloak)


def life(c):
    """The people of Gondolin in the streets and squares, guards at the gates and flocks on the plain."""
    rng = np.random.default_rng(73)
    spots = []
    def about(x, y, r0, r1, z, count):
        """Small groups talk in a ring round the middle of a square."""
        for _ in range(count):
            q, a = polar(rng.uniform(r0, r1), rng.uniform(0, TAU), x, y), rng.uniform(0, TAU)
            for k in range(rng.integers(1, 4)):
                b = a + k * 2.1
                spots.append((*polar(0.9 / WIDE, b, *q), b + math.pi, z))
    for name, r0, r1, count in (("market", 10, 44, 200), ("lesser", 5, 25, 90), ("well", 10, 24, 70), ("south", 10, 30, 60), ("gate", 4, 30, 60), ("stair", 4, 28, 70), ("roses", 7, 15, 16)):
        x, y, _, z = SQUARES[name]
        about(x, y, r0, r1, z + 0.5, count)
    court = COURT + 0.6
    for _ in range(200):
        x, y = CRAG[0] - rng.uniform(18, 96), CRAG[1] + rng.uniform(-18, 18)
        if math.dist((x, y), (CRAG[0] - 46, CRAG[1])) > 18 and min(math.dist((x, y), (CRAG[0] - 14, CRAG[1] + s * 20)) for s in (-1, 1)) > 9:
            about(x, y, 0, 1, court, 1)
    about(*AINION, 28, 32, HOLY + 0.8, 12)
    for line, count in ((AVENUE, 200), (ARCHES, 90), (NORTH, 60), (WATERS, 110), (EAST, 110), (ROSES, 50), (RAMP, 50)):
        for _ in range(count):
            k = rng.integers(0, len(line) - 1)
            d = line[k + 1] - line[k]
            a = math.atan2(d[1], d[0])
            q = polar(rng.uniform(-3, 3), a + math.pi / 2, *(line[k] + d * rng.random())[:2])
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.3), c.at(*q) + 0.55))
    robes = ((0.66, 0.65, 0.62), (0.10, 0.20, 0.42), (0.44, 0.09, 0.08), (0.58, 0.42, 0.12), (0.12, 0.28, 0.14), (0.36, 0.42, 0.50), (0.32, 0.16, 0.36))
    for k in range(4):
        with c.spare(k > 0):
            crowd(c, rng, spots[k::4], robes, FOLK)
    # Guards in white and blue at the gates and before the King's house.
    blue = (0.10, 0.18, 0.36)
    for k in range(7):
        for s in (-1, 1):
            sentry(c, CRAG[0] - 60 - 5.5 * k, CRAG[1] + s * 19.6, court, -s * math.pi / 2, blue)
            sentry(c, -566 + 6 * k, -62 + s * 6.4, LOW + 1, -s * math.pi / 2, blue)
    a = math.atan2(RAVINE[1][1] - LAST_GATE[1], RAVINE[1][0] - LAST_GATE[0])
    for k in range(5):
        for s in (-1, 1):
            for way in (-1, 1):
                q = polar(s * (9 + 4 * k), a + math.pi / 2, *polar(way * 16, a, *LAST_GATE[:2]))
                sentry(c, *q, c.at(*q), a + (0 if way > 0 else math.pi), (0.42, 0.44, 0.48))
    for x, y, s in ((352, 44, 1), (330, 96, 2), (-112, -170, 3)):
        z = SQUARES["market" if x > 0 else "lesser"][3] + 0.5
        with true_size(c, x, y, z):
            cart(c, x, y, z, s, rng)
    for x, y in ((-560, -420), (-820, 60), (-700, -640), (-480, 560), (120, -640), (420, 640)):
        for _ in range(9):
            q = (x + rng.normal(0, 26), y + rng.normal(0, 22))
            if c.at(*q) > -0.3 and gap(*q, BROW)[0] > 150:
                beast(c, *q, c.at(*q), rng.uniform(0, TAU), 1.7 / WIDE, "horse", rng, c.tint(((0.58, 0.55, 0.50), (0.16, 0.10, 0.06), (0.30, 0.20, 0.12))[rng.integers(3)], 0.15))


def pave(c):
    """Broad streets of stone with kerbs of marble."""
    stone = (0.62, 0.60, 0.54)
    def street(line, width):
        c.road(line, width + 1.8, MARBLE, PLASTER, lift=0.32)
        c.road(line, width, stone, lift=0.5)
    for line in MAIN:
        street(line[:, :2], 10 if line is AVENUE else 7.5)
    street(RAMP[:, :2], 7.5)
    c.road(POMPS, 11, MARBLE, PLASTER, lift=0.4)
    c.road(POMPS, 9, stone, lift=0.6)
    for line in STREETS:
        # Lanes stop where the rock is too steep to pave.
        line = dense(line, 9)
        z = np.array([c.height(line[:, 0] + u, line[:, 1] + v) for u, v in ((0, 0), (3, 0), (-3, 0), (0, 3), (0, -3))])
        good = np.ptp(z, axis=0) < 4.2
        for run in np.split(np.arange(len(line)), np.flatnonzero(~good)):
            run = run[good[run]]
            if len(run) > 3:
                c.road(line[run], 4.8, (0.66, 0.64, 0.58), lift=0.45)
    # Clear water runs beside the southern street and falls at every step of it.
    side = WATERS[:, :2]
    d = np.gradient(side, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    for off in (-5.6, 5.6):
        line = side + np.column_stack([-d[:, 1], d[:, 0]]) * off
        c.road(line, 3.4, MARBLE, ASHLAR, lift=0.62)
        c.road(line, 2.2, (0.10, 0.24, 0.26), WATER, lift=0.78)


def bays(c, x, y, a, run, low, h, step=3.6, door=False, wide=1.15, thin=False):
    """A row of pointed windows on a wall of the given length, with a door in the middle if asked.

    A phone draws every other window of a `thin` row.
    """
    n = max(1, round(run / step))
    for k in range(n):
        q = polar((k + 0.5) * run / n - run / 2, a + math.pi / 2, x, y)
        if door and k == n // 2:
            c.window(*q, low, a, 1.35, min(h * 0.62, 3.4), color=(0.14, 0.10, 0.07), pointed=True)
        else:
            with c.spare(thin and k % 2):
                c.window(*q, low + h * 0.26, a, wide, h * 0.5, pointed=True)


def terrace(c, x, y, a, l, w, z, stone=WHITE_, roof=None, garden=False):
    """A white house of two or three stepped blocks with flat roofs, balconies and gardens on top."""
    rng = c.rng
    tone = c.tint(stone, 0.08)
    roof = ROOFS[2] if roof is None else roof
    floors = [(0.0, l, w, z - 8, z, z + HOUSE * rng.uniform(6.5, 10.5))]
    shift = rng.choice([-1, 1]) * l * 0.18
    top = floors[0][5]
    floors.append((shift, l * 0.62, w * 0.8, top, top, top + HOUSE * rng.uniform(4, 7)))
    if rng.random() < 0.28:
        top = floors[1][5]
        floors.append((shift, l * 0.34, w * 0.5, top, top, top + HOUSE * rng.uniform(3.6, 7)))
    for k, (off, length, width, foot, low, high) in enumerate(floors):
        spot = polar(off, a, x, y)
        c.box(*spot, a, length, width, foot, high, tone, PLASTER, top_color=np.asarray(roof) * 0.94, top_kind=PAVING)
        # A cornice of marble gives every roof an edge.
        with c.spare():
            c.prism(c.corners(*spot, a, length + 0.5, width + 0.5), high - 0.3, high + 0.35, MARBLE, PLASTER, top=False)
        for n, (reach, run) in enumerate(((width / 2, length), (length / 2, width), (width / 2, length), (length / 2, width))):
            if k == 2 and n % 2:
                continue
            face = a - math.pi / 2 + n * math.pi / 2
            bays(c, *polar(reach, face, *spot), face, run, low, high - low, door=k == 0 and n % 2 == 0, thin=n % 2 or k > 0, step=3.6 * HOUSE, wide=1.25 * HOUSE)
    extra = rng.random()
    spot = polar(shift, a, x, y)
    if extra < 0.2 and len(floors) == 2:
        c.dome(*spot, floors[1][5], w * 0.3, ROOFS[rng.integers(3)], PLASTER, 0.9, 8, 2, tip=False)
    elif extra < (0.63 if garden else 0.42):
        # A garden on the lower roof.
        c.tree(*polar(-np.sign(shift) * l * 0.32, a, x, y), w * 0.17, floors[0][5], (0.11, 0.17, 0.05), detail=-1)
    elif extra < 0.6:
        side = a + rng.choice([-1, 1]) * math.pi / 2
        q = polar(w / 2 + 0.7, side, *spot)
        c.box(*q, a, l * 0.34, 1.5, floors[0][5] - 3.1, floors[0][5] - 2.1, MARBLE, PLASTER)


def hipped(c, x, y, a, l, w, z, stone=WHITE_, roof=None, lower=False):
    """A taller house under a pale hipped roof, with a round turret on some."""
    rng = c.rng
    wall = HOUSE * rng.uniform(7.6, 11.5) if lower else HOUSE * rng.uniform(8.5, 15)
    roof = ROOFS[rng.integers(4)] if roof is None else roof
    c.house(x, y, a, l, w, z, wall, rise=w * (0.46 if lower else 0.62), roof=roof, color=stone, hip=0.85, eaves=0.7, windows=False, chimney=0, sunk=8)
    for n, (reach, run) in enumerate(((w / 2, l), (l / 2, w), (w / 2, l), (l / 2, w))):
        face = a - math.pi / 2 + n * math.pi / 2
        q = polar(reach, face, x, y)
        bays(c, *q, face, run, z, wall * 0.5, door=n % 2 == 0, thin=n % 2, step=3.6 * HOUSE, wide=1.25 * HOUSE)
        bays(c, *q, face, run, z + wall * 0.5, wall * 0.5, thin=True, step=3.6 * HOUSE, wide=1.25 * HOUSE)
    if rng.random() < 0.3:
        q = c.corners(x, y, a, l, w)[rng.integers(4)]
        r = w * 0.17
        c.lathe(*q, [(r, z - 8), (r, z + wall + 1), (r * 1.25, z + wall + 1.6), (r * 1.25, z + wall + 2.2)], WHITE_, PLASTER, 6)
        c.lathe(*q, [(r * 1.35, z + wall + 2.2), (r * 0.5, z + wall + 2.2 + r * 1.8), (0, z + wall + 2.2 + r * 4.4)], ROOFS[0], TILES, 6)


def workshop(c, x, y, a, l, w, z, stone, roof):
    """Low two-storey houses near the gate/market, with street-facing vaulted shops.

    Their slender pointed openings keep the same architecture as the palaces, at human scale.
    """
    z += 0.25
    h = HOUSE * c.rng.uniform(7.2, 10.8)
    c.house(x, y, a, l, w, z, h, rise=w * 0.42, roof=roof, color=stone,
            hip=0.25, eaves=0.38, windows=False, chimney=0, sunk=8)
    # Front and rear: two larger doors beneath an upper row of narrow windows.
    for side in (-1, 1):
        face = a + side * math.pi / 2
        q = polar(w / 2, face, x, y)
        for t in (-0.26, 0.23):
            p = polar(t * l, a, *q)
            c.window(*p, z, face, 1.36, 2.2, color=(0.145, 0.106, 0.073), pointed=True)
        bays(c, *q, face, l, z + h * 0.50, h * 0.50, step=3.4 * HOUSE, thin=True, wide=1.0 * HOUSE)
        c.box(*q, a, l + 0.15, 0.34, z + h * 0.46, z + h * 0.52, MARBLE, PLASTER)
    for side in (-1, 1):
        face = a if side > 0 else a + math.pi
        q = polar(l / 2, face, x, y)
        bays(c, *q, face, w, z + h * 0.50, h * 0.50, step=3.6 * HOUSE, wide=1.0 * HOUSE)


def turret(c, x, y, z, r, h, tiles=ROOFS[0], levels=3, foot=4, fins=6):
    """A lighter sister of `elven.tower` for the many towers of walls and houses."""
    sides = 10
    c.lathe(x, y, [(r * 1.5, z - foot), (r * 1.42, z), (r * 1.1, z + h * 0.14), (r * 0.95, z + h * 0.36), (r * 0.86, z + h - r * 1.2), (r * 1.4, z + h - r * 0.1), (r * 1.4, z + h + r * 0.14), (0, z + h + r * 0.14)], WHITE_, ASHLAR, sides)
    for k in range(fins):
        a = k * TAU / fins
        t = np.linspace(0, 1, 5)
        bend = r * (2.0 - 1.1 * np.sin(t * math.pi / 2) ** 0.8)
        c.tube(np.column_stack([x + bend * math.cos(a), y + bend * math.sin(a), z - 1 + h * 0.5 * t**1.5]), r * 0.2, WHITE_, PLASTER, 4, r1=r * 0.06)
    top = z + h
    crest = [(r * 0.30, 0.0), (r * 0.26, r * 0.34), (0.0, r * 0.72)]
    for k in range(8):
        a = (k + 0.5) * TAU / 8
        elven.slab(c, *polar(r * 1.34, a, x, y), top + r * 0.06, a, crest, r * 0.1, WHITE_)
        c.box(*polar(r * 0.98, k * TAU / 8, x, y), k * TAU / 8, r * 0.17, r * 0.17, top, top + r * 1.95, WHITE_, PLASTER, top=False)
    c.lathe(x, y, [(r * 0.55, top), (r * 0.55, top + r * 1.9)], WHITE_, PLASTER, 6)
    c.lathe(x, y, [(r * 1.08, top + r * 1.6), (r * 1.3, top + r * 2.0)], WHITE_, PLASTER, sides)
    line = [(1.3, 0), (0.92, 0.09), (0.56, 0.25), (0.28, 0.52), (0.08, 0.85), (0, 1)]
    c.lathe(x, y, [(r * u, top + r * 2.0 + r * 5.2 * v) for u, v in line], c.tint(tiles, 0.08), TILES, sides)
    c.lathe(x, y, [(r * 0.05, top + r * 6.9), (r * 0.12, top + r * 7.5), (0, top + r * 8.4)], GOLD, METAL, 5)
    for level in range(levels):
        t = 0.36 + (1 - (2.4 * r + 1.4) / h - 0.36) * level / max(1, levels - 1)
        for k in range(3):
            a = (k + 0.5 * (level % 2) + 0.25) * TAU / 3
            c.window(*polar(r * (0.98 - 0.15 * (t - 0.34)), a, x, y), z + h * t, a, r * 0.28 + 0.25, r * 0.9 + 1.0, pointed=True)


def needle(c, x, y, z, r, h):
    """A thin white spire on a square foot."""
    a = c.rng.uniform(0, TAU)
    c.box(x, y, a, r * 3.2, r * 3.2, z - 8, z + h * 0.16, WHITE_, ASHLAR)
    c.lathe(x, y, [(r * 1.25, z + h * 0.16), (r, z + h * 0.22), (r * 0.82, z + h * 0.70), (r * 1.15, z + h * 0.72), (r * 1.15, z + h * 0.74), (r * 0.7, z + h * 0.75), (0, z + h * 1.12)], WHITE_, PLASTER, 8)
    for k in range(4):
        face = a + k * math.pi / 2
        c.window(*polar(r * 1.6, face, x, y), z + h * 0.03, face, r * 0.9, h * 0.09, pointed=True)
        c.window(*polar(r * 0.95, face, x, y), z + h * 0.55, face, r * 0.45, h * 0.1, pointed=True)


def walls(c):
    """High white walls follow the crooked brow from gate to gate."""
    line = BROW if not turns_right(BROW, (0, 0)) else BROW[::-1]
    line = dense(line, 9)
    k = int(np.argmin(np.linalg.norm(line - GATE, axis=1)))
    line = np.roll(line[:-1], -k, axis=0)
    wide = np.linalg.norm(line - NORTH_GATE, axis=1) > 14
    line, wide = line[4:-3], wide[4:-3]
    foot = np.min([c.height(line[:, 0] + u, line[:, 1] + v) for u, v in ((0, 0), (12, 0), (-12, 0), (0, 12), (0, -12))], axis=0)
    parts = np.split(np.arange(len(line)), np.flatnonzero(np.diff(wide.astype(int))) + 1)
    for part in parts:
        if wide[part[0]]:
            elven.curtain(c, line[part], np.minimum(foot[part], LOW) - 24, np.full(len(part), LOW + WALL), 7, WHITE_, bay=15)
    n = len(line)
    for i, k in enumerate(np.linspace(0, n - 1, 46).astype(int)[1:-1]):
        if np.linalg.norm(line[k] - NORTH_GATE) < 44:
            continue
        d = line[min(k + 1, n - 1)] - line[k - 1]
        a = math.atan2(d[1], d[0])
        # Round towers flare at the foot and need level ground.
        if i % 4 == 1 and LOW - foot[k] < 16:
            turret(c, *line[k], LOW - 8, 8.4, 74, ROOFS[i % 2], foot=LOW - foot[k] + 14, levels=4)
            continue
        # Square buttressed towers with a tall cap stand between the round ones.
        high = LOW + WALL + (12 if i % 2 else 7)
        c.box(*line[k], a, 14, 14, foot[k] - 20, high, WHITE_, ASHLAR)
        c.box(*line[k], a, 16.2, 16.2, high, high + 3.4, MARBLE, PLASTER, top_kind=PAVING)
        c.box(*line[k], a, 10, 10, high + 3.4, high + 11, WHITE_, PLASTER)
        c.prism(c.corners(*line[k], a, 11.6, 11.6), high + 11, high + 36, ROOFS[i % 3 if i % 3 < 2 else 0], TILES, taper=0.03)
        for q in range(4):
            face = a + q * math.pi / 2
            c.window(*polar(7, face, *line[k]), high - 12, face, 2.2, 8, pointed=True)
            c.window(*polar(5, face, *line[k]), high + 4.2, face, 2.6, 5, pointed=True)
            c.box(*polar(9.8, face + math.pi / 4, *line[k]), a + math.pi / 4, 2.4, 2.4, high - 9, high + 8, WHITE_, PLASTER)


def portal(c, x, y, a, z, h, heights, r):
    """A gate of iron between two great towers of unequal height."""
    put = lambda u, v: polar(v, a, *polar(u, a + math.pi / 2, x, y))
    c.box(*put(0, 2), a, 28, r * 7.4, z - 46, z + 0.4, WHITE_, ASHLAR, top_kind=PAVING)
    elven.gate(c, *put(0, 3), z, a, h * 0.56, h, 7, WHITE_)
    elven.gate(c, *put(0, -7), z, a, h * 0.5, h * 0.9, 4, MARBLE)
    for side, tall in zip((-1, 1), heights):
        if r > 10:
            elven.tower(c, *put(side * r * 2.65, 0), z - 6, r, tall, WHITE_, ROOFS[0], sides=18, fins=8, levels=5, foot=40)
        else:
            turret(c, *put(side * r * 2.65, 0), z - 6, r, tall, levels=4, foot=40)
        turret(c, *put(side * r * 1.5, 13), z - 4, r * 0.34, tall * 0.42, levels=1, foot=40, fins=0)
        # Leaves of iron with bright bosses stand open.
        q = put(side * h * 0.27, -h * 0.13)
        c.box(*q, a + side * 0.18, h * 0.27, 0.7, z, z + h * 0.6, (0.40, 0.36, 0.27), METAL)
        for k in range(3):
            c.box(*q, a + side * 0.18, h * 0.28, 1.0, z + h * (0.1 + 0.2 * k), z + h * (0.13 + 0.2 * k), (0.62, 0.47, 0.20), METAL)


def approach(c):
    """A graded road across the lawn, then stairs that wind up the hill to the gate."""
    white = (0.70, 0.685, 0.64)
    way = spline([RAVINE[2], RAVINE[1], RAVINE[0], (-1110, -800), (-1130, -690), CAUSEWAY[0][:2]], 12)
    c.road(way, 15, MARBLE, PLASTER, lift=0.4)
    c.road(way, 13, white, lift=0.65)
    c.road(SHELF[:, :2], 9, white, lift=0.5)
    # A firm, pale roadway sits directly on the graded terrain. The climb
    # is continuous to the winding stair; there is no unnecessary bridge.
    path = APPROACH[:, :2]
    c.road(path, 15.5, MARBLE, PLASTER, lift=0.45)
    c.road(path, 12.8, white, lift=0.66)
    # Flights of stairs between landings, each on arches of its own.
    for (x0, y0, z0), (x1, y1, z1) in zip(LANDINGS, LANDINGS[1:]):
        if z0 == z1:
            continue
        a = math.atan2(y1 - y0, x1 - x0)
        run = math.dist((x0, y0), (x1, y1)) - 30
        s, e = polar(15, a, x0, y0), polar(15 + run, a, x0, y0)
        low = min(c.at(*s), c.at(*e)) - 14
        c.bridge((*s, z0), (*e, z1), 15, 3, WHITE_, max(2, round(run / 24)), 0, 1.7, foot=low, pier=5)
        c.stairs(*s, a, 13.4, z0, z1 + 0.2, run, (0.72, 0.70, 0.65), round((z1 - z0) / 0.62))
    for k, (x, y, z) in enumerate(((-706, -176, 25), (-689, 34, 46), (-656, -176, 66), (-630, -60, LOW))):
        l, w = (50 if k in (1, 2) else 34), 32
        c.box(x, y, 0, l, w, min(c.at(x - 20, y), c.at(x, y)) - 20, z + 0.2, WHITE_, ASHLAR, top_kind=PAVING)
        if k == 3:
            continue
        # Each landing has a watch-tower and a parapet on its outer end.
        end = -1 if k != 1 else 1
        elven.rail(c, [(x - l / 2, y + end * w / 2), (x + l / 2, y + end * w / 2)][:: end], z + 0.2, MARBLE, 1.4)
        for q in ((x - l / 2, y + end * w / 2), (x + l / 2, y + end * w / 2)):
            turret(c, *q, z, 3.6, 26 + 5 * k, ROOFS[k % 2], levels=2, foot=36, fins=0)
        fountain(c, x - 4, y + end * 6, z + 0.2, 4.2, 8)
    portal(c, *GATE, WEST, LOW, 34, (92, 112), 12.5)
    portal(c, *NORTH_GATE, math.atan2(28, -14), LOW, 24, (66, 58), 8.5)
    # The guard-house at the beginning of the raised approach.
    x, y, _ = CAUSEWAY[0]
    for side in (-1, 1):
        turret(c, x + side * 14, y - side * 12, c.at(x + side * 14, y - side * 12), 4.6, 34, levels=2, foot=7)


def last_gate(c):
    """The Gate of Steel: seven pillars like needles, seven bars, forty-nine rods and the King's crown."""
    x, y, z = LAST_GATE
    a = math.atan2(1172 - 930, 1392 - 1120)
    steel, pale = (0.50, 0.53, 0.56), (0.66, 0.70, 0.74)
    put = lambda u, v: polar(v, a, *polar(u, a + math.pi / 2, x, y))
    floor = min(c.at(*put(u, 0)) for u in (-30, 0, 30))
    c.box(*put(0, 0), a, 16, 118, floor - 12, z + 0.6, (0.42, 0.42, 0.41), ASHLAR, top_kind=PAVING)
    z += 0.6
    for k in range(7):
        u, h = (k - 3) * 11.0, 44 - 3.4 * abs(k - 3)
        c.lathe(*put(u, 0), [(1.7, z), (1.7, z + 1.4), (1.0, z + 2.2), (0.85, z + h * 0.8), (1.2, z + h * 0.82), (0, z + h * 1.12)], steel, METAL, 10)
        # Seven rods with heads like spears stand between every two pillars.
        for i in range(1, 8):
            v = u + (i - 4) * 11.0 / 8
            if abs(v) < 38.5:
                tall = h * 0.70
                c.box(*put(v, 0), a, 0.34, 0.34, z + 1, z + tall, pale, METAL)
                c.lathe(*put(v, 0), [(0.15, z + tall), (0.62, z + tall + 1.3), (0, z + tall + 4.6)], pale, METAL, 4)
    for k in range(7):
        c.box(*put(0, 0), a, 0.55, 68, z + 2.5 + 4.1 * k, z + 3.1 + 4.1 * k, steel, METAL)
    # Over the middle pillar stands the helm of the King with diamonds round it.
    top = z + 46
    c.lathe(*put(0, 0), [(2.6, top), (2.9, top + 2.4), (2.5, top + 4.6), (1.2, top + 6.6), (0, top + 11)], (0.66, 0.60, 0.42), METAL, 12)
    for k in range(8):
        q = polar(3.0, k * TAU / 8, *put(0, 0))
        c.lathe(*q, [(0.3, top + 1), (0.55, top + 2), (0, top + 6.5)], (0.85, 0.90, 0.95), METAL, 5)
    for side in (-1, 1):
        turret(c, *put(side * 51, 0), z - 4, 9.5, 62, ROOFS[1], levels=4, foot=24)
        c.box(*put(side * 74, -2), a, 9, 40, floor - 14, z + 34, (0.52, 0.51, 0.49), ASHLAR, top_kind=PAVING)
        for k in range(4):
            c.window(*put(side * (62 + k * 8), 2.5), z + 14, a, 2.6, 9, pointed=True)


def spring_surface(c, i):
    """The narrow, irregular spring bed follows the actual meshed surface.

    End at the first visible part of a pool, or its wet margin. Use a
    descending envelope for the water so terrain cannot make it flow uphill.
    """
    line = SPRING_LINES[i]
    width = SPRING_LAYOUT[i][1]
    centre = c.height(*line.T)
    touches = np.flatnonzero(centre <= POOL_LEVEL + 0.15)
    end = int(touches[0]) if len(touches) else int(np.argmin(centre))
    end = max(2, end)
    line = line[:end + 1]
    d = np.gradient(line, axis=0)
    run = np.linalg.norm(d, axis=1)
    side = np.column_stack([-d[:, 1], d[:, 0]]) / np.maximum(run[:, None], 1e-9)
    z = np.max([c.height(*(line + q * side * width * 0.23).T) for q in (-1, 0, 1)], axis=0)
    z[-1] = max(centre[end], POOL_LEVEL - 0.05)
    z = np.maximum.accumulate(z[::-1])[::-1]
    grade = -np.gradient(z) / np.maximum(run, 1e-3)
    # Modest, staggered spread at the steep lips; thinner clear water on turf.
    rhythm = 0.88 + 0.12 * np.sin(np.linspace(0, 6 * math.pi, len(z)) + i * 1.3)
    widths = width * (0.52 + 0.48 * smooth(0, 0.7, grade)) * rhythm
    return np.column_stack([line, z]), widths


def springs(c):
    """Dark wet rock, narrow clear rills and short cascades, not long foam cords."""
    for i in range(len(SPRING_LINES)):
        line, widths = spring_surface(c, i)
        xy, z = line[:, :2], line[:, 2]
        d = np.gradient(xy, axis=0)
        run = np.maximum(np.linalg.norm(d, axis=1), 1e-3)
        side = np.column_stack([-d[:, 1], d[:, 0]]) / run[:, None]
        grade = -np.gradient(z) / run
        # Darken a modest patch of stone along the banks. Each row follows the
        # actual terrain, including the grass at the foot of the hill.
        variation = 0.86 + 0.14 * np.sin(np.linspace(0, 3.7 * math.pi, len(xy)) + i)
        margin = widths * 1.75 * variation
        rows, tones = [], []
        rock = smooth(0.22, 0.7, grade)
        for u in (-0.6, -0.28, 0.0, 0.28, 0.6):
            q = xy + side * margin[:, None] * u
            h = c.height(*q.T)
            rows.append(np.column_stack([q, h + 0.24]))
            # Wet moss on flatter reaches, shaded rock on the cliff.
            edge = smooth(0.05, 0.6, abs(u))
            grass = np.array((0.067, 0.102, 0.047)) * (0.86 + 0.19 * edge)
            stone = np.array((0.16, 0.165, 0.155)) * (0.82 + 0.22 * edge)
            tones.append(grass + rock[:, None] * (stone - grass))
        g = np.stack(rows)
        c.surface(g, np.stack(tones), ROCK, uv=g[..., :2])

        # The current is a continuous shallow water surface. The ordinary
        # white-water material punches foam threads through a sheet; used on
        # the full length it reads as a dotted bright cord at overview scale.
        # Keep this narrow rill much subtler, and foam only at the steepest lip.
        rows, depths = [], []
        for u, deep in ((-0.5, 0.03), (-0.22, 0.19), (0.0, 0.31), (0.22, 0.19), (0.5, 0.03)):
            q = xy + side * widths[:, None] * 0.64 * u
            rows.append(np.column_stack([q, z + 0.42 + 0.10 * (1 - abs(2 * u))]))
            depths.append(np.full(len(xy), deep))
        g = np.stack(rows)
        c.surface(g, (0.044, 0.103, 0.108), WATER, uv=g[..., :2], mark=depth_mark(np.stack(depths)))
        peak = int(np.argmax(grade))
        if grade[peak] > 0.85:
            # Brief broken foam at the real drop, never on the level grass.
            start, end = max(0, peak - 2), min(len(line), peak + 4)
            c.fall(line[start:end], widths[start:end] * 0.58,
                   color=(0.23, 0.34, 0.35), lift=0.65, spray=False)


def disc(c, x, y, r, z, sides=36):
    """The floor of a square: stone slabs inside a ring of marble."""
    c.lathe(x, y, [(r, z - 3), (r, z + 0.5), (r - 1.6, z + 0.5)], MARBLE, PLASTER, sides)
    c.lathe(x, y, [(r - 1.6, z + 0.5), (r * 0.55, z + 0.5)], (0.64, 0.62, 0.56), PAVING, sides)
    c.lathe(x, y, [(r * 0.55, z + 0.52), (r * 0.5, z + 0.52)], MARBLE, PLASTER, sides)
    c.lathe(x, y, [(r * 0.5, z + 0.5), (0, z + 0.5)], (0.57, 0.55, 0.50), PAVING, sides)


def stalls(c, x, y, z, r, count):
    """Open counters and shaded booths in irregular clusters around the market's paths.

    We use smaller domestic dimensions here (the geometry grows by WIDE, the folk do not).
    No goods or exact layout are specified in the tale.
    """
    rng = own_numbers(x, y)
    timber = (0.24, 0.151, 0.083)
    linen = ((0.35, 0.075, 0.046), (0.56, 0.49, 0.31), (0.075, 0.17, 0.25), (0.105, 0.22, 0.10), (0.69, 0.64, 0.51))
    ware = ((0.43, 0.20, 0.10), (0.18, 0.215, 0.105), (0.58, 0.40, 0.15), (0.33, 0.30, 0.25))
    for k in range(count):
        for ring in (r, r * 0.69):
            if (k + int(ring == r)) % 5 == 0 or rng.random() < 0.08:
                continue
            a = (k + (0.0 if ring == r else 0.5) + rng.uniform(-0.12, 0.12)) * TAU / count
            q = polar(ring * rng.uniform(0.94, 1.06), a, x, y)
            turn = a + rng.uniform(-0.15, 0.15)
            put = lambda u, v: polar(v, turn, *polar(u, turn + math.pi / 2, *q))
            long = rng.uniform(1.72, 2.60)
            deep = rng.uniform(0.6, 0.88)
            lean = rng.uniform(0.49, 0.59)
            # A table on legs, with open space for feet and a front one can walk up to.
            c.box(*q, turn + math.pi / 2, long, deep, z + lean, z + lean + 0.09, timber, TIMBER)
            for u in (-long * 0.41, long * 0.41):
                for v in (-deep * 0.38, deep * 0.38):
                    c.box(*put(u, v), turn, 0.12, 0.12, z, z + lean, timber, TIMBER)
            # A few cloth shades, not identical closed tents.
            if rng.random() < 0.79:
                span, reach = long * 0.62, rng.uniform(0.77, 1.03)
                top = z + rng.uniform(1.48, 1.78)
                color = linen[rng.integers(len(linen))]
                for u in (-span, span):
                    for v in (-reach, reach):
                        c.box(*put(u, v), turn, 0.095, 0.095, z, top + 0.10, timber, TIMBER)
                roof = np.array([[(*put(u, v), top + high) for u in (-span - 0.12, 0, span + 0.12)]
                                 for v, high in ((-reach - 0.11, 0), (0, 0.22), (reach + 0.11, 0))])
                c.surface(roof, color, PLASTER, flat=True)
                c.surface(roof[:, ::-1] - (0, 0, 0.025), np.asarray(color) * 0.90, PLASTER, flat=True)
                for u in (-span, span):
                    c.box(*put(u, 0), turn, 2 * reach, 0.07, top - 0.06, top + 0.04, timber, TIMBER)
            else:
                # Low baskets and a stacked crate behind the open sellers.
                c.lathe(*put(long * 0.45, deep * 0.8), [(0.25, z), (0.30, z + 0.04), (0.33, z + 0.25), (0.28, z + 0.38)], timber, TIMBER, 8)
                c.box(*put(-long * 0.35, deep * 0.9), turn, 0.45, 0.56, z, z + 0.37, timber, TIMBER)
            # Goods are geometric suggestions, small enough to stay restrained in the near view.
            for i in range(3):
                with c.spare(i > 1):
                    p = put((i - 1) * long * 0.29, rng.uniform(-0.11, 0.11))
                    c.box(*p, turn + math.pi / 2, 0.3, 0.33, z + lean + 0.09, z + lean + 0.14, timber, TIMBER)
                    for j in (-1, 1):
                        c.blob(*polar(j * 0.085, turn + math.pi / 2, *p), z + lean + 0.16, 0.10, ware[rng.integers(len(ware))],
                               kind=PLASTER, rings=3, sides=5)


def squares(c):
    """The named squares of the city, each with its own look."""
    rng = c.rng
    for u, v, r, z in SQUARES.values():
        disc(c, u, v, r, z)
    ring = lambda u, v, r, a, b, n: [polar(r, q, u, v) for q in np.linspace(a, b, n)]
    # The well of the people, very deep, among oaks and poplars.
    u, v, r, z = SQUARES["well"]
    z += 0.5
    c.lathe(u, v, [(8, z), (8, z + 0.5), (5.4, z + 0.5), (5.4, z + 1.6), (4.4, z + 1.6), (4.4, z - 2)], MARBLE, ASHLAR, 24)
    c.lathe(u, v, [(4.4, z + 0.3), (0, z + 0.3)], (0.03, 0.09, 0.11), WATER, 24)
    elven.arcade(c, ring(u, v, 6.4, 0, TAU, 9), z + 0.5, 5, 8, 0.32, MARBLE, depth=0.8)
    c.lathe(u, v, [(7.4, z + 9.1), (5.4, z + 9.9), (5.0, z + 10.4)], ROOFS[0], TILES, 24)
    for k in range(22):
        q = polar(r * (0.80 if k % 2 else 0.58), k * TAU / 22 + 0.1, u, v)
        if k % 2:
            c.blob(*q, z + 6.5, 2.1, c.tint((0.085, 0.15, 0.04), 0.2), tall=3.0, rings=6, sides=8)
        else:
            c.tree(*q, 5.2, z, (0.085, 0.125, 0.03), detail=0)
    # The Arch of Inwe closes the square in the west.
    elven.gate(c, u - r + 3, v, z, WEST, 15, 27, 3.4, MARBLE)
    # The Road of Arches runs under slender gateways.
    for k in range(3, len(ARCHES) - 6, 3):
        d = ARCHES[k + 1] - ARCHES[k - 1]
        q = ARCHES[k]
        elven.gate(c, q[0], q[1], c.at(*q[:2]) + 0.2, math.atan2(d[1], d[0]), 11, 17, 1.8, MARBLE)
    # The Great Market of the east, ringed by an arcade.
    u, v, r, z = SQUARES["market"]
    z += 0.5
    for a, b in ((0.35, 2.6), (3.6, 5.95)):
        elven.arcade(c, ring(u, v, r - 3, a, b, 15), z, 5.4, 9, 0.34, WHITE_, depth=0.9)
        c.surface(np.stack([[(*q, z + 9.6) for q in ring(u, v, r + 2, a, b, 15)], [(*q, z + 11.4) for q in ring(u, v, r - 3, a, b, 15)]]), ROOFS[0], TILES)
        c.surface(np.stack([[(*q, z + 11.4) for q in ring(u, v, r - 3, a, b, 15)], [(*q, z + 9.6) for q in ring(u, v, r - 7, a, b, 15)]]), ROOFS[0], TILES)
    stalls(c, u, v, z, r * 0.68, 20)
    fountain(c, u, v, z, 8, 15)
    u, v, r, z = SQUARES["lesser"]
    stalls(c, u, v, z + 0.5, r * 0.66, 13)
    c.lathe(u, v, [(3, z + 0.5), (3, z + 1.4), (1.1, z + 1.8), (0.8, z + 15), (1.4, z + 15.6), (0, z + 21)], MARBLE, PLASTER, 10)
    # The Fountains of the South, where the Way of Running Waters ends.
    u, v, r, z = SQUARES["south"]
    for k in range(5):
        fountain(c, *polar(r * 0.60, k * TAU / 5 + 0.5, u, v), z + 0.5, 5, 13)
    fountain(c, u, v, z + 0.5, 8, 24)
    # Roses climb the walls and the arches of the northern alley.
    u, v, r, z = SQUARES["roses"]
    c.tree(u, v, 5.5, z + 0.5, detail=1)
    for k in range(2, len(ROSES) - 1):
        d = ROSES[k] - ROSES[k - 1]
        a = math.atan2(d[1], d[0])
        for side in (-1, 1):
            for t in (0.25, 0.75):
                q = polar(side * 6.6, a + math.pi / 2, *(ROSES[k - 1] + d * t)[:2])
                h = c.at(*q)
                c.box(*q, a, 3.6, 1.2, h - 2, h + 1.0, WHITE_, PLASTER)
                c.blob(*q, h + 1.4, 1.5, ROSE if (k + int(t * 4)) % 3 else (0.66, 0.46, 0.44), rings=3, sides=6, rough=0.35)
                c.blob(*polar(1.7, a, *q), h + 1.2, 1.2, (0.09, 0.16, 0.05), rings=3, sides=6)
    for a in np.linspace(0, TAU, 12, endpoint=False):
        q = polar(r * 0.74, a, u, v)
        c.blob(*q, z + 1.4, 1.9, ROSE if int(a * 10) % 2 else (0.70, 0.52, 0.48), rings=3, sides=7, rough=0.35)
    # The forecourt of the western gate and the place under the great stair.
    u, v, r, z = SQUARES["gate"]
    for side in (-1, 1):
        fountain(c, u + 4, v + side * r * 0.62, z + 0.5, 6, 13)
    u, v, r, z = SQUARES["stair"]
    for k in (2.1, 2.9, 3.4, 4.2):
        q = polar(r * 0.8, k, u, v)
        c.box(*q, k, 3, 3, z, z + 3.4, MARBLE, ASHLAR)
        c.lathe(*q, [(0.8, z + 3.4), (0.6, z + 9), (1.0, z + 9.4), (0, z + 13)], WHITE_, PLASTER, 8)
    return [(u, v, r + 3) for u, v, r, _ in SQUARES.values()]


def lords(c):
    """Eleven walled houses of the lords, each with a hall, a tower and a banner; the twelfth is the King's."""
    placed = []
    brow = nearest([BROW])
    for k, (a, back, color) in enumerate(LORDS):
        r = np.arange(170, 760, 4.0)
        depth = np.array([brow(*polar(q, a, *CRAG)) if inside(*polar(q, a, *CRAG), BROW) else 0 for q in r])
        good = np.flatnonzero(depth >= back)
        x, y = polar(r[good[-1]], a, *CRAG)
        x0, y0 = min((polar(m, q, x, y) for m in (0, 10, 20) for q in np.linspace(0, TAU, 8, endpoint=False)), key=lambda q: np.ptp([c.at(q[0] + u, q[1] + v) for u, v in ((22, 0), (-22, 0), (0, 22), (0, -22), (0, 0))]))
        turn = a + math.pi / 2
        z = max(c.at(*q) for q in c.corners(x0, y0, turn, 52, 40)) - 1.0
        put = lambda u, v: polar(v, a, *polar(u, turn, x0, y0))
        c.box(x0, y0, turn, 54, 42, z - 26, z + 0.4, PAVE, ASHLAR, top_kind=PAVING)
        z += 0.4
        # The hall looks out over the wall; its court is open to the slope.
        elven.hall(c, *put(0, -9), turn, 34, 13, z, 12 + k % 3 * 2, ROOFS[k % 4], WHITE_, rise=15, porch=0)
        elven.arcade(c, [put(18, 1.4), put(-18, 1.4)], z, 6, 8, 0.3, MARBLE, depth=0.8, sides=4)
        c.box(*put(0, -0.4), turn, 37, 4.4, z + 8.6, z + 9.3, MARBLE, PLASTER, top_kind=PAVING)
        elven.rail(c, [put(-26, -20), put(-26, 20), put(26, 20), put(26, -20)], z, MARBLE, 1.2)
        side = 1 if k % 2 else -1
        turret(c, *put(side * 21, -13), z, 4.6 + k % 3 * 0.5, 44 + (k * 17) % 26, ROOFS[(k + 1) % 4], levels=4, foot=22)
        c.lathe(*put(-side * 20, 2), [(5.4, z), (5.4, z + 0.8), (4.6, z + 0.8), (4.6, z + 9), (5.2, z + 9.4), (5.2, z + 10.2)], WHITE_, PLASTER, 14)
        c.dome(*put(-side * 20, 2), z + 10.2, 5.0, ROOFS[2], rise=1.0, sides=14, rings=5)
        for q in range(7):
            c.window(*polar(4.55, q * TAU / 7, *put(-side * 20, 2)), z + 2.2, q * TAU / 7, 1.5, 5, pointed=True)
        fountain(c, *put(0, 11), z, 3.6, 7)
        for u in (-9, 9):
            c.tree(*put(u, 12), 3.2, z, detail=0)
            c.banner(*put(u * 1.7, 18), z, 17, color, a=0.4 + a, l=8)
        placed += [(*put(u, v), 17) for u in (-17, 0, 17) for v in (-9, 9)]
    return placed


def springs_of_light(c, x, y, z, r, h, jets=16):
    """The King's fountain: water leaps twenty-seven fathoms and falls as rain."""
    c.lathe(x, y, [(r + 1.4, z), (r + 1.4, z + 0.5), (r, z + 0.5), (r, z + 1.5), (r * 0.93, z + 1.5), (r * 0.93, z + 0.5), (0, z + 0.5)], MARBLE, ASHLAR, 40)
    c.lathe(x, y, [(r * 0.93, z + 1.1), (0, z + 1.1)], (0.06, 0.14, 0.15), WATER, 40)
    c.lathe(x, y, [(r * 0.20, z + 0.5), (r * 0.09, z + 3.4), (r * 0.42, z + 5.2), (r * 0.40, z + 5.7), (r * 0.07, z + 5.3), (r * 0.05, z + 8)], MARBLE, PLASTER, 20)
    t = np.linspace(0, 1, 15)
    for ring, (reach, tall) in enumerate(((0.16, 1.0), (0.42, 0.74), (0.74, 0.46))):
        for k in range(jets):
            a = (k + 0.33 * ring) * TAU / jets
            d = r * reach * t
            c.fall(np.column_stack([x + d * math.cos(a), y + d * math.sin(a), z + 7 * (1 - t) + 1 * t + 4 * (h * tall - 7) * t * (1 - t)]), 0.62 + 0.25 * t, lift=0)


def crown(c):
    """The crag: the King's house, the court of the Trees, the Tower of the King and Gar Ainion."""
    z = COURT + 0.6
    x, y = CRAG
    ring = [polar(112 if k % 2 else 104, k * TAU / 20 + 0.1, x, y) for k in range(20)]
    c.prism(ring, z - 26, z, (0.62, 0.60, 0.55), ASHLAR, top_kind=PAVING)
    # The front of the court looks west over the city to the gate.
    face = WEST
    a = face - math.pi / 2
    put = lambda u, v: polar(v, face, *polar(u, a, x, y))
    # The parapet leaves room for the stairs, the southern road and the ramp.
    gates = ((WEST, 0.13), (-math.pi / 2, 0.13), (math.pi / 2, 0.10), (-0.13, 0.14))
    fence = dense([*ring, ring[0]], 7)
    clear = np.array([all(away(math.atan2(q[1] - y, q[0] - x), g) > m for g, m in gates) for q in fence])
    for run in np.split(np.arange(len(fence)), np.flatnonzero(~clear)):
        run = run[clear[run]]
        if len(run) > 1:
            elven.rail(c, fence[run], z, MARBLE, 1.2)
    # The palace: a great hall on white steps, wings with their own towers and domes.
    floor = z + 5.0
    c.box(*put(0, -30), a, 146, 44, z - 4, floor, WHITE_, ASHLAR, top_kind=PAVING)
    c.stairs(*put(0, 4), face + math.pi, 46, z, floor, 13, MARBLE, 13)
    elven.hall(c, *put(0, -30), a, 84, 22, floor, 29, ROOFS[0], WHITE_, rise=25, porch=4.4, bay=5.2)
    for side in (-1, 1):
        elven.hall(c, *put(side * 58, -26), face, 38, 15, floor, 18, ROOFS[1], WHITE_, rise=17, porch=3, bay=4.4)
        elven.hall(c, *put(side * 76, 14), face, 36, 12, z, 14, ROOFS[0], WHITE_, rise=13, bay=4)
        elven.dome(c, *put(side * 64, 46), z, 9, 14, WHITE_, ROOFS[2], bays=10)
        elven.tower(c, *put(side * 47, -8), floor, 5.4, 58, WHITE_, ROOFS[0], levels=4, foot=14)
        elven.tower(c, *put(side * 72, -48), z, 6.4, 84 if side < 0 else 70, WHITE_, ROOFS[0], levels=5, foot=44)
        # Arcades close the court on both sides.
        elven.arcade(c, [put(side * 56, 58), put(side * 44, 78), put(side * 24, 92)], z, 4.6, 7.5, 0.3, WHITE_, depth=0.8)
        for k in range(4):
            c.tree(*put(side * (30 + 6 * (k % 2)), 30 + 13 * k), 3.6, z, (0.11, 0.17, 0.05), detail=0)
            c.box(*put(side * 21, 34 + 13 * k), a, 9, 5, z, z + 0.6, MARBLE, PLASTER, top_color=(0.13, 0.22, 0.06), top_kind=GRASS)
            for u, v in ((-3, -1.4), (-1, 1.3), (1.1, -1.2), (3, 1.4), (0, 0)):
                with c.marked(WHOLE):
                    c.blob(*put(side * 21 + u, 34 + 13 * k + v), z + 0.8, 0.95, ROSE if (u > 0) == (k % 2 > 0) else (0.72, 0.55, 0.50), rings=3, sides=6, rough=0.4)
    # The Tower of the King, a slender shaft in stages, the loftiest in the city.
    tx, ty = put(0, -70)
    c.box(tx, ty, a, 44, 44, z - 30, z + 40, WHITE_, ASHLAR)
    c.box(tx, ty, a, 46.5, 46.5, z + 40, z + 43, MARBLE, PLASTER, top_kind=PAVING)
    for q in range(4):
        corner = polar(29, a + math.pi / 4 + q * math.pi / 2, tx, ty)
        turret(c, *corner, z + 2, 4.0, 62, levels=3, foot=34, fins=4)
        side = a + q * math.pi / 2
        for u in (-12, -4, 4, 12):
            for low in (5, 23):
                c.window(*polar(22, side, *polar(u, side + math.pi / 2, tx, ty)), z + low, side, 3.6, 14, pointed=True)
        elven.gable(c, *polar(22.4, side, tx, ty), z + 42, side, 17, 24, WHITE_)
    elven.tower(c, tx, ty, z + 42, 15.5, 176, WHITE_, ROOFS[0], sides=24, fins=12, levels=10, steep=6.2, foot=4)
    for h, r in ((62, 16.6), (112, 15.6)):
        # Balconies ring the shaft between the stages.
        c.lathe(tx, ty, [(r * 0.86, z + 42 + h - 5), (r * 1.16, z + 42 + h), (r * 1.16, z + 42 + h + 0.8), (r * 0.8, z + 42 + h + 0.8)], MARBLE, PLASTER, 24)
        elven.arcade(c, [polar(r * 1.06, q, tx, ty) for q in np.linspace(0, TAU, 17)], z + 42.8 + h, 6.4, 8, 0.32, WHITE_, depth=0.8)
        c.lathe(tx, ty, [(r * 1.14, z + 42 + h + 9.4), (r * 0.84, z + 42 + h + 13)], ROOFS[0], TILES, 24)
    for u, color in ((-20, (0.78, 0.50, 0.12)), (20, (0.66, 0.70, 0.74))):
        tree(c, *put(u, 14), z, color)
    springs_of_light(c, *put(0, 46), z, 15, 49.4 / WIDE + 6)
    # The great stair climbs the crag from the west, another from the Alley of Roses in the north.
    for q, width in ((face, 24), (math.pi / 2, 12)):
        out = lambda u, v: polar(v, q, *polar(u, q - math.pi / 2, x, y))
        far, near = 164, 104
        low = c.at(*out(0, far))
        c.stairs(*out(0, far), q + math.pi, width, low, z, far - near, (0.72, 0.70, 0.65), 58)
        for side in (-width / 2 - 1, width / 2 + 1):
            p, e = out(side, far), out(side, near)
            c.bridge((*p, low + 1.8), (*e, z + 1.8), 2.8, 1.8, WHITE_, 4, 0, 0, foot=low - 9, pier=3)
            turret(c, *out(side * 1.3, far), low, 3.0, 26, levels=1, foot=12, fins=0)
    # Gar Ainion, the highest ground: a ring of pillars open to the sky, with an altar of white stone.
    u, v = AINION
    high = HOLY + 0.8
    disc(c, u, v, 46, high - 0.5)
    c.lathe(u, v, [(26, high), (26, high + 1), (24, high + 1), (24, high + 2), (22, high + 2), (22, high + 3), (0, high + 3)], MARBLE, PAVING, 36)
    elven.arcade(c, [polar(33, q, u, v) for q in np.linspace(math.pi / 2 + 0.22, math.pi / 2 + TAU - 0.22, 25)], high, 8.2, 17, 0.8, MARBLE, beam=1.4, depth=1.8, sides=10)
    for k in range(12):
        q = (k + 0.5) * TAU / 12
        c.lathe(*polar(41, q, u, v), [(1.5, high), (1.5, high + 2.4), (0.8, high + 3), (0.6, high + 11), (1.0, high + 11.6), (0, high + 16)], WHITE_, PLASTER, 8)
    c.box(u, v, 0, 5, 3, high + 3, high + 4.6, MARBLE, ASHLAR)
    c.lathe(u, v, [(0.8, high + 4.6), (1.5, high + 5.5), (0.2, high + 5.4)], GOLD, METAL, 12)
    for side in (-1, 1):
        for k in range(5):
            c.lathe(48 + side * 7.4, -96 - 17 * k, [(1.1, c.at(48, -96 - 17 * k) - 2), (1.1, c.at(48, -96 - 17 * k) + 2.4), (0.5, c.at(48, -96 - 17 * k) + 3), (0.4, c.at(48, -96 - 17 * k) + 9), (0, c.at(48, -96 - 17 * k) + 13)], MARBLE, PLASTER, 6)
    # Houses cling to the ledges of the crag.
    for q in np.linspace(0, TAU, 30, endpoint=False):
        px, py = polar(143 + 6 * math.sin(q * 7), q, x, y)
        if min(away(q, face), away(q, math.pi / 2)) < 0.2 or gap(px, py, RAMP)[0] < 15 or away(q, -math.pi / 2) < 0.55:
            continue
        terrace(c, px, py, q + math.pi / 2, 14, 9, c.at(*polar(147, q, x, y)) + 3)
    return [(*CRAG, 120), (*AINION, 60)]


def tree(c, x, y, z, color):
    """A tree wrought of metal, with thin leaves on every bough."""
    rng = np.random.default_rng(9 if color[0] > color[2] else 23)
    k_ = 1.55
    c.lathe(x, y, [(8, z), (8, z + 0.9), (7.2, z + 0.9), (7.2, z + 0.5), (0, z + 0.5)], MARBLE, ASHLAR, 28)
    c.lathe(x, y, [(1.5 * k_, z + 0.4), (0.85 * k_, z + 1.8 * k_), (0.6 * k_, z + 6 * k_), (0.42 * k_, z + 11 * k_)], color, METAL, 10)
    for k in range(18):
        a, start = k * 2.4, 5.0 + 0.40 * k
        reach = (6.6 - 0.24 * k) * rng.uniform(0.85, 1.1)
        t = np.linspace(0, 1, 6)
        bough = np.column_stack([x + k_ * reach * t * math.cos(a), y + k_ * reach * t * math.sin(a), z + k_ * (start + (4.6 - 0.05 * k) * t**0.75 - 1.6 * t**3)])
        c.tube(bough, 0.24 * k_, color, METAL, 5, r1=0.07)
        for u in np.linspace(0.3, 1, 13):
            p = [np.interp(u, t, bough[:, i]) for i in range(3)]
            for _ in range(3):
                q = p + rng.normal(0, 0.8, 3)
                b, lean, size = rng.uniform(0, TAU), rng.uniform(-0.9, 0.9), rng.uniform(0.9, 1.45)
                out = np.array([math.cos(b) * math.cos(lean), math.sin(b) * math.cos(lean), math.sin(lean)])
                side = np.array([-math.sin(b), math.cos(b), 0]) * size * 0.3
                blade = [q, q + out * size * 0.5 + side, q + out * size, q + out * size * 0.5 - side]
                tone = np.asarray(color) * rng.uniform(0.75, 1.2)
                c.quads(blade, tone, METAL, mark=(0, 0, WHOLE))
                with c.spare(u < 0.5):
                    c.quads(blade[::-1], tone, METAL, mark=(0, 0, WHOLE))


def fountain(c, x, y, z, r, h):
    c.lathe(x, y, [(r, z), (r, z + 1), (r * 0.92, z + 1), (r * 0.92, z + 0.5), (0, z + 0.5)], MARBLE, ASHLAR, 18)
    c.lathe(x, y, [(r * 0.92, z + 0.8), (0, z + 0.8)], (0.06, 0.14, 0.15), WATER, 18)
    c.lathe(x, y, [(r * 0.13, z + 0.5), (r * 0.07, z + h * 0.2), (r * 0.36, z + h * 0.3), (r * 0.34, z + h * 0.33), (r * 0.05, z + h * 0.3), (r * 0.04, z + h * 0.42)], WHITE_, PLASTER, 8)
    t = np.linspace(0, 1, 7)
    for k in range(8):
        a = k * TAU / 8
        d = r * 0.72 * t
        with c.spare(k % 2):
            c.fall(np.column_stack([x + d * math.cos(a), y + d * math.sin(a), z + h * (0.42 + 2.3 * t - 2.66 * t**2)]), 0.34, lift=0)
