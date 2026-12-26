"""Hildorien, the land where Men awoke, at the first rising of the Sun.

The Silmarillion, chapter 12: a land in the east of Middle-earth. The first Sun rose in the west, the opening
eyes of Men were turned towards it, and their feet for the most part strayed that way. The flowers that had
slept opened under the new light. The Ambarkanta map puts Hildorien on the eastern shore, shut in on three
sides by the Mountains of the Wind. Gilfanon's Tale in The Book of Lost Tales tells of a dale of sleep inside
a ring of mountains, with deep fragrant grass and a passage through the mountain wall. The stream, the
groves, the pass in the west and the first shelters are a reconstruction.
"""

import math

import numpy as np

from kit import *
from lamps import beast, crowd, lying, person

ROCK_ = (0.315, 0.285, 0.245)
STREAM = [(-470, 560, 150), (-420, 470, 96), (-372, 400, 62), (-330, 330, 40), (-250, 236, 25), (-150, 150, 19), (-70, 52, 15.75), (-54, 40, 15.65)]
OUTLET = [(70, -34, 15.55), (90, -46, 15.6), (170, -110, 13.6), (290, -86, 10.5), (400, -140, 7.5), (500, -120, 4.0), (580, -160, 1.2), (668, -166, -0.4)]
POOL = (16, 6, 74, 46)
WAY = [(-60, -150), (-190, -110), (-330, -36), (-480, -10), (-640, 14), (-800, 0), (-960, -20), (-1300, -60), (-1700, -40)]
GLADES = ((40, -210, 46), (-120, -230, 38), (150, 130, 40))
CAMP = (250, 218)


def build():
    c = City(1)
    c.proud = 0.1
    noise, rng = c.noise, c.rng
    stream, outlet, way = spline(STREAM, 6), spline(OUTLET, 6), spline(WAY, 8)
    fall = stream[:, 2].copy()
    steps = np.floor(fall / 9) * 9
    stream[:, 2] = np.where(fall > 30, np.minimum(fall, steps + 9 * smooth(0.62, 0.92, (fall - steps) / 9)), fall)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        floor = np.interp(x, (-1500, -1000, -800, -560, -300, 0, 400, 620, 700, 860, 1500), (20, 40, 56, 34, 24, 16.5, 9, 3.5, -1.5, -14, -40))
        coast = x + 34 * noise(0 * x, y, 190) + 16 * noise(x, y, 60)
        floor = floor + (np.interp(coast, (560, 640, 684, 760, 900), (9, 5, 0.4, -6, -18)) - floor) * smooth(540, 600, x)
        floor = floor + (5 * noise.soft(x, y, 190) + 2 * noise.soft(x, y, 60)) * smooth(660, 520, x)
        # Mountains on three sides, with a gap in the west where the light comes in.
        half = np.interp(x, (-1500, -1080, -800, -520, -250, 100, 450, 700, 900), (900, 300, 34, 190, 330, 370, 330, 300, 280))
        e = np.abs(y - 20) - half + 60 * noise(x, y, 240) * smooth(-900, -600, x)
        west = smooth(-420, -800, x)
        wild = noise.broken(x, y, 330, 5)
        high = np.maximum(0, e)
        range_ = (620 - 160 * west) * (1 - np.exp(-high / (440 + 200 * west))) * (0.26 + 1.25 * wild) + 0.05 * high
        # Behind the first slopes stand the great walls of the Mountains of the Wind.
        range_ = range_ + 1250 * smooth(330, 1250, high) * (0.12 + 1.1 * noise.broken(x, y, 760, 5)) * smooth(-1000, -560, x)
        range_ = range_ * smooth(-1420, -940, x) * (1 - 0.9 * smooth(620, 800, coast)) + 24 * noise.soft(x, y, 120) * smooth(20, 200, e)
        z = floor + np.where(e > 0, np.maximum(0, range_), 0)
        # Outside the ring the land falls to a wide plain.
        z = np.where(x < -900, z + 9 * noise.soft(x, y, 260), z)
        p = np.hypot((x - POOL[0]) / POOL[2], (y - POOL[1]) / POOL[3]) * (1 + 0.10 * noise(x, y, 40))
        z = z + (np.interp(p, (0, 0.8, 1, 1.35), (11, 13.4, 15.4, 16.8)) - z) * smooth(1.5, 1.1, p)
        for q, w, bank in ((stream, 2.6, 11), (outlet, 4.0, 14)):
            g, k = gap(x, y, q)
            z = carve(z, g, np.interp(k, np.linspace(0, 1, len(q)), q[:, 2]) - 1.6, w, bank)
        return z

    def extra(x, y, z, slope):
        level = smooth(0.7, 0.3, slope) * (z > 1)
        yield smooth(-0.2, 0.5, noise(x, y, 80)) * 0.55 * level, (0.165, 0.225, 0.060), GRASS
        # Whole meadows are coloured by the first flowers.
        meadow = level * smooth(430, 260, np.abs(y)) * smooth(-900, -500, x)
        yield smooth(0.18, 0.55, noise(x, y, 46)) * 0.30 * meadow, (0.40, 0.34, 0.09), GRASS
        yield smooth(0.24, 0.6, noise(x + 900, y, 38)) * 0.24 * meadow, (0.34, 0.18, 0.26), GRASS
        yield smooth(0.24, 0.6, noise(x, y + 900, 52)) * 0.26 * meadow, (0.42, 0.44, 0.36), GRASS
        yield smooth(2.4, 0.8, z) * smooth(500, 600, x) * 0.95, (0.42, 0.375, 0.285), GRASS
        yield smooth(-0.4, -3, z) * 0.8, (0.20, 0.20, 0.16), GRASS
        d, _ = gap(x, y, way)
        yield smooth(6, 2.4, d + 1.5 * noise(x, y, 9)) * 0.45, (0.27, 0.24, 0.115), GRASS

    far = np.concatenate([np.arange(400, 640, 14), np.arange(660, 1100, 30), np.arange(1150, 2300, 95)])
    xs = np.concatenate([np.arange(-2500, -1100, 95), np.arange(-1060, -520, 20), np.arange(-508, 420, 8), np.arange(428, 760, 11), np.arange(790, 2700, 150)])
    ys = np.concatenate([-far[::-1], np.arange(-392, 397, 8), far])
    c.ground(xs, ys, height, c.land((0.105, 0.190, 0.045), ROCK_, extra=extra, snow=820, steep=(0.8, 1.25)))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    water = (0.036, 0.105, 0.118)
    c.sea(np.concatenate([np.arange(500, 901, 80), np.arange(1100, 2700, 260)]), np.concatenate([np.arange(-2200, -500, 210), np.arange(-480, 481, 80), np.arange(640, 2300, 210)]), 0.0, (0.030, 0.100, 0.122), step=9)
    a, t = np.linspace(0, TAU, 73), np.linspace(1.16, 0, 9)[:, None]
    g = np.stack(np.broadcast_arrays(POOL[0] + POOL[2] * t * np.cos(a), POOL[1] + POOL[3] * t * np.sin(a), 15.6), 2)
    c.surface(g, water, WATER, True, uv=g[..., :2], mark=depth_mark(c.sounding(g[..., 0], g[..., 1], 15.6)))
    c.river(stream, 14, color=water)
    c.river(outlet, 20, color=water)
    drop = np.nonzero(np.diff(stream[:, 2]) < -1.6)[0]
    for run in np.split(drop, np.nonzero(np.diff(drop) > 1)[0] + 1):
        if len(run):
            part = stream[max(0, run[0] - 1):run[-1] + 3]
            c.fall(part + (0, 0, 0.1), 7.5, lift=0.25, spray=part[0, 2] - part[-1, 2] > 5)

    lanes = np.vstack([p[:, :2] for p in (stream, outlet, way)])

    def clear(x, y, own=0.0):
        if np.hypot(*(lanes - (x, y)).T).min() < 7 + own or c.at(x, y) < 2.4:
            return False
        if math.hypot((x - POOL[0]) / (POOL[2] + 8 + own), (y - POOL[1]) / (POOL[3] + 8 + own)) < 1 or math.dist((x, y), CAMP) < 34:
            return False
        return all(math.dist((x, y), (u, v)) > r + own for u, v, r in GLADES)

    woods(c, clear)
    meadow(c, clear)
    camp(c)
    people(c, way)
    grass = lambda x, y: np.min([gap(x, y, line)[0] for line in (stream, outlet, way)], axis=0) > 9
    c.sward(36, -206, 95, 5200, grass, (0.25, 0.65), (0.125, 0.185, 0.050))
    c.sward(*CAMP, 90, 3200, lambda x, y: grass(x, y) & (np.hypot(x - CAMP[0], y - CAMP[1]) > 12), (0.25, 0.65), (0.125, 0.185, 0.050))
    for _ in range(420):
        x, y = rng.uniform(-900, 700), rng.uniform(-560, 600)
        steep = abs(c.at(x + 5, y) - c.at(x, y)) + abs(c.at(x, y + 5) - c.at(x, y))
        if steep > 2.6 or np.hypot(*(lanes[:len(stream)] - (x, y)).T).min() < 9:
            c.boulder(x, y, 0.8 + 4.2 * rng.random() ** 3, color=ROCK_)
    c.reach = 16
    return c


def woods(c, clear):
    rng = c.rng
    young = ((0.120, 0.190, 0.040), (0.155, 0.205, 0.045), (0.095, 0.160, 0.045))
    bloom = ((0.56, 0.44, 0.46), (0.62, 0.57, 0.52), (0.50, 0.33, 0.37))
    for count, box, size, detail in ((2300, (-560, 560, -430, 460), (4.6, 8.4), 0), (4200, (-1900, 640, -1300, 1300), (6, 10), -1)):
        for _ in range(count):
            x, y = rng.uniform(*box[:2]), rng.uniform(*box[2:])
            inside = -560 < x < 560 and -430 < y < 460
            if inside == (detail < 0) or not clear(x, y, 5):
                continue
            # The open floor keeps to grass, the groves gather towards the slopes.
            if c.noise(x, y, 110) < 0.42 - 0.0021 * abs(y - 20) and inside:
                continue
            z = c.at(x, y)
            if abs(c.at(x + 5, y) - z) + abs(c.at(x, y + 5) - z) > 6.5 or z > 250:
                continue
            tone = bloom[rng.integers(3)] if inside and rng.random() < 0.20 else young[rng.integers(3)]
            r = rng.uniform(*size) * (0.7 if tone in bloom else 1)
            pine = z > 110 and rng.random() < 0.7
            c.tree(x, y, r * (0.7 if pine else 1), z - 0.4, (0.040, 0.075, 0.038) if pine else tone, conifer=pine, detail=detail)


def flower(c, x, y, tone, s):
    z = c.at(x, y)
    a = c.rng.uniform(0, TAU)
    h = z + c.rng.uniform(0.25, 0.65)
    c.face([(*polar(s * (0.8 + 0.2 * (k % 2)), a + k * TAU / 6, x, y), h) for k in range(6)], tone, PLASTER)


def meadow(c, clear):
    """The first flowers, and the beds in the deep grass where the sleepers lay."""
    rng = c.rng
    tones = ((0.80, 0.56, 0.12), (0.78, 0.74, 0.66), (0.60, 0.25, 0.42), (0.36, 0.30, 0.66), (0.78, 0.26, 0.12))
    for _ in range(1900):
        x, y = rng.uniform(-420, 420), rng.uniform(-330, 330)
        if not clear(x, y) and min(math.dist((x, y), g[:2]) - g[2] for g in GLADES) > 0:
            continue
        tone = tones[int(2.5 + 2.4 * float(c.noise(x, y, 60)) + rng.uniform(-0.6, 0.6)) % 5]
        for _ in range(rng.integers(4, 9)):
            flower(c, x + rng.normal(0, 1.7), y + rng.normal(0, 1.7), tone, rng.uniform(0.26, 0.5))
    for u, v, r in GLADES:
        for _ in range(int(r * 24)):
            q = polar(r * math.sqrt(rng.random()), rng.uniform(0, TAU), u, v)
            flower(c, *q, tones[rng.integers(5)], rng.uniform(0.18, 0.34))
        for _ in range(int(r * 0.62)):
            # Some lay in one another's arms, some alone.
            m = polar(r * 0.92 * math.sqrt(rng.random()), rng.uniform(0, TAU), u, v)
            turn = rng.uniform(0, TAU)
            for s in ((-0.7, 0.7) if rng.random() < 0.6 else (0.0,)):
                q = polar(s, turn + math.pi / 2, *m)
                z = c.at(*q) + 0.14
                rim = [(*(np.array(q) + (1.25 * math.cos(b) * math.cos(turn) - 0.55 * math.sin(b) * math.sin(turn), 1.25 * math.cos(b) * math.sin(turn) + 0.55 * math.sin(b) * math.cos(turn))), z) for b in np.linspace(0, TAU, 15)[:-1]]
                c.face(rim, (0.36, 0.37, 0.14), GRASS)
            for b in rng.uniform(0, TAU, 12):
                q = polar(rng.uniform(1.7, 3.6), b, *m)
                c.blob(*q, c.at(*q) + 0.05, rng.uniform(0.2, 0.48), c.tint((0.125, 0.185, 0.050), 0.2), LEAVES, 1.4, 0.3, 2, 5)
    for _ in range(900):
        # Tall grass and low bushes.
        x, y = rng.uniform(-450, 480), rng.uniform(-360, 380)
        if clear(x, y):
            c.blob(x, y, c.at(x, y) + 0.1, rng.uniform(0.5, 1.4), c.tint((0.125, 0.170, 0.045), 0.3), LEAVES, 0.8, 0.35, 2, 6)


def people(c, way):
    """The Second-born: sleepers in the grass, folk who watch the first Sun, the first wanderers, an Elf at the fire."""
    rng = np.random.default_rng(47)
    hides = ((0.30, 0.20, 0.11), (0.38, 0.29, 0.17), (0.22, 0.15, 0.09), (0.42, 0.37, 0.27))
    hair = ((0.06, 0.04, 0.03), (0.17, 0.10, 0.05), (0.45, 0.32, 0.13), (0.24, 0.09, 0.04))
    look = lambda: dict(robe=c.tint(hides[rng.integers(4)], 0.15), hair=hair[rng.integers(4)])
    spots = []
    for u, v, r in GLADES:
        for _ in range(int(1.5 * r)):
            q = polar(r * 0.95 * math.sqrt(rng.random()), rng.uniform(0, TAU), u, v)
            if rng.random() < 0.42:
                lying(c, *q, c.at(*q) + 0.12, rng.uniform(0, TAU), 1.72, **look())
            else:
                # The opening eyes of Men were turned to the west.
                a = math.pi + rng.normal(0, 0.28)
                spots.append((*q, a))
                if rng.random() < 0.5:
                    spots.append((q[0] + rng.uniform(-0.5, 0.5), q[1] + 1.0, a))
    for k in range(120):
        # Some already follow the light through the pass.
        i = int(rng.integers(0, len(way) * 0.55))
        d = way[i + 1] - way[i]
        a = math.atan2(d[1], d[0])
        q = polar(rng.uniform(-3.5, 3.5), a + math.pi / 2, *(way[i] + d * rng.random()))
        spots.append((*q, a + rng.normal(0, 0.25)))
    for _ in range(40):
        a = rng.uniform(2.4, 5.2)
        q = polar(1.0, a, POOL[0], POOL[1])
        q = (POOL[0] + (POOL[2] + rng.uniform(5, 12)) * math.cos(a), POOL[1] + (POOL[3] + rng.uniform(5, 12)) * math.sin(a))
        spots.append((*q, a + math.pi + rng.normal(0, 0.5)))
    x0, y0 = CAMP
    for k in range(17):
        a = 0.35 * k + rng.uniform(-0.1, 0.1)
        if away(a, 1.0) > 0.35:
            q = polar(rng.uniform(5.2, 7.4), a, x0, y0)
            spots.append((*q, math.atan2(y0 - q[1], x0 - q[0])))
    crowd(c, rng, spots, hides, 1.75)
    for _ in range(26):
        # Children run about in the meadow.
        q = polar(rng.uniform(4, 30), rng.uniform(0, TAU), *GLADES[0][:2]) if rng.random() < 0.6 else polar(rng.uniform(7, 17), rng.uniform(0, TAU), x0, y0)
        person(c, *q, c.at(*q), rng.uniform(0, TAU), rng.uniform(0.9, 1.25), **look())
    # One of the Dark Elves teaches them to speak.
    q = polar(3.3, 1.0, x0, y0)
    person(c, *q, c.at(*q), 1.0 + math.pi, 2.05, (0.17, 0.25, 0.32), (0.05, 0.04, 0.035))
    for x, y, a, sort, s in ((-124, 78, 0.4, "ox", 1.7), (-133, 70, 0.9, "ox", 1.6), (-118, 64, 5.8, "ox", 1.6), (-142, 82, 5.0, "ox", 1.6), (-128, 90, 2.0, "ox", 1.5), (92, 66, 3.6, "horse", 1.45), (100, 74, 3.0, "horse", 1.45), (108, 62, 2.4, "horse", 1.4), (-20, 92, 4.4, "elk", 1.4), (-10, 98, 4.0, "elk", 1.35), (-32, 100, 5.0, "elk", 1.3)):
        beast(c, x, y, c.at(x, y), a, s, sort, rng, {"ox": (0.17, 0.10, 0.06), "horse": (0.33, 0.21, 0.11), "elk": (0.27, 0.18, 0.10)}[sort])


def camp(c):
    """The first shelters: windbreaks of boughs and bark round a hearth, before anyone taught Men to build."""
    rng = c.rng
    x0, y0 = CAMP
    z = c.at(x0, y0)
    c.flame(x0, y0, z + 0.2, 2.1, 6)
    for k in range(9):
        c.boulder(*polar(1.7, k * TAU / 9, x0, y0), 0.42, z + 0.1, (0.20, 0.185, 0.165))
    for k in range(4):
        c.tube([(*polar(1.1, k * 1.5, x0, y0), z + 0.15), (*polar(0.6, k * 1.5 + 2.8, x0, y0), z + 0.5)], 0.13, OAK, TIMBER, 5)
    for k, (r, a) in enumerate(((11, 0.3), (13, 1.4), (12, 2.5), (14, 3.5), (12, 4.6), (22, 5.4), (24, 0.9), (23, 2.0))):
        x, y = polar(r, a, x0, y0)
        z = c.at(x, y)
        turn = a + math.pi
        l, h = rng.uniform(3.6, 5.0), rng.uniform(2.1, 2.7)
        out = np.array((math.cos(turn), math.sin(turn)))
        across = np.array((-out[1], out[0]))
        for s in (-1, 1):
            foot = np.array((x, y)) + across * s * l / 2 + out * 1.2
            c.tube([(*foot, z - 0.4), (*foot, z + h + 0.3)], 0.10, (0.19, 0.14, 0.09), TIMBER, 5)
        ridge = [np.array((x, y)) + across * s * (l / 2 + 0.4) + out * 1.2 for s in (-1, 1)]
        c.tube([(*ridge[0], z + h), (*ridge[1], z + h)], 0.09, (0.19, 0.14, 0.09), TIMBER, 5)
        # A mat of grass and bark lies on the poles.
        eaves = [p - out * 2.9 for p in ridge]
        mat = [(*eaves[0], z - 0.1), (*eaves[1], z - 0.1), (*ridge[1], z + h + 0.1), (*ridge[0], z + h + 0.1)]
        for order in (1, -1):
            c.quads(mat[::order], (0.215, 0.185, 0.085), THATCH)
        n = 9
        for i in range(n):
            # Boughs lean on the ridge pole, bark and grass between.
            p = ridge[0] + (ridge[1] - ridge[0]) * (i + 0.5) / n
            back = p - out * rng.uniform(2.6, 3.1)
            c.tube([(*back, z - 0.1), (*(p + out * 0.2), z + h + rng.uniform(0.1, 0.4))], 0.17, c.tint((0.235, 0.185, 0.105), 0.25), THATCH if i % 3 else TIMBER, 5)
        for i in range(26):
            t, q = rng.random(), rng.random()
            p = ridge[0] + (ridge[1] - ridge[0]) * q - out * 2.8 * t
            c.blob(*p, z + h * (1 - t) + 0.12, rng.uniform(0.4, 0.75), c.tint((0.115, 0.150, 0.045), 0.3), LEAVES, 0.45, 0.35, 2, 6)
        c.box(*(np.array((x, y)) - out * 0.4), turn, 2.0, l * 0.8, z - 0.2, z + 0.14, c.tint((0.27, 0.23, 0.11), 0.15), THATCH)
    for k in range(5):
        q = polar(4.4, 0.5 + k * TAU / 5, x0, y0)
        c.tube([(*polar(1.2, 0.5 + k * TAU / 5 + math.pi / 2, *q), c.at(*q) + 0.3), (*polar(-1.2, 0.5 + k * TAU / 5 + math.pi / 2, *q), c.at(*q) + 0.3)], 0.33, OAK, TIMBER, 7)
