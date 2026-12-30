"""Geometry shared by the rendered Scroll World tour and the interactive model.
Run inside Blender. Only built-in modules are used.
"""
import math
from collections import defaultdict
from math import sin, cos, pi, radians
import bpy
from mathutils import Vector, Euler, Matrix

scene = bpy.context.scene
groups = {}
batches = defaultdict(lambda: [[], [], []])
current = 'Main'
materials = {}


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global scene
    scene = bpy.context.scene
    return scene


def group(name):
    global current
    current = name
    if name not in groups:
        groups[name] = bpy.data.objects.new(name, None)
        scene.collection.objects.link(groups[name])
    return groups[name]


def rgb(s):
    return tuple(((int(s[k:k+2], 16) / 255 + .055) / 1.055) ** 2.4 for k in (0, 2, 4))


def material(name, tint, metal=0, roughness=.46, grain=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color = (*rgb(tint), 1)
    m.metallic = metal
    m.roughness = roughness
    materials[name] = m
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = m.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    if grain:
        coords = nodes.new('ShaderNodeTexCoord')
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 65.0
        noise.inputs['Detail'].default_value = 2.0
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = grain
        bump.inputs['Distance'].default_value = .008
        links.new(coords.outputs['Object'], noise.inputs['Vector'])
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    return name


def palette():
    material('chalk','f5f6f5',0,.42,.16)
    material('enamel','e2e5e6',.24,.31)
    material('cement','c9cccb',.06,.61,.40)
    material('zinc','a3a8ab',.53,.32)
    material('alum','d2d6d8',.72,.24)
    material('steel','687078',.72,.31)
    material('carbon','282d32',.27,.34)
    material('tar','181c23',.10,.56)
    material('black','101318',.05,.46)
    material('glass','41494f',.67,.21)
    material('fire','ff4904',.08,.31)
    material('signal','fe5c0e',.1,.28)
    material('copper','b5360c',.38,.35)
    material('mask','3e4548',.33,.50)
    material('trace','949fa0',.80,.37)
    material('snow','ffffff',.06,.24)


def add(verts, faces, mat, bevel=0, smooth=False):
    v,f,s = batches[current,mat,bevel]
    n = len(v)
    v.extend(verts)
    f.extend(tuple(i+n for i in face) for face in faces)
    if smooth is True:
        s.extend([True] * len(faces))
    elif smooth:
        s.extend(smooth)
    else:
        s.extend([False] * len(faces))


CUBE = [(-1,-1,-1),(-1,1,-1),(1,1,-1),(1,-1,-1),
        (-1,-1,1),(-1,1,1),(1,1,1),(1,-1,1)]
CUBE_FACES = [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]


def box(pos, dims, mat='enamel', bevel=0, rot=None):
    x,y,z = pos
    a,b,c = [d*.5 for d in dims]
    if rot is None:
        verts = [(x+i*a, y+j*b, z+k*c) for i,j,k in CUBE]
    else:
        R = Euler(rot).to_matrix() if type(rot) is tuple else rot
        verts = [R @ Vector((i*a,j*b,k*c)) + Vector(pos) for i,j,k in CUBE]
    add(verts,CUBE_FACES,mat,bevel)


def bar(p,q,w,mat='enamel',h=None,bevel=0):
    v = Vector(q) - Vector(p)
    box((Vector(p) + Vector(q)) * .5, (w,h or w,v.length),mat,bevel,
        v.to_track_quat('Z','Y').to_matrix())


def rod(p,q,r,mat='alum',n=14,r2=None,bevel=0):
    """Solid of revolution with optional taper."""
    v = Vector(q) - Vector(p)
    if v.length < .00001:
        return
    R = v.to_track_quat('Z','Y').to_matrix()
    ring = [R @ Vector((cos(i*2*pi/n),sin(i*2*pi/n),0)) for i in range(n)]
    verts = [Vector(p)+a*r for a in ring] + [Vector(q)+a*(r2 or r) for a in ring]
    faces = [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    faces.extend([tuple(reversed(range(n))),tuple(range(n,2*n))])
    add(verts,faces,mat,bevel,[True]*n+[False,False])


def cyl(pos, radius, length, mat='alum', axis=2, n=20, bevel=0):
    p,q = list(pos), list(pos)
    p[axis] -= length/2
    q[axis] += length/2
    rod(p,q,radius,mat,n,bevel=bevel)


def elbow_path(points, fillet, seg=9):
    points = list(map(Vector,points))
    path = [points[0]]
    for a,b,c in zip(points,points[1:],points[2:]):
        u,v = a-b,c-b
        d = min(fillet, u.length*.48, v.length*.48)
        p,q = b+u.normalized()*d, b+v.normalized()*d
        for j in range(seg+1):
            t = j/seg
            path.append((1-t)**2*p+2*(1-t)*t*b+t*t*q)
    return path + [points[-1]]


def pipe(points,r=.05,mat='fire',radius=.22,n=14,seg=9,withdraw=0):
    path = elbow_path(points,radius,seg)
    if withdraw:
        remaining = sum((b-a).length for a,b in zip(path,path[1:])) * withdraw
        if withdraw >= .9999:
            return
        while len(path)>1:
            delta = path[1]-path[0]
            if remaining < delta.length-.00001:
                path[0]=path[0]+delta.normalized()*remaining
                break
            remaining-=delta.length
            path.pop(0)
    verts,faces = [],[]
    normal = (path[1]-path[0]).orthogonal().normalized()
    for i,p in enumerate(path):
        a = path[max(i-1,0)]
        b = path[min(i+1,len(path)-1)]
        d = b-a
        if i and i<len(path)-1:
            d = (p-a).normalized()+(b-p).normalized()
        d.normalize()
        right = d.cross(normal).normalized()
        normal = right.cross(d).normalized()
        for j in range(n):
            theta=2*pi*j/n
            verts.append(p + r*(cos(theta)*normal+sin(theta)*right))
            k = i*n+j
            k2 = i*n+(j+1)%n
            if i:
                faces.append((k-n,k2-n,k2,k))
    last=len(verts)-n
    faces.extend([tuple(reversed(range(n))),tuple(range(last,last+n))])
    add(verts,faces,mat,0,[True]*(len(faces)-2)+[False]*2)


def ring(c,r,wire,mat='alum',axis=2,n=36,sides=6):
    verts,faces=[],[]
    for i in range(n):
        alpha=2*pi*i/n
        for j in range(sides):
            beta=2*pi*j/sides
            pos=list(c)
            pos[axis]+=wire*sin(beta)
            pos[(axis+1)%3]+=(r+wire*cos(beta))*cos(alpha)
            pos[(axis+2)%3]+=(r+wire*cos(beta))*sin(alpha)
            verts.append(pos)
            k=i*sides+j
            kn=i*sides+(j+1)%sides
            faces.append((k,(k+sides)%(n*sides),(kn+sides)%(n*sides),kn))
    add(verts,faces,mat,0,True)


def stairs(pos,run,rise,width,count,mat='enamel',handrail='zinc'):
    x,y,z=pos
    d,h=run/count,rise/count
    for i in range(count):
        box((x,y+(i+.5)*d,z+(i+1)*h-.026),(width,abs(d)+.012,.054),mat,.006)
    for sign in (-1,1):
        xx=x+sign*(width/2-.03)
        bar((xx,y,z-.04),(xx,y+run,z+rise-.04),.075,'steel')
        for i in range(0,count+1,max(1,count//4)):
            rod((xx,y+i*d,z+i*h),(xx,y+i*d,z+i*h+.59),.019,handrail)
        for dz in (.36,.59):
            rod((xx,y,z+dz),(xx,y+run,z+rise+dz),.019,handrail)


def railing(p,q,mat='zinc',height=.57,spacing=.94):
    a,b = Vector(p), Vector(q)
    count = max(1,round((b-a).length/spacing))
    for i in range(count+1):
        v = a.lerp(b,i/count)
        rod(v,v+Vector((0,0,height)),.018,mat,10)
        box(v,(.075,.075,.04),mat)
    for h in (height*.5,height):
        dz = Vector((0,0,h))
        rod(a+dz,b+dz,.018,mat,10)


def finish():
    for (name,mat,amount),(verts,faces,smooth) in batches.items():
        label = name+' / '+mat
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(verts, [], faces)
        mesh.update()
        mesh.materials.append(materials[mat])
        mesh.polygons.foreach_set('use_smooth', smooth)
        obj = bpy.data.objects.new(label,mesh)
        scene.collection.objects.link(obj)
        obj.parent = groups[name]
        if amount:
            mod = obj.modifiers.new('Machined edges','BEVEL')
            mod.width,mod.segments = amount, (3 if amount>.012 else 2)
            mod.limit_method='ANGLE'
            mod.angle_limit=.6
            mod.harden_normals=True
            mod.use_clamp_overlap=False
            obj.modifiers.new('Planar normals','WEIGHTED_NORMAL')
    batches.clear()
    bpy.context.view_layer.update()

