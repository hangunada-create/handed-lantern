class_name PlayerView
extends Node3D
## 아이의 모습: 쪽빛 저고리, 머리에 흰 수건. 지금은 기본 도형을 이어 붙였고 몸짓은 계산으로 만든다.
## (모델링한 아이로 바꿀 때는 이 파일만 바꾸면 된다. 놀이 계산은 sim.gd에 따로 있다.)

var torso: Node3D
var head: Node3D
var leg_a: Node3D
var leg_b: Node3D
var arm_l: Node3D # 등불 드는 팔
var arm_f: Node3D # 빈 팔
var tail: Node3D
var hand: Node3D # 등불이 매달리는 자리


static func mat(c: Color, rough := 0.9) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m


static func box(parent: Node3D, size: Vector3, pos: Vector3, m: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size = size
	mi.mesh = b
	mi.position = pos
	mi.material_override = m
	parent.add_child(mi)
	return mi


static func build(lying := false) -> PlayerView:
	var v := PlayerView.new()
	var indigo := mat(Color(0.15, 0.22, 0.42))
	var cloth := mat(Color(0.62, 0.58, 0.5))
	var skin := mat(Color(0.93, 0.76, 0.62), 0.7)
	var white := mat(Color(0.93, 0.92, 0.86), 0.8)
	var hair := mat(Color(0.07, 0.06, 0.06))
	# 다리 둘(엉덩이에서 흔들린다)
	v.leg_a = Node3D.new()
	v.leg_a.position = Vector3(0, 0.46, 0.09)
	v.add_child(v.leg_a)
	box(v.leg_a, Vector3(0.15, 0.46, 0.15), Vector3(0, -0.23, 0), cloth)
	v.leg_b = Node3D.new()
	v.leg_b.position = Vector3(0, 0.46, -0.09)
	v.add_child(v.leg_b)
	box(v.leg_b, Vector3(0.15, 0.46, 0.15), Vector3(0, -0.23, 0), cloth)
	# 몸통(저고리는 아래가 살짝 퍼진다)
	v.torso = Node3D.new()
	v.torso.position = Vector3(0, 0.46, 0)
	v.add_child(v.torso)
	box(v.torso, Vector3(0.30, 0.34, 0.40), Vector3(0, 0.29, 0), indigo)
	box(v.torso, Vector3(0.36, 0.16, 0.46), Vector3(0, 0.06, 0), indigo)
	box(v.torso, Vector3(0.02, 0.2, 0.1), Vector3(0.155, 0.34, 0.03), white) # 옷고름
	# 팔
	v.arm_l = Node3D.new()
	v.arm_l.position = Vector3(0.02, 0.42, 0.25)
	v.torso.add_child(v.arm_l)
	box(v.arm_l, Vector3(0.1, 0.38, 0.1), Vector3(0, -0.19, 0), indigo)
	box(v.arm_l, Vector3(0.09, 0.08, 0.09), Vector3(0, -0.41, 0), skin)
	v.hand = Node3D.new()
	v.hand.position = Vector3(0, -0.46, 0)
	v.arm_l.add_child(v.hand)
	v.arm_f = Node3D.new()
	v.arm_f.position = Vector3(0.02, 0.42, -0.25)
	v.torso.add_child(v.arm_f)
	box(v.arm_f, Vector3(0.1, 0.38, 0.1), Vector3(0, -0.19, 0), indigo)
	box(v.arm_f, Vector3(0.09, 0.08, 0.09), Vector3(0, -0.41, 0), skin)
	# 머리와 흰 수건
	v.head = Node3D.new()
	v.head.position = Vector3(0, 0.50, 0)
	v.torso.add_child(v.head)
	var hm := MeshInstance3D.new()
	var s := SphereMesh.new()
	s.radius = 0.21
	s.height = 0.42
	s.radial_segments = 10
	s.rings = 6
	hm.mesh = s
	hm.position = Vector3(0, 0.2, 0)
	hm.material_override = skin
	v.head.add_child(hm)
	box(v.head, Vector3(0.36, 0.2, 0.40), Vector3(-0.06, 0.28, 0), hair)
	box(v.head, Vector3(0.44, 0.1, 0.45), Vector3(0, 0.3, 0), white) # 수건
	v.tail = Node3D.new()
	v.tail.position = Vector3(-0.2, 0.3, 0.06)
	v.head.add_child(v.tail)
	box(v.tail, Vector3(0.04, 0.26, 0.11), Vector3(0, -0.13, 0), white) # 수건 끝
	if lying:
		v.rotation.z = -PI / 2.0 + 0.12
		v.arm_f.rotation.z = 2.4
		v.arm_l.rotation.z = 2.0
		v.leg_a.rotation.z = 0.25
		v.head.rotation.z = -0.3
	return v


## 놀이 계산의 상태를 몸짓으로 옮긴다
func pose(sim: Sim, t: float, dt: float) -> void:
	var ph := sim.walk_t * 11.0
	var sw := sin(ph) if sim.moving and sim.on_ground else 0.0
	var k := minf(1.0, dt * 14.0)
	var air := not sim.on_ground
	var stuck := sim.sink > 0.0
	rotation.y = lerp_angle(rotation.y, 0.0 if sim.face > 0 else PI, minf(1.0, dt * 16.0))
	# 다리
	var la := sw * 0.7
	var lb := -sw * 0.7
	if air:
		la = 0.5
		lb = -0.25
	if stuck:
		la = sin(t * 5.0) * 0.12
		lb = -la
	leg_a.rotation.z = lerpf(leg_a.rotation.z, la, k)
	leg_b.rotation.z = lerpf(leg_b.rotation.z, lb, k)
	# 몸통: 걸으면 앞으로 기울고 들썩인다. 내려앉으면 움츠린다
	var lean := -0.10 * absf(sim.vx) / Sim.SPD
	if stuck:
		lean = -0.16 + sin(t * 5.0) * 0.05
	if not sim.pull.is_empty():
		lean = -0.45
	torso.rotation.z = lerpf(torso.rotation.z, lean, k)
	torso.position.y = 0.46 + absf(sw) * 0.035 - (0.07 if sim.land_t > 0.0 else 0.0)
	# 빈 팔: 걸을 때 흔들리고, 잡을 말뚝이 닿으면 그쪽으로 뻗는다
	var af := -sw * 0.6
	if air:
		af = -0.9
	if sim.reach != 0.0 or not sim.pull.is_empty():
		af = 1.9 if sim.reach * sim.face >= 0.0 else -1.9
	arm_f.rotation.z = lerpf(arm_f.rotation.z, af, k)
	# 등불 든 팔: 앞으로 살짝 내밀고 있다
	var al := 0.5 + sw * 0.12
	if not sim.l_held:
		al = sw * 0.6
	if air:
		al = 0.9
	arm_l.rotation.z = lerpf(arm_l.rotation.z, al, k)
	head.rotation.z = lerpf(head.rotation.z, 0.12 if stuck else 0.0, k)
	# 수건 끝이 나부낀다
	tail.rotation.z = lerpf(tail.rotation.z, -0.25 - absf(sim.vx) / Sim.SPD * 0.9 + sin(t * 3.0) * 0.12 + (0.6 if air and sim.vy > 0.0 else 0.0), minf(1.0, dt * 8.0))
