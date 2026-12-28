"""Vinyamar under Mount Taras shortly before Tuor enters the deserted hall.

Unfinished Tales I.1, "Of Tuor and His Coming to Gondolin", and The
Silmarillion chapters 15 and 23 describe the sea-facing terraces beneath
Taras, the shingled hall overgrown with grey-green plants, the west door
and high window, pillared aisles, eastern high seat and arms left behind.
The north stair descends to the shore. All measurements, architectural
geometry, ornaments and local topography are original reconstructions.
A second, separately placed roofless copy of the interior permits inspection.
"""

import math

import numpy as np

import elven
from kit import *

STONE = (0.55, 0.54, 0.49)
ASH = (0.44, 0.45, 0.41)
TRIM = (0.61, 0.60, 0.53)
ROOF = (0.14, 0.19, 0.185)
MOSS = (0.16, 0.22, 0.14)
PAVE = (0.43, 0.42, 0.365)
SILVER_ = (0.61, 0.62, 0.64)
BLUE_ = (0.075, 0.17, 0.31)
HALL_X = 8.0
HALL_Z = 81.0
HALL_L = 72.0
HALL_W = 34.0
HALL_H = 21.0
HALL_RISE = 15.0
INTERIOR = 9300.0
STAIR = [(-170, 73, 40), (-157, 106, 28), (-112, 156, 15), (-35, 225, 3)]


def coast(y):
    y = np.asarray(y)
    return -218 + 255 * (1.0 - np.exp(-((y / 265.0) ** 2))) + 10 * np.sin(y / 190.0)


def build():
    c = City(495)
    noise, rng = c.noise, c.rng
    stairs = np.array(STAIR, float)
    path = dense(stairs[:, :2], 2.4)
    lane_dist = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(stairs[:, :2], axis=0), axis=1))])

    def shape(x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float))
        d = x - coast(y)
        # Sea-carved western cliff and the more gently sloping sandy shore
        # north of the cape. Taras rises steeply above the long green slopes.
        cliff = np.interp(d, (-130, -25, -6, 0, 14, 42, 92, 177, 270),
                          (-38, -8, -2, 0, 21, 39, 51, 68, 85))
        shore = np.interp(d, (-130, -35, -1, 3, 25, 65, 110, 200, 270),
                          (-38, -7, 0, 1.0, 2.6, 4.0, 12, 50, 70))
        sand = smooth(100, 177, y) * smooth(430, 325, y)
        ground = cliff + (shore - cliff) * sand
        wild = 0.72 + 0.4 * noise.broken(x, y, 180, 4)
        mountain = 860 * np.exp(-((((x - 740) / 410) ** 2 + ((y - 18) / 340) ** 2)) * 1.30) * wild
        shoulders = 300 * np.exp(-((((x - 1220) / 650) ** 2 + ((y + 75) / 530) ** 2)) * 1.0)
        range_ = np.maximum(380 * np.exp(-(((x-1320)/330)**2+((y-30)/280)**2)),
                            285 * np.exp(-(((x-1850)/395)**2+((y+80)/320)**2)))
        shoulders += range_
        spur = 230 * np.exp(-((((x - 480) / 280) ** 2 + ((y - 300) / 240) ** 2)) * 1.3)
        inland = smooth(-5, 185, x) * smooth(5, 95, d)
        ground += inland * (mountain + shoulders + spur)
        ground += smooth(0, 70, d) * (6 * noise.soft(x, y, 110) + 2.2 * noise.soft(x, y, 30))
        ground += 11 * noise.soft(x, y, 48) * smooth(3, 20, d) * smooth(160, 35, d) * (1 - sand)
        # A steep natural face below the masonry; flatten only the area
        # occupied by the actual sea-facing terraces.
        terrace_floor = np.interp(x, (-200, -151, -145, -100, -94, -52, -44, 58, 78),
                                   (37, 37, 50, 50, 63, 63, 78, 78, 82))
        mask = smooth(-215, -197, x) * smooth(94, 53, abs(y)) * smooth(100, 62, x)
        ground += (terrace_floor - ground) * mask
        # The long staircase threads the north shoulder down to the strand.
        gd, k = gap(x, y, path)
        stair_z = np.interp(k, lane_dist / lane_dist[-1], stairs[:, 2]) - 1.2
        return ground + (stair_z - ground) * smooth(13, 3.4, gd)

    def extra(x, y, z, slope):
        d = x - coast(y)
        yield smooth(3.5, 0.3, z) * smooth(-5, -0.2, z), (0.43, 0.405, 0.34), GRASS
        yield smooth(8, 1.5, z) * smooth(110, 14, d) * smooth(110, 175, y), (0.46, 0.43, 0.34), GRASS
        yield smooth(-0.04, 0.60, noise(x, y, 62)) * 0.48, (0.13, 0.20, 0.085), GRASS
        yield smooth(380, 670, z) * 0.89, (0.165, 0.18, 0.18), ROCK
        yield smooth(0.1, 0.55, noise(x, y, 29)) * 0.38 * smooth(70, 12, d), (0.20, 0.23, 0.13), GRASS

    xs = np.unique(np.concatenate([np.arange(-3800., -350., 88.), np.arange(-337., 157., 4.7),
                                   np.arange(165., 1200., 20.), np.arange(1210., 4050., 78.)]))
    ys = np.unique(np.concatenate([np.arange(-3300., -350., 88.), np.arange(-337., -210., 12.),
                                   np.arange(-202., 282., 4.7), np.arange(290., 620., 14.),
                                   np.arange(635., 3300., 78.)]))
    c.ground(xs, ys, shape, c.land((0.13, 0.185, 0.095), (0.285, 0.28, 0.26), extra=extra, steep=(0.72, 1.18)))
    c.sea(np.arange(-3770, 270, 120), np.arange(-3200, 3300, 120), 0.,
          (0.055, 0.125, 0.135), step=7.2)
    # Pale breaker ribbons just offshore, broken where the rocks stand out.
    for band in (5, 13, 22):
        for start in np.arange(-740, 720, 52):
            y = np.linspace(start, start + rng.uniform(22, 45), 9)
            x = coast(y) - band + 1.4 * np.sin(y / 9)
            c.river(np.column_stack([x, y, np.full(len(y), 0.08)]),
                    (0.3 + rng.uniform(0.6, 1.4) * np.sin(np.linspace(0, math.pi, len(y)))), color=(0.36, 0.46, 0.44), kind=FALLS)
    terraces(c)
    hall_shell(c, HALL_X, 0, HALL_Z)
    staircase(c)
    overgrowth(c)
    # Empty, weathered forecourt with the seven swans which lead Tuor to
    # the west-facing door. Their shape and poses are an original miniature.
    for i, (x, y) in enumerate(((-39, -7), (-42.5, -2), (-39.5, 2), (-41, 7),
                                (-38, 9), (-42, -8), (-43, 3))):
        swan(c, x, y, HALL_Z + .1, 0.25 * math.sin(i), 0.85 + .12 * rng.random())
    # Broken line of the old southern road, lost among grass-covered stones.
    old_road = spline([(-101, -65), (-79, -135), (-52, -208), (37, -370), (100, -640)], 7)
    for start in range(0, len(old_road) - 4, 5):
        line = old_road[start:start + 4]
        if start % 15 != 10:
            c.road(line, 4.7, (0.29, 0.30, 0.245), GRASS, lift=.32)
        for k in (-1, 1):
            x, y = line[0] + (k * 3.2, 0)
            c.boulder(x, y, rng.uniform(.55, 1.2), color=(.32, .33, .29))
    for _ in range(340):
        y = rng.uniform(-800, 800)
        x = coast(y) + rng.uniform(-7, 55)
        if (abs(y) > 105 or x < -202) and gap(x, y, path)[0] > 10 and rng.random() > .1:
            c.boulder(x, y, rng.uniform(.9, 3.1), color=(.28, .29, .27))
    for _ in range(370):
        x, y = rng.uniform(120, 1500), rng.uniform(-920, 920)
        z = c.at(x, y)
        if 22 < z < 350 and noise(x, y, 130) > .06 and rng.random() > .35:
            slope = math.hypot(c.at(x + 3, y) - c.at(x - 3, y), c.at(x, y + 3) - c.at(x, y - 3)) / 6
            if slope < .78:
                c.tree(x, y, rng.uniform(3.5, 6.5), z - .4, color=(.19, .145, .055), detail=-1)
    hall_interior(c, INTERIOR)
    c.reach = 15
    return c


def terraces(c):
    # Broad courts descend toward the open sea. A low seawall protects
    # the clifftop, with broad stairs on the westward axis of the hall.
    for lo, hi, w, z in ((-202, -145, 146, 40.), (-147, -94, 132, 53.),
                          (-96, -42, 116, 66.), (-44, 59, 103, HALL_Z)):
        half=w/2
        outline=[(lo+7,-half),(hi-5,-half),(hi,-half+5),(hi,half-5),
                 (hi-5,half),(lo+7,half),(lo,half-7),(lo,-half+7)]
        c.prism(outline, z-17., z, STONE, ASHLAR, top_color=PAVE, top_kind=PAVING)
        # Recessed stone panels, weathering, coping and carved balustrades.
        for y in np.arange(-w / 2 + 9, w / 2 - 3, 12.):
            if abs(y) > 10:
                c.window(lo - .04, y, z - 10.5, math.pi, 4.2, 5.8,
                         color=(.31, .325, .295), frame=.17, pointed=True)
        for sign in (-1, 1):
            line = [(lo+7, sign * w / 2), (hi - 5, sign * w / 2)]
            if not (lo == -202 and sign == 1):
                elven.rail(c, line, z, ASH, 1.05)
            c.box(lo + 8.15, sign * (w / 2 - 1.15), 0, 3.2, 3.2, z - .1, z + 2.1, TRIM, ASHLAR)
        for y0, y1 in ((-w / 2+7, -11.5), (11.5, w / 2-7)):
            c.wall([(lo, y0), (lo, y1)], z - 1.5, z + 1.25, 1.35, ASH,
                   merlons=0, course=True)
    for x0, x1, z0, z1, w in ((-178, -145, 40., 53., 20.), (-126, -94, 53., 66., 19.),
                              (-74, -42, 66., HALL_Z, 18.)):
        c.stairs(x0, 0., 0., w, z0, z1, x1 - x0, TRIM, steps=round((z1-z0) / .45))
        for y in (-w / 2 - .45, w / 2 + .45):
            c.wall([(x0, y), (x1, y)], [z0 - .2, z0 - .2], [z0 + .8, z1 + .8],
                   .75, ASH, merlons=0, course=True)
    # Wide stone steps at the west door, leading from the highest terrace.
    c.stairs(-36., 0, 0, 14., HALL_Z, HALL_Z + 1.6, 7.8, TRIM, steps=5)


def hall_shell(c, cx, cy, z):
    """Gabled, shingled hall; the west door and high window face Belegaer."""
    z += 1.6
    l, w, h, rise = HALL_L, HALL_W, HALL_H, HALL_RISE
    west, east, half = cx-l/2, cx+l/2, w/2
    for sign in (-1, 1):
        c.box(cx, cy + sign * half, 0, l, 1.6, z - .7, z+h, STONE, ASHLAR)
        for x in np.linspace(west+5, east-5, 9):
            c.box(x, cy + sign*(half + .95), 0, 1.8, 1.35, z-.7, z+h-1, ASH, ASHLAR, taper=.82)
        for x in np.linspace(west+9, east-9, 6):
            c.window(x, cy + sign * (half + .82), z + 9, sign * math.pi / 2,
                     2.4, 7.1, color=(.12,.145,.13), frame=.3, pointed=True)
    c.box(east, cy, 0, 1.5, w, z-.8, z+h, STONE, ASHLAR)
    # Open main entrance and a large stone lintel above it.
    for side in (-1, 1):
        c.box(west, cy + side * (half + 3.6)/2, 0, 2.4, half-3.6,
              z-.2, z+h, STONE, ASHLAR)
        c.box(west-1.6, cy + side*4.2, 0, 1.9, 1.45, z-.25, z+11.9, TRIM, ASHLAR)
    c.box(west, cy, 0, 2.4, 7.2, z+10.1, z+h, STONE, ASHLAR)
    c.box(west-1.7, cy, 0, 2.3, 10.0, z+10.0, z+11.7, TRIM, ASHLAR)
    # Sloping gable, framed high window in the western end; this small
    # architectural opening represents the setting light entering the hall.
    for x, sign in ((west, -1), (east, 1)):
        c.quads([(x, cy-half, z+h), (x, cy+half, z+h), (x, cy, z+h+rise),
                 (x, cy, z+h+rise)][::sign], STONE, ASHLAR)
        for s in (-1, 1):
            c.tube([(x+sign*.25, cy+s*half, z+h), (x+sign*.25, cy, z+h+rise)], .6, TRIM, ASHLAR, 6)
    c.window(west-.27, cy, z+h+1.8, math.pi, 5.1, 8.6, color=(.13,.16,.155), frame=.42, pointed=True)
    # Original salt-weathered shingled roof: many muted patches merge into
    # an actively overgrown coping. No exact colour is asserted in the book.
    for sign in (-1, 1):
        for k in range(9):
            x0 = west-1.1 + (l + 2.2) * k / 9
            x1 = west-1.1 + (l + 2.2) * (k+1) / 9
            for row in range(5):
                a,b = row/5, (row+1)/5
                line = lambda u,v: (u, cy + sign * v * (half+1.15), z+h+rise-v*(rise+.9))
                tone = c.tint(ROOF if row != 4 or k % 3 else MOSS, .22)
                poly = [line(x0,a), line(x1,a), line(x1,b), line(x0,b)]
                c.quads(poly[::sign], tone, TILES)
        c.tube([(west-1.2, cy+sign*(half+1.15), z+h-.9),
                (east+1.2, cy+sign*(half+1.15), z+h-.9)], .35, TRIM, ASHLAR, 5)
    c.tube([(west-1.2, cy, z+h+rise+.1), (east+1.2, cy, z+h+rise+.1)], .5, ASH, ASHLAR, 6)
    for sign in (-1, 1):
        elven.finial(c, cx+sign*(l/2+.6), cy, z+h+rise, 1.15)
    for i in range(118):
        x = c.rng.uniform(west-1., east+1.)
        v = c.rng.uniform(.0, 1.)
        side = c.rng.choice((-1., 1.))
        zz = z+h+rise-v*(rise+.9)
        if c.noise(x, v*80+side*30, 25) > -.08 or v>.76:
            c.blob(x, cy+side*v*(half+1.15), zz+.15, c.rng.uniform(.4, 1.45), c.tint(MOSS,.27), GRASS,
                   .36, .1, 2, 6)


def staircase(c):
    for p, q in zip(STAIR, STAIR[1:]):
        x, y, z = q
        run = math.dist(p[:2], q[:2])
        a = math.atan2(p[1]-y, p[0]-x)
        c.stairs(x, y, a, 6.0, z, p[2], run, STONE, steps=max(3, round((p[2]-z)/.35)))
        for sign in (-1, 1):
            u = polar(sign*3.3, a+math.pi/2, x, y)
            v = polar(sign*3.3, a+math.pi/2, *p[:2])
            c.wall([u,v], [z-1, p[2]-1], [z+.85,p[2]+.85], .61, ASH, merlons=0)
        c.box(x,y,a,4.3,6.8,z-1.7,z+.04,ASH,ASHLAR,top_kind=PAVING)


def overgrowth(c):
    # The stone remains standing, but bare crevices have filled with wind-
    # tolerant grey-green plants, and the steps are partly lost to growth.
    rng = c.rng
    for lo, hi, w, z in ((-202, -145, 146, 40), (-147,-94,132,53),
                         (-96,-42,116,66), (-44,59,103,HALL_Z)):
        for _ in range(160):
            x,y = rng.uniform(lo+1,hi-1), rng.uniform(-w/2+1,w/2-1)
            if abs(y) < 10 or (z==HALL_Z and abs(y)<22 and x>-29):
                continue
            if abs(y)>w/2-5 or abs(x-lo)<4 or c.noise(x,y,21)>.20:
                if abs(y)>w/2-6 and (x<lo+8 or x>hi-6):
                    continue
                c.blob(x,y,z+.08,rng.uniform(.65,2.6),c.tint(MOSS,.30),GRASS,.16,.12,2,7)
        for y in np.linspace(-w/2+2,w/2-2,22):
            if 12<abs(y)<w/2-7:
                c.blob(lo,y,z+1.35,rng.uniform(.45,1.1),c.tint(MOSS,.2),GRASS,.4,.2,2,6)
    for x0,x1,z0,z1,w in ((-178,-145,40,53,20),(-126,-94,53,66,19),(-74,-42,66,HALL_Z,18)):
        for _ in range(36):
            t=rng.uniform(0,1)
            y=rng.choice((-1,1))*rng.uniform(w*.36,w*.47)
            c.blob(x0+(x1-x0)*t,y,z0+(z1-z0)*t+.35,rng.uniform(.25,.70),MOSS,GRASS,.48,.1,2,5)


def swan(c,x,y,z,a,s):
    """Small original folded-wing birds, not a copied illustration."""
    white=(.75,.755,.73)
    at=lambda u,v,h:(x+u*s*math.cos(a)-v*s*math.sin(a), y+u*s*math.sin(a)+v*s*math.cos(a),z+h*s)
    c.blob(*at(0,0,.34),.58*s,white,PLASTER,.78,.08,4,9)
    for sign in (-1,1):
        c.blob(*at(-.1,sign*.24,.56),.41*s,c.tint(white,.04),PLASTER,.45,.08,3,7)
    neck=[at(.25,0,.48),at(.51,0,.73),at(.53,0,1.06),at(.42,0,1.28),at(.51,0,1.43),at(.68,0,1.41)]
    c.tube(neck,.10*s,white,PLASTER,7)
    c.blob(*at(.70,0,1.40),.16*s,white,PLASTER,.79,.03,3,8)
    c.tube([at(.82,0,1.39),at(.98,0,1.37)],.062*s,(.32,.16,.065),PLASTER,5)


def hall_interior(c, shift):
    """Full-size roofless cutaway, the high seat at the eastern end."""
    x0, x1 = shift-HALL_L/2, shift+HALL_L/2
    w, h = HALL_W, HALL_H
    c.box(shift,0,0,HALL_L,w,-.75,0,STONE,ASHLAR,top_kind=PAVING)
    # Subtle differently coloured border and central aisle on the stone floor.
    for side in (-1,1):
        c.box(shift,side*(w/2-1.6),0,HALL_L-1.2,1.9,-.08,.035,ASH,PAVING)
        c.box(shift,side*4.6,0,HALL_L-1.8,.42,-.05,.045,TRIM,PAVING)
        # A reduced side wall and full columns show the aisles, rather than
        # placing a false roof over them. The roof and part of walls are cut.
        c.box(shift,side*(w/2-.5),0,HALL_L,1.,-.2,7.0,STONE,ASHLAR)
        for x in np.linspace(x0+8,x1-12,8):
            c.lathe(x,side*8.9,[(1.25,0),(1.25,.5),(.91,.68),(.71,1.2),
                               (.67,14.5),(.91,15.1),(1.15,15.45),(1.15,15.9)],TRIM,ASHLAR,12)
            c.box(x,side*8.9,0,2.5,2.5,15.7,16.35,STONE,ASHLAR)
        elven.arcade(c, [(x,side*8.9) for x in np.linspace(x0+8,x1-12,8)], 15.9,
                     6.3,4.4,.38,STONE,beam=.55,depth=.9,posts=False)
    # Full eastern wall, plain except for understated carved ornament.
    c.box(x1-.5,0,0,1.,w,-.1,h,STONE,ASHLAR)
    for side in (-1,1):
        c.box(x1-1.2,side*12,0,1.25,1.25,0,h,TRIM,ASHLAR)
    for k in range(3):
        c.box(x1-8.0-k*.65,0,0,8.+k*1.3,12.+k*1.3,-.3,1.3-.34*k,TRIM,ASHLAR,top_kind=PAVING)
    # A single carved-stone high seat on the dais (the invented ornament
    # is abstract rather than an assertion of decipherable Elvish text).
    seat_x=x1-7.4
    c.box(seat_x,0,0,2.1,2.4,1.25,1.95,ASH,ASHLAR)
    c.box(seat_x+.84,0,0,.56,2.4,1.25,4.45,TRIM,ASHLAR)
    for side in (-1,1):
        c.box(seat_x,side*1.0,0,2.2,.42,1.25,2.8,TRIM,ASHLAR)
        c.lathe(seat_x-.86,side*1.05,[(.24,2.75),(.19,3.0),(.08,3.18),(0,3.23)],TRIM,ASHLAR,8)
    for side in (-1,1):
        c.box(seat_x+.52,side*.58,0,.04,.09,2.3,3.95,ASH,ASHLAR)
        c.box(seat_x+.52,side*.31,0,.04,.085,2.55,3.68,ASH,ASHLAR)
    arms(c,x1-1.11,0,5.0)


def panel(c,x,outline,color,kind=METAL):
    """Flat west-facing ornamental panel; outline supplied in the y-z plane."""
    pts=np.array(outline,float)
    signed=np.sum(pts[:,0]*np.roll(pts[:,1],-1)-pts[:,1]*np.roll(pts[:,0],-1))
    if signed>0:
        pts=pts[::-1]
    mid=np.mean(pts,axis=0)
    for a,b in zip(pts,np.roll(pts,-1,axis=0)):
        c.quads([(x,*mid),(x,*a),(x,*b),(x,*b)],color,kind)


def arms(c,x,y,z):
    """The four objects left for Tuor; silver-coloured mail, tapering blue
    shield with white wing, helm and sword are all described in UT I.1."""
    cy=y-2.05
    rows=((.43,.74),(.57,.56),(.53,.04),(.35,-.44),(0.,-.88))
    outline=[(cy-a,z+b) for a,b in rows]+[(cy+a,z+b) for a,b in rows[-2::-1]]
    panel(c,x-.09,outline,BLUE_)
    for a,b in zip(outline,outline[1:]+outline[:1]):
        c.tube([(x-.13,*a),(x-.13,*b)],.025,SILVER_,METAL,6)
    # Original swan-wing emblem in silhouette, with curved, overlapping
    # feathers. It is the described white wing, not a copied heraldic image.
    pale=(.82,.84,.81)
    panel(c,x-.16,[(cy-.28,z-.25),(cy-.25,z-.02),(cy-.08,z+.19),
                    (cy+.06,z+.25),(cy+.07,z+.04),(cy-.06,z-.15),(cy-.18,z-.28)],pale,PLASTER)
    roots=((-0.13,.15),(-.10,.09),(-.10,.03),(-.11,-.04),(-.14,-.11),(-.19,-.17))
    tips=((.34,.53),(.38,.35),(.39,.16),(.33,-.04),(.25,-.19),(.12,-.32))
    for k,(root,tip) in enumerate(zip(roots,tips)):
        start=np.array([cy+root[0],z+root[1]])
        end=np.array([cy+tip[0],z+tip[1]])
        d=end-start
        normal=np.array([-d[1],d[0]])/np.linalg.norm(d)*.064
        points=[start-normal,start+.36*d-normal*.88,end-normal*.16,
                end+normal*.16,start+.36*d+normal*.88,start+normal]
        panel(c,x-.19,points,pale,PLASTER)
    # Hanging mail tunic with softly modelled folds, neckline, short sleeves
    # and simple original mail-ring detail on the visible surface.
    rows=[(-.63,.37),(-.48,.36),(-.2,.325),(.14,.35),(.44,.38),(.60,.32)]
    def mail_x(u):
        return x-.21-.14*(1-u*u)
    cols=np.linspace(-1,1,9)
    for (za,wa),(zb,wb) in zip(rows,rows[1:]):
        for u,v in zip(cols,cols[1:]):
            c.quads([(mail_x(u),y+u*wa,z+za),(mail_x(u),y+u*wb,z+zb),
                     (mail_x(v),y+v*wb,z+zb),(mail_x(v),y+v*wa,z+za)],
                    c.tint(SILVER_,.055),METAL)
    for side in (-1,1):
        outline=[(y+side*.28,z+.58),(y+side*.47,z+.56),(y+side*.65,z+.25),
                 (y+side*.39,z+.16),(y+side*.30,z+.40)]
        panel(c,x-.24,outline,SILVER_)
        c.tube([(x-.26,y+side*.39,z+.17),(x-.26,y+side*.65,z+.25)],.025,(.34,.35,.37),METAL,5)
    c.tube([(x-.34,y-.18,z+.6),(x-.37,y-.11,z+.45),
            (x-.38,y,z+.41),(x-.37,y+.11,z+.45),(x-.34,y+.18,z+.6)],.037,(.20,.22,.24),METAL,7)
    # Rings are drawn as a deliberately stylised low-relief lattice. Their
    # 4-cm model packing step is respected to avoid z-fighting tiny geometry.
    for j in range(10):
        hh=z-.50+j*.108
        for i in range(6):
            u=-.82+i*.30+(.10 if j%2 else 0)
            yy=y+u*.33
            xx=mail_x(u)-.09
            outer=np.array([(yy-.055,hh),(yy,hh+.050),(yy+.055,hh),(yy,hh-.050)])
            inner=np.array([(yy-.025,hh),(yy,hh+.023),(yy+.025,hh),(yy,hh-.023)])
            for k in range(4):
                a,b=outer[k],outer[(k+1)%4]
                d,e=inner[k],inner[(k+1)%4]
                c.quads([(xx,*a),(xx,*b),(xx,*e),(xx,*d)],(.30,.32,.34),METAL)
    # Plain silver helmet and sheathed sword, with small wall hooks.
    hx,hy=x-.19,y+1.25
    c.lathe(hx,hy,[(.205,z+.24),(.255,z+.29),(.255,z+.56),(.19,z+.73),
                  (.10,z+.82),(0,z+.86)],SILVER_,METAL,16)
    c.lathe(hx,hy,[(.255,z+.34),(.266,z+.38),(.26,z+.42)],(.33,.35,.37),METAL,16)
    c.box(hx-.247,hy,0,.037,.27,z+.41,z+.46,(.11,.12,.13),METAL)
    for side in (-1,1):
        c.box(hx-.11,hy+side*.19,0,.17,.085,z+.13,z+.38,SILVER_,METAL)
    sy=y+2.05
    c.tube([(x-.17,sy,z-.76),(x-.17,sy-.07,z+.54)],.083,(.09,.075,.05),METAL,7)
    c.tube([(x-.17,sy-.31,z+.54),(x-.17,sy+.18,z+.54)],.042,SILVER_,METAL,7)
    c.tube([(x-.17,sy-.07,z+.54),(x-.17,sy-.09,z+.80)],.051,(.22,.16,.09),TIMBER,7)
    c.blob(x-.17,sy-.09,z+.83,.068,SILVER_,METAL,.85,.03,3,7)
    for yy,hh in ((cy,z+.74),(y,z+.60),(hy,z+.24),(sy,z+.54)):
        c.tube([(x+.13,yy,hh),(x-.17,yy,hh),(x-.2,yy,hh+.08)],.045,(.26,.25,.22),METAL,6)
