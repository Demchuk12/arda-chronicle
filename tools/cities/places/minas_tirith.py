"""Minas Tirith: seven walls on the Hill of Guard, a keel of rock and the White Tower.

The Return of the King, book V, chapter 1. Seven levels, each a hundred feet above the
last, the gates turned to different sides, a pier of rock cutting every circle but the
first, the tower fifty fathoms high. The townlands of the Pelennor reach to the Anduin within the Rammas
Echor, with the quays of the Harlond beneath it. Chapter 4 and 7 lead through Fen Hollen to Rath Dinen and
its pale domes, chapter 8 to the Houses of Healing with their garden by the southern wall of the sixth
circle. The out-wall stood leagues away: here the fields are drawn together. Radii, streets and houses are
a reconstruction. The town in book V has old noble houses and silent courts,
with many empty dwellings; the varied residential blocks and paved lanes below
are original architectural interpretations, not an adaptation of a film set.
The nearby foothills and agricultural parcels remain deliberately compressed.
"""

import math

import numpy as np

from kit import *
from lamps import person

RADII = (400, 344, 291, 240, 191, 144, 100)
# The citadel looks over the plain from seven hundred feet.
FLOOR = [6 + 34.5 * k for k in range(7)]
SHIFT = [-13 * k for k in range(7)]
# The Great Gate looks east, the second south-east, the third north-east and so on.
GATES = [0.0, -0.75, 0.75, -0.8, 0.85, -0.95, 0.42]
WEST = 2.62
# Weathered limestone, plaster over masonry and restrained local roof tones.
# The colours are original, while the white city remains unmistakably pale.
ROOFS = ((.105,.14,.17), (.16,.19,.22), (.21,.235,.24),
         (.27,.18,.13), (.29,.225,.17), (.16,.21,.22), (.24,.24,.22))
WALLS = ((.68,.66,.59), (.74,.72,.66), (.61,.60,.55), (.72,.66,.55),
         (.78,.76,.70), (.57,.54,.49), (.64,.64,.60))
PAVED = (.315,.315,.29)
COURT_PAVE = (.48,.455,.405)
BANNER = (0.75, 0.75, 0.74)
# Parts of a circle kept free of common houses: the level and two angles.
KEPT = ((5, -2.32, -1.38), (5, 1.42, 2.05), (0, 0.20, 0.44))
SILENT = spline([(-206, 40), (-226, 58), (-252, 62), (-282, 44), (-318, 28), (-360, 22), (-402, 26)], 5)
RAMMAS = spline([(-560, 1500), (-150, 1760), (420, 1880), (1080, 1760), (1640, 1380), (1930, 860), (2000, 330), (1960, -180), (1950, -560), (1920, -980), (1660, -1400), (1160, -1640), (520, -1680), (-60, -1540), (-520, -1280)], 32)
ROADS = {
    "east": spline([(404, 0), (470, 0), (640, 26), (980, 90), (1440, 190), (2000, 330), (2210, 400)], 14),
    "south": spline([(480, 0), (640, -130), (960, -330), (1420, -560), (1950, -745), (2085, -790)], 14),
    "north": spline([(470, 6), (560, 200), (640, 620), (720, 1200), (800, 1840), (840, 1990)], 14),
}
RILLS = [
    spline([(-330, -560), (-60, -640), (300, -560), (760, -700), (1240, -860), (1700, -900), (2090, -1010)], 14),
    spline([(-420, 640), (-40, 760), (420, 640), (900, 720), (1400, 640), (1840, 700), (2110, 640)], 14),
]
shore = lambda y: 2130 + 60 * np.sin(np.asarray(y, float) / 420) + 34 * np.sin(np.asarray(y, float) / 170 + 1)


def build():
    c = City(944)
    noise = c.noise

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        plain = 1.5 * noise.soft(x, y, 260) + 0.008 * np.maximum(0, -x)
        # Slow undulations and terraces in the townlands, away from the
        # gate apron; the Pelennor was cultivated, not a billiard table.
        roll = smooth(450, 760, np.hypot(x, y)) * smooth(-310, -80, x)
        plain += roll * (3.5 * noise.soft(x, y, 145) + 7.0 * noise.soft(x, y, 330))
        # The Anduin with its broad stream, then the hills of Emyn Arnen on the far side.
        far = x - shore(y)
        far_bank = far - 430 - 50 * noise(x, y, 300)
        plain = plain - 13 * smooth(-14, 14, far) * smooth(34, -20, far_bank)
        plain = plain + 0.5 * np.maximum(0, far_bank - 60) * noise.broken(x, y, 420, 4) * smooth(900, -500, y)
        wild = noise.broken(x, y, 210, 5)
        # Mindolluin is a massif behind the Hill of Guard, not one continuous
        # cliff face directly behind every wall. Broad lower ribs separate
        # green gorges; a narrow raised shoulder joins the city and mountain.
        peak = 940 * np.exp(-(((x + 1560) / 755) ** 2 + ((y + 170) / 830) ** 2))
        north = 660 * np.exp(-(((x + 1820) / 840) ** 2 + ((y - 970) / 735) ** 2))
        south = 615 * np.exp(-(((x + 1840) / 690) ** 2 + ((y + 1100) / 870) ** 2))
        massif = np.maximum(peak, np.maximum(north, south)) + .21 * np.minimum(north + south, peak)
        # Long anisotropic weathered strata, breaking into lesser rocky ribs.
        ribs = 100 * (noise.broken(x * .65, y * 1.3, 140, 4) - .45) + 40 * noise.soft(x, y, 105)
        mountain = np.maximum(0, massif * (.83 + .31 * wild) + ribs) * smooth(-400, -820, x)
        foothills = np.zeros_like(mountain)
        for ox, oy, sx, sy, high in ((-665,-450,340,245,155),(-780,425,410,250,188),
                                     (-1020,-780,455,310,260),(-1120,745,410,270,240),
                                     (-1320,20,440,340,260),(-550,700,300,250,78)):
            hump = high * np.exp(-(((x-ox)/sx)**2+((y-oy)/sy)**2))
            foothills = np.maximum(foothills, hump) + .14*np.minimum(foothills,hump)
        foothills *= smooth(-260, -480, x) * (.86 + .28 * wild)
        ridge = smooth(150, 36, np.abs(y + 12 + 18 * noise(x,y,140))) * smooth(-150,-235,x)
        shoulder = ridge * (167 + 20 * noise.broken(x,y,90,4) + .18 * np.maximum(0,-x-370))
        flank = smooth(245,138,np.abs(y)) * smooth(-215,-345,x) * (62+35*wild)
        z = plain + np.maximum(np.maximum(np.maximum(mountain,foothills),shoulder),flank)
        # A narrow ledge under the shadow of the mountain holds the street of tombs.
        d, t = gap(x, y, SILENT)
        ledge = 176 - 14 * smooth(0, 0.42, t)
        return z + (ledge - z) * smooth(46, 27, d) * smooth(-196, -206, x)

    fields = [(c.rng.uniform(-150, 900), c.rng.uniform(-900, 900)) for _ in range(300)]
    fields += [q for q in ((c.rng.uniform(-300, 2100), c.rng.uniform(-1800, 1950)) for _ in range(900)) if q[0] > 900 or abs(q[1]) > 900]
    crops = [(0.22, 0.20, 0.08), (0.17, 0.19, 0.065), (0.20, 0.19, 0.08), (0.18, 0.18, 0.07), (0.19, 0.21, 0.08), (0.15, 0.18, 0.055)]
    sorts = c.rng.integers(0, len(crops), len(fields))

    def paint(x, y, z, steep):
        color = np.empty((*x.shape, 3))
        near = np.full(x.shape, 1e9)
        own = np.zeros(x.shape, int)
        for k, (u, v) in enumerate(fields):
            d = np.maximum(np.abs((x - u) * 0.94 + (y - v) * 0.34), 1.5 * np.abs((y - v) * 0.94 - (x - u) * 0.34))
            own = np.where(d < near, k, own)
            near = np.minimum(d, near)
        color[:] = np.asarray(crops)[sorts[own]]
        color *= (0.93 + .14 * noise(x,y,85) + .06*noise(x,y,24))[...,None]
        meadow = smooth(520, 430, np.hypot(x, y))[..., None]
        color += (np.asarray(TURF) - color) * meadow
        # The green foothills carry weathered patches rather than uniformly
        # pale exposed limestone over the whole face.
        hill = smooth(-300,-660,x)[...,None]
        hill_turf = np.asarray((.115,.16,.075))*(.85+.28*noise(x,y,95))[...,None]
        color += (hill_turf-color)*hill
        bare = smooth(0.52, .95, steep + 0.18 * noise(x, y, 48))[..., None]
        rock = np.asarray((.275,.265,.245)) * (1.04 + .34 * noise(x,y,60) + .12*noise(x,y,19))[...,None]
        color = color + (rock - color) * bare
        for way in ROADS.values():
            track = smooth(17, 7, gap(x, y, way)[0])[..., None]
            color += (np.array((0.33, 0.29, 0.21)) - color) * 0.8 * track
        wild_ = np.maximum(smooth(-60, -10, x - shore(y)), smooth(20, 90, gap(x, y, RAMMAS)[0] * np.where(inside(x, y, RAMMAS), -1, 1)))[..., None] * smooth(-300, -100, x)[..., None]
        color += (np.asarray(TURF) * (0.85 + 0.25 * noise(x, y, 120))[..., None] - color) * wild_ * (1 - bare)
        snow = smooth(730, 910, z + 45 * noise(x, y, 60))[..., None] * smooth(1.6, 0.9, steep)[..., None]
        color += (np.array((0.72, 0.75, 0.80)) - color) * snow
        kind = np.where(bare[..., 0] > 0.5, ROCK, np.where((meadow[..., 0] > 0.5) | (z > 14), GRASS, SOIL))
        return color, np.where(snow[..., 0] > 0.5, PLASTER, kind)

    west = np.concatenate([np.arange(-2500, -1150, 75), np.arange(-1150, -520, 30), np.arange(-520, -150, 11)])
    xs = np.concatenate([west, np.arange(-150, 430, 22), np.arange(430, 2040, 30), np.arange(2040, 2200, 10), np.arange(2200, 3700, 60)])
    ys = np.concatenate([np.arange(-2700, -1000, 50), np.arange(-1000, -420, 32), np.arange(-420, 420, 14), np.arange(420, 1001, 32), np.arange(1040, 2750, 50)])
    hidden = lambda x, y: (np.hypot(x, y) < 382) & (x > -170)
    c.ground(xs, ys, height, paint, hidden, loose=lambda x, y: (x < -900) | (x > 2700))
    c.sea(np.arange(2060, 2760, 60), np.arange(-2700, 2701, 120), -5.0, (0.03, 0.085, 0.10), step=24)

    # The keel in plan: a wedge from behind the Great Gate to the citadel.
    def keel(x):
        """Half the width of the rock at a given x."""
        t = np.clip((318 - np.asarray(x, float)) / 330, 0, 1)
        return 1.5 + 46 * t**0.8

    def blocked(x, y, level, margin=6):
        turn = math.atan2(y, x - SHIFT[level])
        if any(level == k and a < turn < b for k, a, b in KEPT):
            return True
        if level and x > -110 and abs(y) < keel(x) + margin and x < 324:
            return True
        return c.at(x, y) > FLOOR[level] - 2

    top = FLOOR[6]
    columns = np.linspace(0, 1, 82)
    edge = [(318 - 400 * t, -float(keel(318 - 400 * t))) for t in columns[::-1]] + [(318 - 400 * t, float(keel(318 - 400 * t))) for t in columns[1:]]
    edge = np.asarray(edge)
    out = np.gradient(edge, axis=0)
    out = np.stack([out[:, 1], -out[:, 0]], 1) / np.linalg.norm(out, axis=1, keepdims=True)
    along = np.arange(len(edge)) * 5.0
    levels = np.linspace(0, 1, 30)
    rows = []
    for t in levels:
        z = 4 + (top + 1.5 - 4) * t
        # Ribs run up the face and break at ledges.
        ribs = noise.broken(along, np.full_like(along, z * 0.22), 44, 4) - 0.55
        ledge = noise.broken(along * 0.3 + 90, np.full_like(along, z), 40, 3) - 0.6
        rough = 17 * ribs + 7 * ledge + 1.6 * noise(along, np.full_like(along, z), 9)
        fade = 1 - smooth(0.9, 1, t)
        # The prow leans outward as it rises, like the bow of a ship.
        push = (7 * (1 - t) ** 1.6 + rough) * fade
        rows.append(np.column_stack([edge + out * push[:, None], np.full(len(edge), z)]))
    # The prow is ancient natural rock, with darker vertical fissures and
    # muted beds running through it rather than a uniform stone block.
    bed = noise.broken(along[None]*.48, levels[:,None]*240, 23, 3)
    shade = 1 + .20 * noise(along[None],levels[:,None]*180,26) - .20 * smooth(.47,.70,bed)
    tone = np.asarray((.47,.445,.415)) * shade[...,None]
    c.surface(np.stack(rows), tone, ROCK)
    # Its flat top is a paved court with a parapet, high over the gate.
    n = len(edge) // 2
    left, right = edge[: n + 1], edge[::-1][: n + 1]
    c.surface(np.stack([np.column_stack([left, np.full(n + 1, top + 0.4)]), np.column_stack([right, np.full(n + 1, top + 0.4)])]), (0.46, 0.44, 0.39), PAVING, flat=True)
    rim = edge[(edge[:, 0] > 4)]
    c.wall(rim, top - 2, top + 0.4, 1.6, PALE, merlons=2.4, tall=0.9, batter=0)

    for k in range(7):
        r, cx, z = RADII[k], SHIFT[k], FLOOR[k]
        inner = RADII[k + 1] + SHIFT[k + 1] - cx if k < 6 else 0
        dark = k == 0
        color = (0.045, 0.045, 0.05) if dark else tuple(np.asarray(PALE) * (0.93 + 0.012 * k))
        below = -6 if dark else FLOOR[k - 1] - 3
        reach = WEST if k < 6 else math.pi
        # Paved ground of the circle.
        radii = np.linspace(1 if k == 6 else inner - 34, r, 7)
        angles = np.linspace(-reach, reach, max(40, int(2 * reach * r / 9)))
        floor = np.stack(np.broadcast_arrays(cx + radii[::-1, None] * np.cos(angles), radii[::-1, None] * np.sin(angles), float(z)), 2)[:, ::1]
        tint = (np.asarray((0.46, 0.44, 0.39)) * (1 + 0.12 * noise(floor[..., 0], floor[..., 1], 21))[..., None])
        c.surface(floor[::-1, ::-1], tint[::-1, ::-1], PAVING)
        # Its wall, broken by the gate.
        gate, half = GATES[k], (13 if dark else 8) / r
        if k < 6:
            parts = ((-reach, gate - half), (gate + half, reach))
        else:
            parts = ((gate + half, gate - half + TAU),)
        for a, b in parts:
            path = np.array(arc(r - 2.5, a, b, 7, cx))
            c.wall(path, below, z + (12 if dark else 1.2), 7 if dark else 5, color, BASALT if dark else ASHLAR, batter=0.10, merlons=3.4, tall=1.7 if dark else 1.4)
            span = abs(b - a) * r
            count = int(span / (46 if dark else 22))
            for j in range(count + 1):
                angle = a + (b - a) * (j + 0.5 * (count == 0)) / max(count, 1)
                x, y = polar(r - 2.5, angle, cx)
                if c.at(x, y) > z:
                    continue
                if dark or j % 3 == 1:
                    c.tower(x, y, below, 7.5 if dark else 4.6, z + (19 if dark else 7) - below, color, BASALT if dark else ASHLAR, sides=14, windows=0 if dark else 2)
                else:
                    x, y = polar(r + 1.2, angle, cx)
                    c.prism(c.corners(x, y, angle, 6.5, 4.2), below, z - 4, color, ASHLAR, taper=0.6)
            if not dark:
                # Two string courses bind the masonry.
                for share in (0.30, 0.72):
                    level = below + (z - below) * share
                    bulge = r + (1 - share) * 0.10 * (z + 1.2 - below)
                    band = np.array(arc(1, a, b, 7 / r))
                    ring = lambda off, h: np.column_stack([cx + (bulge + off) * band[:, 0], (bulge + off) * band[:, 1], np.full(len(band), h)])
                    c.surface(np.stack([ring(-0.3, level - 0.5), ring(0.5, level), ring(0.5, level + 0.7), ring(-0.3, level + 0.9)]), color, ASHLAR, flat=True)
                # Lights of the halls cut into the hill behind the wall.
                for level in (0.32, 0.62):
                    for j in range(int(span / 11)):
                        angle = a + (j + 0.5) * 11 / r
                        if angle < b and c.rng.random() < 0.55:
                            tall = z - below
                            lean = (1 - level) * 0.10 * tall
                            c.window(*polar(r + lean, angle, cx), below + tall * level, angle, 1.2, 3.0, out=0.14)

    gates(c)
    for k in range(6):
        circle(c, k, blocked)
    citadel(c)
    healing(c)
    guesthouse(c)
    # A small number of people wait near the city entrance and the guesthouse.
    for x,y,a,robe in ((351,-8,.4,(.25,.19,.13)),(355,9,2.1,(.19,.23,.26)),
                      (365,-7,-1.1,(.16,.17,.20)),(360,8,1.7,(.37,.29,.20))):
        person(c,x,y,FLOOR[0]+.1,a,1.78,robe)
    hallows(c)
    outskirts(c, fields)
    pelennor(c, fields)
    harlond(c)
    c.reach = 26
    return c


def gates(c):
    # The Great Gate: towers of the same black stone and doors of iron and steel.
    black = (0.05, 0.05, 0.056)
    for side in (-1, 1):
        c.tower(402, side * 19, -6, 12, 58, black, BASALT, sides=20, windows=0)
        # A bastion stands forward on either hand, and black ribs bind the towers.
        c.tower(418, side * 44, -6, 9, 34, black, BASALT, sides=16, windows=0)
        # Shallow dressed courses and slit frames break up the massive
        # basalt shafts while keeping the outer wall solemn and dark.
        trim=(.073,.071,.073)
        for x,y,r,levels in ((402,side*19,12,(-1,11,30,44)),(418,side*44,9,(-1,10,23))):
            for level in levels:
                scale=1.03 if level<0 else 1.01-.034*level/(58 if r==12 else 34)
                c.lathe(x,y,[(r*scale,level-.28),(r*scale+.35,level),(r*scale+.35,level+.32),
                             (r*scale,level+.51)],trim,BASALT,18,flat=True)
            for a in (-.6,.15,.8):
                for level in ([22,36] if r==12 else [13]):
                    c.window(*polar(r*.995,a,x,y),level,a,.8,3.1,frame=.18,color=(.028,.029,.032),out=.32,pointed=True)
        c.wall([(406, side * 30), (418, side * 44), (398, side * 62)][::side], -6, 20, 5, black, BASALT, merlons=3.4, tall=1.7, batter=0.08)
        for a in np.linspace(-1.2, 1.2, 5):
            c.prism(c.corners(*polar(12.4, a, 402, side * 19), a, 3.2, 2.2), -6, 44, black, BASALT, taper=0.7)
        c.box(394, side * 9.5, 0, 16, 7, -4, 32, (0.60, 0.58, 0.53))
    c.arch(397, 0, 0, 10, 17, 13, 26, 27, -0.5, (0.60, 0.58, 0.53), door=(0.09, 0.09, 0.10))
    c.wall([(403.5, -13), (403.5, 13)], 24, 30, 2, (0.60, 0.58, 0.53), merlons=2.6, tall=1.6)
    for way in ROADS.values():
        c.road(way, 13, (.255,.24,.19), lift=.22)
        c.road(way, 10.5, (.36,.31,.245), lift=.42)
    # Worn stone threshold before the iron gate and a handful of quiet
    # travellers, set to ordinary human height.
    c.road([(401,0),(420,0),(436,3)],11.5,(.405,.375,.315),PAVING,lift=.45)
    for px,py,a,robe in ((432,4,math.pi,(.22,.19,.13)),(437,-4,2.6,(.15,.18,.21)),
                        (427,-6,math.pi,(.35,.26,.16))):
        person(c,px,py,c.at(px,py)+.46,a,1.79,robe)
    for k in range(1, 7):
        r, cx, z, low, angle = RADII[k], SHIFT[k], FLOOR[k], FLOOR[k - 1], GATES[k]
        white = tuple(np.asarray(PALE) * 1.0)
        x, y = polar(r - 3, angle, cx)
        c.arch(x, y, angle, 6, 9.5, 9, 17, 14, z, white, door=(0.10, 0.085, 0.07))
        for side in (-1, 1):
            u = polar(r - 1, angle + side * 10.5 / r, cx)
            c.tower(*u, low - 3, 4.8, z - low + 21, white, sides=16, windows=2)
        # A ramp climbs along the cliff to the sill of the gate.
        way = 1 if angle < 0 else -1
        run = min(150, 1.5 * (r + 9))
        a = np.linspace(0, 1, 30)
        angles = angle + way * (run * (1 - a)) / (r + 9)
        level = low + (z - low) * np.minimum(1, a * 1.06)
        for u, v, h in zip(angles, angles[1:], level[1:]):
            p = [polar(r + 0.5, u, cx), polar(r + 15, u, cx), polar(r + 15, v, cx), polar(r + 0.5, v, cx)]
            c.prism(p if way < 0 else p[::-1], low - 1, h, (0.60, 0.57, 0.50), ASHLAR, top_color=(0.42, 0.39, 0.33), top_kind=PAVING)
        outer = np.array([polar(r + 15, u, cx) for u in angles])
        flip = way > 0
        path, heights = (outer[::-1], level[::-1]) if flip else (outer, level)
        c.wall(path, heights - 1, heights, 0.9, white, merlons=0, batter=0, course=False)
        p = np.array([polar(r - 1, angle - 9 / r, cx), polar(r + 15, angle - 9 / r, cx), polar(r + 15, angle + 9 / r, cx), polar(r - 1, angle + 9 / r, cx)])
        c.prism(p, low - 1, z + 0.05, (0.60, 0.57, 0.50), ASHLAR, top_color=(0.42, 0.39, 0.33), top_kind=PAVING)
        # The way passes the rock through a lamplit tunnel on both sides.
        if k < 6:
            w = 318 - (330 * max(0.0, 0) + 0)
            for side in (-1, 1):
                x = cx + r - 22
                half = 1.5 + 46 * max(0.0, (318 - x) / 330) ** 0.8
                c.arch(x, side * (half + 3.0), side * math.pi / 2, 7, 9, 6, 15, 13, z, (0.58, 0.55, 0.49), door=(0.012, 0.011, 0.011))


def circle(c, k, blocked):
    """Distinct blocks, broad avenues and old noble courts on each level."""
    r, cx, z = RADII[k], SHIFT[k], FLOOR[k]
    nr, nx = RADII[k+1], SHIFT[k+1]
    rng = c.rng
    delta = cx-nx
    ramp = GATES[k+1]
    ramp_run = min(150,1.5*(nr+9))/(nr+9)
    way = 1 if ramp<0 else -1

    def inner_at(a):
        return -delta*math.cos(a)+math.sqrt(nr*nr-delta*delta*math.sin(a)**2)

    def free(x,y,angle,l,w,margin=2):
        # The circles are offset, so testing only the centre of a lot places
        # houses in the next wall, especially around the western shoulder.
        corners=c.corners(x,y,angle,l+2*margin,w+2*margin)
        for u,v in corners:
            a=math.atan2(v,u-nx)
            d=math.hypot(u-nx,v)-nr
            if d<5.0 or math.hypot(u-cx,v)>r-5.5 or blocked(u,v,k,5):
                return False
            if d<23 and -0.10 < away_signed(a,ramp)*way < ramp_run+0.10:
                return False
        m=math.atan2(y,x-cx)
        if away(m,GATES[k])*r < l/2+18:
            return False
        return not (k==0 and abs(m)*r < l/2+37)

    # Small cross-streets connect the outer parapet promenade, houses and
    # inner avenue. Their exact positions are artistic, not named streets.
    alleys=np.linspace(-2.4,2.4,10-k)+rng.uniform(-.025,.025,10-k)
    alley_width=5.2
    near_alley=lambda a,size: any(away(a,b)*r<alley_width*.58+size/2 for b in alleys)

    # Reserve coherent parcels for the great houses rather than pushing
    # towers through existing roofs. Some stand quiet, without gardens.
    courts=[]
    candidates=np.linspace(-1.92,1.92,10-k)+rng.uniform(-.04,.04,10-k)
    for m in candidates:
        radius=r-22.0
        x,y=polar(radius,m,cx)
        turn=m+math.pi/2
        l=29 if k<3 else 25
        w=23 if k<4 else 21
        if free(x,y,turn,l,w,3) and not any(away(m,q[0])*r<l+9 for q in courts):
            courts.append((m,l,w))
            noble_court(c,x,y,z,m,l,w,k)
    def near_court(m,length):
        return any(away(m,a)*r<(.5*(l+length)+1.8) for a,l,w in courts)

    # A light-to-dark hierarchy between paving of the inner street and
    # local alleys makes the transverse road actually visible in the viewer.
    for m in alleys:
        if near_court(m,6) or (k==0 and away(m,0)*r<38):
            continue
        x,y=polar(r-23,m,cx)
        if free(x,y,m,26,alley_width,0):
            outer=polar(r-7,m,cx)
            inner=polar(max(inner_at(m)+8,r-48),m,cx)
            c.road([outer,inner],alley_width,PAVED,PAVING,z=[z+.12,z+.12])
    # The broad inner street, outside the next wall and its climbing ramp,
    # is drawn in stretches so that it cannot cut through a noble court.
    a=np.linspace(-WEST+.10,WEST-.10,122)
    run=[]
    def avenue(part):
        if len(part)<3:return
        line=[polar(inner_at(u)+9.0,u,cx) for u in part]
        c.road(line,5.0,PAVED,PAVING,z=np.full(len(line),z+.10))
    for m in a:
        q=polar(inner_at(m)+9,m,cx)
        if free(*q,m+math.pi/2,5,4.0,0) and not near_court(m,8):
            run.append(m)
        else:
            avenue(run);run=[]
    avenue(run)

    # Narrow outer terraces, a central street with distinct houses, then
    # occasional blocks near the inward retaining wall where space permits.
    for line, back in enumerate((14.0,28.0,47.0)):
        nominal=r-back
        a=-WEST+.04
        while a<WEST-.04:
            length=rng.uniform(8.4,17.8)
            spacing=rng.uniform(.3,1.65)
            a+=(length+spacing)/nominal
            m=a-length/(2*nominal)
            radius=nominal if line<2 else inner_at(m)+14.0
            if line==2 and radius>r-42.0:continue
            x,y=polar(radius,m,cx)
            turn=m+math.pi/2
            if near_alley(m,length) or (line<2 and near_court(m,length)):continue
            wide=rng.uniform(7.4,10.0)
            if not free(x,y,turn,length,wide,1.0):continue
            # Local stone tones and roofing vary by a whole quarter, with
            # smaller variation between adjacent families and workshops.
            district=int((m+WEST)/.46) % len(ROOFS)
            roof=ROOFS[district if rng.random()<.70 else rng.integers(len(ROOFS))]
            if k>=3 and roof[0]>roof[2]: roof=ROOFS[(district+1)%3]
            color=WALLS[(district+k+rng.integers(3))%len(WALLS)]
            tall=rng.uniform(5.6,12.9)-.8*(line==0)+.25*k
            pick=rng.random()
            if pick<.045:
                # One open paved service court or weed-grown empty plot,
                # not a fully packed miniature city of identical buildings.
                c.box(x,y,turn,length-1,wide-.6,z-.08,z+.12,COURT_PAVE,PAVING)
                if k==0 and rng.random()<.27:
                    c.tree(x,y,rng.uniform(1.7,2.6),z,detail=0)
                elif rng.random()<.45:
                    c.box(x,y,turn,2.4,1.25,z+.12,z+.58,(.46,.42,.36),ASHLAR)
                continue
            if pick<.12 and k>=2:
                # Irregular small tower-house, not a repeated freestanding turret.
                size=min(length,wide)*.43
                c.box(x,y,turn,size*2,size*2,z-1,z+tall,color,ASHLAR)
                c.lathe(x,y,[(size*.86,z+tall),(size*.86,z+tall+2.6),(size*.96,z+tall+2.9)],color,ASHLAR,10)
                c.dome(x,y,z+tall+2.9,size*.96,LEAD,sides=12,rings=4)
                for q in range(4):
                    u=turn+q*math.pi/2
                    c.window(*polar(size,u,x,y),z+tall*.58,u,.88,2.0)
            elif pick<.24:
                # Plastered roof terrace with a proper raised coping and
                # clearly separated window floors, instead of more cones.
                c.box(x,y,turn,length,wide,z-1,z+tall,color,ASHLAR,top_color=(.38,.36,.32),top_kind=PAVING)
                p=c.corners(x,y,turn,length-.5,wide-.5)
                c.wall(np.vstack([p,p[:1]]),z+tall-.15,z+tall+.78,.38,color,ASHLAR,merlons=0,batter=0,course=False)
                for q,(u,run_) in enumerate(((wide/2,length),(length/2,wide),(wide/2,length),(length/2,wide))):
                    face=turn-math.pi/2+q*math.pi/2
                    count=max(1,round(run_/3.25))
                    floors=max(1,round(tall/3.15))
                    for level in range(floors):
                        for j in range(count):
                            v=(j+.5)*run_/count-run_/2
                            spot=polar(u,face,*polar(v,face+math.pi/2,x,y))
                            if level==0 and q%2==0 and j==count//2:
                                c.window(*spot,z,face,1.2,2.3,color=(.10,.07,.045))
                            else:
                                c.window(*spot,z+1.0+level*(tall/floors),face,.88,1.58)
            else:
                # Low workshops, narrow attached houses, and some tall
                # dwellings with two/three floors and varied gable direction.
                if pick>.84:
                    tall=max(4.6,tall*.76)
                    if length>wide+3:
                        # A shorter gable-front house creates a small recess.
                        turn=m;length,wide=wide,length*.68
                c.house(x,y,turn,length,wide,z,tall,rise=wide*rng.uniform(.28,.53),
                        roof=roof,color=color,kind=ASHLAR if pick>.64 else PLASTER,
                        hip=.65 if rng.random()<.36 else 0,sunk=1,chimney=.58,
                        sides=(0,2) if rng.random()<.48 else (0,1,2,3))
                if pick>.83 and line==0 and k<3:
                    # An open covered porch on occasional lower-level shop
                    # front; a few steps accent the human scale.
                    outward=polar(wide/2+.35,m,x,y)
                    q,p=polar(-length*.29,m+math.pi/2,*outward),polar(length*.29,m+math.pi/2,*outward)
                    # The porch sits over the exterior door, without blocking
                    # the narrow paving at the wall.
                    c.box(*outward,m+math.pi/2,length*.64,1.5,z+2.4,z+2.65,roof,TIMBER)
                    for u,v in (q,p):
                        c.box(u,v,m,.22,.22,z,z+2.5,(.26,.205,.15),TIMBER)


def away_signed(a,b):
    return (a-b+math.pi)%TAU-math.pi


def noble_court(c,x,y,z,angle,l,w,k):
    """An original U-shaped noble house surrounding a small paved court."""
    rng=c.rng
    stone=WALLS[(k+2)%len(WALLS)]
    roof=ROOFS[(k+1)%3]
    turn=angle+math.pi/2
    put=lambda radial,tangent: polar(tangent,turn,*polar(radial,angle,x,y))
    # The court is a coherent reserved footprint; the building wings meet
    # the rear hall, leaving the centre and gate open.
    c.box(x,y,turn,l-.7,w-.6,z-.12,z+.13,COURT_PAVE,PAVING)
    back=-(w/2-4.6)
    c.house(*put(back,0),turn,l-1.0,8.7,z,10.2+.35*k,4.1,roof,stone,
            ASHLAR,storeys=2,hip=.75,chimney=.7,sunk=.3)
    for side in (-1,1):
        c.house(*put(1.6,side*(l/2-3.8)),angle,w-9.5,7.0,z,6.9+.25*k,
                3.3,roof,stone,ASHLAR,storeys=2,chimney=.5,sunk=.3)
        # Stone pier and a low court wall, with a real entrance between.
        c.box(*put(w/2-1.0,side*4.1),angle,1.7,1.55,z,z+3.6,stone,ASHLAR)
        q,p=put(w/2-1.0,side*4.6),put(w/2-1.0,side*(l/2-4.0))
        c.wall([q,p] if side>0 else [p,q],z-.4,z+1.4,.7,stone,ASHLAR,merlons=0,batter=0)
    # A lintel over the entrance, not the entire street.
    c.box(*put(w/2-1.0,0),turn,9.7,1.6,z+3.55,z+4.25,stone,ASHLAR)
    if k>=2 and rng.random()<.5:
        # A single inset hall tower belongs to the noble house, not another
        # identical freestanding turret shoved between its neighbours.
        q=put(back,0)
        c.lathe(*q,[(2.5,z+8.5),(2.4,z+14.1),(2.8,z+14.4)],stone,ASHLAR,10)
        c.lathe(*q,[(2.9,z+14.4),(1.0,z+18.7),(0,z+19.5)],roof,TILES,10)
    if k==0 or rng.random()<.25:
        c.box(*put(1.5,0),turn,3.2,1.0,z+.15,z+.65,(.48,.45,.39),ASHLAR)
    # A few anonymous city residents give a readable scale. Many houses
    # remain silent, as Pippin observes; there is no festival crowd.
    if k<3 and rng.random()<.48:
        a,b=put(2.4,1.1)
        person(c,a,b,z+.16,angle+.3,1.75,(.18,.205,.23))
        a,b=put(3.6,-1.25)
        person(c,a,b,z+.16,angle-1.4,1.83,(.29,.185,.12))


def citadel(c):
    z, cx = FLOOR[6] + 0.45, SHIFT[6]
    white = (0.86, 0.85, 0.82)
    # The Tower Hall, a nave with aisles running east to its porch.
    hall = cx - 8
    c.house(hall, 0, 0, 58, 15, z, 17, 7, (0.30, 0.33, 0.34), PALE, ASHLAR, storeys=1, windows=False, door=False, chimney=0, hip=0)
    for side in (-1, 1):
        c.house(hall - 2, side * 12.5, 0, 50, 10, z, 8.5, 3.0, (0.28, 0.31, 0.33), PALE, ASHLAR, storeys=1, windows=False, door=False, chimney=0)
        for j in range(9):
            x = hall - 24 + j * 5.6
            c.window(x, side * 7.5, z + 12.2, side * math.pi / 2, 1.5, 3.8)
            c.window(x, side * 17.5, z + 2.4, side * math.pi / 2, 1.5, 4.4)
            c.prism(c.corners(x + 2.8, side * 18.2, side * math.pi / 2, 1.8, 1.1), z, z + 8.8, white, ASHLAR, taper=0.75)
            c.lathe(x + 2.8, side * 18.2, [(0.45, z + 8.8), (0, z + 11.8)], white, ASHLAR, 5)
    c.window(hall + 29, 0, z, 0, 5, 9.5, color=(0.10, 0.085, 0.07))
    c.arcade([(hall + 34, -8), (hall + 34, 8)], z, 4, 9, 0.7, white)
    for side in (-1, 1):
        c.box(hall + 31.5, side * 8, 0, 6, 0.9, z + 9, z + 9.7, white, PLASTER)
        c.window(hall + 29, side * 5, z + 4, 0, 1.5, 5)
    c.box(hall + 32, 0, 0, 7.5, 18, z + 9.7, z + 10.3, white, PLASTER)
    # The White Tower of Ecthelion: a tall eight-sided shaft bound by piers and galleries.
    x, y = cx - 52, 0
    # Fifty fathoms from the base to the pinnacle, as in chapter 1.
    with c.grown(x,y,z,.84):
        turn = math.pi / 8
        shaft = [(12.5, z - 2), (12, z + 9), (10.4, z + 10.5), (10, z + 34), (8.6, z + 36), (8.1, z + 60), (6.6, z + 62), (6.2, z + 76)]
        c.lathe(x, y, shaft, white, ASHLAR, 8, flat=True, turn=turn)
        for low, r in ((34, 11.2), (60, 9.4), (76, 7.8)):
            c.lathe(x, y, [(r - 2.4, z + low - 3), (r, z + low), (r, z + low + 1.2), (r - 0.6, z + low + 1.2), (r - 0.6, z + low + 0.1), (r - 3, z + low + 0.1)], white, ASHLAR, 16)
        for k in range(8):
            a = k * TAU / 8 + turn
            for low, high, r, w in ((-2, 40, 11.6, 2.6), (34, 66, 9.6, 2.0), (60, 81, 7.6, 1.5)):
                c.prism(c.corners(*polar(r, a, x, y), a, w, w * 0.7), z + low, z + high, white, ASHLAR, taper=0.7)
                c.lathe(*polar(r, a, x, y), [(w * 0.42, z + high), (w * 0.2, z + high + w * 1.3), (0, z + high + w * 2.6)], white, ASHLAR, 6)
            m = a + math.pi / 8
            for low, r, w, h in ((14, 9.9, 1.6, 6), (24, 9.6, 1.6, 6), (41, 8.05, 1.4, 5.5), (50, 7.9, 1.4, 5.5), (65, 6.15, 1.2, 5)):
                c.window(*polar(r * 0.985, m, x, y), z + low, m, w, h, out=0.25)
        c.lathe(x, y, [(5.6, z + 76), (5.2, z + 81), (5.9, z + 82), (3.1, z + 90), (1.1, z + 101), (0, z + 109)], (0.90, 0.90, 0.88), PLASTER, 16)
        c.banner(x, y, z + 106, 11, BANNER, 0.5, 9)
    # The court of the Fountain, with the withered tree over the pool.
    fx = cx + 58
    # A ring of worn paving marks the quiet fountain court; the existing
    # green sward and withered tree remain its centre.
    c.lathe(fx,0,[(17.2,z+.13),(13.2,z+.13)],(.47,.445,.39),PAVING,32,flat=True)
    c.road([(hall+36,0),(fx-17,0)],7.0,(.37,.365,.34),PAVING,z=[z+.15,z+.15])
    c.road([(fx+17.4,0),(cx+96,0)],7.0,(.37,.365,.34),PAVING,z=[z+.15,z+.15])
    c.lathe(fx, 0, [(13, z), (13, z + 0.12), (0, z + 0.12)], (0.15, 0.24, 0.06), GRASS, 28)
    c.lathe(fx, 0, [(4.6, z), (4.6, z + 0.9), (4.0, z + 0.9), (4.0, z + 0.55), (0, z + 0.55)], white, ASHLAR, 24)
    c.lathe(fx, 0, [(3.98, z + 0.62), (0, z + 0.64)], (0.05, 0.12, 0.13), WATER, 24)
    c.lathe(fx, 0, [(0.5, z + 0.5), (0.35, z + 1.6), (1.3, z + 1.9), (1.2, z + 2.0), (0, z + 1.8)], white, ASHLAR, 12)
    bare = (0.62, 0.60, 0.55)
    def branch(p, d, length, r, depth):
        q = p + d * length
        side = np.cross(d, (0.3, 0.2, 0.93))
        side /= max(np.linalg.norm(side), 1e-6)
        up = np.cross(side, d)
        a = np.linspace(0, TAU, 6)
        ring = lambda o, w: o + w * (np.cos(a)[:, None] * side + np.sin(a)[:, None] * up)
        c.surface(np.stack([ring(p, r), ring(q, r * 0.66)])[:, ::-1], bare, TIMBER, True)
        if depth:
            for _ in range(3):
                e = d + c.rng.normal(0, 0.55, 3) + (0, 0, 0.12)
                branch(q, e / np.linalg.norm(e), length * c.rng.uniform(0.55, 0.8), r * 0.62, depth - 1)
    branch(np.array([fx - 5.6, 1.0, z]), np.array([0.12, -0.05, 0.99]), 2.6, 0.34, 4)
    # Merethrond and the houses of the Guard round the rim.
    c.house(cx + 6, 44, 0.12, 40, 15, z, 11, 6, (0.27, 0.30, 0.32), PALE, ASHLAR, storeys=1, chimney=0)
    c.house(cx + 6, -44, -0.12, 40, 15, z, 11, 6, (0.27, 0.30, 0.32), PALE, ASHLAR, storeys=1, chimney=0)
    # Covered walks on the court-facing sides of the two great halls;
    # invented colonnades that give the upper city a human-scale edge.
    for side in (-1,1):
        px0,px1=cx-9,cx+22
        py=side*34.5
        c.arcade([(px0,py),(px1,py)],z,4.2,4.8,.34,white)
        c.box((px0+px1)/2,py,0,px1-px0+1.0,2.7,z+5.15,z+5.55,(.43,.445,.42),TILES)
        for dx in (-9,10):
            c.box(cx+dx,side*31.7,0,3.1,.7,z,z+.55,(.56,.54,.48),ASHLAR)
    for x,y,a,robe in ((fx-18,-4,.8,(.17,.19,.22)),(fx+18,4,2.4,(.26,.20,.14)),
                       (hall+38,3,1.5,(.20,.22,.23))):
        person(c,x,y,z+.16,a,1.80,robe)
    for a in (1.25, 1.75, 2.2, 2.65, -1.25, -1.75, -2.2, -2.65):
        c.house(*polar(80, a, cx), a + math.pi / 2, 24, 11, z, 8, 4.4, SLATE, WHITE, hip=0.9 if abs(a) > 2 else 0)
    for a in (0.8, -0.8, 1.0, -1.0):
        c.tree(*polar(76, a, cx), 3.4, z, detail=1)
    for side in (-1, 1):
        # Clipped lawns and trees line the way from the keel to the porch.
        for x in (cx + 78, cx + 100, cx + 122, cx + 144):
            c.box(x, side * 15, 0, 15, 8, z - 0.4, z + 0.12, (0.13, 0.20, 0.06), GRASS)
            for u in (-4, 4):
                c.tree(x + u, side * 15, 2.2, z, detail=0)
        for x in (60, 120, 180, 235):
            c.banner(x, side * (0.7 * (1.5 + 46 * ((318 - x) / 330) ** 0.8)), z, 9, (0.09, 0.09, 0.10), 0.5)


def healing(c):
    """The Houses of Healing in the sixth circle, with the only garden of the city, and the stables across it."""
    r, cx, z = RADII[5], SHIFT[5], FLOOR[5]
    put = lambda back, a: polar(r - back, a, cx)
    lawn = [(*put(7, a), z + 0.14) for a in np.linspace(-2.28, -1.42, 15)], [(*put(51, a), z + 0.14) for a in np.linspace(-2.28, -1.42, 15)]
    c.surface(np.array(lawn), (0.12, 0.20, 0.055), GRASS)
    mid = -1.85
    white = (0.84, 0.83, 0.79)
    for a, back, l, w, h in ((mid, 43, 42, 11, 8.5), (-2.17, 27, 24, 9, 6.5), (-1.53, 27, 24, 9, 6.5)):
        side = back == 27
        turn = a + (0 if side else math.pi / 2)
        c.house(*put(back, a), turn, l, w, z, h, 4.6, SLATE, white, ASHLAR, storeys=2, chimney=1 if side else 2, hip=0.9)
    # A cloister looks over the garden.
    walk = [put(35.5, a) for a in np.linspace(mid - 0.19, mid + 0.19, 9)]
    c.arcade(walk, z, 3.2, 4.6, 0.32, white)
    for p, q in zip(walk, walk[1:]):
        m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
        c.box(*polar(1.0, mid + math.pi, *m), mid, 3.6, math.dist(p, q) + 0.5, z + 5.2, z + 5.6, (0.27, 0.30, 0.32), TILES)
    # The lamp of the houses and a small spring stand in the midst.
    c.lathe(*put(21, mid), [(3.2, z), (3.2, z + 0.8), (2.7, z + 0.8), (2.7, z + 0.4)], white, ASHLAR, 18)
    c.lathe(*put(21, mid), [(2.7, z + 0.6), (0, z + 0.6)], (0.05, 0.13, 0.14), WATER, 18)
    for a in np.linspace(-2.05, -1.65, 6):
        for back in (12.5, 28):
            # Beds of herbs in low kerbs.
            x, y = put(back, a)
            c.box(x, y, a, 3.0, 6.0, z, z + 0.35, white, ASHLAR, top_color=(0.10, 0.17, 0.06), top_kind=GRASS)
            for _ in range(9):
                u, v = polar(c.rng.uniform(-2.5, 2.5), a + math.pi / 2, *polar(c.rng.uniform(-1, 1), a, x, y))
                c.blob(u, v, z + 0.5, 0.42, ((0.12, 0.22, 0.07), (0.30, 0.16, 0.36), (0.55, 0.50, 0.30))[c.rng.integers(3)], LEAVES, 0.9, 0.3, 3, 5)
    for a, back, size in ((-2.27, 13, 3.4), (-2.12, 9.5, 2.8), (-1.95, 19, 3.8), (-1.75, 19, 3.8), (-1.58, 9.5, 2.8), (-1.44, 13, 3.4), (-1.85, 8.5, 2.6), (-2.02, 30, 2.5), (-1.68, 30, 2.5)):
        c.tree(*put(back, a), size, z, detail=1)
    # Stables of the errand riders.
    for a in (1.56, 1.78, 1.96):
        c.house(*put(16, a), a + math.pi / 2, 26, 9, z, 4.6, 4.2, (0.24, 0.19, 0.15), white, ASHLAR, storeys=1, chimney=0)
        c.house(*put(38, a), a + math.pi / 2, 22, 8, z, 6.0, 3.8, SLATE, white, chimney=1)


def guesthouse(c):
    """The Old Guesthouse in the Lampwrights' Street: two wings about a green lawn and a pillared porch."""
    r, cx, z = RADII[0], SHIFT[0], FLOOR[0]
    a = 0.32
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(r + u, a, cx))
    white = (0.74, 0.70, 0.62)
    c.box(*put(-28, 0), a, 25, 24, z - 1, z + 0.14, (0.12, 0.20, 0.055), GRASS)
    c.house(*put(-45, 0), a + math.pi / 2, 42, 11, z, 9.5, 5, (0.22, 0.24, 0.25), white, ASHLAR, storeys=3, chimney=2)
    for v in (-18, 18):
        c.house(*put(-27, v), a, 27, 10, z, 7.5, 4.4, (0.22, 0.24, 0.25), white, ASHLAR, storeys=2, chimney=1)
    c.arcade([put(-37, -11), put(-37, 11)], z, 3.6, 5.6, 0.42, white)
    c.box(*put(-38.5, 0), a, 4.4, 23, z + 6.3, z + 6.8, white, ASHLAR)
    c.lathe(*put(-26, 0), [(2.4, z), (2.4, z + 0.9), (2.0, z + 0.9), (2.0, z + 0.4), (0, z + 0.5)], white, ASHLAR, 14)
    for v in (-8, 8):
        c.tree(*put(-22, v), 2.8, z, detail=1)


def hallows(c):
    """Fen Hollen, the winding road down and Rath Dinen, the street of tombs under the mountain."""
    pale, grey = (0.64, 0.63, 0.60), (0.50, 0.49, 0.47)
    c.road(SILENT, 7.5, (0.45, 0.43, 0.38), lift=0.7)
    # The closed door with its porter's lodge.
    x, y = SILENT[1]
    z = c.at(x, y)
    a = math.atan2(SILENT[4][1] - SILENT[0][1], SILENT[4][0] - SILENT[0][0])
    c.arch(x, y, a, 5, 5.6, 5, 11, 10, z, PALE, door=(0.09, 0.085, 0.08))
    c.house(*polar(9.5, a - math.pi / 2, x, y), a, 8, 6, z, 4.4, 3.2, SLATE, PALE, ASHLAR, chimney=1)
    # A balustrade guards the winding descent.
    side = np.gradient(SILENT, axis=0)
    side = np.stack([-side[:, 1], side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
    for s in (-1, 1):
        kerb = SILENT[3:20] + s * 4.6 * side[3:20]
        level = np.array([c.at(*q) for q in kerb]) + 1.2
        c.wall(kerb if s < 0 else kerb[::-1], (level if s < 0 else level[::-1]) - 3, level if s < 0 else level[::-1], 0.6, PALE, merlons=0, batter=0, course=False)
    n = len(SILENT)
    turn = lambda i: math.atan2(*(SILENT[min(i + 2, n - 1)] - SILENT[i - 2])[::-1])
    for j, i in enumerate(range(20, n - 1, 4)):
        for s in (-1, 1):
            great = j == 3 and s > 0
            a = turn(i)
            size = (8.4 if great else 4.4 + 0.9 * ((j * 7 + s) % 3)) if j != 2 and j != 4 or s < 0 else 4.0
            x, y = polar(s * (7.0 + size), a + math.pi / 2, *SILENT[i])
            z, face = c.at(*SILENT[i]) + 0.3, a - s * math.pi / 2
            stone = pale if j % 2 else grey
            # Each house of the dead: a stepped base, a drum with half pillars and a pale dome.
            c.lathe(x, y, [(size * 1.24, z - 12), (size * 1.24, z + 0.5), (size * 1.12, z + 0.5), (size * 1.12, z + 1.0), (size, z + 1.0), (size, z + size * 1.05), (size * 1.12, z + size * 1.12), (size * 1.12, z + size * 1.28), (size, z + size * 1.3)], stone, ASHLAR, 24)
            for k in range(12):
                b = face + (k + 0.5) * TAU / 12
                c.lathe(*polar(size * 1.02, b, x, y), [(size * 0.085, z + 1), (size * 0.075, z + size * 1.06)], PALE, PLASTER, 7)
            c.dome(x, y, z + size * 1.3, size * 0.98, pale, PLASTER, rise=0.95, sides=24, rings=6)
            if great:
                for k in range(8):
                    b = face + (k + 0.5) * TAU / 8
                    c.window(*polar(size, b, x, y), z + size * 0.55, b, 1.0, 2.6)
                # The porch of the House of the Stewards.
                p = polar(size + 2.4, face, x, y)
                c.arcade([polar(v, face + math.pi / 2, *p) for v in (-4.4, 4.4)], z, 2.9, 5.4, 0.4, PALE)
                c.box(*polar(size + 1.2, face, x, y), face, 3.6, 10.4, z + 5.8, z + 6.8, PALE, ASHLAR)
            c.window(*polar(size * 1.0, face, x, y), z + 0.6, face, size * 0.42, size * 0.8, color=(0.05, 0.05, 0.055), out=0.35)
            # Images of men long dead stand before the doors.
            for v in (-1, 1):
                q = polar(v * size * 0.62, face + math.pi / 2, *polar(size * 1.34, face, x, y))
                c.box(*q, face, 1.1, 1.1, z - 0.5, z + 1.2, grey, ASHLAR)
                c.lathe(*q, [(0.46, z + 1.2), (0.36, z + 2.0), (0.42, z + 2.9), (0.16, z + 3.2), (0.2, z + 3.5), (0, z + 3.8)], pale, PLASTER, 8)


WAYS = [*ROADS.values(), *RILLS]


def clear_of_ways(x, y, room=15):
    return all(gap(x, y, way)[0] > room for way in WAYS)


def bush(c, x, y, r, color):
    """A tree of the far fields, never seen from near by."""
    c.blob(x, y, c.at(x, y) + r * 0.95, r, c.tint(color, 0.25), LEAVES, 1.0, 0.24, 3, 6, base=-0.8)


def pelennor(c, fields):
    """Homesteads with oast and garner, orchards and rills, and the out-wall of the Rammas Echor."""
    rng = c.rng
    for rill in RILLS:
        keep = rill[(rill[:, 0] > -250) & (rill[:, 0] < shore(rill[:, 1]) + 20)]
        c.road(keep, 9, (0.05, 0.11, 0.12), WATER, lift=0.9)
        for q in keep[4::7]:
            for s in (-1, 1):
                if rng.random() < 0.7:
                    x, y = q[0] + rng.uniform(-8, 8), q[1] + s * rng.uniform(12, 17)
                    if gap(x, y, ROADS["south"])[0] > 12 and gap(x, y, ROADS["east"])[0] > 12 and gap(x, y, ROADS["north"])[0] > 12:
                        with c.spare(rng.random() < 0.6):
                            bush(c, x, y, rng.uniform(2.6, 4.4), (0.17, 0.24, 0.09))
    for way, t in ((ROADS["south"], 0), (ROADS["north"], 1)):
        rill = RILLS[t]
        d = np.array([gap(*q, rill)[0] for q in way])
        i = int(np.argmin(d))
        a, b = way[max(i - 1, 0)], way[min(i + 1, len(way) - 1)]
        c.bridge((*a, c.at(*a) + 0.9), (*b, c.at(*b) + 0.9), 9, 1.0, PALE, arches=1, rise=1.4, foot=-5)
    within = [q for q in fields if inside(*q, RAMMAS) and (q[0] > 900 or abs(q[1]) > 900) and q[0] > -240 and c.at(*q) < 16]
    for u, v in within:
        if not clear_of_ways(u, v, 40) or gap(u, v, RAMMAS)[0] < 60 or u > shore(v) - 90:
            continue
        pick, a = rng.random(), rng.uniform(0, 3)
        z = c.at(u, v)
        if pick < 0.16:
            # A homestead: the house, a byre, an oast with its cowl and a round garner.
            roof, thatch = ((RED, TILES), (STRAW, THATCH), (SLATE, TILES))[rng.integers(3)]
            c.house(u, v, a, 17, 8.5, z, 5.4, 4, roof, (0.56, 0.52, 0.44), roof_kind=thatch, chimney=2)
            c.house(*polar(15, a + 1.5, u, v), a + math.pi / 2, 15, 7.5, z, 3.6, 3.6, STRAW, (0.42, 0.35, 0.26), roof_kind=THATCH, windows=False)
            x, y = polar(-14, a + 1.2, u, v)
            c.lathe(x, y, [(3.2, z - 1), (3.2, z + 5.5)], (0.50, 0.36, 0.27), ASHLAR, 12)
            c.lathe(x, y, [(3.6, z + 5.4), (0.7, z + 10.5), (0.7, z + 11.6), (0, z + 12.2)], roof, TILES, 12)
            x, y = polar(17, a + 0.4, u, v)
            c.lathe(x, y, [(2.1, z - 1), (2.4, z + 2.8), (2.9, z + 2.9), (0, z + 5.2)], (0.45, 0.36, 0.2), THATCH, 10)
            c.grove(u, v, 5, 30, (2.6, 4.4), detail=-1, clear=lambda x, y: math.hypot(x - u, y - v) > 21 and clear_of_ways(x, y))
        elif pick < 0.36:
            # An orchard in rows.
            for p in range(-3, 4):
                for q in range(-2, 3):
                    x, y = polar(q * 10.5, a + math.pi / 2, *polar(p * 10, a, u, v))
                    if clear_of_ways(x, y, 12):
                        with c.spare((p + q) % 2):
                            bush(c, x, y, rng.uniform(1.8, 2.4), (0.15, 0.23, 0.06))
        else:
            for d in np.arange(-36, 37, rng.uniform(10, 17)):
                x, y = polar(d, 1.92 if pick < 0.7 else 0.35, *polar(30, a, u, v))
                if clear_of_ways(x, y):
                    with c.spare(rng.random() < 0.6):
                        bush(c, x, y, rng.uniform(1.8, 3.8), (0.10, 0.17, 0.05))
    # The out-wall runs from the mountains and back to them.
    stone = (0.50, 0.48, 0.43)
    line = RAMMAS[(RAMMAS[:, 0] > -520)]
    line = np.array([q for q in line if c.at(*q) < 170])
    level = np.array([c.at(*q) for q in line])
    doors = [int(np.argmin(np.hypot(*(line - q).T))) for q in ((2000, 330), (1950, -745), (790, 1830))]
    edges = [0, *sorted(doors), len(line) - 1]
    for i, j in zip(edges, edges[1:]):
        i, j = i + (i in doors), j - (j in doors)
        c.wall(line[i : j + 1][::-1], level[i : j + 1][::-1] - 5, level[i : j + 1][::-1] + 9, 5, stone, merlons=7, tall=1.6, course=False)
    for k in range(0, len(line), 7):
        if min(abs(k - d) for d in doors) > 2:
            c.tower(*line[k], level[k] - 4, 6, 21, stone, sides=10, windows=1)
    for d in doors:
        a = math.atan2(*(line[d + 1] - line[d - 1])[::-1]) + math.pi / 2
        x, y = line[d]
        z = level[d]
        c.arch(x, y, a, 9, 10, 9, 24, 17, z, stone, door=None)
        for s in (-1, 1):
            c.tower(*polar(s * 17, a + math.pi / 2, x, y), z - 4, 9, 32, stone, sides=16, windows=2)
            c.wall(np.array([polar(s * 9 * p, a + math.pi / 2, x, y) for p in (1, 4.2)])[:: -s], z - 4, z + 11, 5, stone, merlons=2.6)
    # The Causeway with its guard towers runs on to the river.
    for x, y in ROADS["east"][-6::3]:
        for s in (-1, 1):
            c.box(x, y + s * 9, 0.2, 16, 1.4, -6, c.at(x, y) + 1.2, stone, ASHLAR)


def harlond(c):
    """The quays of the Harlond below the wall, with ships from the southern fiefs."""
    rng = c.rng
    stone = (0.55, 0.53, 0.48)
    ys = np.arange(-1010, -560, 12.0)
    face = np.column_stack([shore(ys) + 6, ys])
    back = np.column_stack([shore(ys) - 34, ys])
    top = 2.4
    c.surface(np.stack([np.column_stack([face, np.full(len(ys), top)]), np.column_stack([back, np.full(len(ys), top)])]), (0.42, 0.40, 0.35), PAVING)
    c.wall(face[::-1], -12, top + 0.05, 2.4, stone, merlons=0, batter=0.03)
    for k, y in enumerate(np.arange(-985, -575, 66)):
        x = float(shore(y))
        # Piers of stone reach out over deep water.
        c.box(x + 34, y, 0, 64, 9, -12, top, stone, ASHLAR, top_kind=PAVING)
        for u in range(8, 64, 14):
            for s in (-1, 1):
                c.lathe(x + u, y + s * 4, [(0.4, top), (0.4, top + 1.1), (0.55, top + 1.3), (0, top + 1.4)], OAK, TIMBER, 6)
        c.lathe(x + 62, y, [(1.7, top - 1), (1.4, top + 5), (1.9, top + 5.4), (1.9, top + 6)], stone, ASHLAR, 10)
        c.blob(x + 62, y, top + 6.7, 0.6, (0.9, 0.7, 0.35), GLOW, 1.2, 0.1, 3, 7)
        if k % 5 != 3:
            c.ship(x + 36, y + 13, -5.0, 0.02, 34 + 6 * (k % 3), sail=((0.72, 0.71, 0.67), (0.10, 0.11, 0.13), (0.45, 0.60, 0.70))[k % 3], furled=k % 2 == 0)
    for u, v, a in ((2300, -560, 1.7), (2345, -980, 1.5), (2270, -300, 1.4)):
        c.ship(u, v, -5.0, a, 42, sail=(0.72, 0.71, 0.67))
    for k, y in enumerate(np.arange(-1000, -570, 25)):
        if abs(y + 790) < 16:
            continue
        # Storehouses with cranes stand behind the quay.
        x = float(shore(y)) - 48
        z = c.at(x, y)
        c.house(x, y, 0, 24, 15, z, 8 + 2 * (k % 3), 5.5, (SLATE, RED, (0.24, 0.19, 0.15))[k % 3], (0.60, 0.56, 0.48), ASHLAR, storeys=2 + (k % 3 == 2), chimney=0)
        if k % 3 == 0:
            q = float(shore(y))
            c.box(q - 5, y, 0, 1, 1, top, top + 10, OAK, TIMBER)
            c.tube([(q - 9, y, top + 7), (q + 8, y, top + 13)], 0.4, OAK, TIMBER, 5)
            c.box(q + 7.4, y, 0, 0.12, 0.12, top + 3, top + 12.6, (0.3, 0.26, 0.2), TIMBER)
    for _ in range(130):
        y = rng.uniform(-1000, -570)
        x = float(shore(y)) - rng.uniform(6, 32)
        s = rng.uniform(0.7, 1.5)
        if rng.random() < 0.5:
            c.lathe(x, y, [(s * 0.5, top), (s * 0.62, top + s * 0.7), (s * 0.5, top + s * 1.4), (0, top + s * 1.4)], (0.22, 0.14, 0.08), TIMBER, 8)
        else:
            c.box(x, y, rng.uniform(0, 3), s * 1.5, s * 1.1, top, top + s, c.tint((0.30, 0.21, 0.12), 0.2), TIMBER)


def outskirts(c, fields):
    rng = c.rng
    open_ = lambda x, y: clear_of_ways(x, y) and math.hypot(x, y) > 436 and c.at(x, y) < 40
    for u, v in fields[:150]:
        if math.hypot(u, v) < 480 or not open_(u, v) or u < -60:
            continue
        pick = rng.random()
        if pick < 0.2:
            a = rng.uniform(0, 3)
            z = c.at(u, v)
            c.house(u, v, a, 15, 8, z, 4.2, 3.6, RED if pick < 0.1 else STRAW, (0.52, 0.47, 0.38), roof_kind=TILES if pick < 0.1 else THATCH)
            c.house(*polar(13, a + 1.4, u, v), a + math.pi / 2, 12, 7, z, 3.4, 3, STRAW, (0.40, 0.33, 0.25), roof_kind=THATCH, windows=False)
            c.grove(u, v, 5, 26, (2.4, 4), clear=lambda x, y: open_(x, y) and math.hypot(x - u, y - v) > 15)
        else:
            # A hedge with trees follows one side of a field.
            a = 1.92 if rng.random() < 0.5 else 0.35
            for d in np.arange(-26, 27, rng.uniform(7, 13)):
                x, y = polar(d + rng.uniform(-2, 2), a, *polar(24, a + 1.57, u, v))
                if open_(x, y):
                    with c.spare(rng.random() < 0.5):
                        c.tree(x, y, rng.uniform(1.6, 3.6), detail=-1)
    # Clusters of woodland on moderate foothill slopes and in gullies,
    # tapering to bare rock and grass above. Leave the old tomb street clear.
    for _ in range(760):
        x,y=rng.uniform(-1370,-220),rng.uniform(-1100,1100)
        z=c.at(x,y)
        steep=math.hypot(c.at(x+3,y)-c.at(x-3,y),c.at(x,y+3)-c.at(x,y-3))/6
        if 14<z<350 and steep<.85 and math.hypot(x,y)>445 and c.noise(x,y,96)>.02 and gap(x,y,SILENT)[0]>45:
            tone=(.105,.16,.065) if z>170 else (.13,.18,.075)
            with c.spare(x<-820 and rng.random()<.5):
                c.tree(x,y,rng.uniform(2.8,5.4),z-.6,color=tone,conifer=z>170 or rng.random()<.42,detail=-1 if x<-650 else 0)
