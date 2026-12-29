"""Pelargir, the haven of the Faithful upon Anduin, whose name means the garth of royal ships.

The Return of the King V.9, Appendices A and B, Gondor map; Silmarillion, Akallabêth.
The Númenórean haven, the Anduin/Sirith confluence, large black ships and their
capture in March T.A. 3019 are attested. The geometry, the quay network, fishing
suburb, bridge and buildings are an original reconstruction; the climate is suggested
by Tolkien's account of Lebennin in V.9, not a plan of the city. The represented
fleet is a selection of vessels, not a census of the fifty great ships and smaller craft.
"""

import math

import numpy as np

from folk import DARK, FAIR, strewn
from kit import *
from lamps import person, rider
from war import host_of, ranks

S = 1.35
WALL = svg("M-168-150L-60-196 80-186 176-104 200 12 158 128 44 192-86 184-176 138", S)[0]
RING = np.vstack([WALL, WALL[:1]])
STREETS = [svg(d, S)[0] for d in ("M66 0Q120-4 196 12", "M60-170Q92-90 66 0T54 176", "M-60-186Q-44-140 20-122T150-112", "M-70 178Q-30 134 30 128T160 116", "M130-140Q152 0 122 148")]
CANALS = [svg(d, S)[0] for d in ("M-250-84L-30-84", "M-250 0L10 0", "M-250 88L-34 88", "M-30-84Q22-60 10 0T-34 88")]
CANAL_HALVES = (12 * S, 17 * S, 10.5 * S, 11 * S)
# One navigable basin with dry land at the port's margins; Sirith flows west into Anduin.
SIRITH_WIDTH = 94.0
BRIDGE_A = (338.0, 365.0)
BRIDGE_B = (338.0, 500.0)
POOL = (12 * S, 0)
SIRITH = spline([(-330, 400), (-200, 372), (-60, 390), (130, 372), (330, 440), (560, 420), (820, 560), (1150, 560), (1600, 760)], 14)
CORSAIRS = (-520.0, -620.0)
QUAY = 7.0
OUTER_DECK = 7.2
OUTER_QUAYS = ((-235.0, -245.0, 105.0), (-235.0, 267.0, 89.0))
PALE_ = (0.60, 0.57, 0.49)
ROOFS = ((0.29, 0.115, 0.05), (0.25, 0.10, 0.05), (0.13, 0.16, 0.18), (0.24, 0.19, 0.13), (0.14, 0.19, 0.22))


def water(x, y):
    """Distance to the edge of the docks, below zero on the water."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    d = np.min([gap(x, y, line)[0] - half for line, half in zip(CANALS, CANAL_HALVES)], axis=0)
    d = np.minimum(d, np.hypot(x - POOL[0], y - POOL[1]) - 38 * S)
    return np.minimum(d, x + 176 * S)


def terrain(x, y, noise):
    x, y = np.asarray(x, float), np.asarray(y, float)
    d, _ = gap(x, y, RING)
    town = inside(x, y, RING)
    w = water(x, y)
    s = np.where(town, d, -d)
    land = 5.4 + 1.3 * noise.soft(x, y, 110) * smooth(-10, -60, s) + 6 * smooth(60, 260, x)
    land += 20 * smooth(400, 1350, np.hypot(x, y)) * (0.5 + noise.soft(x, y, 280)) * (x > 0)
    # The levee meanders outside the engineered harbor; narrow river beaches
    # are drowned gradually instead of a uniform vertical cut at the waterline.
    bank = x + 176 * S + 29 * noise.soft(x, y, 120) * smooth(170, 320, np.abs(y))
    z = np.where(np.abs(y) > 160 * S, land * smooth(-12, 21, bank) - 9 * smooth(7, -27, bank), np.where(w > 0, land, -9))
    # Use identical scalar and meshed channels (settlements and bridge ends
    # sample scalar height). The Sirith has a deeper central navigation channel.
    z = np.minimum(z, carve(z, gap(x, y, SIRITH)[0], -7, 25, 43))
    far_bank = x + 1040 + 85 * noise.soft(x, y, 220)
    opposite = (5.6 + 16 * smooth(0, 420, -far_bank) * (0.55 + noise.soft(x, y, 240))) * smooth(8, -42, far_bank) - 9 * smooth(-8, 38, far_bank)
    return np.where(x < -800, opposite, z)


def build():
    c = City(2350)
    noise, rng = c.noise, c.rng

    def height(x, y):
        return terrain(x, y, noise)

    def soil(x, y):
        return smooth(30, 60, gap(x, y, RING)[0]) * ~inside(x, y, RING) * (x > -200) * (np.hypot(x, y) < 1000)

    def extra(x, y, z, slope):
        yield (0.62 + 0.24 * noise.soft(x, y, 15)) * inside(x, y, RING), (0.40, 0.37, 0.30), PAVING
        yield smooth(3.4, 1, z) * smooth(-6, 0, z), (0.31, 0.275, 0.19), GRASS
        yield smooth(6.0, 1.2, z) * (x < -800), (0.19, 0.21, 0.12), GRASS

    far = np.concatenate([np.arange(-1600, -900, 60), np.arange(-900, -340, 34)])
    grid = np.concatenate([far, np.arange(-340, 341, 5.6), -far[::-1]])
    c.ground(grid, grid, height, c.land((0.19, 0.215, 0.085), extra=extra, soil=soil))
    c.sea(np.arange(-1600, 121, 86), np.arange(-1600, 1601, 100), 0.0, (0.045, 0.085, 0.085))
    c.river(SIRITH[8:], SIRITH_WIDTH, 0.045, (0.051, 0.095, 0.087))
    quays(c)
    for line in STREETS:
        c.road(dense(line, 5), 7, (0.50, 0.47, 0.39), lift=0.4)
    terrain_road(c, spline([(266, -16), (340, -30), (620, 40), (1400, 0)], 9), 7, (0.36, 0.31, 0.21))
    walls(c)
    outer_port(c)
    north_crossing(c)
    lord(c)
    lighthouse(c)
    placed = [(112 * S, 0, 46), (-97 * S, 42 * S, 0), (-97 * S, -44 * S, 0)]
    arsenal(c)

    def ok(x, y, half):
        if -152 * S < x < -44 * S and abs(y) < 74 * S:
            return False
        return inside(x, y, RING) and gap(x, y, RING)[0] > half + 9 and float(water(x, y)) > half + 9 and x > -166 * S

    def home(x, y, a, l, w):
        tone = ((0.66, 0.60, 0.48), (0.62, 0.52, 0.38), (0.70, 0.67, 0.58), (0.55, 0.50, 0.42))[rng.integers(4)]
        c.house(x, y, a + (math.pi / 2 if rng.random() < 0.2 else 0), l, w, c.at(x, y), rng.choice([6, 7.5, 9.2, 11.2]), w * rng.uniform(0.3, 0.53), ROOFS[rng.integers(5)], tone, PLASTER if rng.random() < 0.7 else ASHLAR, hip=0.8 if rng.random() < 0.5 else 0, chimney=0.5, sunk=2)

    more = []
    for y in (-118, -50, 50, 122):
        more.append(np.array([(-160 * S, y * S), (-20 * S, y * S)]))
    for x in (92, 104, 160):
        more.append(np.array([(x * S, -140 * S), (x * S, 130 * S)]))
    for y in (-152, -92, -60, 60, 92, 152):
        more.append(np.array([(-40 * S, y * S), (180 * S, y * S)]))
    c.settle([*STREETS, *more], ok, home, size=(10, 15.5), aspect=(0.62, 0.8), setback=3.4, spacing=(0.2, 1.6), skip=0.04, placed=placed)
    clear = lambda x, y: all(math.hypot(x - u, y - v) > m + 2.4 for u, v, m in placed) and min(gap(x, y, s)[0] for s in STREETS) > 6
    c.spread(330, (-220, 270, -260, 260), lambda x, y: ok(x, y, -2) and clear(x, y), (2, 3.8), 0.12, detail=1)
    c.spread(1700, (-220, 1400, -1400, 1400), lambda x, y: c.at(x, y) > 4 and not inside(x, y, RING) and gap(x, y, RING)[0] > 30 and noise(x, y, 110) > 0.24 and gap(x, y, SIRITH)[0] > 55 and gap(x, y, [(266, -16), (340, -30), (620, 40), (1400, 0)])[0] > 15 and not (x < 480 and 310 < y < 700) and abs(y) > 320, (2.8, 5.6), 0.08)
    c.spread(300, (-1500, -1080, -1450, 1450), lambda x, y: c.at(x, y) > 5 and noise(x, y, 110) > 0.12, (3, 5.8), 0.04)
    harbor_trade(c)
    fleet(c)
    corsairs(c)
    townsfolk(c)
    grey_company(c)
    c.reach = 14
    return c


def quays(c):
    """Stone faces round every dock, found by walking the edge of the water."""
    y0 = [-84 * S, 0, 88 * S]
    left = -174 * S
    ring = arc(38 * S, 0, TAU, 5, *POOL)
    lines = []
    for y, half in zip(y0, CANAL_HALVES):
        for side in (-1, 1):
            lines.append([(x, y + side * half) for x in np.arange(left, 60 * S, 6)])
    curve = CANALS[3]
    half = CANAL_HALVES[3]
    normal = np.gradient(curve, axis=0)
    normal = np.column_stack([-normal[:, 1], normal[:, 0]]) / np.linalg.norm(normal, axis=1, keepdims=True)
    lines += [curve + normal * half, curve - normal * half, np.array(ring)]
    for y in (-30 * S, -y0[2]):
        lines.append([(CANALS[0][-1][0], y)])
    for (x, y), half in ((CANALS[0][-1], CANAL_HALVES[0]), (CANALS[2][-1], CANAL_HALVES[2])):
        lines.append([polar(half, a, x, y) for a in np.linspace(-math.pi / 2, math.pi / 2, 14)])
    lines.append([(left - 2, y) for y in np.arange(-158 * S, 158 * S, 6)])
    for line in lines:
        line = np.asarray(line, float)
        run = []
        for p in [*line, None]:
            if p is not None and abs(float(water(*p))) < 2.6:
                run.append(p)
                continue
            if len(run) > 1:
                q = np.array(run)
                d = q[-1] - q[0]
                m = q[len(q) // 2]
                n = np.array([-d[1], d[0]]) / max(np.linalg.norm(d), 1e-6)
                if float(water(*(m + n * 4))) < 0:
                    q = q[::-1]
                c.wall(q, -9, np.full(len(q), QUAY), 6.5, (0.52, 0.49, 0.41), merlons=0, batter=0.02)
                for p_ in q[::3]:
                    c.lathe(*p_, [(0.25, QUAY), (0.33, QUAY + 0.85), (0, QUAY + 1.05)], (0.25, 0.23, 0.2), ASHLAR, 6)
            run = []


def walls(c):
    line = dense(WALL, 6)
    if turns_right(np.vstack([line, line[:1]]), (0, 0)):
        line = line[::-1]
    gate = np.array((198.5 * S, 12 * S))
    run = []
    for p in [*line, None]:
        if p is not None and np.linalg.norm(p - gate) > 9:
            run.append(p)
            continue
        if len(run) > 2:
            c.wall(np.array(run), -8, np.full(len(run), 23.0), 5.4, PALE_, batter=0.06, merlons=3)
        run = []
    for p in WALL:
        c.tower(*p, -8, 8.6, 41, PALE_, sides=18, windows=3)
    c.arch(*gate, 0.05, 8, 10, 12, 18, 18, c.at(*gate) - 0.4, PALE_, door=OAK)
    for side in (-1, 1):
        c.tower(gate[0], gate[1] + side * 13.5, -4, 6.6, 42, PALE_, top="spire", roof=ROOFS[4], sides=16)
    for y, half in zip((-84, 0, 88), CANAL_HALVES[:3]):
        # A lower fortified water gate leaves the open navigation channel clear.
        for side in (-1, 1):
            c.tower(-170 * S, y * S + side * (half + 11), -9, 7.4, 32 if y else 37, PALE_, sides=16, windows=3)


def lord(c):
    x, y = 112 * S, 0
    z = c.at(x, y)
    white, roof = (0.70, 0.68, 0.61), (0.13, 0.19, 0.22)
    c.lathe(x, y, [(42, z - 6), (41, z + 3), (0, z + 3)], PALE_, ASHLAR, 8, flat=True)
    z += 3
    c.house(x, y, 0.06, 56, 19, z, 14, 9, roof, white, ASHLAR, storeys=2, hip=0.7, chimney=0, sunk=0.5)
    c.house(x, y, 0.06 + math.pi / 2, 46, 16, z, 12.5, 8, roof, white, ASHLAR, storeys=2, hip=0.7, chimney=0, sunk=0.5)
    c.tower(x, y, z, 7, 46, white, top="dome", roof=(0.55, 0.44, 0.18), sides=20, windows=3)
    c.stairs(x - 48, y, 0, 12, c.at(x - 50, y), z, 9, PALE_, 10)
    for k in range(6):
        c.tree(*polar(34, k * TAU / 6 + 0.5, x, y), 3.2, z=z, color=(0.07, 0.11, 0.04), detail=1)


def lighthouse(c):
    """A beacon on an islet in the round inner harbour."""
    x, y = POOL
    white = (0.70, 0.68, 0.61)
    c.lathe(x, y, [(13, -9), (12, 5), (11, 5.6), (0, 5.6)], PALE_, ASHLAR, 20)
    c.lathe(x, y, [(6.6, 5), (5.6, 12), (4.6, 44), (6.4, 47), (6.4, 48.4), (0, 48.4)], white, ASHLAR, 16)
    c.arcade([polar(4.2, a, x, y) for a in np.linspace(0, TAU, 9)], 48.4, 3, 5, 0.32, white)
    c.blob(x, y, 51, 1.7, (0.75, 0.32, 0.07), GLOW, 1.3, 0.2, 4, 8, base=-1)
    c.dome(x, y, 53.8, 5, (0.55, 0.44, 0.18), METAL, 0.8, 16)
    for level in (16, 26, 36):
        for a in np.arange(4) * math.pi / 2 + 0.4:
            c.window(*polar(5.5 - 0.03 * (level - 12), a, x, y), level, a, 1.1, 2.8)


def arsenal(c):
    """Long ship-sheds between the docks, open to the water at both ends."""
    for y in (-44, 42):
        for k in range(4):
            x = (-136 + 26 * k) * S
            c.house(x, y * S, math.pi / 2, 46, 22, c.at(x, y * S), 9, 8, (0.22, 0.16, 0.10), (0.56, 0.52, 0.44), ASHLAR, windows=False, door=False, chimney=0, sunk=2)
            for side in (-1, 1):
                c.window(x, y * S + side * 23, c.at(x, y * S), side * math.pi / 2, 9, 8.6, color=(0.03, 0.025, 0.02), frame=0.7, out=0.15)


def outer_port(c):
    """Open river quays outside the main defensive ring, not a second sea basin."""
    for index, (x, y, length) in enumerate(OUTER_QUAYS):
        deck = OUTER_DECK
        # Low masonry quay and a timber finger landing: connected to dry shore.
        c.box(x - 5, y, math.pi / 2, length, 35, -10, deck, PALE_, ASHLAR)
        c.box(x + 19, y, math.pi / 2, length - 16, 17, -3, deck + 0.3, PALE_, PAVING)
        for gy in np.linspace(y - length * 0.46, y + length * 0.46, 8):
            c.lathe(x - 25, gy, [(0.42, 0), (0.42, deck + 1.2)], OAK, TIMBER, 7)
        for gy in (y - length * 0.29, y + length * 0.23):
            c.box(x - 37, gy, 0, 30, 6, deck - 0.45, deck, (0.25, 0.17, 0.095), TIMBER)
            for xx in (x - 50, x - 39, x - 29):
                for side in (-1, 1):
                    c.lathe(xx, gy + side * 2.6, [(0.30, -7), (0.30, deck + 0.8)], OAK, TIMBER, 6)
            c.stairs(x - 64, gy, 0, 4.2, 0.8, deck, 12, PALE_, 9)
        # Connected warehouses beyond the bank, with broad handling yards.
        for gy in (y - length * 0.31, y + length * 0.26):
            dx = x + 50
            if inside(dx, gy, RING):
                continue
            c.house(dx, gy, math.pi / 2, 29, 13, c.at(dx, gy), 6, 5.0, ROOFS[index], PALE_, ASHLAR, windows=False, chimney=0)
        access = dense(np.array([(x + 23, y), (x + 43, y), (x + 85, y + 9)]), 2.0)
        grade = mesh_height(c, access[:,0], access[:,1]) + .36
        blend = smooth(x+26,x+55,access[:,0])
        c.road(access, 7.5, (.43,.39,.29), z=(deck+.3)*(1-blend)+grade*blend)
        # A dressed-stone landward ramp supports the raised deck; it is not
        # a road flying above the natural bank.
        for u,v in zip(access[:14],access[1:15]):
            center=(u+v)/2
            h=deck+.3+(float(mesh_height(c,*v))+.36-deck-.3)*float(smooth(x+26,x+55,v[0]))
            c.box(*center,math.atan2(*(v-u)[::-1]),math.dist(u,v)+.02,7.5,min(float(mesh_height(c,*center))-.6,h-.4),h,PALE_,ASHLAR)


def mesh_height(c, x, y):
    """Sample the exact triangular mesh, rather than its analytic precursor."""
    xs, ys, z = c.bed
    x, y = np.broadcast_arrays(x, y)
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs)-2)
    j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys)-2)
    u = np.clip((x-xs[i])/(xs[i+1]-xs[i]), 0, 1)
    v = np.clip((y-ys[j])/(ys[j+1]-ys[j]), 0, 1)
    return np.where(u >= v,
        (1-u)*z[j,i]+(u-v)*z[j,i+1]+v*z[j+1,i+1],
        (1-v)*z[j,i]+u*z[j+1,i+1]+(v-u)*z[j+1,i])


def terrain_road(c, line, width, color):
    p = dense(line, 2.0)
    tangent = np.gradient(p, axis=0)
    tangent /= np.maximum(np.linalg.norm(tangent,axis=1,keepdims=True),1e-9)
    side = np.stack([-tangent[:,1],tangent[:,0]],1)
    rows = []
    for offset in (-width/2, 0, width/2):
        q = p + offset * side
        rows.append(np.column_stack([q,mesh_height(c,q[:,0],q[:,1])+.36]))
    g=np.stack(rows)
    c.surface(g,color,PAVING,uv=g[...,:2])


def north_crossing(c):
    # A crossing of the Sirith is geographically plausible; its stone fabric,
    # number of arches and the little settlement across the river are invented.
    a, b = BRIDGE_A, BRIDGE_B
    road_in = spline([(266, -16), (318, 80), (339, 200), a], 9)
    road_out = spline([b, (318, 540), (284, 610), (380, 800), (650, 1300)], 9)
    branch = spline([b, (255, 516), (150, 530), (52, 545), (-120, 500)], 9)
    for road in (road_in, road_out, branch):
        terrain_road(c, road, 6.8, (0.43, 0.39, 0.28))
    z0, z1 = mesh_height(c, *a), mesh_height(c, *b)
    c.bridge((*a, z0 + 0.36), (*b, z1 + 0.36), 8.0, 1.2, PALE_, arches=4, rise=4.2, foot=-6, pier=2.4)
    placed = []
    def clear(x, y, half):
        return 490 < y < 715 and -150 < x < 470 and c.at(x, y) > 5 and gap(x, y, SIRITH)[0] > 52 + half
    def make(x, y, angle, l, w):
        c.house(x, y, angle, l, w, c.at(x, y), c.rng.uniform(4.7, 7.4), w * 0.45, ROOFS[c.rng.integers(4)], PALE_, PLASTER, chimney=0.6)
    c.settle([branch, road_out], clear, make, size=(8, 14), aspect=(0.7, 0.85), skip=0.15, spacing=(2.5, 8), placed=placed)
    for x, y, _ in placed[::3]:
        xx, yy = x + 8, y + 9
        if clear(xx, yy, -3) and all(math.hypot(xx-u, yy-v) > r + 3 for u, v, r in placed):
            c.tree(xx, yy, 3.0, detail=1)


def crane(c, x, y, z, angle, reach=9):
    """A post crane with a stayed jib, hoist line and working cargo sling."""
    pole = (x, y, z + 8.3)
    tip = (*polar(reach, angle, x, y), z + 7.0)
    c.lathe(x, y, [(0.33, z), (0.38, z + 0.45), (0.25, z + 8.5)], OAK, TIMBER, 7)
    c.tube([pole, tip], 0.24, OAK, TIMBER, 5)
    c.tube([(x, y, z + 3.9), tuple((np.array(pole) + np.array(tip)) * 0.5)], 0.16, OAK, TIMBER, 5)
    c.tube([pole, (*tip[:2], tip[2] + 0.15), (*tip[:2], z + 1.4)], 0.045, (0.14, 0.11, 0.065), TIMBER, 4)
    c.box(*tip[:2], angle, 1.6, 1.2, z + 0.5, z + 1.4, (0.29, 0.18, 0.09), TIMBER)


def harbor_trade(c):
    """Cargo in dedicated working strips, away from the roads and ships."""
    rng = np.random.default_rng(557)
    areas = [(-181, -100, -90, -87), (-181, -100, -30, -27),
             (-181, -100, 28, 30), (-181, -100, 88, 94)]
    for x0, x1, y0, y1 in areas:
        for x in np.arange(x0, x1, 13.0):
            y = rng.uniform(y0, y1)
            if float(water(x, y)) < 4:
                continue
            z = max(c.at(x, y), QUAY - 0.25)
            angle = rng.uniform(-0.10, 0.10)
            with c.spare(rng.random() < 0.32):
                c.box(x, y, angle, 2.2, 1.9, z, z + 1.8, (0.29, 0.16, 0.07), TIMBER)
                if rng.random() < .35:
                    c.box(x + .18, y - .09, angle, 1.6, 1.4, z + 1.8, z + 3.1, (0.38, 0.24, 0.11), TIMBER)
                else:
                    for dy in (-1.8, 1.8):
                        c.lathe(x + 1.5, y + dy, [(0.37,z),(.53,z+.3),(.53,z+1.0),(.39,z+1.25),(0,z+1.25)], OAK, TIMBER, 8)
    for x, y, side in ((-175, -30, 1), (-100, -30, 1), (-161, 29, -1), (-95, 29, -1)):
        if float(water(x, y)) > 2:
            crane(c, x, y, max(c.at(x,y), QUAY), side*math.pi/2, 10)
    robes = ((.22,.24,.16),(.42,.30,.19),(.39,.13,.085),(.16,.24,.36))
    for x, y, length in OUTER_QUAYS:
        crane(c, x - 14, y + 10, OUTER_DECK, math.pi, 8.5)
        for gy in (y - 20, y - 15, y + 19):
            c.box(x+2, gy, math.pi/2, 3.2, 2.4, OUTER_DECK, OUTER_DECK+2, (0.28, .16, .08), TIMBER)
        # Several distinct handling areas instead of an empty platform.
        for gy in (y-30,y-25,y+24,y+29):
            c.box(x-4,gy,0,2.6,3.2,OUTER_DECK,OUTER_DECK+1.3,(.32,.23,.12),TIMBER)
            c.box(x-4.3,gy+.2,0,1.9,2.2,OUTER_DECK+1.3,OUTER_DECK+2.2,(.27,.16,.08),TIMBER)
        for gy in (y-8,y-4,y+1,y+5):
            for dx in (-3.6,-1.7,0.2):
                c.lathe(x+dx,gy,[(.37,OUTER_DECK),(.55,OUTER_DECK+.25),(.55,OUTER_DECK+1.0),(.38,OUTER_DECK+1.25),(0,OUTER_DECK+1.25)], OAK, TIMBER,8)
        # Sailors on the finger piers and people unloading cargo give a
        # consistent metre scale to the larger ships and warehouses.
        for k,(dx,dy) in enumerate(((-7,-32),(-6,-23),(-9,-19),(-8,-5),(6,-9),(7,-1),
                                    (7,7),(-11,8),(-9,12),(-7,22),(7,27),(7,31))):
            with c.spare(k%3==0):
                person(c,x+dx,y+dy,OUTER_DECK,rng.uniform(0,TAU),rng.uniform(1.60,1.85),robes[k%4],DARK)
        for gy in (y-length*.29,y+length*.23):
            for side in (-1,1):
                person(c,x-39+side*3,gy,OUTER_DECK,rng.uniform(0,TAU),1.72,robes[(side+1)//2],DARK)
    for x,y in ((-168,-24-2),(-155,-33),(-120,-34),(-111,-26),(-148,30),(-130,31),(-116,32)):
        if float(water(x,y))>2.5:
            person(c,x,y,max(c.at(x,y),QUAY-.1),rng.uniform(0,TAU),1.73,robes[0],DARK)


def sailing_ship(c, x, y, a, length, hull, cloth, furled=True, large=False):
    """Original deep-hulled merchantman, different in scale from river boats."""
    z = 0.30
    # The old generic ship's mast was as high as its entire hull was long.
    # Keep a narrower beam, lower rig, deck and raised sterncastle.
    l = length
    t = np.linspace(-1, 1, 13)
    beam = (.115 if large else .135) * l * np.sqrt(np.clip(1 - np.abs(t)**2.6, 0, 1)) + 0.015
    sheer = l * (.065 + .13*np.abs(t)**4)
    co, si = math.cos(a), math.sin(a)
    def put(u, v, h):
        return np.column_stack([x + u*co - v*si, y + u*si + v*co, np.broadcast_to(z+h, u.shape)])
    u = t*l/2
    keel = put(u*.95, 0*u, -.07*l+0*u)
    for side in (-1, 1):
        gunwale = put(u, side*beam, sheer)
        g = np.stack([keel, put(u*.98, side*beam*.83, .012*l+0*u), gunwale])
        c.surface(g if side<0 else g[:,::-1], hull, TIMBER)
        c.surface(np.stack([gunwale, put(u*.98, side*beam*.83, sheer-.012*l)]) if side<0 else np.stack([gunwale, put(u*.98, side*beam*.83, sheer-.012*l)])[:,::-1], np.array(hull)*1.4, TIMBER)
    deck = np.stack([put(u*.95, side*beam*.83, .061*l + 0*u) for side in (-1,1)])
    c.surface(deck, (.26,.18,.09), TIMBER)
    def point(u,v=0):
        return polar(v*l,a+math.pi/2,*polar(u*l,a,x,y))
    if large:
        c.box(*point(-.31), a, .23*l, .16*l, z+.06*l, z+.15*l, hull, TIMBER)
        for v in (-.075,.075):
            c.box(*point(-.31,v),a,.22*l,.015*l,z+.15*l,z+.18*l,np.array(hull)*1.35,TIMBER)
    for u_, h, w in ((-.09,.57,.235),(.24,.42,.17)) if large else ((0,.57,.25),):
        mx,my=point(u_)
        c.lathe(mx,my,[(.008*l,z+.05*l),(.004*l,z+h*l)], OAK, TIMBER, 6)
        c.box(mx,my,a+math.pi/2,w*2*l,.009*l,z+h*l-.7,z+h*l,OAK,TIMBER)
        if furled:
            c.box(mx,my,a+math.pi/2,w*1.9*l,.027*l,z+h*l-1.1,z+h*l-.32,cloth,PLASTER)
        else:
            v=np.linspace(-1,1,7)
            rows=[]
            for q in np.linspace(h*.44,h-.012,6):
                bulge=l*.085*(1-v*v*.55)*math.sin(math.pi*(q-h*.40)/(h*.65))
                wide=w*l*(1.06-(q-h*.44)*.9)
                rows.append(np.column_stack([mx+co*bulge-si*v*wide,my+si*bulge+co*v*wide,np.full(7,z+q*l)]))
            g=np.stack(rows)
            c.surface(g,cloth,PLASTER)
            c.surface(g[:,::-1]-np.array([co,si,0])*.014,cloth,PLASTER)
        # Shrouds stay tied to deck even on low detail; rolled canvas is not a flat square.
        for side in (-1,1):
            for offset in (-.10,.08):
                c.tube([(*point(u_+offset,side*.105),z+.075*l),(mx,my,z+h*l-.7)], .038 if l<36 else .055, (.12,.09,.055), TIMBER,3)
        c.tube([(*point(.45),z+.13*l),(mx,my,z+h*l-.2)], .043, (.12,.09,.055),TIMBER,3)

def fleet(c):
    brown, pale = (0.27, 0.17, 0.09), (0.60, 0.57, 0.49)
    white, blue = (0.72, 0.71, 0.66), (0.10, 0.16, 0.27)
    for x, y, a, size, sail in (
        (-206, -84, 0.05, 40, True), (-128, -79, 0.0, 36, False), (-72, -89, 3.14, 34, False), (-214, 2, 3.1, 46, True), (-122, 5, 0.0, 38, False), (-68, -5, 0.0, 34, False),
        (-206, 88, -0.05, 38, True), (-122, 93, 3.14, 36, False), (-70, 83, 0.0, 32, False), (-8, 14, 1.2, 28, False), (34, -14, 1.9, 28, False),
    ):
        sailing_ship(c, x * S, y * S, a, size, brown if sail and y else pale, white if y else blue, furled=not sail, large=size >= 38)
    for x, y, a, size in ((-430, -160, 1.2, 46), (-560, 120, 1.9, 46), (-400, 330, 1.4, 40)):
        sailing_ship(c, x, y, a, size, brown, white, furled=False, large=True)
    for x, y, _ in OUTER_QUAYS:
        sailing_ship(c, x - 72, y + 9, math.pi/2, 30, brown, white, furled=True)
        c.boat(x - 50, y - 29, 0.3, math.pi/2, 7.2, OAK)
    for _ in range(26):
        x, y = c.rng.uniform(-300, -20), c.rng.uniform(-150, 150)
        if float(water(x, y)) < -9 and math.hypot(x - POOL[0], y) > 18:
            c.boat(x, y, 0.3, c.rng.uniform(0, 3), c.rng.uniform(5, 9), np.asarray(OAK) * c.rng.uniform(1.4, 2.6), prow=0.12)


def townsfolk(c):
    """Sailors, porters and townspeople along the docks and in the streets."""
    rng = np.random.default_rng(421)
    robes = ((0.10, 0.16, 0.30), (0.60, 0.58, 0.52), (0.40, 0.12, 0.08), (0.30, 0.24, 0.14), (0.14, 0.22, 0.13), (0.42, 0.33, 0.17))
    spots = []
    for line in STREETS:
        spots += strewn(c, rng, dense(line, 5), 34, 2.6)
    for y in (-118, -50, 50, 122):
        spots += strewn(c, rng, np.array([(-160 * S, y * S), (-20 * S, y * S)]), 16, 2.2)
    for _ in range(900):
        x, y = rng.uniform(-172, 60) * S, rng.uniform(-150, 150) * S
        if 5.5 < float(water(x, y)) < 9 and len(spots) < 420:
            spots.append((x, y, rng.uniform(0, TAU), max(c.at(x, y), QUAY - 0.1)))
    for k, (x, y, a, z) in enumerate(spots):
        with c.spare(k % 3 > 0):
            person(c, x, y, z, a, rng.uniform(1.62, 1.88), c.tint(robes[int(rng.integers(6))], 0.15), DARK if rng.random() < 0.8 else FAIR)


def grey_company(c):
    """Aragorn with the Grey Company on the shore, and the Dead sweeping over the water to the black ships."""
    rng = np.random.default_rng(423)
    ghost = np.array((0.42, 0.50, 0.50))
    to = lambda p, q: math.atan2(q[1] - p[1], q[0] - p[0])
    start = np.array((-262.0, -470.0))
    a = to(start, CORSAIRS)
    spots = []
    for k in range(11):
        # They come like a grey tide, thickest in front.
        m = polar(rng.normal(0, 26), a + math.pi / 2, *(start + (np.array(CORSAIRS) - start) * (0.05 + 0.085 * k)))
        spots += ranks(rng, *m, a, 13, 7, 2.6, 0.75, 0.9)
    def dead(k, x, y, b):
        h = rng.uniform(1.8, 2.1)
        tone = ghost * rng.uniform(0.75, 1.2)
        c.lathe(x, y, [(0.10, 0.5), (0.22, 1.0), (0.24, 0.5 + 0.74 * h), (0.07, 0.5 + 0.86 * h)], tone, PLASTER, 6)
        c.lathe(x, y, [(0.13, 0.5 + 0.84 * h), (0.14, 0.5 + 0.95 * h), (0, 0.5 + 1.08 * h)], tone, PLASTER, 6)
        q = polar(0.34, b - 0.9, x, y)
        c.tube([(*q, 0.6), (*polar(0.9, b, *q), 3.4)], 0.03, tone, PLASTER, 3, 0.012)
        if k % 23 == 0:
            c.banner(x, y, 0.5, 5.5, tone * 0.8, b + 2.6, 2.8)
    host_of(c, [p for p in spots if c.at(*p[:2]) < 0], dead)
    line = np.array([(x, -470.0) for x in np.arange(-330, -100, 2.0)])
    shore = next((p for p in line if c.at(*p) > 1.2), line[-1])
    for k in range(31):
        q = shore + (5 + 3.4 * (k // 6) + rng.normal(0, 0.4), 3.2 * (k % 6 - 2.5) + rng.normal(0, 0.5))
        lead = k == 2
        rider(c, *q, c.at(*q) + 0.05, a + rng.normal(0, 0.12), 1.62, rng, ((0.20, 0.12, 0.07), (0.09, 0.06, 0.045), (0.28, 0.27, 0.25))[k % 3], (0.12, 0.15, 0.10) if lead else (0.17, 0.18, 0.17), DARK)
    q = shore + (6, -5)
    c.banner(*q, c.at(*q), 7.5, (0.03, 0.032, 0.045), a + 2.6, 4.2)


def corsairs(c):
    """The black fleet at anchor off the shore, dromunds and lesser ships."""
    rng = c.rng
    ox, oy = CORSAIRS
    hull, sail = (0.065, 0.05, 0.045), (0.030, 0.028, 0.030)
    placed = []
    for k in range(400):
        x, y = ox + rng.uniform(-230, 190), oy + rng.uniform(-330, 330)
        size = 58 if len(placed) < 9 else 36
        if len(placed) >= 24:
            break
        if any(math.hypot(x - u, (y - v) * 0.8) < size * 1.15 for u, v in placed):
            continue
        placed.append((x, y))
        a = math.pi / 2 + rng.normal(0, 0.16)
        sailing_ship(c, x, y, a, size, hull, sail, furled=rng.random() < 0.55, large=size > 50)
        if size > 50:
            # Many oars, that slaves pulled until that day.
            for side in (-1, 1):
                for u in np.linspace(-size * 0.27, size * 0.27, 13):
                    p, q = (polar(side * d, a + math.pi / 2, *polar(u, a, x, y)) for d in (size * 0.10, size * 0.24))
                    c.tube([(*p, 2.8), (*q, 0.2)], 0.16, np.asarray(OAK) * 1.3, TIMBER, 4)
        if len(placed) in (3, 8, 15, 21):
            for _ in range(16):
                u, v = polar(rng.uniform(-size * 0.3, size * 0.3), a, x, y)
                c.blob(u + rng.normal(0, 1.2), v + rng.normal(0, 1.2), rng.uniform(2.5, 6), rng.uniform(0.8, 2.4), (0.85, 0.24, 0.03), GLOW, 1.7, 0.4, 3, 6)
