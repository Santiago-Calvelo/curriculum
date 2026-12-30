"""NAVI, a native Windows project, seen at the scale of a processor."""
from random import Random
from geometry import *


def ic(x,y,w,h,high=.24):
    box((x,y,.149+high/2),(w,h,high),'carbon',.025)
    box((x,y,.155+high),(w-.122,h-.122,.012),'mask',.004)
    for j in range(6):
        for sign in (-1,1):
            box((x+w*.55*sign,y+h*(j-2.5)*.144,.195),(w*.178,.049,.069),'alum',.005)
    cyl((x-.286*w,y-.29*h,.169+high),.054,.015,'steel',n=14)


def capacitor(x,y,h):
    cyl((x,y,h/2+.14),.157,h,'steel',n=14,bevel=.012)
    cyl((x,y,h+.142),.149,.035,'alum',n=14,bevel=.008)
    for i in (-1,1):
        box((x,y,h+.164),(.24,.012,.006),'steel',0,(0,0,i*.785))


def processor(x,y):
    box((x,y,.296),(4.16,4.16,.275),'tar',.035)
    box((x,y,.432),(3.993,3.993,.133),'alum',.021)
    box((x,y,.535),(3.484,3.484,.146),'fire',.031)
    for side in [-1,1]:
        for i in range(24):
            ofs=(i-11.5)*.149
            box((x+ofs,y+side*2.118,.237),(.061,.309,.073),'trace',.005)
            box((x+side*2.118,y+ofs,.237),(.309,.061,.073),'trace',.005)
        for k in (-1,1):
            xx=x+1.824*k
            yy=y+1.813*side
            cyl((xx,yy,.53),.127,.09,'steel',n=14)
            cyl((xx,yy,.581),.063,.019,'black',n=6)
    box((x,y,.705),(3.262,3.261,.273),'steel',.05)
    box((x,y,.881),(3.139,3.14,.14),'alum',.04)
    for i in range(18):
        box((x+(i-8.5)*.166,y,1.13),(.069,3.06,.414),'alum',.017)
    # Three copper heat pipes penetrate the heat sink.
    for i in range(3):
        yy=y-.997+i*.384
        pipe([(x-1.617,yy,.751),(x-1.949,yy,.751),
              (x-1.949,yy,1.265),(x+1.935,yy,1.265),
              (x+1.935,yy,.751),(x+1.617,yy,.751)],.093,'signal',.269,16)


def desktop():
    group('03_Desktop')
    rng=Random(288)
    box((0,0,.053),(10.872,7.771,.178),'mask',.034)
    box((0,0,.141),(10.757,7.679,.026),'carbon',.006)
    # Parallel signal traces under the components.
    for i in range(19):
        y=-1.72+i*.173
        for s in [-1,1]:
            x=-.94+s*1.98
            p=x+s*(.16+.031*i)
            end=y+(.579 if i>8 else -.579)
            pipe([(x,y,.152),(p,y,.152),(p+s*.521,end,.152),
                  (p+s*1.76,end,.152)],.016,'trace',.091,6,3)
            cyl((p+s*1.76,end,.155),.058,.011,'trace',n=10)
    for i in range(24):
        x=-2.908+.166*i
        for s in [-1,1]:
            y=2*s
            sign=-1 if i<12 else 1
            end=x+.781*sign
            pipe([(x,y,.152),(x,y*1.13,.152),(end,y*1.481,.152),
                  (end,y*1.699,.152)],.016,'trace',.081,6,3)
    processor(-.937,-.038)
    # DIMMs and carrier sockets.
    for k in range(4):
        x=1.894+k*.491
        box((x,.362,.338),(.242,5.145,.362),'black',.018)
        box((x,.362,.927),(.114,4.973,1.271),'mask',.01)
        for s in (-1,1):
            box((x,.362+2.547*s,.527),(.22,.155,.622),'enamel',.014)
        for i in range(8):
            y=-1.811+.623*i
            box((x+.068,y,.985),(.091,.53,.78),'tar',.014)
            box((x+.107,y,1.395),(.019,.188,.015),'cement')
        box((x,.362,1.545),(.181,5.009,.161),'signal' if k==0 else 'alum',.023)
    # I/O and power.
    for i in range(7):
        y=-2.95+i*.958
        box((-4.957,y,.608),(.963,.856,.911),'alum',.033)
        for dz in (-.187,.187):
            box((-5.449,y,.62+dz),(.061,.558,.239),'tar')
            box((-5.482,y,.62+dz),(.015,.485,.064),'zinc')
    for i in range(11):
        capacitor(-4.025,-2.46+i*.499,.53+rng.random()*.18)
    for i in range(10):
        x=-3.467+i*.454
        box((x,-3.381,.282),(.389,.484,.239),'steel',.021)
        box((x,-3.381,.409),(.325,.413,.024),'zinc',.009)
    for i in range(6):
        ic(-3.6+i*.869,3.195,.67,.935,.303)
    for i in range(4):
        ic(4.59,2.922-i*1.195,1.041,.991)
    for i in range(18):
        x=-3.739+i*.296
        for k in (-1,1):
            box((x,2.543*k,.219),(.185,.146,.128),'steel',.009)
    # Raised edge heat sinks.
    for x in (1.799,2.92,4.061):
        box((x,-3.15,.244),(.994,1.19,.181),'steel',.019)
        for i in range(8):
            box((x+(i-3.5)*.12,-3.15,.624),(.067,1.129,.639),'alum',.012)
    box((4.964,-2.489,.49),(.649,1.237,.68),'steel',.038)
    for j in range(3):
        cyl((5.247,-2.82+.34*j,.519),.169,.296,'tar',0,n=18)
    box((.821,-3.184,.32),(.533,.741,.339),'zinc',.017)
    for x in (-5.1,5.133):
        for y in (-3.53,3.508):
            cyl((x,y,.215),.184,.122,'alum',n=20,bevel=.008)
            cyl((x,y,.285),.081,.019,'steel',n=6)

