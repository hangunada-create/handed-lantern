"use strict";
// 건네받은 등불 — 3D 그리기(three.js). 놀이 규칙은 그대로, 보이는 것만 세운다
/* ---------- 3D 그리기 (three.js). 놀이 규칙은 그대로이고, 보이는 것만 3D로 세운다 ---------- */
function init3D() {
  if (typeof THREE === "undefined") return;
  const T = THREE;
  let rn;
  try {
    rn = new T.WebGLRenderer({ canvas: document.getElementById("g"), antialias: true, powerPreference: "high-performance" });
  } catch (e) {
    return;
  }
  rn.toneMapping = T.ACESFilmicToneMapping;
  rn.toneMappingExposure = 1.6;
  rn.shadowMap.enabled = true;
  rn.shadowMap.type = T.PCFSoftShadowMap;
  const sc = new T.Scene();
  sc.fog = new T.FogExp2(0x0e1620, 0.00034);
  sc.background = new T.Color(0x0c121b);
  const cam = new T.PerspectiveCamera(30, 2, 20, 12000);
  sc.add(cam);
  const r = rng(1234);
  const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.95, metalness: 0 }, o || {}));
  const M = {
    ground: mat(0x8a8072, { roughness: 0.58, metalness: 0.14 }),
    rock: mat(0x7c8688),
    wood: mat(0x7a5c3e),
    hull: mat(0x2f8f8c),
    dark: mat(0x22262b),
    navy: mat(0x2c4468),
    skin: mat(0xe2b08c),
    white: mat(0xf3efe2),
    leg: mat(0x39404a),
    orange: mat(0xd98a3c),
    mud: mat(0x5e5448, { roughness: 0.32, metalness: 0.1 }),
    mudDeep: mat(0x35424a, { roughness: 0.25, metalness: 0.16 }),
    puddle: mat(0x2c4660, { roughness: 0.06, metalness: 0.9 }),
    ripple: mat(0x6a6256, { roughness: 0.5, metalness: 0.2 }),
    weed: mat(0x2c3a30, { roughness: 0.5, metalness: 0.2 }),
    crab: mat(0xa0563e),
    hair: mat(0x1c1a18),
    cabin: mat(0xb9a682),
    boot: mat(0x1b1b1b),
    red: mat(0xa8482f),
    light: mat(0xe9e2cf),
    far: mat(0x1f3238),
    steel: mat(0x151b22),
    shell: mat(0x8d9a96),
    black: new T.MeshBasicMaterial({ color: 0x020304, fog: false }),
    net: new T.MeshBasicMaterial({ color: 0x9a9a8c, wireframe: true }),
    hole: new T.MeshBasicMaterial({ color: 0x050505 }),
    water: new T.MeshStandardMaterial({ color: 0x1f6f74, transparent: true, opacity: 0.74, roughness: 0.18, metalness: 0.3, flatShading: true }),
    sea: mat(0x10424a, { roughness: 0.3, metalness: 0.35 }),
    waterDeep: new T.MeshStandardMaterial({ color: 0x124650, transparent: true, opacity: 0.9, roughness: 0.25, metalness: 0.35, flatShading: true }),
    glow: new T.MeshStandardMaterial({ color: 0x1a1c20, emissive: 0xffb050, emissiveIntensity: 1.8 }),
    teal: new T.MeshStandardMaterial({ color: 0xdff3ee, emissive: 0x66d6c6, emissiveIntensity: 1.6 }),
    tealOff: mat(0x3a4648),
    bird: new T.MeshStandardMaterial({ color: 0xf6f4ec, flatShading: true, emissive: 0x8090a8, emissiveIntensity: 0.45, transparent: true }),
  };
  // 만져질 듯한 겉면(2026-12-29 시험, 같은 날 기본으로): 요철(노멀 맵)·거칠기(러프니스)·맞닿은 자리의 그늘(AO)·깨진 바위 모양
  // ?pbr=n 처럼 적으면 그 가운데 몇 가지만 켠다(n 요철, r 거칠기, a 그늘). ?nopbr 는 예전 겉면
  const PBQ = /[?&](flat|nopbr)\b/.test(location.search) ? null : (location.search.match(/[?&]pbr=([nra]+)/) || [0, "nra"])[1],
    PBN = PBQ && PBQ.includes("n") ? 1 : 0,
    PBR = PBQ && PBQ.includes("r") ? 1 : 0;
  // 질감(2026-12-09): 모양은 3D가 세우고, 겉에는 파이썬으로 만든 무늬(art/tex/)를 입힌다.
  // 세계 좌표에 붙는 삼면 투영이라 모양마다 펼침(UV)을 따로 만들 필요가 없다. 그림을 못 불러오면 예전 단색 그대로다.
  (() => {
    if (/[?&]flat\b/.test(location.search)) return;
    const sv = (document.querySelector('script[src*="draw3d.js"]') || {}).src || "",
      v = (sv.match(/\?v=([^&]+)/) || [])[1] || "0",
      want = [
        [M.ground, "flat", "strata"],
        [M.rock, "rock", "rock"],
        [M.mud, "mud", "strata"],
        [M.mudDeep, "mud_deep", "strata"],
        [M.wood, "wood", "wood"],
        [M.navy, "indigo", "indigo"],
        [M.white, "towel", "towel"],
        [M.shell, "rock", "rock"],
      ];
    const job = fetch("art/tex/meta.json?v=" + v)
      .then((r) => r.json())
      .then((meta) => {
        const ld = new T.TextureLoader(),
          tex = {},
          an = rn.capabilities.getMaxAnisotropy();
        const get = (k, nr) =>
          tex[k + (nr || "")] ||
          (tex[k + (nr || "")] = new Promise((ok, no) =>
            ld.load(
              "art/tex/" + (nr ? k + "_n.jpg" : meta[k].file) + "?v=" + v,
              (t) => {
                t.wrapS = t.wrapT = T.RepeatWrapping;
                t.colorSpace = nr ? T.NoColorSpace : T.SRGBColorSpace;
                t.anisotropy = an;
                ok(t);
              },
              undefined,
              no,
            ),
          ));
        if (PBQ) want.push(
          [mudTop, "mud", "mud", [0.112, 0.089, 0.065]],
          [M.hull, "wood", "wood", [0.195, 0.107, 0.048]],
          [M.cabin, "wood", "wood", [0.195, 0.107, 0.048]],
          [M.light, "rock", "rock", [0.202, 0.238, 0.246]],
          [M.steel, "rock", "rock", [0.202, 0.238, 0.246]],
          [M.dark, "rock", "rock", [0.202, 0.238, 0.246]],
        ); // 펄 윗면(꼭짓점 색이 있는 면): 무늬는 밝기만 얹는다
        return Promise.all(want.map(([m, top, side, tint]) =>
          Promise.all([get(top), get(side)].concat(PBN || PBR ? [get(top, 1), get(side, 1)] : [])).then(([tt, ts, nt, ns]) => {
            m.onBeforeCompile = (sh) => {
              sh.uniforms.tTop = { value: tt };
              sh.uniforms.tSide = { value: ts };
              sh.uniforms.sTop = { value: 1 / meta[top].world };
              sh.uniforms.sSide = { value: 1 / meta[side].world };
              sh.vertexShader = sh.vertexShader
                .replace("#include <common>", "#include <common>\nvarying vec3 vTW;\nvarying vec3 vTN;")
                .replace(
                  "#include <project_vertex>",
                  "#include <project_vertex>\n#ifdef USE_INSTANCING\nvTW=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;vTN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);\n#else\nvTW=(modelMatrix*vec4(transformed,1.0)).xyz;vTN=normalize(mat3(modelMatrix)*objectNormal);\n#endif",
                );
              sh.fragmentShader = sh.fragmentShader
                .replace(
                  "#include <common>",
                  "#include <common>\nuniform sampler2D tTop;uniform sampler2D tSide;uniform float sTop;uniform float sSide;varying vec3 vTW;varying vec3 vTN;float wetK=0.0;\n#define BIGK " +
                    ({ rock: "1.95", wood: "3.4", mud: "4.6", mud_deep: "7.5", strata: "3.6", indigo: "7.0", towel: "0.55" }[side] || "2.0") +
                    "\n",
                )
                .replace(
                  "#include <map_fragment>",
                  "{vec3 nn=abs(normalize(vTN));nn=pow(nn,vec3(6.0));nn/=(nn.x+nn.y+nn.z);" +
                    "vec3 ta=texture2D(tSide,vTW.zy*sSide).rgb;vec3 tb=mix(texture2D(tSide,vTW.xz*sSide).rgb,texture2D(tTop,vTW.xz*sTop).rgb,step(0.0,vTN.y));vec3 tc=texture2D(tSide,vTW.xy*sSide).rgb;" +
                    (tint
                      ? "diffuseColor.rgb*=pow((ta*nn.x+tb*nn.y+tc*nn.z)/vec3(" + tint.join(",") + "),vec3(0.72));"
                      : "diffuseColor.rgb=ta*nn.x+tb*nn.y+tc*nn.z;") +
                    // 무늬가 되풀이되어 보이지 않게 큰 얼룩을 겹친다
                    (PBQ
                      ? "float big=dot(texture2D(tSide,vTW.xy*sSide*0.23+0.37).rgb*nn.z+texture2D(tSide,vTW.xz*sSide*0.19+0.11).rgb*nn.y+texture2D(tSide,vTW.zy*sSide*0.21).rgb*nn.x,vec3(0.333));" +
                        "diffuseColor.rgb*=clamp(0.55+big*BIGK,0.6,1.45);"
                      : "") +
                    // 갯바위 밑동: 물이 드나드는 높이부터 아래로 젖어 짙다
                    (PBQ && m === M.rock ? "wetK=smoothstep(278.0,296.0,-vTW.y+(big-0.24)*90.0);diffuseColor.rgb*=mix(vec3(1.0),vec3(0.34,0.4,0.37),wetK);" : "") +
                    "}",
                );
              if (nt) {
                sh.uniforms.nTop = { value: nt };
                sh.uniforms.nSide = { value: ns };
                sh.fragmentShader = sh.fragmentShader
                  .replace("uniform sampler2D tTop;", "uniform sampler2D nTop;uniform sampler2D nSide;uniform sampler2D tTop;")
                  .replace(
                    "#include <roughnessmap_fragment>",
                    "#include <roughnessmap_fragment>\nvec3 pD=vec3(0.0);{vec3 nn=abs(normalize(vTN));nn=pow(nn,vec3(6.0));nn/=(nn.x+nn.y+nn.z);" +
                      "vec3 na=texture2D(nSide,vTW.zy*sSide).rgb;vec3 nb=mix(texture2D(nSide,vTW.xz*sSide).rgb,texture2D(nTop,vTW.xz*sTop).rgb,step(0.0,vTN.y));vec3 nc=texture2D(nSide,vTW.xy*sSide).rgb;" +
                      (PBR ? "roughnessFactor=clamp((na.b*nn.x+nb.b*nn.y+nc.b*nn.z)*mix(1.0,0.55,wetK),0.08,1.0);" : "") +
                      "na=na*2.0-1.0;nb=nb*2.0-1.0;nc=nc*2.0-1.0;pD=vec3(0.0,na.y,na.x)*nn.x+vec3(nb.x,0.0,nb.y)*nn.y+vec3(nc.x,nc.y,0.0)*nn.z;}",
                  )
                  .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>" + (PBN ? "\nnormal=normalize(normal+mat3(viewMatrix)*pD*1.25);" : ""));
              }
            };
            m.customProgramCacheKey = () => "tri-" + top + "-" + side + (m === M.rock ? "-r" : "") + (PBQ ? "-b" : "") + (nt ? "-p" + PBN + PBR : "") + (tint ? "-t" : "");
            m.needsUpdate = true;
          }).catch(() => {}),
        ));
      })
      .catch(() => {});
    HL_WAIT.push(job);
  })();
  const add = (geo, m, x, y, z, par, noShadow) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    if (!noShadow) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
    (par || sc).add(o);
    return o;
  };
  const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w, h, d), m, x, y, z, par);
  const gbox = (x, y, w, h, z, d, m, par) => box(w, h, d, m, x + w / 2, -(y + h / 2), z, par); // 게임 좌표의 네모(왼쪽 위, 너비, 높이)
  const jit = (g, a) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (r() - 0.5) * a, p.getY(i) + (r() - 0.5) * a, p.getZ(i) + (r() - 0.5) * a);
    g.computeVertexNormals();
    return g;
  };
  const seg = (m, th) => {
    const o = box(1, th || 1, th || 1, m, 0, 0, 0);
    o.castShadow = false;
    return o;
  };
  const setSeg = (o, x1, y1, x2, y2, z) => {
    const dx = x2 - x1,
      dy = y2 - y1,
      L = Math.hypot(dx, dy) || 0.01;
    o.position.set((x1 + x2) / 2, -(y1 + y2) / 2, z || 0);
    o.scale.x = L;
    o.rotation.z = Math.atan2(-dy, dx);
  };
  const fixSeg = (m, th, x1, y1, x2, y2, z) => {
    const o = seg(m, th);
    setSeg(o, x1, y1, x2, y2, z);
    return o;
  };
  // 젖은 면이 비출 하늘(?pbr=r): 노을에서 바다까지의 색 띠 하나. 이것이 없으면 번들거리는 면이 까맣게 보인다
  if (PBR) {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 128;
    const g = c.getContext("2d"),
      l = g.createLinearGradient(0, 0, 0, 128);
    for (const [k, v] of [[0, "#232a44"], [0.3, "#3d3e5a"], [0.44, "#5d566e"], [0.5, "#8a6f74"], [0.52, "#3a3234"], [1, "#1c1816"]]) l.addColorStop(k, v);
    g.fillStyle = l;
    g.fillRect(0, 0, 64, 128);
    const t = new T.CanvasTexture(c);
    t.mapping = T.EquirectangularReflectionMapping;
    t.colorSpace = T.SRGBColorSpace;
    const env = new T.PMREMGenerator(rn).fromEquirectangular(t).texture;
    for (const [m, k] of [[M.puddle, 1], [M.mud, 0.5], [M.mudDeep, 0.4], [M.ground, 0.35], [M.rock, 0.3], [M.hull, 0.35], [M.steel, 0.4]]) {
      m.envMap = env;
      m.envMapIntensity = m.userData.env0 = k;
    }
    M.puddle.color.set(0x6f7c90);
    M.env = env;
  }
  // 빛
  const amb = new T.AmbientLight(0x3a4c6c, 1.2);
  sc.add(amb);
  const moon = new T.DirectionalLight(0x9fb8e0, 1.8);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -560, right: 560, top: 420, bottom: -420, near: 10, far: 2400 });
  sc.add(moon);
  sc.add(moon.target);
  const lampL = new T.PointLight(0xffa24a, 15000, 440, 1.7);
  sc.add(lampL);
  const spL = new T.PointLight(0xa8c0e0, 900, 120, 1.7);
  sc.add(spL);
  const wispL = new T.PointLight(0x66d6c6, 0, 180, 1.7);
  sc.add(wispL);
  const ghostL = GHOST.map((c) => {
    const l = new T.PointLight(0x66d6c6, 0, 115, 1.6);
    l.position.set(c, -190, 10);
    sc.add(l);
    return l;
  });
  const topAt = (x) => {
    let t = 300;
    for (const st of statics) if (!st.hidden && !st.prop && st.h < 700 && x >= st.x && x < st.x + st.w && st.y < t) t = st.y;
    return t;
  };
  // 깨진 바위(2026-12-29): 부딪히는 네모는 그대로 두고 보이는 겉만 깨뜨린다. 아이가 딛는 띠(z -30~26)의 윗면과 양옆은 네모와 같다.
  // 흔들림은 세계 좌표에서 나오므로 맞붙은 바위끼리 틈이 벌어지지 않는다
  const hsh = (a, b, c) => {
    let v = Math.imul((a * 8) | 0, 374761393) ^ Math.imul((b * 8) | 0, 668265263) ^ Math.imul((c * 8) | 0, 2147483647 - 19);
    v = Math.imul(v ^ (v >>> 13), 1274126177);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  };
  const vn = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t;
    const e = (k) => L(L(hsh(X, Y, Z + k), hsh(X + 1, Y, Z + k), u), L(hsh(X, Y + 1, Z + k), hsh(X + 1, Y + 1, Z + k), u), v);
    return L(e(0), e(1), w);
  };
  const crag = (x, y, w, h, z, d, m, k, st) => {
    if (!PBQ) return gbox(x, y, w, h, z, d, m);
    const g = new T.BoxGeometry(w, h, d, Math.max(1, Math.min(60, Math.round(w / 13))), Math.max(1, Math.min(24, Math.round(h / 13))), Math.max(2, Math.round(d / 15))),
      a = g.attributes.position,
      zf = z + d / 2,
      zb = z - d / 2,
      // 옆에 맞붙은 땅의 윗면(그보다 아래는 옆면을 건드리지 않는다)
      nb = (side) => {
        let t = 1e9;
        for (const q of statics) if (q !== st && !q.hidden && !q.prop && Math.abs(side > 0 ? q.x - (x + w) : q.x + q.w - x) < 3 && q.y < t) t = q.y;
        for (const q of MUDS) if (Math.abs(side > 0 ? q.x - (x + w) : q.x + q.w - x) < 3 && t > 300) t = 300;
        return t;
      },
      nl = nb(-1),
      nr = nb(1);
    for (let i = 0; i < a.count; i++) {
      let X = a.getX(i) + x + w / 2,
        Y = y + h / 2 - a.getY(i), // 게임 좌표(아래로 자란다)
        Z = a.getZ(i) + z;
      const X0 = X, Y0 = Y, Z0 = Z,
        n = vn(X0 / 34, Y0 / 26, Z0 / 34 + 9),
        n2 = vn(X0 / 13 + 5, Y0 / 13, Z0 / 13),
        front = Z0 > zf - 0.5,
        back = Z0 < zb + 0.5,
        top = Y0 < y + 0.5,
        off = clamp(Math.max(-30 - Z0, Z0 - 26) / 24, 0, 1); // 딛는 띠에서 멀수록 1
      if (front) {
        // 앞으로만 튀어나온다(뒤로 물러나면 물의 앞면에 먹힌다). 모서리 안쪽의 꼭짓점은 흩뜨려 바둑판처럼 보이지 않게 한다
        Z = zf + 0.6 + (n * 12 + n2 * 4) * k;
        if (X0 > x + 1 && X0 < x + w - 1) X += (hsh(X0, Y0, 3) - 0.5) * 11;
        if (Y0 > y + 1 && Y0 < y + h - 1) Y += (hsh(X0, Y0, 8) - 0.5) * 10;
      }
      if (back) Z = zb + n * 22 * k;
      if (top && k > 0.5) Y = y + off * ((front ? 2.5 : 0) + n2 * 5 + n * 3) * k - (Z0 < -60 ? n * 5 * k : 0);
      const L = X0 < x + 0.5, R = X0 > x + w - 0.5;
      if ((L && Y0 < nl - 8) || (R && Y0 < nr - 8)) X += (L ? 1 : -1) * off * (n * 9 + n2 * 4) * k * Math.min(1, w / 60);
      a.setXYZ(i, X, -Y, Z);
    }
    g.computeVertexNormals();
    return add(g, m, 0, 0, 0);
  };
  // 땅과 바위: 부딪히는 네모 그대로 깊이를 주어 세운다
  for (const st of statics) {
    if (st.hidden || st.prop || st.h >= 700) continue;
    const bot = Math.min(Math.min(st.y, 400) + st.h, 480);
    if (st.boat) {
      gbox(st.x, st.y, st.w, bot - st.y, -8, 46, M.wood);
      continue;
    }
    if (st.wall) {
      const hh = bot - st.y,
        m = st.x + st.w / 2;
      add(jit(new T.CylinderGeometry(st.w * 1.1, st.w * 2.4, hh, 7, 4), 5), M.rock, m, -(st.y + hh / 2), -34).scale.z = 2.6;
      add(jit(new T.IcosahedronGeometry(st.w * 1.3, 0), 4), M.rock, m - 4, -st.y + 2, -30);
      crag(st.x, st.y, st.w, hh, PBQ ? 12 : 20, PBQ ? 64 : 80, M.rock, 0.8, st); // 앞으로 튀어나온 것까지 땅 앞면(60)을 넘지 않게
      continue;
    }
    // 펄 밑에 깔린 땅은 펄 앞면보다 튀어나오지 않게 네모 그대로 둔다(튀어나오면 가는 빛줄기가 샌다)
    if (!st.rock && MUDS.some((q) => q.x < st.x + st.w && q.x + q.w > st.x && st.y > 304)) gbox(st.x, st.y, st.w, bot - st.y, -45, 210, M.ground);
    else crag(st.x, st.y, st.w, bot - st.y, -45, 210, st.rock ? M.rock : M.ground, st.rock ? 1 : 0.35, st);
    if (st.cap) {
      const m = st.x + st.w / 2;
      add(jit(new T.CylinderGeometry(st.w * 0.2, st.w * 0.3, 300 - st.y - 20, 6, 3), 3), M.rock, m, -(st.y + 20 + (300 - st.y - 20) / 2), -70);
    }
    if (st.w > 70 && !st.cap)
      for (let i = 0; i < Math.floor(st.w / 110); i++) {
        const s = 6 + r() * 12;
        add(
          jit(new T.IcosahedronGeometry(s, 0), s * 0.3),
          st.rock ? M.rock : M.ground,
          st.x + 10 + r() * (st.w - 20),
          -st.y + s * 0.2,
          -95 - r() * 45,
        );
      }
  }
  // 웅덩이와 갯골의 물: 가장자리로 갈수록 얕아져 땅에 스민다
  const PUD = M.puddle.clone();
  Object.assign(PUD, { vertexColors: true, transparent: true, depthWrite: false, flatShading: false });
  if (M.env) PUD.userData.env0 = 1;
  const pudGeo = (rad, seg, sd) => {
    if (!PBQ) return new T.CircleGeometry(rad, seg);
    const N = 22, ps = [0, 0, 0], cs = [1, 1, 1, 0.95], id = [];
    [0.62, 0.86, 1.12].forEach((q, k) => {
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2,
          R = rad * q * (1 + 0.2 * Math.sin(t * 2 + sd) + 0.13 * Math.sin(t * 3 + sd * 2.7) + 0.07 * Math.sin(t * 5 + sd * 5.1));
        ps.push(Math.cos(t) * R, Math.sin(t) * R, 0);
        cs.push(1, 1, 1, [0.95, 0.7, 0][k]);
        const j = (i + 1) % N, a = 1 + k * N, b = a - N;
        if (!k) id.push(0, 1 + i, 1 + j);
        else id.push(b + i, a + i, a + j, b + i, a + j, b + j);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(ps, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(cs, 4));
    g.setIndex(id);
    g.computeVertexNormals();
    return g;
  };
  // 갯벌답게: 물결 자국, 고인 물, 게 구멍과 뻘 알갱이
  {
    const flats = statics.filter((st) => !st.hidden && !st.prop && !st.rock && st.h < 700 && st.w >= 40),
      dummy = new T.Object3D();
    const rip = [],
      pel = [],
      hol = [];
    for (const st of flats) {
      const deep = st.y > 305;
      for (let i = 0; i < st.w / 9; i++) {
        const x = st.x + 4 + r() * (st.w - 8),
          z = -146 + r() * 200,
          L = 14 + r() * 40;
        rip.push([x, -st.y - 0.1, z, Math.min(L, st.w * 0.8), (r() - 0.5) * 0.3]);
      }
      if (!deep)
        for (let i = 0; i < st.w / 130; i++) {
          const z = r() < 0.6 ? -135 + r() * 95 : 26 + r() * 26,
            rad = 7 + r() * 14,
            c = add(pudGeo(rad, 9, st.x + i * 1.7), PBQ ? PUD : M.puddle, st.x + rad + r() * Math.max(1, st.w - rad * 2), -st.y + 0.25, z, null, true);
          c.rotation.x = -Math.PI / 2;
          c.scale.y = 0.45 + r() * 0.3;
          c.receiveShadow = true;
        }
      if (!deep)
        for (let i = 0; i < st.w / 55; i++) {
          const x = st.x + 6 + r() * (st.w - 12),
            z = -70 + r() * 122;
          hol.push([x, -st.y + 0.2, z]);
          for (let k = 0; k < 6; k++) {
            const a = r() * 6.3,
              d = 3 + r() * 5;
            pel.push([x + Math.cos(a) * d, -st.y + 0.5, z + Math.sin(a) * d * 0.8]);
          }
        }
    }
    const im = (geo, m, list, fn) => {
      const o = new T.InstancedMesh(geo, m, list.length);
      list.forEach((q, i) => {
        fn(q);
        dummy.updateMatrix();
        o.setMatrixAt(i, dummy.matrix);
      });
      o.receiveShadow = true;
      sc.add(o);
      return o;
    };
    im(new T.BoxGeometry(1, 0.7, 1.5), M.ripple, rip, (q) => {
      dummy.position.set(q[0], q[1], q[2]);
      dummy.rotation.set(0, q[4], 0);
      dummy.scale.set(q[3], 1, 1);
    });
    im(new T.SphereGeometry(0.9, 5, 4), M.ground, pel, (q) => {
      dummy.position.set(q[0], q[1], q[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
    });
    im(new T.CircleGeometry(1.5, 7), M.hole, hol, (q) => {
      dummy.position.set(q[0], q[1], q[2]);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
    });
    // 먼 갯벌: 물 빠진 펄이 멀리까지 이어지고, 갯골이 구불구불 흐른다. 그 위에 김 양식 지주가 줄지어 섰다
    const far = add(new T.PlaneGeometry(5400, 1500, 1, 1).rotateX(-Math.PI / 2), M.ground, 1750, -300.7, -900, null, true);
    far.receiveShadow = true;
    const ribbon = (x0, x1, zf, wf) => {
      const pos = [],
        idx = [],
        col = [];
      let n = 0;
      for (let x = x0; x <= x1; x += 60) {
        const z = zf(x),
          w = wf(x);
        if (PBQ) {
          for (const q of [-0.72, -0.36, 0.36, 0.72]) pos.push(x, -300.4, z + w * q);
          col.push(1, 1, 1, 0, 1, 1, 1, 0.95, 1, 1, 1, 0.95, 1, 1, 1, 0);
          if (n) for (let q = 0; q < 3; q++) idx.push(n * 4 - 4 + q, n * 4 - 3 + q, n * 4 + q, n * 4 - 3 + q, n * 4 + 1 + q, n * 4 + q);
          n++;
          continue;
        }
        pos.push(x, -300.4, z - w / 2, x, -300.4, z + w / 2);
        if (n) {
          const a = (n - 1) * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        n++;
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      if (PBQ) g.setAttribute("color", new T.Float32BufferAttribute(col, 4));
      g.setIndex(idx);
      g.computeVertexNormals();
      const o = new T.Mesh(g, PBQ ? PUD : M.puddle);
      o.receiveShadow = true;
      sc.add(o);
    };
    ribbon(
      -700,
      4300,
      (x) => -250 + Math.sin(x * 0.004) * 46 + Math.sin(x * 0.011) * 18,
      (x) => 26 + Math.sin(x * 0.007) * 12,
    );
    ribbon(
      -700,
      4300,
      (x) => -600 + Math.sin(x * 0.0027 + 1) * 120,
      (x) => 60 + Math.sin(x * 0.005) * 26,
    );
    ribbon(
      200,
      4300,
      (x) => -1050 + Math.sin(x * 0.002 + 2) * 160,
      (x) => 110 + Math.sin(x * 0.004) * 40,
    );
    const poles = [];
    for (const z of [-380, -430, -800, -860])
      for (let x = 260 + ((z * 7) % 40); x < 3950; x += 44) poles.push([x + (r() - 0.5) * 6, z + (r() - 0.5) * 6, 26 + r() * 10, (r() - 0.5) * 0.12]);
    im(new T.CylinderGeometry(1.5, 1.9, 1, 5), M.wood, poles, (q) => {
      dummy.position.set(q[0], -300.7 + q[2] / 2, q[1]);
      dummy.rotation.set(0, 0, q[3]);
      dummy.scale.set(1, q[2], 1);
    });
    for (const z of [-380, -430, -800, -860]) add(new T.BoxGeometry(3690, 0.8, 0.8), M.dark, 2105, -280, z, null, true);
  }
  // 갯바위 밑동의 젖은 띠(물때 자국)
  for (const st of statics) {
    if (PBQ || !st.rock || st.prop || st.cap || st.h >= 700 || st.w < 30) continue;
    const y0 = Math.max(st.y + 6, 280),
      y1 = Math.min(st.y + st.h, 340);
    if (y1 - y0 > 6) gbox(st.x - 0.4, y0, st.w + 0.8, y1 - y0, 60.3, 1.2, M.weed);
  }
  // 칠게: 옆으로 기어 다니다가 아이가 다가오면 구멍으로 숨는다
  const crabs = [];
  for (const x of [330, 470, 610, 900, 1250, 1500, 1600, 2080, 2420, 2520, 3240, 3300, 3580, 3620]) {
    const g = new T.Group();
    box(5, 2.2, 3.6, M.crab, 0, 1.6, 0, g);
    box(2, 1.6, 1.6, M.crab, 3, 2.6, 1.6, g);
    box(1.4, 1.2, 1.2, M.crab, -3, 2.2, 1.4, g);
    for (const dz of [-0.9, 0.9]) add(new T.SphereGeometry(0.5, 4, 3), M.hole, 1.4, 3.4, dz + 1, g);
    g.userData.c = [x + (r() - 0.5) * 30, 30 + r() * 20, r() * 6, 0];
    sc.add(g);
    crabs.push(g);
  }
  // 펄
  const mudHoles = [];
  const mudTop = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.2, metalness: 0.28 });
  if (M.env) {
    mudTop.envMap = M.env;
    mudTop.envMapIntensity = mudTop.userData.env0 = 0.5;
  }
  for (const m of MUDS) {
    gbox(m.x, 303.6, m.w, 21.3, -45, 210, swal(m) ? M.mudDeep : M.mud);
    {
      const sx = Math.max(4, Math.round(m.w / 13)),
        g = new T.PlaneGeometry(m.w, 210, sx, 13).rotateX(-Math.PI / 2),
        pa = g.attributes.position,
        col = [],
        c = swal(m) ? [0.13, 0.18, 0.21] : [0.235, 0.185, 0.14];
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i),
          z = pa.getZ(i),
          e = Math.min(1, (m.w / 2 - Math.abs(x)) / 9, (105 - Math.abs(z)) / 9),
          w = Math.sin(x * 0.09 + z * 0.05) * 0.7 + Math.sin(z * 0.17 - x * 0.03) * 0.5;
        pa.setY(i, e <= 0 ? 0 : (-1.9 + w * 0.9 + (r() - 0.5) * 1.9) * e);
        const k = (0.72 + r() * 0.42) * (1 - 0.18 * Math.max(0, -w)),
          wet = r() < 0.16 ? 1.25 : 1;
        col.push(c[0] * k * wet, c[1] * k * wet, c[2] * k * (wet > 1 ? 1.5 : 1));
      }
      g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      const mm = new T.Mesh(g, mudTop);
      mm.position.set(m.x + m.w / 2, -300.02, -45);
      mm.receiveShadow = true;
      sc.add(mm);
      for (let i = 0; i < m.w / 34; i++) {
        const d = add(pudGeo(4 + r() * 7, 7, m.x + i * 2.3), PBQ ? PUD : M.puddle, m.x + 8 + r() * (m.w - 16), -300.9, -120 + r() * 170, null, true);
        d.rotation.x = -Math.PI / 2;
        d.scale.set(1.5, 0.5 + r() * 0.4, 1);
      }
      for (let i = 0; i < m.w / 40; i++) {
        const b = add(
          jit(new T.IcosahedronGeometry(2.2 + r() * 2.6, 0), 0.7),
          swal(m) ? M.mudDeep : M.mud,
          m.x + 6 + r() * (m.w - 12),
          -302.2,
          -125 + r() * 150,
        );
        b.scale.y = 0.55;
      }
    }
    if (m.holes)
      for (const h of m.holes.concat(m.decoys || [])) {
        const d = add(new T.CircleGeometry(3.4, 8), new T.MeshBasicMaterial({ color: 0x050505, transparent: true }), h, -299.5, 12, null, true);
        d.rotation.x = -Math.PI / 2;
        d.scale.z = 0.6;
        d.userData.hx = h;
        mudHoles.push(d);
      }
  }
  for (const x of STAKE_LIST) {
    const g = new T.Group();
    add(jit(new T.CylinderGeometry(1.9, 2.5, 58, 6, 3), 0.5), M.wood, 0, 29, 0, g);
    add(new T.CylinderGeometry(2.9, 3.2, 12, 6), M.weed, 0, 5, 0, g);
    add(new T.TorusGeometry(2.6, 0.6, 4, 8), M.white, 0, 39, 0, g).rotation.x = Math.PI / 2;
    add(new T.TorusGeometry(2.6, 0.6, 4, 8), M.white, 0, 37.4, 0, g).rotation.x = Math.PI / 2;
    g.position.set(x, -301, -7);
    g.rotation.z = (r() - 0.5) * 0.1;
    sc.add(g);
  }
  for (const o of OYSTERS)
    for (let x = o[0] + 2; x < o[1] - 2; x += 3 + r() * 3) {
      const h = 5 + r() * 6;
      add(new T.ConeGeometry(2 + r() * 2, h, 4), M.shell, x, -300 + h / 2, -40 + r() * 90);
    }
  add(new T.SphereGeometry(8, 7, 5), M.orange, BUOY.x, -300, -22);
  for (const g of GATBAWI)
    add(jit(new T.CylinderGeometry(g.w * 0.5, g.w * 0.7, g.h + 60, 6, 3), 4), M.rock, g.x, -(300 - g.h) - (g.h + 60) / 2, -30).rotation.z =
      -g.tilt * 0.4;
  // 그물 덮인 맨 처음의 몸
  const father = new T.Group();
  sc.add(father);
  {
    const g = jit(new T.SphereGeometry(1, 9, 6), 0.08);
    g.scale(50, 17, 26);
    add(g, M.dark, FATHER.x, -299, -12, father);
    const w = add(g, M.net, FATHER.x, -299, -12, father, true);
    w.scale.setScalar(1.02);
    father.add(fixSeg(M.navy, 5, FATHER.x + 34, 293, FATHER.x + 57, 288, -6));
    add(new T.IcosahedronGeometry(3, 0), M.skin, FATHER.x + 60, -288, -6, father);
    for (let i = -40; i < 46; i += 11) add(new T.SphereGeometry(2, 6, 5), M.orange, FATHER.x + i, -298.5, 15, father);
  }
  const mkBoots = (x, y, z) => {
    const g = new T.Group();
    for (const dz of [-3, 3]) {
      box(5, 12, 5, M.boot, 0, 6, dz, g);
      box(9, 4, 5, M.boot, 2, 2, dz, g);
    }
    g.position.set(x, -y, z);
    sc.add(g);
    return g;
  };
  const fBoots = mkBoots(FATHER.x - 58, 300, -4),
    boots3 = mkBoots(BOOTS.x, 250, 0);
  // 바다: 땅 뒤로 펼쳐진 먼 바다, 그리고 놀이에 쓰이는 물
  {
    const a = add(new T.PlaneGeometry(6000, 6200, 1, 1).rotateX(-Math.PI / 2), M.sea, 1700, -301.5, -3250, null, true);
    a.receiveShadow = true;
    const b = add(new T.PlaneGeometry(10000, 6200, 1, 1).rotateX(-Math.PI / 2), M.sea, 9700, -270, -3250, null, true);
    b.receiveShadow = true;
    const wm = new T.MeshBasicMaterial({ color: 0x2f6a74 });
    for (let i = 0; i < 260; i++)
      add(new T.BoxGeometry(20 + r() * 70, 0.6, 2.4), wm, -600 + r() * 14000, -268.6 - (r() < 0.25 ? 31 : 0), -200 - r() * r() * 3600, null, true);
  }
  const zones = [
    { x: CHANNEL.x, x2: CHANNEL.x2, lv: () => (chLevel < CHANNEL.floor ? chLevel : null) },
    { x: BASIN2.x, x2: BASIN2.x2, lv: () => (t2Level < BASIN2.low - 1 ? t2Level : null) },
    { x: SEA_X, x2: 4700, lv: () => 298 },
    { x: 5400, x2: 5540, lv: () => HARBOR_WL },
    { x: 6000, x2: 6630, lv: () => HARBOR_WL },
    { x: POOL.x, x2: POOL.x2, lv: () => (tideLv() < POOL.floor - 1 ? tideLv() : null) },
    { x: LOWD.x, x2: LOWD.x2, lv: () => (tideLv() < LOWD.floor - 1 ? tideLv() : null) },
    { x: SARI.x, x2: SARI.x2, lv: () => SARI.wl },
    { x: SEA4.x, x2: SEA4.x2, lv: () => SEA4.wl },
  ];
  for (const z of zones) {
    z.m = add(new T.BoxGeometry(z.x2 - z.x, 1, 208), M.water, (z.x + z.x2) / 2, 0, -45, null, true);
    z.m.receiveShadow = true;
  }
  // 먼 풍경: 유달산, 목포대교, 섬들
  const farN0 = sc.children.length;
  for (const [x, h, rad] of [
    [-700, 330, 250],
    [-430, 470, 260],
    [-180, 560, 250],
    [60, 400, 240],
    [300, 300, 230],
    [520, 230, 230],
  ])
    add(jit(new T.ConeGeometry(rad, h, 6, 2), 26), M.far, x, -300 + h / 2 - 12, -2600, null, true).rotation.y = r() * 3;
  {
    add(new T.BoxGeometry(3100, 14, 40), M.steel, 3000, -150, -2400, null, true);
    for (const t of [2500, 3700]) {
      add(new T.BoxGeometry(26, 560, 26), M.steel, t, -30, -2400, null, true);
      for (let j = 1; j < 8; j++) for (const d of [-1, 1]) fixSeg(M.steel, 2.4, t, -230, t + d * j * 80, 150, -2400);
    }
    for (let x = 1500; x < 4520; x += 280) add(new T.BoxGeometry(14, 160, 14), M.steel, x, -228, -2400, null, true);
  }
  for (let x = 5200; x < 15500; x += 900 + r() * 1400) {
    const h = 90 + r() * 150;
    add(jit(new T.ConeGeometry(260 + r() * 240, h, 6, 1), 18), M.far, x, -270 + h / 2 - 10, -2800 - r() * 900, null, true);
  }
  const farCh1 = sc.children.slice(farN0); // 먼 산과 다리(세모와 상자): 그림 배경이 있으면 숨긴다
  // 먼 갯등과 그 위를 걷는 다른 아이들
  add(new T.BoxGeometry(1640, 8, 90), M.ground, 3970, -299, -800, null, true);
  const farKids = FARKIDS.map(() => {
    const g = new T.Group();
    box(7, 12, 5, M.navy, 0, 9, 0, g);
    add(new T.IcosahedronGeometry(3.4, 0), M.skin, 0, 18, 0, g);
    add(new T.CylinderGeometry(3.6, 3.6, 3, 6), M.white, 0, 20, 0, g);
    add(new T.BoxGeometry(4, 5, 4), M.glow, 6, 8, 2, g);
    sc.add(g);
    return g;
  });
  {
    const g = new T.Group();
    box(14, 5, 6, M.navy, 0, 3, 0, g);
    add(new T.IcosahedronGeometry(3, 0), M.skin, -9, 3, 0, g);
    add(new T.BoxGeometry(4, 5, 4), M.glow, 12, 3, 2, g);
    g.position.set(FARBODY / 0.456, 295, -800);
    g.position.y = -295;
    sc.add(g);
  }
  // 하늘: 별, 달, 지는 해, 수평선의 빛
  const stars = (() => {
    const n = 500,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = -3000 + r() * 20000;
      a[i * 3 + 1] = -180 + r() * 2600;
      a[i * 3 + 2] = -7000;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(a, 3));
    const m = new T.PointsMaterial({ color: 0xe8efe8, size: 2, sizeAttenuation: false, fog: false, transparent: true });
    const p = new T.Points(g, m);
    sc.add(p);
    return p;
  })();
  const moonM = add(
    new T.SphereGeometry(110, 12, 10),
    new T.MeshBasicMaterial({ color: 0xe6ead8, fog: false, transparent: true }),
    0,
    0,
    -7000,
    null,
    true,
  );
  const sunM = add(
    new T.CircleGeometry(230, 24),
    new T.MeshBasicMaterial({ color: 0xf0863a, fog: false, transparent: true }),
    0,
    0,
    -7400,
    null,
    true,
  );
  const glowTex = (c0) => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 128;
    const x = c.getContext("2d"),
      g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(" + c0 + ",0)");
    g.addColorStop(1, "rgba(" + c0 + ",1)");
    x.fillStyle = g;
    x.fillRect(0, 0, 4, 128);
    return new T.CanvasTexture(c);
  };
  const hz = (c0) =>
    add(
      new T.PlaneGeometry(24000, 1700),
      new T.MeshBasicMaterial({ map: glowTex(c0), transparent: true, fog: false, depthWrite: false }),
      0,
      560,
      -7600,
      null,
      true,
    );
  const duskG = hz("120,150,150"),
    dawnG = hz("250,206,140");
  // 달빛 줄기와, 맨 앞을 스치는 검은 말뚝과 그물 줄
  {
    const tx = glowTex("160,185,220");
    for (const [px, w, o] of [
      [120, 70, 0.07],
      [330, 36, 0.055],
      [-120, 26, 0.05],
      [520, 50, 0.045],
      [-380, 44, 0.04],
    ]) {
      const m = add(
        new T.PlaneGeometry(w, 620),
        new T.MeshBasicMaterial({
          map: tx,
          transparent: true,
          opacity: o,
          blending: T.AdditiveBlending,
          depthWrite: false,
          fog: false,
          side: T.DoubleSide,
        }),
        px,
        60,
        -430,
        cam,
        true,
      );
      m.rotation.z = 0.62 + Math.PI;
    }
  }
  for (let x = 700; x < 13200; x += 900 + r() * 900) {
    const p = add(new T.BoxGeometry(3 + r() * 2.5, 900, 4), M.black, x, -200, 330, null, true);
    p.rotation.z = (r() - 0.5) * 0.24;
    if (r() < 0.5) {
      const L = 160 + r() * 120;
      fixSeg(M.black, 1.2, x, 60, x + L * 0.5, 96, 330);
      fixSeg(M.black, 1.2, x + L * 0.5, 96, x + L, 66, 330);
      for (let k = 1; k < 4; k++)
        add(new T.SphereGeometry(2.6, 6, 5), M.black, x + (L * k) / 4, -(74 + Math.sin((k / 4) * Math.PI) * 22), 330, null, true);
    }
  }
  // 갯벌에 박힌 방의 물건들: 장롱, 홀로 선 방문, 밥상
  const wdk = mat(0x4a3526),
    paper = mat(0xe6dcc4, { emissive: 0xffc070, emissiveIntensity: 0.3 }),
    brass = mat(0xb8923a);
  const mkWardrobe = (x, z, tilt, sink, y) => {
    const g = new T.Group();
    box(48, 72, 26, wdk, 0, 36, 0, g);
    for (const dx of [-12, 12]) {
      box(21, 62, 1.5, M.wood, dx, 37, 13.4, g);
      add(new T.SphereGeometry(1.6, 6, 5), brass, dx > 0 ? dx - 8 : dx + 8, 38, 15, g);
    }
    box(52, 4, 28, wdk, 0, 74, 0, g);
    g.position.set(x, -(y == null ? topAt(x) : y) - sink, z);
    g.rotation.z = tilt;
    g.rotation.y = y == null ? 0.25 : 0;
    sc.add(g);
    return g;
  };
  const mkDoor = (x, z, open, y) => {
    const g = new T.Group();
    box(4, 74, 5, wdk, -17, 37, 0, g);
    box(4, 74, 5, wdk, 17, 37, 0, g);
    box(38, 4, 5, wdk, 0, 75, 0, g);
    const d = new T.Group();
    d.position.set(-15, 0, 0);
    box(30, 70, 1.6, paper, 15, 36, 0, d);
    for (let i = 1; i < 6; i++) box(30, 1, 2.4, wdk, 15, i * 12, 0, d);
    for (let i = 1; i < 3; i++) box(1, 70, 2.4, wdk, i * 10, 36, 0, d);
    add(new T.TorusGeometry(2, 0.5, 4, 8), brass, 26, 34, 1.6, d);
    d.rotation.y = -open;
    g.add(d);
    g.position.set(x, y == null ? -topAt(x) + 6 : -y, z);
    g.rotation.z = y == null ? 0.05 : 0;
    sc.add(g);
    return g;
  };
  const mkTable = (x, z) => {
    const g = new T.Group();
    add(new T.CylinderGeometry(15, 15, 2, 8), wdk, 0, 9, 0, g);
    for (const [a, b] of [
      [-9, -7],
      [9, -7],
      [-9, 7],
      [9, 7],
    ])
      box(2, 9, 2, wdk, a, 4.5, b, g);
    add(new T.CylinderGeometry(3.4, 2.2, 3, 8), paper, -4, 11.5, 2, g);
    add(new T.CylinderGeometry(2.6, 1.8, 2.4, 8), paper, 5, 11.2, -3, g);
    g.position.set(x, -topAt(x) + 3, z);
    g.rotation.z = -0.16;
    sc.add(g);
    return g;
  };
  mkWardrobe(770, -78, 0.32, 30);
  mkTable(2458, -70);
  mkWardrobe(3262, -84, -0.22, 38);
  mkTable(7790, -64);
  mkWardrobe(9120, -80, 0.4, 34);
  for (const d of DOORS) {
    mkDoor(d.ax, -17, 0.9, d.ay);
    mkDoor(d.bx, -17, 0.9, d.by);
  }
  // 꿈의 방들의 장치
  const RMAT = { wood: M.wood, hull: M.hull, steel: M.steel, white: M.white, rock: M.rock, rot: mat(0x3b352f, { roughness: 1 }) }; // rot: 삭은 널(검게 삭은 나무)
  for (const d of RDECO) gbox(d.x, d.y, d.w, d.h, d.z || 0, d.d || 40, RMAT[d.mat] || M.wood);
  const flowM = FLOWS.map((f) => {
    const a = [],
      n = Math.max(4, Math.round((f.x2 - f.x) / 40));
    for (let i = 0; i < n; i++) a.push(add(new T.BoxGeometry(f.len || 13, 0.6, 1.5), M.white, 0, 0, 0, null, true));
    return a;
  }); // 물살: 수면 위를 흐르는 쪽으로 움직이는 흰 줄
  const pourM = POURS.map((q) =>
    add(new T.BoxGeometry(2.8, 1, 2.8), new T.MeshBasicMaterial({ color: 0x8fd0d2, transparent: true, opacity: 0.8 }), q.x, 0, q.z || 62, null, true),
  ); // 쏟아지는 물줄기
  const buoyMat = mat(0xd4622a, { roughness: 0.55 }), // 부표: 주황 통에 흰 띠, 꼭대기에 작은 깃대
    buoyBand = mat(0xe9e2d0, { roughness: 0.7 });
  const rdynM = RDYN.map((d, k) => {
    if (d.rot) {
      // 삭은 널: 길이가 들쭉날쭉하고 조금씩 뒤틀린 검은 널 석 장(성한 다리와 한눈에 달라 보이게)
      const g = new T.Group();
      [-11, 0, 11].forEach((z, j) => {
        const r = ((k * 7 + j * 13) % 10) / 10,
          m = add(new T.BoxGeometry(d.w - 3 - r * 5, 2.6, 8.5), RMAT.rot, (r - 0.5) * 3, (r - 0.5) * 1.6, z, g);
        m.rotation.z = (r - 0.5) * (d.w > 100 ? 0.006 : 0.07);
        m.rotation.x = (r - 0.5) * 0.3;
      });
      sc.add(g);
      return g;
    }
    if (!d.buoy) return box(d.w, d.h, d.noObj ? 64 : d.d || 34, RMAT[d.mat] || M.wood, 0, 0, 0);
    const g = new T.Group();
    if (d.w > 40) {
      // 긴 부표: 통 여럿 위에 널을 얹어 엮었다
      const n = Math.round(d.w / 34);
      for (let i = 0; i < n; i++) {
        const x = -d.w / 2 + ((i + 0.5) * d.w) / n;
        add(new T.CylinderGeometry(12, 10.5, 11, 8), buoyMat, x, -4, 0, g);
        add(new T.CylinderGeometry(12.3, 12.3, 2.5, 8), buoyBand, x, 0.2, 0, g);
      }
      for (const z of [-8, 0, 8]) add(new T.BoxGeometry(d.w, 2.4, 7), M.wood, 0, 3, z, g);
      sc.add(g);
      return g;
    }
    add(new T.CylinderGeometry(13, 11, 12, 8), buoyMat, 0, -2, 0, g);
    add(new T.CylinderGeometry(13.3, 13.3, 3, 8), buoyBand, 0, 2.6, 0, g);
    add(new T.CylinderGeometry(0.8, 0.8, 16, 4), M.wood, 9, 12, -6, g);
    add(new T.BoxGeometry(7, 4, 0.6), buoyBand, 12.5, 18, -6, g);
    sc.add(g);
    return g;
  });
  // 그물 침대: 두 말뚝 사이에 팽팽히 맨 그물. 내려앉으면 가운데가 출렁인다
  const bounceM = BOUNCE.map((q) => {
    const g = new T.Group(),
      n = Math.max(4, Math.round(q.w / 9));
    for (let i = 0; i <= n; i++) add(new T.BoxGeometry(0.8, 0.8, 44), M.white, q.x + (q.w * i) / n, -q.y - 1, 0, g, true);
    for (const z of [-22, -11, 0, 11, 22]) add(new T.BoxGeometry(q.w, 0.8, 0.8), M.white, q.x + q.w / 2, -q.y - 1, z, g, true);
    sc.add(g);
    for (const x of [q.x - 3, q.x + q.w + 3]) for (const z of [-24, 24]) gbox(x - 2, q.y - 12, 4, Math.max(70, 330 - q.y), z, 4, M.wood);
    return g;
  });
  for (const z of RWZ) {
    const rm = roomAt((z.x + z.x2) / 2);
    z.sink = !!(rm && !keepsBody(rm));
    z.m = add(new T.BoxGeometry(z.x2 - z.x, 1, 208), z.sink ? M.waterDeep : M.water, (z.x + z.x2) / 2, 0, -45, null, true);
    z.m.receiveShadow = true;
    zones.push(z);
  }
  const plugV = new T.Group();
  {
    const wm = new T.MeshBasicMaterial({ color: 0x8fd0d2, transparent: true, opacity: 0.78 });
    const pour = add(new T.BoxGeometry(30, 130, 2.4), wm, O2 + 166, 0, 60.4, plugV, true);
    const st = [];
    for (let i = 0; i < 6; i++) st.push(add(new T.BoxGeometry(1.6, 14, 0.6), M.white, O2 + 154 + i * 4.6, 0, 62, plugV, true));
    const fl = [];
    for (let i = 0; i < 5; i++) fl.push(add(new T.BoxGeometry(1.2, 0.5, 12), M.white, O2 + 155 + i * 5.5, 0, 0, plugV, true));
    plugV.userData = { pour, st, fl, k: 1 };
    sc.add(plugV);
  }
  const rclM = RCLIMB.map((c) => {
    if (c.hz) return new T.Group();
    if (c.net) return add(new T.PlaneGeometry(c.w, c.h, 3, 14), M.net, 0, 0, 4, null, true);
    const g = new T.Group();
    box(1.8, c.h + (c.chain ? 560 : 0), 1.8, c.chain ? M.steel : M.white, 0, c.chain ? 280 : 0, 0, g);
    if (c.chain) {
      const a = add(new T.TorusGeometry(8, 1.8, 5, 8, Math.PI), M.steel, 0, -c.h / 2 + 2, 0, g);
      a.rotation.z = Math.PI;
      box(20, 2.4, 2.4, M.steel, 0, -c.h / 2 + 12, 0, g);
    }
    sc.add(g);
    return g;
  });
  const rropeM = RROPE.map(() => seg(M.white, 1.2));
  const pulley = new T.Group();
  {
    const w = add(new T.CylinderGeometry(7.5, 7.5, 3, 8), M.wood, 0, 0, 0, pulley);
    w.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const sp = box(14, 1.2, 3.6, M.dark, 0, 0, 0, pulley);
      sp.rotation.z = (i * Math.PI) / 4;
    }
    box(2, 9, 5, M.dark, 0, 4, 0, pulley).userData.fix = 1;
    pulley.position.set(O3 + 273, -133, -2);
    sc.add(pulley);
  }
  const rwhM = RWHEEL.map((w) => {
    const m = add(new T.TorusGeometry(9, 1.6, 5, 10), M.steel, w.x, -w.y, -8);
    for (let i = 0; i < 2; i++) box(18, 1.4, 1.4, M.steel, 0, 0, 0, m).rotation.z = (i * Math.PI) / 2;
    fixSeg(M.steel, 2.4, w.x, w.y + 18, w.x, w.y + 9, -8);
    return m;
  });
  const sledsM = [];
  // 헛배 불빛이 닿는 자리: 등에서 바닥까지 옅은 쪽빛 빛기둥과 바닥의 빛 웅덩이. 너비가 곧 붙잡히는 너비다. 붙잡히는 동안 밝아진다
  const mkPool = (r, ly, fy) => {
    const g = new T.Group(),
      h = Math.max(8, fy - ly),
      mk = () => new T.MeshBasicMaterial({ color: 0x66d6c6, transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide }),
      cm = mk(),
      dm = mk();
    const cone = new T.Mesh(new T.ConeGeometry(r, h, 20, 1, true), cm);
    cone.position.y = -(ly + h / 2);
    const disc = new T.Mesh(new T.CircleGeometry(r, 24).rotateX(-Math.PI / 2), dm);
    disc.position.y = -fy + 0.7;
    g.add(cone, disc);
    g.scale.z = 0.42;
    g.position.z = 10;
    sc.add(g);
    return { g, cm, dm };
  };
  const setPool = (q, x, on, t) => {
    q.g.visible = on;
    if (!on) return;
    q.g.position.x = x;
    q.cm.opacity = 0.09 + 0.26 * t;
    q.dm.opacity = 0.2 + 0.45 * t;
    q.cm.color.setHex(0x66d6c6).lerp(WHITE, t * 0.7);
    q.dm.color.copy(q.cm.color);
  };
  const WHITE = new T.Color(0xffffff);
  const floorUnder = (x, y) => {
    let f = y + 70;
    for (const st of statics) if (!st.hidden && x >= st.x && x < st.x + st.w && st.y > y + 10 && st.y < f) f = st.y;
    return f;
  };
  const hideLamp = add(new T.SphereGeometry(6.4, 8, 6), M.teal, 0, -182, 10, null, true),
    hideL = new T.PointLight(0x66d6c6, 0, 170, 1.6);
  sc.add(hideL);
  {
    const k = mat(0x0d1114);
    gbox(O9 + 60, 88, 700, 64, -150, 90, k);
    gbox(O9 + 280, 56, 90, 36, -150, 60, k);
    gbox(O9 + 470, 66, 60, 24, -150, 50, k);
  }
  for (const w of RM.hide.ws) mkWardrobe(w, -20, 0, 0, 250);
  fixSeg(M.wood, 3.4, O3 + 330, 160, O3 + 330, 126, -6);
  for (const O of [O1, O2, O14]) {
    const f = add(new T.PlaneGeometry(2600, 1500, 1, 1).rotateX(-Math.PI / 2), M.ground, O + 400, -300.7, -900, null, true);
    f.receiveShadow = true;
  }
  {
    const b = add(new T.PlaneGeometry(10000, 6200, 1, 1).rotateX(-Math.PI / 2), M.sea, 19000, -270, -3250, null, true);
    b.receiveShadow = true;
  }
  {
    const b = add(new T.PlaneGeometry(2900, 6200, 1, 1).rotateX(-Math.PI / 2), M.sea, 25450, -270, -3250, null, true);
    b.receiveShadow = true;
  }
  const stormLamps = RM.storm.L.map((l) => {
    fixSeg(M.dark, 0.9, l.x, l.y - 30, l.x, l.y - 6, 10);
    const m = add(new T.SphereGeometry(6.4, 8, 6), M.teal, l.x, -l.y, 10, null, true),
      pl = new T.PointLight(0x66d6c6, 0, 170, 1.6);
    pl.position.set(l.x, -(l.y + 8), 10);
    sc.add(pl);
    return [m, pl, l];
  });
  // 꿈의 어긋남: 하늘에 떠 가는 배, 공중을 헤엄치는 짱뚱어
  const skyBoats = [
    [1700, 900, -2300],
    [6200, 1050, -2700],
    [10400, 950, -2500],
    [3900, 1250, -3300],
  ].map(([x, y, z], i) => {
    const g = new T.Group();
    add(jit(new T.BoxGeometry(260, 50, 80, 3, 1, 1), 8), i % 2 ? M.red : M.hull, 0, 0, 0, g, true);
    add(new T.BoxGeometry(70, 50, 56), M.cabin, -30, 50, 0, g, true);
    add(new T.BoxGeometry(5, 150, 5), M.steel, 30, 100, 0, g, true);
    g.position.set(x, y, z);
    g.userData.b = [x, y, i];
    sc.add(g);
    return g;
  });
  const airFish = [];
  for (const [x, y] of [
    [980, 150],
    [2240, 120],
    [3560, 170],
    [5300, 90],
    [8700, 150],
    [11500, 170],
  ])
    for (let i = 0; i < 4; i++) {
      const g = new T.Group();
      add(new T.BoxGeometry(13, 4.4, 4), M.shell, 0, 0, 0, g);
      const tl = box(6, 3.4, 1, M.shell, -9, 0, 0, g);
      add(new T.SphereGeometry(1.4, 5, 4), M.white, 4.6, 1.8, 1.7, g);
      box(4, 4, 0.8, M.hull, -1, 3.6, 0, g);
      g.userData.f = [x + i * 34 - 50, y + (i % 2) * 26, i * 1.7 + x, tl];
      sc.add(g);
      airFish.push(g);
    }
  // 아이, 누운 몸, 상자, 등불, 넋, 도깨비불
  function mkChild() {
    const g = new T.Group(),
      o = { g };
    o.legL = new T.Group();
    o.legL.position.set(-2, 10, 0);
    box(2.6, 10, 3, M.leg, 0, -5, 0, o.legL);
    g.add(o.legL);
    o.legR = new T.Group();
    o.legR.position.set(2, 10, 0);
    box(2.6, 10, 3, M.leg, 0, -5, 0, o.legR);
    g.add(o.legR);
    o.bootL = box(3.4, 5, 3.8, M.boot, 0.6, -8, 0, o.legL);
    o.bootR = box(3.4, 5, 3.8, M.boot, 0.6, -8, 0, o.legR);
    add(new T.CylinderGeometry(3.5, 5.6, 11.5, 7), M.navy, 0, 15.2, 0, g).scale.z = 0.72;
    box(1, 5, 0.6, M.white, 3.4, 16.5, 1.2, g);
    add(new T.IcosahedronGeometry(4.3, 1), M.skin, 0.6, 24.6, 0, g);
    add(new T.SphereGeometry(4.5, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.62), M.hair, 0.2, 24.9, 0, g).rotation.z = 0.5;
    for (const dz of [-1.6, 1.6]) add(new T.SphereGeometry(0.55, 5, 4), M.hole, 4.5, 24.9, dz, g);
    o.shoeL = box(3.6, 1.8, 3.2, M.dark, 0.5, -9.6, 0, o.legL);
    o.shoeR = box(3.6, 1.8, 3.2, M.dark, 0.5, -9.6, 0, o.legR);
    o.towel = new T.Group();
    add(new T.CylinderGeometry(4.7, 4.8, 3.4, 8), M.white, 0.6, 26.6, 0, o.towel);
    o.tail = box(6, 1.3, 2.4, M.white, -5.4, 25.4, 0, o.towel);
    g.add(o.towel);
    o.armF = new T.Group();
    o.armF.position.set(1, 19, 3.6);
    box(2.3, 8, 2.3, M.navy, 0, -4, 0, o.armF);
    add(new T.IcosahedronGeometry(1.5, 0), M.skin, 0, -8.6, 0, o.armF);
    g.add(o.armF);
    o.armB = new T.Group();
    o.armB.position.set(-1, 19, -3.6);
    box(2.3, 8, 2.3, M.navy, 0, -4, 0, o.armB);
    g.add(o.armB);
    sc.add(g);
    return o;
  }
  function poseChild(o, x, y, face, walkT, moving, air, armOut, age) {
    o.g.position.set(x, -y, 0);
    o.g.rotation.y = face > 0 ? 0 : Math.PI;
    const k = AGESC[age] || 1;
    o.g.scale.setScalar(k);
    const sw = moving && !air ? Math.sin(walkT * 15) * 0.7 : 0;
    o.legL.rotation.z = air ? 0.5 : sw;
    o.legR.rotation.z = air ? -0.6 : -sw;
    o.armB.rotation.z = air ? -0.8 : -sw * 0.8;
    o.armF.scale.y = o.armB.scale.y = 1;
    o.armF.rotation.z = armOut ? 1.15 : air ? 0.9 : sw * 0.8;
    o.towel.visible = age < 2;
    o.bootL.visible = o.bootR.visible = age >= 2;
    o.shoeL.visible = o.shoeR.visible = age < 2;
    o.tail.rotation.z = 0.4 + Math.sin(time * 9) * (moving || air ? 0.35 : 0.08);
  }
  const hero = mkChild(),
    kidM = mkChild();
  const lanternM = new T.Group();
  box(6, 7.4, 6, M.glow, 0, 0, 0, lanternM);
  box(8.6, 1.4, 8.6, M.dark, 0, -4.4, 0, lanternM);
  {
    const rf = add(new T.ConeGeometry(6.4, 3.6, 4), M.dark, 0, 5.4, 0, lanternM);
    rf.rotation.y = Math.PI / 4;
    for (const [a, b] of [
      [-3.4, -3.4],
      [3.4, -3.4],
      [-3.4, 3.4],
      [3.4, 3.4],
    ])
      box(0.9, 8, 0.9, M.dark, a, 0, b, lanternM);
    add(new T.TorusGeometry(3, 0.5, 4, 8, Math.PI), M.dark, 0, 7, 0, lanternM);
  }
  sc.add(lanternM);
  const flare = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d"),
      g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,200,120,1)");
    g.addColorStop(0.3, "rgba(255,150,60,.35)");
    g.addColorStop(1, "rgba(255,120,40,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    s.scale.set(46, 46, 1);
    sc.add(s);
    return s;
  })();
  const bodies = [],
    crates = [];
  const soulM = [0, 1, 2].map(() => {
    const g = new T.Group();
    box(7, 2.6, 2.6, M.white, 0, 0, 0, g);
    const a = box(1, 0.8, 7, M.white, 0, 1, 3.5, g),
      b = box(1, 0.8, 7, M.white, 0, 1, -3.5, g);
    g.userData.w = [a, b];
    g.visible = false;
    sc.add(g);
    return g;
  });
  function mkBody() {
    const g = new T.Group();
    add(jit(new T.BoxGeometry(20, 8, 10), 0.8), M.navy, 2, 4, 0, g);
    add(new T.IcosahedronGeometry(4, 1), M.skin, -10.6, 4.4, 0, g);
    const t = new T.Group();
    add(new T.CylinderGeometry(4.3, 4.3, 3, 7), M.white, -12.6, 4.6, 0, t).rotation.z = Math.PI / 2;
    box(2, 1.2, 5, M.white, -16, 1, 2, t);
    g.add(t);
    g.userData.t = t;
    sc.add(g);
    return g;
  }
  const bird = new T.Group(),
    bw = [];
  {
    add(jit(new T.IcosahedronGeometry(6.4, 0), 1), M.bird, 0, 17, 0, bird).scale.set(1.5, 0.8, 0.85);
    const n = add(new T.CylinderGeometry(0.9, 1.3, 14, 5), M.bird, 8.6, 25, 0, bird);
    n.rotation.z = -0.4;
    add(new T.IcosahedronGeometry(2.5, 0), M.bird, 11.4, 32, 0, bird);
    const bk = add(new T.ConeGeometry(0.9, 8, 4), M.orange, 16.4, 31.6, 0, bird);
    bk.rotation.z = -Math.PI / 2;
    add(new T.ConeGeometry(3, 10, 4), M.bird, -11, 16.4, 0, bird).rotation.z = Math.PI / 2 + 0.25;
    add(new T.ConeGeometry(0.5, 6, 4), M.bird, 11.6, 35.4, 0, bird).rotation.z = 0.9;
    for (const dz of [-1.4, 1.4]) {
      box(0.7, 7, 0.7, M.dark, 0.8, 9.6, dz, bird).rotation.z = -0.25;
      box(0.7, 7, 0.7, M.dark, 0.6, 3.4, dz, bird).rotation.z = 0.2;
      box(3, 0.6, 0.7, M.dark, 1.6, 0.3, dz, bird);
    }
    for (const d of [-1, 1]) {
      const w = new T.Group();
      w.position.set(-1, 19, d * 4);
      box(9, 1, 12, M.bird, 0, 0, d * 6, w);
      bird.add(w);
      bw.push([w, d]);
    }
    sc.add(bird);
  }
  const wispM = add(new T.IcosahedronGeometry(7, 0), M.teal, 0, 0, 6, null, true);
  const fishM = [0, 1, 2, 3, 4].map(() => {
    const g = new T.Group();
    add(new T.BoxGeometry(12, 4, 4), M.shell, 0, 2, 0, g);
    add(new T.SphereGeometry(1.3, 5, 4), M.white, 4.4, 4.2, 1.6, g);
    g.position.z = 14;
    sc.add(g);
    return g;
  });
  // 2장: 포구
  for (const n of NETS) {
    add(new T.PlaneGeometry(n.w, n.h, 3, 12), M.net, n.x + n.w / 2, -(n.y + n.h / 2), 61, null, true);
    fixSeg(M.wood, 3, n.x - 3, 300, n.x - 3, n.y - 10, 61);
    fixSeg(M.wood, 3, n.x - 6, n.y - 8, n.x + n.w + 8, n.y - 8, 61);
  } // 덕장 그물은 바위 앞면 모서리에 걸려 있다(바위에 가려지지 않게)
  let heroZ = 0;
  // 파이썬으로 그린 아이(js/paint.js의 조각 그림)를 3D 안에 판으로 세운다. 그림을 못 불러오면 3D 아이 그대로
  const KS = { c: document.createElement("canvas"), lie: {} };
  {
    KS.c.width = KS.c.height = 384; // 48단위 × 8px. 발은 (24, 40)
    KS.x = KS.c.getContext("2d");
    KS.tex = new T.CanvasTexture(KS.c);
    KS.tex.colorSpace = T.SRGBColorSpace;
    const sm = (tex) =>
      new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, color: 0xb4b4b4, emissive: 0xffffff, emissiveIntensity: 0.26, transparent: true, alphaTest: 0.02, side: T.DoubleSide, roughness: 1, metalness: 0 });
    const dm = (tex) => new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    KS.sm = sm;
    KS.dm = dm;
    KS.mesh = new T.Mesh(new T.PlaneGeometry(48, 48), sm(KS.tex));
    KS.mesh.customDepthMaterial = dm(KS.tex);
    KS.mesh.castShadow = true;
    KS.mesh.visible = false;
    sc.add(KS.mesh);
  }
  if (/[?&]dbg\b/.test(location.search)) window.__KS = KS;
  const kidReady = () => typeof PAINT !== "undefined" && PAINT.ready && PAINT.img.ad_head && !/[?&]box\b/.test(location.search);
  // 3D 아이가 하던 몸짓(오르기·매달리기·당기기·붙잡기)을 그림 아이의 관절로 옮긴다
  function kidPose3() {
    const P = kidPose(),
      Q = Object.assign({}, P),
      a = Math.sin(p.walkT * 9),
      both = p.hang || (p.climb && p.climb2);
    if (both) {
      Q.uaF = -3.0 + a * 0.25;
      Q.faF = Q.uaF;
      Q.uaB = -3.0 - a * 0.25;
      Q.faB = Q.uaB;
      Q.thF = -0.35 - a * 0.3;
      Q.thB = 0.15 + a * 0.3;
      Q.shF = Q.thF + 0.5;
      Q.shB = Q.thB + 0.5;
      Q.lean = 0;
    } else if (p.climb) {
      Q.uaB = -2.9 + a * 0.3;
      Q.faB = Q.uaB - 0.1;
      Q.thF = -0.45 - 0.5 * Math.max(0, a);
      Q.thB = -0.45 - 0.5 * Math.max(0, -a);
      Q.shF = Q.thF + 1.0;
      Q.shB = Q.thB + 1.0;
      Q.lean = 0;
    } else if (p.ropePull || p.wheel) {
      Q.uaF = -1.45 + a * 0.35;
      Q.faF = Q.uaF - 0.15;
      Q.uaB = -1.45 - a * 0.35;
      Q.faB = Q.uaB - 0.15;
      Q.lean = -0.22 + a * 0.06;
      Q.thF = -0.35;
      Q.thB = 0.3;
      Q.shF = -0.1;
      Q.shB = 0.35;
    } else if (p.held && p.onGround) {
      const want = inp("right") - inp("left"),
        push = want === p.face,
        pull = want === -p.face,
        low = p.held.type === "body";
      Q.uaB = low ? -0.9 : -1.35;
      Q.faB = Q.uaB - 0.1;
      if (!lantern.held) {
        Q.uaF = Q.uaB + 0.1;
        Q.faF = Q.faB;
      } else Q.uaF = Q.faF = 0.5;
      Q.lean = push ? 0.32 : pull ? -0.26 : low ? 0.2 : 0.05;
    } else if (p.brace) {
      Q.uaB = -1.3;
      Q.faB = -1.4;
      Q.lean = -0.12;
    }
    return Q;
  }
  // 꿈의 문을 지날 때: 문 선 너머로 들어간 몸은 보이지 않고, 나오는 문에서는 몸이 문에서 빠져나온다
  function doorCut() {
    if (!lantern.held) return null;
    const c = p.x + 7,
      f = p.y + p.h,
      dir = p.vx > 1 ? 1 : p.vx < -1 ? -1 : p.face;
    for (const d of DOORS)
      for (const [X, Y] of [
        [d.ax, d.ay],
        [d.bx, d.by],
      ])
        if (Math.abs(c - X) < 16 && Math.abs(f - Y) < 6) {
          const side = Math.abs(c - X) < 0.5 ? -dir : c < X ? 1 : -1; // 가릴 쪽: 1이면 X보다 오른쪽
          return [X, side, Math.abs(c - X)];
        }
    return null;
  }
  function drawKidSprite() {
    if (!KS.t) {
      KS.t = document.createElement("canvas");
      KS.t.width = KS.t.height = 384;
    }
    const t = KS.t.getContext("2d");
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.clearRect(0, 0, 384, 384);
    t.setTransform(8, 0, 0, 8, 24 * 8, 40 * 8);
    const q = (p.land > 0 ? p.land / 0.14 : 0) * 0.08;
    t.scale(1 + q, 1 - q);
    PCX = t;
    PAINT.set = AGE >= 2 ? "ad_" : "kid_";
    try {
      drawKidRig(kidPose3());
    } finally {
      PCX = null;
      PAINT.set = "kid_";
    }
    // 바탕에 묻히지 않게 둘레에 옅은 어둠을 두른다
    const g = KS.x;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 384, 384);
    g.filter = "drop-shadow(0 0 2px rgba(10,8,14,0.9))";
    g.drawImage(KS.t, 0, 0);
    g.filter = "none";
    const cut = (KS.cut = doorCut());
    if (cut) {
      const k = AGESC[AGE] || 1,
        [X, side] = cut,
        u = 24 + ((X - (p.x + 7)) / k) * p.face, // 문 선이 그림의 어느 세로줄인지
        right = side * p.face > 0, // 그림에서 지울 쪽
        px = u * 8,
        gr = g.createLinearGradient(px - 6, 0, px + 6, 0);
      gr.addColorStop(0, right ? "rgba(0,0,0,0)" : "rgba(0,0,0,1)");
      gr.addColorStop(1, right ? "rgba(0,0,0,1)" : "rgba(0,0,0,0)");
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = gr;
      g.fillRect(px - 6, 0, 12, 384);
      g.fillStyle = "#000";
      if (right) g.fillRect(px + 6, 0, 384, 384);
      else g.fillRect(0, 0, Math.max(0, px - 6), 384);
      g.globalCompositeOperation = "source-over";
    }
    KS.tex.needsUpdate = true;
  }
  // 에필로그에서 뒤따르는 흰 수건 아이: 앞의 아이와 같은 그림을 다른 판에 그린다
  const KF = { P: { lean: 0, thF: 0, thB: 0, shF: 0, shB: 0, uaF: 0, faF: 0, uaB: 0, faB: 0, head: 0, tail: 0.25, land: 0 }, w: 0 };
  function drawFollower() {
    if (!KF.c) {
      KF.c = document.createElement("canvas");
      KF.t = document.createElement("canvas");
      KF.c.width = KF.c.height = KF.t.width = KF.t.height = 384;
      KF.tex = new T.CanvasTexture(KF.c);
      KF.tex.colorSpace = T.SRGBColorSpace;
      KF.mesh = new T.Mesh(KS.mesh.geometry, KS.sm(KF.tex));
      KF.mesh.customDepthMaterial = KS.dm(KF.tex);
      KF.mesh.castShadow = true;
      sc.add(KF.mesh);
    }
    KF.w += ((kid.moving ? 1 : 0) - KF.w) * 0.15; // 걷다 서면 다리가 서서히 모인다
    const P = KF.P,
      sw = Math.sin(kid.t * 15) * KF.w,
      cw = Math.cos(kid.t * 15) * KF.w;
    P.lean = 0.1 * KF.w + Math.sin(time * 1.6 + 1) * 0.015;
    P.thF = -0.55 * sw;
    P.thB = 0.55 * sw;
    P.shF = P.thF + 0.85 * Math.max(0, -cw) + 0.05;
    P.shB = P.thB + 0.85 * Math.max(0, cw) + 0.05;
    P.uaF = -0.5 * sw;
    P.faF = P.uaF - 0.3;
    P.uaB = 0.5 * sw;
    P.faB = P.uaB - 0.35;
    P.tail = 0.25 + 0.8 * KF.w + Math.sin(time * 3 + 1) * 0.12;
    const t = KF.t.getContext("2d");
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.clearRect(0, 0, 384, 384);
    t.setTransform(8, 0, 0, 8, 24 * 8, 40 * 8);
    PCX = t;
    PAINT.set = "kid_";
    try {
      drawKidRig(P);
    } finally {
      PCX = null;
    }
    const g = KF.c.getContext("2d");
    g.clearRect(0, 0, 384, 384);
    g.filter = "drop-shadow(0 0 2px rgba(10,8,14,0.9))";
    g.drawImage(KF.t, 0, 0);
    g.filter = "none";
    KF.tex.needsUpdate = true;
  }
  // 쓰러진 몸: 누운 아이(어른) 그림 한 장을 만들어 두고 몸마다 판으로 세운다
  function lieTex(adult) {
    const key = adult ? "ad" : "kid";
    if (!KS.lie[key]) {
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = 192;
      const g = c.getContext("2d");
      g.setTransform(8, 0, 0, 8, 20 * 8, 12 * 8);
      g.rotate(Math.PI / 2);
      g.translate(0, 13);
      g.filter = "brightness(0.8) saturate(0.7)";
      PCX = g;
      PAINT.set = adult ? "ad_" : "kid_";
      try {
        drawKidRig(LYING);
      } finally {
        PCX = null;
        PAINT.set = "kid_";
      }
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      KS.lie[key] = { m: KS.sm(t), d: KS.dm(t) };
    }
    return KS.lie[key];
  }
  gbox(5236, 178, 44, 17, -40, 4, M.cabin);
  fixSeg(M.wood, 2, 5240, 210, 5240, 194, -40);
  fixSeg(M.wood, 2, 5276, 210, 5276, 194, -40);
  {
    const b = BOATD;
    gbox(b.x, b.y, b.w, 24, 0, 46, M.hull);
    box(3, 7, 3, M.wood, b.x + 4, -b.y + 3.5, 14);
    box(3, 7, 3, M.wood, b.x + b.w - 4, -b.y + 3.5, 14);
  }
  fixSeg(M.wood, 4, DAVX, 140, DAVX, 84, -12);
  fixSeg(M.wood, 4, DAVX, 85, HOOKX - 5, 85, -12);
  const netBag = add(new T.SphereGeometry(1, 8, 6), M.net, HOOKX, 0, 0, null, true),
    netLine = seg(M.dark, 0.9),
    netLad = add(
      new T.PlaneGeometry(NETR.w, BOATD.y - 34 - NETR.top, 3, 16),
      M.net,
      NETR.x + NETR.w / 2,
      -(NETR.top + (BOATD.y - 34 - NETR.top) / 2),
      4,
      null,
      true,
    );
  gbox(KPOST - 5, 116, 10, 24, -6, 10, M.wood);
  const knotS = [];
  for (let i = 0; i < 7; i++) knotS.push(add(new T.SphereGeometry(2.6, 6, 5), M.white, KPOST + 14 + i * 11, -136, -4, null, true));
  const ropeA = fixSeg(M.white, 1.6, KPOST, 126, KEDGE, 138.5, -4),
    ropeB = seg(M.white, 1.6),
    ropeC = seg(M.white, 1.4),
    ropeD = seg(M.white, 1.4);
  fixSeg(M.wood, 5, KFAR.x, 300, KFAR.x, KFAR.y - 6, -4);
  const raftM = box(90, 6, 36, M.wood, 0, 0, 0);
  for (let i = 0; i < 5; i++) box(12, 6, 30, M.wood, -36 + i * 18, -5, 0, raftM);
  fixSeg(M.white, 1.3, KEDGE, 150, 6030, 232, -5);
  fixSeg(M.white, 1.3, 6030, 232, 6652, 232, -5);
  for (let x = 6070; x < 6600; x += 90) add(new T.SphereGeometry(4, 6, 5), M.orange, x, -235, -5);
  fixSeg(M.wood, 3, 6652, 250, 6652, 226, -16);
  const pullLine = seg(M.dark, 0.9);
  fixSeg(M.wood, 4.4, 6838, 150, 6838, 85, -14);
  fixSeg(M.wood, 4.4, 6838, 86, 6742, 86, -14);
  const cargoBag = add(new T.SphereGeometry(1, 8, 6), M.net, 0, 0, 0, null, true);
  cargoBag.visible = false;
  const loadB = new T.Group();
  {
    add(jit(new T.IcosahedronGeometry(9, 0), 1.5), M.wood, 0, 0, 0, loadB).scale.set(1.5, 1, 1.2);
    const n = add(new T.SphereGeometry(10.5, 8, 6), M.net, 0, 0, 0, loadB, true);
    n.scale.set(1.5, 1, 1.2);
    sc.add(loadB);
  }
  const cr = [crA, crB].map(() => ({ m: box(1, 4, 30, M.wood, 0, 0, 0), l: seg(M.dark, 0.9), a: seg(M.dark, 0.7), b: seg(M.dark, 0.7) }));
  // 3장: 수문, 정치망
  gbox(GATE.x - 3, 84, GATE.w + 6, 10, 0, 44, M.steel);
  gbox(GATE.x - 3, 92, 3, 208, 22, 3, M.steel);
  gbox(GATE.x + GATE.w, 92, 3, 208, 22, 3, M.steel);
  const gateM = box(GATE.w, 140, 40, M.wood, GATE.x + GATE.w / 2, 0, 0);
  fixSeg(M.wood, 4, LEVER.x, 300, LEVER.x, LEVER.y + 3, -10);
  add(new T.SphereGeometry(3, 6, 5), M.steel, LEVER.x, -LEVER.y, -10);
  const lvBeamM = seg(M.wood, 3.4),
    lvRopeM = seg(M.white, 1),
    lvGripM = box(3, 7, 3, M.wood, 0, 0, 0);

  for (const x of [SARI.net + 2, SARI.x2 - 4]) fixSeg(M.wood, 3, x, 330, x, 226, -10);
  add(new T.PlaneGeometry(SARI.x2 - SARI.x - 6, 70, 12, 6), M.net, (SARI.x + SARI.x2) / 2, -272, -26, null, true);
  // 4장: 어선, 조각, 헛배, 흰 천의 길
  gbox(9600, 250, 500, 44, 0, 64, M.hull);
  gbox(9600, 216, 8, 34, 0, 64, M.hull);
  gbox(9598, 212, 12, 4, 0, 68, M.wood);
  gbox(9726, 206, 52, 44, -20, 20, M.cabin);
  gbox(9720, 200, 64, 6, -20, 24, M.wood);
  fixSeg(M.wood, 4, 9840, 250, 9840, 128, -12);
  fixSeg(M.dark, 0.8, 9840, 132, 9700, 236, -12);
  fixSeg(M.dark, 0.8, 9840, 132, 9990, 236, -12);
  fixSeg(M.dark, 0.8, 9840, 132, 10096, 246, -12);
  const mkPost = (x, y) => {
    const g = new T.Group();
    box(3.4, 24, 3.4, M.wood, 0, 12, 0, g);
    add(new T.TorusGeometry(3.2, 0.7, 4, 8), M.steel, 3.6, 14, 0, g);
    g.position.set(x, -y, -8);
    sc.add(g);
    return g;
  };
  for (const h of [9700, 9840, 9990]) mkPost(h, 250);
  const debM = debris.map((d) => box(d.w + 4, 9, 44, M.wood, d.x + d.w / 2, 0, 0)),
    debPost = mkPost(10295, 256);
  gbox(10500, 250, 600, 44, 0, 64, M.hull);
  {
    const k = mat(0x0d1114);
    gbox(10560, 88, 590, 64, -150, 90, k);
    gbox(10760, 56, 90, 36, -150, 60, k);
    gbox(10900, 66, 60, 24, -150, 50, k);
    fixSeg(k, 3, 10720, 96, 10716, 20, -150);
    fixSeg(k, 3, 11000, 90, 11004, 24, -150);
  }
  // 헛배의 팔: 불빛 아래 머물면 아이 쪽으로 뻗어 온다(왜 쓰러지는지 보이게, 2026-12-09)
  const ghostArm = GHOST.map(() => [seg(M.shell, 1.1), seg(M.shell, 1.1)]);
  const ghostM = GHOST.map((c) => {
    fixSeg(M.dark, 0.9, c, 150, c, 176, 10);
    return add(new T.SphereGeometry(6.4, 8, 6), M.teal, c, -182, 10, null, true);
  });
  const ghostPool = GHOST.map(() => mkPool(GHOST_R, 186, 250));
  const stormPool = RM.storm.L.map((l) => mkPool(l.r, l.y + 4, floorUnder(l.x, l.y)));
  const hidePool = mkPool(60, 186, 250);
  gbox(CLOTH.x, CLOTH.y, CLOTH.x2 - CLOTH.x, 3, 0, 26, M.white);
  for (let i = 0; i < 11; i++) {
    const b = mkBody();
    b.position.set(CLOTH.x + 40 + i * 70, -(CLOTH.y + 12), ((i % 3) - 1) * 5);
    b.rotation.y = i % 2 ? 0 : Math.PI;
    b.userData.t.visible = i % 3 < 2;
  }
  const waveM = add(new T.CylinderGeometry(46, 46, 96, 10, 1, false, 0, Math.PI), mat(0x2f7e7c), 0, -252, 0);
  waveM.rotation.x = Math.PI / 2;
  waveM.rotation.y = Math.PI / 2;
  const rain = (() => {
    const n = 420,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (r() - 0.5) * 900;
      a[i * 3 + 1] = (r() - 0.5) * 460;
      a[i * 3 + 2] = -300 + r() * 420;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(a, 3));
    const p = new T.Points(
      g,
      new T.PointsMaterial({ color: 0xcfd8dc, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.7, fog: false }),
    );
    p.position.z = -520;
    cam.add(p);
    return p;
  })();
  // 5장: 등대
  add(jit(new T.CylinderGeometry(40, 48, 110, 10, 3), 1.2), M.light, 12447, -123, -12);
  gbox(12402, 60, 92, 8, -10, 64, M.light);
  for (const [x, z] of [
    [12406, 18],
    [12488, 18],
    [12406, -38],
    [12488, -38],
  ])
    fixSeg(M.steel, 2.6, x, 60, x, 12, z);
  add(new T.ConeGeometry(58, 22, 8), M.red, 12447, -1, -10);
  const lensM = add(
    new T.IcosahedronGeometry(9, 1),
    new T.MeshStandardMaterial({ color: 0xcfe0e0, emissive: 0xffb050, emissiveIntensity: 0, transparent: true, opacity: 0.8, flatShading: true }),
    LENS.x,
    -LENS.y,
    -14,
    null,
    true,
  );
  fixSeg(M.steel, 2, LENS.x, LENS.y + 9, LENS.x, 60, -14);
  fixSeg(M.steel, 1.6, 12378, 84, 12378, 50, 8);
  fixSeg(M.steel, 1.6, 12392, 84, 12392, 50, 8);
  for (let y = 57; y < 84; y += 9) fixSeg(M.steel, 1.1, 12378, y, 12392, y, 8);
  fixSeg(M.steel, 1.3, 12379, 97, 12381, 112, 8);
  fixSeg(M.steel, 1.3, 12392, 170, 12386, 178, 8); // 끊어진 사다리의 아래쪽
  const beamM = add(
    new T.ConeGeometry(150, 1700, 14, 1, true),
    new T.MeshBasicMaterial({
      color: 0xf6b25a,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
      side: T.DoubleSide,
    }),
    0,
    0,
    0,
    null,
    true,
  );
  beamM.geometry.translate(0, -850, 0);
  beamM.rotation.z = Math.PI / 2;
  const beamP = new T.Group();
  beamP.position.set(LENS.x, -LENS.y, -14);
  beamP.add(beamM);
  sc.add(beamP);
  const lensL = new T.PointLight(0xffb050, 0, 420, 1.6);
  lensL.position.set(LENS.x, -LENS.y, 10);
  sc.add(lensL);
  const C = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k);
  let camVO = 0;
  function resize3() {
    rn.setPixelRatio(DPR);
    rn.setSize(W, H, false);
    const c = rn.domElement;
    c.style.width = W + "px";
    c.style.height = H + "px";
  }
  // 먼 배경: 파이썬으로 그린 하늘·구름·먼 풍경·바다를 3D 뒤의 배경 그림으로 깐다(?flat 이면 쓰지 않는다)
  // 1장은 art/ch1(해 질 녘과 밤 두 벌), 2~5장과 꿈의 방은 art/bg(make_bg.py)
  const BK = { img: {}, meta: {}, n: 0, need: 0, ready: false, c: null, x: null, tex: null };
  if (!/[?&]flat\b/.test(location.search) && typeof Image !== "undefined") {
    const sv = (document.querySelector('script[src*="draw3d.js"]') || {}).src || "",
      v = (sv.match(/\?v=([^&]+)/) || [])[1] || "0";
    const load = (dir, keys) =>
      fetch(dir + "meta.json?v=" + v)
        .then((q) => q.json())
        .then((m) =>
          Promise.all(
            keys(m).map(
              (k) =>
                new Promise((ok) => {
                  const im = new Image();
                  im.onload = ok;
                  im.onerror = ok;
                  im.src = dir + m[k].file + "?v=" + v;
                  BK.img[k] = im;
                  BK.meta[k] = m[k];
                }),
            ),
          ),
        );
    const job = Promise.all([
      load("art/ch1/", () => ["clouds", "hills", "flats_far", "flats_mid"].flatMap((k) => [k + "_dusk", k + "_night"]).concat(["hills_dawn", "flats_far_dawn", "flats_mid_dawn"])),
      load("art/bg/", (m) => Object.keys(m)),
    ])
      .then(() => (BK.ready = true))
      .catch(() => {});
    HL_WAIT.push(job);
  }
  // 장면: 하늘 빛깔(위·가운데·지평선), 겹(그림 이름, 따라오는 빠르기), 안개 빛, 해·달·별
  const SCN = {
    ch1: { layers: [["clouds", 0.04], ["hills", 0.1], ["flats_far", 0.25], ["flats_mid", 0.5]], two: true },
    port: { sky: ["#04070e", "#0b1322", "#22304a"], fog: "#1a2438", ground: "#0c1422", moon: 0.8, stars: 0.6, layers: [["clouds_port", 0.04], ["far_port", 0.1], ["sea_port", 0.25]] },
    tide: { sky: ["#050a14", "#0f1f38", "#2e4868"], fog: "#1c2e48", ground: "#0c1a2a", moon: 1, stars: 1, layers: [["clouds_tide", 0.04], ["far_tide", 0.1], ["sea_tide", 0.25]] },
    storm: { sky: ["#05080a", "#0d161a", "#25363c"], fog: "#1c2a30", ground: "#08141a", moon: 0, stars: 0, layers: [["clouds_storm", 0.06], ["far_storm", 0.14], ["sea_storm", 0.3]] },
    seanight: { sky: ["#050912", "#111b32", "#2c3a58"], fog: "#1c2840", ground: "#0a1424", moon: 0.7, stars: 0.8, layers: [["clouds_seanight", 0.04], ["far_seanight", 0.1], ["sea_seanight", 0.25]] },
    dawn: { sky: ["#3c4270", "#c68c8c", "#ffd6a2"], fog: "#c89a88", ground: "#3a4a66", sun: 1, layers: [["clouds_dawn", 0.04], ["far_dawn", 0.1], ["sea_dawn", 0.25]] },
    // 새벽의 1장 갯벌(에필로그, 끝에서 처음까지 거슬러 갈 때): 해 질 녘과 같은 유달산(make_dawn1.py)
    dawn1: { sky: ["#4a5184", "#d29a98", "#ffdcaa"], fog: "#dcae92", ground: "#b8947c", sun: 1, layers: [["clouds_dawn", 0.04], ["hills_dawn", 0.1], ["flats_far_dawn", 0.25], ["flats_mid_dawn", 0.5]] },
  };
  // 본길의 어디(x)가 어느 장면인지. 꿈의 방은 그 방으로 들어간 본길 자리로 정한다
  const sceneAtX = (x) => (x < 4500 ? "ch1" : x < 7700 ? "port" : x < 9500 ? "tide" : x < 11750 ? "storm" : "seanight");
  const roomMain = (x) => {
    const r = typeof roomAt === "function" ? roomAt(x) : null;
    if (!r) return null;
    const h = r.kit ? r.head : r;
    if (h._mx == null) {
      const d = DOORS.find((q) => q.entry && Math.abs(q.bx - h.inX) < 1);
      h._mx = d ? d.ax : 6000;
    }
    return h._mx;
  };
  const hzV = new T.Vector3();
  function drawScene(g, S, cx, nk, al, hz, ys, k, cw, chh) {
    const Y = (y) => hz + (y - HZ) * ys;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = al;
    const sky = S.sky || [mixHex("#1b2342", "#03050b", nk), mixHex("#6d4a6a", "#0b1426", nk), mixHex("#ee9563", "#1d2b44", nk)];
    const sk = g.createLinearGradient(0, 0, 0, hz * k);
    sk.addColorStop(0, S.sky ? sky[0] : sky[0]);
    sk.addColorStop(0.55, sky[1]);
    sk.addColorStop(1, sky[2]);
    g.fillStyle = sk;
    g.fillRect(0, 0, cw, chh);
    g.fillStyle = S.ground || mixHex("#4a3e3a", "#111722", nk);
    g.fillRect(0, hz * k, cw, chh);
    g.setTransform(k, 0, 0, k, 0, 0);
    const sunK = S.two ? (nk < 0.7 ? 1 - nk : 0) : S.sun || 0;
    if (sunK > 0) {
      const sx = VW * (S.two ? 0.22 : 0.7) - cx * 0.02,
        sy = S.two ? hz - 18 * ys + nk * 40 * ys : hz - 14 * ys,
        gl = g.createRadialGradient(sx, sy, 0, sx, sy, 160);
      gl.addColorStop(0, "rgba(255,214,150," + 0.85 * sunK * al + ")");
      gl.addColorStop(0.15, "rgba(255,170,110," + 0.45 * sunK * al + ")");
      gl.addColorStop(1, "rgba(255,140,100,0)");
      g.globalAlpha = 1;
      g.fillStyle = gl;
      g.fillRect(sx - 160, sy - 160, 320, 320);
      g.fillStyle = "rgba(255,236,200," + Math.min(1, sunK * 1.4) * al + ")";
      g.beginPath();
      g.arc(sx, sy, 11, 0, Math.PI * 2);
      g.fill();
    }
    const night = S.two ? clamp((nk - 0.3) / 0.4, 0, 1) : 1;
    if (night * (S.two ? 1 : S.stars || 0) > 0) {
      const a = night * (S.two ? 1 : S.stars) * al;
      for (let i = 0; i < 70; i++) {
        const sx = (((i * 131) % 997) / 997) * (VW + 200) - ((cx * 0.01) % 200),
          sy = ((i * 53) % 181) * (hz / 200) + 4;
        g.fillStyle = "rgba(230,236,255," + a * (0.3 + 0.5 * Math.abs(Math.sin(time * 0.7 + i))) + ")";
        g.fillRect(sx, sy, 0.9, 0.9);
      }
    }
    const mk = (S.two ? night : S.moon || 0) * al;
    if (mk > 0) {
      const mx = VW * 0.78 - ((cx * 0.015) % (VW * 0.5)),
        my = hz * 0.35;
      const mg = g.createRadialGradient(mx, my, 0, mx, my, 70);
      mg.addColorStop(0, "rgba(220,230,255," + 0.35 * mk + ")");
      mg.addColorStop(1, "rgba(220,230,255,0)");
      g.globalAlpha = 1;
      g.fillStyle = mg;
      g.fillRect(mx - 70, my - 70, 140, 140);
      g.fillStyle = "rgba(244,240,226," + mk + ")";
      g.beginPath();
      g.arc(mx, my, 9, 0, Math.PI * 2);
      g.fill();
    }
    for (const [name, par] of S.layers) {
      const tods = S.two ? [["_dusk", 1], ["_night", nk]] : [["", 1]],
        a = BK.meta[name + tods[0][0]];
      if (!a) continue;
      const wU = a.w / a.k,
        hU = a.h / a.k,
        off = cx * par;
      for (let x = Math.floor(off / wU) * wU; x < off + VW + 2; x += wU)
        for (const [tod, w] of tods)
          if (w > 0.01) {
            g.globalAlpha = w * al;
            g.drawImage(BK.img[name + tod], x - off, Y(a.y0), wU + 0.5, hU * ys);
          }
    }
    g.globalAlpha = 1;
  }
  // 그날 밤의 장면들을 섞어 배경 그림 한 장을 만든다. 안개 빛을 돌려준다
  function drawBack(cx, tx, nk, flash) {
    const cw = 1024,
      chh = Math.round((cw * WH) / VW);
    if (!BK.c || BK.c.height !== chh) {
      BK.c = document.createElement("canvas");
      BK.c.width = cw;
      BK.c.height = chh;
      BK.x = BK.c.getContext("2d");
      if (BK.tex) BK.tex.dispose();
      BK.tex = new T.CanvasTexture(BK.c);
      BK.tex.colorSpace = T.SRGBColorSpace;
    }
    const g = BK.x,
      k = cw / VW;
    // 3D의 지평선이 화면 어디에 오는지 재서, 그림의 지평선(HZ)을 거기에 맞춘다
    hzV.set(cam.position.x, -300, -40000).project(cam);
    const hz = ((1 - hzV.y) / 2) * WH,
      ys = clamp((hz - 26) / (HZ - 96), 0.5, 1);
    const mx = tx > 13500 ? roomMain(tx) : tx,
      x = mx == null ? 6000 : mx,
      list = [];
    // 장면 경계 ±150에서 서서히 바뀐다
    const A = sceneAtX(x);
    list.push([A, 1]);
    for (const b of [4500, 7700, 9500, 11750]) {
      const d = x - b;
      if (Math.abs(d) < 150) {
        const B = sceneAtX(d < 0 ? b + 1 : b - 1);
        list.push([B, (150 - Math.abs(d)) / 300]);
      }
    }
    if (dawn > 0) {
      list.push(["dawn", dawn]);
      const w = clamp((4650 - x) / 300, 0, 1);
      if (w > 0) list.push(["dawn1", dawn * w]);
    }
    const knk = mx == null || mx >= 4500 ? 1 : tx > 13500 ? clamp((mx - 800) / 1900, 0, 1) : nk;
    let fog = null;
    for (const [n, al] of list) {
      drawScene(g, SCN[n], cx, knk, al, hz, ys, k, cw, chh);
      const f = new T.Color(SCN[n].fog || mixHex("#8c6a68", "#141c2a", knk));
      fog = fog ? fog.lerp(f, al) : f;
    }
    if (flash > 0) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = "rgba(220,232,240," + 0.5 * flash + ")";
      g.fillRect(0, 0, cw, chh);
    }
    BK.tex.needsUpdate = true;
    return { fog, scene: A, nk: knk };
  }
  function draw() {
    const sx = shake > 0 ? (Math.random() - 0.5) * shake * 8 : 0,
      cx = camX + sx,
      tx = cx + VW / 2,
      nk = clamp((tx - 800) / 1900, 0, 1),
      storm = tx > 19900 && tx < 24900 ? 1 : clamp(Math.min((tx - 9450) / 300, (11300 - tx) / 300), 0, 1),
      ch1 = clamp((4500 - cx) / 300, 0, 1);
    cam.aspect = VW / WH;
    cam.updateProjectionMatrix();
    camVO += (clamp((150 - p.y) * 0.7, 0, 90) - camVO) * 0.06;
    cam.position.set(tx, -128 + camVO, 672);
    cam.lookAt(tx, -186 + camVO, 0);
    // 하늘과 빛
    const flash = storm > 0 && boltT % BOLT_T < 0.16 ? 1 : 0;
    const bg = C(C(0x1c3238, 0x0a0f17, nk), 0x86aab0, dawn).lerp(new T.Color(0xcfd6dc), flash * 0.6);
    sc.background = bg;
    sc.fog.color.copy(bg);
    sc.fog.density = 0.00034 + 0.00022 * storm;
    M.black.visible = state !== "epi"; // 에필로그의 새벽에는 맨 앞을 스치는 검은 말뚝이 없다
    const useBK = BK.ready;
    for (const o of farCh1) o.visible = !useBK;
    let bkS = null;
    if (useBK) {
      bkS = drawBack(cx, tx, nk, flash);
      sc.background = BK.tex;
      sc.fog.color.copy(bkS.fog);
      sc.fog.density = 0.00042 + 0.00022 * storm;
    }
    amb.color.copy(C(C(0x4a5c78, 0x33445f, nk), 0xc8c0b0, dawn));
    amb.intensity = (1.9 - 0.5 * nk) * (1 + 0.9 * dawn) + flash * 2.5;
    moon.color.copy(C(0x9fb8e0, 0xffd9a0, dawn));
    moon.intensity = 2.6 - 0.5 * nk + 1.2 * dawn - 0.8 * storm;
    if (bkS && bkS.scene === "ch1") {
      // 그림 하늘의 노을빛에 맞춰 땅에 떨어지는 빛도 데운다
      amb.color.lerp(new T.Color(0x9a7486), (1 - nk) * 0.55 * (1 - dawn));
      moon.color.lerp(new T.Color(0xffb08a), (1 - nk) * 0.6 * (1 - dawn));
    }
    moon.position.set(tx + 420, 620, 460);
    moon.target.position.set(tx, -250, 0);
    stars.material.opacity = (0.3 + 0.6 * nk) * (1 - dawn) * (1 - storm * 0.8);
    moonM.position.set(tx + 1500, 800, -7000);
    moonM.material.opacity = clamp((nk - 0.25) * 2.5, 0, 1) * (1 - dawn) * (1 - storm);
    sunM.position.set(tx + 1900, -250 - nk * 700 + dawn * 0, -7400);
    sunM.material.opacity = 1 - dawn;
    sunM.visible = nk < 0.9 && !useBK;
    moonM.visible = stars.visible = !useBK;
    duskG.position.x = dawnG.position.x = tx;
    duskG.material.opacity = (0.5 - 0.3 * nk) * (1 - dawn);
    dawnG.material.opacity = dawn * (useBK ? 1 - 0.8 * clamp((4650 - tx) / 300, 0, 1) : 1); // 새벽의 유달산이 빛에 녹지 않게
    // 물
    {
      const u = plugV.userData,
        pl = plugged(),
        lv = RM.plug.ch;
      u.k += ((pl ? 0 : 1) - u.k) * 0.06;
      u.pour.visible = u.k > 0.04;
      u.pour.scale.x = u.k;
      u.pour.position.y = -(lv + 65);
      u.st.forEach((m, i) => {
        m.position.y = -(lv + 8 + ((time * 210 + i * 37) % 110));
        m.visible = u.k > 0.5;
      });
      u.fl.forEach((m, i) => {
        m.position.y = -lv + 0.7;
        m.position.z = -60 + ((time * 150 + i * 47) % 118);
        m.visible = u.k > 0.5;
      });
    }
    for (const z of zones) {
      const lv = z.lv();
      z.m.visible = lv !== null && z.x2 > cx - 400 && z.x < cx + VW + 400;
      if (z.m.visible) {
        z.m.scale.y = 480 - lv;
        z.m.position.y = -(lv + 480) / 2;
      }
    }
    // 아이
    const alive = !p.dead;
    hero.g.visible = alive && !p.hide;
    if (alive) {
      const air = !p.onGround,
        armOut = lantern.held || !!p.held || !!p.pull || p.climb || p.hang || p.ropePull || p.wheel || p.brace || state === "lamp";
      poseChild(hero, p.x + 7, p.y + 28 + Math.min(0, 0), p.face, p.walkT, p.moving, air, armOut, AGE);
      if (alive && p.held && p.onGround) {
        const o = p.held,
          low = o.type === "body",
          want = inp("right") - inp("left"),
          push = want === p.face,
          pull = want === -p.face,
          a = Math.sin(p.walkT * 9); // 상자·몸을 붙잡은 손, 밀 때는 몸을 실어 기울이고 끌 때는 뒤로 젖혀 버틴다
        const reach = (low ? 0.6 : o.h > 16 ? 1.15 : 0.95) + (push ? 0.15 : pull ? -0.05 : 0);
        hero.armB.rotation.z = reach;
        hero.armB.scale.y = pull ? 1.45 : 1.3;
        if (lantern.held) {
          hero.armF.rotation.z = -0.55;
          hero.armF.scale.y = 1;
        } else {
          hero.armF.rotation.z = reach;
          hero.armF.scale.y = pull ? 1.45 : 1.3;
        } // 등불 든 손은 뒤로 빼고, 빈 손으로 붙잡는다
        hero.g.rotation.z = push ? -0.34 : pull ? 0.3 : low ? -0.12 : -0.05;
        if (push) {
          hero.legL.rotation.z = -0.6 + a * 0.35;
          hero.legR.rotation.z = 0.3 + a * 0.35;
        } else if (pull) {
          hero.legL.rotation.z = 0.55 + a * 0.3;
          hero.legR.rotation.z = -0.25 + a * 0.3;
        }
        if (low) hero.g.position.y -= 1.5;
      }
      if (alive && p.cue && !p.sink) {
        const q = p.cue,
          sh = p.y + 28 - 21 * AGESC[AGE],
          dx = (q.x - (p.x + 7)) * p.face; // 잡을 수 있는 것 곁에서는 빈 손을 그쪽으로 뻗는다(모든 잡기 대상에 같은 몸짓, 2026-12-08)
        if (dx > -5) {
          hero.armB.rotation.z = Math.atan2(Math.max(3, dx + 2), q.y - sh) + Math.sin(time * 5) * 0.1;
          hero.armB.scale.y = clamp(Math.hypot(dx, q.y - sh) / 12, 1, 1.4);
        }
      }
      if (
        alive &&
        p.onGround &&
        !p.held &&
        !p.climb &&
        RM.drift &&
        RM.drift.st === "dock" &&
        Math.abs(p.x + 7 - (O13 + 176)) < 18 &&
        Math.abs(p.y + 28 - 250) < 2
      ) {
        const sh = p.y + 28 - 21 * AGESC[AGE],
          an = Math.atan2(Math.max(4, Math.abs(O13 + 176 - (p.x + 7)) + 4), 238 - sh);
        hero.armB.rotation.z = an;
        hero.armB.scale.y = 1.15;
        if (p.moor) {
          const w = Math.sin(time * 16) * 0.12;
          hero.armB.rotation.z = an + w;
          hero.armF.rotation.z = an - w;
          hero.armF.scale.y = 1.15;
          hero.g.rotation.z = -0.12;
        }
      } // 매인 줄 말뚝 곁에서는 매듭으로 손을 뻗고, 잡기를 누르고 있으면 두 손으로 매듭을 푼다
      if (alive && p.wheel) {
        const L = leverEnds(),
          sh = p.y + 28 - 21 * AGESC[AGE],
          an = Math.atan2(Math.max(3, Math.abs(L.hx - (p.x + 7)) + 3), L.hy - sh);
        hero.armF.rotation.z = hero.armB.rotation.z = an;
        hero.armF.scale.y = hero.armB.scale.y = Math.min(1.6, Math.max(0.9, Math.hypot(L.hx - (p.x + 7), L.hy - sh) / 13));
        hero.g.rotation.z = L.hy > 270 ? -0.15 : 0;
        hero.legL.rotation.z = 0.3;
        hero.legR.rotation.z = -0.2;
      } // 지렛대 끝을 두 손으로 쥐고 끌어내린다
      if (alive && p.ropePull) {
        // 줄을 당긴다: 앞으로 뻗어 쥐고 몸 쪽으로 끌어오기를 두 손이 번갈아 한다. 끌어올 때 몸을 뒤로 젖힌다
        const ry =
            p.y + 28 <= 165
              ? p.y + 12
              : p.x > O12 - 100 && p.x < O12 + 800
                ? p.x + 7 < O12 + 400
                  ? 236 + (10 * (p.x + 7 - O12 - 148)) / 252
                  : 246 - (10 * (p.x + 7 - O12 - 400)) / 252
                : 232,
          sh = p.y + 28 - 21 * AGESC[AGE];
        const base = Math.atan2(11, ry - sh),
          t = p.walkT * 7,
          a = Math.sin(t),
          b = -a;
        hero.armF.rotation.z = base + 0.6 * a;
        hero.armB.rotation.z = base + 0.6 * b;
        hero.armF.scale.y = 1.2 + 0.32 * a;
        hero.armB.scale.y = 1.2 + 0.32 * b;
        hero.g.rotation.z = 0.12 + 0.18 * Math.abs(Math.cos(t));
        hero.legL.rotation.z = 0.45;
        hero.legR.rotation.z = -0.3;
      } else if (alive && raft.free && p.onGround && onTop(p, raft) && raft.x < RAFT_MAX - 2) {
        hero.armB.rotation.z = Math.atan2(11, 232 - (p.y + 28 - 21 * AGESC[AGE])) + Math.sin(time * 5) * 0.12;
      } // 떼배 위에서는 빈 손을 부표 줄로 뻗는다
      if (p.hoist) {
        const a = Math.sin((p.hoistT || 0) * 6.2);
        hero.armF.rotation.z = 1.75 + a * 0.55;
        hero.armB.rotation.z = 1.75 - a * 0.55;
        hero.armF.scale.y = hero.armB.scale.y = 1.15;
        hero.legL.rotation.z = 0.35;
        hero.legR.rotation.z = -0.25;
        hero.g.rotation.z = -0.1 - Math.max(0, a) * 0.12;
      } else hero.g.rotation.z = 0; // 줄을 두 손으로 번갈아 당기며 몸을 뒤로 젖힌다
      {
        const onNet = p.climb && ((!p.climb2 && NETS.some((n) => p.x + 14 > n.x && p.x < n.x + n.w + 4)) || p.climbFront);
        heroZ += ((onNet ? 66 : 0) - heroZ) * 0.18;
        if (heroZ < 0.3) heroZ = 0;
        hero.g.position.z = heroZ;
        if (p.climb && !p.climb2) {
          const a = Math.sin(p.walkT * 8);
          hero.armB.rotation.z = 2.55 + a * 0.4;
          hero.armB.scale.y = 1.25;
          hero.legL.rotation.z = 0.55 + a * 0.5;
          hero.legR.rotation.z = 0.55 - a * 0.5;
          hero.g.position.y += Math.abs(a) * 1.2;
        }
      } // 그물·사다리는 한 손으로 탄다: 빈 손을 위로 뻗어 옮겨 잡고 두 다리를 번갈아 올린다
      {
        // 펄에 빠지면 가까운 말뚝이나 앞선 몸 쪽으로 손을 뻗고, 붙잡으면 쥐고 버틴다
        let st = null,
          mode = 0;
        const c = p.x + 7;
        if (p.pull) {
          st = p.pull.x;
          mode = 2;
        } else if (p.anchor != null && p.onGround) {
          st = p.anchor;
          mode = 2;
        } else if (p.sink > 0) {
          for (const x of STAKE_LIST) if (Math.abs(c - x) <= 26 && (st === null || Math.abs(c - x) < Math.abs(c - st))) st = x;
          if (st !== null) mode = 1;
        }
        if (mode) {
          const d = (Math.sign(st - c) || p.face) * p.face,
            near = Math.abs(st - c) <= 16;
          hero.armB.rotation.z = d * (mode === 2 ? 1.45 : 1.8 + (near ? 0 : Math.sin(time * 9) * 0.3));
        }
      }
      if (p.climb && p.climb2 && !p.climbHz) {
        const a = Math.sin(p.walkT * 8);
        hero.armF.rotation.z = 2.5 + a * 0.35;
        hero.armB.rotation.z = 2.5 - a * 0.35;
        hero.armF.scale.y = hero.armB.scale.y = 1.2;
        hero.legL.rotation.z = 0.5 + a * 0.4;
        hero.legR.rotation.z = 0.5 - a * 0.4;
      } // 외줄·닻줄은 두 손으로 줄을 번갈아 잡고 다리로 감아 오른다
      else if (p.climb && p.climb2) {
        const sw = p.moving ? Math.sin(p.walkT * 9) * 0.22 : 0,
          k = AGESC[AGE];
        hero.armF.rotation.z = 2.98 + sw;
        hero.armB.rotation.z = 2.98 - sw;
        hero.armF.scale.y = hero.armB.scale.y = 1.2;
        hero.legL.rotation.z = 0.12 - sw * 0.5;
        hero.legR.rotation.z = -0.12 + sw * 0.5;
        if (p.climbHz) hero.g.position.y = -(p.climbY + 2 + (19 + 8.6 * 1.2) * k - 1.5);
      }
    } // 줄에 매달릴 때는 손이 줄을 쥐고 머리는 줄 바로 밑에 온다(2026-12-08. 전에는 손이 줄을 뚫고 올라가고 머리가 줄에 걸쳤다)   // 줄에 매달릴 때는 두 팔을 머리 위로 뻗어 번갈아 옮겨 잡는다
    kidM.g.visible = !!kid && state !== "end";
    if (kidM.g.visible) poseChild(kidM, kid.x, kid.y || 300, 1, kid.t, kid.moving, false, false, 0);
    if (KF.mesh) KF.mesh.visible = false;
    if (kidM.g.visible && kidReady()) {
      drawFollower();
      KF.mesh.position.set(kidM.g.position.x, kidM.g.position.y + 16, kidM.g.position.z);
      KF.mesh.visible = true;
      kidM.g.visible = false;
    }
    // 등불
    const grabL = lantern.held && p.held && p.onGround && !p.dead,
      lx = grabL ? p.x + 7 - p.face * 8 : lantern.x + 4,
      ly = lantern.y + 7,
      lz = lantern.held ? 5 + heroZ : 2;
    lanternM.position.set(lx, -ly, lz);
    flare.position.set(lx, -ly, lz + 6);
    const fl = 1 + Math.sin(time * 13) * 0.03 + Math.sin(time * 7.3) * 0.03;
    lampL.position.set(lx + (lantern.held ? p.face * 6 : 0), -ly + 26, lz + 44);
    lampL.intensity = (lantern.inHand ? 7000 : 15000) * fl * (1 - 0.45 * dawn) * (1 + 0.9 * heirT * heirT);
    // 누운 몸과 상자
    let bi = 0,
      ci = 0;
    for (const o of objs) {
      if (o.x > cx + VW + 300 || o.x + o.w < cx - 300) continue;
      if (o.type !== "body") {
        let m = crates[ci++];
        if (!m) {
          m = box(1, 1, 1, M.wood, 0, 0, 0);
          crates.push(m);
        }
        m.visible = true;
        m.scale.set(o.w, o.h, o.type === "sled" ? 26 : Math.min(o.w, 30));
        m.position.set(o.x + o.w / 2, -(o.y + o.h / 2), 1);
      } else {
        let m = bodies[bi++];
        if (!m) {
          m = mkBody();
          bodies.push(m);
        }
        m.visible = true;
        const k = AGESC[(o.wt || 1) - 1] || 1;
        m.scale.setScalar(k);
        m.position.set(
          o.x + o.w / 2,
          -(o.y + o.h - (!o.ghost && o.y >= MUD_TOP && mudAt(o.x + o.w / 2) ? 5 : 0)),
          o.nofloat ? (o.pz = Math.min(48, (o.pz || 0) + 1.4)) : o.ghost ? -3 : 0,
        );
        m.rotation.set(0, (o.face || 1) > 0 ? 0 : Math.PI, 0);
        m.userData.t.visible = (o.wt || 1) < 3;
        if (kidReady()) {
          const L = lieTex((o.wt || 1) >= 3);
          if (!m.userData.pl) {
            m.userData.pl = new T.Mesh(new T.PlaneGeometry(40, 24), L.m);
            m.userData.pl.position.set(0, 9, 0);
            m.userData.pl.castShadow = true;
            m.add(m.userData.pl);
          }
          m.userData.pl.material = L.m;
          m.userData.pl.customDepthMaterial = L.d;
          for (const ch of m.children) ch.visible = ch === m.userData.pl;
        }
      }
    }
    soulM.forEach((g, i) => {
      const q = souls[i];
      g.visible = !!q;
      if (q) {
        g.position.set(q.x, -q.y, 4);
        const f = Math.sin(time * 16 + i) * 0.7;
        g.userData.w[0].rotation.x = f;
        g.userData.w[1].rotation.x = -f;
        g.scale.setScalar(1.5 * Math.min(1, q.t * 4) * (1 - Math.max(0, q.t - 1.6) / 0.6));
      }
    });
    for (; bi < bodies.length; bi++) bodies[bi].visible = false;
    for (; ci < crates.length; ci++) crates[ci].visible = false;
    // 넋, 도깨비불, 짱뚱어
    const s = spirit;
    bird.visible = s.st !== "hidden" && s.a > 0.03;
    if (bird.visible) {
      const fly = s.alt > 4;
      bird.position.set(s.x, -(s.y - s.alt) - (fly ? 0 : 0), -10);
      bird.rotation.y = s.back ? Math.PI : 0;
      M.bird.opacity = s.a;
      for (const [w, d] of bw) w.rotation.x = fly ? d * Math.sin(time * 10) * 0.9 : d * 1.35;
      bird.rotation.z = fly ? -0.25 : 0;
      if (kidReady()) {
        // 그림 새: 날 때는 날개를 펴고 접기를 번갈아, 앉아서는 접은 채
        if (!bird.userData.pl) {
          const mk = (k) => {
            const t = new T.Texture(PAINT.img[k]);
            t.colorSpace = T.SRGBColorSpace;
            t.needsUpdate = true;
            return new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.05, side: T.DoubleSide, fog: false });
          };
          bird.userData.up = mk("bird_up");
          bird.userData.dn = mk("bird_dn");
          bird.userData.pl = new T.Mesh(new T.PlaneGeometry(16 * 2.3, 12 * 2.3), bird.userData.dn);
          bird.userData.pl.position.set(0, 16, 0);
          bird.add(bird.userData.pl);
        }
        const pl = bird.userData.pl;
        for (const ch of bird.children) ch.visible = ch === pl;
        pl.material = fly && Math.sin(time * 10) > 0 ? bird.userData.up : bird.userData.dn;
        pl.material.opacity = s.a;
        bird.rotation.z = fly ? -0.12 : 0;
      }
      spL.position.set(s.x, -(s.y - s.alt) + 18, 14);
      spL.intensity = 900 * s.a;
    } else spL.intensity = 0;
    wispM.visible = wisp.a > 0.02;
    if (wispM.visible) {
      wispM.position.set(wisp.x, -(wisp.y - 16), 6);
      wispM.rotation.y = time * 2;
      wispM.scale.setScalar(0.7 + 0.3 * wisp.a);
    }
    wispL.position.set(wisp.x, -(wisp.y - 16), 20);
    wispL.intensity = 2600 * wisp.a;
    fish.amb.forEach((f, i) => {
      const m = fishM[i];
      m.visible = f.st === "sit";
      m.position.x = f.x;
      m.position.y = -300 + (f.hop > 0 ? 3 : 0);
    });
    for (const d of mudHoles) {
      d.material.opacity = clamp(1 - (Math.abs(lantern.x + 4 - d.userData.hx) - 70) / 50, 0, 1);
      d.visible = d.material.opacity > 0.02;
    } // 등불빛이 닿아야 구멍이 보인다
    {
      const holes = MUDS[2].holes,
        m = fishM[4],
        c = fish;
      m.visible = c.chain < holes.length;
      if (m.visible) {
        let x = holes[c.chain],
          y = 0;
        if (c.st === "hide") {
          const k = Math.min(1, c.t / 0.7),
            nx = c.chain + 1 < holes.length ? holes[c.chain + 1] : x + 46;
          x += (nx - x) * k;
          y = Math.sin(k * Math.PI) * 24;
        } else y = Math.max(0, Math.sin(time * 2.2)) * 3;
        m.position.x = x - 1;
        m.position.y = -300.6 + y;
        m.scale.setScalar(1.25);
        if (!m.userData.lit) {
          m.userData.lit = 1;
          m.children[0].material = new T.MeshStandardMaterial({ color: 0xc4d0bd, emissive: 0x3a4a40, roughness: 0.5, flatShading: true });
        }
      }
    } // 짱뚱어는 늘 보이고, 다가가면 다음 단단한 땅으로 펄쩍 뛰어 옮겨 간다
    FARKIDS.forEach((k, i) => {
      const x = farKidX(k) / 0.456;
      farKids[i].position.set(x, -295, -800);
      farKids[i].rotation.z = Math.sin(time * 5 + i) * 0.06;
    });
    for (const g of skyBoats) {
      const b = g.userData.b;
      g.position.x = b[0] + Math.sin(time * 0.05 + b[2]) * 260;
      g.position.y = b[1] + Math.sin(time * 0.3 + b[2] * 2) * 14;
      g.rotation.z = Math.sin(time * 0.4 + b[2]) * 0.05;
    }
    for (const g of airFish) {
      const f = g.userData.f,
        ph = time * 0.5 + f[2];
      g.position.set(f[0] + Math.cos(ph) * 46, -(f[1] + Math.sin(ph * 1.3) * 14), -52 + Math.sin(ph) * 30);
      g.rotation.y = Math.atan2(Math.cos(ph) * 30, -Math.sin(ph) * 46);
      f[3].rotation.y = Math.sin(time * 9 + f[2]) * 0.6;
    }
    for (const g of crabs) {
      const c = g.userData.c,
        x = c[0] + Math.sin(time * 0.6 + c[2]) * 16,
        near = Math.abs(p.x + 7 - x) < 54 && !p.dead;
      c[3] += ((near ? 1 : 0) - c[3]) * 0.12;
      g.position.set(x, -topAt(c[0]) - c[3] * 5, c[1]);
      g.visible = c[3] < 0.92;
      g.rotation.y = Math.sin(time * 0.6 + c[2]) > 0 ? 0.3 : -0.3;
    }
    BOUNCE.forEach((q, i) => {
      q.bT = Math.max(0, (q.bT || 0) - 1 / 60);
      bounceM[i].position.y = -Math.sin((q.bT / 0.35) * Math.PI * 3) * 5 * (q.bT / 0.35);
    });
    RDYN.forEach((d, i) => {
      const m = rdynM[i];
      m.visible = d.y < 5000;
      if (m.visible) m.position.set(d.x + d.w / 2, -(d.y + d.h / 2), 0);
    });
    RCLIMB.forEach((c, i) => rclM[i].position.set(c.x + c.w / 2, -(c.y + c.h / 2), c.front ? 62 : c.net ? 4 : 2));
    pulley.rotation.z = (297 - RM.hoist.b.y) / 7.5;
    RROPE.forEach((q, i) => {
      const a = q.pts();
      setSeg(rropeM[i], a[0], a[1], a[2], a[3], -6);
    });
    RWHEEL.forEach((w, i) => (rwhM[i].rotation.z = w.ang()));
    FLOWS.forEach((f, i) => {
      const lv = f.lv(),
        on = lv !== null && f.on(),
        W = f.x2 - f.x,
        a = flowM[i];
      a.forEach((m, j) => {
        m.visible = on;
        if (on) {
          const u = (time * (f.sp || 70) + (j * W) / a.length + ((j * 37) % 23)) % W;
          m.position.set(f.dir > 0 ? f.x + u : f.x2 - u, -lv + 0.7, -38 + ((j * 53) % 92));
        }
      });
    });
    POURS.forEach((q, i) => {
      const lv = q.lv(),
        on = lv !== null && q.on(),
        m = pourM[i];
      m.visible = on;
      if (on) {
        const h = Math.max(1, lv - q.y0);
        m.scale.y = h;
        m.position.y = -(q.y0 + h / 2);
        m.scale.x = m.scale.z = 0.8 + 0.3 * Math.sin(time * 31 + i);
      }
    });
    {
      const on = ghostLit();
      const f = p.y + p.h,
        ok = state === "play" && !p.dead;
      stormLamps.forEach(([m, pl, l], i) => {
        m.material = on ? M.teal : M.tealOff;
        pl.intensity = on && Math.abs(tx - l.x) < 900 ? 2600 : 0;
        const under = on && ok && Math.abs(p.x + 7 - l.x) < l.r && (l.up ? f < 200 : f > 200);
        setPool(stormPool[i], l.x, on, under ? clamp(RM.storm.gt / 0.7, 0, 1) : 0);
      });
      setPool(hidePool, RM.hide.lx, true, ok && !p.hide && f > 200 && Math.abs(p.x + 7 - RM.hide.lx) < 60 ? clamp(RM.hide.gt / 0.5, 0, 1) : 0);
    }
    hideLamp.position.x = RM.hide.lx;
    hideL.position.set(RM.hide.lx, -190, 10);
    hideL.intensity = Math.abs(tx - RM.hide.lx) < 900 ? 2600 : 0;
    father.visible = state !== "epi" && !finalEnd;
    fBoots.visible = father.visible && dawn > 0.3;
    boots3.visible = AGE < 2;
    // 2장
    {
      const n = net;
      netLad.visible = n.st === "stuck";
      netBag.visible = !netLad.visible;
      if (n.st === "ready") {
        netBag.position.set(HOOKX, -(NETR.top + 7), 0);
        netBag.scale.set(7, 7, 7);
        setSeg(netLine, HOOKX, 86, HOOKX, NETR.top, 0);
      } else if (n.st === "throw" || n.st === "land") {
        netBag.position.set(THROWX, -n.y, 0);
        netBag.scale.set(n.r, n.r * 0.75, n.r * 0.6);
        setSeg(netLine, HOOKX, 86, THROWX, n.y - n.r * 0.75, 0);
      } else if (n.st === "haul") {
        const q = Math.max(8, n.r * 0.35);
        netBag.position.set(HOOKX, -(n.y + 8), 0);
        netBag.scale.set(q, q, q);
        setSeg(netLine, HOOKX, 86, HOOKX, n.y, 0);
      } else setSeg(netLine, HOOKX, 86, HOOKX, NETR.top, 0);
      knotS.forEach((k, i) => (k.visible = i >= knot.n));
      if (p.hang && !p.dead) setSeg(ropeB, KEDGE, 140, p.x + 5, p.y + 5, -2);
      else if (knot.done) setSeg(ropeB, KEDGE + 1, 141, KEDGE + 4, HARBOR_WL - 2, -2);
      else setSeg(ropeB, KEDGE + 1, 141, KEDGE + 2, 143, -2);
      ropeC.visible = ropeD.visible = !knot.done;
      if (!knot.done) {
        setSeg(ropeC, KEDGE + 1, 141, KFAR.x, KFAR.y, -3);
        setSeg(ropeD, KFAR.x, KFAR.y, raft.x + 88, raft.y + 1, -3);
      }
      raftM.position.set(raft.x + 45, -(raft.y + 3), 0);
      pullLine.visible = p.ropePull && !p.dead && !onTop(p, raft);
      if (pullLine.visible) setSeg(pullLine, p.x + 7, p.y + 8, p.x + 2, 233, -6);
      loadB.position.set(crB.x + 15, -(crB.y - 7), -7);
      loadB.scale.setScalar(0.8);
      {
        const k = clamp(cargoT / 1.7, 0, 1),
          bd = objs.find((o) => o.cargo && !o.ghost && o.y < 700);
        cargoBag.visible = (k > 0.03 && !p.dead) || !!bd; // 나 그물에 서 있으면 그물 자락이 발밑에서부터 오므라들어 몸을 감싼다
        if (k > 0.03 && !p.dead) {
          cargoBag.position.set(p.x + 7, -(crB.y - 2 - 15 * k), 2);
          cargoBag.scale.set(24 - 9 * k, 2 + 15 * k, 16 - 3 * k);
        } else if (bd) {
          cargoBag.position.set(bd.x + 14, -(bd.y + 6), 2);
          cargoBag.scale.set(19, 9, 13);
        }
      }
      [crA, crB].forEach((c, i) => {
        const q = cr[i],
          mx = c.x + c.w / 2;
        q.m.scale.x = c.w;
        q.m.position.set(mx, -(c.y + 2), 0);
        setSeg(q.l, mx, 87, mx, c.y - 34, 0);
        setSeg(q.a, mx, c.y - 34, c.x + 1, c.y, 0);
        setSeg(q.b, mx, c.y - 34, c.x + c.w - 1, c.y, 0);
      });
    }
    // 3장, 4장, 5장
    gateM.position.y = -(gate.y + 70);
    {
      const L = leverEnds();
      setSeg(lvBeamM, L.hx, L.hy, L.gx, L.gy, -10);
      setSeg(lvRopeM, L.gx, L.gy, L.gx, gate.y, -10);
      lvGripM.position.set(L.hx, -L.hy, -10);
    }
    debris.forEach((d, i) => (debM[i].position.y = -(d.y + 4.5)));
    debPost.position.y = -debris[1].y;
    const lit = ghostLit();
    const alive3 = state === "play" && !p.dead;
    ghostM.forEach((m, i) => {
      const c = GHOST[i],
        under = lit && alive3 && p.y + p.h > 200 && Math.abs(p.x + 7 - c) < GHOST_R,
        reach = under ? clamp(ghostT / 0.7, 0, 1) : 0;
      m.material = lit ? M.teal : M.tealOff;
      ghostL[i].intensity = lit && Math.abs(tx - c) < 900 ? 2600 : 0;
      setPool(ghostPool[i], c, lit, reach);
      [-1, 1].forEach((k, j) => {
        const ex = c + k * 24 + Math.sin(time * 1.3 + k + c) * 4,
          ey = 208 + Math.sin(time + k) * 4;
        setSeg(ghostArm[i][j], c + k * 10, 151, ex + (p.x + 7 - ex) * reach, ey + (p.y + 8 - ey) * reach, 10);
      });
    });
    {
      const ph = wavePh(),
        w = waveT % WAVE_T,
        lo = cx - 60,
        hi = cx + VW + 60;
      waveM.visible = ph === 2 && ((hi > WAVEZ[0] && lo < WAVEZ[1] + 60) || (lo > O10 - 300 && hi < O11 + 1200));
      if (waveM.visible) waveM.position.x = hi - 20 - ((w - 1) / 1.1) * (hi - lo + 160);
    }
    rain.visible = storm > 0;
    if (rain.visible) {
      rain.material.opacity = 0.7 * storm;
      const a = rain.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        let y = a.getY(i) - 9,
          x = a.getX(i) - 3.4;
        if (y < -230) {
          y += 460;
          x += 180;
        }
        if (x < -450) x += 900;
        a.setXY(i, x, y);
      }
      a.needsUpdate = true;
    }
    lensM.material.emissiveIntensity = 2.4 * beam;
    beamM.material.opacity = 0.13 * beam;
    beamP.rotation.y = time * 0.8;
    lensL.intensity = 9000 * beam;
    rn.setScissorTest(true);
    rn.setViewport(0, H - OY - WH * S, W, WH * S);
    rn.setScissor(0, H - OY - WH * S, W, WH * S);
    // 그림 아이: 3D 아이가 서 있을 자리에 판을 세우고 3D 아이는 숨긴다
    KS.mesh.visible = false;
    if (hero.g.visible && kidReady()) {
      drawKidSprite();
      const k = AGESC[AGE] || 1;
      KS.mesh.position.set(hero.g.position.x, hero.g.position.y + 16 * k, hero.g.position.z);
      // 꿈의 문: 문 가까이 가면 문틀 안쪽(뒤)으로 들어서며 어둠 속으로 사라지고, 나오는 문에서는 문틀 안에서 걸어 나온다
      const dc = KS.cut ? clamp(KS.cut[2] / 15, 0, 1) : 1;
      KS.mesh.position.z -= 21 * (1 - dc);
      KS.mesh.material.opacity = clamp((dc - 0.12) / 0.7, 0, 1);
      if (KS.c0 == null) KS.c0 = KS.mesh.material.color.r;
      KS.mesh.material.color.setScalar(KS.c0 * (0.35 + 0.65 * dc));
      KS.mesh.scale.set(p.face * k, k, 1);
      KS.mesh.visible = true;
      hero.g.visible = false;
    }
    if (M.env) for (const m of [M.puddle, PUD, M.mud, M.mudDeep, M.ground, M.rock, M.hull, M.steel, mudTop]) m.envMapIntensity = m.userData.env0 * (1 - 0.75 * (bkS ? bkS.nk : nk));
    if (LOOK && LOOK.dof) LOOK.render();
    else rn.render(sc, cam);
    if (AO && aoOn) AO();
    if (LOOK) LOOK.finish(bkS, dawn);
  }
  // 장별 색 보정(2026-12-29, 기본 화면). ?nolook 는 보정 없이, ?look=gd 는 시험해 본 흐림(피사계 심도)까지 본다
  const LOOKQ = /[?&](flat|nolook)\b/.test(location.search) ? null : (location.search.match(/[?&]look=([gd]+)/) || [0, "g"])[1];
  const LOOK = !LOOKQ
    ? null
    : (() => {
        // 색: mul 밝은 곳에 곱하는 빛깔, add 어두운 곳에 더하는 빛깔, sat 채도, con 대비, ex 밝기
        const G = {
            dusk: { mul: [1.1, 0.99, 0.88], add: [0.02, 0.002, 0.018], sat: 1.18, con: 1.06, ex: 1.03 },
            ch1n: { mul: [1.0, 0.96, 1.05], add: [0.012, 0.004, 0.022], sat: 1.0, con: 1.05, ex: 1.03 },
            port: { mul: [1.0, 0.93, 1.02], add: [0.022, 0.006, 0.03], sat: 0.95, con: 1.04, ex: 1.04 },
            tide: { mul: [0.9, 1.06, 1.12], add: [0, 0.012, 0.02], sat: 0.92, con: 1.12, ex: 1.16 },
            storm: { mul: [0.97, 1.02, 0.97], add: [0.004, 0.01, 0.008], sat: 0.5, con: 1.12, ex: 1.0 },
            seanight: { mul: [0.99, 0.98, 1.08], add: [0.008, 0.006, 0.022], sat: 0.9, con: 1.03, ex: 1.06 },
            dawn: { mul: [1.12, 1.0, 0.84], add: [0.03, 0.014, 0.004], sat: 1.1, con: 1.02, ex: 1.04 },
          },
          flat = (o) => [...o.mul, ...o.add, o.sat, o.con, o.ex],
          mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
          qs = new T.Scene(),
          qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
          vs = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}",
          U = { t: { value: null }, px: { value: new T.Vector2() }, mul: { value: new T.Vector3() }, add: { value: new T.Vector3() }, k: { value: new T.Vector3() }, R: { value: 0 } },
          disk = "for(int i=0;i<28;i++){float f=sqrt((float(i)+0.5)/28.0),a=float(i)*2.39996;vec4 q=texture2D(t,clamp(u+vec2(cos(a),sin(a))*f*R*px,px,1.0-px));",
          mk = (fs, o) => new T.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: vs, fragmentShader: "varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform vec3 mul;uniform vec3 add;uniform vec3 k;uniform float R;" + fs, depthTest: false, depthWrite: false, toneMapped: false }, o || {})),
          mBlur = mk("void main(){vec3 s=vec3(0.0);" + disk + "s+=q.rgb;}gl_FragColor=vec4(s/28.0,1.0);}"),
          mFront = mk("void main(){float s=0.0;" + disk + "s+=q.a;}gl_FragColor=vec4(0.012,0.014,0.02,s/28.0);}", { transparent: true }),
          mGrade = mk(
            "void main(){vec3 c=texture2D(t,u).rgb;float l=dot(c,vec3(0.3,0.59,0.11));" +
              "float w=smoothstep(0.06,0.3,c.r-c.b);" + // 등불처럼 따뜻한 빛은 덜 건드린다
              "vec3 g=mix(vec3(l),c,k.x)*mix(vec3(1.0),mul,smoothstep(0.0,0.45,l)*(1.0-R*smoothstep(0.5,0.75,l)))+add*(1.0-smoothstep(0.0,0.5,l));" +
              "g=(g-0.22)*k.y+0.22;g=max(g,0.0)*k.z;g=mix(g,c,w*0.75);" +
              // 이미 밝은 곳(등불 둘레)은 원래 밝기를 넘지 않게 눌러 하얗게 뜨지 않게 한다
              "float g1=dot(g,vec3(0.3,0.59,0.11));g*=mix(1.0,min(1.0,l*0.97/max(g1,0.001)),smoothstep(0.35,0.65,l)*R);gl_FragColor=vec4(g,1.0);}",
          ),
          quad = new T.Mesh(new T.PlaneGeometry(2, 2), mBlur);
        quad.frustumCulled = false;
        qs.add(quad);
        let ft = null,
          rt = null,
          cur = null,
          front = null,
          x0 = 0;
        const v2 = new T.Vector2();
        const grab = () => {
          const w = Math.round(W * DPR),
            h = Math.round(WH * S * DPR);
          if (!ft || ft.image.width !== w || ft.image.height !== h) {
            if (ft) ft.dispose();
            ft = new T.FramebufferTexture(w, h);
            ft.minFilter = ft.magFilter = T.LinearFilter;
          }
          v2.set(0, Math.round((H - OY - WH * S) * DPR));
          rn.copyFramebufferToTexture(v2, ft);
          U.t.value = ft;
          U.px.value.set(1 / w, 1 / h);
        };
        const blit = (m) => {
          quad.material = m;
          const a = rn.autoClear;
          rn.autoClear = false;
          rn.render(qs, qc);
          rn.autoClear = a;
        };
        const span = (n, f) => {
          cam.near = n;
          cam.far = f;
          cam.updateProjectionMatrix();
        };
        return {
          dof: LOOKQ.includes("d"),
          // 먼 곳(길 뒤 갯벌부터 하늘까지)을 먼저 그려 흐리고, 그 위에 길을 또렷하게, 맨 앞 말뚝을 흐리게 얹는다
          render() {
            const bg = sc.background;
            if (!front) {
              front = [];
              sc.traverse((o) => o.isMesh && o.material === M.black && front.push(o));
            }
            for (const o of front) o.visible = false;
            span(836, 12000);
            rn.render(sc, cam);
            grab();
            U.R.value = 1.9 * DPR * (W / 844);
            blit(mBlur);
            span(20, 836);
            sc.background = null;
            rn.autoClear = false;
            rn.clearDepth();
            const sh = rn.shadowMap.autoUpdate;
            rn.shadowMap.autoUpdate = false;
            rn.render(sc, cam);
            for (const o of front) o.visible = true;
            // 맨 앞 말뚝과 줄
            const w = Math.round((W * DPR) / 2),
              h = Math.round((WH * S * DPR) / 2);
            if (!rt) rt = new T.WebGLRenderTarget(w, h);
            if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
            for (const o of front) o.layers.set(6);
            cam.layers.set(6);
            rn.setRenderTarget(rt);
            rn.setClearColor(0, 0);
            rn.clear();
            rn.render(sc, cam);
            rn.setRenderTarget(null);
            rn.setClearColor(0, 1);
            cam.layers.set(0);
            for (const o of front) o.layers.set(0);
            U.t.value = rt.texture;
            U.px.value.set(1 / w, 1 / h);
            U.R.value = 2.2 * DPR * (W / 844);
            blit(mFront);
            rn.shadowMap.autoUpdate = sh;
            rn.autoClear = true;
            sc.background = bg;
            span(20, 12000);
          },
          finish(b, dawn) {
            if (!LOOKQ.includes("g") || (!b && state !== "epi")) return;
            let to = !b ? flat(G.dawn) : b.scene === "ch1" ? mix(flat(G.dusk), flat(G.ch1n), b.nk) : flat(G[b.scene]);
            if (dawn > 0) to = mix(to, flat(G.dawn), dawn);
            cur = !cur || Math.abs(camX - x0) > 400 ? to : mix(cur, to, 0.03); // 걸어가면 서서히, 문을 지나 건너뛰면 곧바로
            x0 = camX;
            U.mul.value.fromArray(cur, 0);
            U.add.value.fromArray(cur, 3);
            U.k.value.fromArray(cur, 6);
            U.R.value = b ? 1 - dawn : 0; // 밤에는 밝은 곳(등불 둘레, 아이)의 빛깔을 지키고, 새벽에는 통째로 물들인다
            grab();
            blit(mGrade);
          },
        };
      })();
  // 폰에서는 처음부터 끄고, 느린 기기에서는 해상도를 낮추기 전에 먼저 끈다(G3.lite)
  let aoOn = !(window.matchMedia && matchMedia("(pointer: coarse)").matches) || /[?&]pbr=/.test(location.search);
  // 맞닿은 자리의 그늘(AO): 깊이만 작은 그림에 한 번 더 그려, 가까이 솟은 것에 둘러싸인 자리를 어둡게 덮는다
  const AO =
    PBQ && PBQ.includes("a")
      ? (() => {
          const rt = new T.WebGLRenderTarget(4, 4, { depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
            dm = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }),
            qs = new T.Scene(),
            qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
            r2 = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }),
            U = { lp: { value: new T.Vector3() }, ao: { value: r2.texture }, pass: { value: 0 }, d: { value: rt.depthTexture }, px: { value: new T.Vector2() }, P: { value: new T.Vector4() }, nf: { value: new T.Vector2() } },
            q = new T.Mesh(
              new T.PlaneGeometry(2, 2),
              new T.ShaderMaterial({
                uniforms: U,
                depthTest: false,
                depthWrite: false,
                transparent: true,
                blending: T.CustomBlending,
                blendSrc: T.DstColorFactor,
                blendDst: T.ZeroFactor,
                blendSrcAlpha: T.ZeroFactor,
                blendDstAlpha: T.OneFactor,
                vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}",
                fragmentShader:
                  "varying vec2 u;uniform sampler2D d;uniform sampler2D ao;uniform float pass;uniform vec2 px;uniform vec4 P;uniform vec2 nf;uniform vec3 lp;" +
                  "vec3 vp(vec2 c){c=(floor(c/px)+0.5)*px;float z=texture2D(d,c).x;float vz=nf.x*nf.y/((nf.y-nf.x)*z-nf.y);vec2 n=c*2.0-1.0;return vec3((n.x+P.z)*-vz/P.x,(n.y+P.w)*-vz/P.y,vz);}" +
                  "void main(){if(pass>0.5){float s=0.0;for(int i=0;i<4;i++)for(int j=0;j<4;j++)s+=texture2D(ao,u+(vec2(float(i),float(j))-1.5)*px).r;gl_FragColor=vec4(vec3(s/16.0),1.0);return;}vec3 p=vp(u);if(-p.z>4000.0){gl_FragColor=vec4(1.0);return;}" +
                  "vec3 a=vp(u+vec2(px.x,0.0))-p,b=p-vp(u-vec2(px.x,0.0)),c=vp(u+vec2(0.0,px.y))-p,e=p-vp(u-vec2(0.0,px.y));" +
                  "vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));" +
                  "float R=26.0,rot=(mod(gl_FragCoord.x,4.0)*4.0+mod(gl_FragCoord.y,4.0))*0.3927,s=0.0;" +
                  "vec2 sc=vec2(P.x,P.y)*R/-p.z*0.5;" +
                  "for(int i=0;i<20;i++){float f=(float(i)+0.5)/20.0,t=float(i)*2.39996+rot;vec3 v=vp(u+vec2(cos(t),sin(t))*sc*f)-p;float l=length(v)+0.001;" +
                  "s+=max(0.0,dot(n,v)/l-0.12)*smoothstep(R*1.6,R*0.4,l);}" +
                  "float k=clamp(1.0-s/20.0*2.6,0.25,1.0);k=mix(k,1.0,smoothstep(1500.0,4000.0,-p.z));k=mix(1.0,k,smoothstep(16.0,80.0,distance(p,lp)));gl_FragColor=vec4(vec3(k),1.0);}",
              }),
            );
          q.frustumCulled = false;
          qs.add(q);
          return () => {
            const w = Math.max(2, Math.round(W * DPR * 0.75)),
              h = Math.max(2, Math.round(WH * S * DPR * 0.75)),
              hid = [];
            if (rt.width !== w || rt.height !== h) {
              rt.setSize(w, h);
              r2.setSize(w, h);
            }
            sc.traverseVisible((o) => {
              if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && !(o.isMesh && o.material.visible && !o.material.transparent && !o.material.wireframe && o.material.depthWrite && !(o.material.emissiveIntensity > 1.5))) hid.push(o);
            });
            // 비치는 것(물, 빛기둥, 그림 아이)은 깊이에서 뺀다. 자식까지 숨지 않게 층(layer)만 옮긴다
            for (const o of hid) o.layers.set(5);
            const bg = sc.background,
              sh = rn.shadowMap.autoUpdate;
            sc.background = null;
            sc.overrideMaterial = dm;
            rn.shadowMap.autoUpdate = false;
            rn.setRenderTarget(rt);
            rn.clear();
            rn.render(sc, cam);
            rn.setRenderTarget(null);
            rn.shadowMap.autoUpdate = sh;
            sc.overrideMaterial = null;
            sc.background = bg;
            for (const o of hid) o.layers.set(0);
            const e = cam.projectionMatrix.elements;
            U.P.value.set(e[0], e[5], e[8], e[9]);
            U.nf.value.set(cam.near, cam.far);
            U.px.value.set(1 / w, 1 / h);
            U.lp.value.copy(lampL.position).applyMatrix4(cam.matrixWorldInverse); // 등불 곁은 빛이 바로 닿으니 그늘지지 않는다
            // 그늘을 재서(1) 흐리게 펴며 화면에 곱한다(2)
            q.material.blending = T.NoBlending;
            U.pass.value = 0;
            U.ao.value = null;
            rn.setRenderTarget(r2);
            rn.setScissorTest(false);
            rn.render(qs, qc);
            rn.setRenderTarget(null);
            rn.setScissorTest(true);
            q.material.blending = T.CustomBlending;
            U.pass.value = 1;
            U.ao.value = r2.texture;
            rn.autoClear = false;
            rn.render(qs, qc);
            rn.autoClear = true;
          };
        })()
      : null;
  G3 = {
    draw,
    resize: resize3,
    info: () => rn.info,
    lite: () => {
      const was = !!AO && aoOn;
      aoOn = false;
      return was;
    },
  };
  resize3();
}

try {
  if (!/[?&]2d\b/.test(location.search)) init3D();
} catch (e) {
  G3 = null;
} // 주소 끝에 ?2d 를 붙이면 예전 2D 그림으로 연다(점검용, 3D가 느린 기기용)
