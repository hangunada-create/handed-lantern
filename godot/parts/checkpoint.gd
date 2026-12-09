@tool
class_name Checkpoint
extends Node3D
## 깨어나는 자리. 등불을 들고 여기를 지나면 다음부터 여기서 깨어난다. 발이 닿는 땅 높이에 둔다.
## 편집기에서만 가는 기둥으로 보인다(놀이 화면에는 안 보인다).

var _mi: MeshInstance3D


func _ready() -> void:
	add_to_group("checkpoint")
	if Engine.is_editor_hint():
		_mi = MeshInstance3D.new()
		var c := CylinderMesh.new()
		c.top_radius = 0.04
		c.bottom_radius = 0.04
		c.height = 2.0
		_mi.mesh = c
		_mi.position.y = 1.0
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_color = Color(1, 0.8, 0.3)
		_mi.material_override = m
		add_child(_mi, false, Node.INTERNAL_MODE_FRONT)


func cp() -> Dictionary:
	var g := global_position
	return {"x": g.x / Sim.PX, "y": -g.y / Sim.PX}
