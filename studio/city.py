"""Small pieces of Buenos Aires and three project sites, at model scale.

Coordinates are in the same Z-up space for Cycles, projected web annotations,
the map and the optional WebGL inspector. Each site is one walkable block.
"""
from geometry import *
from factory import factory
from venue import venue
from desktop import desktop
from streets import city_palette, tree, streetlight, walker, streets, skyline, plaza

SITES = ('01_Factory', '02_Venue', '03_Desktop', '04_Plaza')
DISTRICT = '05_District'
PARCELS = ((-7.35,6.1,0),(7.35,6.1,0),(-7.35,-6.1,0),(7.35,-6.1,0))


def slab():
    # A section through the streets. Exposed water and data conduits along
    # the edges bind the separate pieces of the model together.
    box((-1.439,1.461,-.463),(36.012,31.271,.751),'silk',.089)
    box((-1.439,1.461,-.879),(35.69,30.98,.129),'steel',.031)
    box((-1.439,1.461,-1.028),(35.91,31.19,.188),'enamel',.048)
    box((-1.439,1.461,-1.188),(35.52,30.8,.153),'zinc',.029)
    box((-1.439,1.461,-1.317),(35.87,31.088,.131),'chalk',.026)
    for i in range(31):
        x=-18.89+i*1.166
        box((x,-14.18,-.461),(.018,.016,.563),'zinc')
        for dx in (-.47,.47):
            cyl((x+dx,-14.186,-.462),.031,.024,'steel',1,8)
    for i in range(25):
        y=-13.61+i*1.234
        box((16.577,y,-.461),(.016,.012,.558),'zinc')
    for j in range(3):
        z=-.285-j*.177
        pipe([(-13.4,-14.13,z),(-13.4,-14.495,z),(-6.1,-14.495,z),(-6.1,-14.12,z)],.071,'signal',.24,12)
        pipe([(16.465,-7.2,z),(16.893,-7.2,z),(16.893,6.31,z),(16.465,6.31,z)],.071,'fire',.244,12)
        pipe([(4.45,-14.08,z),(4.45,-14.52,z),(16.89,-14.52,z),(16.89,-10.333,z),(16.45,-10.333,z)],.076,'signal',.791,12)
    for x in (-12.31,-10.23,-8.22,-6.71,5.54,7.93,10.32,12.71,15.1):
        box((x,-14.351,-.501),(.125,.554,.733),'alum',.018)
    for y in (-6.46,-3.84,-1.22,1.4,4.02,5.816):
        box((16.738,y,-.477),(.534,.113,.73),'alum',.018)
    for x,y,w,d in ((-17.495,15.05,3.79,3.97),(-17.45,-12.95,3.652,.77),
                    (15.475,15.08,2.117,3.928),(-17.49,-13.71,3.72,.868)):
        box((x,y,-.059),(w,d,.118),'silk',.019)


def lot():
    box((0,0,-.288),(12.244,9.614,.189),'steel',.036)
    box((0,0,-.414),(12.394,9.684,.137),'enamel',.043)
    for k in range(3):
        box((4.179+k*.196,-4.88,-.175),(.129,.104,.357),'fire',.013,(0,.274,0))
    box((0,0,-.054),(12.47,9.832,.113),'silk',.067)
    box((0,0,-.178),(12.37,9.72,.193),'cement',.047)
    for s in (-1,1):
        for j in range(11):
            box((s*5.928,(j-5)*.879,.014),(.589,.864,.021),'paving',.008)
        for j in range(14):
            box(((j-6.5)*.797,s*4.467,.017),(.784,.813,.026),'paving',.006)
        box((0,s*4.066,.019),(11.16,.044,.036),'zinc')
        box((s*5.57,0,.016),(.052,8.086,.029),'zinc')
    for x,y in ((-5.293,-4.517),(-4.39,4.461),(5.39,4.537),(5.894,-3.411)):
        tree(x,y,.735,.028)
    for x in (-3.39,-3.086,2.84,3.12):
        cyl((x,-4.588,.17),.047,.293,'steel',n=12)
        cyl((x,-4.588,.278),.052,.04,'signal',n=12)


def foundry():
    factory()
    # Tapered chimney, ladder, inspection platform and three storage silos.
    x,y=-4.62,2.48
    for j in range(7):
        rod((x,y,2.96+j*.705),(x,y,2.96+(j+1)*.705),.442-j*.033,
            'fire' if j%2==0 else 'chalk',24,.442-(j+1)*.033)
    cyl((x,y,7.91),.255,.121,'steel',n=24,bevel=.016)
    cyl((x,y,7.973),.176,.028,'tar',n=24)
    for j in range(2):
        z=(4.88,7.19)[j]
        cyl((x,y,z),.58,.065,'steel',n=24)
        ring((x,y,z+.349),.557,.024,'alum',n=24)
        for k in range(9):
            a=k*pi*2/9
            cyl((x+.557*cos(a),y+.557*sin(a),z+.176),.016,.34,'zinc',n=7)
    for j in range(2):
        cyl((x+.398,y-.113+j*.221,5.62),.018,4.532,'alum',n=8)
    for j in range(21):
        cyl((x+.398,y,3.63+j*.198),.014,.22,'alum',1,8)
    for j in range(3):
        xx=-2.85+j*.956
        cyl((xx,3.217,3.798),.435,2.326,'zinc',n=22,bevel=.046)
        cyl((xx,3.217,4.947),.461,.135,'alum',n=22,bevel=.018)
        cyl((xx,3.217,5.063),.221,.158,'enamel',n=16)
        for z in (3.51,4.67):
            cyl((xx,3.217,z),.444,.144,'signal',n=22)
        pipe([(xx,3.217,5.144),(xx,3.217,5.493),(.208,3.217,5.493),(.208,3.217,2.531)],.052,'steel',.143,10)
    # Orange feed lines return to the utility box at the curb.
    for j in range(3):
        xx=5.217+j*.122
        pipe([(4.32,2.826,2.412),(4.32,2.826,3.454+j*.127),(xx,2.826,3.454+j*.127),
              (xx,2.826,.885+j*.136),(xx,-2.361,.885+j*.136),(xx,-2.361,.095)],.056,'signal',.254,12)
    walker(.54,-3.524,.35,'fire',1.166,.025)
    walker(.943,-3.358,2.73,'carbon',1.14,.025)
    walker(-2.76,-4.415,2.8,'steel',1.15,.03)


def auditorium():
    venue()
    # A cantilevered, scalloped canopy over the back of the main stage.
    # The entrance remains open so the check-in lanes are visible.
    for j in range(5):
        y=3.907-.537*j
        pts=[]
        for i in range(21):
            u=i/20
            pts.append((-3.388+6.378*u,y,2.698+1.811*sin(u*pi)))
        for k,(a,b) in enumerate(zip(pts,pts[1:])):
            bar(a,b,.109,'signal' if j in (0,4) else 'chalk',.135,.007)
            if j<4:
                c=Vector(a)
                d=Vector(b)
                box(((a[0]+b[0])/2,y-.269,(a[2]+b[2])/2),((d-c).length+.016,.548,.062),
                    'chalk' if j%2 else 'enamel',.006,(0,-math.atan2(b[2]-a[2],b[0]-a[0]),0))
        for end in (0,-1):
            p=pts[end]
            rod((p[0],p[1],.055),p,.052,'alum',10)
    for x in (-3.431,3.168):
        for s in (-1,1):
            cyl((x+s*.094,1.28,2.061),.041,4.117,'steel',n=10)
        for j in range(18):
            step=1 if j%2 else -1
            bar((x-step*.094,1.28,j*.22),(x+step*.094,1.28,(j+1)*.22),.024,'alum')
        for j in range(3):
            xx=x+(j-1)*.222
            box((xx,1.274,4.16),(.211,.22,.282),'carbon',.009)
            box((xx,1.15,4.16),(.183,.031,.239),'lamp',.006)
        box((x-.125,.875,3.47),(.584,.13,1.123),'fire',.009)
        for j in range(3):
            box((x-.318+j*.162,.798,3.475),(.086,.019,.438),'snow',0,(0,.222,0))
    for k,(x,y) in enumerate(((-2.16,-3.9),(.312,-2.916),(.151,-3.612),(1.52,-3.91),(-.84,-4.15),
                              (-4.62,-2.704),(1.22,.181),(2.129,.506),(2.917,-4.38),(-.644,-.124))):
        walker(x,y,k*.613,('steel','chalk','carbon','chalk')[k%4],1.244,.084)


def lab():
    # A hardware lab whose roof is the physical board seen in the case study.
    desktop()
    g=groups[SITES[2]]
    roof=1.472
    for (name,material,bevel),(vertices,faces,shading) in batches.items():
        if name!=g.name: continue
        # Elevate only the board and its electronics. The parcel stays level.
        vertices[:]=[(x,y,z+roof) for x,y,z in vertices]
    box((0,0,.714),(10.72,7.612,1.42),'glass',.037)
    box((0,0,.127),(10.902,7.735,.243),'steel',.023)
    box((0,0,1.4),(10.941,7.748,.271),'enamel',.033)
    for s in (-1,1):
        for i in range(23):
            x=-5.28+.48*i
            box((x,s*3.819,.766),(.129,.249,1.217),'enamel',.018)
        for i in range(17):
            y=-3.7+.463*i
            box((s*5.372,y,.759),(.262,.121,1.26),'enamel',.013)
        for z in (.322,1.146):
            box((0,s*3.837,z),(10.794,.139,.082),'alum',.01)
    box((-.937,-3.869,.641),(2.916,.132,1.226),'carbon',.018)
    for i in range(4):
        box((-1.672+i*.49,-3.946,.516),(.456,.053,.959),'glass',.007)
    box((-.937,-4.167,1.172),(3.63,.893,.138),'fire',.015)
    # Four memory modules form narrow fins above the computing hall.
    for i in range(4):
        x=1.894+i*.491
        h=(1.91,3.1,2.64,1.284)[i]
        box((x,.363,3.028+h/2),(.317,4.725,h),'carbon',.028)
        for j in range(8):
            y=-1.731+j*.599
            for k in (-1,1):
                box((x+k*.161,y,3.008+h/2),(.041,.502,h*.88),'window',.009)
            for k in range(round(h/.294)):
                box((x+.178,y,3.158+.277*k),(.028,.332,.052),'glass')
        box((x,.344,3.04+h),(.377,4.861,.131),'signal' if i<=1 else 'alum',.018)
    for j in range(3):
        x=-4.742+j*.271
        pipe([(x,-3.141,1.817),(x,-4.188,1.817),(x,-4.188,.409),(x,-4.591,.409),(x,-4.591,.027)],
             .093,'signal',.293,12)
    walker(-.296,-4.312,.44,'steel',1.112,.04)
    walker(-.716,-4.396,-.44,'chalk',1.112,.04)
    walker(3.552,-4.252,.21,'carbon',1.006,.04)


def build():
    palette()
    city_palette()
    for i,site in enumerate(SITES):
        parcel=group(site)
        parcel.location=PARCELS[i]
        if i==0:
            lot()
            foundry()
        if i==1:
            lot()
            auditorium()
        if i==2:
            lab()
            lot()
        if i==3: plaza()
    group(DISTRICT)
    slab()
    streets()
    skyline()
    finish()

