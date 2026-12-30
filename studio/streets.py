"""Street furniture, planting and a local Buenos Aires reference for the model."""
from random import Random
from geometry import *

Z = -.082
rng = Random(1908)


def city_palette():
    material('road','787f82',.03,.75,.18)
    material('silk','e1e0db',.02,.7)
    material('paving','cac9c4',.05,.62,.22)
    material('facade','d6d9d9',.12,.56)
    material('shade','aeb6b5',.21,.39)
    material('window','7c8587',.5,.27)
    material('lamp','fff3dc',.23,.38)
    material('leaf','748878',.04,.87,.13)
    material('willow','a1aa89',.03,.77,.16)
    material('cedar','52695f',.02,.85,.15)
    material('bark','756558',.02,.7)
    material('lawn','b2baa7',.02,.86,.3)
    material('stone','fbfaf5',.02,.65,.11)


def crown(x,y,z,r,h,tint):
    """Faceted, irregular foliage like painted miniature sponge."""
    points=[(x,y,z-h*.83)]
    faces=[]
    sides=8
    for j,(size,dz) in enumerate(((.73,-.58),(1,-.12),(.83,.38),(.43,.81))):
        for i in range(sides):
            angle=(i + (j%2)*.5)*pi*2/sides
            d=size*r*rng.uniform(.83,1.16)
            points.append((x+d*cos(angle),y+d*sin(angle),z+h*(dz+rng.uniform(-.14,.14))))
            a=1+j*sides+i
            b=1+j*sides+(i+1)%sides
            if j:
                faces.extend([(a-sides,b-sides,b),(b,a,a-sides)])
            else:
                faces.append((0,b,a))
    last=len(points)
    points.append((x+r*.08,y-r*.06,z+h))
    for i in range(sides):
        faces.append((last-sides+i,last-sides+(i+1)%sides,last))
    add(points,faces,tint)


def tree(x,y,s=1,base=0,slender=False):
    r=(.29 if slender else .47)*s
    height=s*(1.19 if slender else .61)
    z=base+s*.68+height*.72
    rod((x,y,base),(x,y,z),.063*s,'bark',7,r2=.031*s)
    tint=rng.choice(('willow','cedar','leaf','leaf'))
    crown(x,y,z,r,height,tint)
    if not slender:
        for sign in (-1,1):
            xx,yy=x+sign*r*.56,y+sign*r*rng.uniform(-.6,.6)
            rod((x,y,base+.42*s),(xx,yy,z-.28*height),.027*s,'bark',6)
            crown(xx,yy,z-.14*height,r*.76,height*.77,tint)


def streetlight(x,y,axis=0,sign=1,base=0):
    dx,dy = (.34*sign,0) if not axis else (0,.34*sign)
    cyl((x,y,base+.066),.078,.135,'steel',n=10)
    cyl((x,y,base+.817),.027,1.63,'steel',n=10)
    rod((x,y,base+1.61),(x+dx,y+dy,base+1.72),.028,'steel',8)
    size=(.378,.16,.065) if not axis else (.16,.378,.065)
    box((x+dx,y+dy,base+1.71),size,'zinc',.012)
    box((x+dx,y+dy,base+1.676),(size[0]*.95,size[1]*.95,.02),'lamp')


def car(x,y,angle=0,color='chalk',bus=False):
    """Tiny two-axle cars and the orange cross-town bus."""
    c,s=cos(angle),sin(angle)
    def p(dx,dy,dz):
        return (x+c*dx-s*dy,y+s*dx+c*dy,Z+dz)
    def part(offset,dims,tint,r=0):
        box(p(*offset),dims,tint,r,(0,0,angle))
    w=.52 if bus else .418
    l=2.64 if bus else .963
    part((0,0,.178),(l,w,.235),color,.046)
    part((-.034,0,.358 if not bus else .421),(l-.082 if bus else l*.668,w-.047,.313 if bus else .181),'glass' if bus else 'carbon',.035)
    part((-.041,0,.589 if bus else .452),(l if bus else l*.56,w-.055,.059),color,.02)
    for side in (-1,1):
        part((l*.497,side*.135,.22),(.019,.103,.044),'lamp')
        part((-l*.495,side*.143,.219),(.019,.09,.055),'copper')
        for pos in (-1,1):
            xx=pos*l*.321
            rod(p(xx,side*(w/2-.05),.109),p(xx,side*(w/2+.008),.109),.109,'tar',12)
            rod(p(xx,side*w/2,.109),p(xx,side*(w/2+.014),.109),.054,'alum',10)
        if bus:
            for j in range(7):
                part((-.944+j*.34,side*(w/2-.024),.43),(.034,.033,.303),color)
        else:
            part((-.106,side*(w/2-.021),.34),(.033,.031,.177),color)
    if bus:
        part((-.25,0,.633),(1.1,.37,.047),'enamel',.009)
        for i in range(7):
            part((-.566+.082*i,0,.658),(.039,.28,.011),'steel')


def walker(x,y,angle=0,tint='chalk',scale=1,z=0):
    """1.7 m at roughly one quarter of a unit per metre."""
    def p(a,b,h):
        return (x+scale*(a*cos(angle)-b*sin(angle)),y+scale*(a*sin(angle)+b*cos(angle)),z+h*scale)
    rod(p(0,0,.171),p(0,0,.337),.057*scale,tint,8,r2=.068*scale)
    rod(p(0,0,.349),p(0,0,.452),.049*scale,'bark',9,r2=.044*scale)
    for side in (-1,1):
        rod(p(side*.044,0,.21),p(side*.037,side*.051,.02),.025*scale,'carbon',7)
        rod(p(side*.068,0,.308),p(side*.076,-side*.044,.171),.018*scale,tint,7)


def crosswalk(x,y,along_x):
    for i in range(10):
        d=(i-4.5)*.207
        box((x+(d if along_x else 0),y+(0 if along_x else d),Z+.005),
            (.114,.52,.009) if along_x else (.52,.114,.009),'snow')


def streets():
    # Two wide avenues, two perimeter streets and two service lanes.
    for y in (-12.15,0,12.15):
        box((-.96,y,Z-.057),(29.3,2.28,.114),'road')
        for i in range(-17,18):
            x=i*.735
            if 2.1<abs(x)<12.75:
                box((x,y,Z+.003),(.396,.048,.006),'silk')
        for sign in (-1,1):
            for side in (-1,1):
                box((sign*7.33,y+side*1.029,Z+.005),(11.18,.053,.01),'chalk')
            crosswalk(sign*1.65,y,False)
    for x in (-14.63,0,14.63):
        box((x,0,Z-.0575),(2.19,26.6,.113),'road')
        for i in range(-14,15):
            y=i*.71
            if abs(y)>2:
                box((x,y,Z+.003),(.044,.364,.006),'silk')
        for sign in (-1,1):
            for side in (-1,1):
                box((x+side*1.004,sign*6.1,Z+.002),(.052,8.36,.006),'silk')
            crosswalk(x,sign*1.72,True)
            crosswalk(x,sign*10.55,True)
    for sx in (-1,1):
        for sy in (-1,1):
            crosswalk(12.92*sx,12.15*sy,False)
            for dx in (1.32,13.23):
                streetlight(sx*dx,sy*2.85,0,-sx if dx<2 else sx)
                streetlight(sx*dx,sy*9.74,0,-sx if dx<2 else sx)
            streetlight(sx*8.96,sy*10.85,1,sy)
    for params in (
        (-5.41,-.538,0,'signal',True),(6.69,.537,pi,'silk'),(8.2,.539,pi,'steel'),
        (.54,5.27,pi/2,'snow'),(-.51,-8.7,-pi/2,'signal'),(-.51,3.3,-pi/2,'tar'),
        (-10.2,-11.64,pi,'zinc'),(-7.75,-11.64,pi,'chalk'),(7.7,-11.64,pi,'fire',True),
        (-3.29,-12.69,0,'carbon'),(4.31,-12.69,0,'silk'),
        (14.07,8.14,-pi/2,'signal'),(15.16,-5.14,pi/2,'chalk'),(14.08,-7.93,-pi/2,'carbon'),
        (4.45,11.61,0,'fire'),(-6.31,12.69,pi,'chalk'),(-14.11,3.96,pi/2,'steel')
    ): car(*params)



def bench(x,y,angle=0):
    c,s=cos(angle),sin(angle)
    for dx in (-.34,.34):
        box((x+c*dx,y+s*dx,.10),(.076,.28,.2),'steel',0,(0,0,angle))
    for i in (-1,0,1):
        box((x-s*i*.093,y+c*i*.093,.206),(.964,.082,.043),'bark',.009,(0,0,angle))


def obelisk(x,y):
    # A condensed landmark in a fictional plaza, not a measured replica.
    for j in range(4):
        d=1.95-.31*j
        box((x,y,.025+j*.055),(d,d,.056),'stone',.01)
    levels=[(.22,.509),(5.04,.341),(5.32,.323),(5.86,.005)]
    verts=[(x+i*r,y+j*r,z) for z,r in levels for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    faces=[]
    for j in range(3):
        for i in range(4):
            a=j*4+i
            b=j*4+(i+1)%4
            faces.append((a,b,b+4,a+4))
    faces.append((12,13,14,15))
    add(verts,faces,'stone',.012)
    box((x,y-.511,.416),(.218,.035,.378),'steel',.008)
    for side in (-1,1):
        box((x+side*.343,y,5.122),(.016,.117,.129),'glass',.005)
        box((x,y+side*.343,5.122),(.117,.016,.129),'glass',.005)
    for i in range(4):
        a=i*pi/2+pi/4
        cyl((x+1.24*cos(a),y+1.24*sin(a),.014),.123,.029,'lamp',n=14)


def plaza():
    # Pedestrian promenade and civic square.
    box((0,0,-.042),(12.46,9.83,.084),'paving',.04)
    for angle in (.59,-.59,0,pi/2):
        span=12.17 if angle==0 else (9.66 if angle==pi/2 else 13.132)
        box((0,0,.01),(span,.699,.018),'silk',.007,(0,0,angle))
    # The paving ring at the foot of the monument is visible from above.
    cyl((0,0,.026),1.937,.021,'zinc',n=52)
    cyl((0,0,.044),1.663,.024,'enamel',n=52)
    ring((0,0,.063),1.588,.027,'signal',n=52)
    for i in range(16):
        a=(i+.5)/16*2*pi
        cyl((1.862*cos(a),1.862*sin(a),.124),.038,.188,'steel',n=9)
    obelisk(-.02,.0)
    for sign in (-1,1):
        for side in (-1,1):
            x,y=sign*4.4,side*1.15
            box((x,y,.067),(2.861,1.155,.129),'stone',.026)
            box((x,y,.146),(2.754,1.068,.082),'lawn',.016)
            for i in (-1,0,1):
                tree(x+i*.81,y+rng.uniform(-.2,.2),rng.uniform(.58,1.04),.16)
            x,y=sign*1.94,side*3.46
            box((x,y,.045),(2.42,1.847,.089),'stone',.033)
            box((x,y,.097),(2.313,1.739,.056),'lawn',.017)
            for i in (-1,0,1):
                tree(x+i*.741,y+rng.uniform(-.44,.44),rng.uniform(.6,.95),.1,True)
            bench(sign*2.099,side*2.124)
            bench(sign*3.91,side*2.233)
            for dx in (1.79,5.43):
                cyl((sign*dx,side*4.26,.271),.031,.542,'steel',n=8)
                cyl((sign*dx,side*4.26,.548),.058,.088,'lamp',n=8)
        for i in range(6):
            box((sign*(.39+.067*i),sign*2.32,.011),(.039,.52,.012),'signal')
    for i in range(17):
        x=rng.choice((-1,1))*rng.uniform(1.53,5.53)
        y=x*.62*rng.choice((-1,1))+rng.uniform(-.21,.21)
        walker(x,y,rng.random()*6,rng.choice(('carbon','snow','fire','steel')),.93,.03)
    for i in range(6):
        walker(rng.uniform(-.31,.31),rng.choice((-1,1))*rng.uniform(1.35,4.62),rng.random()*6,'steel')


def building(x,y,w,d,height,kind):
    """Muted massing at the edge of the study keeps each project legible."""
    floors=round(height/.81)
    hue='stone' if kind%2 else 'silk'
    box((x,y,height/2),(w-.12,d-.12,height),'facade',.031)
    if kind==0:
        # Narrow rhythm, recessed joints and bands of ribbon windows.
        for i in range(floors):
            z=(i+.48)*height/floors
            box((x,y,z),(w-.061,d-.064,.408),'window',.012)
            box((x,y,z+.235),(w,d,.091),hue,.012)
        for side in (-1,1):
            for i in range(1,round(w/.4)):
                dx=-w/2+w*i/round(w/.4)
                box((x+dx,y+side*(d/2-.032),height/2),(.049,.065,height),hue)
            for i in range(1,round(d/.48)):
                dy=-d/2+d*i/round(d/.48)
                box((x+side*(w/2-.032),y+dy,height/2),(.065,.061,height),hue)
    else:
        for i in range(floors):
            z=(i+.45)*height/floors
            for side in (-1,1):
                for j in range(round(w/.63)):
                    dx=w*((j+.5)/round(w/.63)-.5)
                    mat='glass' if rng.random()<.17 else 'shade'
                    box((x+dx,y+side*(d/2-.051),z),(.288,.027,.392),mat)
                for j in range(round(d/.67)):
                    dy=d*((j+.5)/round(d/.67)-.5)
                    mat='glass' if rng.random()<.13 else 'shade'
                    box((x+side*(w/2-.049),y+dy,z),(.027,.296,.395),mat)
            if kind==2:
                box((x,y,z-.27),(w+.12,d+.12,.105),hue,.013)
    box((x,y,height+.034),(w+.045,d+.045,.145),hue,.022)
    box((x,y,height+.124),(w-.218,d-.217,.059),'facade',.009)
    if kind==1 and height>3.1:
        # A shared terrace with a cylindrical roof tank on a steel stand.
        for side in (-1,1):
            for sign in (-1,1):
                box((x+side*w*.417,y+sign*d*.417,height+.5),(.057,.062,.71),'steel')
        for z in (.564,.812):
            for s in (-1,1):
                box((x+s*w*.416,y,height+z),(.04,d*.834,.034),'alum')
                box((x,y+s*d*.416,height+z),(w*.834,.04,.034),'alum')
        cyl((x,y,height+.532),.481,.817,'zinc',n=16)
        cyl((x,y,height+1.105),.651,.911,'enamel',n=16,bevel=.047)
        cyl((x,y,height+1.586),.687,.119,'silk',n=16,bevel=.036)
        for h in (.816,1.281):
            cyl((x,y,height+h),.673,.068,'steel',n=16)
        return
    if kind==2 and height>4.1:
        # Terraced crown and narrow verticals on the tallest apartment.
        for i in range(3):
            dx=w*(.84-i*.144)
            dy=d*(.85-i*.131)
            z=height+.524+i*.83
            box((x,y,z),(dx,dy,.877),'silk',.068)
            box((x,y,z+.134),(dx+.021,dy+.021,.279),'window',.049)
            box((x,y,z+.411),(dx+.12,dy+.12,.099),'stone',.018)
        for i in (-1,0,1):
            box((x+.257*i,y-d*.5,height*.523),(.082,.251,height*1.047),'stone',.008)
        cyl((x,y,height+3.279),.027,1.677,'alum',n=12)
        cyl((x,y,height+4.129),.086,.085,'signal',n=10)
        return
    box((x-.16*w,y+.09*d,height+.446),(w*.417,d*.54,.611),'enamel',.027)
    box((x-.16*w,y+.09*d,height+.733),(w*.453,d*.57,.084),hue,.012)
    for side in (-1,1):
        box((x+.234*w,y+.132*d*side,height+.277),(w*.23,d*.25,.23),'zinc',.01)
        for j in range(5):
            box((x+(.16+.039*j)*w,y+.132*d*side,height+.407),(.046,d*.237,.033),'enamel')
    if height>5.6:
        cyl((x-.213*w,y-.092*d,height+1.46),.024,1.55,'steel',n=8)
        cyl((x-.213*w,y-.092*d,height+2.05),.057,.115,'signal',n=8)


def skyline():
    box((-.79,15.239,-.044),(31.88,3.768,.09),'silk',.04)
    box((-17.46,.01,-.044),(3.39,26.57,.09),'silk',.04)
    for index,(x,w,h,k) in enumerate((
        (-14.69,2.74,4.21,1),(-11.44,3.1,5.48,0),(-8.632,2.03,7.54,2),(-5.99,2.58,4.25,1),
        (-2.788,2.76,6.36,0),(3.236,3.53,4.21,2),(6.71,2.77,2.55,1),
        (9.87,2.84,4.38,0),(12.97,2.47,2.84,1)
    )):
        building(x,15.44,w,2.932,h,k)
    for y,d,h,k in (
        (10.82,3.83,6.01,1),(7.17,2.79,3.42,2),(3.38,3.62,3.85,0),
        (-3.34,2.84,5.68,0),(-6.77,3.725,3.44,1),(-10.59,3.27,2.84,2)
    ):
        building(-17.65,y,2.612,d,h,k)
    for i in range(26):
        if i%6 in (0,1,3): tree(-15.18+1.138*i,13.643,.739,0,i%3==0)
    for i in range(20):
        if i%5 in (0,1,3): tree(-16.071,-11.76+1.213*i,.71,0,i%4==0)
    for i in range(4):
        tree(-.72+i*.541,14.34+rng.random()*2.21,.917,0,True)
        tree(-18.35+i*.53,-.43+rng.random()*.94,.93)
    # Perimeter curb and a line of street trees opposite the square.
    for i in range(29):
        box((-18.82+i*1.181,-13.72,-.061),(1.159,.84,.124),'paving',.021)
    for i in range(24):
        box((16.14,-13.53+i*1.291,-.061),(.848,1.272,.124),'paving',.021)
    for x in (-14.31,-12.88,-12.03,-5.68,-4.58,-3.51,3.26,4.66,10.19,11.46,12.46):
        tree(x,-13.714,.71)
    for y in (-11.35,-10.42,-7.12,-5.27,-2.91,2.25,3.42,5.14,9.28,11.276,12.36):
        tree(16.14,y,.784)

