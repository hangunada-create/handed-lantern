extends SceneTree
# 실험판의 첫 장면(main.tscn)을 숫자에서 만들어 낸다. 한 번 만든 뒤에는 편집기에서 손으로 고치면 된다
# (다시 돌리면 손으로 고친 것이 덮어써지니 주의).
const PX := 0.05


func own(n: Node, root: Node) -> void:
	n.owner = root
	for c in n.get_children():
		own(c, root)


func mesh(parent: Node3D, name: String, m: Mesh, pos: Vector3, mat: String, rot := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.name = name
	mi.mesh = m
	mi.position = pos
	mi.rotation_degrees = rot
	mi.material_override = load(mat)
	parent.add_child(mi)
	return mi


func boxm(s: Vector3) -> BoxMesh:
	var b := BoxMesh.new()
	b.size = s
	return b


func _init() -> void:
	var root := Node3D.new()
	root.name = "놀이판"
	root.set_script(load("res://game.gd"))

	# --- 하늘, 안개, 빛 ---
	var env := Environment.new()
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color(0.025, 0.045, 0.13)
	sm.sky_horizon_color = Color(0.78, 0.36, 0.22)
	sm.sky_curve = 0.045
	sm.ground_bottom_color = Color(0.03, 0.04, 0.06)
	sm.ground_horizon_color = Color(0.30, 0.17, 0.16)
	sm.sun_angle_max = 7.0
	sm.sun_curve = 0.12
	sky.sky_material = sm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.32
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 0.95
	env.fog_enabled = true
	env.fog_light_color = Color(0.20, 0.16, 0.22)
	env.fog_density = 0.0055
	env.fog_sky_affect = 0.25
	env.glow_enabled = true
	env.glow_intensity = 0.45
	env.glow_bloom = 0.15
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.08
	env.adjustment_saturation = 1.05
	var we := WorldEnvironment.new()
	we.name = "하늘과 안개"
	we.environment = env
	root.add_child(we)

	var sun := DirectionalLight3D.new()
	sun.name = "지는 해"
	sun.basis = Basis.looking_at(Vector3(0.42, -0.13, 0.9).normalized(), Vector3.UP)
	sun.light_color = Color(1.0, 0.58, 0.36)
	sun.light_energy = 0.9
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 90.0
	root.add_child(sun)

	var cam := Camera3D.new()
	cam.name = "카메라"
	cam.fov = 27.0
	cam.position = Vector3(10, -5.9, 34)
	cam.rotation_degrees = Vector3(-10.0, 0, 0)
	cam.far = 900.0
	root.add_child(cam)

	# --- 판: 땅, 펄, 말뚝, 깨어나는 자리 (웹판 1장의 숫자 그대로) ---
	var lv := Node3D.new()
	lv.name = "판"
	root.add_child(lv)
	var G = load("res://parts/ground.gd")
	var grounds := [
		["왼쪽 끝 바위", -260, -200, 80, 700, true],
		["갯길", -180, 300, 680, 200, false],
		["갯고랑 1", 500, 330, 60, 200, false],
		["갯길 2", 560, 300, 120, 200, false],
		["갯고랑 2", 680, 330, 60, 200, false],
		["갯길 3", 740, 300, 120, 200, false],
		["갯고랑 3", 860, 332, 70, 200, false],
		["말뚝 펄 앞", 930, 300, 130, 200, false],
		["두 펄 사이", 1240, 300, 80, 200, false],
		["넓은 펄 건너", 1552, 300, 420, 200, false],
		["오른쪽 끝 바위", 1972, -200, 80, 700, true],
	]
	for g in grounds:
		var n: Node3D = G.new()
		n.name = g[0]
		n.width_px = g[3]
		n.height_px = g[4]
		n.rock = g[5]
		n.position = Vector3((g[1] + g[3] / 2.0) * PX, -g[2] * PX, 0)
		lv.add_child(n)
	var M = load("res://parts/mud.gd")
	var m1: Node3D = M.new()
	m1.name = "말뚝 펄(삼키는 펄)"
	m1.width_px = 180
	m1.rate = 12
	m1.keeps_body = false
	m1.position = Vector3((1060 + 90) * PX, -300 * PX, 0)
	lv.add_child(m1)
	var m2: Node3D = M.new()
	m2.name = "넓은 펄(몸이 남는다)"
	m2.width_px = 232
	m2.rate = 13
	m2.position = Vector3((1320 + 116) * PX, -300 * PX, 0)
	lv.add_child(m2)
	var st: Node3D = load("res://parts/stake.gd").new()
	st.name = "말뚝"
	st.position = Vector3(1130 * PX, -300 * PX, 0)
	lv.add_child(st)
	var C = load("res://parts/checkpoint.gd")
	var i := 1
	for x in [40, 1000, 1270, 1600]:
		var c: Node3D = C.new()
		c.name = "깨어나는 자리 %d" % i
		c.position = Vector3(x * PX, -300 * PX, 0)
		lv.add_child(c)
		i += 1
	var endn := Node3D.new() # 등불을 들고 여기를 지나면 실험판이 끝난다(처음으로 돌아간다)
	endn.name = "끝"
	endn.position = Vector3(1900 * PX, -300 * PX, 0)
	lv.add_child(endn)
	# 꿈의 문틀(끝)
	var door := Node3D.new()
	door.name = "문틀"
	endn.add_child(door)
	mesh(door, "기둥 왼쪽", boxm(Vector3(0.12, 2.4, 0.12)), Vector3(-0.5, 1.2, -0.6), "res://shaders/wood.tres")
	mesh(door, "기둥 오른쪽", boxm(Vector3(0.12, 2.4, 0.12)), Vector3(0.5, 1.2, -0.6), "res://shaders/wood.tres")
	mesh(door, "상인방", boxm(Vector3(1.2, 0.12, 0.12)), Vector3(0, 2.4, -0.6), "res://shaders/wood.tres")

	# --- 배경: 물 빠진 갯벌, 갯골, 고인 물, 김 양식 지주, 먼 산 ---
	var bg := Node3D.new()
	bg.name = "배경"
	root.add_child(bg)
	var far := PlaneMesh.new()
	far.size = Vector2(900, 500)
	mesh(bg, "먼 갯벌", far, Vector3(45, -15.02, -262), "res://shaders/farflat.tres")
	for q in [[500, 322, 60], [680, 322, 60], [860, 323, 70]]:
		var pm := PlaneMesh.new()
		pm.size = Vector2(q[2] * PX, 16)
		mesh(bg, "고인 물", pm, Vector3((q[0] + q[2] / 2.0) * PX, -q[1] * PX, -6), "res://shaders/water.tres")
	var k := 0
	for q in [[8, -40, 70, 14], [52, -75, 120, -9], [20, -130, 200, 5], [80, -200, 260, -4]]:
		var pm := PlaneMesh.new()
		pm.size = Vector2(q[2], 3.0 + k * 1.6)
		mesh(bg, "갯골 %d" % (k + 1), pm, Vector3(q[0], -15.0, q[1]), "res://shaders/water.tres", Vector3(0, q[3], 0))
		k += 1
	# 김 양식 지주: 가는 말뚝이 줄지어 섰다
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	var pole := CylinderMesh.new()
	pole.top_radius = 0.1
	pole.bottom_radius = 0.14
	pole.height = 3.4
	pole.radial_segments = 5
	mm.mesh = pole
	mm.instance_count = 140
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	for j in 140:
		var row := j / 28
		var col := j % 28
		var x := -30.0 + col * 6.5 + row * 2.1 + rng.randf_range(-0.3, 0.3)
		var z := -70.0 - row * 26.0 + rng.randf_range(-0.5, 0.5)
		var tr := Transform3D(Basis.from_euler(Vector3(rng.randf_range(-0.08, 0.08), 0, rng.randf_range(-0.08, 0.08))), Vector3(x, -15.0 + 1.6, z))
		mm.set_instance_transform(j, tr)
	var mmi := MultiMeshInstance3D.new()
	mmi.name = "김 양식 지주"
	mmi.multimesh = mm
	mmi.material_override = load("res://shaders/dark.tres")
	bg.add_child(mmi)
	# 먼 산(유달산)과 섬
	var hills := [[-90, 70, 17, 5], [-30, 110, 27, 6], [40, 80, 19, 5], [190, 140, 22, 6], [290, 90, 14, 5]]
	k = 0
	for hq in hills:
		var cm := CylinderMesh.new()
		cm.top_radius = hq[1] * 0.08
		cm.bottom_radius = hq[1]
		cm.height = hq[2]
		cm.radial_segments = hq[3]
		mesh(bg, "먼 산 %d" % (k + 1), cm, Vector3(hq[0], -15.0 + hq[2] / 2.0 - 1.0, -420 - k * 14), "res://shaders/dark.tres", Vector3(0, k * 31, 0))
		k += 1

	# --- 앞쪽: 화면 맨 앞을 스치는 검은 말뚝과 줄 ---
	var fg := Node3D.new()
	fg.name = "앞쪽"
	root.add_child(fg)
	for q in [[12, 0.2, 7], [14.5, 0.16, 5], [47, 0.22, 8], [78, 0.18, 6]]:
		var cm := CylinderMesh.new()
		cm.top_radius = q[1] * 0.8
		cm.bottom_radius = q[1]
		cm.height = q[2]
		cm.radial_segments = 6
		mesh(fg, "앞 말뚝", cm, Vector3(q[0], -16.5 + q[2] / 2.0, 13), "res://shaders/dark.tres", Vector3(0, 0, 4))
	mesh(fg, "줄", boxm(Vector3(2.6, 0.04, 0.04)), Vector3(13.25, -11.2, 13), "res://shaders/dark.tres", Vector3(0, 0, -14))

	own(root, root)
	root.owner = null
	var ps := PackedScene.new()
	ps.pack(root)
	print("save ", ResourceSaver.save(ps, "res://main.tscn"))
	quit()
