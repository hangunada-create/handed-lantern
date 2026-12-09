class_name Sim
extends RefCounted
## 놀이 계산. 웹판(js/core.js)의 숫자와 차례를 그대로 옮겼다.
## 단위는 웹판과 같은 px이고 y는 아래로 +다. 그림(3D)은 1px = 0.05m로 바꿔 그린다.

const PX := 0.05
const GRAV := 1400.0
const SPD := 170.0
const STEP := 16.0
const JV := 410.0
const BED := 24.0 # 펄의 깊이
const PW := 14.0
const PH := 28.0

var statics: Array[Rect2] = []
var muds: Array = [] # {x, w, top, rate, keeps}
var stakes: Array = [] # x
var cps: Array = [] # {x, y}
var bodies: Array = [] # {x, y, w, h, heir}
var events: Array = [] # 그림·소리가 받아 간다: land pull die deep pick wing heir end
var end_x := INF

var px := 0.0
var py := 0.0
var vx := 0.0
var vy := 0.0
var on_ground := false
var coyote := 0.0
var sink := 0.0
var face := 1
var pull := {}
var has_anchor := false
var anchor_x := 0.0
var dead := false
var dead_t := 0.0
var moving := false
var walk_t := 0.0
var land_t := 0.0
var reach := 0.0 # 잡을 말뚝이 손 닿는 데 있으면 그 방향(-1/1), 없으면 0
var jump_buf := 0.0
var cpi := 0
var deaths := 0
var l_held := true
var lx := 0.0
var ly := 0.0
var done := false


func start() -> void:
	cps.sort_custom(func(a, b): return a.x < b.x)
	stakes.sort()
	cpi = 0
	deaths = 0
	bodies.clear()
	l_held = true
	done = false
	spawn()


func spawn() -> void:
	var c = cps[cpi]
	px = c.x - 7.0
	py = c.y - PH
	vx = 0.0
	vy = 0.0
	sink = 0.0
	pull = {}
	has_anchor = false
	dead = false
	dead_t = 0.0
	on_ground = true
	coyote = 0.12
	face = 1


func press_jump() -> void:
	jump_buf = 0.15


func _ov(ax: float, ay: float, r: Rect2) -> bool:
	return ax < r.position.x + r.size.x and ax + PW > r.position.x and ay < r.position.y + r.size.y and ay + PH > r.position.y


func mud_at(x: float):
	for m in muds:
		if x >= m.x and x < m.x + m.w:
			return m
	return null


func solids() -> Array[Rect2]:
	var a: Array[Rect2] = statics.duplicate()
	for b in bodies:
		a.append(Rect2(b.x, b.y, b.w, b.h))
	var m = mud_at(px + 7.0)
	if m != null:
		a.append(Rect2(m.x, m.top + sink, m.w, 40.0))
	return a


func _free_at(x: float, y: float) -> bool:
	for s in solids():
		if _ov(x, y, s):
			return false
	return true


func _move_px(dx: float, allow_step: bool) -> void:
	if dx == 0.0:
		return
	px += dx
	for s in solids():
		if not _ov(px, py, s):
			continue
		var rise := py + PH - s.position.y
		# 펄에서는 잠기기 전에 닿기만 하면 땅이든 앞선 몸이든 기어오른다
		if allow_step and on_ground and rise > 0.0 and rise <= (26.0 if sink > 0.0 else STEP) and _free_at(px, s.position.y - PH):
			py = s.position.y - PH
			continue
		if rise > 0.0 and rise <= 6.0 and vy >= 0.0 and _free_at(px, s.position.y - PH):
			py = s.position.y - PH
			continue
		px = s.position.x - PW if dx > 0.0 else s.position.x + s.size.x


func _supported() -> Dictionary:
	var fy := py + PH
	for s in statics:
		if absf(s.position.y - fy) < 1.5 and s.position.x < px + PW and s.position.x + s.size.x > px:
			return {"on": true}
	for b in bodies:
		if absf(b.y - fy) < 1.5 and b.x < px + PW and b.x + b.w > px:
			return {"on": true, "body": b}
	return {"on": false}


func tick(dt: float, left: bool, right: bool, jump: bool, grab: bool) -> void:
	if done:
		return
	if dead:
		dead_t += dt
		if dead_t > 1.55:
			spawn()
		return
	jump_buf = maxf(0.0, jump_buf - dt)
	land_t = maxf(0.0, land_t - dt)
	_step(dt, left, right, jump, grab)
	if dead:
		return
	# 등불: 들고 있으면 따라오고, 떨어져 있으면 그 위를 지나가기만 해도 집는다
	if l_held:
		lx = px + 7.0
		ly = py + PH
	elif absf(px + 7.0 - lx) < 14.0 and absf(py + PH - ly) < 30.0:
		l_held = true
		events.append("pick")
	# 등불을 들고 지나야 깨어나는 자리가 옮겨진다
	for i in range(cpi + 1, cps.size()):
		if l_held and px + 7.0 >= cps[i].x and absf(py + PH - cps[i].y) < 40.0:
			cpi = i
	if l_held and px + 7.0 >= end_x:
		done = true
		events.append("end")


func _step(dt: float, L: bool, R: bool, J: bool, G: bool) -> void:
	var dir := int(R) - int(L)
	# 말뚝을 붙잡고 몸을 끌어 올리는 중
	if not pull.is_empty():
		pull.t += dt
		var k := minf(1.0, pull.t / 0.6)
		vx = 0.0
		sink = pull.from * (1.0 - k)
		py = pull.top + sink - PH
		px += (pull.x - 7.0 - pull.side * 8.0 - px) * minf(1.0, dt * 10.0)
		vy = 0.0
		on_ground = true
		moving = false
		walk_t += dt * 0.5
		jump_buf = 0.0
		if k >= 1.0:
			has_anchor = true
			anchor_x = pull.x
			sink = 0.0
			pull = {}
		return
	if has_anchor and absf(px + 7.0 - anchor_x) > 10.0:
		has_anchor = false
	reach = 0.0
	if sink > 0.0:
		var best := INF
		for x in stakes:
			if absf(px + 7.0 - x) <= 16.0 and absf(px + 7.0 - x) < absf(px + 7.0 - best):
				best = x
		if best != INF:
			var side := signf(best - (px + 7.0))
			if side == 0.0:
				side = float(face)
			reach = side
			if G:
				var m0 = mud_at(px + 7.0)
				pull = {"t": 0.0, "from": sink, "x": best, "side": side, "top": m0.top if m0 != null else py + PH - sink}
				face = int(side)
				events.append("pull")
				return
	if dir != 0:
		face = dir
	var slow := 0.4 if sink > 0.0 else 1.0
	# 살짝 미끄러지듯 출발하고 멈춘다(공중에서는 방향을 덜 바꾼다)
	var tv := dir * SPD * slow
	var ac := (1900.0 if on_ground else 1000.0) * dt
	vx += clampf(tv - vx, -ac, ac)
	if absf(vx) > 0.5:
		var bx := px
		var want := vx * dt
		_move_px(want, true)
		if absf(px - bx) < absf(want) * 0.5:
			vx = 0.0
	elif dir == 0:
		vx = 0.0
	moving = dir != 0
	if moving:
		walk_t += dt * slow
	if jump_buf > 0.0 and coyote > 0.0 and sink == 0.0:
		vy = -JV
		coyote = 0.0
		jump_buf = 0.0
	vy += GRAV * dt
	if vy < 0.0 and not J:
		vy += GRAV * dt * 1.4 # 점프를 일찍 떼면 낮게 뛴다
	vy = minf(vy, 900.0)
	var was_air := not on_ground
	var v0 := vy
	on_ground = false
	py += vy * dt
	var landed := false
	var down := vy > 0.0
	for s in solids():
		if _ov(px, py, s):
			if down:
				if s.position.y - PH < py or not landed:
					py = s.position.y - PH
					on_ground = true
					landed = true
			else:
				py = s.position.y + s.size.y
			vy = 0.0
	# 펄: 받쳐 주는 것이 없으면 조금씩 빠진다. 말뚝 밑동에 붙어 있으면 버틴다
	var m = mud_at(px + 7.0)
	var fy := py + PH
	var sp := _supported()
	var sup: bool = sp.on or has_anchor
	if m != null and vy >= 0.0 and not sup and fy >= m.top - 0.5 and (on_ground or fy >= m.top):
		if sink == 0.0 and was_air and v0 > 200.0:
			sink = 12.0 # 뛰어들면 그만큼 깊이 박힌다
		sink += m.rate * dt
		py = m.top + sink - PH
		vy = 0.0
		on_ground = true
		if sink >= 22.0:
			_die(m)
			return
	elif sup or m == null or fy <= m.top:
		sink = 0.0
	if sp.has("body") and not sp.body.heir:
		sp.body.heir = true
		events.append("heir") # 앞선 몸을 처음 딛는 순간
	if on_ground and was_air and v0 > 260.0:
		land_t = 0.14
		events.append("land")
	coyote = 0.12 if on_ground else coyote - dt


func _die(m) -> void:
	dead = true
	dead_t = 0.0
	deaths += 1
	pull = {}
	has_anchor = false
	if m.keeps:
		# 몸은 둘까지 남는다. 셋째가 쓰러지면 가장 오래된 몸이 흰 새가 되어 날아간다
		while bodies.size() > 1:
			var old = bodies.pop_front()
			events.append({"wing": Vector2(old.x + 14.0, old.y)})
		var b := {"x": px + 7.0 - 14.0, "y": m.top + BED - 24.0, "w": 28.0, "h": 14.0, "heir": false, "face": face}
		bodies.append(b)
		if l_held:
			l_held = false
			lx = b.x + 14.0
			ly = b.y
		events.append("die")
	else:
		# 삼키는 펄: 몸이 남지 않고, 등불은 깨어나는 자리로 돌아온다
		events.append({"wing": Vector2(px + 7.0, py + 10.0)})
		events.append("deep")
		if l_held:
			l_held = false
			lx = cps[cpi].x
			ly = cps[cpi].y
