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
  if (window.HL_VEIL) window.HL_VEIL(now);
  requestAnimationFrame(frame);
}
/* ---------- 첫 화면 ---------- */
// 그림이 다 오기 전에 그리면 질감 없는 예전 모습이 잠깐 보였다가 바뀐다(2026-12-29). 그래서 다 올 때까지 어둠 속 등불빛만 숨 쉬게 하고, 다 오면 서서히 밝힌다
const veil = (a, now, glow) => {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#0b0a10";
  ctx.fillRect(0, 0, W, H);
  if (glow > 0) {
    const R = Math.min(W, H) * (0.2 + 0.025 * Math.sin(now / 700)),
      g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, R);
    g.addColorStop(0, "rgba(255,214,150," + 0.85 * glow + ")");
    g.addColorStop(0.12, "rgba(255,176,96," + 0.42 * glow + ")");
    g.addColorStop(1, "rgba(255,150,70,0)");
    ctx.fillStyle = g;
    ctx.fillRect(W / 2 - R, H / 2 - R, R * 2, R * 2);
  }
  ctx.globalAlpha = 1;
};
const begin = () => {
  try {
    window.HL_READY = Math.round(performance.now());
    localStorage.setItem("hl_ready", String(window.HL_READY));
  } catch (e) {} // 주소를 연 뒤 첫 화면을 그릴 준비가 될 때까지(ms)
};
if (!HL_WAIT.length) {
  begin();
  requestAnimationFrame(frame);
} else {
  HL_OK = false;
  try {
    // 제목 글꼴도 함께 기다린다(3초까지만)
    const f = '"Nanum Myeongjo"';
    HL_WAIT.push(
      Promise.race([
        Promise.all([document.fonts.load("700 40px " + f, "건네받은 등불"), document.fonts.load("16px " + f, "아무 키나 누르면 시작합니다 화면을")]).catch(() => {}),
        new Promise((ok) => setTimeout(ok, 3000)),
      ]),
    );
  } catch (e) {}
  // 줄이 끊긴 듯 오지 않으면 30초 뒤에는 있는 것만으로 시작한다
  Promise.race([Promise.all(HL_WAIT), new Promise((ok) => setTimeout(ok, 30000))]).then(() => (HL_OK = true));
  let t0 = 0;
  const wait = (now) => {
    if (!HL_OK) {
      veil(1, now, clamp((now - 250) / 900, 0, 1)); // 금방 열리면 등불빛도 거의 안 보인다
      return requestAnimationFrame(wait);
    }
    if (!t0) {
      // 가려 둔 채 한 번 그려서 준비를 끝낸다
      render();
      veil(1, now, 0);
      begin();
      t0 = -1;
      return requestAnimationFrame(wait);
    }
    if (t0 < 0) {
      t0 = last = now;
      emaD = 0.016;
    }
    // 밝아지는 동안 frame이 그린 화면 위에 가림막을 덧칠한다
    window.HL_VEIL = lift;
    frame(now);
  };
  const lift = (now) => {
    const a = 1 - (now - t0) / 900;
    if (a > 0) veil(a, now, 0);
    else window.HL_VEIL = null;
  };
  requestAnimationFrame(wait);
}
