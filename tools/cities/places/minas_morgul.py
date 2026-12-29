"""Minas Morgul in its valley: pale walls, the corpse-light, the bridge and the flowers.

The Two Towers, book IV, chapter 8. The city on a rock-seat upon the black knees of the Ephel
Duath, all dark about it but lit with light paler than the moon in eclipse; walls and tower
with countless black holes looking inward; the topmost course of the tower revolving slowly;
a white bridge with carven figures at its head, and shadowy meadows of pale flowers.
The gate stands in the northward walls. That those walls bend like the new moon, with ledges
climbing behind them and the tower grown into the cliff, is our own reading of the old name,
the Tower of the Moon.
Two more places of the same road stand apart. Chapter 7 shows the Cross-roads in a ring of great trees, the
old king with a rough stone for a head, his own head by the wayside with a crown of stonecrop, all in the last ray of the sun.
The Return of the King, book VI, chapter 1, shows the Tower of Cirith Ungol: three tiers set back like steps
against the mountain, sheer faces to north-east and south-east that meet in a point, a battlemented
wall round a narrow court and the Two Watchers in its gate.
"""

import math

import numpy as np

from kit import *

S = 1.35
STREAM = svg("M900-60Q500-120 250-96Q150-70 82-104T-70-60Q-112-10-150 40T-250 78Q-500 160-900 120", S, 8)[0]
ROAD = svg("M-900 60Q-420 20-250 0Q-190-30-140-28L-74-6", S)[0]
PASS = svg("M-146-28Q-118-84-52-116T72-152T190-196Q300-230 420-300", S)[0]
PALE_ = (0.37, 0.43, 0.39)
ITHIL_PALE = (0.65, 0.64, 0.57)
ITHIL_ROOF = (0.28, 0.34, 0.39)
ROOF = (0.085, 0.10, 0.098)
GLIMMER = (0.09, 0.26, 0.18)
# The front wall is an arc round a point in the valley, hollow towards the north.
FOCUS, FRONT = (62.0, 44.0), 128.0
WEST, EAST = math.radians(214), math.radians(352)
GATE = math.radians(246)
TOWER = math.radians(289)
LEDGE, RISE = 37.0, 23.0
CROSS, UNGOL = (0.0, 2150.0), (2300.0, 0.0)


def spot(f, a):
    """A point f metres behind the front wall on the bearing a."""
    return np.array(polar(FRONT + f, a, *FOCUS))


def behind(x, y):
    x, y = np.asarray(x, float) - FOCUS[0], np.asarray(y, float) - FOCUS[1]
    return np.hypot(x, y) - FRONT, np.arctan2(y, x) % TAU


def deep(a):
    """How far the ledges reach before the cliff begins."""
    t = np.where(a < TOWER, (TOWER - a) / (TOWER - WEST), (a - TOWER) / (EAST - TOWER))
    return 34 + 84 * np.cos(np.clip(t, 0, 1) * math.pi / 2)


def seat(x, y):
    f, a = behind(x, y)
    return bool(f > -9 and WEST - 0.12 < a < EAST + 0.12)


# From the bridge to the gate.
WAY = spline([ROAD[-1] + (12, -2), ROAD[-1] + (50, 6), ROAD[-1] + (96, -22), spot(-22, GATE), spot(0, GATE)], 5)


def build(fallen=True):
    # Geometry and terrain coordinates are deliberately shared by both reconstructions.
    c = City(2002)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        f, a = behind(x, y)
        stream, _ = gap(x, y, STREAM)
        south = np.maximum(0, -y - 90 + 0.32 * x + 30 * noise(x, y, 110))
        # The approach opens into a broad northern vale. Farther up the valley the
        # walls of the Ephel Duath close it again. This also keeps the low road
        # and viewing corridor clear of a sheer artificial block of rock.
        north = np.maximum(0, y - 260 + 0.18 * x + 34 * noise(x, y, 125))
        north = north * (0.27 + 0.73 * smooth(-320, 240, x))
        east = np.maximum(0, x - 260 + 30 * noise(x, y, 90)) * smooth(26, 110, stream)
        wild = noise.broken(x, y, 210, 5)
        # Large buttresses are broken by branching runnels that soften into talus
        # along the valley floor, instead of intersecting flat slabs.
        flank = np.maximum(np.maximum(south * 1.06, north * 0.95), east)
        rock_fold = 0.77 + 0.82 * (wild - 0.35)
        runnel = noise.broken(x + 0.28 * y, y - 0.18 * x, 105, 4)
        scree = 18 * (runnel - 0.42) * smooth(18, 130, flank)
        steep = np.maximum(0, flank * rock_fold + scree) * smooth(22, 108, stream)
        horn = smooth(WEST - 0.16, WEST - 0.02, a) * smooth(EAST + 0.16, EAST + 0.02, a)
        over = np.maximum(0, f - deep(a))
        cliff = over * (1.35 + 1.4 * wild) * smooth(350, 130, over)
        ledges = 30 + RISE * (smooth(LEDGE - 3, LEDGE + 3, f) + smooth(2 * LEDGE - 3, 2 * LEDGE + 3, f))
        rock = ledges + np.minimum(cliff, 175 + 60 * wild)
        court = 7 + 20 * smooth(-120, -8, f)
        near, along = gap(x, y, WAY)
        court = court + (7 + 20 * smooth(0, 0.92, along) - court) * smooth(26, 7, near)
        city = np.where(f > 0, np.maximum(rock, steep * smooth(0, 60, over)), court * smooth(12, 34, stream))
        z = np.where(horn > 0, steep * (1 - horn) + city * horn, steep)
        z = z + 1.6 * noise.soft(x, y, 60) * (1 - horn)
        return carve(z, stream, -5, 8, 9)

    def extra(x, y, z, slope):
        f, a = behind(x, y)
        town = (f > -4) & (f < deep(a)) & (a > WEST) & (a < EAST)
        yield 0.85 * town, ((0.15, 0.18, 0.16) if fallen else (0.36, 0.345, 0.29)), PAVING
        stream, _ = gap(x, y, STREAM)
        bank = smooth(24, 13, stream + 3.5 * noise(x, y, 24)) * smooth(5, 9, stream)
        yield 0.85 * bank * (1 - town), ((0.09, 0.105, 0.09) if fallen else (0.23, 0.22, 0.16)), GRASS
        gravel = smooth(0.8, 1.5, slope) * smooth(0, 30, z) * smooth(120, 48, z)
        yield 0.40 * gravel * (1 - town), ((0.105, 0.11, 0.12) if fallen else (0.25, 0.245, 0.22)), ROCK
        yield 0.9 * smooth(5, 2.6, gap(x, y, ROAD)[0]), (0.24, 0.26, 0.23), GRASS
        yield 0.8 * smooth(4, 2, gap(x, y, PASS)[0]), (0.16, 0.17, 0.155), GRASS

    far = np.concatenate([np.arange(-1500, -360, 48), np.arange(-360, -260, 9)])
    grid = np.concatenate([far, np.arange(-258, 259, 5.4), -far[::-1]])
    c.ground(grid, grid, height, c.land(
        (0.080, 0.102, 0.072) if fallen else (0.13, 0.21, 0.085),
        (0.095, 0.105, 0.11) if fallen else (0.11, 0.125, 0.128),
        extra=extra))
    c.river(STREAM, 14, -2.6, (0.05, 0.085, 0.07) if fallen else (0.055, 0.16, 0.15))
    road = dense(ROAD, 5)
    road = spline([*road[road[:, 0] < -230][::8], (-190, 13), (-168, 14)], 5)
    c.road(road, 7.5, (0.25, 0.27, 0.24), lift=0.3)
    c.road(dense(PASS, 5), 4, (0.17, 0.18, 0.165), lift=0.3)
    city(c, fallen)
    if fallen:
        tower(c)
    else:
        ithil_tower(c)
    bridge(c, fallen)
    landscape_details(c, fallen)

    if not fallen:
        # The reconstruction shows the restored, inhabited city in a broad
        # period before its capture in T.A. 2002, not Isildur's exact S.A. court.
        c.reach = 22
        return c

    # Luminous white flowers fill the flats on both sides of the stream.
    count = 0
    while count < 4200:
        k = rng.integers(len(STREAM) // 4, len(STREAM) * 3 // 4)
        p = STREAM[k] + rng.normal(0, 25, 2)
        d = gap(*p, STREAM)[0]
        if d < 15 or gap(*p, ROAD)[0] < 6 or gap(*p, PASS)[0] < 4 or seat(*p):
            count += 0.2
            continue
        count += 1
        z = c.at(*p)
        if z > 14:
            continue
        s = rng.uniform(0.35, 0.8)
        c.blob(*p, z + s * 0.5, s, (0.50, 0.58, 0.48), LEAVES, 0.5, 0.2, 2, 5, base=0)
    for _ in range(420):
        # Dead thorn and twisted trunks on the lower slopes.
        x, y = rng.uniform(-420, 420, 2)
        z = c.at(x, y)
        if seat(x, y) or gap(x, y, STREAM)[0] < 20 or gap(x, y, ROAD)[0] < 9 or z > 150:
            continue
        h = rng.uniform(4, 9)
        a = rng.uniform(0, TAU)
        c.lathe(x, y, [(0.42, z - 0.6), (0.26, z + h * 0.5), (0.05, z + h)], (0.07, 0.065, 0.06), TIMBER, 5)
        for k in range(3):
            b = a + k * 2.1
            p = np.array([x, y, z + h * (0.4 + 0.16 * k)])
            q = p + np.array([*polar(h * 0.36, b), h * 0.26])
            side = np.array([*polar(0.1, b + math.pi / 2), 0])
            for f in ([p - side, p + side, q, q], [p + side, p - side, q, q]):
                c.quads(f, (0.07, 0.065, 0.06), TIMBER)
    crossroads(c)
    ungol(c)
    c.reach = 22
    return c


def holes(c, x, y, a, z, h, run, lit=0.5):
    """Rows of black windows, some with the corpse-light behind them."""
    for level in np.arange(4, h - 3, 6.5):
        for u in np.arange(-run / 2 + 2.5, run / 2 - 2, 4.2):
            if c.rng.random() < 0.6:
                glow = c.rng.random() < lit
                c.window(*polar(u, a + math.pi / 2, x, y), z + level, a, 1.1, 2.9, color=GLIMMER if glow else (0.006, 0.008, 0.008), frame=0.0, out=0.2, glow=glow)


def claws(c, x, y, r, z, n, tall):
    """Horns of stone that lean outward and bend back over a tower's head."""
    for k in range(n):
        a = (k + 0.5) * TAU / n
        path = [(*polar(r, a, x, y), z), (*polar(r * 1.32, a, x, y), z + tall * 0.45), (*polar(r * 1.02, a, x, y), z + tall)]
        c.tube(spline(path, tall / 5), r * 0.17, PALE_, ASHLAR, 5, 0.05)


def turret(c, x, y, z0, z1, r, fallen=True):
    pale = PALE_ if fallen else ITHIL_PALE
    c.lathe(x, y, [(r * 1.25, z0), (r, z0 + 14), (r * 0.9, z1), (r * 1.2, z1 + 3), (r * 1.2, z1 + 4.6), (0, z1 + 4.6)], pale, ASHLAR, 8 if not fallen else 6, flat=True)
    if fallen:
        claws(c, x, y, r * 1.08, z1 + 4, 6, r * 1.9)
    else:
        # Pale ashlar battlements and blue slate capitals; their precise
        # medieval profile is an artistic reconstruction.
        for k in range(8):
            a = (k + 0.5) * TAU / 8
            c.box(*polar(r * 1.06, a, x, y), a, 1.7, r * 0.62, z1 + 4.4, z1 + 6.8, pale, ASHLAR)
        c.lathe(x, y, [(r * 0.57, z1 + 4.4), (r * 0.56, z1 + 8), (r * 0.67, z1 + 8.4), (r * 0.17, z1 + 13), (0, z1 + 15)], ITHIL_ROOF, TILES, 8)


def city(c, fallen=True):
    rng = c.rng
    pale = PALE_ if fallen else ITHIL_PALE
    # Three crescent walls, each above and behind the last one, all looking down on the gate.
    for n, (lo, hi) in enumerate(((WEST, EAST), (math.radians(236), math.radians(331)), (math.radians(255), math.radians(318)))):
        f, base = LEDGE * n, 30 + RISE * n
        high = base + 17 - 2 * n
        arc_ = np.linspace(hi, lo, int((hi - lo) * (FRONT + f) / 6))
        for part in (arc_[arc_ > GATE + 7 / FRONT], arc_[arc_ < GATE - 7 / FRONT]) if n == 0 else (arc_,):
            c.wall(np.array([spot(f, a) for a in part]), base - 30, high, 5, pale, batter=0.07, merlons=3.2, tall=1.9)
        count = (9, 6, 4)[n]
        stops = np.linspace(lo, hi, count)
        for k, a in enumerate(stops):
            if n == 0 and abs(a - GATE) < 0.12:
                continue
            end = k in (0, count - 1)
            turret(c, *spot(f - 1, a), base - 32, high + (34 - 9 * n if end else 9 + 5 * (k % 2)), 9.5 if end and n == 0 else 7 - n, fallen)
        for a, b in zip(stops, stops[1:]):
            m = (a + b) / 2
            for u in (0.28, 0.72):
                q = a + (b - a) * u
                if n or abs(q - GATE) > 0.13:
                    holes(c, *spot(f - 3.3, q), q + math.pi, base - 20 if n else base, 33 if n else 17, (b - a) * (FRONT + f) * 0.36, lit=0.5 if fallen else 0)
    # Tall narrow houses crowd the ledges with their backs to the rock.
    for f, base in ((12, 30), (25, 30), (LEDGE + 13, 30 + RISE), (LEDGE + 26, 30 + RISE), (2 * LEDGE + 13, 30 + 2 * RISE), (2 * LEDGE + 27, 30 + 2 * RISE)):
        a = WEST + 0.07
        while a < EAST - 0.07:
            size = rng.uniform(9, 15)
            m = a + size / 2 / (FRONT + f)
            a += (size + rng.uniform(0.4, 4)) / (FRONT + f)
            if f + 7 > float(deep(m)) or abs(m - GATE) < 0.07 or (f > 2 * LEDGE and abs(m - TOWER) < 0.24):
                continue
            x, y = spot(f, m)
            if fallen and rng.random() < 0.16:
                c.ruin(x, y, m + math.pi / 2, size, 9, base, 12, pale, 3)
            else:
                c.house(x, y, m + math.pi / 2, size, 9, base, rng.uniform(8, 19), rng.uniform(6, 11), ROOF if fallen else ITHIL_ROOF, np.asarray(pale) * 0.85, ASHLAR, sunk=1.5, chimney=0 if fallen else 0.65, door=not fallen, hip=0.4 if rng.random() < 0.3 else 0)
    # A narrow street approaches the upper works along each level, keeping
    # the terraces legible as a connected, inhabited place rather than a stack of walls.
    for level in (0, 1, 2):
        start, stop = ((WEST + 0.13, EAST - 0.13) if not level else (TOWER - 0.49, TOWER + 0.36))
        lane = np.array([spot(LEDGE * level + 18.5, a) for a in np.linspace(start, stop, 50)])
        c.road(lane, 3.7, (0.18, 0.20, 0.18) if fallen else (0.38, 0.38, 0.32), lift=0.15)
    # The gate, a black mouth between two leaning towers.
    g = spot(0, GATE)
    c.arch(*g, GATE + math.pi, 8, 14, 9, 18, 23, 28, pale, door=(0.012, 0.014, 0.014))
    for side in (-1, 1):
        turret(c, *polar(side * 14, GATE + math.pi / 2, *g), 0, 66, 6.4, fallen)
    # The road climbs the forecourt from the bridge.
    way = WAY
    c.road(way, 8, (0.27, 0.30, 0.27), lift=0.5)
    for p in way[3:-3:4]:
        for side in (-7, 7):
            q = p + (side * 0.6, side * 0.8)
            z = c.at(*q)
            c.lathe(*q, [(0.8, z - 1), (0.5, z + 4), (0.9, z + 4.6), (0, z + 7)], pale, ASHLAR, 5, flat=True)


def tower(c):
    cx, cy = spot(2 * LEDGE + 22, TOWER)
    # The tower of the moon, now a place of dread.
    z = 76
    rng = c.rng
    c.lathe(cx, cy, [(38, z - 24), (33, z + 4), (30, z + 24), (33, z + 27), (33, z + 29), (24, z + 29)], PALE_, ASHLAR, 8, flat=True)
    c.lathe(cx, cy, [(24, z + 27), (20, z + 60), (18, z + 96), (22, z + 101), (22, z + 104), (0, z + 104)], PALE_, ASHLAR, 8, flat=True)
    for k in range(8):
        a = k * TAU / 8
        c.prism(c.corners(*polar(24, a, cx, cy), a, 7, 3), z + 20, z + 92, PALE_, ASHLAR, taper=0.5)
        c.lathe(*polar(31, a, cx, cy), [(2.4, z + 26), (1.4, z + 40), (0, z + 54)], PALE_, ASHLAR, 5, flat=True)
        m = a + math.pi / 8
        for level in np.arange(6, 94, 8.5):
            r = np.interp(level, [0, 24, 27, 60, 96], [34, 30, 24, 20, 18]) * math.cos(math.pi / 8)
            for u in (-3.4, 0, 3.4):
                glow = c.rng.random() < 0.62
                c.window(*polar(u, m + math.pi / 2, *polar(r, m, cx, cy)), z + level, m, 1.2, 3.8, color=GLIMMER if glow else (0.006, 0.008, 0.008), frame=0.0, out=0.5, glow=glow)
    # The topmost course, a huge ghostly head leering into the night.
    c.lathe(cx, cy, [(17, z + 104), (19, z + 108), (19, z + 119), (15, z + 122), (15, z + 124)], (0.36, 0.44, 0.39), ASHLAR, 12, flat=True)
    c.lathe(cx, cy, [(15, z + 124), (12.5, z + 131), (7, z + 137), (0, z + 141)], (0.36, 0.44, 0.39), ASHLAR, 12, flat=True)
    for k in range(12):
        a = (k + 0.5) * TAU / 12
        c.window(*polar(18.4, a, cx, cy), z + 109, a, 4.2, 8.5, color=GLIMMER, frame=0.0, out=0.3, glow=True)
        c.lathe(*polar(18, a, cx, cy), [(1.5, z + 119), (0.8, z + 128), (0, z + 138)], PALE_, ASHLAR, 4, flat=True)
    # Lower towers stand beside it on the rock, tied to it by high bridges.
    for a, f, r, up in ((TOWER - 0.27, 2 * LEDGE + 30, 11, 74), (TOWER + 0.25, 2 * LEDGE + 24, 9, 48)):
        x, y = spot(f, a)
        turret(c, x, y, 60, z + up, r)
        for k in range(6):
            m = (k + 0.5) * TAU / 6
            for level in np.arange(8, up - 6, 9):
                glow = rng.random() < 0.5
                c.window(*polar(r * 0.86, m, x, y), z + level, m, 1.1, 3.6, color=GLIMMER if glow else (0.006, 0.008, 0.008), frame=0.0, out=0.5, glow=glow)
        d = np.array((cx - x, cy - y)) / math.hypot(cx - x, cy - y)
        h = z + up * 0.62
        c.bridge((x + d[0] * r * 0.7, y + d[1] * r * 0.7, h), (cx - d[0] * 18, cy - d[1] * 18, h + 5), 5, 1.4, PALE_, 1, 2.4, 1.2, foot=h - 9, pier=2)


def bridge(c, fallen=True):
    pale = (0.36, 0.42, 0.38) if fallen else (0.72, 0.70, 0.62)
    a, b = np.array(ROAD[-1]) + (-62, 6), np.array(ROAD[-1])
    d = (b - a) / np.linalg.norm(b - a)
    w = math.atan2(d[1], d[0])
    p, q = a - d * 4, b + d * 14
    c.bridge((*p, c.at(*p) + 1.2), (*q, max(c.at(*q), 6) + 1.2), 9, 1.6, pale, 3, 3.6, 1.2, foot=-6, pier=3.4)
    # A regular pale plinth survives in either period; undistorted standards
    # in the restored city contrast with Morgul's corrupt carvings.
    if not fallen:
        for end, h in ((p, c.at(*p)), (q, max(c.at(*q), 6))):
            for side in (-1, 1):
                u = polar(side * 7.0, w + math.pi / 2, *end)
                c.box(*u, w, 3.4, 3.4, h - 4, h + 4.2, pale, ASHLAR)
                c.lathe(*u, [(1.2, h + 4), (0.76, h + 7.3), (1.0, h + 7.5), (0, h + 9.7)], ITHIL_PALE, ASHLAR, 8, flat=True)
        return
    # Carved figures, cunningly wrought in forms human and bestial, all corrupt and loathsome.
    for end, h in ((p, c.at(*p)), (q, max(c.at(*q), 6))):
        for side in (-1, 1):
            u = polar(side * 7.2, w + math.pi / 2, *end)
            c.box(*u, w, 3.6, 3.6, h - 4, h + 4, pale, ASHLAR)
            c.blob(*u, h + 6.2, 2.0, (0.33, 0.39, 0.35), ROCK, 1.3, 0.3, 4, 7, base=-0.9)
            c.blob(*polar(1.0, w + math.pi, *u), h + 9.2, 1.15, (0.33, 0.39, 0.35), ROCK, 1.0, 0.25, 3, 6, base=-0.9)
            for wing in (-1, 1):
                v = polar(wing * 2.4, w + math.pi / 2, *u)
                f = [(*u, h + 7.5), (*v, h + 10.5), (*polar(1.4, w, *v), h + 6.5), (*u, h + 5)]
                c.quads(f, (0.30, 0.36, 0.32), ROCK)
                c.quads(f[::-1], (0.30, 0.36, 0.32), ROCK)


def ithil_tower(c):
    """An original intact tower with the same rock-seat and main mass.

    The crown, slate lantern and court are deliberately not the film design.
    No White Tree is shown: the single reconstructed city can also be read
    after the earlier loss of Isildur's tree in S.A. 3429.
    """
    x, y = spot(2 * LEDGE + 22, TOWER)
    z, stone = 76, ITHIL_PALE
    c.lathe(x, y, [(38, z - 24), (33, z + 4), (31, z + 24), (34, z + 27), (34, z + 29), (24, z + 29)], stone, ASHLAR, 10, flat=True)
    c.lathe(x, y, [(24, z + 27), (23, z + 31), (20, z + 65), (18, z + 96), (22, z + 101), (22, z + 104), (0, z + 104)], stone, ASHLAR, 10, flat=True)
    for k in range(10):
        a = k * TAU / 10
        c.prism(c.corners(*polar(24, a, x, y), a, 6.2, 2.6), z + 20, z + 91, stone, ASHLAR, taper=0.55)
        m = a + math.pi / 10
        for h in np.arange(9, 96, 9):
            radius = np.interp(h, [0, 24, 27, 65, 96], [34, 31, 24, 20, 18]) * math.cos(math.pi / 10)
            for q in (-3.2, 3.2):
                c.window(*polar(q, m + math.pi / 2, *polar(radius, m, x, y)), z + h, m, 1.8, 4, color=(0.035, 0.07, 0.08), frame=0.35, out=0.45)
    c.lathe(x, y, [(16.5, z + 104), (19, z + 108), (19, z + 123), (16.5, z + 125), (16, z + 128)], stone, ASHLAR, 12, flat=True)
    for k in range(12):
        a = (k + 0.5) * TAU / 12
        c.window(*polar(18.5, a, x, y), z + 110, a, 4.3, 8, color=(0.06, 0.09, 0.10), frame=0.5, out=0.2)
        c.prism(c.corners(*polar(19, a + math.pi / 12, x, y), a, 1.7, 1.6), z + 107, z + 126, stone, ASHLAR)
    c.lathe(x, y, [(17, z + 126), (17.5, z + 129), (12, z + 139), (7, z + 143), (0, z + 147)], ITHIL_ROOF, METAL, 12, flat=True)
    c.lathe(x, y, [(0.8, z + 145), (0.4, z + 151), (0, z + 155)], (0.55, 0.57, 0.52), METAL, 8)
    for a, f, r, h in ((TOWER - 0.27, 2 * LEDGE + 30, 11, 72), (TOWER + 0.25, 2 * LEDGE + 24, 9, 48)):
        u, v = spot(f, a)
        turret(c, u, v, 60, z + h, r, False)
        d = np.array((x - u, y - v)) / math.hypot(x - u, y - v)
        height = z + h * 0.62
        c.bridge((u + d[0] * r * .7, v + d[1] * r * .7, height), (x - d[0] * 18, y - d[1] * 18, height + 5), 5, 1.4, stone, 1, 2.4, 1.2, foot=height - 9, pier=2)


def landscape_details(c, fallen):
    """Rockfall skirts and road-scale plantings tied to actual terrain slopes."""
    rng = c.rng
    for _ in range(270):
        x, y = rng.uniform((-460, -380), (620, 330))
        z = c.at(x, y)
        if (seat(x, y) or gap(x, y, STREAM)[0] < 17
                or min(gap(x, y, ROAD)[0], gap(x, y, PASS)[0], gap(x, y, WAY)[0]) < 12):
            continue
        steep = abs(c.at(x + 3, y) - z) + abs(c.at(x, y + 3) - z)
        if 1 < steep < 6 and 12 < z < 120:
            c.boulder(x, y, rng.uniform(0.9, 3.2), z=z - 0.3, color=(0.12, 0.125, 0.13) if fallen else (0.27, 0.26, 0.23))
    if fallen:
        return
    clear = lambda x, y: (not seat(x, y) and 25 < gap(x, y, STREAM)[0] < 150
        and min(gap(x, y, ROAD)[0], gap(x, y, PASS)[0], gap(x, y, WAY)[0]) > 14
        and c.at(x, y) < 38)
    # Riparian groves give a human scale to the bridge and city terraces.
    c.spread(330, (-460, 360, -270, 270), clear, (2.7, 5.8), pines=0.18, color=(0.10, 0.20, 0.06), detail=1)
    # Concentrated groves next to the low approach stand out from the open
    # grass; this gives the restored city a less toy-like landscape.
    for gx, gy in ((-215, 60), (-95, 95), (-300, -28), (160, 15)):
        local = lambda x, y: clear(x, y) and math.hypot(x - gx, y - gy) < 52
        c.spread(95, (gx - 60, gx + 60, gy - 60, gy + 60), local,
                 (3.3, 6.2), pines=0.24, color=(0.13, 0.22, 0.07), detail=1)
    for level in (0, 1):
        for a in np.linspace(WEST + 0.2, EAST - 0.2, 17):
            f = LEDGE * level + 6.5
            if abs(a - GATE) < 0.18 or f + 4 > deep(a) or (level and abs(a - TOWER) < .25):
                continue
            x, y = spot(f, a)
            if c.at(x, y) < 30 + RISE * level + 3:
                c.tree(x, y, 1.6, color=(0.20, 0.31, 0.11), tall=1.4, detail=1)
    # Gate court paving and low porticoes, a few modest buildings where the
    # road turns from the bridge towards the wall. Their layouts are invented.
    for k, q in enumerate(WAY[6:-8:6]):
        tangent = WAY[min(len(WAY)-1, 6 + k*6 + 2)] - WAY[max(0, 6 + k*6 - 2)]
        a = math.atan2(tangent[1], tangent[0])
        for side in (-1, 1):
            x, y = polar(side * 14, a + math.pi/2, *q)
            z = c.at(x, y)
            if (z < 21 and gap(x, y, STREAM)[0] > 20 and not seat(x, y)):
                c.house(x, y, a, 9.5, 6.5, z, 4.8, 2.7, ITHIL_ROOF, ITHIL_PALE, ASHLAR,
                        hip=0.65, sunk=1.0, chimney=0.45)


def crossroads(c):
    """The Cross-roads of the Fallen King, lit once a day from under the cloud."""
    noise, rng = c.noise, c.rng
    ox, oy = CROSS
    roads = [spline([(ox - 460, oy - 30), (ox - 200, oy + 8), (ox, oy), (ox + 210, oy + 20), (ox + 460, oy - 36)], 7), spline([(ox + 30, oy - 460), (ox - 10, oy - 210), (ox, oy), (ox + 14, oy + 200), (ox - 40, oy + 460)], 7)]

    def height(x, y):
        u, v = np.asarray(x, float) - ox, np.asarray(y, float) - oy
        r = np.hypot(u, v)
        z = 3 * noise.soft(u, v, 90) * smooth(20, 90, r) + 0.10 * np.maximum(0, u - 120) + 14 * noise.soft(u, v, 240) * smooth(90, 300, r)
        d = np.minimum(gap(x, y, roads[0])[0], gap(x, y, roads[1])[0])
        return z - 0.5 * smooth(9, 4, d)

    def extra(x, y, z, slope):
        d = np.minimum(gap(x, y, roads[0])[0], gap(x, y, roads[1])[0])
        yield 0.9 * smooth(6.4, 4.2, d), (0.25, 0.225, 0.17), GRASS
        yield 0.7 * smooth(26, 14, np.hypot(x - ox, y - oy)), (0.27, 0.24, 0.18), PAVING

    before = c.height
    far = np.concatenate([np.arange(-480, -150, 22), np.arange(-150, 151, 6), np.arange(172, 481, 22)])
    c.ground(far + ox, far + oy, height, c.land((0.10, 0.125, 0.045), (0.2, 0.19, 0.17), extra=extra))
    for road in roads:
        c.road(road, 6.4, (0.31, 0.285, 0.23), lift=0.12)
    dark = (0.055, 0.085, 0.028)
    for k in range(26):
        # The great ring of trees, broken where the four ways enter.
        a = (k + 0.5) * TAU / 26
        if min(away(a, b) for b in (0, math.pi / 2, math.pi, -math.pi / 2)) < 0.17:
            continue
        x, y = polar(47 + 3 * math.sin(k * 2.4), a, ox, oy)
        c.tree(x, y, rng.uniform(9.5, 12), color=dark, detail=2, tall=1.5)
    clear = lambda x, y: math.hypot(x - ox, y - oy) > 74 and min(gap(x, y, w)[0] for w in roads) > 13
    c.spread(360, (ox - 470, ox + 470, oy - 470, oy + 470), clear, (4.5, 8), 0.15, color=dark)
    # The king sits on his great chair, old and worn; an ugly painted stone grins on his shoulders.
    stone = (0.40, 0.385, 0.35)
    x, y = ox + 9, oy + 9
    a = math.radians(225)
    z = c.at(x, y)
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(u, a, x, y))
    for k in range(3):
        c.box(x, y, a, 7.4 - 1.1 * k, 6.6 - 1.1 * k, z - 1, z + 0.6 * (k + 1), stone, ASHLAR)
    h = z + 1.8
    c.box(*put(-0.5, 0), a, 2.7, 3.0, h, h + 1.9, stone, ASHLAR)
    c.box(*put(-1.8, 0), a, 0.6, 3.2, h, h + 6.2, stone, ASHLAR, taper=0.86)
    for s in (-1, 1):
        c.box(*put(-0.3, s * 1.4), a, 2.6, 0.45, h + 1.9, h + 3.0, stone, ASHLAR)
        c.tube([(*put(-0.9, s * 0.55), h + 2.3), (*put(1.1, s * 0.62), h + 2.35), (*put(1.3, s * 0.62), h + 1.1), (*put(1.35, s * 0.62), h + 0.1)], 0.46, stone, ROCK, 8, 0.32)
        c.tube([(*put(-0.9, s * 0.95), h + 4.5), (*put(-0.4, s * 1.35), h + 3.4), (*put(0.7, s * 1.3), h + 3.15)], 0.3, stone, ROCK, 7, 0.24)
        c.box(*put(1.6, s * 0.62), a, 0.9, 0.5, h, h + 0.35, stone, ROCK)
    c.lathe(*put(-0.95, 0), [(0.95, h + 1.9), (0.8, h + 3.0), (1.05, h + 4.2), (0.72, h + 4.8), (0.3, h + 5.0), (0.28, h + 5.2), (0, h + 5.2)], stone, ROCK, 12, squash=0.85)
    q = put(-0.9, 0)
    c.blob(*q, h + 5.75, 0.72, (0.46, 0.43, 0.38), ROCK, 0.95, 0.16, 5, 9)
    c.blob(*polar(0.62, a, *q), h + 6.0, 0.17, (0.55, 0.05, 0.03), PLASTER, 1, 0.05, 3, 7)
    c.box(*polar(0.68, a, *q), a, 0.12, 0.62, h + 5.42, h + 5.52, (0.55, 0.05, 0.03), PLASTER)
    for k in range(18):
        # Idle scrawls on the pedestal and the chair.
        side = rng.choice([-1, 1])
        c.box(*polar(side * 3.32, a + math.pi / 2, *polar(rng.uniform(-3, 3), a, x, y)), a, rng.uniform(0.2, 1.1), 0.06, z + rng.uniform(0.05, 0.3), z + rng.uniform(0.34, 0.55), (0.42, 0.05, 0.03), PLASTER)
    # The old king's head lies by the road, with a coronal of silver and gold.
    x, y = ox - 5.4, oy + 7.4
    z = c.at(x, y)
    c.blob(x, y, z + 0.6, 0.85, stone, ROCK, 1.05, 0.05, 7, 14)
    c.lathe(*polar(0.78, a, x, y), [(0.14, z + 0.35), (0.17, z + 0.6), (0.05, z + 0.85)], stone, ROCK, 6)
    c.tube([(*polar(0.5, a, x, y), z - 0.1), (*polar(1.0, a, x, y), z - 0.1), (*polar(0.9, a, x, y), z + 0.25)], 0.4, stone, ROCK, 7, 0.2)
    for k in range(34):
        b = k * TAU / 34
        c.blob(*polar(0.8, b, x, y), z + 1.03 + 0.05 * math.sin(3 * k), 0.12, ((0.80, 0.79, 0.72), (0.72, 0.52, 0.10), (0.16, 0.24, 0.06))[k % 3], LEAVES, 0.9, 0.2, 2, 5)
    for _ in range(60):
        b, d = rng.uniform(0, TAU), rng.uniform(17, 44)
        x, y = polar(d, b, ox, oy)
        if min(gap(x, y, w)[0] for w in roads) > 5:
            c.blob(x, y, c.at(x, y), rng.uniform(0.5, 1.4), dark, LEAVES, 0.6, 0.25, 3, 6, base=0)
    c.height = before


def ungol(c):
    """The Tower of Cirith Ungol under the pass, turned towards Mordor."""
    noise, rng = c.noise, c.rng
    ox, oy = UNGOL
    road = spline([(ox + 62, oy - 40), (ox + 112, oy - 78), (ox + 150, oy - 170), (ox + 215, oy - 200), (ox + 235, oy - 90), (ox + 300, oy - 20), (ox + 460, oy - 60)], 6)
    path = spline([(ox - 205, oy + 118), (ox - 130, oy + 122), (ox - 70, oy + 112), (ox - 10, oy + 92), (ox + 40, oy + 62), (ox + 84, oy + 6), (ox + 90, oy - 40)], 6)

    def height(x, y):
        u, v = np.asarray(x, float) - ox, np.asarray(y, float) - oy
        wild = noise.broken(u + 70, v, 150, 5)
        # The mountain wall in the west with the cleft between two black horns.
        wall = np.maximum(0, -u - 38 + 16 * noise(u, v, 60))
        z = 62 + np.minimum(wall * (1.5 + 1.1 * wild), 150 + 90 * wild)
        for hx, hy, high in ((-150, 178, 285), (-170, 66, 262)):
            d = np.hypot((u - hx) * 0.8, v - hy) + 9 * noise(u, v, 26)
            z = np.maximum(z, 62 + (high - 62) * np.maximum(0, 1 - d / 112) ** 0.8)
        # Below the shelf of the tower the cliff falls to the Morgai.
        fall = np.maximum(0, u - 96 + 0.42 * v * (v < 0) * -1 + 20 * noise(u, v, 70))
        z = z - 118 * smooth(0, 120, fall) - 0.10 * fall + 26 * (wild - 0.4) * smooth(20, 160, fall)
        far = np.maximum(0, u - 330)
        z = z + np.minimum(far, 160) * 0.5 * wild * smooth(0, 60, far)
        for line, w, rise in ((road, 11, ((0, 60), (0.16, 57), (1, -60))), (path, 7, ((0, 176), (0.3, 150), (0.85, 62), (1, 60)))):
            d, t = gap(x, y, line)
            level = np.interp(t, *zip(*rise))
            z = z + (level - z) * smooth(w * 1.9, w * 0.7, d)
        flat = smooth(92, 74, np.hypot((u - 14) * 0.98, v))
        return z + (60 - z) * flat * smooth(-62, -40, u)

    before = c.height
    xs = np.concatenate([np.arange(-420, -240, 20), np.arange(-240, 261, 6.5), np.arange(275, 560, 20)])
    ys = np.concatenate([np.arange(-420, -230, 20), np.arange(-230, 251, 6.5), np.arange(265, 421, 20)])
    c.ground(xs + ox, ys + oy, height, c.land((0.085, 0.075, 0.062), (0.088, 0.078, 0.075)))
    for line, w in ((road, 9), (path, 3.6)):
        c.road(line, w, (0.15, 0.13, 0.115), lift=0.4)
    dark, edge = (0.125, 0.112, 0.108), (0.15, 0.135, 0.13)
    fire = (0.75, 0.17, 0.02)
    # Three tiers, each set back towards the mountain. Their outer walls run to a point in the east.
    tier = lambda k: [(ox - 50, oy - 46 + 9 * k), (ox + 34 - 25 * k, oy - 46 + 9 * k), (ox + 62 - 27 * k, oy), (ox + 34 - 25 * k, oy + 46 - 9 * k), (ox - 50, oy + 46 - 9 * k)]
    foot = 58.0
    for k, high in enumerate((36, 31, 27)):
        ring = np.array(tier(k))
        top = foot + high
        c.prism(ring, foot - (16 if k == 0 else 1), top, dark, BASALT, top_color=(0.12, 0.11, 0.105), top_kind=PAVING, taper=0.97)
        inner = ring.mean(0) + (ring - ring.mean(0)) * 0.965
        c.wall(np.vstack([dense(np.vstack([inner, inner[:1]]), 6)]), top - 2, top + 2.6, 2.2, edge, BASALT, merlons=3, tall=1.8, closed=True, batter=0)
        for p, q in zip(ring, np.roll(ring, -1, 0)):
            b = math.atan2(q[1] - p[1], q[0] - p[0]) - math.pi / 2
            run = math.dist(p, q)
            if math.cos(b) < -0.8:
                continue
            for t in np.arange(7, run - 5, 9.5):
                e = p + (q - p) * t / run
                c.box(*polar(0.6, b, *e), b, 2.6, 2.0, foot - 6, top - 5, edge, BASALT, taper=0.6)
            for level in (9, 18, 26):
                if level > high - 5:
                    continue
                for t in np.arange(11.5, run - 6, 9.5):
                    if rng.random() < 0.7:
                        lit = rng.random() < 0.5
                        c.window(*(p + (q - p) * t / run), foot + level, b, 1.1, 3.0, color=fire if lit else (0.01, 0.01, 0.011), frame=0.0, out=0.9, glow=lit)
        c.tower(*(ring[2] - (3, 0)), foot - 8, 7 - k, high + 20 - 2 * k, dark, BASALT, sides=8, windows=2)
        foot = top
    # The turret on the roof, with the one red-lit window.
    x, y = ox - 34, oy + 2
    c.tower(x, y, foot - 1, 7.5, 38, dark, BASALT, sides=8, windows=0)
    for k in range(8):
        b = k * TAU / 8 + math.pi / 8
        c.lathe(*polar(8, b, x, y), [(0.8, foot + 36), (0.5, foot + 42), (0, foot + 50)], (0.06, 0.055, 0.055), METAL, 4, flat=True)
        if k in (0, 7, 3):
            c.window(*polar(7.2, b, x, y), foot + 24, b, 1.5, 3.6, color=fire, frame=0.0, out=0.7, glow=True)
    c.house(ox - 36, oy - 18, 0, 13, 8, foot, 4, 4, (0.09, 0.08, 0.08), dark, BASALT, windows=False, chimney=0)
    # The outer wall, thirty feet high, with overhanging courses, and the gate of the Two Watchers.
    g = (ox + 60, oy - 38)
    b = math.atan2(-38, 60)
    outer = [(ox - 46, oy - 82), (ox + 4, oy - 80), polar(11, b - math.pi / 2, *g), g, polar(11, b + math.pi / 2, *g), (ox + 88, oy + 8), (ox + 54, oy + 62), (ox - 4, oy + 80), (ox - 46, oy + 80)]
    for part in (outer[:3], outer[4:]):
        line = dense(np.array(part, float), 5)
        c.wall(line, 48, 72, 4, edge, BASALT, merlons=3, tall=1.8, batter=0.02)
        for p, q in zip(line, line[1:]):
            m = (p + q) / 2
            w = math.atan2(*(q - p)[::-1])
            c.box(*polar(2.0, w - math.pi / 2, *m), w, math.dist(p, q), 1.6, 69.4, 71.2, edge, BASALT)
    c.arch(*g, b, 9, 11, 7, 19, 17, 60, edge, BASALT)
    for s in (-1, 1):
        c.tower(*polar(s * 13, b + math.pi / 2, *g), 46, 5.6, 34, dark, BASALT, sides=8, windows=1)
        # Each Watcher has three joined bodies and three heads that face outward, inward and across the way.
        x, y = polar(s * 6.4, b + math.pi / 2, *polar(8.5, b, *g))
        z = max(c.at(x, y), 57)
        pale = (0.21, 0.19, 0.185)
        c.box(x, y, b, 3.6, 3.6, z - 5, z + 2.2, edge, BASALT)
        c.lathe(x, y, [(1.6, z + 2.2), (1.7, z + 3.8), (1.0, z + 6.2), (0.5, z + 6.8), (0, z + 6.8)], pale, ROCK, 9)
        for turn in (0, math.pi, -s * math.pi / 2):
            h = polar(0.85, b + turn, x, y)
            c.blob(*h, z + 7.3, 0.72, pale, ROCK, 1.1, 0.12, 4, 8)
            c.lathe(*polar(0.6, b + turn, *h), [(0.3, z + 7.4), (0.22, z + 7.0), (0, z + 6.4)], pale, ROCK, 5)
            c.blob(*polar(0.62, b + turn, *h), z + 7.6, 0.12, (0.9, 0.25, 0.05), GLOW, 1, 0, 2, 5)
            c.tube([(*polar(1.3, b + turn + 0.4, x, y), z + 4.6), (*polar(2.0, b + turn, x, y), z + 3.4), (*polar(1.9, b + turn, x, y), z + 2.3)], 0.28, pale, ROCK, 5, 0.14)
    for _ in range(70):
        # Litter of the fight between two bands of orcs.
        x, y = ox + rng.uniform(-30, 80), oy + rng.uniform(-74, 74)
        z = c.at(x, y)
        if abs(z - 60) < 1.5:
            c.box(x, y, rng.uniform(0, 3), rng.uniform(0.5, 1.7), rng.uniform(0.2, 0.7), z - 0.1, z + rng.uniform(0.1, 0.5), c.tint((0.10, 0.075, 0.06), 0.3), TIMBER)
    for _ in range(80):
        x, y = ox + rng.uniform(-200, 460), oy + rng.uniform(-380, 380)
        if min(gap(x, y, road)[0], gap(x, y, path)[0]) > 12 and math.hypot(x - ox, y - oy) > 110:
            c.boulder(x, y, rng.uniform(1.6, 6), color=(0.085, 0.076, 0.072))
    c.height = before
