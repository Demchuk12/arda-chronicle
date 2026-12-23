"""The Grey Havens at the head of the Gulf of Lhun.

The Return of the King, book VI, chapter 9: the gates, the grey firth and the white ship at the
quay with a high tower's lamp beyond. The books describe almost nothing of the town, so its
halls, quays and shipyards are a reconstruction in the spirit of Cirdan's shipwrights.
"""

import math

import numpy as np

import elven
from kit import *

S = 1.25
PORT = svg("M-141-169Q-2-231 122-150L194-71 198 74Q165 174 56 190L-96 179-156 133-34 71 11 1-32-91Z", S)[0]
BASIN = svg("M-1600-900L-184-900-184-145-118-143-28-90 18-9-24 90-100 143-185 145-185 900-1600 900Z", S)[0]
QUAY = svg("M-184-145L-118-143-28-90 18-9-24 90-100 143-185 145", S)[0]
STREETS = [svg(d, S)[0] for d in ("M15 0Q95-33 230-74", "M43-10Q86-76 74-151", "M37 1Q44 107 91 164", "M-65 139L60 113 174 58", "M87-30Q148-6 140 66")]
WHITE_ = (0.68, 0.665, 0.62)
GREY_ = (0.56, 0.56, 0.53)
ROOFS = ((0.12, 0.20, 0.25), (0.17, 0.25, 0.29), (0.10, 0.185, 0.21))


def build():
    c = City(511)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d, _ = gap(x, y, QUAY)
        r = np.hypot(x, y)
        land = 7 + 16 * smooth(30, 240, d) + 2 * noise.soft(x, y, 70) * smooth(50, 110, d)
        # Hills close in on both sides of the firth and climb eastward.
        hills = smooth(-520, 60, x) * np.maximum(0, r - 300 - 50 * noise(x, y, 140)) * (0.10 + 0.34 * noise.broken(x, y, 300, 4))
        shore = np.minimum(np.abs(y) - 176 + 22 * noise(x, y, 60) - 0.10 * np.maximum(0, -x - 230), 60 + 0 * x)
        gulf = (x < -120) & (r > 235)
        wet = np.where(gulf, smooth(12, -10, shore), 0)
        z = land + hills
        basin = inside(x, y, BASIN) & (np.abs(y) < 185) & (x > -232)
        z = np.where(basin, -8, z)
        return np.where(gulf, z * (1 - wet) - 12 * wet, z)

    def extra(x, y, z, slope):
        yield smooth(3, 0.5, z) * smooth(-6, -1, z), (0.38, 0.34, 0.26), GRASS
        d, _ = gap(x, y, QUAY)
        yield 0.75 * smooth(60, 24, d + 16 * noise(x, y, 30)) * (z > 2), (0.42, 0.40, 0.35), PAVING

    far = np.arange(-1900, -320, 56)
    grid = np.concatenate([far, np.arange(-320, 321, 7.5), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.13, 0.165, 0.065), (0.29, 0.285, 0.27), snow=700, extra=extra))
    wx, wy = np.arange(-1900, 121, 101), np.arange(-1500, 1501, 100)
    g = np.stack(np.broadcast_arrays(*np.meshgrid(wx, wy), 0.0), 2).astype(float)
    c.surface(g, (0.045, 0.085, 0.092), WATER, uv=g[..., :2])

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
    for side in (-1, 1):
        mole(c, side)
    clear = lambda x, y: c.at(x, y) > 5 and gap(x, y, QUAY)[0] > 26 and min(gap(x, y, s)[0] for s in STREETS) > 6 and all(math.hypot(x - u, y - v) > m + 3 for u, v, m in c.placed)
    c.spread(420, (-160, 270, -270, 270), clear, (2.6, 4.6), 0.12, color=(0.09, 0.14, 0.05), detail=1)
    c.spread(1900, (-1300, 1000, -1100, 1100), lambda x, y: math.hypot(x, y) > 270 and c.at(x, y) > 8 and noise(x, y, 120) > -0.1 and not (x > 280 and gap(x, y, [(287, 92), (420, 150), (700, 120)])[0] < 9), (3.6, 6.4), 0.5)
    c.reach = 15
    return c


PIERS = [(-42, 98, -2.87), (-2, 40, -2.92), (-5, -43, -3.3), (-59, -114, -3.42)]


def piers(c):
    for x, y, a in PIERS:
        x, y = x * S, y * S
        reach = 86 * S
        c.box(*polar(reach / 2, a, x, y), a, reach, 7.5, 4.8, 6.6, (0.33, 0.26, 0.17), TIMBER)
        for d in np.arange(6, reach, 9):
            for side in (-3.6, 3.6):
                c.lathe(*polar(side, a + math.pi / 2, *polar(d, a, x, y)), [(0.5, -6), (0.42, 8), (0, 8.4)], OAK, TIMBER, 6)
        c.lathe(*polar(reach - 3, a, x, y), [(0.3, 6.5), (0.18, 13)], WHITE_, METAL, 6)
        c.blob(*polar(reach - 3, a, x, y), 13.5, 0.7, (0.70, 0.32, 0.08), GLOW, rough=0, rings=3, sides=6, base=-1)


def ships(c):
    for k, (x, y, a) in enumerate(PIERS):
        side = 1 if y > 80 else -1
        q = polar(46 * S, a, x * S, y * S)
        c.ship(*polar(side * 12, a + math.pi / 2, *q), 0.5, a, 40, WHITE_, swan=True, furled=True)
        if k % 2:
            c.ship(*polar(-side * 11, a + math.pi / 2, *polar(20, a, *q)), 0.4, a, 30, (0.42, 0.33, 0.21), swan=True, furled=True)
    c.ship(-168, 60, 0.6, 2.75, 60, WHITE_, swan=True)
    c.ship(-330, -40, 0.6, 3.0, 54, WHITE_, swan=True)
    c.ship(-560, 40, 0.6, 3.2, 54, WHITE_, swan=True)
    for x, y, a in ((-60, 10, 1.0), (-90, -40, 2.0), (-30, -12, 0.2)):
        c.boat(x, y, 0.4, a, 9, (0.5, 0.46, 0.38), prow=0.2)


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
        c.box(x, y, a, l, w, z, z + h, c.tint(WHITE_, 0.08), PLASTER, top=False)
        for n, (off, run) in enumerate(((w / 2, l), (l / 2, w), (w / 2, l), (l / 2, w))):
            face = a - math.pi / 2 + n * math.pi / 2
            count = max(1, round(run / 3.4))
            for k in range(count):
                spot = polar(off, face, *polar((k + 0.5) * run / count - run / 2, face + math.pi / 2, x, y))
                door = k == count // 2 and n % 2 == 0
                c.window(*spot, z + (0 if door else h * 0.2), face, 1.4 if door else 1.2, h * 0.55, color=(0.12, 0.10, 0.08) if door else None, frame=0.17, pointed=True)
        elven.gable(c, *polar(w / 2 + 0.2, a - math.pi / 2, x, y), z + h * 0.8, a - math.pi / 2, w * 0.4, w * 0.75, WHITE_)
        elven.roof(c, x, y, a, l, w, z + h, w * 0.85, tiles, 0.9, trim=WHITE_, steps=3, across=4)

    c.settle([*STREETS, dense(QUAY, 8) + (22, 0)], ok, home, size=(11, 17), aspect=(0.58, 0.72), setback=4, spacing=(1.5, 7), skip=0.12, placed=c.placed)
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
