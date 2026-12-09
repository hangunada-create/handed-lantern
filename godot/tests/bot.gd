extends SceneTree
# 봇 점검: 웹판과 같은 풀이로 실험판 끝까지 간다. '!!'가 나오면 실패.
var g
var sim: Sim
var bad := 0


func run(sec: float, keys := "") -> void:
	for i in int(sec * 120.0):
		sim.tick(1.0 / 120.0, keys.contains("L"), keys.contains("R"), keys.contains("J"), keys.contains("G"))


func until(cond: Callable, keys := "", max_s := 10.0) -> bool:
	for i in int(max_s * 120.0):
		if cond.call():
			return true
		sim.tick(1.0 / 120.0, keys.contains("L"), keys.contains("R"), keys.contains("J"), keys.contains("G"))
	return cond.call()


## 오른쪽으로 걷다가 턱에 막히면 뛰어넘는다(갯고랑)
func walk_to(x: float, max_s := 12.0) -> bool:
	for i in int(max_s * 120.0):
		if X() >= x or sim.dead:
			break
		if sim.on_ground and absf(sim.vx) < 1.0 and sim.sink == 0.0 and i % 12 == 0:
			sim.press_jump()
		sim.tick(1.0 / 120.0, false, true, true, false)
	return X() >= x and not sim.dead


func X() -> float:
	return sim.px + 7.0


func check(name: String, ok: bool) -> void:
	if not ok:
		bad += 1
	print(("   " if ok else "!! ") + name + "  (x %d, y %d, 쓰러짐 %d)" % [X(), sim.py, sim.deaths])


func _initialize() -> void:
	g = load("res://main.tscn").instantiate()
	g.bot = true
	root.add_child(g)
	await process_frame
	sim = g.sim
	# 1) 갯길: 갯고랑 셋을 걸어서 지난다
	check("갯길을 걸어(갯고랑 셋은 뛰어넘어) 말뚝 펄 앞까지", walk_to(1040))
	# 2) 말뚝 펄: 말뚝을 잡지 않으면 못 건넌다(몸도 남지 않는다)
	until(func(): return sim.dead, "R", 6)
	check("안 되는 길: 말뚝을 안 잡으면 삼켜지고 몸이 남지 않는다", sim.dead and sim.bodies.size() == 0)
	until(func(): return not sim.dead, "", 3)
	check("등불은 깨어나는 자리로 돌아와 다시 든다", until(func(): return sim.l_held, "", 1))
	walk_to(1050)
	until(func(): return sim.reach != 0.0 or sim.dead, "R", 6)
	run(0.8, "G")
	check("말뚝을 붙잡아 끌어 올라 밑동에 버틴다", sim.has_anchor and sim.sink == 0.0)
	sim.press_jump()
	check("밑동에서 뛰어 건넌다", until(func(): return X() >= 1262 and sim.sink == 0.0, "RJ", 4) and not sim.dead)
	# 3) 넓은 펄: 혼자는 못 건넌다. 쓰러진 몸이 디딤돌이 된다
	until(func(): return sim.dead, "R", 6)
	check("넓은 펄에서 쓰러지면 몸이 남는다", sim.dead and sim.bodies.size() == 1 and not sim.l_held)
	until(func(): return not sim.dead, "", 3)
	check("다음 아이가 앞선 몸을 딛고 건너며 등불을 집는다", until(func(): return X() >= 1580, "R", 12) and not sim.dead and sim.l_held and sim.deaths == 2)
	check("끝까지", until(func(): return sim.done, "R", 6))
	print("고도 실험판 문제 ", bad)
	quit(1 if bad else 0)
