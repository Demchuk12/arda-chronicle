"""Himring, the First Age fortress of Maedhros during the Siege of Angband.

The Silmarillion, chapters 14, 18 and 20: a broad, flat, treeless summit amid
lesser hills, chief fortress of the March of Maedhros between Aglon to the
west and Maglor's Gap to the east. It withstood the Dagor Bragollach.
The topography at local scale, stonework and dimensions are our own design.
"""

import math

import numpy as np

import elven
from kit import *

TOP = 194.0
STONE = (0.43, 0.425, 0.39)
TRIM = (0.55, 0.53, 0.46)
SLATE = (0.115, 0.135, 0.145)
RED = (0.29, 0.075, 0.045)
PAVEMENT = (0.37, 0.36, 0.315)
# Gate faces south towards Himlad. The road climbs the sheltered southern
# shoulders in wide bends instead of cutting directly across the summit.
ROAD = [(-300, -900), (-290, -600), (-330, -420), (-375, -295),
        (-305, -220), (-190, -240), (-70, -260), (32, -238),
        (78, -177), (34, -130), (0, -107), (0, -82), (0, -46)]


def build():
    c = City(472)
    noise, rng = c.noise, c.rng
    route = spline(ROAD, 9)

    def shape(x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        r = np.hypot(x / 172, y / 143)
        a = np.arctan2(y, x)
        q = r * (1 + smooth(1.05, 1.45, r) * (0.10 * np.sin(3 * a + 0.4) + 0.035 * np.sin(7 * a) + 0.085 * noise(x, y, 175)))
        broad = np.interp(q, (0, 1.05, 1.18, 1.45, 1.75, 2.15, 2.75, 3.5, 4.6),
                          (TOP, TOP, 189, 168, 145, 110, 63, 31, 10))
        # Lesser hills run away from the main massif; gently roll towards
        # the broad plain to the north and the opening of the land to the east.
        lesser = np.zeros_like(broad)
        for cx, cy, sx, sy, h in (
                (-560, 270, 220, 255, 111), (-710, -90, 170, 250, 101),
                (-540, -480, 230, 192, 82), (-140, -610, 250, 165, 73),
                (290, -540, 170, 155, 58), (520, -220, 180, 145, 72),
                (470, 280, 190, 210, 85), (-275, 550, 210, 158, 64)):
            bump = h * np.exp(-((((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2)) * 1.1)
            lesser = np.maximum(lesser, bump) + 0.20 * np.minimum(lesser, bump)
        z = np.maximum(broad, 8 + lesser) + 0.18 * np.minimum(broad - 8, lesser)
        # Flat summit without vegetation; small weathered slabs and ribs on
        # the slopes fade naturally into open, lower country.
        outside = smooth(1.05, 1.30, r)
        z = TOP + (z - TOP) * outside
        z += outside * (6 * noise.soft(x, y, 170) + 2.5 * noise.soft(x, y, 43))
        z += 5.5 * np.maximum(0, noise.broken(x, y, 80, 4) - 0.42) * 3 * smooth(1.25, 1.7, r) * smooth(3.0, 1.8, r)
        return z

    lane = np.array([shape(*p) for p in route])
    lane = np.convolve(np.pad(lane, 6, mode="edge"), np.ones(13) / 13, "valid")

    def height(x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        z = shape(x, y)
        d, k = gap(x, y, route)
        return z + (np.interp(k, np.linspace(0, 1, len(lane)), lane) - z) * smooth(13, 3.3, d)

    def extra(x, y, z, slope):
        r = np.hypot(x / 172, y / 143)
        yield smooth(-0.1, 0.55, noise(x, y, 65)) * 0.65, (0.18, 0.15, 0.085), GRASS
        yield smooth(0.08, 0.58, noise(x, y, 24)) * 0.32, (0.13, 0.11, 0.065), GRASS
        # Exposed ledges on the treeless shoulders, and closely cropped
        # weathered summit turf. No implied year-round snow.
        yield smooth(0.17, 0.48, noise.broken(x, y, 74, 4)) * 0.7 * smooth(1.03, 1.43, r) * smooth(2.74, 1.94, r), (0.37, 0.35, 0.31), ROCK
        yield smooth(1.08, 0.96, r) * 0.4, (0.29, 0.27, 0.21), GRASS
        yield smooth(0.89, 0.64, r) * 0.37, PAVEMENT, PAVING
        # Give the approach a continuous colour even where the terrain
        # sampling is coarser than the raised stone road.
        road_dist = gap(x, y, route)[0]
        yield smooth(10.5, 3.8, road_dist) * 0.74, (0.27, 0.25, 0.19), GRASS

    near_x = np.arange(-250., 250.1, 4.8)
    near_y = np.arange(-300., 247., 4.8)
    mid_x = np.arange(265., 650., 12.)
    mid_n = np.arange(259., 650., 12.)
    mid_s = -np.arange(315., 650., 12.)
    far = np.arange(675., 2000., 32.)
    xs = np.unique(np.concatenate([-far, -mid_x, near_x, mid_x, far]))
    ys = np.unique(np.concatenate([-far, mid_s, near_y, mid_n, far]))
    c.ground(xs, ys, height, c.land((0.18, 0.18, 0.095), (0.33, 0.315, 0.27),
                                    extra=extra, steep=(0.63, 0.93)))
    c.road(route, 6.0, (0.31, 0.285, 0.22), lift=0.42)
    fortress(c)
    # Low heath, rocks and grass, but neither summit nor exposed shoulders
    # carry trees. Boulders are more concentrated on the mountain's ledges.
    for _ in range(480):
        x, y = rng.uniform(-570, 570), rng.uniform(-590, 590)
        r = math.hypot(x / 172, y / 143)
        if 1.10 < r < 3.0 and gap(x, y, route)[0] > 8 and noise(x, y, 52) > -0.23:
            c.boulder(x, y, 0.65 + 3.6 * rng.random() ** 2, color=(0.33, 0.315, 0.275))
    for _ in range(360):
        x, y = rng.uniform(-850, 850), rng.uniform(-850, 850)
        if math.hypot(x / 172, y / 143) > 1.13 and gap(x, y, route)[0] > 6 and noise(x, y, 115) > -0.1:
            c.blob(x, y, c.at(x, y) + 0.1, rng.uniform(0.65, 1.9),
                   c.tint((0.14, 0.125, 0.06), 0.3), GRASS, 0.45, 0.2, 2, 6)
    c.reach = 14
    return c


def bastion(c, x, y, z, radius, high, roof=False):
    """Broad octagonal turrets with weathered facing and slate roofs."""
    profile = [(radius + 0.8, z - 4), (radius + 0.8, z + 1.0),
               (radius, z + 2.5), (radius, z + high - 1.8),
               (radius + 0.45, z + high - 1.05), (radius + 0.45, z + high)]
    c.lathe(x, y, profile, STONE, ASHLAR, 8, flat=True)
    c.lathe(x, y, [(radius + 0.2, z + high), (0, z + high)], TRIM, PAVING, 8, flat=True)
    for k in range(8):
        a = TAU * (k + 0.5) / 8
        p = polar(radius * math.cos(math.pi / 8), a, x, y)
        c.window(*p, z + high * 0.42, a, 1.45, 4.6, color=(0.075, 0.065, 0.055), frame=0.22, pointed=True)
        if not roof:
            c.box(*polar(radius * 0.93, a, x, y), a + math.pi / 2, 3.1, 1.28, z + high, z + high + 1.55, TRIM, ASHLAR)
    if roof:
        c.lathe(x, y, [(radius + 0.7, z + high), (radius * 0.81, z + high + 2),
                       (radius * 0.45, z + high + 5.4), (0, z + high + 8.4)], SLATE, TILES, 8, flat=True)
        elven.finial(c, x, y, z + high + 8.4, 0.8)


def pennon(c, x, y, z, angle, width, height):
    """Plain coloured fabric, not a reconstruction of any heraldic device."""
    normal = np.array([math.cos(angle), math.sin(angle)])
    tangent = np.array([-normal[1], normal[0]])
    face = np.array([x, y])
    rows = ((1., 0.), (1., .25), (1., .55), (.86, .78), (.05, 1.))
    grid = []
    for span, fraction in rows:
        row = []
        for u in (-1., -.5, 0., .5, 1.):
            p = face + tangent * (width * .5 * span * u) + normal * (.12 * math.cos(8 * fraction + 2 * u))
            row.append((*p, z - fraction * height))
        grid.append(row)
    c.surface(np.array(grid)[::-1], RED, PLASTER)
    c.box(x, y, angle, .32, width * 1.14, z - .10, z + .16, (0.31, .22, .11), METAL)


def fortress(c):
    z = TOP
    # The angular plan embraces a wide summit with room for refugees and
    # supply buildings. Its low profile differs from Finrod's slender tower.
    boundary = np.array([(13, -93), (81, -93), (119, -53), (119, 46), (79, 90),
                         (-76, 90), (-118, 49), (-118, -56), (-79, -93), (-13, -93)])
    c.wall(boundary, z - 4.0, z + 12.0, 4.5, STONE, batter=0.055, merlons=3.5,
           tall=1.65, course=True)
    # Weathered facing, shallow stone piers and narrow pointed wall details
    # lend the broad curtain scale without making it look like a later city.
    for a, b in zip(boundary, boundary[1:]):
        run = np.linalg.norm(b - a)
        count = max(1, round(run / 13.0))
        unit = (b - a) / run
        turn = math.atan2(unit[1], unit[0]) - math.pi / 2
        out = np.array([unit[1], -unit[0]])
        for k in range(1, count):
            p = a + unit * k * run / count + 2.45 * out
            c.box(*p, turn, 1.7, 1.65, z - 1.5, z + 10.2, STONE, ASHLAR, taper=0.80)
            c.window(*p, z + 5.8, turn, 0.63, 2.2, color=(0.11, 0.10, 0.085), frame=0.11, out=0.38, pointed=True)
    for index, (x, y) in enumerate(boundary[1:-1]):
        bastion(c, x, y, z, 8.25, 19.0 + index % 3 * 1.2, roof=index % 2 == 0)
    # Gatehouse frames a real open arch; the two turrets and pale trim
    # emphasise this as part of the architecture, not a blocked wall.
    elven.gate(c, 0, -93.0, z, -math.pi / 2, 11.4, 14.5, 5.0, TRIM)
    for x in (-12.5, 12.5):
        bastion(c, x, -93, z, 6.8, 21.0, roof=True)
        pennon(c, x, -100.1, z + 19.3, -math.pi / 2, 2.6, 8.0)
    # Large inset ward with low steps and pillared hall; watchtower geometry
    # is restrained so the broad hill remains the dominant shape.
    c.box(0, 38, 0, 92, 59, z - 1, z + 1.7, STONE, ASHLAR, top_kind=PAVING)
    elven.hall(c, 0, 39, 0, 55, 24, z + 1.7, 14.0, SLATE, TRIM,
               rise=13.5, porch=2.7, plinth=1.3, bay=5.0)
    for x in (-43, 43):
        bastion(c, x, 48, z + 1.7, 10.2, 29.2, roof=True)
        pennon(c, x, 37.6, z + 26.0, -math.pi / 2, 3.0, 9.0)
        # A gallery connects each end of the great hall to its tower.
        c.box(x * 0.78, 49, 0, 16, 9, z, z + 16.0, STONE, ASHLAR)
        elven.roof(c, x * 0.78, 49, 0, 16, 9, z + 16, 5.2, SLATE, 0.7,
                   trim=TRIM, steps=3, across=4)
    for k in range(4):
        c.box(0, 9 - k * 1.0, 0, 26, 1.2, z - 0.1, z + 1.55 - k * 0.37,
              TRIM, ASHLAR, top_kind=PAVING)

    # Stores, kitchens, stables and reconstructed guards' quarters leave
    # the central court open. Red roof on one building is an artistic accent.
    for x, y, angle, l, w in (
            (-86, 17, math.pi / 2, 46, 13), (86, 15, math.pi / 2, 46, 13),
            (-66, -55, 0, 39, 14), (66, -55, 0, 39, 14),
            (-30, 73, 0, 31, 9), (30, 73, 0, 31, 9),
            (-87, -15, math.pi / 2, 16, 11), (87, -16, math.pi / 2, 17, 11)):
        elven.house(c, x, y, angle, l, w, z, 8.2, RED if y == -55 else SLATE, STONE)
    c.road(np.array([(0, -88), (0, -65), (0, -30), (0, 5)]), 12.0, PAVEMENT, lift=0.16)
    c.road(np.array([(-76, -32), (0, -32), (76, -32)]), 7.5, PAVEMENT, lift=0.14)
    # The court retains open space but is divided by paved walks and several
    # small architectural details. Supply sheds flank a clear central avenue.
    for x in (-40, 40):
        elven.house(c, x, -8.0, math.pi / 2, 22.0, 10.0, z, 6.7, SLATE, STONE)
        c.road(np.array([(x, -31), (x, -20), (x, 7)]), 4.0, PAVEMENT, lift=0.18)
        for y in (-18.0, -14.0, -10.0):
            # Low barrels and stacked crates next to fictional store doors.
            bx = x + 7.0
            c.lathe(bx, y, [(0.61, z), (.72, z + .56), (.63, z + 1.16), (0, z + 1.16)],
                    (0.22, .145, .075), TIMBER, 8, flat=True)
            for dz in (.24, .92):
                c.lathe(bx, y, [(.68, z + dz), (.70, z + dz + .14)],
                        (.17, .16, .14), METAL, 8, flat=True)
        for y in (-12.5, -10.5, -8.5):
            c.box(x - 7.1, y, 0, 1.8, 1.6, z, z + 1.3, (.21, .145, .085), TIMBER)
    # Water well in the active court; artistic, not a canonical feature.
    c.lathe(-22, -16, [(3.4, z - 0.5), (3.4, z + 1.4), (2.6, z + 1.4),
                        (2.6, z - 0.2)], TRIM, ASHLAR, 16, flat=True)
    c.lathe(-22, -16, [(2.5, z + 0.17), (0, z + 0.17)], (0.09, 0.115, 0.12), WATER, 16)
