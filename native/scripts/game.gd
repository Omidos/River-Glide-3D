extends Node3D
const TerrainScript=preload("res://scripts/terrain.gd")
const SAVE_PATH="user://campaign.json"
const EN_REGIONS=["River Valley","Pacific Islands","Night City","Alps","Arctic","Desert"]
const EN_MISSIONS=["First intercept","Ocean escort","Neon intercept","Matterhorn run","Polar patrol","Canyon sweep","Dawn raid","Carrier calls","Midnight Hammer","Alpine rescue","Ice Falcon","Homecoming"]
var data: Dictionary
var world: Node3D
var plane: Node3D
var ailerons: Array[Node3D]=[]
var elevators: Array[Node3D]=[]
var glows: Array[MeshInstance3D]=[]
var vapors: Array[GPUParticles3D]=[]
var camera: Camera3D
var sun: DirectionalLight3D
var environment: WorldEnvironment
var engine_audio: AudioStreamPlayer
var effects_audio: AudioStreamPlayer
var hud: Label
var mission_hud: Label
var panel: PanelContainer
var title_label: Label
var body_label: Label
var buttons: VBoxContainer
var status_label: Label
var radar_label: Label
var en := false
var level := 1
var points := 0
var unlocked := 1
var completed := false
var phase := "menu"
var previous_phase := ""
var flight_yaw := 0.0
var bank := 0.0
var climb := 0.0
var alt := 16.0
var speed := 22.0
var charge := 100.0
var boost_locked := false
var boost_visual := 0.0
var fire_wait := 0.0
var rocket_wait := 0.0
var roll := 0.0
var roll_wait := 0.0
var objective := 0
var travelled := 0.0
var phase_time := 0.0
var steady := 0.0
var marker: Node3D
var target: Node3D
var destination := Vector3.ZERO
var effects: Array[Dictionary]=[]
var quality := 1.0
var monitor_time := 0.0
var good_time := 0.0
var flight_start := Vector3.ZERO
var arcade_rng := RandomNumberGenerator.new()
var free_flight := false
var audio_on := true
var stage := 0
var landing_axis := Vector3.FORWARD
var smoke := false
var hud_layer: CanvasLayer

func tr2(sv: String, english: String) -> String:
	return english if en else sv

func def() -> Dictionary:
	return data.levels[level-1]

func _ready():
	smoke="--smoke-test" in OS.get_cmdline_user_args()
	data=JSON.parse_string(FileAccess.get_file_as_string("res://data/campaign.json"))
	assert(data.levels.size()==12 and data.regions.size()==6)
	read_save()
	arcade_rng.seed=781
	make_environment()
	make_ui()
	load_level(level)
	menu()
	if smoke: call_deferred("smoke_test")

func make_environment():
	environment=WorldEnvironment.new()
	var env=Environment.new()
	env.background_mode=Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color=Color("#3376aa")
	sky_mat.sky_horizon_color=Color("#dce8f0")
	sky_mat.ground_horizon_color=Color("#b7c7d1")
	sky_mat.ground_bottom_color=Color("#637b86")
	sky.sky_material=sky_mat
	env.sky=sky
	env.ambient_light_source=Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_sky_contribution=0.8
	env.ambient_light_energy=0.9
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	env.fog_enabled=true
	env.fog_density=.0018
	env.fog_light_color=Color("#b9d1e2")
	environment.environment=env
	add_child(environment)
	sun=DirectionalLight3D.new()
	sun.rotation_degrees=Vector3(-39,-30,0)
	sun.light_energy=1.6
	sun.shadow_enabled=true
	sun.directional_shadow_max_distance=180
	add_child(sun)
	camera=Camera3D.new()
	camera.fov=65
	camera.far=1250
	add_child(camera)
	camera.current=true
	engine_audio=AudioStreamPlayer.new()
	var jet := load("res://assets/sounds/jet-loop.wav") as AudioStreamWAV
	jet.loop_mode=AudioStreamWAV.LOOP_FORWARD
	engine_audio.stream=jet
	engine_audio.volume_db=-17
	add_child(engine_audio)
	effects_audio=AudioStreamPlayer.new()
	effects_audio.volume_db=-8
	add_child(effects_audio)

func make_ui():
	hud_layer=CanvasLayer.new()
	add_child(hud_layer)
	var base := Control.new()
	hud_layer.add_child(base)
	base.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	base.mouse_filter=Control.MOUSE_FILTER_IGNORE
	hud=Label.new()
	base.add_child(hud)
	hud.position=Vector2(24,16)
	hud.add_theme_font_size_override("font_size",19)
	hud.add_theme_color_override("font_shadow_color",Color("#111d2a"))
	hud.add_theme_constant_override("shadow_offset_x",2)
	hud.add_theme_constant_override("shadow_offset_y",2)
	mission_hud=Label.new()
	base.add_child(mission_hud)
	mission_hud.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	mission_hud.offset_left=-560
	mission_hud.offset_top=19
	mission_hud.offset_right=-24
	mission_hud.horizontal_alignment=HORIZONTAL_ALIGNMENT_RIGHT
	mission_hud.add_theme_font_size_override("font_size",19)
	mission_hud.add_theme_color_override("font_shadow_color",Color("#111d2a"))
	mission_hud.add_theme_constant_override("shadow_offset_y",2)
	status_label=Label.new()
	base.add_child(status_label)
	status_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	status_label.offset_left=-450
	status_label.offset_right=450
	status_label.offset_top=-55
	status_label.offset_bottom=-15
	status_label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	status_label.add_theme_font_size_override("font_size",17)
	status_label.add_theme_color_override("font_shadow_color",Color.BLACK)
	status_label.add_theme_constant_override("shadow_offset_y",2)
	radar_label=Label.new()
	base.add_child(radar_label)
	radar_label.position=Vector2(24,78)
	radar_label.add_theme_font_size_override("font_size",19)
	radar_label.add_theme_color_override("font_color",Color("#aaf4d6"))
	panel=PanelContainer.new()
	base.add_child(panel)
	panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	panel.offset_left=-280
	panel.offset_right=280
	panel.offset_top=-222
	panel.offset_bottom=222
	var style=StyleBoxFlat.new()
	style.bg_color=Color(0.055,0.10,0.15,.94)
	style.border_color=Color("#507d91")
	style.set_border_width_all(1)
	style.set_corner_radius_all(16)
	style.content_margin_top=24
	style.content_margin_bottom=24
	style.content_margin_left=28
	style.content_margin_right=28
	panel.add_theme_stylebox_override("panel",style)
	var stack:=VBoxContainer.new()
	stack.add_theme_constant_override("separation",12)
	panel.add_child(stack)
	title_label=Label.new()
	title_label.add_theme_font_size_override("font_size",32)
	title_label.add_theme_color_override("font_color",Color("#d3f0f3"))
	stack.add_child(title_label)
	body_label=Label.new()
	body_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	body_label.custom_minimum_size.x=490
	body_label.add_theme_font_size_override("font_size",18)
	stack.add_child(body_label)
	buttons=VBoxContainer.new()
	buttons.add_theme_constant_override("separation",8)
	stack.add_child(buttons)

func show_panel(title: String, body: String, options: Array):
	title_label.text=title
	body_label.text=body
	for b in buttons.get_children():
		buttons.remove_child(b)
		b.queue_free()
	for option in options:
		var b:=Button.new()
		b.text=option[0]
		b.custom_minimum_size.y=42
		b.pressed.connect(option[1])
		buttons.add_child(b)
	panel.show()
	if buttons.get_child_count()>0: buttons.get_child(0).grab_focus()

func menu():
	phase="menu"
	engine_audio.stop()
	show_panel("RIVER GLIDE 3D",tr2("WILD EDITION · Linux\n12 uppdrag · 6 regioner\nFlyg fritt eller fortsätt kampanjen.","WILD EDITION · Linux\n12 missions · 6 regions\nFree flight or continue the campaign."),[
		[tr2("Fortsätt kampanj","Continue campaign"),func(): free_flight=false; load_level(unlocked); briefing()],
		[tr2("Starta om kampanj","Restart campaign"),confirm_restart],
		[tr2("Fri flygning","Free flight"),func(): free_flight=true; load_level(level); start()],
		[tr2("Välj region","Choose region"),choose_region],
		[tr2("Inställningar / English","Settings / Svenska"),settings],
		[tr2("Avsluta","Quit"),func(): get_tree().quit()]
	])

func confirm_restart():
	show_panel(tr2("Starta om?","Restart?"),tr2("Detta nollställer kampanjens sparade framsteg.","This resets saved campaign progress."),[[tr2("Starta om","Restart"),func():points=0;unlocked=1;completed=false;write_save();free_flight=false;load_level(1);briefing()],[tr2("Avbryt","Cancel"),menu]])

func choose_region():
	var opts: Array=[]
	for i in [0,1,2,3,4,5]:
		opts.append([data.regions[i].name if not en else EN_REGIONS[i],func(): free_flight=true;load_level(i+1);start()])
	opts.append([tr2("Tillbaka","Back"),menu])
	show_panel(tr2("Fri flygning","Free flight"),tr2("Sex olika landskap","Six distinct landscapes"),opts)

func settings():
	show_panel(tr2("Inställningar","Settings"),tr2("Grafiken anpassas automatiskt. För äldre GPU:er, starta med --rendering-method gl_compatibility.","Graphics adapt automatically. Older GPUs: start with --rendering-method gl_compatibility."),[
		["English" if not en else "Svenska",func():en=not en;settings()],
		[tr2("Ljud: ","Audio: ")+("ON" if audio_on else "OFF"),func():audio_on=not audio_on;settings()],
		[tr2("Helskärm","Fullscreen"),func():DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if DisplayServer.window_get_mode()==DisplayServer.WINDOW_MODE_FULLSCREEN else DisplayServer.WINDOW_MODE_FULLSCREEN)],
		[tr2("Tillbaka","Back"),menu]
	])

func read_save():
	if smoke or not FileAccess.file_exists(SAVE_PATH): return
	var saved=JSON.parse_string(FileAccess.get_file_as_string(SAVE_PATH))
	if saved is Dictionary:
		unlocked=clampi(int(saved.get("level",1)),1,12)
		points=maxi(0,int(saved.get("score",0)))
		completed=bool(saved.get("done",false))

func write_save():
	if smoke: return
	var file:=FileAccess.open(SAVE_PATH,FileAccess.WRITE)
	if file: file.store_string(JSON.stringify({"level":unlocked,"score":points,"done":completed}))

func load_level(index: int):
	level=clampi(index,1,12)
	stage=int(def().stage)
	if is_instance_valid(world):
		remove_child(world)
		world.queue_free()
	effects.clear()
	world=TerrainScript.new()
	add_child(world)
	world.build(stage)
	var env: Environment=environment.environment
	var sky_mat: ProceduralSkyMaterial=env.sky.sky_material
	var night:=stage==2
	sky_mat.sky_top_color=Color("#0d1d39") if night else Color("#347eb7")
	sky_mat.sky_horizon_color=Color("#435269") if night else Color("#cbdce8")
	env.fog_light_color=Color("#263444") if night else Color("#c8d8e6")
	env.fog_density=.0026 if stage in [2,4] else .0012
	env.ambient_light_energy=.55 if night else .85
	sun.light_color=Color("#83a8e9") if night else Color("#ffecd4")
	sun.light_energy=.45 if night else 1.65
	var start_def: Array=data.regions[stage].start
	flight_yaw=-float(start_def[2])
	alt=16
	bank=0
	climb=0
	speed=22
	charge=100
	boost_locked=false
	boost_visual=0
	rocket_wait=0
	fire_wait=0
	roll=0
	roll_wait=0
	travelled=0
	phase_time=0
	objective=0
	steady=0
	target=null
	marker=null
	flight_start=Vector3(start_def[0],maxf(0,world.sample(start_def[0],start_def[1]))+alt,-float(start_def[1]))
	plane=world.model("aircraft",world,flight_start,1.3)
	ailerons.clear()
	elevators.clear()
	glows.clear()
	vapors.clear()
	for side in ["left","right"]:
		var a: Node3D=world.model("aileron-"+side,plane,Vector3(0,.13,.685),1)
		ailerons.append(a)
		var e: Node3D=world.model("elevator-"+side,plane,Vector3(0,.10,1.62),1)
		elevators.append(e)
		var glow := MeshInstance3D.new()
		var sphere:=SphereMesh.new()
		sphere.radius=.15
		sphere.height=.7
		glow.mesh=sphere
		var m:=StandardMaterial3D.new()
		m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color=Color("#ffb85a")
		m.emission_enabled=true
		m.emission=Color("#ff9851")
		m.emission_energy_multiplier=3
		glow.material_override=m
		plane.add_child(glow)
		glow.position=Vector3(-.2 if side=="left" else .2,0,1.75)
		glow.rotation.x=PI/2
		glow.hide()
		glows.append(glow)
		var mist := GPUParticles3D.new()
		mist.amount=48
		mist.lifetime=1.2
		mist.local_coords=false
		mist.emitting=false
		var pm:=ParticleProcessMaterial.new()
		pm.direction=Vector3(0,0,1)
		pm.spread=8
		pm.gravity=Vector3.ZERO
		pm.initial_velocity_min=.8
		pm.initial_velocity_max=2
		pm.scale_min=.45
		pm.scale_max=1.2
		mist.process_material=pm
		var quad:=QuadMesh.new()
		quad.size=Vector2(.6,.6)
		var vapor_mat:=StandardMaterial3D.new()
		vapor_mat.billboard_mode=BaseMaterial3D.BILLBOARD_ENABLED
		vapor_mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
		vapor_mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
		vapor_mat.albedo_color=Color(0.91,.96,1,.11)
		var image:=Image.create(32,32,false,Image.FORMAT_RGBA8)
		for y in 32:
			for x in 32:
				var fall:=maxf(0,1-Vector2(x-15.5,y-15.5).length()/15.5)
				image.set_pixel(x,y,Color(1,1,1,fall*fall))
		vapor_mat.albedo_texture=ImageTexture.create_from_image(image)
		quad.material=vapor_mat
		mist.draw_pass_1=quad
		plane.add_child(mist)
		mist.position=Vector3(-2.27 if side=="left" else 2.27,.1,.7)
		vapors.append(mist)
	plane.rotation.y=flight_yaw
	camera.position=plane.position+Vector3(0,6,14).rotated(Vector3.UP,flight_yaw)
	camera.look_at(plane.position+Vector3(0,0,-12))
	update_hud()

func briefing():
	phase="briefing"
	var d:=def()
	var goal_text: String=d.brief if not en else ("Complete %d objectives; then "%int(d.goal)+("refuel" if d.finish=="refuel" else "land")+".")
	show_panel(tr2("Uppdrag ","Mission ")+str(level), (d.name if not en else EN_MISSIONS[level-1])+"\n"+goal_text,[[tr2("Starta","Start"),start],[tr2("Tillbaka","Back"),menu]])

func start():
	phase="mission" if free_flight else "takeoff"
	phase_time=0
	panel.hide()
	if audio_on and not smoke: engine_audio.play()
	if not free_flight: spawn_objective()

func spawn_objective():
	if is_instance_valid(target): target.queue_free()
	if is_instance_valid(marker): marker.queue_free()
	var forward:=Vector3(0,0,-1).rotated(Vector3.UP,flight_yaw)
	var p:=plane.position+forward*100
	p.y=maxf(plane.position.y,maxf(0,world.sample(p.x,-p.z))+15)
	var d:=def()
	if "fuel" in d.events:
		marker=ring(p,Color("#4de6a8"))
	elif "bridge" in d.events and not "hit" in d.events:
		marker=ring(p,Color("#8ce7fa"))
	else:
		target=world.model("aircraft",world,p,1.0)
		target.rotation.y=flight_yaw
		marker=ring(p,Color("#f6b66b"))

func ring(p: Vector3,c: Color) -> Node3D:
	var root:=Node3D.new()
	world.add_child(root)
	root.position=p
	root.rotation.y=flight_yaw
	var mi:=MeshInstance3D.new()
	var torus:=TorusMesh.new()
	torus.inner_radius=4.6
	torus.outer_radius=5
	mi.mesh=torus
	mi.rotation.x=PI/2
	var mat:=StandardMaterial3D.new()
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color=c
	mi.material_override=mat
	root.add_child(mi)
	return root

func finish_objective():
	if is_instance_valid(marker): marker.queue_free()
	if is_instance_valid(target): target.queue_free()
	target=null
	marker=null
	phase="refuel" if def().finish=="refuel" else "landing"
	phase_time=0
	steady=0
	if phase=="refuel":
		destination=plane.position+Vector3(0,0,-75).rotated(Vector3.UP,flight_yaw)
		marker=ring(destination,Color("#4de6a8"))
	else:
		var f:=Vector3(0,0,-1).rotated(Vector3.UP,flight_yaw)
		landing_axis=f
		destination=plane.position+f*145
		destination.y=maxf(0,world.sample(destination.x,-destination.z))+1
		if def().finish=="carrier":
			destination.y=maxf(2,destination.y)
		world.runway(destination,flight_yaw,def().finish=="carrier")
		marker=ring(destination+Vector3.UP*7,Color("#75dcec"))

func count_objective():
	objective+=1
	if objective>=int(def().goal) and travelled>=float(def().get("distance",0)):
		finish_objective()
	else: spawn_objective()

func fire(is_rocket: bool):
	if phase!="mission" or free_flight or not is_instance_valid(target): return
	# Arcade-style action: visible marked targets only; no real weapons modelling.
	var delta:=target.position-plane.position
	var f:=Vector3(0,0,-1).rotated(Vector3.UP,flight_yaw)
	if delta.length()>145 or f.dot(delta.normalized())<.78:
		return
	if audio_on and not smoke:
		effects_audio.stream=load("res://assets/sounds/impact.wav")
		effects_audio.play()
	var orb:=MeshInstance3D.new()
	var mesh:=SphereMesh.new()
	mesh.radius=2
	mesh.height=4
	orb.mesh=mesh
	var m:=StandardMaterial3D.new()
	m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color=Color("#ffb559" if is_rocket else "#fee2b2")
	orb.material_override=m
	world.add_child(orb)
	orb.position=target.position
	effects.append({"node":orb,"life":.32})
	count_objective()

func _unhandled_key_input(event):
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode in [KEY_ESCAPE,KEY_P] and phase not in ["menu","briefing","debrief","paused"]:
			previous_phase=phase
			phase="paused"
			engine_audio.stop()
			show_panel(tr2("Paus","Paused"),"",[[tr2("Fortsätt","Resume"),func():phase=previous_phase;panel.hide();if_audio()],[tr2("Huvudmeny","Main menu"),menu]])
		elif event.keycode==KEY_F11:
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if DisplayServer.window_get_mode()==DisplayServer.WINDOW_MODE_FULLSCREEN else DisplayServer.WINDOW_MODE_FULLSCREEN)

func if_audio():
	if audio_on and not smoke: engine_audio.play()

func axis(negative: int, positive: int, neg2: int, pos2: int) -> float:
	return float(Input.is_physical_key_pressed(positive) or Input.is_physical_key_pressed(pos2))-float(Input.is_physical_key_pressed(negative) or Input.is_physical_key_pressed(neg2))

func _physics_process(dt):
	if phase not in ["takeoff","mission","landing","refuel"]: return
	flight_tick(dt)

func flight_tick(dt: float, test_steer := 0.0, test_climb := 0.0, test_boost := false):
	var steer:=axis(KEY_LEFT,KEY_RIGHT,KEY_A,KEY_D) if not smoke else test_steer
	var pitch:=axis(KEY_DOWN,KEY_UP,KEY_S,KEY_W) if not smoke else test_climb
	var joy:=Input.get_connected_joypads()
	var boost:=Input.is_physical_key_pressed(KEY_B) or test_boost
	var roll_pressed:=Input.is_physical_key_pressed(KEY_SHIFT)
	var shoot:=Input.is_physical_key_pressed(KEY_SPACE)
	var rocket:=Input.is_physical_key_pressed(KEY_R)
	if not joy.is_empty():
		var id:int=joy[0]
		var jx:=Input.get_joy_axis(id,JOY_AXIS_LEFT_X)
		var jy:=Input.get_joy_axis(id,JOY_AXIS_LEFT_Y)
		if absf(jx)>.15: steer=jx
		if absf(jy)>.15: pitch=-jy
		boost=boost or Input.is_joy_button_pressed(id,JOY_BUTTON_RIGHT_SHOULDER)
		shoot=shoot or Input.is_joy_button_pressed(id,JOY_BUTTON_A)
		rocket=rocket or Input.is_joy_button_pressed(id,JOY_BUTTON_X)
		roll_pressed=roll_pressed or Input.is_joy_button_pressed(id,JOY_BUTTON_LEFT_SHOULDER)
	bank=lerpf(bank,steer*.78,1-exp(-4*dt))
	climb=lerpf(climb,pitch,1-exp(-5*dt))
	flight_yaw-=bank*.9*dt
	alt=clampf(alt+climb*13*dt,5,85)
	if not boost: boost_locked=false
	var active:=boost and not boost_locked and charge>0
	charge=clampf(charge+(-28 if active else 18)*dt,0,100)
	if charge==0: boost_locked=true
	boost_visual=lerpf(boost_visual,float(active and charge>0),minf(1,dt*9))
	speed=(22 if phase!="landing" else 18)*(1+.62*boost_visual)
	var forward:=Vector3(0,0,-1).rotated(Vector3.UP,flight_yaw)
	plane.position+=forward*speed*dt
	var x:=clampf(plane.position.x,-480,992)
	var z:=clampf(-plane.position.z,-480,992)
	if x!=plane.position.x or z!=-plane.position.z:
		flight_yaw+=PI
		plane.position.x=x
		plane.position.z=-z
	var terrain_h:=maxf(0,world.sample(plane.position.x,-plane.position.z))
	var ahead:=maxf(0,world.sample(plane.position.x+forward.x*20,-plane.position.z-forward.z*20))
	var wanted_y:=maxf(terrain_h+alt,ahead+6)
	if phase=="landing" and plane.position.distance_to(destination)<80: wanted_y=maxf(terrain_h+alt,destination.y+alt)
	plane.position.y=maxf(terrain_h+5,lerpf(plane.position.y,wanted_y,1-exp(-dt*2.7)))
	roll_wait=maxf(0,roll_wait-dt)
	roll=maxf(0,roll-dt)
	if roll_pressed and roll_wait==0:
		roll=.85
		roll_wait=4
	plane.rotation=Vector3(climb*.12,flight_yaw,-bank+(TAU*(1-roll/.85) if roll>0 else 0))
	for i in 2:
		ailerons[i].rotation.x=bank*(.48 if i==0 else -.48)
		elevators[i].rotation.x=climb*.44
		glows[i].visible=boost_visual>.12
		glows[i].scale=Vector3(1,1+boost_visual*3,1)
		vapors[i].emitting=absf(bank)+absf(climb)*.45>.35
	camera.position=camera.position.lerp(plane.position+Vector3(0,5.4,14).rotated(Vector3.UP,flight_yaw),1-exp(-dt*6))
	camera.look_at(plane.position+forward*13+Vector3.UP*.8)
	camera.fov=lerpf(camera.fov,65+boost_visual*6,dt*3)
	engine_audio.pitch_scale=.88+boost_visual*.36
	travelled+=speed*dt
	phase_time+=dt
	fire_wait=maxf(0,fire_wait-dt)
	rocket_wait=maxf(0,rocket_wait-dt)
	if shoot and fire_wait==0:
		fire_wait=.21
		fire(false)
	if rocket and rocket_wait==0:
		rocket_wait=1.35
		fire(true)
	if phase=="takeoff" and phase_time>=3:
		phase="mission"
	if phase=="mission" and not free_flight and is_instance_valid(marker):
		if "fuel" in def().events and objective>=int(def().goal) and travelled>=float(def().get("distance",0)):
			finish_objective()
		elif not is_instance_valid(target) and plane.position.distance_to(marker.position)<7:
			count_objective()
		elif plane.position.distance_to(marker.position)>205:
			spawn_objective()
	if phase=="landing":
		if plane.position.distance_to(destination)<65 and alt<10 and absf(bank)<.6 and forward.dot(landing_axis)>.65:
			steady+=dt
			if steady>=2: debrief()
		else: steady=0
	if phase=="refuel":
		if is_instance_valid(marker) and plane.position.distance_to(marker.position)>130: marker.position=plane.position+forward*65
		if absf(bank)<.35 and absf(climb)<.35:
			steady+=dt
			if steady>=3: debrief()
		else: steady=0
	for i in range(effects.size()-1,-1,-1):
		var effect:=effects[i]
		effect.life-=dt
		effect.node.scale*=1+dt*6
		if effect.life<=0:
			effect.node.queue_free()
			effects.remove_at(i)
	update_hud()

func debrief():
	phase="debrief"
	engine_audio.stop()
	points+=int(def().points)
	unlocked=mini(12,maxi(unlocked,level+1))
	completed=level==12
	write_save()
	show_panel(tr2("Uppdrag klart!","Mission complete!"),tr2("Poäng: ","Score: ")+str(points),[[tr2("Nästa uppdrag","Next mission"),func():load_level(mini(level+1,12));briefing()],[tr2("Huvudmeny","Main menu"),menu]])

func update_hud():
	hud.text="SPD %03d   ALT %03d\nBOOST %03d%%   FPS %d"%[speed,alt,charge,Engine.get_frames_per_second()]
	radar_label.text=""
	if is_instance_valid(marker):
		var d:=marker.position-plane.position
		var direction:=d.rotated(Vector3.UP,-flight_yaw)
		var arrow: String="↑" if direction.z<0 and absf(direction.x)<absf(direction.z)*.6 else ("→" if direction.x>0 else "←")
		if direction.z>0 and absf(direction.x)<absf(direction.z)*.6: arrow="↓"
		radar_label.text=arrow+" "+str(roundi(d.length()))+" m"
	mission_hud.text=(EN_REGIONS[stage] if en else data.regions[stage].name)+"\n"+str(objective)+" / "+str(def().goal)+"   "+str(points)
	var txt:=tr2("WASD / pilar · B efterbrännare · mellanslag · R · P paus","WASD / arrows · B boost · Space · R · P pause")
	if phase=="landing": txt=tr2("Följ landningsringen · sänk höjden","Follow landing ring · descend")
	elif phase=="refuel": txt=tr2("Håll flyget plant och stadigt","Fly level and steady")
	elif phase=="mission" and is_instance_valid(marker):
		txt+= "   ·   "+str(roundi(plane.position.distance_to(marker.position)))
	status_label.text=txt

func _process(dt):
	if smoke: return
	monitor_time+=dt
	if monitor_time<2: return
	monitor_time=0
	var fps:=Engine.get_frames_per_second()
	if fps<48:
		quality=maxf(.65,quality-.07)
		good_time=0
	elif fps>59:
		good_time+=2
		if good_time>=8:
			quality=minf(1.0,quality+.05)
			good_time=0
	if RenderingServer.get_current_rendering_method()!="gl_compatibility":
		get_viewport().scaling_3d_scale=quality
	sun.shadow_enabled=quality>.72

func smoke_test():
	for i in range(1,13):
		load_level(i)
		assert(world.heights.size()==193*193)
		assert(plane.get_child_count()>4)
		free_flight=false
		start()
		for frame in 200: flight_tick(1.0/60,0.35,0.1,true)
		assert(travelled>50 and charge<40 and phase=="mission")
		travelled=maxf(travelled,float(def().get("distance",0)))
		for j in range(int(def().goal)):
			if is_instance_valid(target):
				target.position=plane.position+Vector3(0,0,-50).rotated(Vector3.UP,flight_yaw)
				fire(false)
			else:
				marker.position=plane.position
				flight_tick(1.0/60)
			assert(objective==j+1)
		assert(phase in ["landing","refuel"])
		if phase=="landing":
			alt=6
			bank=0
			climb=0
			plane.position=destination-landing_axis*35+Vector3.UP*6
			flight_yaw=atan2(-landing_axis.x,-landing_axis.z)
			for j in 128: flight_tick(1.0/60)
		else:
			bank=0
			climb=0
			for j in 190: flight_tick(1.0/60)
		assert(phase=="debrief")
		await get_tree().process_frame
	print("WILD_SMOKE_OK: 12 levels, 6 imported heightfields, flight/boost, objectives and debrief")
	get_tree().quit()
