"""Blender aerial ground albedo; original multiscale meadow/moss/soil material."""
import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.mesh.primitive_plane_add(size=2);plane=bpy.context.object;plane.name='SM_GroundPatch'
m=bpy.data.materials.new('MAT_MeadowAlbedo');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();out=nt.nodes.new('ShaderNodeOutputMaterial');em=nt.nodes.new('ShaderNodeEmission');nt.links.new(em.outputs[0],out.inputs[0]);plane.data.materials.append(m)
coord=nt.nodes.new('ShaderNodeTexCoord')
def noise(scale,detail):
 n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;n.inputs['Roughness'].default_value=.73;nt.links.new(coord.outputs['Generated'],n.inputs['Vector']);return n
patch=noise(5,5);mid=noise(29,4);fine=noise(160,2)
add=nt.nodes.new('ShaderNodeMixRGB');add.blend_type='MIX';add.inputs[0].default_value=.35;nt.links.new(patch.outputs['Fac'],add.inputs[1]);nt.links.new(mid.outputs['Fac'],add.inputs[2])
ramp=nt.nodes.new('ShaderNodeValToRGB');cr=ramp.color_ramp;cr.elements.remove(cr.elements[1])
stops=[(.08,(.025,.046,.017,1)),(.29,(.061,.102,.034,1)),(.43,(.105,.157,.052,1)),(.54,(.174,.218,.083,1)),(.64,(.248,.269,.119,1)),(.78,(.36,.31,.16,1)),(.92,(.44,.37,.22,1))]
for i,(p,c) in enumerate(stops):
 e=cr.elements[0] if i==0 else cr.elements.new(p);e.position=p;e.color=c
nt.links.new(add.outputs[0],ramp.inputs[0])
f=nt.nodes.new('ShaderNodeValToRGB');f.color_ramp.elements[0].position=.25;f.color_ramp.elements[0].color=(.42,.51,.37,1);f.color_ramp.elements[1].position=.72;f.color_ramp.elements[1].color=(1.15,1.10,.99,1);nt.links.new(fine.outputs['Fac'],f.inputs[0])
mul=nt.nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=.72;nt.links.new(ramp.outputs[0],mul.inputs[1]);nt.links.new(f.outputs[0],mul.inputs[2]);nt.links.new(mul.outputs[0],em.inputs['Color'])
bpy.ops.object.camera_add(location=(0,0,4));cam=bpy.context.object;cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=2;scene=bpy.context.scene;scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=6;scene.cycles.use_denoising=False;scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.view_settings.view_transform='Standard'
scene.render.filepath=str(ROOT/'assets'/'sprites'/'ground-meadow.png');bpy.ops.render.render(write_still=True)
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'ground-material.blend'),compress=True)
