"""Generate original forest impostors, aircraft chase-view art and terrain detail.
Run from the existing blend: blender -b blender/river-assets.blend --python blender/generate_environment.py
Uses Blender Skills lighting/materials, vegetation, LOD/impostor, texture and QA workflow.
"""
import bpy, math, random, bmesh, json
from pathlib import Path
from mathutils import Vector, Matrix
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets'/'sprites';OUT.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
random.seed(211)
def mat(name,color,rough=.8):
 m=bpy.data.materials.new('MAT_'+name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;return m
def collection(n):
 c=bpy.data.collections.new('COL_'+n);scene.collection.children.link(c);return c
def move(o,c,n,m):
 o.name='SM_'+n
 for old in list(o.users_collection):old.objects.unlink(o)
 c.objects.link(o);o.data.materials.append(m);return o
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def cylinder(c,n,p,q,r1,r2,m):
 mid=(Vector(p)+Vector(q))/2;d=Vector(q)-Vector(p)
 bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=r1,radius2=r2,depth=d.length,location=mid)
 o=move(bpy.context.object,c,n,m);o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return o
def build_tree(c,name,seed,broad=False):
 rng=random.Random(seed)
 bark=mat(name+'_Bark',(.125,.075,.036));leaves=[mat(name+'_Foliage_'+str(i),v) for i,v in enumerate([(.025,.075,.032),(.043,.13,.048),(.075,.19,.066),(.112,.25,.085)])]
 cylinder(c,name+'_Trunk',(0,0,0),(0,0,6.1),.18,.025,bark)
 # High-poly procedural needles for the raster impostor; none of this geometry is
 # sent to the runtime. Thin crossed triangles create real soft silhouettes.
 verts=[];faces=[];slots=[]
 def addneedle(base,direction,length,width):
  d=Vector(direction).normalized();side=d.cross(Vector((0,0,1)))
  if side.length<.05:side=d.cross(Vector((1,0,0)))
  side.normalize();up=d.cross(side).normalized()
  tip=base+d*length;mid=base+d*length*.34
  i=len(verts);verts.extend([base,mid+side*width,tip,mid-side*width,mid+up*width,mid-up*width])
  faces.extend([(i,i+1,i+2,i+3),(i,i+4,i+2,i+5)]);slots.extend([rng.randrange(4)]*2)
 for tier in range(13):
  z=.64+tier*.40;maxr=(1-tier/14)**1.20*(2.15 if broad else 1.77)
  branches=8 if tier<7 else 6
  for branch in range(branches):
   a=math.tau*branch/branches+tier*2.39+rng.uniform(-.17,.17)
   length=maxr*rng.uniform(.78,1.10);dir=Vector((math.cos(a),math.sin(a),0));side=Vector((-dir.y,dir.x,0))
   anchor=Vector((0,0,z));tip=anchor+dir*length+Vector((0,0,.13+rng.uniform(-.16,.11)))
   if tier<8:cylinder(c,name+'_Branch',anchor,tip,.027*(1-tier*.07),.006,bark)
   for j in range(2,12):
    t=j/12;center=anchor.lerp(tip,t)
    for sign in (-1,1):
     spread=length*(1-t)*rng.uniform(.20,.36)
     v=(side*sign*.85+dir*.4+Vector((0,0,rng.uniform(.12,.38)))).normalized();end=center+v*spread
     for k in range(10):
      q=k/10;origin=center.lerp(end,q);needleLen=max(.055,(1-q*.42)*length*rng.uniform(.075,.13))
      for flip in (-1,1):
       direction=(v*.35+dir*flip*.64+Vector((0,0,rng.uniform(.18,.72)))).normalized()
       addneedle(origin,direction,needleLen, max(.006,needleLen*.065))
     # Tip sprays. Cluster thickness comes from layered, crossed needles.
     for k in range(5):addneedle(end,(v+Vector((rng.uniform(-.4,.4),rng.uniform(-.4,.4),rng.uniform(.0,.8)))),max(.045,length*.09),.009)
    for k in range(3):addneedle(center,dir+Vector((rng.uniform(-.5,.5),rng.uniform(-.5,.5),.7)),max(.05,length*.115),.009)
 for k in range(22):
  z=5.5+k*.029
  for j in range(8):
   a=j*math.tau/8+k*2.39
   addneedle(Vector((0,0,z)),Vector((math.cos(a),math.sin(a),.8)),.18*(1-k/28),.012)
 md=bpy.data.meshes.new('M_'+name);md.from_pydata(verts,[],faces);md.update();o=bpy.data.objects.new('SM_'+name+'_Canopy',md);c.objects.link(o)
 for m in leaves:md.materials.append(m)
 for f,slot in zip(md.polygons,slots):f.material_index=slot
 return c
spruce=build_tree(collection('SpruceImpostor'),'Spruce',347)
pine=build_tree(collection('PineImpostor'),'Pine',957,True)
# Studio/environment rig for alpha impostors. Use source aircraft, not a reconstruction.
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';scene.camera=cam
for name,loc,power,col,size in [('Key',(-4,-6,9),1800,(1,.88,.72),5),('Fill',(5,-1,5),720,(.58,.78,1),6),('Rim',(2,5,7),1600,(.85,.94,1),4)]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name='LGT_'+name;l.data.energy=power;l.data.color=col;l.data.shape='DISK';l.data.size=size;aim(l,(0,0,2.5))
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.24,.32,.42,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.55
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=36;scene.cycles.use_denoising=False;scene.cycles.max_bounces=5
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.resolution_percentage=100
def render(name,coll,loc,target,scale,res=512):
 for c in bpy.data.collections:
  if c.name.startswith('COL_'):c.hide_render=c.name!=coll
 cam.location=loc;aim(cam,target);cam.data.ortho_scale=scale;scene.render.resolution_x=res;scene.render.resolution_y=res
 scene.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
render('spruce','COL_SpruceImpostor',(0,-12,6.5),(0,0,3.0),7.2)
render('pine','COL_PineImpostor',(0,-13,7.8),(0,0,3),7.2)
render('aircraft-chase','COL_Aircraft',(0,-11,4.0),(0,0,.12),6.2,640)
render('aircraft-top','COL_Aircraft',(0,-8,10),(0,0,.12),5.9,640)
render('boat-impostor','COL_Boat',(0,-9,5),(0,0,.6),5.1,384)
render('house-impostor','COL_House',(3,-8,5),(0,0,.3),4.6,384)
# Original volumetric cloud sprite with noise, falloff, and soft self-shadowing.
cloud=collection('CloudImpostor');vm=bpy.data.materials.new('MAT_CloudVolume');vm.use_nodes=True;nt=vm.node_tree;nt.nodes.clear();out=nt.nodes.new('ShaderNodeOutputMaterial');vol=nt.nodes.new('ShaderNodeVolumePrincipled');vol.inputs['Color'].default_value=(.94,.97,1,1);vol.inputs['Anisotropy'].default_value=.18;nt.links.new(vol.outputs['Volume'],out.inputs['Volume'])
coords=nt.nodes.new('ShaderNodeTexCoord');noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=5;noise.inputs['Detail'].default_value=5;noise.inputs['Roughness'].default_value=.66;nt.links.new(coords.outputs['Generated'],noise.inputs['Vector'])
distance=nt.nodes.new('ShaderNodeVectorMath');distance.operation='DISTANCE';distance.inputs[1].default_value=(.5,.5,.5);nt.links.new(coords.outputs['Generated'],distance.inputs[0])
fade=nt.nodes.new('ShaderNodeMapRange');fade.clamp=True;fade.inputs['From Min'].default_value=.22;fade.inputs['From Max'].default_value=.51;fade.inputs['To Min'].default_value=1;fade.inputs['To Max'].default_value=0;nt.links.new(distance.outputs['Value'],fade.inputs[0])
mult=nt.nodes.new('ShaderNodeMath');mult.operation='MULTIPLY';nt.links.new(noise.outputs['Fac'],mult.inputs[0]);nt.links.new(fade.outputs[0],mult.inputs[1])
density=nt.nodes.new('ShaderNodeMath');density.operation='MULTIPLY';density.inputs[1].default_value=2.2;nt.links.new(mult.outputs[0],density.inputs[0]);nt.links.new(density.outputs[0],vol.inputs['Density'])
for i,(x,y,z,rx,ry,rz) in enumerate([(-2.5,0,.2,1.4,1.15,.85),(-1.5,.15,.55,1.3,1.1,1.2),(-.45,0,.8,1.5,1.35,1.4),(.85,0,.55,1.6,1.2,1.35),(2.3,.15,.1,1.3,1.05,.82),(-1,-.4,.0,1.5,1.5,.75),(1.2,-.4,0,1.55,1.35,.8)]):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=12,location=(x,y,z));o=move(bpy.context.object,cloud,'CloudPuff'+str(i),vm);o.scale=(rx,ry,rz)
scene.cycles.samples=16;scene.cycles.volume_bounces=2
render('cloud-volume','COL_CloudImpostor',(0,-12,4.0),(0,0,.5),8.6,384)
scene.cycles.samples=36
# Create an original neutral detail texture using Blender procedural materials.
texColl=collection('TerrainDetail')
bpy.ops.mesh.primitive_plane_add(size=2);plane=move(bpy.context.object,texColl,'TerrainPlate',mat('TerrainDetail',(.8,.8,.8)))
m=plane.data.materials[0];nt=m.node_tree;nt.nodes.clear();out=nt.nodes.new('ShaderNodeOutputMaterial');em=nt.nodes.new('ShaderNodeEmission');nt.links.new(em.outputs[0],out.inputs[0])
coords=nt.nodes.new('ShaderNodeTexCoord');noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=32;noise.inputs['Detail'].default_value=5;noise.inputs['Roughness'].default_value=.72;nt.links.new(coords.outputs['Generated'],noise.inputs['Vector'])
noise2=nt.nodes.new('ShaderNodeTexNoise');noise2.inputs['Scale'].default_value=155;noise2.inputs['Detail'].default_value=2;nt.links.new(coords.outputs['Generated'],noise2.inputs['Vector'])
mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.48;nt.links.new(noise.outputs['Fac'],mix.inputs[1]);nt.links.new(noise2.outputs['Fac'],mix.inputs[2])
ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.15;ramp.color_ramp.elements[0].color=(.19,.21,.17,1);ramp.color_ramp.elements[1].position=.72;ramp.color_ramp.elements[1].color=(.96,.97,.90,1);nt.links.new(mix.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],em.inputs['Color'])
render('terrain-detail','COL_TerrainDetail',(0,0,5),(0,0,0),2,512)
# Retain editable source including both foliage variants and the terrain material.
for c in bpy.data.collections:
 if c.name.startswith('COL_'):c.hide_render=c.name!='COL_SpruceImpostor'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'environment-art.blend'),compress=True)
