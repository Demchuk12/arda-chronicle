"""Helm's Deep: the Hornburg on its rock, the Deeping Wall and the Dike.

The Two Towers, book III, chapter 7. A gorge between cliffs, a heel of rock with high walls
of ancient stone and a lofty tower, a wall twenty feet high across the gorge with a wide
culvert for the stream, a causeway up to the great gate, a trench and rampart across the
coomb, and the caves behind. Chapter 8 gives Gimli's words on the Glittering Caves: columns of white,
saffron and dawn-rose, curtains thin as frozen clouds, gems in the walls and still lakes that mirror them.
One hall of them stands apart, open at the top. Distances and plans are a reconstruction.
"""

import math

import numpy as np

from folk import FAIR, fellowship
from kit import *
from lamps import person
from war import far_orc, host_of, ladder, orc, ram, ranks, warrior

SCALE = 2.2
# The Hornburg on its rock, against the sizes in which its parts are given.
BURG = 1.35
ROCK_TOP = 42.0
AXIS = math.radians(138)
UX, UY = math.cos(AXIS), math.sin(AXIS)
HORN = (50 * SCALE, 38 * SCALE)
STONE_ = (0.35, 0.325, 0.28)
ROCK_TONE = (0.22, 0.225, 0.215)
RIVER_WIDTH = 6.2
WALL_TOP = 13.4
CAVE = (2600.0, 0.0)
FOLK = ((0.38, 0.30, 0.17), (0.13, 0.25, 0.12), (0.30, 0.17, 0.09), (0.46, 0.42, 0.32), (0.36, 0.12, 0.07))


def rim(a):
    """The wall follows the heel of rock: long towards the coomb, pinched beside the Deep."""
    b = np.asarray(a) - AXIS
    return 47 + 9 * np.cos(2 * (b + 0.5)) + 3.4 * np.cos(3 * b + 1.1) + 1.6 * np.cos(5 * b)


def at(p, q):
    """From gorge coordinates: `p` out of the gorge, `q` towards the Hornburg's cliff."""
    return p * UX + q * UY, p * UY - q * UX


# Where the causeway reaches the floor of the coomb.
FOOT = polar(123 * BURG, AXIS - 0.42 - 0.55, *at(*HORN))


def stream_line():
    # No double-back at the head of the gorge; the joined reaches drain steadily
    # towards the coomb, and the last one continues into the distant valley.
    return spline([at(p * SCALE, q * SCALE) for p, q in ((-132, 6), (-110, -8), (-60, 6), (-10, -10), (32, -16), (70, -14), (104, 10), (140, 4), (190, 14), (260, 6), (420, 40), (640, 10))], 5)


def water_level(u):
    u = np.asarray(u, float)
    return 9.2 - 0.012 * (u + 200) - 4.2 * smooth(-200, 160, u)


def valley_plan(noise):
    stream = stream_line()
    # Near a mile from end to end, two furlongs below the Gate.
    dike = np.array([at(490 + 45 * math.cos(q / 330), q) for q in range(-780, 781, 12)])
    trench = np.array([at(512 + 45 * math.cos(q / 330), q) for q in range(-780, 781, 12)])
    road = spline([at(p, q) for p, q in ((1500, 90), (1100, 40), (800, 78), (600, 62), (530, 58), (440, 70), (330, 130), (260, 190))] + [FOOT], 6)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        u, v = x * UX + y * UY, x * UY - y * UX
        half = SCALE * (33 + 8 * np.sin(u / 60)) + 1.15 * np.clip(u - 60, 0, 470) * 1.35 + 34 * smooth(-160, -230, u) * smooth(-325, -280, u)
        # The steep valley walls retain the narrow Deep, but their base is a
        # talus apron, then exposed rock ledges, and finally broad mountain ribs.
        # Large coherent folds follow the gorge rather than a fine noisy cliff.
        fold = 24 * noise(u, v * 0.39, 130) + 10 * noise(u + 110, v * 0.5, 52)
        over = np.abs(v) + fold - half
        wild = noise.broken(u * 0.85, v * 0.54, 150, 4)
        talus = 15 * smooth(-13, 36, over)
        face = smooth(13, 43, over) * (78 + 21 * noise(u, v, 105))
        ribs = np.maximum(0, over - 35) * (0.38 + 0.46 * wild)
        ledges = 8.5 * np.sin(over / 12 + 0.7 * noise(u, v, 44)) * smooth(35, 100, over)
        folds = 18 * noise(u * 0.9, v * 0.55, 62) * smooth(32, 125, over)
        cliff = talus + face + ribs + ledges + folds
        # Preserve the rear rock-face at the cave entrances.
        back = -u - 296 + 9 * noise(x, y, 64)
        rear = 12 * smooth(-18, 12, back) + smooth(0, 30, back) * (64 + 12 * noise(u, v, 80))
        rear += np.maximum(0, back - 25) * (0.56 + 0.30 * wild)
        cliff = np.maximum(cliff, rear)
        cliff *= smooth(1230, 690, u + 80 * noise(x, y, 210))
        floor = 2.0 * noise.soft(x, y, 80) + 9 * smooth(190, -110, u) - 0.008 * np.maximum(0, u - 200)
        hx, hy = at(*HORN)
        angle = np.arctan2(y - hy, x - hx)
        r = np.hypot(x - hx, y - hy) * 50 / BURG / rim(angle)
        # Hornrock is a connected rock spur, not a round pedestal. Its lower
        # shoulder tapers towards the coomb, with terraced ledges and irregular
        # talus beneath the actual masonry line.
        notch = (2.6*np.sin(3*angle+0.8) + 2.4*noise(x,y,25)) * smooth(51, 63, r)
        crown = 0.78 * smooth(67, 51, r + notch)
        shoulder = 0.22 * smooth(99, 57, r + 4 * noise(x + 30, y, 48))
        shelf = 2.8 * np.sin(r / 3.7 + 1.8 * noise(x, y, 28)) * smooth(51, 62, r) * smooth(92, 70, r)
        rock = np.minimum(ROCK_TOP, floor + (ROCK_TOP-floor) * (crown+shoulder) + shelf)
        # The spur connects broadly to the north side without separating the
        # fortress from the mountain behind it.
        spur = smooth(68, 18, np.abs(u - HORN[0] + 28) + 5 * noise(x, y, 32)) * smooth(HORN[1] - 4, HORN[1] + 58, v) * 58
        cliff_contact = smooth(59, 101, r)
        spur_contact = smooth(59, 90, r)
        z = np.maximum(np.maximum(floor + cliff * cliff_contact, rock), np.minimum(spur, 78) * spur_contact)
        water, _ = gap(x, y, stream)
        bank, _ = gap(x, y, dike)
        ditch, _ = gap(x, y, trench)
        way, _ = gap(x, y, road)
        common_breach = np.maximum(smooth(3, -14, v), smooth(65, 82, v))
        breach = common_breach * smooth(12, 20, water) * smooth(9, 15, way)
        open_ = 1 - smooth(2, 14, cliff)
        z = z + (9 * np.exp(-((bank / 15) ** 2)) - 5 * np.exp(-((ditch / 12) ** 2))) * breach * open_
        # Use a monotone longitudinal grade, a wide enough carved bed to be
        # represented in the 7 m mesh, and gently sloping gravel banks.
        level = water_level(u)
        bed_half = 6.3 + 23 * smooth(720, 1050, u)
        z = carve(z, water, np.minimum(z, level - 2.1), bed_half, 10 + 10 * smooth(720, 1050, u))
        return np.where(r < 51, ROCK_TOP, z)

    def extra(x, y, z, slope):
        water, _ = gap(x, y, stream)
        way, _ = gap(x, y, road)
        yield smooth(15, 5, water), (0.22, 0.215, 0.185), GRASS
        yield smooth(34, 20, gap(x, y, dike)[0]) * (z < 40), (0.15, 0.175, 0.06), GRASS
        yield 0.95 * smooth(8, 3, way) * smooth(0.9, 0.4, slope), (0.24, 0.17, 0.095), GRASS
        u, v = x * UX + y * UY, x * UY - y * UX
        # Local weathered rock and layered lower slopes, with grass only where
        # the slope will actually support it.
        strata = 0.5 + 0.5 * np.sin(z / 8 + u / 170 + 0.7 * noise(u, v, 52))
        shale = smooth(0.45, 0.72, slope) * (0.25 + 0.50 * strata) * smooth(11, 28, z)
        yield shale, (0.15, 0.17, 0.17), ROCK
        hx, hy = at(*HORN)
        r = np.hypot(x-hx, y-hy) * 50 / BURG / rim(np.arctan2(y-hy, x-hx))
        dark_spur = smooth(49, 54, r) * smooth(100, 74, r) * smooth(9, 19, z) * (0.45 + 0.55*smooth(0.27, 0.65, slope))
        turf = smooth(0.42, 0.21, slope) * smooth(3, 15, z) * smooth(140, 75, z)
        yield turf * smooth(-0.35, 0.38, noise(x, y, 64)), (0.155, 0.175, 0.085), GRASS
        wet = smooth(35, 14, water) * smooth(0.4, 0.16, slope) * (1 - smooth(10, 19, z))
        yield wet * 0.55, (0.125, 0.16, 0.085), GRASS
        # Rock bands remain visible across the long White Mountain slopes;
        # grass fills sheltered shelves without staining all the cliff faces.
        outcrop = smooth(25, 65, z) * smooth(0.15, 0.42, slope)
        outcrop *= 0.4 + 0.6 * smooth(-0.4, 0.38, noise(u, v*0.65, 57) + 0.38*strata)
        yield outcrop, (0.235, 0.23, 0.212), ROCK
        yield dark_spur, (0.105, 0.115, 0.11), ROCK

    return stream, road, dike, trench, height, extra


def terrain_grid():
    """Denser near the wall and channel; retain coarse distant land."""
    xs = np.concatenate([np.arange(-1700, -960, 36), np.arange(-950, -290, 10.5), np.arange(-285, 341, 5.5), np.arange(370, 1200, 36)])
    ys = np.concatenate([np.arange(-1250, -360, 36), np.arange(-345, 341, 5.5), np.arange(350, 960, 10.5), np.arange(990, 1700, 36)])
    return xs, ys


def build():
    c = City(3019)
    noise = c.noise
    stream, road, dike, trench, height, extra = valley_plan(noise)
    xs, ys = terrain_grid()
    c.ground(xs, ys, height, c.land((0.145, 0.165, 0.075), ROCK_TONE, snow=420, extra=extra, steep=(0.47, 0.82)))
    c.at = lambda x, y: float(mesh_height(c, x, y))
    level = water_level(stream @ np.array((UX, UY)))
    width = RIVER_WIDTH * (1 + 0.13 * noise(stream[:, 0], stream[:, 1], 36))
    c.river(np.column_stack([stream, level]), width, color=(0.048, 0.085, 0.090))
    earth_track(c, road)
    deeping(c, stream)
    with c.grown(*at(*HORN), ROCK_TOP, BURG):
        way = hornburg(c)
    caves(c)
    aglarond(c)
    defences(c, dike, stream, road)
    siege(c, way, stream, road)

    # Vectorized scalar distances for the many repeated population queries.
    stream_dist, road_dist, dike_dist = (nearest([line]) for line in (stream, road, dike))
    # Tents, wagons and folds of the Westfold folk in the gorge.
    for _ in range(460):
        u, v = c.rng.uniform(-270, 60), c.rng.uniform(-60, 60)
        x, y = at(u, v)
        if stream_dist(x, y) < 10 or c.at(x, y) > 13 or c.rng.random() < 0.55:
            continue
        z, a = c.at(x, y), c.rng.uniform(0, TAU)
        pick = c.rng.random()
        if pick < 0.55:
            c.house(x, y, a, c.rng.uniform(4, 6), 3.4, z, 0.4, 2.3, np.asarray((0.44, 0.38, 0.27)) * c.rng.uniform(0.7, 1.2), (0.4, 0.35, 0.26), PLASTER, PLASTER, windows=False, door=False, chimney=0, eaves=0.1, sunk=0.5)
        else:
            c.box(x, y, a, 3.4, 1.7, z + 0.7, z + 1.5, np.asarray(OAK) * 1.6, TIMBER)
            for p in (-1, 1):
                for q in (-1, 1):
                    c.box(*polar(q * 1.0, a + math.pi / 2, *polar(p * 1.1, a, x, y)), a, 1.0, 0.16, z, z + 1.0, OAK, TIMBER)
    for p, q in ((380, -165), (420, -230), (360, -260), (400, 300), (440, 240), (350, 330), (640, -190), (690, -240), (660, 220), (720, 300), (610, 330)):
        x, y = at(p, q)
        c.house(x, y, c.rng.uniform(0, 3), 13, 8, c.at(x, y), 3, 4.6, (0.28, 0.21, 0.11), np.asarray(OAK) * 1.6, TIMBER, THATCH, storeys=1, arched=False, eaves=0.8)
    clear = lambda x, y: stream_dist(x, y) > 9 and road_dist(x, y) > 8 and math.hypot(x * UX + y * UY - HORN[0], x * 0.669 + y * 0.743 - HORN[1]) > 104 and (c.at(x, y) > 60 or x * UX + y * UY > 300) and dike_dist(x, y) > 20
    c.spread(1930, (-1050, 420, -420, 1050), lambda x, y: clear(x, y) and noise(x, y, 60) > -0.2, (3.4, 7), 0.75)
    c.spread(620, (-1000, -150, 150, 950), lambda x, y: clear(x, y) and c.at(x, y) < 24 and noise(x, y, 44) > 0.1, (4, 7), 0.2)
    scree(c, stream, road, dike)
    c.reach = 18
    return c


def mesh_height(city, x, y):
    """Ground contact at the actual triangles of City.surface, not a bilinear quad."""
    xs, ys, z = city.bed
    x, y = np.broadcast_arrays(np.clip(x, xs[0], xs[-1]), np.clip(y, ys[0], ys[-1]))
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2)
    u, v = (x - xs[i]) / (xs[i+1] - xs[i]), (y - ys[j]) / (ys[j+1] - ys[j])
    a, b, c, d = z[j, i], z[j, i+1], z[j+1, i], z[j+1, i+1]
    return np.where(u >= v, a + (b-a)*u + (d-b)*v, a + (d-c)*u + (c-a)*v)


def earth_track(c, road):
    """Dirt track follows the detailed terrain towards the paved causeway."""
    path = dense(road, 1.8)
    d = np.gradient(path, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    side = np.stack([-d[:, 1], d[:, 0]], 1)
    # Dirt and two wheel ruts; GRASS avoids the shared material's field pattern.
    for off, w, tone in ((0, 4.8, (0.23, 0.169, 0.105)), (-1.5, 0.65, (0.17, 0.12, 0.073)), (1.5, 0.65, (0.17, 0.12, 0.073))):
        centre = path + off * side
        rows = []
        for edge in np.linspace(-w/2, w/2, 3):
            q = centre + edge * side
            h = mesh_height(c, q[:, 0], q[:, 1]) + (0.13 if off else 0.09)
            rows.append(np.column_stack([q, h]))
        with c.spare(off != 0):
            c.surface(np.stack(rows)[::-1], tone, GRASS)


def scree(c, stream, road, dike):
    """Weathered blocks at the real base of the cliff; spare finer rubble."""
    rng = np.random.default_rng(982)
    distances = tuple(nearest([line]) for line in (stream, road, dike))
    wall_dist = nearest([deeping_line()[0]])
    for _ in range(420):
        p, q = rng.uniform(-260, 630), rng.uniform(-480, 480)
        x, y = at(p, q)
        z = c.at(x, y)
        slope = math.hypot(c.at(x+3, y)-c.at(x-3, y), c.at(x, y+3)-c.at(x, y-3))/6
        if not (12 < z < 90 and 0.22 < slope < 1.35):
            continue
        if min(distance(x, y) for distance in distances) < 18:
            continue
        if math.dist((x, y), at(*HORN)) < 104 or wall_dist(x, y) < 15:
            continue
        r = rng.uniform(0.8, 3.8)
        with c.spare(r < 2.2):
            c.blob(x, y, z - 0.2*r, r, c.tint(ROCK_TONE, 0.16), ROCK, rng.uniform(0.55, 0.95), 0.26, 3, 6, base=-0.45)


def deeping_line():
    """The course of the Deeping Wall and, at every point, the way that its outer face looks."""
    line = spline([at(p * SCALE, q * SCALE) for p, q in ((40, 16), (36, 4), (32, -14), (32, -34), (36, -58))], 4)
    side = np.gradient(line, axis=0)
    side = np.stack([side[:, 1], -side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
    return line, side * np.sign(side @ np.array((UX, UY)))[:, None]


def wall_opening(stream):
    """Locate the culvert precisely at the stream/wall intersection."""
    line, side = deeping_line()
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    dense_run = np.arange(0, run[-1], 0.1)
    sampled = np.column_stack([np.interp(dense_run, run, line[:, k]) for k in (0, 1)])
    idx = int(np.argmin(gap(sampled[:, 0], sampled[:, 1], stream)[0]))
    centre, middle = sampled[idx], dense_run[idx]
    # Cut a 13 m span and keep both masonry ends independently attached.
    ends = [np.array([np.interp(middle+t, run, line[:, k]) for k in (0, 1)]) for t in (-6.6, 6.6)]
    lo, hi = np.vstack([line[run < middle-6.6], ends[0]]), np.vstack([ends[1], line[run > middle+6.6]])
    tangent = ends[1]-ends[0]
    face = math.atan2(-tangent[0], tangent[1])
    return lo, hi, centre, face


def deeping(c, stream):
    line, side = deeping_line()
    lo, hi, centre, face = wall_opening(stream)
    c.wall(lo, -4, WALL_TOP, 8.5, STONE_, merlons=2.9, tall=1.5, batter=0.09, both=False)
    c.wall(hi, -4, WALL_TOP, 8.5, STONE_, merlons=2.9, tall=1.5, batter=0.09, both=False)
    x, y = centre
    base = water_level(x*UX+y*UY) - 1.9
    # A continuous genuine vaulted opening, not a painted black window.
    c.arch(x, y, face, 8.0, 6.0, 9.2, 13.8, WALL_TOP-base, base, STONE_, sides=14)
    c.wall([lo[-1], hi[0]], WALL_TOP-0.22, WALL_TOP, 8.5, STONE_, merlons=2.9, tall=1.5, batter=0, both=False)
    # Iron bars sit inside the opening, so the water passes beneath them.
    for t in (-3.0, -2.0, -1.0, 0, 1.0, 2.0, 3.0):
        h = 2.0 + math.sqrt(16-t*t)
        px, py = polar(t, face+math.pi/2, x, y)
        c.box(px, py, face, 0.18, 0.16, base+0.2, base+h-0.05, (0.065, 0.065, 0.058), METAL)
    px, py = polar(0.35, face, x, y)
    c.box(px, py, face, 0.16, 7.7, base+2.2, base+2.38, (0.065, 0.065, 0.058), METAL)
    # The parapet leans out over the smooth face like a sea-delved cliff.
    row = lambda out, h: np.column_stack([line + side * out, np.full(len(line), h)])
    lip = np.stack([row(4.1, 8.8), row(5.1, 10.9), row(5.5, 12.6), row(5.5, 14.4), row(4.6, 14.4)])
    c.surface(lip if (line[-1] - line[0])[1] < 0 else lip[:, ::-1], STONE_, ASHLAR, flat=True)
    # Stairs go down to the Deep behind the wall.
    for q in (-4, -26):
        x, y = at(29.2 * SCALE, q * SCALE)
        c.stairs(*polar(-15, AXIS - math.pi / 2, x, y), AXIS - math.pi / 2, 3, c.at(x, y), 13.4, 26, STONE_, 30)
    for k, q in enumerate((-32, -52)):
        x, y = at(32.5 * SCALE, q * SCALE)
        c.tower(x, y, -3, 5.4, 21.5, STONE_, sides=14)
        c.banner(x, y, 18.5, 8, (0.09, 0.22, 0.09), AXIS - 1.2, 5)


def hornburg(c):
    x, y = at(*HORN)
    z = ROCK_TOP
    edge = lambda a, out=0.0: polar(float(rim(a)) + out, a, x, y)
    turns = np.linspace(0, TAU, 97)
    gate = AXIS - 0.42
    # The curtain meets the gatehouse on both sides, rather than closing the
    # actual entrance behind a decorative arch.
    gate_turns = np.linspace(gate+0.155, gate+TAU-0.155, 95)
    curtain = np.array([edge(a) for a in gate_turns])
    foundation = np.array([min(z-17, c.at(*edge(a, 5.0))-2.0, c.at(*edge(a, 3.0))-2.0) for a in gate_turns])
    c.wall(curtain, foundation, z + 10.5, 5, STONE_, batter=0.075, merlons=3.0, tall=1.4)
    # Towers differ in girth and height; two stout ones hold the gate.
    for turn, r, h in ((-0.24, 6.6, 37), (0.24, 6.6, 37), (0.95, 5.2, 32), (1.62, 7.4, 41), (2.5, 5.2, 31), (3.5, 6.2, 34), (4.3, 5.0, 31), (5.15, 7.0, 36)):
        tx, ty = edge(gate + turn)
        toe = min(z-24, min(c.at(*polar(r*1.3, a, tx, ty))-1.5 for a in np.linspace(0, TAU, 12, endpoint=False)))
        c.tower(tx, ty, z-18, r, h, STONE_, sides=16, windows=3)
        c.lathe(tx, ty, [(r * 1.5, toe), (r * 1.12, z-12)], STONE_, ASHLAR, 16)
    for k in range(26):
        # Buttresses grow out of the rock between them.
        a = gate + 0.42 + k * (TAU - 0.84) / 25
        q = edge(a, 2.6)
        c.box(*q, a, 2.6, 2.2, min(z-20, c.at(*edge(a, 5.0))-2), z + 5, STONE_, ASHLAR, taper=0.72)
    g = edge(gate, 1)
    # The great gate at the head of the causeway.
    c.arch(*g, gate, 5.6, 8, 11, 15, 16.5, z, STONE_, sides=14)
    c.box(*g, gate, 13.0, 6.0, z-1.4, z+0.045, (0.25, 0.245, 0.22), PAVING)
    # A darker dressed-stone surround and timber leaf are integrated with the
    # gatehouse arch. Keep the visual join at the top of the causeway exact.
    front = polar(5.14, gate, *g)
    for i in range(14):
        off = (i-6.5) * 5.54/14
        top_h = 5.19 + math.sqrt(max(0, 2.8**2 - (abs(off)+0.19)**2))
        px, py = polar(off, gate+math.pi/2, *front)
        tint = np.asarray((0.16, 0.103, 0.056)) * (0.84+0.12*math.sin(i*3.8)+0.08*(i%2))
        c.box(px, py, gate, 0.24, 0.386, z+0.05, z+top_h-0.025, tint, TIMBER)
    # Ironwork and dressings signal the human scale of the oversized gate.
    for h in (1.4, 4.0):
        for leaf in (-1, 1):
            px, py = polar(leaf*1.405, gate+math.pi/2, *polar(0.14, gate, *front))
            c.box(px, py, gate, 0.08, 2.58, z+h, z+h+0.21, (0.070, 0.069, 0.061), METAL)
    for leaf in (-1, 1):
        px, py = polar(leaf*0.37, gate+math.pi/2, *polar(0.19, gate, *front))
        c.box(px, py, gate, 0.16, 0.12, z+2.24, z+2.65, (0.07, 0.07, 0.064), METAL)
    c.wall([polar(d, gate - math.pi / 2, *polar(5, gate, *g)) for d in (7, -7)], z + 16, z + 16.6, 1.2, STONE_, merlons=2.4, batter=0)
    # The causeway turns down along the rock to the coomb.
    top = polar(5.6, gate, *g)
    line = spline([top, polar(16, gate - 0.02, *g), polar(84, gate - 0.24, x, y), polar(101, gate - 0.42, x, y), polar(123, gate - 0.55, x, y)], 3)
    n = len(line)
    level = np.interp(np.linspace(0, 1, n), [0, 0.12, 1], [z, z - 0.5, c.at(*line[-1]) + 0.3])
    side = np.gradient(line, axis=0)
    side = np.stack([-side[:, 1], side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
    for s in (-1, 1):
        kerb = line + side * s * 4.6
        order = slice(None) if s < 0 else slice(None, None, -1)
        base = np.array([c.at(*point)-2.0 for point in kerb])
        base = np.minimum(base, level-1.0)
        c.wall(kerb[order], base[order], level[order], 1.15, STONE_, merlons=0, batter=0.055, course=False)
    c.surface(np.stack([np.column_stack([line - side * 4.4, level]), np.column_stack([line + side * 4.4, level])]), (0.27, 0.25, 0.22), PAVING)
    # The court, with stables, a smithy and barracks leaning on the wall.
    c.quads(np.array([[(*edge(a, -1), z + 0.05), (*edge(b, -1), z + 0.05), (x, y, z + 0.05), (x, y, z + 0.05)] for a, b in zip(turns, turns[1:])]), (0.27, 0.25, 0.22), PAVING)
    for k in range(13):
        a = gate + 0.42 + k * (TAU - 0.84) / 12
        roof, wide = (((0.28, 0.21, 0.11), 7.0), (SLATE, 7.5))[k % 2]
        c.house(*edge(a, -7.4), a + math.pi / 2, c.rng.uniform(11, 15), wide, z, 4.4, 3.8, roof, (0.36, 0.34, 0.30), ASHLAR, THATCH if k % 2 == 0 else TILES, hip=0.8 if k % 3 == 0 else 0, sides=(0, 2), arched=False)
    for _ in range(40):
        # Carts, barrels and stacked spears of the garrison.
        q = polar(c.rng.uniform(24, 34), gate + c.rng.uniform(-2.6, 2.6), x, y)
        if c.rng.random() < 0.6:
            c.lathe(*q, [(0.42, z), (0.52, z + 0.6), (0.42, z + 1.2), (0, z + 1.2)], (0.20, 0.13, 0.07), TIMBER, 8)
        else:
            c.box(*q, c.rng.uniform(0, 3), 2.6, 1.4, z + 0.5, z + 1.2, (0.20, 0.13, 0.07), TIMBER)
    keep(c, x, y, z, gate)
    # A long stair climbs from the Deep to the rear gate.
    a = AXIS + math.pi - 0.62
    c.window(*edge(a, 2.8), z, a, 3, 4.5, color=OAK, frame=0.4, out=1.0)
    foot = edge(a, 42)
    c.stairs(*foot, a + math.pi, 4.6, c.at(*foot), z, 39, STONE_, 60)
    # The postern in an angle of the wall, over a narrow ledge above the gate road.
    a = gate + 0.62
    c.window(*edge(a, 2.9), z, a, 1.8, 3.0, color=OAK, frame=0.35, out=1.0)
    c.wall(np.array([edge(gate + t, 6.2) for t in np.linspace(0.3, 0.72, 9)]), z - 14, z, 3.4, STONE_, merlons=0, batter=0.08)
    # The causeway in true measures, for those who fight on it.
    return np.array([x, y]) + (line - (x, y)) * BURG, z + (level - z) * BURG


def siege(c, way, stream, road):
    """The host of Isengard before the walls, and the men of the Westfold on them."""
    rng = np.random.default_rng(373)
    out = AXIS
    line, side = deeping_line()
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    along = lambda s, o: tuple(np.interp(s, run, line[:, k] + side[:, k] * o) for k in (0, 1))
    greens = ((0.10, 0.20, 0.09), (0.28, 0.21, 0.11), (0.20, 0.17, 0.12), (0.14, 0.17, 0.20))
    gold = (0.48, 0.39, 0.20)
    # The rampart is held by men of all ages; archers stand between the spears.
    for k, s in enumerate(np.arange(4, run[-1] - 6, 1.55)):
        x, y = along(s, 2.6)
        with c.spare(k % 3 == 1):
            warrior(c, x, y, 13.4, out, rng, greens[k % 4], helm=gold if k % 3 else (0.40, 0.42, 0.45), bears=("spear", "bow", "spear", "sword")[k % 4])
        if k % 3 == 0:
            q = along(s + rng.uniform(-1, 1), -1.4)
            warrior(c, *q, 13.4, out + rng.normal(0, 0.4), rng, greens[(k // 3) % 4], helm=gold, bears="bow")
    mid = run[-1] * 0.45
    fellowship(c, [(*along(mid, 0.6), out), None, (*along(mid + 3.4, 0.8), out), (*along(mid + 6.2, 0.5), out)], rng, 13.4)
    warrior(c, *along(mid - 2.6, 0.7), 13.4, out, rng, (0.36, 0.33, 0.24), 1.95, helm=(0.60, 0.60, 0.56), bears="sword")
    hx, hy = at(*HORN)
    gate = AXIS - 0.42
    for k, t in enumerate(np.linspace(-1.5, 1.9, 74)):
        # On the wall of the Hornburg, over the gate road.
        q = polar(float(rim(gate + t)) * BURG + 1.6, gate + t, hx, hy)
        if abs(t) > 0.13:
            with c.spare(k % 3 == 1):
                warrior(c, *q, ROCK_TOP + 10.5 * BURG, gate + t, rng, greens[k % 4], helm=gold, bears=("bow", "spear")[k % 2])
    # Ladders go up by the score, and most of them are cast down again.
    for k, s in enumerate(np.linspace(9, run[-1] - 14, 15)):
        if abs(s - run[-1] * 0.52) < 5:
            continue
        foot, top = along(s + rng.uniform(-1.5, 1.5), 13.5 + rng.uniform(-1, 1)), along(s, 5.8)
        if k % 5 == 3:
            # One lies broken before the wall.
            q = along(s + 5, 17)
            ladder(c, (*foot, c.at(*foot) + 0.4), (*q, c.at(*q) + 0.6), rng, 0)
        else:
            ladder(c, (*foot, c.at(*foot)), (*top, 15.4), rng, 5)
    # Two great trunks go up the causeway to the gate under a roof of shields.
    line_, level = way
    length = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line_, axis=0).T))])
    ram(c, line_, level, 7, 12, rng)
    ram(c, line_, level, 24, 12, rng)
    for s in np.arange(40, length[-1], 1.5):
        x, y, z = (np.interp(s, length, v) for v in (line_[:, 0], line_[:, 1], level))
        k = min(int(np.searchsorted(length, s)), len(line_) - 1)
        a = math.atan2(*(line_[k - 1] - line_[k])[::-1])
        for v in (-3.2, -1.6, 0, 1.6, 3.2):
            if rng.random() < 0.8:
                q = polar(v + rng.normal(0, 0.2), a + math.pi / 2, x, y)
                with c.spare(rng.random() < 0.6):
                    orc(c, *q, z, a, rng, "torch" if rng.random() < 0.05 else ("blade", "pike")[int(v > 0)])
    # Regiment after regiment comes up the coomb from the Dike, and wild men of Dunland run between them.
    steep = lambda x, y: math.hypot(c.at(x + 2, y) - c.at(x - 2, y), c.at(x, y + 2) - c.at(x, y - 2)) / 4
    stream_dist, way_dist = nearest([stream]), nearest([line_])
    clear = lambda x, y: stream_dist(x, y) > 9 and way_dist(x, y) > 7 and c.at(x, y) < 24 and steep(x, y) < 0.55
    spots = []
    for u, v, wide, deep, near in ((93, -44, 30, 17, 1), (95, -86, 24, 16, 1), (97, 12, 20, 16, 1), (126, -84, 26, 14, 1), (130, 30, 26, 16, 1), (126, -34, 24, 14, 1), (168, 66, 18, 10, 1)):
        spots += [(*q, near) for q in ranks(rng, *at(u, v), out + math.pi, wide, deep, 1.55, 0.9, 0.4)]
    for i, u in enumerate((172, 204, 236, 268, 300, 332)):
        # Like a field of dark corn, tossed by a storm.
        for v in np.arange(-190 + 13 * (i % 2), 230, 48):
            x, y = at(u + rng.normal(0, 3), v + rng.normal(0, 3))
            if i == 0 and v > 40 or c.at(x, y) > 24:
                continue
            spots += [(*q, 0) for q in ranks(rng, x, y, out + math.pi, 24, 13, 1.75, 0.94, 0.16)]
            if rng.random() < 0.6:
                q = polar(3, out + math.pi, x, y)
                c.banner(*q, c.at(*q), 7.5, (0.030, 0.028, 0.030), 0.6, 3.6)
                c.blob(*polar(1.6, 0.6, *q), c.at(*q) + 6.4, 0.42, (0.62, 0.61, 0.57), PLASTER, 1.2, 0, 3, 6, base=-1)
    for u in (556, 600, 644, 700, 760):
        x, y = at(u, float(np.interp(u, (530, 600, 800), (58, 62, 78))))
        spots += [(*q, 0) for q in ranks(rng, x, y, out + math.pi, 7, 18, 1.75, 0.94, 0.16)]
    spots = [p for p in spots if clear(*p[:2])]
    def set_(k, x, y, a, near):
        if near and rng.random() < 0.18:
            person(c, x, y, c.at(x, y), a, 1.8, c.tint((0.22, 0.15, 0.09), 0.3), (0.05, 0.04, 0.03))
        elif near or rng.random() < 0.03:
            orc(c, x, y, c.at(x, y), a, rng, "torch" if rng.random() < (0.05 if near else 0.6) else "blade" if near and rng.random() < 0.6 else "pike")
        else:
            far_orc(c, x, y, c.at(x, y), a, rng)
    host_of(c, spots, set_)
    for p, q in ((380, -165), (420, -230), (400, 300), (440, 240), (640, -190), (660, 220)):
        # Burning as they come, rick, cot and tree.
        x, y = at(p, q)
        z = c.at(x, y)
        for _ in range(5):
            f = (x + rng.uniform(-5, 5), y + rng.uniform(-3, 3))
            c.flame(*f, z + 3.4, rng.uniform(2.6, 4.6), 3, 0.35)
        t = np.linspace(0, 1, 9)
        c.smoke(np.column_stack([x + 46 * t ** 1.5, y + 16 * t, z + 8 + 74 * t]), 3 + 12 * t, tone=(0.075, 0.068, 0.062), dense=0.35, each=4)


def caves(c):
    """Dark mouths of the Glittering Caves at the head of the gorge."""
    face = AXIS
    for p, q, w, h in ((-296, 0, 24, 19), (-268, 52, 13, 11), (-270, -56, 15, 13)):
        x, y = at(p, q)
        d = face - math.atan2(q, 260) * 0.9
        z = c.at(*polar(12, d, x, y)) - 1
        # The mouth stands in a jambs of fallen rock.
        c.window(*polar(3, d, x, y), z, d, w, h, color=(0.006, 0.006, 0.008), frame=0.0)
        for k in range(26):
            t = math.pi * k / 25
            u = polar(w * 0.56 * math.cos(t), d + math.pi / 2, *polar(2, d, x, y))
            r = c.rng.uniform(2.2, 4.4) * h / 15
            c.boulder(*u, r, z + max(0.4, (h - w / 2) * min(1, 3 * math.sin(t)) + w * 0.52 * math.sin(t)), (0.27, 0.26, 0.235))
        for _ in range(7):
            u = polar(c.rng.uniform(-w / 2, w / 2) * 0.8, d + math.pi / 2, *polar(3.6, d, x, y))
            c.lathe(*u, [(0.03, z + h * 0.6), (0.6, z + h * 0.92)], (0.42, 0.40, 0.44), ROCK, 6)


def keep(c, x, y, z, gate):
    """The upper ward on its terrace, the king's hall and the lofty tower where the horn of Helm is blown."""
    a = gate
    put = lambda u, v: polar(v, a + math.pi / 2, *polar(u, a, x, y))
    ward = [put(15, -17), put(18, -9), put(18, 9), put(15, 17), put(-14, 21), put(-25, 13), put(-25, -13), put(-14, -21)]
    up = z + 5
    c.prism(ward, z - 1, up, STONE_, ASHLAR, top_color=(0.27, 0.25, 0.22), top_kind=PAVING, taper=0.985)
    line = np.array(ward + ward[:1])
    c.wall(line, z - 1, up + 9, 2.8, STONE_, batter=0.05, merlons=2.5, tall=1.2, closed=True)
    for k, (u, v) in enumerate(((16, 17), (16, -17), (-14, 21), (-14, -21))):
        c.tower(*put(u, v), z - 1, 4.2 if k < 2 else 3.6, 23 if k < 2 else 19, STONE_, sides=12, windows=2)
    c.arch(*put(18.6, 0), a, 4, 6, 6.5, 10, 13, up, STONE_, door=OAK)
    c.stairs(*put(32, 0), a + math.pi, 7, z, up, 12.6, STONE_, 14)
    for v in (-4.4, 4.4):
        c.box(*put(25.5, v), a, 13, 1.2, z - 1, up + 0.6, STONE_, ASHLAR)
    # The hall with buttresses, tall windows and a steep roof.
    c.house(*put(-1, -8), a, 27, 12, up, 11, 8.5, SLATE, (0.38, 0.35, 0.30), ASHLAR, storeys=2, chimney=2)
    for u in np.linspace(-13, 11, 6):
        for v in (-14.6, -1.4):
            c.box(*put(u, v), a, 1.3, 1.5, up, up + 9.5, STONE_, ASHLAR, taper=0.7)
    c.house(*put(4, 10), a + math.pi / 2, 9, 7, up, 6, 4.6, SLATE, (0.38, 0.35, 0.30), ASHLAR, chimney=1)
    # The tower: a broad foot, string courses, a gallery on corbels and a slim watch-tower on top.
    t = put(-13, 7)
    prof = [(13, z - 1), (11.4, up + 3), (10.2, up + 9), (10.2, up + 9.8), (9.7, up + 10), (9.4, up + 24), (9.9, up + 24.2), (9.9, up + 25), (9.2, up + 25.2), (8.9, up + 41), (11, up + 45), (11, up + 46)]
    c.lathe(*t, prof, STONE_, ASHLAR, 12, flat=True)
    for k in range(24):
        c.box(*polar(10.2, k * TAU / 24, *t), k * TAU / 24, 2.0, 0.8, up + 42.4, up + 45, STONE_, ASHLAR)
    c.tower(*t, up + 40, 9.6, 10.5, STONE_, sides=24, windows=0)
    for k in range(6):
        b = a + k * TAU / 6
        c.box(*polar(9.6, b, *t), b, 2.4, 2.2, up, up + 33, STONE_, ASHLAR, taper=0.6)
    c.tower(*polar(3, a, *t), up + 44, 5.2, 22, STONE_, sides=14, windows=2)
    for h, w, tall in ((5, 1.0, 2.6), (14, 1.2, 3.2), (18.5, 1.0, 2.6), (29, 1.3, 3.8), (35, 1.0, 2.6)):
        for k in range(6):
            b = a + (k + 0.5) * TAU / 6
            c.window(*polar(9.75 if h < 24 else 9.2, b, *t), up + h, b, w, tall, out=0.3)
    c.banner(*polar(3, a, *t), up + 65, 14, (0.09, 0.22, 0.09), AXIS - 1.2, 9)


def defences(c, dike, stream, road):
    """A palisade on Helm's Dike, stakes in the trench, folds and ricks in the coomb."""
    rng = c.rng
    stream_dist, road_dist, dike_dist = (nearest([line]) for line in (stream, road, dike))
    for (x0, y0), (x1, y1) in zip(dike, dike[1:]):
        for t in np.linspace(0, 1, 11)[:-1]:
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            z = c.at(x, y)
            v = x * UY - y * UX
            if (v < -10 or v > 78) and stream_dist(x, y) > 17 and road_dist(x, y) > 12 and z < 34:
                h = rng.uniform(2.2, 2.9)
                c.box(x, y, rng.uniform(0, 1), 0.95, 0.95, z - 1, z + h + 0.6, c.tint((0.21, 0.15, 0.09), 0.15), TIMBER, taper=0.6)
    for p, q in ((360, -90), (420, -120), (580, 160), (620, -200), (680, 140), (740, -110), (800, 210), (560, -330), (420, 380), (650, 420)):
        # Stone-walled sheepfolds and hayricks.
        x, y = at(p, q)
        if stream_dist(x, y) < 26 or dike_dist(x, y) < 36 or road_dist(x, y) < 22:
            continue
        w = rng.uniform(11, 17)
        ring = np.array([polar(w * rng.uniform(0.9, 1.1), a, x, y) for a in np.linspace(0, TAU * 0.92, 15)])
        for m, n in zip(ring, ring[1:]):
            z = min(c.at(*m), c.at(*n))
            c.box(*(m + n) / 2, math.atan2(n[1] - m[1], n[0] - m[0]), math.dist(m, n) + 0.3, 0.8, z - 1, max(c.at(*m), c.at(*n)) + 1.1, (0.30, 0.29, 0.26), ROCK)
        for _ in range(3):
            u, v = polar(w + rng.uniform(5, 14), rng.uniform(0, TAU), x, y)
            z = c.at(u, v)
            c.lathe(u, v, [(1.9, z - 0.5), (2.3, z + 1.8), (1.2, z + 3.6), (0, z + 4.4)], (0.42, 0.33, 0.14), THATCH, 9)


def aglarond(c):
    """A hall of the Glittering Caves, open at the top so that the eye can look in."""
    x0, y0 = CAVE
    rng, noise = c.rng, c.noise
    tones = ((0.60, 0.585, 0.55), (0.56, 0.47, 0.31), (0.57, 0.44, 0.40))
    own = np.random.default_rng(377)
    shape = lambda a: 46 + 13 * np.cos(2 * a) + 5 * np.cos(3 * a + 0.8) + 3 * np.cos(5 * a)
    n, m = 120, 26
    a = np.linspace(0, TAU, n + 1)
    hs = np.linspace(-4, 50, m)
    A, H = np.meshgrid(a, hs)
    # The walls lean over like folded marble, with ribs of flowstone.
    lean = 1 - 0.34 * smooth(14, 50, H) ** 1.4 + 0.07 * smooth(8, -2, H)
    px, py = np.cos(A) * 60, np.sin(A) * 60
    folds = 1.7 * np.abs(np.sin(A * 23 + 2 * np.sin(A * 5) + H * 0.02)) + 6 * noise(px + H * 0.5, py + 900, 24) + 2.4 * noise(px, py + H * 2 + 300, 9)
    folds[:, -1] = folds[:, 0]
    R = shape(A) * lean - folds
    grid = np.stack([x0 + R * np.cos(A), y0 + R * np.sin(A), H], 2)
    k = smooth(-0.35, 0.35, noise(px * 1.0, py + H * 1.5, 26))[..., None]
    warm = smooth(0.1, 0.5, noise(px + 400, py + H, 18))[..., None]
    paint = (np.asarray(tones[0]) * (1 - k) + np.asarray(tones[1]) * k) * (1 - warm) + np.asarray(tones[2]) * warm
    c.surface(grid[:, ::-1], paint[:, ::-1] * 0.55, ROCK)
    # A floor of many colours with a still lake.
    lake = spline([(-34, -6), (-20, -18), (2, -15), (18, -20), (34, -8), (30, 8), (10, 5), (-6, 14), (-26, 10)], 3, closed=True)
    xs = np.arange(-66, 67, 2.4)
    X, Y = np.meshgrid(xs, xs)
    d = np.where(inside(X, Y, lake), -1, 1) * gap(X, Y, lake)[0]
    Z = 0.9 + 0.7 * noise(X, Y, 9) + 0.10 * np.maximum(0, d) + 7 * smooth(-12, 4, np.hypot(X, Y) - shape(np.arctan2(Y, X)))
    Z = np.where(d < 2, -2.5 + 3.2 * smooth(-3, 2, d), Z)
    k = smooth(-0.3, 0.3, noise(X, Y + 50, 14))[..., None]
    floor = np.asarray((0.34, 0.31, 0.27)) * (1 - k) + np.asarray((0.36, 0.23, 0.17)) * k
    c.surface(np.stack([X + x0, Y + y0, Z], 2), floor, ROCK)
    c.quads([(x0 - 38, y0 - 24, 0.0), (x0 + 38, y0 - 24, 0.0), (x0 + 38, y0 + 18, 0.0), (x0 - 38, y0 + 18, 0.0)], (0.02, 0.07, 0.085), WATER)
    ground = lambda u, v: float(np.interp(v, xs, [np.interp(u, xs, row) for row in Z]))
    free = lambda u, v, room: gap(u, v, lake)[0] > room and not inside(u, v, lake)

    def drip(u, v, z, r, h, tone):
        """A stalagmite, or with a negative height a pendant from the roof."""
        s = 1 if h > 0 else -1
        w = [1, 0.84, 0.70, 0.56, 0.46, 0.30, 0.13, 0]
        t = [0, 0.12, 0.2, 0.42, 0.5, 0.72, 0.92, 1]
        prof = [(r * p, z + h * q) for p, q in zip(w, t)]
        c.lathe(x0 + u, y0 + v, prof if s > 0 else prof[::-1], tone, PLASTER, 9)

    pillars = ((-30, 24, 3.4), (-10, 27, 2.6), (12, 20, 3.6), (31, 22, 2.8), (43, 4, 3.4), (-44, 5, 3.0), (-38, -22, 2.6), (20, -31, 3.0), (-14, -33, 2.4))
    tops = []
    for i, (u, v, r) in enumerate(pillars):
        # Fluted and twisted columns, white, saffron and dawn-rose.
        tone = np.asarray(tones[i % 3])
        z, h = ground(u, v) - 1, 40 + 5 * math.sin(i * 2.1)
        t = np.linspace(0, 1, 26)[:, None]
        b = np.linspace(0, TAU, 25)[None]
        wide = r * 0.8 * (0.62 + 1.1 * np.exp(-t * 11) + 1.7 * np.exp(-(1 - t) * 7) + 0.10 * np.sin(t * 40))
        q = wide * (1 + 0.13 * np.cos(8 * b + 7 * t * (-1) ** i))
        g = np.stack(np.broadcast_arrays(x0 + u + q * np.cos(b), y0 + v + q * np.sin(b), z + t * h), 2)
        c.surface(g, tone * (0.86 + 0.14 * np.sin(t * 60))[..., None], PLASTER, True)
        tops.append((u, v, z + h, tone))
    for i, j in ((0, 1), (1, 2), (2, 3), (3, 4), (5, 0), (5, 6), (7, 4), (6, 8), (8, 7)):
        # Bows of stone join the heads; curtains and spears hang from them.
        (u0, v0, h0, tone), (u1, v1, h1, _) = tops[i], tops[j]
        line = [(x0 + u0 + (u1 - u0) * t, y0 + v0 + (v1 - v0) * t, h0 + (h1 - h0) * t - 3 + 7 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 13)]
        c.tube(line, 2.0, tone * 0.9, PLASTER, 7)
        t = np.linspace(0.12, 0.88, 40)
        deep = 5 + 5 * np.abs(np.sin(t * 9 + i)) + 1.6 * np.sin(t * 57)
        wave = 0.7 * np.sin(t * 60)
        nx, ny = -(v1 - v0), u1 - u0
        size = math.hypot(nx, ny)
        head = h0 + (h1 - h0) * t - 3 + 7 * np.sin(math.pi * t)
        px, py = x0 + u0 + (u1 - u0) * t + wave * nx / size, y0 + v0 + (v1 - v0) * t + wave * ny / size
        sheet = np.stack([np.column_stack([px, py, head - deep]), np.column_stack([px, py, head])])
        for g in (sheet, sheet[:, ::-1]):
            c.surface(g, np.asarray((0.66, 0.60, 0.52)), PLASTER)
        for t in rng.uniform(0.1, 0.9, 9):
            h = h0 + (h1 - h0) * t - 4 + 7 * math.sin(math.pi * t)
            drip(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, h, rng.uniform(0.4, 0.9), -rng.uniform(5, 15), tones[rng.integers(3)])
    count = 0
    while count < 170:
        u, v = rng.uniform(-60, 60), rng.uniform(-60, 60)
        edge = shape(math.atan2(v, u)) - math.hypot(u, v)
        if not free(u, v, 0.8) or edge < 3:
            continue
        near = edge < 14
        r = rng.uniform(0.5, 1.9) if near else rng.uniform(0.25, 0.8)
        drip(u, v, ground(u, v) - 0.6, r, r * rng.uniform(1.6, 5.5), c.tint(tones[rng.integers(3)], 0.12))
        count += 1
    for _ in range(700):
        # Gems and crystals glint in the polished walls. Seen from behind, they vanish with the wall.
        i, j = rng.integers(3, m - 4), rng.integers(0, n)
        q = rng.uniform(0.05, 0.17)
        px, py, pz = grid[i, j]
        px, py = polar(-0.35, a[j], px, py)
        tx, ty = -math.sin(a[j]) * q, math.cos(a[j]) * q
        tone = ((0.35, 0.55, 0.75), (0.75, 0.60, 0.35), (0.65, 0.30, 0.38), (0.32, 0.65, 0.48))[rng.integers(4)]
        c.quads([(px, py, pz - q * 1.7), (px - tx, py - ty, pz), (px, py, pz + q * 1.7), (px + tx, py + ty, pz)], tone, GLOW)
    for u, v in ((-22, 19), (4, 15), (24, 14), (38, -14), (-16, -23), (10, -25), (-42, -8)):
        # Torches of those who hid here.
        z = ground(u, v)
        c.lathe(x0 + u, y0 + v, [(0.12, z - 0.5), (0.1, z + 2.4), (0.3, z + 2.6), (0, z + 2.6)], OAK, TIMBER, 6)
        c.blob(x0 + u, y0 + v, z + 3.0, 0.42, (0.95, 0.45, 0.10), GLOW, 1.5, 0.3, 3, 6, base=-0.4)
        # Women, children and the old wait in rings about the light.
        for k in range(9):
            b = k * TAU / 9 + own.uniform(-0.2, 0.2)
            p, q = polar(own.uniform(2.0, 4.6), b, u, v)
            if free(p, q, 0.6):
                child, seat = own.random() < 0.35, own.random() < 0.45
                h = own.uniform(1.0, 1.3) if child else own.uniform(1.6, 1.78)
                person(c, x0 + p, y0 + q, ground(p, q) - (0.55 if seat else 0.03), b + math.pi, h, c.tint(FOLK[int(own.integers(5))], 0.15), FAIR if own.random() < 0.7 else (0.42, 0.41, 0.39))
