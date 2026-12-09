extends Node3D
## 놀이판: 판의 부품(땅·펄·말뚝·깨어나는 자리)을 모아 놀이 계산(Sim)에 넘기고, 그 결과를 그린다.

const PX := Sim.PX
const VIEW_PX := 835.0 # 화면에 보이는 가로 너비(웹판과 같게)

var sim := Sim.new()
var bot := false # 테스트가 직접 굴릴 때는 스스로 굴리지 않는다
var view: PlayerView
var lantern: Node3D
var lamp: OmniLight3D
var glass: MeshInstance3D
var body_views: Array = []
var birds: Array = []
var fade: ColorRect
var cam: Camera3D
var t := 0.0
var flash := 0.0
var _shot := {}


func _ready() -> void:
	_inputs()
	collect()
	sim.start()
	view = PlayerView.build()
	add_child(view)
	_make_lantern()
	cam = get_node_or_null("카메라")
	var layer := CanvasLayer.new()
	add_child(layer)
	fade = ColorRect.new()
	fade.color = Color(0, 0, 0, 0)
	fade.set_anchors_preset(Control.PRESET_FULL_RECT)
	fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(fade)
	if DisplayServer.is_touchscreen_available():
		_touch(layer)
	for a in OS.get_cmdline_user_args():
		var kv := a.split("=")
		if kv.size() == 2:
			_shot[kv[0]] = kv[1]
	if _shot.has("shot"):
		_do_shot()
	_draw_state(0.0)
	if cam:
		cam.position.x = _cam_x()


## 판의 부품을 읽어 놀이 계산에 넘긴다(편집기에서 옮긴 자리 그대로)
func collect() -> void:
	sim.statics.clear()
	sim.muds.clear()
	sim.stakes.clear()
	sim.cps.clear()
	for g in get_tree().get_nodes_in_group("ground"):
		sim.statics.append(g.rect())
	for m in get_tree().get_nodes_in_group("mud"):
		var i: Dictionary = m.info()
		sim.muds.append(i)
		sim.statics.append(Rect2(i.x, i.top + Sim.BED, i.w, 200.0)) # 펄 밑의 단단한 바닥
	for s in get_tree().get_nodes_in_group("stake"):
		sim.stakes.append(s.x_px())
	for c in get_tree().get_nodes_in_group("checkpoint"):
		sim.cps.append(c.cp())
	var e := get_node_or_null("판/끝")
	if e:
		sim.end_x = e.global_position.x / PX


func _inputs() -> void:
	var keys := {
		"left": [KEY_LEFT, KEY_A],
		"right": [KEY_RIGHT, KEY_D],
		"jump": [KEY_SPACE, KEY_UP, KEY_W],
		"grab": [KEY_SHIFT, KEY_Z, KEY_E, KEY_X],
	}
	for a in keys:
		if not InputMap.has_action(a):
			InputMap.add_action(a)
		for k in keys[a]:
			var ev := InputEventKey.new()
			ev.physical_keycode = k
			InputMap.action_add_event(a, ev)


func _touch(layer: CanvasLayer) -> void:
	var img := Image.create(128, 128, false, Image.FORMAT_RGBA8)
	for y in 128:
		for x in 128:
			var d := Vector2(x - 64, y - 64).length()
			img.set_pixel(x, y, Color(1, 1, 1, 0.16 if d < 58.0 else (0.5 if d < 62.0 else 0.0)))
	var tex := ImageTexture.create_from_image(img)
	var vp := get_viewport().get_visible_rect().size
	var spots := {"left": Vector2(30, vp.y - 150), "right": Vector2(170, vp.y - 150), "grab": Vector2(vp.x - 300, vp.y - 150), "jump": Vector2(vp.x - 160, vp.y - 150)}
	for a in spots:
		var b := TouchScreenButton.new()
		b.texture_normal = tex
		b.action = a
		b.position = spots[a]
		layer.add_child(b)


func _make_lantern() -> void:
	lantern = Node3D.new()
	add_child(lantern)
	var frame := PlayerView.mat(Color(0.08, 0.07, 0.06))
	PlayerView.box(lantern, Vector3(0.02, 0.14, 0.02), Vector3(0, -0.07, 0), frame)
	PlayerView.box(lantern, Vector3(0.2, 0.03, 0.2), Vector3(0, -0.14, 0), frame)
	PlayerView.box(lantern, Vector3(0.2, 0.03, 0.2), Vector3(0, -0.40, 0), frame)
	var g := StandardMaterial3D.new()
	g.albedo_color = Color(1.0, 0.8, 0.45)
	g.emission_enabled = true
	g.emission = Color(1.0, 0.62, 0.25)
	g.emission_energy_multiplier = 3.0
	glass = PlayerView.box(lantern, Vector3(0.15, 0.23, 0.15), Vector3(0, -0.27, 0), g)
	lamp = OmniLight3D.new()
	lamp.light_color = Color(1.0, 0.66, 0.34)
	lamp.light_energy = 5.0
	lamp.omni_range = 8.0
	lamp.omni_attenuation = 1.1
	lamp.shadow_enabled = true
	lamp.position = Vector3(0, -0.2, 0.25)
	lantern.add_child(lamp)


func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("jump"):
		sim.press_jump()


func _physics_process(dt: float) -> void:
	if bot:
		return
	sim.tick(dt, Input.is_action_pressed("left"), Input.is_action_pressed("right"), Input.is_action_pressed("jump"), Input.is_action_pressed("grab"))
	_events()


func _events() -> void:
	for e in sim.events:
		if e is Dictionary and e.has("wing"):
			_bird(e.wing)
		elif e is String and (e == "heir" or e == "pick"):
			flash = 1.0
		elif e is String and e == "end":
			_restart()
	sim.events.clear()


func _restart() -> void:
	var tw := create_tween()
	tw.tween_property(fade, "color:a", 1.0, 1.2)
	tw.tween_callback(func():
		sim.start())
	tw.tween_property(fade, "color:a", 0.0, 1.0)


func _process(dt: float) -> void:
	t += dt
	_draw_state(dt)


func _cam_x() -> float:
	return (sim.px + 7.0 - VIEW_PX * 0.42 + VIEW_PX * 0.5) * PX


func _draw_state(dt: float) -> void:
	# 아이
	var p3 := Vector3((sim.px + 7.0) * PX, -(sim.py + Sim.PH) * PX, 0.0)
	view.position = p3
	view.visible = not (sim.dead and sim.dead_t > 0.12)
	if not sim.dead:
		view.pose(sim, t, dt)
	# 등불: 들고 있으면 손에, 아니면 떨어진 자리에
	if sim.l_held and view.visible:
		lantern.global_position = view.hand.global_position
		lantern.rotation.z = sin(t * 2.2) * 0.05 - clampf(sim.vx / Sim.SPD, -1, 1) * 0.12
	else:
		lantern.position = lantern.position.lerp(Vector3(sim.lx * PX, -sim.ly * PX + 0.44, 0.15), minf(1.0, dt * 8.0))
		lantern.rotation.z = 0.0
	flash = maxf(0.0, flash - dt * 1.4)
	lamp.light_energy = 5.0 + sin(t * 9.0) * 0.14 + sin(t * 23.0) * 0.1 + flash * 5.0
	# 쓰러진 몸
	while body_views.size() < sim.bodies.size():
		var b := PlayerView.build(true)
		add_child(b)
		body_views.append(b)
	while body_views.size() > sim.bodies.size():
		body_views.pop_front().queue_free()
	for i in sim.bodies.size():
		var b = sim.bodies[i]
		body_views[i].position = Vector3((b.x + 6.0) * PX, -(b.y + 9.0) * PX, 0.0)
		body_views[i].visible = not (sim.dead and sim.dead_t < 0.12 and i == sim.bodies.size() - 1)
	# 넋(흰 새)
	for bd in birds.duplicate():
		bd.t += dt
		bd.n.position += Vector3(1.6, 2.2 + bd.t * 0.8, -1.0) * dt
		bd.a.rotation.x = sin(bd.t * 14.0) * 0.9
		bd.b.rotation.x = -sin(bd.t * 14.0) * 0.9
		if bd.t > 5.0:
			bd.n.queue_free()
			birds.erase(bd)
	# 화면: 아이를 따라가고, 쓰러지면 어두워졌다가 다음 아이가 깨어난다
	if cam:
		cam.position.x = lerpf(cam.position.x, _cam_x(), minf(1.0, dt * 5.0))
	if sim.dead:
		fade.color.a = clampf((sim.dead_t - 0.45) / 0.5, 0.0, 1.0)
	elif not sim.done:
		fade.color.a = maxf(0.0, fade.color.a - dt * 1.6)


func _bird(at: Vector2) -> void:
	var n := Node3D.new()
	n.position = Vector3(at.x * PX, -at.y * PX + 0.3, 0.0)
	add_child(n)
	var w := StandardMaterial3D.new()
	w.albedo_color = Color(1, 1, 1)
	w.emission_enabled = true
	w.emission = Color(0.9, 0.95, 1.0)
	w.emission_energy_multiplier = 0.8
	PlayerView.box(n, Vector3(0.3, 0.09, 0.1), Vector3.ZERO, w)
	var a := Node3D.new()
	n.add_child(a)
	PlayerView.box(a, Vector3(0.16, 0.02, 0.34), Vector3(0, 0, 0.19), w)
	var b := Node3D.new()
	n.add_child(b)
	PlayerView.box(b, Vector3(0.16, 0.02, 0.34), Vector3(0, 0, -0.19), w)
	birds.append({"n": n, "a": a, "b": b, "t": 0.0})


## 화면 찍기(만드는 동안만 쓴다): -- shot=파일 x=자리 run=초 keys=right,grab
func _do_shot() -> void:
	bot = true
	if _shot.has("x"):
		var x := float(_shot.x)
		for i in sim.cps.size():
			if sim.cps[i].x <= x:
				sim.cpi = i
		sim.spawn()
		sim.px = x
	var keys: PackedStringArray = _shot.get("keys", "").split(",")
	var n := int(float(_shot.get("run", "0")) * 120.0)
	for i in n:
		sim.tick(1.0 / 120.0, keys.has("left"), keys.has("right"), keys.has("jump"), keys.has("grab"))
		_events()
		if _shot.has("stopdead") and sim.dead:
			break
	for i in 30:
		_draw_state(1.0 / 30.0)
	if cam:
		cam.position.x = _cam_x()
	for i in 6:
		await get_tree().process_frame
	get_viewport().get_texture().get_image().save_png(_shot.shot)
	get_tree().quit()
