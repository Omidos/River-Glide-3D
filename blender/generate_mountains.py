"""Original 3D mountain landscape and procedural aerial ground detail.
Lighting/terrain/material/texture workflow from Blender Skills.
"""
import bpy, math, random, json
from pathlib import Path
from mathutils import Vector, noise
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'assets'/'sprites';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
random.seed(123)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def terrain_material():
 m=bpy.data.materials.new('MAT_MountainRockAndSnow');m.use_nodes=True;nt=m.node_tree;P=nt.nodes.get('Principled BSDF');P.inputs['Roughness'].default_value=.92
 a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='VC_Biome'
 tex=nt.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=31;tex.inputs['Detail'].default_value=6;tex.inputs['Roughness'].default_value=.7
 ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(.42,.44,.47,1);ramp.color_ramp.elements[1].color=(1,1,1,1)
 nt.links.new(tex.outputs['Fac'],ramp.inputs[0]);mul=nt.nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=.65;nt.links.new(a.outputs['Color'],mul.inputs[1]);nt.links.new(ramp.outputs[0],mul.inputs[2]);nt.links.new(mul.outputs[0],P.inputs['Base Color'])
 bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.3;bump.inputs['Distance'].default_value=.065;nt.links.new(tex.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs[0],P.inputs['Normal']);return m
mat=terrain_material()
def smooth(a,b,t):t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)
def lerp(a,b,t):return [a[i]+(b[i]-a[i])*t for i in range(3)]
def make_range(name,yoff,scale,seed,nx=250,ny=110):
 r=random.Random(seed);peaks=[(x+r.uniform(-4,4),r.uniform(22,51)*scale,r.uniform(7,17)) for x in range(-120,121,15)]
 def height(x,y):
  peak=max(h*math.exp(-((x-p)/w)**2) for p,h,w in peaks)
  spine=math.exp(-((y-26-8*math.sin(x*.065+seed))/15)**2)
  broad=(.47+.53*spine)*min(1,y/9,(64-y)/9)
  broad=max(0,broad)
  v=Vector((x*.078,y*.084,seed*1.9))
  n=noise.fractal(v,1.0,2.1,5,noise_basis='PERLIN_ORIGINAL')
  ridge=1-abs(noise.noise_vector(Vector((x*.19,y*.15,seed*2.7)))[0])
  fine=noise.fractal(Vector((x*.31,y*.32,seed)),.9,2,4,noise_basis='PERLIN_ORIGINAL')
  return max(0,(peak*broad*(.73+.24*n+.12*ridge)+3.6*fine*broad)*min(1,max(0,y)/4,max(0,64-y)/4))
 verts=[];faces=[]
 for j in range(ny+1):
  y=j/ny*64
  for i in range(nx+1):
   x=-122+i/nx*244;verts.append((x,y+yoff,height(x,y)))
 for j in range(ny):
  for i in range(nx):
   k=j*(nx+1)+i;faces.append((k,k+1,k+nx+2,k+nx+1))
 md=bpy.data.meshes.new('M_'+name);md.from_pydata(verts,[],faces);md.update();o=bpy.data.objects.new('SM_'+name,md);scene.collection.objects.link(o);md.materials.append(mat)
 for p in md.polygons:p.use_smooth=True
 attr=md.color_attributes.new(name='VC_Biome',type='FLOAT_COLOR',domain='POINT')
 for i,(x,y,z) in enumerate(verts):
  slope=1-md.vertices[i].normal.z
  greens=lerp([.065,.104,.073],[.16,.22,.14],.45+.35*math.sin(x*.15+y*.11))
  rock=lerp([.18,.19,.20],[.34,.33,.29],.40+.25*math.sin(z*1.7+x*.07))
  shade=lerp(greens,rock,max(smooth(13,28,z),smooth(.1,.45,slope)))
  snow=smooth(27*scale,42*scale,z)*(1-smooth(.25,.55,slope))
  shade=lerp(shade,[.78,.82,.83],snow)
  attr.data[i].color=(*shade,1)
 return o
make_range('FarAlps',49,1.25,8)
make_range('MiddleAlps',18,.96,21)
make_range('NearAlps',-2,.67,82)
bpy.ops.object.camera_add(location=(0,-155,32));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=166;aim(cam,(0,34,25));scene.camera=cam
bpy.ops.object.light_add(type='SUN',location=(-40,-50,60));sun=bpy.context.object;sun.name='LGT_Sun';sun.data.energy=2.8;sun.data.color=(1,.87,.72);sun.data.angle=math.radians(9);aim(sun,(0,10,0))
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.35,.49,.65,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.60
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.cycles.max_bounces=4
scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.resolution_percentage=100
scene.render.resolution_x=1800;scene.render.resolution_y=650;scene.render.filepath=str(OUT/'mountain-panorama.png');bpy.ops.render.render(write_still=True)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'mountain-landscape.blend'),compress=True)
