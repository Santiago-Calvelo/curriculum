"""SAGE. An entrance concourse, turnstiles and a small stage."""
from geometry import *


def truss(x1,x2,y,z,depth=.32):
    for dy in (-.14,.14):
        for dz in (-depth/2,depth/2):
            rod((x1,y+dy,z+dz),(x2,y+dy,z+dz),.031,'alum',10)
        count=round((x2-x1)/depth)
        for i in range(count):
            x=x1+i*(x2-x1)/count
            h=depth*((i%2)-.5)
            rod((x,y+dy,z+h),(x+(x2-x1)/count,y+dy,z-h),.017,'alum',7)
            if i%2==0 and dy>0:
                rod((x,y-.14,z+h),(x,y+.14,z+h),.023,'alum',7)


def scanner(x,y):
    box((x,y,.124),(.351,1.21,.22),'steel',.032)
    box((x,y,.384),(.32,1.12,.55),'zinc',.026)
    box((x,y,.68),(.321,1.16,.11),'chalk',.026)
    box((x,y-.593,.46),(.26,.057,.44),'carbon',.012)
    box((x,y-.625,.579),(.166,.025,.042),'signal',.006)
    box((x,y-.43,.788),(.266,.29,.13),'carbon',.018,(.23,0,0))
    box((x,y-.43,.855),(.18,.19,.02),'enamel',.004,(.23,0,0))
    cyl((x,y+.36,1.12),.029,.81,'steel')
    box((x,y+.35,1.509),(.35,.066,.324),'carbon',.009)
    box((x,y+.311,1.508),(.311,.02,.28),'fire',.007)
    for s in (-1,1):
        bar((x,y+.29,1.589),(x+s*.083,y+.29,1.494),.032,'chalk')
    bar((x,y+.29,1.58),(x,y+.29,1.408),.032,'chalk')


def queue(p,q,n):
    p,q=Vector(p),Vector(q)
    for i in range(n+1):
        x,y,z=p.lerp(q,i/n)
        cyl((x,y,z+.07),.152,.061,'steel',n=14,bevel=.014)
        cyl((x,y,z+.364),.023,.57,'alum',n=10)
        cyl((x,y,z+.669),.047,.106,'carbon',n=12)
    bar(p+Vector((0,0,.661)),q+Vector((0,0,.661)),.071,'carbon',.019)


def venue():
    group('02_Venue')
    # Stone flooring and the orange visitor route.
    for col in range(12):
        for row in range(9):
            box(((col-5.5)*.922,(row-4)*.888,.022),(.915,.88,.044),'enamel',.003)
    box((-.28,-1.58,.053),(4.97,4.829,.019),'fire',.008)
    for x in (-2.12,-.895,.33,1.555):
        for y in (-3.5,-2.96):
            for s in (-1,1):
                bar((x-.005*s,y+.122,.068),(x+.208*s,y-.082,.068),.055,'snow',.014)
    for x in (-1.504,-.28,.944):
        box((x,-2.245,.069),(.022,3.48,.014),'copper')
    # A central control line. The wide passage is left free.
    for i in range(5):
        x=-2.72+i*1.224
        scanner(x,-1.576)
        if i<4:
            cyl((x+.19,-1.57,.489),.09,.143,'steel',0)
            for k in range(3):
                a=2*pi*k/3+.35
                rod((x+.205,-1.565,.49),(x+.663,-1.565+.372*cos(a),.49+.372*sin(a)),.024,'alum')
    for x in (-2.72,2.176):
        queue((x,-2.46,0),(x,-3.69,0),1)
    # Ticket booth. Flat cassette roof with slatted skylight.
    box((-4.157,.22,1.067),(2.38,4.348,2.09),'chalk',.024)
    for i in range(15):
        box((-5.28+.157*i,-1.989,.964),(.063,.083,1.832),'enamel',.005)
    box((-4.16,-2.012,1.22),(2.07,.106,1.037),'carbon',.011)
    for i in range(3):
        box((-4.83+i*.67,-2.08,1.22),(.64,.045,.965),'glass',.006)
    box((-4.161,-2.199,.754),(2.328,.43,.095),'chalk',.011)
    box((-4.16,-2.088,1.997),(2.376,.22,.354),'fire',.019)
    for i in range(2):
        box((-4.67+i*.97,-2.247,.863),(.23,.185,.176),'steel',.02,(.27,0,0))
    box((-4.196,.17,2.237),(2.58,4.86,.24),'enamel',.029)
    box((-4.19,.26,2.36),(2.29,4.4,.035),'steel',.009)
    for i in range(21):
        box((-4.19,-1.79+.206*i,2.391),(2.31,.121,.097),'alum',.008)
    for x in (-5.01,-4.25,-3.49):
        queue((x,-3.002,.019),(x,-3.832,.019),1)
    # Stage and exhibition wall.
    box((-.204,2.54,.189),(5.94,2.816,.328),'steel',.019)
    box((-.204,2.54,.367),(5.95,2.827,.071),'carbon',.012)
    for i in range(3):
        box((-.987,.645+.18*i,.105*(i+1)),(2.068,.21,.198),'alum',.009)
    stairs((3.507,1.713,.063),-3.128,1.84,1.124,13,'enamel','fire')
    box((3.555,-2.435,1.84),(1.572,2.141,.147),'enamel',.014)
    for x in (2.846,4.222):
        for y in (-3.374,-1.515):
            box((x,y,.943),(.097,.096,1.802),'alum',.01)
        railing((x,-3.411,1.902),(x,-1.429,1.902),'fire',.52)
    railing((2.846,-3.411,1.902),(4.222,-3.411,1.902),'fire',.52)
    box((3.547,-3.483,1.723),(1.547,.092,.286),'carbon',.014)
    for i in range(3):
        box((3.279+i*.22,-3.541,1.724),(.141,.038,.175),'signal',0,(0,.25,0))
    for x in (-2.881,2.46):
        for y in (-.981,2.981):
            box((x,y,1.257),(.161,.163,2.419),'alum',.015)
            box((x,y,.277),(.261,.266,.48),'steel',.021)
        box((x,.996,2.391),(.126,4.35,.133),'zinc',.008)
    truss(-2.908,2.497,-.975,2.312)
    truss(-2.908,2.497,2.77,2.312)
    for i in range(7):
        x=-2.413+.742*i
        cyl((x,2.468,2.139),.101,.307,'tar',2,12)
        box((x,2.575,2.3),(.059,.394,.067),'steel')
    box((-.223,3.67,1.386),(5.41,.23,1.971),'tar',.018)
    for i in range(19):
        box((-2.724+.275*i,3.52,1.38),(.211,.11,1.924),'carbon',.008)
    # Exhibition graphic based on the three isometric floorplates.
    for i in range(3):
        box((-.213,3.391,.991+i*.356),(1.73,.11,.201),'fire',.008,(0,-.24,0))
    for x in (-2.528,2.065):
        for z in (.66,1.12):
            box((x,2.34,z),(.431,.424,.442),'tar',.015)
            cyl((x,2.112,z),.156,.05,'carbon',1)
            cyl((x,2.08,z),.094,.035,'black',1)
    # Pillars and wayfinding loop threaded through the open east facade.
    for i in range(12):
        y=-1.782+.489*i
        box((4.688,y,1.206),(.49,.079,2.246),'chalk',.008,(0,0,-.31))
    for z in (.114,2.302):
        box((4.669,.834,z),(.773,5.872,.196),'chalk',.019)
    for i in range(3):
        x=5.18+.13*i
        pipe([(x,-1.422,.123),(x,-1.422,1.827),(x,2.941,1.827),(x,2.941,.134)],.044,'signal',.25)
    # Connection boxes tie the harnesses to the building.
    box((5.109,-.502,.468),(.569,1.167,.79),'zinc',.027)
    box((-3.1,-2.99,.224),(.721,.525,.433),'alum',.019)
    for i in range(5):
        box((-3.307+.105*i,-2.989,.444),(.052,.311,.02),'steel')
    railing((5.33,1.6,.061),(5.33,3.716,.061),'alum')
    railing((5.33,3.716,.061),(3.24,3.716,.061),'alum')

