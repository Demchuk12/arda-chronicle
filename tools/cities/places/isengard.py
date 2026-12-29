"""Isengard under Saruman: the Ring of stone, the pits and the tower of Orthanc.

The Two Towers, book III, chapter 8. A great ring-wall of stone like towering cliffs, one
arch hollowed in its southern side, a plain a mile across, slightly hollow, with paved
roads running between pillars to the centre, shafts with domes, and Orthanc: four mighty
piers of many-sided stone welded into one, opening near the top into horns, with a narrow
floor between them five hundred feet above the plain.
The valley without is a waste of weeds and thorns with the stumps of old groves, some acres that
slaves till under the walls, and by the road a black pillar with the White Hand upon it.
"""

import math

import numpy as np

from kit import *

# Half a mile from the midst to the rim.
RING = 800
SOUTH = -math.pi / 2


# All periods use the same world metres and mountain ridges. The approach is south;
# Isen runs east of the fortress, with an ancient stream from the northern hill.
GREEN = "green"
INDUSTRIAL = "industrial"
FLOODED = "flooded"
ISEN = spline([(1180, 1700), (1060, 1000), (985, 480), (1010, 0),
               (960, -420), (800, -800), (560, -1150), (440, -1750), (500, -2600)], 23)
INLET = spline([(-155, 745), (-128, 620), (-165, 470), (-190, 380),
                (-130, 260), (-90, 150)], 16)
SPOKES = [SOUTH + k * TAU / 8 for k in range(8)]
CIRCLES = (130, 290, 450, 610)
LAKE_LEVEL = -14.2
TOWER_FLOOR = -11.8
ROAD_WIDTH = 14.0


def rim_radius(a):
    # The Dúnedain worked a real spur of rock, not an exact mathematical hoop.
    # Keep the southern gate precisely aligned with the highway.
    return RING + 10 * np.sin(3 * (a - SOUTH)) + 8 * np.sin(7 * (a - SOUTH)) - 5 * np.sin(11 * (a - SOUTH))


def lake_distance(x, y, state, noise):
    # A broad, irregular shallow basin with a small raised island at its centre.
    # Dimensions and shoreline placement are deliberately interpretive.
    cx, cy, rx, ry = (-88, 24, 246, 215) if state == GREEN else (-15, 6, 283, 247)
    return np.hypot((x - cx) / rx, (y - cy) / ry) + 0.095 * noise(x, y, 97) + 0.045 * np.sin(np.arctan2(y-cy,x-cx)*5.0)


def road_near(x, y, margin):
    r = math.hypot(x, y)
    a = math.atan2(y, x)
    return min(min(away(a, b) for b in SPOKES) * r, min(abs(r - q) for q in CIRCLES)) < margin


def works_layout():
    # Shared by the terrain excavation and structures: actual shafts are sunk in
    # the mesh, never laid over intact ground as flat glowing discs.
    rng = np.random.default_rng(162)
    out = [(190., -145., 23., "open"), (235., -102., 22., "open"),
           (135., -227., 17., "dome")]
    for _ in range(2200):
        if len(out) >= 113:
            break
        r, a = rng.uniform(120, 722), rng.uniform(0, TAU)
        x, y = polar(r, a)
        size = rng.uniform(13, 20)
        if road_near(x, y, size + 12) or any(math.hypot(x - u, y - v) < size + w + 15 for u, v, w, _ in out):
            continue
        pick = rng.random()
        out.append((x, y, size, "open" if pick < .40 else "dome" if pick < .75 else "forge"))
    return out


WORKS = works_layout()


def terrain(x, y, noise, state):
    x, y = np.asarray(x, float), np.asarray(y, float)
    r, a = np.hypot(x, y), np.arctan2(y, x)
    # Low, bowl-shaped interior bounded by a quarried cliff. The surrounding
    # foothills are asymmetrical and drain south into the Vale.
    bowl = -12.2 * smooth(RING - 5, 170, r)
    soil = 1.15 * noise.soft(x, y, 100) + 1.5 * noise.soft(x, y, 380)
    base = bowl + soil
    edge = rim_radius(a)
    ridge = smooth(edge - 44, edge - 20, r) * smooth(edge + 46, edge + 16, r)
    cut = np.where(y < 0, smooth(10, 29, np.abs(x)), 1)
    north = smooth(-.55, .50, np.sin(a))
    cliff = 45 + 10 * noise.broken(x, y, 72, 5) + 11 * north
    if state == FLOODED:
        # The defensive stone circuit is gone by the restored Treegarth; only
        # shallow, discontinuous rubble at the old footing and natural hills.
        cliff *= .04 + .05 * smooth(-.3, .6, noise(x, y, 170))
        ridge *= smooth(-.45, .32, noise(x, y, 115))
    base += cliff * ridge * cut
    lobes = [
        (-1550, 1420, 780, 1000, 725, .2),
        (-790, 2000, 490, 1100, 1050, -.24),
        (120, 2220, 540, 1180, 1260, .2),
        (1000, 1870, 660, 1100, 980, -.22),
        (1760, 1090, 745, 1260, 545, .36),
        (-1680, 260, 510, 1040, 330, -.14),
        (1700, 240, 490, 800, 245, .15),
    ]
    mountains = np.zeros_like(base)
    for cx, cy, sx, sy, high, turn in lobes:
        u = x - cx - (y - cy) * turn
        v = y - cy
        peak = high * np.exp(-1.5 * ((np.abs(u) / sx) ** 1.65 + (np.abs(v) / sy) ** 1.8))
        mountains = np.maximum(mountains, peak)
    # Rock ribs and talus descend from the broad massif; roughness grows with
    # relief, so the valley itself stays traversable rather than spiky.
    ribs = .70 + .41 * noise.broken(x, y, 270, 5)
    foothills = smooth(RING + 42, RING + 270, r)
    base += foothills * mountains * ribs
    base += foothills * smooth(50, 300, mountains) * 45 * noise.broken(x, y, 120, 4)
    river, _ = gap(x, y, ISEN)
    base = carve(base, river, -5.4 + 1.1 * noise.soft(x, y, 260), 24, 110)
    if state != INDUSTRIAL:
        d = lake_distance(x, y, state, noise)
        basin = -20.5 + 1.0 * noise.soft(x, y, 65)
        lake = smooth(1.12, .84, d)
        base = base + (basin - base) * lake
        # The centre rock and foundation stand above the lake in every period.
        # Preserve a short dry causeway in the early state. In the late state
        # the green-bordered walk from the former gate ends at the shore.
        if state == GREEN:
            path = np.where(y < 0, smooth(29, 12, np.abs(x)), 0)
            base = base + (TOWER_FLOOR + .25 * noise.soft(x, y, 35) - base) * path * smooth(355, 265, r)
        stream, along = gap(x, y, INLET)
        inlet_floor = -16.8 + 13.4 * (1 - along) ** 2
        base = carve(base, stream, inlet_floor, 9, 18)
    else:
        # Local sections of the ground really descend into open shaft pits.
        for u, v, size, kind in WORKS:
            if kind == "open":
                d = np.hypot(x - u, y - v) / size
                base -= (11 + size * .34) * smooth(1.10, .38, d)
    # Same tower foundation and planar standing surface in all three states.
    core = smooth(70, 36, r)
    return base + (TOWER_FLOOR - base) * core


def build(state=INDUSTRIAL):
    c = City(81)
    noise = c.noise
    h = lambda x, y: terrain(x, y, noise, state)

    def extra(x, y, z, slope):
        r, a = np.hypot(x, y), np.arctan2(y, x)
        within = smooth(RING - 8, RING - 45, r)
        if state == INDUSTRIAL:
            yield within, (.071, .060, .049), GRASS
            sludge = smooth(-.55, .38, noise(x, y, 84) + .4 * noise(x, y, 17))
            yield within * sludge * .89, (.036, .030, .025), GRASS
            yield within * smooth(.17, .52, noise(x, y, 43)) * .66, (.028, .026, .023), ROCK
            # Waste and axe scars stop where surviving woodland still grows.
            waste = smooth(RING + 20, RING + 80, r) * smooth(.40, -.55, np.sin(a))
            yield waste * (.46 + .44 * smooth(-.35, .4, noise(x, y, 90))), (.15, .13, .072), GRASS
            for u, v, l, w, turn in FIELDS:
                du, dv = x - u, y - v
                p, q = du * math.cos(turn) + dv * math.sin(turn), dv * math.cos(turn) - du * math.sin(turn)
                yield .85 * smooth(l / 2 + 4, l / 2 - 6, np.abs(p)) * smooth(w / 2 + 4, w / 2 - 6, np.abs(q)), (.125, .088, .055), SOIL
        else:
            yield within * .72, (.09, .172 if state == GREEN else .19, .047), GRASS
            yield within * smooth(.1, .65, noise(x, y, 83)) * .75, (.145, .19, .065), GRASS
            d = lake_distance(x, y, state, noise)
            yield smooth(.78, .87, d) * smooth(1.15, 1.04, d), (.185, .16, .095), GRASS
        river, _ = gap(x, y, ISEN)
        yield smooth(28, 14, river), (.20, .19, .15), ROCK
        edge = rim_radius(a)
        if state != FLOODED:
            dark = smooth(edge - 49, edge - 23, r) * smooth(edge + 47, edge + 22, r)
            yield dark * .92, (.105, .102, .10), ROCK

    # Refine the inhabited bowl and gate mouth. The outermost slopes can be
    # coarsened on phones, avoiding the old model's sheer triangulated curtain.
    grid = np.unique(np.concatenate([np.arange(-2600, -940, 47),
            np.arange(-940, 941, 9.5), np.arange(975, 2601, 47),
            [-30., -20., -10., -7., 0., 7., 10., 20., 30., -RING-39, -RING, -RING+39]]))
    c.ground(grid, grid, h, c.land((.12, .165, .059), (.245, .23, .215), snow=880,
                steep=(.40, .91), extra=extra), loose=lambda x, y: np.hypot(x,y)>RING+180)
    c.at = lambda x, y: -float(c.sounding(x, y, 0.0))
    c.river(ISEN, 24, -2.5, color=(.055, .105, .104))
    # All three variants share the indestructible tower exactly, including
    # silhouette, doorway, orientation and base.
    orthanc(c)
    if state == INDUSTRIAL:
        ring_roads(c)
        works(c, SPOKES, CIRCLES)
        wall(c, state)
        valley(c)
    else:
        lakes_and_greenery(c, state)
        if state == GREEN:
            wall(c, state)
        else:
            aftermath(c)
    # Forests remain in the ravines and along moisture-bearing lower slopes.
    rng = c.rng
    for _ in range(2800 if state == INDUSTRIAL else 2900):
        x, y = rng.uniform(-2150, 2150), rng.uniform(-1920, 2200)
        r = math.hypot(x, y)
        z = c.at(x, y)
        if r < RING + 80 or abs(x) < 23 or z > 620 or gap(x, y, ISEN)[0] < 23:
            continue
        if abs(c.at(x+4,y)-z)+abs(c.at(x,y+4)-z) > 3.4:
            continue
        if state == INDUSTRIAL and y < -540 and z < 80:
            continue
        if noise(x,y,115) < (-.32 if z>35 else -.24):
            continue
        pine = rng.random() < (.8 if z>170 else .4)
        c.tree(x,y,rng.uniform(3.3,7.6) * (.68 if pine else 1),z-.35,
               color=PINE if pine else (.065,.115,.027),conifer=pine,detail=0)
    c.reach = 27
    return c


def ring_roads(c):
    paving = (.100, .094, .088)
    for k, a in enumerate(SPOKES):
        end = 2500 if k == 0 else RING - 36
        c.road([polar(q, a) for q in np.arange(48, end, 8)], ROAD_WIDTH if k == 0 else 9,
               paving, lift=.45)
        for q in np.arange(92, RING - 46, 40):
            with c.spare(k % 2 == 1 and q > 350):
                for side in (-1,1):
                    x, y = polar(q, a + side * (10 if k == 0 else 7) / q)
                    z = c.at(x,y)
                    tone, kind = ((.34,.33,.30), ASHLAR) if k==0 else ((.09,.06,.042), METAL)
                    c.lathe(x,y,[(1.1,z-.4),(.95,z+.4),(.50,z+.8),(.44,z+5.1),(.68,z+5.4),(0,z+5.5)],tone,kind,8)
        # Continuous sagging chain silhouettes without dense thousands of links.
        for q in np.arange(92,RING-86,40):
            with c.spare():
                for side in (-1,1):
                    ends=[polar(p,a+side*(10 if k==0 else 7)/p) for p in (q,q+40)]
                    t=np.linspace(0,1,6)
                    x,y=(ends[0][i]+(ends[1][i]-ends[0][i])*t for i in (0,1))
                    z=c.height(x,y)+5.0-8*t*(1-t)
                    c.tube(np.column_stack([x,y,z]),.13,(.08,.063,.05),METAL,4)
    for r in CIRCLES:
        c.road(arc(r,0,TAU,11),8,paving,lift=.42)


def lakes_and_greenery(c, state):
    # Real terrain clipping and depth in the lake shader; no floating blue discs.
    c.sea(np.arange(-400.,401.,50), np.arange(-350.,351.,50), LAKE_LEVEL,
          (.035,.118,.12) if state==GREEN else (.038,.128,.125), step=6)
    part = np.linspace(0,1,len(INLET))
    z = -15.8 + 13.4 * (1-part)**2
    c.river(np.column_stack([INLET,z]),15, color=(.055,.125,.12))
    # The open, green-lined road to the tower; late path ends at the lake edge.
    end = 47 if state == GREEN else 285
    road = [(0,y) for y in np.arange(-2500,-end+1,8)]
    c.road(road,11 if state==GREEN else 7,(.245,.225,.18) if state==GREEN else (.20,.18,.105),lift=.35)
    # Garden footpaths meander through groves instead of the industrial spokes.
    for side in (-1,1):
        garden=spline([(side*22,-720),(side*145,-550),(side*210,-420),(side*365,-355),
                       (side*480,-160),(side*525,40),(side*470,230),(side*295,390)],10)
        c.road(garden,3.2,(.19,.17,.11),GRASS,lift=.25)
    rng = c.rng
    def clear(x,y):
        r=math.hypot(x,y)
        d=gap(x,y,ISEN)[0]
        return 82<r<RING-65 and c.at(x,y)>LAKE_LEVEL+1.0 and d>34 and (y>0 or abs(x)>13) and gap(x,y,INLET)[0]>17
    # Mature groves before despoilment; younger orchards plus larger sentinels
    # after the Ents. Tree-height and density are illustrative rather than canon.
    for _ in range(5500 if state==GREEN else 4900):
        x,y=rng.uniform(-740,740,2)
        if not clear(x,y) or c.noise(x,y,110)<(.02 if state==GREEN else -.025):
            continue
        size=rng.uniform(4.2,8.9) if state==GREEN else rng.uniform(3.0,6.9)
        c.tree(x,y,size,c.at(x,y)-.3,color=(.065,.125,.027) if state==GREEN else (.075,.145,.032),
               conifer=False,detail=0 if size>5.6 else -1,tall=rng.uniform(.90,1.35))
    # Deliberate orchard pockets, fruit tree canopies on offset rows rather than
    # a single repeated forest scatter. Paths and shoreline remain clear.
    for cx,cy in [(-470,-510),(470,-475),(-440,335),(400,380),(130,530)]:
        for i in range(-4,5):
            for j in range(-3,4):
                x,y=cx+i*17+rng.uniform(-2,2),cy+j*18+rng.uniform(-2,2)
                if clear(x,y):
                    c.tree(x,y,rng.uniform(2.6,4.8),color=(.12,.17,.05),detail=-1)
    # Riverbank/shore shrubs give ground-scale depth.
    for _ in range(400):
        a = rng.uniform(0,TAU)
        d=rng.uniform(220,315) if state==FLOODED else rng.uniform(190,300)
        x,y=polar(d,a)
        if clear(x,y):
            with c.spare():
                c.blob(x,y,c.at(x,y)+.25,rng.uniform(.9,2.1),(.08,.13,.035),LEAVES,.70,.25,3,6)


def aftermath(c):
    # The old circle no longer stands. Low fragments at the former foot are
    # shown as a reconstruction, not a still-functioning ring of stone.
    rng=c.rng
    for _ in range(125):
        a=rng.uniform(0,TAU)
        if away(a,SOUTH)<.095:
            continue
        r=rim_radius(a)+rng.uniform(-22,27)
        x,y=polar(r,a)
        if c.at(x,y)<-3 or rng.random()<.36:
            continue
        size=rng.uniform(.8,3.4)
        c.blob(x,y,c.at(x,y)-.25,size,(.13,.12,.115),ROCK,rng.uniform(.6,1.1),.43,3,6)
    # Two sentinel trees take the place of the old gate. There is no iron gate
    # or remaining functioning wall in this later scene.
    for x in (-18,18):
        c.tree(x,-RING,10.5,c.at(x,-RING)-.3,color=(.068,.145,.032),tall=1.75,detail=2)


# Tilled acres below the southern wall: middle, length, breadth and turn.
FIELDS = ((160, -1010, 170, 90, 0.1), (370, -970, 150, 96, 0.25), (210, -1140, 190, 84, 0.06), (-150, -1010, 130, 90, -0.12), (-160, -1135, 150, 80, -0.05), (440, -1100, 140, 90, 0.3), (640, -920, 150, 90, 0.5), (-370, -1000, 140, 84, -0.3))


def valley(c):
    """Nan Curunir laid waste, and the pillar of the White Hand."""
    rng = c.rng
    tilled = lambda x, y: any(math.hypot(x - u, y - v) < l * 0.55 for u, v, l, *_ in FIELDS)
    for u, v, l, w, turn in FIELDS:
        for k in np.arange(-w / 2 + 5, w / 2 - 3, 6.5):
            # Meagre rows under the plough.
            row = [polar(k, turn + math.pi / 2, *polar(d, turn, u, v)) for d in np.linspace(-l / 2 + 5, l / 2 - 5, 9)]
            c.road(row, 2.2, (0.10, 0.115, 0.045) if rng.random() < 0.6 else (0.095, 0.065, 0.042), GRASS, lift=0.35)
        for k in range(2):
            x, y = polar(l * 0.5 + 9, turn + rng.uniform(-0.3, 0.3) + k * math.pi, u, v)
            if abs(x) > 16:
                c.house(x, y, turn + rng.uniform(-0.3, 0.3), 8, 5, c.at(x, y), 2.3, 2.4, (0.14, 0.12, 0.085), np.asarray(OAK) * 1.2, TIMBER, windows=False, chimney=0)
    for _ in range(2600):
        x, y = rng.uniform(-1100, 1100), rng.uniform(-1900, -820)
        if math.hypot(x, y) < RING + 50 or abs(x) < 16 or gap(x, y, ISEN)[0] < 18 or tilled(x, y) or c.at(x, y) > 80:
            continue
        z = c.at(x, y)
        if c.noise(x, y, 110) > 0.05 and rng.random() < 0.6:
            # Burned and axe-hewn stumps of ancient groves.
            r, h = rng.uniform(0.6, 1.4), rng.uniform(0.6, 1.8)
            burnt = rng.random() < 0.4
            c.lathe(x, y, [(r * 1.5, z - 0.4), (r, z + 0.4), (r * 0.9, z + h), (0, z + h + 0.1)], (0.045, 0.038, 0.034) if burnt else np.asarray(OAK) * 1.5, TIMBER, 7)
        else:
            c.blob(x, y, z, rng.uniform(0.9, 2.6), ((0.10, 0.095, 0.045), (0.085, 0.10, 0.04), (0.13, 0.105, 0.055))[rng.integers(3)], LEAVES, 0.55, 0.4, 3, 6, base=0)
    # The pillar, black, and the long white hand whose finger points north.
    x, y = 19.0, -1420.0
    z = c.at(x, y)
    black, white = (0.035, 0.035, 0.038), (0.50, 0.49, 0.46)
    c.lathe(x, y, [(3.6, z - 1), (3.6, z + 0.8), (2.6, z + 0.8), (2.6, z + 1.6), (1.5, z + 1.9), (1.15, z + 12), (2.3, z + 12.6), (2.3, z + 13.3), (0, z + 13.3)], black, BASALT, 8, flat=True)
    y += 0.8
    h = z + 13.2
    c.tube([(x, y - 1.6, h - 0.6), (x, y - 1.4, h + 1.2), (x, y - 0.5, h + 2.4)], 0.78, white, PLASTER, 10, 0.86)
    c.blob(x, y - 0.3, h + 2.6, 1.0, white, PLASTER, 1.05, 0.02, 6, 11)
    for k in range(4):
        c.tube([(x, y - 0.7, h + 2.7 - 0.2 * k), (x, y + 0.4, h + 3.3 - 0.45 * k), (x, y + 1.5, h + 3.5 - 0.6 * k)], 0.62, white, PLASTER, 9, 0.46)
    fingers = [[(0, 1.2, 3.5), (0, 3.2, 3.75), (0, 5.4, 3.7)]]
    fingers += [[(0, 1.3, 2.9 - 0.62 * k), (0, 2.5 - 0.2 * k, 2.95 - 0.62 * k), (-0.7, 2.5 - 0.2 * k, 2.6 - 0.62 * k), (-0.95, 1.5, 2.5 - 0.62 * k)] for k in range(3)]
    fingers += [[(-0.4, 0.2, 3.7), (-0.6, 1.0, 4.6), (-0.6, 1.9, 5.2)]]
    for n, line in enumerate(fingers):
        line = [(x + u, y + v, h + w) for u, v, w in line]
        c.tube(line, 0.42, white, PLASTER, 8, 0.27)
        if n in (0, 4):
            # A nearer look shows that the nails are red.
            u, v, w = line[-1]
            c.blob(u, v - 0.1, w + 0.12, 0.3, (0.42, 0.03, 0.02), PLASTER, 0.8, 0.02, 4, 8)
    for _ in range(26):
        b, d = rng.uniform(0, TAU), rng.uniform(3.8, 12)
        u, v = polar(d, b, x, y)
        if u > 8:
            c.blob(u, v, c.at(u, v), rng.uniform(0.5, 1.3), (0.10, 0.10, 0.045), LEAVES, 0.6, 0.4, 3, 6, base=0)


def reek(c, x, y, z, wide, tone, dense):
    """Smoke or steam of one vent, bent by the wind from the vale."""
    t = np.linspace(0, 1, 9)
    rng = own_numbers(x, y)
    tilt, drift, high = rng.uniform(20,56), rng.uniform(8,22), rng.uniform(28,62)
    shade = np.asarray(tone)*rng.uniform(.66,1.18)
    c.smoke(np.column_stack([x + tilt*t**1.5, y + drift*t**1.4, z + high*t**0.9]), wide*(.7+3.45*t), shade, dense*rng.uniform(.75,1.0), 3)


def works(c, spokes, circles):
    """Actual cut shafts, vent domes, dark sheds and winding apparatus."""
    rng = c.rng
    placed = [(x,y,size) for x,y,size,_ in WORKS]
    def free(x,y,d):
        return not road_near(x,y,d+8) and all(math.hypot(x-u,y-v)>d+w+9 for u,v,w in placed)
    iron, brick = (.060,.055,.05), (.135,.103,.083)
    for x,y,size,kind in WORKS:
        a=math.atan2(y,x)
        z = c.at(x,y)
        if kind=="open":
            # Estimate the lip from the real surrounding mesh, not the sunk
            # shaft centre. The collar descends into the depression.
            edges = [c.at(*polar(size*1.23,b,x,y)) for b in np.linspace(0,TAU,16,endpoint=False)]
            rim=float(np.median(edges))
            bottom=z+.55
            ash=(.074,.063,.052)
            c.lathe(x,y,[(size*1.27,rim-.4),(size*1.10,rim+.65),
                         (size*.96,rim+.6),(size*.83,rim-1.0)],ash,ROCK,22,flat=True)
            # Sloping cut and several deep, dark ledges; the visual hole has an
            # open bottom well beneath the road. No flat lava discs here.
            c.lathe(x,y,[(size*.83,rim-1.0),(size*.72,rim-4.0),(size*.58,rim-4.4),
                         (size*.48,rim-8.4),(size*.39,bottom+.24)],
                    (.035,.032,.028),BASALT,22,flat=True)
            c.lathe(x,y,[(size*.40,bottom+.24),(0,bottom+.24)],(.024,.021,.019),ROCK,20)
            # Embers far down at the furnace entrance, only small points.
            for k in range(5):
                u,v=polar(rng.uniform(1,size*.22),rng.uniform(0,TAU),x,y)
                c.blob(u,v,bottom+.8,rng.uniform(.5,1.3),(.29,.056,.01),GLOW,.45,.25,3,6)
            # Squat timber trestle and overhead pulley; no geometry cutout
            # disguises the entrance as a flat painted decal.
            b=a+math.pi/2
            for side in (-1,1):
                u,v=polar(size*.86,b,x,y)
                c.box(u,v,b,1.5,1.6,rim-1,rim+10.1,OAK,TIMBER)
                for t in (-1,1):
                    px,py=polar(size*.48,b+math.pi/2*t,u,v)
                    c.tube([(px,py,rim+.15),(u,v,rim+7.7)],.57,OAK,TIMBER,4)
            c.box(x,y,b,size*1.94,1.85,rim+9.1,rim+10.65,OAK,TIMBER)
            c.tube([(x,y,rim+9.2),(x,y,bottom+2.9)],.16,iron,METAL,5)
            c.box(x,y,b,4.8,3.5,bottom+2.0,bottom+3.2,iron,METAL)
            if rng.random()<.72:
                reek(c,x,y,rim+2,size*.38,(.14,.115,.095),.45)
            # Spoil piles and rough rock where the labourers have been digging.
            for k in range(3):
                u,v=polar(size*1.46,a+rng.uniform(-1.1,1.1),x,y)
                c.blob(u,v,c.at(u,v),rng.uniform(3.1,5.5),ash,ROCK,.65,.38,4,8)
        elif kind=="dome":
            c.lathe(x,y,[(size,z-1),(size,z+3.0),(size*1.06,z+3.35)],brick,ASHLAR,16)
            c.dome(x,y,z+3.35,size,(.12,.108,.095),ASHLAR,.58,16,4,False)
            c.lathe(x,y,[(2,z+3+size*.49),(1.6,z+size*.58+6),(2.1,z+size*.58+6.6),(1.2,z+size*.58+6.6)],iron,METAL,10)
            c.lathe(x,y,[(1.22,z+size*.58+6.4),(0,z+size*.58+6.4)],(.25,.043,.012),GLOW,10)
            reek(c,x,y,z+size*.58+7,1.8,(.19,.17,.14),.48)
            b=rng.uniform(0,TAU)
            c.window(*polar(size,b,x,y),z,b,3.1,2.7,color=iron)
            with c.spare():
                for k in range(4):
                    u,v=polar(size*1.03,b+k*TAU/4,x,y)
                    c.box(u,v,b+k*TAU/4,2.6,2.4,z-.65,z+3.2,brick,ASHLAR)
        else:
            b=a+math.pi/2
            c.house(x,y,b,size*1.7,size*1.06,z,5.4,3.6,(.075,.073,.07),brick,ASHLAR,storeys=1,chimney=0)
            for u in (-.5,.49):
                q=polar(u*size,b,*polar(size*.43,a,x,y))
                c.lathe(*q,[(1.4,z),(1.05,z+16),(1.5,z+16.4),(.83,z+16.4)],brick,ASHLAR,8)
                c.lathe(*q,[(.84,z+16.2),(0,z+16.2)],(.44,.08,.012),GLOW,8)
                reek(c,*q,z+17,1.55,(.040,.037,.035),.67)
            # Open service yard and long, stacked logs.
            m=polar(-size*.85,a,x,y)
            for row in range(3):
                for j in range(3-row):
                    u,v=polar((j-(2-row)/2)*1.15,b,*m)
                    zz=c.at(u,v)
                    c.tube([(*polar(-4,a,u,v),zz+.7+row*.86),(*polar(4,a,u,v),zz+.7+row*.86)],.53,OAK,TIMBER,6)
    # Uneven ranks of barracks separated into yards rather than tracing every
    # ring as a perfectly repeated row of houses.
    for r,count in ((710,108),(631,95),(574,80),(474,66),(407,52),(314,45),(252,36),(164,26)):
        for k in range(count):
            a=k*TAU/count+.027+rng.uniform(-.024,.024)
            x,y=polar(r+rng.uniform(-7,7),a)
            if not free(x,y,6.5) or rng.random()<.34 or c.noise(x,y,108)<-.28:
                continue
            z=c.at(x,y)
            with c.spare(r>400 and k%3==2):
                c.house(x,y,a+math.pi/2,rng.uniform(13,22),rng.uniform(6.8,9.8),z,
                        rng.uniform(3.8,5.3),rng.uniform(2.5,3.7),(.075,.068,.06),
                        brick if rng.random()<.53 else np.asarray(OAK)*1.25,ASHLAR,
                        storeys=1,arched=False,chimney=0.72,sides=(0,2))
    # Coal, stone, cart-ruts and occasional work carts at road-side clearings.
    for _ in range(190):
        r,a=rng.uniform(96,733),rng.uniform(0,TAU)
        x,y=polar(r,a)
        if not free(x,y,4.2):
            continue
        with c.spare():
            z=c.at(x,y)
            c.blob(x,y,z-.24,rng.uniform(2.1,4.0),(.048,.043,.034),ROCK,.58,.30,3,7)
            for j in range(3):
                u,v=polar(rng.uniform(2,5),rng.uniform(0,TAU),x,y)
                c.blob(u,v,c.at(u,v)-.1,rng.uniform(.5,1.4),(.07,.061,.051),ROCK,.76,.32,3,6)


def wall(c, state):
    """Quarried cliff ring and a genuine single tunnel with swung iron doors."""
    stone=(.118,.115,.111)
    ring_a=np.arange(SOUTH+.075,SOUTH+TAU-.075,.012)
    ring=np.asarray([polar(rim_radius(a),a) for a in ring_a])
    z=c.height(ring[:,0],ring[:,1])
    # Low stone cap and parapet emphasize the antiquity of the cut rock itself;
    # no speculative ranks of cylindrical medieval towers.
    k=np.exp(-.5*(np.arange(-3,4)/1.6)**2)
    level=np.convolve(np.pad(z,3,mode="edge"),k/k.sum(),"valid")+.4
    c.wall(ring,level-1.9,level+.7,2.8,stone,BASALT,batter=.04,merlons=0,course=False)
    floor=1.0
    # Build an 80 m continuous arch tunnel. Its section is aligned with the
    # notch in terrain, and remains clear from south portal to north portal.
    c.arch(0,-RING,SOUTH,14.4,13.8,72,38,15.2,floor-1.9,
           (.092,.091,.089),BASALT,door=None,sides=16)
    # A jagged stone canopy slopes down to the actual portals. The surrounding
    # terrain and arch cover the same passage; unlike a gatehouse this is black
    # rock, blended into the cliff at each shoulder.
    xs=np.linspace(-31.,31.,19)
    ys=np.linspace(-36.1,36.1,18)
    xx,dy=np.meshgrid(xs,ys)
    yy=dy-RING
    live=c.height(xx,yy)
    arch_top=floor+13.4
    surge=arch_top + (31.5 + 4*c.noise(xx,yy,17))*smooth(36.,6.,np.abs(dy))
    roof=np.maximum(live,np.where(np.abs(xx)<20.5,surge,live))
    roof=roof+1.4*c.noise(xx,yy,12)*smooth(34.,6.,np.abs(dy))*smooth(31.,20.,np.abs(xx))
    canopy=np.stack([xx,yy,roof],2)
    tone=np.broadcast_to(np.array((.105,.102,.10)),(*xx.shape,3)).copy()
    tone*= (1+.25*c.noise(xx,yy,19))[...,None]
    c.surface(canopy,tone,ROCK,uv=canopy[...,:2])
    # The canopy ends are joined to the arch's roof line so rock hangs over a
    # clear opening rather than floating above it.
    for row in (0,-1):
        edge=canopy[row]
        sill=np.column_stack([edge[:,:2],np.minimum(edge[:,2],arch_top)])
        c.surface(np.stack([sill,edge] if row==0 else [edge,sill]),(.09,.088,.086),ROCK,flat=True)
    for face,y in ((SOUTH,-RING-36.3),(SOUTH+math.pi,-RING+36.3)):
        rim=6.9
        # Door leaves sit parallel to the tunnel walls (opened), not a fake
        # flat window. Dark panels, iron posts, straps and hinges.
        for side in (-1,1):
            x=side*(rim-.28)
            c.box(x,y+(-1 if face==SOUTH else 1)*3.1,math.pi/2,6.1,.52,floor,floor+8.4,(.075,.074,.073),METAL)
            c.box(x+.18*side,y,math.pi/2,.85,.80,floor-.1,floor+9.4,(.07,.069,.066),METAL)
            for up in (1.3,4.4,7.4):
                c.box(x-.27*side,y+(-1 if face==SOUTH else 1)*3.1,math.pi/2,6.3,.17,floor+up,floor+up+.25,(.031,.031,.031),METAL)
        # A dressed basalt archivolt projects from the living-rock portal.
        for t0,t1 in zip(np.linspace(0,math.pi,17)[:-1],np.linspace(0,math.pi,17)[1:]):
            def point(r,t):return (r*math.cos(t),y,floor+4.7+r*math.sin(t))
            q=[point(7.1,t0),point(8.2,t0),point(8.2,t1),point(7.1,t1)]
            c.quads(q if face==SOUTH else q[::-1],(.15,.142,.133),BASALT)
    if state==INDUSTRIAL:
        burrows(c)


def burrows(c):
    """Chambers and passages with windows are hewn in the inner side of the Ring, so that it is honeycombed."""
    rng = c.rng
    dark = (0.012, 0.011, 0.011)
    for low, count in ((7, 118), (19, 94), (30, 62)):
        for k in range(count):
            a = SOUTH + 0.09 + (TAU - 0.18) * (k + rng.uniform(0.2, 0.8)) / count
            edge = rim_radius(a)
            reach = np.arange(edge - 44, edge + 10, 1.0)
            ground = c.height(reach * math.cos(a), reach * math.sin(a))
            floor = c.at(*polar(edge - 52, a))
            above = np.nonzero(ground > floor + low)[0]
            if not len(above) or rng.random() < 0.15:
                continue
            x, y = polar(reach[above[0]] - 1.4, a)
            z, lit = floor + low - 2, rng.random() < 0.3
            tall = 5.5 if low < 10 else 3.4
            with c.spare(k % 2 == 1):
                c.box(*polar(2.2, a, x, y), a, 5.4, 6.4, z - 2.5, z + tall + 1.6, (0.20, 0.19, 0.175), ASHLAR)
                c.window(x, y, z, a + math.pi, 3.4 if low < 10 else 2.2, tall, color=(0.75, 0.30, 0.06) if lit else dark, frame=0.3, out=0.6, glow=lit)


def orthanc(c):
    black = (0.033, 0.034, 0.038)
    z = TOWER_FLOOR - 0.4
    # A broad base of steps, then four piers that lean together and part again as horns.
    c.lathe(0, 0, [(39, z), (39, z + 0.65), (35, z + 0.65), (35, z + 1.7), (0, z + 1.7)], (0.045, 0.045, 0.048), BASALT, 10, flat=True, turn=math.pi / 10)
    z += 1.7
    # Polished narrow floor between horns lies about 500 ft above the plain.
    tall = 150.8
    # The four pillars form one mass; a faceted central stone core seals the
    # seams without looking like four independent needles standing together.
    c.lathe(0,0,[(21,z-1),(19,z+22),(15.8,z+75),(13.1,z+126),(12.4,z+149)],
            (0.027,0.028,0.031),BASALT,8,flat=True,turn=math.pi/8)
    centre = [(0, 15.5, 14.5), (0.06, 14.2, 13.4), (0.3, 12.2, 11.2), (0.55, 10.8, 9.6), (0.72, 10.2, 9.0), (0.86, 10.6, 8.8), (0.94, 11.8, 8.4), (1.0, 14.0, 7.2)]
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        ts = np.linspace(0, 1, 26)
        off, wide = (np.interp(ts, [q[0] for q in centre], [q[i] for q in centre]) for i in (1, 2))
        rows = []
        sides = 9
        for t, o, w in zip(ts, off, wide):
            x, y = polar(o, a)
            p = [polar(w * (1 + 0.09 * (n % 2)), a + n * TAU / sides, x, y) for n in range(sides + 1)]
            rows.append(np.column_stack([p, np.full(sides + 1, z + tall * t)]))
        c.surface(np.stack(rows), black, BASALT, True, flat=True)
        # Each pier splits into a tall horn and two lesser ones.
        x, y = polar(off[-1], a)
        c.face([(*polar(7.2 * (1 + 0.09 * (n % 2)), a + n * TAU / sides, x, y), z + tall) for n in range(sides)], black, BASALT)
        for turn, reach, high, r in ((0, 3.2, 24, 4.6), (0.78, 4.8, 9.5, 1.85), (-0.78, 4.8, 9.5, 1.85)):
            base = np.array([*polar(reach, a + turn, x, y), z + tall - 1])
            rows = []
            for t in np.linspace(0, 1, 7):
                bend = np.array([*polar(high * 0.20 * t * t, a + turn * 0.6), high * t])
                q = base + bend
                w = r * (1 - t) ** 0.8 + 0.02
                rows.append(np.column_stack([[polar(w, a + n * TAU / 5, q[0], q[1]) for n in range(6)], np.full(6, q[2])]))
            c.surface(np.stack(rows), black, BASALT, True, flat=True)
        # Keen edges run up the outer faces like blades.
        for turn in (-0.9, 0.9):
            line = []
            for t, o, w in zip(ts[1:-1:2], off[1:-1:2], wide[1:-1:2]):
                q = polar(o, a)
                line.append([(*polar(w * r_, a + turn + d, *q), z + tall * t) for r_, d in ((1.0, -0.16), (1.2, 0), (1.0, 0.16))])
            c.surface(np.array(line), black, BASALT, flat=True)
        for level in np.linspace(0.12, 0.9, 11):
            o, w = np.interp(level, ts, off), np.interp(level, ts, wide)
            for turn in (-0.35, 0.35):
                if (k + round(level * 80) + int(turn > 0)) % 5 != 0:
                    c.window(*polar(w * 1.03, a + turn, *polar(o, a)), z + tall * level, a + turn, 1.0, 3.4, out=0.4, color=(0.012, 0.012, 0.014), frame=0.0)
    # The narrow floor between the horns, of polished stone cut with signs.
    c.lathe(0, 0, [(13, z + tall - 2.5), (13, z + tall), (0, z + tall)], (0.05, 0.05, 0.055), BASALT, 8, flat=True)
    # The door stands high above the plain at the head of a stair, under a balcony.
    front = SOUTH
    c.stairs(*polar(45, front), front + math.pi, 8.0, TOWER_FLOOR+.15, z+7.0, 22.4, (0.054,0.055,0.06), steps=27)
    c.arch(*polar(21, front), front, 5.2, 8.2, 7, 13, 14, z+7.0, black, BASALT, door=None)
    c.box(0,-24.3,0,4.9,.27,z+7.1,z+13.2,(.048,.047,.048),METAL)
    for i in (-1,1):
        c.box(i*2.22,-24.55,0,.25,.23,z+7.15,z+13.2,(.079,.075,.07),METAL)
        for h in (8.7,10.7,12.7):
            c.box(i*1.20,-24.55,0,2.05,.25,z+h,z+h+.22,(.078,.074,.07),METAL)
    c.box(*polar(21, front), front, 9, 14, z - 2, z + 7, black, BASALT)
    c.box(*polar(23, front), front, 12, 16, z + 23, z + 24, black, BASALT)
    p = [polar(d, front + math.pi / 2, *polar(28.6, front)) for d in (-7.6, 7.6)]
    c.wall(p[::-1], z + 23.6, z + 24, 0.8, black, BASALT, merlons=1.6, tall=0.9, batter=0, course=False)
    c.window(*polar(20.5, front), z + 24, front, 3, 6, out=0.5, color=(0.02, 0.02, 0.022), frame=0.3)
