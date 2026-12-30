"""Industrial order tracking. Sawtooth roof, coil store and a test bay."""
from geometry import *


def fan(x,y,z,r):
    cyl((x,y,z),r+.05,.07,'enamel',n=48,bevel=.009)
    cyl((x,y,z+.037),r,.012,'tar',n=48)
    for i in range(9):
        a=2*pi*i/9
        box((x+r*.51*cos(a),y+r*.51*sin(a),z+.068),
            (r*.74,r*.25,.025),'steel',.008,(.15,0,a+.34))
    cyl((x,y,z+.086),r*.19,.06,'zinc',n=24,bevel=.01)
    for i in range(1,9):
        ring((x,y,z+.13),r*i/8,.009,'steel',n=40)
    for i in range(4):
        a=pi*i/4
        rod((x+r*cos(a),y+r*sin(a),z+.146),(x-r*cos(a),y-r*sin(a),z+.146),.011,'zinc',7)


def spool(x,y,z,r=.51,width=.61,wire='steel'):
    for s in (-1,1):
        cyl((x+s*width*.5,y,z+r),r,.066,'cement',0,32,.01)
        cyl((x+s*(width*.5+.04),y,z+r),r*.22,.04,'steel',0,18)
        cyl((x+s*(width*.5+.065),y,z+r),r*.12,.02,'tar',0,16)
    cyl((x,y,z+r),r*.77,width,'carbon',0,32)
    for i in range(12):
        ring((x+(i-5.5)*width/13,y,z+r),r*.78,width/26,wire,0,28)
    for s in (-1,1):
        box((x,y+s*r*.6,z+.058),(width+.16,.16,.116),'zinc')


def roof(x0,x1,y0,y1,z):
    """North lights with cut steel edge profiles."""
    d=y1-y0
    length=x1-x0
    x=(x0+x1)*.5
    incline=.58
    dy=.34
    apex=y0+dy
    for i in range(2):
        start,end,za,zb=(y0,apex,z,z+incline) if i==0 else (apex,y1,z+incline,z)
        a=math.atan2(zb-za,end-start)
        L=math.hypot(zb-za,end-start)
        mid=(za+zb)*.5
        ym=(start+end)*.5
        rot=(a,0,0)
        box((x,ym,mid),(length,L,.083),'glass' if not i else 'chalk',.015,rot)
        n=12 if not i else 45
        for k in range(n+1):
            bx=x0+k*length/n
            box((bx,ym,mid+.053),(.038 if i else .045,L,.052 if i else .07),'enamel',0,rot)
        for xx in (x0,x1):
            box((xx,ym,mid-.018),(.086,L+.08,.17),'chalk',.009,rot)
    for yi,zi in ((apex,z+incline+.022),(y0,z-.008)):
        box((x,yi,zi),(length+.08,.09,.115),'enamel',.016)
    for x,face in ((x0,(0,1,2)),(x1,(2,1,0))):
        add([(x,y0,z-.05),(x,apex,z+incline),(x,y1,z-.05)], [face], 'enamel')


def factory():
    group('01_Factory')
    # Visible production floor with pedestrian and handling lanes.
    for i in range(13):
        box((-5.16+i*.86,-.08,.011),(.852,7.95,.022),'cement',.004)
    for y in (-3.45,-2.35):
        box((-.94,y,.028),(8.9,.049,.011),'snow')
    for x in [-4.78+i*.56 for i in range(13)]:
        box((x,-2.91,.029),(.32,.057,.011),'chalk')
    for i in range(14):
        box((-5.35+i*.36,-3.81,.029),(.17,.39,.006),'enamel',0,(0,0,-.32))
    # Structural grid and service hall.
    for x in (-5.15,-2.82,-.49,1.84):
        for y in (-2.06,.58,3.35):
            box((x,y,1.22),(.155,.17,2.44),'chalk',.012)
            box((x,y,.18),(.215,.22,.36),'zinc',.012)
            if y<0:
                box((x,y,.48),(.195,.2,.39),'fire',.009)
            box((x,y,2.16),(.36,.25,.23),'enamel',.012)
    for x in (-5.15,1.84):
        box((x,.65,1.08),(.12,5.5,2.14),'cement')
    box((-1.655,3.42,1.1),(7.16,.16,2.17),'enamel',.016)
    for i in range(20):
        x=-5.04+i*.349
        box((x,3.29,1.4),(.31,.08,1.02),'glass')
        box((x,3.56,1.39),(.31,.08,1.03),'glass')
    for y in (-2.08,.61,3.4):
        box((-1.65,y,2.33),(7.28,.19,.19),'enamel',.014)
        box((-1.65,y,2.06),(7.16,.084,.092),'zinc',.007)
        for i in range(28):
            x=-5.15+i*.25
            bar((x,y,2.07+.22*(i%2)),(x+.25,y,2.29-.22*(i%2)),.035,'enamel')
    # Crane, electrical run and suspended tooling.
    for x in (-4.9,1.59):
        box((x,.67,1.78),(.105,5.53,.17),'fire',.009)
    for y in (-1.56,-1.28):
        box((-1.65,y,1.77),(6.5,.16,.2),'fire',.01)
    box((-1.77,-1.42,1.67),(.55,.46,.22),'carbon',.018)
    for x in (-1.88,-1.65):
        rod((x,-1.42,1.65),(x,-1.42,1.17),.014,'steel')
    box((-1.77,-1.42,1.17),(.32,.21,.18),'signal',.01)
    for i in range(3):
        roof(-5.36,2.04,-2.26+1.925*i,-.335+1.925*i,2.42)
    # Drive motors, a winding station and batches ready for dispatch.
    for x in (-4.32,-3.46,-2.09,-1.23,.3,1.14):
        spool(x,-.9,.023,.524,.62,'copper' if x==.3 else 'steel')
    for x in (-4.35,-2.78,-1.22,.33):
        for y in (.95,2.13):
            box((x,y,.49),(1.08,.82,.94),'zinc',.044)
            box((x,y-.38,.51),(.85,.15,.76),'enamel',.015)
            box((x,y-.48,.66),(.45,.06,.12),'carbon')
            cyl((x,y,1.09),.26,.26,'steel',0)
    # Fabricated extension. Fins, loading bay, test lab, and service roof.
    box((3.54,.57,1.16),(2.99,5.68,2.28),'enamel',.036)
    box((3.54,.57,2.33),(3.2,5.88,.15),'chalk',.022)
    for i in range(30):
        x=2.12+i*.096
        box((x,-2.286,1.33),(.033,.06,1.91),'chalk',.005)
    box((3.34,-2.332,.91),(1.82,.105,1.81),'carbon',.014)
    for i in range(15):
        box((3.34,-2.394,.14+i*.103),(1.68,.055,.097),'zinc' if i!=9 else 'glass',.006)
    for x in (2.46,4.22):
        box((x,-2.42,.88),(.12,.15,1.76),'enamel',.008)
        box((x,-2.59,.24),(.103,.099,.44),'fire',.01)
    box((3.34,-2.41,1.81),(2,.19,.12),'enamel',.01)
    box((3.34,-2.42,2),(1.05,.12,.15),'fire',.008)
    for i in range(9):
        y=-1.82+.55*i
        box((5.037,y,1.64),(.072,.51,.76),'glass',.01)
        box((5.083,y,1.645),(.042,.52,.024),'alum')
        box((5.07,y,.65),(.048,.532,1.09),'chalk')
    for z in (1.235,2.052):
        box((5.11,.49,z),(.2,5.33,.084),'enamel',.012)
    # HVAC.
    box((3.44,.07,2.55),(2.22,4.38,.32),'zinc',.025)
    box((3.44,.07,2.78),(2.27,4.44,.15),'enamel',.025)
    for y in (-.97,1.10):
        fan(3.44,y,2.852,.836)
    for i in range(24):
        box((4.569,-2.01+.179*i,2.58),(.055,.047,.28),'steel')
    for i in range(3):
        x=2.65+i*.69
        cyl((x,2.79,2.75),.204,.71,'alum',n=28)
        cyl((x,2.79,3.094),.247,.084,'zinc',n=28,bevel=.008)
        cyl((x,2.79,3.138),.167,.02,'carbon',n=28)
    # Drums on the apron and a low loading trolley.
    for x in (-4.54,-3.74):
        spool(x,-2.935,.034,.455,.6)
    for x in (-2.05,-.96):
        for y in (-3.29,-2.74):
            cyl((x,y,.142),.129,.099,'tar',1)
    box((-1.5,-3.015,.285),(1.72,.87,.16),'fire',.028)
    for j in range(2):
        for i in range(3):
            box((-2.025+i*.485,-3.015,.54+j*.33),(.461,.69,.305),'enamel',.013)
            box((-2.025+i*.485,-3.365,.55+j*.33),(.24,.023,.084),'zinc')
    for y in (-3.32,-2.71):
        bar((-.68,y,.24),(-.48,y,.94),.043,'steel')
    rod((-.48,-3.32,.94),(-.48,-2.71,.94),.035,'fire')
    railing((-5.43,-3.85,.034),(-5.43,3.77,.034),'alum')
    railing((5.42,-1.86,.034),(5.42,1.06,.034),'alum')
    railing((2.24,3.72,.034),(5.42,3.72,.034),'alum')
    railing((-5.42,3.72,.034),(-2.95,3.72,.034),'alum')
    # Service ladders.
    for x in (-4.93,-4.48):
        cyl((x,3.77,1.31),.034,2.61,'zinc')
        pipe([(x,3.77,2.57),(x,3.77,2.91),(x,3.37,2.91),(x,3.37,2.45)],.034,'zinc',.217)
    for k in range(11):
        cyl((-4.705,3.77,.16+k*.23),.026,.45,'zinc',0)
    for i in range(4):
        x=-5.03+i*.16
        pipe([(x,1.36,.05),(x,1.36,1.62),(x,2.94,1.62),(x,2.94,.06)],.064,'alum')

