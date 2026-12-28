"""The northern gateway of Nen Hithoel, a reconstruction from FoTR II.9.

Two stone kings, Isildur and Anarion, face north on pedestals set in the river.
Both raise the *left* palm and carry an axe in the right hand. The old helmets,
crowns, faces and rock-cut drapery are worn. Behind the pillars the Anduin
enters a steep gorge bending west, then widens into the wooded northern end of
Nen Hithoel. The southern lake (about twenty miles in length) is deliberately
outside this local model; the figures, terrain dimensions, robes and carving
are original, interpretive and not traced from a map, illustration or film.
"""

import math

import numpy as np

from kit import *

# Metres in the local reconstruction; y grows northward, so the river runs -y.
# The site depicts only the gorge and the northern opening of the lake.
Y = np.array((-2100, -1750, -1400, -1100, -900, -690, -520, -370, -230, -125, -65, 0, 100, 260, 530, 780))
CENTRE = np.array((-180, -147, -105, -112, -135, -158, -175, -158, -101, -38, -14, 0, 13, 37, 55, 68))
HALF = np.array((940, 835, 720, 610, 455, 290, 174, 100, 66, 56, 63, 110, 143, 189, 220, 250))
RIM = np.array((105, 98, 92, 102, 110, 119, 132, 147, 152, 137, 123, 71, 45, 33, 22, 16))
WATER_LEVEL = 0.02
STATUES = ((-62, 8, 60), (62, -5, 58))
STATUE_STONE = (0.44, 0.445, 0.422)
STATUE_DARK = (0.375, 0.38, 0.36)
CLIFF_STONE = (0.285, 0.287, 0.273)
WATER_TINT = (0.085, 0.19, 0.205)


def interpolate(profile, y):
    """Smooth successive channel reaches without a seam at each surveyed station."""
    y = np.asarray(y, float)
    i = np.clip(np.searchsorted(Y, y) - 1, 0, len(Y) - 2)
    t = np.clip((y - Y[i]) / (Y[i + 1] - Y[i]), 0, 1)
    t = t * t * (3 - 2 * t)
    return profile[i] + (profile[i + 1] - profile[i]) * t


def channel(y):
    return interpolate(CENTRE, y), interpolate(HALF, y)


def landscape(c):
    wild = c.noise

    def distance(x, y):
        mid, half = channel(y)
        # Low-amplitude variation of the waterline only away from the carvings.
        rough = (2.7 * wild(x, y, 42) + 1.0 * wild(x, y, 12)) * smooth(30, 125, np.abs(y))
        return np.abs(x - mid) - half + rough

    def height(x, y):
        d = distance(x, y)
        inland = np.maximum(d, 0)
        bed = -0.6 - 11.4 * smooth(0, 35, -d)
        # Near-vertical but irregular walls, with horizontal shelves and a broken
        # skyline; stronger through the dark chasm than on either open approach.
        lake = smooth(-430, -820, y)
        wall = interpolate(RIM, y) * (1 - np.exp(-inland / (16 + 61 * lake)))
        band = 3.5 * np.sin(inland * 0.36 + wild(x, y, 36) * 2.0)
        hills = (43 + 30 * wild(x, y, 125) + 13 * wild(x, y, 55)) * smooth(20, 130, inland)
        outcrops = (5 * wild(x, y, 20) + 4 * wild(x, y, 53) + band) * smooth(0, 18, inland) * (1 - 0.6 * lake)
        # Keep a solid foundation beneath the pedestal: both are in deep water.
        return bed + wall + hills + outcrops

    def bare(x, y, z, slope):
        lake = smooth(-430, -820, y)
        stone = np.clip(smooth(80 + 23 * lake, 142 + 26 * lake, z) + smooth(0.65 + 0.3 * lake, 1.5 + 0.3 * lake, slope), 0, 1)
        wooded = lake * smooth(143, 70, z) * smooth(1.7, 0.75, slope) * smooth(10, 30, distance(x, y))
        return [(stone, CLIFF_STONE, ROCK), (wooded, (0.115, 0.19, 0.067), GRASS)]

    # A close grid on the cliffs and the carved gateway, coarser on far hills.
    xs = np.unique(np.concatenate([np.arange(-1250, -180, 24), np.arange(-180, 181, 4.2),
                                  np.arange(184, 1251, 24), [-1250, 1250]]))
    ys = np.unique(np.concatenate([np.arange(-2100, -510, 24), np.arange(-510, 181, 5.5),
                                  np.arange(185, 781, 16), [-2100, 780]]))
    c.ground(xs, ys, height, c.land(turf=(0.18, 0.225, 0.105), cliff=CLIFF_STONE,
                                  steep=(0.60, 1.1), extra=bare))
    # The terrain is triangulated. Root vegetation on that exact mesh (not
    # the smoother analytical height field and not its bilinear approximation).
    gx, gy, bed = c.bed

    def ground_at(x, y):
        i = int(np.clip(np.searchsorted(gx, x) - 1, 0, len(gx) - 2))
        j = int(np.clip(np.searchsorted(gy, y) - 1, 0, len(gy) - 2))
        u = np.clip((x - gx[i]) / (gx[i + 1] - gx[i]), 0, 1)
        v = np.clip((y - gy[j]) / (gy[j + 1] - gy[j]), 0, 1)
        z00, z10 = bed[j, i], bed[j, i + 1]
        z01, z11 = bed[j + 1, i], bed[j + 1, i + 1]
        return float(z00 * (1 - u) + z10 * (u - v) + z11 * v if u >= v else
                     z00 * (1 - v) + z01 * (v - u) + z11 * u)

    # Open water follows the *actual* terrain. The model ends far into the open
    # northern basin; there is no artificial barrier across the lake.
    y = np.unique(np.concatenate([np.arange(-2100, -510, 16), np.arange(-510, 181, 4.2),
                                 np.arange(185, 781, 10), [-2100, 780]]))
    across = np.array((-1.04, -1.015, -1.0, -0.985, -0.96, -0.92, -0.78, -0.5, 0,
                       0.5, 0.78, 0.92, 0.96, 0.985, 1.0, 1.015, 1.04))
    # The open-water mesh is coarse, but the small boats must not smear their
    # baked contact shadow across the whole width of the river. Only this reach
    # receives extra cross-channel vertices, at the same water elevation.
    fine = np.unique(np.concatenate([across, np.arange(-0.25, 0.251, 0.025)]))
    reaches = [(np.append(y[y < 20], 20), across),
               (np.concatenate([[20], y[(y > 20) & (y < 110)], [110]]), fine),
               (np.insert(y[y > 110], 0, 110), across)]
    for reach, section in reaches:
        mid, half = channel(reach)
        x = mid[:, None] + (half + 1)[:, None] * section
        yy = np.broadcast_to(reach[:, None], x.shape)
        level = np.full_like(x, WATER_LEVEL)
        c.surface(np.stack([x, yy, level], 2), WATER_TINT, WATER,
                  uv=np.stack([x, yy], 2), mark=depth_mark(c.sounding(x, yy, WATER_LEVEL)))

    # Rock ledges at the foot of the cliffs and weathering debris on their rims.
    rng = c.rng
    for _ in range(115):
        y_ = rng.uniform(-1300, 700)
        side = rng.choice((-1, 1))
        mid, half = channel(y_)
        x_ = mid + side * (half + rng.uniform(-2, 35))
        z = ground_at(x_, y_)
        slope = math.hypot(c.at(x_ + 2, y_) - c.at(x_ - 2, y_), c.at(x_, y_ + 2) - c.at(x_, y_ - 2)) / 4
        if z < -3 or z > 28 or abs(y_) < 45 or slope > 1.4:
            continue
        r = rng.uniform(1.0, 6.0)
        c.blob(x_, y_, z - r * 0.2, r, c.tint(CLIFF_STONE, 0.20), ROCK,
               tall=rng.uniform(0.8, 1.7), rough=0.24, rings=3, sides=7)

    # Groves on the lower slopes; the grey rock heads keep their exposed ridges.
    # The gorge itself is sparse and nearly bare.
    # The lake slopes are wooded in broad irregular groves, not scattered lone trees.
    for _ in range(580):
        y_ = rng.uniform(-2030, -530)
        mid, half = channel(y_)
        x_ = mid + rng.choice((-1, 1)) * (half + rng.uniform(24, 195))
        if abs(x_) > 1210 or c.noise(x_, y_, 72) < -0.3:
            continue
        z = ground_at(x_, y_)
        if not 12 < z < 140:
            continue
        slope = math.hypot(c.at(x_ + 2, y_) - c.at(x_ - 2, y_),
                           c.at(x_, y_ + 2) - c.at(x_, y_ - 2)) / 4
        if slope > 1.45:
            continue
        c.tree(x_, y_, rng.uniform(3.4, 7.0), z=z, color=(0.087, 0.15, 0.044),
               tall=rng.uniform(0.95, 1.25), detail=-1)
    # Dense distant woodland can use six foliage sprays per crown rather than
    # individually modelled trunks. The bare grey summits remain uncovered.
    spots, outward, halves, colors, trunks = [], [], [], [], []
    for _ in range(1800):
        y_ = rng.uniform(-2030, -650)
        mid, half = channel(y_)
        x_ = mid + rng.choice((-1, 1)) * (half + rng.uniform(32, 205))
        if abs(x_) > 1210 or c.noise(x_, y_, 80) < -0.22:
            continue
        z = ground_at(x_, y_)
        if not 16 < z < 128:
            continue
        slope = math.hypot(c.at(x_ + 2, y_) - c.at(x_ - 2, y_),
                           c.at(x_, y_ + 2) - c.at(x_, y_ - 2)) / 4
        if slope > 1.4:
            continue
        r = rng.uniform(3.8, 6.8)
        # A tiny square trunk anchors every distant crown even in a close view.
        stem = r * 0.084
        foot = [(x_ - stem, y_ - stem), (x_ + stem, y_ - stem),
                (x_ + stem, y_ + stem), (x_ - stem, y_ + stem)]
        for a, b in zip(foot, foot[1:] + foot[:1]):
            trunks.append([(*a, z - 0.7), (*b, z - 0.7), (*b, z + r * 1.25), (*a, z + r * 1.25)])
        for branch in range(6):
            angle = branch * TAU / 6 + rng.uniform(-0.22, 0.22)
            spots.append((x_ + 0.5 * r * math.cos(angle), y_ + 0.5 * r * math.sin(angle),
                          z + r * rng.uniform(1.15, 1.65)))
            outward.append((math.cos(angle), math.sin(angle), 0.45))
            halves.append(r * rng.uniform(0.67, 0.84))
            colors.append(np.array((0.07, 0.13, 0.038)) * rng.uniform(0.8, 1.2))
    if spots:
        c.quads(trunks, OAK, TIMBER)
        c.sprays(spots, outward, halves, colors, BROAD, rng.uniform(0, TAU, len(spots)))
    for _ in range(45):
        y_ = rng.uniform(180, 730)
        mid, half = channel(y_)
        x_ = mid + rng.choice((-1, 1)) * (half + rng.uniform(45, 180))
        if ground_at(x_, y_) > 12:
            c.tree(x_, y_, rng.uniform(2.5, 5.4), z=ground_at(x_, y_), color=(0.10, 0.16, 0.055), detail=-1)


def pedestal(c, x, y, h):
    """A battered octagonal stone foundation and the steps above the water."""
    r = h * 0.27
    c.lathe(x, y, [(r * 1.12, -11), (r * 1.10, 1.8), (r * 1.04, 2.5),
                   (r * 1.04, 4.3), (r * 0.96, 4.8), (r * 0.92, 9.2),
                   (r * 0.96, 9.8), (r * 0.91, 11.0), (0, 11.0)],
            STATUE_DARK, ROCK, sides=10, flat=True, turn=math.pi / 10)
    # Moulded stones and chipped rims, not a wall of modern masonry.
    c.lathe(x, y, [(r * 0.98, 4.4), (r * 1.01, 4.75), (r * 0.96, 5.0)],
            STATUE_STONE, PLASTER, 10, flat=True, turn=math.pi / 10)
    for k in range(5):
        a = (k + 0.1 * c.rng.random()) * TAU / 5
        px, py = polar(r * 0.9, a, x, y)
        c.blob(px, py, 2.2 + 0.7 * c.rng.random(), c.rng.uniform(0.5, 1.2),
               c.tint(STATUE_DARK, 0.14), ROCK, tall=0.65, rough=0.16,
               rings=3, sides=6)


def contour(c, put, profiles, color, folds=0, phase=0, steps=48, flat=False, mantle=0):
    """Stone-cut volumes: rows give relative height, fore/aft and side radii."""
    theta = np.linspace(0, TAU, steps + 1)
    rows = []
    for q, deep, wide, forward in profiles:
        drape = 1 + folds * (0.48 + 0.52 * max(0, 1 - q)) * (
            0.73 * np.cos(theta * 8 + phase + q * 2.6)
            + 0.27 * np.sin(theta * 13 + phase * 0.8 - q * 4))
        drape[-1] = drape[0]
        u, v = forward + deep * drape * np.cos(theta), wide * drape * np.sin(theta)
        if mantle:
            edge = mantle * np.interp(q, (0.47, 0.58, 0.68, 0.79), (-0.08, -0.015, 0.04, 0.10))
            within = smooth(0.43, 0.49, q) * smooth(0.83, 0.76, q) * smooth(0.2, 0.65, np.cos(theta))
            along = v - edge
            drape_relief = 0.014 * np.exp(-(along / 0.029) ** 4) - 0.003 * np.exp(-((np.abs(along) - 0.032) / 0.006) ** 2)
            u += within * drape_relief
        rows.append(np.array([put(a, b, q) for a, b in zip(u, v)]))
    g = np.stack(rows)
    c.surface(g, color, PLASTER, True, flat=flat)


def standing_king(c, x, y, h, variant):
    """Original monumental carving: local front = north, left = west for *both* kings."""
    z0 = 11.0
    stone = np.asarray(STATUE_STONE) * (1.0 if variant == 0 else 0.94)
    robe = stone * 0.96
    # u is the front of the statue, v its anatomical left, q is its height.
    put = lambda u, v, q: (x - h * v, y + h * u, z0 + h * q)
    # Long stone-cut robes, gently fuller around the hem and shoulders.
    contour(c, put, [
        (0.00, 0.108, 0.150, -0.006),
        (0.035, 0.113, 0.146, 0.000),
        (0.10, 0.102, 0.135, -0.003),
        (0.20, 0.094, 0.118, -0.009),
        (0.33, 0.083, 0.102, -0.009),
        (0.43, 0.076, 0.093, -0.007),
        (0.52, 0.073, 0.095, -0.006),
        (0.62, 0.085, 0.115, -0.003),
        (0.71, 0.087, 0.139, -0.004),
        (0.76, 0.073, 0.137, -0.006),
        (0.80, 0.050, 0.084, -0.007),
        (0.83, 0.039, 0.045, -0.002),
    ], robe, folds=0.27, phase=variant * 1.9, mantle=1 if variant == 0 else -1)
    # Feet under the hem and a carved broad belt clasp.
    for s in (-1, 1):
        c.blob(*put(0.096, s * 0.063, 0.025), h * 0.045, robe, PLASTER,
               tall=0.55, rough=0.03, rings=4, sides=10, base=-0.7)
    contour(c, put, [(0.433, 0.090, 0.112, -0.007), (0.452, 0.095, 0.119, -0.007),
                     (0.471, 0.090, 0.112, -0.007)], stone * 0.91, steps=40)
    t = np.linspace(0, TAU, 25)
    c.surface(np.array([[put(u, r * math.cos(a), 0.452 + r * 0.78 * math.sin(a))
                         for a in t] for r, u in
                        [(0.027, 0.089), (0.025, 0.097), (0.019, 0.102), (0.001, 0.105)]]),
              stone, PLASTER, True)
    # Mantle carved as descending ridges over shoulders and down the back.
    for side in (-1, 1):
        for j in range(3):
            off = 0.014 * j
            c.tube([put(-0.015, side * (0.040 + off), 0.811),
                    put(-0.042, side * (0.077 + off), 0.765),
                    put(-0.070, side * (0.106 + off), 0.69 - 0.013 * j),
                    put(-0.099, side * (0.090 + off), 0.47 - 0.018 * j),
                    put(-0.108, side * (0.105 + off), 0.12)],
                   h * 0.010, stone * (0.94 - j * 0.015), PLASTER, 7, h * 0.006)
    # A worn collar and a carved clasp crown the integral mantle relief.
    contour(c, put, [(0.794, 0.052, 0.085, -0.006), (0.81, 0.050, 0.064, -0.006),
                     (0.818, 0.042, 0.050, -0.002)], stone * 0.96, steps=32)

    arms(c, put, h, stone)
    face(c, put, h, stone, variant)


def arms(c, put, h, color):
    """Neither king is mirrored. Both left palms are forward, both right hands grip axes."""
    # Upper arms, forearms and sleeves blend into the stone-cut drapery.
    c.tube([put(0.001, 0.119, 0.741), put(0.026, 0.158, 0.714),
            put(0.061, 0.195, 0.665), put(0.080, 0.208, 0.686),
            put(0.098, 0.218, 0.755), put(0.119, 0.219, 0.833)],
           h * 0.048, color, PLASTER, 18, h * 0.023)
    # A single joined, vertical palm with lightly separated fingers and thumb.
    # The thumb is towards the centre of the body (smaller v).
    palm = lambda u, v, q: put(u + 0.132, v + 0.219, q)
    contour(c, palm, [(0.815, 0.026, 0.021, -0.013), (0.849, 0.022, 0.035, 0.004),
                      (0.88, 0.018, 0.037, 0.009), (0.896, 0.016, 0.032, 0.009)],
            color, steps=28)
    for j, (v, top) in enumerate(zip((-0.025, -0.008, 0.009, 0.026), (0.953, 0.966, 0.963, 0.946))):
        r = h * 0.010
        c.tube([palm(0.009, v, 0.885), palm(0.007, v + 0.002, 0.924),
                palm(0.005, v + 0.003, top)], r, color, PLASTER, 9, r * 0.72)
        c.blob(*palm(0.005, v + 0.003, top), r * 0.76, color, PLASTER,
               tall=0.9, rough=0.02, rings=3, sides=8, base=-0.9)
    c.tube([palm(0.008, -0.027, 0.850), palm(0.020, -0.044, 0.875),
            palm(0.013, -0.048, 0.910)], h * 0.013, color, PLASTER, 10, h * 0.009)
    c.blob(*palm(0.013, -0.048, 0.910), h * 0.009, color, PLASTER,
           tall=0.8, rough=0.02, rings=3, sides=7, base=-0.9)
    c.tube([put(0, -0.118, 0.742), put(0.018, -0.164, 0.62),
            put(0.046, -0.177, 0.52), put(0.076, -0.174, 0.489),
            put(0.12, -0.188, 0.485)], h * 0.049, color, PLASTER, 18, h * 0.023)
    # The symbolic axe is carved in stone with the statue, not steel or a real weapon.
    c.tube([put(0.073, -0.185, 0.055), put(0.105, -0.188, 0.48),
            put(0.131, -0.191, 0.795)], h * 0.014, color * 0.94, PLASTER, 12)
    c.blob(*put(0.127, -0.188, 0.486), h * 0.033, color, PLASTER,
           tall=0.78, rough=0.035, rings=5, sides=12, base=-0.8)
    # Rounded blocks of fingers cushion the grip; broad knuckle grooves are subtle.
    for j in range(4):
        q = 0.468 + j * 0.014
        c.tube([put(0.145, -0.17, q), put(0.155, -0.19, q),
                put(0.139, -0.21, q)], h * 0.007, color * 0.98, PLASTER, 7)

    # A single, broad curved axe silhouette, made as a thick stone relief with bevelled edge.
    outline = [(-0.182, 0.686), (-0.229, 0.685), (-0.282, 0.666),
               (-0.29, 0.707), (-0.291, 0.749), (-0.275, 0.795),
               (-0.226, 0.770), (-0.182, 0.768)]
    front = [put(0.138, v, q) for v, q in outline]
    back = [put(0.107, v, q) for v, q in outline]
    # The edge is a taper; use convex triangles around its broad inner spine.
    middle_f, middle_b = put(0.145, -0.234, 0.731), put(0.100, -0.234, 0.731)
    for i in range(len(outline)):
        j = (i + 1) % len(outline)
        c.face([middle_f, front[j], front[i]], color, PLASTER)
        c.face([middle_b, back[i], back[j]], color * 0.93, PLASTER)
        c.quads([front[i], front[j], back[j], back[i]], color * 0.95, PLASTER)


def face(c, put, h, stone, variant):
    """A continuous hewn face with shallow sockets, brow, nose, mouth and worn helm."""
    theta = np.linspace(0, TAU, 53)
    co, si = np.cos(theta), np.sin(theta)
    front = smooth(0.15, 0.75, co)
    rows, shades = [], []
    profiles = np.array([(0.815, 0.030, 0.034, 0.003), (0.832, 0.039, 0.034, 0.009),
                         (0.850, 0.051, 0.045, 0.010), (0.871, 0.055, 0.052, 0.007),
                         (0.894, 0.055, 0.051, 0.006), (0.918, 0.048, 0.047, 0.003),
                         (0.941, 0.036, 0.036, -0.002)])
    bell = lambda x, centre, width: np.exp(-((x - centre) / width) ** 2)
    for q in np.linspace(profiles[0, 0], profiles[-1, 0], 41):
        deep, wide, offset = [np.interp(q, profiles[:, 0], profiles[:, j]) for j in (1, 2, 3)]
        v = wide * si
        u = offset + deep * co
        # A gently flattened, squared front instead of separate cartoon features.
        u += front * deep * 0.15 * (1 - co)
        eye = bell(q, 0.884, 0.0072) * bell(np.abs(v), 0.026, 0.014)
        brow = bell(q, 0.898 + 0.004 * bell(np.abs(v), 0.03, 0.013), 0.006) * bell(np.abs(v), 0.025, 0.023)
        cheek = bell(q, 0.872, 0.012) * bell(np.abs(v), 0.034, 0.012)
        nose = bell(q, 0.884, 0.026) * bell(v, 0, 0.009)
        tip = bell(q, 0.870, 0.008) * bell(v, 0, 0.012)
        nostril = bell(q, 0.863, 0.0035) * bell(np.abs(v), 0.009, 0.0045)
        lip_q = 0.850 - 0.004 * (np.abs(v) / 0.027) ** 2
        slit = bell(q, lip_q, 0.0024) * bell(v, 0, 0.026)
        lips = (bell(q, lip_q + 0.004, 0.0033) + bell(q, lip_q - 0.004, 0.0038)) * bell(v, 0, 0.022)
        chin = bell(q, 0.837, 0.007) * bell(v, 0, 0.028)
        beard = (0.7 if variant == 0 else 0.25) * bell(q, 0.830, 0.014) * bell(v, 0, 0.047)
        beard_cut = beard * (1 + 0.25 * np.sin(v * 680))
        u += front * (0.007 * brow - 0.0045 * eye + 0.008 * cheek + 0.010 * nose +
                      0.008 * tip - 0.002 * nostril - 0.0024 * slit + 0.0025 * lips +
                      0.005 * chin + 0.008 * beard_cut)
        # Slight weather-softening of the stone, with no painted eyes or hair.
        tint = 1 - front * (0.035 * eye + 0.025 * slit + 0.04 * beard)
        rows.append([put(a, b, q) for a, b in zip(u, v)])
        shades.append(tint[:, None] * stone)
    c.surface(np.array(rows), np.array(shades), PLASTER, True)

    # The helm meets the head in one cap; it extends down at the sides and back.
    # A low crowned band lies on the helmet, with only worn, blunt teeth.
    bottom = 0.869 + 0.048 * smooth(0.05, 0.8, co)
    rings = []
    for q, deep, wide, off in [(bottom, 0.059, 0.057, -0.004),
                               (0.926, 0.063, 0.061, -0.004),
                               (0.946, 0.055, 0.057, -0.005),
                               (0.965, 0.039, 0.042, -0.005),
                               (0.980, 0.001, 0.001, -0.005)]:
        rings.append([put(off + deep * a, wide * b, w) for a, b, w in
                      zip(co, si, np.broadcast_to(q, theta.shape))])
    c.surface(np.array(rings), stone * 0.94, PLASTER, True)

    crown_t = np.linspace(0, TAU, 49)
    teeth = 0.946 + 0.026 * (0.5 + 0.5 * np.cos(8 * crown_t)) ** 2
    teeth -= 0.009 * np.exp(-((crown_t - (1.0 + variant * 2.1)) / 0.20) ** 2)
    teeth[-1] = teeth[0]
    outer = lambda q: np.array([put(0.068 * math.cos(t) - 0.004, 0.066 * math.sin(t), z)
                                for t, z in zip(crown_t, np.broadcast_to(q, crown_t.shape))])
    inner = lambda q: np.array([put(0.058 * math.cos(t) - 0.004, 0.056 * math.sin(t), z)
                                for t, z in zip(crown_t, np.broadcast_to(q, crown_t.shape))])
    c.surface(np.stack([outer(0.928), outer(0.935), outer(teeth)]), stone, PLASTER, True)
    c.surface(np.stack([inner(teeth), inner(0.936)]), stone * 0.88, PLASTER, True)
    c.surface(np.stack([outer(teeth), inner(teeth)]), stone * 0.95, PLASTER, True)
    c.surface(np.stack([outer(0.929), outer(0.932), outer(0.936)]), stone * 0.88, PLASTER, True)


def weather_statue(c, first):
    """Small-scale weathered grey tints and subdued moss near the pedestals."""
    for k in range(first, len(c.parts)):
        p, n, uv, color, marks = c.parts[k]
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        wild = c.noise
        patina = 0.95 + 0.10 * wild(x, z, 11) + 0.07 * wild(y, z, 4.2)
        streak = smooth(0.15, 0.65, wild(x, z * 0.16, 6)) * smooth(74, 24, z) * 0.12
        tint = np.asarray(color) * (patina - streak)[..., None]
        moss = smooth(0.10, 0.7, wild(x, y, 5.5)) * smooth(18, 7, z) * 0.20
        tint = tint + (np.array((0.24, 0.28, 0.19)) - tint) * moss[..., None]
        c.parts[k] = (p, n, uv, np.clip(tint, 0, 1), marks)


def boats(c):
    # Three small craft in the northward view supply a human-scale reference.
    # No movie props: the light river boats are simple open wooden hulls.
    for x, y, a in [(-10, 41, -1.71), (8, 59, -1.63), (1, 75, -1.78)]:
        c.boat(x, y, WATER_LEVEL + 0.03, a, 5.4, color=(0.40, 0.30, 0.16), prow=0.10)
        for u in (-1.2, 0, 1.2):
            px, py = polar(u, a, x, y)
            c.box(px, py, a + math.pi / 2, 1.30, 0.22, 0.31, 0.40, OAK, TIMBER)
        # The seated travellers are intentionally small silhouettes, not portraits.
        for j, u in enumerate((-1.55, 0, 1.38)):
            px, py = polar(u, a, x, y)
            c.blob(px, py, 0.66, 0.23, (0.20 + j * 0.035, 0.19, 0.13),
                   PLASTER, tall=1.15, rough=0.03, rings=3, sides=7, base=-0.7)
            c.blob(px, py, 1.02, 0.15, (0.36, 0.29, 0.22), PLASTER,
                   tall=1.1, rough=0.02, rings=3, sides=7, base=-0.8)


def build():
    c = City(1248)
    landscape(c)
    with c.marked(WHOLE):
        for variant, (x, y, h) in enumerate(STATUES):
            first = len(c.parts)
            pedestal(c, x, y, h)
            standing_king(c, x, y, h, variant)
            weather_statue(c, first)
        boats(c)
    c.reach = 65
    return c
