"use strict";
// 건네받은 등불 — 세계: 1~5장과 꿈의 방의 땅·장치·규칙(장별 놀이 계산과 그 장의 2D 그림 일부 포함)
/* =========================================================
   건네받은 등불 — 프로토타입 1장
   규칙: 죽으면 처음부터가 아니라, 다음 아이가 온다.
         쓰러진 아이는 그 자리에 남아 길이 된다.
   ========================================================= */
const cv = document.getElementById("c"),
  ctx = cv.getContext("2d");
const dark = document.createElement("canvas"),
  dctx = dark.getContext("2d");
const plateCv = document.createElement("canvas"),
  pctx = plateCv.getContext("2d"); // 색판을 따로 찍어 두는 종이
const WH = 360;
let W = 0,
  H = 0,
  DPR = 1,
  S = 1,
  VW = 480,
  OY = 0;
let DPRCAP = 2,
  G3 = null;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, DPRCAP);
  W = innerWidth;
  H = innerHeight;
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + "px";
  cv.style.height = H + "px";
  dark.width = cv.width;
  dark.height = cv.height;
  plateCv.width = cv.width;
  plateCv.height = cv.height;
  S = H / WH;
  VW = W / S;
  if (VW < 420) {
    S = W / 420;
    VW = 420;
  }
  OY = (H - WH * S) / 2;
  if (G3) G3.resize();
}
addEventListener("resize", resize);
resize();

const GRAV = 1400,
  JV = 410,
  SPD = 170,
  DRAG = 90,
  PUSH = 95,
  STEP = 16;
function rng(s) {
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/* ---------- 세계: 1장 「넋건지기」 — 해 질 녘의 갯벌 (설계도: design/chapter1.md) ---------- */
const WORLD_END = 150000; // 이어 붙인 방이 28000부터 1000씩 늘어난다
const statics = [
  { x: -260, y: -200, w: 80, h: 700 }, // 왼쪽 끝
  // 0~1. 깨어남과 갯길
  { x: -180, y: 300, w: 680, h: 200 },
  { x: 500, y: 330, w: 60, h: 200 },
  { x: 560, y: 300, w: 120, h: 200 }, // 갯고랑 1
  { x: 680, y: 330, w: 60, h: 200 },
  { x: 740, y: 300, w: 120, h: 200 }, // 갯고랑 2
  { x: 860, y: 332, w: 70, h: 200 },
  { x: 930, y: 300, w: 130, h: 200 }, // 갯고랑 3
  // 2. 첫 펄 (2a 말뚝 펄, 2b 넓은 펄)
  { x: 1060, y: 324, w: 180, h: 200 },
  { x: 1240, y: 300, w: 80, h: 200 },
  { x: 1320, y: 324, w: 232, h: 200 },
  { x: 1552, y: 300, w: 160, h: 200 },
  // 3. 짱뚱어 펄 (아주 넓은 펄, 속에 단단한 땅)
  { x: 1712, y: 324, w: 328, h: 200 },
  { x: 1740, y: 300, w: 24, h: 24, hidden: true },
  { x: 1800, y: 300, w: 24, h: 24, hidden: true },
  { x: 1974, y: 300, w: 24, h: 24, hidden: true }, // 둘째와 셋째 사이(150)는 뛰어서 못 건넌다. 몸 하나가 디딤돌이 된다
  { x: 2040, y: 300, w: 80, h: 200 },
  // 4. 갯바위와 굴밭
  { x: 2120, y: 250, w: 60, h: 250, rock: true },
  { x: 2180, y: 200, w: 120, h: 300, rock: true },
  { x: 2300, y: 250, w: 24, h: 8, rock: true, knob: true }, // 바위 틈의 낮은 디딤
  { x: 2300, y: 300, w: 260, h: 200 }, // 굴밭과 그 너머
  // 5. 갈림길: 위는 바위 길, 아래는 도깨비 펄
  { x: 2560, y: 262, w: 80, h: 238, rock: true }, // 갈림길의 너럭바위: 위로 오르거나, 펄로 내려서거나
  { x: 2640, y: 324, w: 560, h: 200 },
  { x: 2700, y: 215, w: 70, h: 26, rock: true, cap: true },
  { x: 2830, y: 190, w: 90, h: 26, rock: true, cap: true }, // 버섯바위의 갓 (기둥은 뒤에 서 있다)
  { x: 2980, y: 210, w: 100, h: 26, rock: true, cap: true },
  { x: 3135, y: 255, w: 65, h: 26, rock: true, cap: true },
  // 6. 밀물: 깊은 물골
  { x: 3200, y: 300, w: 190, h: 200 },
  { x: 3390, y: 350, w: 150, h: 200 },
  { x: 3540, y: 300, w: 120, h: 200 },
  // 7. 마지막 시험: 밀물 드는 말뚝 펄. 높은 갯바위에는 물에 뜬 몸을 타고서만 오른다
  { x: 3660, y: 258, w: 60, h: 242, rock: true }, // 펄 앞 바위턱 (물이 다 차도 잠기지 않는다)
  { x: 3720, y: 324, w: 300, h: 200 }, // 펄 바닥
  { x: 4020, y: 224, w: 200, h: 276, rock: true }, // 갓바위로 오르는 높은 바위 (펄에서 76)
  // ===== 2장: 포구 =====
  { x: 4700, y: 300, w: 400, h: 200, rock: true }, // 선창
  { x: 5100, y: 210, w: 300, h: 290, rock: true }, // 덕장 둑 (높이 90)
  { x: 5404, y: 260, w: 112, h: 14, prop: true }, // 묶인 배
  { x: 5540, y: 140, w: 460, h: 360, rock: true }, // 방파제
  { x: 6630, y: 250, w: 92, h: 250, rock: true },
  { x: 6774, y: 250, w: 18, h: 250, rock: true }, // 잔교
  { x: 6722, y: 254, w: 52, h: 246, rock: true },
  { x: 6792, y: 254, w: 28, h: 246, rock: true }, // 그물 자리 밑
  { x: 6820, y: 150, w: 880, h: 350, rock: true }, // 큰 배
  // ===== 3장: 방조제와 물때 =====
  { x: 7700, y: 210, w: 200, h: 290, rock: true }, // 방조제 (배에서 내려서는 곳)
  { x: 7900, y: 330, w: 240, h: 200, rock: true }, // 물때 웅덩이 바닥
  { x: 8140, y: 250, w: 60, h: 250, rock: true }, // 부두 벽 (웅덩이에서 80)
  { x: 8200, y: 300, w: 320, h: 200, rock: true }, // 낮은 둑: 밀물에 잠긴다. 수문이 있다
  { x: 8200, y: 263, w: 12, h: 37, rock: true },
  { x: 8212, y: 276, w: 12, h: 24, rock: true },
  { x: 8224, y: 288, w: 12, h: 12, rock: true }, // 내려서는 돌계단
  { x: 8472, y: 288, w: 12, h: 12, rock: true },
  { x: 8484, y: 276, w: 12, h: 24, rock: true },
  { x: 8496, y: 264, w: 12, h: 36, rock: true },
  { x: 8508, y: 252, w: 12, h: 48, rock: true }, // 올라서는 돌계단
  { x: 8520, y: 250, w: 240, h: 250, rock: true }, // 사리 물골 앞
  { x: 8900, y: 250, w: 500, h: 250, rock: true }, // 물골 건너, 방조제 끝 (장화)
  // ===== 4장: 폭풍의 바다 =====
  { x: 9600, y: 250, w: 500, h: 14, prop: true }, // 어선 갑판
  { x: 9600, y: 216, w: 8, h: 34, prop: true }, // 고물 난간: 파도에 쓸려도 여기 걸려 바다로 떨어지지 않는다 (2026-12-08)
  { x: 10500, y: 250, w: 600, h: 14, prop: true }, // 부서진 선체
  { x: 11100, y: 262, w: 800, h: 6, prop: true }, // 흰 천의 길
  // ===== 5장: 등대 =====
  { x: 11900, y: 250, w: 400, h: 250, rock: true }, // 바위섬
  { x: 12300, y: 178, w: 400, h: 330, rock: true }, // 무너진 계단 위 (턱 72)
  { x: 12404, y: 60, w: 88, h: 8, prop: true }, // 등롱실 바닥
  { x: 12700, y: -200, w: 80, h: 700 }, // 오른쪽 끝
];
const spikes = [];
const MUDS = [
  { x: 1060, w: 180, rate: 12, stakes: [1130], nobody: true },
  { x: 1320, w: 232, rate: 13, stakes: [] },
  { x: 1712, w: 328, rate: 30, stakes: [], one: true, holes: [1752, 1812, 1986], decoys: [1780, 1846, 1878, 1912, 1946, 2016] },
  { x: 2640, w: 560, rate: 25, stakes: [2690, 2750, 2810, 2870], deep: true },
  { x: 3720, w: 300, rate: 12, stakes: [3830, 3910, 3990] },
];
const MUD_TOP = 300,
  MUD_BED = 324;
const swal = (m) => !!(m.deep || m.nobody || m.sunk); // 삼키는 펄: 쓰러지면 몸이 남지 않는다. 짙고 젖은 색으로 그린다 (2026-12-08)
const OYSTERS = [[2300, 2470]];
const CHANNEL = { x: 3390, x2: 3540, floor: 350, full: 302 };
const SEA_X = 4220; // 갓바위 너머 밤바다
const FATHER = { x: 190 }; // 그물을 덮어쓴 몸
const BUOY = { x: 1905 }; // 아버지 배의 표식이 새겨진 부표
const GATBAWI = [
  { x: 4350, h: 74, w: 26, tilt: 0 },
  { x: 4350, h: 52, w: 20, tilt: 0.35 },
]; // 아버지 바위, 아들 바위
const checkpoints = [
  { x: 30, y: 300 },
  { x: 940, y: 300 },
  { x: 1250, y: 300 },
  { x: 1556, y: 300 },
  { x: 2050, y: 300 },
  { x: 2500, y: 300 },
  { x: 3210, y: 300 },
  { x: 3552, y: 300 },
  { x: 3672, y: 258 },
  { x: 4730, y: 300 },
  { x: 5120, y: 210 },
  { x: 5560, y: 140 },
  { x: 5940, y: 140 },
  { x: 6645, y: 250 },
  { x: 6840, y: 150 },
  { x: 7720, y: 210 },
  { x: 8150, y: 250 },
  { x: 8540, y: 250 },
  { x: 8960, y: 250 },
  { x: 9620, y: 250 },
  { x: 9984, y: 250 },
  { x: 10506, y: 250 },
  { x: 11110, y: 262 },
  { x: 11930, y: 250 },
  { x: 12310, y: 178 },
  { x: 12408, y: 60 },
];
const DOORS = [{ ax: 12244, ay: 250, bx: 12332, by: 178 }]; // 꿈의 문: 들어가면 다른 문으로 나온다. 상자와 몸도 지나간다
/* ===== 꿈의 방: 길을 막은 바위 앞의 문으로 들어가면 다른 곳의 문으로 나온다. 방마다 퍼즐 하나 (design/puzzles.md) ===== */
checkpoints.forEach((c, i) => (c.ord = i));
const ANNEX = 13500,
  RDYN = [],
  BUOYS = [], // 부표: 물에 떠 있다가, 딛고 서면 천천히 가라앉고 내려서면 다시 떠오른다
  BOUNCE = [], // 그물 침대: 말뚝 사이에 팽팽히 맨 그물. 내려앉으면 튕겨 올린다
  RDECO = [],
  RWZ = [],
  RCLIMB = [],
  RROPE = [],
  RWHEEL = [],
  ROOMS = [],
  BLOCKS = [],
  RM = {},
  FLOWS = [],
  POURS = []; // FLOWS: 물살이 흐르는 곳(수면 위 흰 줄이 흐르는 쪽으로 움직인다), POURS: 물이 쏟아지는 주둥이
let SKIPROOMS = false;
function setSkip(v) {
  SKIPROOMS = v;
  for (const w of BLOCKS) w.y = v ? 9000 : w.y0;
}
function roomAt(x) {
  for (const r of ROOMS) if (x >= r.O - 60 && x < r.O + 860) return r;
  return null;
}
function keepsBody(rm) {
  return rm.keep || rm.id === "plug" || rm.id === "plank" || rm.id === "rise"; // 쓰러진 몸이 남는 방(그 밖의 방에서는 가라앉는다)
}
function inRoom(o, r) {
  const c = o.x + o.w / 2;
  return c >= r.O - 60 && c < r.O + 860;
}
/* 방 하나를 세운다: 길을 막는 바위, 들어가는 문과 나오는 문, 깨어나는 자리 둘 */
function mkRoom(id, O, ord, m, r) {
  // m: 본길 {blockX,blockY,blockW,ax,bx,y}, r: 방 {inY,outX,outY,need}
  const blk = { x: m.blockX, y: m.blockY, y0: m.blockY, w: m.blockW || 16, h: m.y - m.blockY + 200, rock: true, wall: true, boat: !!m.boat };
  statics.push(blk);
  BLOCKS.push(blk);
  statics.push({ x: O - 100, y: -500, w: 40, h: 1200 }, { x: O + 820, y: -500, w: 40, h: 1200 });
  const ix = r.inX == null ? O + 40 : r.inX,
    room = { id, O, inX: ix, inY: r.inY, outX: r.outX, outY: r.outY };
  ROOMS.push(room);
  DOORS.push({ ax: m.ax, ay: m.y, bx: ix, by: r.inY, entry: true }, { ax: r.outX, ay: r.outY, bx: m.bx, by: m.y, any: true });
  const f = m.f || [0.3, 0.6];
  checkpoints.push(
    { x: ix - 10, y: r.inY, ord: ord + f[0], room },
    { x: m.bx - 8, y: m.y, ord: ord + f[1], lo: m.lo == null ? 40 : m.lo, after: room },
  );
  return room;
}
const O1 = 14000,
  O2 = 15000,
  O3 = 16000,
  O4 = 17000,
  O5 = 18000,
  O6 = 19000,
  O7 = 20000,
  O8 = 21000,
  O9 = 22000;
// 1 뻘배 (1장, 넓은 펄 다음)
{
  const r = mkRoom("sled", O1, 3, { blockX: 1616, blockY: 150, ax: 1580, bx: 1662, y: 300, lo: 4 }, { inY: 300, outX: O1 + 740, outY: 300 });
  statics.push({ x: O1 - 60, y: 300, w: 180, h: 200 }, { x: O1 + 120, y: 324, w: 400, h: 200 }, { x: O1 + 520, y: 300, w: 300, h: 200 });
  MUDS.push({ x: O1 + 120, w: 400, rate: 14, stakes: [], sunk: true });
  r.init = r.reset = () => {
    objs = objs.filter((o) => !(o.type === "sled" && inRoom(o, r)));
    objs.push({ type: "sled", x: O1 + 72, y: 294, w: 34, h: 6, vy: 0, vx: 0, sink: 0, wt: 1 });
  };
}
// 2 갯골 마개 (1장, 밀물 물골 앞)
{
  const r = mkRoom("plug", O2, 6, { blockX: 3270, blockY: 150, ax: 3226, bx: 3318, y: 300, lo: 2 }, { inY: 300, outX: O2 + 740, outY: 300 });
  statics.push(
    { x: O2 - 60, y: 300, w: 210, h: 200 },
    { x: O2 + 150, y: 330, w: 32, h: 200 },
    { x: O2 + 182, y: 300, w: 78, h: 200 },
    { x: O2 + 260, y: 380, w: 160, h: 200 },
    { x: O2 + 260, y: 340, w: 26, h: 60 },
    { x: O2 + 420, y: 300, w: 400, h: 300 },
  ); // 웅덩이는 깊이 80, 왼쪽에만 되올라올 디딤턱이 있다. 건너편 둑은 이쪽과 같은 높이
  RM.plug = { lv: 382, ch: 316 };
  RWZ.push(
    { x: O2 + 150, x2: O2 + 182, lv: () => RM.plug.ch, rush: () => !plugged() },
    { x: O2 + 182, x2: O2 + 260, lv: () => (RM.plug.ch < 302.5 ? 298.6 : null) },
    { x: O2 + 260, x2: O2 + 420, lv: () => (RM.plug.lv < 379 ? RM.plug.lv : null) },
  ); // 막힌 갯골의 물이 둑까지 차올라, 땅 위로 얇게 넘쳐 웅덩이로 흘러든다
  r.init = () => {
    RM.plug.lv = 382;
    RM.plug.ch = 316;
    r.reset();
  };
  r.reset = () => {
    if (!objs.some((o) => o.type === "crate" && inRoom(o, r))) objs.push({ type: "crate", x: O2 + 298, y: 372, w: 92, h: 8, vy: 0, wt: 1 });
  };
}
function plugged() {
  return objs.some((o) => o.type === "body" && !o.ghost && o.x + 14 > O2 + 146 && o.x + 14 < O2 + 186 && o.y > 280);
}
// 3 등불을 줄로 끌어올리기 (2장, 고풀이 앞)
{
  const r = mkRoom("hoist", O3, 11, { blockX: 5696, blockY: -20, ax: 5650, bx: 5756, y: 140 }, { inY: 300, outX: O3 + 740, outY: 160, need: true });
  statics.push({ x: O3 - 60, y: 300, w: 362, h: 200 }, { x: O3 + 302, y: 160, w: 518, h: 340, rock: true });
  RM.hoist = { b: { x: O3 + 244, y: 297, w: 58, h: 4, mat: "wood" } };
  RDYN.push(RM.hoist.b);
  RCLIMB.push({ x: O3 + 284, y: 146, w: 18, h: 154, rope: true, front: true });
  RDECO.push({ x: O3 + 300, y: 138, w: 4, h: 22, z: 62, d: 4, mat: "wood" }, { x: O3 + 289, y: 138, w: 14, h: 3, z: 62, d: 4, mat: "wood" });
  RROPE.push(
    { pts: () => (p && p.hoist ? [p.x + 2, p.y + 13 + Math.sin((p.hoistT || 0) * 6.2) * 3, O3 + 279, 128] : [O3 + 330, 150, O3 + 279, 128]) },
    { pts: () => [O3 + 268, 128, O3 + 268, RM.hoist.b.y] },
  );
  RDECO.push({ x: O3 + 327, y: 126, w: 6, h: 34, z: -6, d: 6, mat: "wood" }, { x: O3 + 268, y: 124, w: 64, h: 4, z: -6, d: 5, mat: "wood" });
  r.init = r.reset = () => {
    if (!(onTop(lantern, RM.hoist.b) && RM.hoist.b.y < 290)) RM.hoist.b.y = 297;
  };
}
// 4 얇은 널 (2장, 소년이 된 뒤 큰 배 위)
{
  const r = mkRoom("plank", O4, 14, { blockX: 6985, blockY: -10, ax: 6940, bx: 7040, y: 150 }, { inY: 250, outX: O4 + 740, outY: 250 });
  statics.push({ x: O4 - 60, y: 250, w: 260, h: 300, rock: true }, { x: O4 + 330, y: 250, w: 490, h: 300, rock: true });
  RWZ.push({ x: O4 + 200, x2: O4 + 330, lv: () => 268 });
  RM.plank = { b: { x: O4 + 197, y: 246, w: 136, h: 4, mat: "wood" }, t: 0, broken: false };
  RDYN.push(RM.plank.b);
  r.init = () => {
    RM.plank.b.y = 246;
    RM.plank.t = 0;
    RM.plank.broken = false;
  };
  r.reset = () => {};
}
// 5 물 옮기기 (3장, 수문 다음)
{
  const r = mkRoom("swap", O5, 17, { blockX: 8636, blockY: 90, ax: 8590, bx: 8696, y: 250 }, { inY: 250, outX: O5 + 740, outY: 178 });
  statics.push(
    { x: O5 - 60, y: 250, w: 210, h: 300, rock: true },
    { x: O5 + 150, y: 300, w: 100, h: 250, rock: true },
    { x: O5 + 250, y: 250, w: 80, h: 300, rock: true },
    { x: O5 + 330, y: 300, w: 100, h: 250, rock: true },
    { x: O5 + 430, y: 250, w: 130, h: 300, rock: true },
    { x: O5 + 560, y: 178, w: 260, h: 372, rock: true },
  );
  RM.swap = {
    s: 0,
    L: { x: O5 + 151, y: 294, w: 98, h: 6, mat: "wood" },
    R: { x: O5 + 331, y: 250, w: 98, h: 6, mat: "wood" },
    w1: O5 + 76,
    w2: O5 + 290,
  };
  RDYN.push(RM.swap.L, RM.swap.R);
  RWZ.push(
    { x: O5 + 150, x2: O5 + 250, lv: () => (RM.swap.s > 0.04 ? RM.swap.L.y + 3 : null) },
    { x: O5 + 330, x2: O5 + 430, lv: () => (RM.swap.s < 0.96 ? RM.swap.R.y + 3 : null) },
  );
  RWHEEL.push({ x: RM.swap.w1, y: 232, ang: () => RM.swap.s * 9 }, { x: RM.swap.w2, y: 232, ang: () => -RM.swap.s * 9 });
  // 두 물바퀴는 바위 앞면을 따라 놓인 한 홈통에 물려 있다(2026-12-08). 바퀴를 돌리면 홈통이 한쪽 웅덩이의 물을 다른 쪽으로 옮기고, 받는 쪽 주둥이에서 물이 쏟아진다
  RDECO.push(
    { x: O5 + 72, y: 260, w: 312, h: 4, z: 62, d: 4, mat: "wood", front: true },
    { x: O5 + 196, y: 260, w: 4, h: 11, z: 62, d: 4, mat: "wood", front: true },
    { x: O5 + 380, y: 260, w: 4, h: 11, z: 62, d: 4, mat: "wood", front: true },
  );
  for (const w of [RM.swap.w1, RM.swap.w2])
    RDECO.push(
      { x: w - 1.5, y: 249.2, w: 3, h: 1.6, z: 27, d: 70, mat: "steel", front: true },
      { x: w - 1.5, y: 250, w: 3, h: 12, z: 62, d: 3, mat: "steel", front: true },
    );
  POURS.push(
    { x: O5 + 198, y0: 270, lv: () => RM.swap.L.y + 3, on: () => RM.swap.flow > 0 },
    { x: O5 + 382, y0: 270, lv: () => RM.swap.R.y + 3, on: () => RM.swap.flow < 0 },
  );
  r.init = () => {
    RM.swap.s = 0;
    objs = objs.filter((o) => !(o.type === "crate" && inRoom(o, r)));
    r.reset();
  };
  r.reset = () => {
    if (!objs.some((o) => o.type === "crate" && inRoom(o, r))) objs.push({ type: "crate", x: O5 + 112, y: 232, w: 18, h: 18, vy: 0, wt: 1 });
  };
}
// 6 차오르는 방조제 (3장의 시험, 장화 앞)
{
  const r = mkRoom("rise", O6, 18, { blockX: 9074, blockY: 90, ax: 9030, bx: 9118, y: 250 }, { inY: 300, outX: O6 + 740, outY: 150 });
  statics.push(
    { x: O6 - 60, y: 300, w: 280, h: 250, rock: true },
    { x: O6 + 220, y: 225, w: 220, h: 325, rock: true },
    { x: O6 + 440, y: 150, w: 380, h: 400, rock: true },
  );
  RM.rise = { t: 0 };
  FLOWS.push({
    x: O6 - 60,
    x2: O6 + 440,
    lv: () => {
      const l = riseLv();
      return l < 300 ? l : null;
    },
    dir: 1,
    on: () => RM.rise.t % 24 < 12,
  });
  RWZ.push({
    x: O6 - 60,
    x2: O6 + 820,
    lv: () => {
      const l = riseLv();
      return l < 300 ? l : null;
    },
  });
  r.init =
    r.reset =
    r.enter =
      () => {
        RM.rise.t = 0;
        for (const o of objs)
          if (o.type === "body" && !o.ghost && inRoom(o, r) && o.y < 280 && o.x < O6 + 440) {
            o.x = Math.min(o.x, O6 + 190);
            o.y = 284;
            o.vy = 0;
          }
      };
} // 물이 빠지면 뜬 몸은 첫 바닥으로 내려와 있다
function riseLv() {
  return 232 + 100 * Math.cos((RM.rise.t / 24) * Math.PI * 2);
}
// 7 기우는 배 (4장, 갑판 위 조타실 문)
{
  const r = mkRoom(
    "tilt",
    O7,
    19,
    { blockX: 9760, blockY: 90, blockW: 12, ax: 9716, bx: 9804, y: 250, boat: true },
    { inY: 250, outX: O7 + 110, outY: 95 },
  );
  statics.push({ x: O7 - 60, y: 250, w: 260, h: 300, rock: true });
  RWZ.push({ x: O7 + 200, x2: O7 + 820, lv: () => 292 });
  RM.tilt = { th: -1, segs: [], mid: O7 + 380 };
  for (let i = 0; i < 18; i++) {
    const s = { x: O7 + 200 + i * 20, y: 250, w: 20, h: 6, mat: "hull", noObj: true, pos: (i * 20 + 10 - 180) / 180 };
    RM.tilt.segs.push(s);
    RDYN.push(s);
  }
  RDYN.push({ x: O7 + 560, y: 176, w: 6, h: 110, mat: "wood" }, { x: O7 + 60, y: 95, w: 144, h: 8, mat: "wood" });
  RDECO.push({ x: O7 + 484, y: 240, w: 3, h: 8, z: 0, d: 60, mat: "wood" });
  RCLIMB.push({ x: O7 + 208, y: 60, w: 13, h: 90, net: true });
  RDECO.push({ x: O7 + 64, y: 103, w: 5, h: 147, z: -14, d: 5, mat: "wood" }, { x: O7 + 200, y: 103, w: 5, h: 147, z: -14, d: 5, mat: "wood" });
  r.init = () => {
    RM.tilt.th = -1;
    objs = objs.filter((o) => !(o.type === "crate" && inRoom(o, r)));
    for (const x of [232, 274]) objs.push({ type: "crate", x: O7 + x, y: 230, w: 22, h: 20, vy: 0, wt: 2 });
  };
  r.reset = () => {};
}
function tiltY(x) {
  const t = RM.tilt;
  return 250 + t.th * 30 * clamp((x - t.mid) / 180, -1, 1);
}
// 8 하늘의 닻줄 (4장, 뱃머리)
{
  const r = mkRoom(
    "anchor",
    O8,
    20,
    { blockX: 10044, blockY: 90, blockW: 12, ax: 10004, bx: 10084, y: 250, boat: true, lo: 6 },
    { inY: 250, outX: O8 + 740, outY: 250 },
  );
  statics.push({ x: O8 - 60, y: 250, w: 310, h: 14, prop: true }, { x: O8 + 550, y: 250, w: 270, h: 14, prop: true });
  RDECO.push({ x: O8 - 60, y: 250, w: 310, h: 44, z: 0, d: 64, mat: "hull" }, { x: O8 + 550, y: 250, w: 270, h: 44, z: 0, d: 64, mat: "hull" });
  RWZ.push({ x: O8 - 60, x2: O8 + 820, lv: () => 268 });
  RM.anchor = { t: 0, c: { x: O8 + 394, y: 104, w: 12, h: 132, dx: 0, vx: 0, chain: true } };
  RCLIMB.push(RM.anchor.c);
  r.init = () => {
    RM.anchor.t = 0;
  };
  r.reset = () => {};
}
// 9 장롱에 숨기 (4장, 부서진 선체 들머리)
{
  const r = mkRoom(
    "hide",
    O9,
    21,
    { blockX: 10566, blockY: 90, blockW: 12, ax: 10528, bx: 10602, y: 250, boat: true, lo: 4 },
    { inY: 250, outX: O9 + 740, outY: 250 },
  );
  statics.push({ x: O9 - 60, y: 250, w: 880, h: 14, prop: true });
  RDECO.push({ x: O9 - 60, y: 250, w: 880, h: 44, z: 0, d: 64, mat: "hull" });
  RWZ.push({ x: O9 - 60, x2: O9 + 820, lv: () => 268 });
  RM.hide = { t: 0, lx: O9 + 380, ws: [O9 + 300, O9 + 450], gt: 0 };
  r.init = () => {
    RM.hide.t = 0;
    RM.hide.gt = 0;
  };
  r.reset = () => {};
}
/* ===== 꿈의 방 10~14 (2026-11-24): 파도를 빌리기, 폭풍 한가운데, 떼배 무게 맞추기, 등불 떠내려 보내기, 줄 걸기 ===== */
const O10 = 23000,
  O11 = 24000,
  O12 = 25000,
  O13 = 26000,
  O14 = 27000,
  RWAVE = [];
function rwaveAt(x, f) {
  if (f > 225) for (const z of RWAVE) if (x > z.x && x < z.x2) return z;
  return null;
}
// 10 파도를 빌리기 (4장, 갑판): 위 갑판으로 들어와 오른쪽 끝에서 내려서고, 물에 뜬 상자에 서서 파도에 실려 왼쪽 아래 문으로 간다
{
  const r = mkRoom(
    "surge",
    O10,
    19,
    { blockX: 9900, blockY: 90, blockW: 12, ax: 9856, bx: 9944, y: 250, boat: true, lo: 6, f: [0.7, 0.9] },
    { inY: 170, outX: O10 + 110, outY: 250 },
  );
  statics.push(
    { x: O10 - 60, y: 170, w: 680, h: 10, prop: true },
    { x: O10 - 60, y: 250, w: 260, h: 14, prop: true },
    { x: O10 + 560, y: 250, w: 260, h: 14, prop: true },
  );
  RDECO.push(
    { x: O10 - 60, y: 170, w: 680, h: 10, z: 0, d: 64, mat: "hull" },
    { x: O10 - 60, y: 250, w: 260, h: 44, z: 0, d: 64, mat: "hull" },
    { x: O10 + 560, y: 250, w: 260, h: 44, z: 0, d: 64, mat: "hull" },
    { x: O10 + 638, y: 208, w: 5, h: 42, z: -6, d: 5, mat: "wood" },
  );
  for (const x of [196, 400, 612]) RDECO.push({ x: O10 + x, y: 180, w: 5, h: x === 400 ? 120 : 70, z: -26, d: 5, mat: "wood" });
  RWZ.push({ x: O10 - 60, x2: O10 + 820, lv: () => 268 });
  RWAVE.push({ x: O10 + 200, x2: O10 + 830, holds: [O10 + 640] });
  r.init = () => {
    objs = objs.filter((o) => !(o.type === "crate" && inRoom(o, r)));
    objs.push({ type: "crate", x: O10 + 516, y: 259, w: 44, h: 16, vy: 0, wt: 1 });
  };
  r.reset = () => {};
}
// 11 폭풍 한가운데 (4장의 시험, 흰 천의 길 앞): 번개의 틈에 불빛 밑을 지나고, 버티고, 두 번 파도에 실려 간다
{
  const r = mkRoom("storm", O11, 22, { blockX: 11186, blockY: 100, ax: 11140, bx: 11236, y: 262, lo: 6 }, { inY: 170, outX: O11 + 110, outY: 250 });
  statics.push(
    { x: O11 - 60, y: 170, w: 680, h: 10, prop: true },
    { x: O11 - 60, y: 250, w: 260, h: 14, prop: true },
    { x: O11 + 380, y: 250, w: 60, h: 14, prop: true },
    { x: O11 + 620, y: 250, w: 200, h: 14, prop: true },
  );
  RDECO.push(
    { x: O11 - 60, y: 170, w: 680, h: 10, z: 0, d: 64, mat: "hull" },
    { x: O11 - 60, y: 250, w: 260, h: 44, z: 0, d: 64, mat: "hull" },
    { x: O11 + 380, y: 250, w: 60, h: 44, z: 0, d: 64, mat: "hull" },
    { x: O11 + 620, y: 250, w: 200, h: 44, z: 0, d: 64, mat: "hull" },
    { x: O11 + 408, y: 208, w: 5, h: 42, z: -6, d: 5, mat: "wood" },
    { x: O11 + 698, y: 208, w: 5, h: 42, z: -6, d: 5, mat: "wood" },
  );
  for (const x of [196, 640]) RDECO.push({ x: O11 + x, y: 180, w: 5, h: 70, z: -26, d: 5, mat: "wood" });
  RWZ.push({ x: O11 - 60, x2: O11 + 820, lv: () => 268 });
  RWAVE.push({ x: O11 + 200, x2: O11 + 830, holds: [O11 + 410, O11 + 700] });
  RM.storm = {
    gt: 0,
    L: [
      { x: O11 + 330, r: 75, up: true, y: 112 },
      { x: O11 + 290, r: 40, up: false, y: 198 },
    ],
  };
  r.init = () => {
    RM.storm.gt = 0;
    objs = objs.filter((o) => !(o.type === "crate" && inRoom(o, r)));
    for (const x of [576, 336]) objs.push({ type: "crate", x: O11 + x, y: 259, w: 44, h: 16, vy: 0, wt: 1 });
  };
  r.reset = () => {};
}
// 12 떼배 무게 맞추기 (2장, 소년이 된 뒤 큰 배 위): 어구 상자를 실어 깊이 잠겨야 뱃머리 밑을 지나고, 상자를 버려 떠올라야 모래톱을 넘는다
{
  const r = mkRoom(
    "ferry",
    O12,
    14,
    { blockX: 7170, blockY: -10, ax: 7120, bx: 7226, y: 150, f: [0.7, 0.9] },
    { inY: 250, outX: O12 + 740, outY: 250 },
  );
  statics.push(
    { x: O12 - 60, y: 250, w: 220, h: 300, rock: true },
    { x: O12 + 640, y: 250, w: 180, h: 300, rock: true },
    { x: O12 + 470, y: 272, w: 70, h: 280, rock: true },
    { x: O12 + 300, y: -300, w: 40, h: 536, hidden: true },
  );
  RDECO.push(
    { x: O12 + 260, y: -80, w: 120, h: 290, z: 0, d: 150, mat: "hull" },
    { x: O12 + 300, y: 210, w: 40, h: 20, z: 0, d: 120, mat: "hull" },
    { x: O12 + 146, y: 232, w: 4, h: 18, z: -6, d: 4, mat: "wood" },
    { x: O12 + 650, y: 232, w: 4, h: 18, z: -6, d: 4, mat: "wood" },
  );
  RWZ.push({ x: O12 + 160, x2: O12 + 640, lv: () => 268 });
  RM.ferry = { r: { x: O12 + 162, y: 252, w: 110, h: 10, mat: "wood" } };
  RDYN.push(RM.ferry.r);
  RROPE.push(
    { pts: () => [O12 + 148, 236, O12 + 400, 246] },
    { pts: () => [O12 + 400, 246, O12 + 652, 236] },
    { pts: () => (p.ferryPull && !p.dead ? [p.x + 7, p.y + 9, p.x + 1, p.y + 16] : [O12, 9000, O12, 9000]) },
  );
  const mk = () => {
    const sp = { x: O12 + 80, y: 230, w: 22, h: 20 };
    if (!objs.some((o) => o.type === "crate" && !o.ghost && inRoom(o, r)) && !objs.some((o) => !o.ghost && overlap(o, sp)) && !(p && overlap(p, sp)))
      objs.push({ type: "crate", x: sp.x, y: sp.y, w: 22, h: 20, vy: 0, wt: 2, sinks: true });
  };
  RM.ferry.mk = mk;
  r.init = () => {
    RM.ferry.r.x = O12 + 162;
    RM.ferry.r.y = 252;
    objs = objs.filter((o) => !(o.type === "crate" && inRoom(o, r)));
    mk();
  };
  r.reset = mk;
}
// 13 등불 떠내려 보내기 (3장, 장화 앞): 널 위에 등불을 두고 매인 줄을 풀면 물살이 건너편 그물까지 실어 간다. 나는 줄에 매달려 건넌다
{
  const r = mkRoom(
    "drift",
    O13,
    18,
    { blockX: 9214, blockY: 90, ax: 9170, bx: 9262, y: 250, lo: 30, f: [0.7, 0.9] },
    { inY: 250, outX: O13 + 740, outY: 250, need: true },
  );
  statics.push({ x: O13 - 60, y: 250, w: 260, h: 300, rock: true }, { x: O13 + 560, y: 250, w: 260, h: 300, rock: true });
  RWZ.push({ x: O13 + 200, x2: O13 + 560, lv: () => 268 });
  FLOWS.push({ x: O13 + 200, x2: O13 + 560, lv: () => 268, dir: 1, on: () => true });
  RM.drift = { b: { x: O13 + 204, y: 262, w: 40, h: 6, mat: "wood" }, st: "dock", t: 0, latch: false, sink: 0 };
  RDYN.push(RM.drift.b);
  RCLIMB.push({ x: O13 + 150, y: 190, w: 444, h: 12, hz: true });
  RROPE.push({ pts: () => [O13 + 150, 192, O13 + 594, 192] }, { pts: () => [O13 + 176, 238, RM.drift.b.x + 3, RM.drift.b.y + 1] });
  RDECO.push(
    { x: O13 + 170, y: 236, w: 12, h: 5, z: 10, d: 9, mat: "white" },
    { x: O13 + 148, y: 188, w: 5, h: 62, z: -6, d: 5, mat: "wood" },
    { x: O13 + 592, y: 188, w: 5, h: 62, z: -6, d: 5, mat: "wood" },
    { x: O13 + 172, y: 239, w: 8, h: 11, z: 10, d: 8, mat: "wood" },
    { x: O13 + 554, y: 236, w: 4, h: 70, z: -22, d: 4, mat: "wood" },
    { x: O13 + 554, y: 236, w: 4, h: 70, z: 22, d: 4, mat: "wood" },
  );
  r.init = () => {
    const q = RM.drift;
    q.b.x = O13 + 204;
    q.b.y = 262;
    q.st = "dock";
    q.t = 0;
    q.sink = 0;
    q.latch = false;
  };
  r.reset = () => {
    if (lantern.held || !onTop(lantern, RM.drift.b)) r.init();
  };
}
// 14 줄 걸기 (2장, 선창): 늘어진 줄 끝을 잡고 말뚝을 지나가면 걸린다. 먼 말뚝에 걸어야 팽팽해져 매달려 건널 수 있다
{
  const r = mkRoom("rope", O14, 9, { blockX: 4890, blockY: 150, ax: 4840, bx: 4946, y: 300 }, { inY: 300, outX: O14 + 740, outY: 270 });
  statics.push(
    { x: O14 - 60, y: 200, w: 50, h: 300, rock: true },
    { x: O14 - 10, y: 250, w: 22, h: 300, rock: true },
    { x: O14 - 60, y: 300, w: 390, h: 200 },
    { x: O14 + 330, y: 324, w: 270, h: 200 },
    { x: O14 + 600, y: 270, w: 220, h: 400, rock: true },
  );
  MUDS.push({ x: O14 + 330, w: 270, rate: 25, stakes: [], deep: true });
  const TP = [O14 + 606, 231],
    PS = [
      { x: O14 + 250, gy: 300, ty: 267 },
      { x: O14 - 35, gy: 200, ty: 167 },
    ];
  RM.rope = {
    held: false,
    hook: 0,
    ex: O14 + 300,
    ey: 298,
    clear: 0,
    wait: false,
    TP,
    PS,
    L: Math.hypot(TP[0] - PS[1].x, TP[1] - (PS[1].gy - 14)) + 3,
    segs: [],
  };
  for (let i = 0; i < 33; i++) {
    const s = { x: O14 - 40 + i * 20, y: 9000, w: 22, h: 12, hz: true, slide: true, ly: 0 };
    s.ly = PS[1].ty + (TP[1] - PS[1].ty) * clamp((s.x + 11 - PS[1].x) / (TP[0] - PS[1].x), 0, 1);
    RM.rope.segs.push(s);
    RCLIMB.push(s);
  }
  for (let i = 0; i < 12; i++) RROPE.push({ pts: () => ropePts(i) });
  RDECO.push(
    { x: O14 + 248, y: 265, w: 4, h: 35, z: -6, d: 4, mat: "wood" },
    { x: O14 - 37, y: 165, w: 4, h: 35, z: -6, d: 4, mat: "wood" },
    { x: O14 + 604, y: 227, w: 5, h: 43, z: -6, d: 5, mat: "wood" },
  );
  r.init = () => {
    Object.assign(RM.rope, { held: false, hook: 0, ex: O14 + 300, ey: 298, clear: 0, wait: false });
  };
  r.reset = () => {};
}
/* ---------- 꿈의 복도 (2026-12-09): 이미 있는 방의 나가는 문 뒤에 새 방을 이어 붙인다. 본길은 건드리지 않는다.
   addRoom(이름표, 한글 이름, 어느 방 뒤에, 설계) — 설계는 숫자만 적는다(자리는 방의 왼쪽 끝 O에서 잰다):
     inY/outX/outY 들어서는 높이·나가는 문 자리, keep 쓰러진 몸이 남는 방인가(물·펄에서)
     plats [[x,y,w,(h),(바위인가)]] 땅과 바위, mud [{x,w,rate,stakes,deep}] 펄(늘 높이 300), water [{x,x2,lv}] 물(lv가 {lo,hi,per}면 물때처럼 오르내린다)
     climb [{x,y,w,h,kind}] 그물(net)·외줄(rope)·가로줄(hz), crates [{x,y,w,h,wt}] 상자, waves {x,x2,holds} 파도와 버팀 기둥, deco [...] 장식
   방마다 봇 풀이를 tests/rk.js에 적어 끝까지 가는지 확인한다 ---------- */
let NEXT_O = 28000;
function setChain(v) {
  // 테스트용: 이어 붙인 방들을 떼어, 원래 방의 나가는 문이 본길로 바로 가게 한다
  for (const h of ROOMS) if (h.exitDoor) [h.exitDoor.bx, h.exitDoor.by] = v ? h.chain : h.orig;
}
function addRoom(id, name, afterId, d) {
  const O = NEXT_O;
  NEXT_O += 1000;
  const head = ROOMS.find((r) => r.id === afterId),
    last = head.tail || head;
  const exit = DOORS.find((q) => q.any && q.ax === last.outX && q.ay === last.outY);
  // 재료 목록(땅은 세지 않는다): 방 하나에 셋까지(tests/arc.js)
  const elems = [];
  if (d.mud) elems.push((d.mud.some((m) => (m.stakes || []).length) ? "말뚝 " : "") + "펄");
  if (d.water) {
    const tide = d.water.some((w) => typeof w.lv !== "number"),
      flow = d.water.some((w) => w.flow),
      buoy = d.water.some((w) => w.buoys);
    if (tide) elems.push("물때");
    if (flow) elems.push("물살");
    if (buoy) elems.push("부표");
    if (!tide && !flow && !buoy) elems.push("물");
  }
  if (d.keep) elems.push("몸");
  if (d.crates) elems.push("상자");
  if (d.climb) elems.push("그물");
  if (d.waves) elems.push("파도");
  if (d.bounce) elems.push("그물 침대");
  if (d.rotten) elems.push("삭은 널");
  if (d.wind) elems.push("돌풍");
  const r = { id, name, O, kit: true, mech: d.mech, beat: d.beat, elems, keep: !!d.keep, t: 0, inX: O + (d.inX == null ? 40 : d.inX), inY: d.inY, outX: O + d.outX, outY: d.outY, head };
  if (last === head) {
    head.exitDoor = exit;
    head.orig = [exit.bx, exit.by];
    head.chain = [r.inX, d.inY];
  }
  ROOMS.push(r);
  head.tail = r;
  statics.push({ x: O - 100, y: -500, w: 40, h: 1200 }, { x: O + 820, y: -500, w: 40, h: 1200 });
  DOORS.push({ ax: r.outX, ay: r.outY, bx: exit.bx, by: exit.by, any: true }); // 이 방의 나가는 문은 앞 방이 가던 곳으로
  exit.bx = r.inX; // 앞 방의 나가는 문은 이제 이 방으로 온다
  exit.by = r.inY;
  const cpPrev = checkpoints.find((c) => c.room === last),
    cpAfter = checkpoints.find((c) => c.after === head);
  checkpoints.push({ x: r.inX - 10, y: r.inY, ord: (cpPrev.ord + cpAfter.ord) / 2, room: r });
  for (const q of d.plats || []) statics.push({ x: O + q[0], y: q[1], w: q[2], h: q[3] || 300, rock: !!q[4] });
  for (const m of d.mud || []) {
    const st = (m.stakes || []).map((x) => O + x);
    MUDS.push({ x: O + m.x, w: m.w, rate: m.rate || 14, stakes: st, deep: !!m.deep, sunk: !d.keep });
    STAKE_LIST.push(...st);
  }
  for (const w of d.water || []) {
    const L = w.lv,
      lv = typeof L === "number" ? () => L : () => L.lo - (L.lo - L.hi) * (0.5 - 0.5 * Math.cos((r.t / L.per) * 2 * Math.PI));
    const z = { x: O + w.x, x2: O + w.x2, lv };
    RWZ.push(z);
    if (typeof L !== "number") r.tide = true;
    if (w.sail) {
      // 돌풍이 물에 뜬 것을 민다(돛처럼): 바람이 부는 동안만 물살이 있는 셈이다
      z.sail = r;
      z.stop = O + (d.wind.v > 0 ? w.x2 : w.x);
    }
    if (w.flow) {
      // 물살: 물에 뜬 상자와 몸을 흐르는 쪽으로 실어 가고, 그물막이(stop)에서 멈춘다
      z.flow = w.flow;
      z.stop = O + w.stop;
      FLOWS.push({ x: z.x, x2: z.x2, lv, dir: Math.sign(w.flow), on: () => true });
      for (let i = 0; i < 5; i++) RDECO.push({ x: z.stop + (w.flow > 0 ? 0 : -3), y: 236 + i * 9, w: 3, h: 2, z: -30 + i * 20, d: 2, mat: "white" });
      for (const zz of [-44, 0, 44]) RDECO.push({ x: z.stop + (w.flow > 0 ? 0 : -3), y: 232, w: 3, h: 60, z: zz, d: 3, mat: "wood" }); // 그물막이 말뚝
      RDECO.push({ x: z.stop + (w.flow > 0 ? 0.5 : -2.5), y: 238, w: 1.5, h: 50, z: 0, d: 90, mat: "white" }); // 그물
    }
    for (const e of w.buoys || []) {
      // 숫자는 통 하나짜리 부표, {x,w}는 통 여럿을 널로 엮은 긴 부표(가라앉는 것은 같다)
      const b = typeof e === "number" ? e : e.x,
        q = { x: O + b, y: 0, w: e.w || 26, h: 8, mat: "buoy", buoy: true, lv, sink: 0, ph: b * 0.37, d: 26 };
      BUOYS.push(q);
      RDYN.push(q);
    }
  }
  // 삭은 널: 무게 1(아이 하나, 상자 하나)은 버티지만 2부터는 0.5초 만에 부러져 떨어진다
  r.rot = (d.rotten || []).map((n) => {
    const q = { x: O + n.x, y: n.y, y0: n.y, w: n.w, h: 4, mat: "rot", d: 30, rot: true, t: 0, vy: 0 };
    RDYN.push(q);
    return q;
  });
  // 돌풍: on초 불고 off초 멎는다. 부는 동안에는 뛰어오른 몸을 v만큼 민다(땅에 선 몸은 밀지 않는다)
  if (d.wind) {
    const w = d.wind;
    // y2가 있으면 그 높이보다 위에서만 분다(발이 y2보다 높이 떠야 밀린다)
    r.wind = { x: O + w.x, x2: O + w.x2, v: w.v, y2: w.y2 || 1e9, on: () => r.t % (w.on + w.off) < w.on };
    for (const y of w.y2 ? [w.y2 - 84, w.y2 - 54, w.y2 - 24] : [150, 185, 220]) FLOWS.push({ x: r.wind.x, x2: r.wind.x2, lv: () => y, dir: Math.sign(w.v), on: r.wind.on, sp: 320, len: 26 });
  }
  for (const n of d.bounce || []) {
    const q = { x: O + n.x, y: n.y, w: n.w, h: 4, prop: true, bounce: true };
    statics.push(q);
    BOUNCE.push(q);
  }
  for (const c of d.climb || []) RCLIMB.push({ x: O + c.x, y: c.y, w: c.w, h: c.h, net: c.kind === "net", rope: c.kind === "rope", hz: c.kind === "hz", front: true });
  if (d.waves) RWAVE.push({ x: O + d.waves.x, x2: O + d.waves.x2, holds: d.waves.holds.map((x) => O + x) });
  for (const q of d.deco || []) RDECO.push(Object.assign({}, q, { x: O + q.x }));
  r.init = () => {
    objs = objs.filter((o) => !((o.type === "crate" || o.type === "sled") && inRoom(o, r)));
    for (const c of d.crates || []) objs.push({ type: c.sled ? "sled" : "crate", x: O + c.x, y: c.y, w: c.w, h: c.h, vy: 0, vx: 0, sink: 0, wt: c.wt || 1 });
    r.t = 0;
    for (const q of r.rot) {
      q.y = q.y0;
      q.t = 0;
      q.vy = 0;
    }
    if (d.init) d.init(r);
  };
  r.reset = r.init; // 방에서 쓰러지면 상자와 물때는 처음으로 돌아간다(쓰러진 몸은 남는다)
  r.enter = () => {
    r.t = 0;
  };
  return r;
}
// 이어 붙인 방에서는 화면이 방 밖(옆방)을 비추지 않게 붙든다. 방이 화면보다 좁으면 가운데에 둔다
function camRoom(c) {
  const rm = p && p.x > ANNEX ? roomAt(p.x) : null;
  if (!rm || !rm.kit) return c;
  const lo = rm.O - 100,
    hi = rm.O + 860 - VW;
  return hi > lo ? clamp(c, lo, hi) : (lo + hi) / 2;
}
function ropeFloor(x) {
  return x < O14 - 10 ? 199 : x < O14 + 12 ? 249 : x >= O14 + 600 ? 269 : 299;
}
function ropeLineY(x) {
  const q = RM.rope,
    P = q.PS[1];
  return P.ty + (q.TP[1] - P.ty) * clamp((x - P.x) / (q.TP[0] - P.x), 0, 1);
}
function ropeAt(t) {
  const q = RM.rope,
    P = q.hook ? q.PS[q.hook - 1] : null,
    hold = q.held && !p.dead;
  const ex = P ? P.x : hold ? p.x + 7 + p.face * 5 : q.ex,
    ey = P ? P.ty : hold ? p.y + 14 : q.ey,
    hy = P ? P.gy - 14 : ey;
  const d = Math.hypot(q.TP[0] - ex, q.TP[1] - hy),
    sl = Math.max(0, q.L - d - 8),
    D = Math.sqrt((3 * d * sl) / 8);
  const x = q.TP[0] + (ex - q.TP[0]) * t,
    y = q.TP[1] + (ey - q.TP[1]) * t + 4 * D * t * (1 - t);
  return [x, Math.min(y, Math.max(ropeFloor(x), ey))];
}
function ropePts(i) {
  const a = ropeAt(i / 12),
    b = ropeAt((i + 1) / 12);
  return [a[0], a[1], b[0], b[1]];
}
function initRooms() {
  for (const r of ROOMS) r.init();
}
function roomsTick(dt) {
  const alive = state === "play" && !p.dead;
  if (alive && p.x > ANNEX) {
    const rm = roomAt(p.x);
    if (rm && rm.kit) rm.t += dt * waitK; // 이어 붙인 방의 물때 시계(가만히 기다리면 빨리 간다)
  }
  const standsOn = (q) => alive && p.x + p.w > q.x && p.x < q.x + q.w && Math.abs(p.y + p.h - q.y) < 4;
  {
    const rm = p.x > ANNEX ? roomAt(p.x) : null;
    if (rm && rm.kit) {
      // 삭은 널
      for (const q of rm.rot) {
        if (q.vy > 0) {
          q.vy += 2400 * dt; // 부러진 널은 사람보다 먼저 떨어져, 위에 섰던 몸이 그대로 떨어진다
          q.y += q.vy * dt;
          if (q.y > q.y0 + 260) q.y = 9000;
          continue;
        }
        if (q.y > 5000) continue;
        let wt = standsOn(q) ? WT[AGE] : 0;
        for (const o of objs) if (o.type === "crate" && o.x + o.w > q.x && o.x < q.x + q.w && Math.abs(o.y + o.h - q.y) < 4) wt += o.wt || 1;
        q.t = wt >= 2 ? q.t + dt : 0;
        q.y = q.y0 + (q.t > 0 ? 1.5 : 0); // 무게가 실리면 살짝 내려앉는다(삐걱)
        if (q.t > 0.5) {
          q.vy = 260;
          sfx("knot");
        }
      }
      // 돌풍
      if (rm.wind && alive && p.coyote < 0.08 && !p.climb && p.y + p.h < rm.wind.y2 && p.x + 7 > rm.wind.x && p.x + 7 < rm.wind.x2 && rm.wind.on()) movePX(rm.wind.v * dt, false);
    }
  }
  // 부표: 윗면이 수면보다 14 높이 떠 있다. 딛고 서면 초당 12씩 가라앉고(1초 남짓이면 발이 물에 닿아 뛰는 힘이 약해진다), 내려서면 초당 30씩 떠오른다
  for (const b of BUOYS) {
    const lv = b.lv();
    b.sink = clamp(b.sink + (standsOn(b) ? 12 : -30) * dt, 0, 50);
    b.y = lv === null ? 9000 : lv - 14 + b.sink + Math.sin(time * 2 + b.ph) * 1.2;
  }
  // 물살: 물에 뜬 상자와 몸을 실어 간다. 그 위에 선 사람도 함께 간다. 그물막이나 앞선 것에 닿으면 멈춘다
  for (const z of RWZ) if (z.sail) z.flow = z.sail.wind.on() ? z.sail.wind.v * 0.4 : 0;
  for (const z of RWZ)
    if (z.flow) {
      const lv = z.lv();
      if (lv === null) continue;
      for (const o of objs) {
        if ((o.type !== "crate" && o.type !== "body") || o.ghost) continue;
        const c = o.x + o.w / 2;
        if (c <= z.x || c >= z.x2 || o.y + o.h < lv - 1 || o.y > lv + 4) continue;
        let dx = z.flow * dt;
        if (z.flow > 0) dx = Math.min(dx, z.stop - (o.x + o.w));
        else dx = Math.max(dx, z.stop - o.x);
        for (const q of objs)
          if (q !== o && (q.type === "crate" || q.type === "body") && Math.abs(q.y - o.y) < 12) {
            if (z.flow > 0 && q.x >= o.x) dx = Math.min(dx, q.x - (o.x + o.w));
            if (z.flow < 0 && q.x <= o.x) dx = Math.max(dx, q.x + q.w - o.x);
          }
        if (z.flow > 0 ? dx <= 0 : dx >= 0) continue;
        const ride = standsOn(o);
        o.x += dx;
        if (ride) movePX(dx, false);
      }
    }
  // 뻘배: 펄 위에 뜬다. 타고 붙잡은 채 밀면 미끄러지고, 멈춰 서 있으면 가라앉아 박힌다
  for (const o of objs) {
    if (o.type !== "sled") continue;
    const m = mudAt(o.x + o.w / 2),
      rider = alive && onTop(p, o);
    if (m && o.y + o.h >= MUD_TOP - 1.5) {
      o.float = true;
      const gl = Math.abs(o.vx) > 20;
      o.sink = clamp(o.sink + (rider && !gl ? 9 : -6) * dt, 0, 15);
      const ny = MUD_TOP - o.h + o.sink;
      if (rider) p.y += ny - o.y;
      o.y = ny;
      o.vy = 0;
    } else o.float = false;
    if (rider && p.riding && o.sink < 14.9) o.vx += clamp(p.rideDir * 95 - o.vx, -300 * dt, 300 * dt);
    else o.vx *= Math.pow(0.02, dt);
    if (Math.abs(o.vx) > 1) {
      const ox = o.x,
        want = o.vx * dt,
        oy = o.y;
      if (o.float) o.y = MUD_TOP - o.h - 0.01;
      moveEnt(
        o,
        want,
        0,
        solidsFor(o).filter((q) => q.type !== "body"),
      );
      o.y = oy;
      const dx = o.x - ox;
      if (rider && dx) p.x += dx;
      if (Math.abs(dx) < Math.abs(want) * 0.5) o.vx = 0;
    }
  }
  // 갯골 마개: 몸이 물길을 막으면 옆 웅덩이에 물이 찬다
  {
    const q = RM.plug,
      pl = plugged();
    q.ch = pl ? Math.max(301, q.ch - 45 * dt) : Math.min(316, q.ch + 45 * dt);
    if (!pl && state === "play" && !p.dead && p.x + 7 > O2 + 150 && p.x + 7 < O2 + 182 && p.y + p.h > 321) die("drown");
    q.lv = pl && q.ch < 302.5 ? Math.max(301, q.lv - 45 * dt) : Math.min(382, q.lv + 30 * dt);
    for (const o of objs)
      if (o.type === "body" && !o.ghost && o.x + 14 > O2 + 146 && o.x + 14 < O2 + 186 && o.y > 280) {
        o.keep = true;
        o.nofloat = true;
      }
  } // 물길을 막고 있는 몸은 날아가지 않는다
  // 등불 바구니: 위에서 줄을 당기면 올라온다
  {
    const b = RM.hoist.b,
      up = alive && p.hoist;
    let d = 0;
    if (up) {
      const t0 = p.hoistT || 0;
      p.hoistT = t0 + dt;
      const k = Math.max(0, Math.sin(p.hoistT * 6.2));
      if (b.y > 160 && Math.floor((p.hoistT * 6.2) / (2 * Math.PI)) !== Math.floor((t0 * 6.2) / (2 * Math.PI))) sfx("knot");
      d = Math.max(160 - b.y, -(8 + 150 * k * k) * dt);
    } else if (b.y > 160.5 && b.y < 297) d = Math.min(297 - b.y, 30 * dt);
    if (d) {
      if (!lantern.held && onTop(lantern, b)) lantern.y += d;
      for (const o of objs) if (!o.ghost && onTop(o, b)) o.y += d;
      if (alive && onTop(p, b)) p.y += d;
      b.y += d;
    }
  }
  // 얇은 널: 소년의 무게를 못 견디고 부러진다
  {
    const q = RM.plank;
    if (!q.broken) {
      if (alive && onTop(p, q.b) && WT[AGE] >= 2 && p.x + 7 > O4 + 240 && p.x + 7 < O4 + 300) {
        q.t += dt;
        if (q.t > 0.18) {
          q.broken = true;
          sfx("land");
          shake = Math.max(shake, 0.15);
        }
      } else q.t = 0;
    } else if (q.b.y < 8000) {
      q.b.y += 260 * dt;
      if (q.b.y > 420) q.b.y = 9000;
    }
  }
  // 물 옮기기: 바퀴 둘이 두 웅덩이의 물을 서로 옮긴다. 물 위의 널이 함께 오르내린다
  {
    const q = RM.swap,
      s0 = q.s;
    if (alive && p.swapW) q.s = clamp(q.s + (p.swapW * dt) / 3, 0, 1);
    q.flow = Math.sign(q.s - s0);
    for (const [d, ny] of [
      [q.L, 294 - 44 * q.s],
      [q.R, 294 - 44 * (1 - q.s)],
    ]) {
      const dy = ny - d.y;
      if (dy) {
        for (const o of objs) if (!o.ghost && onTop(o, d)) o.y += dy;
        if (!lantern.held && onTop(lantern, d)) lantern.y += dy;
        if (alive && p.onGround && onTop(p, d)) p.y += dy;
        d.y = ny;
      }
    }
  }
  // 차오르는 방조제: 물이 들 때는 뜬 몸이 안쪽으로, 빠질 때는 바깥으로 밀린다
  {
    const q = RM.rise;
    if ((alive && p.x > O6 - 80 && p.x < O6 + 840) || q.t > 0) q.t += dt;
    const lv = riseLv(),
      rising = Math.sin((q.t / 24) * Math.PI * 2) > 0;
    for (const o of objs) {
      if (o.ghost || o.type !== "body" || !inRoom(o, ROOMS[5])) continue;
      const fl = lv < 300 && Math.abs(o.y - (lv - 9)) <= 7,
        onT1 = !rising && o.y < 230 && o.x < O6 + 440 && o.x + o.w > O6 + 200;
      if (!fl && !onT1) continue;
      const ox = o.x;
      moveEnt(o, (rising ? 45 : onT1 ? -60 : -20) * dt, 0, solidsFor(o));
      const dx = o.x - ox;
      if (dx && alive && onTop(p, o)) movePX(dx, false);
    }
  }
  // 기우는 배: 무거운 쪽이 내려간다. 상자는 낮은 쪽으로 미끄러진다
  {
    const q = RM.tilt,
      x0 = O7 + 200,
      x1 = O7 + 560;
    let WL = 0,
      WR = 0;
    const on = [];
    for (const o of objs) {
      if (o.ghost) continue;
      const c = o.x + o.w / 2;
      if (c < x0 || c > x1 || Math.abs(o.y + o.h - tiltY(c)) > 18) continue;
      on.push(o);
      if (c < q.mid) WL += o.wt || 1;
      else WR += o.wt || 1;
    }
    if (alive && p.x + 7 > x0 && p.x + 7 < x1 && p.y + p.h > tiltY(p.x + 7) - 40) {
      if (p.x + 7 < q.mid) WL += WT[AGE];
      else WR += WT[AGE];
    }
    q.th += (clamp((WR - WL) / 1.5, -1, 1) - q.th) * Math.min(1, dt * 1.6);
    for (const s of q.segs) {
      const ny = 250 + q.th * 30 * s.pos,
        dy = ny - s.y;
      if (alive && p.onGround && onTop(p, s)) p.y += dy;
      if (!lantern.held && onTop(lantern, s)) lantern.y += dy;
      s.y = ny;
    }
    for (const o of on) {
      if (Math.abs(q.th) > 0.25 && o !== p.held && !(q.th < 0 && o.x + o.w / 2 > O7 + 486)) moveEnt(o, Math.sign(q.th) * 50 * dt, 0, solidsFor(o)); // 뱃머리 턱에 걸린 상자는 되미끄러지지 않는다
      o.y = tiltY(o.x + o.w / 2) - o.h;
      o.vy = 0;
    }
  }
  // 하늘의 닻줄: 하늘에 뜬 배에서 내려온 줄이 천천히 흔들린다
  {
    const q = RM.anchor,
      c = q.c;
    q.t += dt;
    const nx = O8 + 394 + 156 * Math.sin(q.t * 0.9);
    c.dx = nx - c.x;
    c.vx = c.dx / dt;
    c.x = nx;
  }
  // 헛배의 불빛 하나가 갑판을 훑는다. 장롱 안에 있으면 못 본다
  {
    const q = RM.hide;
    q.t += dt;
    q.lx = O9 + 380 + 185 * Math.sin((q.t / 7) * Math.PI * 2);
    if (alive && p.x > O9 - 80 && p.x < O9 + 840) {
      const lit = !p.hide && Math.abs(p.x + 7 - q.lx) < 60 && p.y + p.h > 200;
      if (lit) {
        if (q.gt === 0) sfx("reach");
        q.gt += dt;
        if (q.gt > 0.5) {
          q.gt = 0;
          die("ghost");
        }
      } else q.gt = Math.max(0, q.gt - dt * 2);
    }
  }
  // 방의 파도: 물에 뜬 것은 파도에 왼쪽으로 실려 가고, 파도가 지나가면 천천히 되밀려 온다. 그 위에 선 사람도 함께 간다
  {
    const ph = wavePh(),
      v = ph === 2 ? -320 : ph === 0 ? 90 : 0;
    if (v)
      for (const z of RWAVE)
        for (const o of objs) {
          if (o.ghost) continue;
          const c = o.x + o.w / 2;
          if (c < z.x || c > z.x2) continue;
          const wl = waterAt(c);
          if (wl === null || Math.abs(o.y - (wl - 9)) > 8) continue;
          const ox = o.x;
          moveEnt(o, v * dt, 0, solidsFor(o));
          const dx = o.x - ox;
          if (dx && alive && onTop(p, o)) movePX(dx, false);
        }
  }
  // 폭풍 한가운데의 헛배 불빛: 번개가 치면 잠깐 꺼진다
  {
    const q = RM.storm;
    if (alive && p.x > O11 - 80 && p.x < O11 + 840) {
      const f = p.y + p.h,
        lit = ghostLit() && q.L.some((l) => Math.abs(p.x + 7 - l.x) < l.r && (l.up ? f < 200 : f > 200));
      if (lit) {
        if (q.gt === 0) sfx("reach");
        q.gt += dt;
        if (q.gt > 0.7) {
          q.gt = 0;
          die("ghost");
        }
      } else q.gt = Math.max(0, q.gt - dt * 2);
    }
  }
  // 떼배: 실린 무게만큼 잠긴다. 깊이 잠겨야 뱃머리 밑을 지나고, 떠올라야 모래톱을 넘는다
  {
    const q = RM.ferry,
      R = q.r,
      BOW = { x: O12 + 300, y: -300, w: 40, h: 536 },
      ride = alive && p.onGround && onTop(p, R),
      near = alive && p.x + 14 > R.x && p.x < R.x + R.w && p.y + p.h <= R.y + 3 && p.y + p.h > R.y - 80;
    let W = 0;
    const on = [];
    for (const o of objs) {
      if (o.ghost) continue;
      const cx = o.x + o.w / 2;
      if (onTop(o, R) && cx > R.x && cx < R.x + R.w) {
        on.push(o);
        W += o.wt || 1;
      }
    }
    if (ride) W += WT[AGE];
    let ty = 252 + 4 * W;
    if (R.x + R.w > O12 + 470 && R.x < O12 + 540) ty = Math.min(ty, 262);
    let d = clamp(ty - R.y, -30 * dt, 30 * dt);
    if (d < 0 && alive && p.x + 14 > BOW.x && p.x < BOW.x + BOW.w && p.y < 248) d = 0; // 뱃머리 밑에서는 떠오르지 못한다
    let nx = clamp(R.x + (ride && p.ferryPull ? 60 : near ? -25 : -80) * dt, O12 + 162, O12 + 530);
    if (R.y + R.h > 272.5 && R.x <= O12 + 360.5) nx = Math.min(nx, O12 + 360); // 깊이 잠긴 배는 모래톱에 걸린다
    let dx = nx - R.x;
    if (dx && ride && overlap({ x: p.x + dx, y: p.y + d, w: 14, h: 28 }, BOW)) dx = 0; // 머리가 뱃머리에 걸리면 배가 선다
    if (dx || d) {
      for (const o of on) {
        o.x += dx;
        o.y += d;
      }
      if (!lantern.held && onTop(lantern, R)) {
        lantern.x += dx;
        lantern.y += d;
      }
      if (ride) {
        p.y += d;
        movePX(dx, true);
      }
      R.x += dx;
      R.y += d;
    }
    for (const o of objs) {
      if (!o.sinks) continue;
      if (o.ghost) {
        o.y += 40 * dt;
        if (o.y > 330) o.y = 9000;
      } else {
        const wl = waterAt(o.x + o.w / 2);
        if (wl !== null && o.y + o.h > wl + 2) {
          o.ghost = true;
          if (p.held === o) p.held = null;
          sfx("fish");
        }
      }
    } // 물에 버린 짐은 가라앉는다
    if (alive && p.onGround && p.x > O12 - 60 && p.x < O12 + 140 && R.x < O12 + 164) q.mk();
  } // 잃어버린 짐은 선창에 다시 놓여 있다
  // 등불을 실은 널: 매인 줄을 풀면 물살에 실려 건너편 그물까지 간다. 줄을 붙잡고 있으면 되끌려 온다. 사람이 타면 가라앉는다
  {
    const q = RM.drift,
      b = q.b,
      hold = alive && p.moor;
    let dx = 0;
    if (!hold) q.latch = false;
    if (q.st === "dock") {
      if (hold && !q.latch) {
        q.t += dt;
        if (q.t > 0.5) {
          q.st = "free";
          q.latch = true;
          q.t = 0;
          sfx("knot");
        }
      } else q.t = 0;
    } else if (hold && !q.latch) {
      dx = Math.max(O13 + 204 - b.x, -80 * dt);
      if (b.x + dx <= O13 + 204.01) {
        q.st = "dock";
        q.latch = true;
        sfx("knot");
      }
    } else dx = Math.min(O13 + 518 - b.x, 45 * dt);
    const rider = alive && onTop(p, b),
      ground = b.x < O13 + 206 || b.x > O13 + 516;
    q.sink = clamp(q.sink + (rider && !ground ? 40 : -40) * dt, 0, 34);
    const dy = 262 + q.sink - b.y;
    if (dx || dy) {
      for (const o of objs)
        if (!o.ghost && onTop(o, b)) {
          o.x += dx;
          o.y += dy;
        }
      if (!lantern.held && onTop(lantern, b)) {
        lantern.x += dx;
        lantern.y += dy;
      }
      if (rider) {
        p.y += dy;
        movePX(dx, false);
      }
      b.x += dx;
      b.y += dy;
    }
  }
  // 줄: 먼 말뚝에 걸려 팽팽할 때만 매달릴 수 있다
  {
    const q = RM.rope;
    if (!alive && q.held) {
      q.held = false;
      q.ex = clamp(p.x + 7, O14 - 50, O14 + 322);
      q.ey = ropeFloor(q.ex) - 1;
    }
    const on = q.hook === 2;
    for (const s of q.segs) s.y = on ? s.ly : 9000;
  }
}
function roomsStep(dt, G, dir) {
  const f = p.y + p.h,
    c = p.x + 7,
    still = !inp("left") && !inp("right");
  // 꿈의 문: 문 앞에 가만히 서서 문고리를 붙잡으면 건너편 문으로 나온다
  p.doorCd = Math.max(0, (p.doorCd || 0) - dt);
  if (p.doorLock != null && Math.abs(c - p.doorLock) > 16) p.doorLock = null;
  if (dir && p.onGround && !p.held && p.doorCd <= 0 && p.doorLock == null && !RM.rope.held)
    for (const d of DOORS) {
      let to = null;
      if (SKIPROOMS && (d.entry || d.any)) continue;
      if (Math.abs(c - d.ax) < 5 && Math.abs(f - d.ay) < 2 && (dir > 0 || d.any)) to = [d.bx, d.by];
      else if (Math.abs(c - d.bx) < 5 && Math.abs(f - d.by) < 2 && dir < 0) to = [d.ax, d.ay]; // 들어갈 때는 오른쪽으로, 되돌아갈 때는 왼쪽으로 걸어야 한다 (방에서 나가는 문은 어느 쪽에서 와도 된다)
      if (to) {
        if (!lantern.held) {
          p.doorCd = 0.6;
          sfx("knot");
          break;
        } // 등불 없이는 그냥 문틀일 뿐이다
        p.x = to[0] - 7;
        p.y = to[1] - p.h;
        p.vy = 0;
        p.doorLock = to[0];
        p.doorCd = 0.3;
        fade = 0.8;
        sfx("door");
        camX = camRoom(clamp(p.x + 7 - VW * 0.42, -180, WORLD_END - VW));
        spirit.x = p.x + 60;
        spirit.y = to[1];
        spirit.fly = true;
        const rm = roomAt(p.x);
        if (rm && rm.enter) rm.enter();
        break;
      }
    }
  // 뻘배 타기
  const sl = objs.find((o) => o.type === "sled" && onTop(p, o));
  p.riding = !!(sl && G && p.onGround);
  p.rideDir = p.riding ? dir : 0;
  if (p.riding && dir) p.face = dir;
  // 등불 바구니 줄 당기기
  p.hoist = G && p.onGround && !p.held && Math.abs(c - (O3 + 330)) < 13 && Math.abs(f - 160) < 2;
  if (p.hoist) p.face = -1;
  // 물 옮기기 바퀴
  {
    const q = RM.swap;
    p.swapW = 0;
    if (G && still && p.onGround && !p.held && Math.abs(f - 250) < 2) {
      if (Math.abs(c - q.w1) < 13) p.swapW = 1;
      else if (Math.abs(c - q.w2) < 13) p.swapW = -1;
    }
  }
  // 장롱에 숨기
  p.hide = G && p.onGround && still && RM.hide.ws.some((w) => Math.abs(c - w) < 11) && Math.abs(f - 250) < 2;
  // 방의 파도: 기둥을 쥐고 있거나 물에 뜬 것 위에 서 있지 않으면 쓸려 간다
  {
    const z = rwaveAt(c, f);
    if (z) {
      if (G && p.onGround && z.holds.some((h) => Math.abs(c - h) <= 13)) p.brace = true;
      const ride = objs.some((o) => !o.ghost && onTop(p, o) && waterAt(o.x + o.w / 2) !== null);
      if (wavePh() === 2 && !p.brace && !ride) {
        p.held = null;
        movePX(-320 * dt, false);
      }
    }
  }
  // 떼배의 부표 줄 당기기 (곁에 짐이 있으면 짐을 붙잡는다)
  {
    const R = RM.ferry.r;
    p.ferryPull = G && !inp("left") && p.onGround && onTop(p, R) && !adjacentObj(1, 8) && !adjacentObj(-1, 8);
    if (p.ferryPull) {
      p.ropePull = true;
      p.face = 1;
      p.walkT += dt * 0.6;
    }
  }
  // 널을 매어 둔 줄: 붙잡으면 풀리고, 떠내려간 뒤에 붙잡으면 되끌려 온다
  p.moor = G && still && p.onGround && !p.held && Math.abs(c - (O13 + 176)) < 12 && Math.abs(f - 250) < 2;
  if (p.moor) p.face = 1;
  // 줄 걸기: 줄 끝을 쥐고 걷는다. 말뚝을 지나가면 걸리고, 줄이 다 풀리면 더 못 간다
  {
    const q = RM.rope;
    if (!G) q.wait = false;
    if (q.held) {
      if (!G) {
        q.held = false;
        q.ex = clamp(c, O14 - 50, O14 + 322);
        q.ey = ropeFloor(q.ex) - 1;
      } else {
        if (q.clear && Math.abs(c - q.PS[q.clear - 1].x) > 18) q.clear = 0;
        q.PS.forEach((P, i) => {
          if (q.held && q.clear !== i + 1 && p.onGround && Math.abs(c - P.x) < 5 && Math.abs(f - P.gy) < 3) {
            q.held = false;
            q.hook = i + 1;
            q.wait = true;
            sfx("knot");
          }
        });
        if (q.held && Math.hypot(q.TP[0] - c, q.TP[1] - (p.y + 14)) >= q.L - 1) p.noL = true;
      }
    } else if (G && !q.wait && p.onGround && !p.held && !p.climb) {
      if (q.hook === 1) {
        const P = q.PS[0];
        if (Math.abs(c - P.x) < 12 && Math.abs(f - P.gy) < 3) {
          q.held = true;
          q.clear = 1;
          q.hook = 0;
          sfx("pull");
        }
      } else if (!q.hook && Math.abs(c - q.ex) < 12 && Math.abs(f - 1 - q.ey) < 10) {
        q.held = true;
        q.clear = 1 + q.PS.findIndex((P) => Math.abs(c - P.x) <= 18);
        sfx("pull");
      }
    }
  }
  p.busy = !!(p.hoist || p.swapW || p.moor);
}

const BASIN2 = { x: 3720, x2: 4020, low: 330, full: 262 }; // 마지막 시험의 밀물: 아이가 올 때마다 다시 든다
const WAITS = [
  1272, 1600, 2080, 2520, 2735, 3235, 3572, 3690, 4180, 4800, 5150, 5590, 5960, 6806, 6860, 7280, 7600, 7760, 8160, 8300, 8560, 8980, 9300, 9700,
  9990, 10300, 10540, 11095, 11400, 11880, 12000, 12320, 12440, 12600, 12660,
]; // 넋이 멈춰 서서 기다리는 곳
const ENDX = 4160;
const STAKE_LIST = [];
for (const m of MUDS) for (const s of m.stakes) STAKE_LIST.push(s);

const grass = [];
(() => {
  const r = rng(7);
  for (const s of statics) {
    if (s.y !== 300 || s.hidden) continue;
    for (let x = s.x + 2; x < s.x + s.w - 2; x += 4 + r() * 9) grass.push([x, s.y, 1 + r() * 3, (r() - 0.5) * 3]);
  }
})();
const roots = [];
const shells = [];
(() => {
  const r = rng(17);
  for (const o of OYSTERS) {
    for (let x = o[0]; x < o[1] - 2;) {
      const w = 4 + r() * 5;
      shells.push([x, Math.min(w, o[1] - x), 5 + r() * 5, r()]);
      x += w * 0.8;
    }
  }
})();
/* 먼 풍경: 유달산, 목포대교, 섬 */
const HZ = 226;
const yudal = [];
(() => {
  const r = rng(23);
  for (let x = -60; x <= 330; x += 6 + r() * 10) {
    const t = (x + 60) / 390,
      base = Math.sin(t * Math.PI);
    yudal.push([x, HZ - base * (70 + r() * 55) - (r() < 0.25 ? r() * 20 : 0)]);
  }
  yudal.push([330, HZ]);
  yudal.unshift([-60, HZ]);
})();
const islands = [
  [380, 560, 18],
  [930, 1450, 30],
  [1500, 1800, 16],
];
const boats = [];
(() => {
  const r = rng(29);
  for (let x = 120; x < 7300; x += 260 + r() * 280) boats.push({ x, l: 56 + r() * 40, h: 9 + r() * 5, c: r(), ph: r() * 6 });
})();
const gulls = [];
(() => {
  const r = rng(31);
  for (let i = 0; i < 4; i++) gulls.push({ x: r() * 1400, y: 90 + r() * 80, v: 10 + r() * 14, ph: r() * 6 });
})();
const FARKIDS = [
  { x: 0, ph: 0 },
  { x: 130, ph: 2 },
  { x: 210, ph: 4.1 },
  { x: 370, ph: 1.3 },
  { x: 455, ph: 3 },
];
function farKidX(k) {
  return 1520 + ((k.x + time * 7) % 540);
}
const FARBODY = 1905;

/* 물: 1장에서는 장 끝 물골에만 한 번 밀물이 든다 */
let chLevel = 350,
  chT = -1;
let waitK = 1,
  stillT = 0; // 기다림 줄이기(2026-12-08): 걷지도 뛰지도 않고 1.2초 넘게 있으면(잡기는 눌러도 된다) 물때·물살·차오르는 물이 2.5배로 빨리 간다. 움직이면 제 빠르기로 돌아온다. 파도와 번개는 그대로다
function tideLevel() {
  return chLevel;
}
let t2Level = 330,
  t2T = -1;
function waterAt(x) {
  if (x > ANNEX) {
    for (const z of RWZ) if (x >= z.x && x < z.x2) return z.lv();
    return null;
  }
  if (x >= BASIN2.x && x < BASIN2.x2 && t2Level < BASIN2.low) return t2Level;
  if (x >= CHANNEL.x && x < CHANNEL.x2 && chLevel < CHANNEL.floor) return chLevel;
  if (x >= SEA_X && x < 4700) return 298;
  if ((x >= 5400 && x < 5540) || (x >= 6000 && x < 6630)) return HARBOR_WL;
  if (x >= 7900 && x < 12000) {
    const t = tideLv();
    if (x >= POOL.x && x < POOL.x2) return t < POOL.floor ? t : null;
    if (x >= LOWD.x && x < LOWD.x2) return t < LOWD.floor ? t : null;
    if (x >= SARI.x && x < SARI.x2) return SARI.wl;
    if (x >= SEA4.x && x < SEA4.x2) return SEA4.wl;
  }
  return null;
}
function mudAt(x) {
  for (const m of MUDS) if (x >= m.x && x < m.x + m.w) return m;
  return null;
}

/* ===== 2장 「고풀이」: 포구 (design/chapter2.md) ===== */
const HARBOR_WL = 268;
const NETS = [{ x: 5078, y: 196, w: 22, h: 104 }]; // 덕장에 걸어 말리는 그물
const BOATD = { x: 5404, w: 112, y: 260 }; // 묶인 배의 갑판
const NETR = { x: 5514, w: 20, top: 98 }; // 방파제에서 늘어지는 투망
const DAVX = NETR.x + 52,
  HOOKX = NETR.x + 10,
  THROWX = BOATD.x + 56;
const KPOST = 5900,
  KEDGE = 6000; // 고풀이 기둥과 방파제 끝
const RAFT_DOCK = 6004,
  RAFT_MAX = 6540,
  RAFT_OUT = 6240,
  KFAR = { x: 6356, y: 216 }; // KFAR: 떼배 너머 물속 말뚝. 흰 줄이 이 말뚝을 돌아 떼배에 매여, 물살에 밀려오려는 떼배를 붙들고 있다
const CRB = { x: 6722, w: 52 },
  CRA = { x: 6792, w: 28 },
  CR_LOW = 250,
  CR_HIGH = 150; // 도르래로 이어진 두 그물
const ENDS = [
  { x: 4160, next: 9 },
  { x: 7250, next: 15 },
  { x: 9330, next: 19, age: 2 },
  { x: 1e9, next: null },
]; // 장의 끝과 다음 장의 첫 체크포인트
const DRAGA = [90, 120, 160],
  JVA = [410, 430, 410],
  MUDK = [1, 1.6, 2.6],
  WT = [1, 2, 3],
  AGESC = [1, 1.2, 1.4]; // 아이, 소년, 어른
let AGE = 0,
  pendingAge = 0,
  net,
  knot,
  raft,
  crA,
  crB,
  cargoT = 0;
function cpOrd() {
  return checkpoints[cpi].ord;
}
function curEnd() {
  const o = cpOrd();
  return ENDS[o < 9 ? 0 : o < 15 ? 1 : o < 19 ? 2 : 3];
}
function initCh2() {
  AGE = 0;
  pendingAge = 0;
  net = { st: "ready", t: 0, y: NETR.top, r: 8, caught: false };
  knot = { n: 0, t: 0, done: false };
  raft = { x: RAFT_OUT, y: HARBOR_WL - 6, w: 90, h: 10, free: false };
  crA = { x: CRA.x, y: CR_LOW, w: CRA.w, h: 4 };
  crB = { x: CRB.x, y: CR_LOW, w: CRB.w, h: 4 };
  cargoT = 0;
  objs.push({ type: "crate", x: 6775, y: 236, w: 16, h: 14, vy: 0, wt: 1 });
} // 작은 어구 상자(1). 나 그물에는 묶인 짐(2)이 실려 있다
function netRects() {
  const a = NETS.slice();
  if (net.st === "stuck") a.push({ x: NETR.x, y: NETR.top, w: NETR.w, h: BOATD.y - 34 - NETR.top });
  a.push(LADDER);
  for (const c of RCLIMB) a.push(c);
  return a;
}
function dynSolids() {
  return [raft, crA, crB, gate].concat(debris, RDYN);
}
function onTop(e, s) {
  return Math.abs(e.y + e.h - s.y) < 2.5 && e.x < s.x + s.w && e.x + e.w > s.x;
}
function cradleW(c) {
  let w = 0;
  for (const o of objs) {
    if (o.ghost) continue;
    const ov = Math.min(o.x + o.w, c.x + c.w) - Math.max(o.x, c.x);
    if (ov >= o.w * 0.4 && Math.abs(o.y + o.h - c.y) < 3) w += o.wt || 1;
  }
  if (!p.dead && p.onGround && Math.abs(p.y + p.h - c.y) < 3 && p.x + 7 >= c.x && p.x + 7 < c.x + c.w) w += WT[AGE];
  if (c === crB) w += 2;
  return w;
} // 나 그물 밑에는 그물에 싸인 짐(무게 2)이 매달려 있다
function ch2Tick(dt) {
  const n = net,
    bt = BOATD.y,
    alive = state === "play" && !p.dead;
  // 투망: 배에 내려선 아이에게 그물이 던져진다
  if (n.st === "ready") {
    n.y = NETR.top;
    n.r = 8;
    const on = alive && p.onGround && p.x + 7 >= BOATD.x && p.x + 7 < BOATD.x + BOATD.w && Math.abs(p.y + p.h - bt) < 1.5;
    if (on) {
      n.t += dt;
      if (n.t > 0.7) {
        n.st = "throw";
        n.t = 0;
        sfx("throw");
      }
    } else n.t = n.t < 0 ? Math.min(0, n.t + dt) : 0;
  } else if (n.st === "throw") {
    n.t += dt;
    const k = Math.min(1, n.t / 0.55);
    n.y = NETR.top + (bt - 6 - NETR.top) * k * k;
    n.r = 8 + 54 * k;
    if (k >= 1) {
      n.st = "land";
      n.t = 0;
      sfx("land");
      if (alive && p.x + 7 > BOATD.x - 6 && p.x + 7 < BOATD.x + BOATD.w + 6 && p.y + p.h > bt - 40) {
        n.caught = true;
        p.caught = true;
        p.held = null;
        if (lantern.held) {
          lantern.held = false;
          lantern.x = BOATD.x + BOATD.w / 2 - 4;
          lantern.y = bt - 14;
          lantern.vy = 0;
        }
      }
    }
  } else if (n.st === "land") {
    n.y = bt - 6;
    n.t += dt;
    if (n.t > 1) {
      n.st = "haul";
      n.t = 0;
    }
  } else if (n.st === "haul") {
    n.y -= 70 * dt;
    n.r = Math.max(10, n.r - 50 * dt);
    if (n.caught && !p.dead) {
      p.x += (NETR.x + 3 - p.x) * Math.min(1, dt * 4);
      p.y = n.y - 6;
      p.vy = 0;
      if (n.y <= 180) {
        die("net");
        n.st = "stuck";
        n.y = NETR.top;
        n.caught = false;
        objs.push({ type: "body", ghost: true, x: NETR.x - 4, y: 158, w: 28, h: 14, vy: 0, face: 1, wt: WT[AGE] });
      }
    } else if (n.y <= NETR.top) {
      n.st = "ready";
      n.t = -2.5;
      n.caught = false;
    }
  }
  // 떼배: 풀려나면 방파제 밑으로 온다. 부표 줄을 당기면 나아가고, 놓으면 밀린다
  {
    const r = raft;
    if (!r.free) {
      const tx = RAFT_OUT - ((RAFT_OUT - RAFT_DOCK - 40) * knot.n) / 7;
      if (r.x > tx) r.x = Math.max(tx, r.x - 40 * dt);
    } // 매듭이 하나 풀릴 때마다 줄이 그만큼 풀려, 떼배가 물살에 한 발씩 밀려온다
    if (r.free) {
      const aboard = alive && onTop(p, r);
      let dx = 0;
      if (aboard && p.ropePull) dx = 60 * dt;
      else if (aboard) dx = -12 * dt;
      else dx = -80 * dt;
      const nx = clamp(r.x + dx, RAFT_DOCK, RAFT_MAX);
      dx = nx - r.x;
      if (dx) {
        for (const o of objs) if (!o.ghost && onTop(o, r)) o.x += dx;
        if (!lantern.held && onTop(lantern, r)) lantern.x += dx;
        if (aboard) p.x += dx;
        r.x = nx;
      }
    }
  }
  // 도르래: 무거운 쪽이 내려가고 가벼운 쪽이 올라간다
  {
    const wa = cradleW(crA),
      wb = cradleW(crB);
    const riding = alive && (onTop(p, crA) || onTop(p, crB)); // 사람이 타야 도르래가 풀린다. 아무도 없으면 둘 다 내려온다
    for (const [c, up] of [
      [crA, riding && wb > wa],
      [crB, riding && wa > wb],
    ]) {
      const d = clamp((up ? CR_HIGH : CR_LOW) - c.y, -40 * dt, 40 * dt);
      if (!d) continue;
      for (const o of objs) if (!o.ghost && onTop(o, c)) o.y += d;
      if (alive && p.onGround && onTop(p, c)) p.y += d;
      c.y += d;
    } // 오르든 내리든 그물 위의 것은 그물과 함께 움직인다(전에는 내려갈 때 통통 떨어졌다)
    // 나 그물에 오래 서 있으면 그물이 오므라든다
    for (const o of objs)
      if (o.type === "crate" && !o.ghost && o.x > 6560 && o.x < 6900 && o.y > 262 && p.held !== o) {
        o.x = 6775;
        o.y = 236;
        o.vy = 0;
      } // 물에 빠뜨린 상자는 제자리에 다시 놓인다
    cargoT = 0;
  } // (2026-11-24) 그물에 서 있으면 감싸여 쓰러지던 것을 뺐다. 까닭 없는 죽음이었다. 이제 짐의 무게만으로 푼다
}
/* 줄: 고풀이 매듭을 당겨 풀기, 줄에 매달리기, 그물 타기, 부표 줄 당기기. 무엇인가 했으면 true */
function ch2Step(dt, L, R, G, dir) {
  p.ropePull = false;
  if (p.hang) {
    if (!G) {
      p.hang = false;
      return false;
    }
    knot.t += dt;
    if (knot.t > 0.9 && knot.n < 7) {
      knot.n++;
      knot.t = 0;
      sfx("knot");
    }
    const fy = 172 + Math.max(0, knot.n - 3) * 31;
    p.x += (KEDGE + 3 - p.x) * Math.min(1, dt * 8);
    p.y += (fy - p.h - p.y) * Math.min(1, dt * 5);
    p.vy = 0;
    p.vx = 0;
    p.onGround = false;
    p.moving = false;
    p.face = -1;
    p.held = null;
    jumpBuf = 0;
    if (p.y + 5 > HARBOR_WL) {
      p.breath -= dt;
      if (Math.random() < dt * 6) bubbles.push({ x: p.x + 7, y: p.y + 4, l: 1 });
      if (p.breath <= 0) die("rope");
    }
    return true;
  }
  if (!knot.done && G && p.onGround && Math.abs(p.y + p.h - 140) < 2) {
    if (p.x + 14 >= KEDGE - 2 && R) {
      p.hang = true;
      knot.t = 0;
      p.held = null;
      return true;
    }
    if (p.x + 7 > KEDGE - 44 && !R && knot.n < 3) {
      knot.t += dt;
      if (knot.t > 0.6) {
        knot.n++;
        knot.t = 0;
        sfx("knot");
      }
      p.ropePull = true;
      p.face = 1;
      p.walkT += dt * 0.5;
      return false;
    }
  }
  const nr = G ? netRects().find((q) => overlap(p, q)) : null;
  if (!nr && p.climb && p.cvx) {
    p.vx = p.cvx;
  }
  p.climb = !!nr;
  p.climb2 = !!(nr && (nr.hz || nr.chain || nr.rope));
  p.climbC = nr && nr.chain ? nr : null;
  p.climbS = !!(nr && nr.slide);
  p.climbHz = !!(nr && nr.hz);
  p.climbY = nr ? nr.y : 0;
  p.climbFront = !!(nr && nr.front);
  p.cvx = nr && nr.vx ? nr.vx : 0;
  if (p.climb) {
    if (p.sink > 0) {
      p.y -= p.sink; // 펄에 빠진 채 그물을 잡으면 먼저 몸을 펄 위로 끌어 올린다(2026-12-09. 전에는 펄 속에서 그물을 잡으면 엉뚱한 곳으로 튕겨 나가 쓰러졌다)
      p.sink = 0;
    }
    p.held = null;
    p.ledge = Math.max(0, (p.ledge || 0) - dt);
    if (nr.hz) p.y += (nr.y + 7 - p.y) * Math.min(1, dt * 14);
    if ((nr.chain || nr.rope || nr.w < 14) && !p.ledge) movePX((nr.dx || 0) + (dir ? 0 : (nr.x + nr.w / 2 - (p.x + 7)) * 0.2), false);
    if (dir) {
      p.face = dir;
      movePX(dir * SPD * 0.5 * dt, false);
    }
    p.vy = 0;
    p.vx = 0;
    p.onGround = false;
    p.coyote = 0;
    jumpBuf = 0;
    if (inp("jump") && !nr.hz) {
      p.y -= 75 * dt;
      const sol = playerSolids();
      for (const s of sol) if (overlap(p, s) && s.y + s.h - p.y < 8) p.y = s.y + s.h; // 머리가 천장에 닿으면 멈춘다(펄에 빠진 채 그물을 잡았을 때 펄 바닥 밑으로 떨어지던 것을 고침, 2026-12-09)
      p.walkT += dt;
      if (!nr.chain) {
        let led = null;
        for (const s of sol)
          if (
            s.y >= nr.y &&
            s.y < nr.y + nr.h &&
            s.y >= p.y + p.h - 1.5 &&
            s.y < p.y + p.h + 8 &&
            ((s.x >= p.x + p.w - 2 && s.x <= p.x + p.w + 8) || (s.x + s.w <= p.x + 2 && s.x + s.w >= p.x - 8))
          )
            led = s;
        if (!led && p.ledge > 0 && p.ledS) led = p.ledS;
        if (led && p.y + p.h <= led.y) {
          p.y = led.y - p.h;
          p.ledge = 0.15;
          p.ledS = led;
          movePX((led.x + led.w / 2 > p.x + 7 ? 1 : -1) * 90 * dt, false);
        }
      }
    } // 그물 꼭대기까지 떠오르지 않고, 옆의 턱 높이에 닿으면 그 위로 올라선다
    p.moving = !!dir || inp("jump");
    p.sink = 0;
    return true;
  }
  if (raft.free && G && !L && p.onGround && onTop(p, raft) && raft.x < RAFT_MAX) {
    p.ropePull = true;
    p.face = 1;
    p.walkT += dt * 0.6;
  }
  return false;
}
/* 2장의 것들 그리기 */
function drawCrate(o) {
  haloFill(
    () => {
      ctx.beginPath();
      ctx.rect(o.x, o.y, o.w, o.h);
    },
    1.6,
    C_WOOD,
  );
  ctx.strokeStyle = K;
  ctx.lineWidth = 0.6;
  seg(o.x + 2, o.y + 2, o.x + o.w - 2, o.y + o.h - 2);
  seg(o.x + o.w - 2, o.y + 2, o.x + 2, o.y + o.h - 2);
  ctx.strokeRect(o.x + 1.5, o.y + 1.5, o.w - 3, o.h - 3);
}
function drawCh2(lo, hi) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // 덕장: 장대와 걸어 둔 그물, 지붕의 배 이름판
  if (hi > 5000 && lo < 5400) {
    for (const r of NETS) {
      ctx.strokeStyle = CH_INK;
      ctx.lineWidth = 2.6;
      seg(r.x - 3, 300, r.x - 3, r.y - 10);
      seg(r.x - 6, r.y - 8, r.x + r.w + 8, r.y - 8);
      drawNetHang(r);
    }
    const bx = 5236,
      by = 178;
    ctx.strokeStyle = CH_INK;
    ctx.lineWidth = 1.6;
    seg(bx + 4, 210, bx + 4, by + 16);
    seg(bx + 40, 210, bx + 40, by + 16);
    haloFill(() => {
      ctx.beginPath();
      ctx.rect(bx, by, 44, 17);
    }, 1.6);
    ctx.strokeStyle = "rgba(236,228,206,.9)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(bx + 22, by + 8.5, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + 17.5, by + 9);
    ctx.lineTo(bx + 22, by + 5.4);
    ctx.lineTo(bx + 26.5, by + 9);
    ctx.stroke();
  }
  // 배와 투망
  if (hi > 5380 && lo < 5620) {
    const b = BOATD;
    ctx.strokeStyle = K;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(b.x + 4, b.y - 5);
    ctx.quadraticCurveTo(b.x - 8, b.y - 30, 5398, 212);
    ctx.stroke();
    haloFill(
      () => {
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.w, b.y);
        ctx.lineTo(b.x + b.w - 10, b.y + 22);
        ctx.lineTo(b.x + 8, b.y + 22);
        ctx.closePath();
        ctx.rect(b.x + 2, b.y - 7, 3, 7);
        ctx.rect(b.x + b.w - 5, b.y - 7, 3, 7);
      },
      1.6,
      C_HULL,
    );
    ctx.strokeStyle = "rgba(236,228,206,.5)";
    ctx.lineWidth = 0.7;
    seg(b.x + 6, b.y + 5, b.x + b.w - 8, b.y + 5);
    seg(b.x + 14, b.y + 11, b.x + b.w - 16, b.y + 11);
    ctx.strokeStyle = CH_EDGE;
    ctx.lineWidth = 5;
    seg(DAVX, 140, DAVX, 83);
    seg(DAVX + 2, 85, HOOKX - 6, 85);
    ctx.strokeStyle = CH_INK;
    ctx.lineWidth = 3;
    seg(DAVX, 140, DAVX, 84);
    seg(DAVX + 1, 85, HOOKX - 5, 85);
    ctx.lineWidth = 1.2;
    seg(DAVX, 110, DAVX - 22, 85);
    const n = net;
    ctx.lineWidth = 0.8;
    if (n.st === "ready") {
      seg(HOOKX, 86, HOOKX, NETR.top);
      drawNetBag(HOOKX, NETR.top + 7, 7);
    } else if (n.st === "throw" || n.st === "land") {
      seg(HOOKX, 86, THROWX, n.y - n.r * 0.75);
      drawNetDome(THROWX, n.y, n.r);
    } else if (n.st === "haul") {
      seg(HOOKX, 86, HOOKX, n.y);
      drawNetBag(HOOKX, n.y + 8, Math.max(8, n.r * 0.35));
    } else {
      seg(HOOKX, 86, HOOKX, NETR.top);
      drawNetHang(netRects()[NETS.length]);
    }
  }
  // 고풀이: 기둥과 매듭 일곱의 흰 무명 줄, 그 끝에 붙들린 떼배
  if (hi > 5860 && lo < 6340) {
    haloFill(() => {
      ctx.beginPath();
      ctx.rect(KPOST - 5, 118, 10, 22);
      ctx.rect(KPOST - 8, 114, 16, 5);
    }, 1.8);
    const pts = [[KPOST, 124]];
    for (let i = 0; i < 7; i++) {
      const x = KPOST + 14 + i * 11;
      pts.push([x, 137]);
    }
    let ex = KEDGE - 2,
      ey = 139;
    for (const [col, w] of [
      ["rgba(24,22,28,.85)", 3.4],
      ["#f4ecd8", 2],
    ]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(KPOST, 124);
      ctx.quadraticCurveTo(KPOST + 6, 138, KPOST + 14, 137.5);
      ctx.lineTo(KEDGE - 2, 138.5);
      if (p.hang && !p.dead) {
        ctx.lineTo(KEDGE + 1, 141);
        ctx.lineTo(p.x + 5, p.y + 5);
      } else if (knot.done) {
        ctx.lineTo(KEDGE + 1, 141);
        ctx.lineTo(KEDGE + 4, HARBOR_WL - 2);
      } else {
        ctx.lineTo(KEDGE + 1, 141);
        ctx.lineTo(KFAR.x, KFAR.y);
        ctx.lineTo(raft.x + 88, raft.y + 2);
      }
      ctx.stroke();
      for (let i = knot.n; i < 7; i++) {
        const x = KPOST + 14 + i * 11;
        ctx.beginPath();
        ctx.arc(x, 135.6, 2.6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (knot.done) {
      ctx.strokeStyle = "rgba(244,236,216,.8)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = KEDGE + 30; x < KEDGE + 330; x += 6) {
        const y = HARBOR_WL + 1 + Math.sin(x * 0.05 + time) * 1.2;
        x === KEDGE + 30 ? ctx.moveTo(x + ((time * 4) % 6), y) : ctx.lineTo(x + ((time * 4) % 6), y);
      }
      ctx.stroke();
    }
  }
  // 부표 줄과 떼배
  if (hi > 5980 && lo < 6720) {
    ctx.strokeStyle = CH_INK;
    ctx.lineWidth = 2.4;
    seg(6652, 250, 6652, 226);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(KEDGE, 150);
    for (let x = KEDGE; x <= 6652; x += 24) ctx.lineTo(x, 232 + Math.sin(x * 0.03 + time * 0.8) * 1.5 + (x < 6030 ? (6030 - x) * -2.6 : 0));
    ctx.stroke();
    for (let x = 6070; x < 6600; x += 90) {
      const y = 232 + Math.sin(x * 0.03 + time * 0.8) * 1.5;
      haloFill(
        () => {
          ctx.beginPath();
          ctx.ellipse(x, y + 3, 4, 3, 0, 0, Math.PI * 2);
        },
        1.2,
        C_ORANGE,
      );
    }
    const r = raft;
    haloFill(
      () => {
        ctx.beginPath();
        ctx.rect(r.x, r.y, r.w, 5);
        for (let i = 0; i < 5; i++) ctx.rect(r.x + 4 + i * 18, r.y + 4, 12, 6);
      },
      1.6,
      C_WOOD,
    );
    ctx.strokeStyle = "rgba(236,228,206,.5)";
    ctx.lineWidth = 0.6;
    for (let i = 1; i < 6; i++) seg(r.x + i * 15, r.y + 1, r.x + i * 15, r.y + 4);
    if (p.ropePull && !p.dead) {
      ctx.strokeStyle = K;
      ctx.lineWidth = 1;
      seg(p.x + 7, p.y + 8, p.x + 2, 233);
    }
  }
  // 큰 배의 기중기와 도르래 그물 둘
  if (hi > 6680 && lo < 6900) {
    ctx.strokeStyle = CH_EDGE;
    ctx.lineWidth = 5.4;
    seg(6838, 150, 6838, 84);
    seg(6838, 86, 6742, 86);
    ctx.strokeStyle = CH_INK;
    ctx.lineWidth = 3.2;
    seg(6838, 150, 6838, 85);
    seg(6838, 86, 6742, 86);
    ctx.lineWidth = 1.2;
    seg(6838, 116, 6812, 86);
    for (const c of [crA, crB]) {
      const mx = c.x + c.w / 2;
      ctx.strokeStyle = K;
      ctx.lineWidth = 0.9;
      seg(mx, 87, mx, c.y - 34);
      seg(mx, c.y - 34, c.x + 1, c.y);
      seg(mx, c.y - 34, c.x + c.w - 1, c.y);
      ctx.lineWidth = 0.5;
      for (let i = 1; i < 4; i++) {
        const t = i / 4;
        seg(mx + (c.x + 1 - mx) * t, c.y - 34 + 34 * t, mx + (c.x + c.w - 1 - mx) * t, c.y - 34 + 34 * t);
      }
      if (c === crB) {
        ctx.fillStyle = "#b9a888";
        ctx.strokeStyle = K;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(mx, c.y - 7, 9, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 0.5;
        seg(mx - 7, c.y - 9, mx + 7, c.y - 9);
        seg(mx - 8, c.y - 5, mx + 8, c.y - 5);
      } // 그물에 싸인 짐(2D)
      haloFill(() => {
        ctx.beginPath();
        ctx.rect(c.x, c.y, c.w, 4);
      }, 1.2);
      ctx.beginPath();
      ctx.arc(mx, 86, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = CH_INK;
      ctx.fill();
    }
  }
}

/* ===== 3장 「씻김」: 방조제와 물때 (design/chapter3.md) ===== */
const TIDE_T = 20,
  POOL = { x: 7900, x2: 8140, floor: 330 },
  LOWD = { x: 8200, x2: 8520, floor: 300 };
const GATE = { x: 8420, w: 12, closed: 160, open: 100 },
  WHEEL = { x: 8276, x0: 8246, x1: 8306 },
  LEVER = { x: 8351, y: 188 }; // 수문은 방아처럼 생긴 지렛대로 든다(2026-12-08. 전에는 바퀴였다)
function leverEnds() {
  const gy = gate ? gate.y - 20 : GATE.closed - 20;
  return { hx: WHEEL.x, hy: 2 * LEVER.y - gy, gx: GATE.x + 6, gy };
}
const SARI = { x: 8760, x2: 8900, wl: 262, net: 8760 },
  BOOTS = { x: 9300 };
const SEA4 = { x: 9400, x2: 11900, wl: 268 };
let tideT = 0,
  flowT = 0,
  gate,
  stT = 0;
function tideLv() {
  return 303 + 41 * Math.cos((tideT / TIDE_T) * Math.PI * 2);
}
function flowOn() {
  return flowT % 11 < 8;
}
FLOWS.push({ x: SARI.x, x2: SARI.x2, lv: () => SARI.wl, dir: -1, on: flowOn });
/* ===== 4장 「길닦음」: 폭풍의 바다 (design/chapter4.md) ===== */
const WAVEZ = [9580, 10500],
  HOLDS = [9700, 9840, 9990, 10295],
  WAVE_T = 6.5,
  BOLT_T = 6;
const GHOST = [10680, 10850, 11020],
  GHOST_R = 70;
const CLOTH = { x: 11100, x2: 11900, y: 262 };
let waveT = 0,
  boltT = 3,
  ghostT = 0,
  debris = [];
function wavePh() {
  const w = waveT % WAVE_T;
  return w < 1 ? 1 : w < 2.1 ? 2 : 0;
} // 1 물보라, 2 파도
function ghostLit() {
  return boltT % BOLT_T >= 1.5;
}
/* ===== 5장 「등대」 (design/chapter5.md) ===== */
const LADDER = { x: 12376, y: 26, w: 14, h: 56 },
  LENS = { x: 12462, y: 36 },
  LAMP_X = 12428;
let dawn = 0,
  beam = 0,
  lampPh = 0,
  lampT = 0,
  everG = false,
  noG = 0,
  whiteT = 0,
  finalEnd = false,
  epiT = 0,
  kid = null,
  roomEmpty = false,
  drawAge = 0,
  panHold = 0;
function initCh345() {
  tideT = 0;
  flowT = 0;
  stT = 0;
  gate = { x: GATE.x, y: GATE.closed, w: GATE.w, h: 140 };
  waveT = 0;
  boltT = 3;
  ghostT = 0;
  debris = [
    { x: 10150, y: 256, w: 56, h: 8, ph: 0 },
    { x: 10270, y: 256, w: 50, h: 8, ph: 2.1 },
    { x: 10390, y: 256, w: 56, h: 8, ph: 4.2 },
  ];
  objs.push({ type: "crate", x: 12180, y: 232, w: 18, h: 18, vy: 0, wt: 1 });
  dawn = 0;
  beam = 0;
  lampPh = 0;
  lampT = 0;
  everG = false;
  noG = 0;
  whiteT = 0;
  finalEnd = false;
  epiT = 0;
  kid = null;
  roomEmpty = false;
  panHold = 0;
}
function ch345Tick(dt) {
  const alive = state === "play" && !p.dead;
  tideT += dt * waitK;
  flowT += dt * waitK;
  stT += dt;
  waveT += dt;
  {
    const w0 = (waveT - dt) % WAVE_T;
    if (waveT % WAVE_T < w0 && alive && ((p.x > WAVEZ[0] - 200 && p.x < WAVEZ[1] + 100) || (p.x > O10 - 100 && p.x < O11 + 900))) sfx("wave");
  }
  {
    const b0 = boltT % BOLT_T;
    boltT += dt;
    if (boltT % BOLT_T < b0 && ((camX > 9300 && camX < 11200) || (camX > O10 - 300 && camX < O11 + 900))) sfx("bolt");
  }
  // 수문: 지렛대 끝을 붙잡아 끌어내리고 있거나, 지렛대 끝 위에 몸이 얹혀 있으면(물에 떠 있지 않을 때) 열린다
  {
    let open = alive && p.wheel;
    for (const o of objs)
      if (o.type === "body" && !o.ghost && Math.abs(o.y + o.h - 300) < 3 && o.x + o.w / 2 > WHEEL.x0 && o.x + o.w / 2 < WHEEL.x1) open = true;
    let d = clamp((open ? GATE.open : GATE.closed) - gate.y, -60 * dt, 120 * dt);
    if (d > 0) {
      const r = { x: gate.x, y: gate.y + d, w: gate.w, h: gate.h };
      if ((alive && overlap(p, r)) || objs.some((o) => !o.ghost && overlap(o, r))) d = 0;
    }
    if (d && Math.abs(gate.y - GATE.closed) < 0.01 && d < 0) sfx("gate");
    gate.y += d;
  }
  // 사리 물골: 물살이 뜬 몸을 정치망까지 밀어 붙인다
  if (flowOn())
    for (const o of objs) {
      if (o.ghost || o.type !== "body" || o.x < SARI.net || o.x >= SARI.x2 || o.y + o.h < 255) continue;
      let nx = Math.max(SARI.net, o.x - 64 * dt);
      for (const q of objs) if (q !== o && !q.ghost && q.type === "body" && q.x >= SARI.net - 1 && q.x < o.x && q.x + q.w > nx) nx = q.x + q.w;
      if (nx < o.x) o.x = nx;
    }
  // 부서진 배의 조각들: 파도에 오르내린다
  for (const d of debris) {
    const ny = 256 + 12 * Math.sin(stT * 1.5 + d.ph),
      dy = ny - d.y;
    for (const o of objs) if (!o.ghost && onTop(o, d)) o.y += dy;
    if (alive && p.onGround && onTop(p, d)) p.y += dy;
    d.y = ny;
  }
  // 헛배: 불빛 안에 머물면 끌려간다
  if (alive) {
    const lit = ghostLit() && p.y + p.h > 200 && GHOST.some((c) => Math.abs(p.x + 7 - c) < GHOST_R);
    if (lit) {
      if (ghostT === 0) sfx("reach"); // 팔이 뻗어 오기 시작한다
      ghostT += dt;
      if (ghostT > 0.7) {
        ghostT = 0;
        die("ghost");
      }
    } else ghostT = Math.max(0, ghostT - dt * 2);
  }
  // 꿈의 문: 밀어 넣은 상자와 몸이 건너편 문으로 나온다
  for (const d of DOORS)
    for (const o of objs) {
      if (o.ghost) continue;
      const cx = o.x + o.w / 2;
      if (Math.abs(cx - d.ax) < 7 && Math.abs(o.y + o.h - d.ay) < 3) {
        o.x = d.bx + 12;
        o.y = d.by - o.h;
        o.vy = 0;
        sfx("door");
      } else if (Math.abs(cx - d.bx) < 7 && Math.abs(o.y + o.h - d.by) < 3) {
        o.x = d.ax - 12 - o.w;
        o.y = d.ay - o.h;
        o.vy = 0;
        sfx("door");
      }
    }
  // 등롱실에 닿으면 등불을 놓는다
  if (alive && lantern.held && p.onGround && Math.abs(p.y + p.h - 60) < 2 && p.x > LAMP_X && p.x < ANNEX) {
    state = "lamp";
    lampPh = 0;
    lampT = 0;
    p.face = 1;
    p.moving = false;
    p.held = null;
    p.vx = 0;
    spirit.st = "lamp";
    spirit.a = 1;
    spirit.fly = true;
    sfx("pick");
  }
}
function ch345Step(dt, G) {
  // 수문 바퀴
  p.wheel = G && p.onGround && Math.abs(p.y + p.h - 300) < 2 && Math.abs(p.x + 7 - WHEEL.x) < 14 && !p.held;
  if (p.wheel) p.face = 1;
  // 사리 물살: 물골 안에서는 왼쪽으로 밀린다
  if (flowOn() && (p.onGround || p.inWater) && p.x + 7 > SARI.x && p.x + 7 < SARI.x2 && p.y + p.h > 240) movePX(-60 * dt, false);
  // 파도: 붙잡을 것을 쥐고 있지 않으면 쓸려 간다
  if (p.x + 7 > WAVEZ[0] && p.x + 7 < WAVEZ[1] && p.y + p.h > 225) {
    p.brace = G && p.onGround && HOLDS.some((h) => Math.abs(p.x + 7 - h) <= 13);
    if (wavePh() === 2 && !p.brace) {
      p.held = null;
      movePX(-320 * dt, false);
    }
  }
}
/* 등롱실: 등불을 놓고, 넋을 놓아준다. 그리고 지나온 길을 거슬러 비춘다 */
function lampTick(dt) {
  lampT += dt;
  worldTick(dt);
  p.moving = false;
  const s = spirit;
  if (lampPh === 0) {
    lantern.held = false;
    lantern.hung = true;
    const k = Math.min(1, dt * 2.5);
    lantern.x += (LENS.x - 4 - lantern.x) * k;
    lantern.y += (LENS.y - 6 - lantern.y) * k;
    if (lampT > 1) beam = Math.min(1, beam + dt * 0.5);
    if (lampT > 1.5) {
      const k2 = Math.min(1, dt * 2.2);
      s.x += (p.x + 18 - s.x) * k2;
      s.y += (p.y + 13 - s.y) * k2;
      s.alt += (0 - s.alt) * k2;
      s.fly = s.alt > 3;
      s.moving = false;
    }
    if (lampT > 3.6) {
      lampPh = 1;
      lampT = 0;
      noG = 0;
      everG = inp("grab");
    }
  } else if (lampPh === 1) {
    s.x = p.x + 18;
    s.y = p.y + 13;
    s.alt = 0;
    s.fly = false;
    if (inp("grab")) {
      everG = true;
      noG = 0;
      s.a = Math.max(0.5, s.a - dt * 0.025);
    } else {
      noG += dt;
      if (everG || noG > 3) {
        lampPh = 2;
        lampT = 0;
        sfx("wing");
      }
    }
  } else if (lampPh === 2) {
    const back = lampT > 1.4 && lampT < 3;
    s.back = back;
    s.fly = true;
    s.alt = Math.min(40, s.alt + 30 * dt);
    if (!back) {
      s.x += (lampT < 1.4 ? 40 : 90) * dt;
      s.y -= (lampT < 1.4 ? 16 : 10) * dt;
    }
    if (lampT > 4.5) s.a = Math.max(0, s.a - dt * 0.5);
    dawn = Math.min(1, dawn + dt / 6);
    if (lampT > 7.5) {
      lampPh = 3;
      lampT = 0;
      panHold = 0;
      s.st = "hidden";
      sfx("end");
    }
  } else {
    dawn = Math.min(1, dawn + dt / 4);
    const v = Math.min(1100, 150 + lampT * 260);
    camX = Math.max(-180, camX - v * dt);
    if (camX <= -179) {
      panHold += dt;
      if (panHold > 3.5) whiteT = Math.min(1, whiteT + dt / 2);
      if (whiteT >= 1) {
        state = "epi";
        epiT = 0;
        roomEmpty = true;
        AGE = 2;
        const c = checkpoints[0];
        p.x = c.x;
        p.y = c.y - 28;
        p.vy = 0;
        p.vx = 0;
        p.onGround = true;
        p.face = 1;
        p.dead = false;
        p.sink = 0;
        p.held = null;
        p.wheel = p.brace = p.climb = false;
        lantern.hung = false;
        lantern.held = true;
        kid = { x: -170, t: 0, moving: true };
        camX = -180;
      }
    }
  }
}
/* 에필로그: 새벽 갯벌. 걷기만 된다. 흰 수건을 쓴 아이가 불빛을 따라온다.
   2026-12-29에 길을 늘림: 갯고랑 셋을 건너, 1장에서 처음 삼켜졌던 말뚝 펄 앞(EPI_END)에서 멈춘다. 끝에서 아이가 처음으로 곁까지 온다.
   서두르지 않아도 된다: 내가 멈추면 아이도 멈추고, 아이는 고랑 앞마다 머뭇거리다 불빛이 건너편에 오른 뒤에 건넌다. */
const EPI_END = 1030,
  EPI_CREEKS = [
    [500, 560],
    [680, 740],
    [860, 930],
  ];
// 그 자리의 땅 높이. 고랑 벽은 20에 걸쳐 비스듬히 오르내린다
function epiGround(x) {
  for (const [a, b] of EPI_CREEKS) if (x > a && x < b) return 300 + 30 * clamp(Math.min(x - a, b - x) / 20, 0, 1);
  return 300;
}
const epiSlope = (x) => epiGround(x - 1) !== epiGround(x + 1);
function epiTick(dt) {
  epiT += dt;
  worldTick(dt);
  if (epiT < 3.2) {
    whiteT = 1;
    return;
  }
  const R = inp("right") && p.x < EPI_END;
  p.moving = R;
  if (R) {
    const v = epiSlope(p.x + 7) ? 48 : 80;
    p.x = Math.min(EPI_END, p.x + v * dt);
    p.walkT += dt * 0.0062 * v;
    kid.idle = 0;
  } else kid.idle = (kid.idle || 0) + dt;
  p.y = epiGround(p.x + 7) - 28;
  {
    const h = lanternHand();
    lantern.x = h.x;
    lantern.y = h.y;
  }
  const done = p.x >= EPI_END,
    gap = p.x - kid.x;
  // 아이가 서려는 자리: 걸을 때는 몇 걸음 뒤, 한참 기다려 주면 조금 더 가까이, 끝에서는 곁
  let tx = kid.x < -50 && p.x < 45 ? -50 : p.x - (done ? 26 : kid.idle > 2.5 ? 46 : 74);
  // 고랑 앞에서 머뭇거린다: 불빛이 건너편 땅에 오르고 잠깐 뒤에 내려선다
  for (const c of EPI_CREEKS) {
    const edge = c[0] - 20;
    if (kid.x <= edge + 0.5 && tx > edge && (kid.wait || 0) < 0.9) {
      tx = edge;
      if (p.x > c[1] && kid.x > edge - 1) kid.wait = (kid.wait || 0) + dt;
    }
  }
  if (EPI_CREEKS.some((c) => kid.x + 7 > c[1] && kid.x + 7 < c[1] + 20)) kid.wait = 0; // 다음 고랑에서 다시 머뭇거린다
  kid.moving = kid.moving ? tx - kid.x > 0.5 : tx - kid.x > (kid.idle > 0 || done ? 2 : 14);
  if (kid.moving) {
    // 많이 뒤처지면 종종걸음으로 따라붙는다
    const v = epiSlope(kid.x + 7) ? 40 : gap > 150 ? 118 : gap > 100 ? 96 : done ? 52 : 82;
    kid.x = Math.min(tx, kid.x + v * dt);
    kid.t += dt * 0.0068 * v;
  }
  kid.y = epiGround(kid.x + 7);
  // 끝: 아이가 곁에 와서 서면 잠시 함께 있다가 하얗게 밝아진다
  if (done && !kid.moving && gap < 32) kid.near = (kid.near || 0) + dt;
  whiteT = (kid.near || 0) > 2.6 ? Math.min(1, whiteT + dt / 3) : Math.max(0, whiteT - dt / 1.5);
  // 걸을 때는 앞을, 멈춰 서면 아이와 나를 함께 비춘다
  const both = done || kid.idle > 0.8,
    cx = both ? (p.x + Math.max(kid.x, p.x - 300)) / 2 + 7 - VW * 0.5 : p.x + 7 - VW * 0.42;
  camX += (clamp(cx, -180, WORLD_END - VW) - camX) * Math.min(1, dt * (both ? 0.9 : 1.6));
  if (whiteT >= 1 && done) {
    state = "end";
    finalEnd = true;
    endCardT = 0;
    plog("end", { d: deaths });
  }
}
/* 그리기 */
function drawBoots(x, y) {
  for (const dx of [0, 9]) {
    haloFill(
      () => {
        ctx.beginPath();
        ctx.moveTo(x + dx, y - 13);
        ctx.lineTo(x + dx + 5.4, y - 13);
        ctx.lineTo(x + dx + 5.4, y - 4.5);
        ctx.quadraticCurveTo(x + dx + 10.5, y - 4, x + dx + 10.5, y);
        ctx.lineTo(x + dx, y);
        ctx.closePath();
      },
      1.6,
      "#2a2a2a",
    );
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 0.7;
    seg(x + dx + 0.6, y - 10.6, x + dx + 4.8, y - 10.6);
  }
}
function drawPost(x, y, h) {
  ctx.lineCap = "butt";
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 5.4;
  seg(x, y, x, y - h - 1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  seg(x, y, x, y - h);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x + 3.6, y - 14, 3.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = K;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x + 3.6, y - 14, 3.2, 0, Math.PI * 2);
  ctx.stroke();
}
function hullPath(x0, x1, y, jagL, jagR) {
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  if (jagR) {
    ctx.lineTo(x1 - 6, y + 9);
    ctx.lineTo(x1 + 3, y + 17);
    ctx.lineTo(x1 - 10, y + 26);
    ctx.lineTo(x1 - 4, y + 44);
  } else {
    ctx.lineTo(x1 + 16, y - 4);
    ctx.lineTo(x1 - 14, y + 44);
  }
  ctx.lineTo(x0 + 18, y + 44);
  if (jagL) {
    ctx.lineTo(x0 + 5, y + 30);
    ctx.lineTo(x0 + 12, y + 19);
    ctx.lineTo(x0 - 3, y + 10);
  }
  ctx.closePath();
}
function drawCh345(lo, hi) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // --- 3장 ---
  if (hi > 8230 && lo < 8480) {
    const g = gate;
    haloFill(() => {
      ctx.beginPath();
      ctx.rect(g.x - 3, 84, g.w + 6, 10);
      ctx.rect(g.x - 2, 92, 3, 208);
      ctx.rect(g.x + g.w - 1, 92, 3, 208);
    }, 1.6);
    haloFill(() => {
      ctx.beginPath();
      ctx.rect(g.x, g.y, g.w, g.h);
    }, 1.4);
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    for (let y = g.y + 10; y < g.y + g.h - 6; y += 14) gouge(g.x + 2, y, g.x + g.w - 2, y + 1, 0.6);
    ctx.fill();
    // 지렛대: 받침 기둥, 들보, 수문으로 가는 줄
    {
      const L = leverEnds();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      seg(LEVER.x, 300, LEVER.x, LEVER.y);
      ctx.lineWidth = 3.4;
      seg(L.hx, L.hy, L.gx, L.gy);
      ctx.lineWidth = 1;
      seg(L.gx, L.gy, L.gx, g.y);
    }
  }
  if (hi > 8740 && lo < 8960) {
    // 정치망
    for (const x of [SARI.net + 2, SARI.x2 - 4]) {
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 4.6;
      seg(x, 330, x, 226);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      seg(x, 330, x, 227);
    }
    ctx.strokeStyle = K;
    ctx.lineWidth = 0.6;
    const x0 = SARI.net + 2;
    for (let y = 236; y < 330; y += 9) {
      seg(x0 + 9, y, x0, y + 9);
      seg(x0 + 9, y + 9, x0, y);
    }
    seg(x0 + 9, 232, x0 + 9, 330);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(SARI.net + 2, 230);
    ctx.quadraticCurveTo(8830, 244, SARI.x2 - 4, 230);
    ctx.stroke();
  }
  if (BOOTS.x + 30 > lo && BOOTS.x - 10 < hi && AGE < 2) drawBoots(BOOTS.x, 250);
  // --- 4장: 어선, 부서진 조각, 헛배, 흰 천의 길 ---
  if (hi > 9560 && lo < 10140) {
    haloFill(
      () => {
        ctx.beginPath();
        ctx.rect(9726, 206, 52, 44);
        ctx.rect(9720, 201, 64, 6);
      },
      1.6,
      "#c9b48c",
    ); // 조타실
    ctx.fillStyle = PAPER;
    ctx.fillRect(9734, 214, 12, 10);
    ctx.fillRect(9756, 214, 12, 10);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(9752, 236, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9747.5, 236.5);
    ctx.lineTo(9752, 233);
    ctx.lineTo(9756.5, 236.5);
    ctx.stroke(); // 아버지 배의 문양
    haloFill(() => hullPath(9600, 10100, 250, false, true), 1.8, C_HULL);
    ctx.fillStyle = C_HULL;
    ctx.strokeStyle = K;
    ctx.lineWidth = 1.8;
    ctx.fillRect(9600, 216, 8, 34);
    ctx.strokeRect(9600, 216, 8, 34);
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    for (let x = 9612; x < 10080; x += 46) gouge(x, 256, x + 30, 255.4, 0.6);
    for (let x = 9630; x < 10060; x += 60) gouge(x, 263, x + 24, 262.6, 0.45);
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 5.4;
    seg(9840, 250, 9840, 128);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    seg(9840, 250, 9840, 128);
    ctx.lineWidth = 0.8;
    seg(9840, 132, 9700, 236);
    seg(9840, 132, 9990, 236);
    seg(9840, 132, 10096, 246);
    for (const h of [9700, 9990]) drawPost(h, 250, 24);
    drawPost(9840, 250, 24);
  }
  if (hi > 10120 && lo < 10480) {
    for (const d of debris) {
      haloFill(
        () => {
          ctx.beginPath();
          ctx.moveTo(d.x - 2, d.y);
          ctx.lineTo(d.x + d.w + 2, d.y);
          ctx.lineTo(d.x + d.w - 5, d.y + 9);
          ctx.lineTo(d.x + 6, d.y + 9);
          ctx.closePath();
        },
        1.6,
        C_WOOD,
      );
      ctx.fillStyle = PAPER;
      ctx.beginPath();
      gouge(d.x + 5, d.y + 3, d.x + d.w - 6, d.y + 2.6, 0.5);
      ctx.fill();
    }
    drawPost(10295, debris[1].y, 22);
  }
  if (hi > 10460 && lo < 11140) {
    // 헛배: 폭풍 너머의 커다란 검은 배. 불빛들이 아이 쪽을 돌아본다
    const on = ghostLit(),
      sw = Math.sin(stT * 0.7) * 4;
    ctx.fillStyle = INK;
    ctx.strokeStyle = "rgba(231,221,197,.5)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(10560 + sw, 96);
    ctx.lineTo(11150 + sw, 84);
    ctx.lineTo(11110 + sw, 150);
    ctx.lineTo(10610 + sw, 152);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(10760 + sw, 56, 90, 40);
    ctx.rect(10900 + sw, 66, 60, 26);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    seg(10720 + sw, 96, 10716 + sw, 20);
    seg(11000 + sw, 90, 11004 + sw, 24);
    ctx.fillStyle = "rgba(231,221,197,.5)";
    ctx.beginPath();
    for (let x = 10600; x < 11100; x += 38) gouge(x + sw, 110 + (x % 3) * 9, x + 22 + sw, 109 + (x % 3) * 9, 0.5);
    ctx.fill();
    for (const c of GHOST) {
      const lit = on && state === "play" && !p.dead && Math.abs(p.x + 7 - c) < GHOST_R,
        look = clamp((p.x + 7 - c) / 40, -1, 1) * 3;
      ctx.strokeStyle = K;
      ctx.lineWidth = 0.9;
      seg(c + sw, 150, c + sw * 0.5, 176);
      for (let i = -1; i <= 1; i++) {
        const reach = lit ? clamp(ghostT / 0.7, 0, 1) : 0,
          ex = c + i * 22 + Math.sin(stT * 1.3 + i + c) * 5 + (lit ? (p.x + 7 - (c + i * 22)) * reach : 0),
          ey = 206 + Math.sin(stT + i) * 5 + (lit ? (p.y + 8 - 206) * reach : 0);
        ctx.strokeStyle = "rgba(231,221,197,.55)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(c + i * 10 + sw, 151);
        ctx.quadraticCurveTo(c + i * 26, 180, ex, ey);
        ctx.stroke();
        ctx.strokeStyle = K;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(c + i * 10 + sw, 151);
        ctx.quadraticCurveTo(c + i * 26, 180, ex, ey);
        ctx.stroke();
      }
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(c + sw * 0.5, 182, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = on ? "#dff3ee" : "rgba(231,221,197,.25)";
      ctx.beginPath();
      ctx.arc(c + sw * 0.5, 182, 5.6, 0, Math.PI * 2);
      ctx.fill();
      if (on) {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(c + sw * 0.5 + look - 1.6, 183, 0.9, 0, Math.PI * 2);
        ctx.arc(c + sw * 0.5 + look + 1.6, 183, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    haloFill(() => hullPath(10500, 11100, 250, true, false), 1.8, C_HULL);
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    for (let x = 10520; x < 11080; x += 46) gouge(x, 256, x + 30, 255.4, 0.6);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    seg(10640, 250, 10628, 222);
    seg(10905, 250, 10912, 226);
  }
  if (hi > CLOTH.x - 10 && lo < CLOTH.x2 + 10) {
    // 앞서 쓰러진 몸들이 한 줄로 떠 있고, 그 위로 흰 무명이 펼쳐진다
    const n = Math.min(14, Math.max(3, deaths));
    for (let i = 0; i < n; i++) {
      const x = CLOTH.x + 26 + i * ((CLOTH.x2 - CLOTH.x - 60) / n);
      if (x > lo - 40 && x < hi + 10)
        drawBody({ x: x, y: CLOTH.y + 3 + Math.sin(stT * 0.8 + i) * 0.6, w: 28, h: 14, face: i % 2 ? 1 : -1, wt: 1 + (i % 3) });
    }
    for (const [col, w] of [
      [INK, 7.4],
      [TOWEL, 5.6],
    ]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = "butt";
      ctx.beginPath();
      for (let x = Math.max(CLOTH.x, Math.floor(lo / 12) * 12); x <= Math.min(CLOTH.x2, hi + 12); x += 12) {
        const y = CLOTH.y + 3 + Math.sin(x * 0.04 + stT * 0.9) * 0.7;
        x <= Math.max(CLOTH.x, Math.floor(lo / 12) * 12) ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(23,19,15,.35)";
    ctx.lineWidth = 0.5;
    for (let x = Math.max(CLOTH.x + 20, Math.floor(lo / 60) * 60); x < Math.min(CLOTH.x2, hi); x += 60) seg(x, CLOTH.y + 1.4, x + 3, CLOTH.y + 5);
    ctx.lineCap = "round";
  }
  // --- 5장: 등대 ---
  if (hi > 12340 && lo < 12560) {
    haloFill(
      () => {
        ctx.beginPath();
        ctx.moveTo(12408, 68);
        ctx.lineTo(12482, 68);
        ctx.lineTo(12492, 178);
        ctx.lineTo(12398, 178);
        ctx.closePath();
      },
      2,
      "#e9e2cf",
    );
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    for (let y = 78; y < 174; y += 9) for (let x = 12406; x < 12480; x += 26) gouge(x + (y % 2) * 8, y, x + 16 + (y % 2) * 8, y + 0.4, 0.5);
    ctx.fill();
    ctx.fillRect(12438, 120, 10, 16);
    ctx.fillStyle = INK;
    ctx.fillRect(12442.4, 120, 1.2, 16);
    haloFill(() => {
      ctx.beginPath();
      ctx.rect(12402, 60, 92, 8);
      ctx.rect(12402, 12, 3, 48);
      ctx.rect(12485, 12, 3, 48);
      ctx.moveTo(12394, 13);
      ctx.lineTo(12445, -6);
      ctx.lineTo(12496, 13);
      ctx.closePath();
    }, 1.6);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(LENS.x, LENS.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(LENS.x, LENS.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    seg(LENS.x, LENS.y + 10, LENS.x, 60);
    // 바깥 쇠사다리
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 3.6;
    seg(12380, 178, 12380, 50);
    seg(12394, 178, 12394, 50);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    seg(12380, 178, 12380, 50);
    seg(12394, 178, 12394, 50);
    ctx.lineWidth = 1.1;
    for (let y = 57; y < 176; y += 9) seg(12380, y, 12394, y);
  }
  if (kid && state !== "end") {
    ctx.save();
    drawChild(kid.x, kid.y || 300, 1, kid.t, kid.moving, false, false, kid.moving ? 1 : 0);
    ctx.restore();
  }
}
/* 폭풍: 비, 갑판을 쓸고 가는 파도, 번개 */
/* 1장의 분위기: 깊은 어둠, 비스듬한 달빛 줄기, 맨 앞을 가리는 검은 말뚝과 그물 줄 */
function moodK(cx) {
  return clamp((4500 - cx) / 300, 0, 1) * (1 - dawn);
}
const FRONT = [];
(() => {
  const r = rng(91);
  for (let x = 700; x < 8200; x += 620 + r() * 520)
    FRONT.push({ x, w: 13 + r() * 13, lean: (r() - 0.5) * 90, rope: r() < 0.55, len: 260 + r() * 200 });
})();
function drawMoodLight(cx, sy, M, lights) {
  // 달빛 줄기
  const ox = -((cx * 0.18) % 260);
  for (let i = 0; i < 5; i++) {
    const x0 = (VW * 0.2 + i * 260 + ox) * S * DPR,
      w = (40 + (i % 3) * 34) * S * DPR,
      h = (OY + 330 * S) * DPR,
      gr = ctx.createLinearGradient(x0, 0, x0 - 250 * S * DPR, h);
    gr.addColorStop(0, "rgba(150,172,205," + 0.055 * M + ")");
    gr.addColorStop(1, "rgba(150,172,205,0)");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x0, OY * DPR);
    ctx.lineTo(x0 + w, OY * DPR);
    ctx.lineTo(x0 + w - 290 * S * DPR, h);
    ctx.lineTo(x0 - 320 * S * DPR, h);
    ctx.closePath();
    ctx.fill();
  }
  // 등불의 따뜻한 번짐
  for (const L of lights) {
    if (L[4] !== 1) continue;
    const X = (L[0] - cx) * S * DPR,
      Y = (OY + (L[1] + sy) * S) * DPR,
      R = L[2] * 0.8 * S * DPR,
      gr = ctx.createRadialGradient(X, Y, 0, X, Y, R);
    gr.addColorStop(0, "rgba(255,170,80," + 0.34 * M * L[3] + ")");
    gr.addColorStop(0.35, "rgba(255,140,60," + 0.13 * M * L[3] + ")");
    gr.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(X, Y, R, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawMoodFront(cx, M) {
  const f = 1.7;
  ctx.setTransform(DPR * S, 0, 0, DPR * S, -cx * f * S * DPR, OY * DPR);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = M;
  const lo = cx * f - 120,
    hi = cx * f + VW + 120;
  ctx.fillStyle = ctx.strokeStyle = "#030406";
  ctx.lineCap = "round";
  const px = p.x + 7 - cx + cx * f;
  for (const q of FRONT) {
    if (q.x + q.len + 80 < lo || q.x - 120 > hi) continue;
    ctx.globalAlpha = M * (0.3 + 0.62 * clamp((Math.abs(q.x + q.w * 0.7 + q.lean * 0.8 - px) - 20) / 50, 0, 1)); // 아이를 가릴 때는 옅어진다
    ctx.beginPath();
    ctx.moveTo(q.x, -10);
    ctx.lineTo(q.x + q.w, -10);
    ctx.lineTo(q.x + q.w * 1.5 + q.lean, WH + 10);
    ctx.lineTo(q.x + q.lean - q.w * 0.2, WH + 10);
    ctx.closePath();
    ctx.fill();
    if (q.rope) {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(q.x + q.w * 0.5, 8);
      ctx.quadraticCurveTo(q.x + q.len * 0.5, 86, q.x + q.len, 14);
      ctx.stroke();
      for (let k = 1; k < 5; k++) {
        const t = k / 5,
          x = q.x + q.w * 0.5 + (q.len - q.w * 0.5) * t,
          y = 8 + (86 - 8) * 2 * t * (1 - t) + (14 - 8) * t * t + 0;
        ctx.beginPath();
        ctx.ellipse(x, y + 3, 7, 5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
  // 가장자리 어둠
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const vg = ctx.createRadialGradient(W * 0.5, H * 0.58, Math.min(W, H) * 0.3, W * 0.5, H * 0.58, Math.hypot(W, H) * 0.6);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0," + 0.62 * M + ")");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}
function drawStorm(lo, hi, cx) {
  const rw = lo > O10 - 300 && hi < O11 + 1200;
  if ((hi < 9450 || lo > 11160) && !rw) return;
  const k = rw ? 1 : clamp(Math.min((hi - 9450) / 300, (11160 - lo) / 300), 0, 1);
  ctx.strokeStyle = "rgba(231,221,197," + 0.4 * k + ")";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = lo + ((((i * 97.3 - stT * 260) % (hi - lo + 80)) + (hi - lo + 80)) % (hi - lo + 80)) - 20,
      y = ((i * 53.7 + stT * 520) % 400) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 11);
  }
  ctx.stroke();
  if ((hi > WAVEZ[0] && lo < WAVEZ[1] + 60) || rw) {
    const ph = wavePh(),
      w = waveT % WAVE_T;
    if (ph === 1) {
      ctx.fillStyle = LT;
      for (let i = 0; i < 16; i++) {
        const x = hi - 70 - ((i * 37 + stT * 90) % 140) * w,
          y = 236 - ((i * 29) % 34) * w;
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (ph === 2) {
      const t = (w - 1) / 1.1,
        x = hi - 20 - t * (hi - lo + 160);
      const wave = () => {
        ctx.beginPath();
        ctx.moveTo(x - 70, 252);
        ctx.quadraticCurveTo(x - 30, 196, x + 18, 190);
        ctx.quadraticCurveTo(x - 6, 214, x + 34, 232);
        ctx.quadraticCurveTo(x + 90, 244, x + 200, 252);
        ctx.closePath();
      };
      ctx.fillStyle = "#2f7e7c";
      ctx.strokeStyle = K;
      ctx.lineWidth = 2.2;
      wave();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = LT;
      ctx.beginPath();
      for (let i = 0; i < 7; i++)
        gouge(
          x - 40 + i * 26,
          240 - (i < 3 ? i * 12 : Math.max(0, (5 - i) * 4)),
          x - 22 + i * 26,
          238 - (i < 3 ? i * 12 : Math.max(0, (5 - i) * 4)),
          0.8,
        );
      ctx.fill();
    }
  }
}
