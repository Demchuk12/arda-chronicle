"""The Grey Havens at the head of the Gulf of Lhun.

The Return of the King, book VI, chapter 9: the gates, the grey firth and the white ship at the
quay with a high tower's lamp beyond. The books describe almost nothing of the town, so its
halls, quays and shipyards are a reconstruction in the spirit of Cirdan's shipwrights. The map of
the book places Mithlond on both shores of the firth near the mouth of the Lhûn.
The Silmarillion, Of the Rings of Power and the Third Age, places Círdan's
Havens at the eastern end of the Gulf. The river's tidal reach, exact shoreline,
landforms, harbor dimensions, engineering, rigging and division into districts
are interpretations, not measurements or architectural descriptions from Tolkien.
The figures and white departure ship portray 29 September TA 3021 (Appendix B).
The Prologue tells of three white towers of immemorial age on the Tower Hills, the tallest furthest away
and alone on a green mound; "Of the Rings of Power" names it Elostirion, where the Stone of Elendil lay.
"""

import math

import numpy as np

import elven
from folk import DARK, FAIR, hobbit, strewn, thinned, wizard
from kit import *
from lamps import beast, person

S = 1.25
PORT = svg("M-141-169Q-2-231 122-150L194-71 198 74Q165 174 56 190L-96 179-156 133-34 71 11 1-32-91Z", S)[0]
BASIN = svg("M-1600-900L-184-900-184-145-118-143-28-90 18-9-24 90-100 143-185 145-185 900-1600 900Z", S)[0]
QUAY = svg("M-184-145L-118-143-28-90 18-9-24 90-100 143-185 145", S)[0]
STREETS = [svg(d, S)[0] for d in ("M15 0Q95-33 230-74", "M43-10Q86-76 74-151", "M37 1Q44 107 91 164", "M-65 139L60 113 174 58", "M87-30Q148-6 140 66", "M74-151Q20-186-48-172", "M91 164Q42 188-50 170", "M174 58Q206 0 196-60", "M15 0Q60 30 60 113")]
WHITE_ = (0.68, 0.665, 0.62)
GREY_ = (0.56, 0.56, 0.53)
# The southern haven: its quay runs straight along the firth.
SOUTH = (-900, -250)
# The northern one is the same haven turned about the middle of the firth.
FIRTH = (-790, 0)
NORTH = (2 * FIRTH[0] - SOUTH[0], -SOUTH[1])
LANES = [spline(q, 5) for q in ([(-1096, -272), (-900, -274), (-704, -272)], [(-1080, -334), (-1010, -330), (-900, -322), (-790, -332), (-722, -336)], [(-1056, -396), (-960, -392), (-890, -384), (-830, -392), (-750, -398)], [(-900, -274), (-900, -322), (-890, -384), (-870, -470), (-700, -640), (-420, -760)], [(-1010, -330), (-1000, -300), (-1010, -272)], [(-790, -332), (-800, -300), (-790, -272)], [(-1040, -272), (-1050, -330), (-1030, -394)], [(-748, -272), (-744, -332), (-764, -396)])]
HILLS = (-400.0, 3250.0)
ROOFS = ((0.12, 0.20, 0.25), (0.17, 0.25, 0.29), (0.10, 0.185, 0.21))
# A compressed local estuary. River comes from north and bends west into the gulf.
# Coordinates in metres are a study of plausible relationships, not a map scale.
LHUN = np.array([(-415, 100), (-350, 220), (-318, 345), (-235, 530),
                 (-205, 760), (-260, 985), (-180, 1250), (-30, 1590), (90, 1900)])
LHUN_HALF_WIDTH = np.array([92, 73, 56, 43, 39, 34, 34, 32, 31])


def river_bank(x, y):
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
    centre = np.interp(y, LHUN[:, 1], LHUN[:, 0])
    width = np.interp(y, LHUN[:, 1], LHUN_HALF_WIDTH)
    return np.abs(x - centre) - width


def shoreline(noise, x, y):
    # The gulf broadens downstream; asymmetric headlands and pocket beaches
    # between the stone quays avoid a uniform straight-sided moat.
    w = 188 + 0.12 * np.maximum(0, -x - 230)
    w += (29 * np.sin((x + np.where(y > 0, 210, -80)) / 118)
          + 15 * noise.soft(x, np.where(y > 0, 170, -170), 150))
    shore = np.abs(y) - w
    centre = np.where(y < 0, SOUTH[0], NORTH[0])
    band = smooth(254, 208, np.abs(x - centre))
    back = np.abs(y) - 250
    return shore * (1 - band) + (back + 3) * 5 * band, band


def terrain_height(noise, x, y):
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
    d, _ = gap(x, y, QUAY)
    radius = np.hypot(x, y)
    land = 7 + 16 * smooth(30, 240, d) + 2 * noise.soft(x, y, 70) * smooth(50, 110, d)
    shore, band = shoreline(noise, x, y)
    back = np.abs(y) - 250
    # Rolling spurs behind the port. Long slopes with multiple crests, lower
    # coastal terraces, incised river valley; not a uniform steep backdrop.
    hills = np.zeros_like(radius)
    for hx, hy, extent_x, extent_y, h in (
        (560, 620, 610, 330, 152), (760, -760, 650, 430, 175),
        (-760, 1050, 800, 500, 105), (-1300, -1000, 520, 455, 118),
        (1150, 1370, 720, 660, 195), (1570, -1320, 640, 490, 205),
        (1400, 430, 620, 310, 120)):
        hills += h * np.exp(-((x - hx) / extent_x)**2 - ((y - hy) / extent_y)**2)
    hills *= smooth(265, 550, radius) * (0.87 + 0.25 * noise.soft(x, y, 215))
    stepped = 7 + 20 * smooth(38, 190, back) + 2 * noise.soft(x, y, 60) * smooth(60, 110, back)
    stepped += 0.065 * np.maximum(0, back - 245)
    z = (land + hills) * (1 - band) + stepped * band
    # A soft valley envelopes the tidal river. The final channel is continuous
    # with the shallow gulf. Keep river clear of the northern quay and houses.
    rb = river_bank(x, y)
    valley = smooth(230, 35, rb) * smooth(110, 210, y) * (1 - band)
    z = z * (1 - valley) + (9 + 0.009 * np.maximum(y - 280, 0)) * valley
    # Restored main cove existing quay line and gulf bed. The inner channel joins
    # the open gulf without a land sill at their overlap.
    gulf = (x < -190) & (radius > 205)
    wet = smooth(15, -28, shore) * gulf
    bed = -9 - 5 * smooth(-25, -145, shore)
    z = z * (1 - wet) + bed * wet
    basin = inside(x, y, BASIN) & (np.abs(y) < 185) & (x > -245)
    z = np.where(basin, -8, z)
    channel = smooth(19, -16, rb) * smooth(80, 150, y)
    z = z * (1 - channel) - (5.5 + 2 * smooth(700, 150, y)) * channel
    return z


def build():
    c = City(511)
    noise, rng = c.noise, c.rng

    def height(x, y):
        return terrain_height(noise, x, y)

    def extra(x, y, z, slope):
        yield smooth(5, 0.7, z) * smooth(-8, -1, z), (0.34, 0.29, 0.22), SOIL
        # Dark wet sand and gravel at the tide line, green wet meadows upstream.
        yield smooth(2.5, 0.0, z) * smooth(-4, -0.5, z), (0.23, 0.21, 0.17), SOIL
        yield 0.65 * smooth(135, 20, river_bank(x, y)) * smooth(2, 7, z) * smooth(220, 390, y), (0.115, 0.185, 0.09), GRASS
        d, _ = gap(x, y, QUAY)
        yield 0.75 * smooth(46, 22, np.abs(y) + SOUTH[1] + 14 * noise(x, y, 30)) * (z > 2) * (np.abs(x - np.where(y < 0, SOUTH[0], NORTH[0])) < 210), (0.42, 0.40, 0.35), PAVING
        yield 0.75 * smooth(60, 24, d + 16 * noise(x, y, 30)) * (z > 2), (0.42, 0.40, 0.35), PAVING

    xs = np.unique(np.r_[np.arange(-1900, -1150, 56), np.arange(-1144, -428, 9),
                         np.arange(-425, 321, 7.5), np.arange(330, 1901, 48), 1900])
    ys = np.unique(np.r_[np.arange(-1900, -500, 56), np.arange(-496, -322, 9),
                         np.arange(-320, 321, 7.5), np.arange(329, 497, 9),
                         np.arange(500, 1700, 23), np.arange(1700, 1901, 25), 1900])
    c.ground(xs, ys, height, c.land((0.095, 0.16, 0.074), (0.25, 0.27, 0.26),
                                    steep=(0.42, 0.85), extra=extra),
             loose=lambda x, y: (np.hypot(x, y) > 560) & (river_bank(x, y) > 95)
             & (np.abs(np.abs(y) - 250) > 150))
    wx, wy = np.arange(-1900, 301, 100), np.arange(-1500, 1901, 100)
    c.sea(wx, wy, 0.0, (0.033, 0.085, 0.10))

    quay = dense(QUAY, 6)[::-1]
    c.wall(quay, -8, np.full(len(quay), 7.2), 9, GREY_, batter=0.03, merlons=0, course=True)
    # Tall blind arches run along the waterfront.
    for p, q in zip(quay[::2], quay[1::2]):
        t = math.atan2(*(q - p)[::-1]) - math.pi / 2
        c.window(*polar(4.5, t, *((p + q) / 2)), 0.6, t, 4.2, 5.4, color=(0.30, 0.31, 0.30), frame=0.17, out=0.42, pointed=True)
    for p in quay[::3]:
        c.lathe(*(p * 1.0), [(0.35, 7.4), (0.45, 9.0), (0, 9.3)], (0.30, 0.29, 0.27), ASHLAR, 7)
    for line in STREETS:
        c.road(dense(line, 5), 6, (0.50, 0.485, 0.43), lift=0.3)
    c.road(spline([(287, 92), (420, 150), (700, 120), (1300, 200)], 12), 6, (0.40, 0.37, 0.30), lift=0.3)
    piers(c)
    ships(c)
    halls(c)
    gates(c)
    farewell(c)
    for side in (-1, 1):
        mole(c, side)
    for turn in (False, True):
        with c.turned(*FIRTH, turn):
            south(c, turn)
    clear = lambda x, y: c.at(x, y) > 5 and gap(x, y, QUAY)[0] > 26 and min(gap(x, y, s)[0] for s in STREETS) > 6 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in c.placed)
    c.spread(300, (-160, 270, -270, 270), clear, (2.6, 4.6), 0.12, color=(0.09, 0.14, 0.05), detail=1)
    wild = lambda x, y: (math.hypot(x, y) > 280 and c.at(x, y) > 5
        and (y < 100 or river_bank(x, y) > 14)
        and not (abs(x - (SOUTH if y < 0 else NORTH)[0]) < 240 and abs(y) < 490)
        and min(gap(x, y, LANES[3])[0], gap(2 * FIRTH[0] - x, -y, LANES[3])[0]) > 10
        and not (x > 280 and gap(x, y, [(287, 92), (420, 150), (700, 120), (1300, 200)])[0] < 10))
    c.spread(2050, (-1500, 1400, -1450, 1450),
             lambda x, y: wild(x, y) and noise(x, y, 160) > -0.13,
             (5.2, 10.0), 0.24, color=(0.07, 0.16, 0.055), detail=0)
    # Groves at the foot of the hills shelter the towns, with clear meadows between.
    for x, y in ((300, -325), (510, 280), (-120, -395), (-260, 620), (-1050, -560), (-1010, 600)):
        c.spread(130, (x - 145, x + 145, y - 110, y + 110), wild,
                 (6, 10.5), 0.13, color=(0.077, 0.17, 0.055), detail=0)
    tower_hills(c)
    c.reach = 15
    return c


PIERS = [(-42, 98, -2.87), (-2, 40, -2.92), (-5, -43, -3.3), (-59, -114, -3.42)]
PIER_LENGTH = (105.0, 66.0, 91.0, 78.0)
PIER_WIDTH = (8.5, 6.4, 9.6, 7.2)
ROPE = (0.24, 0.19, 0.13)
OILED = (0.30, 0.23, 0.15)


def bollard(c, x, y, z, slim=False):
    r = 0.27 if slim else 0.38
    c.lathe(x, y, [(r * 1.4, z - 0.12), (r, z + 0.20), (r, z + 0.93),
                   (r * 1.38, z + 1.02), (r * 1.38, z + 1.15)],
            OILED, TIMBER, 8)


def pier(c, x, y, a, reach, width, lamp=True):
    # Deck overlaps the masonry coping. Cross braced posts run below the
    # variable seabed; the fenders, cleats and end ladder have plausible scale.
    c.box(*polar((reach - 2) / 2, a, x, y), a, reach + 2, width,
          5.7, 6.6, (0.37, 0.30, 0.21), TIMBER)
    for d in np.arange(6, reach, 9):
        for side in (-1, 1):
            u, v = polar(side * (width * 0.5 - 0.32), a + math.pi / 2, *polar(d, a, x, y))
            c.lathe(u, v, [(0.43, -15), (0.37, 7.3), (0.0, 7.55)], OAK, TIMBER, 7)
            if int(d) % 18 == 6:
                q = polar(8, a, u, v)
                c.tube([(u, v, 1.1), (*q, 5.95)], 0.17, OILED, TIMBER, 5)
                bollard(c, *polar(-side * 0.7, a + math.pi / 2, u, v), 6.6, True)
    if lamp:
        u, v = polar(reach - 3, a, x, y)
        c.lathe(u, v, [(0.28, 6.6), (0.17, 12.8)], WHITE_, METAL, 7)
        c.blob(u, v, 13.05, 0.6, (0.7, 0.42, 0.12), GLOW, rough=0, rings=3, sides=6, base=-1)
    # Ladder down to the water at the end of the landing.
    u, v = polar(reach + 0.08, a, x, y)
    for side in (-0.5, 0.5):
        q = polar(side, a + math.pi / 2, u, v)
        c.tube([(*q, -0.5), (*q, 7.1)], 0.065, OILED, TIMBER, 5)
    for h in np.arange(0, 6.8, 0.42):
        c.tube([(*polar(t, a + math.pi / 2, u, v), h) for t in (-0.56, .56)],
               0.05, OILED, TIMBER, 5)


def sailing_ship(c, x, y, a, length, white=False, furled=False, grand=False, z=0.2):
    # A hand-built family of single-masted craft. Hulls, masts and human figures
    # share metres; square rig is interpretation. The white departure ship is
    # distinguished from working boats; the swan-like head is an artistic motif.
    l = length
    paint = (0.78, 0.77, 0.71) if white else (0.42, 0.34, 0.22)
    sail = (0.82, 0.80, 0.72) if white else (0.64, 0.59, 0.48)
    c.boat(x, y, z, a, l, paint, prow=0.095 if grand else 0.07)
    at = lambda u, v=0.0: polar(v, a + math.pi / 2, *polar(u * l, a, x, y))
    t = np.linspace(-0.89, 0.89, 11)
    beam = 0.15 * l * np.sqrt(1 - np.abs(t)**2.4)
    deck_z = z + l * 0.055
    deck = np.stack([[(*at(u * 0.5, side * w), deck_z) for u, w in zip(t, beam)] for side in (-1, 1)])
    c.surface(deck, OILED, TIMBER, uv=deck[..., :2])
    m = (0.185, 0.72) if grand else (0.145, 0.67)
    mast_xy = at(0.045)
    mast_h = deck_z + l * m[1]
    c.lathe(*mast_xy, [(0.011 * l, deck_z - 0.2), (0.005 * l, mast_h)], OAK, TIMBER, 7)
    yard_h = mast_h - 0.055 * l
    yard = l * m[0] * 1.45
    c.tube([(*polar(v, a + math.pi / 2, *mast_xy), yard_h) for v in (-yard, yard)],
           l * 0.0045, OILED, TIMBER, 6)
    if furled:
        c.box(*mast_xy, a + math.pi / 2, yard * 1.95, l * 0.018, yard_h - l * .036, yard_h + l * .012,
              sail, PLASTER)
    else:
        rows = []
        for h in np.linspace(deck_z + 0.22 * l, yard_h, 7):
            f = (h - deck_z - 0.22 * l) / max(yard_h - deck_z - 0.22 * l, 0.1)
            u = np.linspace(-1, 1, 9)
            width = yard * (1.13 - 0.13 * f)
            belly = 0.075 * l * np.sin(np.pi * f) * (1 - 0.65 * u**2)
            rows.append([(*polar(w * width, a + math.pi / 2, *polar(b, a, *mast_xy)),
                          h - 0.018 * l * w**2 * (1 - f)) for w, b in zip(u, belly)])
        g = np.asarray(rows)
        c.surface(g, sail, PLASTER)
        c.surface(g[:, ::-1] - np.array([math.cos(a), math.sin(a), 0]) * 0.02, sail, PLASTER)
    with c.spare(not grand):
        for side in (-1, 1):
            for u in (-0.24, 0.04, 0.29):
                c.tube([(*at(u, side * beam[4] * .85), deck_z + 0.35),
                        (*mast_xy, mast_h - 0.15 * l)], max(.035, l * .0014), ROPE, TIMBER, 5)
        for u in (-.43, .44):
            c.tube([(*at(u), deck_z + 0.04 * l), (*mast_xy, mast_h)],
                   max(.035, l * .0014), ROPE, TIMBER, 5)
    # Bow and stern rails with crosswise benches/small raised cabin.
    for u in (-0.29, -0.15, 0.34):
        c.box(*at(u), a, l * 0.055, l * 0.21, deck_z, deck_z + max(0.35, 0.012 * l),
              (0.39, 0.30, 0.18), TIMBER)
    if grand:
        c.box(*at(-0.29), a, l * .15, l * .15, deck_z, deck_z + 1.7, paint, TIMBER)
        # A restrained curved ornament at the departure ship's prow.
        c.tube([(*at(.48), z + .15 * l), (*at(.53), z + .22 * l), (*at(.54), z + .31 * l),
                (*at(.50), z + .35 * l), (*at(.55), z + .36 * l)],
               .28, paint, TIMBER, 7, r1=.11)
    return deck_z


def moor(c, x, y, a, u, v, length, width, white=False, grand=False):
    # u along the landing, v on one side. Vessel never intersects the pier.
    sx, sy = polar(v * (width / 2 + length * .17 + 2.1), a + math.pi / 2, *polar(u, a, x, y))
    h = sailing_ship(c, sx, sy, a if v > 0 else a + math.pi, length,
                     white=white, furled=True, grand=grand)
    for k in (-1, 1):
        q = polar(k * .38 * length, a, sx, sy)
        r = polar(v * (width / 2 - .45), a + math.pi / 2, *polar(u + k * .4 * length, a, x, y))
        mid = ((q[0] + r[0]) / 2, (q[1] + r[1]) / 2, min(h + 0.6, 6.9) - .32)
        c.tube([(*q, h + .6), mid, (*r, 6.95)], .075, ROPE, TIMBER, 5)
    # Angled gangway inclines down towards the boat deck rather than floating.
    q = polar(v * (width / 2 - .35), a + math.pi / 2, *polar(u - 1.2, a, x, y))
    r = polar(-v * .11 * length, a + math.pi / 2, *polar(-5.2, a, sx, sy))
    g = np.asarray([[(*polar(w, a, *q), 6.70), (*polar(w, a, *r), h + .08)]
                    for w in (-.75, .75)])
    c.surface(g, (0.36, 0.28, 0.17), TIMBER)
    c.surface(g[:, ::-1] - np.array([0, 0, .16]), (0.28, .21, .13), TIMBER)
    for k in (-.75, .75):
        a1, a2 = polar(k, a, *q), polar(k, a, *r)
        c.tube([(*a1, 7.4), (*a2, h + .78)], .07, OILED, TIMBER, 5)


def piers(c):
    for k, (x, y, a) in enumerate(PIERS):
        pier(c, x * S, y * S, a, PIER_LENGTH[k], PIER_WIDTH[k])


def ships(c):
    # At the principal pier the white ship is moored for the farewell.
    # Working craft have smaller hulls and muted sails, unlike the sea-going ship.
    for k, (x, y, a) in enumerate(PIERS):
        v = 1 if y > 80 else -1
        moor(c, x * S, y * S, a, (50, 36, 49, 38)[k], v,
             (39, 24, 33, 27)[k], PIER_WIDTH[k], white=k == 0 or k == 2, grand=k == 0)
        if k == 2:
            moor(c, x * S, y * S, a, 42, -v, 23, PIER_WIDTH[k])
    # Sparse traffic on the fairway; differentiated length, mast and colour.
    for x, y, a, length, white in ((-315, -45, 3.05, 40, True), (-585, 48, 3.2, 32, False),
                                 (-810, -40, 3.08, 47, True), (-1210, 52, 3.1, 35, False),
                                 (-1040, -100, 2.92, 25, False)):
        sailing_ship(c, x, y, a, length, white=white)
    for x, y, a, l in ((-64, 8, 1.0, 8), (-92, -38, 2.0, 11), (-36, -9, .2, 6),
                       (-385, 175, 2.1, 8), (-388, 258, 1.55, 10)):
        if c.at(x, y) < -1.2:
            c.boat(x, y, .16, a, l, (0.43, 0.36, 0.26), prow=.035)


def halls(c):
    rng = c.rng
    c.placed = [(94 * S, 78 * S, 34), (92 * S, -38 * S, 46), (44 * S, -55 * S, 24), (-92 * S, 122 * S, 36), (-86 * S, -126 * S, 36), (40 * S, 40 * S, 15), (128 * S, 30 * S, 22), (60 * S, -110 * S, 13), (52 * S, 130 * S, 13)]
    level = lambda x, y, r: max(c.at(*p) for p in c.corners(x, y, 0, r, r))

    def hall(x, y, a, l, w, h, **more):
        x, y = x * S, y * S
        elven.hall(c, x, y, a, l, w, max(c.at(*p) for p in c.corners(x, y, a, l, w)), h, color=WHITE_, **more)

    # The hall of the Shipwright, between two towers.
    hall(92, -38, 0.26, 48, 18, 14, tiles=ROOFS[0], rise=17)
    for side, h in ((-1, 44), (1, 34)):
        q = polar(side * 31, 0.26, 92 * S, -38 * S)
        elven.tower(c, *q, level(*q, 10), 5, h, WHITE_, ROOFS[0], levels=4)
    hall(94, 78, -0.22, 36, 14, 10, tiles=ROOFS[0], rise=13)
    q = polar(-25, -0.22, 94 * S, 78 * S)
    elven.tower(c, *q, level(*q, 8), 3.6, 28, WHITE_, ROOFS[2])
    hall(44, -55, -0.05, 22, 10, 8, tiles=ROOFS[1], rise=10)
    for x, y, r, h in ((40, 40, 4.4, 38), (128, 30, 6.4, 62), (60, -110, 3.6, 30), (52, 130, 3.8, 33)):
        elven.tower(c, x * S, y * S, level(x * S, y * S, 2 * r), r, h, WHITE_, ROOFS[int(h) % 3], levels=4)
    ok = lambda x, y, half: inside(x, y, PORT) and gap(x, y, PORT)[0] > half + 5 and gap(x, y, QUAY)[0] > half + 14 and c.at(x, y) > 5

    def home(x, y, a, l, w):
        z = max(c.at(*p) for p in c.corners(x, y, a, l, w))
        tiles = ROOFS[rng.integers(3)]
        h = rng.uniform(5.4, 8)
        c.box(x, y, a, l + 1, w + 1, z - 5, z + 0.6, GREY_, ASHLAR)
        z += 0.6
        if rng.random() < 0.28:
            elven.hall(c, x, y, a, l, w, z - 0.6, 6, tiles, WHITE_, porch=1.6, plinth=0.6, bay=3.2)
            return
        elven.house(c, x, y, a, l, w, z, h, tiles, WHITE_)

    c.settle([*STREETS, dense(QUAY, 8) + (22, 0)], ok, home, size=(11, 17), aspect=(0.58, 0.72), setback=4, spacing=(1, 4), skip=0.05, placed=c.placed)
    # Shipwrights' slips under open roofs, with keels laid.
    for x, y, a in ((-92, 122, -0.56), (-86, -126, 0.56)):
        x, y = x * S, y * S
        z = 7.4
        c.box(x, y, a, 58, 20, -6, z, GREY_, ASHLAR, top_kind=PAVING)
        t = np.linspace(-1, 1, 15)
        for u in t[1:-1]:
            beam = 6.6 * math.sqrt(1 - abs(u) ** 2.4)
            for side in (-1, 1):
                q = np.linspace(0, 1, 6)
                rib = [(*polar(side * beam * math.sin(v * 1.5) ** 0.8 if v else 0.0, a + math.pi / 2, *polar(u * 21, a, x, y)), z + 1 + 6.4 * v**2.2 + 3 * abs(u) ** 3) for v in q]
                e = np.array([*polar(0.28, a), 0])
                g = np.stack([np.array(rib) - e, np.array(rib) + e])
                c.surface(g, (0.42, 0.31, 0.18), TIMBER)
                c.surface(g[:, ::-1], (0.42, 0.31, 0.18), TIMBER)
        c.box(x, y, a, 44, 0.7, z, z + 1.4, (0.36, 0.26, 0.15), TIMBER)
        for u in np.linspace(-26, 26, 6):
            for side in (-1, 1):
                c.lathe(*polar(side * 9, a + math.pi / 2, *polar(u, a, x, y)), [(0.5, z), (0.4, z + 13)], (0.36, 0.27, 0.16), TIMBER, 7)
        elven.roof(c, x, y, a, 56, 20, z + 13, 12, ROOFS[2], 1.4, curl=1.4, trim=WHITE_)
        for k in range(4):
            q = polar(15 + 1.6 * k, a + math.pi / 2, x, y)
            c.box(*q, a, 16, 1.2, max(c.at(*q), z) - 0.5, max(c.at(*q), z) + 0.9, (0.42, 0.31, 0.18), TIMBER)


ROBES = ((0.60, 0.60, 0.57), (0.12, 0.22, 0.32), (0.36, 0.41, 0.46), (0.15, 0.27, 0.24), (0.46, 0.38, 0.20), (0.26, 0.28, 0.36))


def farewell(c):
    """The Keepers of the Rings go down to the white ship, and three hobbits stay on the quay."""
    rng = np.random.default_rng(351)
    spots = []
    for line in STREETS:
        spots += strewn(c, rng, dense(line, 5), 15, 2.0, 0.35)
    for p in dense(QUAY, 9)[6:-6]:
        # The waterfront; only the root of the northern pier is left to those who part.
        if rng.random() < 0.7 and math.dist(p, (PIERS[0][0] * S, PIERS[0][1] * S)) > 17:
            q = p + np.array([rng.uniform(7, 15), rng.uniform(-3, 3)])
            spots.append((*q, rng.uniform(0, TAU), c.at(*q) + 0.05))
    for x, y, a in PIERS[1:]:
        for _ in range(8):
            q = polar(rng.uniform(-2.6, 2.6), a + math.pi / 2, *polar(rng.uniform(8, 98), a, x * S, y * S))
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.4), 6.6))
    thinned(c, rng, spots, ROBES, 1.98)
    x, y, a = PIERS[0][0] * S, PIERS[0][1] * S, PIERS[0][2]
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(u, a, x, y))
    z = 6.62
    # Cirdan leads, old and bearded; Elrond, Galadriel and Gandalf follow with Bilbo, and Frodo turns back once more.
    q = put(31, 0.8)
    person(c, *q, z, a, 2.02, (0.40, 0.45, 0.50), (0.60, 0.60, 0.59))
    c.lathe(*polar(0.12, a, *q), [(0.01, z + 1.05), (0.12, z + 1.5), (0.10, z + 1.80), (0, z + 1.82)], (0.62, 0.62, 0.61), PLASTER, 6)
    person(c, *put(27.5, -1.2), z, a, 2.0, (0.32, 0.36, 0.42), DARK)
    person(c, *put(26.6, 0.9), z, a, 2.0, (0.74, 0.74, 0.70), (0.62, 0.47, 0.17))
    wizard(c, *put(21.5, -1.4), z, a + math.pi - 0.2, (0.72, 0.72, 0.70), light=False, hat=False)
    hobbit(c, *put(22.6, 0.7), z, a, rng, (0.36, 0.30, 0.09), hair=(0.60, 0.59, 0.57))
    hobbit(c, *put(18.6, 0.2), z, a + math.pi, rng, (0.16, 0.22, 0.13), hair=(0.17, 0.09, 0.04))
    # He holds up the glass of Galadriel.
    c.blob(*polar(0.3, a + math.pi, *put(18.6, 0.2)), z + 0.78, 0.07, (0.85, 0.94, 1.0), GLOW, 1, 0, 3, 6, base=-1)
    for k, (v, coat) in enumerate(((-1.1, (0.38, 0.31, 0.10)), (0.1, (0.30, 0.20, 0.10)), (1.2, (0.13, 0.17, 0.27)))):
        hobbit(c, *put(12.6 - 0.4 * (k % 2), v), z, a, rng, coat)
    for u, v, s, coat in ((-9, -7.5, 1.7, (0.70, 0.71, 0.73)), (-10.5, -3.6, 1.12, (0.27, 0.17, 0.09)), (-10, 3.4, 1.1, (0.17, 0.10, 0.06)), (-12.4, 0.2, 1.12, (0.34, 0.25, 0.16)), (-13.5, 5.4, 1.12, (0.24, 0.15, 0.08))):
        q = put(u, v)
        beast(c, *q, c.at(*q) + 0.1, a + rng.normal(0, 0.4), s, "horse", rng, coat)
    for k in range(9):
        q = put(39 + 3.1 * k, (-1) ** k * 2.2)
        person(c, *q, z, a + math.pi / 2 * (-1) ** (k + 1), 1.98, ROBES[k % 6], (DARK, FAIR)[k % 2])


def gates(c):
    """The gates of the Havens on the eastern road, and a pointed arch above the chief quay."""
    x, y = 270, 90
    a = 0.06
    z = c.at(x, y)
    elven.gate(c, x, y, z, a, 10, 14, 2.4, WHITE_)
    for side in (-1, 1):
        elven.tower(c, *polar(side * 14, a + math.pi / 2, x, y), z, 3.6, 24, WHITE_, ROOFS[0])
    q = np.array(QUAY[int(np.argmin(np.hypot(*(QUAY - (12, 14)).T)))]) + (8, 0)
    elven.gate(c, *q, c.at(*q), math.pi, 9, 12, 1.8, WHITE_)


def mole(c, side):
    """A tower with a lamp stands on either side of the harbour mouth."""
    x, y = -180 * S, side * 146 * S
    c.lathe(x, y, [(16, -9), (14.5, 7), (13.5, 7.8), (0, 7.8)], GREY_, ASHLAR, 24)
    elven.rail(c, [polar(13, a, x, y) for a in np.linspace(0, TAU, 17)], 7.8, WHITE_)
    elven.tower(c, x, y, 7.8, 6.4, 46, WHITE_, ROOFS[0], sides=16, lamp=True, levels=4, foot=1)


def south(c, turn):
    """The haven on the southern shore, and its fellow across the firth: a long quay with stairs to the water, halls on terraces and a grove."""
    rng, rng2 = c.rng, np.random.default_rng(353)
    x0, y0 = SOUTH
    quay = dense(np.array([(x0 - 208.0, y0), (x0 + 208.0, y0)]), 6)
    c.wall(quay[::-1], -8, np.full(len(quay), 7.2), 7, GREY_, batter=0.03, merlons=0, course=True)
    for p, q in zip(quay[::2], quay[1::2]):
        c.window(*polar(3.5, math.pi / 2, *((p + q) / 2)), 0.6, math.pi / 2, 4.2, 5.4, color=(0.30, 0.31, 0.30), frame=0.17, out=0.42, pointed=True)
    for sign in (-1, 1):
        # North bank favours a modest headlamp and warehouses; a tall beacon
        # on one end is enough. Round plinths remain rooted at the quay.
        x = x0 + sign * 210
        c.lathe(x, y0 - 4, [(15, -15), (14, 7), (13, 7.8), (0, 7.8)], GREY_, ASHLAR, 24)
        elven.rail(c, [polar(12.4, a, x, y0 - 4) for a in np.linspace(0, TAU, 17)], 7.8, WHITE_)
        elven.tower(c, x, y0 - 4, 7.8, 4.5 if turn else 5,
                    (27 if sign < 0 else 33) if turn else (35 if sign < 0 else 39),
                    WHITE_, ROOFS[1], sides=16, lamp=True, levels=3, foot=1)
        # Steps run perpendicular to the water, not along the waterfront.
        c.stairs(x0 + sign * 32, y0 + 14, -math.pi / 2, 5.0, -0.6, 7.2, 17, GREY_, 20)
        c.box(x0 + sign * 32, y0 - 4, 0, 5.6, 4.5, 5.8, 7.2, GREY_, ASHLAR)
    for k, x in enumerate((x0 - 160, x0 - 88, x0 + 88, x0 + 160)):
        if turn and k == 3:
            # Open landing on this shore, not an exact rotated duplicate.
            continue
        length = (58, 72, 51, 80)[k] if turn else (49, 82, 65, 58)[k]
        width = (6.3, 9.5, 7.0, 7.5)[k]
        pier(c, x, y0, math.pi / 2, length, width)
        moor(c, x, y0, math.pi / 2, length * .52, -1, (22, 31, 24, 27)[k],
             width, white=(k == 1 and not turn))
        if k == 1:
            moor(c, x, y0, math.pi / 2, length * .53, 1, 22, width)
    # Capstans, timber stacks, barrels and bollards give the lower quay purpose.
    for d in np.arange(-185, 186, 16):
        bollard(c, x0 + d, y0 - 7, 7.2)
    for k, (u, v) in enumerate(((-137, -20), (-62, -26), (55, -22), (138, -22))):
        if turn and k == 1:
            continue
        x, y = x0 + u, y0 + v
        z = c.at(x, y)
        for a in (-1, 0, 1):
            c.box(x + a * 1.55, y - 1.4, 0.05, 1.2, 1.05, z, z + .95, OILED, TIMBER)
            c.lathe(x + a * 1.5, y + 1.4, [(.42, z), (.48, z + .63), (.41, z + 1.1)],
                    (.31,.22,.12), TIMBER, 9)
        c.lathe(x, y + 6, [(1.2,z),(.7,z+.22),(.57,z+1.65),(.82,z+1.78)], GREY_, TIMBER, 10)
        for v in (-1, 1):
            c.box(x, y + 6, v * math.pi / 2, 3.0, .22, z + 1.25, z + 1.48, OILED, TIMBER)
    for k, line in enumerate(LANES):
        c.road(dense(line, 5), 6, (0.50, 0.485, 0.43), lift=1.3 if k == 3 else 0.3)
    spots = []
    for line in LANES:
        spots += strewn(c, rng2, dense(line, 5), 14, 2.0, 0.4)
    for _ in range(46):
        q = (x0 + rng2.uniform(-200, 200), y0 - rng2.uniform(3, 11))
        spots.append((*q, rng2.uniform(0, TAU), 7.25))
    thinned(c, rng2, spots, ROBES, 1.98)
    placed = []
    level = lambda x, y, a, l, w: max(c.at(*p) for p in c.corners(x, y, a, l, w))
    for x, y, a, l, w, h, k in ((x0, y0 - 104, 0, 44, 17, 13, 0), (x0 - 78, y0 - 104, 0.05, 26, 12, 9, 2), (x0 + 84, y0 - 106, -0.05, 26, 12, 9, 2), (x0 - 150, y0 - 112, 0.1, 30, 13, 10, 1), (x0 + 156, y0 - 114, -0.1, 30, 13, 10, 0)):
        elven.hall(c, x, y, a, l, w, level(x, y, a, l, w), h, color=WHITE_, tiles=ROOFS[k], rise=h + 3)
        placed.append((x, y, l * 0.62))
    for x, y, r, h in ((x0 - 34, y0 - 114, 4.6, 48), (x0 + 34, y0 - 114, 4, 36), (x0 - 120, y0 - 70, 3.6, 30), (x0 + 124, y0 - 64, 3.6, 32), (x0 - 178, y0 - 104, 4, 44), (x0 + 186, y0 - 108, 4.4, 52), (x0 + (60 if turn else -64), y0 - 168, 5, 58)):
        if turn and h in (30, 44, 52):
            continue
        elven.tower(c, x, y, level(x, y, 0, 2 * r, 2 * r), r, h * (0.76 if turn else 0.91),
                    WHITE_, ROOFS[int(h) % 3], levels=3)
        placed.append((x, y, 11))

    def home(x, y, a, l, w):
        z = level(x, y, a, l, w)
        # The back rows are thinner in the copy for phones.
        with c.spare(y < y0 - 60 and rng.random() < 0.45):
            c.box(x, y, a, l + 1, w + 1, z - 5, z + 0.6, GREY_, ASHLAR)
            elven.house(c, x, y, a, l, w, z + 0.6, rng.uniform(5.4, 7.6), ROOFS[rng.integers(3)], WHITE_)

    ok = lambda x, y, half: abs(x - x0) < 206 - half and y < y0 - 13 - half and y > y0 - 222
    c.settle(LANES, ok, home, size=(9, 19), aspect=(0.50, 0.76), setback=4.9,
             spacing=(2.0, 7.2), skip=0.18 if turn else 0.10, placed=placed)
    clear = lambda x, y: abs(x - x0) < 224 and y0 - 230 < y < y0 - 28 and min(gap(x, y, s)[0] for s in LANES) > 6 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in placed)
    c.spread(170, (x0 - 224, x0 + 224, y0 - 230, y0 - 28), clear, (2.6, 4.6), 0.1, color=(0.09, 0.14, 0.05), detail=0)


def tower_hills(c):
    """Emyn Beraid: three white towers on green hills, Elostirion alone and furthest to the west."""
    noise, rng = c.noise, c.rng
    ox, oy = HILLS
    mounds = ((-250, 40, 74, 210), (110, -120, 46, 190), (210, 90, 42, 170))

    def height(x, y):
        u, v = np.asarray(x, float) - ox, np.asarray(y, float) - oy
        z = 10 + 16 * noise.soft(u, v, 260) + 30 * smooth(700, 1500, np.hypot(u, v)) * (0.5 + noise.soft(u, v, 420))
        for mx, my, h, w in mounds:
            d = np.hypot(u - mx, v - my) + 12 * noise(u, v, 90)
            z = z + h * smooth(w, 12, d) ** 1.15
        # Level tops carry the towers.
        for mx, my, h, w in mounds:
            top = 10 + h + 6
            k = smooth(34, 19, np.hypot(u - mx, v - my))
            z = z * (1 - k) + top * k
        return z

    road = spline([(ox + 1000, oy - 330), (ox + 700, oy - 260), (ox + 320, oy - 30), (ox + 40, oy + 20), (ox - 120, oy - 90), (ox - 400, oy - 170), (ox - 1000, oy - 60)], 10)
    ways = [road, spline([(ox - 120, oy - 90), (ox - 170, oy - 20), (ox - 250, oy + 14), (ox - 250, oy + 24)], 6)]
    far = np.concatenate([np.arange(-1040, -460, 48), np.arange(-460, 461, 11), np.arange(500, 1041, 48)])

    def extra(x, y, z, slope):
        for w in ways:
            yield 0.85 * smooth(6, 3, gap(x, y, w)[0]), (0.40, 0.36, 0.27), GRASS

    before = c.height
    c.ground(far + ox, far + oy, height, c.land((0.135, 0.185, 0.06), (0.3, 0.29, 0.27), extra=extra))
    for w in ways:
        c.road(w, 5, (0.42, 0.385, 0.30), lift=0.3)
    for k, (mx, my, h, w) in enumerate(mounds):
        x, y = ox + mx, oy + my
        z = c.at(x, y)
        great = k == 0
        r = 8.6 if great else 6.2
        for n in range(3):
            c.lathe(x, y, [(r * 2.3 - 1.4 * n, z - 6), (r * 2.3 - 1.4 * n, z + 0.45 * (n + 1)), (0, z + 0.45 * (n + 1))], GREY_, ASHLAR, 32)
        elven.rail(c, [polar(r * 1.86, a, x, y) for a in np.linspace(0.3, TAU - 0.3, 25)], z + 1.35, WHITE_)
        elven.tower(c, x, y, z + 1.35, r, 118 if great else (80, 72)[k - 1], (0.80, 0.79, 0.75), (0.62, 0.64, 0.64) if great else ROOFS[1], sides=20, lamp=great, levels=6 if great else 5, foot=1)
        for n in range(8):
            # Weathered blocks: the towers are of immemorial age.
            u, v = polar(rng.uniform(r * 2.6, r * 4), rng.uniform(0, TAU), x, y)
            q = rng.uniform(0.5, 1.4)
            c.box(u, v, rng.uniform(0, 3), q * 1.6, q, c.at(u, v) - 0.6, c.at(u, v) + q * 0.6, GREY_, ASHLAR)
    clear = lambda x, y: all(math.hypot(x - ox - mx, y - oy - my) > w * 0.8 for mx, my, h, w in mounds) and min(gap(x, y, w)[0] for w in ways) > 9 and noise(x, y, 130) > 0.05
    c.spread(520, (ox - 1000, ox + 1000, oy - 1000, oy + 1000), clear, (3.4, 6), 0.15)
    c.height = before
