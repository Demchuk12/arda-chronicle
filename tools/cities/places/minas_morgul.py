"""Minas Morgul in its valley: pale walls, the corpse-light, the bridge and the flowers.

The Two Towers, book IV, chapter 8. The city on a rock-seat upon the black knees of the Ephel
Duath, all dark about it but lit with light paler than the moon in eclipse; walls and tower
with countless black holes looking inward; the topmost course of the tower revolving slowly;
a white bridge with carven figures at its head, and shadowy meadows of pale flowers.
The gate stands in the northward walls. That those walls bend like the new moon, with ledges
climbing behind them and the tower grown into the cliff, is our own reading of the old name,
the Tower of the Moon.
"""

import math

import numpy as np

from kit import *

S = 1.35
STREAM = svg("M900-60Q500-120 250-96Q150-70 82-104T-70-60Q-112-10-150 40T-250 78Q-500 160-900 120", S, 8)[0]
ROAD = svg("M-900 60Q-420 20-250 0Q-190-30-140-28L-74-6", S)[0]
PASS = svg("M-146-28Q-118-84-52-116T72-152T190-196Q300-230 420-300", S)[0]
PALE_ = (0.30, 0.36, 0.32)
ROOF = (0.085, 0.10, 0.098)
GLIMMER = (0.09, 0.26, 0.18)
# The front wall is an arc round a point in the valley, hollow towards the north.
FOCUS, FRONT = (62.0, 44.0), 128.0
WEST, EAST = math.radians(214), math.radians(352)
GATE = math.radians(246)
TOWER = math.radians(289)
LEDGE, RISE = 37.0, 23.0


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


def build():
    c = City(2002)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        f, a = behind(x, y)
        stream, _ = gap(x, y, STREAM)
        south = np.maximum(0, -y - 90 + 0.32 * x + 30 * noise(x, y, 110))
        north = np.maximum(0, y - 210 + 0.12 * x + 30 * noise(x, y, 110))
        east = np.maximum(0, x - 260 + 30 * noise(x, y, 90)) * smooth(26, 110, stream)
        wild = noise.broken(x, y, 210, 5)
        steep = np.maximum(np.maximum(south * 1.15, north * 0.95), east) * (0.62 + 0.8 * (wild - 0.35)) * smooth(22, 90, stream)
        horn = smooth(WEST - 0.16, WEST - 0.02, a) * smooth(EAST + 0.16, EAST + 0.02, a)
        over = np.maximum(0, f - deep(a))
        cliff = over * (1.5 + 1.5 * wild) * smooth(330, 120, over)
        ledges = 30 + RISE * (smooth(LEDGE - 3, LEDGE + 3, f) + smooth(2 * LEDGE - 3, 2 * LEDGE + 3, f)) * (f < deep(a) + 40)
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
        yield 0.9 * town, (0.17, 0.195, 0.18), PAVING
        yield 0.9 * smooth(5, 2.6, gap(x, y, ROAD)[0]), (0.24, 0.26, 0.23), GRASS
        yield 0.8 * smooth(4, 2, gap(x, y, PASS)[0]), (0.16, 0.17, 0.155), GRASS

    far = np.concatenate([np.arange(-1500, -360, 48), np.arange(-360, -260, 9)])
    grid = np.concatenate([far, np.arange(-258, 259, 5.4), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.060, 0.075, 0.052), (0.075, 0.075, 0.08), extra=extra))
    c.river(STREAM, 14, -2.6, (0.05, 0.085, 0.07))
    road = dense(ROAD, 5)
    road = spline([*road[road[:, 0] < -230][::8], (-190, 13), (-168, 14)], 5)
    c.road(road, 7.5, (0.25, 0.27, 0.24), lift=0.3)
    c.road(dense(PASS, 5), 4, (0.17, 0.18, 0.165), lift=0.3)
    city(c)
    tower(c)
    bridge(c)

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


def turret(c, x, y, z0, z1, r):
    c.lathe(x, y, [(r * 1.25, z0), (r, z0 + 14), (r * 0.9, z1), (r * 1.2, z1 + 3), (r * 1.2, z1 + 4.6), (0, z1 + 4.6)], PALE_, ASHLAR, 6, flat=True)
    claws(c, x, y, r * 1.08, z1 + 4, 6, r * 1.9)


def city(c):
    rng = c.rng
    # Three crescent walls, each above and behind the last one, all looking down on the gate.
    for n, (lo, hi) in enumerate(((WEST, EAST), (math.radians(236), math.radians(331)), (math.radians(255), math.radians(318)))):
        f, base = LEDGE * n, 30 + RISE * n
        high = base + 17 - 2 * n
        arc_ = np.linspace(hi, lo, int((hi - lo) * (FRONT + f) / 6))
        for part in (arc_[arc_ > GATE + 7 / FRONT], arc_[arc_ < GATE - 7 / FRONT]) if n == 0 else (arc_,):
            c.wall(np.array([spot(f, a) for a in part]), base - 30, high, 5, PALE_, batter=0.07, merlons=3.2, tall=1.9)
        count = (9, 6, 4)[n]
        stops = np.linspace(lo, hi, count)
        for k, a in enumerate(stops):
            if n == 0 and abs(a - GATE) < 0.12:
                continue
            end = k in (0, count - 1)
            turret(c, *spot(f - 1, a), base - 32, high + (34 - 9 * n if end else 9 + 5 * (k % 2)), 9.5 if end and n == 0 else 7 - n)
        for a, b in zip(stops, stops[1:]):
            m = (a + b) / 2
            for u in (0.28, 0.72):
                q = a + (b - a) * u
                if n or abs(q - GATE) > 0.13:
                    holes(c, *spot(f - 3.3, q), q + math.pi, base - 20 if n else base, 33 if n else 17, (b - a) * (FRONT + f) * 0.36)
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
            if rng.random() < 0.16:
                c.ruin(x, y, m + math.pi / 2, size, 9, base, 12, PALE_, 3)
            else:
                c.house(x, y, m + math.pi / 2, size, 9, base, rng.uniform(8, 19), rng.uniform(6, 11), ROOF, np.asarray(PALE_) * 0.85, ASHLAR, sunk=1.5, chimney=0, door=False, hip=0.4 if rng.random() < 0.3 else 0)
    # The gate, a black mouth between two leaning towers.
    g = spot(0, GATE)
    c.arch(*g, GATE + math.pi, 8, 14, 9, 18, 23, 28, PALE_, door=(0.012, 0.014, 0.014))
    for side in (-1, 1):
        turret(c, *polar(side * 14, GATE + math.pi / 2, *g), 0, 66, 6.4)
    # The road climbs the forecourt from the bridge.
    way = WAY
    c.road(way, 8, (0.27, 0.30, 0.27), lift=0.5)
    for p in way[3:-3:4]:
        for side in (-7, 7):
            q = p + (side * 0.6, side * 0.8)
            z = c.at(*q)
            c.lathe(*q, [(0.8, z - 1), (0.5, z + 4), (0.9, z + 4.6), (0, z + 7)], PALE_, ASHLAR, 5, flat=True)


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


def bridge(c):
    a, b = np.array(ROAD[-1]) + (-62, 6), np.array(ROAD[-1])
    d = (b - a) / np.linalg.norm(b - a)
    w = math.atan2(d[1], d[0])
    p, q = a - d * 4, b + d * 14
    c.bridge((*p, c.at(*p) + 1.2), (*q, max(c.at(*q), 6) + 1.2), 9, 1.6, (0.36, 0.42, 0.38), 3, 3.6, 1.2, foot=-6, pier=3.4)
    # Carved figures, cunningly wrought in forms human and bestial, all corrupt and loathsome.
    for end, h in ((p, c.at(*p)), (q, max(c.at(*q), 6))):
        for side in (-1, 1):
            u = polar(side * 7.2, w + math.pi / 2, *end)
            c.box(*u, w, 3.6, 3.6, h - 4, h + 4, (0.36, 0.42, 0.38), ASHLAR)
            c.blob(*u, h + 6.2, 2.0, (0.33, 0.39, 0.35), ROCK, 1.3, 0.3, 4, 7, base=-0.9)
            c.blob(*polar(1.0, w + math.pi, *u), h + 9.2, 1.15, (0.33, 0.39, 0.35), ROCK, 1.0, 0.25, 3, 6, base=-0.9)
            for wing in (-1, 1):
                v = polar(wing * 2.4, w + math.pi / 2, *u)
                f = [(*u, h + 7.5), (*v, h + 10.5), (*polar(1.4, w, *v), h + 6.5), (*u, h + 5)]
                c.quads(f, (0.30, 0.36, 0.32), ROCK)
                c.quads(f[::-1], (0.30, 0.36, 0.32), ROCK)
