"use strict";
// 건네받은 등불 — 루프
/* ---------- 루프 ---------- */
let last = performance.now(),
  acc = 0,
  slowT = 0,
  emaD = 0.016;
function frame(now) {
  let d = (now - last) / 1000;
  last = now;
  if (d > 0.1) d = 0.1;
  if (d < 0) d = 0;
  time += d;
  acc += d;
  if (state === "play") {
    fpsN++;
    fpsT += d;
  }
  emaD += (d - emaD) * 0.05;
  if (emaD > 0.024 && DPRCAP > 1) {
    slowT += d;
    if (slowT > 1.5) {
      if (!(G3 && G3.lite && G3.lite())) DPRCAP -= 0.5; // 그늘(AO)을 먼저 끄고, 그래도 느리면 해상도를 낮춘다
      slowT = 0;
      emaD = 0.016;
      resize();
    }
  } else slowT = 0;
  while (acc >= 1 / 120) {
    tick(1 / 120);
    acc -= 1 / 120;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
try {
  window.HL_READY = Math.round(performance.now());
  localStorage.setItem("hl_ready", String(window.HL_READY));
} catch (e) {} // 주소를 연 뒤 첫 화면을 그릴 준비가 될 때까지(ms)
