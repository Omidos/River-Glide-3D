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
def finish(m,color,metal,rough):
 m.diffuse_color=(*color,1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
def newmat(name,col,metal,rough):m=bpy.data.materials.new(name);m.use_nodes=True;return finish(m,col,metal,rough)
# Matte weathered gray, restrained panel contrast and smoked glazing instead
# of bright toy-like silver plastic. Purely cosmetic game-model details.
finish(skin,(.155,.183,.205),.35,.61);finish(dark,(.055,.066,.073),.35,.61);finish(silver,(.245,.268,.284),.44,.55);finish(bpy.data.materials['MAT_Amber'],(.34,.32,.25),.15,.66);glass=finish(bpy.data.materials['MAT_Cockpit'],(.021,.040,.052),.30,.26)
panelmat=newmat('Panel gunmetal',(.16,.18,.19),.42,.64);seammat=newmat('Fine panel seams',(.043,.051,.056),.31,.72);rivmat=newmat('Flush fasteners',(.39,.40,.39),.45,.53);nozzlemat=newmat('Heat-darkened decorative exhaust',(.125,.105,.087),.66,.47);hotmat=newmat('Warm exhaust interior',(.42,.16,.038),.15,.66)
hot=hotmat.node_tree.nodes.get('Principled BSDF');hot.inputs['Emission Color'].default_value=(.70,.20,.035,1);hot.inputs['Emission Strength'].default_value=.85
for o in c.objects:
 if o.name.startswith('SM_Aircraft_Canopy'):
  o.scale.z*=.58;o.scale.x*=.88;o.scale.y*=1.08;o.location.z-=.028
 if o.name.startswith('SM_Aircraft_Fuselage'):
  for v in o.data.vertices:
   if v.co.y<-1.52:v.co.x*=.60;v.co.z=.08+(v.co.z-.08)*.71;v.co.y=max(v.co.y,-1.62)
  o.data.materials.append(panelmat);o.data.materials.append(silver)
  for i,p in enumerate(o.data.polygons):
   if i%28 in (3,4,5,6,17,18,19,20) and i//28 in (0,1,3):p.material_index=1

def piece(name,polygon,width,mat,coll=c):
 n=len(polygon);verts=[(x,y,z+o) for o in (-width/2,width/2) for x,y,z in polygon];faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();o=bpy.data.objects.new(name,mesh);coll.objects.link(o);mesh.materials.append(mat)
 mod=o.modifiers.new('Chamfer highlight','BEVEL');mod.width=.009;mod.segments=2;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o
def plainmesh(name,verts,faces,materials,slots=None,smooth=False):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free();o=bpy.data.objects.new(name,m);c.objects.link(o)
 for mat in materials:m.materials.append(mat)
 for i,p in enumerate(m.polygons):p.material_index=slots[i] if slots else 0;p.use_smooth=smooth
 return o
def ringdetail(s):
 # Fictional decorative engine-end collar, concentric metal petals and dark center.
 v=[];f=[];ids=[];n=24;xc=s*.265;zc=.055
 for j,(y,r) in enumerate([(-1.43,.205),(-1.57,.196),(-1.75,.185),(-1.77,.147),(-1.58,.141),(-1.52,.13)]):
  for i in range(n):a=math.tau*i/n;rr=r*(1.025 if i%2==0 and j<3 else .99);v.append((xc+rr*math.cos(a),y,zc+rr*math.sin(a)))
  if j:
   for i in range(n):f.append(((j-1)*n+i,(j-1)*n+(i+1)%n,j*n+(i+1)%n,j*n+i));ids.append(0 if j>3 else 1+(i%3==0))
 f.append(tuple(range(5*n,6*n)));ids.append(3);plainmesh('Decorative exhaust collar',v,f,[dark,nozzlemat,silver,hotmat],ids,True)
def linepart(n,a,b,z,thick,mat):
 x,y=a;xx,yy=b;d=math.hypot(xx-x,yy-y);u=-(yy-y)*thick/d;v=(xx-x)*thick/d;return piece(n,[(x+u,y+v,z),(xx+u,yy+v,z),(xx-u,yy-v,z),(x-u,y-v,z)],.005,mat)
def export(objs,name):
 bpy.ops.object.select_all(action='DESELECT');
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 bpy.ops.export_scene.gltf(filepath=str(M/(name+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_normals=True,export_texcoords=False)
parts=[]
rivverts=[];rivfaces=[]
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
  y=-1.05+i*.13;x=s*.27;piece('EnginePanel',[(x-.067,y,.289),(x+.067,y,.289),(x+.067,y-.018,.289),(x-.067,y-.018,.289)],.012,panelmat)
 # Deliberate panel subdivisions along the visible wing and tail surfaces.
 for a,b in [((s*.52,.69),(s*1.72,-.25)),((s*.76,-.38),(s*2.12,-.57)),((s*.88,-.50),(s*.88,.28)),((s*1.49,-.57),(s*1.49,-.04)),((s*.28,-1.45),(s*1.06,-1.67))]:
  z=.205 if a[1]>-1 else .154;linepart('FinePanelLine',a,b,z,.007,seammat)
 for j in range(19):
  t=j/18;x=s*(.68+1.43*t);y=-.37-.20*t;z=.208;r=.011;k=len(rivverts);rivverts.extend([(x+r*math.cos(a*math.tau/6),y+r*math.sin(a*math.tau/6),z) for a in range(6)]);rivfaces.append(tuple(range(k,k+6)))
 ringdetail(s)
 # A restrained, dark two-tone stripe identifies the fictional game aircraft.
 piece('NeutralWingLivery',[(s*1.16,.045,.211),(s*1.39,-.115,.211),(s*1.58,-.38,.211),(s*1.34,-.32,.211)],.008,panelmat)
plainmesh('Flush wing fasteners',rivverts,rivfaces,[rivmat])
export([o for o in c.objects if not o.name.startswith('CTRL_')],'aircraft')
# Render-level subtle material wear, without pretending unsupported procedural
# shader nodes are embedded in the lightweight glTF subset.
for m in [skin,panelmat,silver]:
 nt=m.node_tree;p=nt.nodes.get('Principled BSDF');base=tuple(p.inputs['Base Color'].default_value);tex=nt.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=31;tex.inputs['Detail'].default_value=5;tex.inputs['Roughness'].default_value=.72
 ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.15;ramp.color_ramp.elements[0].color=tuple(v*.68 for v in base[:3])+(1,);ramp.color_ramp.elements[1].position=.85;ramp.color_ramp.elements[1].color=tuple(v*1.22 for v in base[:3])+(1,);nt.links.new(tex.outputs['Fac'],ramp.inputs[0]);nt.links.new(ramp.outputs[0],p.inputs['Base Color'])
 bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.075;bump.inputs['Distance'].default_value=.018;nt.links.new(tex.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs[0],p.inputs['Normal'])
# Camera and studio light rig retained for the Canvas renderer. Every pose is
# rendered from the same model, camera and crop (not a substituted illustration).
for coll in bpy.data.collections:
 if coll.name.startswith('COL_'):coll.hide_render=coll!=c
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';scene.camera=cam
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for name,loc,power,col,size in [('Key',(-4,-6,9),1450,(1,.88,.72),5),('Fill',(5,-1,5),720,(.58,.78,1),6),('Rim',(2,5,7),980,(.85,.94,1),4)]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name='LGT_'+name;l.data.energy=power;l.data.color=col;l.data.shape='DISK';l.data.size=size;aim(l,(0,0,2.5))
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.24,.32,.42,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=36;scene.cycles.use_denoising=False;scene.cycles.max_bounces=4;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.resolution_percentage=100;scene.render.resolution_x=680;scene.render.resolution_y=680
scene.render.threads_mode='FIXED';scene.render.threads=6
for view,loc,scale in [('chase',(0,-11,4),6.2),('top',(0,-8,10),5.9)]:
 cam.location=loc;aim(cam,(0,0,.12));cam.data.ortho_scale=scale
 for name,bank,pitch in [('neutral',0,0),('left',-1,0),('right',1,0),('up',0,1),('down',0,-1)]:
  for o,kind,s,pivot in parts:o.rotation_euler.x=math.radians(38)*(-s*bank if kind=='aileron' else pitch)
  scene.render.filepath=str(OUT/f'aircraft-{view}-{name}.png');bpy.ops.render.render(write_still=True)
for o,kind,s,pivot in parts:o.rotation_euler.x=0
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'flight-details.blend'),compress=True)
print('Flight surfaces exported:',[o.name for o,_,_,_ in parts])
