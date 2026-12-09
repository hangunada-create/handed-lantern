"use strict";
// 건네받은 등불 — 2D 그리기(굵은 먹선). 3D를 못 쓰는 기기와 제목·에필로그 덧그림
/* ---------- 그리기: 목판화 ---------- */
const K = "#14110f",
  LT = "#f3efe2",
  INK = "#33474b",
  PAPER = K,
  AMBER = "#f6a24a";
const C_SKIN = "#e2b08c",
  C_JACKET = "#22344a",
  C_LEG = "#39404a",
  C_WOOD = "#8a6a48",
  C_HULL = "#3a9c98",
  C_GROUND = "#6a5642",
  C_GROUND2 = "#4c3d30",
  C_ROCK = "#5d7275",
  C_ROCK2 = "#44585b",
  C_MUD = "#231f1c",
  C_ORANGE = "#f0863a";
let NK = 0;
function mix3(a, b, k) {
  return mixC(a, b, k);
}
function skyC(d, n, w) {
  return mixC(mixC(d, n, NK).match(/\d+/g).map(Number), w, dawn);
}
function seg(a, b, c, d) {
  ctx.beginPath();
  ctx.moveTo(a, b);
  ctx.lineTo(c, d);
  ctx.stroke();
}
// 끌로 판 자국: 가운데가 두껍고 양끝이 뾰족한 선 (경로에 더하기만 함)
function gouge(x0, y0, x1, y1, th) {
  const mx = (x0 + x1) / 2,
    my = (y0 + y1) / 2,
    dx = x1 - x0,
    dy = y1 - y0,
    L = Math.hypot(dx, dy) || 1,
    nx = (-dy / L) * th,
    ny = (dx / L) * th;
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx + nx, my + ny, x1, y1);
  ctx.quadraticCurveTo(mx - nx, my - ny, x0, y0);
}
function cutList(list, lo, hi, wob) {
  ctx.beginPath();
  for (const q of list) {
    if (q[2] < lo || q[0] > hi) continue;
    const w = wob ? Math.sin(time * 0.6 + q[1] * 0.37) * wob : 0;
    gouge(q[0] + w, q[1], q[2] + w, q[3], q[4]);
  }
  ctx.fill();
}

/* 미리 새겨 두는 칼자국들 */
const MOON = { x: 300, y: 62, r: 16 };
const skyCuts = [];
(() => {
  const r = rng(41);
  for (let y = 4; y < HZ - 5; y += 4.2) {
    const t = y / HZ,
      th = (1 - t) * 1.5 + 0.15;
    let x = -140;
    while (x < 1500) {
      const L = 20 + r() * 110;
      if (r() > 0.1 + t * 0.4) skyCuts.push([x, y + (r() - 0.5) * 0.8, x + L, y + (r() - 0.5) * 0.8, th * (0.6 + r() * 0.6)]);
      x += L + 2 + r() * 6;
    }
  }
})();
const farWaves = [];
(() => {
  const r = rng(47);
  for (let y = HZ + 3; y < WH + 10; y += 3.2) {
    const t = (y - HZ) / (WH - HZ);
    let x = -80;
    while (x < 3300) {
      const L = 8 + r() * 36;
      if (r() < 0.35 + t * 0.6) farWaves.push([x, y, x + L, y + (r() - 0.5), (0.25 + t * 1.1) * (0.6 + r() * 0.7)]);
      x += L + 2 + r() * 10;
    }
  }
})();
const yudalCuts = [];
(() => {
  const r = rng(53);
  for (let y = 96; y < HZ; y += 3.4) {
    const t = (y - 96) / (HZ - 96);
    let x = -70;
    while (x < 340) {
      const L = 6 + r() * 22;
      if (r() < 0.8 - t * 0.6) yudalCuts.push([x, y, x + L, y + (r() - 0.5) * 0.6, 0.45 + r() * 0.4]);
      x += L + 2 + r() * 7;
    }
  }
})();
const midWaves = [];
(() => {
  const r = rng(59);
  for (let y = 266; y < WH + 10; y += 3.6) {
    const t = (y - 266) / (WH - 266);
    let x = -120;
    while (x < 7400) {
      const L = 6 + r() * 26;
      if (r() < 0.6 - t * 0.42) midWaves.push([x, y, x + L, y - r() * 1.2, (0.5 + r() * 0.6) * (1 - t * 0.5)]);
      x += L + 4 + r() * 14;
    }
  }
})();
const carves = [];
(() => {
  const r = rng(43);
  const solidAt = (x, y) => statics.some((s) => !s.hidden && x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h);
  for (const s of statics) {
    if (s.h >= 700 || s.hidden || s.prop) continue;
    const pier = false;
    if (s.y > 0) {
      let x = s.x + 1;
      while (x < s.x + s.w - 2) {
        const x1 = Math.min(x + 8 + r() * 34, s.x + s.w - 1);
        if (!solidAt((x + x1) / 2, s.y - 1) && r() > 0.06)
          carves.push([x, s.y + 1.8 + (r() - 0.5) * 0.5, x1, s.y + 1.8 + (r() - 0.5) * 0.5, 0.55 + r() * 0.3]);
        x = x1 + 1 + r() * 3;
      }
      const n = Math.floor(s.w / 4);
      for (let i = 0; i < n; i++) {
        const d = 4 + -Math.log(1 - r() * 0.999) * 13;
        if (d > s.h - 2 || d > 75) continue;
        const x = s.x + 2 + r() * (s.w - 4);
        if (solidAt(x, s.y - 1)) continue;
        carves.push([x, s.y + d, x + 3 + r() * 12 * (1 - d / 90), s.y + d + (r() - 0.5) * 1.2, 0.35 + r() * 0.45 * (1 - d / 85)]);
      }
      if (pier)
        for (let x = s.x + 20 + r() * 20; x < s.x + s.w - 4; x += 34 + r() * 14) {
          if (solidAt(x, s.y - 1)) continue;
          carves.push([x, s.y + 5, x + (r() - 0.5), s.y + 16 + r() * 8, 0.45]);
        }
    } else {
      const b = s.y + s.h;
      let x = s.x + 1;
      while (x < s.x + s.w - 2) {
        const x1 = Math.min(x + 8 + r() * 30, s.x + s.w - 1);
        carves.push([x, b - 1.8, x1, b - 1.8 + (r() - 0.5) * 0.5, 0.55 + r() * 0.3]);
        x = x1 + 1 + r() * 3;
      }
      const n = Math.floor(s.w / 4);
      for (let i = 0; i < n; i++) {
        const d = 4 + -Math.log(1 - r() * 0.999) * 10;
        if (d > 60) continue;
        const x = s.x + 2 + r() * (s.w - 4);
        carves.push([x, b - d, x + 3 + r() * 10, b - d + (r() - 0.5), 0.35 + r() * 0.4]);
      }
    }
    for (const side of [0, 1]) {
      const fx = side ? s.x + s.w : s.x,
        ox = side ? 1 : -1,
        y0 = Math.max(s.y, -50),
        y1 = Math.min(s.y + s.h, 370);
      let y = y0 + 2;
      while (y < y1 - 2) {
        const yb = Math.min(y + 6 + r() * 22, y1 - 1);
        if (!solidAt(fx + ox * 1.5, (y + yb) / 2)) carves.push([fx - ox * 1.8, y, fx - ox * 1.8 + (r() - 0.5) * 0.4, yb, 0.5 + r() * 0.25]);
        y = yb + 1 + r() * 3;
      }
    }
  }
})();
const paperTex = document.createElement("canvas");
paperTex.width = paperTex.height = 256;
(() => {
  try {
    const n = paperTex.getContext("2d"),
      im = n.createImageData(256, 256),
      r = rng(61);
    for (let i = 0; i < im.data.length; i += 4) {
      const v = 218 + r() * 37;
      im.data[i] = v;
      im.data[i + 1] = v - 3;
      im.data[i + 2] = v - 10;
      im.data[i + 3] = 255;
    }
    n.putImageData(im, 0, 0);
    n.strokeStyle = "rgba(140,122,95,.35)";
    n.lineWidth = 0.6;
    for (let k = 0; k < 80; k++) {
      const x = r() * 256,
        y = r() * 256,
        a = r() * Math.PI;
      n.beginPath();
      n.moveTo(x, y);
      n.quadraticCurveTo(x + Math.cos(a) * 8 + r() * 4, y + Math.sin(a) * 8, x + Math.cos(a) * 16, y + Math.sin(a) * 16);
      n.stroke();
    }
  } catch (e) {}
})();
let paperPat = null;
const specks = [];
(() => {
  const r = rng(67);
  for (let i = 0; i < 150; i++) specks.push([-40 + r() * 1700, r() * (HZ - 10), 0.5 + r() * 1.1]);
})();
const foams = [];
(() => {
  const r = rng(71);
  for (let x = -100; x < 7400; x += 40 + r() * 90) foams.push([x, 268 + r() * 84, 12 + r() * 22]);
})();
const EDGES = [];
(() => {
  const vis = statics.filter((q) => !q.hidden && !q.prop && q.h < 700);
  for (const st of vis) {
    const bot = Math.min(st.y + st.h, 440);
    let covered = vis.some((q) => q !== st && q.y + q.h > st.y - 0.5 && q.y < st.y && q.x <= st.x && q.x + q.w >= st.x + st.w);
    if (!covered) EDGES.push([st.x, st.y, st.x + st.w, st.y, st.x, st.x + st.w]);
    for (const side of [0, 1]) {
      const fx = side ? st.x + st.w : st.x;
      let top = bot;
      for (const q of vis)
        if (q !== st && Math.abs((side ? q.x : q.x + q.w) - fx) < 0.5 && q.y < bot && q.y + q.h > st.y) top = Math.min(top, Math.max(st.y, q.y));
      if (top > st.y + 0.5) EDGES.push([fx, st.y, fx, top, fx, fx]);
    }
  }
})();

function drawSky(cx) {
  ctx.setTransform(DPR * S, 0, 0, DPR * S, 0, OY * DPR);
  const gr = ctx.createLinearGradient(0, 0, 0, HZ + 10);
  gr.addColorStop(0, skyC([22, 58, 62], [9, 26, 32], [84, 140, 150]));
  gr.addColorStop(0.6, skyC([52, 92, 94], [22, 50, 56], [150, 186, 180]));
  gr.addColorStop(1, skyC([150, 160, 140], [44, 78, 82], [246, 206, 140]));
  ctx.fillStyle = gr;
  ctx.fillRect(-2, -2, VW + 4, WH + 4);
  const f = 0.05;
  ctx.setTransform(DPR * S, 0, 0, DPR * S, -cx * f * S * DPR, OY * DPR);
  ctx.fillStyle = "rgba(240,244,238," + (0.35 + 0.55 * NK) * (1 - dawn) + ")";
  for (const q of specks) {
    ctx.beginPath();
    ctx.arc(q[0], q[1], q[2], 0, Math.PI * 2);
    ctx.fill();
  }
  // 지는 해, 그리고 밤의 달
  {
    const sy = HZ - 6 + NK * 70,
      a = 1 - dawn;
    if (sy < HZ + 34 && a > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-200, -50, 3000, HZ + 50);
      ctx.clip();
      ctx.globalAlpha = a;
      ctx.fillStyle = C_ORANGE;
      ctx.beginPath();
      ctx.arc(520, sy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f6b25a";
      ctx.beginPath();
      ctx.arc(520, sy, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  {
    const a = clamp((NK - 0.25) * 2.5, 0, 1) * (1 - dawn);
    if (a > 0) {
      ctx.globalAlpha = a;
      ctx.fillStyle = "#e6ead8";
      ctx.strokeStyle = K;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(MOON.x, MOON.y, MOON.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c4ccb8";
      ctx.beginPath();
      ctx.arc(MOON.x + 4, MOON.y - 3, 4, 0, Math.PI * 2);
      ctx.arc(MOON.x - 5, MOON.y + 5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}
function drawFarSea(cx) {
  const f = 0.15;
  ctx.setTransform(DPR * S, 0, 0, DPR * S, -cx * f * S * DPR, OY * DPR);
  const lo = cx * f - 40,
    hi = cx * f + VW + 40;
  ctx.fillStyle = skyC([47, 126, 124], [26, 76, 82], [96, 170, 172]);
  ctx.fillRect(lo, HZ, hi - lo, WH - HZ + 40);
  ctx.fillStyle = K;
  cutList(farWaves, lo, hi, 0);
  ctx.lineJoin = "round";
  // 유달산: 납작한 색면에 굵은 윤곽선과 먹 결
  if (lo < 340) {
    ctx.beginPath();
    ctx.moveTo(yudal[0][0], yudal[0][1]);
    for (const q of yudal) ctx.lineTo(q[0], q[1]);
    ctx.closePath();
    ctx.fillStyle = skyC([30, 61, 64], [16, 38, 44], [60, 104, 108]);
    ctx.fill();
    ctx.strokeStyle = K;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = K;
    cutList(yudalCuts, lo, hi, 0);
    ctx.restore();
  }
  for (const it of islands) {
    if (it[1] < lo || it[0] > hi) continue;
    ctx.beginPath();
    ctx.moveTo(it[0], HZ + 0.5);
    ctx.quadraticCurveTo((it[0] + it[1]) / 2, HZ - it[2] * 2, it[1], HZ + 0.5);
    ctx.closePath();
    ctx.fillStyle = skyC([36, 72, 74], [18, 44, 50], [70, 116, 118]);
    ctx.fill();
    ctx.strokeStyle = K;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // 유달산 위를 도는 세 마리 학
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const a = time * 0.25 + i * 2.1,
      x = 135 + Math.cos(a) * 48,
      y = 58 + Math.sin(a) * 12 + i * 3,
      d = Math.sin(a) > 0 ? 1 : -1,
      fl = Math.sin(time * 3.2 + i) * 3;
    if (x < lo || x > hi) continue;
    for (const [c, w] of [
      [K, 2.6],
      [LT, 1.2],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - fl);
      ctx.quadraticCurveTo(x - 3, y - 2, x, y);
      ctx.quadraticCurveTo(x + 3, y - 2, x + 7, y - fl);
      ctx.stroke();
    }
    ctx.strokeStyle = K;
    ctx.lineWidth = 0.8;
    seg(x, y, x - d * 6, y + 0.6);
    seg(x, y, x + d * 4, y - 0.8);
  }
  // 목포대교
  ctx.strokeStyle = K;
  ctx.fillStyle = K;
  const dk = HZ - 30,
    t1 = 640,
    t2 = 900,
    th = HZ - 122;
  ctx.fillRect(420, dk, 640, 3.2);
  for (let x = 440; x < 1050; x += 60) ctx.fillRect(x, dk + 3, 2.4, HZ - dk - 3);
  for (const t of [t1, t2]) {
    ctx.beginPath();
    ctx.moveTo(t - 9, HZ);
    ctx.lineTo(t - 2, th);
    ctx.lineTo(t + 2, th);
    ctx.lineTo(t + 9, HZ);
    ctx.lineTo(t + 5, HZ);
    ctx.lineTo(t, th + 30);
    ctx.lineTo(t - 5, HZ);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 0.55;
    for (let k = 1; k <= 7; k++) {
      seg(t, th + 4, t - k * 16, dk);
      seg(t, th + 4, t + k * 16, dk);
    }
  }
}
function drawMidSea(cx) {
  const f = 0.45;
  ctx.setTransform(DPR * S, 0, 0, DPR * S, -cx * f * S * DPR, OY * DPR);
  const lo = cx * f - 100,
    hi = cx * f + VW + 100,
    WL = 262;
  ctx.fillStyle = skyC([31, 95, 96], [17, 56, 62], [70, 140, 144]);
  ctx.fillRect(lo, WL, hi - lo, WH - WL + 40);
  ctx.strokeStyle = K;
  ctx.lineWidth = 1.6;
  seg(lo, WL, hi, WL);
  ctx.fillStyle = K;
  cutList(midWaves, lo, hi, 2);
  for (const q of foams) {
    if (q[0] < lo - 40 || q[0] > hi) continue;
    const x = q[0] + Math.sin(time * 0.6 + q[1]) * 2,
      y = q[1],
      l = q[2];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + l * 0.3, y - 4, x + l * 0.6, y - 1);
    ctx.quadraticCurveTo(x + l * 0.85, y - 3.4, x + l, y);
    ctx.quadraticCurveTo(x + l * 0.5, y + 1.8, x, y);
    ctx.fillStyle = LT;
    ctx.fill();
    ctx.strokeStyle = K;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.lineCap = "round";
  for (const b of boats) {
    if (b.x < lo - 100 || b.x > hi) continue;
    const y = WL + Math.sin(time * 0.9 + b.ph) * 1.2;
    const cw = b.l * 0.28,
      cxb = b.x + b.l * (0.25 + b.c * 0.3);
    ctx.lineJoin = "round";
    ctx.strokeStyle = K;
    ctx.lineWidth = 1.6;
    ctx.fillStyle = "#c9b48c";
    ctx.beginPath();
    ctx.rect(cxb, y - b.h - 11, cw, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = b.c > 0.5 ? C_HULL : "#b8553a";
    ctx.beginPath();
    ctx.moveTo(b.x, y - b.h);
    ctx.lineTo(b.x + b.l, y - b.h - 3);
    ctx.lineTo(b.x + b.l - 8, y + 2);
    ctx.lineTo(b.x + 6, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = K;
    ctx.lineWidth = 1.2;
    seg(cxb + cw * 0.5, y - b.h - 11, cxb + cw * 0.5, y - b.h - 34);
    ctx.lineWidth = 0.6;
    seg(cxb + cw * 0.5, y - b.h - 30, b.x + 4, y - b.h);
    seg(cxb + cw * 0.5, y - b.h - 30, b.x + b.l - 4, y - b.h - 3);
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    gouge(b.x + 4, y - b.h + 2, b.x + b.l - 6, y - b.h - 0.6, 0.7);
    gouge(b.x + 10, y - b.h + 6, b.x + b.l - 14, y - b.h + 4, 0.45);
    ctx.fill();
    ctx.fillRect(cxb + 2, y - b.h - 8, 3, 3);
    ctx.fillRect(cxb + cw - 5, y - b.h - 8, 3, 3);
  }
  ctx.strokeStyle = K;
  ctx.lineWidth = 2;
  for (let x = 300; x < 440; x += 18) {
    if (x < lo || x > hi) continue;
    seg(x, WL + 18, x, WL - 26);
  }
  for (let x = 1180; x < 1360; x += 18) {
    if (x < lo || x > hi) continue;
    seg(x, WL + 18, x, WL - 22);
  }
  ctx.lineWidth = 0.6;
  for (const [a, b] of [
    [300, 440],
    [1180, 1360],
  ])
    if (b > lo && a < hi) {
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        for (let x = a; x < b - 17; x += 18) {
          ctx.moveTo(x, WL - 20 + k * 8);
          ctx.lineTo(x + 18, WL - 12 + k * 8);
          ctx.moveTo(x, WL - 12 + k * 8);
          ctx.lineTo(x + 18, WL - 20 + k * 8);
        }
        ctx.stroke();
      }
    }
  // 먼 갯등을 같은 쪽으로 걷는 다른 아이들: 저마다 등불을 들었다. 하나는 누워 있고 등불만 곁에 서 있다.
  if (hi > 1420) {
    ctx.fillStyle = C_GROUND2;
    ctx.strokeStyle = K;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(1440, WL + 4);
    ctx.quadraticCurveTo(1800, WL - 6, 2180, WL + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    for (let x = 1470; x < 2150; x += 46) gouge(x, WL + 1.5, x + 22, WL + 1.2, 0.4);
    ctx.fill();
    const gy = (x) => WL - 1.2 - 3.4 * (1 - ((x - 1810) / 370) ** 2);
    ctx.save();
    ctx.translate(FARBODY, gy(FARBODY) + 0.6);
    ctx.scale(0.5, 0.5);
    drawBody({ x: -14, y: -14, w: 28, h: 14, face: 1 });
    drawLantern(16, -12);
    ctx.restore();
    for (const k of FARKIDS) {
      const x = farKidX(k);
      ctx.save();
      ctx.translate(x, gy(x) + 0.6);
      ctx.scale(0.5, 0.5);
      drawChild(0, 0, 1, time * 0.45 + k.ph, true, false, true, 1);
      drawLantern(5, -15);
      ctx.restore();
    }
    ctx.lineCap = "round";
  }
  for (const g of gulls) {
    const span = 1600,
      x = lo + ((g.x + time * g.v) % span),
      y = g.y + Math.sin(time * 0.7 + g.ph) * 6,
      fl = Math.sin(time * 6 + g.ph) * 3;
    for (const [c, w] of [
      [K, 3],
      [LT, 1.5],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - fl);
      ctx.quadraticCurveTo(x - 3, y - 3, x, y);
      ctx.quadraticCurveTo(x + 3, y - 3, x + 7, y - fl);
      ctx.stroke();
    }
  }
}
const CH_INK = C_JACKET,
  CH_EDGE = K,
  TOWEL = "#f3efe2";
function jacketPath(lean) {
  ctx.beginPath();
  ctx.moveTo(-4.4 + lean, -18.6);
  ctx.quadraticCurveTo(lean, -20.4, 4.6 + lean, -18.6);
  ctx.quadraticCurveTo(5.9 + lean * 0.4, -13, 5.3, -9.2);
  ctx.quadraticCurveTo(0, -8.2, -5.1, -9.4);
  ctx.quadraticCurveTo(-5.9 + lean * 0.4, -13, -4.4 + lean, -18.6);
  ctx.closePath();
}
function headPath(lean) {
  ctx.beginPath();
  ctx.arc(0.8 + lean, -22.6, 4, 0, Math.PI * 2);
}
function towelPath(lean, fl) {
  ctx.beginPath();
  ctx.moveTo(-3.6 + lean, -23);
  ctx.quadraticCurveTo(-3.4 + lean, -27.8, 1 + lean, -27.6);
  ctx.quadraticCurveTo(5.2 + lean, -27.4, 5 + lean, -23.6);
  ctx.quadraticCurveTo(1 + lean, -25, -3.6 + lean, -23);
  ctx.closePath();
  // 뒤로 늘어진 수건 끝 (걸으면 나부낀다)
  ctx.moveTo(-3.4 + lean, -24.2);
  ctx.quadraticCurveTo(-6 + lean, -24.4 - fl * 0.6, -7.6 + lean, -22.6 - fl);
  ctx.lineTo(-6.6 + lean, -21.4 - fl * 0.8);
  ctx.quadraticCurveTo(-5 + lean, -22.4, -3.4 + lean, -23);
  ctx.closePath();
}
function childLimbs(lean, sw, air, armOut, w) {
  ctx.lineWidth = 2.2 + w;
  ctx.beginPath();
  if (air) {
    ctx.moveTo(-1.8, -9.4);
    ctx.quadraticCurveTo(-4.2, -6, -3.4, -2.4);
    ctx.moveTo(2, -9.4);
    ctx.quadraticCurveTo(4.4, -5, 4.2, -1.6);
  } else {
    ctx.moveTo(-1.8, -9.4);
    ctx.quadraticCurveTo(-1.9 + sw * 2.2, -5, -2.2 + sw * 4, -0.3);
    ctx.moveTo(2, -9.4);
    ctx.quadraticCurveTo(2.1 - sw * 2.2, -5, 2.4 - sw * 4, -0.3);
  }
  ctx.stroke();
  ctx.lineWidth = 1.6 + w;
  ctx.beginPath();
  if (armOut) {
    ctx.moveTo(lean + 2.8, -17.2);
    ctx.quadraticCurveTo(lean + 6, -15.4, lean + 7.4, -12.6);
  } else {
    ctx.moveTo(lean + 2, -17.2);
    ctx.quadraticCurveTo(lean + 2.6 - sw * 1.6, -14, lean + 2 - sw * 3, -10.6);
  }
  ctx.moveTo(lean - 2, -17.2);
  ctx.quadraticCurveTo(lean - 2.4 + sw * 1.6, -14, lean - 2 + sw * 3, -10.6);
  ctx.stroke();
}
function drawChild(x, y, face, walkT, moving, air, armOut, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const sw = moving && !air ? Math.sin(walkT * 15) : 0,
    fl = (moving || air ? 1.2 : 0.3) * Math.sin(time * 9 + walkT * 3) + (moving ? 1 : 0);
  ctx.strokeStyle = K;
  ctx.lineWidth = 1.9;
  jacketPath(lean);
  ctx.stroke();
  headPath(lean);
  ctx.stroke();
  childLimbs(lean, sw, air, armOut, 1.9);
  ctx.strokeStyle = C_LEG;
  childLimbs(lean, sw, air, armOut, 0);
  ctx.fillStyle = C_JACKET;
  jacketPath(lean);
  ctx.fill();
  ctx.fillStyle = C_SKIN;
  headPath(lean);
  ctx.fill();
  ctx.fillStyle = K;
  ctx.beginPath();
  ctx.arc(3.3 + lean, -22.9, 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = K;
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(-0.2 + lean, -18.6);
  ctx.quadraticCurveTo(lean * 0.5, -14, 0, -9.2);
  ctx.stroke();
  if (drawAge < 2) {
    ctx.fillStyle = TOWEL;
    ctx.strokeStyle = K;
    ctx.lineWidth = 0.7;
    towelPath(lean, fl);
    ctx.fill();
    ctx.stroke();
  } else {
    for (const f of air
      ? [
          [-3.4, -2.4],
          [4.2, -1.6],
        ]
      : [
          [-2.2 + sw * 4, -0.3],
          [2.4 - sw * 4, -0.3],
        ]) {
      const bp = () => {
        ctx.beginPath();
        ctx.moveTo(f[0] - 1.7, f[1] - 5);
        ctx.lineTo(f[0] + 1.7, f[1] - 5);
        ctx.lineTo(f[0] + 1.7, f[1] - 1.6);
        ctx.quadraticCurveTo(f[0] + 3.8, f[1] - 1.4, f[0] + 3.8, f[1] + 0.4);
        ctx.lineTo(f[0] - 1.7, f[1] + 0.4);
        ctx.closePath();
      };
      ctx.strokeStyle = K;
      ctx.lineWidth = 1.5;
      bp();
      ctx.stroke();
      ctx.fillStyle = "#2a2a2a";
      bp();
      ctx.fill();
      ctx.strokeStyle = "#8a8a84";
      ctx.lineWidth = 0.5;
      seg(f[0] - 1.5, f[1] - 4, f[0] + 1.5, f[1] - 4);
    }
  }
  ctx.restore();
}
function bodyPath() {
  ctx.beginPath();
  ctx.moveTo(-8.8, -3);
  ctx.bezierCurveTo(-9.4, -9.4, -5, -10.6, -0.4, -10.2);
  ctx.bezierCurveTo(3.6, -10, 6.4, -8.8, 8.4, -6.6);
  ctx.quadraticCurveTo(12.6, -6.2, 14.2, -3.6);
  ctx.quadraticCurveTo(14, -1.6, 11.6, -1.8);
  ctx.quadraticCurveTo(8.6, -2.6, 6.4, -2.2);
  ctx.quadraticCurveTo(-1, -0.4, -8.8, -3);
  ctx.closePath();
}
function drawBody(o) {
  ctx.save();
  ctx.translate(o.x + o.w / 2, o.y + o.h);
  ctx.scale(o.face || 1, 1);
  {
    const k = AGESC[(o.wt || 1) - 1] || 1;
    ctx.scale(k, k);
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = K;
  ctx.lineWidth = 1.9;
  bodyPath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-11.2, -4.6, 3.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = C_JACKET;
  bodyPath();
  ctx.fill();
  ctx.fillStyle = C_SKIN;
  ctx.beginPath();
  ctx.arc(-11.2, -4.6, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = K;
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(-6, -6.4);
  ctx.quadraticCurveTo(0, -7.6, 6, -5);
  ctx.stroke();
  // 머리에 감긴 흰 수건, 끝이 땅에 늘어졌다
  if ((o.wt || 1) < 3) {
    ctx.fillStyle = TOWEL;
    ctx.strokeStyle = K;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-9.2, -7.4);
    ctx.quadraticCurveTo(-12.4, -9.6, -14.8, -6.4);
    ctx.quadraticCurveTo(-12.6, -6.8, -9.6, -5.4);
    ctx.closePath();
    ctx.moveTo(-14.4, -5.8);
    ctx.quadraticCurveTo(-16.6, -3.2, -17.8, -0.4);
    ctx.lineTo(-16.4, -0.2);
    ctx.quadraticCurveTo(-15.4, -2.6, -13.4, -4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (o.bloody) {
    const r = rng(o.seed | 0);
    ctx.strokeStyle = CH_INK;
    ctx.fillStyle = CH_INK;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const x = -8 + r() * 18,
        L = (2 + r() * 7) * o.bt;
      seg(x, -1, x, L);
      ctx.beginPath();
      ctx.arc(x, L, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
function drawLantern(x, y) {
  ctx.fillStyle = ctx.strokeStyle = PAPER;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x + 4, y + 2.5, 3, Math.PI, 0);
  ctx.stroke();
  ctx.fillRect(x - 1, y + 1.5, 10, 11.5);
  ctx.strokeStyle = ctx.fillStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x + 4, y + 2.5, 3, Math.PI, 0);
  ctx.stroke();
  ctx.fillRect(x, y + 2.5, 8, 9.5);
  ctx.fillStyle = AMBER;
  ctx.fillRect(x + 1.6, y + 4.4, 4.8, 5.6);
  ctx.fillStyle = INK;
  ctx.fillRect(x + 3.6, y + 4.4, 0.8, 5.6);
}
/* 그물 그리기 */
function drawNetBag(x, y, r) {
  ctx.fillStyle = ctx.strokeStyle = PAPER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 0.5;
  for (let k = -2; k <= 2; k++) {
    seg(x + k * r * 0.25, y - r * 0.9, x + k * r * 0.32, y + r * 0.9);
  }
  seg(x - r * 0.7, y, x + r * 0.7, y);
}
function drawNetDome(x, y, r) {
  const top = y - r * 0.75;
  for (const [col, w] of [
    [PAPER, 1.8],
    [INK, 0.7],
  ]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    for (let k = 0; k <= 8; k++) {
      const a = k / 8,
        bx = x - r + a * 2 * r;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.quadraticCurveTo(x + (bx - x) * 0.6, top + (y - top) * 0.3, bx, y);
      ctx.stroke();
    }
    for (let j = 1; j <= 3; j++) {
      const f = j / 3.4,
        yy = top + (y - top) * f * f * 1.1;
      ctx.beginPath();
      ctx.ellipse(x, yy, r * f, 1.5 + f * 2, 0, 0, Math.PI);
      ctx.stroke();
    }
  }
  ctx.fillStyle = INK;
  for (let k = 0; k <= 10; k++) {
    const bx = x - r + (k / 10) * 2 * r;
    ctx.beginPath();
    ctx.arc(bx, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawNetHang(r) {
  for (const [col, w] of [
    [PAPER, 1.8],
    [INK, 0.7],
  ]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let y = r.y; y < r.y + r.h; y += 8) {
      const s = Math.sin(y * 0.2 + time) * 0.8;
      ctx.moveTo(r.x + s, y);
      ctx.lineTo(r.x + r.w + s, y + 8);
      ctx.moveTo(r.x + r.w + s, y);
      ctx.lineTo(r.x + s, y + 8);
    }
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x, r.y + r.h);
    ctx.moveTo(r.x + r.w, r.y);
    ctx.lineTo(r.x + r.w, r.y + r.h);
    ctx.stroke();
  }
}
function haloFill(path, ext, col) {
  ctx.fillStyle = ctx.strokeStyle = K;
  ctx.lineWidth = Math.max(1.8, ext * 1.15);
  ctx.lineJoin = "round";
  path();
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = ctx.strokeStyle = col || INK;
  path();
  ctx.fill();
}

/* 색판: 해 질 녘에서 밤으로, 등불이 지나간 길엔 색이 남고, 등대에 불이 켜지면 새벽 */
function dawnK() {
  return dawn;
}
function colorAt(x) {
  const b = Math.floor(x / 8),
    t = b >= 0 && b < trail.length ? trail[b] : 0;
  return Math.max(clamp(1 - (x - 600) / 2000, 0.06, 1), t * 0.9, dawnK());
}
function mixC(a, b, k) {
  return (
    "rgb(" + Math.round(a[0] + (b[0] - a[0]) * k) + "," + Math.round(a[1] + (b[1] - a[1]) * k) + "," + Math.round(a[2] + (b[2] - a[2]) * k) + ")"
  );
}
function skyColorAt(x) {
  return Math.max(clamp(1 - (x - 600) / 2000, 0.06, 1), dawn);
}
function drawPlates(lo, hi, cx, sy) {
  const dk = dawnK(),
    g = pctx,
    span = hi - lo;
  const holes = () => {
    for (const s of statics) {
      if (s.h >= 700 || s.hidden || s.prop || s.x > hi || s.x + s.w < lo) continue;
      g.rect(s.x, s.y, s.w, s.h);
    }
  };
  const pass = (paint, fn) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.clearRect(0, 0, plateCv.width, plateCv.height);
    g.setTransform(DPR * S, 0, 0, DPR * S, -cx * S * DPR, (OY + sy * S) * DPR);
    paint();
    // 어디에 얼마나 색이 남았는지로 판을 깎아 낸다
    const mg = g.createLinearGradient(lo, 0, hi, 0);
    for (let x = lo; x <= hi; x += 12) mg.addColorStop(Math.min(1, (x - lo) / span), "rgba(0,0,0," + fn(x).toFixed(3) + ")");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = mg;
    g.fillRect(lo, -120, span, 640);
    g.globalCompositeOperation = "source-over";
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(plateCv, 0, 0);
    ctx.restore();
  };
  // 하늘판: 해 질 녘에서 밤으로 (하늘은 시간만 따른다)
  pass(() => {
    const skyG = g.createLinearGradient(0, 0, 0, HZ);
    skyG.addColorStop(0, mixC([66, 80, 130], [150, 186, 216], dk));
    skyG.addColorStop(0.6, mixC([206, 102, 66], [238, 204, 176], dk));
    skyG.addColorStop(1, mixC([238, 166, 80], [248, 228, 172], dk));
    g.save();
    g.beginPath();
    g.rect(lo, -60, hi - lo, HZ + 60);
    holes();
    g.clip("evenodd");
    g.fillStyle = skyG;
    g.fillRect(lo, -60, hi - lo, HZ + 60);
    g.restore();
  }, skyColorAt);
  // 바다판과 땅판: 등불이 지나간 길엔 색이 남는다
  pass(() => {
    g.save();
    g.beginPath();
    g.rect(lo, HZ, hi - lo, WH - HZ + 80);
    holes();
    g.clip("evenodd");
    g.fillStyle = mixC([84, 126, 168], [136, 186, 210], dk);
    g.fillRect(lo, HZ, hi - lo, WH - HZ + 80);
    g.restore();
    for (const s of statics) {
      if (s.h >= 700 || s.hidden || s.prop || s.x > hi || s.x + s.w < lo) continue;
      g.fillStyle = s.rock ? mixC([150, 150, 142], [190, 190, 180], dk) : mixC([210, 148, 80], [228, 190, 130], dk);
      g.fillRect(s.x, s.y, s.w, Math.min(s.h, 440 - s.y));
    }
  }, colorAt);
}
/* 바위: 모서리를 깎고 윗면을 울퉁불퉁하게 */
function rockPath(s) {
  const r = rng((s.x * 7 + s.y) | 0),
    b = s.y + Math.min(s.h, 200);
  ctx.moveTo(s.x - 1, b);
  ctx.lineTo(s.x - 0.5, s.y + 7 + r() * 3);
  ctx.lineTo(s.x + 3 + r() * 3, s.y + 1.2);
  for (let x = s.x + 10; x < s.x + s.w - 9; x += 8 + r() * 8) ctx.lineTo(x, s.y + r() * 2.2);
  ctx.lineTo(s.x + s.w - 4 - r() * 3, s.y + 1);
  ctx.lineTo(s.x + s.w + 0.5, s.y + 6 + r() * 4);
  ctx.lineTo(s.x + s.w + 1, b);
  ctx.closePath();
}
/* 1장의 소품들 */
function drawStake(x) {
  ctx.lineCap = "butt";
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 5.6;
  seg(x, 301, x, 247);
  ctx.strokeStyle = C_WOOD;
  ctx.lineWidth = 3.4;
  seg(x, 301, x, 248);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 0.7;
  seg(x - 1, 258, x - 1, 268);
  ctx.beginPath();
  ctx.ellipse(x, 262, 3.2, 1.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = K;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x + 2, 262);
  ctx.quadraticCurveTo(x + 9, 270 + Math.sin(time * 1.3) * 1.5, x + 6, 290);
  ctx.stroke();
}
function drawMud(m) {
  const w = m.w,
    deep = swal(m);
  ctx.fillStyle = C_MUD;
  ctx.fillRect(m.x, MUD_TOP, w, 140);
  ctx.fillStyle = deep ? "#2c3a3c" : "#3a332c";
  ctx.fillRect(m.x, MUD_TOP, w, 5);
  ctx.fillStyle = "#5d6a66";
  ctx.beginPath();
  if (deep) {
    for (let i = 0; i < Math.floor(w / 11); i++) {
      const x = m.x + 4 + ((i * 41.3) % (w - 30)),
        y = MUD_TOP + 9 + ((i * 7) % 40),
        q = Math.sin(time * 0.8 + i) * 2;
      gouge(x + q, y, x + 18 + q, y + 0.6, 1);
    }
  } else {
    for (let i = 0; i < Math.floor(w / 9); i++) {
      const x = m.x + 5 + ((i * 37.7) % (w - 14)),
        y = MUD_TOP + 9 + ((i * 13) % 44),
        q = Math.sin(time * 1.4 + i) * 1.6;
      gouge(x + q, y, x + 9 + q, y + 0.6, 0.9);
    }
  }
  ctx.fill();
  ctx.strokeStyle = K;
  ctx.lineWidth = 0.9;
  for (let i = 0; i < Math.floor(w / 26); i++) {
    const x = m.x + 12 + i * 25,
      ph = (time * 0.6 + i * 0.37) % 1;
    ctx.beginPath();
    ctx.arc(x, MUD_TOP + 1, 0.8 + ph * 2.4, Math.PI, 0);
    ctx.stroke();
  }
  ctx.lineWidth = 1.8;
  ctx.setLineDash(deep ? [9, 3] : [5, 4]);
  seg(m.x, MUD_TOP + 0.7, m.x + w, MUD_TOP + 0.7);
  ctx.setLineDash([]);
  if (m.holes)
    for (const h of m.holes.concat(m.decoys || [])) {
      ctx.fillStyle = "#5d6a66";
      ctx.beginPath();
      ctx.ellipse(h, MUD_TOP + 1.5, 4.4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = K;
      ctx.beginPath();
      ctx.ellipse(h, MUD_TOP + 1.7, 2.8, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
}
function drawOysters() {
  for (const s of shells) {
    const [x, w, h, r] = s;
    haloFill(() => {
      ctx.beginPath();
      ctx.moveTo(x, 300.5);
      ctx.lineTo(x + w * 0.3, 300 - h * 0.6);
      ctx.lineTo(x + w * 0.5, 300 - h);
      ctx.lineTo(x + w * 0.75, 300 - h * 0.5);
      ctx.lineTo(x + w, 300.5);
      ctx.closePath();
    }, 1.2);
    if (r > 0.4) {
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 0.5;
      seg(x + w * 0.45, 300 - h * 0.8, x + w * 0.6, 300 - h * 0.2);
    }
  }
}
function drawBuoy() {
  const x = BUOY.x,
    y = MUD_TOP + 1;
  haloFill(
    () => {
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 7.5, -0.35, Math.PI, Math.PI * 2.02);
      ctx.closePath();
      ctx.rect(x - 6, y - 12, 2, 6);
    },
    1.8,
    C_ORANGE,
  );
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(x + 1, y - 3.6, 2.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 1.4, y - 3.4);
  ctx.lineTo(x + 1, y - 5.2);
  ctx.lineTo(x + 3.4, y - 3.4);
  ctx.stroke();
}
function drawFather() {
  const x = FATHER.x,
    y = 300;
  // 그물을 덮어쓴 둔덕 (사람 모양인지 알아보기 어렵게)
  const mound = () => {
    ctx.beginPath();
    ctx.moveTo(x - 48, y + 0.5);
    ctx.quadraticCurveTo(x - 40, y - 14, x - 18, y - 15);
    ctx.quadraticCurveTo(x + 6, y - 19, x + 22, y - 12);
    ctx.quadraticCurveTo(x + 40, y - 9, x + 50, y + 0.5);
    ctx.closePath();
  };
  haloFill(mound, 2, "#2b2b2a");
  ctx.save();
  mound();
  ctx.clip();
  ctx.strokeStyle = "#8f8f88";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let i = -60; i < 70; i += 7) {
    ctx.moveTo(x + i, y + 2);
    ctx.lineTo(x + i + 18, y - 22);
    ctx.moveTo(x + i, y + 2);
    ctx.lineTo(x + i - 18, y - 22);
  }
  ctx.stroke();
  ctx.restore();
  for (let i = -40; i < 46; i += 11) {
    ctx.fillStyle = K;
    ctx.beginPath();
    ctx.arc(x + i, y - 1.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d98a3c";
    ctx.beginPath();
    ctx.arc(x + i, y - 1.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 그물 밖으로 나온 팔과 손
  ctx.lineCap = "round";
  for (const [c, w] of [
    [K, 4.6],
    [C_JACKET, 2.6],
  ]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x + 36, y - 7);
    ctx.quadraticCurveTo(x + 48, y - 10, x + 58, y - 12);
    ctx.stroke();
  }
  ctx.fillStyle = K;
  ctx.beginPath();
  ctx.arc(x + 59, y - 12, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C_SKIN;
  ctx.beginPath();
  ctx.arc(x + 59, y - 12, 2.3, 0, Math.PI * 2);
  ctx.fill();
  if (!lantern.inHand) {
    ctx.strokeStyle = K;
    ctx.lineWidth = 1.1;
    seg(x + 60, y - 13, x + 63, y - 15);
    seg(x + 60, y - 11.5, x + 63.5, y - 11);
  }
}
/* 넋: 한지를 오려 만든 흰 새 */
function drawSpirit(x, y, a, fly, moving) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const Wt = "#f6f0e0",
    sw = moving && !fly ? Math.sin(time * 8) * 3 : 0,
    fl = Math.sin(time * 10),
    hx = fly ? 17 : 9.5,
    hy = fly ? -21 : -31;
  const lines = () => {
    ctx.beginPath();
    if (fly) {
      ctx.moveTo(-6, -15);
      ctx.lineTo(-18, -12.5);
      ctx.moveTo(-6, -14);
      ctx.lineTo(-17, -10.5);
    } else {
      ctx.moveTo(-1, -12);
      ctx.lineTo(-1 + sw, 0);
      ctx.moveTo(2, -12);
      ctx.lineTo(2 - sw, 0);
    }
    ctx.moveTo(6, -17.5);
    ctx.quadraticCurveTo(fly ? 12 : 11, fly ? -19 : -22, hx - 1, hy + 1.5);
    ctx.moveTo(hx + 1.5, hy);
    ctx.lineTo(hx + 8, hy + 0.8);
    ctx.stroke();
  };
  const body = () => {
    ctx.beginPath();
    ctx.ellipse(0, -16, 8.5, 5, -0.15, 0, Math.PI * 2);
    ctx.moveTo(-6, -19.5);
    ctx.lineTo(-14.5, -14.5);
    ctx.lineTo(-6, -12.5);
    ctx.closePath();
    ctx.moveTo(hx + 2.5, hy);
    ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
    if (fly) {
      ctx.moveTo(-6, -17);
      ctx.lineTo(-3 - fl * 2, -18 - 15 * fl);
      ctx.lineTo(5, -17);
      ctx.closePath();
    }
  };
  ctx.strokeStyle = K;
  ctx.lineWidth = 3.6;
  lines();
  ctx.lineWidth = 2.4;
  body();
  ctx.stroke();
  ctx.strokeStyle = Wt;
  ctx.lineWidth = 1.5;
  lines();
  ctx.fillStyle = Wt;
  body();
  ctx.fill();
  ctx.strokeStyle = K;
  ctx.lineWidth = 0.6;
  seg(-3, -15, 3, -13.6);
  seg(-5, -17.5, -12, -14.6);
  ctx.fillStyle = K;
  ctx.beginPath();
  ctx.arc(hx + 0.7, hy - 0.4, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
/* 도깨비불: 일렁이는 푸른 불. 아이 쪽을 본다. */
function drawWisp(x, y, a, look) {
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.translate(x, y - 14);
  ctx.lineJoin = "round";
  const f1 = Math.sin(time * 11) * 2.2,
    f2 = Math.sin(time * 17) * 1.4;
  const flame = (k) => {
    ctx.beginPath();
    ctx.moveTo(-7 * k, 2);
    ctx.bezierCurveTo(-9 * k, -6 * k, (-3 + f2) * k, -9 * k, (-look * 4 + f1) * k, -21 * k);
    ctx.bezierCurveTo((2 + f2) * k, -11 * k, 9 * k, -6 * k, 7 * k, 2);
    ctx.bezierCurveTo(6 * k, 8 * k, -6 * k, 8 * k, -7 * k, 2);
    ctx.closePath();
  };
  ctx.strokeStyle = K;
  ctx.lineWidth = 2.4;
  flame(1);
  ctx.stroke();
  ctx.fillStyle = "#e6f3ee";
  flame(1);
  ctx.fill();
  ctx.strokeStyle = K;
  ctx.lineWidth = 0.7;
  ctx.save();
  ctx.translate(0, 1.5);
  flame(0.55);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = K;
  ctx.beginPath();
  ctx.arc(look * 2.4 - 1.7, 0.6, 0.95, 0, Math.PI * 2);
  ctx.arc(look * 2.4 + 1.7, 0.6, 0.95, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const ph = (time * 0.9 + i * 0.37) % 1,
      sx2 = -look * (6 + ph * 14) + Math.sin(time * 5 + i) * 2,
      sy2 = -10 - ph * 22,
      r = 1.6 * (1 - ph);
    ctx.fillStyle = K;
    ctx.beginPath();
    ctx.arc(sx2, sy2, r + 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e6f3ee";
    ctx.beginPath();
    ctx.arc(sx2, sy2, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawFish(x, y, hop) {
  y -= hop > 0 ? Math.sin((hop / 0.35) * Math.PI) * 5 : 0;
  haloFill(() => {
    ctx.beginPath();
    ctx.ellipse(x, y - 2.2, 5.2, 2.2, 0, 0, Math.PI * 2);
    ctx.moveTo(x - 5, y - 2.2);
    ctx.lineTo(x - 9, y - 4.4);
    ctx.lineTo(x - 8.4, y);
    ctx.closePath();
    ctx.arc(x + 3, y - 4.6, 1.4, 0, Math.PI * 2);
    ctx.arc(x + 4.8, y - 4.4, 1.3, 0, Math.PI * 2);
  }, 1.4);
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(x + 3.2, y - 4.9, 0.5, 0, Math.PI * 2);
  ctx.arc(x + 5, y - 4.7, 0.5, 0, Math.PI * 2);
  ctx.fill();
}
function drawHole(x) {
  ctx.fillStyle = K;
  ctx.beginPath();
  ctx.ellipse(x, 300.6, 3, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
}
/* 갓바위: 삿갓을 쓴 아버지 바위와 고개 숙인 아들 바위 */
function drawGatbawi() {
  for (const g of GATBAWI) {
    const x = g.x,
      top = 300 - g.h,
      lean = g.tilt * 18;
    haloFill(() => {
      ctx.beginPath();
      ctx.moveTo(x - g.w * 0.62, 330);
      ctx.lineTo(x - g.w * 0.5, 300 - g.h * 0.4);
      ctx.quadraticCurveTo(x - g.w * 0.55 + lean * 0.3, top + 14, x - g.w * 0.3 + lean, top + 8);
      ctx.lineTo(x + g.w * 0.35 + lean, top + 10);
      ctx.quadraticCurveTo(x + g.w * 0.55 + lean * 0.4, top + 20, x + g.w * 0.5, 300 - g.h * 0.45);
      ctx.lineTo(x + g.w * 0.65, 330);
      ctx.closePath();
      // 갓
      ctx.moveTo(x - g.w * 0.85 + lean, top + 9 + g.tilt * 6);
      ctx.quadraticCurveTo(x + lean * 0.9, top - 3, x + g.w * 0.85 + lean, top + 9 - g.tilt * 4);
      ctx.quadraticCurveTo(x + lean, top + 5, x - g.w * 0.85 + lean, top + 9 + g.tilt * 6);
      ctx.moveTo(x - g.w * 0.3 + lean, top + 5);
      ctx.quadraticCurveTo(x + lean, top - 6, x + g.w * 0.3 + lean, top + 5);
    }, 2.2);
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    const r = rng(g.x | 0);
    for (let i = 0; i < 9; i++) {
      const yy = top + 16 + r() * (g.h - 10),
        xx = x + (r() - 0.5) * g.w * 0.6;
      gouge(xx, yy, xx + 3 + r() * 6, yy + (r() - 0.5) * 2, 0.45);
    }
    for (let i = 0; i < 4; i++) {
      const yy = top + 20 + i * g.h * 0.18;
      gouge(x + g.w * 0.42, yy, x + g.w * 0.45, yy + 8, 0.5);
    }
    ctx.fill();
  }
}
function drawRoom(a, t) {
  const u = Math.min(W / 250, H / 140),
    ox = W / 2 - 100 * u,
    oy = H / 2 - 55 * u,
    k = Math.sin(t * 5.5) * Math.max(0, 1 - t * 0.75);
  ctx.save();
  ctx.setTransform(DPR * u, 0, 0, DPR * u, ox * DPR, oy * DPR);
  ctx.globalAlpha = a;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = C_WOOD;
  ctx.strokeStyle = K;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(2, 4);
  ctx.lineTo(197, 1);
  ctx.lineTo(199, 107);
  ctx.lineTo(1, 109);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.clip();
  // 벽과 창 (창밖엔 같은 달)
  ctx.fillStyle = "#27494a";
  ctx.fillRect(0, 0, 200, 80);
  ctx.fillStyle = K;
  ctx.fillRect(0, 79, 200, 1.6);
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  {
    const r = rng(71);
    for (let y = 6; y < 78; y += 5) {
      let x = 4;
      while (x < 196) {
        const L = 10 + r() * 40;
        if (r() > 0.4) gouge(x, y, x + L, y, 0.5);
        x += L + 6;
      }
    }
  }
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.fillRect(128, 10, 50, 40);
  ctx.fillStyle = roomEmpty ? "rgb(240,196,128)" : "rgb(84,112,150)";
  ctx.fillRect(131, 13, 44, 34);
  ctx.fillStyle = "#e6ead8";
  ctx.beginPath();
  ctx.arc(163, 24, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = K;
  ctx.fillRect(152, 13, 2, 34);
  ctx.fillRect(131, 29, 44, 2);
  // 벽에 걸린 흰 수건
  ctx.fillStyle = K;
  ctx.fillRect(69, 22, 3, 3);
  if (!roomEmpty) {
    ctx.fillStyle = TOWEL;
    ctx.beginPath();
    ctx.moveTo(63, 25);
    ctx.lineTo(78, 25);
    ctx.lineTo(77, 52);
    ctx.quadraticCurveTo(71, 55, 64, 51);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = K;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.lineWidth = 0.5;
    seg(67, 30, 66.5, 49);
    seg(73, 29, 73.5, 50);
  }
  // 방바닥
  ctx.fillStyle = K;
  ctx.beginPath();
  for (let i = 0; i < 9; i++) gouge(8 + i * 22, 88 + (i % 3) * 7, 22 + i * 22, 88 + (i % 3) * 7, 0.5);
  ctx.fill();
  // 베개, 머리, 이불
  haloFill(
    () => {
      ctx.beginPath();
      ctx.ellipse(40, 97, 16, 5, 0, 0, Math.PI * 2);
    },
    1.6,
    LT,
  );
  if (roomEmpty) {
    haloFill(
      () => {
        ctx.beginPath();
        ctx.moveTo(60, 101);
        ctx.quadraticCurveTo(110, 94, 172, 101);
        ctx.closePath();
      },
      2,
      "#b8553a",
    );
    drawLantern(18, 84);
    ctx.restore();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(46 + k * 2.5, 89 - Math.abs(k) * 1.5);
  ctx.rotate(k * 0.25);
  haloFill(
    () => {
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.moveTo(-4, -6);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-2, -7.4);
      ctx.closePath();
    },
    1.8,
    C_SKIN,
  );
  ctx.restore();
  const quilt = () => {
    ctx.beginPath();
    ctx.moveTo(50, 101);
    ctx.quadraticCurveTo(62 + k * 7, 70 - k * 4, 102 + k * 9, 76 + k * 2);
    ctx.quadraticCurveTo(150, 80 - k * 3, 172, 101);
    ctx.closePath();
  };
  haloFill(quilt, 2, "#b8553a");
  ctx.save();
  quilt();
  ctx.clip();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let i = 40; i < 200; i += 11) {
    ctx.moveTo(i + k * 5, 104);
    ctx.lineTo(i + 16 + k * 5, 66);
    ctx.moveTo(i + k * 5, 104);
    ctx.lineTo(i - 16 + k * 5, 66);
  }
  ctx.stroke();
  ctx.restore();
  // 머리맡의 등불
  drawLantern(18, 84);
  ctx.restore();
  ctx.restore();
}
function drawWater(z, lv, rush) {
  ctx.fillStyle = "rgba(42,120,120,.74)";
  ctx.fillRect(z.x, lv, z.x2 - z.x, z.floor - lv);
  ctx.fillStyle = "rgba(20,70,76,.5)";
  ctx.fillRect(z.x, lv + 26, z.x2 - z.x, Math.max(0, z.floor - lv - 26));
  ctx.strokeStyle = K;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = z.x; x <= z.x2; x += 11) {
    const y = lv + Math.sin(time * 2 + x * 0.13) * 0.8;
    x === z.x ? ctx.moveTo(x, y) : ctx.lineTo(Math.min(x, z.x2), y);
  }
  ctx.stroke();
  for (let x = z.x + 14; x < z.x2 - 26; x += rush ? 46 : 74) {
    const o = Math.sin(time * 2 + x * 0.13) * 0.8,
      l = 14 + (x % 3) * 5,
      xx = x + Math.sin(time * (rush ? 3 : 0.9) + x) * 3;
    ctx.beginPath();
    ctx.moveTo(xx, lv + o);
    ctx.quadraticCurveTo(xx + l * 0.3, lv + o - 4.5, xx + l * 0.6, lv + o - 1.2);
    ctx.quadraticCurveTo(xx + l * 0.85, lv + o - 3.6, xx + l, lv + o);
    ctx.closePath();
    ctx.fillStyle = LT;
    ctx.fill();
    ctx.strokeStyle = K;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  ctx.fillStyle = K;
  ctx.beginPath();
  const sp = rush ? -60 : 6;
  for (let i = 0; i < Math.floor((z.x2 - z.x) / 14); i++) {
    const span = z.x2 - z.x - 10,
      x = z.x + ((((i * 53.3 + time * sp) % span) + span) % span),
      y = lv + 8 + ((i * 17) % Math.max(8, z.floor - lv - 10));
    if (y < z.floor - 3) gouge(x, y, x + (rush ? 14 : 8), y, 0.5);
  }
  ctx.fill();
}
/* ---------- 수묵: 미리 그려 두는 층들 ---------- */
function drawGripArm(sx, sy, tx, ty, open) {
  const dx = tx - sx,
    dy = ty - sy,
    L = Math.hypot(dx, dy) || 1,
    maxL = 12.5,
    k = Math.min(1, maxL / L),
    hx = sx + dx * k,
    hy = sy + dy * k;
  const bend = Math.max(0, maxL - L * k) * 0.45 + 1.2,
    nx = -dy / L,
    ny = dx / L,
    ex = (sx + hx) / 2 + nx * bend * Math.sign(dx || 1),
    ey = (sy + hy) / 2 + ny * bend * Math.sign(dx || 1) + 1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [col, w] of [
    [CH_EDGE, 3.6],
    [CH_INK, 2],
  ]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(ex, ey, hx, hy);
    ctx.stroke();
  }
  const a = Math.atan2(hy - ey, hx - ex);
  if (open) {
    ctx.strokeStyle = K;
    ctx.lineWidth = 0.8;
    for (const da of [-0.7, -0.1, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(a + da) * 2.6, hy + Math.sin(a + da) * 2.6);
      ctx.stroke();
    }
    ctx.fillStyle = CH_INK;
    ctx.beginPath();
    ctx.arc(hx, hy, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = CH_EDGE;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 2.4, 2, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CH_INK;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 1.7, 1.35, a, 0, Math.PI * 2);
    ctx.fill();
  }
  return [hx, hy];
}
function renderTail() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.hypot(W, H) * 0.62);
  vg.addColorStop(0, "rgba(23,19,15,0)");
  vg.addColorStop(1, "rgba(10,20,24,.3)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  if (OY > 0) {
    ctx.fillStyle = K;
    ctx.fillRect(0, 0, W, OY + 0.5);
    ctx.fillRect(0, OY + WH * S - 0.5, W, H);
  }
  if (fade > 0) {
    ctx.fillStyle = "rgba(23,19,15," + fade + ")";
    ctx.fillRect(0, 0, W, H);
  }

  if (whiteT > 0) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = "rgba(244,236,216," + whiteT + ")";
    ctx.fillRect(0, 0, W, H);
  }
  if (state === "epi" && epiT < 3.2) {
    const a = clamp(epiT / 0.4, 0, 1) * clamp((3.2 - epiT) / 0.5, 0, 1);
    if (a > 0) drawRoom(a, 9);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalAlpha = 1;
  }
  // 글자
  const serif = '"Nanum Myeongjo","Noto Serif KR",serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (state === "title") {
    ctx.fillStyle = "rgba(23,19,15,.45)";
    ctx.fillRect(0, 0, W, H);
    const fs = Math.round(clamp(Math.min(W, H) * 0.075, 24, 52));
    ctx.fillStyle = "#ece5d2";
    ctx.font = "700 " + fs + "px " + serif;
    ctx.fillText("건네받은 등불", W / 2, H * 0.4);
    ctx.font = Math.round(fs * 0.36) + "px " + serif;
    ctx.fillStyle = "rgba(236,229,210," + (0.55 + 0.35 * Math.sin(time * 2.2)) + ")";
    ctx.fillText(isTouch ? "화면을 누르면 시작합니다" : "아무 키나 누르면 시작합니다", W / 2, H * 0.4 + fs * 1.1);
    ctx.font = "13px system-ui,sans-serif";
    ctx.fillStyle = "rgba(236,229,210,.5)";
    ctx.fillText(isTouch ? "◀ ▶ 이동 · 점프 · 잡기" : "← → 이동 · ↑/스페이스 점프 · Shift 잡기", W / 2, H * 0.4 + fs * 1.9);
    if (H > W) ctx.fillText("가로로 돌리면 더 넓게 보여요", W / 2, H * 0.4 + fs * 1.9 + 22);
    ctx.font = "15px system-ui,sans-serif";
    ctx.fillStyle = "rgba(236,229,210,.9)";
    ctx.fillText("◀  " + (startSel > 0 ? STARTS[startSel].label : "처음부터") + "  ▶", W / 2, H * 0.4 + fs * 1.9 + 50);
    ctx.font = "12px system-ui,sans-serif";
    ctx.fillStyle = "rgba(236,229,210,.5)";
    ctx.fillText(
      (isTouch ? "◀ ▶ 단추" : "← → 키") + "로 시작할 곳을 고릅니다 (" + (startSel + 1) + "/" + STARTS.length + ")",
      W / 2,
      H * 0.4 + fs * 1.9 + 70,
    );
  }
  if (finalEnd) {
    ctx.fillStyle = "#f4ecd8";
    ctx.fillRect(0, 0, W, H);
    const a = clamp(endCardT / 2, 0, 1),
      fs = Math.round(clamp(Math.min(W, H) * 0.075, 24, 52));
    ctx.globalAlpha = a;
    ctx.fillStyle = INK;
    ctx.font = "700 " + fs + "px " + serif;
    ctx.fillText("건네받은 등불", W / 2, H * 0.44);
    if (endCardT > 3) {
      ctx.font = "13px system-ui,sans-serif";
      ctx.fillStyle = "rgba(23,19,15,.5)";
      ctx.fillText((isTouch ? "화면을 누르면" : "아무 키나 누르면") + " 처음부터", W / 2, H * 0.44 + fs * 1.5);
    }
    ctx.globalAlpha = 1;
  }
  if ((state === "ending" || state === "end") && !finalEnd) {
    const a = clamp(endCardT / 1.5, 0, 1);
    if (a > 0) {
      ctx.fillStyle = "rgba(23,19,15," + 0.6 * a + ")";
      ctx.fillRect(0, 0, W, H);
      const fs = Math.round(clamp(Math.min(W, H) * 0.06, 20, 42));
      ctx.globalAlpha = a;
      ctx.fillStyle = "#ece5d2";
      ctx.font = "700 " + fs + "px " + serif;
      ctx.font = Math.round(fs * 0.55) + "px " + serif;
      ctx.fillText("이 갯벌에 먼저 누운 아이 " + deaths + "명", W / 2, H * 0.42);
      ctx.font = "13px system-ui,sans-serif";
      ctx.fillStyle = "rgba(236,229,210,.55)";
      ctx.fillText((isTouch ? "화면을 누르면" : "아무 키나 누르면") + " 처음부터", W / 2, H * 0.42 + fs * 1.3);
      ctx.globalAlpha = 1;
    }
  }
}
function render() {
  if (typeof paintNow === "function" && paintNow()) {
    paintRender();
    renderTail();
    return;
  } // 1장은 그림판(js/paint.js)으로 그린다
  if (G3) {
    G3.draw();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, cv.width, cv.height);
    renderTail();
    return;
  }
  const sx = shake > 0 ? (Math.random() - 0.5) * shake * 8 : 0,
    sy = shake > 0 ? (Math.random() - 0.5) * shake * 6 : 0;
  const cx = camX + sx;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = K;
  ctx.fillRect(0, 0, cv.width, cv.height);
  NK = clamp((cx + VW * 0.5 - 800) / 1900, 0, 1);
  drawSky(cx);
  drawFarSea(cx);
  {
    const M0 = moodK(cx);
    if (M0 > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "rgba(16,22,32," + 0.38 * M0 + ")";
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
  }
  drawMidSea(cx);

  ctx.setTransform(DPR * S, 0, 0, DPR * S, -cx * S * DPR, (OY + sy * S) * DPR);
  const lo = cx - 60,
    hi = cx + VW + 60;
  ctx.lineCap = "butt";
  // 갓바위 (밤바다 위)
  if (hi > GATBAWI[0].x - 40) drawGatbawi();
  // 버섯바위 기둥: 펄 뒤에 서 있다 (지나갈 수 있다)
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const c of statics)
    if (c.cap && c.x < hi && c.x + c.w > lo) {
      const m = c.x + c.w / 2,
        t = c.y + 18,
        w = c.w * 0.2;
      ctx.fillStyle = C_ROCK2;
      ctx.strokeStyle = K;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(m - w, t);
      ctx.lineTo(m + w, t);
      ctx.lineTo(m + w * 1.5, 301);
      ctx.lineTo(m - w * 1.5, 301);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = K;
      ctx.beginPath();
      for (let yy = t + 10; yy < 296; yy += 9) gouge(m - w * 0.9, yy, m + w * 0.3, yy - 3, 0.6);
      ctx.fill();
    }
  // 땅과 바위: 납작한 색면, 굵은 윤곽선, 먹 결
  for (const st of statics) {
    if (st.hidden || st.prop || st.h >= 700 || st.x > hi || st.x + st.w < lo) continue;
    const bot = Math.min(st.y + st.h, 440);
    ctx.fillStyle = st.rock ? C_ROCK : C_GROUND;
    ctx.fillRect(st.x - 0.3, st.y, st.w + 0.6, bot - st.y);
    if (st.x < 4400) {
      ctx.fillStyle = "rgba(214,228,244,.16)";
      ctx.fillRect(st.x - 0.3, st.y, st.w + 0.6, 6);
      if (st.rock && st.w > 40) {
        ctx.fillStyle = "rgba(0,0,0,.2)";
        ctx.beginPath();
        ctx.moveTo(st.x + st.w * 0.62, st.y + 6);
        ctx.lineTo(st.x + st.w, st.y + 6);
        ctx.lineTo(st.x + st.w, bot);
        ctx.lineTo(st.x + st.w * 0.8, bot);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(214,228,244,.07)";
        ctx.beginPath();
        ctx.moveTo(st.x, st.y + 6);
        ctx.lineTo(st.x + st.w * 0.3, st.y + 6);
        ctx.lineTo(st.x + st.w * 0.14, bot);
        ctx.lineTo(st.x, bot);
        ctx.closePath();
        ctx.fill();
      }
    }
    const y2 = Math.max(st.y + 30, st.rock ? st.y + 46 : 334);
    if (y2 < bot) {
      ctx.fillStyle = st.rock ? C_ROCK2 : C_GROUND2;
      ctx.fillRect(st.x - 0.3, y2, st.w + 0.6, bot - y2);
    }
  }
  ctx.fillStyle = K;
  cutList(carves, lo, hi, 0);
  ctx.strokeStyle = K;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (const e of EDGES) {
    if (e[5] < lo || e[4] > hi) continue;
    ctx.moveTo(e[0], e[1]);
    ctx.lineTo(e[2], e[3]);
  }
  ctx.stroke();
  // 등불이 지나간 길: 땅 위에 주황빛 점이 남는다
  {
    const b0 = Math.max(0, Math.floor(lo / 8)),
      b1 = Math.min(trail.length - 1, Math.floor(hi / 8));
    ctx.fillStyle = C_ORANGE;
    for (let b = b0; b <= b1; b += 3) {
      const t = trail[b];
      if (t < 0.5) continue;
      const x = b * 8 + 4;
      let top = null;
      for (const st of statics) if (!st.hidden && !st.prop && st.h < 700 && x >= st.x && x < st.x + st.w && (top === null || st.y < top)) top = st.y;
      if (top === null) continue;
      ctx.beginPath();
      ctx.ellipse(x, top + 5 + (b % 2) * 3, 2.4, 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // 펄
  for (const m of MUDS) if (m.x + m.w > lo && m.x < hi) drawMud(m);
  if (BUOY.x > lo && BUOY.x < hi) drawBuoy();
  for (const x of STAKE_LIST) if (x > lo && x < hi) drawStake(x);
  if (OYSTERS[0][1] > lo && OYSTERS[0][0] < hi) drawOysters();
  if (FATHER.x + 80 > lo && FATHER.x - 80 < hi && state !== "epi" && !finalEnd) {
    if (dawn > 0.3) drawBoots(FATHER.x - 64, 300);
    drawFather();
  }
  if (hi > 4900) drawCh2(lo, hi);
  if (hi > 7600 || kid) drawCh345(lo, hi);
  // 꿈의 문과 방의 장치 (2D로 그릴 때)
  for (const d of RDECO)
    if (d.x < hi && d.x + d.w > lo)
      haloFill(
        () => {
          ctx.beginPath();
          ctx.rect(d.x, d.y, d.w, d.h);
        },
        1.4,
        d.mat === "hull" ? C_HULL : C_WOOD,
      );
  for (const q of BOUNCE)
    if (q.x < hi && q.x + q.w > lo) {
      // 그물 침대(2D): 두 말뚝과 그물 줄
      ctx.strokeStyle = K;
      ctx.lineWidth = 2;
      seg(q.x - 3, q.y - 8, q.x - 3, q.y + 40);
      seg(q.x + q.w + 3, q.y - 8, q.x + q.w + 3, q.y + 40);
      ctx.strokeStyle = LT;
      ctx.lineWidth = 1;
      seg(q.x - 3, q.y, q.x + q.w + 3, q.y);
      for (let x = q.x + 4; x < q.x + q.w; x += 8) seg(x, q.y, x + 4, q.y + 4);
    }
  for (const d of RDYN)
    if (d.y < 5000 && d.x < hi && d.x + d.w > lo)
      haloFill(
        () => {
          ctx.beginPath();
          ctx.rect(d.x, d.y, d.w, d.h);
        },
        1.4,
        d.mat === "hull" ? C_HULL : d.rot ? "#3b352f" : C_WOOD,
      );
  for (const c of RCLIMB)
    if (!c.hz && c.x < hi && c.x + c.w > lo) {
      ctx.strokeStyle = K;
      ctx.lineWidth = 1.2;
      seg(c.x + c.w / 2, c.y - 200, c.x + c.w / 2, c.y + c.h);
    }
  for (const q of RROPE) {
    const a = q.pts();
    if (a[0] < hi + 200 && a[0] > lo - 200) {
      ctx.strokeStyle = LT;
      ctx.lineWidth = 1.2;
      seg(a[0], a[1], a[2], a[3]);
    }
  }
  for (const d of DOORS)
    for (const [x, y] of [
      [d.ax, d.ay],
      [d.bx, d.by],
    ])
      if (x > lo - 20 && x < hi + 20)
        haloFill(
          () => {
            ctx.beginPath();
            ctx.rect(x - 13, y - 68, 26, 68);
          },
          1.8,
          "#e6dcc4",
        );
  if (hi > ANNEX) {
    const q = RM.hide;
    ctx.fillStyle = "#dff3ee";
    ctx.beginPath();
    ctx.arc(q.lx, 186, 6, 0, Math.PI * 2);
    ctx.fill();
    if (ghostLit())
      for (const l of RM.storm.L) {
        ctx.beginPath();
        ctx.arc(l.x, l.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  ctx.fillStyle = K;
  for (const q of parts) ctx.fillRect(q.x - 1, q.y - 1, 2.4, 2.4);
  // 피 얼룩과 흐르는 방울
  ctx.fillStyle = ctx.strokeStyle = "#7a1f1a";
  ctx.lineCap = "round";
  for (const t of stains) {
    if (t.x < lo || t.x > hi) continue;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    if (t.d > 0) {
      ctx.lineWidth = Math.max(0.8, t.r * 0.7);
      seg(t.x, t.y, t.x, t.y + t.d);
      ctx.beginPath();
      ctx.arc(t.x, t.y + t.d, t.r * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const q of blood) {
    const sp = Math.hypot(q.vx, q.vy) || 1,
      k = Math.min(5, sp * 0.018);
    ctx.lineWidth = q.r * 1.6;
    seg(q.x, q.y, q.x - (q.vx / sp) * k, q.y - (q.vy / sp) * k);
  }
  // 짱뚱어
  for (const f of fish.amb) {
    if (f.x < lo || f.x > hi) continue;
    drawHole(f.x + 9);
    if (f.st === "sit") drawFish(f.x, 300, f.hop || 0);
  }
  {
    const holes = MUDS[2].holes;
    if (fish.chain < holes.length) {
      const hx = holes[fish.chain];
      if (fish.st === "sit") drawFish(hx - 1, MUD_TOP + 1, 0);
      else {
        const k = clamp(fish.t / 0.25, 0, 1);
        if (k < 1) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(hx - 12, MUD_TOP - 20, 24, 21);
          ctx.clip();
          drawFish(hx - 1, MUD_TOP + 1 + k * 8, 0);
          ctx.restore();
        }
      }
    }
  }
  // 넋과 도깨비불
  if (spirit.st !== "hidden")
    drawSpirit(spirit.x, spirit.y - spirit.alt - Math.abs(Math.sin(time * 2.2)) * 0.8, spirit.a, spirit.alt > 4, spirit.moving);
  if (wisp.a > 0.01) drawWisp(wisp.x, wisp.y, wisp.a * (0.8 + 0.2 * Math.sin(time * 23) * Math.sin(time * 7)), wisp.look);
  // 아이들
  for (const o of objs) {
    if (o.x > hi || o.x + o.w < lo) continue;
    if (o.type === "body") drawBody(o);
    else drawCrate(o);
  }
  if (!lantern.held) drawLantern(lantern.x, lantern.y);
  if (!p.dead) {
    const air = !p.onGround,
      armOut = lantern.held || !!p.held || !!p.pull || p.climb || p.hang || p.ropePull || p.wheel || p.brace || state === "lamp",
      lean = p.pull ? 2 : p.held && inp(p.face > 0 ? "left" : "right") ? -2 : p.held ? 2 : p.moving ? 1 : 0;
    const inMud = p.sink > 0;
    if (inMud) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(lo, -200, hi - lo, MUD_TOP + 200.5);
      ctx.clip();
    }
    {
      const q = clamp(p.land / 0.14, 0, 1) * 0.16;
      ctx.save();
      ctx.translate(p.x + 7, p.y + 28);
      ctx.scale((1 + q) * AGESC[AGE], (1 - q) * AGESC[AGE]);
      ctx.translate(-(p.x + 7), -(p.y + 28));
      drawAge = AGE;
      drawChild(p.x + 7, p.y + 28, p.face, p.walkT, p.moving, air, armOut, lean);
      drawAge = 0;
      ctx.restore();
    }
    {
      // 말뚝 쪽으로 뻗는 손, 붙잡고 끌어 오르는 손, 버티고 선 손
      const sh = [p.x + 7 - p.face * 0.6, p.y + 10.8];
      let st = null,
        mode = null;
      if (p.pull) {
        st = p.pull.x;
        mode = "grip";
      } else if (p.anchor !== null && p.onGround) {
        st = p.anchor;
        mode = "hold";
      } else if (inMud) {
        for (const x of STAKE_LIST) if (Math.abs(p.x + 7 - x) <= 26 && (st === null || Math.abs(p.x + 7 - x) < Math.abs(p.x + 7 - st))) st = x;
        if (st !== null) mode = "reach";
      }
      if (mode) {
        const d = Math.sign(st - (p.x + 7)) || p.face,
          gx = st - d * 1.4;
        if (mode === "grip") {
          const gy = MUD_TOP - 19;
          drawGripArm(sh[0], sh[1], gx, gy, false);
          if (!lantern.held) drawGripArm(sh[0] + p.face * 1.2, sh[1] + 0.6, gx, gy + 3.2, false);
        } else if (mode === "hold") drawGripArm(sh[0], sh[1], gx, p.y + 9, false);
        else {
          const near = Math.abs(st - (p.x + 7)) <= 16;
          drawGripArm(sh[0], sh[1], gx + Math.sin(time * 9) * (near ? 0 : 0.8), p.y + 3 + Math.sin(time * 7) * 0.6, !near);
        }
      } else if (p.cue && (p.cue.x - (p.x + 7)) * p.face > -5) {
        const dx = p.cue.x - sh[0],
          dy = p.cue.y - sh[1],
          l = Math.hypot(dx, dy) || 1,
          k = Math.min(1, 10 / l);
        drawGripArm(sh[0], sh[1], sh[0] + dx * k, sh[1] + dy * k + Math.sin(time * 5) * 0.5, true);
      }
    } // 잡을 수 있는 것 쪽으로 손을 뻗는다(2D)
    if (lantern.held) {
      const h = lanternHand();
      drawLantern(h.x, h.y + Math.sin(time * 6) * 0.4);
    }
    if (inMud) ctx.restore();
  } else if (lantern.held) {
    const h = lanternHand();
    drawLantern(h.x, h.y);
  }
  // 물: 물골의 밀물과 갓바위 너머 밤바다
  if (chLevel < CHANNEL.floor && CHANNEL.x2 > lo && CHANNEL.x < hi) drawWater(CHANNEL, chLevel, chT > 0.6 && chLevel > CHANNEL.full + 0.5);
  if (t2Level < BASIN2.low - 1 && BASIN2.x2 > lo && BASIN2.x < hi)
    drawWater({ x: BASIN2.x, x2: BASIN2.x2, floor: 326 }, t2Level, t2T > 2 && t2Level > BASIN2.full + 0.5);
  if (hi > SEA_X && lo < 4700) drawWater({ x: SEA_X, x2: 4700, floor: 420 }, 298, false);
  if (hi > 5400 && lo < 5540) drawWater({ x: 5400, x2: 5540, floor: 420 }, HARBOR_WL, false);
  if (hi > 6000 && lo < 6630) drawWater({ x: 6000, x2: 6630, floor: 420 }, HARBOR_WL, false);
  if (hi > 7900 && lo < 9000) {
    const t = tideLv();
    if (t < POOL.floor - 1) drawWater(POOL, t, false);
    if (t < LOWD.floor - 1) drawWater(LOWD, t, false);
    drawWater({ x: SARI.x, x2: SARI.x2, floor: 420 }, SARI.wl, flowOn());
  }
  if (hi > SEA4.x && lo < SEA4.x2) {
    const a = Math.max(SEA4.x, Math.floor(lo / 110) * 110 - 110),
      b = Math.min(SEA4.x2, hi + 20);
    if (a < 11100) drawWater({ x: a, x2: Math.min(b, 11100), floor: 420 }, SEA4.wl, true);
    if (b > 11100) drawWater({ x: Math.max(a, 11100), x2: b, floor: 420 }, SEA4.wl, false);
  }
  for (const z of RWZ) {
    if (z.x2 < lo || z.x > hi) continue;
    const lv = z.lv();
    if (lv !== null) {
      drawWater({ x: z.x, x2: z.x2, floor: 420 }, lv, !!(z.rush && z.rush()));
      if (z.sink2 === undefined) {
        const rm = roomAt((z.x + z.x2) / 2);
        z.sink2 = !!(rm && !keepsBody(rm));
      }
      if (z.sink2) {
        ctx.fillStyle = "rgba(4,16,22,.5)";
        ctx.fillRect(z.x, lv + 1, z.x2 - z.x, 420 - lv);
      }
    }
  } // 삼키는 물은 짙게(2D)
  for (const f of FLOWS) {
    if (f.x2 < lo || f.x > hi || f.x < ANNEX) continue;
    const lv = f.lv();
    if (lv === null || !f.on()) continue;
    ctx.strokeStyle = LT;
    ctx.lineWidth = 0.8;
    const W = f.x2 - f.x;
    for (let j = 0; j < W / 40; j++) {
      const u = (time * (f.sp || 70) + j * 40 + ((j * 37) % 23)) % W,
        x = f.dir > 0 ? f.x + u : f.x2 - u;
      seg(x, lv + 3 + (j % 3) * 5, x + (f.len || 9) * f.dir, lv + 3 + (j % 3) * 5);
    }
  } // 물살(2D)
  drawStorm(lo, hi, cx);
  ctx.strokeStyle = LT;
  ctx.lineWidth = 0.8;
  for (const b of bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 어둠과 빛: 판화처럼 층을 나눠 찍는다
  const fl = 1 + Math.sin(time * 13) * 0.02 + Math.sin(time * 7.3) * 0.025;
  const lights = [];
  const nightK = clamp((cx + VW * 0.5 - 800) / 1900, 0, 1);
  let darkA = (0.06 + 0.34 * nightK) * (1 - dawn);
  const M = moodK(cx);
  darkA += (0.82 - darkA) * M; // 1장: 깊은 어둠, 등불 둘레만 따뜻하다
  if (lantern.held) {
    const h = lanternHand();
    lights.push([h.x + 4, h.y + 7, 175 * fl, 1, 1]);
  } else {
    lights.push([lantern.x + 4, lantern.y + 7, (lantern.inHand ? 110 : 135) * fl, 1, 1]);
    if (!p.dead) lights.push([p.x + 7, p.y + 14, 46, 0.55, 0]);
  }
  if (spirit.st !== "hidden" && spirit.a > 0) lights.push([spirit.x, spirit.y - spirit.alt - 16, 58, 0.65 * spirit.a, 2]);
  if (wisp.a > 0.01) lights.push([wisp.x, wisp.y - 16, 96 + 10 * Math.sin(time * 19), 0.85 * wisp.a, 3]);
  for (const k of FARKIDS) {
    const lx = farKidX(k);
    lights.push([lx - cx * 0.45 + cx + 3, 251, 24, 0.9, 1]);
  }
  lights.push([FARBODY - cx * 0.45 + cx + 9, 255, 20, 0.9, 1]);
  if (hi > 10500 && lo < 11200 && ghostLit()) for (const c of GHOST) lights.push([c, 188, 78, 0.8, 3]);
  if (beam > 0 && hi > 12300) lights.push([LENS.x, LENS.y, 150 * beam, 1, 1]);
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  dctx.globalCompositeOperation = "source-over";
  dctx.clearRect(0, 0, dark.width, dark.height);
  for (const b of [
    [-400, HZ, darkA],
    [HZ, 262, darkA],
    [262, WH + 400, darkA],
  ]) {
    dctx.fillStyle = "rgba(" + Math.round(6 + 2 * M) + "," + Math.round(20 - 10 * M) + "," + Math.round(26 - 10 * M) + "," + clamp(b[2], 0, 1) + ")";
    dctx.fillRect(0, (OY + b[0] * S) * DPR, dark.width, (b[1] - b[0]) * S * DPR + 1);
  }
  dctx.globalCompositeOperation = "destination-out";
  lights.forEach((L, i) => {
    const X = (L[0] - cx) * S * DPR,
      Y = (OY + (L[1] + sy) * S) * DPR,
      R = L[2] * S * DPR;
    if (M > 0) {
      const R2 = R * 1.3,
        gr = dctx.createRadialGradient(X, Y, 0, X, Y, R2);
      gr.addColorStop(0, "rgba(0,0,0," + 0.96 * L[3] * M + ")");
      gr.addColorStop(0.3, "rgba(0,0,0," + 0.8 * L[3] * M + ")");
      gr.addColorStop(0.68, "rgba(0,0,0," + 0.3 * L[3] * M + ")");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      dctx.fillStyle = gr;
      dctx.beginPath();
      dctx.arc(X, Y, R2, 0, Math.PI * 2);
      dctx.fill();
    }
    for (const [fr, q] of [
      [1, 0.45 * (1 - M)],
      [0.62, 0.9 * (1 - M)],
    ]) {
      dctx.fillStyle = "rgba(0,0,0," + q * L[3] + ")";
      dctx.beginPath();
      for (let k = 0; k <= 44; k++) {
        const a = (k / 44) * Math.PI * 2,
          rr = R * fr * (1 + 0.04 * Math.sin(a * 5 + i * 1.7 + fr * 9) + 0.025 * Math.sin(a * 13 + i * 3.1));
        const px = X + Math.cos(a) * rr,
          py = Y + Math.sin(a) * rr;
        if (k) dctx.lineTo(px, py);
        else dctx.moveTo(px, py);
      }
      dctx.closePath();
      dctx.fill();
    }
  });
  dctx.globalCompositeOperation = "source-over";
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(dark, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  if (M > 0) drawMoodLight(cx, sy, M, lights);
  for (const L of lights) {
    if (!L[4]) continue;
    const X = (L[0] - cx) * S * DPR,
      Y = (OY + (L[1] + sy) * S) * DPR;
    for (const fr of [0.6, 0.36]) {
      ctx.fillStyle =
        L[4] === 3
          ? "rgba(90,200,185," + 0.08 * L[3] + ")"
          : L[4] === 2
            ? "rgba(170,190,210," + 0.03 * L[3] + ")"
            : "rgba(246,150,60," + 0.09 * L[3] + ")";
      ctx.beginPath();
      ctx.arc(X, Y, L[2] * fr * S * DPR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = "source-over";

  if (M > 0) drawMoodFront(cx, M);
  // 번개, 등대의 빛줄기
  if (camX > 9300 && camX < 11200 && boltT % BOLT_T < 0.16) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "rgba(240,236,224,.55)";
    ctx.fillRect(0, 0, cv.width, cv.height);
  }
  if (beam > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    const X = (LENS.x - cx) * S * DPR,
      Y = (OY + LENS.y * S) * DPR,
      L = 1500 * S * DPR * Math.cos(time * 0.8),
      sp = Math.abs(L) * 0.085;
    ctx.fillStyle = "rgba(243,178,84," + 0.2 * beam + ")";
    ctx.beginPath();
    ctx.moveTo(X, Y);
    ctx.lineTo(X + L, Y + Math.abs(L) * 0.03 - sp);
    ctx.lineTo(X + L, Y + Math.abs(L) * 0.03 + sp);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }
  // 종이 결
  if (!paperPat) {
    try {
      paperPat = ctx.createPattern(paperTex, "repeat");
    } catch (e) {}
  }
  if (paperPat) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = paperPat;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  renderTail();
}
