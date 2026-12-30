"""Render the continuous tour of the project's miniature city in Cycles."""
from pathlib import Path
from math import sin,cos,pi,radians
import sys
import argparse
from time import monotonic
import bpy
from mathutils import Vector

STUDIO = Path(__file__).resolve().parent
ROOT = STUDIO.parent
sys.path.insert(0,str(STUDIO))
import geometry as g
import city
import render

# Center, heading, elevation, span. Buildings keep their positions on
# the street grid. The turn between the two close-ups goes over the intersection.
STOPS=(
    (-1.42,1.48,2.14,36,38,50.76),
    (-7.35,6.1,1.94,25,34,18.46),
    (7.35,6.1,1.09,-18,31,17.72),
    (-7.35,-6.1,1.88,32,38,18.54)
)


def light(scene,night):
    # Larger area sources for this 36-unit-wide set.
    for ob in list(scene.objects):
        if ob.type!='LIGHT': continue
        ob.location*=2.35
        ob.rotation_euler=(Vector((0,0,1.52))-ob.location).to_track_quat('-Z','Y').to_euler()
        ob.data.energy*=5.3
        ob.data.size*=1.41
    if not night:
        return
    render.night_lights()
    for name,tint,power in (('lamp',(1,.64,.34),3.4),('window',(.45,.61,.88),.105)):
        shader=g.materials[name].node_tree.nodes.get('Principled BSDF')
        shader.inputs['Emission Color'].default_value=(*tint,1)
        shader.inputs['Emission Strength'].default_value=power
    for ob in g.groups['03_Desktop'].children:
        if ob.type=='LIGHT': ob.location.z+=1.69
    for x,y,z,power,size in ((-7.36,6.1,5.49,96,1.41),(10.93,5.48,4.25,65,1.16),
             (-4.281,-6.1,6.55,53,1.324),(7.35,-6.1,6.87,167,.73),
             (8.71,-7.7,1.39,89,.46),(6.29,-7.77,1.18,74,.387),
             (0,0,2.69,55,2.0),(-8.91,-.53,2.12,44,1.52),(5.34,-.36,2.25,52,1.61),
             (.474,6.42,2.33,36,1.35),(-.373,-8.419,2.19,41,1.317),
             (-8.53,-12.61,2.18,47,1.583),(7.915,-12.38,2.21,54,1.629),
             (14.51,6.114,2.5,56,1.754),(14.376,-6.49,2.51,55,1.41)):
        data=bpy.data.lights.new('Urban lights','POINT')
        data.energy=power
        data.color=(1,.634,.337)
        data.shadow_soft_size=size
        ob=bpy.data.objects.new('Avenue / light',data)
        ob.location=(x,y,z)
        scene.collection.objects.link(ob)


def compositor(scene,night):
    """One RGB matte keeps the chosen parcel printed at full contrast."""
    aov=bpy.context.view_layer.aovs.add()
    aov.name='Blocks'
    aov.type='COLOR'
    for i,name in enumerate((*city.SITES,city.DISTRICT)):
        for ob in g.groups[name].children:
            ob.color=tuple(float(k==i) for k in range(3))+(1.,)
    for mat in g.materials.values():
        tree=mat.node_tree
        info=tree.nodes.new('ShaderNodeObjectInfo')
        out=tree.nodes.new('ShaderNodeOutputAOV')
        out.aov_name='Blocks'
        tree.links.new(info.outputs['Color'],out.inputs['Color'])
    comp=bpy.data.node_groups.new('Isolate a block','CompositorNodeTree')
    scene.compositing_node_group=comp
    comp.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    node,link=comp.nodes.new,comp.links.new
    raw=node('CompositorNodeRLayers')
    separate=node('CompositorNodeSeparateColor')
    link(raw.outputs['Blocks'],separate.inputs[0])
    controls=[]
    factor=None
    for i in range(3):
        inv=node('ShaderNodeMath')
        inv.operation='SUBTRACT'
        inv.inputs[0].default_value=1.
        link(separate.outputs[i],inv.inputs[1])
        gain=node('ShaderNodeMath')
        gain.operation='MULTIPLY'
        link(inv.outputs[0],gain.inputs[0])
        controls.append(gain.inputs[1])
        if factor is None:
            factor=gain.outputs[0]
        else:
            add=node('ShaderNodeMath')
            add.operation='ADD'
            link(factor,add.inputs[0])
            link(gain.outputs[0],add.inputs[1])
            factor=add.outputs[0]
    mix=node('ShaderNodeMix')
    mix.data_type='RGBA'
    link(factor,mix.inputs[0])
    link(raw.outputs['Image'],mix.inputs[6])
    mix.inputs[7].default_value=(0.,0.,0.,1.) if night else (1.06,1.06,1.06,1.)
    output=node('NodeGroupOutput')
    link(mix.outputs[2],output.inputs['Image'])
    return controls


def highlight(controls,night,frame,leg):
    for i,control in enumerate(controls):
        u=abs(frame/leg-i-1)
        control.default_value=(.915 if night else .737)*render.ease(1-u/.48)


def drive(scene,frame,leg):
    current=min(int(frame/leg),len(STOPS)-2)
    t=render.ease(frame/leg-current)
    middle=sin(pi*t)
    start,end=STOPS[current],STOPS[current+1]
    x,y,z,yaw,pitch,width=[render.mix(a,b,t) for a,b in zip(start,end)]
    y-=middle*(1.26,2.91,1.72)[current]
    x+=middle*(1.28,.32,2.43)[current]
    pitch+=middle*(2.81,15.63,13.42)[current]
    width+=middle*(.91,7.83,11.421)[current]
    # Lift the inspected model out of the streets by its mounting plate.
    # The camera rises with it, revealing the full front facade.
    for j,amount in enumerate((3.61,2.46,1.12)):
        lift=amount*render.ease(1-abs(frame/leg-j-1)/.44)
        g.groups[city.SITES[j]].location.z=lift
        z+=lift
    render.frame_camera(scene.camera,(x,y,z),yaw,pitch,width)
    bpy.context.view_layer.update()


def main(args):
    scene=g.clear()
    render.setup(scene,args)
    city.build()
    light(scene,args.night)
    controls=compositor(scene,args.night)
    out=ROOT/'tmp'/'renders'/args.name
    out.mkdir(parents=True,exist_ok=True)
    frames=map(int,args.frames.split(',')) if args.frames else range(args.start,args.end+1,args.step)
    for i in frames:
        if i>3*args.leg or i<0:
            raise ValueError('Frame outside the camera path')
        target=out/f'{i:03}.png'
        if args.resume and target.exists(): continue
        then=monotonic()
        drive(scene,i,args.leg)
        highlight(controls,args.night,i,args.leg)
        scene.render.filepath=str(target)
        bpy.ops.render.render(write_still=True)
        print(f'Frame {i} rendered in {monotonic()-then:.2f} s.',flush=True)
    if args.save:
        drive(scene,0,args.leg)
        highlight(controls,args.night,0,args.leg)
        scene.render.filepath='//frame-'
        bpy.ops.wm.save_as_mainfile(filepath=str(STUDIO/'Ciudad.blend'),compress=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--name',default='city')
    parser.add_argument('--night',action='store_true')
    parser.add_argument('--size',type=int,default=1200)
    parser.add_argument('--samples',type=int,default=16)
    parser.add_argument('--frames')
    parser.add_argument('--start',type=int,default=0)
    parser.add_argument('--end',type=int,default=0)
    parser.add_argument('--step',type=int,default=1)
    parser.add_argument('--leg',type=int,default=90)
    parser.add_argument('--resume',action='store_true')
    parser.add_argument('--save',action='store_true')
    main(parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []))

