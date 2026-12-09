@tool
class_name Mud
extends Node3D
## 펄 구덩이. 이 노드의 자리가 펄 표면 한가운데다. 깊이는 24px로 정해져 있다.
## rate: 초당 빠지는 깊이(22만큼 빠지면 잠긴다). keeps_body: 쓰러진 몸이 디딤돌로 남는가(끄면 삼키는 펄: 짙고 젖은 색).

@export var width_px := 200.0:
	set(v):
		width_px = v
		_build()
@export var rate := 13.0
@export var keeps_body := true:
	set(v):
		keeps_body = v
		_build()
@export var depth_m := 16.0:
	set(v):
		depth_m = v
		_build()

var _top: MeshInstance3D
var _bed: MeshInstance3D


func _ready() -> void:
	add_to_group("mud")
	_build()


func info() -> Dictionary:
	var g := global_position
	return {"x": g.x / Sim.PX - width_px / 2.0, "w": width_px, "top": -g.y / Sim.PX, "rate": rate, "keeps": keeps_body}


func _build() -> void:
	if not is_inside_tree():
		return
	if _top == null:
		_top = MeshInstance3D.new()
		add_child(_top, false, Node.INTERNAL_MODE_FRONT)
		_bed = MeshInstance3D.new()
		add_child(_bed, false, Node.INTERNAL_MODE_FRONT)
	var w := width_px * Sim.PX
	var b := BoxMesh.new() # 펄 덩이: 표면이 땅보다 살짝 낮고, 앞면으로 단면이 보인다
	b.size = Vector3(w, Sim.BED * Sim.PX, depth_m)
	_top.mesh = b
	_top.position = Vector3(0, -Sim.BED * Sim.PX / 2.0 - 0.03, 2.0 - depth_m / 2.0)
	_top.material_override = load("res://shaders/mud_deep.tres") if not keeps_body else load("res://shaders/mud.tres")
	var d := BoxMesh.new() # 펄 밑의 단단한 바닥
	d.size = Vector3(w, 200.0 * Sim.PX, depth_m)
	_bed.mesh = d
	_bed.position = Vector3(0, -(Sim.BED + 100.0) * Sim.PX, 2.0 - depth_m / 2.0)
	_bed.material_override = load("res://shaders/flat.tres")
