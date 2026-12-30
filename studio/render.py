"""Lighting, Cycles settings and camera helpers shared by the render scripts."""
import sys
from pathlib import Path
from math import sin,cos,radians
import bpy
from mathutils import Vector

STUDIO=Path(__file__).resolve().parent
sys.path.insert(0,str(STUDIO))
import geometry as g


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
    """Lit windows and lamps that travel with each block."""
    for name,tint,strength in (('glass',(1,.62,.27),1.25),('signal',(1,.11,.006),.62),('trace',(1,.2,.02),.9)):
        shader=g.materials[name].node_tree.nodes.get('Principled BSDF')
        shader.inputs['Emission Color'].default_value=(*tint,1)
        shader.inputs['Emission Strength'].default_value=strength
    for site,loc,size,energy in (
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
        ob.parent=g.groups[site]
        ob.location=loc
        bpy.context.scene.collection.objects.link(ob)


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
