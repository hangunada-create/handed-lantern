@tool
class_name Ground
extends Node3D
## 땅·바위 한 덩이. 이 노드의 자리가 윗면 한가운데다.
## 편집기에서 끌어 옮기고, 크기는 오른쪽 '검사기'의 숫자로 바꾼다(단위는 웹판과 같은 px. 1px = 5cm).

@export var width_px := 200.0:
	set(v):
		width_px = v
		_build()
@export var height_px := 200.0:
	set(v):
		height_px = v
		_build()
## 화면 안쪽(뒤)으로 뻗는 길이(m)
@export var depth_m := 16.0:
	set(v):
		depth_m = v
		_build()
@export var rock := false:
	set(v):
		rock = v
		_build()

var _mi: MeshInstance3D


func _ready() -> void:
	add_to_group("ground")
	_build()


## 놀이 계산이 쓰는 네모(px, y는 아래로 +)
func rect() -> Rect2:
	var g := global_position
	return Rect2(g.x / Sim.PX - width_px / 2.0, -g.y / Sim.PX, width_px, height_px)


func _build() -> void:
	if not is_inside_tree():
		return
	if _mi == null:
		_mi = MeshInstance3D.new()
		add_child(_mi, false, Node.INTERNAL_MODE_FRONT)
	var m := BoxMesh.new()
	m.size = Vector3(width_px * Sim.PX, height_px * Sim.PX, depth_m)
	_mi.mesh = m
	_mi.position = Vector3(0, -height_px * Sim.PX / 2.0, 2.0 - depth_m / 2.0)
	_mi.material_override = load("res://shaders/rock.tres") if rock else load("res://shaders/flat.tres")
