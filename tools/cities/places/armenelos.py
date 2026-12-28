"""Armenelos the Golden, the city of the Kings of Numenor, in the days before the temple.

Akallabeth and Unfinished Tales, part II, chapter 1. A hill not far from the Meneltarma, the tower and
the citadel of Elros upon it, Nimloth in the courts of the King; the mountain with its five ridges,
the winding road from the southwestern root to the northern lip of the flat hollow summit; Noirinan between
the two southern roots, with the royal tombs and the source of Siril; the eastern road to Romenna.
The valley profile, tomb entrances, stream course, and mountain dimensions are reconstructed. The walls,
terraces, streets, statues and roofs are ours, and the mountain stands nearer than it should.
The Temple stands apart, as it was in the last years: a circle five hundred feet across, walls fifty
feet thick and five hundred high, a dome of silver gone black, a louver with a great smoke.
"""

import math

import numpy as np

import arnor
import elven
from kit import *
from lamps import beast, cart, crowd, eagle, fountain, guard, rider, stall

STONE_ = (0.66, 0.64, 0.585)
PALE_ = (0.71, 0.69, 0.635)
GOLD = (0.50, 0.345, 0.095)
BLUE_ = (0.085, 0.15, 0.225)
ROOFS = (GOLD, BLUE_, (0.36, 0.215, 0.12), (0.42, 0.28, 0.11))
PAVE = (0.55, 0.53, 0.47)
MOUNT = (-1420.0, 330.0)
# Terraces from the eastern gate up to the house of the King: west and east edge, southern and northern half, level.
TERRACES = (
    (285.0, 420.0, 236.0, 214.0, 18.0),
    (150.0, 285.0, 226.0, 200.0, 38.0),
    (24.0, 150.0, 196.0, 186.0, 60.0),
    (-104.0, 24.0, 162.0, 168.0, 84.0),
    (-268.0, -104.0, 134.0, 150.0, 112.0),
)
AVENUE = 13.0


def winding():
    """The road that winds up the Meneltarma."""
    t = np.linspace(0, 1, 700)
    a, r = -0.7 * math.pi - t * 4.8 * math.pi, 640 - 545 * t**0.8
    # The approach runs on the southwestern root before the spiral begins.
    a = np.r_[np.full(60, a[0]), a]
    r = np.r_[np.linspace(1040, r[0], 60, endpoint=False), r]
    return np.column_stack([MOUNT[0] + r * np.cos(a), MOUNT[1] + r * np.sin(a)])


MOUNTAIN_WAY = winding()
# The headwater winds south between the two southern roots. Only these relationships
# are recorded, not the exact bends or the size and placement of each tomb.
SIRIL_BENDS = np.array([(-1420, -125), (-1433, -205), (-1412, -300), (-1441, -425),
                  (-1418, -550), (-1450, -715), (-1415, -940), (-1455, -1240), (-1410, -1770)], float)
SIRIL = spline(SIRIL_BENDS, 36)
TOMBS = ((-1540, -215, -0.48), (-1538, -250, -0.55), (-1310, -235, math.pi + 0.52),
         (-1310, -275, math.pi + 0.58))


def rim():
    """The outline of the terraced city, counter-clockwise from the south-eastern corner."""
    south = [p for x0, x1, s, _, _ in TERRACES for p in ((x1, -s), (x0, -s))]
    north = [p for x0, x1, _, n, _ in TERRACES for p in ((x1, n), (x0, n))]
    return np.array([*north, *south[::-1], north[0]], float)


RIM = rim()


def crest(x):
    """The level of the terrace at an easting."""
    z = np.full(np.shape(x), TERRACES[0][4])
    for (_, edge, _, _, high), (*_, low) in zip(TERRACES[1:], TERRACES):
        z = z + (high - low) * smooth(edge + 2, edge - 2, x)
    return z


def build():
    c = City(3262)
    c.proud = 0.12
    noise, rng = c.noise, c.rng

    def land(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        out = np.where(inside(x, y, RIM), 0, gap(x, y, RIM)[0])
        z = 6 + 11 * noise.soft(x, y, 240) * smooth(20, 200, out)
        # The Meneltarma: long roots in five ridges, a steep cone and a flat hollow top.
        u, v = x - MOUNT[0], y - MOUNT[1]
        d, a = np.hypot(u, v), np.arctan2(v, u)
        ridge = 0.5 + 0.5 * np.cos(5 * (a + 0.3 * math.pi) + 0.25 * noise(x, y, 400))
        root = 118 * smooth(1220, 310, d) * smooth(230, 560, d) * ridge**1.6
        cone = 620 * np.clip(1 - (d - 78) / 730, 0, 1) ** 2.3
        wild = noise.broken(x, y, 210, 5)
        z = z + root + cone * (0.86 + 0.14 * smooth(500, 90, d)) + smooth(90, 210, d) * smooth(720, 330, d) * 52 * (wild - 0.4)
        z = np.minimum(z, 612 + 6 * wild)
        z = np.where(d < 104, z + (610 - 6 * smooth(80, 20, d) - z) * smooth(104, 84, d), z)
        # A continuous south-facing valley opens between the two southern ridges.
        off, along = gap(x, y, SIRIL)
        valley = smooth(95, 14, off) * smooth(0, -120, y)
        bed = 3 + 48 * np.exp(-15 * along) + 5 * smooth(10, 30, off)
        z += (bed - z) * valley
        # The hill of the city falls in rough banks under its walls.
        top = crest(x)
        reach = 16 + 1.15 * (top - 6) * (1 + 0.35 * noise(x, y, 70))
        bank = top + 5 * (noise.broken(x, y, 55, 3) - 0.4) * smooth(5, 26, out)
        return bank + (z - bank) * smooth(3, reach, out)

    # The road up the Meneltarma is cut into the slope and never goes down.
    radius = np.hypot(*(MOUNTAIN_WAY - MOUNT).T)
    angle = np.linspace(0, TAU, 24, endpoint=False)
    surrounding = land(MOUNT[0] + radius[:, None] * np.cos(angle),
                       MOUNT[1] + radius[:, None] * np.sin(angle))
    profile = np.mean(surrounding, axis=1)
    approach = smooth(575, 800, radius)
    profile += (land(*MOUNTAIN_WAY.T) - profile) * approach
    climb = np.column_stack([MOUNTAIN_WAY, np.maximum.accumulate(profile)])
    climb[:, 2] = np.convolve(np.pad(climb[:, 2], 12, "edge"), np.ones(25) / 25, "valid")
    tomb_bases = [float(land(*polar(5, a, x, y))) for x, y, a in TOMBS]

    def height(x, y):
        z = np.array(land(x, y))
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        near = np.hypot(x - MOUNT[0], y - MOUNT[1]) < 1070
        p = np.column_stack([x[near], y[near]])
        off, level_ = np.empty(len(p)), np.empty(len(p))
        for i in range(0, len(p), 4000):
            d = np.hypot(p[i : i + 4000, 0, None] - climb[:, 0], p[i : i + 4000, 1, None] - climb[:, 1])
            k = d.argmin(1)
            off[i : i + 4000], level_[i : i + 4000] = d[np.arange(len(k)), k], climb[k, 2]
        road_width = 26 + 0.055 * np.hypot(p[:, 0] - MOUNT[0], p[:, 1] - MOUNT[1])
        z[near] += (level_ - z[near]) * smooth(road_width, 9, off)
        # The doorways are set into natural-looking rock mounds, not freestanding mausoleums.
        for (tx, ty, a), base in zip(TOMBS, tomb_bases):
            u = (x - tx) * math.cos(a) + (y - ty) * math.sin(a)
            v = -(x - tx) * math.sin(a) + (y - ty) * math.cos(a)
            mound = smooth(24, 2, np.hypot((u + 13) / 1.1, v)) * smooth(-2, -7, u)
            z += (np.maximum(z, base + 15) - z) * mound
            front = smooth(17, 8, np.abs(v)) * smooth(-6, -2, u) * smooth(22, 7, u)
            z += (base - z) * front
        return z

    def extra(x, y, z, slope):
        within = inside(x, y, RIM)
        yield within * 1.0, PAVE, PAVING
        yield within * (x < 20) * (x > -100) * (np.abs(y) > 20) * 1.0, (0.13, 0.20, 0.06), GRASS
        r = gap(x, y, RIM)[0]
        far = np.hypot(x - MOUNT[0], y - MOUNT[1])
        farm = (~within) * smooth(110, 170, r) * smooth(1050, 1150, far) * smooth(0.22, 0.12, slope) * smooth(-0.25, 0.0, noise(x, y, 330))
        stream = gap(x, y, SIRIL)[0]
        yield 0.80 * smooth(37, 5, stream), (0.105, 0.19, 0.07), GRASS
        yield 0.85 * farm, (0.29, 0.255, 0.085), GRASS
        yield 0.9 * farm * smooth(0.25, 0.4, noise(x + 900, y, 120)), (0.22, 0.17, 0.085), SOIL

    left = np.concatenate([np.arange(-3300, -2300, 95), np.arange(-2300, -2060, 40), np.arange(-2060, -1580, 14), np.arange(-1580, -1260, 6), np.arange(-1260, -780, 14), np.arange(-780, -390, 13)])
    xs = np.concatenate([left, np.arange(-390, 541, 6.8), np.arange(560, 800, 26), np.arange(800, 1900, 70)])
    fine = np.arange(-330, 331, 6.8)
    south = np.concatenate([np.arange(340, 1000, 18), np.arange(1000, 1900, 70)])
    north = np.concatenate([np.arange(340, 960, 14), np.arange(960, 1900, 60)])
    c.ground(xs, np.concatenate([-south[::-1], fine, north]), height, c.land((0.150, 0.215, 0.065), (0.37, 0.36, 0.335), extra=extra, steep=(0.75, 1.15)))

    streets = []
    for x0, x1, s, n, z in TERRACES[:3]:
        for lo, hi in ((-s + 12, -AVENUE - 4), (AVENUE + 4, n - 12)):
            for x in (x0 + 30, x1 - 34):
                streets.append(np.array([(x, lo), (x, hi)]))
            middle = (lo + hi) / 2
            streets.append(np.array([(x0 + 12, middle), (x1 - 12, middle)]))
    for line in streets:
        c.road(dense(line, 6), 7, (0.62, 0.60, 0.53), lift=0.3)
    placed = terraces(c) + gardens(c)
    palace(c)

    def ok(x, y, half):
        if abs(y) < AVENUE + half + 5:
            return False
        return any(x0 + 9 + half < x < x1 - 7 - half and -s + 9 + half < y < n - 9 - half for x0, x1, s, n, _ in TERRACES[:3])

    def home(x, y, a, l, w):
        z = c.at(x, y)
        roof = ROOFS[rng.choice(4, p=(0.42, 0.18, 0.2, 0.2))]
        wall = np.asarray(PALE_) * rng.uniform(0.9, 1.06)
        h = rng.uniform(7, 13)
        c.house(x, y, a, l, w, z, h, w * 0.5, roof, wall, ASHLAR, hip=0.7 if rng.random() < 0.45 else 0, eaves=0.6, chimney=0, sunk=6)
        if rng.random() < 0.14:
            arnor.cap(c, *polar(l * 0.32, a, x, y), z + h + w * 0.3, 2.0, roof, 2.4, mark=False)

    c.settle(streets, ok, home, size=(11, 18), aspect=(0.58, 0.74), setback=4.4, spacing=(0.6, 4), skip=0.05, placed=placed)
    free = lambda x, y: ok(x, y, 2) and min(gap(x, y, s)[0] for s in streets) > 5 and all(math.hypot(x - u, y - v) > m + 2 for u, v, m in placed)
    c.spread(420, (24, 420, -236, 214), free, (2, 3.8), 0.15, color=(0.12, 0.17, 0.05), detail=1)
    ways = roads(c)
    wide = lambda x, y: not inside(x, y, RIM) and gap(x, y, RIM)[0] > 60 and noise(x, y, 150) > 0.12 and c.at(x, y) < 330 and min(gap(x, y, w)[0] for w in ways) > 9 and gap(x, y, SIRIL)[0] > 20 and all(math.hypot(x-u, y-v) > 28 for u,v,_ in TOMBS)
    c.spread(1900, (-2000, 1300, -1200, 1300), wide, (4, 7.5), 0.25, color=(0.115, 0.17, 0.045), detail=-1, steep=0.9)
    people(c, ways)
    prayer(c)
    noirinan(c)
    temple(c)
    c.reach = 18
    return c


ROBES_ = ((0.62, 0.60, 0.55), (0.08, 0.17, 0.36), (0.44, 0.12, 0.08), (0.50, 0.36, 0.12), (0.14, 0.27, 0.22), (0.30, 0.20, 0.34), (0.36, 0.40, 0.46))
CLOAK = (0.07, 0.12, 0.26)


def people(c, ways):
    """The city awake: folk on the avenue, a market under the first terrace, guards, carts and the eyrie on the King's tower."""
    rng = np.random.default_rng(83)
    spots = []
    for x0, x1, s, n, z in TERRACES[:4]:
        for _ in range(95):
            x = rng.uniform(x0 + 8, x1 - 46 if z > 18 else x1 - 12)
            a = rng.choice((0, math.pi)) + rng.normal(0, 0.4)
            y = rng.uniform(-10, 10)
            if math.dist((x, y), (-40, 0)) < 19:
                continue
            for k in range(rng.integers(1, 3)):
                spots.append((x, y + 0.9 * k, a, z + 0.55))
    for k in range(1, len(TERRACES)):
        # Climbers on the royal stair.
        x1, low, high = TERRACES[k][1], TERRACES[k - 1][4], TERRACES[k][4]
        for _ in range(26):
            t = rng.random()
            spots.append((x1 + 40 - 37 * t, rng.uniform(-10, 10), rng.choice((0, math.pi)), low + (high - low) * t))
    # Stalls line the way between the gate and the first stair.
    z = TERRACES[0][4]
    for i, x in enumerate(np.arange(336, 402, 11.0)):
        for side in (-1, 1):
            stall(c, x, side * 11.5, z + 0.45, math.pi / 2 - side * math.pi / 2, rng, ((0.10, 0.18, 0.36), (0.46, 0.12, 0.08), (0.52, 0.37, 0.12), (0.14, 0.28, 0.20))[(i + (side > 0)) % 4])
            for _ in range(5):
                spots.append((x + rng.uniform(-4, 4), side * rng.uniform(5.4, 8.4), side * math.pi / 2 + rng.normal(0, 0.6), z + 0.55))
    # About Nimloth and before the doors of the King.
    z = TERRACES[3][4]
    for _ in range(46):
        a = rng.uniform(0, TAU)
        q = polar(rng.uniform(19, 31), a, -40, 0)
        spots.append((*q, a + math.pi + rng.normal(0, 0.5), z + (0.65 if math.dist(q, (-40, 0)) < 23 else 0.5)))
    top = TERRACES[4][4] + 0.55
    for _ in range(40):
        spots.append((rng.uniform(-108, -104), rng.uniform(-70, 70), rng.uniform(0, TAU), top) if rng.random() < 0.3 else (rng.uniform(-88, -20), rng.choice((-1, 1)) * rng.uniform(44, 49), rng.choice((0, math.pi)), z + 0.1))
    for line in ways[:1]:
        for _ in range(80):
            k = int(rng.integers(12, min(len(line) - 1, 42)))
            d = line[k + 1] - line[k]
            a = math.atan2(d[1], d[0])
            q = polar(rng.uniform(-4, 4), a + math.pi / 2, *(line[k] + d * rng.random()))
            spots.append((*q, a + rng.choice((0, math.pi)) + rng.normal(0, 0.2), c.at(*q) + 0.5))
        for k, back in ((13, 0), (17, 1), (23, 0), (31, 1), (38, 0)):
            d = line[k + 1] - line[k]
            a = math.atan2(d[1], d[0]) + back * math.pi
            q = polar(2.2, a - math.pi / 2, *line[k])
            cart(c, *q, c.at(*q) + 0.45, a, rng)
            beast(c, *polar(3.4, a, *q), c.at(*q) + 0.45, a, 1.55, "horse", rng, (0.26, 0.16, 0.09))
        # A company of riders comes home from the havens.
        for i in range(12):
            k = 26 + i // 2
            d = line[k + 1] - line[k]
            a = math.atan2(d[1], d[0]) + math.pi
            q = polar(2.0 + 2.2 * (i % 2), a - math.pi / 2, *line[k])
            rider(c, *q, c.at(*q) + 0.45, a, 1.65, rng, c.tint((0.42, 0.36, 0.30), 0.3), CLOAK, h=1.95)
    for k in range(3):
        with c.spare(k > 0):
            crowd(c, rng, spots[k::3], ROBES_, 1.95)
    for side in (-1, 1):
        for x in (432, 437):
            guard(c, x, side * 8.6, TERRACES[0][4] + 0.1, 0, CLOAK)
        for i in range(4):
            guard(c, -89 + 4 * i, side * 11.2, TERRACES[3][4] + 0.2, 0, CLOAK)
        for x0, x1, *_, z in TERRACES[1:5]:
            guard(c, x1 - 3, side * 11, z + 0.45, 0, CLOAK)
    for side in (-1, 1):
        fountain(c, 218, side * 30, TERRACES[1][4] + 0.2, 6, PALE_)
    # A pair of eagles had its eyrie in the tower of the King's palace until the days of Tar-Ancalimon.
    tx, ty, z = -206.0, 104.0, TERRACES[4][4]
    for a, r, up, bank in ((-1.0, 36, 92, 0.45), (1.1, 44, 112, 0.40)):
        eagle(c, *polar(r, a, tx, ty), z + up, a + math.pi / 2, 6.5, bank, 0.25)


def prayer(c):
    """Erukyerme, the prayer of spring: the King leads a great throng in white up the Holy Mountain in silence."""
    rng = np.random.default_rng(29)
    way = MOUNTAIN_WAY
    step = np.hypot(*np.diff(way, axis=0).T)
    along = np.concatenate([[0], np.cumsum(step)])
    robes = ((0.76, 0.75, 0.71), (0.72, 0.71, 0.68), (0.70, 0.69, 0.62))
    spots = []
    for s in np.arange(20, 1500, 2.1):
        s = s + rng.uniform(-0.6, 0.6)
        x, y = np.interp(s, along, way[:, 0]), np.interp(s, along, way[:, 1])
        u, v = np.interp(s + 3, along, way[:, 0]), np.interp(s + 3, along, way[:, 1])
        a = math.atan2(v - y, u - x)
        for _ in range(2):
            q = polar(rng.uniform(-4, 4), a + math.pi / 2, x, y)
            spots.append((*q, a + rng.normal(0, 0.12)))
    # The road was drawn from the ground; one sounding for all of them is much cheaper than one for each.
    p = np.array(spots)
    level = c.height(p[:, 0], p[:, 1]) + 1.3
    spots = [(*q, float(z)) for q, z in zip(spots, level)]
    crowd(c, rng, spots, robes, 1.95)
    for a, r, up, bank in ((0.2, 150, 90, 0.4), (2.2, 210, 60, 0.35), (4.4, 180, 130, 0.45)):
        # Three eagles, the Witnesses of Manwe, watch over the mountain.
        x, y = polar(r, a, *MOUNT)
        eagle(c, x, y, 612 + up, a + math.pi / 2, 15, bank, 0.22)


def noirinan(c):
    """Original restrained reconstruction of the royal burial valley."""
    water = dense(SIRIL, 5)
    # The mesh bed is used here so the narrow spring follows the actual relief.
    levels = -c.sounding(water[:, 0], water[:, 1], 0) + 0.9
    width = np.linspace(5, 13, len(water)) * smooth(0, 20, np.hypot(*(water - water[0]).T))
    c.river(np.column_stack([water, levels]), width, color=(0.065, 0.155, 0.15))
    for x, y, facing in TOMBS:
        front = polar(4.4, facing, x, y)
        z = c.at(*front) + 0.4
        # Recessed stone doorway, with a stone-black closure, against the hillside.
        c.arch(x, y, facing, 6.8, 8.4, 5.5, 15, 10.5, z - 0.2,
               color=(0.49, 0.48, 0.43), door=(0.065, 0.06, 0.055))
        c.box(*front, facing, 6, 13, z - 4.0, z, (0.46, 0.45, 0.41), PAVING)


def rotunda(c, x, y, z, r, h, cover=GOLD, stars=True):
    """A round hall with piers and a gilded dome."""
    c.lathe(x, y, [(r * 1.3, z - 8), (r * 1.3, z + 0.8), (0, z + 0.8)], STONE_, ASHLAR, 32)
    c.lathe(x, y, [(r, z), (r, z + h), (r * 1.12, z + h + 0.5), (r * 1.12, z + h + 1.3), (r * 0.95, z + h + 1.3), (r * 0.95, z + h + 2.6)], PALE_, ASHLAR, 32)
    n = 12
    for k in range(n):
        a = k * TAU / n
        c.box(*polar(r * 1.05, a, x, y), a, r * 0.16, r * 0.14, z, z + h + 0.4, PALE_, ASHLAR, taper=0.9)
        a += math.pi / n
        c.window(*polar(r * 0.995, a, x, y), z + (0.8 if k == 0 else h * 0.2), a, r * 0.24, h * (0.6 if k == 0 else 0.55), color=(0.10, 0.07, 0.04) if k == 0 else None, pointed=True, frame=0.2)
    c.dome(x, y, z + h + 2.6, r * 0.97, cover, METAL if stars else TILES, rise=0.95, sides=32, rings=8, tip=False)
    top = z + h + 2.6 + r * 0.92
    c.lathe(x, y, [(r * 0.16, top - 0.2), (r * 0.13, top + r * 0.22), (r * 0.18, top + r * 0.25), (0, top + r * 0.62)], arnor.SILVER, METAL, 10)


def roads(c):
    ways = [
        spline([(428, 0), (500, 0), (620, -20), (860, -90), (1200, -60), (1850, -140)], 10),
        spline([(520, 0), (560, -120), (470, -360), (420, -700), (300, -1850)], 10),
        spline([(520, 0), (580, 130), (480, 400), (520, 800), (440, 1850)], 10),
    ]
    for line in ways:
        c.road(line, 9, (0.60, 0.565, 0.46), lift=0.5)
    c.road(MOUNTAIN_WAY, 11, (0.53, 0.50, 0.41), GRASS, lift=1.2)
    return [*ways, MOUNTAIN_WAY]


def terraces(c):
    """Arcaded terrace fronts, the walls that climb beside them and the royal stair in the middle."""
    placed = []
    for k, (x0, x1, s, n, z) in enumerate(TERRACES):
        low = 6.0 if k == 0 else TERRACES[k - 1][4]
        if k:
            # A front of tall blind arches holds each terrace.
            for lo, hi in ((-s, -AVENUE - 3), (AVENUE + 3, n)):
                run = hi - lo
                c.box(x1 + 1.2, (lo + hi) / 2, 0, 5, run, low - 3, z + 0.3, STONE_, ASHLAR)
                bays = round(run / 10.5)
                for i in range(bays):
                    y = lo + (i + 0.5) * run / bays
                    c.window(x1 + 3.7, y, low + 1.2, 0, 6, (z - low) * 0.8, color=np.asarray(STONE_) * 0.68, frame=0.2, out=0.25, pointed=True)
                    c.box(x1 + 4.2, lo + i * run / bays, 0, 2.6, 2.2, low - 3, z - 1, STONE_, ASHLAR, taper=0.85)
                c.balustrade([(x1 + 3, lo), (x1 + 3, hi)], z + 0.3, PALE_, 1.3)
            c.box(x1 + 1.2, 0, 0, 5, 2 * AVENUE + 6, low - 3, z + 0.2, STONE_, ASHLAR, top_kind=PAVING)
            c.stairs(x1 + 40, 0, math.pi, 2 * AVENUE - 4, low, z, 37, (0.66, 0.64, 0.58), 44)
            for side in (-1, 1):
                for i in range(6):
                    c.box(x1 + 40 - (i + 0.5) * 37 / 6, side * AVENUE, 0, 37 / 6 + 0.02, 3.4, low - 3, low + (z - low) * (i + 1) / 6 + 1.8, STONE_, ASHLAR)
                arnor.king(c, x1 + 45, side * (AVENUE + 1), low, 0, 17, PALE_)
        # The city wall steps up with the terraces.
        for side, half in ((-1, s), (1, n)):
            path = dense([(x0, side * half), (x1, side * half)], 7)
            path = path if side < 0 else path[::-1]
            ground = np.array([c.at(x, y + side * 14) for x, y in path])
            arnor.curtain(c, path, np.minimum(ground, z) - 6, z + 9, 5, STONE_, bay=12)
            tall = (32, 42, 34, 46, 38)[k]
            arnor.tower(c, x1, side * half, z - 4, 7.2 if k % 2 else 6.2, tall, STONE_, GOLD if (k + (side > 0)) % 2 else BLUE_, foot=34, tiers=2 if k % 2 else 1)
            middle = (x0 + x1) / 2
            arnor.tower(c, middle, side * half, z - 4, 5, 24, STONE_, BLUE_, foot=34, levels=2)
    x0, x1, s, n, z = TERRACES[0]
    for lo, hi in ((-s, -26), (26, n)):
        arnor.curtain(c, dense([(x1, lo), (x1, hi)], 7), 0, z + 9, 5, STONE_, bay=12)
        for t in (0.36, 0.7):
            arnor.tower(c, x1 + 1, lo + (hi - lo) * t, 12, 5.6, 27, STONE_, GOLD, foot=12)
    # The eastern gate is broad enough for the processions of the King.
    arnor.gatehouse(c, x1 + 1, 0, z, 0, 14, 33, 16, PALE_, slate=GOLD, reach=1.25, tall=1.8)
    c.box(x1 + 6, 0, 0, 14, 40, 0, z, STONE_, ASHLAR, top_kind=PAVING)
    c.stairs(x1 + 46, 0, math.pi, 22, c.at(x1 + 48, 0), z, 34, PAVE, 26)
    for side in (-1, 1):
        for i in range(4):
            q = (x1 + 62 + 24 * i, side * 15)
            arnor.king(c, *q, c.at(*q), side * -math.pi / 2, 18, PALE_)
    for x0, x1, *_, z in TERRACES[:4]:
        c.road(dense([(x0 + 6, 0), (x1 - 2, 0)], 6), 2 * AVENUE, (0.68, 0.66, 0.60), lift=0.42)
    # Noble houses with towers and domes break the line of the roofs.
    for x, y, sort in ((352, -120, 0), (356, 116, 1), (218, 128, 0), (216, -44, 1), (214, -132, 2), (84, 40, 0), (88, -112, 1), (86, 120, 2), (350, 40, 2), (218, 42, 2), (84, -44, 2), (352, -44, 1)):
        z = c.at(x, y)
        if sort == 0:
            rotunda(c, x, y, z, 11, 14)
            placed.append((x, y, 16))
        elif sort == 1:
            arnor.tower(c, x, y, z, 5.4, 44, PALE_, GOLD, tiers=2, levels=3)
            placed.append((x, y, 10))
        else:
            arnor.hall(c, x, y, 0, 40, 14, z, 14, color=PALE_, slate=BLUE_)
            placed += [(x + t, y, 13) for t in (-14, 0, 14)]
    return placed


def gardens(c):
    """The courts of the King under his house: Nimloth between long pools and rows of trees."""
    z = TERRACES[3][4]
    x = -40.0
    c.lathe(x, 0, [(23, z), (23, z + 0.6), (0, z + 0.6)], PALE_, PAVING, 48)
    c.lathe(x, 0, [(17.4, z + 0.5), (17.4, z + 1.5), (16.6, z + 1.5), (16.6, z + 1.0)], PALE_, ASHLAR, 40)
    c.lathe(x, 0, [(16.6, z + 1.2), (12.4, z + 1.2)], (0.06, 0.15, 0.17), WATER, 40)
    c.lathe(x, 0, [(12.6, z + 0.5), (12.6, z + 1.5), (12.0, z + 1.5), (0, z + 1.9)], (0.12, 0.21, 0.06), GRASS, 40)
    elven.white_tree(c, x, 0, z + 1.7, 24, 11)
    for side in (-1, 1):
        for v in (58, 118):
            c.box(x, side * v, 0, 86, 15, z - 1, z + 0.9, PALE_, ASHLAR)
            c.box(x, side * v, 0, 84, 13, z, z + 1.0, (0.06, 0.15, 0.17), WATER)
        for v in (36, 80, 96, 140):
            for u in np.arange(-88, 12, 13):
                if v < 145:
                    c.tree(u, side * v, 3.4, z, color=(0.10, 0.17, 0.05), detail=1)
        elven.pavilion(c, x - 46, side * 88, z, 6, PALE_, GOLD)
    return []


def palace(c):
    """The house of the King: a throne hall under a great dome, long wings, and the Tower of Elros to one side."""
    z = TERRACES[4][4] + 0.2
    c.box(-186, 6, 0, 150, 270, z - 1, z + 0.3, (0.63, 0.61, 0.55), PAVING)
    # The dome is the broadest thing in the city, not the tallest.
    x = -196.0
    c.box(x, 0, 0, 88, 88, z - 2, z + 5, STONE_, ASHLAR, taper=0.96, top_kind=PAVING)
    rotunda(c, x, 0, z + 5, 33, 27)
    for sx in (-1, 1):
        for sy in (-1, 1):
            arnor.tower(c, x + sx * 38, sy * 38, z + 5, 4.6, 40, PALE_, BLUE_, levels=3, steep=3.2, foot=0)
    # The front: a tall porch with the royal door, wings on both sides.
    arnor.hall(c, -132, 0, 0, 44, 30, z, 30, 23, PALE_, GOLD)
    c.stairs(-92, 0, math.pi, 20, z - 0.2, z + 2, 16, PALE_, 6)
    c.arch(-109, 0, 0, 9, 17, 5, 17, 27, z, PALE_, door=(0.34, 0.23, 0.08))
    arnor.star(c, -106, 0, z + 23, 0, 2.4, (0.75, 0.55, 0.2))
    for side, run in ((-1, 92), (1, 74)):
        mid = side * (18 + run / 2)
        arnor.hall(c, -132, mid, math.pi / 2, run, 20, z, 19, 16, PALE_, GOLD)
        for k in range(3):
            arnor.pennon(c, -120.6, side * (32 + 22 * k), z + 17, 0, 3.4, 13, (0.05, 0.10, 0.22))
    arnor.hall(c, -196, -88, 0, 84, 18, z, 17, 14, PALE_, BLUE_)
    rotunda(c, -128, -118, z, 11, 15)
    # The Tower of Elros stands at the northern corner, where the hill is steepest.
    tx, ty = -206.0, 104.0
    c.box(tx, ty, 0, 46, 46, z - 4, z + 15, STONE_, ASHLAR, taper=0.9, top_kind=PAVING)
    arnor.tower(c, tx, ty, z + 14, 15, 96, PALE_, GOLD, tiers=4, steep=3.6, foot=0, levels=6)
    for k in range(4):
        q = polar(26, math.pi / 4 + k * math.pi / 2, tx, ty)
        arnor.tower(c, *q, z, 4.6, 44 + 9 * (k % 2), PALE_, BLUE_, levels=3, steep=3, foot=6)
    x0, _, s, n, _ = TERRACES[4]
    back = dense([(x0, n), (x0, -s)], 7)
    arnor.curtain(c, back, np.array([min(c.at(x - 12, y), z) for x, y in back]) - 6, z + 9, 5, STONE_, bay=12)
    for y in (n, 48, -40, -s):
        arnor.tower(c, x0, y, z - 4, 6.4, 34, STONE_, GOLD, foot=40)
    # Water comes to the hill from the springs of the Meneltarma.
    a, b = np.array([x0 - 4, 14.0]), np.array([-760.0, 96.0])
    c.bridge((*a, z + 5), (*b, z + 20), 7, 3, STONE_, arches=17, parapet=1.6, foot=4.0, pier=5)
    c.road(np.array([(*(a + (b - a) * t),) for t in np.linspace(0, 1, 40)]), 4.4, (0.06, 0.15, 0.17), WATER, z=np.linspace(z + 5.4, z + 20.4, 40))


TEMPLE = (4600.0, 0.0)


def temple(c):
    """The Temple that Sauron raised in the midst of the city."""
    noise, rng = c.noise, c.rng
    ox, oy = TEMPLE
    before = c.height

    def height(x, y):
        r = np.hypot(np.asarray(x, float) - ox, np.asarray(y, float) - oy)
        return 22 * smooth(330, 105, r) + 6 * noise.soft(x, y, 200) * smooth(300, 600, r)

    streets = [spline([polar(q, a + 0.0004 * q, ox, oy) for q in (118, 220, 330, 460)], 8) for a in np.arange(8) * TAU / 8]
    rings = [np.array(arc(q, 0, TAU, 9, ox, oy)) for q in (170, 238, 312, 392)]
    far = np.concatenate([np.arange(-1100, -470, 45), np.arange(-468, 469, 13), np.arange(485, 1100, 45)])
    pave = lambda x, y, z, slope: iter([(0.85 * smooth(470, 440, np.hypot(x - ox, y - oy)), (0.33, 0.31, 0.27), PAVING)])
    c.ground(far + ox, far + oy, height, c.land((0.145, 0.155, 0.065), extra=pave))
    for line in (*streets, *rings):
        c.road(line, 9, (0.38, 0.36, 0.31), lift=0.4)
    z = c.at(ox, oy)
    dark, black = (0.21, 0.20, 0.19), (0.050, 0.050, 0.056)
    # 500 feet is 152 metres, both across and up to the crown of the wall.
    r, h = 76.0, 152.0
    for k, (q, up) in enumerate(((98, 2.0), (94, 4.0), (90, 6.0))):
        c.lathe(ox, oy, [(q, z - 8), (q, z + up), (q - 4.2, z + up)], (0.27, 0.26, 0.24), ASHLAR, 64)
    c.lathe(ox, oy, [(86, z + 6), (r, z + 6)], (0.27, 0.26, 0.24), PAVING, 64)
    c.lathe(ox, oy, [(r, z + 6), (r * 0.985, z + 60), (r * 1.02, z + 61), (r * 1.02, z + 64), (r * 0.975, z + 64), (r * 0.965, z + 116), (r * 1.0, z + 117), (r * 1.0, z + 120), (r * 0.955, z + 120), (r * 0.95, z + h - 7), (r * 1.03, z + h - 4), (r * 1.03, z + h), (r * 0.80, z + h), (r * 0.80, z + h + 9), (r * 0.76, z + h + 9)], dark, ASHLAR, 64)
    n = 32
    for k in range(n):
        a = k * TAU / n
        door = k % 8 == 0
        if not door:
            c.box(*polar(r * 1.015, a, ox, oy), a, 6, 4.4, z + 5, z + h - 5, dark, ASHLAR, taper=0.9)
        c.lathe(*polar(r * 1.0, a, ox, oy), [(1.9, z + h), (1.3, z + h + 8), (0, z + h + 19)], black, METAL, 4, flat=True)
        a += TAU / n / 2
        for level, tall in ((16, 30), (72, 30), (126, 13)):
            lit = rng.random() < 0.5
            c.window(*polar(r * 0.99, a, ox, oy), z + level, a, 2.6, tall, color=(0.50, 0.10, 0.015) if lit else (0.012, 0.011, 0.011), frame=0.3, out=0.6, glow=lit, pointed=True)
    for k in range(4):
        a = k * TAU / 4
        c.arch(*polar(r * 1.0, a, ox, oy), a, 15, 34, 12, 30, 50, z + 5, dark, ASHLAR, door=(0.06, 0.05, 0.045))
        c.stairs(*polar(112, a, ox, oy), a + math.pi, 26, c.at(*polar(112, a, ox, oy)), z + 6, 22, (0.29, 0.28, 0.25), 18)
        for side in (-1, 1):
            x, y = polar(side * 19, a + math.pi / 2, *polar(104, a, ox, oy))
            c.lathe(x, y, [(2.4, z - 3), (1.1, z + 3), (0.9, z + 9), (2.6, z + 11.5), (2.3, z + 11.8), (0, z + 11.2)], black, METAL, 9)
            c.flame(x, y, z + 11, 6.5, 5)
    # The dome was roofed with silver, but the smoke has blackened it from the top down.
    turns = np.linspace(0, TAU, 65)
    lift = np.linspace(0, math.pi / 2 - 0.13, 15)
    a, b = np.meshgrid(turns, lift)
    q = r * 0.76
    grid = np.stack([ox + q * np.cos(b) * np.cos(a), oy + q * np.cos(b) * np.sin(a), z + h + 9 + q * 0.92 * np.sin(b)], 2)
    soot = np.clip(0.25 + 0.8 * b / lift[-1] + 0.35 * noise(a * 40, b * 18, 9), 0, 1)[..., None]
    c.surface(grid, np.array((0.36, 0.37, 0.39)) * (1 - soot) + np.array((0.035, 0.034, 0.036)) * soot, METAL, True)
    for k in range(16):
        g = k * TAU / 16
        c.tube([(ox + (q + 0.4) * math.cos(t) * math.cos(g), oy + (q + 0.4) * math.cos(t) * math.sin(g), z + h + 9 + (q + 0.4) * 0.92 * math.sin(t)) for t in lift], 0.9, black, METAL, 5)
    top = z + h + 9 + q * 0.92 * math.sin(lift[-1])
    c.lathe(ox, oy, [(8.4, top - 1), (8.4, top + 2), (7, top + 2)], black, METAL, 24)
    c.arcade([polar(7.4, t, ox, oy) for t in np.linspace(0, TAU, 13)], top + 2, 4, 7, 0.45, black, kind=METAL)
    c.lathe(ox, oy, [(9, top + 9), (7, top + 11), (4.6, top + 14), (4.6, top + 13)], black, METAL, 24)
    c.lathe(ox, oy, [(6.4, top + 2.2), (0, top + 2.2)], (0.85, 0.20, 0.02), GLOW, 16)
    # A great smoke drifts over the city.
    t = np.linspace(0, 1, 24)[:, None]
    c.smoke(np.array([ox, oy, top + 6]) + np.concatenate([330 * t**1.6, 90 * t**1.4, 260 * t**0.85], 1), 8 + 40 * t[:, 0], (0.050, 0.047, 0.045), 0.7, 6)

    def ok(x, y, half):
        d = math.hypot(x - ox, y - oy)
        return 128 + half < d < 440

    def home(x, y, a, l, w):
        z = c.at(x, y)
        roof = np.asarray(ROOFS[rng.choice(4, p=(0.25, 0.25, 0.25, 0.25))]) * 0.72
        c.house(x, y, a, l, w, z, rng.uniform(8, 16), w * 0.5, tuple(roof), np.asarray(PALE_) * rng.uniform(0.66, 0.84), ASHLAR, hip=0.7 if rng.random() < 0.5 else 0, eaves=0.6, chimney=0, sunk=5)

    c.settle([*streets, *rings], ok, home, size=(14, 24), aspect=(0.58, 0.74), setback=5.5, spacing=(1, 5), skip=0.05)
    c.height = before
