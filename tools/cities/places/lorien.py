"""Caras Galadhon: the city of the Galadhrim on its hill of mallorn-trees.

The Fellowship of the Ring, book II, chapter 7. A deep fosse and a high green wall round a
green hill thronged with mallorns taller than any the travellers had seen, a road of white
stone outside, a bridge to the gates in the south-west, lamps in the boughs, stairs and
lawns, a fountain, and the hall of Celeborn on the greatest tree beside it.
Chapter 6 shows Cerin Amroth, which stands apart here: a green mound with a double crown of trees, the
outer ring white and leafless, the inner ring mallorns, a white flet in the midst, elanor and niphredil.
"""

import math

import numpy as np

import elven
from folk import FAIR, fellowship, hobbit, strewn, thinned
from kit import *
from lamps import guard, person

# The high city is a raised, asymmetric woodland spur, not a perfect disk.
GATE = math.radians(-118)
GREATEST = (-31.0, 36.0)
# A handful of linked ceremonial/residential platforms form an original
# interpretation of the city's vertical movement, not a textual claim that
# Tolkien specifies suspended bridges or this precise network.
CANOPY_SITES = (GREATEST, (42.0, 44.0), (30.0, -29.0), (-51.0, -49.0))
CANOPY_EDGES = ((0, 1), (1, 2), (2, 3))
GREATEST_HEIGHT = 61.0
RIVER_LEVEL = -1.6
CERIN = (3000.0, 0.0)
LEAVES_ = (0.46, 0.30, 0.055)
BARK = (0.36, 0.36, 0.33)
PALEWOOD = (0.50, 0.45, 0.35)
LAMPS = ((0.80, 0.42, 0.10), (0.48, 0.60, 0.66), (0.20, 0.55, 0.20))


def rim(t):
    """Radius of the wall at an angle."""
    return 228 + 14 * np.sin(np.asarray(t) + 0.6) - 8 * np.sin(3 * -np.asarray(t) + 1) - 5 * np.sin(5 * -np.asarray(t))


SILVER = spline([(-1100, -520), (-700, -470), (-380, -500), (-60, -430), (260, -470), (560, -420), (798, -382)], 12)
ANDUIN = spline([(815, 1090), (760, 680), (825, 350), (855, 20), (798, -382), (872, -790), (815, -1090)], 13)


def terrain(noise):
    def height(x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        r, a = np.hypot(x, y), np.arctan2(y, x)
        e = r - rim(a)
        # Smooth, uneven shoulders continue the hill into the woodland, keeping
        # the fountain and mirror at their original scene elevations.
        hill = 40 * smooth(-8, -205, e + 11 * noise(x, y, 77))
        hill += 3.5 * noise.broken(x, y, 42, 3) * smooth(-4, -24, e) * smooth(-190, -116, e)
        fosse = -11 * smooth(3, 14, e) * smooth(38, 26, e)
        land = (2.0 + 13 * np.exp(-((x + 480)/390)**2 - ((y - 320)/530)**2)
                + 10 * np.exp(-((x - 240)/430)**2 - ((y - 590)/380)**2)
                + 5.5 * noise.broken(x, y, 140, 3)) * smooth(39, 95, e)
        glade = np.hypot(x - 56, y + 158)
        z = hill + fosse + land
        z = z + (3.0 - z) * smooth(27, 15, glade)
        z = np.where(r < 25, 39.2, z)
        silver, _ = gap(x, y, SILVER)
        anduin, _ = gap(x, y, ANDUIN)
        z = carve(z, silver, -5.8, 15, 17)
        return carve(z, anduin, -8, 64, 28)
    return height


def build():
    c = City(1980)
    noise = c.noise
    height = terrain(noise)
    spiral = [polar(q, GATE + 0.9 * ((222 - q) / 222) ** 1.4 * 3.2) for q in range(222, 26, -5)]
    paths = [np.array(spiral)] + [np.array([polar(q, -t - 0.5 * math.sin(q / 60)) for q in range(30, 206, 6)]) for t in (0.4, 2.9, 4.4, 5.5)]

    def extra(x, y, z, slope):
        lit = smooth(0.1, 0.7, noise(x, y, 14)) * 0.5
        # Fallen golden leaves gather in clumps under the crowns; turf remains
        # visible around the lawn and in the low riverbanks.
        yield lit * smooth(23, 44, np.hypot(x, y)), (0.23, 0.185, 0.048), GRASS
        river, _ = gap(x, y, SILVER)
        yield smooth(32, 20, river) * smooth(-2, 1, z), (0.18, 0.20, 0.10), SOIL

    grid = np.unique(np.concatenate([np.arange(-1100, 1101, 24), np.arange(-300, 301, 6), np.arange(720, 951, 10), [1100]]))
    c.ground(grid, grid, height, c.land((0.12, 0.19, 0.045), extra=extra))
    c.river(SILVER, 32, RIVER_LEVEL + .025, color=(0.045, 0.12, 0.12))
    c.river(ANDUIN, 136, RIVER_LEVEL, color=(0.04, 0.105, 0.12))
    white = (0.62, 0.61, 0.56)
    ring = np.array([polar(rim(t) + 46, t) for t in np.linspace(0, TAU, 170)])
    c.road(ring, 8, white, lift=0.25)
    # The access road ends at the outer river bank rather than continuing
    # underneath a water sheet. A small turning area meets the circular road.
    c.road([polar(q, GATE) for q in np.linspace(rim(GATE)+44, 442, 67)], 8, white, lift=0.38)
    for k, line in enumerate(paths):
        c.road(line, 5.5 if k == 0 else 3, white, lift=0.22)
        # Stairs of white stone where the hill steepens.
        for p, q in zip(line[4:-2:9], line[5:-1:9]):
            a = math.atan2(*(q - p)[::-1])
            c.stairs(*p, a, 4.6 if k == 0 else 3, c.at(*p), c.at(*q) + 0.2, math.hypot(*(q - p)), (0.62, 0.61, 0.56), 7)

    wall(c, white)
    brook = spline([(0, -8), (16, -34), (30, -70), (24, -104), (44, -138), (58, -166), (70, -212)], 4)
    c.road(brook[:-9], 3.6, white, lift=0.1)
    c.road(brook[:-9], 2.4, (0.05, 0.12, 0.11), WATER, lift=0.24)
    fountain(c, white)
    mirror(c, white)

    placed = [(0, 0, 25), (56, -158, 28)]
    platforms = []
    geometry = ((26, GREATEST_HEIGHT), (19, 53.0), (18, 51.0), (17, 48.0))
    for i, ((x, y), (r, h)) in enumerate(zip(CANOPY_SITES, geometry)):
        links = [CANOPY_SITES[b if a == i else a] for a, b in CANOPY_EDGES if i in (a, b)]
        exits = [math.atan2(v-y, u-x) for u, v in links]
        placed.append((x, y, r))
        platforms.append(mallorn(c, x, y, r, h, grand=i == 0,
                                  flet=True, platform_level=0.47, exits=exits))
    for i, j in CANOPY_EDGES:
        canopy_walk(c, platforms[i], platforms[j])

    tries = 0
    while tries < 5000 and len(placed) < 107:
        tries += 1
        x, y = polar(210 * math.sqrt(c.rng.random()), c.rng.uniform(0, TAU))
        r = c.rng.uniform(10, 17.5)
        if math.hypot(x, y) > rim(math.atan2(y, x)) - 13 or min(gap(x, y, p)[0] for p in (*paths, brook)) < 5.5:
            continue
        if any(math.hypot(x-u, y-v) < 0.68 * (r+w) for u, v, w in placed):
            continue
        # Do not put another tree trunk or low branch through an elevated path.
        if min(gap(x, y, np.array([CANOPY_SITES[a], CANOPY_SITES[b]]))[0]
               for a,b in CANOPY_EDGES) < 15:
            continue
        placed.append((x, y, r))
        h = float(np.clip(r * c.rng.uniform(2.85, 3.65), 30, 58))
        mallorn(c, x, y, r, h, flet=len(placed) % 3 == 0)

    # Forest encircles the city in irregular stands rather than a uniform
    # scattering. The eastern lowlands run to the broad north-south Anduin.
    rng = np.random.default_rng(198001)
    for i in range(4100):
        x, y = polar(278 + 790 * rng.random() ** 1.18, rng.uniform(0, TAU))
        e = math.hypot(x, y) - rim(math.atan2(y, x))
        if e < 65 or gap(x, y, SILVER)[0] < 25 or gap(x, y, ANDUIN)[0] < 77:
            continue
        if away(math.atan2(y, x), GATE) * math.hypot(x, y) < 14 and math.hypot(x,y) < 480:
            continue
        stand = noise.soft(x, y, 155) + 0.4 * noise(x, y, 60)
        if rng.random() > np.clip(0.64 + 0.38*stand, 0.06, 0.95):
            continue
        r = rng.uniform(7.2, 12.5) * (0.90 + 0.18 * smooth(-0.3, 0.5, stand))
        c.tree(x, y, r, color=np.asarray(LEAVES_) * rng.uniform(0.66, 1.15),
               trunk=BARK, tall=rng.uniform(1.65, 2.2), detail=-1)
    # Irregular understorey and low dry woodland rocks, clear of the road,
    # city wall and characters around the fountain/mirror.
    for i in range(900):
        x, y = polar(250 * rng.random()**0.65, rng.uniform(0, TAU))
        if math.hypot(x,y) < 27 or math.hypot(x-56,y+158) < 27 or min(gap(x,y,p)[0] for p in (*paths,brook)) < 5:
            continue
        z = c.at(x,y)
        if rng.random() < .32:
            c.blob(x,y,z-.15,rng.uniform(.7,1.9),(.22,.24,.14),ROCK,tall=.45,rings=2,sides=6)
        else:
            c.blob(x,y,z+.25,rng.uniform(.8,2.4),(.14,.23,.05),LEAVES,tall=.52,rings=2,sides=6)
    people(c, paths, ring)
    cerin_amroth(c)
    c.reach = 24
    return c



def wall(c, white):
    t = np.linspace(GATE + 0.07, GATE + TAU - 0.05, 190)
    line = np.array([polar(rim(q) - 2, q) for q in t])
    z = c.height(line[:, 0], line[:, 1])
    c.wall(line, z - 9, z + 14, 6, (0.13, 0.20, 0.07), LEAVES, batter=0.12, merlons=0, course=False)
    for q in t[::3]:
        c.blob(*polar(rim(q) - 2, q), c.at(*polar(rim(q) - 2, q)) + 13.6, 3.6, (0.12, 0.19, 0.06), rings=2, sides=6, tall=0.6)
    # The ends of the wall overlap in a deep lane, and tall gates stand between them, hung with lamps.
    inner = np.array([polar(rim(q) - 17, q) for q in np.linspace(GATE - 0.12, GATE + 0.14, 12)])
    c.wall(inner, 0, 14, 5, (0.13, 0.20, 0.07), LEAVES, batter=0.1, merlons=0, course=False)
    g = polar(rim(GATE) - 1, GATE)
    z = c.at(*polar(rim(GATE) - 8, GATE))
    elven.gate(c, *g, z - 0.5, GATE, 9, 15, 3, white)
    for side in (-1, 1):
        x, y = polar(side * 9.5, GATE + math.pi / 2, *g)
        # The towers draw their shades apart, so the trees keep their places.
        state = c.rng.bit_generator.state
        elven.tower(c, x, y, z, 3, 22, white, (0.14, 0.22, 0.19), foot=10, levels=2)
        c.rng.bit_generator.state = state
        lamp(c, *polar(3.6, GATE, x, y), z + 14, 0.7)
        c.box(*polar(side * 5, GATE + math.pi / 2, *polar(-3, GATE, *g)), GATE + side * 0.6, 5, 0.4, z, z + 10, (0.42, 0.40, 0.33), TIMBER)
    # The bridge over the fosse.
    a, b = polar(rim(GATE) + 44, GATE), polar(rim(GATE) + 1, GATE)
    c.bridge((*a, c.at(*a) + 0.4), (*b, z + 0.2), 8, 1.2, white, 3, 1.6, 0.9, foot=-12, pier=2.2)


def lamp(c, x, y, z, r=0.45):
    c.blob(x, y, z, r, LAMPS[c.rng.integers(3)], GLOW, rough=0, rings=3, sides=6, base=-1)


def mallorn(c, x, y, r, h, flet=False, grand=False, platform_level=None, exits=()):
    """A silver trunk, tiers of level boughs, and a high crown of gold."""
    rng = c.rng
    z = c.at(x, y)
    w = r * 0.10 + 0.5
    root_rng = own_numbers(x, y)
    for k in range(6 if grand else 4):
        a = k * TAU/(6 if grand else 4) + root_rng.uniform(-.33,.33)
        q = polar(w*root_rng.uniform(2.25,3.15), a, x, y)
        m = polar(w*1.25,a,x,y)
        c.tube([(x,y,z+1.8*w),(*m,c.at(*m)+0.8*w),(*q,c.at(*q)-.25)],
               w*.40,BARK,PLASTER,6,r1=w*.06)
    c.lathe(x, y, [(w * 2.6, z - 1.5), (w * 1.6, z + w * 1.4), (w * 1.15, z + h * 0.16), (w, z + h * 0.45), (w * 0.62, z + h * 0.8), (0.1, z + h * 0.97)], BARK, PLASTER, 10)
    boughs = 13 if grand else 9
    for k in range(boughs):
        t = (0.60 if exits else 0.42) + (0.37 if exits else 0.52) * k / boughs
        a = k * 2.4 + rng.uniform(-0.3, 0.3)
        reach = r * (1.05 - 0.75 * ((t - 0.45) / 0.5) ** 2) * rng.uniform(0.75, 1)
        reach = max(reach, r * 0.35)
        rise = h * rng.uniform(0.05, 0.10)
        p = [(*polar(reach * u, a, x, y), z + h * t + rise * u**2.2) for u in (0.0, 0.45, 0.95)]
        for (p0, w0), (p1, w1) in zip(zip(p, (0.42, 0.26)), zip(p[1:], (0.26, 0.08))):
            p0, p1 = np.asarray(p0), np.asarray(p1)
            s = np.array([-math.sin(a), math.cos(a), 0])
            up = np.array([0, 0, 1])
            q = np.linspace(0, TAU, 5)
            loop = lambda o, d: o + w * d * (np.cos(q)[:, None] * up + np.sin(q)[:, None] * s)
            c.surface(np.stack([loop(p0, w0), loop(p1, w1)])[:, ::-1], BARK, PLASTER, True)
        for u, size in ((0.95, 0.30), (0.58, 0.25)):
            size *= r * rng.uniform(0.85, 1.25)
            q = polar(reach * u, a + rng.uniform(-0.2, 0.2), x, y)
            c.blob(*q, z + h * t + rise * u**2 + size * 0.42, size, np.asarray(LEAVES_) * rng.uniform(0.7, 1.25), tall=0.62, rings=3, sides=6)
    for k in range(4):
        q = polar(r * rng.uniform(0, 0.3), k * 1.7, x, y)
        c.blob(*q, z + h * rng.uniform(0.86, 1.0), r * rng.uniform(0.24, 0.36), np.asarray(LEAVES_) * rng.uniform(0.9, 1.35), tall=0.8, rings=3, sides=6)
    levels = (0.30, 0.47, 0.64) if grand else ((platform_level if platform_level is not None else rng.uniform(0.37, 0.47)),) if flet else ()
    linked_platform = None
    for n, t in enumerate(levels):
        size = r * (0.64 if exits and not grand else 0.5 if not grand else (0.42, 0.80, 0.42)[n])
        if (grand and n==1) or (exits and not grand):
            linked_platform = (x,y,size,z+h*t)
        level = z + h * t
        # A flet: a floor of pale wood round the trunk, with a light rail and lamps.
        c.lathe(x, y, [(w * 1.2, level - size * 0.32), (size * 0.72, level - 0.9), (size, level - 0.5), (size, level), (0.1, level)], PALEWOOD, TIMBER, 18)
        rail = [polar(size - 0.3, q, x, y) for q in np.linspace(0, TAU, 19)]
        for p, q in zip(rail, rail[1:]):
            mid_angle = math.atan2((p[1]+q[1])/2-y,(p[0]+q[0])/2-x)
            if linked_platform and linked_platform[3] == level and any(away(mid_angle, a) < .20 for a in exits):
                continue
            m, d = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), math.atan2(q[1] - p[1], q[0] - p[0])
            c.box(*m, d, math.dist(p, q) + 0.05, 0.12, level + 0.9, level + 1.02, PALEWOOD, TIMBER)
            c.box(*p, d, 0.14, 0.14, level, level + 0.95, PALEWOOD, TIMBER, top=False)
        for q in range(5):
            lamp(c, *polar(size - 0.3, q * TAU / 5 + n, x, y), level + 1.7, 0.42)
        if grand and n == 1:
            # The oval hall with green walls, silver doors and a golden roof.
            for q in range(18):
                a = q * TAU / 18
                p0, p1 = polar(size * 0.76, a, x, y), polar(size * 0.76, a + TAU / 18, x, y)
                c.quads([(*p0, level), (*p1, level), (*p1, level + 6.5), (*p0, level + 6.5)], (0.17, 0.30, 0.16), PLASTER)
                m = a + math.pi / 18
                c.window(*polar(size * 0.76 * math.cos(math.pi / 18), m, x, y), level + (0 if q % 6 == 0 else 1.2), m, 2.2, 4.4 if q % 6 == 0 else 3.6, color=(0.50, 0.50, 0.48) if q % 6 == 0 else (0.55, 0.30, 0.07), frame=0.25, glow=q % 6 != 0, pointed=True)
            c.lathe(x, y, [(size * 0.90, level + 6.3), (size * 0.66, level + 7.8), (size * 0.40, level + 10.6), (size * 0.22, level + 14.2), (w, level + 17)], (0.55, 0.38, 0.10), TILES, 18)
            for q in range(9):
                a = q * TAU / 9
                elven.slab(c, *polar(size * 0.80, a, x, y), level + 6, a, elven.leaf(size * 0.10, size * 0.42), 0.25, PALEWOOD, TIMBER)
            elven.arcade(c, [polar(size * 0.92, a, x, y) for a in np.linspace(0, TAU, 19)], level, 6, 5.6, 0.2, PALEWOOD)
        else:
            a = (exits[0] + math.pi if exits else rng.uniform(0, TAU))
            u, v = polar(size * 0.48, a, x, y)
            c.box(u, v, a, size * 0.62, size * 0.9, level, level + 3, PALEWOOD, TIMBER, top=False)
            elven.roof(c, u, v, a + math.pi / 2, size * 0.9, size * 0.62, level + 3, size * 0.62, (0.17, 0.25, 0.20), 0.6, hip=0.9, steps=3, across=4, trim=PALEWOOD, crest=grand)
            for side in (-1, 1):
                c.window(*polar(size * 0.31, a, *polar(side * size * 0.22, a + math.pi / 2, u, v)), level + 0.5, a, 0.9, 1.9, color=(0.55, 0.30, 0.07), frame=0.1, glow=True, pointed=True)
        if linked_platform and linked_platform[3] == level:
            for k in range(3):
                a = (exits[0]+1.05+k*.65) if exits else k*TAU/3
                q = polar(size*.83,a,x,y)
                person(c,*q,level,a+math.pi,1.96,(.36,.45,.35),FAIR)
    if levels:
        # A stair winds up round the trunk.
        top = levels[1 if grand else 0] * h
        turns = top / 11
        q = np.linspace(0, 1, int(turns * 13) + 2)
        near, far = w * 1.35, w * 1.35 + 1.7
        rows = [np.array([(*polar(d + (w * 1.2) * (1 - min(1, 6 * u)), u * turns * TAU, x, y), z + 0.5 + top * u) for u in q]) for d in (far, near)]
        c.surface(np.stack(rows), PALEWOOD, TIMBER)
        c.surface(np.stack(rows)[:, ::-1] - (0, 0, 0.18), PALEWOOD, TIMBER)
        c.surface(np.stack([rows[0], rows[0] + (0, 0, 0.95)]), PALEWOOD, TIMBER)
    return linked_platform


def canopy_walk(c, a, b):
    ax,ay,ar,az = a
    bx,by,br,bz = b
    heading = math.atan2(by-ay,bx-ax)
    start = np.asarray([*polar(ar-.45,heading,ax,ay),az+.02])
    end = np.asarray([*polar(-br+.45,heading,bx,by),bz+.02])
    q = np.linspace(0,1,max(8,round(np.linalg.norm(end-start)/1.35)))
    center = start + (end-start)*q[:,None]
    center[:,2] -= 1.5*4*q*(1-q)
    side = np.array([-math.sin(heading),math.cos(heading),0.])
    rows = [center + side*offset for offset in (-1.15,1.15)]
    c.surface(np.stack(rows[::-1]), PALEWOOD, TIMBER, uv=np.stack(rows[::-1])[...,:2])
    c.surface(np.stack(rows)-[0,0,.22], PALEWOOD, TIMBER)
    for row in rows:
        c.tube(row-[0,0,.19],.12,PALEWOOD,TIMBER,5)
        c.tube(row+[0,0,1.06],.09,PALEWOOD,TIMBER,5)
        for p in row[::3]:
            c.tube([p-[0,0,.1],p+[0,0,1.06]],.075,PALEWOOD,TIMBER,5)
    for p in center[2:-2:5]:
        c.box(p[0],p[1],heading,1.0,2.30,p[2]-.05,p[2]+.04,PALEWOOD,TIMBER)
    mid=center[len(center)//2]
    person(c,mid[0],mid[1],mid[2]+.03,heading,1.97,(.44,.49,.40),FAIR)
    return center


def fountain(c, white):
    z = 39.2
    c.lathe(0, 0, [(22, z - 0.4), (22, z + 0.15), (0, z + 0.15)], (0.13, 0.22, 0.05), GRASS, 36)
    c.lathe(0, 0, [(11.5, z), (11.5, z + 0.4), (8.8, z + 0.4), (8.8, z + 1.2), (8.1, z + 1.2), (8.1, z + 0.6), (0, z + 0.6)], white, ASHLAR, 32)
    c.lathe(0, 0, [(8.08, z + 0.9), (0, z + 0.9)], (0.06, 0.14, 0.13), WATER, 32)
    c.lathe(0, 0, [(0.9, z + 0.5), (0.5, z + 2.4), (2.6, z + 3.2), (2.5, z + 3.4), (0.3, z + 3.1), (0.25, z + 4.6), (0, z + 4.7)], white, PLASTER, 16)
    for k in range(10):
        a = k * TAU / 10
        p = [(*polar(0.2 + 5.4 * u, a), z + 4.6 + 6.4 * u - 9.5 * u * u) for u in np.linspace(0, 1, 9)]
        c.fall(np.array(p), 0.35, lift=0)
    for k in range(6):
        x, y = polar(18, k * TAU / 6 + 0.3)
        c.lathe(x, y, [(0.25, z), (0.12, z + 4)], white, METAL, 6)
        lamp(c, x, y, z + 4.3, 0.5)


def mirror(c, white):
    """The hollow with Galadriel's basin beside the stream."""
    x, y = 65, -156
    z = c.at(x, y)
    c.lathe(x, y, [(1.5, z - 0.3), (1.1, z + 0.3), (0.45, z + 0.6), (0.42, z + 1.3), (1.5, z + 1.75), (1.4, z + 1.85), (0, z + 1.6)], white, PLASTER, 18)
    c.lathe(x, y, [(1.36, z + 1.78), (0, z + 1.78)], (0.10, 0.17, 0.18), WATER, 18)
    top = polar(27, 1.25, 56, -158)
    c.stairs(61, -149, 1.25, 3, z, c.at(*top) + 0.3, 18, white, 22)
    for k in range(34):
        a = 1.9 + k * (TAU - 1.3) / 33
        q = polar(24 + 1.4 * math.sin(k * 2), a, 56, -158)
        c.blob(*q, c.at(*q) + 1.6, 3.2, (0.075, 0.13, 0.04), rings=3, sides=6)


ROBES = ((0.42, 0.45, 0.43), (0.62, 0.61, 0.56), (0.20, 0.30, 0.22), (0.34, 0.36, 0.30), (0.50, 0.40, 0.16), (0.28, 0.36, 0.44))


def people(c, paths, ring):
    """The Galadhrim on the stairs and lawns, the pavilion of the Company, and the Lady at her Mirror."""
    rng = np.random.default_rng(311)
    spots = strewn(c, rng, paths[0], 70, 2.2, 0.35) + strewn(c, rng, ring, 60, 3.2)
    for line in paths[1:]:
        spots += strewn(c, rng, line, 16, 1.1)
    spots += strewn(c, rng, [polar(q, GATE) for q in range(280, 420, 9)], 22, 3.2)
    for _ in range(34):
        a = rng.uniform(0, TAU)
        if away(a, 0.9) > 0.5:
            spots.append((*polar(rng.uniform(12.6, 21), a), a + math.pi + rng.normal(0, 0.8), 39.36))
    thinned(c, rng, spots, ROBES, 1.98)
    g = polar(rim(GATE) - 1, GATE)
    z = c.at(*polar(rim(GATE) - 8, GATE))
    for side in (-1, 1):
        for d in (5, 9):
            q = polar(side * 5.4, GATE + math.pi / 2, *polar(d - 12, GATE, *g))
            guard(c, *q, c.at(*q), GATE, (0.32, 0.35, 0.32))
    # The Company rests in a pavilion on the lawn beside the fountain.
    x, y = polar(16.4, 0.9)
    cloth = (0.62, 0.62, 0.58)
    c.lathe(x, y, [(3.1, 41.1), (2.4, 41.9), (0.6, 43.6), (0, 44.6)], cloth, PLASTER, 12)
    for k in range(9):
        q = polar(2.9, 0.9 + math.pi + (k + 0.5) * TAU / 9, x, y)
        c.tube([(*q, 39.3), (*q, 41.2)], 0.05, PALEWOOD, TIMBER, 4)
    c.lathe(x, y, [(2.95, 41.12), (2.95, 40.75)], (0.20, 0.33, 0.24), PLASTER, 12)
    turn = 0.9 + math.pi
    fellowship(c, [(*polar(4.6, turn + 0.5, x, y), turn, 39.36), (*polar(4.8, turn - 0.6, x, y), turn - 0.5, 39.36), (*polar(6, turn, x, y), 0.9, 39.36), (*polar(5.6, turn - 0.25, x, y), 1.2, 39.36), None, None, (*polar(1.2, 0.2, x, y), turn, 39.36), (*polar(1.2, 2.2, x, y), turn, 39.36)], rng)
    # Galadriel stands across the basin; Frodo looks into the water and Sam waits behind him.
    x, y = 65, -156
    z = c.at(x, y)
    a = 2.75
    person(c, *polar(2.5, a, x, y), z, a + math.pi, 2.02, (0.74, 0.74, 0.70), (0.62, 0.47, 0.17))
    c.blob(*polar(2.05, a - 0.12, x, y), z + 1.32, 0.05, (0.75, 0.88, 1.0), GLOW, 1, 0, 3, 6, base=-1)
    q = polar(1.95, a + math.pi, x, y)
    c.box(*q, a, 0.9, 1.4, z - 0.3, z + 0.55, (0.62, 0.61, 0.56), ASHLAR)
    hobbit(c, *q, z + 0.55, a, rng, (0.16, 0.22, 0.13))
    hobbit(c, *polar(3.6, a + math.pi + 0.35, x, y), z, a, rng, (0.30, 0.20, 0.10))


def cerin_amroth(c):
    """The mound where Amroth's house once stood."""
    noise, rng = c.noise, c.rng
    ox, oy = CERIN
    path = np.array([polar(150 - 122 * t, -2.0 + 2.6 * t, ox, oy) for t in np.linspace(0, 1, 60)])

    def height(x, y):
        r = np.hypot(np.asarray(x, float) - ox, np.asarray(y, float) - oy)
        return 24 * smooth(112, 20, r + 6 * noise(x, y, 60)) + 2.5 * noise.soft(x, y, 130) * smooth(90, 160, r)

    before = c.height
    far = np.concatenate([np.arange(-800, -170, 36), np.arange(-168, 169, 7), np.arange(190, 800, 36)])
    c.ground(far + ox, far + oy, height, c.land((0.13, 0.235, 0.05)))
    c.road(path, 2.2, (0.30, 0.31, 0.15), GRASS, lift=0.15)
    mallorn(c, ox, oy, 23, 61)
    # The white flet, high in the boughs of the middle tree.
    level = c.at(ox, oy) + 40
    white = (0.66, 0.65, 0.60)
    c.lathe(ox, oy, [(2, level - 3), (6.6, level - 0.6), (8.6, level - 0.4), (8.6, level), (0.1, level)], white, TIMBER, 20)
    elven.rail(c, [polar(8.3, a, ox, oy) for a in np.linspace(0, TAU, 21)], level, white)
    for u, v, w in ((-1, 1, 0.0), (1, -1, 0.0)):
        c.tube([(ox + 3.2 * u, oy + 3.2 * v, level), (ox + 3.0 * u, oy + 3.0 * v, c.at(ox, oy))], 0.09, white, TIMBER, 5)
    for k in range(9):
        a = k * TAU / 9 + rng.uniform(-0.08, 0.08)
        mallorn(c, *polar(31, a, ox, oy), rng.uniform(12, 15), rng.uniform(42, 50))
    # Aragorn holds a bloom of elanor and remembers; Frodo comes up the path to him.
    foot = polar(19, -1.75, ox, oy)
    fellowship(c, [(*foot, -1.75), None, None, None, (*polar(24, -1.62, ox, oy), 1.5)], np.random.default_rng(313))
    c.blob(*polar(0.4, -1.75, *foot), c.at(*foot) + 1.02, 0.07, (0.85, 0.60, 0.08), PLASTER, 1, 0, 3, 5, base=-1)
    for k in range(5):
        person(c, *polar(6.6, -2.4 + 0.5 * k, ox, oy), level, -2.4 + 0.5 * k, 1.95, ROBES[k], FAIR)
    bark = (0.72, 0.72, 0.69)
    for k in range(22):
        # Trees of the outer ring, white and bare but lovely in their shape.
        a = k * TAU / 22 + rng.uniform(-0.04, 0.04)
        if away(a, -2.0 + 2.6 * 0.72) < 0.12:
            continue
        x, y = polar(61, a, ox, oy)
        z, h = c.at(x, y), rng.uniform(19, 25)
        c.tube([(x, y, z - 1), (x + rng.normal(0, 0.4), y + rng.normal(0, 0.4), z + h * 0.35), (x, y, z + h * 0.9)], 0.62, bark, PLASTER, 7, 0.09)
        for j in range(9):
            t = 0.28 + 0.6 * j / 9
            b = j * 2.4 + k
            reach = h * 0.36 * (1.15 - t)
            foot = np.array([x, y, z + h * t])
            tip = np.array([*polar(reach, b, x, y), z + h * (t + 0.20)])
            bend = foot * 0.45 + tip * 0.55 - (0, 0, h * 0.04)
            c.tube([foot, bend, tip], 0.26 * (1.2 - t), bark, PLASTER, 5, 0.05)
            for side in (-0.7, 0.7):
                twig = np.array([*polar(reach * 0.5, b + side, *bend[:2]), bend[2] + h * 0.13])
                c.tube([bend, twig], 0.11, bark, PLASTER, 4, 0.03)
    for k in range(3800):
        # Golden elanor and pale niphredil in the grass.
        x, y = polar(14 + 88 * math.sqrt(rng.random()), rng.uniform(0, TAU), ox, oy)
        if noise(x, y, 17) < -0.15 or gap(x, y, path)[0] < 2:
            continue
        tone, r = ((0.78, 0.55, 0.06), 0.26) if rng.random() < 0.6 else ((0.72, 0.76, 0.66), 0.21)
        c.lathe(x, y, [(r, c.at(x, y) + 0.22), (0, c.at(x, y) + 0.34)], tone, PLASTER, 5)
    c.sward(ox, oy, 120, 4200, lambda x, y: gap(x, y, path)[0] > 2.5, (0.25, 0.6), (0.13, 0.225, 0.05))
    clear = lambda x, y: math.hypot(x - ox, y - oy) > 150 and gap(x, y, path)[0] > 8
    for _ in range(1500):
        x, y = polar(150 + 620 * rng.random() ** 1.2, rng.uniform(0, TAU), ox, oy)
        if clear(x, y) and rng.random() < 0.55 + 0.6 * noise(x, y, 90):
            c.tree(x, y, rng.uniform(6, 10), color=np.asarray(LEAVES_) * rng.uniform(0.7, 1.05), trunk=BARK, tall=1.5, detail=-1)
    c.height = before
