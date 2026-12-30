"""Rivendell: the Last Homely House above the ford-river in its hidden valley.

The Fellowship of the Ring, book II, chapter 1, and The Hobbit, chapter 3. A steep valley,
pines above and beech and oak below, a stone bridge without a parapet, falls and running
water on all sides, a big house with many rooms, porches, terraced gardens and a bell.
The exact drainage, rock profiles, gardens, lodges and plan of the house are a reconstruction.
The Ford of Bruinen stands apart (book I, chapter 12): the Road runs flat from the pines to the
water, beyond it a steep brown bank with a winding path; the flood comes down with white riders.
"""

import math
from dataclasses import dataclass

import numpy as np

import elven
from folk import DARK, FAIR, fellowship, hobbit, strewn, thinned, wizard
from kit import *
from lamps import dwarf, person, rider, table

RIVER = spline([(520, 330), (330, 270), (232, 190), (196, 60), (110, -40), (10, -78), (-69, -104), (-130, -140), (-190, -222), (-260, -380), (-300, -640)], 7)
SHELF = [(-190, 8), (-150, 150), (-40, 196), (80, 190), (170, 150), (182, 60), (134, -8), (70, -34), (0, -50), (-80, -62), (-150, -48)]
HOUSE = (5, 66)
ROOF = (0.095, 0.16, 0.16)
AUTUMN = ((0.26, 0.16, 0.035), (0.20, 0.17, 0.04), (0.30, 0.13, 0.03), (0.12, 0.15, 0.04), (0.09, 0.13, 0.035))
SLATES = (ROOF, (0.12, 0.15, 0.135), (0.15, 0.185, 0.19), (0.105, 0.135, 0.155))


def mileage(line):
    runs = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    return runs, runs / runs[-1]


def channel_width(t):
    """Vary pool and riffle widths, without moving the authored river course."""
    t = np.asarray(t, float)
    width = 16.2 + 3.5*np.sin(TAU*(2.3*t+0.05)) + 2.0*np.sin(TAU*(5.9*t+0.16))
    width += 2.5*np.exp(-((t-0.43)/0.065)**2) + 4.0*np.exp(-((t-0.70)/0.052)**2)
    width += 1.35*np.sin(TAU*(12.7*t+0.11))
    return np.clip(width, 11.5, 25.5)


def main_level(t):
    return 9.0 - 26.0 * np.asarray(t)


@dataclass(frozen=True)
class Waterway:
    line: np.ndarray
    level: np.ndarray
    width: np.ndarray
    share: np.ndarray
    role: str


def valley_plan(noise):
    """Authored streams share a measured longitudinal profile and carved bed."""
    run, share = mileage(RIVER)
    fall_line = main_level(share)
    brook = [spline(p, 2.5) for p in (
        [(-26, 200), (-40, 170), (-52, 130), (-62, 80), (-70, 20), (-60, -20), (-60, -56)],
        [(136, 190), (128, 160), (112, 120), (104, 70), (88, 20), (74, -30)],
    )]
    feeders = [spline(p, 3) for p in (
        [(-40, 370), (-18, 317), (-32, 280), (-14, 238), (-22, 214), (-26, 200)],
        [(189, 388), (173, 326), (151, 268), (150, 226), (142, 206), (136, 190)],
    )]
    # Source geometry: preserve the original locations of the low tributary
    # mouths and two outer hillside falls. Every visible fall meets the river.
    mouths = []
    for line, bend in zip(brook, [(-67, -78), (86, -41)]):
        k = int(np.argmin(np.linalg.norm(RIVER - np.asarray(bend), axis=1)))
        mouths.append((spline([line[-1], bend, RIVER[k]], 2.5), k))
    outer = []
    for points, wide in (
        ([(390, 230), (353, 214), (320, 190), (287, 178), (257, 171), (229, 186)], 5.8),
        ([(350, 65), (310, 57), (268, 58), (240, 60), (196, 60)], 6.2),
    ):
        k = int(np.argmin(np.linalg.norm(RIVER - np.asarray(points[-1]), axis=1)))
        outer.append((spline([*points[:-1], RIVER[k]], 3), k, wide))

    def raw(x, y):
        # The same shape of the hidden valley and house terrace, before
        # erosion at the watercourses. No other architectural plan changes.
        x, y = np.asarray(x, float), np.asarray(y, float)
        river, along = gap(x, y, RIVER)
        water = main_level(along)
        edge, _ = gap(x, y, [*SHELF, SHELF[0]])
        signed = np.where(inside(x, y, SHELF), edge, -edge) + 9 * noise(x, y, 34)
        skirt = 18 + 12 * smooth(0, 100, y) + 9 * noise(x, y, 65)
        shelf = 20 * smooth(-skirt, 9, signed) + 5 * smooth(20, 90, signed)
        r = np.hypot((x + 18 * noise(x, y, 220)) / 1.12, y - 28)
        wild = noise.broken(x, y, 130, 5)
        out = np.maximum(0, r - 202 - 48 * noise(x, y, 150) - 190 * smooth(-20, -150, y))
        gate = 1 - 0.85 * smooth(130, 40, gap(x, y, RIVER[-60:])[0])
        spur = smooth(0.16, 0.92, wild)
        cliff = (smooth(0, 100, out) * (30 + 30 * spur)
                 + smooth(65, 152, out) * (20 + 38 * spur)
                 + np.maximum(0, out - 100) * (0.48 + 0.72 * spur))
        cliff += smooth(45, 125, out) * 13 * noise.soft(x, y, 80)
        upland = cliff * gate * (1 - 0.50 * smooth(-60, -260, y))
        for feeder in feeders:
            dist, t = gap(x, y, feeder)
            upland -= np.minimum(upland * 0.6, 14 + 14 * spur) * smooth(26, 3, dist) * (1 - 0.65 * t)
        half = channel_width(along) / 2
        near = water + 2.4 + 6 * smooth(0, 65, river - half) + 3.1 * noise.soft(x, y, 46)
        return np.maximum(near + upland, shelf)

    def riverbed(x, y, z):
        river, along = gap(x, y, RIVER)
        water = main_level(along)
        half = channel_width(along) / 2
        # Main-channel bed rises into irregular shallow shingle banks at the
        # actual water's edge. The steep ravine starts beyond this wet skirt.
        bank = half + 1.2 * noise(x, y, 15) + 1.4 * noise(x, y, 42)
        depth = 1.7 + 0.45*noise(x, y, 22) + 0.3*np.cos(TAU*along*5.8)
        # The distant exits use a slightly wider mesh contact basin while the
        # width of the water itself remains unchanged.
        safety = 2.8 * smooth(315, 550, np.maximum(abs(x), abs(y)))
        lower = water - depth + (depth + 0.46) * smooth(bank-2.8+safety, bank+2.9+safety, river)
        gorge = smooth(bank+2.2+safety, bank+17.0+3*noise(x, y, 55)+safety, river)
        return lower + (z-lower)*gorge

    waterways = []
    for k, line in enumerate(brook):
        _, t = mileage(line)
        level = 26.58 - (10.3 if k == 0 else 7.5)*t**1.32
        width = 2.65 + 0.59*np.sin(TAU*(3.45*t+0.15*k)) + 0.29*np.sin(TAU*(8.1*t+0.3))
        waterways.append(Waterway(line, level, width, t, 'brook'))

    def profile(line, end, wide, role, head=None):
        distance, t = mileage(line)
        values = raw(line[:, 0], line[:, 1])
        if role in ('mouth', 'side'):
            values = riverbed(line[:, 0], line[:, 1], values)
        values = values - 0.62
        if head is not None:
            # The outflow starts at the identical level of its preceding brook.
            values = np.minimum(values, head - 0.01*distance)
            values[0] = head
        if role in ('mouth', 'side'):
            # Descend into the receiving river before reaching its wetted
            # width. A tributary must not retain a perched level over the
            # neighbouring river channel as its path approaches the bank.
            near, at_ = gap(line[:, 0], line[:, 1], RIVER)
            downstream = main_level(at_)
            half = channel_width(at_)*0.5
            join = smooth(half+0.4, half+23, near)
            values = downstream + (values-downstream)*join
            if head is not None:
                values[0] = head
        values = np.maximum(values, end)
        values[-1] = end
        # Monotone interpolated bed, retaining terrain ledges; flatten only
        # where the natural ground would otherwise run uphill.
        level = np.minimum.accumulate(values)
        if head is not None:
            level[0] = head
        # Small low-flow pools on the longer grade, without stringing out
        # a constant-width white ribbon over the whole hill.
        width = wide * (0.78 + 0.22*t + 0.12*np.sin(TAU*(2.9*t+0.17)) + 0.07*np.sin(TAU*7.2*t))
        return Waterway(line, level, width, t, role)

    for k, line in enumerate(feeders):
        waterways.append(profile(line, waterways[k].level[0], 4.2, 'feeder'))
    for k, (line, join) in enumerate(mouths):
        waterways.append(profile(line, fall_line[join], 5.0, 'mouth', waterways[k].level[-1]))
    for line, join, wide in outer:
        waterways.append(profile(line, fall_line[join], wide, 'side'))

    def height(x, y):
        z = raw(x, y)
        for w in waterways:
            dist, t = gap(x, y, w.line)
            level = np.interp(t, w.share, w.level)
            wide = np.interp(t, w.share, w.width)
            # Incised gravel gullies gather the hillside flow. Their core is
            # a little wider than the visible water so the sampled triangles
            # cannot close the narrow channels after meshing.
            core = np.maximum(3.7, 0.76*wide)
            outer_ = core + (5.3 if w.role == 'brook' else 10.0)
            depth = 2.1 if w.role == 'brook' else 2.8
            bed = level - depth + (depth+0.4) * smooth(core-1.5, core+2.0, dist)
            # A shallow supported approach bed meets the garden terrace;
            # the confluence with the main river is cut separately below.
            z = z + (bed-z) * smooth(outer_, core, dist)
        # Where the feeder fan and garden reach touch, retain the lower
        # channel bed rather than letting the feeder raise the brook bottom.
        for w in waterways:
            if w.role != 'brook':
                continue
            dist, t = gap(x, y, w.line)
            level = np.interp(t, w.share, w.level)
            cut = z + (level-1.9-z) * smooth(5.2, 3.4, dist)
            z = np.minimum(z, cut)
            # A gentle alluvial shoulder supports the garden brooks' banks
            # beyond the fine visible water ribbon instead of a hanging sheet.
            collar = smooth(3.0, 4.8, dist) * smooth(10.0, 6.0, dist) * smooth(0.04, 0.16, t) * smooth(0.96, 0.84, t)
            z += (np.maximum(z, level+0.36)-z) * collar
        z = riverbed(x, y, z)
        for w in waterways:
            if w.role not in ('mouth', 'side'):
                continue
            dist, t = gap(x, y, w.line)
            end = np.interp(t, w.share, w.level)
            # Open a small outlet in the main river's bank at each confluence.
            river, at_ = gap(x, y, RIVER)
            half = channel_width(at_)*0.5
            contact = np.maximum(smooth(0.40, 0.85, t), smooth(half+24, half+6, river))
            cut = z + (end-1.5-z) * smooth(10.5, 5.2, dist) * contact
            z = np.minimum(z, cut)
        return z

    def extra(x, y, z, slope):
        river, along = gap(x, y, RIVER)
        half = channel_width(along)/2
        # Damp gravel, silt and moss emerge in bands as the channel widens.
        gravel = smooth(half+8, half+0.3, river) * smooth(half-5, half+0.8, river)
        yield smooth(half+2.4, half-3.1, river), (0.19, 0.19, 0.166), ROCK
        yield gravel * (0.65 + 0.25*noise(x, y, 12)), (0.34, 0.315, 0.265), ROCK
        yield 0.62 * smooth(0.35, 0.86, slope) * smooth(1.3, 0.6, slope) * smooth(20, 65, z), (0.245, 0.22, 0.175), ROCK
        yield 0.68 * smooth(0.82, 0.35, slope) * smooth(half+14, half+3, river) * smooth(-0.5, 0.5, noise(x, y, 17)), (0.085, 0.12, 0.055), GRASS
        for w in waterways:
            d, t = gap(x, y, w.line)
            halfw = np.interp(t, w.share, w.width)*0.5
            yield 0.54*smooth(halfw+9, halfw+2, d)*smooth(0.78, 0.32, slope), (0.085, 0.12, 0.058), GRASS
            yield 0.83*smooth(halfw+2.7, halfw+0.15, d), (0.235, 0.215, 0.176), ROCK
        yield 0.5 * smooth(0.0, 0.7, noise(x, y, 19)) * smooth(26, 60, river) * smooth(70, 30, z), (0.17, 0.13, 0.05), GRASS

    return waterways, height, extra


def terrain_grid():
    # Fine foreground and approach; sample the far river exits too. Coarse
    # mountain heights remain unchanged in density beyond these courses.
    xs = np.concatenate([np.arange(-1000, -340, 52), np.arange(-320, 321, 4.9),
                         np.arange(330, 407, 6.6), np.arange(420, 560, 14), np.arange(570, 1000, 52)])
    ys = np.concatenate([np.arange(-1000, -680, 52), np.arange(-670, -330, 16),
                         np.arange(-320, 321, 4.9), np.arange(330, 415, 4.6),
                         np.arange(425, 1000, 52)])
    return xs, ys


def mesh_height(bed, x, y):
    """Exact height on the two ground triangles, not a bilinear quad."""
    xs, ys, z = bed
    x, y = np.broadcast_arrays(np.clip(x, xs[0], xs[-1]), np.clip(y, ys[0], ys[-1]))
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys) - 2)
    u, v = (x - xs[i]) / (xs[i+1] - xs[i]), (y - ys[j]) / (ys[j+1] - ys[j])
    a, b, c, d = z[j, i], z[j, i+1], z[j+1, i], z[j+1, i+1]
    return np.where(u >= v, a + (b-a)*u + (d-b)*v, a + (d-c)*u + (c-a)*v)


def build():
    c = City(1697)
    noise = c.noise
    waterways, height, extra = valley_plan(noise)
    brook = [w.line for w in waterways if w.role == 'brook']
    run, share = mileage(RIVER)
    fall_line = main_level(share)

    path = spline([(-330, -300), (-230, -230), (-152, -176), (-112, -158), (-87, -147), (-89, -135)], 5)
    drive = spline([(-107, -99), (-92, -72), (-66, -44), (-46, 4), (-20, 26), (6, 34)], 4)
    walks = [spline(p, 4) for p in ([(-20, 26), (-90, 40), (-140, 60), (-120, 110)], [(6, 34), (70, 20), (126, 40), (140, 90), (96, 134)], [(70, 20), (30, -20), (-30, -34)])]
    # Narrow, winding footpaths connect guest lodges without imposing a town grid.
    sidepaths = [spline(p, 2.5) for p in (
        [(-90, 40), (-113, 24), (-128, 26)], [(-120, 110), (-93, 101), (-88, 94)],
        [(140, 90), (146, 105), (143, 119)], [(126, 40), (139, 28)],
        [(96, 134), (68, 145), (28, 152), (-18, 155)],
        [(-66, -44), (-86, -34), (-98, -32)],
        [(70, 20), (68, 9)],
    )]

    xs, ys = terrain_grid()
    beginning = len(c.parts)
    c.ground(xs, ys, height, c.land((0.125, 0.165, 0.048), (0.27, 0.26, 0.23), snow=350, extra=extra, steep=(0.56, 1.12)),
             loose=lambda x, y: np.hypot(x, y - 20) > 290)
    # The small subset of rock triangles touching water cannot be moved or
    # removed by phone LOD; the surrounding terrain still simplifies normally.
    for i in range(beginning, len(c.parts)):
        p, n, uv, color, marks = c.parts[i]
        if not len(p) or marks[0, 0, 0] != ROCK:
            continue
        x, y = p.mean(1)[:, :2].T
        d, t = gap(x, y, RIVER)
        near = d < channel_width(t)*0.5 + 3.5
        for w in waterways:
            d, t = gap(x, y, w.line)
            near |= d < np.interp(t, w.share, w.width)*0.5 + 3.2
        marks = marks.copy()
        marks[near, :, 3] |= WHOLE
        c.parts[i] = p, n, uv, color, marks
    bed = c.bed
    c.height = lambda x, y: mesh_height(bed, x, y)
    river_detail(c, share, fall_line, waterways)
    c.road(path, 3.2, (0.25, 0.195, 0.12), GRASS, lift=0.25)
    for line in (drive, *walks):
        c.road(line, 3.4, (0.42, 0.38, 0.30), lift=0.25)
    for line in sidepaths:
        c.road(line, 1.8, (0.35, 0.31, 0.24), lift=0.2)

    # One narrow arch of stone, without parapet, wide enough for a pony.
    a, b = path[-1], drive[0]
    c.bridge((*a, c.at(*a) + 0.3), (*b, c.at(*b) + 0.3), 3.4, 1.0, (0.44, 0.42, 0.37), 1, 2.4, 0, foot=-12, pier=3.6)

    for waterway in waterways:
        draw_waterway(c, waterway)
    garden_bridges(c, [drive, *walks, *sidepaths], brook)

    house(c)
    people(c, [path, drive, *walks])
    busy = [path, drive, *walks, *sidepaths, *(w.line for w in waterways)]
    busy_dist = nearest(busy)
    river_dist = nearest([RIVER])
    bridge_view = nearest([[(-226, -164), (-98, -117)]])

    def clear(x, y):
        if river_dist(x, y) < 12 or busy_dist(x, y) < 4.5 or bridge_view(x, y) < 15.5:
            return False
        if math.hypot((x - HOUSE[0]) / 1.35, y - HOUSE[1] + 2) < 56:
            return False
        return all(math.hypot(x - u, y - v) > w for u, v, w in LODGES)

    count = 0
    for _ in range(15_000):
        if count >= 980:
            break
        x, y = c.rng.uniform(-350, 350, 2)
        grove = smooth(-0.42, 0.63, noise(x, y, 58))
        thicket = smooth(-0.35, 0.6, noise(x + 29, y, 18))
        density = 0.10 + 0.62 * grove + 0.15 * thicket
        if not clear(x, y) or c.rng.random() > density:
            continue
        z = c.at(x, y)
        if abs(c.at(x + 3, y) - z) + abs(c.at(x, y + 3) - z) > 4.9:
            continue
        count += 1
        pine = c.rng.random() < 0.08 + 0.87 * float(smooth(35, 115, z))
        # Late autumn leaves differ even within a stand; mature trees shelter
        # smaller saplings, with broad crowns below the high conifers.
        tone = PINE if pine else AUTUMN[int(np.clip((noise(x + 45, y - 7, 85) + 1) * 2 + c.rng.normal(0, 0.9), 0, 4))]
        young = c.rng.random() < 0.32
        r = c.rng.uniform(2.0, 4.5) if young else c.rng.uniform(4.6, 7.4)
        c.tree(x, y, r * (0.77 if pine else 1), z - 0.24, tone, pine, tall=c.rng.uniform(0.85, 1.3), detail=0 if young or math.hypot(x, y - 40) > 145 else 1)
    outer_trees = lambda x, y: math.hypot(x, y) > 345 and c.at(x, y) < 335 and noise(x, y, 145) > -0.38
    c.spread(1110, (-810, 810, -810, 810), outer_trees, (3.5, 7.4), 1.0, steep=1.35)
    # The farthest backdrop still has the original number of trees on
    # desktop; the final fraction is optional on compact hardware.
    with c.spare():
        c.spread(290, (-810, 810, -810, 810), outer_trees, (3.5, 7.4), 1.0, steep=1.35)
    # Talus and stones along the terrace and spur bases, with patches of grass
    # around the streams. Fine tufts are optional on the phone model.
    with c.spare():
        for _ in range(250):
            x, y = c.rng.uniform(-305, 305, 2)
            if not clear(x, y):
                continue
            z = c.at(x, y)
            slope = math.hypot(c.at(x + 3, y) - z, c.at(x, y + 3) - z) / 3
            if 0.35 < slope < 1.35:
                c.boulder(x, y, c.rng.uniform(0.6, 2.3), z - 0.15, (0.28, 0.265, 0.235))
        for x, y in ((-102, -21), (-133, 71), (-38, 115), (76, -18), (132, 75), (95, 118)):
            c.sward(x, y, 15, 70, size=(0.3, 0.65), color=(0.13, 0.17, 0.045))
    ford(c)
    c.reach = 16
    return c


def river_detail(c, share, fall_line, waterways):
    water_sheet(c, RIVER, fall_line, channel_width(share), rows=9, tone=(0.047, 0.093, 0.088))
    d = np.gradient(RIVER, axis=0)
    side = np.stack([d[:, 1], -d[:, 0]], 1) / np.linalg.norm(d, axis=1, keepdims=True)
    # Short white patches appear mainly at constrictions and downstream of
    # exposed rocks; the older doubled white ribbons masked the water surface.
    for k in range(6, len(RIVER) - 14, 3):
        n = int(c.rng.integers(5, 11))
        off = c.rng.uniform(-6, 6)
        amp = c.rng.uniform(1.5, 4.5)
        # Retain the original random number stream for subsequent scenery.
        if k % 12 != 6:
            continue
        n = min(n, 4)
        p = RIVER[k:k+n] + side[k:k+n] * off * 0.72
        wide = 0.1 + (1.0 + amp * 0.66) * np.sin(np.linspace(0, math.pi, n))**1.3
        c.river(np.column_stack([p, fall_line[k:k+n]+0.11]), wide, color=(0.35, 0.44, 0.44), kind=FALLS)
    # Group shingle and rock bars near fluctuating edges; isolated headwater
    # rocks retain their real bed contact rather than floating on the sheet.
    for i in range(230):
        k = c.rng.integers(4, len(RIVER)-4)
        angle = c.rng.normal(0, 7, 2)
        radius = c.rng.uniform(0.8, 2.8)
        if i % 5:
            off = (1 if angle[0] > 0 else -1) * (channel_width(share[k])*0.51 + angle[1]*0.27)
            radius *= 0.62
        else:
            off = float(np.clip(angle[0], -5, 5))
        x, y = RIVER[k] + side[k]*off + d[k]/np.linalg.norm(d[k])*angle[1]*0.24
        if i % 7 == 0:
            # A few of the same stones become small gravel bars at the
            # garden brooks rather than piling randomly into the larger river.
            w = waterways[(i//7) % 2]
            kk = k % (len(w.line)-2) + 1
            dd = w.line[kk+1] - w.line[kk-1]
            dd /= np.linalg.norm(dd)
            q = w.line[kk] + np.array([dd[1],-dd[0]])*(1 if angle[0]>0 else -1)*(0.56*w.width[kk]+0.6)
            x, y = q
            radius *= 0.53
        elif i % 5 == 0 and radius > 1.1 and k+3 < len(RIVER):
            # A short ragged wake follows a boulder actually exposed in the
            # channel, rather than tracing a white stripe down the whole run.
            p = RIVER[k:k+3] + side[k:k+3]*np.array([off, off*0.95, off*0.75])[:, None]
            width = np.array([0.24, radius*1.18, 0.1])
            c.river(np.column_stack([p, fall_line[k:k+3]+0.12]), width, color=(0.37, 0.45, 0.45), kind=FALLS)
        z = c.at(x, y) + 0.18*radius
        with c.spare(i % 3 == 0):
            c.boulder(x, y, radius, z, (0.29, 0.28, 0.255))


def water_sheet(c, line, level, width, rows, tone):
    """A depth-tinted sheet: shallow edges and deeper pools differ subtly."""
    direction = np.gradient(line, axis=0)
    direction /= np.linalg.norm(direction, axis=1, keepdims=True)
    side = np.stack([direction[:, 1], -direction[:, 0]], 1)
    run, _ = mileage(line)
    across = np.linspace(0.5, -0.5, rows)
    grid = np.stack([np.column_stack([line + side*(width*t)[:, None], level]) for t in across])
    uv = np.stack([np.column_stack([np.full(len(line), t*width.mean()), run]) for t in across])
    depth = c.sounding(*c.world(grid[..., 0], grid[..., 1], grid[..., 2]))
    deep = smooth(0.2, 2.4, depth)[..., None]
    base = np.asarray(tone)
    shallow = base * (1.32, 1.16, 0.99)
    color = shallow + (base-shallow)*deep
    color *= (1 + 0.07*c.noise(grid[...,0], grid[...,1], 27))[..., None]
    c.surface(grid, color, WATER, uv=uv, mark=depth_mark(depth))


def garden_banks(bed, w):
    """Actual lateral contact strips for the shallow garden channels.

    The narrow wet edge is joined by a low gravel shoulder to the
    underlying coarse triangles; a strip is never a detached plane.
    """
    direction = np.gradient(w.line, axis=0)
    direction /= np.linalg.norm(direction, axis=1, keepdims=True)
    side = np.stack([direction[:, 1], -direction[:, 0]], 1)
    for sign in (-1, 1):
        grid = []
        for offset, rise in ((-0.13, -0.15), (0.92, 0.22), (2.9, None)):
            rough = (0.16*np.sin(w.share*TAU*8.7 + sign) + 0.11*np.sin(w.share*TAU*15.8)) if offset>0 else 0
            q = w.line + side*(sign*(0.5*w.width+offset+rough))[:, None]
            ground = mesh_height(bed, q[:,0], q[:,1])
            z = ground + 0.035 if rise is None else np.maximum(ground+0.035, w.level+rise)
            grid.append(np.column_stack([q,z]))
        yield np.stack(grid)


def draw_garden_banks(c, w):
    # Each bank uses only two strips across its width. Damp shingle touches
    # the water; the outer strip blends into the actual slope/grass.
    for i, bank in enumerate(garden_banks(c.bed, w)):
        tone = np.broadcast_to(np.array([(0.18,0.175,0.15), (0.24,0.215,0.17), (0.125,0.16,0.065)])[:, None, :], bank.shape)
        with c.marked(WHOLE):
            # A narrow exposed shingle edge, transitioning to moss/earth.
            for first, kind in ((0, ROCK), (1, GRASS)):
                grid = bank[first:first+2]
                color = tone[first:first+2]
                if i == 1:
                    grid, color = grid[::-1], color[::-1]
                color = color * (1 + 0.14*c.noise(grid[...,0],grid[...,1],12))[..., None]
                c.surface(grid, color, kind)


def draw_waterway(c, w):
    # An ordinary water surface runs from the head to the receiving channel.
    # Only the steepest segments get foaming white water.
    p = np.column_stack([w.line, w.level])
    water_sheet(c, w.line, w.level, w.width, rows=5, tone=(0.054,0.112,0.102))
    if w.role == 'brook':
        draw_garden_banks(c, w)
        return
    run = np.linalg.norm(np.diff(w.line, axis=0), axis=1)
    grade = -np.diff(w.level)/np.maximum(run, 0.001)
    wet = grade > 0.19
    first = None
    for i, rapid in enumerate(np.r_[wet, False]):
        if rapid and first is None:
            first = i
        elif not rapid and first is not None:
            end = i + 1
            k = max(0, first-1)
            j = min(end+1, len(p))
            if j-k >= 3 and w.level[k]-w.level[j-1] > 1.4:
                width = w.width[k:j] * (0.87 + 0.13*np.sin(np.linspace(0,math.pi,j-k)))
                c.fall(p[k:j], width, color=(0.40, 0.50, 0.51), lift=0.13, spray=True)
            first = None


LODGES = [(-128, 34, 21), (128, 118, 22), (130, 34, 19), (-104, 112, 21), (66, -2, 14), (-34, 156, 20), (-104, -28, 16)]


def garden_bridges(c, paths, streams):
    """Little arched footbridges carry the gardens' paths across the two brooks."""
    placed = []
    cross = lambda a, b: a[0] * b[1] - a[1] * b[0]
    for path in paths:
        for a, b in zip(path, path[1:]):
            d = b - a
            for stream in streams:
                for u, v in zip(stream, stream[1:]):
                    e = v - u
                    divisor = cross(d, e)
                    if abs(divisor) < 1e-5:
                        continue
                    t, k = cross(u - a, e) / divisor, cross(u - a, d) / divisor
                    if not (0 <= t <= 1 and 0 <= k <= 1):
                        continue
                    point = a + t * d
                    if any(np.linalg.norm(point - old) < 5.0 for old in placed):
                        continue
                    placed.append(point)
                    direction = d / np.linalg.norm(d)
                    # Endpoints sit on opposite banks; the stream passes visibly below.
                    length = min(8, 3.8 / max(0.22, abs(cross(direction, e / np.linalg.norm(e)))))
                    p, q = point - direction * length, point + direction * length
                    z = max(c.at(*p), c.at(*q), c.at(*point) + 0.6) + 0.2
                    c.bridge((*p, z), (*q, z), 2.0, 0.32, (0.44, 0.40, 0.32), 1, 0.5, 0.65, foot=c.at(*point) - 1.8, pier=0.9)


def house(c):
    x, y = HOUSE
    z = 28.4
    pale, warm = elven.IVORY, (0.60, 0.545, 0.45)
    base = (0.50, 0.48, 0.42)
    # A terrace in three steps carries the house and its courts.
    for k, (l, w, h) in enumerate(((150, 84, 0), (132, 66, 2.2))):
        c.box(x, y - 4 + 3 * k, 0.04, l, w, z - 16, z - 2 + h, base, ASHLAR, top_color=(0.44, 0.41, 0.34), top_kind=PAVING)
        p = c.corners(x, y - 4 + 3 * k, 0.04, l - 1, w - 1)
        for i, j in ((0, 1), (1, 2), (3, 0)):
            line = [p[i] + (p[j] - p[i]) * t for t in np.linspace(0, 1, 14)]
            for part in (line[:6], line[8:]) if i == 0 else (line,):
                elven.rail(c, part, z - 2 + h, pale)
    # Blind arches lighten the tall face of the terrace.
    p = c.corners(x, y - 4, 0.04, 150, 84)
    for i, j, n in ((0, 1, 26), (1, 2, 14), (3, 0, 14)):
        for t in (np.arange(n) + 0.5) / n:
            q = p[i] + (p[j] - p[i]) * t
            if i or abs(t - 0.5) > 0.07:
                c.window(*q, z - 7.4, math.atan2(*(p[j] - p[i])[::-1]) - math.pi / 2, 3.4, 4.8, color=(0.30, 0.285, 0.25), frame=0.17, pointed=True)
    c.stairs(x, y - 57, math.pi / 2, 14, c.at(x, y - 57), z - 2, 12, base)
    c.stairs(x, y - 36, math.pi / 2, 14, z - 2, z + 0.2, 5, base)
    elven.gate(c, x - 0.3, y - 44, z - 2, -math.pi / 2, 9, 11, color=pale)
    z += 0.2
    # The great hall and its wings. The Hall of Fire closes the northern court.
    elven.hall(c, x, y + 4, 0.04, 46, 15, z, 12, ROOF, pale, rise=14)
    elven.hall(c, x - 42, y + 2, math.pi / 2 + 0.10, 38, 12, z, 9, SLATES[2], warm, rise=10.2, bay=3.1)
    elven.hall(c, x + 42, y + 4, math.pi / 2 - 0.02, 34, 13, z, 7.7, SLATES[1], (0.66, 0.62, 0.53), rise=9, porch=2.1, bay=3.2)
    elven.hall(c, x - 2, y + 28, 0.04, 33, 13, z, 8.6, SLATES[3], warm, rise=8.5, porch=0)
    # A round porch before the great door, crowned with a spire.
    elven.arcade(c, [polar(5.4, a, x, y - 9) for a in np.linspace(0, TAU, 9)], z, 4, 8.4, 0.26, pale)
    elven.spire(c, x, y - 9, z + 9.2, 5.6, ROOF, 2.3, trim=pale)
    for side in (-1, 1):
        # Covered walks join the wings, with round pavilions at the corners.
        for v in (-8, -4):
            elven.arcade(c, [(x + side * 24, y + v), (x + side * 36, y + v - 0.5)], z, 3, 5, 0.2, pale)
        elven.roof(c, x + side * 30, y - 6, 0, 13, 4.4, z + 5.7, 2.8, ROOF, 0.6, trim=pale, crest=False)
        elven.pavilion(c, x + side * 58, y - 27, z - 2.2, 5.2, pale, ROOF)
        elven.pavilion(c, x + side * 24, y - 24, z, 3.6, pale, ROOF)
        if side < 0:
            elven.tower(c, x - 57, y + 25, z - 2, 3.7, 26, pale, SLATES[2], levels=3)
        else:
            elven.pavilion(c, x + 57, y + 25, z - 2, 4.7, pale, SLATES[1], h=7.0)
    # The bell tower stands over all the roofs.
    t = (x + 19, y + 19)
    elven.tower(c, *t, z, 4.4, 38, pale, ROOF, levels=4, steep=5, bell=True)
    # Garden in the southern court: a pool, clipped beds and seats.
    c.lathe(x, y - 21, [(5, z - 0.1), (5, z + 0.6), (4.5, z + 0.6), (4.5, z + 0.3), (0, z + 0.3)], pale, ASHLAR, 24)
    c.lathe(x, y - 21, [(4.48, z + 0.38), (0, z + 0.38)], (0.05, 0.12, 0.11), WATER, 24)
    c.lathe(x, y - 21, [(0.8, z + 0.3), (0.35, z + 1.6), (1.7, z + 2.3), (0.3, z + 2.2), (0.2, z + 3.4), (0, z + 3.6)], pale, PLASTER, 12)
    for side in (-1, 1):
        for u in (13, 34, 46):
            c.box(x + side * u, y - 20 + 0.04 * side * u, 0.04, 9, 7, z - 0.2, z + 0.25, (0.11, 0.17, 0.05), GRASS)
            if side == 1 and u == 13:
                # Keep the viewpoint over the Council open; low herbs here
                # do not hide its nearest seats from the visitor.
                for dx in (-2.0, 0, 2.0):
                    c.blob(x + u + dx, y - 20, z + 0.65, 0.8, (0.095, 0.14, 0.04), LEAVES, tall=0.65)
            else:
                c.tree(x + side * u, y - 20, 2.4, z, AUTUMN[int(u) % 5], detail=1)
    # Walks have small stone parapets, seats, clipped herbs in terracotta beds,
    # and vessels at hand. All dimensions here are the height of a person or less.
    with c.spare():
        for side in (-1, 1):
            for u in (31, 49):
                bx, by = x + side * u, y - 29
                c.box(bx, by, 0.04, 1.9, 0.43, z + 0.42, z + 0.52, (0.24, 0.15, 0.085), TIMBER)
                for d in (-0.70, 0.70):
                    c.box(bx + d, by, 0.04, 0.14, 0.39, z, z + 0.42, base, ASHLAR)
                for v in (-3.1, 3.1):
                    px, py = bx + v, by + 1.2
                    c.lathe(px, py, [(0.23, z), (0.31, z + 0.38), (0.39, z + 0.55), (0.35, z + 0.62), (0.29, z + 0.57), (0, z + 0.53)], (0.28, 0.13, 0.07), PLASTER, 12)
                    c.blob(px, py, z + 0.72, 0.42, (0.10, 0.15, 0.045), LEAVES, tall=0.65)
            for u in (30, 43, 51):
                for v in (-1.8, 1.8):
                    c.blob(x + side * u, y - 23.2 + v * 0.15, z + 0.37, 0.74, (0.09, 0.15, 0.038), LEAVES, tall=0.43)
    # Guest houses and sheltered service buildings stand among the trees.
    # Vary roof heights, porches and massing; the texts leave their plan open.
    for k, (u, v, w) in enumerate(LODGES):
        a = math.atan2(v - 60, u) + 0.5
        l, wide = ((17, 9), (19, 9), (15, 8), (19, 10), (9, 9), (16, 9), (12, 7))[k]
        h = max(c.at(*p) for p in c.corners(u, v, a, l + 3, wide + 3))
        low = min(c.at(*p) for p in c.corners(u, v, a, l + 4, wide + 4))
        tile = SLATES[k % len(SLATES)]
        if k in (0, 3):
            elven.hall(c, u, v, a, l, wide, h, 5.8 if k == 0 else 6.7, tile, warm if k % 2 else pale, rise=7.0, porch=1.9, bay=2.9)
            if k == 3:
                elven.tower(c, *polar(10.5, a, *polar(5.5, a + math.pi / 2, u, v)), h, 2.0, 15, pale, tile, fins=4, levels=2)
        elif k == 4:
            elven.pavilion(c, u, v, h, 4.3, pale, tile, h=4.2)
        elif k == 6:
            c.house(u, v, a, l, wide, h, 4.1, rise=4.0, roof=tile, color=warm, kind=ASHLAR, gable=OAK, chimney=1.0, sunk=max(3, h-low+0.5))
            c.box(*polar(5, a + math.pi / 2, u, v), a, 7, 2, low - 1, h + 0.3, base, ASHLAR, top_kind=PAVING)
        else:
            c.box(u, v, a, l + 1.0, wide + 1.0, low - 1.0, h + 0.3, base, ASHLAR, top_kind=PAVING)
            elven.house(c, u, v, a, l, wide, h + 0.3, 5.5 + 0.5 * (k % 2), tile, warm if k % 2 else pale)
            if k == 1:
                q = polar(8.6, a + math.pi / 2, u, v)
                c.box(*q, a, 9, 5.5, low - 1, h + 0.3, base, ASHLAR, top_kind=PAVING)
                elven.house(c, *q, a, 9, 5.5, h + 0.3, 3.6, SLATES[3], warm)


def people(c, walks):
    """The folk of Elrond in the gardens, and his Council in the court before the great hall."""
    rng = np.random.default_rng(301)
    robes = ((0.60, 0.59, 0.55), (0.11, 0.21, 0.30), (0.13, 0.27, 0.17), (0.40, 0.24, 0.10), (0.33, 0.37, 0.42), (0.29, 0.16, 0.27))
    x, y = HOUSE
    z = 28.6
    spots = []
    for line in walks:
        spots += strewn(c, rng, line, 9, 1.0)
    for _ in range(26):
        # The lower terrace and its rail over the valley.
        spots.append((x + rng.uniform(-70, 70), y - 41 + rng.uniform(-1.6, 1.6), rng.choice((-math.pi / 2, 0, math.pi)) + rng.normal(0, 0.4), z - 2.2))
    for _ in range(14):
        spots.append((x - rng.uniform(8, 32), y - rng.uniform(9, 15), rng.uniform(0, TAU), z))
    thinned(c, rng, spots, robes, 1.98)
    # The Council sits in a ring; Frodo has laid the Ring on the stone in the middle.
    ox, oy = x + 14.5, y - 10.5
    c.lathe(ox, oy, [(0.62, z), (0.50, z + 0.14), (0.34, z + 0.2), (0.32, z + 0.7), (0.56, z + 0.82), (0, z + 0.82)], elven.IVORY, PLASTER, 12)
    rim = np.linspace(0, TAU, 13)
    c.tube(np.column_stack([ox + 0.075 * np.cos(rim), oy + 0 * rim, z + 0.92 + 0.075 * np.sin(rim)]), 0.02, (0.95, 0.66, 0.16), GLOW, 5)
    seats = np.linspace(0, TAU, 13)[:-1] + math.pi / 2
    for k, a in enumerate(seats):
        q = polar(4.3, a, ox, oy)
        c.box(*q, a, 0.7, 0.8, z, z + 0.46, (0.34, 0.24, 0.13), TIMBER)
        c.box(*polar(0.38, a, *q), a, 0.08, 0.8, z + 0.4, z + (1.9 if k == 0 else 1.35), (0.34, 0.24, 0.13), TIMBER)
        p, turn, low = polar(-0.12, a, *q), a + math.pi, z - 0.28
        if k == 0:
            # Elrond, with a circlet of silver.
            person(c, *p, low, turn, 2.0, (0.30, 0.13, 0.10), DARK)
            c.lathe(*p, [(0.15, low + 1.88), (0.165, low + 1.93), (0.15, low + 1.96)], (0.62, 0.64, 0.68), METAL, 9)
        elif k in (1, 2, 10, 11):
            # Glorfindel, Erestor, Galdor of the Havens and Legolas.
            person(c, *p, low, turn, 1.95, {1: (0.62, 0.60, 0.50), 2: (0.12, 0.18, 0.30), 10: (0.42, 0.46, 0.50), 11: (0.15, 0.28, 0.11)}[k], FAIR if k in (1, 11) else DARK)
        elif k in (3, 4):
            dwarf(c, *p, z - 0.05, turn, rng)
        elif k == 5:
            fellowship(c, [None, (*p, turn)], rng, low)
        elif k == 6:
            fellowship(c, [(*p, turn)], rng, low)
        elif k == 9:
            wizard(c, *p, low, turn, light=False, hat=False)
        else:
            hobbit(c, *p, z + 0.12, turn, rng, (0.36, 0.30, 0.09) if k == 7 else (0.16, 0.22, 0.13), hair=(0.55, 0.53, 0.50) if k == 7 else None)
    for u, v in ((-52, -33), (54, -32)):
        table(c, x + u, y + v, 0.04, 7, z - 2.2, rng)


FORD = (3200.0, 0.0)


def pursuit(c, road, climb):
    """Frodo on Asfaloth turns on the far bank; the Nine are at the Ford and the flood takes the first of them."""
    ox, oy = FORD
    rng = np.random.default_rng(303)
    black = (0.018, 0.017, 0.020)
    def nazgul(x, y, z, a):
        rider(c, x, y, z, a, 1.75, rng, (0.030, 0.028, 0.030), black, black, 2.15)
        # A hood without a face.
        c.lathe(x, y, [(0.42, z + 1.95), (0.27, z + 2.5), (0.20, z + 2.95), (0.17, z + 3.15), (0, z + 3.32)], black, PLASTER, 8)
        q = polar(0.35, a - 0.9, x, y)
        c.tube([(*q, z + 2.4), (*polar(0.9, a, *q), z + 3.5)], 0.035, (0.52, 0.56, 0.60), METAL, 4, 0.008)
    for u, v, a in ((-7, 6, 0.4), (3, -3, 0.1), (12, 9, 0.5)):
        nazgul(ox + u, oy + v, -0.55, a)
    for u, v, a in ((-37, -5, 0.1), (-44, 5, 0.2), (-51, -8, 0.0), (-60, 3, 0.1), (-69, -4, 0.0), (-46, -15, 0.4)):
        nazgul(ox + u, oy + v, c.at(ox + u, oy + v) + 0.1, a)
    # Glorfindel and Strider come up behind with burning brands.
    for k, (u, v) in enumerate(((-88, 5), (-92, -3), (-98, 2), (-100, -4), (-101, 4))):
        x, y = ox + u, oy + v
        z = c.at(x, y) + 0.1
        if k < 2:
            person(c, x, y, z, 0.1, 1.98, ((0.62, 0.61, 0.56), (0.12, 0.15, 0.10))[k], (FAIR, DARK)[k])
        else:
            hobbit(c, x, y, z, 0.1, rng)
        q = polar(0.4, -0.5, x, y)
        c.tube([(*q, z + 1.0), (*q, z + 1.75)], 0.035, OAK, TIMBER, 4)
        c.flame(*q, z + 1.7, 0.7, 4)
    x, y = climb[7][:2]
    z = c.at(x, y)
    rider(c, x, y, z + 0.1, math.atan2(oy - y, ox - x), 1.75, rng, (0.80, 0.79, 0.75), (0.16, 0.22, 0.13), (0.17, 0.09, 0.04), 1.25)


def ford(c):
    """The Loudwater rises at the Ford and the flood comes down."""
    noise, rng = c.noise, c.rng
    ox, oy = FORD
    river = spline([(ox + 40, oy + 900), (ox - 30, oy + 520), (ox + 26, oy + 240), (ox, oy), (ox - 22, oy - 260), (ox + 40, oy - 560), (ox - 10, oy - 900)], 10)
    road = spline([(ox - 900, oy - 60), (ox - 420, oy + 14), (ox - 120, oy - 4), (ox - 24, oy)], 8)
    climb = spline([(ox + 24, oy), (ox + 40, oy + 26), (ox + 62, oy + 34), (ox + 74, oy - 2), (ox + 96, oy - 20), (ox + 124, oy + 14), (ox + 170, oy + 30), (ox + 420, oy - 20), (ox + 800, oy + 60)], 6)

    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        d, _ = gap(x, y, river)
        east = np.where(x > ox + 0.02 * (y - oy), d, 0)
        wild = noise.broken(x, y, 170, 5)
        z = 3.2 + 1.6 * noise.soft(x, y, 90)
        z = z + 40 * smooth(26, 92, east + 9 * noise(x, y, 46)) + 9 * (wild - 0.4) * smooth(30, 110, east)
        z = z + np.maximum(0, east - 230) * (0.25 + 1.1 * wild) * 0.75
        z = z + 24 * smooth(330, 520, np.where(x < ox, d, 0)) * smooth(26, 110, gap(x, y, road)[0]) * (0.5 + wild)
        shallow = -0.5 - 3.6 * smooth(12, 60, np.abs(y - oy))
        z = z + (shallow - z) * smooth(33, 20, d)
        for line, rise in ((road, ((0, 6), (0.6, 3.4), (1, 0.6))), (climb, ((0, 0.6), (0.075, 12), (0.16, 27), (0.24, 42), (0.5, 60), (1, 150)))):
            g, t = gap(x, y, line)
            z = z + (np.interp(t, *zip(*rise)) - z) * smooth(9, 3.4, g)
        return z

    def extra(x, y, z, slope):
        yield smooth(2.4, 0.8, z), (0.33, 0.31, 0.27), ROCK

    before = c.height
    xs = np.concatenate([np.arange(-900, -210, 40), np.arange(-200, 201, 6), np.arange(214, 900, 26)])
    ys = np.concatenate([np.arange(-900, -190, 40), np.arange(-180, 301, 6.6), np.arange(320, 900, 40)])
    c.ground(xs + ox, ys + oy, height, c.land((0.150, 0.150, 0.055), (0.27, 0.225, 0.175), snow=420, extra=extra, steep=(0.62, 1.05)))
    c.river(river, 58, 0.35, (0.045, 0.10, 0.10))
    c.road(road[:-2], 6, (0.30, 0.25, 0.17), GRASS, lift=0.25)
    c.road(climb[3:], 2.6, (0.31, 0.25, 0.17), GRASS, lift=0.25)
    foam, white = (0.62, 0.68, 0.70), (0.80, 0.83, 0.84)
    # Three walls of water, one behind the other, plumed with foam.
    for n, (at, high) in enumerate(((70, 6.0), (112, 9.0), (166, 12.0))):
        k = int(np.argmin(np.abs(river[:, 1] - (oy + at))))
        cx = river[k, 0]
        us = np.linspace(-29, 29, 34)
        lean = np.linspace(0, 1, 9)
        crest = high * (0.75 + 0.25 * np.sin(us / 5.0 + n) + 0.12 * np.sin(us / 1.9 + 2 * n)) * np.clip((31 - np.abs(us)) / 9, 0.12, 1)
        front = np.stack([np.stack([cx + us, oy + at - 9 * np.sin(t * 2.0) + 3 * np.sin(us / 7 + n) + 9 * (1 - t), 0.3 + crest * np.sin(t * math.pi / 2)], 1) for t in lean])
        back = np.stack([np.stack([cx + us, front[-1, :, 1] + 34 * t, 0.3 + crest * (1 - t) ** 1.6], 1) for t in lean])
        c.surface(front, (0.40, 0.48, 0.49), FALLS, mark=foam_mark(np.broadcast_to((0.55 + 0.45 * lean)[:, None], front.shape[:2])))
        c.surface(back, (0.36, 0.45, 0.47), FALLS, mark=foam_mark(np.broadcast_to((1 - 0.45 * lean)[:, None], back.shape[:2])))
        for u, h, y in zip(us[2:-2:4], crest[2:-2:4], front[-1, 2:-2:4, 1]):
            horse(c, cx + u + rng.uniform(-1.4, 1.4), y - rng.uniform(0, 3), h * rng.uniform(0.55, 0.8), 1.0 + 0.10 * high, white)
        for _ in range(150):
            u = rng.uniform(-28, 28)
            y = oy + at - rng.uniform(-6, 9)
            c.blob(cx + u, y, float(np.interp(u, us, crest)) * rng.uniform(0.3, 1.0), rng.uniform(0.35, 1.3), foam, PLASTER, 0.6, 0.4, 3, 6)
    for _ in range(120):
        u, v = rng.uniform(-34, 34), rng.uniform(-240, 260)
        k = int(np.argmin(np.abs(river[:, 1] - (oy + v))))
        if abs(v) > 11:
            c.boulder(river[k, 0] + u, oy + v, rng.uniform(0.6, 2.6), color=(0.25, 0.235, 0.21))
    pursuit(c, road, climb)
    clear = lambda x, y: gap(x, y, river)[0] > 38 and gap(x, y, road)[0] > 9 and gap(x, y, climb)[0] > 7
    c.spread(260, (ox - 260, ox - 40, oy - 240, oy + 300), lambda x, y: clear(x, y) and noise(x, y, 60) > 0.15, (3, 5.5), 0.5, detail=1)
    c.spread(900, (ox - 800, ox + 700, oy - 800, oy + 800), lambda x, y: clear(x, y) and noise(x, y, 110) > (0.35 if x < ox and x > ox - 330 else -0.25) and c.at(x, y) < 260, (4, 7.5), 0.9, steep=1.3)
    c.height = before


def horse(c, x, y, z, s, color):
    """The neck and head of a horse in the foam, facing down the river."""
    p = lambda v, h, u=0.0: (x + u * s, y - v * s, z + h * s)
    c.tube([p(-3.0, -0.5), p(-1.0, 0.75), p(0.55, 1.75)], 0.80 * s, color, PLASTER, 7, 0.34 * s)
    c.tube([p(0.35, 1.8), p(1.1, 1.62), p(1.85, 1.1)], 0.37 * s, color, PLASTER, 7, 0.17 * s)
    for side in (-1, 1):
        c.lathe(*p(0.45, 0, 0.17 * side)[:2], [(0.10 * s, z + 1.98 * s), (0, z + 2.45 * s)], color, PLASTER, 4)
    for t in np.linspace(0, 1, 6):
        # A frothing mane, blown back.
        c.blob(*p(-2.3 + 2.4 * t, 0.95 + 1.15 * t), (0.62 - 0.32 * t) * s, color, PLASTER, 0.8, 0.4, 3, 5)
