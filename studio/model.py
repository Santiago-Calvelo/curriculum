"""The three floors of the model are authored in local coordinates."""
from geometry import *
from factory import factory
from venue import venue
from desktop import desktop

FLOORS = ('01_Factory','02_Venue','03_Desktop')
HEIGHTS = (7.56,3.60,0)


def platform(name, floor):
    group(name)
    box((0,0,-.189),(11.22,8.1,.38),'chalk',.046)
    box((0,0,-.42),(10.95,7.84,.13),'steel',.024)
    box((0,0,-.51),(11.15,8.03,.115),'enamel',.027)
    for s in (-1,1):
        for i in range(14):
            x=-5.19+i*.798
            box((x,s*4.05,-.18),(.016,.012,.33),'zinc')
            for dx in (-.345,.345):
                cyl((x+dx,s*4.063,-.18),.022,.018,'steel',1,8)
        for i in range(10):
            y=-3.63+i*.808
            box((s*5.61,y,-.18),(.012,.016,.33),'zinc')
        for i in range(3):
            x=3.17+.14*i
            box((x,s*4.065,-.189),(.085,.018,.25),'fire',0,(0,.27,0))
    for i in range(21):
        box((-4.03+i*.102,-4.066,-.187),(.056,.018,.144),'steel')
    for i in range(13):
        box((5.612,1.5+.122*i,-.187),(.021,.065,.164),'steel')
    for x in (-4.88,4.88):
        for y in (-3.31,3.31):
            cyl((x,y,-.585),.38,.099,'steel',n=32,bevel=.02)
            cyl((x,y,-.68),.248,.128,'alum',n=32,bevel=.017)
            cyl((x,y,-.761),.188,.057,'carbon',n=32,bevel=.013)


def harness(floor,base,top,withdraw=0,hardware=False):
    """Removable service loops at the right of both slabs."""
    name='Bus_'+str(floor)
    for i in range(3):
        y=-.86+i*.34 if floor==1 else -2.82+i*.34
        z=top-.265
        a=6.48+.047*i
        group(name)
        pipe([(5.34,y,z),(a,y,z),(a,y,base+.52),(4.8,y,base+.52)],.137,'fire',.465,24,withdraw=withdraw)
        for dz in (1.29,1.86):
            if withdraw < .01:
                cyl((a,y,base+dz),.15,.058,'copper',n=24)
        if hardware:
            for index,xx,zz in ((floor-1,5.64,-.265),(floor,5.46,.52)):
                group(FLOORS[index])
                cyl((xx,y,zz),.165,.223,'steel',0,24,.009)
                cyl((xx+.112,y,zz),.162,.048,'alum',0,24,.007)
                cyl((xx+.147,y,zz),.131,.025,'tar',0,24)
    for i in range(2):
        x=-3.22+i*.225 if floor==1 else .72+i*.225
        yy=-4.65
        group(name)
        pipe([(x,-3.98,top-.197),(x,yy,top-.197),(x,yy,base+.25),(x,-3.06,base+.25)],
             .088,'zinc' if i else 'signal',.315,16,withdraw=withdraw)
        if hardware:
            for index,yy,zz in ((floor-1,-4.105,-.197),(floor,-3.42,.25)):
                group(FLOORS[index])
                cyl((x,yy,zz),.113,.134,'steel',1,16,.007)
                cyl((x,yy-.073,zz),.087,.018,'tar',1,16)


def retract(withdraw):
    for floor in (1,2):
        bus=groups['Bus_'+str(floor)]
        for ob in list(bus.children):
            mesh=ob.data
            bpy.data.objects.remove(ob,do_unlink=True)
            bpy.data.meshes.remove(mesh)
        harness(floor,HEIGHTS[floor],HEIGHTS[floor-1],withdraw=withdraw)
    finish()


def build():
    palette()
    for floor,(name,z) in enumerate(zip(FLOORS,HEIGHTS)):
        platform(name,floor)
        groups[name].location.z=z
    factory()
    venue()
    desktop()
    for floor in (1,2):
        harness(floor,HEIGHTS[floor],HEIGHTS[floor-1],hardware=True)
    finish()

