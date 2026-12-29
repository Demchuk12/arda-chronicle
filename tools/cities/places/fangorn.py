"""Fangorn and a reconstruction of Treebeard's Wellinghall beneath Methedras.

The Two Towers III.4 describes the ancient forest, Entwash and the Ent-house:
two living gateposts, aisles of trees along rising side walls, a rock alcove
behind a falling spring, a basin draining back to Entwash, a stone table without
chairs. This is our own interpretive landscape, not a surveyed map; dimensions,
terrain profiles, tree species, the small tributary's exact route and figures
are artistic reconstructions.
"""
import math
import numpy as np

from kit import *
from folk import hobbit

BARK = (0.19, 0.135, 0.078)
MOSS = (0.095, 0.15, 0.035)
STONE_ = (0.205, 0.21, 0.17)
FLOOR = (0.095, 0.125, 0.055)
CROWNS = ((0.095, 0.145, 0.043), (0.105, 0.165, 0.055),
          (0.055, 0.11, 0.033), (0.16, 0.17, 0.055), (0.18, 0.145, 0.057))
ENTWASH = spline([(-220,310),(-164,220),(-118,120),(-103,48),(-93,-34),
                  (-72,-95),(-96,-180),(-32,-310),(90,-465),(160,-620)], 3.4)
TRIBUTARY = spline([(0,56),(4.8,50),(7.8,41),(5.4,27),(8.7,13),(6.0,1),(8,-18),(0,-36),
                    (-18,-49),(-36,-58),(-57,-74),(-72,-95)], 1.6)
ENT_DISTANCE = nearest([ENTWASH])
TRIBUTARY_DISTANCE = nearest([TRIBUTARY])
BASIN = (0., 56.)
SPRING_FALL = 66.
HALL_TOP = 4.2
EYE = (0., 10.)


def water_levels(y):
    return np.clip(1.65 + np.asarray(y) * .017, -7., 8.)


def tributary_levels(y):
    return np.interp(y, [-95,-50,-22,6,50,60], [water_levels(-95),1.0,2.4,2.9,3.1,3.1])


def terrain(noise):
    def height(x,y):
        x,y = np.broadcast_arrays(np.asarray(x,float), np.asarray(y,float))
        # Broad irregular foothills merge naturally into the forest floor.
        z = 4.5 + .025*y + 6*noise.soft(x,y,155) + 4*noise.broken(x,y,55,3)
        for cx,cy,rx,ry,h in [(-275, 280,210,390,57),(230,250,205,260,55),
                (-385,-150,230,400,38),(280,-185,250,300,28),(35,515,400,360,102)]:
            r = np.hypot((x-cx)/rx,(y-cy)/ry)+.11*noise(x,y,65)
            z += h*smooth(1.4,.10,r)
        # Wellinghall's grassy floor, flanking rock walls which rise inwards,
        # and a steep headwall with a narrow recess; not a free-standing building.
        hall = smooth(56,27,np.abs(x)) * smooth(-80,-32,y) * smooth(115,90,y)
        side = smooth(13,24,np.abs(x)) * (12 + 9*smooth(-26,70,y))
        head = 20*smooth(59,67,y)+15*smooth(67,105,y)
        local = HALL_TOP + side + head + 2.4*noise.broken(x,y,18,3)*smooth(11,18,np.abs(x))
        z = z*(1-hall)+local*hall
        # The level floor maintains the broad open central walk.
        clear = smooth(13,8,np.abs(x))*smooth(-35,-20,y)*smooth(60,55,y)
        z = z*(1-clear)+HALL_TOP*clear
        d,_ = gap(x,y,ENTWASH)
        z = np.minimum(z, carve(z,d,water_levels(y)-1.65,7.3,4.7))
        d,_ = gap(x,y,TRIBUTARY)
        z = np.minimum(z, carve(z,d,tributary_levels(y)-.85,1.25,2.4))
        d = np.hypot(x, (y-BASIN[1])*1.15)
        z = np.minimum(z, carve(z,d,2.40,3.7,1.1))
        return z
    return height


def ground_height(c,x,y):
    xs,ys,z=c.bed
    x,y=np.broadcast_arrays(np.clip(x,xs[0],xs[-1]),np.clip(y,ys[0],ys[-1]))
    i=np.clip(np.searchsorted(xs,x)-1,0,len(xs)-2)
    j=np.clip(np.searchsorted(ys,y)-1,0,len(ys)-2)
    u=(x-xs[i])/(xs[i+1]-xs[i]); v=(y-ys[j])/(ys[j+1]-ys[j])
    a,b,d,e=z[j,i],z[j,i+1],z[j+1,i],z[j+1,i+1]
    return np.where(v<=u,a+(b-a)*u+(e-b)*v,a+(e-d)*u+(d-a)*v)


def veteran(c,x,y,r,z,tone,detail=True,lean=None):
    """Lobed, crooked old trees: gnarled bark columns, exposed buttresses,
    asymmetric limbs and layered clouds of leaves; no transplanted mallorns."""
    rng=own_numbers(x,y)
    h=r*rng.uniform(2.5,3.25)
    drift=np.asarray(lean if lean is not None else rng.uniform(-.20,.20,2))*r
    phase=rng.uniform(0,TAU)
    a=np.linspace(0,TAU,13 if detail else 8)
    rows=[]; tints=[]
    for t,ratio in ((0,.30),(.065,.21),(.18,.145),(.34,.125),(.53,.09),(.77,.064),(1,.035)):
        reach=r*ratio*(1+.18*np.cos(5*a+phase+t)+.075*np.cos(3*a-3*t))
        center=np.array([x,y])+drift*t+np.array([math.sin(t*7+phase)-math.sin(phase),math.sin(t*5-phase)-math.sin(-phase)])*r*.05
        rows.append(np.stack([center[0]+reach*np.cos(a),center[1]+reach*np.sin(a),np.full(len(a),z-.55+h*t)],1))
        tints.append(np.broadcast_to(BARK,(len(a),3))*(1+.12*np.cos(5*a+phase+t)[:,None]))
    c.surface(np.stack(rows),np.stack(tints),TIMBER,True)
    for k in range(6 if detail else 3):
        az=phase+(k+rng.uniform(-.13,.13))*TAU/(6 if detail else 3)
        q=polar(r*rng.uniform(.36,.68),az,x,y)
        s=polar(r*.26,az,x,y)
        c.tube([(x,y,z+r*.12),(*s,ground_height(c,*s)+r*.06),(*q,ground_height(c,*q)-.30)],
               r*.10,BARK,TIMBER,7 if detail else 5,r*.020)
    # Chambered branches change direction instead of straight radial spokes.
    for k in range(5 if detail else 4):
        az=phase+(k+rng.uniform(-.2,.2))*TAU/(5 if detail else 4)
        t=rng.uniform(.45,.76)
        stem=(x+drift[0]*t,y+drift[1]*t,z+h*t)
        elbow=polar(r*rng.uniform(.27,.39),az+.23,x,y)
        tip=polar(r*rng.uniform(.63,.92),az,x+drift[0],y+drift[1])
        top=z+h*rng.uniform(.84,1.10)
        c.tube([stem,(*elbow,top-r*.26),(*tip,top)],r*.075,BARK,TIMBER,7 if detail else 5,r*.013)
        crown_r=r*rng.uniform(.39,.62)
        c.crown(*tip,top,crown_r,tone,rng,tall=rng.uniform(.66,.89),count=24 if detail else 13)
        if detail:
            end=polar(r*.36,az+rng.choice([-1,1])*.8,*elbow)
            c.tube([(*elbow,top-r*.26),(*end,top+r*.10)],r*.036,BARK,TIMBER,5,r*.006)
    c.crown(x+drift[0],y+drift[1],z+h+r*.17,r*.67,tone,rng,tall=.84,count=32 if detail else 19)


def alcove(c):
    """The spring curtain and a physically hollow rock bay in the headwall."""
    # Open, inward-facing vault. The back ring and floor connect to natural rock;
    # irregular outer slopes meet the removed patch of terrain.
    angles=np.linspace(0,math.pi,25)
    rows=[]
    for y,rx,rz in [(66,10.8,9.1),(72,10.0,8.6),(80,9.0,7.4),(86,7.7,6.3)]:
        perturb=1+.05*np.sin(angles*7+.19*y)+.04*np.sin(angles*13)
        rows.append(np.stack([rx*np.cos(angles)*perturb,np.full(len(angles),y),
                              HALL_TOP+rz*np.sin(angles)*perturb],1))
    c.surface(np.stack(rows),STONE_,ROCK,flat=True)
    # Solid headwall is continuous with the high terrain behind the cave. Only
    # the short entrance ramp was removed; rock exists over the whole bay.
    # A front face connects the irregular opening to the actual cliff lip.
    front=rows[0][::-1]
    fy=68.0
    for k in range(len(front)-1):
        a,b=front[k],front[k+1]
        # Anchored spandrel extends to meshed ground at the cliff edge.
        ta=(a[0],fy,float(ground_height(c,a[0],fy))+.18)
        tb=(b[0],fy,float(ground_height(c,b[0],fy))+.18)
        def ledge(q,t,f):
            mid=(np.array(q)*(1-t)+np.asarray(f)*t)
            mid[1] += 1.3*math.sin(mid[0]*.63+t*3)+.7*math.cos(mid[0]*1.1-t*4)
            return mid
        a1,b1=ledge(a,.38,ta),ledge(b,.38,tb)
        a2,b2=ledge(a,.69,ta),ledge(b,.69,tb)
        for aa,bb,dd,ee in ((a,b,b1,a1),(a1,b1,b2,a2),(a2,b2,tb,ta)):
            c.quads([aa,bb,dd,ee],c.tint(STONE_,.13),ROCK)
    # Terrain skirts close the two sides of the narrow entrance cut.
    for sign in (-1,1):
        xx=sign*10.8; outer=sign*12
        yvals=np.linspace(59.5,67.1,10)
        strip=np.stack([np.column_stack([np.full(len(yvals),xx),yvals,np.linspace(4.2,4.2,len(yvals))]),
                        np.column_stack([np.full(len(yvals),outer),yvals,ground_height(c,outer,yvals)+.08])])
        c.surface(strip if sign<0 else strip[::-1],STONE_,ROCK,flat=True)
    # Each strip of the back face is oriented toward the south (the interior).
    back=rows[-1][::-1]
    for a,b in zip(back,back[1:]):
        c.quads([(a[0],a[1],HALL_TOP),(b[0],b[1],HALL_TOP),b,a],(.125,.13,.10),ROCK)
    c.face([(-10.85,59.7,HALL_TOP),(10.85,59.7,HALL_TOP),(8.4,86,HALL_TOP),(-8.4,86,HALL_TOP)],
           (.13,.14,.095),ROCK)
    # Hidden solid rock around the recess closes grazing sightlines through
    # the transition triangles at its irregular mouth. No camera can see sky
    # between the floor, the inward vault and the surrounding cliff.
    c.face([(-12.1,61,2.9),(-12.1,90,2.9),(-12.1,90,17),(-12.1,61,17)],
           (.12,.135,.10),ROCK)
    c.face([(12.1,90,2.9),(12.1,61,2.9),(12.1,61,17),(12.1,90,17)],
           (.12,.135,.10),ROCK)
    c.face([(-14,90,2.9),(14,90,2.9),(14,90,37),(-14,90,37)],
           (.11,.125,.09),ROCK)
    c.face([(-12.4,62,4.02),(12.4,62,4.02),(12.4,90,4.02),(-12.4,90,4.02)],
           (.13,.14,.10),ROCK)

    for x,y,r in [(-12,65,2.2),(12,67,2.6),(-13,63,1.8),(13,64,1.6)]:
        c.boulder(x,y,r,ground_height(c,x,y)-r*.55,c.tint(STONE_,.18))

    # Basin pools below the fall and spills down the small stream that joins
    # Entwash. Segmented curtain ribbons have a real flow direction and depth.
    t=np.linspace(TAU,0,49)
    disk=np.stack([np.column_stack([r*np.cos(t),56+r*.87*np.sin(t),np.full(len(t),3.1)]) for r in (.01,1.8,3.9)])
    c.surface(disk,(0.033,.074,.060),WATER,True,mark=depth_mark(np.full(disk.shape[:2],.72)))
    # Stone rim, intentionally open on eastern side where water overflows.
    for a in np.linspace(.48,TAU-.35,15):
        x,y=polar(4.25,a,0,56)
        if x>2.8 and y<55.8: continue
        c.boulder(x,y,.60,3.06,c.tint(STONE_,.20))
    # Upper spring runs over a shallow ledge and falls forward as a veil.
    # Source positions interpreted; water falls in front of the open bay.
    line=np.array([(0,88,32),(0.4,80,29),(0.15,73,26),(0,67,24.2),(0,65,19),(0,63,12.5),(0,60,6),(0,58.2,3.22)])
    c.river(spline(line,.8),np.linspace(2.5,2.5,len(spline(line,.8))),color=(.09,.16,.15),kind=FALLS)
    for i,x in enumerate(np.linspace(-1.3,1.3,9)):
        # Individual strands with white foam glints near the foot.
        p=spline([(x*.6,67,24.2),(x*.74,64,15.9),(x*.96,61.2,7.3),(x,58.0,3.22)],.4)
        c.river(p,.10+(i%3)*.07,color=(.34,.43,.41),kind=FALLS)
    for x in np.linspace(-1.9,1.9,9):
        y=57.7+math.sin(x*2)*.45
        c.blob(x,y,3.14,.26,(.38,.45,.40),FALLS,.18,.2,2,5,base=-.1)
    # Ent-sized stone work surface, not furniture copied from a film.
    c.box(-4.5,75,.10,3.65,2.9,HALL_TOP,HALL_TOP+.9,STONE_,ROCK)
    c.box(-4.5,75,.10,4.75,3.5,HALL_TOP+.89,HALL_TOP+1.83,(.27,.28,.23),ROCK)
    for x,color in [(-5.4,(.46,.32,.07)),(-3.8,(.11,.37,.075))]:
        y=75
        c.lathe(x,y,[(.37,6.02),(.55,6.10),(.63,6.62),(.47,6.77),(.37,6.78),(.42,6.70)],
                (0.25,.24,.15),ROCK,12)
        c.lathe(x,y,[(.46,6.67),(.46,6.68),(0,6.68)],color,GLOW,12)
    c.box(6.5,79,.06,4.1,2.0,HALL_TOP,HALL_TOP+.37,(.18,.18,.14),ROCK)
    for i in range(7):
        c.blob(6.2+(i%3)*.55,78+(i//3)*.65,4.62,.55, (.085,.13,.035),GRASS,.29,.18,3,6)


def treebeard(c,x,y,z):
    """A deliberately original 4.25 m bark-and-branch Ent silhouette."""
    tone=(.20,.15,.085)
    for s in (-1,1):
        c.tube([(x+s*.29,y,z+1.76),(x+s*.46,y+.16,z+.82),(x+s*.46,y-.12,z+.13)],
               .19,tone,TIMBER,9,.125)
        for j in (-1,1):
            c.tube([(x+s*.46,y-.1,z+.18),(x+s*.46+j*.12,y-.45,z+.07)],
                   .10,tone,TIMBER,6,.045)
    c.lathe(x,y,[(.34,z+1.64),(.44,z+1.89),(.48,z+2.44),(.36,z+3.1),(.28,z+3.28)],tone,TIMBER,13)
    for s in (-1,1):
        c.tube([(x+s*.30,y,z+2.93),(x+s*.74,y-.10,z+2.63),
                (x+s*.82,y-.25,z+2.04),(x+s*.66,y-.4,z+1.9)],
               .17,tone,TIMBER,8,.075)
        for j in (-1,0,1):
            c.tube([(x+s*.66,y-.4,z+1.9),(x+s*.66+j*.055,y-.56,z+1.78)],
                   .037,tone,TIMBER,5,.014)
    c.blob(x,y,z+3.58,.42,tone,TIMBER,1.27,.12,5,12,base=-.85)
    for s in (-1,1):
        c.blob(x+s*.145,y-.34,z+3.66,.068,(.04,.035,.025),ROCK,.66,.04,3,7)
        c.blob(x+s*.145,y-.39,z+3.66,.029,(.26,.17,.055),GLOW,.64,.04,3,7)
        c.tube([(x+s*.30,y+.08,z+3.87),(x+s*.40,y+.17,z+4.10),(x+s*.58,y+.10,z+4.25)],
               .087,tone,TIMBER,7,.015)
    for i in range(7):
        a=-.31+i*.10
        c.tube([(x+a,y-.29,z+3.48),(x+a*.8,y-.39,z+3.13),(x+a*.78,y-.29,z+2.91)],
               .047,(.18,.19,.10),TIMBER,5,.009)
    c.crown(x,y+.03,z+3.96,.44,MOSS,own_numbers(x,y),tall=.53,count=15)


def build():
    c=City(3019)
    rng=c.rng
    height=terrain(c.noise)

    def extra(x,y,z,slope):
        yield smooth(-.23,.35,c.noise(x,y,24))*smooth(.95,.33,slope)*.65, (.125,.10,.042), SOIL
        yield smooth(.02,.55,c.noise(x,y,8))*smooth(1.1,.45,slope)*.56, (.13,.19,.047), GRASS
        yield smooth(.9,1.35,slope)*smooth(-.3,.55,c.noise(x,y,12))*.7, (.145,.19,.10), ROCK

    xs=np.unique(np.r_[np.arange(-560,-180,6.5),np.arange(-180,181,2.0),np.arange(186,561,6.5)])
    ys=np.unique(np.r_[np.arange(-640,-170,6.5),np.arange(-170,131,1.7),np.arange(136,641,6.5)])
    # Leave the arch volume open; the hidden upper/side rock is built by alcove.
    def skip(x,y):
        return (np.abs(x)<10.9)&(y>=59.5)&(y<67.0)
    c.ground(xs,ys,height,c.land(FLOOR,STONE_,extra=extra,steep=(.65,1.22)),skip=skip)
    c.river(np.column_stack([ENTWASH,water_levels(ENTWASH[:,1])]),15.7,
            color=(.030,.064,.057))
    c.river(np.column_stack([TRIBUTARY,tributary_levels(TRIBUTARY[:,1])]),3.0+.50*np.sin(TRIBUTARY[:,1]*.085),
            color=(.014,.038,.029))
    for line,level,spread in [(ENTWASH,water_levels,5.5),(TRIBUTARY,tributary_levels,1.1)]:
        for k in range(1,len(line)-4,4):
            if rng.random()>.72: continue
            p=line[k:k+4]+rng.normal(0,spread,(1,2))
            c.river(np.column_stack([p,level(p[:,1])+.06]),rng.uniform(.11,.45),
                    color=(.26,.34,.30),kind=FALLS)
    alcove(c)
    # Irregular wet stones and moss at the water's edge break the long narrow
    # reflective surface without blocking the actual continuous tributary.
    bank_rng=np.random.default_rng(515)
    for k in range(3,len(TRIBUTARY)-2,2):
        if bank_rng.random()<.27: continue
        p=TRIBUTARY[k]
        d=TRIBUTARY[k+1]-TRIBUTARY[k-1]; d=d/np.linalg.norm(d)
        side=np.array([-d[1],d[0]])*bank_rng.choice([-1,1])
        q=p+side*bank_rng.uniform(1.45,2.5)
        r=bank_rng.uniform(.22,.62)
        c.boulder(*q,r,ground_height(c,*q)-r*.30,c.tint(STONE_,.22))
    # Entrances and ascending side aisles of Wellinghall, clear grassy floor.
    stand=[]
    for s in (-1,1):
        x=s*12.3; y=-24
        r=7.5
        veteran(c,x,y,r,ground_height(c,x,y), CROWNS[2],lean=(-s*.26,.11))
        stand.append((x,y,r))
        for i in range(5):
            y=-7+i*13.0
            x=s*(15.5+.7*math.sin(i*1.8))
            r=4.2+i*.60
            veteran(c,x,y,r,ground_height(c,x,y),CROWNS[(i+1)%len(CROWNS)],
                    lean=(-s*.13,.10))
            stand.append((x,y,r))

    def clear(x,y,r):
        if -45<y<115 and abs(x)<(31+r*.25): return False
        if math.hypot(x-EYE[0],y-EYE[1]) < r+4: return False
        if ENT_DISTANCE(x,y) < 9.0+r*.16 or TRIBUTARY_DISTANCE(x,y) < 3+r*.25:return False
        if abs(ground_height(c,x+2,y)-ground_height(c,x,y))+abs(ground_height(c,x,y+2)-ground_height(c,x,y))>5.4:return False
        if any(math.hypot(x-a,y-b)<.69*(r+rr) for a,b,rr in stand if abs(x-a)<26 and abs(y-b)<26):return False
        return True

    # Mixed-age irregular stands, dense outer canopies, old-growth trunks near
    # viewpoints. Detail drops with distance; all foliage draws in one mesh.
    for count,box,rs,detail in [(1550,(-225,225,-245,225),(4.1,9.6),0),
                                     (4300,(-545,545,-625,625),(6.0,12.0),-1)]:
        for _ in range(count):
            x,y=rng.uniform(*box[:2]),rng.uniform(*box[2:])
            if detail<0 and abs(x)<210 and -225<y<205:continue
            r=rng.uniform(*rs)
            if not clear(x,y,r):continue
            stand.append((x,y,r))
            z=ground_height(c,x,y);tone=CROWNS[int(rng.integers(len(CROWNS)))]
            if detail==0 and (r>6.7 or (abs(x)<80 and -130<y<68)):
                veteran(c,x,y,r,z,tone,detail=abs(x)<140 and -160<y<118)
            else:
                c.tree(x,y,r,z-.45,color=tone,tall=rng.uniform(1.35,2.0),
                       trunk=BARK,detail=detail)
    # Moss-draped rocks, long exposed roots, snags and fallen trees. No lawns.
    for _ in range(95):
        x,y=rng.uniform(-180,180),rng.uniform(-205,160)
        if -39<y<94 and abs(x)<12 or ENT_DISTANCE(x,y)<5 or TRIBUTARY_DISTANCE(x,y)<1.7:continue
        r=rng.uniform(.5,2.4)
        c.boulder(x,y,r,ground_height(c,x,y)-r*.42,c.tint(STONE_,.34))
    for _ in range(36):
        x,y=rng.uniform(-174,174),rng.uniform(-190,145)
        if -46<y<99 and abs(x)<28 or ENT_DISTANCE(x,y)<20 or TRIBUTARY_DISTANCE(x,y)<10:continue
        a=rng.uniform(0,TAU);length=rng.uniform(4.8,12)
        p=np.array([polar(length*t,a,x,y) for t in np.linspace(0,1,5)])
        if any(ENT_DISTANCE(*q)<9 or TRIBUTARY_DISTANCE(*q)<3 for q in p):continue
        z=ground_height(c,*p.T)+np.linspace(.55,.22,5)
        c.tube(np.column_stack([p,z]),rng.uniform(.26,.65),BARK,TIMBER,8,.10,flat=False)
        for k in (1,3):
            q=p[k]+np.array(polar(1.5,a+1.0));c.tube([(*p[k],z[k]),(*q,ground_height(c,*q)+.3)],.10,BARK,TIMBER,5,.03)
    # Fern fronds with layered leaf blades rather than spherical shrubs.
    for _ in range(460):
        x,y=rng.uniform(-174,174),rng.uniform(-186,112)
        if -42<y<92 and abs(x)<10 or ENT_DISTANCE(x,y)<9 or TRIBUTARY_DISTANCE(x,y)<2.7:continue
        z=ground_height(c,x,y)
        r=rng.uniform(.36,1.0)
        az0=rng.uniform(0,TAU)
        for k in range(6):
            az=az0+k*TAU/6
            mid=polar(r*.54,az,x,y);tip=polar(r,az,x,y)
            # Triangle fronds widen and taper; a curved central leaflet crest.
            wing=polar(r*.17,az+math.pi/2,*mid)
            opposite=polar(-r*.17,az+math.pi/2,*mid)
            c.face([(x,y,z+.02),(*wing,z+r*.45),(*tip,z+r*.17),(*opposite,z+r*.45)],
                   c.tint(MOSS,.32),GRASS)
    # Book III chapter 4: Treebeard and Merry/Pippin during the visit.
    treebeard(c,-4.5,43,ground_height(c,-4.5,43))
    hobbit(c,-2.0,40,ground_height(c,-2,40),1.1,rng,coat=(.35,.27,.11))
    hobbit(c,-3.1,39.8,ground_height(c,-3.1,39.8),1.0,rng,coat=(.17,.24,.10))
    c.reach=18
    return c
