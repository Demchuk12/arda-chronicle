"""Tol Sirion and Finrod's Minas Tirith before the capture by Sauron.

The Silmarillion, chapters 14, 18 and 19: a tower on an island in the narrow
mountain pass of Sirion lined with pines, and the bridge to the island. The
Children of Húrin, "The Battle of Unnumbered Tears": the western-bank road. The tower is later taken by Sauron and thrown down by Lúthien.
The river's bends, island and mountain heights, stonework, fortification and
placement of the bridge are original interpretations, not specified dimensions.
"""

import math

import numpy as np

import elven
from kit import *

STONE = (0.56, 0.535, 0.47)
ROOF = (0.105, 0.21, 0.20)
COPPER = (0.28, 0.16, 0.095)
WOOD = (0.075, 0.145, 0.055)
ISLE_LENGTH = 136.0
ISLE_WIDTH = 54.0
COURT = 19.0


def current(y):
    return 15.0 * np.sin(np.asarray(y) / 245.0) + 9.0 * np.sin(np.asarray(y) / 116.0)


def half_width(y):
    y = np.asarray(y)
    return 33.0 + 64.0 * np.exp(-((y / 159.0) ** 2)) + 3.0 * np.sin(y / 84.0)


def west_road(y):
    return current(y) - half_width(y) - 14.0


def island_radius(x, y):
    y = np.asarray(y)
    x = np.asarray(x)
    return np.hypot((x - 0.35 * current(y)) / ISLE_WIDTH, y / ISLE_LENGTH)


def build():
    c = City(457)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        from_river = x - current(y)
        bank = np.abs(from_river) - half_width(y)
        # A river in a cleft, with enough room on the western bank for one road.
        ground = np.interp(bank, [-45, -12, 0, 7, 18, 55], [-7.2, -5.6, 0., 2.4, 5.8, 11.0])
        west = from_river < 0
        spur = (30.0 * noise(x, y, 210) + 9.0 * noise(x, y, 53))
        foot = np.where(west, 37.0, 18.0)
        high = np.where(west, 295.0, 340.0) + spur + 86.0 * noise.broken(x, y, 200, 4)
        rise = smooth(foot, np.where(west, 330.0, 255.0), bank + 18 * noise(x, y, 110))
        ground = ground + rise**1.35 * high
        # Variable relief from hills high above the narrow river. The road's
        # local crown and valley floor remain gently graded for its whole run.
        ground += (13 * noise.soft(x, y, 95) + 4 * noise.soft(x, y, 34)) * smooth(20, 90, bank)
        road = 5.3 + 1.2 * np.sin(y / 210.0)
        ground = ground + (road - ground) * smooth(9.0, 3.6, np.abs(x - west_road(y)))
        r = island_radius(x, y)
        r = r * (1.0 + smooth(0.68, 0.98, r) * (0.06 * noise(x, y, 34) + 0.035 * np.sin(y / 22)))
        isle = np.interp(r, (0., 0.65, 0.75, 0.84, 0.96, 1.02, 1.15),
                         (COURT, COURT, COURT - 1.0, 12.0, 4.2, -0.6, -8.0))
        # Below the curtain, dark ledges mark the rocky shore; the courtyard is flat.
        isle += 1.8 * noise.soft(x, y, 16) * smooth(0.68, 0.94, r) * smooth(1.1, 0.99, r)
        return np.maximum(ground, isle)

    def extra(x, y, z, slope):
        r = island_radius(x, y)
        # Shingle at the water's edge, moss on the broken rock, pale paving
        # under the keep. All are artistic details, not a reconstructed plan.
        near_water = smooth(-2.5, 0.3, z) * smooth(4.8, 0.8, z)
        yield near_water, (0.30, 0.29, 0.25), ROCK
        yield smooth(0.15, 0.62, noise(x, y, 39)) * 0.47 * smooth(0.65, 0.2, slope), (0.18, 0.22, 0.08), GRASS
        # Pine woodland darkens the gentler ledges, leaving bare rock above.
        bank = np.abs(x - current(y)) - half_width(y)
        woods = smooth(18, 36, bank) * smooth(1.55, 0.64, slope) * smooth(-0.24, 0.10, noise(x, y, 95))
        yield woods * 0.55, (0.105, 0.155, 0.065), GRASS
        yield smooth(0.56, 0.44, r) * smooth(0.12, 0.03, slope) * 0.75, (0.42, 0.40, 0.33), PAVING

    # Detail is concentrated on the little island and the shore, not on distant hills.
    near_x = np.arange(-154., 155., 2.7)
    mid_x = np.arange(166., 310., 13.)
    far_x = np.arange(330., 745., 30.)
    near_y = np.arange(-184., 185., 3.9)
    mid_y = np.arange(196., 390., 16.)
    far_y = np.arange(414., 970., 36.)
    xs = np.unique(np.concatenate([-far_x, -mid_x, near_x, mid_x, far_x]))
    ys = np.unique(np.concatenate([-far_y, -mid_y, near_y, mid_y, far_y]))
    c.ground(xs, ys, height, c.land((0.125, 0.17, 0.075), (0.31, 0.29, 0.25), extra=extra, steep=(0.58, 1.02)))
    # Cut by ground height, so the two channels surround the island and
    # reunite beyond its ends without a water sheet floating on the land.
    c.sea(np.linspace(-148., 148., 10), np.linspace(ys[0], ys[-1], 50), 0.0, (0.055, 0.115, 0.12), step=3.6)
    y = np.linspace(ys[0], ys[-1], 300)
    road = np.column_stack([west_road(y), y])
    c.road(road, 5.7, (0.36, 0.32, 0.24), lift=0.15)

    fortress(c)

    # Woodland in pockets on the valley slopes and along the shores; keep the
    # narrow through road free. A few finer trees make the small scale legible.
    def clear(x, y):
        side = abs(x - current(y))
        return side > half_width(y) + 8 and abs(x - west_road(y)) > 7 and noise(x, y, 95) > -0.26

    # Chapter 14 specifically describes pines on the steep shores. Put close
    # stands on the ledges of the cleft, not just the handful of flat meadows
    # admitted by the general garden/forest scatter helper.
    for side in (-1, 1):
        for y0 in np.arange(-570, 571, 16.0):
            for offset in np.arange(29, 268, 15.0):
                y = y0 + rng.uniform(-10.0, 10.0)
                x = current(y) + side * (half_width(y) + offset + rng.uniform(-9.0, 9.0))
                z = c.at(x, y)
                slope = math.hypot(c.at(x + 2, y) - c.at(x - 2, y), c.at(x, y + 2) - c.at(x, y - 2)) / 4
                if slope > 2.0 or noise(x, y, 108) < -0.08 or rng.random() < 0.26:
                    continue
                r = rng.uniform(3.0, 5.5)
                c.tree(x, y, r, z - 0.7, color=PINE, conifer=True, tall=1.1, detail=-1)
    c.spread(210, (-650, 650, -870, 870), clear,
             (4.5, 8.2), pines=0.70, color=WOOD, detail=-1)
    c.spread(75, (-230, 230, -250, 250), clear,
             (2.2, 4.3), pines=0.30, color=WOOD, detail=0)
    for x, y in ((-18, -55), (21, -32), (20, 49), (-13, 72), (11, -83)):
        c.tree(x, y, 2.2 + rng.random(), color=WOOD, detail=1)
    for _ in range(90):
        y = rng.uniform(-152, 152)
        x = rng.uniform(-65, 65)
        r = island_radius(x, y)
        if 0.86 < r < 1.12 and not (x < 0 and abs(y) < 13):
            c.boulder(x, y, rng.uniform(0.6, 2.1), color=(0.32, 0.30, 0.26))
    c.reach = 14
    return c


def fortress(c):
    """The watchtower, the little ward and its one bridge. All plans are our own."""
    # The narrow ward follows the ridge instead of looking like the city of
    # Gondor. The open side faces the bridge arriving from the western road.
    a = np.linspace(math.pi + 0.10, 3 * math.pi - 0.10, 51)
    wall = np.column_stack([35.5 * np.cos(a), 88.0 * np.sin(a)])
    base = np.array([c.at(*p) - 3.2 for p in wall])
    elven.curtain(c, wall, base, np.full(len(wall), COURT + 8.2), 2.6, STONE, bay=10)
    gate_x, gate_z = -35.3, c.at(-35.3, 0) + 0.18
    elven.gate(c, gate_x, 0, gate_z, math.pi, 6.6, 9.0, 3.0, STONE)
    # The modest guard turrets stand below the silhouette of the central keep.
    for x, y in ((-34, -11), (-34, 11), (0, -83), (0, 83), (34, 0)):
        elven.tower(c, x, y, c.at(x, y), 2.5, 15.0, STONE, ROOF, steep=2.0, levels=2)

    # A single arched bridge runs to the western shore. Its count of arches,
    # exact position, shape and materials are all conjectural.
    start = west_road(0)
    bridge_start = (start, 0., c.at(start, 0.) + 0.22)
    bridge_end = (gate_x + 0.9, 0., gate_z)
    c.bridge(bridge_start, bridge_end, 6.4, 1.45, STONE, arches=3, rise=1.2, parapet=0.9, foot=-8.6, pier=2.3)
    c.road(np.array([(gate_x, 0), (-17., 0.), (0., 0.)]), 6.0, (0.42, 0.40, 0.35), lift=0.16)
    c.road(np.array([(-16., 0.), (-16., -58.), (-7., -75.)]), 3.8, (0.42, 0.40, 0.35), lift=0.18)
    c.road(np.array([(-16., 0.), (-16., 50.), (-7., 75.)]), 3.8, (0.42, 0.40, 0.35), lift=0.18)

    # The tower stands on its own plinth. The slightly broader stone apron
    # and tiers distinguish it from the later tower of the same name.
    x, y = 5.0, 13.0
    for radius, height_ in ((16.5, 0.8), (14.1, 1.8), (12.8, 3.0)):
        c.lathe(x, y, [(radius, COURT - 0.65), (radius, COURT + height_), (0.0, COURT + height_)],
                STONE, ASHLAR, 24, flat=True)
    elven.tower(c, x, y, COURT + 3.0, 8.4, 53.0, (0.61, 0.575, 0.50), ROOF, steep=2.5, levels=5, foot=6)
    for i in range(5):
        c.box(x - 14.0 - (i * 0.58), y, 0, 1.2, 5.0, COURT - 0.1, COURT + 2.8 - 0.52 * i,
              STONE, ASHLAR, top_kind=PAVING)
    # Low reconstructed quarters and stores on the ridge; the watchtower
    # rather than a large city is the dominant feature of the little island.
    for x, y, a, length, width, high in (
            (9, 56, math.pi / 2, 21, 10, 7.5),
            (-6, -37, 0, 19, 10, 7.0),
            (11, -61, 0, 22, 9, 7.0),
            (13, -17, math.pi / 2, 13, 8, 6.0)):
        elven.house(c, x, y, a, length, width, c.at(x, y), high, ROOF if y > 0 else COPPER, STONE)
    # A quiet courtyard with a well and a pair of trees, entirely interpretive.
    c.lathe(-8, -16, [(2.6, COURT - 0.5), (2.6, COURT + 1.1),
                       (1.88, COURT + 1.1), (1.88, COURT - 0.25)], STONE, ASHLAR, 16, flat=True)
    c.lathe(-8, -16, [(1.85, COURT + 0.22), (0, COURT + 0.22)], (0.06, 0.13, 0.13), WATER, 16)
