"""Dol Guldur on the bald hill of Amon Lanc in the south of Mirkwood.

The Fellowship of the Ring, book II, chapters 2 and 6, and Unfinished Tales, "The History of
Galadriel and Celeborn". Amon Lanc is naturally treeless at its crest, the highest hill of the southwestern highland.
This original reconstruction represents the late Third Age fortress, its demolition by Galadriel
(Appendix B), or the earlier hill before the shadow, not a dated survey. The ridge, ravine, walls,
keep, tower, roads, exposed pits and vegetation detail are interpretive.
The pits stand apart: there Thrain was held and Gandalf found him (The Council of Elrond and
Unfinished Tales, "The Quest of Erebor"). No book describes them.
"""

import math

import numpy as np

from kit import *

IRON = (0.105, 0.102, 0.098)
ROOF = (0.045, 0.045, 0.050)
SICK = (0.34, 0.20, 0.08)
DARK = (0.006, 0.007, 0.006)
CLEFT = spline([(34, -260), (26, -180), (12, -70), (4, 20), (-14, 90), (-46, 210)], 6)
ROAD = spline([(420, -1300), (260, -760), (90, -520), (-60, -400), (10, -320), (30, -250), (26, -180), (14, -84), (6, 6)], 7)
WESTERN, EASTERN = (-70.0, 16.0), (84.0, 6.0)
# The wall runs in salients along the south and the east; crags guard the north.
FRONT = [np.array(p, float) for p in (
    [(-262, 44), (-246, -58), (-184, -66), (-150, -150), (-78, -136), (-34, -196), (14, -190)],
    [(40, -186), (92, -214), (124, -146), (206, -150), (218, -62), (286, -30), (262, 60), (196, 92)])]
INNER = [np.array(p, float) for p in ([(-152, 10), (-128, -62), (-62, -76), (-18, -52)], [(34, -62), (92, -86), (150, -48), (156, 24)])]


def ditch(line):
    line = dense(line, 6)
    d = np.gradient(line, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    line = line + 27 * np.column_stack([d[:, 1], -d[:, 0]])
    return np.vstack([line[::4], line[-1:]])


DITCHES = [ditch(line) for line in FRONT]


ACTIVE, RUINS, AMON_LANC = "active", "ruins", "amon-lanc"
PITS = ((-70, 16, 18, 18), (84, 6, 14, 16), (-123, -38, 11, 13))


def terrain(x, y, noise, state=ACTIVE):
    x, y = np.asarray(x, float), np.asarray(y, float)
    r = np.hypot(x / 1.32, y / 0.96)
    theta = np.arctan2(y, x)
    rim = r + 22 * noise(x, y, 96) + 8 * noise(x, y, 26) + 14 * np.sin(theta * 3)
    z = 112 * smooth(340, 52, rim)
    # Natural, asymmetric highland shoulders make the peak part of its landscape;
    # valley floor and shoulders merge continuously, never a flat stand.
    shoulder = np.zeros_like(x + y)
    for dx, dy, rx, ry, h in ((-485, 280, 670, 420, 61), (360, 385, 540, 550, 69),
                               (-390, -375, 590, 400, 39), (630, -310, 710, 520, 47),
                               (950, 900, 850, 670, 70), (-950, 710, 650, 800, 75)):
        rr = np.hypot((x - dx) / rx, (y - dy) / ry) + 0.09 * noise(x, y, 150)
        shoulder = np.maximum(shoulder, h * smooth(1.15, 0.14, rr))
    z = np.maximum(z, shoulder)
    z += (5 + 11 * smooth(250, 750, r)) * noise.broken(x, y, 140, 4)
    z += 8 * noise.soft(x, y, 460)
    # Crag ledges taper out into the lower rooted shoulders, with irregular
    # bedding; the small summit remains the highest point.
    step = 21.
    shelf = np.floor(z / step) * step + step * smooth(0.43, 1.0, (z / step) % 1)
    mix = .36 * smooth(345, 210, rim) * smooth(15, 55, z)
    z = (1 - mix) * z + mix * shelf
    if state != AMON_LANC:
        trench = np.min([gap(x, y, line)[0] for line in DITCHES], 0)
        z -= 8 * smooth(12, 3.5, trench + 2 * noise(x, y, 20))
    west = np.hypot((x - WESTERN[0]) / 1.2, y - WESTERN[1])
    east = np.hypot(x - EASTERN[0], y - EASTERN[1])
    z = np.maximum(z, 134 * smooth(82, 38, west + 5 * noise(x, y, 30)))
    z = np.maximum(z, 116 * smooth(68, 30, east + 5 * noise(x, y, 30)))
    d, along = gap(x, y, CLEFT)
    floor = 24 + 74 * smooth(0.05, 0.62, along) - 38 * smooth(0.75, 1, along)
    cut = np.minimum(z, floor + 2.3 * np.maximum(0, d - 8 - 3 * noise(x, y, 24)))
    fade = smooth(440, 315, r)
    z = z * (1 - fade) + cut * fade
    road, _ = gap(x, y, ROAD)
    z += 3.5 * noise.broken(x, y, 36, 4) * smooth(8, 20, road) * smooth(380, 250, r) * smooth(36, 65, np.minimum(west, east + 14))
    if state == RUINS:
        # The exposed pits are real negative relief in the meshed terrain,
        # not dark circles painted on the intact summit.
        for px, py, radius, depth in PITS:
            d = np.hypot(x-px, y-py) + noise(x,y,16)*1.4
            z -= depth * smooth(radius + 5, radius - 4, d)
    return z


def mesh_height(c, x, y):
    """Height sampled from the actual two triangles of each terrain cell."""
    xs, ys, z = c.bed
    x, y = np.broadcast_arrays(np.clip(x, xs[0], xs[-1]), np.clip(y, ys[0], ys[-1]))
    i = np.clip(np.searchsorted(xs, x)-1, 0, len(xs)-2)
    j = np.clip(np.searchsorted(ys, y)-1, 0, len(ys)-2)
    u = (x-xs[i])/(xs[i+1]-xs[i])
    v = (y-ys[j])/(ys[j+1]-ys[j])
    # City.surface / quads use the p0--p2 diagonal.
    return np.where(v <= u, z[j,i]*(1-u)+z[j,i+1]*(u-v)+z[j+1,i+1]*v,
                          z[j,i]*(1-v)+z[j+1,i+1]*u+z[j+1,i]*(v-u))


def trail(c, path, width, color, kind=SOIL):
    p = dense(path, 2)
    delta = np.gradient(p, axis=0)
    normal = np.stack([-delta[:,1], delta[:,0]],1) / np.maximum(1e-9,np.linalg.norm(delta,axis=1)[:,None])
    rows = []
    for offset in np.linspace(-width/2,width/2,5):
        q = p + normal * offset
        rows.append(np.column_stack([q, mesh_height(c,q[:,0],q[:,1])+0.22]))
    g = np.array(rows)
    c.surface(g[::-1],color,kind,uv=g[::-1][...,:2])


def forest(c, state):
    """Mixed-age forest, rooted trees near the fortress and compact distant groves."""
    noise = c.noise
    rng = np.random.default_rng(88051)
    road_distance = nearest([ROAD])
    wall_distance = nearest(FRONT)
    # Jittered cells rather than independent scatter allow a believable canopy.
    for yy in np.arange(-1530, 1531, 37):
        for xx in np.arange(-1530, 1531, 37):
            x,y = xx+rng.uniform(-15,15), yy+rng.uniform(-15,15)
            r = math.hypot(x/1.32,y/0.96)
            road = road_distance(x,y)
            if road < (10 if state != AMON_LANC else 5):
                continue
            limit = (300 if state == ACTIVE else 250 if state == RUINS else 212) + 30 * float(noise(x,y,70))
            if r < limit or (r < 530 and mesh_height(c,x,y)>92):
                continue
            zone = float(noise(x,y,210))
            if rng.random() > .88 + .12*zone:
                continue
            z=float(mesh_height(c,x,y))
            if max(abs(float(mesh_height(c,x+4,y))-z), abs(float(mesh_height(c,x,y+4))-z))>4:
                continue
            size = rng.uniform(7.8,13.7) * (1+0.24*zone)
            pine = rng.random() < (.66 if state == ACTIVE else .48)
            dark = np.array((.025,.049,.023) if state==ACTIVE else (.045,.087,.031))
            dark *= rng.uniform(.66,1.28)
            near = r<530
            if near and rng.random()<.62:
                c.tree(x,y,size*.82,z=z-.5,color=dark,conifer=pine,tall=rng.uniform(.75,1.14),detail=-1)
            elif pine:
                h=size*rng.uniform(2.8,3.6)
                turn=rng.uniform(0,TAU)
                # Distinct whorls with lowered outer tips, not perfect cones.
                c.lathe(x,y,[(size*.19,z+h*.08),(size,z+h*.13),
                    (size*.54,z+h*.33),(size*.74,z+h*.37),
                    (size*.33,z+h*.60),(size*.42,z+h*.63),(0,z+h*.97)],
                    dark,LEAVES,6,turn=turn)
                if near: c.lathe(x,y,[(.45,z-.6),(.24,z+h*.26)],(.105,.085,.06),TIMBER,5)
            else:
                c.blob(x,y,z+size*1.37,size*1.15,dark*1.1,tall=rng.uniform(.8,1.25),rough=.36,rings=3,sides=7)
                if near: c.lathe(x,y,[(.55,z-.7),(.27,z+size*1.6)],(.13,.105,.075),TIMBER,5)
    if state != AMON_LANC:
        for _ in range(155):
            a, r = rng.uniform(0, TAU), rng.uniform(212, 308)
            x,y=polar(r,a)
            if road_distance(x,y)>10 and wall_distance(x,y)>13 and mesh_height(c,x,y)<90:
                if state==ACTIVE: snag(c,x,y,rng.uniform(5,13))
                elif rng.random()<.33: snag(c,x,y,rng.uniform(2,7))


def build(state=ACTIVE):
    c = City(1051)
    noise = c.noise
    def extra(x,y,z,slope):
        r=np.hypot(x/1.32,y/0.96)+20*noise(x,y,60)
        # Amon Lanc's crest is exposed rock in EVERY period, not because
        # Sauron has magically stripped every tree.
        bare = smooth(280,170,r) * smooth(48,94,z)
        yield .89*bare, (.132,.126,.115), ROCK
        floor = smooth(265,440,r)*(.53+.27*noise(x,y,140))
        yield floor, ((.038,.050,.024) if state==ACTIVE else (.065,.104,.035)), GRASS
        if state==ACTIVE:
            yield .58*smooth(330,180,r), (.093,.083,.064), SOIL
        elif state==RUINS:
            yield .38*smooth(240,120,r), (.135,.124,.092), SOIL
    far=np.arange(-1690,-355,38)
    mid=np.concatenate([np.arange(-350,-145,5.8),np.arange(-145,146,3.5),np.arange(150,351,5.8)])
    grid=np.unique(np.concatenate([far,mid,-far[::-1]]))
    green=(.073,.090,.048) if state==ACTIVE else (.115,.155,.058)
    c.ground(grid,grid,lambda x,y: terrain(x,y,noise,state),
             c.land(green,(.17,.157,.14),extra=extra,steep=(.42,.82)), loose=lambda x,y: np.hypot(x,y)>600)
    c.height=lambda x,y: mesh_height(c,x,y)
    if state!=AMON_LANC:
        trail(c,ROAD,7 if state==ACTIVE else 5,(.15,.135,.11))
    if state == ACTIVE:
        for line in FRONT: curtain(c,line,17,1)
        for line in INNER: curtain(c,line,14,.8)
        gate(c)
        stakes(c)
        hovels(c)
        squat_keep(c)
        tower(c)
        approach_details(c)
        pits(c)
    elif state==RUINS:
        demolition(c)
    forest(c,state)
    c.reach=18
    return c


def approach_details(c):
    # Grounded rubble/scree, steps beside the gate road, guardposts and
    # retaining masonry make the entrance human-scale and legible.
    rng=np.random.default_rng(704)
    for _ in range(110):
        a,r=rng.uniform(0,TAU),rng.uniform(100,340)
        x,y=polar(r,a)
        if gap(x,y,ROAD)[0]>12 and min(gap(x,y,line)[0] for line in FRONT+INNER)>9:
            z=float(mesh_height(c,x,y))
            c.boulder(x,y,rng.uniform(.8,3.8),z-.4,color=(.145,.135,.121))
    for k in (-1,1):
        x,y=27+k*8,-206
        z=float(mesh_height(c,x,y))
        c.box(x,y,0,1.1,1.1,z-.5,z+2.5,IRON,ASHLAR)
        c.lathe(x,y,[(.35,z+2.4),(.48,z+2.7),(0,z+3.3)],SICK,GLOW,8)


def demolition(c):
    # The complete perimeter has fallen; recognizable foundations coincide
    # with the original fortress, but no full tower or active light remains.
    rng=np.random.default_rng(1401)
    stone=np.array((.17,.16,.142))
    for line in FRONT+INNER:
        pts=dense(line,5.5)
        for i,p in enumerate(pts):
            if rng.random()<.37: continue
            q=pts[min(i+1,len(pts)-1)]
            a=math.atan2(*(q-p)[::-1])
            z=float(mesh_height(c,*p))
            c.box(*p,a,rng.uniform(3.2,6.5),rng.uniform(3,5.5),z-3,z+rng.uniform(.6,3.8),stone*rng.uniform(.72,1.15))
            if i%13==0 and rng.random()<.7:
                # Broken buttress-footings retain enough mass to read from the approach.
                c.box(*p,a,5.9,4.8,z-4,z+rng.uniform(5.3,8.2),stone*.86)
            for _ in range(2):
                pos=p+rng.normal(0,7,2)
                h=float(mesh_height(c,*pos)); k=rng.uniform(.45,2.3)
                if rng.random()<.5:
                    c.boulder(*pos,k,h-.36,color=stone*rng.uniform(.75,1.12))
                else:
                    c.box(*pos,rng.uniform(0,TAU),1.5*k,k,h-.6,h+k*.7,stone*rng.uniform(.65,1.1))
    # Low masonry fragments around the two demolished tower foundations.
    for (px,py,rad,depth),lo in zip(PITS,(39,31,22)):
        for a in np.linspace(0,TAU,26,endpoint=False):
            if rng.random()<.31: continue
            x,y=polar(rad+7,a,px,py)
            z=float(mesh_height(c,x,y))
            c.box(x,y,a+TAU/4,6.4,3.7,z-2,z+rng.uniform(1.0,4.3),stone)
        for _ in range(65):
            a,r=rng.uniform(0,TAU),rng.uniform(rad+8,lo+15)
            x,y=polar(r,a,px,py); z=float(mesh_height(c,x,y))
            k=rng.uniform(.8,3.7)
            c.box(x,y,rng.uniform(0,TAU),1.6*k,.9*k,z-1.2,z+k*.72,stone*rng.uniform(.7,1.1))
        # Exposed well lining follows the terrain's inner rim, with irregular
        # gaps and ledges rather than a filled black disk.
        for a in np.linspace(0,TAU,36,endpoint=False):
            if rng.random()<.24: continue
            x,y=polar(rad-1,a,px,py)
            z=float(mesh_height(c,x,y))
            c.box(x,y,a+TAU/4,3.6,1.6,z-1.5,z+.65,stone*.78)
    # Sparse, recovering undergrowth below the treeless natural summit.
    for _ in range(220):
        a,r=rng.uniform(0,TAU),rng.uniform(145,280)
        x,y=polar(r,a)
        if mesh_height(c,x,y)<80 and gap(x,y,ROAD)[0]>11:
            z=float(mesh_height(c,x,y))
            c.blob(x,y,z+.55,rng.uniform(.8,2.6),(.085,.13,.045),LEAVES,tall=.7,rings=3,sides=5)

def snag(c, x, y, h):
    z = c.at(x, y)
    a = c.rng.uniform(0, TAU)
    tone = c.tint((0.12, 0.105, 0.085), 0.2)
    c.tube([(x, y, z - 0.6), (*polar(0.08 * h, a, x, y), z + 0.5 * h), (*polar(0.05 * h, a + 1, x, y), z + h)], 0.05 * h, tone, TIMBER, 5, 0.01 * h)
    for k in range(4):
        b = a + 1.7 * k
        p = np.array([*polar(0.07 * h, a, x, y), z + h * (0.38 + 0.13 * k)])
        q = np.array([*polar(h * 0.30, b, *p[:2]), p[2] + 0.12 * h])
        c.tube([p, (p + q) / 2 + (0, 0, 0.05 * h), q], 0.022 * h, tone, TIMBER, 3, 0.006 * h)


def spikes(c, x, y, r, z, n=6, tall=6.0):
    for k in range(n):
        c.lathe(*polar(r, k * TAU / n, x, y), [(0.9, z), (0.6, z + tall * 0.5), (0, z + tall)], IRON, ASHLAR, 4, flat=True)


def slit(c, x, y, z, a, w, h, lit):
    glow = c.rng.random() < lit
    c.window(x, y, z, a, w, h, color=SICK if glow else DARK, frame=0, out=0.45, glow=glow)


def curtain(c, line, tall, size):
    """Continuous fortification over a steep, irregular rock footing."""
    rng=c.rng
    path=dense(line,5)
    level=mesh_height(c,path[:,0],path[:,1])
    level=np.convolve(np.pad(level,3,mode="edge"),np.ones(7)/7,"valid")
    top=level+tall+2*np.sin(np.arange(len(path))*.14)
    c.wall(path,level-19,top,5*size,IRON,batter=.11,merlons=3.3,tall=2.2)
    for i,p in enumerate(line):
        d=line[min(i+1,len(line)-1)]-line[max(i-1,0)]
        a=math.atan2(d[1],d[0])
        z,w,h=float(mesh_height(c,*p)),15*size,(tall+rng.uniform(7,20))*size
        c.prism(c.corners(*p,a,w,w),z-23,z+h,IRON,ASHLAR,taper=.88)
        c.prism(c.corners(*p,a,w*.97,w*.97),z+h,z+h+2,IRON)
        ring=np.array([*c.corners(*p,a,w*.95,w*.95),c.corners(*p,a,w*.95,w*.95)[0]])
        c.wall(ring,z+h+1,z+h+3.3,1.3,IRON,merlons=2.6,tall=2.1)
        for k in range(4):
            b=a+k*TAU/4
            for u in np.arange(7,h-4,8):
                slit(c,*polar(w*(.5-.05*u/h),b,*p),z+u,b,1.05,3.2,.12)


def horns(c, corners, z, tall):
    """Crooked iron spikes at the corners, bent inward."""
    middle = np.mean(corners, axis=0)
    for p in corners:
        d = (p - middle) / np.linalg.norm(p - middle)
        path = [(*(p + d * 0.2), z), (*(p + d * tall * 0.3), z + tall * 0.5), (*(p + d * tall * 0.05), z + tall)]
        c.tube(spline(path, tall / 4), tall * 0.11, IRON, ASHLAR, 4, 0.05)


def gate(c):
    """The way in leads up the ravine, under a wall thrown across it."""
    z = c.at(27, -188)
    c.arch(27, -188, -math.pi / 2 - 0.08, 8, 11, 10, 22, 24, z - 0.5, IRON, door=DARK)
    for side in (-1, 1):
        x = 27 + side * 17
        c.prism(c.corners(x, -188, 0.08 * side, 15, 17), z - 14, z + 38 + 9 * side, IRON, ASHLAR, taper=0.8)
        horns(c, c.corners(x, -188, 0.08 * side, 12, 13), z + 37 + 9 * side, 12)
        for u in (10, 20, 30):
            slit(c, x, -196.2 + 0.05 * u, z + u, -math.pi / 2, 1.2, 4, 0.6)


def stakes(c):
    """Rows of sharpened trunks lean out over the ditches."""
    rng = c.rng
    for line in DITCHES:
        for p in dense(line, 3.2):
            if gap(*p, ROAD)[0] < 13 or rng.random() < 0.12:
                continue
            near = min((q for wall_ in FRONT for q in dense(wall_, 8)), key=lambda q: math.dist(p, q))
            d = (p - near) / max(1e-6, math.dist(p, near))
            for off in (-8, 9):
                q = p + d * off + rng.normal(0, 0.8, 2)
                z, h = c.at(*q), rng.uniform(4, 7)
                c.tube([(*q, z - 1), (*(q + d * h * 0.55), z + h * 0.8)], 0.32, c.tint((0.12, 0.10, 0.075), 0.2), TIMBER, 4, 0.03)


def hovels(c):
    rng = c.rng
    count = 0
    while count < 74:
        x, y = rng.uniform(-250, 260), rng.uniform(-180, 60)
        inside_ = gap(x, y, np.vstack([FRONT[0], FRONT[1]]))
        south = any(inside(x, y, np.vstack([line, [(0, 40)]])) for line in FRONT)
        count += 0.05
        if not south or inside_[0] < 14 or gap(x, y, CLEFT)[0] < 26 or min(gap(x, y, line)[0] for line in INNER) < 14:
            continue
        if math.dist((x, y), WESTERN) < 84 or math.dist((x, y), EASTERN) < 60:
            continue
        count += 1
        a = rng.uniform(0, math.pi)
        c.house(x, y, a, rng.uniform(10, 17), rng.uniform(7, 9), c.at(x, y), 5, 5, ROOF, IRON, ASHLAR, sunk=8, chimney=0.2, door=False)


def squat_keep(c):
    """The keep on the western crag: heavy slabs heaped on one another, each set askew."""
    x, y = WESTERN
    z = c.at(x, y)
    slabs = ((0, 0, 0.12, 96, 60, -40, 34, 0.92), (-14, 4, 0.0, 62, 46, 34, 66, 0.9), (-20, 6, -0.16, 40, 36, 66, 92, 0.88))
    for n, (dx, dy, a, l, w, lo, hi, taper) in enumerate(slabs):
        p = (x + dx, y + dy)
        c.prism(c.corners(*p, a, l, w), z + lo, z + hi, np.asarray(IRON) * (1 - 0.07 * n), ASHLAR, taper=taper)
        c.prism(c.corners(*p, a, l * taper + 3, w * taper + 3), z + hi, z + hi + 2, IRON)
        line = dense([*c.corners(*p, a, l * taper + 1, w * taper + 1), c.corners(*p, a, l * taper + 1, w * taper + 1)[0]], 6)
        c.wall(line[::-1] if not turns_right(line, p) else line, z + hi, z + hi + 4.5, 2.4, IRON, merlons=3, tall=2.4)
        for k in range(4):
            b = a + k * math.pi / 2
            run, half = (w, l / 2) if k % 2 == 0 else (l, w / 2)
            for u in np.arange(-run / 2 + 6, run / 2 - 4, 8.5):
                for level in np.arange(max(lo, 0) + 6, hi - 6, 11):
                    h = 1 - (1 - taper) * (level - lo) / (hi - lo)
                    slit(c, *polar(u * h, b + math.pi / 2, *polar(half * h, b, *p)), z + level, b, 1.5, 5, 0.42)
            # Buttresses like roots grip the crag.
            if n == 0:
                for u in np.arange(-run / 2 + 2, run / 2, 13):
                    q = polar(u, b + math.pi / 2, *polar(half + 1, b, *p))
                    c.prism(c.corners(*q, b, 13, 4), z - 44, z + 24, IRON, ASHLAR, taper=0.3)
        horns(c, c.corners(*p, a, l * taper + 2, w * taper + 2), z + hi + 3, 20 - 3 * n)
    p = (x + 34, y - 14)
    c.lathe(*p, [(11, z - 20), (9, z + 40), (7.5, z + 78), (10.5, z + 84), (10.5, z + 86), (0, z + 86)], IRON, ASHLAR, 6, flat=True)
    horns(c, [np.array(polar(9.5, k * TAU / 5, *p)) for k in range(5)], z + 85, 17)
    for k in range(6):
        for level in (44, 56, 68):
            slit(c, *polar(7.8, (k + 0.5) * TAU / 6, *p), z + level, (k + 0.5) * TAU / 6, 1.1, 4, 0.5)


def tower(c):
    """A continuous tiered keep, heavy buttresses and narrow watch openings."""
    x,y=EASTERN
    z=c.at(x,y)
    c.lathe(x,y,[(38,z-35),(34,z),(31,z+19),(33,z+21),(30,z+25),(0,z+25)],IRON,ASHLAR,10,flat=True)
    tiers=((25,25,62),(20,62,104),(14,104,140))
    for radius,lo,hi in tiers:
        c.lathe(x,y,[(radius,z+lo-1),(radius*.9,z+hi-2),(radius*.96,z+hi),(0,z+hi)],IRON,ASHLAR,10,flat=True)
        for k in range(10):
            a=(k+.5)*TAU/10
            for up in range(lo+9,hi-5,11):
                r=radius*(1-.1*(up-lo)/(hi-lo))*math.cos(TAU/20)
                slit(c,*polar(r+.13,a,x,y),z+up,a,1.7,5,.13)
            if lo==25 and k%2==0:
                px,py=polar(radius-1,a,x,y)
                c.prism(c.corners(px,py,a,12,5.5),z+lo-7,z+hi-5,IRON,ASHLAR,taper=.5)
        ring=np.array(arc(radius*.9,0,TAU,step=radius*.65,x=x,y=y))
        c.wall(ring,z+hi,z+hi+3.3,1.9,IRON,merlons=3.1,tall=2.5)
    # A narrow roof and lookout complete the intact silhouette.
    c.lathe(x,y,[(9,z+140),(9,z+145),(7,z+150),(0,z+159)],ROOF,ASHLAR,10,flat=True)
    west=np.array((WESTERN[0]+42,WESTERN[1]-13))
    east=np.array((x-28,y-2))
    h=z+19
    c.bridge((*west,h+8),(*east,h),6,2,IRON,2,3,.8,foot=c.at(4,20)-7,pier=5)


def pits(c):
    """The dungeons under the hill: a round shaft, cells behind bars, and one that stands open."""
    rng = c.rng
    x, y = 3000.0, 0.0
    rock, wall, iron = (0.115, 0.112, 0.105), (0.15, 0.146, 0.136), (0.055, 0.052, 0.05)
    glow = (0.28, 0.16, 0.055)
    n, r, h = 16, 15.0, 9.0
    corner = lambda q, k: polar(q, (k + 0.5) * TAU / n, x, y)
    # The floor is a ring round the shaft.
    for k in range(n):
        c.quads([(*corner(5.2, k), 0), (*corner(r + 3, k), 0), (*corner(r + 3, k + 1), 0), (*corner(5.2, k + 1), 0)], rock, PAVING)
        c.quads([(*corner(5.2, k + 1), 0), (*corner(5.2, k + 1), -16), (*corner(5.2, k), -16), (*corner(5.2, k), 0)], (0.085, 0.09, 0.08), ASHLAR)
        a = (k + 1) * TAU / n
        side = r * math.cos(math.pi / n)
        half = r * math.sin(math.pi / n)
        put = lambda u, v: polar(v, a + math.pi / 2, *polar(side + u, a, x, y))
        cell = k % 2 == 0 and k != 8
        if k == 8:
            # A stair comes down from the keep.
            c.stairs(*put(0.4, 0), a, 2 * half, 0, 7.5, 12, rock, 24)
            for s in (-1, 1):
                p, q = put(0, s * half), put(13, s * half)
                line = [(*p, 0), (*q, 0), (*q, h + 3), (*p, h + 3)]
                c.quads(line if s > 0 else line[::-1], wall, ASHLAR)
            continue
        if not cell:
            c.quads([(*put(0, half), 0), (*put(0, -half), 0), (*put(0, -half), h), (*put(0, half), h)], wall, ASHLAR)
            c.lathe(*put(-0.5, 0), [(0.05, 3.3), (0.42, 3.7), (0.38, 3.8), (0, 3.7)], iron, METAL, 8)
            c.lathe(*put(-0.5, 0), [(0.28, 3.72), (0.2, 4.2), (0, 4.9)], glow, GLOW, 7)
            c.box(*put(-0.25, 0), a, 0.6, 0.1, 3.3, 3.42, iron, METAL)
            continue
        # A cell: low, deep, with bars across its mouth.
        w = half * 0.72
        for s in (-1, 1):
            v0, v1 = s * half, s * w
            line = [(*put(0, max(v0, v1)), 0), (*put(0, min(v0, v1)), 0), (*put(0, min(v0, v1)), h), (*put(0, max(v0, v1)), h)]
            c.quads(line, wall, ASHLAR)
            line = [(*put(0, v1), 0), (*put(5, v1), 0), (*put(5, v1), 3.4), (*put(0, v1), 3.4)]
            c.quads(line if s > 0 else line[::-1], rock, ROCK)
        c.quads([(*put(0, w), 3.4), (*put(0, -w), 3.4), (*put(0, -w), h), (*put(0, w), h)], wall, ASHLAR)
        c.quads([(*put(5, w), 0), (*put(5, -w), 0), (*put(5, -w), 3.4), (*put(5, w), 3.4)], np.asarray(rock) * 0.6, ROCK)
        c.quads([(*put(0, -w), 3.4), (*put(0, w), 3.4), (*put(5, w), 3.4), (*put(5, -w), 3.4)], np.asarray(rock) * 0.5, ROCK)
        c.quads([(*put(0, -w), 0.02), (*put(5, -w), 0.02), (*put(5, w), 0.02), (*put(0, w), 0.02)], np.asarray(rock) * 0.7, ROCK)
        open_ = k == 4
        for v in np.linspace(-w + 0.1, w - 0.1, 13):
            if open_ and v > 0:
                # The door of one cell has swung out.
                c.box(*put(-(v + 0.1), w * 0.02), a, 0.09, 0.09, 0, 3.0, iron, METAL)
            else:
                c.box(*put(0.1, v), a, 0.1, 0.1, 0, 3.4, iron, METAL)
        for level in (0.4, 1.7, 2.9):
            c.box(*put(0.1, -w / 2 if open_ else 0), a, 0.12, w if open_ else 2 * w, level, level + 0.12, iron, METAL)
            if open_:
                c.box(*put(-w / 2, w * 0.02), a, w, 0.12, level, level + 0.12, iron, METAL)
        c.box(*put(4.2, 0.6), a, 0.9, 2.0, 0, 0.35, (0.16, 0.13, 0.07), THATCH)
        for u in (-0.9, 0.9):
            c.tube([(*put(4.9, u), 2.3), (*put(4.6, u), 1.5), (*put(4.3, u * 1.1), 0.5), (*put(3.7, u), 0.08)], 0.05, iron, METAL, 5)
    # Ribs of black stone, and a chain with a cage over the shaft.
    for k in range(0, n, 2):
        a = (k + 0.5) * TAU / n
        c.prism(c.corners(*polar(r - 0.3, a, x, y), a, 1.7, 1.5), 0, h + 0.8, (0.075, 0.073, 0.072), BASALT, taper=0.8)
    for k in range(8):
        a = (k + 0.5) * TAU / 8
        c.box(*polar(5.4, a, x, y), a, 0.7, 4.3, 0, 0.55, wall, ASHLAR)
        c.lathe(*polar(5.4, a + TAU / 16, x, y), [(0.34, 0), (0.26, 1.2), (0, 1.9)], iron, METAL, 4, flat=True)
    c.lathe(x, y, [(5.2, -5.5), (0, -5.5)], (0.06, 0.14, 0.05), GLOW, 16)
    for k in range(30):
        z = 2.7 + 0.3 * k
        c.box(x, y, k % 2 * math.pi / 2, 0.05, 0.16, z, z + 0.34, iron, METAL)
    for k in range(12):
        a = k * TAU / 12
        c.tube([(*polar(0.1, a, x, y), 2.7), (*polar(0.95, a, x, y), 2.0), (*polar(1.0, a, x, y), 0.6), (*polar(0.6, a, x, y), 0.1)], 0.05, iron, METAL, 4)
    for z in (0.1, 1.2, 2.0):
        c.tube([(*polar((0.62, 1.03, 0.98)[(0.1, 1.2, 2.0).index(z)], a, x, y), z) for a in np.linspace(0, TAU, 17)], 0.05, iron, METAL, 4)
    for _ in range(60):
        a, q = rng.uniform(0, TAU), rng.uniform(7, 14)
        c.blob(*polar(q, a, x, y), 0, rng.uniform(0.08, 0.35), rock, ROCK, 0.6, 0.35, 3, 5, base=0)
