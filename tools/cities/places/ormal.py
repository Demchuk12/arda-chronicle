"""Ormal, the Lamp of the south, before and after Melkor threw it down.

The Silmarillion, chapter 1; see tools/cities/lamps.py for the words of the book. The first beasts came
forth in the Spring and dwelt in the grassy plains, by the rivers and in the shadow of the woods. When the
pillars fell, lands were broken, the seas rose in tumult and destroying flame was poured out over the Earth.
The warm plain of the south and the plan of the ruin are ours.
"""

import math

import numpy as np

from kit import *
from lamps import WARM, beast, both, fern, fluted, giant, lamp, mist, stairs_up, stone_mountains
from places.barad_dur import FIRE

HIGH = 2600
RANGE = spline([(-5400, 2500), (-3900, 3700), (-1700, 4300), (900, 4100), (3200, 4500), (5600, 3300)], 200)
RIVER = spline([(-2400, 3000), (-1500, 1700), (-1250, 700), (-900, -100), (-1000, -900), (-300, -1700), (200, -2700), (-200, -4400)], 60)
POOLS = ((900, -900, 330, 190), (1500, 600, 260, 170), (-1900, -1500, 380, 220))
FALLEN = (0.0, -13000.0)
MEADOW = (0.205, 0.185, 0.060)
LUSH = (0.120, 0.175, 0.035)
GOLDEN = (0.30, 0.22, 0.045)


def build():
    c = City(134)
    c.proud = 0.1
    noise, rng = c.noise, c.rng

    def pools(x, y):
        d = 1e9
        for u, v, a, b in POOLS:
            d = np.minimum(d, (np.hypot((x - u) / a, (y - v) / b) - 1) * (a + b) / 2)
        return d + 46 * noise(x, y, 210)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        z = 16 * noise.soft(x, y, 700) + 90 * smooth(900, 3000, r) * noise.soft(x, y, 1300) + 12
        z = np.maximum(z, stone_mountains(c, x, y, [(RANGE, 700, 1500)], 800))
        z = z + (46 - z) * smooth(760, 450, r + 40 * noise(x, y, 160) * smooth(460, 620, r))
        d, _ = gap(x, y, RIVER)
        z = z + (np.minimum(z, 4) - z) * smooth(360, 70, d)
        z = z - 16 * smooth(78, 36, d + 14 * noise(x, y, 90))
        m = pools(x, y)
        z = z + (np.minimum(z, 5) - z) * smooth(240, 30, m)
        return z - 18 * smooth(12, -80, m)

    def extra(x, y, z, slope):
        level = smooth(0.7, 0.3, slope)
        wet = np.minimum(gap(x, y, RIVER)[0] - 70, pools(x, y))
        yield smooth(330, 30, wet + 90 * noise(x, y, 170)) * 0.85 * level, LUSH, GRASS
        yield smooth(0.0, 0.5, noise(x, y, 260)) * 0.6 * level, (0.150, 0.175, 0.050), GRASS
        yield smooth(0.3, 0.6, noise(x, y, 120)) * 0.6 * level, (0.300, 0.225, 0.085), GRASS

    far = np.concatenate([np.arange(1900, 3200, 95), np.arange(3250, 7600, 230)])
    near = np.arange(-1862, 1863, 38.0)
    # The land runs on to the horizon; the south ends sooner, for the ruin stands beyond it.
    more = np.arange(8300, 17000, 900)
    xs = np.concatenate([-more[::-1], -far[::-1], near, far, more])
    c.ground(xs, xs[xs > -8000], height, c.land(MEADOW, (0.32, 0.25, 0.18), steep=(0.55, 1.0), extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.sea(np.arange(-2700, 2100, 160), np.arange(-4500, 3100, 160), -2.0, (0.060, 0.115, 0.110), step=26)
    lamp(c, 0, 0, 52, HIGH, WARM)
    stairs_up(c, 0, 0, 52, HIGH, WARM)
    garden(c)
    way = RIVER[:, :2]

    def clear(x, y, own=0.0):
        return math.hypot(x, y) > 470 + own and np.hypot(*(way - (x, y)).T).min() > 90 + own and float(pools(np.float64(x), np.float64(y))) > 22 + own

    spots = []
    for x, y, h in ((-640, -640, 330), (1250, -1450, 410), (760, 420, 300), (-1750, 250, 450), (1900, -300, 420), (300, 1250, 380), (-600, 1100, 430), (1500, 1500, 440), (-1500, -1900, 400), (2500, 900, 430), (-2700, -700, 420), (700, -2100, 380), (-900, 2100, 420), (560, -560, 220), (2300, -1900, 390)):
        if clear(x, y, h * 0.1):
            giant(c, x, y, 1.75 * h, (LUSH, GOLDEN, (0.165, 0.180, 0.040))[int(rng.integers(0, 3))], trunk=(0.22, 0.155, 0.095))
            spots.append((x, y, h))
    for x, y, h in spots:
        for _ in range(12):
            q = polar(h * rng.uniform(0.12, 0.42), rng.uniform(0, TAU), x, y)
            if clear(*q):
                fern(c, *q, rng.uniform(9, 22), c.tint((0.13, 0.19, 0.045), 0.2))
    wet = lambda x, y: min(np.hypot(*(way - (x, y)).T).min() - 70, float(pools(np.float64(x), np.float64(y))))
    ok = lambda x, y: clear(x, y, 14) and c.at(x, y) < 260 and (wet(x, y) < 260 or float(noise(np.float64(x), np.float64(y), 420)) > 0.2)
    c.spread(3000, (-2400, 2300, -2600, 2100), ok, size=(14, 32), pines=0.0, color=LUSH, detail=-1)
    herds(c, clear)
    for b, r, z in ((0.9, 340, 1650), (2.6, 420, 1450), (4.3, 380, 1820), (5.8, 460, 1280)):
        mist(c, *polar(r, b), z, 260, rng, 9, tone=(0.92, 0.86, 0.76))
    fallen(c)
    c.reach = 160
    return c


def garden(c):
    """Rings of gold and green round the foot."""
    r0 = HIGH * 0.132
    c.lathe(0, 0, [(r0 + 80, 40), (r0 + 78, 52.6), (r0 - 8, 52.6)], (0.50, 0.42, 0.30), PAVING, 72)
    for k in range(12):
        b = (k + 0.5) * TAU / 12
        x, y = polar(r0 + 44, b)
        c.lathe(x, y, [(15, 50), (15, 56), (12.6, 56), (12.6, 54)], WARM["trim"], METAL, 24)
        c.tree(x, y, 11, 54, color=GOLDEN, detail=1)
    for k in range(4):
        b = k * TAU / 4
        path = spline([polar(q, b - 0.10 * math.sin(q / 190)) for q in range(int(r0 + 60), 980, 60)], 14)
        c.road(path, 24, (0.50, 0.43, 0.32), lift=0.8)


def herds(c, clear):
    """The first beasts on the plain: elk and wild oxen, and elephants by the water."""
    rng = c.rng
    coats = {"elk": (0.250, 0.150, 0.080), "ox": (0.120, 0.078, 0.052), "elephant": (0.205, 0.185, 0.165)}
    for x0, y0, n, sort, size in ((560, -1330, 34, "elk", 5.4), (690, -1190, 13, "ox", 6.6), (770, -1090, 7, "elephant", 13), (-420, -900, 16, "ox", 6.6), (1250, 150, 18, "elk", 5.4), (-1500, -500, 6, "elephant", 13)):
        way = rng.uniform(0, TAU)
        kept = []
        for _ in range(n * 4):
            spread = 1.0 if sort != "elephant" else 0.8
            x, y = x0 + rng.normal(0, 70 * spread), y0 + rng.normal(0, 42 * spread)
            if len(kept) >= n or not clear(x, y) or any(math.hypot(x - u, y - v) < size * 2.2 for u, v in kept):
                continue
            kept.append((x, y))
            young = rng.random() < 0.18
            beast(c, x, y, c.at(x, y), way + rng.normal(0, 0.55), size * (rng.uniform(0.45, 0.6) if young else rng.uniform(0.88, 1.12)), sort, rng, c.tint(coats[sort], 0.22))


def fallen(c):
    """The pillar broken, fire over the land and the sea coming in."""
    X, Y = FALLEN
    noise, rng = c.noise, np.random.default_rng(71)
    keep = c.height, c.at, c.bed
    way = spline([(170, 60), (700, 240), (1250, 300), (1900, 520)], 40)
    rifts = [spline(p, 30) for p in ([(1980, 560), (1500, 60), (900, -120), (520, -520), (60, -760), (-500, -1300)], [(1500, 60), (1250, -600), (900, -1150)], [(520, -520), (120, -300), (-360, -340), (-900, -90)], [(1980, 560), (2050, 1100), (1500, 1450), (700, 1350), (100, 900)])]

    def land(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        u, v = x - X, y - Y
        wild = noise.broken(x, y, 420, 5)
        z = 70 * noise.soft(x, y, 500) + 120 * np.maximum(0, wild - 0.45) + 30
        r = np.hypot(u, v)
        z = z + (62 - z) * smooth(620, 330, r)
        # The vessel struck here and ploughed the ground up.
        pit = np.hypot(u - 2040, v - 580)
        z = z + 150 * np.exp(-(((pit - 420) / 130) ** 2)) * (0.5 + wild) - 210 * smooth(400, 120, pit)
        for line in rifts:
            d, _ = gap(u, v, line)
            z = z + 26 * np.exp(-(((d - 80) / 40) ** 2)) - 92 * smooth(66, 26, d + 16 * noise(x, y, 70))
        # The sea comes in from the south-west.
        coast = u * 0.35 + v + 900 + 260 * noise(x, y, 640) + 70 * noise(x, y, 180)
        z = z * smooth(-40, 330, coast) - 60 * smooth(60, -260, coast)
        return z

    def extra(x, y, z, slope):
        u, v = x - X, y - Y
        near = np.minimum.reduce([gap(u, v, line)[0] for line in rifts])
        yield np.ones_like(z) * 0.72 * smooth(0.9, 0.5, slope), (0.070, 0.058, 0.050), BASALT
        yield smooth(0.1, 0.5, noise(x, y, 220)) * 0.6 * smooth(200, 420, near), (0.135, 0.115, 0.055), GRASS
        yield smooth(190, 60, near + 30 * noise(x, y, 60)) * 0.9, (0.030, 0.025, 0.024), BASALT

    grid = np.concatenate([-np.arange(1900, 4300, 110)[::-1], np.arange(-1870, 2700, 36.0), np.arange(2750, 4300, 110)])
    c.ground(X + grid, Y + grid, land, c.land((0.10, 0.085, 0.055), (0.12, 0.095, 0.080), steep=(0.5, 0.95), extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.sea(X + np.arange(-4200, 2600, 260), Y + np.arange(-4200, 1800, 260), 0.0, (0.060, 0.085, 0.090), step=44)
    for line in rifts:
        p = line + (X, Y)
        level = np.convolve(np.pad(land(p[:, 0], p[:, 1]), 6, mode="edge"), np.ones(13) / 13, "valid")
        c.river(np.column_stack([p, np.maximum(2.5, level + 34)]), 96, color=FIRE, kind=GLOW)
    # The foot still stands with a jagged stump on it.
    H = HIGH
    stone = np.asarray(WARM["stone"]) * 0.85
    for k, (r, h) in enumerate(((0.132, 0.010), (0.116, 0.020), (0.100, 0.031), (0.086, 0.043), (0.072, 0.057), (0.060, 0.073))):
        low = (0, 0.010, 0.020, 0.031, 0.043, 0.057)[k]
        c.lathe(X, Y, [(r * H, 55 + (low - (0.03 if k == 0 else 0.001)) * H), (r * 0.995 * H, 55 + h * H), (r * 0.80 * H, 55 + h * H)], stone, ASHLAR, 40)
    a = np.linspace(0, TAU, 65)
    crack = 230 + 95 * np.sin(a * 2 + 1.0) + 60 * np.abs(np.sin(a * 6.5)) + 34 * np.sin(a * 17)
    crack[-1] = crack[0]
    ring = 1 - 0.13 * np.abs(np.sin(a * 8))
    rows = np.stack([np.column_stack([X + r * H * ring * np.cos(a), Y + r * H * ring * np.sin(a), 55 + 0.073 * H + t * crack]) for t, r in ((0, 0.0585), (0.2, 0.047), (0.6, 0.0415), (1, 0.040))])
    c.surface(rows, stone, PLASTER, True)
    c.surface((rows * (0.86, 0.86, 1) + (0.14 * X, 0.14 * Y, 0))[:, ::-1], np.asarray(stone) * 0.5, ROCK, True)
    c.lathe(X, Y, [(0.036 * H, 55 + 0.073 * H + 90), (0, 55 + 0.073 * H + 104)], stone * 0.7, ROCK, 20)
    # Lengths of the shaft lie where they fell, each a hill in itself.
    for t0, t1, r in ((0.03, 0.19, 98), (0.23, 0.40, 88), (0.45, 0.60, 80), (0.66, 0.80, 72)):
        i, j = (int(q * (len(way) - 1)) for q in (t0, t1))
        p, q = way[i] + (X, Y), way[j] + (X, Y)
        tilt = rng.uniform(-16, 16)
        drum(c, (*p, c.at(*p) + r * 0.55 + tilt), (*q, c.at(*q) + r * 0.55 - tilt), r, stone, rng)
    # The broken vessel burns in the hollow it made.
    x, y = X + 2040, Y + 580
    z = c.at(x, y)
    c.blob(x, y, z + 30, 170, (1.0, 0.72, 0.32), GLOW, 0.62, 0.22, 7, 18, base=-0.4)
    for k in range(12):
        b = k * TAU / 12
        lean = rng.uniform(0.5, 1.25)
        c.tube(spline([(*polar(120, b, x, y), z - 10), (*polar(200 * lean, b, x, y), z + 120), (*polar(190 * lean, b + 0.12, x, y), z + 235 - 90 * lean)], 24), 8, np.asarray(WARM["trim"]) * 0.8, METAL, 6, 2.0)
    # Petals of the vessel and rings of the shaft lie torn about.
    for k in range(9):
        b = k * TAU / 9 + rng.uniform(-0.25, 0.25)
        q = polar(rng.uniform(250, 390), b, x, y)
        t = np.linspace(0, 1, 9)
        wide = 46 * np.sqrt(np.clip(1 - t**3, 0, 1)) * (0.7 + 0.5 * t)
        long, bow = rng.uniform(110, 170), rng.uniform(0.2, 0.9)
        turn = rng.uniform(0, TAU)
        d, e = np.array(polar(1, turn)), np.array(polar(1, turn + math.pi / 2))
        foot = c.at(*q) - 14
        sheet = np.stack([np.column_stack([q[0] + d[0] * long * t + e[0] * wide * m, q[1] + d[1] * long * t + e[1] * wide * m, foot + long * bow * np.sin(t * 2.2) + 10 * m * m]) for m in np.linspace(-1, 1, 5)], 1)
        both(c, sheet, stone * 0.8, PLASTER)
        c.tube(sheet[:, 2], 3.4, np.asarray(WARM["trim"]) * 0.7, METAL, 4, 1.2)
    for _ in range(330):
        i = rng.integers(0, len(way))
        q = way[i] + (X, Y) + rng.normal(0, 150, 2)
        size = 5 + 32 * rng.random() ** 3
        if c.at(*q) > 6:
            c.box(*q, rng.uniform(0, 3), size * 1.7, size, c.at(*q) - size * 0.4, c.at(*q) + size * 0.7, c.tint(stone, 0.2), PLASTER) if rng.random() < 0.6 else c.boulder(*q, size, color=(0.12, 0.10, 0.085))
    burning(c, X, Y, rifts, rng)
    c.height, c.at, c.bed = keep


def drum(c, p, q, r, stone, rng):
    """One fallen length of the fluted shaft, with ragged ends."""
    p, q = np.array(p, float), np.array(q, float)
    d = (q - p) / np.linalg.norm(q - p)
    side = np.cross(d, (0, 0, 1))
    side /= np.linalg.norm(side)
    up = np.cross(side, d)
    a = np.linspace(0, TAU, 49)
    ring = r * (1 - 0.13 * np.abs(np.sin(a * 8)))
    round_ = lambda s: np.outer(ring * s * np.cos(a), side) + np.outer(ring * s * np.sin(a), up)
    torn = lambda k: (rng.uniform(-0.35, 0.35, 49) * r) * np.where(np.arange(49) % 48, 1, 0)
    ends = [torn(0), torn(1)]
    rows = [p + round_(1) + np.outer(ends[0], d), p + (q - p) * 0.35 + round_(1), p + (q - p) * 0.7 + round_(0.98), q + round_(0.97) + np.outer(ends[1], d)]
    c.surface(np.stack(rows), stone, PLASTER, True)
    c.surface(np.stack(rows)[:, ::-1], np.asarray(stone) * 0.6, PLASTER, True)
    # The gilded bands went down with it.
    for t in (0.2, 0.74):
        m = p + (q - p) * t
        c.surface(np.stack([m + round_(1.02) - d * 13, m + round_(1.09) - d * 9, m + round_(1.09) + d * 9, m + round_(1.02) + d * 13]), np.asarray(WARM["trim"]) * 0.75, METAL, True)
    for m, way in ((p + d * r * 0.42, 1), (q - d * r * 0.42, -1)):
        g = np.stack([m + round_(0.98), m + round_(0.02) + d * way * r * 0.2])
        for sheet in (g, g[:, ::-1]):
            c.surface(sheet, np.asarray(stone) * 0.75, ROCK, True, flat=True)


def burning(c, X, Y, rifts, rng):
    """Dead trees, flames along the rifts and pillars of smoke."""
    for _ in range(420):
        x, y = X + rng.uniform(-1500, 2500), Y + rng.uniform(-1300, 1700)
        d = min(gap(x - X, y - Y, line)[0] for line in rifts)
        if d < 95 or c.at(x, y) < 8 or math.hypot(x - X, y - Y) < 420:
            continue
        z, h = c.at(x, y), rng.uniform(26, 80)
        lean = np.array(polar(h * rng.uniform(0.05, 0.4), rng.uniform(-0.6, 0.9)))
        tip = np.array([x, y]) + lean
        c.tube([(x, y, z - 3), (*(np.array([x, y]) + lean * 0.4), z + h * 0.5), (*tip, z + h)], h * 0.045, (0.035, 0.028, 0.024), TIMBER, 5, 0.4)
        for s in (0.45, 0.62, 0.78):
            m = np.array([*(np.array([x, y]) + lean * s), z + h * s])
            c.tube([m, m + (*polar(h * 0.22, rng.uniform(0, TAU)), h * 0.16)], h * 0.016, (0.035, 0.028, 0.024), TIMBER, 4, 0.2)
        if rng.random() < 0.3:
            c.flame(x, y, z, rng.uniform(16, 25), 4, 0.5)
    for line in rifts:
        for k in range(0, len(line), 5):
            x, y = line[k] + (X, Y) + rng.normal(0, 30, 2)
            c.flame(x, y, max(3, c.at(x, y) + 30), rng.uniform(16, 26), 5, 1.0)
        for k in range(8, len(line), 30):
            x, y = line[k] + (X, Y)
            t = np.linspace(0, 1, 12)
            c.smoke(np.column_stack([x + 620 * t**1.4, y + 260 * t**1.2, max(5, c.at(x, y)) + 40 + 900 * t]), 26 + 110 * t, dense=0.34, each=4)
