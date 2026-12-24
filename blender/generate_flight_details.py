"""Original decorative hinged control surfaces and layered aircraft finish.
Run: blender -b blender/river-assets.blend --python blender/generate_flight_details.py
Blender Skills animation (hinge pivots), hard-surface, materials, rendering,
asset optimization and export. These are game-only visual animations.
"""
import bpy,bmesh,math,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]; M=ROOT/'assets'/'models'; OUT=Path('/tmp/rg-control-sprites');OUT.mkdir(exist_ok=True)
scene=bpy.context.scene;c=bpy.data.collections['COL_Aircraft'];skin=bpy.data.materials['MAT_SilverBlue'];dark=bpy.data.materials['MAT_Graphite'];silver=bpy.data.materials['MAT_PolishedEdges']
def piece(name,polygon,width,mat,coll=c):
 n=len(polygon);verts=[(x,y,z+o) for o in (-width/2,width/2) for x,y,z in polygon];faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();o=bpy.data.objects.new(name,mesh);coll.objects.link(o);mesh.materials.append(mat)
 mod=o.modifiers.new('Chamfer highlight','BEVEL');mod.width=.009;mod.segments=2;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o
def export(objs,name):
 bpy.ops.object.select_all(action='DESELECT');
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 bpy.ops.export_scene.gltf(filepath=str(M/(name+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_normals=True,export_texcoords=False)
parts=[]
for s,side in [(-1,'left'),(1,'right')]:
 # Plane shape is entirely fictional: moving panels match the existing stylized wing.
 for kind,pivot,coords in [('aileron',(0,-.685,.13),[(.82,.015),(2.28,-.055),(2.19,-.37),(.88,-.36)]),('elevator',(0,-1.62,.10),[(.33,.075),(1.15,-.035),(1.06,-.34),(.34,-.24)])]:
  part=piece('CTRL_'+kind+'_'+side,[(s*x,y,0) for x,y in coords],.065,skin)
  # The local exported asset origin is the hinge axis, preserved in runtime.
  export([part],kind+'-'+side);part.location=pivot;parts.append((part,kind,s,pivot))
  # Visible seams and panel trim on the static skin.
 for j in range(5):
  x=s*(.52+j*.31);y=-.25-j*.084
  piece('PanelAccent',[(x-.062,y,.205),(x+.062,y-.03,.205),(x+.064,y-.062,.205),(x-.061,y-.032,.205)],.007,dark)
 for i in range(4):
  y=-1.05+i*.13; x=s*.27
  piece('EnginePanel',[(x-.067,y,.289),(x+.067,y,.289),(x+.067,y-.018,.289),(x-.067,y-.018,.289)],.012,silver)
export([o for o in c.objects if not o.name.startswith('CTRL_')],'aircraft')
# Camera and studio light rig retained for the Canvas renderer. Every pose is
# rendered from the same model, camera and crop (not a substituted illustration).
for coll in bpy.data.collections:
 if coll.name.startswith('COL_'):coll.hide_render=coll!=c
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';scene.camera=cam
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for name,loc,power,col,size in [('Key',(-4,-6,9),1800,(1,.88,.72),5),('Fill',(5,-1,5),720,(.58,.78,1),6),('Rim',(2,5,7),1600,(.85,.94,1),4)]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name='LGT_'+name;l.data.energy=power;l.data.color=col;l.data.shape='DISK';l.data.size=size;aim(l,(0,0,2.5))
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.24,.32,.42,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.cycles.max_bounces=4;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.resolution_percentage=100;scene.render.resolution_x=512;scene.render.resolution_y=512
scene.render.threads_mode='FIXED';scene.render.threads=6
for view,loc,scale in [('chase',(0,-11,4),6.2),('top',(0,-8,10),5.9)]:
 cam.location=loc;aim(cam,(0,0,.12));cam.data.ortho_scale=scale
 for name,bank,pitch in [('neutral',0,0),('left',-1,0),('right',1,0),('up',0,1),('down',0,-1)]:
  for o,kind,s,pivot in parts:o.rotation_euler.x=math.radians(38)*(-s*bank if kind=='aileron' else pitch)
  scene.render.filepath=str(OUT/f'aircraft-{view}-{name}.png');bpy.ops.render.render(write_still=True)
for o,kind,s,pivot in parts:o.rotation_euler.x=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'flight-details.blend'),compress=True)
print('Flight surfaces exported:',[o.name for o,_,_,_ in parts])
