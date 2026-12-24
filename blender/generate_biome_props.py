"""Original tropical palm, arctic iceberg and sandstone rock tower.
Blender Skills environment, foliage modeling, hard surface/materials, rendering,
LOD/export. Run in Blender 4.x with --background --factory-startup.
"""
import bpy,bmesh,math,random
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];TMP=Path('/tmp/rg-biome-props');TMP.mkdir(exist_ok=True);scene=bpy.context.scene
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);rng=random.Random(995)
def mat(name,c,rough=.8):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;return m
def coll(name):c=bpy.data.collections.new('COL_'+name);scene.collection.children.link(c);return c
def mesh(c,n,v,f,materials,ids=None,smooth=False):
 m=bpy.data.meshes.new(n);m.from_pydata(v,[],f);m.update();bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free();o=bpy.data.objects.new(n,m);c.objects.link(o)
 for a in materials:m.materials.append(a)
 for i,p in enumerate(m.polygons):p.material_index=ids[i] if ids else 0;p.use_smooth=smooth
 return o
palm=coll('palm');trunk=mat('Weathered bark',(.29,.22,.13));greens=[mat('Palm leaf '+str(i),(.075+i*.022,.22+i*.035,.042+i*.008),.6) for i in range(4)]
v=[];f=[];n=12
for j in range(12):
 t=j/11;x=.6*t*t;z=t*4.3;rad=.17-.068*t
 for k in range(n):a=k*math.tau/n;rr=rad*(1.02 if j%2==0 else .92);v.append((x+rr*math.cos(a),rr*math.sin(a),z))
 if j:
  for k in range(n):f.append(((j-1)*n+k,(j-1)*n+(k+1)%n,j*n+(k+1)%n,j*n+k))
mesh(palm,'Palm trunk',v,f,[trunk],smooth=True)
v=[];f=[];ids=[]
for j in range(11):
 a=j*2.39;radius=rng.uniform(1.65,2.4);d=Vector((math.cos(a),math.sin(a),0));side=Vector((-d.y,d.x,0));root=Vector((.6,0,4.24))
 for k in range(1,10):
  t=k/10;base=root+d*radius*t+Vector((0,0,.62*math.sin(t*math.pi)-.83*t*t));w=.42*math.sin(t*math.pi)*(1-.28*t)
  for sign in (-1,1):
   tip=base+d*.23+side*sign*w+Vector((0,0,-.17-.09*t));ix=len(v);v.extend([base-d*.15,base+d*.14,tip+side*.06*sign,tip-side*.06*sign]);f.append((ix,ix+1,ix+2,ix+3));ids.append((k+j)%4)
mesh(palm,'Palm fronds',v,f,greens,ids)
for name,kind,matcols in [('iceberg','ice',[(.46,.75,.84),(.22,.51,.67),(.78,.89,.92),(.49,.65,.76)]),('mesa','sandstone',[(.44,.24,.135),(.59,.35,.19),(.69,.46,.255),(.34,.18,.11)])]:
 c=coll(name);mats=[mat(kind+str(i),co,.4 if kind=='ice' else .94) for i,co in enumerate(matcols)];v=[];f=[];ids=[];n=14
 rings=[(0,1.3),(1.0,1.5),(2.3,.99),(3.1,.78),(3.9,.55)] if kind=='ice' else [(0,1.35),(.7,1.22),(1.25,1.16),(1.65,1.11),(2.25,1.04),(2.9,.98),(3.6,.90),(3.9,.79)]
 for j,(z,rad) in enumerate(rings):
  for i in range(n):a=math.tau*i/n;rr=rad*rng.uniform(.73,1.25);v.append((math.cos(a)*rr*(1.25 if kind=='ice' else 1),math.sin(a)*rr,z+rng.uniform(-.24,.24)))
  if j:
   for i in range(n):f.append(((j-1)*n+i,(j-1)*n+(i+1)%n,j*n+(i+1)%n,j*n+i));ids.append((i+j)%4 if kind=='ice' else j%4)
 f.append(tuple(range((len(rings)-1)*n,len(rings)*n)));ids.append(2);mesh(c,kind,v,f,mats,ids)
for name in ['palm','iceberg','mesa']:
 c=bpy.data.collections['COL_'+name];bpy.ops.object.select_all(action='DESELECT');
 for o in c.objects:o.select_set(True)
 bpy.context.view_layer.objects.active=list(c.objects)[0];bpy.ops.export_scene.gltf(filepath=str(ROOT/'assets'/'models'/(name+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_normals=True,export_texcoords=False)
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';scene.camera=cam;cam.location=(3,-10,5);cam.rotation_euler=(Vector((0,0,2))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=6.4
for loc,power,color,size in [((-4,-5,9),1500,(1,.91,.78),6),((5,4,8),900,(.65,.80,1),5)]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=power;l.data.color=color;l.data.size=size;l.rotation_euler=(Vector((0,0,2))-l.location).to_track_quat('-Z','Y').to_euler()
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.51,.64,.78,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.60;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.resolution_x=384;scene.render.resolution_y=384;scene.render.resolution_percentage=100;scene.render.threads_mode='FIXED';scene.render.threads=6
for name in ['palm','iceberg','mesa']:
 for c in bpy.data.collections:
  if c.name.startswith('COL_'):c.hide_render=c.name!='COL_'+name
 scene.render.filepath=str(TMP/(name+'.png'));bpy.ops.render.render(write_still=True)
for c in bpy.data.collections:
 if c.name.startswith('COL_'):c.hide_render=False
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'biome-props.blend'),compress=True)
