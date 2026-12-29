"""Erebor: the Mountain, the Front Gate with the Running River, the halls and the hoard.

The Hobbit, chapters 1, 11 to 13 and 15, with Thror's map: six spurs like a star, the Gate
between the two southern ones, Ravenhill at the end of the south-western spur, and the hidden
door in a bay of the western side. The Running River descends from the Gate in a cascade.
Chamber of Thror, with reconstructed side vaults, and the hoard of the
lowest cellar stand apart, without their roofs. Chapter 11 leads up a rough path and round a ledge to a
small bay with steep walls and a grassy floor. Its inner wall is flat and smooth as masons' work, and
a grey stone lies in the grass, where the thrush knocks when the light of Durin's Day shows the keyhole.
"""

import math

import numpy as np

from kit import *
from places.moria import lamp, pillar
from lamps import dwarf

PEAK = (0, 900)
GATE = (0, 0)
HALL = (0.0, 2500.0)
HOARD = (170.0, 2500.0)
DRESSED = (0.30, 0.295, 0.275)
GREEN = (0.14, 0.19, 0.17)
GRANITE = (0.22, 0.23, 0.238)
BRONZE = (0.32, 0.24, 0.14)
RIVER = spline([(0, 24), (0, -18), (0, -55), (34, -150), (-10, -270), (60, -420), (20, -620), (110, -900), (60, -1500)], 5)
BAY = (-440, 640)
OUT = math.atan2(BAY[1] - PEAK[1], BAY[0] - PEAK[0])
# The way up from the camp in the western valley, then along the ledge into the bay.
PATH = spline([polar(q, OUT + math.pi / 2, *polar(p, OUT, *BAY)) for p, q in ((360, 40), (300, 90), (240, 30), (190, 84), (130, 40), (84, 88), (44, 62), (20, 36), (12, 14), (6, 4))], 6)
ROAD = spline([(-12, 24), (-12, -18), (-20, -55), (4, -150), (-36, -270), (24, -420), (-18, -620), (60, -900), (10, -1500)], 5)

def stream_level(y):
    # The channel begins immediately inside the gate and descends towards Dale.
    # A steep, rocky lip just below the hewn approach gives the waterfall its fall.
    return 11 - 8.5 * smooth(-18, -69, y) - 0.002 * np.maximum(0, -y - 70)

def bank_level(y):
    return stream_level(y) + 3.3 + 5.5 * smooth(-70, -12, y)


def build():
    c = City(2770)
    noise, rng = c.noise, c.rng
    rdist, pdist, trackdist = nearest([RIVER]), nearest([ROAD]), nearest([PATH])

    def distance(x, y, line, fast):
        # Scalar queries for trees, boulders and foundations are frequent;
        # reuse the vectorized nearest-segment calculation on those.
        return fast(x, y) if np.ndim(x) == np.ndim(y) == 0 else gap(x, y, line)[0]

    def mountain(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        dx, dy = x - PEAK[0], y - PEAK[1]
        r, a = np.hypot(dx, dy), np.arctan2(dy, dx)
        # Six unequal ribs, separated by deeply eroded corries. The map supplies
        # directions rather than measurements: radial length, summit and snowline are interpretive.
        bearings = -math.pi / 2 + math.pi / 6 + np.arange(6) * TAU / 6
        lengths = (1320, 1120, 1120, 1180, 1050, 1280)
        shoulders = (530, 390, 480, 530, 400, 505)
        ridge = np.zeros_like(r)
        for theta, reach, height in zip(bearings, lengths, shoulders):
            d = (a - theta + math.pi) % TAU - math.pi
            rib = np.maximum(0, 1 - r / reach) ** 0.83
            width = 0.32 - 0.08 * smooth(100, 1100, r)
            ridge = np.maximum(ridge, height * rib * np.exp(-(d / width) ** 2))
        core = 740 * np.exp(-(r / 460) ** 1.22) * smooth(1380, 560, r)
        envelope = np.maximum(core, ridge + core * 0.32)
        grain = noise.broken(x, y, 260, 5)
        strata = np.sin((0.50 * dx + 0.7 * dy) / 38 + 2 * noise(x, y, 125))
        z = envelope * (0.82 + 0.37 * grain) + envelope * (0.048 * strata + 0.035 * noise.soft(x, y, 40))
        z += 130 * np.exp(-((dx + 70) / 130) ** 2 - ((dy - 15) / 175) ** 2)
        # An irregular rock face behind the gate, tall enough to embrace it.
        # The apron is on a shelf, rather than the former flat-bottomed artificial ravine.
        apron = smooth(235, 80, np.abs(x)) * smooth(210, 26, y) * smooth(-350, -130, y)
        edge = y - 24 + 18 * smooth(42, 130, np.abs(x)) + 7 * noise(x, y, 78)
        cliff = smooth(2, 53, edge)
        head = smooth(215, 100, np.abs(x)) * smooth(320, 145, np.abs(y))
        z = z * (1 - head) + head * (z * 0.82 + 112) * cliff
        floor = bank_level(y) + 2.2 * noise.soft(x, y, 95)
        z = z * (1 - apron * smooth(28, -10, edge)) + floor
        # The edge of the torrent is cut into the mountain and its scree. Road
        # and river have independent grades; water cannot run uphill to Dale.
        river = distance(x, y, RIVER, rdist)
        near = y <= 24
        bed = stream_level(y) - 2.3
        road = distance(x, y, ROAD, pdist)
        road_floor = bank_level(y) + 0.20
        z = np.where(near, carve(z, road, road_floor, 6.0, 6.5), z)
        return np.where(near, carve(z, river, bed, 4.3, 4.4), z)

    level = float(mountain(*BAY)) - 17

    def height(x, y):
        z = mountain(x, y)
        u, v = np.asarray(x, float) - BAY[0], np.asarray(y, float) - BAY[1]
        p, q = u * math.cos(OUT) + v * math.sin(OUT), -u * math.sin(OUT) + v * math.cos(OUT)
        near = (np.abs(p - 150) < 280) & (np.abs(q) < 160)
        # Outside the western ledge this costly path query cannot affect a scalar vertex.
        if np.ndim(p) == 0 and not near:
            return z
        d, t = gap(x, y, PATH)
        # The path is a shelf in the slope, and the bay a notch cut back into it.
        shelf = np.where(near, smooth(10, 4, d), 0)
        track = np.interp(t, np.linspace(0, 1, len(PATH)), tread)
        z = z * (1 - shelf) + track * shelf
        bay = smooth(22, 17, np.abs(q)) * smooth(-22, -16, p) * smooth(22, 15, p)
        return z * (1 - bay) + (level + 0.35 * noise(x, y, 7)) * bay

    own = np.array([float(mountain(*q)) for q in PATH])
    share = np.linspace(0, 1, len(PATH))
    tread = own - 1.5 + (level - own[-1] + 1.5) * smooth(0.72, 0.97, share)

    def soil(x, y):
        river, _ = gap(x, y, RIVER)
        return smooth(36, 8, river) * smooth(24, -80, y)

    def rock_layers(x, y, z, slope):
        # Dark fracture bands and silver-grey scree; tree line and snow line
        # remain irregular rather than bands of solid colour.
        fractured = smooth(0.28, 0.57, slope) * smooth(35, 85, z)
        tones = np.asarray(GRANITE) * (0.94 + 0.17 * np.sin((z + x * .22) / 14 + noise(x, y, 65)) + .23 * noise(x, y, 80))[..., None]
        scree = smooth(0.17, 0.50, slope) * smooth(1.05, 0.68, slope) * smooth(60, 150, z) * smooth(430, 290, z)
        return [(fractured, tones, ROCK), (scree * smooth(0.15, 0.6, noise.broken(x, y, 45)), (0.23, 0.22, 0.205), ROCK)]

    fine = np.concatenate([np.arange(-170, -50, 5.0), np.arange(-50, 51, 2.5), np.arange(55, 171, 5.0)])
    side = np.concatenate([np.arange(-1700, -700, 60), np.arange(-700, -170, 26)])
    west = np.concatenate([np.arange(-1700, -830, 60), np.arange(-820, -390, 7), np.arange(-386, -170, 24)])
    xs = np.concatenate([west, fine, -side[::-1]])
    ys = np.concatenate([np.arange(-1500, -520, 60), np.arange(-520, -200, 20), np.arange(-200, -91, 5.0), np.arange(-90, 91, 2.5), np.arange(100, 420, 26), np.arange(424, 720, 7), np.arange(730, 1500, 26), np.arange(1500, 2100, 60)])
    def open_ground(x, y):
        # Keep the actual walking surfaces, the mountain's shoulder above the
        # gate, and the western ledge detailed on phones. Unoccupied slopes
        # outside those corridors can safely use the existing loose LOD.
        river, _ = gap(x, y, RIVER)
        road, _ = gap(x, y, ROAD)
        return (river > 25) & (road > 20) & ((np.abs(x) > 220) | (np.abs(y) > 210)) & (np.hypot(x - BAY[0], y - BAY[1]) > 170) & (np.hypot(x + 565, y + 78) > 170)

    c.ground(xs, ys, height, c.land((0.12, 0.14, 0.073), GRANITE, snow=510, soil=soil, steep=(0.30, 0.67), extra=rock_layers), loose=open_ground)
    water = np.column_stack([RIVER, stream_level(RIVER[:, 1])])
    c.river(water, 8.2, color=(0.068, 0.135, 0.15))
    fall = water[(water[:, 1] < -12) & (water[:, 1] > -88)]
    c.river(fall, 7.1, color=(0.40, 0.47, 0.48), kind=FALLS, lift=0.08)
    # Follow the actual meshed terrain, not the higher-resolution mathematical
    # heightfield: a winding road crossing a coarse terrain cell otherwise
    # disappears under an edge of that triangle. The ribbon shares mesh grade.
    tangent = np.gradient(ROAD, axis=0)
    tangent /= np.linalg.norm(tangent, axis=1, keepdims=True)
    side = np.stack([-tangent[:, 1], tangent[:, 0]], 1)
    ribbon = []
    for offset in (3.75, 0, -3.75):
        xy = ROAD + side * offset
        z = -c.sounding(xy[:, 0], xy[:, 1], 0) + .64
        ribbon.append(np.column_stack([xy, z]))
    g = np.stack(ribbon)
    c.surface(g[::-1], (0.30, 0.29, 0.27), PAVING, uv=g[::-1][..., :2])
    # The gate is cut into the cliff: the facade's scale is explicitly in metres.
    front(c)
    ravenhill(c)
    hidden_door(c, level)
    c.spread(1780, (-1500, 1500, -1400, 900), lambda x, y: rdist(x, y) > 17 and pdist(x, y) > 7 and c.at(x, y) < 330 and not (abs(x) < 140 and -140 < y < 90) and trackdist(x, y) > 12 and math.hypot(x - BAY[0], y - BAY[1]) > 40 and math.hypot(x + 565, y + 78) > 46 and noise(x, y, 120) > 0.02, (3.4, 6.4), 0.8)
    halls(c)
    spring_chamber(c)
    hoard(c)
    c.reach = 20
    return c


def front(c):
    """Deep gate vault and a massive hewn facade, half-engulfed by the mountain."""
    z, y = 11.3, 4.0
    # The deep passage shares one opening with the stream and stone-paved road.
    # It is deliberately dark at the rear; the detached cutaway interiors are not
    # spatially accurate tunnels through this heightfield.
    c.arch(0, y + 3, -math.pi / 2, 44, 53, 31, 78, 65, z - 5, DRESSED, door=None, sides=18)
    c.arch(0, y + 25, -math.pi / 2, 37, 47, 16, 58, 57, z - 5, np.asarray(DRESSED) * .58, door=(0.006, 0.008, 0.008), sides=16)
    # Broad angular courses trace the arch. Individual stones and iron trim
    # remain legible near the gate, avoiding oversized ornamental watch-towers.
    for k, (wide, top, depth) in enumerate(((130, 65, 17), (112, 72, 15), (94, 79, 11))):
        c.box(0, y + 8, 0, wide, depth, z + top - 7, z + top, np.asarray(DRESSED) * (1 - .035 * k), ASHLAR)
    for side in (-1, 1):
        for x, w, top in ((34, 19, 73), (53, 18, 63), (71, 19, 48), (88, 19, 33)):
            x *= side
            face = y - 13 + .15 * abs(x)
            c.box(x, face + 15, 0, w, 39, z - 8, z + top, np.asarray(DRESSED) * (.91 + .06 * c.noise(x, face, 40)), ASHLAR, taper=.80)
            c.box(x, face + 12, 0, w * 1.1, 34, z - 8, z + 8, DRESSED, ASHLAR)
            for h in (top - 6, top - 2):
                c.box(x, face + 17, 0, w * 1.08, 35, z + h - 1.1, z + h, np.asarray(DRESSED) * 1.06, ASHLAR)
            c.box(x, face + 8, 0, w * .45, 19, z + 8, z + top - 7, np.asarray(DRESSED) * .88, ASHLAR, taper=.75)
            # Recessed square relief framed by bevel-like stepped stone courses.
            for h in np.arange(13, top - 10, 13):
                # Follow the front of the tapered stone buttress: the rear
                # half of each relief enters the pier, rather than floating.
                fy = face - 4.5 + 19.5 * .20 * ((h + 8) / (top + 8))
                c.box(x, fy, 0, w * .63, 1.6, z + h, z + h + .85, np.asarray(DRESSED) * 1.08, ASHLAR)
                c.box(x, fy - .35, 0, w * .28, 1.2, z + h + 1, z + h + 4.2, np.asarray(DRESSED) * .84, BASALT)
                c.box(x, fy - .9, 0, w * .12, .4, z + h + 1.9, z + h + 3.3, BRONZE, METAL)
        # Carved geometric reliefs, not copied statues or a film facade. Recessed
        # bronze strips accent the stone without making the frontage a castle.
        for k in range(8):
            x = side * (28.5 + 2.4 * (k % 2))
            c.box(x, y - 13, 0, 2.1, .55, z + 5 + 5.1 * k, z + 8.5 + 5.1 * k, BRONZE, METAL)
        c.box(side * 12, y - 7, 0, 10.0, 32, z - 7, z + 8.5, (0.30, 0.29, 0.27), ASHLAR, top_kind=PAVING)
        # A low parapet protects the paved walkway beside the torrent.
        c.box(side * 6.1, y - 8, 0, 0.8, 35, z + 8, z + 9.6, DRESSED, ASHLAR)
        for loc in (8.2, 17.0):
            lamp(c, side * loc, y - 13, z + 8.6)
        # Humans at a reconstructed standing eye give a metre-scale cue.
        for k in range(3):
            u, v = side * (11 + 1.8 * k), -8 - 2.7 * k
            dwarf(c, u, v, z + 8.6, math.pi / 2 + side * .18, c.rng)
    # A diamond and repeated geometric stone ribs are an interpretive dwarf motif.
    c.box(0, y - 13, 0, 13.0, .8, z + 52, z + 62, GREEN, METAL)
    c.quads([(-4.8, y - 13.46, z + 57), (0, y - 13.46, z + 52.3),
             (4.8, y - 13.46, z + 57), (0, y - 13.46, z + 61.7)], BRONZE, METAL)
    for a in (math.pi / 4, 3 * math.pi / 4):
        x, h = math.cos(a) * 3, z + 57 + math.sin(a) * 3
        c.tube([(-x, y - 13.55, 2 * (z + 57) - h), (x, y - 13.55, h)], .17, GREEN, METAL, 4, flat=True)
    # A voussoir ring stands a palm-width forward of the actual arch wall.
    # The blocks are cut stone, not thin decorative marks drawn on a facade.
    for k in range(20):
        a, b = math.pi * k / 20 + .006, math.pi * (k + 1) / 20 - .006
        at = lambda r, theta, d: (r * math.cos(theta), y - d, z + 26 + r * math.sin(theta))
        verts = [(22.1, a), (25.8, a), (25.8, b), (22.1, b)]
        f = [at(r, theta, 13.9) for r, theta in verts]
        back = [at(r, theta, 12.3) for r, theta in verts]
        stone = c.tint(DRESSED, .10)
        c.quads(f, stone, ASHLAR)
        for i in range(4):
            j = (i + 1) % 4
            c.quads([f[j], f[i], back[i], back[j]], np.asarray(stone) * .95, ASHLAR)
    for side in (-1, 1):
        for k in range(7):
            c.box(side * 23.95, y - 13.15, 0, 3.7, 1.6, z - 5 + k * 4.45 + .08, z - 5 + (k + 1) * 4.45 - .04, c.tint(DRESSED, .08), ASHLAR)
    # Talus skirts join stonework to the rocky banks, with local boulders at
    # the torrent rather than a uniformly planted approach.
    from_river, from_road = nearest([RIVER]), nearest([ROAD])
    for _ in range(150):
        x, v = c.rng.uniform(-180, 180), c.rng.uniform(-220, 40)
        if from_river(x, v) > 4.8 and from_road(x, v) > 6.5 and not (abs(x) < 92 and v > -26):
            c.boulder(x, v, c.rng.uniform(1.1, 4.6), color=c.tint(GRANITE, .10))
    for i in range(24):
        k = c.rng.integers(14, 48)
        x, v = RIVER[k]
        x += c.rng.choice([-1, 1]) * c.rng.uniform(3.5, 6.2)
        if from_road(x, v) > 4.9:
            c.boulder(x, v, c.rng.uniform(0.9, 2.4), z=stream_level(v) - .6, color=GRANITE)

def ravenhill(c):
    """The guard-post at the end of the south-western spur: a watch-tower, a court and the stair up to it."""
    a = -math.pi / 2 - math.pi / 6
    x, y = polar(1130, a, *PEAK)
    z = c.at(x, y)
    stone = np.asarray(DRESSED) * 0.9
    c.lathe(x, y, [(24, z - 26), (22, z + 2), (21, z + 2.6), (0, z + 2.6)], stone, ASHLAR, 12, flat=True)
    rim = np.array([polar(21, b, x, y) for b in np.linspace(a + 0.3, a + TAU - 0.3, 25)])
    c.wall(rim, z, z + 6, 1.8, stone, merlons=2.6, tall=1.2)
    for b in (a + 0.36, a - 0.36):
        c.tower(*polar(21, b, x, y), z - 8, 3.6, 20, stone, sides=8, windows=1)
    c.tower(*polar(-7, a, x, y), z + 1, 6.5, 26, stone, sides=10, windows=2)
    c.house(*polar(11, a + 1.7, x, y), a + 0.2, 14, 7.5, z + 2.6, 4, 4.4, SLATE, DRESSED, ASHLAR, chimney=1)
    c.house(*polar(11, a - 1.7, x, y), a - 0.2, 11, 6.5, z + 2.6, 3.6, 4, SLATE, DRESSED, ASHLAR)
    # The beacon for the ravens' hill and the bell that rang for war.
    c.lathe(*polar(8, a, x, y), [(1.6, z + 2.6), (1.2, z + 4.6), (2.0, z + 5.2), (1.8, z + 5.2), (0, z + 4.9)], (0.16, 0.14, 0.12), METAL, 10)
    c.flame(*polar(8, a, x, y), z + 5.5, 3.2)
    way = [polar(d, a + 0.5 * math.sin(d / 23) / max(1, d / 30), x, y) for d in np.arange(24, 130, 4.0)]
    for p, q in zip(way, way[1:]):
        m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        h = c.at(*m)
        c.box(*m, math.atan2(q[1] - p[1], q[0] - p[0]), 4.4, 4, h - 2, h + 0.5, (0.36, 0.34, 0.30), ASHLAR, top_kind=PAVING)


def hidden_door(c, level):
    """The bay with its smooth wall, the grey stone and the thrush, and the camp far below."""
    rng = c.rng
    put = lambda p, q: polar(q, OUT + math.pi / 2, *polar(p, OUT, *BAY))
    grey = (0.27, 0.262, 0.25)
    us, hs = np.linspace(-20, 20, 101), np.linspace(-2, 34, 91)
    U, H = np.meshgrid(us, hs)
    rough = smooth(4.6, 9.5, np.hypot(U, (H - 2.6) * 0.95) + 1.5 * c.noise(U, H + 70, 5) + 0.7 * c.noise(U + 30, H, 2.2))
    P = -5.4 + rough * (1.5 + 2.4 * c.noise(U + 40, H, 8) + 1.1 * c.noise(U, H + 200, 3.4)) - 0.25 * np.maximum(0, H - 12) + 0.11 * np.maximum(0, np.abs(U) - 9) ** 2
    X = BAY[0] + P * math.cos(OUT) - U * math.sin(OUT)
    Y = BAY[1] + P * math.sin(OUT) + U * math.cos(OUT)
    # Geometry is smooth near the door but the same stone continues outward;
    # don't create a stark patch of plaster or a bright synthetic threshold.
    tone = np.asarray(grey) * (1 + .07 * rough * c.noise(U, H, 6))[..., None]
    c.surface(np.stack([X, Y, level + H], 2), tone, ROCK)
    # Five feet high (about 1.52m); Tolkien gives a relative width.
    c.quads([(*put(-5.15, -1.35), level + .06), (*put(-5.15, 1.35), level + .06),
             (*put(-5.15, 1.35), level + 1.59), (*put(-5.15, -1.35), level + 1.59)], (0.009, .009, .01), PLASTER)
    c.box(*put(-4.2, 1.6), OUT - 0.25, 2.5, 0.3, level + .06, level + 1.59, grey, ROCK)
    x, y = put(3, -2.5)
    c.boulder(x, y, 0.95, level + 0.35, (0.40, 0.395, 0.385))
    c.blob(x, y, level + 1.35, 0.15, (0.05, 0.045, 0.04), PLASTER, 0.9, 0.05, 3, 6)
    c.blob(*polar(0.13, OUT, x, y), level + 1.5, 0.08, (0.05, 0.045, 0.04), PLASTER, 1, 0.05, 2, 5)
    for _ in range(26):
        # Snail shells round the stone.
        u, v = x + rng.normal(0, 0.8), y + rng.normal(0, 0.8)
        c.blob(u, v, c.at(u, v) + 0.04, 0.07, (0.42, 0.32, 0.18), PLASTER, 0.8, 0.1, 2, 5, base=0)
    # Packs, a coil of rope and a small fire of the travellers.
    for p, q in ((-3, 7), (-4.4, 8.3), (-2.2, 9)):
        c.blob(*put(p, q), level + 0.3, 0.55, c.tint((0.22, 0.15, 0.08), 0.2), PLASTER, 0.9, 0.15, 3, 7, base=-0.5)
    c.lathe(*put(0.5, 8), [(0.5, level + 0.1), (0.62, level + 0.25), (0.5, level + 0.4), (0.3, level + 0.25)], (0.42, 0.34, 0.2), TIMBER, 12)
    for _ in range(60):
        x, y = put(rng.uniform(-30, 180), rng.uniform(-110, 110))
        if gap(x, y, PATH)[0] > 7 and math.hypot(x - BAY[0], y - BAY[1]) > 25:
            c.boulder(x, y, rng.uniform(1, 3.6), color=grey)
    # The camp at the foot of the path.
    for k in range(5):
        x, y = put(372 + 7 * math.cos(k * 1.3), 40 + 11 * math.sin(k * 1.3))
        c.house(x, y, k * 1.3, 4.6, 3.2, c.at(x, y), 0.3, 2.2, c.tint((0.42, 0.37, 0.27)), (0.4, 0.35, 0.26), PLASTER, PLASTER, windows=False, door=False, chimney=0, eaves=0.1, sunk=0.5)
    c.road(PATH[:-3], 2.2, (0.31, 0.28, 0.23), GRASS, lift=0.3)


def hall_pillar(c, x, y, z, h, r):
    """Bevelled square stone piers hewn in distinct stepped sections."""
    stone = np.asarray(GREEN)
    for k, size in enumerate((3.7, 3.2, 2.8)):
        c.box(x, y, 0, r * size, r * size, z + k * .55, z + (k + 1) * .55, stone * (1 - .07 * k), BASALT)
    # One core with flat eight-sided chamfers. The face-centred grooves are
    # geometry, not a sampled film ornament.
    c.lathe(x, y, [(r * 1.48, z + 1.6), (r * 1.35, z + 2.4), (r * 1.12, z + 3.8),
                   (r * .95, z + h - 5.2), (r * 1.26, z + h - 4.1)], stone, BASALT, 8, flat=True, turn=math.pi / 8)
    for a in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
        qx, qy = polar(r * 1.05, a, x, y)
        c.box(qx, qy, a, .42, .63, z + 4.1, z + h - 5.1, stone * .70, BASALT, taper=.80)
        c.box(qx, qy, a, .46, .95, z + 3.8, z + 4.4, BRONZE, METAL)
    for k, wide in enumerate((2.7, 3.0, 3.6)):
        c.box(x, y, 0, r * wide, r * wide, z + h - 4.5 + k * 1.5, z + h - 3 + k * 1.5, stone * (1.14 + .04 * k), BASALT)


def halls(c):
    """The Great Chamber of Thror: ranks of green pillars and a throne on a stepped dais."""
    x, y = HALL
    c.room(x, y, 96, 190, 0, 44, (0.11, 0.135, 0.13), (0.17, 0.18, 0.17), BASALT)
    c.box(x, y, 0, 13, 188, -1, 0.08, (0.30, 0.285, 0.24), PAVING)
    # Geometrically patterned paving, narrow metal inlay and recessed side courts
    # establish a believable circulation route and human scale before the dais.
    for side in (-1, 1):
        c.box(x + side * 6.6, y, 0, .38, 188, .04, .12, BRONZE, METAL)
        for v in np.arange(-87, 62, 10.5):
            c.box(x + side * 8.0, y + v, math.pi / 4, 1.6, 1.6, .08, .15, GREEN, BASALT)
        for v in np.arange(-72, 61, 24):
            for u in (10.4, 25.5):
                # Feast tables, low benches, and manageable utensils distinguish
                # the known council and feasting function from an empty throne room.
                tx, ty = x + side * u, y + v
                c.box(tx, ty, math.pi / 2, 11.4, 2.1, .92, 1.15, (0.16, .10, .066), TIMBER)
                for s in (-1, 1):
                    c.box(tx, ty + s * 4.6, 0, 1.65, .65, 0, .92, (0.13, .08, .05), TIMBER)
                    c.box(tx + s * 1.85, ty, math.pi / 2, 10.6, .55, .35, .57, (0.17, .105, .063), TIMBER)
                for i in range(5):
                    c.lathe(tx + c.rng.uniform(-.5, .5), ty + (i - 2) * 1.8, [(0.18, 1.15), (0.13, 1.22), (.2, 1.38), (0, 1.38)], (.37, .27, .13), METAL, 6)
    for v in (-61, -28, 8, 54):
        dwarf(c, x + c.rng.choice([-1, 1]) * c.rng.uniform(3.0, 5.0), y + v, .10, math.pi / 2, c.rng)

    vs = np.linspace(-78, 78, 9)
    gold = (0.62, 0.42, 0.13)
    for v in vs:
        for u in (-34, -16, 16, 34):
            hall_pillar(c, x + u, y + v, 0, 35, 2.4)
        for a, b in ((-34, -16), (-16, 16), (16, 34)):
            c.rib((x + a, y + v), (x + b, y + v), 35, 8 if b - a > 20 else 6, 0.9, np.asarray(GREEN) * 1.2, BASALT)
    for u in (-16, 16):
        for v, w in zip(vs, vs[1:]):
            c.rib((x + u, y + v), (x + u, y + w), 35, 6, 0.9, np.asarray(GREEN) * 1.2, BASALT)
    # The rock canopy is visible from within and in perspective, but the
    # central nave remains open at the south so the cutaway/orbit can still
    # reveal the known room. The front ground station has an unobstructed ray.
    for side in (-1, 1):
        for u0, u1 in ((16, 34), (34, 47.9)):
            u = np.linspace(u0, u1, 9)
            for lo, hi in zip(vs[:-1], vs[1:]):
                v = np.linspace(lo, hi, 7)
                U, V = np.meshgrid(u, v)
                H = 35 + 7 * np.sin(math.pi * (U - u0) / (u1 - u0)) * np.sin(math.pi * (V - lo) / (hi - lo))
                g = np.stack([x + side * U, y + V, H], 2)
                # The underside faces downwards; no solid roof appears above the cutaway.
                c.surface(g[:, ::-1] if side > 0 else g, (0.12, .14, .135), BASALT)
    for s in (-1, 1):
        for h in (7, 33):
            c.box(x + s * 47.6, y, 0, 0.6, 189, h, h + 0.9, gold, METAL)
        for v in np.linspace(-68, 68, 8):
            c.window(x + s * 47.8, y + v, 0, math.pi if s > 0 else 0, 6, 14, color=(0.014, 0.015, 0.015), frame=0.6, out=0.3)
            c.box(x + s * 47.2, y + v + 8.7, 0, 0.12, 4.4, 9, 27, ((0.05, 0.10, 0.22), (0.26, 0.05, 0.04), (0.06, 0.16, 0.10))[round(v) % 3], PLASTER)
    top = y + 72
    for k in range(6):
        s = 30 - 4.4 * k
        c.lathe(x, top, [(s / 2 + 2, 0.7 * k), (s / 2 + 2, 0.7 * (k + 1)), (0, 0.7 * (k + 1))], np.asarray(GREEN) * (1 + 0.12 * k), BASALT, 8, flat=True, turn=math.pi / 8)
    z = 4.2
    # The throne: a tall stepped back of stone, a seat and gilded arms.
    for k, (w, h) in enumerate(((7, 5.5), (4.6, 8), (2.4, 11.5))):
        c.box(x, top + 2.6, 0, w, 1.4 + 0.3 * k, z, z + h, np.asarray(GREEN) * 1.5, BASALT)
        c.box(x, top + 2.6, 0, w + 0.4, 1.8 + 0.3 * k, z + h - 0.5, z + h, gold, METAL)
    c.box(x, top + 0.4, 0, 3.4, 3, z, z + 0.9, np.asarray(GREEN) * 1.5, BASALT)
    for s in (-1, 1):
        c.box(x + s * 2.1, top + 0.4, 0, 0.8, 3.2, z, z + 2.9, gold, METAL)
        lamp(c, x + s * 9, top - 13, 0)
    c.window(x, y - 94.8, 0, math.pi / 2, 15, 27, color=(0.10, 0.12, 0.12), frame=1, out=0.4)
    c.window(x, y + 94.8, 0, -math.pi / 2, 10, 20, color=(0.014, 0.015, 0.015), frame=1, out=0.4)
    # Tall bronze door flanked by carved panels on the rear rock wall, with a
    # shaded stone header instead of an isolated chair silhouetted in a black hole.
    for side in (-1, 1):
        for k in range(2):
            px = x + side * (9 + 7.2 * k)
            c.box(px, y + 94.2, 0, 5.8, .7, 4, 27, np.asarray(GREEN) * .75, BASALT)
            for z0 in (7.0, 18.5):
                c.box(px, y + 93.75, 0, 2.3, .35, z0, z0 + .6, BRONZE, METAL)
    for v in (-56, -20, 16, 52):
        for side in (-1, 1):
            lamp(c, x + side * 6.9, y + v, .1)
    for v in (vs[:-1] + vs[1:])[::2] / 2:
        for s in (-1, 1):
            lamp(c, x + s * 24, y + v, 0)


def spring_chamber(c):
    """Birth of Running River beneath the mountain; Chapter 13, interpretive cross section."""
    x, y = 0.0, 2650.0
    rock = np.asarray(GRANITE) * .62
    c.room(x, y, 48, 74, -5, 31, rock, (0.16, .17, .17), ROCK)
    # A channel carved straight and deep beside the broad stone road.
    # A small chamber drawn next to the council hall, not a surveyed connection.
    c.box(x - 12, y, 0, 15.5, 74, -5, 0, DRESSED, ASHLAR, top_kind=PAVING)
    c.box(x + 13, y, 0, 17.5, 74, -5, 0, DRESSED, ASHLAR, top_kind=PAVING)
    c.box(x - 4.8, y, 0, 1.0, 72, -5, .6, DRESSED, ASHLAR)
    c.box(x + 4.8, y, 0, 1.0, 72, -5, .6, DRESSED, ASHLAR)
    # Dark cavity in the rock; rough sill, white water at the birth of the river.
    c.arch(x, y + 34, -math.pi / 2, 12, 13.3, 7.0, 28, 21, -4, rock, ROCK, door=(.008, .009, .009), sides=14)
    # c.river consults the outside terrain to shade water; this detached hall
    # uses a flat, explicitly marked water surface with depth in metres.
    xx = np.linspace(-4.1, 4.1, 9)
    yy = np.linspace(y - 36, y + 33, 25)
    X, Y = np.meshgrid(xx, yy)
    surface = np.stack([X, Y, -2.0 + .6 * (Y - y) / 36], 2)
    c.surface(surface, (0.047, .092, .107), WATER, uv=surface[..., :2], mark=depth_mark(np.full(X.shape, 2.4)))
    c.surface(surface[-6:] + (0, 0, .03), (.42, .45, .44), FALLS, uv=surface[-6:, :, :2], mark=foam_mark(np.broadcast_to(1 - (xx / 4.2)**2, surface[-6:].shape[:2])))
    for side in (-1, 1):
        for v in (-26, -7, 12, 28):
            u = x + side * 20.0
            hall_pillar(c, u, y + v, 0, 24, 1.4)
            lamp(c, x + side * 7.6, y + v, 0)
        for v in (-20, 10):
            dwarf(c, x + side * 10, y + v, .05, math.pi / 2, c.rng)
    for v in (-26, -7, 12, 28):
        c.rib((x - 20, y + v), (x + 20, y + v), 24, 7, .75, rock, ROCK, 11)

def hoard(c):
    """Gold beyond count over the floor of the lowest hall, with the Arkenstone upon it."""
    x, y = HOARD
    noise, rng = c.noise, c.rng
    c.room(x, y, 120, 92, 0, 38, (0.16, 0.15, 0.135), (0.17, 0.16, 0.14), BASALT)
    heap = lambda u, v: 13 * np.exp(-(((u + 8) / 27) ** 2 + ((v - 6) / 20) ** 2)) + 8 * np.exp(-(((u - 30) / 16) ** 2 + ((v + 14) / 18) ** 2)) + 6 * np.exp(-(((u + 40) / 13) ** 2 + ((v + 20) / 15) ** 2)) + 1.1 * noise(u + 900, v, 9) + 0.5 * noise(u, v, 3.2) - 1.3
    us, vs = np.linspace(-59.5, 59.5, 80), np.linspace(-45.5, 45.5, 62)
    U, V = np.meshgrid(us, vs)
    H = heap(U, V)
    g = np.stack([x + U, y + V, H], 2)
    tone = (0.72, 0.45, 0.12) * (0.75 + 0.5 * rng.random(H.shape))[..., None]
    c.surface(g, tone, METAL)
    for u in (-40, -13, 14, 41):
        for v in (-30, 30):
            pillar(c, x + u, y + v, 0, 30, 2.6, (0.17, 0.155, 0.13))
        c.rib((x + u, y - 30), (x + u, y + 30), 30, 9, 1.0, (0.18, 0.165, 0.14), BASALT, 13)
    gems = ((0.55, 0.04, 0.04), (0.04, 0.32, 0.14), (0.05, 0.12, 0.50), (0.75, 0.75, 0.80))
    for _ in range(1500):
        u, v = rng.uniform(-56, 56), rng.uniform(-43, 43)
        h = float(heap(u, v))
        if h < 0.1:
            continue
        s = rng.uniform(0.14, 0.42)
        pick = rng.random()
        if pick < 0.5:
            c.lathe(x + u, y + v, [(s, h - 0.05), (s, h + 0.10), (0, h + 0.10)], (0.80, 0.54, 0.16), METAL, 6, flat=True)
        elif pick < 0.68:
            c.lathe(x + u, y + v, [(s * 0.7, h), (s * 0.2, h + s * 0.5), (s * 0.3, h + s), (s, h + s * 2), (s * 0.8, h + s * 2), (0, h + s * 1.2)], (0.78, 0.52, 0.17) if pick < 0.6 else (0.62, 0.62, 0.62), METAL, 7)
        elif pick < 0.86:
            c.blob(x + u, y + v, h + s * 0.3, s * 0.7, gems[rng.integers(4)], METAL, 1, 0.1, 2, 5, base=-0.8)
        elif pick < 0.95:
            a = rng.uniform(0, TAU)
            c.tube([(x + u, y + v, h - 0.2), (*polar(1.2, a, x + u, y + v), h + rng.uniform(0.6, 2))], 0.07, (0.55, 0.56, 0.58), METAL, 4, 0.02)
        else:
            c.box(x + u, y + v, rng.uniform(0, 3), 1.8, 1.1, h - 0.3, h + 0.8, (0.17, 0.10, 0.05), TIMBER)
    for _ in range(8):
        # Mail and shields hang between the pillars.
        u, v = rng.uniform(-50, 50), rng.choice([-1, 1]) * 41
        c.lathe(x + u, y + v, [(1.6, 7), (1.6, 7.2)], (0.4, 0.3, 0.12), METAL, 8)
    p = (-8, 6)
    h = float(heap(*p))
    c.blob(x + p[0], y + p[1], h + 0.55, 0.75, (0.80, 0.90, 1.0), GLOW, 1.1, 0.12, 4, 8, base=-0.9)
    c.window(x - 59.6, y, 0, 0, 7, 14, color=(0.014, 0.013, 0.012), frame=0.8, out=0.3)
    for u, v in ((-52, 38), (52, 38), (-52, -38), (52, -38)):
        lamp(c, x + u, y + v, max(0, float(heap(u, v))))
