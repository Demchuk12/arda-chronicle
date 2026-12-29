"""Edoras: the hill of the Rohirrim, its dike, palisade and golden hall.

The Two Towers, book III, chapter 6. A green hill with a dike, a wall and a thorny fence,
a paved way with a stream in a stone channel, a high platform on a green terrace, and
Meduseld thatched with gold. Sixteen mounds with white flowers stand before the gates. Within, the hall
is long and wide: mighty pillars, louvers under the roof, a floor of many-hued stones with branching runes,
carved pillars gleaming with gold, woven cloths with the picture of Eorl on his horse, a long hearth and
the gilded chair on a dais of three steps. The winding track outside the gate is rutted,
and the spring below the hall feeds the stone channel along the paved town road.

The shapes of foothills, precise slopes and footprints, farms, house styles and
small courtyards here are artistic reconstruction rather than surveyed plans.
"""

import math

import numpy as np

from folk import FAIR, fellowship, strewn, thinned, wizard
from kit import *
from lamps import beast, person
from lamps import rider as horseman

GATE = -1.26
WALL = [(-0.3, 214), (0.35, 205), (0.95, 212), (1.6, 202), (2.2, 215), (2.85, 206), (3.45, 214), (4.1, 204), (4.6, 212), (5.05, 211), (5.6, 205)]
WAY = [(900, -0.35), (600, -0.62), (400, -0.92), (300, -1.05), (246, -1.2), (216, GATE), (186, -1.34), (160, -1.0), (140, -0.45), (120, 0.0), (100, -0.35), (88, -0.9), (76, -1.35), (62, -1.32)]
FRONT = -1.30

# Open agricultural strips outside the sacred Barrowfield. Coordinates and
# husbandry arrangements are original interpretation, not named farms.
FIELDS = [
    (-245, -205, 0.20, 104, 46),
    (-310, -116, 0.54, 92, 42),
    (278, -348, -0.36, 84, 43),
    (-278, -38, 0.37, 64, 32),
]


def stretch(x, y):
    """The town runs down a long spur towards the gate; behind the hall the hill breaks off."""
    u, v = x * math.cos(GATE) + y * math.sin(GATE), -x * math.sin(GATE) + y * math.cos(GATE)
    u, v = u * (1.52 if u > 0 else 0.74), v * 0.84
    return u * math.cos(GATE) - v * math.sin(GATE), u * math.sin(GATE) + v * math.cos(GATE)


def spread(x, y):
    """The distance from the hall as it was before `stretch`."""
    u, v = x * math.cos(GATE) + y * math.sin(GATE), -x * math.sin(GATE) + y * math.cos(GATE)
    return np.hypot(u / np.where(u > 0, 1.52, 0.74), v / 0.84)


def place(r, a):
    return stretch(*polar(r, a))


def normals_to(path):
    tangent = np.gradient(path, axis=0)
    return np.stack([-tangent[:, 1], tangent[:, 0]], 1) / np.maximum(np.linalg.norm(tangent, axis=1, keepdims=True), 1e-9)


def mesh_height(c, x, y):
    """Height on the triangles of the mesh, not a bilinear approximation."""
    xs, ys, z = c.bed
    x, y = np.broadcast_arrays(np.clip(x, xs[0], xs[-1]), np.clip(y, ys[0], ys[-1]))
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2)
    u, v = (x - xs[i]) / (xs[i + 1] - xs[i]), (y - ys[j]) / (ys[j + 1] - ys[j])
    a, b, d, e = z[j, i], z[j, i + 1], z[j + 1, i], z[j + 1, i + 1]
    return np.where(v <= u, a + u * (b - a) + v * (e - b), a + v * (d - a) + u * (e - d))


def contact_triangles(c, path, width, lift):
    """Split only those ribbon faces which cross higher terrain folds.

    Ground vertices are sampled on City's actual p0–p2 triangulation.
    A coarse ribbon can still cut the ground between its corners; probe
    midpoint and interior heights, and locally subdivide before packing.
    """
    side = normals_to(path)
    g = np.stack([path + off * side for off in np.linspace(-width / 2, width / 2, 3)])
    cells = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], 2).reshape(-1, 4, 2)
    triangles = cells[:, [0, 1, 2, 0, 2, 3]].reshape(-1, 3, 2)
    weights = np.array([[0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5],
                        [1/3, 1/3, 1/3], [0.25, 0.25, 0.5], [0.5, 0.25, 0.25], [0.25, 0.5, 0.25]])
    kept = []
    for depth in range(5):
        if not len(triangles):
            break
        heights = mesh_height(c, triangles[..., 0], triangles[..., 1])
        probes = np.einsum('nvd,sv->nsd', triangles, weights)
        terrain = mesh_height(c, probes[..., 0], probes[..., 1])
        plane = heights @ weights.T
        divide = (terrain - plane).max(1) > max(0.032, lift * 0.45)
        if depth == 4:
            divide[:] = False
        kept.append(triangles[~divide])
        a, b, d = np.moveaxis(triangles[divide], 1, 0)
        ab, bd, da = (a + b) / 2, (b + d) / 2, (d + a) / 2
        triangles = np.concatenate([np.stack(q, 1) for q in (
            (a, ab, da), (ab, b, bd), (da, bd, d), (ab, bd, da))], 0)
    vertices = np.concatenate(kept, axis=0)
    z = mesh_height(c, vertices[..., 0], vertices[..., 1]) + lift
    return np.concatenate([vertices, z[..., None]], 2)


def drape(c, path, width, color, kind=PAVING, lift=0.12, adaptive=False):
    """Terrain contact remains visible on steep and coarsely meshed slopes."""
    if len(path) < 2:
        return
    if adaptive:
        triangles = contact_triangles(c, np.asarray(path, float), width, lift)
        quad = triangles[:, [0, 1, 2, 2]]
        x, y = quad[..., 0], quad[..., 1]
        # A normal sampled from the same terrain at each vertex allows
        # neighbouring adaptive faces to share their packed corners.
        dx = mesh_height(c, x + 0.55, y) - mesh_height(c, x - 0.55, y)
        dy = mesh_height(c, x, y + 0.55) - mesh_height(c, x, y - 0.55)
        normals = np.stack([-dx / 1.1, -dy / 1.1, np.ones_like(x)], -1)
        normals /= np.linalg.norm(normals, axis=-1, keepdims=True)
        c.quads(quad, color, kind, normals=normals, uv=quad[..., :2])
    else:
        h = c.height
        try:
            c.height = lambda x, y: mesh_height(c, x, y)
            c.road(path, width, color, kind, lift=lift)
        finally:
            c.height = h


def barrows(outerway):
    # Arc metres measured from the gate, the visitor's left and right on
    # approaching it. Nine kings in one line, seven in the other in III.6.
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(outerway, axis=0), axis=1))]
    normal = normals_to(outerway)
    mounds = []
    for sign, number in ((1, 7), (-1, 9)):
        for k in range(number):
            s = length[-1] - (54 + 19.5 * k + 2.5 * (k % 2))
            xy = np.array([np.interp(s, length, outerway[:, i]) for i in (0, 1)])
            side = np.array([np.interp(s, length, normal[:, i]) for i in (0, 1)])
            mounds.append(tuple(xy + sign * (15.5 + 1.9 * (k % 3)) * side))
    return mounds


def overlap(a, b):
    """Separating-axis test for the actual rotated, eave-expanded rectangles."""
    for polygon in (a, b):
        for edge in (polygon[1] - polygon[0], polygon[2] - polygon[1]):
            axis = np.array([-edge[1], edge[0]])
            aa, bb = a @ axis, b @ axis
            if aa.max() <= bb.min() or bb.max() <= aa.min():
                return False
    return True


def bridge(c, point, stream, width):
    index = int(np.argmin(np.linalg.norm(stream - point, axis=1)))
    p = stream[index]
    normal = normals_to(stream)[index]
    turn = math.atan2(normal[1], normal[0])
    sides = [p + sign * normal * 1.48 for sign in (-1, 1)]
    high = max(c.at(*q) for q in sides) + 0.72
    c.box(*p, turn, 3.2, width, high - 0.23, high, (0.46, 0.40, 0.32), PAVING)
    for q in sides:
        c.box(*q, turn, 0.42, width, c.at(*q) - 0.25, high - 0.23, (0.35, 0.31, 0.25), ASHLAR)


def in_field(x, y, margin=0):
    return any(abs((x - px) * math.cos(a) + (y - py) * math.sin(a)) < l / 2 + margin
               and abs(-(x - px) * math.sin(a) + (y - py) * math.cos(a)) < w / 2 + margin
               for px, py, a, l, w in FIELDS)


def cultivated_lands(c):
    """Low field beds following the meshed terrain, interrupted by grass baulks."""
    for k, (x, y, a, l, w) in enumerate(FIELDS):
        ca, sa = math.cos(a), math.sin(a)
        rng = own_numbers(x, y)
        # Each family's plot has separate narrow crops/fallow bands.
        for j, v in enumerate(np.arange(-w / 2 + 1.5, w / 2 - 1.3, 2.6)):
            u = np.linspace(-l / 2 + rng.uniform(0.5, 4.0), l / 2 - rng.uniform(0.5, 4.0), max(8, round(l / 5)))
            across = np.array([-1.0, 0.0, 1.0])
            uu, vv = np.meshgrid(u, v + across)
            vv += 0.8 * np.sin(uu / 18 + k + j * 0.04)
            X, Y = x + uu * ca - vv * sa, y + uu * sa + vv * ca
            h = mesh_height(c, X, Y) + np.array([[0.14], [0.26], [0.14]])
            tone = np.asarray(((0.31, 0.22, 0.12), (0.27, 0.29, 0.085), (0.25, 0.19, 0.10))[(j // 5 + k) % 3]) * rng.uniform(0.87, 1.08)
            with c.spare(j % 5 == 3):
                c.surface(np.stack([X, Y, h], 2), tone, GRASS)
        # The modest grassy headlands stay outside these strips.
        for side in (-1, 1):
            end = np.array([polar(side * (l / 2 + 3), a, x, y)])
            end = np.array([polar(v, a + math.pi / 2, *end[0]) for v in np.linspace(-w / 2, w / 2, 9)])
            drape(c, end, 1.8, (0.22, 0.18, 0.10), GRASS, lift=0.13)


def market_spaces(c, placed, free, stream):
    """Small shared working spaces deliberately kept between households."""
    water = nearest([stream])
    for r, a in [(108, 2.15), (161, 0.9), (145, -2.3), (178, -0.4), (125, 1.45), (162, -0.15)]:
        x, y = place(r, a)
        if free(x, y) < 4.0 or water(x, y) < 5 or any(math.hypot(x-u, y-v) < l * 0.6 + 4 for u,v,l in placed):
            continue
        z = c.at(x, y)
        if any(abs(c.at(*polar(4, b, x, y)) - z) > 1.3 for b in (0, 1.57, 3.14, 4.71)):
            continue
        # A simple timber workbench, drying rack and chopped wood.
        turn = a + math.pi / 2
        wood = np.asarray(OAK) * 1.8
        c.box(x, y, turn, 4.8, 1.15, z + 0.85, z + 1.1, wood, TIMBER)
        for sign in (-1, 1):
            q = polar(sign * 1.9, turn, x, y)
            c.box(*q, turn, 0.22, 0.95, c.at(*q) - 0.3, z + 0.85, wood, TIMBER)
        for j in range(4):
            q = polar(2.2 + j * 0.52, turn + math.pi / 2, x, y)
            h = c.at(*q)
            c.box(*q, turn, 1.8, 0.42, h - 0.10, h + 0.35, (0.29, 0.18, 0.085), TIMBER)



def build():
    c = City(750)
    noise = c.noise
    # The horse-lords' hall is long, so the crown of the hill is an oval turned along it.
    f = (math.cos(FRONT), math.sin(FRONT))
    cross = (-f[1], f[0])
    # Add the final approach to the stair below Meduseld, rather than
    # abandoning the road on the slope. The side channel joins its spring.
    approach = np.array([place(r, a) for r, a in WAY] + [polar(79, FRONT), polar(65, FRONT)])
    way = spline(approach, 3.3)
    entrance = int(np.argmin(np.linalg.norm(way - place(213, GATE), axis=1)))
    outerway, innerway = way[:entrance + 1], way[entrance:]
    # The paved road is flanked by a household watercourse within the gate.
    side = normals_to(innerway)
    along = innerway - side * 4.8
    spring = np.asarray(polar(60, FRONT)) + 10 * np.asarray(cross)
    spring_inlet = spring + 2.9 * np.asarray(f)
    samples = list(along[::2])
    if np.linalg.norm(samples[-1] - along[-1]) > 0.1:
        samples.append(along[-1])
    stream = spline([*samples, spring_inlet], 2.8)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r = spread(x, y)
        u, v = x * f[0] + y * f[1], -x * f[1] + y * f[0]
        crown = np.hypot(np.maximum(np.abs(u + 9) - 16, 0), v)
        warp = r + 12 * noise(x, y, 95) + 4 * noise(x, y, 32)
        back = smooth(20, -40, x * math.cos(GATE) + y * math.sin(GATE))
        hill = 48 * (smooth(230, 49, warp) ** 1.04 * (1 - back) + smooth(211, 92, warp) * back)
        road_d, _ = gap(x, y, way)
        crags = (6 - 2 * back) * smooth(0.5, 0.83, noise.broken(x, y, 52, 3)) * smooth(53, 96, r) * smooth(212, 156, r) * smooth(8, 29, road_d)
        # Two broad, irregular shoulder benches carry neighbourhoods, with
        # the crown and stair preserved. The hill foot remains distinct.
        shoulder = 2.8 * np.exp(-((r - 146 + 9 * noise(x, y, 53)) / 19) ** 2) * smooth(12, 26, road_d)
        shoulder += 1.9 * np.exp(-((r - 190 + 5 * noise(x, y, 35)) / 13) ** 2) * smooth(8, 23, road_d)
        # A wider green terrace, rather than a steep artificial pedestal.
        terrace = 9.5 * smooth(56, 33, crown + 2.0 * noise(x, y, 19))
        gate_gap = smooth(9, 17, np.abs(-x * math.sin(GATE) + y * math.cos(GATE)) + 60 * (x * f[0] + y * f[1] < 0))
        ditch = (-6.5 * np.exp(-((r - 233) / 9) ** 2) + 1.8 * np.exp(-((r - 250) / 10) ** 2)) * gate_gap
        river, _ = gap(x, y, SNOWBOURN)

        # Broad tributary shoulders link the Vale to the White Mountains.
        # The irregular toe, several widening ridges, and steep upper
        # escarpments give separate mountain masses rather than one wall.
        inward = -(x * 0.85 + y * 0.53)
        lateral = -x * 0.53 + y * 0.85
        front = 385 + 54 * noise(x, y, 240) + 37 * np.sin(lateral / 105)
        far = np.maximum(0, inward - front)
        toes = np.maximum(0, inward - front + 116)
        ribs = 0.44 + 0.56 * np.cos(lateral / 81 + 1.1 * noise(x, y, 220) + far / 340) ** 2
        shoulders = 96 * smooth(0, 300, toes) * np.exp(-((far - 215) / 258) ** 2) * (0.55 + 0.45 * ribs)
        distant = 60 * smooth(165, 700, far)
        peaks = 0.0
        # Linked peaks stand in the distance above lower, rounder shoulders.
        # Scale is illustrative: the viewer is not a survey of Starkhorn.
        for across, depth, high, across_width, depth_width in (
            (-685, 690, 315, 255, 310),
            (-310, 585, 354, 225, 245),
            (90, 680, 410, 205, 285),
            (465, 590, 320, 195, 250),
            (830, 705, 352, 265, 300),
        ):
            side = (lateral - across - 0.22 * (far - depth)) / across_width
            forward = (far - depth) / depth_width
            peaks = np.maximum(peaks, high * np.exp(-0.5 * (side**2 + forward**2)) * smooth(75, 315, far))
        peaks *= 0.77 + 0.32 * noise.broken(x, y, 130, 4)
        mountains = shoulders + distant + peaks
        # A broad alluvial floor at the Snowbourn, narrower farther in
        # the mountains. No sheer vertical incision from a flat ribbon.
        valley = smooth(25, 145, river)
        mountains *= valley
        plain = 2.5 * noise.soft(x, y, 170) + 0.9 * noise(x, y, 44)
        hill = hill + crags + terrace + shoulder
        # A green ramp carries the stair of Meduseld.
        ramp = smooth(17, 9, np.abs(v)) * smooth(74, 66, u) * smooth(28, 36, u)
        hill = hill + ramp * np.maximum(0, np.interp(u, [42, 65], [57.0, 46.5]) - hill)
        return carve(plain * smooth(180, 300, r) + hill + ditch + mountains, river, -4.0, 11, 16)

    # The sixteen mounds stand in two lines beside the winding route.
    mounds = barrows(outerway)

    def extra(x, y, z, slope):
        r = spread(x, y)
        d, _ = gap(x, y, way)
        yard = smooth(9, 4, d) * 0.7 * smooth(220, 205, r)
        worn = 0.40 * smooth(0.1, 0.6, noise(x, y, 22)) * smooth(212, 190, r) * smooth(70, 80, r)
        river, _ = gap(x, y, SNOWBOURN)
        meadow = smooth(47, 15, river) * smooth(0.55, 0.1, slope)
        patch = smooth(-0.35, 0.36, noise(x, y, 54) + 0.4 * noise(x, y, 15))
        yield (0.42 * patch) * smooth(0.65, 0.2, slope), (0.20, 0.25, 0.087), GRASS
        yield worn, (0.20, 0.16, 0.094), GRASS
        yield yard, (0.25, 0.20, 0.12), GRASS
        yield meadow * 0.48, (0.12, 0.19, 0.062), GRASS
        yield smooth(17, 11, river), (0.29, 0.25, 0.20), GRASS

    # Finer at the town and neighbouring shoulders, coarser at distance.
    near = np.concatenate([np.arange(-1250, -510, 39), np.arange(-510, -302, 17), np.arange(-302, 302, 6.5), np.arange(302, 520, 17), np.arange(520, 1100, 39)])
    c.ground(near, near, height, c.land((0.16, 0.205, 0.069), cliff=(0.26, 0.25, 0.22), snow=285, steep=(0.58, 1.0), extra=extra),
             loose=lambda x, y: (spread(x, y) > 515) & (gap(x, y, SNOWBOURN)[0] > 55) & (gap(x, y, way)[0] > 55))
    c.at = lambda x, y: float(mesh_height(c, x, y))
    c.river(SNOWBOURN_CURVE, 17, -2.2)

    # Beyond the gate a grey-brown earthen track and two worn ruts; the
    # cobbled way inside, its narrow channel and coping stones are distinct.
    # The shared SOIL kind paints large rectangular fields and hedgerows;
    # use earthy GRASS tint for the explicit rutted track (no invented
    # hedge texture marching across its wheel ruts).
    drape(c, outerway, 6.6, (0.26, 0.183, 0.103), GRASS, lift=0.22, adaptive=True)
    outer_side = normals_to(outerway)
    for sign in (-1, 1):
        drape(c, outerway + sign * outer_side * 1.45, 0.72, (0.16, 0.112, 0.060), GRASS, lift=0.30, adaptive=True)
    drape(c, innerway, 6.3, (0.30, 0.27, 0.22), PAVING, lift=0.30)
    drape(c, stream, 2.30, (0.27, 0.26, 0.23), ASHLAR, lift=0.35)
    drape(c, stream, 1.28, (0.048, 0.088, 0.072), WATER, lift=0.40)
    banks = normals_to(stream)
    for sign in (-1, 1):
        drape(c, stream + sign * banks * 0.92, 0.36, (0.38, 0.35, 0.29), ASHLAR, lift=0.59)

    stockade(c)
    lanes = [spline([place(r, a) for r, a in lane], 5) for lane in (
        [(186, -1.34), (183, -1.9), (178, -2.6), (184, 2.9), (180, 2.2), (176, 1.4), (182, 0.7), (172, 0.1), (160, -1.0)],
        [(140, -0.45), (143, 0.3), (136, 1.1), (142, 1.9), (138, 2.7), (140, -2.8), (132, -2.1), (126, -1.5), (88, -0.9)],
        [(100, -0.35), (98, 0.6), (104, 1.5), (98, 2.4), (102, -2.9), (96, -2.1), (76, -1.35)],
        [(190, -1.28), (189, -0.8), (186, -0.3), (182, 0.1)], [(166, -1.1), (164, -0.6), (150, -0.3)],
        [(142, 1.9), (182, 1.75)], [(98, 2.4), (138, 2.55)], [(132, -2.1), (180, -2.3)], [(98, 0.6), (140, 0.75)],
    )]
    for k, lane in enumerate(lanes):
        drape(c, lane, 3.3 if k < 3 else 2.3, (0.235, 0.175, 0.10), GRASS, lift=0.20, adaptive=k < 3)
    streets = [way, *lanes]
    free = nearest(streets)
    water_near = nearest([stream])
    # Bridge the stream at real road intersections, not a decorative
    # stream cutting across every side street.
    bridges = []
    for lane in lanes:
        for p in lane:
            if water_near(*p) < 1.3 and all(math.dist(p, q) > 5 for q in bridges):
                bridge(c, p, stream, 2.5)
                bridges.append(p)

    placed = []
    footprints = []
    for lane, small in [(lane, small) for small in (False, True) for lane in streets]:
        for k in range(1, len(lane) - 1):
            d = lane[k + 1] - lane[k - 1]
            a = math.atan2(d[1], d[0])
            for sign in (-1, 1):
                l = c.rng.uniform(6.8, 11.4) if small else c.rng.uniform(9.8, 19.0)
                w = l * c.rng.uniform(0.43, 0.66)
                off = w / 2 + 3.8 + c.rng.uniform(1, 12 if small else 5.5) + 3.8 * (lane is streets[0])
                x, y = lane[k][0] - sign * off * math.sin(a), lane[k][1] + sign * off * math.cos(a)
                r = float(spread(x, y))
                if math.hypot(x, y) < 57 or not 62 < r < 197 or free(x, y) < w / 2 + 2.2 or water_near(x, y) < w / 2 + 1.8:
                    continue
                # Between longer farmhouse rows occasional short cottages
                # or larger working yards leave gaps. Use actual expanded
                # footprints to keep eaves and reinforcing posts apart.
                if any(math.hypot(x - u, y - v) < (l + m) * 0.46 + 0.7 for u, v, m in placed) or c.rng.random() < 0.10:
                    continue
                angle = a + own_numbers(x, y).uniform(-0.20, 0.20)
                footprint = np.asarray(c.corners(x, y, angle, l + 1.45, w + 1.45))
                if any(overlap(footprint, q) for q in footprints):
                    continue
                ends = [c.at(*p) for p in footprint]
                if max(ends) - min(ends) > 5.6:
                    continue
                if min(free(*p) for p in footprint) < 1.45 or min(water_near(*p) for p in footprint) < 1.40:
                    continue
                placed.append((x, y, l))
                footprints.append(footprint)
                yard = sign if min(free(*polar(sign * (w / 2 + 4), a + math.pi / 2, *polar(u, a, x, y))) for u in (-l / 2, 0, l / 4)) > 3.5 else 0
                homestead(c, x, y, angle, l, w, yard, -sign, lane[k], stream, water_near, bridges)
    for k in range(90):
        x, y = place(c.rng.uniform(75, 190), c.rng.uniform(0, TAU))
        if free(x, y) > 5 and all(math.hypot(x - u, y - v) > m * 0.75 for u, v, m in placed):
            c.tree(x, y, c.rng.uniform(2.4, 4.4), color=((0.085, 0.13, 0.035), (0.12, 0.15, 0.045))[k % 2], detail=1)
            placed.append((x, y, 6))

    # Simbelmyne whitens the mounds of the kings.
    for k, (x, y) in enumerate(mounds):
        z = c.at(x, y)
        c.lathe(x, y, [(7.6, z - 0.6), (6.9, z + 1.2), (5.2, z + 2.9), (2.7, z + 4.0), (0, z + 4.4)], (0.17, 0.21, 0.07), GRASS, 18)
        for _ in range(53):
            q, a = 6.9 * math.sqrt(c.rng.random()), c.rng.uniform(0, TAU)
            if math.cos(a - math.pi) < -0.35:
                continue
            u, v = polar(q, a, x, y)
            h = z + np.interp(q, [0, 2.7, 5.2, 6.9, 7.6], [4.4, 4.0, 2.9, 1.2, -0.6])
            with c.spare(_ % 3 == 0):
                c.blob(u, v, h - 0.04, c.rng.uniform(0.18, 0.29), (0.80, 0.82, 0.76), LEAVES, 0.5, rings=2, sides=5, base=0)

    # The long grass of Rohan stands high beside the road.
    clear = lambda x, y: (gap(x, y, way)[0] > 9) & (spread(x, y) > 222)
    for (x, y), reach, count in ((place(330, -1.12), 95, 4700), (place(262, -1.1), 80, 2600), (place(420, -1.16), 90, 2700)):
        c.sward(x, y, reach, count, clear, (0.35, 0.85), (0.17, 0.19, 0.06))

    meduseld(c)
    golden_hall(c)
    audience(c)
    people(c, way, lanes)
    paddocks(c, way, mounds)
    cultivated_lands(c)
    market_spaces(c, placed, free, stream)
    # Herds graze on the plain, and willows stand along the Snowbourn.
    for _ in range(150):
        x, y = c.rng.uniform(-420, 520), c.rng.uniform(-620, 420)
        r = math.hypot(x, y)
        d = float(gap(x, y, SNOWBOURN)[0])
        if float(spread(x, y)) < 262 or min(math.hypot(x - u, y - v) for u, v in mounds) < 14 or free(x, y) < 12 or c.at(x, y) > 30 or in_field(x, y, margin=6):
            continue
        if 14 < d < 34:
            c.tree(x, y, c.rng.uniform(3, 5), color=(0.10, 0.14, 0.05), detail=1)
        elif d > 34 and c.rng.random() < 0.5:
            horse(c, x, y, c.rng.uniform(0, TAU))
    c.spread(420, (-900, 200, -900, 200), lambda x, y: math.hypot(x, y) > 330 and float(spread(x, y)) > 330 and 12 < c.at(x, y) < 210 and noise(x, y, 100) > -0.05, (3, 5.5), 0.85)
    c.reach = 16
    return c


SNOWBOURN = [(-1000, 420), (-640, 380), (-420, 330), (-250, 300), (-60, 318), (130, 296), (290, 210), (370, 60), (390, -120), (520, -300), (760, -420), (1100, -460)]
SNOWBOURN_CURVE = spline(SNOWBOURN, 14)
SNOWBOURN = SNOWBOURN_CURVE[::2]


# Height of the stone under the pales.
STONE_WALL = 4.6


def stockade(c):
    line = spline([place(r, a) for a, r in WALL], 4, closed=True)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    keep = lambda x, y: away(math.atan2(y, x), GATE) * math.hypot(x, y) > 9
    # A low wall of earth and stone carries split logs with sharpened tops.
    a = np.array([math.atan2(y, x) for x, y in line])
    order = np.argsort((a - GATE) % TAU)
    ring = np.array([p for p in line[order] if keep(*p)])
    z = mesh_height(c, ring[:, 0], ring[:, 1])
    c.wall(ring, z - 2.5, z + STONE_WALL, 5.6, (0.34, 0.31, 0.26), ASHLAR, batter=0.12, merlons=0)
    total = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))])
    for s in np.arange(0, total[-1], 0.92):
        x, y = np.interp(s, total, ring[:, 0]), np.interp(s, total, ring[:, 1])
        r = math.hypot(x, y)
        x, y = x * (1 + 2.0 / r), y * (1 + 2.0 / r)
        h = c.at(x, y) + STONE_WALL
        top = h + 3.4 + c.rng.uniform(-0.2, 0.25)
        c.lathe(x, y, [(0.42, h - 2), (0.40, top - 0.8), (0, top)], np.asarray(OAK) * c.rng.uniform(1.0, 1.7), TIMBER, 5)
    for s in np.arange(70, total[-1] - 60, 118):
        # Watch-platforms on stone feet stand along the wall.
        x, y = np.interp(s, total, ring[:, 0]), np.interp(s, total, ring[:, 1])
        q = polar(-3.6, math.atan2(y, x), x, y)
        turn, h = math.atan2(y, x), c.at(*q)
        c.box(*q, turn, 7, 7, h - 5, h + 7, (0.38, 0.35, 0.29), ASHLAR, taper=0.94)
        c.box(*q, turn, 6.4, 6.4, h + 7, h + 9.4, OAK, TIMBER)
        c.house(*q, turn, 7.6, 7.2, h + 9.4, 2.2, 4.2, STRAW, OAK, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0.2, gable=OAK)
        c.window(*polar(3.2, turn, *q), h + 9.3, turn, 3.0, 1.4, False, color=(0.02, 0.018, 0.015), frame=0.2)
    # Thorns grow thick on the outer lip of the dike.
    for i, s in enumerate(np.arange(0, total[-1], 3.7)):
        x, y = np.interp(s, total, ring[:, 0]), np.interp(s, total, ring[:, 1])
        a = math.atan2(y, x)
        if away(a, GATE) * math.hypot(x, y) < 24:
            continue
        for k in range(2 if i % 3 else 1):
            q = polar(math.hypot(x, y) * 1.02 + 24 + 3.2 * k + c.rng.uniform(-1.0, 1.0), a + c.rng.uniform(-0.006, 0.006))
            if min(gap(*q, SNOWBOURN)[0], 99) > 14:
                c.blob(*q, c.at(*q) + 0.48, c.rng.uniform(2.0, 3.0), c.tint((0.075, 0.095, 0.04), 0.25), LEAVES, 0.75, 0.35, 2, 6)
    # Gate towers of timber on stone feet, with a roofed walk over the doors.
    g = place(213, GATE)
    z = c.at(*g)
    t = GATE + math.pi / 2
    for side in (-1, 1):
        x, y = polar(side * 8, t, *g)
        c.box(x, y, GATE, 9, 7.6, z - 4, z + 8, (0.40, 0.37, 0.31), taper=0.93)
        c.box(x, y, GATE, 7, 6, z + 8, z + 13, OAK, TIMBER)
        c.house(x, y, GATE, 8.4, 7.4, z + 13, 0.8, 4.8, STRAW, OAK, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0.3, gable=OAK)
        c.window(*polar(3.5, GATE, x, y), z + 9.6, GATE, 1.0, 1.6, False)
    c.box(*g, GATE, 3.6, 12, z + 7, z + 9.6, OAK, TIMBER)
    c.house(*g, t, 13, 4.6, z + 9.6, 2.4, 2.6, STRAW, OAK, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0, gable=OAK)
    for side in (-1, 1):
        x, y = polar(side * 4.4, t, *polar(3.5, GATE, *g))
        c.box(x, y, GATE + side * 0.55, 4.4, 0.35, z - 0.5, z + 6.6, np.asarray(OAK) * 1.4, TIMBER)
        c.banner(*polar(side * 13, t, *polar(4, GATE, *g)), z, 13, (0.09, 0.22, 0.09), -0.5, 6)


def homestead(c, x, y, a, l, w, side, road_side, lane_point, stream, water_near, bridges):
    rng = own_numbers(x, y)
    corners = c.corners(x, y, a, l, w)
    low = min(c.at(*p) for p in corners)
    high = max(c.at(*p) for p in corners)
    # The foundation stays on the actual hill, and the door has steps
    # wherever the downhill approach would not meet the threshold.
    z = low * 0.45 + high * 0.55
    c.box(x, y, a, l + 0.42, w + 0.42, low - 0.92, z + 0.35, (0.32, 0.29, 0.24), ASHLAR)
    timber = np.asarray(OAK) * rng.uniform(1.15, 1.95)
    # Several vernacular roof and timber/plaster finishes, never an
    # exact repeat of the Golden Hall. Architecture inferred, not canon.
    style = int(rng.integers(0, 4))
    wall = (2.35, 2.72, 3.12, 3.46)[style] * rng.uniform(0.94, 1.06)
    rise = w * (0.49, 0.72, 0.59, 0.64)[style]
    roofs = ((0.27, 0.185, 0.085), (0.41, 0.30, 0.15), (0.23, 0.19, 0.115), (0.49, 0.36, 0.19))
    finish = (0.47, 0.40, 0.285) if style == 2 else timber
    hip = 0.24 if style == 0 and rng.random() < 0.48 else 0
    eaves = (0.51, 0.71, 0.63, 0.82)[style]
    c.house(x, y, a, l, w, z + 0.35, wall, rise, roofs[style], finish, PLASTER if style == 2 else TIMBER, THATCH,
            hip=hip, eaves=eaves, arched=False, storeys=1, chimney=0, sunk=0.40, gable=timber)
    top = z + 0.35 + wall + rise + 0.55
    # Visible wood uprights and diagonals on dressed wattle-and-daub walls.
    if style in (2, 3):
        for sign in (-1, 1):
            for u in (-l / 2 + 0.35, -l / 4, l / 4, l / 2 - 0.35):
                q = polar(sign * (w / 2 + 0.10), a + math.pi / 2, *polar(u, a, x, y))
                p0, p1 = polar(-0.10, a, *q), polar(0.10, a, *q)
                board = [(*p0, z + 0.32), (*p1, z + 0.32), (*p1, z + 0.36 + wall), (*p0, z + 0.36 + wall)]
                c.quads(board if sign < 0 else board[::-1], timber, TIMBER)
    # Gable carving and bound ridge vary with the style.
    if hip == 0:
        for end in (-1, 1):
            u, v = polar(end * (l / 2 + eaves * 0.72), a, x, y)
            for lean in (-1, 1):
                height = z + 0.35 + wall + rise + 0.23
                p, q = (np.array([*polar(lean * d, a + math.pi / 2, u, v), height + e]) for d, e in ((-0.69, -0.5), (0.63, 1.18)))
                axis = np.array([*polar(0.10, a), 0])
                board = [p - axis, p + axis, q + axis, q - axis]
                c.quads(board, timber, TIMBER)
                c.quads(board[::-1], timber, TIMBER)
    ridge_len = l / 2 + (eaves * 0.6 if not hip else -hip * w / 2)
    ridge = [(*polar(u, a, x, y), top) for u in (-ridge_len, ridge_len)]
    c.tube(ridge, 0.22 + 0.07 * (style % 2), np.asarray(roofs[style]) * 0.66, THATCH, 5)

    door = np.asarray(polar(road_side * (w / 2 + 0.40), a + math.pi / 2, x, y))
    target = np.asarray(lane_point)
    route = np.linspace(door, target, max(3, round(math.dist(door, target) / 1.5)))
    floor = c.at(*door)
    if z + 0.35 - floor > 0.38:
        turn = math.atan2(door[1] - target[1], door[0] - target[0])
        run = min(1.8, math.dist(door, target) * 0.35)
        base = door - np.array(polar(run, turn))
        # A short flight to the threshold of an elevated foundation.
        c.stairs(*base, turn, 1.42, c.at(*base), z + 0.35, run, (0.40, 0.36, 0.29))
        route = np.linspace(base, target, max(3, round(math.dist(base, target) / 1.5)))
    if math.dist(route[0], target) > 0.8:
        drape(c, route, 1.18, (0.25, 0.19, 0.11), GRASS, lift=0.18)
        for q in route:
            if water_near(*q) < 0.95 and all(math.dist(q, p) > 4 for p in bridges):
                bridge(c, q, stream, 1.28)
                bridges.append(q)

    # A fenced garden, small annexes or wood store give differing use to
    # otherwise similar plots. No extraneous monumental architecture.
    if side and rng.random() < 0.76:
        width = rng.uniform(3.4, 4.7)
        yard = [polar(side * v, a + math.pi / 2, *polar(u, a, x, y)) for u, v in ((-l / 2, w / 2), (-l / 2, w / 2 + width), (l * 0.24, w / 2 + width), (l * 0.24, w / 2))]
        for p, q in zip(yard, yard[1:]):
            for m, n in zip(np.linspace(p, q, 4), np.linspace(p, q, 4)[1:]):
                lo, hi = np.array([*m, c.at(*m)]), np.array([*n, c.at(*n)])
                e = np.array([0, 0, 0.88])
                board = [lo, hi, hi + e, lo + e]
                c.quads(board, timber * 1.3, TIMBER)
                c.quads(board[::-1], timber * 1.3, TIMBER)
        if style == 3:
            # Small wood shed with a low lean-to roof.
            q = polar(side * (w / 2 + width * 0.57), a + math.pi / 2, *polar(-l * 0.22, a, x, y))
            h = c.at(*q)
            c.house(*q, a, min(5.5, l * 0.4), 2.2, h, 1.85, 1.0, roofs[0], timber, TIMBER, THATCH,
                    windows=False, door=False, chimney=0, eaves=0.32, sunk=1.2, gable=timber)
        else:
            for k in range(3):
                for u in np.linspace(-l / 2 + 1, l * 0.22 - 1, 5):
                    q = polar(side * (w / 2 + 1.1 + k), a + math.pi / 2, *polar(u, a, x, y))
                    c.sprays([(*q, c.at(*q) + 0.25)], [(0, 0, 1)], 0.42, np.asarray((0.11, 0.17, 0.05)) * rng.uniform(0.7, 1.3), turn=[rng.uniform(0, TAU)])
    if rng.random() < (0.25 if style == 0 else 0.64):
        q = polar(rng.uniform(-0.18, 0.18) * l, a, x, y)
        base = top - 0.61
        c.house(*q, a, min(2.7, l * 0.25), 1.5, base, 0.8, 0.76, roofs[style], timber, TIMBER, THATCH,
                windows=False, door=False, chimney=0, sunk=0.8, gable=timber, eaves=0.3)
        if style == 1 and rng.random() < 0.28:
            c.smoke([(*q, top + 1.7), (q[0] + 0.9, q[1] + 0.4, top + 3.3), (q[0] + 2.9, q[1] + 1.2, top + 5.2)], [0.5, 1.1, 1.8], tone=(0.27, 0.26, 0.23), dense=0.16, each=4)
    if rng.random() < 0.37:
        u, v = polar(w / 2 + 1.6, a + math.pi / 2 * rng.choice([-1, 1]), x, y)
        for k in range(3):
            q = polar(k * 1.0 - 1, a, u, v)
            h = c.at(*q)
            with c.spare(k == 2):
                c.lathe(*q, [(0.38, h - 0.12), (0.45, h + 0.40), (0.38, h + 0.9), (0, h + 0.9)], OAK, TIMBER, 6)


def horse(c, x, y, a):
    z = c.at(x, y)
    coat = [(0.55, 0.52, 0.46), (0.13, 0.065, 0.03), (0.07, 0.045, 0.03), (0.24, 0.14, 0.06)][c.rng.integers(4)]
    beast(c, x, y, z, a, 1.6, "horse", own_numbers(x, y), coat)


def meduseld(c):
    a = FRONT
    z = c.at(0, 0) - 0.1
    pale = (0.46, 0.43, 0.36)
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(u, a))
    # The platform of stone on the green terrace, and the broad stair.
    c.box(*put(0, 0), a, 74, 31, z - 6, z + 2.2, pale, ASHLAR, top_color=(0.36, 0.33, 0.28), top_kind=PAVING)
    c.box(*put(39, 0), a, 7, 22, z - 6, z + 2.2, pale, ASHLAR, top_color=(0.36, 0.33, 0.28), top_kind=PAVING)
    foot = put(64, 0)
    c.stairs(*foot, a + math.pi, 11, c.at(*foot), z + 2.2, 21.5, pale)
    for side in (-1, 1):
        # Stone seats for the guards at the stair head.
        c.box(*put(41, side * 7.6), a, 1.6, 4, z + 2.2, z + 3.1, pale, ASHLAR)
        for k in range(6):
            # The kerb goes down with the steps, a block at a time.
            c.box(*put(44.2 + 3.6 * k, side * 6.4), a, 3.7, 1.3, z - 16, z + 2.9 - 1.9 * k, pale, ASHLAR)
        c.lathe(*put(43, side * 6.4), [(0.5, z + 2.8), (0.4, z + 4.6), (0.9, z + 5.2), (0.7, z + 5.2), (0, z + 5.0)], (0.10, 0.09, 0.08), METAL, 8)
    # A carved horse's head pours the spring into a basin.
    b = put(60, 10)
    h = c.at(*b)
    c.lathe(*b, [(3.2, h - 1), (3.2, h + 1), (2.7, h + 1), (2.7, h + 0.7), (0, h + 0.7)], pale, ASHLAR, 14)
    c.lathe(*b, [(2.68, h + 0.8), (0, h + 0.8)], (0.06, 0.12, 0.12), WATER, 14)
    c.box(*put(56.6, 10), a, 1.4, 1.6, h - 1, h + 3, pale, ASHLAR)
    c.box(*put(57.9, 10), a, 1.45, 0.75, h + 2.15, h + 2.9, (0.58, 0.55, 0.48), ASHLAR)
    c.tube([(*put(57.35, 10), h + 2.70), (*put(58.2, 10), h + 2.58), (*put(58.85, 10), h + 2.1)], 0.40, (0.60, 0.57, 0.51), ASHLAR, 7, 0.23)
    c.box(*put(57.45, 10.28), a, 0.28, 0.23, h + 2.68, h + 3.28, pale, ASHLAR)
    c.box(*put(57.45, 9.72), a, 0.28, 0.23, h + 2.68, h + 3.28, pale, ASHLAR)
    c.tube([(*put(58.93, 10), h + 2.16), (*put(59.2, 10), h + 1.52), (*put(59.5, 10), h + 0.82)], 0.11, (0.72, 0.77, 0.75), FALLS, 5, 0.08)
    z += 2.2
    oak, bright = (0.20, 0.11, 0.05), (0.62, 0.42, 0.13)
    gold = (0.74, 0.50, 0.15)
    # The hall: a high nave over low aisles, all under gilded thatch.
    c.house(0, 0, a, 58, 23, z, 5.2, 0.01, gold, oak, TIMBER, THATCH, windows=False, door=False, chimney=0, eaves=0, gable=oak)
    c.house(0, 0, a, 60, 13, z, 11, 9.5, gold, oak, TIMBER, THATCH, windows=False, door=False, chimney=0, eaves=1.5, gable=oak)
    for side in (-1, 1):
        low = [put(u, side * 13.4) for u in (-31.5, 31.5)]
        high = [put(u, side * 6.2) for u in (-31.5, 31.5)]
        q = [(*low[0], z + 4.6), (*low[1], z + 4.6), (*high[1], z + 10.2), (*high[0], z + 10.2)]
        c.quads(q if side < 0 else q[::-1], gold, THATCH)
        q = [(*low[0], z + 4.0), (*low[1], z + 4.0), (*low[1], z + 4.6), (*low[0], z + 4.6)]
        c.quads(q if side < 0 else q[::-1], np.asarray(gold) * 0.6, THATCH)
        for end in (-1, 1):
            p = [(*put(end * 29.5, side * 11.5), z), (*put(end * 29.5, side * 6.2), z), (*put(end * 29.5, side * 6.2), z + 10), (*put(end * 29.5, side * 11.5), z + 5.6)]
            for q in (p, p[::-1]):
                c.quads(q, oak, TIMBER)
        for k in range(12):
            u = -27.5 + k * 5
            # Carved posts under the eaves, painted and gilt.
            c.lathe(*put(u, side * 13.0), [(0.5, z - 0.2), (0.34, z + 0.8), (0.32, z + 3.6), (0.62, z + 4.5)], np.asarray(oak) * 1.5, TIMBER, 7)
            c.lathe(*put(u, side * 13.0), [(0.4, z + 2.0), (0.4, z + 2.4)], bright, METAL, 7)
            c.window(*put(u + 2.5, side * 11.5), z + 1.9, a + side * math.pi / 2, 0.9, 1.7, False)
            c.window(*put(u + 2.5, side * 6.5), z + 8.6 + 0.6, a + side * math.pi / 2, 0.9, 1.1, False)
    # Gilded crests along the ridge, and gold on the edges of both roofs.
    c.tube([(*put(u, 0), z + 20.6) for u in (-31.6, 31.6)], 0.42, bright, METAL, 6)
    for k in range(25):
        u = -30 + 2.5 * k
        if abs(u + 3) > 4:
            c.lathe(*put(u, 0), [(0.13, z + 20.8), (0.30, z + 21.4), (0, z + 22.3)], bright, METAL, 5)
    for side in (-1, 1):
        for end in (-1, 1):
            c.tube([(*put(end * 31.6, side * 7.9), z + 9.9), (*put(end * 31.6, side * 0.2), z + 20.9)], 0.30, bright, METAL, 5)
            c.tube([(*put(end * 31.7, side * 13.5), z + 4.4), (*put(end * 31.7, side * 6.4), z + 10.0)], 0.26, bright, METAL, 5)
        c.tube([(*put(u, side * 13.5), z + 4.5) for u in (-31.7, 31.7)], 0.20, bright, METAL, 5)
        for k in range(11):
            # Painted shields hang between the windows.
            m = np.array([*put(-25 + 5 * k, side * 11.72), z + 3.2])
            out = np.array([*polar(side, a + math.pi / 2), 0])
            along = np.array([*polar(1, a), 0])
            turn = np.linspace(0, TAU, 13)[:, None]
            rim = lambda q, o: m + out * o + q * (np.cos(turn) * along + np.sin(turn) * np.array([0, 0, 1]))
            tone = ((0.07, 0.20, 0.09), (0.36, 0.09, 0.05), (0.13, 0.17, 0.32), (0.55, 0.50, 0.40))[k % 4]
            for r0, r1, o0, o1, paint in ((0.95, 0.82, 0.0, 0.12, bright), (0.82, 0.24, 0.12, 0.22, tone), (0.24, 0.01, 0.22, 0.40, bright)):
                g = np.stack([rim(r0, o0), rim(r1, o1)])
                c.surface(g if side < 0 else g[:, ::-1], paint, METAL if paint is bright else PLASTER, True)
    # Two serpents of gilt wood cross in knots over the great doors.
    for d in (-1, 1):
        t = np.linspace(0, 1, 26)
        knot = [(*put(31.05, d * (5.6 * (1 - s) ** 0.8) * math.cos(3.5 * math.pi * s)), z + 11.4 + 7.2 * s) for s in t]
        c.tube(knot, 0.20, bright, METAL, 5, 0.09)
    # Front and back gables: great doors, crossed beams with horses' heads, carved boards.
    for end in (-1, 1):
        c.window(*put(end * 30, 0), z, a if end > 0 else a + math.pi, 3.6, 5.2, True, color=(0.16, 0.08, 0.035), frame=0.4)
        for u, v in ((33.5, 7.5), (33.5, 2.8)) if end > 0 else ():
            for side in (-1, 1):
                x, y = put(u, side * v)
                c.lathe(x, y, [(0.75, z - 0.1), (0.5, z + 1), (0.46, z + 7.5), (0.9, z + 8.6)], np.asarray(oak) * 1.6, TIMBER, 8)
                for h in (2.2, 6.6):
                    c.lathe(x, y, [(0.56, z + h), (0.56, z + h + 0.5)], bright, METAL, 8)
        top = z + 20.5
        for lean in (-1, 1):
            def beam(p, q, w, tone, kind):
                p, q = (np.array([*put(end * 31.7, v), h]) for v, h in (p, q))
                d = (q - p) / np.linalg.norm(q - p)
                out = np.array([*polar(1, a), 0])
                s = np.cross(d, out) * w / 2
                for face in (1, -1):
                    r = [p - s + out * 0.2 * face, p + s + out * 0.2 * face, q + s + out * 0.2 * face, q - s + out * 0.2 * face]
                    c.quads(r[::-1] if face > 0 else r, tone, kind)
            beam((lean * 8.2, z + 9.6), (-lean * 1.7, top + 2.6), 0.9, np.asarray(oak) * 1.7, TIMBER)
            beam((-lean * 1.5, top + 2.3), (-lean * 3.2, top + 3.3), 1.1, bright, METAL)
            beam((-lean * 1.8, top + 2.9), (-lean * 1.6, top + 4.2), 0.5, bright, METAL)
    # The porch roof and the louver over the hearth.
    c.house(*put(32.4, 0), a + math.pi / 2, 17, 5.5, z + 8.6, 0.5, 2.6, gold, oak, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=0.2, eaves=0.8, gable=oak)
    c.house(*put(-3, 0), a, 7, 4, z + 19, 2.6, 2.6, gold, oak, TIMBER, THATCH, windows=False, door=False, chimney=0, sunk=1.5, eaves=0.8, gable=oak)
    for side in (-1, 1):
        c.banner(*put(38, side * 9), z, 15, (0.09, 0.22, 0.09), -0.5, 8)
        c.house(*put(-6, side * 24), a, 26, 9, z - 3.2, 3.6, 5, STRAW, oak, TIMBER, THATCH, storeys=1, chimney=0, gable=oak)


GREEN = (0.07, 0.17, 0.07)


def spearman(c, x, y, z, a):
    """A guard of the Mark with helm, spear and round shield."""
    person(c, x, y, z, a, 1.9, GREEN, FAIR)
    c.lathe(x, y, [(0.16, z + 1.68), (0.17, z + 1.80), (0.10, z + 1.98), (0, z + 2.08)], (0.52, 0.42, 0.20), METAL, 8)
    q = polar(0.42, a - 1.1, x, y)
    c.tube([(*q, z), (*q, z + 2.7)], 0.03, OAK, TIMBER, 4, 0.02)
    p = polar(0.36, a + 0.8, x, y)
    m, out, along = np.array([*p, z + 1.05]), np.array([*polar(1, a), 0]), np.array([*polar(1, a + math.pi / 2), 0])
    t = np.linspace(0, TAU, 13)[:, None]
    disc = lambda r, o: m + out * o + r * (np.cos(t) * along + np.sin(t) * np.array([0, 0, 1]))
    c.surface(np.stack([disc(0.42, 0), disc(0.36, 0.06), disc(0.01, 0.16)]), (0.10, 0.24, 0.11), METAL, True)


def people(c, way, lanes):
    """The folk of the Mark in their town, guards at the gate and the stair, and an eored that rides out."""
    rng = np.random.default_rng(321)
    robes = ((0.38, 0.30, 0.17), (0.13, 0.25, 0.12), (0.30, 0.17, 0.09), (0.46, 0.42, 0.32), (0.36, 0.12, 0.07), (0.17, 0.21, 0.27))
    town = np.array([p for p in way if float(spread(*p)) < 205])
    spots = strewn(c, rng, town, 95, 2.4, 0.4)
    for lane in lanes:
        spots += strewn(c, rng, lane, 20, 1.4)
    thinned(c, rng, spots, robes, 1.82)
    put = lambda u, v: polar(v, FRONT + math.pi / 2, *polar(u, FRONT))
    z = c.at(0, 0) + 2.1
    for side in (-1, 1):
        for u, v in ((39.6, 7.6), (38, 3.4), (41, 9.8)):
            spearman(c, *put(u, side * v), z, FRONT)
        q = polar(side * 4.6, GATE + math.pi / 2, *place(219, GATE))
        spearman(c, *q, c.at(*q) + 0.2, GATE)
    out = way if float(spread(*way[0])) < float(spread(*way[-1])) else way[::-1]
    out = np.array([p for p in out if 238 < float(spread(*p)) < 420])
    length = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(out, axis=0).T))])
    along = lambda s: np.array([np.interp(s, length, out[:, 0]), np.interp(s, length, out[:, 1])])
    for k in range(36):
        # Two by two, with tall ash spears.
        s = 92 - 3.6 * (k // 2)
        x, y = along(s)
        u, v = along(s + 3) - (x, y)
        a = math.atan2(v, u)
        q = polar(1.5 * (1 if k % 2 else -1), a + math.pi / 2, x, y)
        h = c.at(*q) + 0.35
        horseman(c, *q, h, a, 1.65, rng, c.tint(((0.52, 0.50, 0.45), (0.16, 0.09, 0.05), (0.28, 0.17, 0.08))[k % 3], 0.15), GREEN, FAIR, 1.95)
        p = polar(0.36, a - 1.2, *q)
        c.tube([(*p, h + 1.3), (*polar(-0.3, a, *p), h + 4.6)], 0.032, OAK, TIMBER, 4, 0.015)
        c.lathe(*q, [(0.16, h + 2.72), (0.17, h + 2.85), (0.09, h + 3.02), (0, h + 3.12)], (0.52, 0.42, 0.20), METAL, 7)
        if k in (0, 14, 28):
            c.banner(*polar(-0.3, a, *p), h + 1.2, 4.2, (0.09, 0.24, 0.09), a + math.pi, 2.2)


def audience(c):
    """Theoden in his chair with Grima at his feet and Eowyn behind him; the four travellers stand before the dais."""
    x, y = 3000.0, 0.0
    rng = np.random.default_rng(323)
    person(c, x + 24.75, y, 1.42, math.pi, 1.75, (0.24, 0.08, 0.05), (0.72, 0.71, 0.67))
    c.lathe(x + 24.55, y, [(0.02, 2.05), (0.17, 2.55), (0.12, 2.90), (0, 2.92)], (0.72, 0.71, 0.67), PLASTER, 7)
    c.lathe(x + 24.75, y, [(0.15, 3.06), (0.17, 3.12), (0.15, 3.15)], (0.80, 0.58, 0.18), METAL, 9)
    person(c, x + 22.9, y - 1.7, 0.45, math.pi - 0.3, 1.62, (0.035, 0.033, 0.036), DARK_)
    person(c, x + 25.7, y + 1.75, 1.05, math.pi, 1.76, (0.74, 0.73, 0.68), (0.66, 0.49, 0.18))
    wizard(c, x + 15.6, y + 0.4, 0.06, 0.0, light=False)
    fellowship(c, [(x + 13.8, y + 2.1, 0), None, (x + 13.6, y - 1.0, 0), (x + 13.2, y + 0.6, 0)], rng, 0.06)
    for s in (-1, 1):
        for u in (19.0, 16.4, -20, -26):
            spearman(c, x + u, y + s * 6.9, 0.05, math.pi if u > 0 else -s * math.pi / 2)
    robes = ((0.38, 0.30, 0.17), (0.13, 0.25, 0.12), (0.30, 0.17, 0.09), (0.36, 0.12, 0.07))
    thinned(c, rng, [(x + u + e, y + s * (9 + v), -math.copysign(math.pi / 2, v) * 1.0, -0.42) for u in (-19, -8, 3) for s in (-1, 1) for v in (-1.2, 1.2) for e in rng.choice(np.arange(-3, 3.1, 1.2), 3, replace=False)], robes, 1.85)


DARK_ = (0.05, 0.045, 0.04)


def paddocks(c, way, mounds):
    """Fenced meadows, stables and hayricks of the horse-lords by the Snowbourn."""
    rng = c.rng
    for x, y, a, l, w in ((235, -60, 0.9, 74, 46), (262, 40, 1.2, 66, 44), (150, 236, 2.4, 80, 44), (-190, 226, 0.2, 76, 42), (330, -235, 0.6, 72, 50), (40, 246, 0.1, 60, 40)):
        if gap(x, y, SNOWBOURN)[0] < w / 2 + 18 or float(spread(x, y)) < 236 + w / 2:
            x, y = polar(26, math.atan2(y, x), x, y) if gap(x, y, SNOWBOURN)[0] > 80 else (x, y)
        wood = np.asarray(OAK) * 2.0
        p = c.corners(x, y, a, l, w)
        for u, v in zip(p, np.roll(p, -1, 0)):
            n = max(2, round(math.dist(u, v) / 3.4))
            line = u + (v - u) * np.linspace(0, 1, n + 1)[:, None]
            for q, e in zip(line, line[1:]):
                h, k = c.at(*q), c.at(*e)
                c.box(*q, 0, 0.24, 0.24, h - 0.5, h + 1.5, wood, TIMBER)
                for up in (0.65, 1.25):
                    board = [(*q, h + up - 0.075), (*e, k + up - 0.075), (*e, k + up + 0.075), (*q, h + up + 0.075)]
                    c.quads(board, wood, TIMBER)
                    c.quads(board[::-1], wood, TIMBER)
        for _ in range(9):
            horse(c, *polar(rng.uniform(-w / 2 + 4, w / 2 - 4), a + math.pi / 2, *polar(rng.uniform(-l / 2 + 4, l / 2 - 4), a, x, y)), rng.uniform(0, TAU))
        u, v = polar(l / 2 + 9, a, x, y)
        c.house(u, v, a + math.pi / 2, 30, 9.5, c.at(u, v), 3.8, 5.6, STRAW, np.asarray(OAK) * 1.5, TIMBER, THATCH, storeys=1, windows=False, arched=False, chimney=0, eaves=0.9)
        for k in range(3):
            q = polar(16 + 6 * k, a + math.pi / 2, u, v)
            h = c.at(*q)
            c.lathe(*q, [(2, h - 0.4), (2.5, h + 2), (1.4, h + 4), (0, h + 5)], (0.44, 0.35, 0.14), THATCH, 10)


def golden_hall(c):
    """Meduseld from within, without its roof."""
    x, y = 3000.0, 0.0
    long, wide, high = 58, 25, 10.5
    oak, bright, gold = (0.17, 0.095, 0.045), (0.55, 0.37, 0.11), (0.62, 0.43, 0.13)
    c.room(x, y, long, wide, 0, high, oak, (0.27, 0.245, 0.20), TIMBER)
    # A floor of many hues: rings and branching runes under the feet.
    tones = ((0.34, 0.20, 0.13), (0.19, 0.25, 0.20), (0.36, 0.31, 0.21), (0.20, 0.21, 0.26))
    for k, u in enumerate(np.arange(-24, 20, 4)):
        for j, v in enumerate((-9.2, -6.6, 6.6, 9.2)):
            c.box(x + u, y + v, 0, 3.3, 2.1, -0.2, 0.04, tones[(k + j) % 4], PAVING)
            c.box(x + u, y + v, math.pi / 4, 1.0, 1.0, -0.2, 0.055, gold, PLASTER)
        for s in (-1, 1):
            c.box(x + u, y + s * 3.7, 0, 3.7, 0.5, -0.2, 0.05, tones[k % 4], PAVING)
            for lean in (-0.7, 0.7):
                c.box(x + u + 1.9, y + s * 3.7, lean, 1.3, 0.14, -0.2, 0.065, gold, PLASTER)
    posts = np.linspace(-24, 16, 7)
    for u in posts:
        for v in (-5.2, 5.2):
            # Carved pillars, gleaming dully with gold and half-seen colours.
            px, py = x + u, y + v
            a = np.linspace(0, TAU, 17)
            hs = np.linspace(0.9, 8.6, 24)
            r = 0.62 * (1 + 0.10 * np.cos(4 * a[None] + hs[:, None] * 1.5)) * (1 + 0.16 * np.exp(-((hs[:, None] - 1.2) ** 2)))
            tone = np.where((np.arange(17) % 4 == 0)[None, :, None], np.asarray(gold), np.asarray(oak) * 1.6)
            c.surface(np.stack(np.broadcast_arrays(px + r * np.cos(a), py + r * np.sin(a), hs[:, None]), 2), np.broadcast_to(tone, (24, 17, 3)), TIMBER, True)
            c.lathe(px, py, [(1.15, 0), (1.15, 0.5), (0.8, 0.95)], (0.36, 0.33, 0.27), ASHLAR, 12)
            for h, tone in ((2.0, bright), (4.6, (0.30, 0.08, 0.05)), (4.95, bright), (7.4, (0.08, 0.20, 0.09)), (7.75, bright)):
                c.lathe(px, py, [(0.66, h), (0.76, h + 0.06), (0.76, h + 0.26), (0.66, h + 0.32)], tone, METAL, 14)
            c.lathe(px, py, [(0.62, 8.5), (1.15, 9.5), (1.15, 9.9)], np.asarray(oak) * 1.7, TIMBER, 8)
        # Tie beams and curved braces; the roof itself is left out.
        c.box(x + u, y, 0, 0.6, wide, 9.9, 10.5, np.asarray(oak) * 1.4, TIMBER)
        for s in (-1, 1):
            c.tube([(x + u, y + s * 5.2, 7.9), (x + u, y + s * 3.9, 9.2), (x + u, y + s * 2.3, 9.9)], 0.2, np.asarray(oak) * 1.6, TIMBER, 5)
            c.tube([(x + u, y + s * 5.2, 7.9), (x + u, y + s * 7, 9.2), (x + u, y + s * 9, 9.9)], 0.2, np.asarray(oak) * 1.6, TIMBER, 5)
    for v in (-5.2, 5.2):
        c.box(x - 4, y + v, 0, 42, 0.6, 9.4, 9.95, np.asarray(oak) * 1.5, TIMBER)
    # The long hearth, with clear fire.
    c.box(x - 4, y, 0, 15, 3.4, -0.2, 0.5, (0.33, 0.30, 0.25), ASHLAR)
    c.box(x - 4, y, 0, 14, 2.4, 0.3, 0.56, (0.05, 0.04, 0.035), ROCK)
    for k in range(17):
        u, v = c.rng.uniform(-6.4, 6.4), c.rng.uniform(-0.8, 0.8)
        c.tube([(x - 4 + u - 0.9, y + v, 0.75), (x - 4 + u + 0.9, y + v + c.rng.uniform(-0.5, 0.5), 0.8)], 0.17, (0.10, 0.06, 0.035), TIMBER, 5)
        c.flame(x - 4 + u, y + v * 0.7, 0.55, c.rng.uniform(1.1, 2.1))
    # Woven cloths on the walls; on the greatest, Eorl rides out of the North.
    cloths = ((0.07, 0.19, 0.09), (0.32, 0.10, 0.06), (0.12, 0.15, 0.27), (0.34, 0.25, 0.08))
    for k, u in enumerate((-23.5, -17, -10.3, -3.7, 3, 9.7, 16)):
        for s in (-1, 1):
            great = k == 3 and s > 0
            w = 5.8 if great else 3.4
            face = y + s * (wide / 2 - 0.12)
            tone = (0.09, 0.22, 0.10) if great else cloths[(k + (s > 0)) % 4]
            us = np.linspace(-w / 2, w / 2, 13)
            fold = 0.09 * np.sin(us * 5)
            sheet = np.stack([np.column_stack([x + u + us, face - s * (0.12 + fold), np.full(13, h)]) for h in (2.2, 8.2)])
            c.surface(sheet if s < 0 else sheet[:, ::-1], tone, PLASTER)
            for h in (2.4, 7.7):
                c.box(x + u, face - s * 0.24, 0, w, 0.05, h, h + 0.3, gold, PLASTER)
            c.box(x + u, face - s * 0.25, 0, w + 0.6, 0.16, 8.2, 8.4, bright, METAL)
            if great:
                rider(c, x + u, face - s * 0.3, 4.6, (0.70, 0.68, 0.60), gold)
            else:
                c.box(x + u, face - s * 0.24, 0, 0.5, 0.05, 3.4, 7, gold, PLASTER)
                c.box(x + u, face - s * 0.24, 0, 1.9, 0.05, 5.6, 6.0, gold, PLASTER)
    # Benches and boards along the aisles.
    for u in (-19, -8, 3):
        for s in (-1, 1):
            c.box(x + u, y + s * 9, 0, 8, 1.2, 0.85, 1.0, np.asarray(OAK) * 2, TIMBER)
            for e in (-3.2, 3.2):
                c.box(x + u + e, y + s * 9, 0, 0.3, 1.0, 0, 0.85, np.asarray(OAK) * 1.6, TIMBER)
            for v in (-1.2, 1.2):
                c.box(x + u, y + s * 9 + v, 0, 7.6, 0.4, 0.4, 0.52, np.asarray(OAK) * 1.8, TIMBER)
                c.boxes(x + u + np.array([-3, 3]), np.full(2, y + s * 9 + v), 0, 0.3, 0.36, 0, 0.42, np.asarray(OAK) * 1.6, TIMBER)
            for e in np.arange(-3, 3.1, 1.2):
                c.lathe(x + u + e, y + s * 9 + 0.3, [(0.07, 1.0), (0.05, 1.15), (0.12, 1.2), (0.12, 1.36), (0, 1.3)], bright, METAL, 7)
    # The dais of three steps and the gilded chair.
    for k in range(3):
        c.box(x + 24 + 0.45 * k, y, 0, 10 - 0.9 * k, 13 - 1.6 * k, 0, 0.35 * (k + 1), (0.36, 0.33, 0.27), ASHLAR, top_kind=PAVING)
    sx = x + 25
    c.box(sx, y, 0, 1.5, 1.8, 1.05, 1.95, gold, METAL)
    c.box(sx + 0.75, y, 0, 0.25, 1.9, 1.05, 4.6, gold, METAL)
    c.prism([(sx + 0.62, y - 0.95), (sx + 0.88, y - 0.95), (sx + 0.88, y + 0.95), (sx + 0.62, y + 0.95)], 4.6, 5.5, gold, METAL, taper=0.2)
    for s in (-1, 1):
        c.box(sx, y + s * 0.85, 0, 1.5, 0.2, 1.95, 2.5, gold, METAL)
        c.box(sx - 0.7, y + s * 0.85, 0, 0.5, 0.24, 2.5, 2.95, gold, METAL)
        c.lathe(x + 22, y + s * 4.6, [(0.4, 0.7), (0.12, 0.9), (0.1, 2.7), (0.42, 3.0), (0, 2.95)], bright, METAL, 8)
        c.blob(x + 22, y + s * 4.6, 3.2, 0.34, (0.95, 0.45, 0.1), GLOW, 1.4, 0.3, 3, 6, base=-0.4)
        c.banner(x + 28, y + s * 4, 0, 8.6, (0.09, 0.22, 0.09), math.pi, 3)
    # Three windows in the eastern gable, high behind the dais, and the great doors.
    for v in (-4, 0, 4):
        c.window(x + long / 2 - 0.1, y + v, 5.4 + (v == 0), math.pi, 1.5, 3.4, color=(0.45, 0.47, 0.44), frame=0.25, out=0.15, glow=True)
    c.window(x - long / 2 + 0.1, y, 0, 0, 4.2, 6.4, color=(0.14, 0.07, 0.03), frame=0.5, out=0.2)
    for s in (-1, 1):
        for h in (1.2, 3.8):
            c.box(x - long / 2 + 0.42, y + s * 1.0, 0, 0.1, 1.7, h, h + 0.3, bright, METAL)


def rider(c, x, y, z, coat, gold):
    """A young man on a white horse, blowing a great horn, woven flat into the cloth."""
    flat = lambda points, tone: c.tube([(x + u, y, z + h) for u, h in points[0]], points[1], tone, PLASTER, 6, points[2])
    flat(([(-1.2, 0.5), (-0.3, 0.6), (0.7, 0.75)], 0.42, 0.40), coat)
    flat(([(0.7, 0.8), (1.2, 1.5), (1.45, 1.95)], 0.36, 0.17), coat)
    flat(([(1.4, 1.95), (2.0, 1.6)], 0.2, 0.12), coat)
    for u, v in ((-1.2, -1.75), (-0.85, -0.6), (0.65, 1.3), (0.85, 1.75)):
        flat(([(u, 0.4), ((u + v) / 2 + 0.1, -0.5), (v, -1.3)], 0.17, 0.08), coat)
    flat(([(-1.5, 0.75), (-2.1, 0.6), (-2.5, -0.2)], 0.2, 0.05), coat)
    flat(([(1.05, 1.75), (0.6, 1.5), (0.3, 1.1)], 0.16, 0.05), coat)
    flat(([(-0.2, 1.0), (-0.1, 1.9)], 0.27, 0.22), (0.25, 0.09, 0.05))
    flat(([(-0.1, 1.95), (-0.08, 2.3)], 0.19, 0.17), gold)
    flat(([(0.05, 2.2), (0.55, 2.3), (0.95, 2.6)], 0.06, 0.2), gold)
