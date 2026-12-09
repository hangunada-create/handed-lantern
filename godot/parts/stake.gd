@tool
class_name Stake
extends Node3D
## 펄에 박힌 말뚝. 빠지다가 곁에서 잡기를 누르면 끌어 올라 밑동에 버틴다. 좌우 자리만 놀이에 쓰인다.

@export var height_px := 46.0:
	set(v):
		height_px = v
		_build()

var _mi: MeshInstance3D


func _ready() -> void:
	add_to_group("stake")
	_build()


func x_px() -> float:
	return global_position.x / Sim.PX


func _build() -> void:
	if not is_inside_tree():
		return
	if _mi == null:
		_mi = MeshInstance3D.new()
		add_child(_mi, false, Node.INTERNAL_MODE_FRONT)
	var c := CylinderMesh.new()
	c.top_radius = 0.11
	c.bottom_radius = 0.15
	c.radial_segments = 7
	c.height = (height_px + Sim.BED) * Sim.PX
	_mi.mesh = c
	_mi.position = Vector3(0, (height_px - Sim.BED) * Sim.PX / 2.0, -0.45)
	_mi.rotation_degrees = Vector3(3, 20, -4)
	_mi.material_override = load("res://shaders/wood.tres")
