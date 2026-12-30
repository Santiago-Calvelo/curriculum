"""Render original assets in a fresh, background Blender process."""
import argparse
import sys
from time import monotonic
from pathlib import Path
from math import sin,cos,radians,pi
import bpy
from mathutils import Vector

STUDIO=Path(__file__).resolve().parent
ROOT=STUDIO.parent
sys.path.insert(0,str(STUDIO))
import geometry as g
import model


def lighting(scene, night=False):
    world = scene.world = bpy.data.worlds.new("Softbox")
    nodes,links=world.node_tree.nodes, world.node_tree.links
    node=nodes.get('Background')
    node.inputs[0].default_value=(.94,.963,1,1)
    node.inputs[1].default_value=.38
    path=nodes.new('ShaderNodeLightPath')
    mix=nodes.new('ShaderNodeMixShader')
    white=nodes.new('ShaderNodeBackground')
    white.inputs[0].default_value=(1,1,1,1)
    white.inputs[1].default_value=15.0
    links.new(path.outputs['Is Camera Ray'],mix.inputs[0])
    links.new(node.outputs[0],mix.inputs[1])
    links.new(white.outputs[0],mix.inputs[2])
    links.new(mix.outputs[0],nodes.get('World Output').inputs[0])
    for label, loc, power, size, color in [
        ('North light',(-9,-10,18),2090,8,(1,.967,.924)),
        ('Rim',(5,10,16),1370,7,(.958,.975,1)),
        ('Fill',(8,-4,8),320,9,(.97,.98,1)),
    ]:
        key=bpy.data.lights.new(label,'AREA')
        key.energy=power
        key.shape='DISK'
        key.size=size
        key.color=color
        ob=bpy.data.objects.new(label,key)
        scene.collection.objects.link(ob)
        ob.location=loc
        ob.rotation_euler=(Vector((0,0,4))-ob.location).to_track_quat('-Z','Y').to_euler()
        if night:
            # Moonlight. The page screens this plate over dark paper, so the sky is black.
            key.energy*=NIGHT_KEYS[label]
            key.color=(.77,.86,1)
    if night:
        node.inputs[0].default_value=(.5,.62,.86,1)
        node.inputs[1].default_value=.13
        white.inputs[1].default_value=0
    scene.view_settings.view_transform='Khronos PBR Neutral'


NIGHT_KEYS={'North light':.13,'Rim':.5,'Fill':.22}


def night_lights():
    """Lit windows and lamps that travel with each floor."""
    for name,tint,strength in (('glass',(1,.62,.27),1.25),('signal',(1,.11,.006),.62),('trace',(1,.2,.02),.9)):
        shader=g.materials[name].node_tree.nodes.get('Principled BSDF')
        shader.inputs['Emission Color'].default_value=(*tint,1)
        shader.inputs['Emission Strength'].default_value=strength
    for floor,loc,size,energy in (
        ('01_Factory',(-1.6,-.3,1.98),(6,3.6),95),
        ('01_Factory',(-1.6,-3.2,2.5),(6,.5),26),
        ('02_Venue',(-.2,-.6,3.05),(5,4),120),
        ('02_Venue',(-4.1,-3.1,2.2),(2,.6),18),
        ('03_Desktop',(-.9,-.2,3.4),(5,5),95),
        ('03_Desktop',(3.4,-3.2,2.2),(3,2),45),
    ):
        lamp=bpy.data.lights.new('Night lamp','AREA')
        lamp.shape='RECTANGLE'
        lamp.size,lamp.size_y=size
        lamp.energy=energy
        lamp.color=(1,.74,.48)
        ob=bpy.data.objects.new(lamp.name,lamp)
        ob.parent=g.groups[floor]
        ob.location=loc
        bpy.context.scene.collection.objects.link(ob)


def underlights(scene):
    for i,name in enumerate(model.FLOORS[:2]):
        lamp=bpy.data.lights.new('Recessed light','AREA')
        lamp.shape='RECTANGLE'
        lamp.size=9
        lamp.size_y=5
        lamp.energy=(88,112)[i]
        lamp.color=(.96,.98,1)
        ob=bpy.data.objects.new(lamp.name,lamp)
        ob.parent=g.groups[name]
        ob.location=(0,-.74,-.61)
        scene.collection.objects.link(ob)


def setup(scene,args):
    render=scene.render
    render.engine='CYCLES'
    scene.cycles.samples=args.samples
    scene.cycles.max_bounces=4
    scene.cycles.diffuse_bounces=2
    scene.cycles.glossy_bounces=2
    scene.cycles.use_denoising=True
    scene.cycles.use_animated_seed=False
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.adaptive_threshold=.042
    render.resolution_percentage=100
    render.resolution_x=render.resolution_y=args.size
    if args.mobile:
        # Portrait plate between the heading and the actions of the mobile layout.
        render.resolution_y=round(args.size*13/12)
    render.film_transparent=False
    render.use_persistent_data=True
    render.image_settings.file_format='PNG'
    render.image_settings.color_mode='RGB'
    render.image_settings.compression=16
    prefs=bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type='OPTIX'
        prefs.get_devices()
        if any(d.type=='OPTIX' for d in prefs.devices):
            for dev in prefs.devices:
                dev.use=dev.type=='OPTIX'
            scene.cycles.device='GPU'
            scene.cycles.denoiser='OPTIX'
    except TypeError:
        pass
    lighting(scene,args.night)
    cam=bpy.data.cameras.new('Architectural camera')
    cam.type='ORTHO'
    camera=bpy.data.objects.new(cam.name,cam)
    scene.collection.objects.link(camera)
    scene.camera=camera


def frame_camera(cam, center, angle, height, width):
    yaw,pitch=map(radians,(angle,height))
    delta=Vector((cos(pitch)*sin(yaw),-cos(pitch)*cos(yaw),sin(pitch)))
    cam.location=Vector(center)+delta*40
    cam.rotation_euler=(-delta).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=width


def mix(a,b,x):
    return a*(1-x)+b*x


def ease(x):
    u=max(0,min(1,x))
    return u*u*(3-2*u)


def animate(scene, frame, mobile=False):
    # One uninterrupted camera path. Landings are shared by successive legs.
    t=frame/64
    leg=min(2,int(t))
    u=ease(t-leg)
    def track(values):
        return mix(values[leg],values[leg+1],u)
    x=track([.23,0,0,-.08])
    z=track([4.73,8.59,4.45,.38])
    yaw=track([35,24,-19,38])+sin(u*pi)*(3,-2,0)[leg]
    pitch=track([24,28,29,45])-sin(u*pi)*(5,7,11)[leg]
    width=track([16.91,14.84,14.58,15.54])-sin(u*pi)*(1,1.48,1.15)[leg]
    if mobile:
        pitch=track([21,23,23,38])-sin(u*pi)*(4,5,8)[leg]
        width=(track([16.15,14.47,14.24,15.1])-sin(u*pi)*(.87,1.56,1.08)[leg])*13/12
    frame_camera(scene.camera,(x,0,z),yaw,pitch,width)
    withdrawn=ease((frame-1)/22)
    if animate.last!=withdrawn:
        model.retract(withdrawn)
        animate.last=withdrawn
    # Open the gap only after the umbilicals have cleared their sockets.
    for i,name in enumerate(model.FLOORS):
        offset=(1 if leg>i else -1)*ease(abs(leg-1+u-i))**3*10.2
        if leg==0:
            offset=0 if i==0 else -ease((frame-22)/42)*10.2
        if leg==2 and i<2:
            offset+=ease((u-.44)/.56)*7.48
        g.groups[name].location.z=model.HEIGHTS[i]+offset
    bpy.context.view_layer.update()


animate.last=0


def main(args):
    scene=g.clear()
    setup(scene,args)
    model.build()
    underlights(scene)
    if args.night:
        night_lights()
    out=ROOT/'tmp'/'renders'/args.name
    out.mkdir(parents=True,exist_ok=True)
    frames=map(int,args.frames.split(',')) if args.frames else range(args.start,args.end+1,args.step)
    for i in frames:
        if i>3*args.leg or i<0:
            raise ValueError('Frame outside the camera path')
        target=out/f'{i:03}.png'
        if args.resume and target.exists():
            continue
        start=monotonic()
        animate(scene,i*64/args.leg,args.mobile)
        scene.render.filepath=str(target)
        bpy.ops.render.render(write_still=True)
        print(f'Frame {i} rendered in {monotonic()-start:.2f} s.',flush=True)
    if args.save:
        animate(scene,0)
        scene.render.filepath='//frame-'
        bpy.ops.wm.save_as_mainfile(filepath=str(STUDIO/'Calvelo.blend'),compress=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--size',type=int,default=950)
    parser.add_argument('--samples',type=int,default=8)
    parser.add_argument('--name',default='study')
    parser.add_argument('--mobile',action='store_true')
    parser.add_argument('--night',action='store_true')
    parser.add_argument('--save',action='store_true')
    parser.add_argument('--resume',action='store_true')
    parser.add_argument('--leg',type=int,default=90,help='frames per ride')
    parser.add_argument('--frames')
    parser.add_argument('--start',type=int,default=0)
    parser.add_argument('--end',type=int,default=0)
    parser.add_argument('--step',type=int,default=1)
    main(parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []))

