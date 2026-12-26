extends Node3D
const N = 193
const STEP = 8.0
const MIN = -512.0
var heights: PackedFloat32Array
var stage: int
var rng = RandomNumberGenerator.new()
var models: Dictionary = {}
var terrain_mesh: MeshInstance3D

func sample(x: float, z: float) -> float:
	var u := clampf((x-MIN)/STEP,0,N-1.001)
	var v := clampf((z-MIN)/STEP,0,N-1.001)
	var i := floori(u)
	var j := floori(v)
	return lerpf(lerpf(heights[j*N+i],heights[j*N+i+1],u-i),lerpf(heights[(j+1)*N+i],heights[(j+1)*N+i+1],u-i),v-j)

func mat(col: Color, rough := 0.9) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color=col
	m.roughness=rough
	return m

func box(parent: Node3D, pos: Vector3, size: Vector3, material: Material) -> MeshInstance3D:
	var m := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size=size
	m.mesh=b
	m.material_override=material
	parent.add_child(m)
	m.position=pos
	return m

func beam(parent: Node3D, a: Vector3, b: Vector3, width: float, material: Material):
	var d := b-a
	var m := box(parent,(a+b)*0.5,Vector3(width,width,d.length()),material)
	m.look_at(parent.to_global(b),Vector3.UP if absf(d.normalized().y)<0.99 else Vector3.FORWARD)

func model(id: String, parent: Node3D, pos: Vector3, s: float) -> Node3D:
	if not models.has(id):
		models[id]=load("res://assets/models/"+id+".glb")
	var n: Node3D=models[id].instantiate()
	parent.add_child(n)
	n.position=pos
	n.scale=Vector3.ONE*s
	return n

func color_at(h: float, slope: float, x: float, z: float) -> Color:
	var land := [Color("#486344"),Color("#638950"),Color("#615f5a"),Color("#637655"),Color("#768a9a"),Color("#ae7950")][stage] as Color
	var rock := [Color("#69665b"),Color("#796b57"),Color("#595c61"),Color("#676a6a"),Color("#8da8bb"),Color("#8e5039")][stage] as Color
	var c := land.lerp(rock,clampf(slope*1.6,0,1))
	if h<1.6:
		c=Color("#b2a183") if stage!=4 else Color("#aecad1")
	if stage==3 and h>36 or stage==4 and h>8:
		c=c.lerp(Color("#e1eaf0"),clampf((h-(30 if stage==3 else 5))/17,0,1))
	return c.darkened(0.09*(0.5+0.5*sin(x*0.21+cos(z*0.17)*2.0)))

func build(which: int):
	stage=which
	rng.seed=1007+stage
	heights=FileAccess.get_file_as_bytes("res://data/region%d.bin"%stage).to_float32_array()
	var vertices := PackedVector3Array()
	var normals := PackedVector3Array()
	var colors := PackedColorArray()
	var indices := PackedInt32Array()
	for j in N:
		for i in N:
			var x := MIN+i*STEP
			var z := MIN+j*STEP
			var h := heights[j*N+i]
			var dx := (sample(x+STEP,z)-sample(x-STEP,z))/(2*STEP)
			var dz := (sample(x,z+STEP)-sample(x,z-STEP))/(2*STEP)
			vertices.append(Vector3(x,h,-z))
			normals.append(Vector3(-dx,1,dz).normalized())
			colors.append(color_at(h,Vector2(dx,dz).length(),x,z))
			if i<N-1 and j<N-1:
				var k := j*N+i
				indices.append_array(PackedInt32Array([k,k+N,k+1,k+1,k+N,k+N+1]))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=vertices
	arrays[Mesh.ARRAY_NORMAL]=normals
	arrays[Mesh.ARRAY_COLOR]=colors
	arrays[Mesh.ARRAY_INDEX]=indices
	var mesh := ArrayMesh.new()
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	terrain_mesh=MeshInstance3D.new()
	terrain_mesh.mesh=mesh
	var m := mat(Color.WHITE)
	m.vertex_color_use_as_albedo=true
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	terrain_mesh.material_override=m
	add_child(terrain_mesh)
	var ocean := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size=Vector2(1536,1536)
	ocean.mesh=plane
	var wm := ShaderMaterial.new()
	wm.shader=preload("res://scripts/water.gdshader")
	ocean.material_override=wm
	add_child(ocean)
	ocean.position=Vector3(256,0,-256)
	ocean.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	props()
	if stage in [0,2,5]:
		for z in [80.0,220.0,380.0,530.0]:
			bridge(z)

func props():
	var tree_name := ["pine-high","palm","house","pine-high","iceberg","mesa"][stage] as String
	# GPU instancing each mesh surface from the existing Blender model.
	var prototype := model(tree_name,self,Vector3.ZERO,1)
	var meshes := prototype.find_children("*","MeshInstance3D",true,false)
	for item in meshes:
		var inst := MultiMeshInstance3D.new()
		var mm := MultiMesh.new()
		mm.transform_format=MultiMesh.TRANSFORM_3D
		mm.mesh=item.mesh
		var placements: Array[Transform3D]=[]
		rng.seed=122+stage
		for i in 720:
			var x := rng.randf_range(-500,1000)
			var z := rng.randf_range(-500,1000)
			var h := sample(x,z)
			if (stage==4 and h<-1) or (stage!=4 and h>2 and h< (25 if stage==3 else 100)):
				var s := rng.randf_range(2.4,5.4)
				if stage==2: s*=2.0
				var t := Transform3D(Basis(Vector3.UP,rng.randf()*TAU).scaled(Vector3.ONE*s),Vector3(x,maxf(0,h)+s*0.35,-z))
				placements.append(t*prototype.transform.affine_inverse()*item.global_transform)
		mm.instance_count=placements.size()
		for i in placements.size(): mm.set_instance_transform(i,placements[i])
		inst.multimesh=mm
		add_child(inst)
	prototype.queue_free()

func bridge(z: float):
	var center := 0.0
	if stage==0: center=26*sin(z*.014)+12*sin(z*.029)
	elif stage==2: center=16*sin(z*.008)
	else: center=17*sin((z-250)*.018)+8*sin(z*.033)
	var half := 42.0 if stage!=5 else 27.0
	var deck_y := maxf(maxf(sample(center-half,z),sample(center+half,z))+2,7)
	var steel := mat(Color("#657985"),0.54)
	var concrete := mat(Color("#a5a197"))
	var asphalt := mat(Color("#39424a"))
	box(self,Vector3(center,deck_y,-z),Vector3(half*2,0.8,7),asphalt)
	for x in [center-half,center-half*.38,center+half*.38,center+half]:
		var ground := sample(x,z)
		box(self,Vector3(x,(ground+deck_y)*.5,-z),Vector3(2.8,deck_y-ground,8),concrete)
	for side in [-1,1]:
		var zz: float = -z+side*3.1
		for i in 8:
			var x := center-half+i*half/4
			var xx := x+half/4
			beam(self,Vector3(x,deck_y+1,zz),Vector3(xx,deck_y+1,zz),.32,steel)
			beam(self,Vector3(x,deck_y+1,zz),Vector3(x,deck_y+6,zz),.32,steel)
			beam(self,Vector3(x,deck_y+6,zz),Vector3(xx,deck_y+6,zz),.32,steel)
			beam(self,Vector3(x,deck_y+1,zz),Vector3(xx,deck_y+6,zz),.23,steel)
		beam(self,Vector3(center+half,deck_y+1,zz),Vector3(center+half,deck_y+6,zz),.32,steel)

func runway(at: Vector3, yaw: float, carrier: bool):
	var root:=Node3D.new()
	add_child(root)
	root.position=at
	root.rotation.y=yaw
	var asphalt := mat(Color("#343a40"))
	var paint := mat(Color("#d8e5e3"))
	if carrier:
		box(root,Vector3(0,-2.1,0),Vector3(21,3.8,120),mat(Color("#556671")))
		box(root,Vector3(8,3,14),Vector3(4,5,14),mat(Color("#9ca6aa")))
	else:
		var base_h:=maxf(0,at.y)
		box(root,Vector3(0,-base_h*.5,0),Vector3(19,base_h,116),mat(Color("#807d73")))
	box(root,Vector3.ZERO,Vector3(18,0.4,116),asphalt)
	for i in 10: box(root,Vector3(0,0.23,-48+i*10),Vector3(.34,.03,4),paint)
	for side in [-1,1]:
		box(root,Vector3(side*8.3,.24,0),Vector3(.3,.03,114),paint)
