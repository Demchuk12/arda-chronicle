"""Barad-dur: the Dark Tower above the plain of Gorgoroth.

The Return of the King, book VI, chapter 3, and The Fellowship of the Ring, book II,
chapter 10. Wall upon wall, battlement upon battlement, black, immeasurably strong, mountain
of iron, gate of steel, tower of adamant; towers and cruel pinnacles, dungeons with windows
staring east, and an immense iron bridge over a chasm. The size is a guess from the horror
it struck at thirty miles. The Eye is seen from a window in the topmost tower.
The books give no plan. Here the storeys climb a spur and drift eastward, away from the bridge,
with lesser towers thrust up from every terrace, so that the whole reads as a mountain range.
Orodruin stands apart, at half its height: tumbled shoulders for three thousand feet, half as
much again of cone like a vast oast, a jagged crater. Sauron's Road comes between two smoking
chasms, up a long causeway to the eastern side, once round the girth from south to north and to
the dark door that looks back east. Behind the door runs the cave with the Crack of Doom.
"""

import math

import numpy as np

from kit import *

IRON = (0.050, 0.050, 0.056)
BASALT_ = (0.068, 0.066, 0.072)
FIRE = (0.62, 0.085, 0.010)
LEVELS = (  # middle, half-width along x and y, floor, height of the wall, sides
    ((66, 6), (396, 292), 40, 58, 23), ((104, 22), (318, 226), 92, 66, 19), ((142, 34), (238, 168), 150, 80, 16),
    ((170, 42), (166, 124), 222, 92, 13), ((186, 46), (112, 96), 304, 104, 11),
)
KEEP = np.array((190.0, 48.0))
MOUNT, CAVE = (-4300.0, 0.0), (-4300.0, 2100.0)
# Lesser towers: place, radius, foot, height above the plain.
PEAKS = (
    ((-196, -104), 34, 60, 372), ((-150, 118), 30, 60, 318), ((26, -196), 38, 60, 452), ((-22, 46), 32, 120, 506), ((250, -168), 34, 60, 404),
    ((388, -60), 32, 40, 336), ((342, 126), 34, 60, 470), ((118, 190), 30, 60, 398), ((88, -92), 26, 190, 566), ((296, -26), 25, 190, 598),
)


def outline(n):
    """The corners of a storey, uneven like a rock face."""
    middle, half, _, _, sides = LEVELS[n]
    corners = []
    for k in range(sides):
        a = k * TAU / sides + 0.17 * n
        r = 1 + 0.05 * math.sin(k * 2.3 + n) + 0.04 * math.sin(k * 5.1 + 2 * n)
        corners.append((middle[0] + half[0] * r * math.cos(a), middle[1] + half[1] * r * math.sin(a)))
    return np.array(corners)


def build():
    c = City(2951)
    noise, rng = c.noise, c.rng

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot((x - 66) / 1.3, y)
        wild = noise.broken(x, y, 150, 5)
        spur = smooth(560, 300, r + 60 * noise(x, y, 160)) * (22 + 60 * (wild - 0.3))
        chasm, _ = gap(x, y, CHASM)
        plain = 5 * noise.soft(x, y, 210) + 12 * np.maximum(0, wild - 0.62)
        # The tower stands on the last spur of the Ash Mountains, running north.
        north = np.maximum(0, y - 420 - 90 * noise(x, y, 220)) * smooth(-900, -300, x)
        ridge = north * (0.30 + 0.62 * noise.broken(x, y, 330, 5))
        z = np.maximum(plain + spur, ridge + spur)
        z = np.where(r < 300, np.maximum(z, 30), z)
        return z - 105 * smooth(52, 30, chasm + 9 * noise(x, y, 34))

    def extra(x, y, z, slope):
        yield smooth(0.1, 0.7, noise(x, y, 60)) * 0.6, (0.075, 0.065, 0.06), GRASS
        yield smooth(0.72, 0.86, noise.broken(x, y, 120, 3)) * smooth(520, 620, np.hypot(x - 66, y)) * smooth(0.6, 0.3, slope), (0.028, 0.024, 0.024), ROCK

    grid = np.concatenate([np.arange(-2600, -760, 70), np.arange(-760, 761, 17), np.arange(820, 2600, 70)])
    c.ground(grid, grid, height, c.land((0.095, 0.080, 0.070), (0.080, 0.070, 0.068), extra=extra))
    line = spline(CHASM, 14)
    c.river(line, 74, -58, FIRE, GLOW)
    for _ in range(420):
        # Crusts of slag drift on the fire.
        k = rng.integers(0, len(line))
        x, y = line[k] + rng.normal(0, 17, 2)
        c.blob(x, y, -58.4, rng.uniform(4, 13), (0.035, 0.022, 0.018), ROCK, 0.14, 0.3, 2, 6, base=0)

    for n, level in enumerate(LEVELS):
        terrace(c, n, *level[2:])
    for k, peak in enumerate(PEAKS):
        summit(c, k, *peak)
    spans(c)
    keep(c)
    bridge(c)
    # The road to the Mountain of Fire.
    c.road(spline([(-470, 0), (-620, -14), (-900, 40), (-1300, 20), (-2500, 90)], 18), 17, (0.07, 0.06, 0.055), lift=1.2)
    for _ in range(90):
        x, y = rng.uniform(-1200, 900), rng.uniform(-1100, 500)
        if math.hypot(x - 66, y) > 620 and gap(x, y, CHASM)[0] > 90 and abs(y) > 60:
            c.boulder(x, y, rng.uniform(6, 22), color=(0.06, 0.052, 0.05))
    orodruin(c)
    crack(c)
    c.reach = 60
    return c


CHASM = [(-300, 900), (-392, 520), (-420, 260), (-408, 40), (-420, -200), (-330, -400), (-120, -478), (140, -470), (360, -430), (640, -520), (1100, -470), (2600, -700)]


def spike(c, x, y, z, r, h, color=IRON, sides=5):
    c.lathe(x, y, [(r, z), (r * 0.72, z + h * 0.35), (r * 0.3, z + h * 0.72), (0, z + h)], color, BASALT, sides, flat=True, turn=c.rng.uniform(0, 1))


def bastion(c, x, y, a, z, r, h, slits=4, lit=0.5):
    """A many-sided tower with a machicolated head and a ring of iron spikes."""
    c.lathe(x, y, [(r * 1.25, z), (r, z + h * 0.16), (r * 0.92, z + h * 0.82), (r * 1.22, z + h * 0.88), (r * 1.22, z + h * 0.95), (r * 0.98, z + h * 0.95), (r * 0.98, z + h * 0.92), (0, z + h * 0.92)], IRON, BASALT, 8, flat=True, turn=a + math.pi / 8)
    for k in range(8):
        b = a + k * TAU / 8 + math.pi / 8
        spike(c, *polar(r * 1.12, b, x, y), z + h * 0.94, r * 0.17, h * 0.13 + r * 0.5)
        if k % 2:
            p = polar(r * 1.02, b, x, y)
            c.prism(c.corners(*p, b, r * 0.36, r * 0.26), z, z + h * 0.8, BASALT_, BASALT, taper=0.5)
    for level in range(slits):
        for k in (-1, 0, 1):
            if c.rng.random() < 0.7:
                b = a + k * TAU / 8
                glow = c.rng.random() < lit
                c.window(*polar(r * 0.93 * math.cos(math.pi / 8) + r * 0.05, b, x, y), z + h * (0.28 + 0.5 * level / slits), b, r * 0.10 + 0.5, r * 0.3 + 1.6, color=FIRE if glow else (0.01, 0.01, 0.011), frame=0.0, out=0.5, glow=glow)


def terrace(c, n, z, h, sides):
    rng = c.rng
    middle = np.array(LEVELS[n][0], float)
    corner = outline(n)
    ring = np.vstack([corner, corner[:1]])
    top = z + h
    # The mass of the storey: a battered wall of black stone with ribs.
    low, high = middle + (ring - middle) * 1.045, ring
    c.surface(np.stack([np.column_stack([low, np.full(len(ring), z - 45)]), np.column_stack([high, np.full(len(ring), top)])]), BASALT_, BASALT, True, flat=True)
    c.face([(*p, top - 1) for p in corner], (0.11, 0.098, 0.092), PAVING)
    line = np.vstack([np.linspace(p, q, 9)[:-1] for p, q in zip(ring, ring[1:])] + [ring[:1]])
    c.wall(line, top - 6, top + 5, 7, IRON, BASALT, batter=0, merlons=6.5, tall=5, closed=True)
    above = outline(n + 1) if n < 4 else np.array([polar(72, k * TAU / 9, *KEEP) for k in range(9)])
    for k in range(sides):
        p, q = np.asarray(corner[k]), np.asarray(corner[(k + 1) % sides])
        a = math.atan2(*(p - middle)[::-1])
        gate = n == 0 and math.dist(p, (-334, 0)) < 48
        if not gate:
            bastion(c, *p, a, z - 25, 17 - 1.6 * n, h + 62 + 5 * (k % 3), 4)
        m = (p + q) / 2
        b = math.atan2(q[1] - p[1], q[0] - p[0]) - math.pi / 2
        run = math.hypot(*(q - p))
        # Ribs, iron spikes and rows of slits on every face.
        for t in np.linspace(0.2, 0.8, 4):
            e = p + (q - p) * t
            c.prism(c.corners(*(middle + (e - middle) * 1.02), b, 7, 3.4), z - 40, top - 8, IRON, BASALT, taper=0.55)
        for level in range(3):
            for t in np.linspace(0.14, 0.86, 7):
                if rng.random() < 0.75:
                    e = middle + (p + (q - p) * t - middle) * (1 + 0.045 * (1 - (0.35 + 0.2 * level)) * h / (h + 45))
                    lit = rng.random() < 0.42
                    c.window(*e, z + h * (0.2 + 0.22 * level), b, 1.6, 5.2, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, out=0.55, glow=lit)
        for t in np.linspace(0.12, 0.88, 5):
            e = p + (q - p) * t
            base = np.array([*(middle + (e - middle) * 1.012), top - 3])
            out = np.array([math.cos(b), math.sin(b), 0.5])
            side = np.array([-math.sin(b), math.cos(b), 0]) * 1.1
            tip = base + out * 13
            up = np.array([0, 0, 1.3])
            for f in ((base - side - up, base + side - up, tip, tip), (base + side + up, base - side + up, tip, tip), (base + side - up, base + side + up, tip, tip), (base - side + up, base - side - up, tip, tip)):
                c.quads(f, IRON, METAL)
    # Forges, barracks and armouries crowd the terrace.
    span = np.ptp(ring, axis=0)
    for _ in range(int(span[0] * span[1] / 900)):
        x, y = ring.min(0) + span * rng.random(2)
        if not inside(x, y, ring) or inside(x, y, above) or gap(x, y, ring)[0] < 22 or gap(x, y, np.vstack([above, above[:1]]))[0] < 17:
            continue
        if any(math.dist((x, y), peak[0]) < peak[1] + 18 for peak in PEAKS) or (n == 0 and x < -200 and abs(y) < 30):
            continue
        a = math.atan2(*(np.array((x, y)) - middle)[::-1])
        l, w, tall = rng.uniform(13, 26), rng.uniform(9, 14), rng.uniform(8, 20)
        c.house(x, y, a + math.pi / 2, l, w, top - 1, tall, w * 0.7, (0.075, 0.066, 0.066), BASALT_, BASALT, TILES, windows=False, door=False, chimney=0, sunk=1, eaves=0.6)
        for side in (-1, 1):
            face = a + (0 if side > 0 else math.pi)
            for u in np.linspace(-l * 0.32, l * 0.32, 3):
                lit = rng.random() < 0.6
                if rng.random() < 0.5:
                    c.window(*polar(w / 2, face, *polar(u, a + math.pi / 2, x, y)), top + 2, face, 1.5, 4, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, glow=lit)
        if rng.random() < 0.35:
            c.lathe(*polar(l * 0.36, a + math.pi / 2, x, y), [(2.4, top), (1.5, top + tall + 17), (2.0, top + tall + 18), (1.3, top + tall + 18)], IRON, BASALT, 8)
            c.lathe(*polar(l * 0.36, a + math.pi / 2, x, y), [(1.35, top + tall + 17.6), (0, top + tall + 17.6)], FIRE, GLOW, 8)


def summit(c, k, place, r, foot, top):
    """A lesser tower: a cluster of shafts of different heights round one stem."""
    x, y = place
    turn = 0.7 * k
    h = top - foot
    c.lathe(x, y, [(r * 1.3, foot), (r * 1.04, foot + h * 0.4), (r * 0.78, foot + h * 0.72), (r * 0.98, foot + h * 0.76), (r * 0.98, foot + h * 0.79), (r * 0.52, foot + h * 0.80),
                   (r * 0.42, foot + h * 0.93), (r * 0.6, foot + h * 0.95), (r * 0.6, foot + h * 0.97), (0, foot + h * 0.97)], BASALT_, BASALT, 9, flat=True, turn=turn)
    for j in range(5):
        a = turn + j * TAU / 5
        tall = h * (0.55 + 0.09 * ((j * 2 + k) % 4))
        bastion(c, *polar(r * 0.98, a, x, y), a, foot, r * 0.34, tall, 6)
        spike(c, *polar(r * 0.9, a + 0.6, x, y), foot + h * 0.77, r * 0.13, h * 0.13 + 8)
        spike(c, *polar(r * 0.52, a, x, y), foot + h * 0.96, r * 0.10, h * 0.08 + 8)
    spike(c, x, y, foot + h * 0.96, r * 0.3, h * 0.16 + 14, sides=7)
    for j in range(9):
        m = turn + (j + 0.5) * TAU / 9
        for t in (0.46, 0.54, 0.62, 0.84, 0.88):
            lit = c.rng.random() < 0.5
            q = np.interp(t, [0.4, 0.72, 0.8, 0.93], [1.04, 0.78, 0.52, 0.42]) * r * math.cos(math.pi / 9)
            if c.rng.random() < 0.7:
                c.window(*polar(q, m, x, y), foot + h * t, m, 1.5, 5.4, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, out=0.9, glow=lit)


def spans(c):
    """High bridges join the lesser towers with the heart of the fortress."""
    for (a, za), (b, zb) in (
        (((-196, -104), 250), ((26, -196), 262)), (((-196, -104), 236), ((-22, 46), 270)), (((-150, 118), 224), ((-22, 46), 262)),
        (((-22, 46), 384), ((88, -92), 396)), (((26, -196), 330), ((88, -92), 352)), (((88, -92), 452), ((190, 48), 476)),
        (((296, -26), 470), ((190, 48), 490)), (((250, -168), 300), ((296, -26), 340)), (((342, 126), 356), ((190, 48), 400)), (((118, 190), 300), ((190, 48), 350)),
    ):
        a, b = np.array(a, float), np.array(b, float)
        n = 2 if math.dist(a, b) > 150 else 1
        c.bridge((*a, za), (*b, zb), 9, 4, IRON, n, 5, 2.2, foot=min(za, zb) - 34, pier=6, kind=BASALT)


def keep(c):
    """The inmost towers climb to the topmost chamber with its one window."""
    z = 390
    x, y = KEEP
    c.lathe(x, y, [(78, z - 30), (70, z + 70), (60, z + 130), (66, z + 136), (66, z + 142), (56, z + 142)], BASALT_, BASALT, 9, flat=True)
    c.face([(*polar(57, k * TAU / 9, x, y), z + 141) for k in range(9)], (0.11, 0.098, 0.092), PAVING)
    for k in range(9):
        a = k * TAU / 9
        bastion(c, *polar(66, a, x, y), a, z - 40, 10, 236 + 22 * (k % 3), 7)
    # Blades of stone sweep up and part round the summit.
    top = 640
    for k in range(6):
        a = k * TAU / 6 + 0.26
        rows = []
        for t in np.linspace(0, 1, 15):
            r = 44 - 21 * t + 15 * t**5 - 4 * math.sin(math.pi * t)
            w = 11 * (1 - t) ** 0.6 + 0.3
            d = 14 * (1 - t) ** 0.7 + 0.3
            h = z + 110 + (top + 74 + 26 * (k % 2) - z - 110) * t
            o = polar(r, a, x, y)
            rows.append([(*polar(u, a, *polar(v, a + math.pi / 2, *o)), h) for u, v in ((d, 0), (0, w), (-d * 0.6, 0), (0, -w), (d, 0))])
        c.surface(np.array(rows), IRON, BASALT, True, flat=True)
    c.lathe(x, y, [(36, z + 120), (29, z + 170), (24, top - 34), (30, top - 26), (30, top - 20), (21, top - 20), (19, top + 22), (25, top + 28), (25, top + 33), (0, top + 33)], BASALT_, BASALT, 10, flat=True)
    for k in range(10):
        a = k * TAU / 10
        spike(c, *polar(28, a, x, y), top - 21, 2.6, 26)
        spike(c, *polar(23, a, x, y), top + 32, 2.2, 22 + 12 * (k % 2))
        for level in (150, 178, 206):
            if c.rng.random() < 0.7:
                m, lit = a + math.pi / 10, c.rng.random() < 0.6
                c.window(*polar(27.6 - 0.035 * (level - 150), m, x, y), z + level, m, 1.6, 7, color=FIRE if lit else (0.008, 0.008, 0.009), frame=0.0, out=1.3, glow=lit)
    # The Window of the Eye looks west to the Mountain.
    m = math.pi
    c.window(*polar(19.2, m, x, y), top - 9, m, 7, 25, color=FIRE, frame=0.0, out=0.9, glow=True)
    spike(c, x, y, top + 32, 9, 86, sides=8)


def bridge(c):
    """The iron bridge over the chasm of fire, and the gate of steel."""
    z = 34.0
    a, b = (-486.0, 0.0), (-336.0, 0.0)
    c.bridge((*a, z), (*b, z), 22, 7, IRON, 3, 7, 3, foot=-70, pier=12, kind=BASALT)
    c.box(-500, 0, 0, 32, 30, -40, z, BASALT_, BASALT, top_kind=PAVING)
    c.stairs(-536, 0, 0, 24, c.at(-540, 0), z, 22, (0.06, 0.055, 0.054), 14)
    for x in np.linspace(-486, -346, 8):
        for side in (-1, 1):
            u = z + 3 + 7 * math.sin(math.pi * (x + 486) / 150)
            spike(c, x, side * 11.2, u, 1.5, 17, sides=4)
    for side in (-1, 1):
        bastion(c, -506, side * 24, math.pi, -30, 14, 122, 4)
        bastion(c, -342, side * 38, math.pi, -10, 25, 196, 7, 0.7)
    c.arch(-338, 0, math.pi, 24, 46, 26, 56, 84, 30, BASALT_, BASALT, door=(0.10, 0.095, 0.095))
    c.window(-352, 0, 31, math.pi, 23, 44, color=(0.085, 0.08, 0.08), frame=0.0)
    for k in range(5):
        c.box(-352.8, 0, 0, 0.8, 22 - k, 36 + k * 7, 37.6 + k * 7, (0.16, 0.15, 0.15), METAL)
    for y in np.linspace(-24, 24, 7):
        spike(c, -346, y, 113, 3.2, 30 + 14 * (abs(y) < 9))


def orodruin(c):
    """The Mountain of Fire with the road that winds to the Sammath Naur."""
    noise, rng = c.noise, c.rng
    ox, oy = MOUNT
    slope = ((0, 588), (52, 596), (78, 690), (104, 676), (320, 452), (460, 402), (760, 250), (1100, 96), (1400, 14), (1700, 0))
    profile = lambda r: np.interp(r, *zip(*slope))
    # Once round from the east by the south, the west and the north.
    t = np.linspace(0, 1, 150)
    turn = [(*polar(490 - 306 * k, -TAU * k, ox, oy), 386 + 206 * k) for k in t]
    ramp = [(ox + x, oy + 8 * math.sin(x / 190), float(np.interp(x, (490, 1330, 1600), (386, 6, 4)))) for x in np.linspace(1600, 505, 60)]
    road = np.array(ramp + turn)
    cracks = [spline([(ox + 1600, oy + s * 96), (ox + 1480, oy + s * 118), (ox + 1390, oy + s * 104), (ox + 1290, oy + s * 150)], 12) for s in (-1, 1)]
    flows = [
        [polar(q, a + 0.20 * math.sin(q / 70 + n), ox, oy) for q in np.arange(start, stop, 11)]
        for n, (a, start, stop) in enumerate(((-0.62, 78, 400), (0.55, 78, 170), (2.1, 78, 210), (-2.3, 78, 280), (-0.42, 640, 1040), (0.34, 560, 980), (-1.35, 520, 900), (1.5, 470, 860)))
    ]

    def height(x, y):
        u, v = np.asarray(x, float) - ox, np.asarray(y, float) - oy
        r = np.hypot(u, v)
        a = np.arctan2(v, u)
        wild = noise.broken(x, y, 260, 5)
        rough = smooth(300, 620, r) * smooth(1650, 1150, r)
        z = profile(r * (1 + 0.05 * noise(x, y, 300))) + rough * 150 * (wild - 0.42) + 16 * smooth(120, 260, r) * (noise.broken(x, y, 60, 4) - 0.5)
        z = z + 15 * np.exp(-(((r - 82) / 20) ** 2)) * np.sin(5 * a + 2 * np.sin(3 * a)) + 5 * noise.soft(x, y, 150) * smooth(1100, 1500, r)
        # Gullies furrow the cone, deeper towards its foot.
        z = z - 26 * noise.broken(210 * np.cos(a), 210 * np.sin(a) + 0.12 * r, 38, 3) * smooth(110, 230, r) * smooth(620, 380, r)
        for flow in flows:
            z = z - 11 * smooth(30, 8, gap(x, y, flow)[0]) * smooth(70, 110, r)
        d, k = gap(x, y, road[:, :2])
        run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(road[:, :2], axis=0), axis=1))])
        level = np.interp(k, run / run[-1], road[:, 2])
        z = z + (level - z) * smooth(46, 17, d)
        for line in cracks:
            z = z - 80 * smooth(30, 17, gap(x, y, line)[0] + 7 * noise(x, y, 26))
        return z

    def extra(x, y, z, slope):
        yield smooth(0.1, 0.7, noise(x, y, 60)) * 0.6, (0.075, 0.062, 0.056), GRASS
        yield smooth(150, 70, np.hypot(x - ox, y - oy)) * 0.8, (0.10, 0.045, 0.03), ROCK

    before = c.height
    grid = np.concatenate([np.arange(-1640, -560, 30), np.arange(-560, 561, 11), np.arange(585, 1641, 30)])
    c.ground(grid + ox, grid + oy, height, c.land((0.088, 0.074, 0.066), (0.078, 0.067, 0.064), extra=extra))
    c.road(np.array([p[:2] for p in road]), 13, (0.15, 0.13, 0.12), lift=1.0)
    c.lathe(ox, oy, [(66, 610), (0, 610)], FIRE, GLOW, 24)
    for n, flow in enumerate(flows):
        path = np.array(flow)
        k = np.linspace(0, 1, len(path))
        width = (0.62 if n < 4 else 1.0) * (15 + 7 * np.sin(17 * k + n) + 4 * np.sin(41 * k)) * np.minimum(1, 6 * (1 - k) + 0.05)
        level = np.minimum.accumulate(height(path[:, 0], path[:, 1])) + 1.5
        c.river(np.column_stack([path, level]), width, None, FIRE, GLOW)
        for q, w in zip(path, width):
            # A crust of slag darkens the fire and its banks.
            for _ in range(4):
                x, y = q + rng.normal(0, 0.45 * w + 1, 2)
                c.boulder(x, y, rng.uniform(1.0, 2.4), color=(0.034, 0.024, 0.021))
    for line in cracks:
        c.road(line, 34, FIRE, GLOW, lift=9)
    # The door, a bare arch of masonry let into the cone.
    x, z = ox + 158, 591.0
    c.box(x - 16, oy, 0, 44, 46, z - 30, z + 37, BASALT_, BASALT, taper=0.8)
    c.arch(x + 8, oy, 0, 15, 25, 10, 38, 34, z, IRON, BASALT, door=(0.045, 0.012, 0.007))
    for side in (-1, 1):
        c.prism(c.corners(x + 13, oy + side * 14, 0, 9, 7), z - 12, z + 42, IRON, BASALT, taper=0.6)
    for _ in range(150):
        a, q = rng.uniform(0, TAU), rng.uniform(560, 1500)
        x, y = polar(q, a, ox, oy)
        if gap(x, y, road[:, :2])[0] > 34:
            c.boulder(x, y, rng.uniform(6, 20), color=(0.066, 0.056, 0.053))
    c.height = before


def crack(c):
    """The cave of the Sammath Naur, cloven across by the fissure."""
    noise, rng = c.noise, c.rng
    ox, oy = CAVE
    xs = np.arange(0, 171, 5.0)
    lip = lambda y, side: 78 + side * 13 + 3.4 * np.sin(np.asarray(y) / 4.1 + side) + 2.2 * np.sin(np.asarray(y) / 1.7)
    red = lambda x: np.exp(-(((np.asarray(x) - 78) / 34) ** 2))[..., None]
    paint = lambda x: np.array((0.17, 0.068, 0.045)) * (1 - red(x)) + np.array((0.36, 0.085, 0.030)) * red(x)
    # Walls and vault, seen from within; the fissure runs on into both sides.
    a = np.linspace(-0.32, math.pi + 0.32, 25)
    x, b = np.meshgrid(xs, a)
    wide = 17 + 3 * np.sin(x / 23) + 26 * np.exp(-(((x - 78) / 13) ** 2)) * (1 - 0.55 * np.sin(b).clip(0)) + 3.4 * noise(x * 1.0, b * 24, 13) + 1.6 * noise(x, b * 24, 5)
    grid = np.stack([ox + x, oy + wide * np.cos(b), 1.5 * wide * np.sin(b)], 2)
    c.surface(grid, paint(x), ROCK, flat=True)
    # The far end, still in the dark.
    end = grid[:, -1]
    c.surface(np.stack([end, np.broadcast_to(end.mean(0) + (6, 0, 0), end.shape)], 1), (0.075, 0.05, 0.045), ROCK, flat=True)
    # The two floors end at the fissure, and its sides fall to the fire.
    ys = np.linspace(-48, 48, 33)
    for side, end in ((-1, -30.0), (1, 176.0)):
        edge = lip(ys, side)
        t = np.linspace(0, 1, 12)[:, None]
        fx = edge + (end - edge) * t
        fy = np.broadcast_to(ys, fx.shape)
        floor = np.stack([ox + fx, oy + fy, 0.5 * noise(fx, fy, 9) * (t > 0)], 2)
        c.surface(floor if side < 0 else floor[::-1], paint(fx), ROCK)
        down = np.linspace(0, 1, 7)[:, None]
        wx = edge - side * 3 * np.sin(down * 5 + ys / 6) * down
        cliff = np.stack([ox + wx, oy + np.broadcast_to(ys, wx.shape), -62.0 * np.broadcast_to(down, wx.shape)], 2)
        glare = np.array((0.30, 0.075, 0.028)) * (1 - down[..., None]) + np.array((0.55, 0.12, 0.025)) * down[..., None]
        glare = np.broadcast_to(glare, (*wx.shape, 3))
        c.surface(cliff if side > 0 else cliff[::-1], glare, ROCK, flat=True)
    c.quads([(ox + 55, oy - 60, -9), (ox + 101, oy - 60, -9), (ox + 101, oy + 60, -9), (ox + 55, oy + 60, -9)], (0.85, 0.16, 0.02), GLOW)
    for _ in range(80):
        x, y = rng.uniform(4, 160), rng.uniform(-15, 15)
        if abs(x - 78) > 20 and abs(y) > 5:
            c.blob(ox + x, oy + y, 0, rng.uniform(0.4, 2.0), tuple(paint(x)), ROCK, 0.7, 0.3, 3, 6, base=0)
