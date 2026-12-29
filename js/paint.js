"use strict";
// 건네받은 등불 — 1장 그림판 (2026-12-09)
// art/ch1/의 그림(파이썬으로 만든 에셋)을 겹쳐 그린다. 놀이 계산은 그대로이고, 1장 본길을 비출 때만 이 그림판을 쓴다.
// 주소 끝에 ?old 를 붙이면 예전 그림(3D)으로 본다.
let PCX = null; // 그림을 그릴 종이(없으면 화면). 3D는 자기 종이에 아이를 그려 판으로 세운다
const PAINT = { set: "kid_", on: typeof location !== "undefined" && /[?&]paint\b/.test(location.search), ready: false, img: {}, meta: null, pat: {}, pose: null, hand: null };
(function loadPaint() {
  if (typeof Image === "undefined" || /[?&](flat|2d)\b/.test(location.search)) return; // 아이 그림은 3D에서도 쓴다. 2D 그림판으로 그리는 것은 ?paint 로만
  const v = ((document.currentScript && document.currentScript.src.match(/\?v=([^&]+)/)) || [])[1] || "0";
  const job = fetch("art/ch1/meta.json?v=" + v)
    .then((r) => r.json())
    .then((m) => {
      PAINT.meta = m;
      const keys = Object.keys(m);
      let n = 0;
      return Promise.all(
        keys.map(
          (k) =>
            new Promise((ok) => {
              const im = new Image();
              im.onload = () => {
                if (++n === keys.length) PAINT.ready = true;
                ok();
              };
              im.onerror = ok;
              im.src = "art/ch1/" + m[k].file + "?v=" + v;
              PAINT.img[k] = im;
            }),
        ),
      );
    })
    .catch(() => {});
  HL_WAIT.push(job);
})();
function paintNow() {
  return PAINT.on && PAINT.ready && state !== "epi" && camX + VW * 0.5 < 4560 && camX > -700;
}
const PK = (k) => PAINT.meta[k];
// 그림 한 장을 세계 좌표(단위)로: 기준점 px,py를 (x,y)에 둔다
function spr(k, x, y, rot, sx, sy) {
  const g = PCX || ctx;
  const m = PK(k);
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (sx || sy) g.scale(sx || 1, sy || sx || 1);
  g.drawImage(PAINT.img[k], -(m.px || 0), -(m.py || 0), m.w / m.k, m.h / m.k);
  g.restore();
}
// 이어지는 무늬(패턴): 세계 좌표에 붙는다
function pat(k) {
  if (!PAINT.pat[k]) {
    const p2 = ctx.createPattern(PAINT.img[k], "repeat"),
      s = 1 / PK(k).k;
    if (p2.setTransform) p2.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0]));
    PAINT.pat[k] = p2;
  }
  return PAINT.pat[k];
}
function patAt(k, ox, oy) {
  const p2 = pat(k),
    s = 1 / PK(k).k;
  if (p2.setTransform) p2.setTransform(new DOMMatrix([s, 0, 0, s, ox, oy]));
  return p2;
}
// 먼 풍경 한 겹: par(멀수록 작다)만큼 천천히 따라온다. 낮과 밤 두 벌을 섞는다
function paintLayer(name, par, cx, nk) {
  const a = PK(name + "_dusk"),
    wU = a.w / a.k,
    hU = a.h / a.k,
    y0 = a.y0;
  const off = cx * par;
  ctx.setTransform(DPR * S, 0, 0, DPR * S, -off * S * DPR, OY * DPR);
  let x = Math.floor(off / wU) * wU;
  for (; x < off + VW + 2; x += wU)
    for (const [tod, al] of [
      ["dusk", 1],
      ["night", nk],
    ])
      if (al > 0.01) {
        ctx.globalAlpha = al;
        ctx.drawImage(PAINT.img[name + "_" + tod], x, y0, wU + 0.5, hU);
      }
  ctx.globalAlpha = 1;
}
const mixHex = (a, b, k) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16)),
    pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16));
  return "rgb(" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(",") + ")";
};
/* ---------- 아이: 조각 그림을 관절마다 돌려 붙인다 ---------- */
function rot2(x, y, a) {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}
function kidPose() {
  const P = PAINT.pose || (PAINT.pose = { lean: 0, thF: 0, thB: 0, shF: 0, shB: 0, uaF: 0, faF: 0, uaB: 0, faB: 0, head: 0, tail: 0 });
  const air = !p.onGround,
    sw = p.moving && !air ? Math.sin(p.walkT * 15) : 0,
    cw = p.moving && !air ? Math.cos(p.walkT * 15) : 0,
    T = {};
  T.lean = p.pull ? 0.32 : p.sink > 0 ? 0.12 + Math.sin(time * 5) * 0.05 : p.moving ? 0.1 : Math.sin(time * 1.6) * 0.015;
  if (air) {
    T.thF = -0.75;
    T.shF = -0.05;
    T.thB = 0.35;
    T.shB = 0.9;
  } else if (p.sink > 0) {
    T.thF = Math.sin(time * 5) * 0.2;
    T.thB = -T.thF;
    T.shF = T.thF + 0.3;
    T.shB = T.thB + 0.3;
  } else {
    T.thF = -0.55 * sw;
    T.thB = 0.55 * sw;
    T.shF = T.thF + 0.85 * Math.max(0, -cw) + 0.05;
    T.shB = T.thB + 0.85 * Math.max(0, cw) + 0.05;
  }
  // 등불 든 팔(앞): 등불을 앞으로 내밀고 있다
  T.uaF = lantern.held ? -0.35 + sw * 0.08 : -0.5 * sw;
  T.faF = lantern.held ? -0.75 + sw * 0.05 : T.uaF - 0.3;
  if (air && lantern.held) T.uaF = -0.7;
  // 빈 팔(뒤): 걸을 때 흔들고, 붙잡을 것이 있으면 그쪽으로 뻗는다
  T.uaB = 0.5 * sw;
  T.faB = T.uaB - 0.35;
  if (air) {
    T.uaB = -1.6;
    T.faB = -1.9;
  }
  const sh = [p.x + 7 + p.face * rot2(0.4, -8.3, T.lean)[0], p.y + 28 - 13 + rot2(0.4, -8.3, T.lean)[1]];
  let tgt = null;
  if (p.pull) tgt = [p.pull.x, MUD_TOP - 19];
  else if (p.anchor !== null && p.onGround) tgt = [p.anchor, p.y + 9];
  else if (p.sink > 0) {
    let st = null;
    for (const x of STAKE_LIST) if (Math.abs(p.x + 7 - x) <= 26 && (st === null || Math.abs(p.x + 7 - x) < Math.abs(p.x + 7 - st))) st = x;
    if (st !== null) tgt = [st + Math.sin(time * 9) * 0.6, p.y + 3 + Math.sin(time * 7) * 0.6];
  } else if (p.cue && (p.cue.x - (p.x + 7)) * p.face > -5) tgt = [p.cue.x, p.cue.y];
  if (tgt) {
    const dx = (tgt[0] - sh[0]) * p.face,
      dy = tgt[1] - sh[1];
    T.uaB = T.faB = Math.atan2(-dx, dy) - T.lean;
  }
  T.head = p.sink > 0 ? -0.12 : air ? -0.08 : 0;
  T.tail = 0.25 + Math.min(1, Math.abs(p.vx || 0) / SPD) * 0.9 + Math.sin(time * 3) * 0.12 + (air && p.vy > 0 ? 0.6 : 0);
  const k = Math.min(1, 0.016 * 14);
  for (const n in T) P[n] += (T[n] - P[n]) * k;
  P.land = p.land > 0 ? p.land / 0.14 : 0;
  return P;
}
const KP = (n) => (PAINT.img[PAINT.set + n] ? PAINT.set : "kid_") + n;
// 아이 그리기: 발 한가운데를 원점으로, 오른쪽을 본다
function drawKidRig(P, hold) {
  const g = PCX || ctx;
  const hip = [0, -13 + (P.land || 0) * 1.4],
    L = P.lean;
  const shoulder = [hip[0] + rot2(0.4, -8.3, L)[0], hip[1] + rot2(0.4, -8.3, L)[1]],
    neck = [hip[0] + rot2(0.6, -8.6, L)[0], hip[1] + rot2(0.6, -8.6, L)[1]];
  const leg = (dx, th, shn, back) => {
    const hx = hip[0] + dx,
      kx = hx + rot2(0, 6.0, th)[0],
      ky = hip[1] + rot2(0, 6.0, th)[1];
    if (back) g.filter = "brightness(0.72)";
    spr(KP("thigh"), hx, hip[1], th);
    spr(KP("shin"), kx, ky, shn);
    g.filter = "none";
  };
  const arm = (ua, fa, back) => {
    const ex = shoulder[0] + rot2(0, 5.1, ua)[0],
      ey = shoulder[1] + rot2(0, 5.1, ua)[1];
    if (back) g.filter = "brightness(0.72)";
    spr("kid_uarm", shoulder[0], shoulder[1], ua);
    spr("kid_farm", ex, ey, fa);
    g.filter = "none";
    return [ex + rot2(0, 4.8, fa)[0], ey + rot2(0, 4.8, fa)[1]];
  };
  arm(P.uaB + L, P.faB + L, true);
  leg(-0.5, P.thB, P.shB, true);
  spr("kid_torso", hip[0], hip[1], L);
  leg(0.7, P.thF, P.shF, false);
  const ha = L * 0.6 + P.head,
    tp = [neck[0] + rot2(-4.1, -5.7, ha)[0], neck[1] + rot2(-4.1, -5.7, ha)[1]];
  if (PAINT.set === "kid_") spr("kid_tail", tp[0], tp[1], P.tail);
  spr(KP("head"), neck[0], neck[1], ha);
  return arm(P.uaF + L, P.faF + L, false);
}
function drawKidAt(x, y, face, P, sc) {
  const g = PCX || ctx;
  g.save();
  g.translate(x, y);
  const q = (P.land || 0) * 0.08;
  g.scale(face * sc * (1 + q), sc * (1 - q));
  const hand = drawKidRig(P);
  g.restore();
  return [x + hand[0] * face * sc, y + hand[1] * sc];
}
const LYING = { lean: 0, thF: -0.15, thB: 0.1, shF: 0, shB: 0.25, uaF: -2.6, faF: -2.8, uaB: -2.2, faB: -2.4, head: 0.25, tail: 1.2, land: 0 };
function drawLyingKid(o) {
  const g = PCX || ctx;
  const f = o.face || 1,
    cx = o.x + 14,
    cy = o.y + 5;
  g.save();
  g.translate(cx, cy);
  g.scale(f, 1);
  g.rotate(Math.PI / 2);
  g.translate(0, 13);
  g.filter = "brightness(0.8) saturate(0.7)";
  drawKidRig(LYING);
  g.filter = "none";
  g.restore();
}
function drawLanternSpr(x, y, swing) {
  const m = PK("lantern"),
    s = 11;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing || 0);
  ctx.drawImage(PAINT.img.lantern, -m.px * (m.k / s), -m.py * (m.k / s), m.w / s, m.h / s);
  ctx.restore();
}
/* 바위의 들쭉날쭉한 윤곽(바위마다 한 번 정해 둔다): 위는 울퉁불퉁, 모서리는 깎였다 */
function rockOutline(st, bot) {
  if (!st._ro) {
    const r = rng(Math.round(st.x * 7 + st.y)),
      pts = [],
      n = Math.max(3, Math.round(st.w / 9));
    pts.push([st.x + 0.5, st.y + Math.min(12, st.h * 0.3) * (0.4 + r() * 0.4)]);
    for (let i = 1; i < n; i++) pts.push([st.x + (st.w * i) / n + (r() - 0.5) * 4, st.y + r() * 3.2 + (i === 1 || i === n - 1 ? 2.5 : 0)]);
    pts.push([st.x + st.w - 0.5, st.y + Math.min(12, st.h * 0.3) * (0.4 + r() * 0.4)]);
    for (let y = st.y + 14; y < bot; y += 12) pts.push([st.x + st.w + (r() - 0.3) * 2.4, y]);
    pts.push([st.x + st.w + 1, bot], [st.x - 1, bot]);
    for (let y = bot - 12; y > st.y + 14; y -= 12) pts.push([st.x - (r() - 0.3) * 2.4, y]);
    st._ro = pts;
  }
  const P = st._ro;
  ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath();
}
/* ---------- 물 ---------- */
function paintWater(x, x2, lv, floor, nk) {
  const g = ctx.createLinearGradient(0, lv, 0, floor);
  g.addColorStop(0, mixHex("#3f5a6a", "#17283a", nk));
  g.addColorStop(1, mixHex("#13202a", "#060b12", nk));
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = g;
  ctx.fillRect(x, lv, x2 - x, floor - lv);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = nk > 0.5 ? "rgba(190,210,235,.55)" : "rgba(255,210,170,.6)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let xx = x; xx < x2; xx += 9) {
    const u = Math.sin(xx * 0.13 + time * 1.7) * 0.6;
    if ((xx * 7) % 3 < 1.6) continue;
    ctx.moveTo(xx, lv + 0.6 + u);
    ctx.lineTo(xx + 4 + Math.sin(xx) * 2, lv + 0.6 + u);
  }
  ctx.stroke();
}
/* ---------- 그리기 ---------- */
function paintRender() {
  const cx = camX + (shake > 0 ? (Math.random() - 0.5) * shake * 8 : 0),
    nk = clamp((cx + VW * 0.5 - 800) / 1900, 0, 1),
    lo = cx - 60,
    hi = cx + VW + 60;
  NK = nk;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  // 하늘
  const sk = ctx.createLinearGradient(0, OY * DPR, 0, (OY + HZ * S) * DPR);
  sk.addColorStop(0, mixHex("#1b2342", "#03050b", nk));
  sk.addColorStop(0.55, mixHex("#6d4a6a", "#0b1426", nk));
  sk.addColorStop(1, mixHex("#ee9563", "#1d2b44", nk));
  ctx.fillStyle = sk;
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(DPR * S, 0, 0, DPR * S, 0, OY * DPR);
  // 지는 해와 달, 별
  if (nk < 0.7) {
    const sx = VW * 0.22 - cx * 0.02,
      sy = HZ - 18 + nk * 40,
      gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, 160);
    gl.addColorStop(0, "rgba(255,214,150," + 0.85 * (1 - nk) + ")");
    gl.addColorStop(0.15, "rgba(255,170,110," + 0.45 * (1 - nk) + ")");
    gl.addColorStop(1, "rgba(255,140,100,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(sx - 160, sy - 160, 320, 320);
    ctx.fillStyle = "rgba(255,236,200," + (1 - nk * 1.4) + ")";
    ctx.beginPath();
    ctx.arc(sx, sy, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  if (nk > 0.3) {
    const a = clamp((nk - 0.3) / 0.4, 0, 1);
    for (let i = 0; i < 70; i++) {
      const sx = (((i * 97.3) % 1) * 0 + ((i * 131) % 997) / 997) * (VW + 200) - (cx * 0.01) % 200,
        sy = ((i * 53) % 181) * 1.0 + 4;
      ctx.fillStyle = "rgba(230,236,255," + a * (0.3 + 0.5 * Math.abs(Math.sin(time * 0.7 + i))) + ")";
      ctx.fillRect(sx, sy, 0.9, 0.9);
    }
    const mx = VW * 0.78 - cx * 0.015,
      my = 52;
    const mg = ctx.createRadialGradient(mx, my, 0, mx, my, 70);
    mg.addColorStop(0, "rgba(220,230,255," + 0.35 * a + ")");
    mg.addColorStop(1, "rgba(220,230,255,0)");
    ctx.fillStyle = mg;
    ctx.fillRect(mx - 70, my - 70, 140, 140);
    ctx.fillStyle = "rgba(244,240,226," + a + ")";
    ctx.beginPath();
    ctx.arc(mx, my, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  paintLayer("clouds", 0.04, cx, nk);
  paintLayer("hills", 0.1, cx, nk);
  paintLayer("flats_far", 0.25, cx, nk);
  paintLayer("flats_mid", 0.5, cx, nk);
  // 세계
  ctx.setTransform(DPR * S, 0, 0, DPR * S, -cx * S * DPR, OY * DPR);
  // 길 아래의 어두운 뒤쪽(갯고랑·펄 구덩이 안으로 보이는 벽)
  ctx.fillStyle = patAt("ground_body", 0, 0);
  ctx.fillRect(lo, 298, hi - lo, 200);
  ctx.fillStyle = "rgba(8,6,6,.62)";
  ctx.fillRect(lo, 298, hi - lo, 200);
  // 먼 갯등을 걷는 다른 아이들(그림자와 등불)
  ctx.save();
  ctx.translate(cx * 0.45, 0);
  for (const k of FARKIDS) {
    const x = farKidX(k) - cx * 0.45;
    ctx.fillStyle = "rgba(20,18,26,.85)";
    ctx.fillRect(x - 1.4, 247 + Math.sin(time * 4 + k.ph) * 0.3, 2.8, 6);
    ctx.beginPath();
    ctx.arc(x, 246, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,190,110,.95)";
    ctx.fillRect(x + 2, 250, 1.4, 1.8);
  }
  ctx.fillStyle = "rgba(20,18,26,.85)";
  ctx.fillRect(FARBODY - cx * 0.45, 255, 8, 2.2);
  ctx.restore();
  // 꿈의 단서: 갯벌에 박힌 방의 물건(길 뒤쪽)
  const prop = (k, x, base, rot, sc) => {
    if (x < lo - 80 || x > hi + 80) return;
    const m = PK(k);
    ctx.save();
    ctx.translate(x, base);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.drawImage(PAINT.img[k], -m.w / m.k / 2, -m.h / m.k, m.w / m.k, m.h / m.k);
    ctx.restore();
    ctx.fillStyle = "#2a2019";
    ctx.beginPath();
    ctx.ellipse(x, base - 1, (m.w / m.k) * sc * 0.65, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  prop("wardrobe", 770, 309, 0.3, 0.62);
  prop("table", 2458, 298, -0.14, 0.62);
  prop("wardrobe", 3262, 312, -0.2, 0.62);
  for (const d of DOORS)
    for (const [x, y] of [
      [d.ax, d.ay],
      [d.bx, d.by],
    ])
      if (x > lo && x < hi) spr("door", x - 14, y - 68, 0, 0.72);
  // 땅과 바위
  for (const c of statics)
    if (c.cap && c.x < hi && c.x + c.w > lo) {
      const m = c.x + c.w / 2;
      ctx.fillStyle = patAt("rock", 0, 0);
      ctx.beginPath();
      ctx.moveTo(m - c.w * 0.18, c.y + 18);
      ctx.lineTo(m + c.w * 0.2, c.y + 18);
      ctx.lineTo(m + c.w * 0.3, 302);
      ctx.lineTo(m - c.w * 0.28, 302);
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.fill();
    }
  for (const st of statics) {
    if (st.hidden || st.prop || st.h >= 700 || st.x > hi || st.x + st.w < lo) continue;
    const bot = Math.min(st.y + st.h, 460);
    if (st.rock) {
      ctx.save();
      ctx.beginPath();
      rockOutline(st, bot);
      ctx.fillStyle = patAt("rock", st.x * 0.37, 0);
      ctx.fill();
      ctx.clip();
      const g = ctx.createLinearGradient(0, st.y, 0, st.y + 14);
      g.addColorStop(0, "rgba(190,200,210,.22)");
      g.addColorStop(1, "rgba(210,220,230,0)");
      ctx.fillStyle = g;
      ctx.fillRect(st.x - 2, st.y - 2, st.w + 4, 16);
      const sd = ctx.createLinearGradient(st.x, 0, st.x + st.w, 0);
      sd.addColorStop(0, "rgba(0,0,0,0)");
      sd.addColorStop(0.7, "rgba(0,0,0,.1)");
      sd.addColorStop(1, "rgba(0,0,0,.35)");
      ctx.fillStyle = sd;
      ctx.fillRect(st.x - 2, st.y, st.w + 4, bot - st.y);
      if (bot > 296) {
        ctx.fillStyle = "rgba(12,14,16,.45)";
        ctx.fillRect(st.x - 2, 286, st.w + 4, bot - 286);
      } // 밑동의 젖은 띠
      ctx.restore();
      continue;
    }
    ctx.fillStyle = patAt("ground_body", 0, 0);
    ctx.fillRect(st.x, st.y + 6, st.w, bot - st.y - 6);
    // 옆면의 그늘(구덩이로 꺼지는 곳)
    for (const [x0, d] of [
      [st.x, 1],
      [st.x + st.w, -1],
    ]) {
      const g = ctx.createLinearGradient(x0, 0, x0 + d * 10, 0);
      g.addColorStop(0, "rgba(10,8,6,.55)");
      g.addColorStop(1, "rgba(10,8,6,0)");
      ctx.fillStyle = g;
      ctx.fillRect(Math.min(x0, x0 + d * 10), st.y + 4, 10, bot - st.y - 4);
    }
    // 윗면 띠: 들쭉날쭉한 가장자리, 물결 자국, 고인 물
    const m = PK("ground_top"),
      tw = m.w / m.k,
      th = m.h / m.k;
    ctx.save();
    ctx.beginPath();
    ctx.rect(st.x - 1.5, st.y - 6, st.w + 3, th + 6);
    ctx.clip();
    for (let x = Math.floor((st.x - 2) / tw) * tw; x < st.x + st.w + 2; x += tw) ctx.drawImage(PAINT.img.ground_top, x, st.y - m.lip, tw + 0.3, th);
    ctx.restore();
  }
  // 굴밭
  for (const [a, b] of OYSTERS)
    if (b > lo && a < hi) {
      const m = PK("oysters"),
        tw = m.w / m.k;
      ctx.save();
      ctx.beginPath();
      ctx.rect(a, 288, b - a, 20);
      ctx.clip();
      for (let x = Math.floor(a / tw) * tw; x < b; x += tw) ctx.drawImage(PAINT.img.oysters, x, 289, tw + 0.3, m.h / m.k);
      ctx.restore();
    }
  // 말뚝(펄에 박혀 있다)
  for (const x of STAKE_LIST)
    if (x > lo && x < hi) {
      const m = PK("stake");
      ctx.save();
      ctx.translate(x, MUD_TOP);
      ctx.rotate(((x * 13) % 7) * 0.012 - 0.03);
      ctx.drawImage(PAINT.img.stake, -3.3, -m.foot * 0.66, 6.6, (m.h / m.k) * 0.66); // 펄 위로 46
      ctx.restore();
    }
  // 펄: 번들거리는 짙은 뻘
  for (const md of MUDS)
    if (md.x + md.w > lo && md.x < hi) {
      const k = swal(md) ? "mud_deep" : "mud";
      ctx.fillStyle = patAt(k, Math.sin(time * 0.3) * 2, MUD_TOP - 1);
      ctx.fillRect(md.x, MUD_TOP - 0.6, md.w, 32);
    }
  // 물
  if (chLevel < CHANNEL.floor && CHANNEL.x2 > lo && CHANNEL.x < hi) paintWater(CHANNEL.x, CHANNEL.x2, chLevel, CHANNEL.floor, nk);
  if (hi > SEA_X) paintWater(SEA_X, 4800, 298, 470, 1);
  if (hi > GATBAWI[0].x - 40) drawGatbawi();
  if (BUOY.x > lo && BUOY.x < hi) drawBuoy();
  if (FATHER.x + 80 > lo && FATHER.x - 80 < hi && !finalEnd) drawFather();
  // 짱뚱어와 구멍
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
    }
  }
  // 쓰러진 몸들(펄에 반쯤 묻혀 있다)
  for (const o of objs) {
    if (o.x > hi || o.x + o.w < lo || o.type !== "body") continue;
    drawLyingKid(o);
    if (o.y >= MUD_TOP - 2 && mudAt(o.x + 14)) {
      ctx.fillStyle = patAt("mud", 0, MUD_TOP - 1);
      ctx.fillRect(o.x - 4, MUD_TOP + 2.5, o.w + 8, 20);
    }
  }
  // 넋(흰 새)과 도깨비불
  const lights = [];
  if (spirit.st !== "hidden" && spirit.a > 0.03) {
    const fly = spirit.alt > 4,
      k = fly ? (Math.sin(time * 12) > 0 ? "bird_up" : "bird_dn") : "bird_dn",
      sy = spirit.y - spirit.alt - (fly ? 4 : 2);
    ctx.globalAlpha = spirit.a;
    spr(k, spirit.x, sy, fly ? -0.15 : 0, (spirit.back ? -1 : 1) * 0.75, 0.75);
    ctx.globalAlpha = 1;
    lights.push([spirit.x, sy, 60, 0.6 * spirit.a, 2]);
  }
  for (const q of souls) {
    const sc = 0.7 * Math.min(1, q.t * 4) * (1 - Math.max(0, q.t - 1.6) / 0.6);
    if (sc > 0) spr(Math.sin(time * 16 + q.x) > 0 ? "bird_up" : "bird_dn", q.x, q.y, -0.3, sc, sc);
  }
  if (wisp.a > 0.01) {
    drawWisp(wisp.x, wisp.y, wisp.a * (0.8 + 0.2 * Math.sin(time * 23) * Math.sin(time * 7)), wisp.look);
    lights.push([wisp.x, wisp.y - 16, 96, 0.85 * wisp.a, 3]);
  }
  // 아이
  let lx = lantern.x + 4,
    ly = lantern.y + 2;
  if (!p.dead) {
    const P = kidPose(),
      inMud = p.sink > 0,
      hand = drawKidAt(p.x + 7, p.y + 28, p.face, P, AGESC[AGE]);
    PAINT.hand = hand;
    if (inMud) {
      const md = mudAt(p.x + 7);
      ctx.fillStyle = patAt(md && swal(md) ? "mud_deep" : "mud", 0, MUD_TOP - 1);
      ctx.fillRect(p.x - 6, MUD_TOP - 0.4, 26, 30);
    }
    if (lantern.held) {
      lx = hand[0];
      ly = hand[1];
      drawLanternSpr(lx, ly - 0.6, Math.sin(time * 2.2) * 0.06 - clamp((p.vx || 0) / SPD, -1, 1) * 0.15);
      ly += 6;
    }
  }
  if (!lantern.held) {
    drawLanternSpr(lantern.x + 4, lantern.y + 1, 0);
    ly = lantern.y + 7;
  }
  lights.push([lx, ly, 170 * (1 + Math.sin(time * 13) * 0.02), 1, 1]);
  // 먼지와 거품
  ctx.fillStyle = "rgba(60,48,40,.8)";
  for (const q of parts) ctx.fillRect(q.x - 0.8, q.y - 0.8, 1.8, 1.8);
  ctx.strokeStyle = "rgba(220,230,240,.7)";
  ctx.lineWidth = 0.5;
  for (const b of bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 1, 0, Math.PI * 2);
    ctx.stroke();
  }
  // 어둠: 해 질 녘엔 엷게, 밤이 깊을수록 짙게. 등불 둘레만 따뜻하게 남는다
  const darkA = 0.1 + 0.62 * nk;
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  dctx.globalCompositeOperation = "source-over";
  dctx.clearRect(0, 0, dark.width, dark.height);
  dctx.fillStyle = "rgba(" + Math.round(30 - 22 * nk) + "," + Math.round(18 - 4 * nk) + "," + Math.round(40 - 14 * nk) + "," + darkA + ")";
  dctx.fillRect(0, 0, dark.width, dark.height);
  dctx.globalCompositeOperation = "destination-out";
  for (const L of lights) {
    const X = (L[0] - cx) * S * DPR,
      Y = (OY + L[1] * S) * DPR,
      R = L[2] * S * DPR * (0.55 + 0.45 * nk);
    const gr = dctx.createRadialGradient(X, Y, 0, X, Y, R);
    gr.addColorStop(0, "rgba(0,0,0," + L[3] + ")");
    gr.addColorStop(0.35, "rgba(0,0,0," + 0.75 * L[3] + ")");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    dctx.fillStyle = gr;
    dctx.fillRect(X - R, Y - R, R * 2, R * 2);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(dark, 0, 0);
  // 따뜻한 빛
  ctx.globalCompositeOperation = "lighter";
  for (const L of lights) {
    const X = (L[0] - cx) * S * DPR,
      Y = (OY + L[1] * S) * DPR,
      R = L[2] * S * DPR * (L[4] === 1 ? 0.5 : 0.35),
      gr = ctx.createRadialGradient(X, Y, 0, X, Y, R),
      c = L[4] === 1 ? "255,170,90" : L[4] === 3 ? "120,190,255" : "220,235,255";
    gr.addColorStop(0, "rgba(" + c + "," + (L[4] === 1 ? 0.28 + 0.2 * nk : 0.15) * L[3] + ")");
    gr.addColorStop(1, "rgba(" + c + ",0)");
    ctx.fillStyle = gr;
    ctx.fillRect(X - R, Y - R, R * 2, R * 2);
  }
  ctx.globalCompositeOperation = "source-over";
  // 맨 앞을 스치는 검은 말뚝과 줄
  ctx.setTransform(DPR * S, 0, 0, DPR * S, -cx * 1.35 * S * DPR, OY * DPR);
  ctx.fillStyle = "#07080b";
  ctx.strokeStyle = "#07080b";
  ctx.lineWidth = 1.2;
  for (let i = Math.floor((cx * 1.35 - 200) / 520); i < (cx * 1.35 + VW + 200) / 520; i++) {
    const x = i * 520 + ((i * 197) % 160),
      h = 190 + ((i * 71) % 60);
    ctx.beginPath();
    ctx.moveTo(x - 4, 380);
    ctx.lineTo(x - 2.5, 380 - h);
    ctx.lineTo(x + 2.5, 380 - h + 2);
    ctx.lineTo(x + 4, 380);
    ctx.fill();
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(x, 380 - h + 30);
      ctx.quadraticCurveTo(x + 70, 380 - h + 70, x + 150, 380 - h + 40);
      ctx.stroke();
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
