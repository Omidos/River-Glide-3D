"""Original game art. Run: blender -b --factory-startup --python blender/generate_assets.py
Based on Blender Skills director, vehicle, hard surface, vegetation, environment,
asset optimization and export workflows. All geometry is fictional and decorative.
"""
import bpy, bmesh, math, random, json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets'/'models'; OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
random.seed(347)
def material(name,color,metal=0,rough=.7):
 m=bpy.data.materials.new('MAT_'+name);m.diffuse_color=(*color,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
skin=material('SilverBlue',(.34,.45,.52),.65,.37); panels=material('Graphite',(.07,.105,.15),.42,.4); trim=material('Amber',(.86,.29,.055),.3,.36)
glass=material('Cockpit',(.045,.15,.22),.55,.19); polished=material('PolishedEdges',(.65,.71,.72),.75,.28)
leaf=material('Pine',(.17,.30,.15),0,.87); plaster=material('Plaster',(.49,.43,.33),0,.9);roof=material('Roof',(.25,.095,.065),0,.82)
hull=material('MarineHull',(.09,.18,.23),.15,.45);deck=material('Deck',(.58,.13,.048),.12,.58);white=material('Ivory',(.8,.76,.61),.05,.48)
def collection(n):
 c=bpy.data.collections.new('COL_'+n);bpy.context.scene.collection.children.link(c);return c
def assign(o,c,n,m):
 o.name='SM_'+n
 for old in list(o.users_collection):old.objects.unlink(o)
 c.objects.link(o);o.data.materials.append(m)
 return o
def mesh(c,n,verts,faces,m,smooth=False):
 data=bpy.data.meshes.new('M_'+n);data.from_pydata(verts,[],faces);data.update()
 bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(data);bm.free();data.update()
 o=bpy.data.objects.new('SM_'+n,data);c.objects.link(o);data.materials.append(m)
 for p in data.polygons:p.use_smooth=smooth
 return o
def box(c,n,loc,dimensions,m,bevel=.02):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=assign(bpy.context.object,c,n,m);o.dimensions=dimensions
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  mod=o.modifiers.new('Edge highlights','BEVEL');mod.width=bevel;mod.segments=2
  mod=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
def ellipsoid(c,n,loc,scale,m,segments=20,rings=12):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=loc);o=assign(bpy.context.object,c,n,m);o.scale=scale
 for p in o.data.polygons:p.use_smooth=True
 return o
def loft(c,n,rings,m,segments=20):
 v=[];f=[]
 for y,rx,rz,z in rings:
  for i in range(segments):
   a=math.tau*i/segments;v.append((rx*math.cos(a),y,z+rz*math.sin(a)))
 for j in range(len(rings)-1):
  for i in range(segments): a=j*segments+i;b=j*segments+(i+1)%segments;f.append((a,b,b+segments,a+segments))
 f.extend([tuple(reversed(range(segments))),tuple(range((len(rings)-1)*segments,len(rings)*segments))])
 return mesh(c,n,v,f,m,True)
def slab(c,n,poly,z,depth,m):
 l=len(poly);v=[(x,y,z+d) for d in (-depth/2,depth/2) for x,y in poly];f=[tuple(reversed(range(l))),tuple(range(l,2*l))]
 f.extend((i,(i+1)%l,(i+1)%l+l,i+l) for i in range(l));o=mesh(c,n,v,f,m)
 mod=o.modifiers.new('Small chamfer','BEVEL');mod.width=.018;mod.segments=2
 o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o
air=collection('Aircraft')
loft(air,'Aircraft_Fuselage',[(-1.85,.18,.15,.09),(-1.45,.32,.27,.11),(-.52,.40,.34,.12),(.42,.39,.33,.13),(1.2,.27,.23,.13),(1.9,.13,.13,.09),(2.38,.025,.025,.08)],skin,28)
ellipsoid(air,'Aircraft_Canopy',(0,.72,.40),(.26,.65,.24),glass,24,12)
for side in [-1,1]:
 s=side
 slab(air,'SweptWing',[(s*.28,1.08),(s*2.35,-.52),(s*2.35,-.78),(s*.39,-.64)],.13,.13,skin)
 slab(air,'WingPanel',[(s*.65,.58),(s*2.16,-.51),(s*2.21,-.57),(s*.78,-.02)],.208,.015,polished)
 slab(air,'WingAccent',[(s*1.72,-.21),(s*2.26,-.59),(s*2.26,-.72),(s*1.70,-.47)],.21,.016,trim)
 slab(air,'Tailplane',[(s*.16,-.55),(s*1.23,-1.62),(s*1.12,-1.8),(s*.21,-1.52)],.10,.10,skin)
 n=ellipsoid(air,'EngineCowling',(s*.265,-.35,.055),(.265,1.18,.25),panels,20,10)
 fin=mesh(air,'TailFin',[(s*.36,-.9,.19),(s*.55,-1.54,.99),(s*.56,-1.79,.93),(s*.38,-1.66,.19),(s*.44,-.9,.19),(s*.63,-1.54,.99),(s*.64,-1.79,.93),(s*.46,-1.66,.19)],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],panels)
 box(air,'TipMarker',(s*2.29,-.71,.19),(.115,.16,.075),trim if s<0 else polished,.02)
 # decorative panel seams, subtle and non-functional
 for y in [-.5,.0,.5]:
  box(air,'PanelLine',(s*.24,y,.415),(.012,.065,.012),panels,.002)
boat=collection('Boat')
loft(boat,'BoatHull',[(-1.85,.60,.25,.42),(-1.45,.98,.40,.42),(.72,.98,.39,.42),(1.40,.63,.31,.43),(1.85,.06,.12,.43)],hull,16)
slab(boat,'BoatDeck',[(-.78,-1.42),(.78,-1.42),(.88,.7),(.50,1.32),(0,1.75),(-.50,1.32),(-.88,.7)],.78,.11,deck)
box(boat,'Cabin',(0,-.05,1.03),(.93,1.0,.48),white,.065)
box(boat,'CabinWindow',(0,.46,1.12),(.78,.045,.23),glass,.012)
for s in [-1,1]:
 for y in [-.35,.05,.32]:box(boat,'SideWindow',(s*.47,y,1.12),(.025,.19,.17),glass,.006)
 box(boat,'DeckRail',(s*.79,-.67,.89),(.045,1.23,.055),polished,.01)
box(boat,'Mast',(0,-.45,1.42),(.065,.065,.73),polished,.012)
def foliage(name,segments,tiers):
 c=collection(name);v=[];f=[]
 # one tapered, irregular canopy, multiple overlapping whorls, origin centered
 for k in range(tiers):
  z=-.46+k*(.74/max(1,tiers-1));r=1.0*(1-k/(tiers+1))**1.25
  start=len(v)
  v.append((0,0,z-.045))
  for j in range(segments):
   a=math.tau*j/segments;rr=r*(.83+.24*random.random())
   v.append((rr*math.cos(a),rr*math.sin(a),z+.025*random.random()))
  v.append((0,0,min(.5,z+.33)))
  top=len(v)-1
  for j in range(segments):
   a=start+1+j;b=start+1+(j+1)%segments;f.extend([(start,b,a),(a,b,top)])
 return c,mesh(c,name,v,f,leaf,False)
tree0,tree0m=foliage('Pine_LOD0',11,5);tree1,tree1m=foliage('Pine_LOD1',7,3);tree2,tree2m=foliage('Pine_LOD2',5,2)
house=collection('House')
box(house,'HouseWalls',(0,0,0),(2.4,2.4,1),plaster,.035)
mesh(house,'HouseRoof',[(-1.32,-1.3,.49),(1.32,-1.3,.49),(1.32,1.3,.49),(-1.32,1.3,.49),(0,-1.3,1.05),(0,1.3,1.05)],[(0,4,1),(3,2,5),(0,3,5,4),(1,4,5,2),(0,1,2,3)],roof)
for x in [-.65,.65]:
 for y in [-1.22,1.22]:box(house,'Window',(x,y,.04),(.38,.035,.32),glass,.01)
box(house,'Door',(0,1.225,-.16),(.38,.035,.66),white,.01)
# Export selected collection; apply evaluated transforms and join for predictable GLB primitives.
reports={}
def export(c,file,maxtris):
 bpy.ops.object.select_all(action='DESELECT')
 for o in c.objects:o.select_set(True)
 bpy.context.view_layer.objects.active=list(c.objects)[0]
 deps=bpy.context.evaluated_depsgraph_get();tris=0
 for o in c.objects:
  m=o.evaluated_get(deps).to_mesh();m.calc_loop_triangles();tris+=len(m.loop_triangles);o.evaluated_get(deps).to_mesh_clear()
 if tris>maxtris:raise RuntimeError(f'{file}: {tris} exceeds {maxtris}')
 bpy.ops.export_scene.gltf(filepath=str(OUT/(file+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_normals=True,export_texcoords=False,export_materials='EXPORT')
 reports[file]={'triangles':tris,'objects':len(c.objects),'bytes':(OUT/(file+'.glb')).stat().st_size}
for c,n,b in [(air,'aircraft',14000),(boat,'boat',8000),(tree0,'pine-high',140),(tree1,'pine-mid',80),(tree2,'pine-low',30),(house,'house',2000)]:export(c,n,b)
# A reusable Geometry Nodes scatter preview in the .blend source, kept out of
# game exports. Three.js performs the actual deterministic runtime instancing.
preview=collection('ScatterPreview')
ground=mesh(preview,'ScatterSurface',[(-6,-6,0),(6,-6,0),(6,6,0),(-6,6,0)],[(0,1,2,3)],plaster)
ng=bpy.data.node_groups.new('GN_PineScatter_v01','GeometryNodeTree')
ng.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
ng.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
ni=ng.nodes.new('NodeGroupInput');no=ng.nodes.new('NodeGroupOutput')
dist=ng.nodes.new('GeometryNodeDistributePointsOnFaces');dist.inputs['Density'].default_value=.18;dist.inputs['Seed'].default_value=347
inst=ng.nodes.new('GeometryNodeInstanceOnPoints');info=ng.nodes.new('GeometryNodeObjectInfo');info.inputs['Object'].default_value=tree0m
rand=ng.nodes.new('FunctionNodeRandomValue');rand.data_type='FLOAT_VECTOR';rand.inputs['Min'].default_value=(.55,.55,1.3);rand.inputs['Max'].default_value=(1,1,2.4)
ng.links.new(ni.outputs['Geometry'],dist.inputs['Mesh']);ng.links.new(dist.outputs['Points'],inst.inputs['Points']);ng.links.new(info.outputs['Geometry'],inst.inputs['Instance']);ng.links.new(rand.outputs['Value'],inst.inputs['Scale']);ng.links.new(inst.outputs['Instances'],no.inputs['Geometry'])
mod=ground.modifiers.new('GN_PineScatter','NODES');mod.node_group=ng;ground.hide_render=True;ground.hide_set(True)
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender'/'river-assets.blend'))
(ROOT/'docs'/'asset-audit.json').write_text(json.dumps(reports,indent=2))
print(json.dumps(reports))
