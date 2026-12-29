"""The halls of the Elvenking under a wooded hill on the bank of the Forest River.

The Hobbit, chapters 8 and 9. The path comes out of the trees to a bridge; the water flows dark and swift
beneath, and at the far end are gates before the mouth of a huge cave that runs into the side of a steep
slope covered with trees. The great beeches come right down to the bank, till their feet are in the stream.
Within, the king sits in a hall with pillars hewn out of the living stone, on a chair of carven wood, with a
crown of berries and red leaves in autumn. A stream runs under the lowest cellars and comes out farther
east through a water-gate with a portcullis: by that way the empty barrels go down to Lake-town. Most of the
people live in the open woods, in huts on the ground and in the branches. The front of the gates, the
number of pillars and the places of the huts are a reconstruction. The halls stand apart, without roofs.
"""

import math

import numpy as np

import elven
from folk import FAIR, hobbit
from kit import *
from lamps import dwarf, guard, person
from places.menegroth import lantern

STONE_ = (0.30, 0.31, 0.26)
LIGHT = (0.29, 0.315, 0.265)
BARK = (0.27, 0.25, 0.215)
AMBER = (0.85, 0.50, 0.14)
BEECH = ((0.30, 0.150, 0.028), (0.24, 0.165, 0.030), (0.34, 0.190, 0.036), (0.27, 0.095, 0.022), (0.130, 0.140, 0.034), (0.165, 0.155, 0.032))
SOUTH, NORTH = -math.pi / 2, math.pi / 2
LEVEL = -5.0
RIVER = spline([(-960, 60), (-700, -60), (-440, -20), (-240, -84), (-100, -66), (0, -62), (120, -70), (240, -92), (380, -60), (560, -130), (760, -90), (960, -150)], 8)
STREAM = spline([(166, -14), (167, -34), (176, -54), (196, -78)], 4)
PATH = spline([(0, -90), (4, -130), (-24, -210), (10, -330), (-60, -520), (-20, -940)], 7)
HALL, CELLAR = (0.0, 1500.0), (0.0, 1640.0)


def terrain(noise):
    """A steep wooded north bank, low alluvial south bank and two connected channels.

    Dimensions are a reconstruction. The two excavated approaches are local
    interventions in the hillside, not a retaining wall along the whole river.
    """
    def height(x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        river, _ = gap(x, y, RIVER)
        middle = np.interp(x, RIVER[:, 0], RIVER[:, 1])
        entrance = smooth(38, 17, np.abs(x))
        water_gate = smooth(26, 9, np.abs(x - 166))
        portal = np.maximum(entrance, water_gate)
        # The forested slopes have gullies, exposed rock noses, and low banks.
        foot = middle + 25 + 17 * noise(x, y, 83) + 8 * noise(x, y, 31)
        foot = foot * (1 - portal) + (6 * entrance - 16 * water_gate) * portal
        e = np.maximum(0, y - foot)
        run = 54 + 16 * noise(x, y, 92) - 21 * portal
        relief = 54 + 17 * noise.broken(x, y, 115, 4)
        high = relief * (1 - np.exp(-e / np.maximum(18, run)))
        high += 95 * smooth(44, 440, e) * (0.67 + 0.48 * noise.broken(x, y, 280, 3))
        high += 8 * noise(x, y, 26) * smooth(0, 18, e) * smooth(140, 24, e)
        low = 1.8 + 2.4 * noise.soft(x, y, 90) * smooth(20, 70, river)
        low += 12 * smooth(-155, -620, y) * (0.6 + 0.45 * noise(x, y, 220))
        z = np.where(y > foot, 1.6 + high, low)
        # Stable footing at the paved landing and path/bridge threshold.
        gate_apron = smooth(24, 17, np.abs(x)) * smooth(-40, -32, y) * smooth(10, 1, y)
        z = z + (1.9 - z) * gate_apron
        south_apron = smooth(13, 4, np.abs(x)) * smooth(-111, -96, y) * smooth(-81, -90, y)
        z = z + (2.25 - z) * south_apron
        # Deep continuous Forest River and cellar stream; join the latter to
        # the former exactly, then carve the confluence as one bed.
        z = np.minimum(z, carve(z, river, LEVEL - 3.2, 10.8, 8.5 + 2 * noise(x, y, 48)))
        s, _ = gap(x, y, STREAM)
        channel = np.minimum(z, carve(z, s, LEVEL - 2.6, 4.4, 6))
        return np.where((s < 22) & (y < -16), channel, z)
    return height


def mesh_height(c, x, y):
    """Terrain triangles and the walking surface agree even on steep banks."""
    xs, ys, z = c.bed
    x, y = np.broadcast_arrays(np.clip(x, xs[0], xs[-1]), np.clip(y, ys[0], ys[-1]))
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs)-2)
    j = np.clip(np.searchsorted(ys, y) - 1, 0, len(ys)-2)
    u, v = (x-xs[i])/(xs[i+1]-xs[i]), (y-ys[j])/(ys[j+1]-ys[j])
    a,b,d,e = z[j,i],z[j,i+1],z[j+1,i],z[j+1,i+1]
    return np.where(v <= u, a+(b-a)*u+(e-b)*v, a+(e-d)*u+(d-a)*v)


def trail(c, points, width=4.4):
    p = dense(points, 1.35)
    direction = np.gradient(p, axis=0)
    direction /= np.linalg.norm(direction, axis=1, keepdims=True)
    side = np.column_stack([-direction[:,1],direction[:,0]])
    rows = []
    for u in np.linspace(-width/2,width/2,5):
        q=p+side*u
        h=mesh_height(c,*q.T)+0.19
        rows.append(np.column_stack([q,h]))
    c.surface(np.stack(rows)[::-1], (0.225, 0.180, 0.110), GRASS, uv=np.stack(rows)[::-1][...,:2])


def build():
    c = City(2941)
    c.proud = 0.1
    noise, rng = c.noise, c.rng

    height = terrain(noise)

    def extra(x, y, z, slope):
        # Fallen leaves lie thick under the beeches.
        yield smooth(-0.35, 0.35, noise(x, y, 34)) * smooth(1.0, 0.5, slope) * 0.75, (0.205, 0.105, 0.032), GRASS
        yield smooth(0.1, 0.5, noise(x, y, 17)) * smooth(1.0, 0.5, slope) * 0.5, (0.27, 0.155, 0.040), GRASS
        yield smooth(-1.0, -4, z) * 0.85, (0.100, 0.092, 0.070), ROCK

    far = np.arange(-960, -270, 30)
    xs = np.concatenate([far, np.arange(-256, 257, 3.1), -far[::-1]])
    ys = np.concatenate([np.arange(-960, -170, 34), np.arange(-160, 96, 3.1), np.arange(106, 300, 13), np.arange(320, 960, 36)])
    c.ground(xs, ys, height, c.land((0.085, 0.112, 0.039), (0.19, 0.205, 0.175), extra=extra, steep=(0.73, 1.5)))
    c.river(np.column_stack([RIVER, np.full(len(RIVER), LEVEL)]), 31, color=(0.022, 0.040, 0.040))
    c.river(np.column_stack([STREAM, np.full(len(STREAM), LEVEL + 0.08)]), 13, color=(0.022, 0.040, 0.040))
    for k in range(4, len(RIVER) - 16, 2):
        # The current runs swift and strong.
        n = int(rng.integers(6, 14))
        side = np.gradient(RIVER[k:k + n], axis=0)
        side = np.stack([side[:, 1], -side[:, 0]], 1) / np.linalg.norm(side, axis=1, keepdims=True)
        p = RIVER[k:k + n] + side * rng.uniform(-6, 6)
        c.river(np.column_stack([p, np.full(n, LEVEL + 0.12)]), 0.1 + rng.uniform(0.4, 1.8) * np.sin(np.linspace(0, math.pi, n)) ** 0.7, color=(0.34, 0.40, 0.39), kind=FALLS)
    trail(c, PATH)
    bank_stones(c)

    gates(c)
    water_gate(c)
    homes = village(c)
    forest_folk(c)
    busy = [PATH, STREAM]

    def clear(x, y, own=0.0):
        if gap(x, y, RIVER)[0] < 13.5 + 0.2 * own or min(gap(x, y, q)[0] for q in busy) < 5 + own * 0.5:
            return False
        if abs(x) < 42 and -48 < y < 24 or abs(x) < 23 and -160 < y < -40 or 137 < x < 221 and -118 < y < -12 or abs(x - 166) < 16 and -40 < y < 14 or 236 < x < 300 and -124 < y < -76:
            return False
        if math.dist((x, y), homes[-1]) < 13 + own or abs(x + 30 + 0.5 * (y + 190)) < 14 + 0.6 * own and -215 < y < -150:
            # The glade of the feast and the way into it.
            return False
        return all(math.dist((x, y), h) > 7 + own for h in homes)

    stand = []
    for count, box, size, detail in ((2400, (-290, 290, -280, 260), (3.8, 11.8), 0), (6700, (-940, 940, -940, 940), (6.5, 13.5), -1)):
        for _ in range(count):
            x, y = rng.uniform(*box[:2]), rng.uniform(*box[2:])
            r = rng.uniform(*size)
            # Mixed-age cohorts; old veteran beeches grow in clumps rather
            # than an even orchard. Fine trees are reserved for the approach.
            patch = noise(x, y, 72)
            if patch < -0.35 and rng.random() < 0.30:
                continue
            if patch > 0.34:
                r *= 1.08
            near = [q for q in stand if abs(q[0] - x) < 20 and abs(q[1] - y) < 20]
            if any(math.dist(q[:2], (x, y)) < 0.65 * (q[2] + r) for q in near) or not clear(x, y, r * 0.6) or (detail < 0 and abs(x) < 262 and -224 < y < 196):
                continue
            z = c.at(x, y)
            if abs(c.at(x + 3, y) - z) + abs(c.at(x, y + 3) - z) > 7:
                continue
            stand.append((x, y, r))
            tone = BEECH[rng.choice(6, p=(0.22, 0.2, 0.18, 0.12, 0.14, 0.14))]
            if detail >= 0 and r > 8.3 and abs(x) < 170 and -200 < y < 115:
                old_beech(c, x, y, r, z, tone)
            else:
                c.tree(x, y, r, z - 0.5, tone, tall=rng.uniform(1.17,1.65), trunk=BARK, detail=detail)

    for k in range(len(RIVER)):
        # The feet of the nearest beeches stand in the stream.
        if abs(RIVER[k, 0]) < 330 and rng.random() < 0.75:
            for side in (-1, 1):
                q = RIVER[k] + (rng.normal(0, 3), side * rng.uniform(14.5, 17.5))
                if rng.random() < 0.5 and abs(q[0]) > 34 and gap(*q, STREAM)[0] > 30 and not 236 < q[0] < 300:
                    r = rng.uniform(4.4, 7)
                    z = c.at(*q)
                    old_beech(c, *q, r * 1.25, z, BEECH[rng.integers(6)])
                    for a in rng.uniform(0, TAU, 4):
                        c.tube([(*q, z + 1.6), (*polar(1.5, a, *q), z + 0.4), (*polar(3.0, a, *q), z - 1.6)], 0.34, BARK, TIMBER, 5, 0.12)
    for _ in range(150):
        k = rng.integers(4, len(RIVER) - 4)
        x, y = RIVER[k] + rng.normal(0, 7, 2)
        if abs(x) > 6:
            c.boulder(x, y, rng.uniform(0.7, 2.4), LEVEL - 0.3, (0.17, 0.168, 0.145))
    for _ in range(170):
        # Ferns.
        x, y = rng.uniform(-240, 240), rng.uniform(-200, 30)
        if clear(x, y):
            c.blob(x, y, c.at(x, y) + 0.2, rng.uniform(0.6, 1.5), c.tint((0.10, 0.125, 0.030), 0.3), LEAVES, 0.6, 0.3, 2, 6)
    understory(c, clear)
    hall(c)
    cellar(c)
    c.reach = 16
    return c


def old_beech(c, x, y, r, z, tone):
    """Distinct veteran tree: bare buttressed trunk, uneven crown, living roots."""
    rng = own_numbers(x, y)
    h = r * rng.uniform(1.9, 2.5)
    drift = rng.uniform(-0.2, 0.2, 2) * r
    a = np.linspace(0, TAU, 11)
    phase = rng.uniform(0, TAU)
    rows = []
    for t, radius in ((0, .22),(.07,.17),(.18,.115),(.48,.093),(.75,.073),(1,.045)):
        reach = r*radius*(1+.16*np.cos(5*a+phase+t))
        ux,uy=np.array([x,y])+drift*t
        rows.append(np.stack([ux+reach*np.cos(a),uy+reach*np.sin(a),np.full(len(a),z-0.55+h*t)],1))
    c.surface(np.stack(rows),BARK,TIMBER,True)
    for k in range(5):
        az=phase+k*TAU/5
        q=polar(r*rng.uniform(.32,.54),az,x,y)
        c.tube([(x,y,z+1.1),(*polar(r*.25,az,x,y),z+.3),(*q,c.at(*q)-.25)],r*.078,BARK,TIMBER,6,r*.018)
    for k in range(5):
        az=phase+(k+rng.uniform(-.24,.24))*TAU/5
        root=(* (np.array([x,y])+drift*.55), z+h*rng.uniform(.47,.66))
        q=polar(r*rng.uniform(.53,.83),az,x+drift[0],y+drift[1])
        top=z+h*rng.uniform(.87,1.1)
        c.tube([root,(*polar(r*.27,az,x,y),top-3),(*q,top)],r*.065,BARK,TIMBER,6,r*.012)
        c.crown(*q,top,r*rng.uniform(.42,.62),tone,rng,tall=rng.uniform(.7,.94),count=20)
    c.crown(x+drift[0],y+drift[1],z+h+r*.25,r*.75,tone,rng,tall=.85,count=34)


def bank_stones(c):
    rng=np.random.default_rng(721)
    # Embed discontinuous stone ribs along the steep bank, with soil and moss
    # between them. Keep the river, landing, and gate apron clear.
    for x in np.arange(-245,246,12):
        if abs(x)<37 or abs(x-166)<29:
            continue
        m=np.interp(x,RIVER[:,0],RIVER[:,1])
        y=m+rng.uniform(19,32)
        r=rng.uniform(2.0,4.8)
        c.boulder(x+rng.uniform(-3,3),y,r,c.at(x,y)-r*.55,(.195,.215,.173))
    for k in range(80):
        x=rng.uniform(-250,250)
        m=np.interp(x,RIVER[:,0],RIVER[:,1])
        y=m+rng.choice([-1,1])*rng.uniform(15.2,23)
        if abs(x)<8 or abs(x-166)<23 or 235<x<300:
            continue
        r=rng.uniform(.45,1.8)
        c.boulder(x,y,r,c.at(x,y)-r*.30,(.125,.145,.103))


def understory(c, clear):
    rng=np.random.default_rng(2067)
    for _ in range(380):
        x,y=rng.uniform(-210,210),rng.uniform(-215,40)
        if not clear(x,y,1.0) or c.at(x,y)<LEVEL+.8:
            continue
        z=c.at(x,y)
        # Small ferns and undergrowth patches with visible leaves close to eye height.
        r=rng.uniform(.35,1.05)
        for a in rng.uniform(0,TAU,5):
            w=r*rng.uniform(.7,1.0)
            q=polar(w,a,x,y)
            mid=polar(w*.54,a,x,y)
            c.quads([ (x,y,z+.06),(*polar(w*.22,a+NORTH,*mid),z+w*.5),(*q,z+w*.28),(*polar(w*.22,a-NORTH,*mid),z+w*.5)], (.09,.16,.038),LEAVES)
    # Naturally fallen branches in the forest, away from clear traffic.
    for x,y in ((-35,-130),(27,-155),(-120,-185),(100,-95),(-90,18),(54,40)):
        if not clear(x,y,1):
            continue
        a=rng.uniform(0,TAU)
        q=polar(rng.uniform(4,7.5),a,x,y)
        z=c.at(x,y)
        c.tube([(x,y,z+.4),(*q,c.at(*q)+.22)],.37,BARK,TIMBER,7,.21)


def bough(c, points, r, r1, color=LIGHT, twigs=0):
    """A branch of carved stone that throws off lesser ones."""
    p = spline(points, 1.6)
    kind = ROCK if color is HEWN else PLASTER
    c.tube(p, r, color, kind, 7, r1=r1)
    for k in range(twigs):
        i = int(len(p) * (0.35 + 0.55 * k / max(1, twigs)))
        d = p[min(i + 1, len(p) - 1)] - p[i - 1]
        d = d / np.linalg.norm(d)
        side = np.cross(d, (0, 1, 0)) * (1 if k % 2 else -1)
        tip = p[i] + (d * 0.8 + side * 0.9) * r * 6
        c.tube([p[i], (p[i] + tip) / 2 + (0, 0, r * 0.6), tip], r * 0.42, color, kind, 5, r1=r * 0.08)


def cave_arch(c):
    """Non-rectangular, uneven rock vault around a recessed opening."""
    rng = np.random.default_rng(2941)
    angles=np.linspace(0,math.pi,19)
    inner=np.vstack([[7.8,0.],np.column_stack([7.8*np.cos(angles),11.4+7.8*np.sin(angles)]),[-7.8,0.]])
    outer=np.vstack([[18.0,-1.5],np.column_stack([17.7*np.cos(angles)*(1+rng.uniform(-.09,.09,len(angles))),11.4+(15+rng.uniform(-1.8,2.7,len(angles)))*np.sin(angles)]),[-19.,-1.5]])
    outer_depth=rng.uniform(.6,2.5,len(outer))
    for i in range(len(inner)-1):
        p,q=inner[i:i+2]; u,v=outer[i:i+2]
        tone=tuple(np.asarray(STONE_)*rng.uniform(.8,1.17))
        c.quads([(p[0],-.2,2.2+p[1]),(u[0],outer_depth[i],2.2+u[1]),(v[0],outer_depth[i+1],2.2+v[1]),(q[0],-.2,2.2+q[1])],tone,ROCK)
        c.quads([(q[0],-.2,2.2+q[1]),(q[0],12,2.2+q[1]),(p[0],12,2.2+p[1]),(p[0],-.2,2.2+p[1])],tuple(np.asarray(tone)*.76),ROCK)


def gates(c):
    """The bridge and the stone doors in the side of the hill."""
    # A thick rock arch, with the visual tunnel behind its inner rim.
    cave_arch(c)
    c.box(0, 13.0, 0, 15.0, 1.0, 2.2, 21.5, (0.027, 0.033, 0.024), ROCK)
    for side in (-1, 1):
        for x, y, r in ((21,5,6.9),(28,10,8.5),(34,8,6),(21,13,7),(25,20,7),(38,20,8)):
            z=c.at(side*x,y)
            c.boulder(side*x,y,r,z-r*.5,(0.205,0.225,0.185))

    # A paved landing between the water and the doors.
    edge = [(-17, 1), (-17, -26), (-11, -34), (11, -34), (17, -26), (17, 1)]
    c.prism(edge, LEVEL - 4, 2.2, STONE_, ASHLAR, top_color=LIGHT, top_kind=PAVING)
    for side in (-1, 1):
        elven.rail(c, [(side * 5, -33.4), (side * 11, -33.4), (side * 16.4, -25.8), (side * 16.4, -3)][::side], 2.2, LIGHT)
    for k in range(3):
        elven.gate(c, 0, -3.2 + 1.5 * k, 2.2, SOUTH, 15 - 2.0 * k, 20 - 1.8 * k, 1.8, np.asarray(LIGHT) * (1 - 0.1 * k))
    # Real lantern posts recessed into the tunnel instead of a flat glowing
    # window painted on the rear wall.
    c.box(0, 5.0, 0, 14.5, 15.0, 1.65, 2.2, STONE_, PAVING)
    for side in (-1, 1):
        for depth in (1.3, 7.5):
            lantern(c, side*5.8,depth,2.2,3.0,.43,AMBER)
    for side in (-1, 1):
        # Leaves of the doors, one slab of stone each, stand ajar.
        a = SOUTH + side * 0.95
        q = polar(3.2, a - side * 0.55, side * 6.2, -1.4)
        c.box(*q, a, 0.9, 5.4, 2.2, 15.4, (0.225, 0.235, 0.195), PLASTER)
        for level in (5.0, 9.0, 13.0):
            c.box(*q, a, 1.1, 5.0, level, level + 0.5, elven.GILT, METAL)
        # Two trees of stone flank the doors, and their boughs meet over the arch.
        x = side * 13.5
        bough(c, [(x, -3, -2), (x * 0.98, -3, 9), (x * 0.92, -3.2, 18), (x * 0.60, -3.6, 25), (x * 0.12, -4, 28.5)], 1.75, 0.55, twigs=7)
        bough(c, [(x * 0.96, -3, 12), (x * 1.18, -3, 19), (x * 1.5, -2.4, 24), (x * 1.62, -2, 29)], 0.95, 0.22, twigs=4)
        bough(c, [(x * 0.93, -3.1, 17), (x * 0.9, -3.4, 24), (x * 0.72, -3.4, 31), (x * 0.80, -3, 36)], 0.8, 0.18, twigs=4)
        for a in (-2.6, -1.9, -1.2, -0.5):
            c.tube([(x, -3, 4), (*polar(2.6, a, x, -3), 2.8), (*polar(4.6, a, x, -3), 2.1)], 0.75, LIGHT, PLASTER, 6, r1=0.2)
        for y in (-8, -17, -25.5):
            lantern(c, side * 13.2, y, 2.2, 3.4, 0.55, AMBER)
        # Antlers of a great hart crown the gate.
        bough(c, [(side * 0.8, -5, 25), (side * 3.2, -5.6, 27), (side * 4.7, -5.4, 29.5), (side * 4.6, -5, 32.5)], 0.44, 0.08, elven.GILT)
        for u, z0, dx, up in ((2.7, 26.7, 0.6, 2.7), (4.0, 28.2, 2.2, 2.2), (4.7, 30.2, 1.9, 1.8)):
            c.tube([(side * u, -5.5, z0), (side * (u + dx * 0.6), -5.7, z0 + up * 0.45), (side * (u + dx), -5.5, z0 + up)], 0.23, elven.GILT, PLASTER, 5, r1=0.045)
    c.blob(0, -5, 25.2, 1.5, elven.GILT, PLASTER, 1.35, 0, 4, 8, base=-1)
    c.bridge((0, -33, 2.0), (0, -90, 2.4), 6.4, 1.5, STONE_, 1, 3.4, 0, foot=LEVEL - 4, pier=3)
    t = np.linspace(0, 1, 15)
    for side in (-1, 1):
        line = np.column_stack([np.full(15, side * 3.1), -33 - 57 * t])
        level = 2.0 + 0.4 * t + 3.4 * np.sin(math.pi * t)
        elven.rail(c, line[::side], level[::side], LIGHT)
        c.lathe(side * 4.6, -91.5, [(1.5, -2), (1.2, 3), (0.9, 6.5), (1.3, 7.4), (0, 7.4)], LIGHT, ASHLAR, 8, flat=True)
        c.blob(side * 4.6, -91.5, 8.4, 0.75, AMBER, GLOW, 1.4, 0, 4, 6, base=-1)
    # Small lantern recesses at the level of the landing, not windows pasted
    # onto the hillside. The lit cave mouth remains the focus of the approach.
    for x in (-16.0, 16.0):
        c.window(x, -4.8, 3.1, SOUTH, 1.4, 2.6, color=(0.52, 0.25, 0.06), frame=0.2, out=0.25, glow=True, pointed=True)


def barrel(c, x, y, z, a, size=1.0, up=False, wood=(0.225, 0.140, 0.070)):
    """A cask, lying along `a` or standing."""
    t = np.linspace(-1, 1, 7)
    b = np.linspace(0, TAU, 11)
    r = size * (0.62 - 0.14 * t**2)
    k, s = math.cos(a), math.sin(a)
    if up:
        g = np.stack([x + r[:, None] * np.cos(b), y + r[:, None] * np.sin(b), np.broadcast_to(z + size * 0.9 * (t[:, None] + 1), (7, 11))], 2)
    else:
        u = size * 0.9 * t[:, None]
        g = np.stack([x + u * k - r[:, None] * np.cos(b) * s, y + u * s + r[:, None] * np.cos(b) * k, np.broadcast_to(z + r[:, None] * np.sin(b), (7, 11))], 2)
    tone = c.tint(wood, 0.2)
    c.surface(g, tone, TIMBER, True)
    c.face(g[-1][:-1], np.asarray(tone) * 0.8, TIMBER)
    c.face(g[0][:-1][::-1], np.asarray(tone) * 0.8, TIMBER)
    for n in (1, 5):
        mid = g[n, :-1].mean(0)
        hoop = mid + (g[n] - mid) * 1.03
        step = (g[6, :-1].mean(0) - g[0, :-1].mean(0)) * 0.035
        c.surface(np.stack([hoop - step, hoop + step]), (0.07, 0.065, 0.06), METAL, True)


def water_gate(c):
    """The low arch where the cellar stream leaves the hill, and the bay where the barrels are gathered."""
    rng = c.rng
    x, y = 166.0, -20.0
    # The water gate is recessed between natural outcrops. A dark backdrop
    # lies behind the barred opening instead of filling the arch.
    c.box(x, y + 6, 0, 12, 1.2, LEVEL - 4, 8.5, (0.025, 0.031, 0.023), ROCK)
    for side in (-1,1):
        for dx, dy, r in ((10,3,5.2),(14,8,7.5),(17,12,8)):
            px,py=x+side*dx,y+dy
            c.boulder(px,py,r,c.at(px,py)-1.5,(0.19,0.205,0.18))
    c.arch(x, y, SOUTH, 8.4, 8.6, 5, 19, 12.5, LEVEL - 2.6, STONE_, ASHLAR)
    c.window(x, y + 2.2, LEVEL - 2, SOUTH, 8.2, 8, color=(0.010, 0.011, 0.011), frame=0, out=0)
    # The portcullis hangs half raised.
    for u in np.linspace(-3.6, 3.6, 8):
        c.tube([(x + u, y - 0.6, LEVEL + 1.6), (x + u, y - 0.6, LEVEL + 6)], 0.11, (0.07, 0.068, 0.066), METAL, 4)
    for z in (LEVEL + 2.4, LEVEL + 3.7):
        c.box(x, y - 0.6, 0, 8, 0.2, z, z + 0.18, (0.07, 0.068, 0.066), METAL)
    bough(c, [(x - 9, y - 2.4, -4), (x - 8, y - 2.6, 4), (x - 4, y - 3, 8.2), (x + 1, y - 3, 9.4)], 0.9, 0.25, twigs=4)
    bough(c, [(x + 9, y - 2.4, -4), (x + 8, y - 2.6, 4), (x + 4, y - 3, 8.0), (x - 1, y - 3, 9.0)], 0.9, 0.25, twigs=4)
    for k in range(3, len(STREAM) - 1, 2):
        q = STREAM[k] + rng.normal(0, 1.4, 2)
        if q[1] < y - 3:
            barrel(c, *q, LEVEL + 0.12, rng.uniform(0, 3), 1.15)
    for _ in range(13):
        k = int(np.argmin(np.abs(RIVER[:, 0] - rng.uniform(196, 262))))
        barrel(c, *(RIVER[k] + rng.normal(0, 3.4, 2)), LEVEL + 0.12, rng.uniform(0, 3), 1.15)
    # At the shingle of the bay the raft-elves lash the casks together.
    k = int(np.argmin(np.abs(RIVER[:, 0] - 268)))
    bx, by = RIVER[k] + (0, 6)
    for i in range(7):
        for j in range(4):
            barrel(c, bx - 7 + 2.25 * i, by - 3 + 1.55 * j, LEVEL + 0.2, 0.0, 1.15)
    for j in (-2.4, 0, 2.4):
        c.tube([(bx - 9, by - 0.6 + j, LEVEL + 1.05), (bx + 9, by - 0.6 + j, LEVEL + 1.05)], 0.16, OAK, TIMBER, 5)
    c.box(268, by + 13, 0, 22, 6, LEVEL - 2, LEVEL + 1.3, (0.26, 0.19, 0.115), TIMBER)
    for u in (-9, 0, 9):
        lantern(c, 268 + u, by + 15, LEVEL + 1.3, 2.6, 0.4, AMBER)


def village(c):
    """Huts on the ground and platforms in the boughs."""
    rng = c.rng
    homes = []
    spots = [(-64, -128), (-96, -112), (-118, -146), (-78, -164), (58, -126), (92, -140), (70, -166), (-150, -118), (128, -128), (110, -176), (-40, -190), (44, -206)]
    for n, (x, y) in enumerate(spots):
        x, y = x + rng.normal(0, 4), y + rng.normal(0, 4)
        z = c.at(x, y)
        homes.append((x, y))
        a = math.atan2(-90 - y, -x) + rng.normal(0, 0.4)
        if n % 2:
            r = rng.uniform(3.2, 4.4)
            c.lathe(x, y, [(r, z - 1), (r * 0.98, z + 2.7)], (0.24, 0.175, 0.105), TIMBER, 14)
            c.lathe(x, y, [(r * 1.32, z + 2.2), (r * 1.0, z + 3.4), (r * 0.5, z + 5.6), (r * 0.12, z + 7.6), (0, z + 7.7)], c.tint((0.23, 0.165, 0.065), 0.15), THATCH, 14)
            c.window(*polar(r, a, x, y), z, a, 1.3, 2.3, color=(0.62, 0.34, 0.09), frame=0.2, glow=True, pointed=True)
            for d in (-1.3, 1.3):
                c.window(*polar(r, a + d, x, y), z + 1.1, a + d, 0.8, 1.1, color=(0.62, 0.34, 0.09), frame=0.14, glow=True)
        else:
            # A flet high in a great beech, with a ladder and a roof of cloth.
            r = 9.0
            c.tree(x, y, r, z - 0.6, BEECH[n % 5], tall=1.9, trunk=BARK, detail=1)
            up = z + 10.5
            c.lathe(x, y, [(1.2, up - 1.4), (4.6, up - 0.3), (4.6, up), (0, up)], (0.27, 0.20, 0.125), TIMBER, 12, flat=True)
            ring = [polar(4.4, q, x, y) for q in np.linspace(0, TAU, 13)]
            elven.rail(c, ring, up, (0.34, 0.27, 0.17), 0.9)
            c.lathe(x, y, [(4.2, up + 2.7), (2.4, up + 3.5), (0.8, up + 5)], (0.17, 0.20, 0.10), PLASTER, 10)
            for d in (-0.35, 0.35):
                q = polar(4.9, a, *polar(d, a + NORTH, x, y))
                c.tube([(*polar(1.4, a, *q), z), (*q, up + 0.8)], 0.07, OAK, TIMBER, 4)
            for level in np.arange(0.6, 10.5, 0.7):
                q = polar(4.9 + 1.4 * (1 - level / 11.3), a, x, y)
                c.box(*q, a, 0.09, 0.8, z + level, z + level + 0.09, OAK, TIMBER)
            c.blob(*polar(3.4, a + 0.8, x, y), up + 1.9, 0.4, AMBER, GLOW, 1.3, 0, 3, 6, base=-1)
    for k in range(6, len(PATH) - 30, 7):
        side = 1 if k % 2 else -1
        x, y = PATH[k] + (side * 4.2, 0)
        lantern(c, x, y, c.at(x, y), 3.0, 0.4, AMBER)
    # The ring of a feast with its fire and logs to sit on.
    x, y = -58.0, -146.0
    homes.append((x, y))
    z = c.at(x, y)
    c.flame(x, y, z + 0.2, 2.9, 7)
    for k in range(7):
        q = polar(5.4, k * TAU / 7, x, y)
        c.tube([(*polar(1.7, k * TAU / 7 + NORTH, *q), z + 0.4), (*polar(-1.7, k * TAU / 7 + NORTH, *q), z + 0.4)], 0.42, OAK, TIMBER, 7)
    return homes


# The halls

WALL = (0.215, 0.215, 0.180)
HEWN = (0.275, 0.270, 0.220)


def pillar(c, x, y, h, r, seed):
    """A tree hewn from the living stone: roots, a ridged bole and boughs that carry the vault."""
    rng = np.random.default_rng(seed)
    a = np.linspace(0, TAU, 25)
    phase = rng.uniform(0, 6)
    rows = []
    for t, q, ridge in ((0, 2.1, 0.22), (0.03, 1.7, 0.18), (0.09, 1.22, 0.12), (0.2, 1.0, 0.09), (0.5, 0.88, 0.08), (0.72, 0.95, 0.09), (0.80, 1.12, 0.12)):
        k = r * q * (1 + ridge * np.cos(5 * a + phase + 1.6 * t) + 0.4 * ridge * np.cos(11 * a + 2 * phase))
        rows.append(np.column_stack([x + k * np.cos(a), y + k * np.sin(a), np.full(25, t * h)]))
    c.surface(np.stack(rows), HEWN, ROCK, True)
    for n in range(7):
        b = phase + n * TAU / 7 + rng.uniform(-0.15, 0.15)
        reach = rng.uniform(5.6, 7.6)
        bough(c, [(*polar(r * 0.5, b, x, y), h * 0.70), (*polar(r * 1.3, b, x, y), h * 0.84), (*polar(reach * 0.55, b, x, y), h * 0.97), (*polar(reach, b + 0.12, x, y), h * 1.03)], r * 0.40, 0.14, HEWN, twigs=3)
    for n in range(5):
        b = phase + n * TAU / 5
        c.tube([(*polar(r * 1.2, b, x, y), 1.0), (*polar(r * 2.3, b + 0.1, x, y), 0.35), (*polar(r * 3.3, b + 0.25, x, y), 0.0)], r * 0.34, HEWN, ROCK, 6, r1=0.1)


def torch(c, x, y, z, a):
    q = polar(0.9, a, x, y)
    c.tube([(x, y, z - 0.6), (*q, z)], 0.12, (0.07, 0.065, 0.06), METAL, 5)
    c.lathe(*q, [(0.1, z - 0.2), (0.34, z + 0.4), (0, z + 0.4)], (0.07, 0.065, 0.06), METAL, 7)
    c.flame(*q, z + 0.55, 1.2)


def hall(c):
    """The great hall with the king's chair."""
    X, Y = HALL
    rng = np.random.default_rng(8)
    l, w, h = 92, 40, 23
    c.room(X, Y, l, w, 0, h, WALL, (0.20, 0.195, 0.160), ROCK)
    # A woven carpet of leaves in the floor leads to the chair.
    c.box(X + 5, Y, 0, l - 16, 7, -0.5, 0.05, (0.255, 0.245, 0.195), PAVING)
    for u in np.arange(-34, 42, 3.4):
        for side in (-1, 1):
            tone = ((0.40, 0.15, 0.035), (0.34, 0.21, 0.05), (0.17, 0.19, 0.06))[rng.integers(3)]
            p = (X + u, Y + side * 1.9)
            d = side * 0.8
            c.quads([(*p, 0.09), (*polar(1.3, d - 0.4, *p), 0.09), (*polar(2.5, d, *p), 0.09), (*polar(1.3, d + 0.4, *p), 0.09)], tone, PAVING)
        c.box(X + u + 1.7, Y, 0, 3.4, 0.22, -0.5, 0.08, elven.GILT, METAL)
    for k, u in enumerate(np.linspace(-30, 38, 6)):
        for side in (-1, 1):
            pillar(c, X + u, Y + side * 10.5, 19, 1.35, 31 * k + side + 2)
            face = -side * NORTH
            torch(c, X + u + 6.8, Y + side * (w / 2 - 0.2), 5.4, face)
            q = (X + u - 0.2, Y + side * (w / 2 - 0.3))
            # Hangings in autumn colours between the lamps.
            tone = ((0.17, 0.19, 0.06), (0.33, 0.12, 0.03), (0.30, 0.20, 0.05))[(k + (side > 0)) % 3]
            c.box(*q, face, 0.16, 4.2, 3.2, 13.5, tone, PLASTER)
            c.box(*q, face, 0.3, 4.8, 13.4, 13.8, OAK, TIMBER)
            c.box(*polar(0.05, face, *q), face, 0.16, 3.5, 3.6, 3.9, elven.GILT, METAL)
            elven.slab(c, *polar(0.14, face, *q), 6.0, face, elven.leaf(1.1, 5), 0.08, (0.42, 0.33, 0.13))
        for side in (-1, 1):
            # Long tables for a feast.
            if k < 5:
                m = (X + u + 6.8, Y + side * 15.2)
                with c.grown(*m, 0, 0.56):
                    c.box(*m, 0, 8.6, 1.6, 1.35, 1.55, (0.26, 0.17, 0.09), TIMBER)
                    for d in (-3.5, 3.5):
                        c.box(m[0] + d, m[1], 0, 0.4, 1.2, 0, 1.35, (0.22, 0.14, 0.075), TIMBER)
                    for v in (-1.7, 1.7):
                        c.box(m[0], m[1] + v, 0, 8.2, 0.6, 0.7, 0.85, (0.24, 0.155, 0.08), TIMBER)
                    for _ in range(9):
                        p = m[0] + rng.uniform(-3.9, 3.9), m[1] + rng.uniform(-0.6, 0.6)
                        c.lathe(*p, [(0.10, 1.55), (0.05, 1.7), (0.16, 1.85), (0.18, 2.05), (0, 1.9)], elven.GILT, METAL, 8)
                feast(c, rng, *m)
    c.window(X + l / 2, Y, 0, math.pi, 9, 14, color=(0.012, 0.012, 0.012), frame=0.25, out=0.2, pointed=True)
    elven.gate(c, X + l / 2 - 1.4, Y, 0, math.pi, 9.5, 14.5, 1.8, LIGHT)
    # The chair of carven wood on three steps, under a spread of antlers and red leaves.
    x = X - 37
    for k in range(4):
        c.lathe(x, Y, [(9.5 - 1.7 * k, 0), (9.5 - 1.7 * k, 0.42 * (k + 1)), (0, 0.42 * (k + 1))], np.asarray(LIGHT) * (1 - 0.05 * k), PLASTER, 28)
    with c.grown(x, Y, 1.68, 0.62):
        chair(c, x, Y)
    for side in (-1, 1):
        lantern(c, x + 5.4, Y + side * 6.2, 0.4, 5.6, 0.6, AMBER)
    audience(c, x, Y)


def chair(c, x, Y):
    """The king's chair with its boughs, red leaves and staff of oak."""
    rng = np.random.default_rng(9)
    z = 1.68
    wood = (0.30, 0.175, 0.075)
    c.box(x, Y, 0, 1.9, 2.2, z, z + 1.25, wood, TIMBER)
    c.box(x + 0.1, Y, 0, 1.6, 1.8, z + 1.25, z + 1.45, (0.17, 0.20, 0.07), PLASTER)
    elven.slab(c, x - 1.0, Y, z + 0.6, 0, elven.leaf(1.35, 5.4), 0.35, wood, TIMBER)
    for side in (-1, 1):
        bough(c, [(x + 1.0, Y + side * 1.35, z), (x + 1.0, Y + side * 1.4, z + 2.1), (x + 0.1, Y + side * 1.4, z + 2.3), (x - 0.9, Y + side * 1.3, z + 2.4)], 0.17, 0.12, wood)
        bough(c, [(x - 1.0, Y + side * 1.0, z + 0.4), (x - 1.05, Y + side * 1.7, z + 3.4), (x - 1.1, Y + side * 3.2, z + 5.6), (x - 1.1, Y + side * 3.5, z + 8.4)], 0.26, 0.05, wood)
        for t, dy, up in ((4.2, 1.2, 1.9), (5.6, 1.8, 1.5), (6.8, 1.4, 1.7)):
            v = np.interp(t, (3.4, 5.6, 8.4), (1.7, 3.2, 3.5))
            c.tube([(x - 1.08, Y + side * v, z + t), (x - 1.0, Y + side * (v + dy * 0.7), z + t + up * 0.4), (x - 1.0, Y + side * (v + dy), z + t + up)], 0.13, wood, TIMBER, 5, r1=0.03)
    for _ in range(40):
        q = rng.uniform(-3.6, 3.6)
        c.blob(x - 0.95, Y + q, z + 4.4 + 0.5 * abs(q) + rng.uniform(-0.5, 1.6), rng.uniform(0.12, 0.28), ((0.42, 0.05, 0.02), (0.45, 0.17, 0.03))[rng.integers(2)], LEAVES, 1, 0.3, 2, 5, base=-1)
    c.tube([(x + 1.15, Y + 1.75, z), (x + 0.55, Y + 1.5, z + 4.3)], 0.075, OAK, TIMBER, 6, 0.10)
    c.blob(x + 0.55, Y + 1.5, z + 4.4, 0.2, OAK, TIMBER, 1.3, 0.1, 3, 6, base=-1)



def feast(c, rng, x, y):
    """Elves on the benches of one table."""
    own = np.random.default_rng(int(abs(x) * 7 + abs(y) * 11))
    for v in (-1, 1):
        for u in np.arange(-2.0, 2.1, 0.8):
            if own.random() < 0.75:
                person(c, x + u, y + v * 0.98, -0.42, -v * NORTH, own.uniform(1.8, 1.95), c.tint(ELVES[int(own.integers(6))], 0.15), FAIR if own.random() < 0.4 else (0.22, 0.12, 0.05))


def audience(c, x, y):
    """The Elvenking in his crown of berries and red leaves, and twelve Dwarves bound before him."""
    rng = np.random.default_rng(407)
    z = 1.68 + 1.45 * 0.62 - 0.92
    person(c, x + 0.1, y, z, 0, 2.02, (0.10, 0.20, 0.08), (0.58, 0.43, 0.15))
    t = np.linspace(0, TAU, 13)
    c.tube(np.column_stack([x + 0.08 + 0.17 * np.cos(t), y + 0.17 * np.sin(t), np.full(13, z + 2.00)]), 0.03, (0.20, 0.13, 0.05), TIMBER, 5)
    for k in range(12):
        c.blob(*polar(0.19, k * TAU / 12, x + 0.08, y), z + 2.05, 0.055, ((0.60, 0.05, 0.03), (0.45, 0.14, 0.03))[k % 2], LEAVES, 1.2, 0, 2, 5, base=-1)
    for k in range(12):
        dwarf(c, x + 11.5 + 1.5 * (k // 4) + rng.normal(0, 0.15), y - 2.4 + 1.6 * (k % 4) + rng.normal(0, 0.15), 0.06, math.pi, rng)
    for s in (-1, 1):
        for u in (4.4, 11, 14, 17, 36, 48):
            guard(c, x + u, y + s * (3.9 if u > 5 else 3.0), 0.06 if u > 9 else 1.26 if u < 4 else 0.86, -s * NORTH if u > 5 else 0, (0.12, 0.20, 0.07))
    for u, s in ((7.6, -1), (8.4, 1), (9.4, -1)):
        person(c, x + u, y + s * 4.2, 0.42, math.pi, 1.9, ELVES[int(rng.integers(6))], (0.22, 0.12, 0.05))


ELVES = ((0.13, 0.21, 0.08), (0.24, 0.16, 0.08), (0.34, 0.20, 0.05), (0.32, 0.33, 0.27), (0.38, 0.13, 0.04), (0.16, 0.18, 0.13))


def forest_folk(c):
    """Guards at the doors, captives on the path, singers about the fire, and Bilbo on a floating barrel."""
    rng = np.random.default_rng(409)
    for s in (-1, 1):
        for u, v in ((6.2, -30), (6.2, -36)):
            guard(c, s * u, v, c.at(s * u, v) + 0.1, -NORTH, (0.12, 0.20, 0.07))
    k = int(np.argmin(np.abs(PATH[:, 1] + 100)))
    for n in range(12):
        # Bound in a line, each with an Elf at his side.
        m = k + n // 2
        p = PATH[m] + (PATH[m + 1] - PATH[m]) * (0.5 * (n % 2))
        a = math.atan2(*(PATH[m] - PATH[m + 1])[::-1])
        dwarf(c, *p, c.at(*p) + 0.25, a, rng)
        if n % 2 == 0:
            q = polar(1.9 * (1 if n % 4 else -1), a + NORTH, *p)
            guard(c, *q, c.at(*q) + 0.1, a, (0.12, 0.20, 0.07))
    for k in range(15):
        a = k * TAU / 15 + rng.normal(0, 0.1)
        q = polar(rng.uniform(6.4, 8.4), a, -58, -146)
        person(c, *q, c.at(*q), a + math.pi, rng.uniform(1.8, 1.95), c.tint(ELVES[k % 6], 0.15), FAIR if k % 3 == 0 else (0.22, 0.12, 0.05))
    for _ in range(46):
        x, y = rng.uniform(-160, 140), rng.uniform(-215, -104)
        if c.at(x, y) > 0.5:
            person(c, x, y, c.at(x, y), rng.uniform(0, TAU), rng.uniform(1.8, 1.95), c.tint(ELVES[int(rng.integers(6))], 0.15), FAIR if rng.random() < 0.35 else (0.22, 0.12, 0.05))
    # He clings to his cask, wet through.
    x, y = STREAM[int(len(STREAM) * 0.62)]
    barrel(c, x, y, LEVEL + 0.12, 0.5, 1.15)
    hobbit(c, x, y, LEVEL + 0.35, -0.9, rng, (0.36, 0.14, 0.07), 1.04, (0.17, 0.09, 0.04))
    for u in (-6, -2, 3, 7):
        person(c, 268 + u, RIVER[int(np.argmin(np.abs(RIVER[:, 0] - 268)))][1] + 18.5, LEVEL + 1.3, -NORTH + rng.normal(0, 0.4), 1.86, ELVES[int(rng.integers(6))], (0.22, 0.12, 0.05))

def cellar(c):
    """The lowest cellar: rows of casks and the trap-doors over the stream."""
    X, Y = CELLAR
    rng = np.random.default_rng(12)
    l, w, h = 50, 24, 9
    c.room(X, Y, l, w, 0, h, (0.17, 0.165, 0.14), (0.155, 0.15, 0.125), ROCK)
    for u in (-15, 0, 15):
        for v in (-5.6, 5.6):
            c.lathe(X + u, Y + v, [(1.5, 0), (1.1, 0.5), (0.85, 1.2), (0.85, 5.4), (1.5, 7), (2.6, 8.6)], (0.26, 0.255, 0.21), ASHLAR, 10)
            torch(c, X + u + 0.86, Y + v, 3.9, 0)
    for side in (-1, 1):
        for u in np.arange(-22, 23, 2.35):
            for level in range(3):
                if rng.random() < 0.9 - 0.22 * level:
                    barrel(c, X + u + 1.1 * (level % 2), Y + side * (w / 2 - 1.7), 0.75 + 1.18 * level, NORTH, 1.2)
        for u in np.arange(-20, 21, 5):
            if rng.random() < 0.6:
                barrel(c, X + u + rng.normal(0, 0.7), Y + side * 7.6, 0, 0, 1.15, up=True)
    for u in (-9, 5):
        # Oaken trap-doors stand open over black water.
        c.box(X + u, Y, 0, 7.4, 4.4, -0.3, 0.32, (0.24, 0.16, 0.085), TIMBER)
        c.box(X + u, Y, 0, 6.4, 3.4, -0.3, 0.36, (0.016, 0.030, 0.032), WATER)
        for side in (-1, 1):
            c.quads([(X + u - 3.2, Y + side * 1.75, 0.3), (X + u + 3.2, Y + side * 1.75, 0.3), (X + u + 3.2, Y + side * 2.7, 2.1), (X + u - 3.2, Y + side * 2.7, 2.1)][::side], (0.27, 0.18, 0.095), TIMBER)
            c.quads([(X + u - 3.2, Y + side * 1.82, 0.3), (X + u + 3.2, Y + side * 1.82, 0.3), (X + u + 3.2, Y + side * 2.77, 2.1), (X + u - 3.2, Y + side * 2.77, 2.1)][::-side], (0.21, 0.14, 0.075), TIMBER)
        for k in range(2):
            barrel(c, X + u - 1.3 + 2.6 * k, Y + rng.normal(0, 0.3), 0.5, rng.uniform(0, 1), 1.1)
    # The table where the butler and the chief of the guards fell asleep over the wine of Dorwinion.
    x, y = X + 17, Y - 0.5
    with c.grown(x, y, 0, 0.6):
        c.box(x, y, 0.2, 2.8, 1.8, 1.3, 1.5, (0.27, 0.175, 0.09), TIMBER)
        c.box(x, y, 0.2, 0.5, 1.2, 0, 1.3, (0.22, 0.14, 0.075), TIMBER)
        for d in (-1.0, 1.1):
            c.lathe(*polar(1.9, 0.2 + (math.pi if d < 0 else 0), x, y), [(0.55, 0), (0.5, 0.8), (0, 0.85)], (0.24, 0.155, 0.08), TIMBER, 9)
        c.lathe(x + 0.3, y + 0.2, [(0.2, 1.5), (0.27, 1.8), (0.12, 2.2), (0.16, 2.35), (0, 2.35)], (0.12, 0.19, 0.13), PLASTER, 9)
        for q in ((-0.6, 0.3), (0.7, -0.4)):
            c.lathe(x + q[0], y + q[1], [(0.12, 1.5), (0.05, 1.62), (0.14, 1.78), (0.16, 1.95), (0, 1.8)], elven.GILT, METAL, 8)
    escape(c, X, Y, x, y)
    c.window(X - l / 2, Y, 0, 0, 3.6, 5.6, color=(0.012, 0.012, 0.012), frame=0.25, out=0.2)


def escape(c, X, Y, x, y):
    """The butler and the chief of the guards sleep over the wine; Bilbo packs the Dwarves into casks."""
    own = np.random.default_rng(411)
    for d, robe in ((-1, (0.38, 0.13, 0.04)), (1, (0.12, 0.20, 0.07))):
        a = 0.2 + (math.pi if d < 0 else 0)
        q = polar(1.05, a, x, y)
        # Bowed over the board, the head on the arms.
        c.lathe(*q, [(0.30, 0.05), (0.24, 0.55), (0.26, 0.85)], robe, PLASTER, 8)
        p = polar(0.52, a, x, y)
        c.tube([(*q, 0.80), (*polar(0.75, a, x, y), 1.08), (*p, 1.02)], 0.20, robe, PLASTER, 7, 0.12)
        c.blob(*polar(0.38, a, x, y), 1.03, 0.14, (0.30, 0.17, 0.06), PLASTER, 1.0, 0, 4, 7, base=-1)
    for n, (u, v) in enumerate(((-3.6, 3.4), (-1.6, 3.7), (0.4, 3.5), (-4.6, -3.5), (-2.4, -3.6))):
        barrel(c, X + u, Y + v, 0, 0, 0.85, up=True)
        if n in (0, 1, 3):
            # A hood and a beard look out over the rim.
            hood = ((0.10, 0.16, 0.30), (0.42, 0.33, 0.08), (0.30, 0.10, 0.06))[n % 3]
            c.blob(X + u, Y + v, 1.62, 0.20, hood, PLASTER, 1.2, 0, 4, 8, base=-1)
            c.blob(X + u, Y + v - 0.12 * (1 if v > 0 else -1), 1.58, 0.13, (0.50, 0.36, 0.27), PLASTER, 1.0, 0, 3, 7, base=-1)
    for u, v, a in ((1.7, 2.6, 2.4), (-1.2, -2.8, -2.2), (0.6, -3.6, 2.9), (2.6, 3.8, 3.4)):
        dwarf(c, X + u, Y + v, 0.02, a, own)
    hobbit(c, X - 0.7, Y + 2.5, 0.02, 1.9, own, (0.36, 0.14, 0.07), 1.04, (0.17, 0.09, 0.04))
