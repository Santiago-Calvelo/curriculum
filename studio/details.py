"""Three close-ups for the project notes, shot in the city model."""
import argparse
import sys
from math import radians, cos, sin
from pathlib import Path

import bpy
from mathutils import Vector

STUDIO = Path(__file__).resolve().parent
sys.path.insert(0, str(STUDIO))
import geometry as g
import city
import render

# name, focus in local coordinates, azimuth, elevation, lens-to-subject,
# focal length, aperture. A small f-number at life scale models a tilt-shift
# photograph of a miniature. Depth of field is traced in Cycles.
SHOTS = (
    ('cearca', (-1.62, -3.0, .94), 38, 19, 8.4, 85, .25),
    ('sage', (-.20, -1.82, .62), -15, 32, 8.8, 82, .23),
    ('navi', (-.19, -.97, 1.04), -34, 46, 8.8, 81, .22)
)

ROOF = 1.472  # as in city.lab


def main(args):
    scene = g.clear()
    render.setup(scene, args)
    scene.cycles.adaptive_threshold = .012
    city.build()
    if args.night:
        render.night_lights()
    # The board forms the roof of the lab, so its lamps rise with it.
    for ob in g.groups['03_Desktop'].children:
        if ob.type == 'LIGHT':
            ob.location.z += ROOF
    camera = scene.camera
    camera.data.type = 'PERSP'
    camera.data.dof.use_dof = True
    camera.data.dof.aperture_blades = 7
    scene.render.resolution_y = int(args.size * 1.25)
    folder = STUDIO.parent / 'tmp' / 'renders' / ('details-night' if args.night else 'details')
    folder.mkdir(parents=True, exist_ok=True)
    for i, (name, focus, yaw, pitch, distance, lens, aperture) in enumerate(SHOTS):
        if args.shot and args.shot != name:
            continue
        for key, group in g.groups.items():
            for obj in group.children:
                obj.hide_render = key != city.SITES[i]
        center = Vector(focus)
        # Shoot each block at the origin, under the studio lights.
        g.groups[city.SITES[i]].location = (0, 0, 0)
        if name == 'navi':
            center.z += ROOF
        yaw, pitch = radians(yaw), radians(pitch)
        delta = Vector((cos(pitch) * sin(yaw), -cos(pitch) * cos(yaw), sin(pitch)))
        camera.location = center + delta * distance
        camera.rotation_euler = (-delta).to_track_quat('-Z','Y').to_euler()
        camera.data.lens = lens
        camera.data.dof.focus_distance = distance
        camera.data.dof.aperture_fstop = aperture
        scene.render.filepath = str(folder / (name + '.png'))
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--shot', choices=[s[0] for s in SHOTS])
    parser.add_argument('--size', type=int, default=1280)
    parser.add_argument('--samples', type=int, default=80)
    parser.add_argument('--night', action='store_true')
    main(parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []))

