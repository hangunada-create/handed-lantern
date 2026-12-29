"use strict";
// 건네받은 등불 — 상태, 시작할 곳, 플레이 기록, 입력, 소리, 물리, 잡기 단서, 한 틱의 놀이 계산(tick)
/* ---------- 상태 ---------- */
let souls = [],
  heirT = 0; // heirT: 앞선 몸을 처음 딛는 순간 등불이 밝아지는 정도
let state = "title",
  p,
  objs,
  lantern,
  spirit,
  wisp,
  fish,
  deaths,
  cpi,
  camX = -180,
  deadT,
  endT,
  endCardT,
  panDone,
  fade = 0,
  jumpBuf = 0,
  time = 0,
  shake = 0,
  parts = [],
  blood = [],
  stains = [],
  bubbles = [];
const trail = new Float32Array(1700); // 등불이 지나간 자리(8px 칸마다 0~1)
let stuckT = 0, // 같은 깨어나는 자리에서 더 멀리 나아가지 못한 시간(막힘)
  stuckX = -1e9,
  stuckCp = -1;
function initWorld() {
  stuckT = 0;
  stuckX = -1e9;
  stuckCp = -1;
  objs = [];
  initCh2();
  initCh345();
  lantern = { x: FATHER.x + 60, y: 283, w: 8, h: 12, vy: 0, held: false, hung: false, inHand: true };
  spirit = { st: "hidden", x: FATHER.x + 14, y: 300, t: 0, a: 0, alt: 0, fly: false };
  wisp = { x: 2700, y: 282, a: 0, look: -1 };
  fish = {
    chain: 0,
    st: "sit",
    t: 0,
    amb: [
      { x: 430, st: "sit", t: 0, hy: 0 },
      { x: 620, st: "sit", t: 0, hy: 0 },
      { x: 800, st: "sit", t: 0, hy: 0 },
      { x: 1000, st: "sit", t: 0, hy: 0 },
    ],
  };
  chLevel = CHANNEL.floor;
  chT = -1;
  t2Level = BASIN2.low;
  t2T = -1;
  souls = [];
  trail.fill(0);
  deaths = 0;
  cpi = 0;
  deadT = 0;
  endT = 0;
  endCardT = 0;
  panDone = false;
  parts = [];
  blood = [];
  stains = [];
  bubbles = [];
  initRooms();
  spawn();
}
function spawn() {
  const c = checkpoints[cpi];
  if (pendingAge > AGE) AGE = pendingAge;
  p = {
    x: c.x,
    y: c.y - 28,
    w: 14,
    h: 28,
    vy: 0,
    onGround: true,
    coyote: 0,
    face: 1,
    walkT: 0,
    held: null,
    dead: false,
    moving: false,
    pushing: false,
    sink: 0,
    breath: 1.4,
    inWater: false,
    climb: false,
    caught: false,
    pull: null,
    anchor: null,
    vx: 0,
    land: 0,
    hang: false,
    ropePull: false,
  };
  camX = camRoom(clamp(p.x + 7 - VW * 0.42, -180, WORLD_END - VW));
  if (Math.floor(cpOrd()) === 8) {
    t2Level = BASIN2.low;
    t2T = 0;
  }
  if (c.room && c.room.reset) c.room.reset();
  if (typeof waveT !== "undefined" && ((c.x > WAVEZ[0] - 60 && c.x < WAVEZ[1] + 60) || rwaveAt(c.x, c.y + 1))) waveT = 2.1; // 파도가 치는 곳에서는 파도가 막 지나간 뒤에 깨어난다 (2026-12-08)
}
initWorld();

/* ---------- 시작할 곳 고르기: 제목 화면에서 ← →로 고른다. 지난번에 닿은 곳을 기억해 거기서 이어 한다 ---------- */
const RNAME = {
  sled: "뻘배",
  plug: "갯골 마개",
  hoist: "등불 끌어올리기",
  plank: "얇은 널",
  swap: "물 옮기기",
  rise: "차오르는 방조제",
  tilt: "기우는 배",
  anchor: "하늘의 닻줄",
  hide: "장롱에 숨기",
  surge: "파도를 빌리기",
  storm: "폭풍 한가운데",
  ferry: "떼배 무게 맞추기",
  drift: "등불 떠내려 보내기",
  rope: "줄 걸기",
};
const CPNAME = [
  "처음",
  "말뚝 펄",
  "넓은 펄",
  "넓은 펄 건너",
  "갯바위와 굴밭",
  "갈림길",
  "물골 앞",
  "마지막 시험 앞",
  "바위턱",
  "선창",
  "덕장 위",
  "방파제 위",
  "방파제 끝 (고풀이 줄)",
  "잔교",
  "큰 배 위",
  "물때 웅덩이",
  "수문",
  "수문 지나서",
  "방조제",
  "갑판",
  "뱃머리",
  "부서진 선체",
  "흰 천의 길",
  "등대 섬",
  "섬의 턱 위",
  "등롱실",
];
const STARTS = checkpoints
  .map((c, i) => ({ i, ord: c.ord }))
  .sort((a, b) => a.ord - b.ord)
  .map((e) => {
    const c = checkpoints[e.i],
      o = Math.floor(e.ord),
      ch = o < 9 ? 1 : o < 15 ? 2 : o < 19 ? 3 : o < 23 ? 4 : 5;
    e.label = ch + "장 · " + (c.room ? "꿈의 방 「" + (c.room.name || RNAME[c.room.id]) + "」" : c.after ? "「" + RNAME[c.after.id] + "」 방을 나와서" : CPNAME[o]);
    return e;
  });
let startSel = 0;
let fpsN = 0,
  fpsT = 0; // 깨어나는 자리 사이의 화면 수와 시간(초당 화면 수를 플레이 기록에 남긴다)
function saveCp() {
  try {
    localStorage.setItem("hl_ord", String(cpOrd()));
  } catch (e) {}
  plog("cp", fpsT > 2 ? { f: Math.round(fpsN / fpsT), d: DPRCAP, g: G3 ? 3 : 2 } : null);
  fpsN = 0;
  fpsT = 0;
}
/* ---------- 플레이 기록 (2026-12-08, 품질 평가용): 판이 시작될 때, 깨어나는 자리가 바뀔 때, 쓰러질 때, 끝에 닿을 때, 창을 닫을 때를 적는다 ---------- */
let PLOG_S = 0,
  PLOG_T0 = 0;
function plog(e, x) {
  try {
    if (!PLOG_S) return;
    let L;
    try {
      L = JSON.parse(localStorage.getItem("hl_log") || "[]");
    } catch (err) {
      L = [];
    } // 남은 기록이 깨져 있으면 새로 시작한다(전에는 그 뒤로 아무것도 적지 못했다, 2026-12-08)
    if (!Array.isArray(L)) L = [];
    L.push(Object.assign({ s: PLOG_S, e, t: Math.round((performance.now() - PLOG_T0) / 100) / 10, o: cpOrd(), a: AGE }, x || {}));
    while (L.length > 4000) L.shift();
    localStorage.setItem("hl_log", JSON.stringify(L));
  } catch (err) {}
}
function plogStart() {
  PLOG_S = Date.now();
  PLOG_T0 = performance.now();
  plog("start", { from: startSel, touch: isTouch ? 1 : 0, ready: window.HL_READY || 0, w: innerWidth, h: innerHeight });
} // ready: 주소를 연 뒤 첫 화면을 그릴 준비가 될 때까지(ms)
addEventListener("pagehide", () => {
  if (PLOG_S && state !== "end") plog("quit");
});
function startAt(k) {
  // k번째 시작점에 등불을 든 채 깨어난다 (0은 맨 처음: 등불을 받는 장면부터)
  initWorld();
  startSel = k;
  if (k <= 0) return;
  const e = STARTS[k],
    age = e.ord < 13 ? 0 : e.ord < 19 ? 1 : 2;
  AGE = age;
  pendingAge = age;
  cpi = e.i;
  if (e.ord >= 13) {
    knot.done = true;
    knot.n = 7;
    raft.free = true;
  }
  spawn();
  lantern.inHand = false;
  lantern.held = true;
  lantern.x = p.x + 3;
  lantern.y = p.y + 14;
  spirit.st = "walk";
  spirit.wi = 0;
  spirit.dest = null;
  spirit.x = p.x + 70;
  spirit.y = p.y + 28;
  spirit.a = 1;
  spirit.alt = 0;
}
try {
  const o = parseFloat(localStorage.getItem("hl_ord"));
  const k = STARTS.findIndex((e) => e.ord === o);
  if (k > 0) startAt(k);
} catch (e) {}

/* ---------- 입력 ---------- */
const keys = { left: false, right: false, jump: false, grab: false },
  tk = { left: false, right: false, jump: false, grab: false };
const inp = (k) => keys[k] || tk[k];
const km = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "jump",
  ControlLeft: "grab", // 잡기는 Ctrl(2026-12-10). Shift·E·X도 그대로 된다
  ControlRight: "grab",
  ShiftLeft: "grab",
  ShiftRight: "grab",
  KeyE: "grab",
  KeyX: "grab",
};
// 첫 화면 전에 다 와 있어야 하는 것들(질감·배경·아이 그림·글꼴). 다 올 때까지 js/main.js가 어두운 화면에 등불빛만 보여 준다
const HL_WAIT = [];
let HL_OK = true;
let isTouch = false;
try {
  isTouch = matchMedia("(pointer:coarse)").matches;
} catch (e) {}
const touchEl = document.getElementById("touch");
if (isTouch) touchEl.style.display = "block";
function anyInput(k) {
  initAudio();
  if (!HL_OK) return true; // 아직 불러오는 중
  if (state === "title") {
    if (k === "left" || k === "right") {
      startAt((startSel + (k === "right" ? 1 : STARTS.length - 1)) % STARTS.length);
      return true;
    }
    plogStart();
    if (startSel > 0) saveCp();
    state = "play";
    fade = 1;
    jumpBuf = 0;
    return true;
  }
  if (state === "end" && endCardT > 1.2) {
    try {
      localStorage.removeItem("hl_ord");
    } catch (e) {}
    startAt(0);
    state = "play";
    fade = 1;
    jumpBuf = 0;
    return true;
  }
  return false;
}
addEventListener("keydown", (e) => {
  const k = km[e.code];
  if (k || e.code === "Enter") e.preventDefault();
  if (e.repeat) return;
  if (anyInput(k)) return;
  if (k) {
    if (k === "jump" && !keys.jump) jumpBuf = 0.15;
    keys[k] = true;
  }
});
addEventListener("keyup", (e) => {
  const k = km[e.code];
  if (k) keys[k] = false;
});
addEventListener("blur", () => {
  for (const k in keys) keys[k] = false;
});
const ptr = new Map();
function refreshTouch() {
  const s = { left: false, right: false, jump: false, grab: false };
  for (const k of ptr.values()) s[k] = true;
  if (s.jump && !tk.jump) jumpBuf = 0.15;
  for (const k in s) tk[k] = s[k];
  document.querySelectorAll(".btn").forEach((b) => b.classList.toggle("on", s[b.dataset.k]));
}
document.querySelectorAll(".btn").forEach((b) => {
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    isTouch = true;
    if (anyInput(b.dataset.k)) return;
    try {
      b.setPointerCapture(e.pointerId);
    } catch (_) {}
    ptr.set(e.pointerId, b.dataset.k);
    refreshTouch();
  });
  const up = (e) => {
    ptr.delete(e.pointerId);
    refreshTouch();
  };
  b.addEventListener("pointerup", up);
  b.addEventListener("pointercancel", up);
  b.addEventListener("lostpointercapture", up);
});
cv.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "touch") {
    isTouch = true;
    touchEl.style.display = "block";
  }
  anyInput();
});

/* ---------- 소리 ---------- */
let ac = null;
function initAudio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      startWind();
    } catch (e) {
      ac = null;
    }
  }
  if (ac && ac.state === "suspended") ac.resume();
}
function startWind() {
  const len = ac.sampleRate * 4,
    buf = ac.createBuffer(1, len, ac.sampleRate),
    d = buf.getChannelData(0);
  let l = 0;
  for (let i = 0; i < len; i++) {
    l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = l * 3.2;
  }
  for (let i = 0; i < 2000; i++) {
    const a = i / 2000;
    d[i] = d[i] * a + d[len - 2000 + i] * (1 - a);
  }
  const s = ac.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 480;
  const g = ac.createGain();
  g.gain.value = 0.05;
  s.connect(f);
  f.connect(g);
  g.connect(ac.destination);
  s.start();
  // 파도: 같은 소음을 천천히 부풀었다 가라앉게
  const w = ac.createBufferSource();
  w.buffer = buf;
  w.loop = true;
  w.playbackRate.value = 0.7;
  const wf = ac.createBiquadFilter();
  wf.type = "lowpass";
  wf.frequency.value = 900;
  const wg = ac.createGain();
  wg.gain.value = 0.06;
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.11;
  const lg = ac.createGain();
  lg.gain.value = 0.05;
  lfo.connect(lg);
  lg.connect(wg.gain);
  lfo.start();
  w.connect(wf);
  wf.connect(wg);
  wg.connect(ac.destination);
  w.start(0, 1.7);
  // 숨소리: 잠든 아이의 고른 숨이 내내 낮게 깔린다 (들숨은 밝게, 날숨은 낮고 길게)
  const b2 = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
    d2 = b2.getChannelData(0);
  for (let i = 0; i < d2.length; i++) d2[i] = Math.random() * 2 - 1;
  const bs = ac.createBufferSource();
  bs.buffer = b2;
  bs.loop = true;
  const bf = ac.createBiquadFilter();
  bf.type = "bandpass";
  bf.Q.value = 0.9;
  bf.frequency.value = 700;
  const bg = ac.createGain();
  bg.gain.value = 0;
  bs.connect(bf);
  bf.connect(bg);
  bg.connect(ac.destination);
  bs.start();
  const cyc = 4.6;
  let t0 = ac.currentTime + 1.5;
  const sched = () => {
    while (t0 < ac.currentTime + 12) {
      bg.gain.setValueAtTime(0.0001, t0);
      bg.gain.linearRampToValueAtTime(0.05, t0 + 1.3);
      bg.gain.linearRampToValueAtTime(0.004, t0 + 1.7);
      bg.gain.linearRampToValueAtTime(0.036, t0 + 2.2);
      bg.gain.linearRampToValueAtTime(0.0001, t0 + 4.1);
      bf.frequency.setValueAtTime(620, t0);
      bf.frequency.linearRampToValueAtTime(1150, t0 + 1.4);
      bf.frequency.setValueAtTime(520, t0 + 1.75);
      bf.frequency.linearRampToValueAtTime(330, t0 + 4.1);
      t0 += cyc;
    }
  };
  sched();
  setInterval(sched, 5000);
}
function tone(f, dur, type, vol, slide, delay) {
  if (!ac) return;
  const t = ac.currentTime + (delay || 0),
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function noiseBurst(dur, vol) {
  if (!ac) return;
  const b = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const n = ac.createBufferSource();
  n.buffer = b;
  const f = ac.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 700;
  const g = ac.createGain();
  g.gain.value = vol;
  n.connect(f);
  f.connect(g);
  g.connect(ac.destination);
  n.start();
}
function sfx(k) {
  if (!ac) return;
  if (k === "pick") {
    tone(660, 1.4, "sine", 0.07);
    tone(990, 1.8, "sine", 0.035, 0, 0.09);
  } else if (k === "end") {
    [440, 554, 659, 880].forEach((f, i) => tone(f, 3.2, "sine", 0.045, 0, i * 0.3));
  } else if (k === "drown") {
    tone(320, 1, "sine", 0.07, 0.35);
    tone(180, 1.3, "sine", 0.05, 0.5, 0.2);
    noiseBurst(0.5, 0.08);
  } else if (k === "mud") {
    tone(80, 0.9, "sine", 0.25, 0.6);
    noiseBurst(0.4, 0.1);
  } else if (k === "oyster") {
    noiseBurst(0.25, 0.2);
    tone(1300, 0.12, "square", 0.025, 0.4);
    tone(70, 0.6, "sine", 0.2, 0.5);
  } else if (k === "deep") {
    tone(70, 1.2, "sine", 0.25, 0.5);
    noiseBurst(0.7, 0.1);
  } else if (k === "pull") {
    tone(110, 0.55, "sine", 0.12, 1.7);
    noiseBurst(0.3, 0.07);
  } else if (k === "room") {
    noiseBurst(0.45, 0.035);
  } else if (k === "heir") {
    tone(196, 2.6, "sine", 0.06, 0, 0);
    tone(294, 2.2, "sine", 0.035, 0, 0.12);
    tone(392, 1.8, "sine", 0.02, 0, 0.3);
  } else if (k === "wing") {
    noiseBurst(0.18, 0.05);
    tone(520, 0.5, "sine", 0.03, 1.5, 0.05);
  } else if (k === "knot") {
    tone(196, 1.8, "sine", 0.1, 0.97);
    tone(392, 1.2, "sine", 0.03, 0.98);
  } else if (k === "fish") {
    tone(1500, 0.05, "sine", 0.025, 0.6);
  } else if (k === "tide") {
    noiseBurst(2.2, 0.09);
    tone(90, 2.4, "sine", 0.06, 0.8);
  } else if (k === "net") {
    noiseBurst(0.35, 0.2);
    tone(140, 0.6, "triangle", 0.08, 0.6);
  } else if (k === "throw") {
    noiseBurst(0.3, 0.06);
  } else if (k === "land") {
    noiseBurst(0.12, 0.12);
  } else if (k === "fall") {
    tone(220, 1.2, "sine", 0.08, 0.25);
  } else if (k === "door") {
    tone(196, 0.7, "sine", 0.09, 1.5);
    tone(294, 0.9, "sine", 0.05, 1.5, 0.08);
    noiseBurst(0.2, 0.05);
  } else if (k === "crack") {
    noiseBurst(0.3, 0.2);
    tone(90, 0.5, "square", 0.05, 0.5);
  } else if (k === "bolt") {
    noiseBurst(0.9, 0.22);
    tone(60, 1.4, "sine", 0.2, 0.5, 0.05);
  } else if (k === "gate") {
    tone(150, 0.9, "sawtooth", 0.03, 1.2);
    noiseBurst(0.3, 0.04);
  } else if (k === "ghost") {
    tone(130, 1.6, "sine", 0.14, 0.5);
    tone(196, 1.6, "sine", 0.06, 0.5, 0.1);
    noiseBurst(0.5, 0.08);
  } else if (k === "reach") {
    tone(98, 0.7, "sine", 0.1, 0.5);
    tone(147, 0.7, "sine", 0.04, 0.5, 0.05);
  } else if (k === "wave") {
    noiseBurst(1.6, 0.16);
  } else {
    tone(110, 0.5, "sine", 0.3, 0.35);
    noiseBurst(0.15, 0.15);
  }
}

/* ---------- 물리 ---------- */
const solidObjs = () => objs.filter((o) => !o.ghost);
function mudFloorP() {
  const m = mudAt(p.x + 7);
  return m ? [{ x: m.x, y: MUD_TOP + p.sink, w: m.w, h: 40, mud: true }] : [];
}
// 세계가 길어져도 한 틱의 계산이 늘지 않게: 부딪힘은 가까운 땅만 본다(아이 둘레 ±900, 물건 둘레 ±300). 결과는 전부를 볼 때와 같다
let nearC = null,
  nearN = -1,
  nearL = [];
function nearStatics() {
  if (nearC === null || Math.abs(p.x - nearC) > 300 || statics.length !== nearN) {
    nearC = p.x;
    nearN = statics.length;
    nearL = statics.filter((s) => s.x < nearC + 900 && s.x + s.w > nearC - 900);
  }
  return nearL;
}
function staticsBy(o) {
  if (Math.abs(o.x - p.x) < 500) return nearStatics().slice();
  if (o._nc == null || Math.abs(o.x - o._nc) > 150 || o._nn !== statics.length) {
    o._nc = o.x;
    o._nn = statics.length;
    o._ns = statics.filter((s) => s.x < o.x + o.w + 450 && s.x + s.w > o.x - 450);
  }
  return o._ns.slice();
}
function playerSolids() {
  return nearStatics().concat(solidObjs(), dynSolids(), mudFloorP());
}
function solidsFor(o) {
  const a = staticsBy(o);
  for (const m of MUDS) if (!m.deep) a.push({ x: m.x, y: MUD_BED - 10, w: m.w, h: 30 });
  for (const q of objs) if (q !== o && !q.ghost) a.push(q);
  for (const d of dynSolids()) if (!d.noObj) a.push(d);
  return a;
}
function moveEnt(e, dx, dy, sol) {
  let hit = false;
  if (dx) {
    e.x += dx;
    for (const s of sol) {
      if (s !== e && overlap(e, s)) {
        e.x = dx > 0 ? s.x - e.w : s.x + s.w;
        hit = true;
      }
    }
  }
  if (dy) {
    e.y += dy;
    for (const s of sol) {
      if (s !== e && overlap(e, s)) {
        e.y = dy > 0 ? s.y - e.h : s.y + s.h;
        hit = true;
      }
    }
  }
  return hit;
}
function freeAt(x, y) {
  const r = { x, y, w: p.w, h: p.h };
  return !playerSolids().some((s) => overlap(r, s));
}
function movePX(dx, allowStep) {
  if (!dx) return;
  p.x += dx;
  for (const s of playerSolids()) {
    if (!overlap(p, s)) continue;
    const rise = p.y + p.h - s.y;
    if (allowStep && (p.onGround || p.inWater) && rise > 0 && rise <= (p.sink > 0 ? 26 : STEP) && freeAt(p.x, s.y - p.h)) {
      p.y = s.y - p.h;
      continue;
    } // 펄에서는 잠기기 전에 닿기만 하면 땅이든 앞선 몸이든 기어오른다
    if (rise > 0 && rise <= 6 && p.vy >= 0 && freeAt(p.x, s.y - p.h)) {
      p.y = s.y - p.h;
      continue;
    } // 내려앉다가 모서리에 살짝 걸리면 옆으로 밀리지 않고 그 위에 선다
    p.x = dx > 0 ? s.x - p.w : s.x + s.w;
  }
}
let cueN = 0; // 잡기 단서는 여섯 번에 한 번(초당 20번)만 다시 본다
/* ---------- 잡기 단서 (2026-12-08): 지금 잡기를 누르면 붙잡을 것이 있으면 그 자리를 돌려준다. 아이는 그쪽으로 빈 손을 뻗고, 폰의 잡기 단추 테두리가 밝아진다.
   잡을 수 있는 모든 것에 똑같이 쓴다: 말뚝, 버팀 기둥, 그물·사다리·줄, 상자·몸, 지렛대, 매듭 줄, 부표 줄, 도르래 줄, 물바퀴, 장롱, 매인 줄, 줄 끝, 뻘배 ---------- */
function grabCue() {
  if (!p || p.dead || inp("grab") || p.climb || p.hang || p.held || p.pull) return null;
  const c = p.x + 7,
    f = p.y + p.h,
    og = p.onGround,
    near = (x, d) => Math.abs(c - x) <= d;
  if (p.sink > 0) {
    let b = null;
    for (const x of STAKE_LIST) if (near(x, 16) && (b === null || Math.abs(c - x) < Math.abs(c - b))) b = x;
    return b === null ? null : { x: b, y: f - 22, k: "stake" };
  }
  if (og) {
    if (c > WAVEZ[0] && c < WAVEZ[1] && f > 225) {
      const h = HOLDS.find((h) => near(h, 13));
      if (h !== undefined) return { x: h, y: f - 20, k: "hold" };
    }
    {
      const z = rwaveAt(c, f);
      if (z) {
        const h = z.holds.find((h) => near(h, 13));
        if (h !== undefined) return { x: h, y: f - 20, k: "hold" };
      }
    }
    if (near(WHEEL.x, 14) && Math.abs(f - 300) < 2) {
      const L = leverEnds();
      return { x: L.hx, y: L.hy, k: "lever" };
    }
    if (!knot.done && Math.abs(f - 140) < 2 && c > KEDGE - 44) return { x: c + 10, y: f - 15, k: "knot" };
    if (raft.free && onTop(p, raft) && raft.x < RAFT_MAX - 2) return { x: c + 11 * p.face, y: 232, k: "line" };
    if (onTop(p, RM.ferry.r)) return { x: c + 11 * p.face, y: f - 34, k: "line" };
    if (near(O3 + 330, 13) && Math.abs(f - 160) < 2) return { x: O3 + 322, y: f - 24, k: "hoist" };
    if (Math.abs(f - 250) < 2) {
      const q = RM.swap;
      if (near(q.w1, 13)) return { x: q.w1, y: f - 18, k: "wheel" };
      if (near(q.w2, 13)) return { x: q.w2, y: f - 18, k: "wheel" };
      const w = RM.hide.ws.find((w) => near(w, 11));
      if (w !== undefined) return { x: w, y: f - 18, k: "hide" };
      if (near(O13 + 176, 12)) return { x: O13 + 176, y: 238, k: "moor" };
    }
    {
      const q = RM.rope;
      if (!q.held && !q.wait) {
        const P = q.PS[0];
        if (q.hook === 1 && near(P.x, 12) && Math.abs(f - P.gy) < 3) return { x: P.x, y: P.gy - 10, k: "rope" };
        if (!q.hook && near(q.ex, 12) && Math.abs(f - 1 - q.ey) < 10) return { x: q.ex, y: q.ey, k: "rope" };
      }
    }
    {
      const sl = objs.find((o) => o.type === "sled" && onTop(p, o));
      if (sl) return { x: c + 8 * p.face, y: f - 3, k: "sled" };
    }
    if (p.sink === 0) {
      const o = adjacentObj(p.face, 8) || adjacentObj(-p.face, 8);
      if (o) return { x: o.x + o.w / 2 < c ? o.x + o.w - 2 : o.x + 2, y: o.y + Math.min(5, o.h / 2), k: o.type === "body" ? "body" : "crate" };
    }
  }
  // 그물·사다리·줄: 몸이 닿아 있으면 바로, 머리 위 뛰어 닿을 높이에 걸려 있으면 위로 손을 뻗는다
  for (const q of netRects()) {
    if (c < q.x - 2 || c > q.x + q.w + 2) continue;
    const bot = q.y + q.h;
    if (overlap(p, q)) return { x: clamp(c, q.x + 1, q.x + q.w - 1), y: q.hz ? q.y : Math.max(q.y, p.y - 8), k: "net" };
    if (og && bot <= p.y + 2 && bot >= p.y - 58) return { x: clamp(c, q.x + 1, q.x + q.w - 1), y: bot, k: "net" };
  }
  return null;
}
function adjacentObj(dir, tol, type) {
  for (const o of objs) {
    if (o.ghost || (type && o.type !== type)) continue;
    if (Math.abs(o.y + o.h - (p.y + p.h)) > 6) continue;
    const gap = dir > 0 ? o.x - (p.x + p.w) : p.x - (o.x + o.w);
    if (gap >= -1 && gap <= tol) return o;
  }
  return null;
}
/* 발밑에 단단한 것(땅, 숨은 땅, 몸)이 받치고 있는가 */
function supported() {
  const fy = p.y + p.h;
  for (const s of statics) if (Math.abs(s.y - fy) < 1.5 && s.x < p.x + p.w && s.x + s.w > p.x) return true;
  for (const o of objs) if (!o.ghost && Math.abs(o.y - fy) < 1.5 && o.x < p.x + p.w && o.x + o.w > p.x) return true;
  return false;
}
let grabPrev = false,
  bGhint = false;
const bGel = document.getElementById("bG") || {};
function stepPlayer(dt) {
  const L = inp("left"),
    R = inp("right"),
    G = inp("grab");
  let dir = (R ? 1 : 0) - (L ? 1 : 0);
  const gEdge = G && !grabPrev;
  grabPrev = G;
  const wl = waterAt(p.x + 7);
  p.inWater = wl !== null && p.y + p.h > wl + 2;
  p.wheel = false;
  p.brace = false;
  p.busy = false;
  p.riding = false;
  p.hide = false;
  p.hoist = false;
  p.swapW = 0;
  p.moor = false;
  p.ferryPull = false;
  p.noL = false;
  if (ch2Step(dt, L, R, G, dir)) return;
  ch345Step(dt, G);
  roomsStep(dt, G, dir);
  if (p.ropePull || p.wheel || p.brace || p.busy || p.riding || p.hide) dir = 0;
  if (p.noL) {
    if (dir < 0) dir = 0;
    if (p.vx < 0) p.vx = 0;
  }
  // 말뚝을 붙잡고 몸을 끌어 올리는 중
  if (p.pull) {
    const q = p.pull;
    q.t += dt;
    const k = Math.min(1, q.t / 0.6);
    p.vx = 0;
    p.sink = q.from * (1 - k);
    p.y = MUD_TOP + p.sink - p.h;
    p.x += (q.x - 7 - q.side * 8 - p.x) * Math.min(1, dt * 10);
    p.vy = 0;
    p.onGround = true;
    p.moving = false;
    p.walkT += dt * 0.5;
    jumpBuf = 0;
    if (k >= 1) {
      p.pull = null;
      p.anchor = q.x;
      p.sink = 0;
    }
    return;
  }
  if (p.anchor !== null && Math.abs(p.x + 7 - p.anchor) > 10) p.anchor = null;
  if (G && p.sink > 0) {
    let best = null;
    for (const x of STAKE_LIST) if (Math.abs(p.x + 7 - x) <= 16 && (best === null || Math.abs(p.x + 7 - x) < Math.abs(p.x + 7 - best))) best = x;
    if (best !== null) {
      p.pull = { t: 0, from: p.sink, x: best, side: Math.sign(best - (p.x + 7)) || p.face };
      p.face = p.pull.side;
      p.held = null;
      sfx("pull");
      return;
    }
  }
  if (G && p.onGround && p.sink === 0 && !p.riding && !p.busy && !p.wheel) {
    if (!p.held) {
      const o = adjacentObj(p.face, 8) || adjacentObj(-p.face, 8);
      if (o) {
        p.held = o;
        p.face = o.x + o.w / 2 > p.x + p.w / 2 ? 1 : -1;
      }
    }
  } else p.held = null;
  if (p.held) {
    const o = p.held,
      gap = p.face > 0 ? o.x - (p.x + p.w) : p.x - (o.x + o.w);
    if (!objs.includes(o) || Math.abs(o.y + o.h - (p.y + p.h)) > 8 || gap > 12) p.held = null;
  }
  if (!p.held && dir) p.face = dir;
  p.pushing = false;
  const slow = (p.inWater ? 0.55 : 1) * (p.sink > 0 ? 0.4 : 1);
  if (p.held) {
    const o = p.held,
      dx = dir * DRAGA[AGE] * slow * dt;
    if (dx) {
      if (dir === p.face) {
        const ox = o.x;
        moveEnt(o, dx, 0, solidsFor(o));
        movePX(o.x - ox, true);
      } else {
        const ox = p.x;
        movePX(dx, true);
        moveEnt(o, p.x - ox, 0, solidsFor(o));
      }
    }
    p.vx = 0;
  } else {
    // 살짝 미끄러지듯 출발하고 멈춘다 (공중에서는 방향을 덜 바꾼다)
    const tv = dir * SPD * slow,
      ac = (p.onGround ? 1900 : 1000) * dt;
    p.vx += clamp(tv - p.vx, -ac, ac);
    if (Math.abs(p.vx) > 0.5) {
      const bx = p.x,
        want = p.vx * dt;
      movePX(want, true);
      if (Math.abs(p.x - bx) < Math.abs(want) * 0.5) p.vx = 0;
    } else if (!dir) p.vx = 0;
  }
  p.moving = !!dir;
  if (p.moving) p.walkT += dt * (p.held ? 0.55 : slow);
  if (jumpBuf > 0 && p.coyote > 0 && !p.held && p.sink === 0) {
    p.vy = -JVA[AGE] * (p.inWater ? 0.45 : 1);
    p.coyote = 0;
    jumpBuf = 0;
  }
  if (p.inWater) {
    p.vy += GRAV * 0.35 * dt;
    if (p.vy > 90) p.vy = 90;
  } else {
    p.vy += GRAV * dt;
    if (p.vy >= 0) p.noCut = false;
    if (p.vy < 0 && !inp("jump") && !p.noCut) p.vy += GRAV * dt * 1.4; // 점프를 일찍 떼면 낮게 뛴다(그물 침대가 튕겨 올릴 때는 그대로 올라간다)
    if (p.vy > 900) p.vy = 900;
  }
  if (p.onGround || p.climb || p.peakY == null) p.peakY = p.y; // 공중에 뜬 뒤 가장 높았던 자리(그물 침대가 떨어진 높이만큼 튕겨 올린다)
  else p.peakY = Math.min(p.peakY, p.y);
  const wasAir = !p.onGround,
    vy = p.vy;
  p.onGround = false;
  p.y += p.vy * dt;
  let landOn = null;
  {
    const down = p.vy > 0;
    for (const s of playerSolids()) {
      if (overlap(p, s)) {
        if (down) {
          if (s.y - p.h < p.y || !landOn) {
            p.y = s.y - p.h;
            p.onGround = true;
            landOn = s;
          }
        } else p.y = s.y + s.h;
        p.vy = 0;
      }
    }
  }
  // 굴밭: 높은 데서 떨어지면 굴 껍질에 베인다 (앞선 몸 위로 내려서면 괜찮다)
  if (landOn && wasAir && vy > 420 && statics.includes(landOn) && !landOn.rock) {
    const cxp = p.x + 7;
    for (const o of OYSTERS) if (cxp >= o[0] && cxp < o[1]) return die("oyster");
  }
  // 삭은 널: 무게 2부터는 뛰어서 내려앉으면 곧바로 부러진다(달려서 지나는 것만 버틴다)
  if (landOn && wasAir && landOn.rot && vy > 200 && WT[AGE] >= 2) landOn.t = 9;
  // 그물 침대: 떨어진 높이의 여덟 할만큼 튕겨 올린다. 내려앉는 순간 점프를 누르고 있으면 적어도 제자리 뛰기의 1.5배쯤(94) 뛴다
  if (landOn && wasAir && landOn.bounce && vy > 80) {
    const fell = Math.max(0, p.y - p.peakY); // 떨어진 높이의 여덟 할만큼 되튄다
    const up = Math.min(Math.max(Math.sqrt(2 * GRAV * fell * 0.8), inp("jump") ? JVA[AGE] * 1.25 : 0), 700);
    if (up > 120) {
      p.vy = -up;
      p.peakY = p.y; // 다음에는 이번에 튀어 오른 높이에서 다시 잰다(가만히 두면 점점 낮아져 멎는다)
      p.noCut = true;
      p.onGround = false;
      p.y -= 1;
      landOn.bT = 0.35; // 그물이 출렁인다(그림용)
      sfx("knot");
    }
  }
  // 펄: 받쳐 주는 것이 없으면 조금씩 빠진다. 말뚝 밑동에 붙어 있으면 버틴다.
  {
    const m = mudAt(p.x + 7),
      fy = p.y + p.h;
    const sup = supported() || p.anchor !== null;
    if (m && p.vy >= 0 && !sup && fy >= MUD_TOP - 0.5 && (p.onGround || fy >= MUD_TOP)) {
      if (p.sink === 0 && wasAir && vy > 200) p.sink = 12; // 뛰어들면 그만큼 깊이 박힌다
      p.sink += m.rate * MUDK[AGE] * dt;
      p.y = MUD_TOP + p.sink - p.h;
      p.vy = 0;
      p.onGround = true;
      if (p.sink >= 22) return die(m.deep || m.nobody ? "deep" : "mud");
    } else if (sup || !m || fy <= MUD_TOP) p.sink = 0;
  }
  // 물: 머리까지 잠기면 숨이 줄어든다
  if (wl !== null && p.y + 5 > wl) {
    p.breath -= dt;
    if (Math.random() < dt * 6) bubbles.push({ x: p.x + 7 + (Math.random() - 0.5) * 6, y: p.y + 4, l: 1.2 });
    if (p.breath <= 0) return die("drown");
  } else p.breath = Math.min(1.4, p.breath + dt * 2);
  if (p.land > 0) p.land -= dt;
  if (p.onGround && wasAir && vy > 260) {
    p.land = 0.14;
    if (p.sink === 0 && !p.inWater)
      for (let i = 0; i < 3; i++)
        parts.push({
          x: p.x + 7 + (Math.random() - 0.5) * 10,
          y: p.y + p.h - 1,
          vx: (Math.random() - 0.5) * 70,
          vy: -40 - Math.random() * 50,
          l: 0.25,
        });
  }
  if (p.onGround && wasAir && vy > 500) sfx("land");
  p.coyote = p.onGround ? 0.12 : p.coyote - dt;
}
/* 넋: 흰 새. 앞서 날고 걷는다. 뒤돌아보지 않는다. */
function spiritTick(dt) {
  const s = spirit;
  if (s.st === "hidden" || s.st === "lamp") return;
  if (s.st === "rise") {
    s.t += dt;
    s.a = Math.min(1, s.t / 0.4);
    s.fly = true;
    s.alt += (24 - s.alt) * Math.min(1, dt * 5);
    if (s.t > 0.5) {
      s.st = "walk";
      s.wi = 0;
    }
    return;
  }
  const rmS = state === "play" && p.x > ANNEX ? roomAt(p.x) : null;
  if (state === "play" && !p.dead && !rmS) {
    while (s.wi < WAITS.length - 2 && p.x + 7 > WAITS[s.wi] - 50) s.wi++;
  }
  const play = state === "play";
  {
    // 막혔을 때: 되돌아와 다음에 붙잡을 것 위에 내려앉는다
    const h = play ? hintNow() : null;
    s.hint = h;
    if (h) {
      const dx = h[0] - s.x,
        arrived = Math.abs(dx) <= 1.5;
      s.x += clamp(dx, -240 * dt, 240 * dt);
      s.moving = !arrived;
      s.fly = !arrived;
      s.y += (h[1] - s.y) * Math.min(1, dt * (arrived ? 8 : 3));
      s.alt += ((s.fly ? 22 : 0) - s.alt) * Math.min(1, dt * 5);
      s.t += dt;
      s.a = 1;
      s.back = arrived ? p.x + 7 < s.x : dx < 0;
      if (arrived) s.perch = { x: s.x, y: h[1] };
      if (arrived && !s.hinted) {
        s.hinted = true;
        sfx("wing");
      }
      s.dest = null;
      s.wasHint = true;
      return;
    }
    if (s.wasHint) {
      s.wasHint = false;
      s.back = false;
    }
    s.hinted = false;
  }
  if (play) {
    if (s.dest == null || s.dest < s.x || s.dest > s.x + 700) s.dest = s.x;
    if (p.x + 7 > s.x - 95 || (s.fly && s.dest > s.x + 1)) s.dest = Math.max(s.dest, p.x + 290);
  }
  let goal = play ? Math.min(Math.max(s.dest, s.x), WAITS[s.wi]) : curEnd().x + 500;
  if (rmS) goal = Math.min(Math.max(s.dest, s.x), rmS.outX - 40);
  if (play && goal > 10548 && goal < 11095) goal = p.x > 10925 ? 11095 : Math.max(s.x, 10548); // 넋은 헛배의 불빛 아래에 머물지 않는다
  const d = goal - s.x;
  let top = MUD_TOP;
  for (const q of statics) if (!q.hidden && q.h < 700 && s.x >= q.x && s.x < q.x + q.w && q.y < top) top = q.y;
  {
    const sw = waterAt(s.x);
    if (sw !== null) top = Math.min(top, sw - 1);
  }
  if (s.perch && Math.abs(s.x - s.perch.x) < 2) top = s.perch.y; // 단서로 앉았던 자리에서는 다시 날 때까지 그대로 앉아 있는다
  else s.perch = null;
  if (!play || d > 1 || Math.abs(top - s.y) > 5) s.fly = true;
  else s.fly = false;
  const wary = s.x >= LOWD.x - 10 && s.x < LOWD.x2 && tideLv() < 314;
  if (wary) s.fly = true; // 넋은 물이 들 자리에는 앉지 않는다
  s.moving = d > 1;
  if (d > 0) s.x += Math.min(d, (play ? 300 : 70) * dt);
  s.t += dt;
  s.y += (top - s.y) * Math.min(1, dt * 6);
  s.alt += ((s.fly ? (wary ? 58 : 22) : 0) - s.alt) * Math.min(1, dt * 5);
  if (!play && d < 140) s.a = Math.max(0, s.a - dt * 0.5);
}
/* ---------- 막혔을 때 넋이 주는 단서 (2026-12-08): 같은 자리에서 75초 넘게 더 나아가지 못하면, 앞서 가던 넋이 되돌아와
   다음에 붙잡을 것 위에 내려앉아 기다린다. 나아가면 다시 앞서 간다. 글로 알려 주지 않는다. 새 퍼즐을 만들면 여기에 한 줄 더한다 ---------- */
const STUCK_AFTER = 75;
const HINTS = [
  { a: 900, b: 1250, when: () => true, at: () => [MUDS[0].stakes[0], MUD_TOP - 30] }, // 말뚝 펄: 말뚝
  { a: 5404, b: 5560, when: () => net.st === "stuck", at: () => [NETR.x + NETR.w / 2, BOATD.y - 36] }, // 투망: 그물 아랫단
  { a: 5880, b: 6012, when: () => !knot.done, at: () => [KEDGE - 6, 138] }, // 고풀이: 방파제 끝의 매듭 줄
  { a: 6000, b: 6560, when: () => raft.free && onTop(p, raft) && raft.x < RAFT_MAX - 2, at: () => [p.x + 46, 231] }, // 떼배: 머리 위 부표 줄
  {
    a: 6620,
    b: 6840,
    when: () => objs.some((o) => o.type === "crate" && o.w === 16 && o.x > 6740 && o.x < 6900),
    at: () => {
      const o = objs.find((o) => o.type === "crate" && o.w === 16 && o.x > 6740 && o.x < 6900);
      return [o.x + 8, o.y - 1];
    },
  }, // 도르래: 작은 어구 상자
  { a: 8200, b: 8440, when: () => gate.y > GATE.closed - 4, at: () => [leverEnds().hx, leverEnds().hy - 2] }, // 수문: 지렛대 손잡이
  { a: 9600, b: 10100, when: () => true, at: () => [HOLDS.find((h) => h > p.x + 20) || HOLDS[HOLDS.length - 1], 250] }, // 갑판: 다음 버팀 기둥 밑동
  { a: O3 + 200, b: O3 + 420, when: () => true, at: () => [O3 + 330, 118] }, // 등불 끌어올리기: 도르래 기둥
  { a: O5 - 60, b: O5 + 150, when: () => RM.swap.s < 0.9, at: () => [RM.swap.w1, 221] }, // 물 옮기기: 첫 물바퀴
  { a: O5 + 250, b: O5 + 330, when: () => RM.swap.s > 0.1, at: () => [RM.swap.w2, 221] }, // 물 옮기기: 둘째 물바퀴
  { a: O9 - 60, b: O9 + 700, when: () => true, at: () => [RM.hide.ws.find((w) => w > p.x + 12) || RM.hide.ws[RM.hide.ws.length - 1], 204] }, // 장롱에 숨기: 다음 장롱 위
  { a: O13 - 60, b: O13 + 260, when: () => RM.drift.st === "dock", at: () => [O13 + 176, 238] }, // 등불 떠내려 보내기: 매인 줄 말뚝
];
function hintNow() {
  if (stuckT < STUCK_AFTER || !p || p.dead) return null;
  const c = p.x + 7;
  for (const h of HINTS) if (c >= h.a && c < h.b && h.when()) return h.at();
  return null;
}
/* 도깨비불: 펄 위 말뚝 곁에 떠서, 아이 쪽으로 다가왔다 물러나며 부른다 */
function wispTick(dt) {
  const w = wisp,
    show = state === "play" && cpOrd() >= 5 && p.x < 3150;
  w.a += ((show ? 1 : 0) - w.a) * Math.min(1, dt * (show ? 0.8 : 2));
  const inMud = p.x + 7 > 2640 && p.y + p.h > 284;
  const tx = (inMud ? clamp(p.x + 80, 2720, 3010) : 2700) + Math.sin(time * 0.8) * 26;
  w.x += (tx - w.x) * Math.min(1, dt * 1.4);
  w.y = 274 + Math.sin(time * 1.7) * 4;
  w.look = p.x + 7 < w.x ? -1 : 1;
}
/* 짱뚱어: 갯길에선 다가가면 숨고, 짱뚱어 펄에선 단단한 땅의 구멍을 따라 옮겨 다닌다 */
function fishTick(dt) {
  for (const f of fish.amb) {
    const near = !p.dead && Math.abs(p.x + 7 - f.x) < 70;
    if (f.st === "sit") {
      f.hy = Math.max(0, f.hy - dt * 30);
      if (near) {
        f.st = "hid";
        f.t = 0;
        sfx("fish");
      }
      if (Math.random() < dt * 0.5) f.hop = 0.35;
    } else {
      f.t += dt;
      if (f.t > 3 && !near) f.st = "sit";
    }
    if (f.hop > 0) f.hop -= dt;
  }
  const holes = MUDS[2].holes,
    c = fish;
  if (c.chain >= holes.length) return;
  if (c.st === "sit") {
    if (!p.dead && Math.abs(p.x + 7 - holes[c.chain]) < 96 && p.x + 7 < holes[c.chain] + 30) {
      c.st = "hide";
      c.t = 0;
      sfx("fish");
    }
  } else if (c.st === "hide") {
    c.t += dt;
    if (c.t > 0.7) {
      c.chain++;
      c.st = "sit";
      c.t = 0;
      if (c.chain < holes.length) sfx("fish");
    }
  }
}
function worldTick(dt) {
  // 물골에 한 번 드는 밀물
  ch2Tick(dt);
  ch345Tick(dt);
  roomsTick(dt);
  if (t2T >= 0) {
    t2T += dt * waitK;
    if (t2T > 2 && t2Level > BASIN2.full) t2Level = Math.max(BASIN2.full, t2Level - 3 * dt * waitK);
  }
  if (chT >= 0) {
    chT += dt;
    if (chT > 0.6 && chLevel > CHANNEL.full) chLevel = Math.max(CHANNEL.full, chLevel - 12 * dt);
  }
  objs.sort((a, b) => b.y + b.h - (a.y + a.h));
  for (const o of objs) {
    if (o.ghost || o.float) continue;
    o.vy = Math.min(o.vy + GRAV * dt, 900);
    if (moveEnt(o, 0, o.vy * dt, solidsFor(o))) o.vy = 0;
    // 물에 뜨는 몸: 물이 차면 쓰러진 그 자리에서 떠오른다
    const wl = waterAt(o.x + o.w / 2);
    if (wl !== null && !o.sinks && !o.nofloat && o.y + Math.max(o.h, 14) > wl + 5) {
      const ty = wl - (o.x >= SARI.x - 20 && o.x < SARI.x2 && flowOn() ? -6 : 9);
      const ny = Math.max(ty, o.y - 70 * dt);
      const before = o.y;
      moveEnt(o, 0, ny - o.y, solidsFor(o));
      if (o.y < before) o.vy = 0;
    }
  }
  objs = objs.filter((o) => o.y < 700);
  if (!lantern.held && lantern.on) {
    const c = lantern.on;
    lantern.x = c.x + c.w / 2 - 4;
    lantern.y = c.y + c.h - 6;
    lantern.vy = 0;
  } // 닻 갈고리에 걸린 등불은 닻줄과 함께 흔들린다
  else if (!lantern.held && lantern.slide) {
    if (RM.rope.hook !== 2) lantern.slide = false;
    else {
      lantern.x = Math.min(RM.rope.TP[0] - 12, lantern.x + 130 * dt);
      lantern.y = ropeLineY(lantern.x + 4) + 3;
      lantern.vy = 0;
    }
  } // 기운 줄에 건 등불은 낮은 쪽으로 미끄러진다
  else if (!lantern.held && !lantern.hung && !lantern.inHand) {
    lantern.vy = Math.min(lantern.vy + GRAV * dt, 900);
    const lsol = statics.concat(solidObjs(), dynSolids());
    for (const m of MUDS) if (!m.deep) lsol.push({ x: m.x, y: MUD_TOP, w: m.w, h: 30 });
    if (moveEnt(lantern, 0, lantern.vy * dt, lsol)) lantern.vy = 0;
    const lx = lantern.x + 4,
      wl = waterAt(lx),
      m = mudAt(lx);
    if (m && m.deep && lantern.y + 12 > MUD_TOP + 3) placeLanternAtCp();
    else if (wl !== null && lantern.y + 12 > wl + 2) {
      if (lx >= SEA_X) placeLanternAtCp();
      else {
        lantern.y = Math.max(wl - 10, lantern.y - 70 * dt);
        lantern.vy = 0;
      }
    }
    if (lantern.y > 600) placeLanternAtCp();
  }
  spiritTick(dt);
  wispTick(dt);
  fishTick(dt);
  heirT = Math.max(0, heirT - dt * 0.7);
  if (state === "play" && p && !p.dead && lantern.held)
    for (const o of objs)
      if (o.type === "body" && !o.ghost && !o.heir && (onTop(p, o) || p.held === o)) {
        o.heir = true;
        heirT = 1;
        sfx("heir");
      }
  for (const q of souls) {
    q.t += dt;
    q.y -= (30 + 70 * q.t) * dt;
    q.x += 26 * dt;
  }
  souls = souls.filter((q) => q.t < 2.2);
  for (const q of parts) {
    q.vy += GRAV * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.l -= dt;
  }
  parts = parts.filter((q) => q.l > 0);
  for (const b of bubbles) {
    b.y -= 30 * dt;
    b.x += Math.sin(time * 9 + b.y) * 0.3;
    b.l -= dt;
    const wl = b.mud ? MUD_TOP : waterAt(b.x);
    if (wl === null || b.y < wl) b.l = 0;
  }
  bubbles = bubbles.filter((b) => b.l > 0);
  // 피: 날아가다 땅에 닿으면 그 자리에 얼룩으로 남는다
  for (const q of blood) {
    q.vy += GRAV * 0.8 * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.l -= dt;
    for (const r of statics)
      if (!r.hidden && q.x > r.x && q.x < r.x + r.w && q.y > r.y && q.y < r.y + r.h) {
        stains.push({ x: q.x, y: Math.max(r.y, q.y - 1), r: q.r * 0.9, d: 0, dm: Math.random() < 0.4 ? 2 + Math.random() * 5 : 0 });
        q.l = 0;
        break;
      }
  }
  blood = blood.filter((q) => q.l > 0);
  if (stains.length > 500) stains.splice(0, stains.length - 500);
  for (const t of stains) if (t.d < t.dm) t.d += dt * 2.2;
  for (const o of objs) if (o.bloody && o.bt < 1) o.bt = Math.min(1, o.bt + dt * 0.35);
  // 등불 둘레에 색이 스며든다 (들고 있으면 빨리, 놓여 있으면 천천히)
  {
    const lx = lantern.x + 4,
      b0 = Math.floor((lx - 70) / 8),
      b1 = Math.floor((lx + 70) / 8),
      rate = lantern.held ? 1.2 : lantern.inHand ? 0.15 : 0.4;
    for (let b = Math.max(0, b0); b <= Math.min(trail.length - 1, b1); b++) {
      const d = Math.abs(b * 8 + 4 - lx) / 70;
      if (d < 1) trail[b] = Math.min(1, trail[b] + dt * rate * (1 - d));
    }
  }
  if (shake > 0) shake = Math.max(0, shake - dt * 2);
}
function twoHands() {
  return !!((p.climb && p.climb2) || p.hang || p.wheel || p.ropePull || p.busy);
}
function placeLanternAtCp() {
  const c = checkpoints[cpi];
  lantern.x = c.x + (c.lo == null ? 40 : c.lo);
  lantern.y = c.y - 12;
  lantern.vy = 0;
  lantern.held = false;
  lantern.inHand = false;
  lantern.on = null;
  lantern.slide = false;
}
function lanternHand() {
  const back = p.pull || (p.anchor !== null && p.onGround);
  return { x: p.x + 7 + (back ? -p.face * 8 : p.face * 9) - 4, y: p.y + 14 };
}
function die(cause) {
  plog("die", { c: cause, x: Math.round(p.x) });
  {
    const mm = mudAt(p.x + 7);
    if (mm && mm.one)
      for (const o of objs)
        if (o.type === "body" && !o.ghost && !o.keep && o.x + 14 > mm.x && o.x + 14 < mm.x + mm.w) {
          souls.push({ x: o.x + 14, y: o.y, t: 0 });
          o.y = 9000;
          sfx("wing");
        }
  } // 짱뚱어 펄에는 몸이 하나만 남는다
  if (p.x + 7 > CHANNEL.x - 6 && p.x + 7 < CHANNEL.x2 + 6)
    for (const o of objs)
      if (o.type === "body" && !o.ghost && !o.keep && o.y < 700 && o.x + 14 > CHANNEL.x - 10 && o.x + 14 < CHANNEL.x2 + 10) {
        souls.push({ x: o.x + 14, y: o.y, t: 0 });
        o.y = 9000;
        sfx("wing");
      } // 밀물 물골에도 몸이 하나만 남는다
  {
    const bs = objs.filter((o) => o.type === "body" && !o.ghost && !o.keep && o.y < 700);
    for (const o of bs.slice(0, -1)) {
      souls.push({ x: o.x + 14, y: o.y, t: 0 });
      o.y = 9000;
      sfx("wing");
    }
  } // 몸은 둘까지 남는다. 셋째가 쓰러지면 가장 오래된 몸이 흰 새가 되어 날아간다   // 앞선 몸은 흰 새가 되어 날아간다
  p.dead = true;
  deadT = 0;
  p.held = null;
  p.pull = null;
  p.anchor = null;
  p.caught = false;
  p.hang = false;
  p.ropePull = false;
  p.wheel = false;
  p.brace = false;
  p.busy = false;
  p.riding = false;
  p.hide = false;
  p.hoist = false;
  p.swapW = 0;
  p.moor = false;
  p.ferryPull = false;
  deaths++;
  {
    const rm = p.x > ANNEX ? roomAt(p.x + 7) : null;
    if (rm && !keepsBody(rm) && (cause === "drown" || cause === "mud")) cause = "sunk";
  } // 죽음이 필요 없는 꿈의 방에서는 몸이 남지 않고 가라앉는다(2026-11-25)
  if (cause === "mud" || cause === "drown" || cause === "oyster" || cause === "cargo") {
    const b = {
      type: "body",
      x: p.x + p.w / 2 - 14,
      y: cause === "mud" ? MUD_BED - 24 : p.y + p.h - 14,
      w: 28,
      h: 14,
      vy: 0,
      face: p.face,
      wt: WT[AGE],
    };
    if (cause === "oyster") {
      b.bloody = true;
      b.bt = 0;
      b.seed = (Math.random() * 1e9) | 0;
      for (let i = 0; i < 14; i++)
        blood.push({
          x: p.x + 7 + (Math.random() - 0.5) * 8,
          y: p.y + p.h - 4,
          vx: (Math.random() - 0.5) * 160,
          vy: -60 - Math.random() * 160,
          r: 0.8 + Math.random() * 1.2,
          l: 2,
        });
    }
    for (let k = 0; k < 2; k++)
      for (const s of statics)
        if (!s.hidden && overlap(b, s)) {
          if (b.x + b.w / 2 > s.x + s.w / 2) b.x = s.x + s.w;
          else b.x = s.x - b.w;
        }
    // 사리 물골에서 쓰러진 몸은 정치망에 걸려 쌓인다
    if (b.x + 14 > SARI.x && b.x + 14 < SARI.x2 && b.y > 240) {
      b.x = Math.max(SARI.net, b.x);
      for (let k = 0; k < 6; k++)
        for (const q of objs)
          if (q.type === "body" && !q.ghost && q.x >= SARI.net - 1 && q.x < SARI.x2 && b.x < q.x + q.w && b.x + b.w > q.x) b.x = q.x + q.w;
      b.x = Math.min(b.x, SARI.x2 - 28);
      b.keep = true;
    }
    if (b.x + b.w > GATE.x && b.x < GATE.x + GATE.w && b.y > 150) b.x = p.x + 7 < GATE.x + 6 ? GATE.x - b.w : GATE.x + GATE.w;
    objs.push(b);
  }
  if (cause === "cargo") {
    const b = objs[objs.length - 1];
    b.x = crB.x + 12;
    b.y = crB.y - 14;
    b.keep = true;
    b.cargo = true;
  }
  if (cause === "rope") {
    knot.done = true;
    knot.n = 7;
    raft.free = true;
    pendingAge = Math.max(pendingAge, 1);
    objs.push({ type: "body", ghost: true, x: KEDGE - 6, y: HARBOR_WL - 6, w: 28, h: 14, vy: 0, face: -1, wt: WT[AGE] });
  }
  if (cause === "deep") {
    for (let i = 0; i < 8; i++)
      bubbles.push({ x: p.x + 7 + (Math.random() - 0.5) * 14, y: MUD_TOP + 2 + Math.random() * 6, l: 0.6 + Math.random(), mud: true });
  }
  if (cause === "sunk") {
    const wl = waterAt(p.x + 7);
    for (let i = 0; i < 10; i++)
      bubbles.push({
        x: p.x + 7 + (Math.random() - 0.5) * 16,
        y: (wl === null ? MUD_TOP : wl) + 4 + Math.random() * 14,
        l: 0.8 + Math.random(),
        mud: wl === null,
      });
  }
  if (cause === "deep" || cause === "sunk" || cause === "fall" || cause === "ghost") {
    const wl = waterAt(p.x + 7);
    souls.push({ x: p.x + 7, y: Math.min(p.y + 8, wl === null ? MUD_TOP - 4 : wl - 4, 330), t: 0 });
    sfx("wing");
  } // 몸이 남지 않는 곳에서는 그 자리에서 곧바로 흰 새가 난다(2026-12-08)
  if (lantern.held) {
    lantern.held = false;
    if (cause === "fall" || cause === "deep" || cause === "rope" || cause === "ghost" || cause === "sunk") placeLanternAtCp();
    else {
      lantern.x = p.x + p.w / 2 - 4;
      lantern.y = p.y - 6;
      lantern.vy = -120;
    }
  }
  sfx(cause);
  if (cause === "oyster") shake = Math.max(shake, 0.2);
}
/* 쓰러지면 잠깐 방 안이 스친다: 이불 속 아이가 뒤척이고, 다시 꿈으로 돌아간다 */

function hazards() {
  if (p.y > 430) return die(waterAt(p.x + 7) !== null ? "drown" : "fall");
}
function tick(dt) {
  jumpBuf -= dt;
  if (state === "lamp") {
    lampTick(dt);
    return;
  }
  if (state === "epi") {
    epiTick(dt);
    return;
  }
  if (state === "end" && finalEnd) {
    endCardT += dt;
    return;
  }
  {
    const mv = inp("left") || inp("right") || inp("jump");
    stillT = state === "play" && p && !p.dead && !mv ? stillT + dt : 0;
    waitK += ((stillT > 1.2 ? 2.5 : 1) - waitK) * Math.min(1, dt * 3);
  }
  if (state === "play" && p) {
    // 막힘 재기: 같은 깨어나는 자리에서 더 멀리 나아가지 못한 시간
    if (cpi !== stuckCp || p.x > stuckX + 30 || Math.abs(p.x - stuckX) > 2000) {
      stuckCp = cpi;
      stuckX = p.x;
      stuckT = 0;
    } else stuckT += dt;
  }
  if (p && (cueN = (cueN + 1) % 6) === 0) {
    p.cue = state === "play" ? grabCue() : null;
    if (p.cue && p.onGround && !p.moving && !inp("left") && !inp("right") && Math.abs(p.cue.x - (p.x + 7)) > 5 && p.cue.k !== "line")
      p.face = Math.sign(p.cue.x - (p.x + 7));
  }
  if (bGel.classList) {
    const h = !!(p && p.cue);
    if (h !== bGhint) {
      bGhint = h;
      bGel.classList.toggle("hint", h);
    }
  }
  if (state === "title") {
    worldTick(dt);
    return;
  }
  if (state === "play") {
    if (!p.dead && !p.caught) stepPlayer(dt);
    if (!p.dead && lantern.held && twoHands()) {
      lantern.held = false;
      lantern.x = p.x + 3;
      lantern.y = p.y + 14;
      lantern.vy = 0;
      if (p.climb && p.climbC) lantern.on = p.climbC;
      else if (p.climb && p.climbS) lantern.slide = true;
    } // 두 손으로 붙잡으면 등불은 발밑에 놓인다 (닻줄에서는 갈고리에, 기운 줄에서는 줄에 건다)   // 두 손으로 붙잡으면 등불은 발밑에 놓인다
    worldTick(dt);
    if (!p.dead) hazards();
    if (!p.dead) {
      if (lantern.held) {
        const h = lanternHand();
        lantern.x = h.x;
        lantern.y = h.y;
      } else if (!twoHands() && overlap(p, { x: lantern.x - 8, y: lantern.y - 40, w: 24, h: 58 })) {
        if (lantern.inHand) {
          lantern.inHand = false;
          if (spirit.st === "hidden") {
            spirit.st = "rise";
            spirit.t = 0;
            sfx("wing");
          }
        }
        lantern.held = true;
        lantern.on = null;
        lantern.slide = false;
        sfx("pick");
      }
      for (let i = 0; i < checkpoints.length; i++) {
        const c = checkpoints[i];
        if (c.ord > cpOrd() && (lantern.held || lantern.inHand) && p.x > c.x && p.x < c.x + 900 && p.onGround && Math.abs(p.y + p.h - c.y) < 2) {
          cpi = i;
          saveCp();
        }
      } // 등불을 들고 지나야 깨어나는 자리가 옮겨진다
      if (cpOrd() >= 6 && chT < 0) {
        chT = 0;
        sfx("tide");
      }
      if (Math.floor(cpOrd()) === 8 && t2T < 0) {
        t2T = 0;
        sfx("tide");
      }
      if (lantern.held && p.x < ANNEX && p.x + 7 > curEnd().x && p.onGround) {
        state = "ending";
        endT = 0;
        p.face = 1;
        p.moving = false;
        p.held = null;
        sfx("end");
      }
      fade = Math.max(0, fade - dt * 1.6);
    } else {
      deadT += dt;
      fade = clamp((deadT - 0.45) / 0.5, 0, 1);
      if (deadT > 1.55) spawn();
    }
    if (state === "play" && !p.dead) {
      const tx = p.x + 7 - VW * 0.42;
      camX += (tx - camX) * Math.min(1, dt * 5);
      camX = camRoom(clamp(camX, -180, WORLD_END - VW));
    }
  } else {
    worldTick(dt);
    endT += dt;
    if (lantern.held) {
      const h = lanternHand();
      lantern.x = h.x;
      lantern.y = h.y;
    }
    const tx = Math.min(p.x + 7 - VW * 0.3, WORLD_END - VW);
    camX += (tx - camX) * Math.min(1, dt * 1.5);
    const e = curEnd();
    if (e.next !== null) {
      // 다음 장으로 이어진다
      fade = endT > 5.5 ? clamp((endT - 5.5) / 1.5, 0, 1) : Math.max(0, fade - dt);
      if (endT > 7.3) {
        if (e.age) pendingAge = Math.max(pendingAge, e.age);
        cpi = e.next;
        saveCp();
        spawn();
        lantern.held = true;
        lantern.inHand = false;
        spirit.st = "walk";
        spirit.x = p.x + 70;
        spirit.y = p.y + 28;
        spirit.a = 1;
        state = "play";
        fade = 1;
        endT = 0;
      }
    } else {
      if (endT > 7.5) endCardT += dt;
      fade = endT > 6 ? clamp((endT - 6) / 1.5, 0, 1) * 0.6 : Math.max(0, fade - dt);
      if (state === "ending" && endCardT > 1) state = "end";
    }
  }
}
