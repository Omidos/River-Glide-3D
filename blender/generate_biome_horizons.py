"""Original city, polar and sandstone skyline silhouettes as distant 3D art.
Blender Skills procedural set dressing, material lighting, rendering, LOD.
"""
import bpy,math,random,bmesh
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=Path('/tmp/rg-biome-horizons');OUT.mkdir(exist_ok=True);rng=random.Random(2437);scene=bpy.context.scene
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(n,c,glow=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.82
 if glow:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=glow
 return m
def coll(n):c=bpy.data.collections.new('COL_'+n);scene.collection.children.link(c);return c
def boxes(c,n,items,materials):
 verts=[];faces=[];slots=[]
 for x,y,z,w,d,h,k in items:
  a=len(verts);verts.extend((x+u*w/2,y+v*d/2,z+t*h) for t in (0,1) for v in (-1,1) for u in (-1,1));faces.extend(tuple(a+i for i in p) for p in [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]);slots.extend([k]*6)
 m=bpy.data.meshes.new(n);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(n,m);c.objects.link(o)
 for a in materials:m.materials.append(a)
 for f,k in zip(m.polygons,slots):f.material_index=k
city=coll('city');citym=[mat('Distant slate',(.065,.11,.17)),mat('Glass tower',(.10,.18,.24)),mat('Concrete',(.20,.24,.25)),mat('Warm window',(.92,.56,.20),2.3),mat('Blue window',(.15,.55,.88),1.6)]
items=[]
for j in range(3):
 for i in range(-15,16):
  x=i*6.7+rng.uniform(-1.5,1.5);y=j*10;w=rng.uniform(3.2,6.0);h=rng.uniform(5,16)+j*2+10*max(0,1-abs(x)/55)*rng.random();k=rng.randrange(3)
  items.append((x,y,0,w,5.4,h,k));items.append((x,y,h,w*.66,4.0,.6,k));
  if i%7==0:items.append((x,y,h,.45,.45,3.8,1))
  for r in range(1,int(h),2):
   for q in range(max(1,int(w/1.35))):
    if rng.random()<.54:items.append((x-w/2+.64+q*1.35,y-2.72,r,.55,.06,.65,3 if rng.random()<.88 else 4))
boxes(city,'Skyline',items,citym)
for kind in ['ice','desert']:
 c=coll(kind);colors=[(.42,.65,.76),(.75,.87,.91),(.28,.49,.59),(.52,.67,.72)] if kind=='ice' else [(.48,.23,.11),(.60,.33,.15),(.73,.45,.24),(.37,.16,.075)];mats=[mat(kind+str(i),v) for i,v in enumerate(colors)];v=[];f=[];ids=[]
 for layer in range(3):
  for k in range(-9,10):
   cx=k*12+rng.uniform(-4,4);cy=layer*19;r=rng.uniform(6,12);h=rng.uniform(7,23)+layer*2
   rings=[(0,.98),(.25,1.1),(.55,.65),(.78,.32),(1,.07)] if kind=='ice' else [(0,1.08),(.20,.87),(.35,.76),(.61,.74),(.80,.68),(1,.58)]
   n=22;a=len(v)
   for j,(z,rad) in enumerate(rings):
    for i in range(n):theta=i*math.tau/n;rr=r*rad*rng.uniform(.72,1.23);v.append((cx+math.cos(theta)*rr,cy+math.sin(theta)*rr,h*z+rng.uniform(-.6,.6)))
    if j:
     for i in range(n):f.append((a+(j-1)*n+i,a+(j-1)*n+(i+1)%n,a+j*n+(i+1)%n,a+j*n+i));ids.append((i+j)%4 if kind=='ice' else j%4)
   f.append(tuple(range(a+(len(rings)-1)*n,a+len(rings)*n)));ids.append(1 if kind=='ice' else 2)
 m=bpy.data.meshes.new(kind);m.from_pydata(v,[],f);m.update();o=bpy.data.objects.new(kind,m);c.objects.link(o)
 for a in mats:m.materials.append(a)
 for p,k in zip(m.polygons,ids):p.material_index=k
bpy.ops.object.camera_add(location=(0,-155,32));cam=bpy.context.object;cam.rotation_euler=(Vector((0,10,9))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=200;scene.camera=cam
bpy.ops.object.light_add(type='SUN');sun=bpy.context.object;sun.rotation_euler=(math.radians(38),-math.radians(22),math.radians(28));sun.data.energy=2.2;sun.data.angle=math.radians(12)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.42,.54,.73,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.70;scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False;scene.render.film_transparent=True;scene.render.resolution_x=1500;scene.render.resolution_y=480;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.threads_mode='FIXED';scene.render.threads=6
for name in ['city','ice','desert']:
 for c in bpy.data.collections:
  if c.name.startswith('COL_'):c.hide_render=c.name!='COL_'+name
 sun.data.energy=.30 if name=='city' else 2.2;scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
for c in bpy.data.collections:
 if c.name.startswith('COL_'):c.hide_render=False
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'biome-horizons.blend'),compress=True)
