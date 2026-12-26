"""Illuin, the Lamp of the north, in the Spring of Arda.

The Silmarillion, chapter 1; see tools/cities/lamps.py for the words of the book. The land round it, the
snow in the north and the lake in the south follow the same chapter; the pillar is not measured there, so
ours stands 2600 metres high over hills of six hundred.
"""

import math

import numpy as np

from kit import *
from lamps import COLD, fern, giant, lamp, mist, stairs_up, stone_mountains

HIGH = 2600
NORTH_RANGE = spline([(-5200, 3300), (-2600, 3900), (-300, 3700), (2400, 4200), (5200, 3500)], 200)
STREAM = spline([(900, 2600), (760, 1500), (980, 700), (640, 60), (820, -700), (420, -1500), (560, -2600), (300, -4200)], 60)
MERE = (-900, -900, 620, 380)
GRASS_ = (0.100, 0.150, 0.055)
SPRING = (0.085, 0.165, 0.045)


def build():
    c = City(133)
    c.proud = 0.1
    noise, rng = c.noise, c.rng

    def mere(x, y):
        return (np.hypot((x - MERE[0]) / MERE[2], (y - MERE[1]) / MERE[3]) - 1) * 420 + 90 * noise(x, y, 340)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = np.hypot(x, y)
        z = 34 * noise.soft(x, y, 620) + 150 * smooth(700, 2600, r) * noise.soft(x, y, 1100) + 14
        z = np.maximum(z, stone_mountains(c, x, y, [(NORTH_RANGE, 900, 1500)], 700))
        # The foot stands on a low hill of living rock.
        z = z + 46 * smooth(760, 330, r + 50 * noise(x, y, 160))
        z = z + (46 - z) * smooth(540, 450, r)
        d, _ = gap(x, y, STREAM)
        z = z + (np.minimum(z, 4) - z) * smooth(330, 60, d)
        z = z - 16 * smooth(58, 26, d + 10 * noise(x, y, 80))
        m = mere(x, y)
        z = z + (np.minimum(z, 5) - z) * smooth(300, 40, m)
        return z - 22 * smooth(14, -90, m)

    def extra(x, y, z, slope):
        level = smooth(0.7, 0.3, slope)
        yield smooth(-0.1, 0.5, noise(x, y, 240)) * 0.55 * level, (0.075, 0.150, 0.050), GRASS
        yield smooth(0.25, 0.6, noise(x, y, 130)) * 0.5 * level, (0.185, 0.195, 0.085), GRASS
        # Moss and flowers near the Lamp, where the light is strongest.
        yield smooth(900, 480, np.hypot(x, y)) * 0.5 * level, (0.120, 0.215, 0.090), GRASS
        yield smooth(1500, 3000, y + 500 * noise(x, y, 600)) * 0.7 * level, (0.24, 0.25, 0.20), GRASS

    far = np.concatenate([np.arange(1700, 3000, 95), np.arange(3050, 7600, 230)])
    near = np.arange(-1650, 1651, 38.0)
    # The land runs on to the horizon.
    more = np.arange(8300, 17000, 900)
    line = np.concatenate([-more[::-1], -far[::-1], near, far, more])
    c.ground(line, line, height, c.land(GRASS_, (0.25, 0.255, 0.27), snow=360, steep=(0.55, 1.0), extra=extra))
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.sea(np.arange(-1700, 1500, 160), np.arange(-4300, 2700, 160), -2.0, (0.045, 0.105, 0.125), step=26)
    lamp(c, 0, 0, 52, HIGH, COLD)
    stairs_up(c, 0, 0, 52, HIGH, COLD)
    court(c)
    line = STREAM[:, :2]

    def clear(x, y, own=0.0):
        return math.hypot(x, y) > 430 + own and np.hypot(*(line - (x, y)).T).min() > 74 + own and float(mere(np.float64(x), np.float64(y))) > 26 + own

    spots = []
    for x, y, h in ((-620, 520, 420), (780, -330, 300), (-1500, 260, 460), (1500, 420, 400), (430, 1100, 380), (-250, -1650, 340), (1350, -1250, 430), (-1900, -1500, 380), (2300, -300, 420), (-2500, 700, 440), (-1050, 1500, 400), (1250, -2300, 360), (-700, -2500, 380), (2700, 1300, 400), (620, -480, 240), (-520, -430, 220)):
        if clear(x, y, h * 0.1):
            giant(c, x, y, h, SPRING if rng.random() < 0.7 else (0.13, 0.175, 0.05))
            spots.append((x, y, h))
    for x, y, h in spots:
        # A green twilight at the feet: ferns as high as houses.
        for _ in range(16):
            q = polar(h * rng.uniform(0.12, 0.42), rng.uniform(0, TAU), x, y)
            if clear(*q):
                fern(c, *q, rng.uniform(9, 22), c.tint((0.085, 0.175, 0.045), 0.2))
    ok = lambda x, y: clear(x, y, 14) and float(noise(np.float64(x), np.float64(y), 420)) > 0.02 and c.at(x, y) < 330
    c.spread(3400, (-2300, 2300, -2500, 2000), ok, size=(14, 34), pines=0.45, color=SPRING, detail=-1)
    for _ in range(110):
        x, y = rng.uniform(-1300, 1300), rng.uniform(-1300, 1100)
        if clear(x, y, 10):
            fern(c, x, y, rng.uniform(7, 16), c.tint((0.10, 0.18, 0.05), 0.2))
    for b, r, z in ((0.4, 330, 1700), (2.2, 420, 1500), (3.9, 380, 1880), (5.2, 460, 1320)):
        mist(c, *polar(r, b), z, 260, rng, 9)
    c.reach = 160
    return c


def court(c):
    """Pools and paths round the foot, silver in the light of the Lamp."""
    r0 = HIGH * 0.132
    c.lathe(0, 0, [(r0 + 72, 40), (r0 + 70, 52.6), (r0 - 8, 52.6)], (0.40, 0.44, 0.49), PAVING, 64)
    for k in range(8):
        b = (k + 0.5) * TAU / 8
        x, y = polar(r0 + 40, b)
        c.lathe(x, y, [(21, 50), (21, 55), (18.4, 55), (18.4, 53)], COLD["trim"], ASHLAR, 24)
        c.lathe(x, y, [(18.6, 54), (0, 54)], (0.10, 0.20, 0.26), WATER, 24)
        c.lathe(x, y, [(2.4, 53), (1.1, 60), (4.2, 63), (0, 63)], COLD["trim"], METAL, 10)
        c.blob(x, y, 65.5, 2.6, COLD["core"], GLOW, rough=0, rings=4, sides=8, base=-1)
    for k in range(4):
        b = k * TAU / 4
        path = spline([polar(q, b + 0.12 * math.sin(q / 170)) for q in range(int(r0 + 60), 900, 60)], 14)
        c.road(path, 20, (0.46, 0.49, 0.53), lift=0.8)
