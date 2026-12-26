"""Erebor: the Mountain, the Front Gate with the Running River, the halls and the hoard.

The Hobbit, chapters 1, 11 to 13 and 15, with Thror's map: six spurs like a star, the Gate
between the two southern ones, Ravenhill at the end of the south-western spur, and the hidden
door in a bay of the western side. Chamber of Thror, the pillared hall and the hoard of the
lowest cellar stand apart, without their roofs. Chapter 11 leads up a rough path and round a ledge to a
small bay with steep walls and a grassy floor. Its inner wall is flat and smooth as masons' work, and
a grey stone lies in the grass, where the thrush knocks when the light of Durin's Day shows the keyhole.
"""

import math

import numpy as np

from kit import *
from places.moria import dwarf, lamp, pillar

PEAK = (0, 900)
GATE = (0, 0)
GRAND = 1.6
HALL = (0.0, 2500.0)
HOARD = (170.0, 2500.0)
DRESSED = (0.40, 0.385, 0.35)
GREEN = (0.115, 0.135, 0.125)
RIVER = spline([(0, 6), (0, -60), (34, -150), (-10, -270), (60, -420), (20, -620), (110, -900), (60, -1500)], 8)
BAY = (-440, 640)
OUT = math.atan2(BAY[1] - PEAK[1], BAY[0] - PEAK[0])
# The way up from the camp in the western valley, then along the ledge into the bay.
PATH = spline([polar(q, OUT + math.pi / 2, *polar(p, OUT, *BAY)) for p, q in ((360, 40), (300, 90), (240, 30), (190, 84), (130, 40), (84, 88), (44, 62), (20, 36), (12, 14), (6, 4))], 6)
ROAD = spline([(-13, -4), (-15, -60), (4, -150), (-36, -270), (24, -420), (-18, -620), (60, -900), (10, -1500)], 8)


def build():
    c = City(2770)
    noise, rng = c.noise, c.rng

    def mountain(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        dx, dy = x - PEAK[0], y - PEAK[1]
        r, a = np.hypot(dx, dy), np.arctan2(dy, dx)
        spurs = np.cos(6 * (a + math.pi / 2 - math.pi / 6)) * 0.5 + 0.5
        reach = 820 + 560 * spurs**1.6 + 60 * noise(x, y, 170)
        body = np.clip(1 - r / reach, 0, 1)
        wild = noise.broken(x, y, 330, 5)
        z = 980 * body**1.12 * (0.88 + 0.42 * (wild - 0.3) * smooth(0, 0.3, body) * smooth(1.0, 0.62, body)) + 90 * smooth(170, 0, r)
        # A cliff holds the Gate at the head of the valley.
        floor = 1.5 + 2.4 * noise.soft(x, y, 90) + 0.012 * np.maximum(0, -y)
        head = smooth(210, 100, np.abs(x)) * smooth(360, 210, np.abs(y))
        # The rock stands back behind the vault of the Gate.
        back = y - 30 * smooth(40, 30, np.abs(x))
        cut = np.where(back < 4 + 8 * noise(x, y, 40), 1, 0)
        cliff = 1 - np.exp(-np.maximum(0, back - 4) / 14)
        z = z * (1 - head) + head * (z * cliff + 100 * cliff) * (1 - cut)
        z = np.where((y < 6) & (np.abs(x) < 190), z * smooth(44, 190, np.abs(x) + 12 * noise(x, y, 40)), z)
        z = np.maximum(z, 0) + floor
        river, _ = gap(x, y, RIVER)
        return np.where(y < 6, carve(z, river, -3.4, 7, 12), z)

    level = float(mountain(*BAY)) - 17

    def height(x, y):
        z = mountain(x, y)
        u, v = np.asarray(x, float) - BAY[0], np.asarray(y, float) - BAY[1]
        p, q = u * math.cos(OUT) + v * math.sin(OUT), -u * math.sin(OUT) + v * math.cos(OUT)
        near = (np.abs(p - 150) < 280) & (np.abs(q) < 160)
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
        return np.zeros(np.broadcast(x, y).shape)

    fine = np.arange(-170, 171, 6.0)
    side = np.concatenate([np.arange(-1700, -700, 60), np.arange(-700, -170, 26)])
    west = np.concatenate([np.arange(-1700, -830, 60), np.arange(-820, -390, 7), np.arange(-386, -170, 24)])
    xs = np.concatenate([west, fine, -side[::-1]])
    ys = np.concatenate([np.arange(-1500, -520, 60), np.arange(-520, -200, 20), np.arange(-200, 90, 6.0), np.arange(100, 420, 26), np.arange(424, 720, 7), np.arange(730, 1500, 26), np.arange(1500, 2100, 60)])
    c.ground(xs, ys, height, c.land((0.135, 0.155, 0.065), (0.235, 0.225, 0.215), snow=600, soil=soil))
    c.river(RIVER, 13, -1.1)
    c.road(ROAD, 6.5, (0.36, 0.34, 0.29), lift=0.4)
    # The gate is hewn to the measure of the Mountain, not of the dwarves.
    with c.grown(0, 4, 0, GRAND):
        front(c)
    crossing(c)
    ravenhill(c)
    hidden_door(c, level)
    c.spread(2300, (-1500, 1500, -1400, 900), lambda x, y: gap(x, y, RIVER)[0] > 17 and gap(x, y, ROAD)[0] > 7 and c.at(x, y) < 330 and not (abs(x) < 140 and -140 < y < 90) and gap(x, y, PATH)[0] > 12 and math.hypot(x - BAY[0], y - BAY[1]) > 40 and math.hypot(x + 565, y + 78) > 46 and noise(x, y, 120) > 0.02, (3.4, 6.4), 0.8)
    halls(c)
    hoard(c)
    c.reach = 20
    return c


def front(c):
    """The Front Gate: a great arch, buttresses and stepped battlements cut from the cliff."""
    z = 1.5
    y = 6
    # The river issues below the arch beside the paved way.
    c.arch(0, y, -math.pi / 2, 26, 30, 16, 44, 46, z - 4, DRESSED, door=(0.016, 0.016, 0.018), sides=14)
    for k, (w, h) in enumerate(((56, 6), (44, 12), (30, 18), (16, 23))):
        c.box(0, y + 4, 0, w, 15 - 2 * k, z + 42 + (h - 6) - 0.5, z + 42 + h, np.asarray(DRESSED) * (1 - 0.04 * k), ASHLAR)
    for s in (-1, 1):
        for x, w, h in ((27, 13, 58), (44, 12, 44), (59, 10, 32)):
            c.lathe(s * x, y - 1, [(w * 0.62, z - 5), (w * 0.60, z + 3), (w * 0.52, z + 4), (w * 0.50, z + h - 6), (w * 0.62, z + h - 4), (w * 0.62, z + h), (0, z + h)], DRESSED, ASHLAR, 8, flat=True, turn=math.pi / 8)
            c.lathe(s * x, y - 1, [(w * 0.42, z + h), (w * 0.30, z + h + 6), (0, z + h + 9)], GREEN, METAL, 8, flat=True, turn=math.pi / 8)
            for level in np.arange(12, h - 9, 9):
                c.window(s * x, y - 1 - w * 0.47, z + level, -math.pi / 2, 1.1, 3.4, out=0.25)
        c.box(s * 36, y + 6, 0, 11, 16, z - 4, z + 37, DRESSED, ASHLAR)
        c.box(s * 52, y + 6, 0, 10, 16, z - 4, z + 27, DRESSED, ASHLAR)
        c.boxes(s * 36 + np.arange(-4, 5, 2.7), y - 1.4, 0, 1.4, 1, z + 37, z + 38.4, DRESSED)
        c.boxes(s * 52 + np.arange(-4, 5, 2.7), y - 1.4, 0, 1.4, 1, z + 27, z + 28.4, DRESSED)
        # Angular bands of the dwarves beside the arch.
        for k in range(7):
            u = s * (16.2 + 2.2 * (k % 2))
            c.box(u, y - 8.3, 0, 2.2, 0.6, z + 3 + 4.4 * k, z + 6.6 + 4.4 * k, np.asarray(DRESSED) * 0.8, ASHLAR)
        lamp(c, s * 22, y - 13, c.at(s * 22, y - 13) + 0.3)
        # Two kings in stone keep the way.
        dwarf(c, s * 30, y - 21, c.at(s * 30, y - 21) - 0.5, -math.pi / 2, 24, DRESSED)
    c.box(0, y - 8.4, 0, 9, 0.7, z + 30, z + 39, GREEN, METAL)
    c.lathe(0, y - 8.6, [(2.4, z + 33), (0, z + 36)], (0.62, 0.42, 0.13), METAL, 4, flat=True)
    # The way in beside the water, with a parapet along the river.
    c.box(-13, y - 12, 0, 9, 30, z - 5, z + 0.6, (0.38, 0.365, 0.33), ASHLAR, top_kind=PAVING)
    c.box(12.5, y - 9, 0, 9, 24, z - 5, z + 0.6, (0.38, 0.365, 0.33), ASHLAR, top_kind=PAVING)
    for x in (-8.7, 8.2):
        c.box(x, y - 14, 0, 0.8, 26, z - 5, z + 1.7, DRESSED, ASHLAR)
    for _ in range(90):
        x, v = c.rng.uniform(-150, 150), c.rng.uniform(-190, -12)
        if gap(x, v, RIVER)[0] > 12 and gap(x, v, ROAD)[0] > 6:
            c.boulder(x, v, c.rng.uniform(0.7, 3), color=(0.24, 0.23, 0.215))


def crossing(c):
    """A stone bridge where the road crosses the stream."""
    k = int(np.argmin(np.hypot(RIVER[:, 0] + 4, RIVER[:, 1] + 262)))
    x, v = RIVER[k]
    c.bridge((x - 21, v, c.at(x - 26, v) + 0.6), (x + 21, v, c.at(x + 26, v) + 0.6), 6, 1.2, DRESSED, 1, 2.4, 0.9, foot=-5)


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
    c.surface(np.stack([X, Y, level + H], 2), grey, np.where(rough < 0.3, PLASTER, ROCK))
    # The door stands ajar: five feet high, and three may walk abreast.
    c.window(*put(-5.4, 0), level + 0.1, OUT, 2.7, 1.9, False, 0.05, color=(0.01, 0.01, 0.011), frame=0.05)
    c.box(*put(-4.2, 1.6), OUT - 0.25, 2.5, 0.3, level + 0.1, level + 2.0, grey, PLASTER)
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


def halls(c):
    """The Great Chamber of Thror: ranks of green pillars and a throne on a stepped dais."""
    x, y = HALL
    c.room(x, y, 96, 190, 0, 44, (0.135, 0.15, 0.142), (0.17, 0.18, 0.17), BASALT)
    c.box(x, y, 0, 13, 188, -1, 0.08, (0.30, 0.285, 0.24), PAVING)
    vs = np.linspace(-78, 78, 9)
    gold = (0.62, 0.42, 0.13)
    for v in vs:
        for u in (-34, -16, 16, 34):
            pillar(c, x + u, y + v, 0, 35, 2.4, GREEN)
            for h in (2.6, 30.6):
                c.lathe(x + u, y + v, [(2.75, h), (2.75, h + 0.7)], gold, METAL, 8, flat=True, turn=math.pi / 8)
        for a, b in ((-34, -16), (-16, 16), (16, 34)):
            c.rib((x + a, y + v), (x + b, y + v), 35, 8 if b - a > 20 else 6, 0.9, np.asarray(GREEN) * 1.2, BASALT)
    for u in (-16, 16):
        for v, w in zip(vs, vs[1:]):
            c.rib((x + u, y + v), (x + u, y + w), 35, 6, 0.9, np.asarray(GREEN) * 1.2, BASALT)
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
    for k, (w, h) in enumerate(((7, 9), (4.6, 13), (2.4, 16.5))):
        c.box(x, top + 2.6, 0, w, 1.4 + 0.3 * k, z, z + h, np.asarray(GREEN) * 1.5, BASALT)
        c.box(x, top + 2.6, 0, w + 0.4, 1.8 + 0.3 * k, z + h - 0.5, z + h, gold, METAL)
    c.box(x, top + 0.4, 0, 3.4, 3, z, z + 1.7, np.asarray(GREEN) * 1.5, BASALT)
    for s in (-1, 1):
        c.box(x + s * 2.1, top + 0.4, 0, 0.8, 3.2, z, z + 2.9, gold, METAL)
        lamp(c, x + s * 9, top - 13, 0)
    c.window(x, y - 94.8, 0, math.pi / 2, 15, 27, color=(0.10, 0.12, 0.12), frame=1, out=0.4)
    c.window(x, y + 94.8, 0, -math.pi / 2, 10, 20, color=(0.014, 0.015, 0.015), frame=1, out=0.4)
    for v in (vs[:-1] + vs[1:])[::2] / 2:
        for s in (-1, 1):
            lamp(c, x + s * 24, y + v, 0)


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
