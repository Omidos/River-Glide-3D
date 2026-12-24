"""Asset-only render, not an in-game screenshot."""
import bpy, math
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for c in bpy.data.collections:
 if c.name.startswith('COL_'):c.hide_render=c.name!='COL_Aircraft'
scene=bpy.context.scene
bpy.ops.object.camera_add(location=(6,-8,6));cam=bpy.context.object;aim(cam,(0,0,.1));cam.data.type='ORTHO';cam.data.ortho_scale=6.9;scene.camera=cam
for name,loc,power,color,size in [('key',(2,1,7),1100,(1,.84,.68),5),('fill',(-5,-1,4),850,(.58,.78,1),5),('rim',(1,-4,4),1000,(.58,.76,1),3)]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.color=color;l.data.shape='DISK';l.data.size=size;aim(l,(0,0,0))
scene.world.color=(.15,.18,.22);scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.render.resolution_x=760;scene.render.resolution_y=480;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath=str(ROOT/'docs'/'aircraft-blender-review.png');bpy.ops.render.render(write_still=True)
