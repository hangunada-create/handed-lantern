extends SceneTree
# 재질 파일을 만든다(편집기에서 색을 바꿀 수 있게 .tres로 둔다). 한 번만 돌리면 된다.
func _init() -> void:
	var f := ShaderMaterial.new()
	f.shader = load("res://shaders/flat.gdshader")
	ResourceSaver.save(f, "res://shaders/flat.tres")
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/mud.gdshader")
	m.set_shader_parameter("deep", 0.0)
	ResourceSaver.save(m, "res://shaders/mud.tres")
	var d := ShaderMaterial.new()
	d.shader = load("res://shaders/mud.gdshader")
	d.set_shader_parameter("deep", 1.0)
	ResourceSaver.save(d, "res://shaders/mud_deep.tres")
	var r := StandardMaterial3D.new()
	r.albedo_color = Color(0.27, 0.31, 0.36)
	r.roughness = 0.9
	ResourceSaver.save(r, "res://shaders/rock.tres")
	var w := StandardMaterial3D.new()
	w.albedo_color = Color(0.33, 0.24, 0.17)
	w.roughness = 0.85
	ResourceSaver.save(w, "res://shaders/wood.tres")
	var wa := StandardMaterial3D.new() # 고인 물·갯골: 하늘을 비춘다
	wa.albedo_color = Color(0.04, 0.07, 0.09)
	wa.roughness = 0.04
	wa.metallic = 0.85
	ResourceSaver.save(wa, "res://shaders/water.tres")
	var fw := StandardMaterial3D.new() # 멀리 물 빠진 갯벌: 젖어서 하늘빛이 어린다
	fw.albedo_color = Color(0.13, 0.12, 0.12)
	fw.roughness = 0.32
	fw.metallic = 0.4
	ResourceSaver.save(fw, "res://shaders/farflat.tres")
	var k := StandardMaterial3D.new() # 먼 산·앞의 검은 말뚝
	k.albedo_color = Color(0.03, 0.035, 0.045)
	k.roughness = 1.0
	ResourceSaver.save(k, "res://shaders/dark.tres")
	quit()
