"""Original aerial forest canopy tile, rendered from actual repeated 3D trees.
Blender Skills scatter, lighting, procedural environment, texture baking/LOD.
Run: blender -b --factory-startup --python blender/generate_canopy_tile.py
"""
import bpy,math,random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];r=random.Random(99217);scene=bpy.context.scene
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1);m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.94;return m
mats=[mat('Canopy_%02d'%i,(.075+i*.011,.14+i*.017,.055+i*.007)) for i in range(7)]
soil=mat('Forest_floor',(.086,.116,.050));bpy.ops.mesh.primitive_plane_add(size=50);bpy.context.object.data.materials.append(soil)
v=[];f=[];ids=[]
# Periodic clusters of irregular top-view crowns. Layered 3D foliage creates
# actual contact shadow and depth rather than flat random dots.
def crown(x,y,h,rad,k):
 start=len(v);n=9
 for j in range(3):
  z=h*(.34+j*.30);radius=rad*(1-j*.28)
  for i in range(n):
   a=i*math.tau/n+j*.19;rr=radius*(.75+.39*r.random());v.append((x+math.cos(a)*rr,y+math.sin(a)*rr,z+r.uniform(-.08,.08)*h))
  if j>0:
   for i in range(n):f.append((start+(j-1)*n+i,start+(j-1)*n+(i+1)%n,start+j*n+(i+1)%n,start+j*n+i));ids.append((k+i%2)%len(mats))
 v.append((x+r.uniform(-.15,.15)*rad,y+r.uniform(-.15,.15)*rad,h*1.1));end=len(v)-1
 for i in range(n):f.append((start+2*n+i,start+2*n+(i+1)%n,end));ids.append((k+i%2)%len(mats))
for i in range(25):
 for j in range(25):
  x=-20+(i+r.random())*40/25;y=-20+(j+r.random())*40/25
  if r.random()<.045:continue
  h=r.uniform(2.4,4.6);rad=r.uniform(.9,1.56);k=r.randrange(7)
  for a in [-40,0,40]:
   for b in [-40,0,40]:
    xx=x+a;yy=y+b
    if abs(xx)<22 and abs(yy)<22:crown(xx,yy,h,rad,k)
mesh=bpy.data.meshes.new('ForestCanopy');mesh.from_pydata(v,[],f);mesh.update();o=bpy.data.objects.new('Canopy',mesh);scene.collection.objects.link(o)
for m in mats:mesh.materials.append(m)
for p,i in zip(mesh.polygons,ids):p.material_index=i;p.use_smooth=True
bpy.ops.object.camera_add(location=(0,0,25));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=40;scene.camera=cam
bpy.ops.object.light_add(type='SUN',location=(0,0,10));sun=bpy.context.object;sun.rotation_euler=(math.radians(26),-math.radians(32),math.radians(22));sun.data.energy=2.3;sun.data.angle=math.radians(12)
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.51,.64,.78,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.75
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.threads_mode='FIXED';scene.render.threads=6
scene.render.filepath='/tmp/forest-canopy.png';bpy.ops.render.render(write_still=True);bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'forest-canopy.blend'),compress=True)
