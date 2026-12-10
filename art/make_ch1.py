"""1장 「넋건지기」의 그림 에셋을 만든다: python3 art/make_ch1.py
결과는 art/ch1/ 에 쌓인다. 게임(js/paint.js)이 이 그림들을 불러와 겹쳐 그린다.
단위: 게임 좌표 1 = 그림의 K px (파일마다 아래에 적었다)."""
import os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt
from paint import *

OUT = os.path.join(os.path.dirname(__file__), "ch1")
os.makedirs(OUT, exist_ok=True)
META = {}


def save(img, name, scale, **kw):
    path = os.path.join(OUT, name)
    if name.endswith(".webp"):
        img.save(path, "WEBP", quality=86, method=6)
    else:
        img.save(path, optimize=True)
    META[name.split(".")[0]] = dict(file=name, k=scale, w=img.size[0], h=img.size[1], **kw)


# ---------------- 땅: 윗면 띠, 단면, 바위, 펄, 굴밭 ----------------
def ground_top():
    seed(11)
    K = 3
    W, H = 384, 72  # 128 x 24 단위. 위 4단위는 들쭉날쭉한 가장자리
    lip = 12 + wobble_line(W, 3.0, 9)
    yy = np.arange(H)[:, None]
    a = np.clip((yy - lip[None, :]) * 0.9 + 0.5, 0, 1)
    a *= np.clip((H - yy) / 26, 0, 1) ** 0.8  # 아래로 갈수록 단면에 녹아든다
    n1, n2 = noise(H, W, 18), noise(H, W, 5)
    wet = hexc("#56504a")
    dry = hexc("#7a6a58")
    t = np.clip((n1 - 0.35) * 2.2, 0, 1)[..., None]
    rgb = lerp(wet, dry, t) * (0.85 + 0.3 * n2[..., None])
    # 바로 위 가장자리에 엷은 빛(하늘을 받는 젖은 면)
    rim = np.clip(1 - (yy - lip[None, :]) / 7, 0, 1)[..., None] * (yy >= lip[None, :])[..., None]
    rgb = lerp(rgb, hexc("#b5a895"), rim * 0.55)
    # 고인 물: 하늘빛을 비추는 납작한 웅덩이
    pud = noise(H, W, 14)
    pm = ((pud > 0.62) & (yy > lip[None, :] + 4) & (yy < lip[None, :] + 22)).astype(float)
    pm = gaussian_filter(pm, 1.2, mode="wrap")
    rgb = lerp(rgb, hexc("#9aa7b4") * (0.9 + 0.2 * n2[..., None]), np.clip(pm * 1.4, 0, 0.85)[..., None])
    img = to_img(rgb, a)
    # 물결 자국: 짧게 굽은 밝은 줄과 어두운 줄
    m = (a > 0.5).astype(float)
    strokes(img, 260, 22, 1.6, lambda x, y: hexc("#2f2924"), angle=0.0, angle_jit=0.12, mask=m, alpha=(0.15, 0.35), curve=0.6)
    strokes(img, 220, 18, 1.2, lambda x, y: hexc("#c9bba4"), angle=0.0, angle_jit=0.12, mask=m, alpha=(0.12, 0.3), curve=0.6)
    # 게 구멍과 뻘 알갱이
    dots(img, 70, 1.8, hexc("#1d1815"), alpha=(0.5, 0.85), mask=m)
    dots(img, 300, 0.7, hexc("#d8ccb6"), alpha=(0.2, 0.5), mask=m)
    img = clip(img, a)
    save(img, "ground_top.png", K, lip=4)


def ground_body():
    seed(12)
    K = 3
    W = H = 384
    yy = np.arange(H)[:, None].repeat(W, 1).astype(float)
    n = noise(H, W, 24)
    band = np.sin((yy + n * 60) / 9.0) * 0.5 + 0.5
    rgb = lerp(hexc("#2e2621"), hexc("#4a3d33"), (band * 0.5 + noise(H, W, 6) * 0.5)[..., None])
    img = to_img(rgb)
    strokes(img, 500, 40, 3, lambda x, y: hexc("#584a3e") * (0.8 + 0.4 * RNG.random()), angle=0.0, angle_jit=0.1, alpha=(0.05, 0.18))
    strokes(img, 300, 30, 2, lambda x, y: hexc("#1b1613"), angle=0.0, angle_jit=0.15, alpha=(0.05, 0.2))
    dots(img, 120, 1.6, hexc("#8a7a66"), alpha=(0.2, 0.5))
    img = Image.fromarray(np.asarray(img))
    save(img, "ground_body.png", K)


def rock():
    seed(13)
    K = 3
    W = H = 384
    n = noise(H, W, 30)
    rgb = lerp(hexc("#1c2228"), hexc("#3a434b"), noise(H, W, 10)[..., None]) * (0.8 + 0.35 * n[..., None])
    # 세로로 갈라진 면: 결마다 밝기가 다르다
    xx = np.arange(W)[None, :].repeat(H, 0)
    facet = noise(1, W, 10, oct=1)[0][None, :].repeat(H, 0)
    rgb = rgb * (0.75 + 0.5 * facet[..., None])
    img = to_img(rgb)
    # 각진 면: 비스듬한 넓은 획을 밝게/어둡게
    strokes(img, 160, 70, 22, lambda x, y: hexc("#8d969c"), angle=-0.9, angle_jit=0.3, alpha=(0.05, 0.16))
    strokes(img, 160, 70, 22, lambda x, y: hexc("#262d33"), angle=0.7, angle_jit=0.3, alpha=(0.05, 0.18))
    # 금: 가늘고 굽은 검은 선
    strokes(img, 22, 60, 1.6, lambda x, y: hexc("#14181b"), angle=1.0, angle_jit=0.7, alpha=(0.25, 0.5), curve=0.15)
    strokes(img, 22, 60, 1.2, lambda x, y: hexc("#9aa2a8"), angle=1.0, angle_jit=0.7, alpha=(0.12, 0.25), curve=0.15)
    # 따개비 점
    dots(img, 60, 1.2, hexc("#b9b6ad"), alpha=(0.2, 0.5))
    save(img, "rock.png", K)


def mud(deep):
    seed(14 + deep)
    K = 3
    W, H = 384, 90  # 128 x 30 단위. 위 6단위가 번들거리는 표면
    yy = np.arange(H)[:, None]
    base = hexc("#1e1a1c") if deep else hexc("#4a3a2f")
    low = hexc("#0c0b0e") if deep else hexc("#2a2019")
    n = noise(H, W, 12)
    rgb = lerp(base, low, np.clip(yy / H, 0, 1)[..., None]) * (0.8 + 0.4 * n[..., None])
    # 표면: 번들거리는 얼룩(하늘빛)
    sheen = noise(H, W, 9)
    top = np.exp(-((yy - 4) ** 2) / 14.0)
    hl = np.clip((sheen - 0.42) * 2.6, 0, 1) * top
    rgb = lerp(rgb, hexc("#a9b0b6" if not deep else "#6e7a88"), hl[..., None] * 0.85)
    # 표면에 고인 물 얼룩(번들)
    pud = np.clip((noise(H, W, 16) - 0.6) * 5, 0, 1) * np.exp(-((yy - 6) ** 2) / 30.0)
    rgb = lerp(rgb, hexc("#7c8892"), pud[..., None] * 0.7)
    img = to_img(rgb)
    m = (yy > 7).astype(float).repeat(W, 1)
    strokes(img, 220, 26, 3, lambda x, y: base * 1.5, angle=0.0, angle_jit=0.2, mask=m, alpha=(0.05, 0.15), curve=0.8)
    strokes(img, 120, 14, 1.2, lambda x, y: hexc("#b6bcc2"), angle=0.0, angle_jit=0.15, mask=(np.abs(yy - 5) < 3).astype(float).repeat(W, 1), alpha=(0.15, 0.4), curve=0.5)
    dots(img, 40, 2.2, hexc("#05040a"), alpha=(0.4, 0.8), mask=m)
    save(img, "mud_deep.png" if deep else "mud.png", K)


def oysters():
    seed(16)
    K = 3
    W, H = 384, 36
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(260):
        x, y = RNG.random() * W, 10 + RNG.random() * 22
        rx, ry = 3 + RNG.random() * 6, 1.6 + RNG.random() * 3
        a = RNG.random() * 3.14
        pts = []
        for k in range(10):
            t = k / 10 * 2 * np.pi
            r = 1 + 0.25 * np.sin(t * 3 + a * 5)
            pts.append((x + np.cos(t + a) * rx * r, y + np.sin(t + a) * ry * r - 0.0))
        c = hexc("#b9b4a6") * (0.6 + 0.5 * RNG.random())
        for ox in [0, W, -W]:
            d.polygon([(px + ox, py) for px, py in pts], fill=tuple(int(v * 255) for v in c) + (235,))
            d.line([(px + ox, py) for px, py in pts[:5]], fill=(40, 36, 32, 160), width=1)
    save(img, "oysters.png", K)


def stake():
    seed(17)
    K = 3
    W, H = 30, 300  # 10 x 100 단위. 아래 30단위는 펄 속
    pts = [(9, 4), (21, 0), (22, 300), (8, 300)]
    m = poly_mask(W, H, pts)
    xx = np.arange(W)[None, :].repeat(H, 0)
    yy = np.arange(H)[:, None].repeat(W, 1)
    grain = noise(H, W, 2, oct=2)
    rgb = lerp(hexc("#3b2c22"), hexc("#7a614a"), (np.clip((xx - 8) / 14, 0, 1) * 0.6 + grain * 0.4)[..., None])
    wet = np.clip((yy - 170) / 40, 0, 1)[..., None]
    rgb = lerp(rgb, hexc("#1d1714"), wet * 0.8)
    s = shade_mask(m, (-1, -0.2), 2.0)
    rgb = rgb * (1 + 0.35 * s[..., None])
    rgb = rgb * (1 - 0.5 * edge_dark(m, 1.6)[..., None])
    img = to_img(rgb, m)
    strokes(img, 60, 40, 1, lambda x, y: hexc("#24190f"), angle=np.pi / 2, angle_jit=0.04, mask=m, wrapx=False, alpha=(0.2, 0.45))
    strokes(img, 30, 30, 1, lambda x, y: hexc("#a98d70"), angle=np.pi / 2, angle_jit=0.04, mask=m, wrapx=False, alpha=(0.15, 0.3))
    # 물이 들던 자리의 따개비
    bm = m * ((yy > 150) & (yy < 200))
    dots(img, 40, 1.4, hexc("#d6d1c4"), alpha=(0.5, 0.9), mask=bm, wrapx=False)
    save(img, "stake.png", K, foot=70)


# ---------------- 방의 물건들(꿈의 단서) ----------------
def wood_box(W, H, pts, base, dark, seed_):
    seed(seed_)
    m = poly_mask(W, H, pts)
    g = noise(H, W, 3)
    rgb = lerp(hexc(dark), hexc(base), g[..., None] * 0.6 + 0.4)
    s = shade_mask(m, (-0.7, -0.7), 4)
    rgb = rgb * (1 + 0.3 * s[..., None]) * (1 - 0.45 * edge_dark(m, 2)[..., None])
    return to_img(rgb, m), m


def wardrobe():
    K = 3
    W, H = 156, 228
    img, m = wood_box(W, H, [(6, 10), (150, 6), (150, 222), (6, 222)], "#6a4a33", "#2e1f16", 21)
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([4, 2, 152, 14], fill=(46, 31, 22, 255))
    for x0 in (16, 82):
        d.rectangle([x0, 26, x0 + 58, 210], outline=(30, 20, 14, 220), width=3)
        d.rectangle([x0 + 8, 34, x0 + 50, 120], outline=(110, 80, 52, 120), width=2)
    for cx in (70, 86):
        d.ellipse([cx - 5, 112, cx + 5, 122], fill=(196, 160, 72, 255), outline=(90, 68, 30, 255))
    strokes(img, 50, 40, 1.0, lambda x, y: hexc("#24170f"), angle=np.pi / 2, angle_jit=0.03, mask=m, wrapx=False, alpha=(0.08, 0.2))
    img = clip(img, m)
    save(img, "wardrobe.png", K)


def table():
    K = 3
    W, H = 110, 50
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    d.ellipse([4, 8, 106, 22], fill=(84, 58, 40, 255), outline=(36, 24, 16, 255), width=2)
    for x in (16, 34, 74, 92):
        d.rectangle([x, 17, x + 5, 47], fill=(58, 40, 28, 255))
    d.ellipse([26, 0, 46, 12], fill=(222, 214, 196, 255), outline=(80, 74, 66, 255))
    d.ellipse([60, 2, 76, 12], fill=(222, 214, 196, 255), outline=(80, 74, 66, 255))
    save(img, "table.png", K)


def door():
    seed(23)
    K = 3
    W, H = 120, 228
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    # 창호지(안에서 빛이 비친다)
    paper = noise(H, W, 6)
    pa = np.zeros((H, W))
    pa[10:222, 12:108] = 1
    rgb = lerp(hexc("#e8d2a6"), hexc("#fff1d2"), paper[..., None]) * 1.0
    img = Image.alpha_composite(img, to_img(rgb, pa))
    d = ImageDraw.Draw(img, "RGBA")
    for i in range(1, 6):
        d.line([12, 10 + i * 35, 108, 10 + i * 35], fill=(70, 48, 32, 255), width=3)
    for i in range(1, 3):
        d.line([12 + i * 32, 10, 12 + i * 32, 222], fill=(70, 48, 32, 255), width=3)
    d.rectangle([0, 0, 12, 228], fill=(62, 42, 28, 255))
    d.rectangle([108, 0, 120, 228], fill=(62, 42, 28, 255))
    d.rectangle([0, 0, 120, 12], fill=(62, 42, 28, 255))
    d.ellipse([90, 104, 102, 116], outline=(190, 154, 70, 255), width=3)
    save(img, "door.png", K)


# ---------------- 먼 풍경(시간마다 두 벌: 해 질 녘, 밤) ----------------
PAL = {
    "dusk": dict(hill="#463a52", hill2="#5e4a5c", isl="#6a5263", sky_ref="#c99a86", sky_ref2="#8a6a78", flat="#4b3d3d", flat2="#5c4844", pole="#231c20", fog="#c98a78"),
    "night": dict(hill="#101624", hill2="#161e30", isl="#1b2436", sky_ref="#5f7896", sky_ref2="#2b3c56", flat="#121722", flat2="#192030", pole="#06080c", fog="#2a3a52"),
}


def hills(tod):
    seed(31)
    P = PAL[tod]
    K = 2
    W, H = 3200, 340  # 1600 x 170 단위, 아랫변이 지평선(y 226)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # 먼 섬들(옅게), 유달산(바위 봉우리가 솟은 산), 목포대교
    far = np.zeros((H, W))
    xs = np.arange(W)
    h1 = 40 + 30 * noise(1, W, 220)[0] + 10 * noise(1, W, 40)[0]
    far[np.arange(H)[:, None] > (H - h1)[None, :]] = 1
    far = gaussian_filter(far, 1.2)
    a = far * 0.85
    rgb = np.zeros((H, W, 3)) + hexc(P["isl"])
    img = Image.alpha_composite(img, to_img(rgb, a))
    # 유달산: 1600 폭 안에 한 번
    c, half = 700, 520
    t = np.clip(1 - np.abs(xs - c) / half, 0, 1)
    jag = wobble_line(W, 1, 6) * 18 + wobble_line(W, 1, 30) * 26
    peaks = np.zeros(W)
    for px, ph in [(560, 60), (690, 95), (760, 70), (860, 55), (610, 40)]:
        peaks += ph * np.exp(-((xs - px) ** 2) / (2 * 26 ** 2))
    hh = (np.sin(t * np.pi / 2) ** 1.4) * 150 + peaks * (t > 0) + jag * (t > 0.05)
    mm = (np.arange(H)[:, None] > (H - hh)[None, :]).astype(float)
    mm = gaussian_filter(mm, 0.8)
    yy = np.arange(H)[:, None]
    shade = np.clip((yy - (H - hh)[None, :]) / 140, 0, 1)
    ridge = np.clip(noise(H, W, 14) - 0.5, 0, 1) * 0.5 + np.clip(noise(H, W, 40) - 0.45, 0, 1) * 0.4
    rgb = lerp(hexc(P["hill2"]), hexc(P["hill"]), shade[..., None]) * (0.92 + ridge[..., None])
    hil = to_img(rgb, mm)
    hil.putalpha(to_img(np.zeros((H, W, 3)), mm).split()[3])
    img = Image.alpha_composite(img, hil)
    # 목포대교: 주탑 둘과 비스듬한 줄
    d = ImageDraw.Draw(img, "RGBA")
    col = tuple(int(v * 255) for v in hexc(P["hill"]) * 0.8) + (230,)
    deck = H - 30
    d.line([(1900, deck), (2700, deck)], fill=col, width=3)
    for tx in (2160, 2440):
        d.line([(tx, deck + 14), (tx, deck - 92)], fill=col, width=5)
        for k in range(1, 9):
            d.line([(tx, deck - 92 + k * 6), (tx - k * 22, deck)], fill=col[:3] + (120,), width=1)
            d.line([(tx, deck - 92 + k * 6), (tx + k * 22, deck)], fill=col[:3] + (120,), width=1)
    # 지평선의 안개
    fog = np.clip(1 - (H - yy) / 70, 0, 1) ** 1.6
    fogimg = to_img(np.zeros((H, W, 3)) + hexc(P["fog"]), (fog * 0.55).repeat(W, 1))
    img = Image.alpha_composite(img, fogimg)
    save(img, f"hills_{tod}.webp", K, y0=226 - 170)


def flats(tod, name, W_u, H_u, K, y_top, near):
    """물 빠진 갯벌: 지평선부터 가까이 올수록 커지는 갯골, 고인 물, 김 양식 지주."""
    seed(41 + near)
    P = PAL[tod]
    W, H = W_u * K, H_u * K
    yy = np.arange(H)[:, None].repeat(W, 1).astype(float)
    depth = yy / H  # 0 먼 곳 → 1 가까운 곳
    n = noise(H, W, 30)
    rgb = lerp(hexc(P["flat2"]), hexc(P["flat"]), (depth * 0.7 + n * 0.3)[..., None])
    # 하늘을 비추는 젖은 면: 먼 곳일수록 밝게
    wet = noise(H, W, 20 + 10 * near)
    refl = np.clip((wet - 0.45) * 3, 0, 1) * (1 - depth * 0.6)
    skyc = lerp(hexc(P["sky_ref2"]), hexc(P["sky_ref"]), (1 - depth)[..., None])
    rgb = lerp(rgb, skyc, (refl * 0.55)[..., None])
    img = to_img(rgb)
    d = ImageDraw.Draw(img, "RGBA")
    # 갯골: 일부 구간만 구불구불, 하늘빛. 가까울수록 넓다
    for g in range(3 + near):
        y0 = H * (0.12 + 0.8 * RNG.random())
        wd = (0.8 + 2.2 * (y0 / H)) * K * (0.6 + near * 0.3)
        col = tuple(int(v * 255) for v in lerp(hexc(P["sky_ref"]), hexc(P["sky_ref2"]), y0 / H)) + (120,)
        edge = tuple(int(v * 255) for v in hexc(P["flat"]) * 0.6) + (170,)
        creek(d, W, H, y0, wd, col, edge, K, W * (0.25 + 0.35 * RNG.random()))
    # 고인 물: 납작한 타원 웅덩이
    for _ in range(int(W / 40)):
        x, y = RNG.random() * W, H * (0.1 + 0.9 * RNG.random())
        rx, ry = (4 + 18 * (y / H)) * K / 2, (0.4 + 1.2 * (y / H)) * K / 2
        col = tuple(int(v * 255) for v in lerp(hexc(P["sky_ref"]), hexc(P["sky_ref2"]), y / H)) + (60,)
        for ox in (0, W, -W):
            d.ellipse([x - rx + ox, y - ry, x + rx + ox, y + ry], fill=col)
    # 물결 자국 획
    strokes(img, int(W * H / 900), 30 * K / 2, 1.2 * K / 2, lambda x, y: hexc(P["flat"]) * 0.6, angle=0.0, angle_jit=0.08, alpha=(0.08, 0.22), curve=0.4)
    strokes(img, int(W * H / 1500), 22 * K / 2, 1.0 * K / 2, lambda x, y: hexc(P["sky_ref"]), angle=0.0, angle_jit=0.08, alpha=(0.05, 0.15), curve=0.4)
    # 김 양식 지주: 줄지어 선 가는 말뚝
    rows = [(0.35, 30), (0.7, 46)] if near else [(0.4, 22)]
    for ry, gap in rows:
        y0 = H * ry
        x = RNG.random() * gap * K
        run = 0
        while x < W:
            # 지주는 띄엄띄엄 무리 지어 선다(울타리처럼 보이지 않게)
            if run <= 0:
                run = int(4 + RNG.random() * 10)
                x += gap * K * (2 + RNG.random() * 6)
                continue
            run -= 1
            y = y0 + RNG.normal() * K * 1.5
            ph = (10 + 22 * ry) * K * (0.6 + near * 0.6) * (0.6 + RNG.random() * 0.6)
            lean = RNG.normal() * 1.5
            d.line([(x, y), (x + lean, y - ph)], fill=tuple(int(v * 255) for v in hexc(P["pole"])) + (200,), width=max(1, int(K * (0.4 + ry * 0.8))))
            x += gap * K * (0.6 + RNG.random() * 0.8)
    # 맨 위는 지평선 안개로 녹아든다
    a = np.clip(yy / (H * 0.08), 0, 1)
    img.putalpha(Image.fromarray((a * 255).astype(np.uint8)))
    fog = np.clip(1 - yy / (H * 0.45), 0, 1) ** 2
    img = Image.alpha_composite(img, to_img(np.zeros((H, W, 3)) + hexc(P["fog"]), fog * 0.45 * a))
    save(img, f"{name}_{tod}.webp", K, y0=y_top)


def clouds(tod):
    seed(51)
    K = 1
    W, H = 2400, 220
    yy = np.arange(H)[:, None].repeat(W, 1)
    n = noise(H, W, 40) * 0.7 + noise(H, W, 10) * 0.3
    band = np.exp(-((yy - 120) ** 2) / (2 * 50 ** 2)) + 0.6 * np.exp(-((yy - 60) ** 2) / (2 * 25 ** 2))
    a = np.clip((n - 0.48) * 3.2, 0, 1) * band
    if tod == "dusk":
        lit = np.clip(yy / H, 0, 1)[..., None]
        rgb = lerp(hexc("#6a5878"), hexc("#f0a07a"), lit)
    else:
        rgb = np.zeros((H, W, 3)) + hexc("#2a3348")
    img = to_img(rgb, a * 0.85)
    strokes(img, 1400, 60, 6, lambda x, y: hexc("#f6c39c") if tod == "dusk" else hexc("#46526a"), angle=0.0, angle_jit=0.08, mask=(a > 0.2).astype(float), alpha=(0.04, 0.12))
    img = img.filter(ImageFilter.GaussianBlur(1.2))
    save(img, f"clouds_{tod}.webp", K, y0=0)


# ---------------- 아이(갯마을 아이: 쪽빛 저고리, 흰 수건) ----------------
CK = 8  # 아이 그림은 1단위 = 8px


def part(name, Wu, Hu, pts_u, base, pivot_u, light=(-0.5, -0.85), blur=5, extra=None, edge=1.6, tex=None):
    W, H = int(Wu * CK), int(Hu * CK)
    m = poly_mask(W, H, [(x * CK, y * CK) for x, y in pts_u])
    rgb = np.zeros((H, W, 3)) + hexc(base)
    rgb = rgb * (0.92 + 0.16 * noise(H, W, 4, wrap=False)[..., None])
    s = shade_mask(m, light, blur)
    rgb = rgb * (1 + 0.45 * s[..., None])
    rgb = rgb * (1 - 0.55 * edge_dark(m, edge)[..., None])
    img = to_img(rgb, m)
    if tex:
        tex(img, m)
    if extra:
        extra(img, m)
    save(img, f"kid_{name}.png", CK, px=pivot_u[0], py=pivot_u[1])


def kid():
    seed(61)
    indigo = "#2a3a70"
    skin = "#e6b48e"
    pants = "#8b8072"

    def cloth_tex(col):
        def f(img, m):
            strokes(img, 70, 14, 2.4, lambda x, y: hexc(col) * 1.35, angle=1.3, angle_jit=0.5, mask=m, wrapx=False, alpha=(0.06, 0.16), keep_alpha=True)
            strokes(img, 70, 14, 2.4, lambda x, y: hexc(col) * 0.55, angle=1.3, angle_jit=0.5, mask=m, wrapx=False, alpha=(0.06, 0.18), keep_alpha=True)

        return f

    # 몸통(저고리): 오른쪽을 본다. 기준점은 엉덩이 가운데(아래), 어깨는 위로 8.6
    def torso_extra(img, m):
        d = ImageDraw.Draw(img, "RGBA")
        # 동정(흰 깃)과 고름
        d.polygon([(7.0 * CK, 0.5 * CK), (8.6 * CK, 0.7 * CK), (6.6 * CK, 4.4 * CK), (5.6 * CK, 4.0 * CK)], fill=(238, 232, 220, 255))
        d.polygon([(6.4 * CK, 4.0 * CK), (7.4 * CK, 4.2 * CK), (8.4 * CK, 7.6 * CK), (7.5 * CK, 7.7 * CK)], fill=(232, 226, 214, 240))
        d.polygon([(6.2 * CK, 4.0 * CK), (6.9 * CK, 4.2 * CK), (6.6 * CK, 8.4 * CK), (5.9 * CK, 8.2 * CK)], fill=(220, 214, 200, 235))
        # 섶이 겹친 선
        d.line([(7.2 * CK, 1 * CK), (5.2 * CK, 9.6 * CK)], fill=(16, 22, 46, 200), width=2)
        # 아랫단 그늘
        d.line([(1.2 * CK, 9.5 * CK), (9.2 * CK, 9.6 * CK)], fill=(14, 18, 40, 200), width=3)

    part("torso", 10.5, 10.5, [(2.4, 0.4), (8.0, 0.4), (9.4, 9.8), (1.0, 9.8)], indigo, (5.2, 9.8), extra=torso_extra, tex=cloth_tex(indigo))
    # 바지(허벅지): 기준점 위 가운데
    part("thigh", 4.4, 7.0, [(0.3, 0.2), (4.1, 0.2), (3.9, 6.8), (0.6, 6.8)], pants, (2.2, 0.8), tex=cloth_tex(pants))

    # 정강이와 발: 걷어 올린 바짓단, 맨발
    def shin_extra(img, m):
        d = ImageDraw.Draw(img, "RGBA")
        d.rectangle([0.3 * CK, 0.0, 3.6 * CK, 1.6 * CK], fill=(150, 140, 126, 255))
        d.line([(0.3 * CK, 1.6 * CK), (3.6 * CK, 1.6 * CK)], fill=(70, 62, 54, 255), width=2)

    part("shin", 5.4, 7.6, [(0.6, 0.0), (3.3, 0.0), (3.1, 5.7), (5.2, 6.4), (5.1, 7.4), (0.7, 7.4), (0.8, 5.6)], skin, (1.95, 0.4), extra=shin_extra)
    # 팔: 소매(위), 소매 끝과 손(아래)
    part("uarm", 3.4, 6.2, [(0.3, 0.3), (3.1, 0.3), (2.9, 6.0), (0.5, 6.0)], indigo, (1.7, 0.9), tex=cloth_tex(indigo))

    def hand_extra(img, m):
        d = ImageDraw.Draw(img, "RGBA")
        d.ellipse([0.35 * CK, 3.6 * CK, 2.85 * CK, 6.0 * CK], fill=tuple(int(v * 255) for v in hexc(skin)) + (255,), outline=(120, 80, 60, 200))
        d.line([(0.3 * CK, 3.5 * CK), (2.9 * CK, 3.5 * CK)], fill=(232, 228, 216, 255), width=3)

    part("farm", 3.2, 6.2, [(0.3, 0.2), (2.9, 0.2), (2.8, 3.6), (0.4, 3.6)], indigo, (1.6, 0.6), extra=hand_extra, tex=cloth_tex(indigo))

    # 머리: 얼굴(오른쪽), 까만 머리, 흰 수건. 기준점은 목(아래 가운데쯤)
    W, H = 12 * CK, 12 * CK
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    face = ellipse_mask(W, H, (2.0 * CK, 2.6 * CK, 10.4 * CK, 11.2 * CK))
    rgb = np.zeros((H, W, 3)) + hexc(skin)
    s = shade_mask(face, (-0.3, -0.9), 7)
    rgb = rgb * (1 + 0.35 * s[..., None]) * (1 - 0.5 * edge_dark(face, 1.6)[..., None])
    img = Image.alpha_composite(img, to_img(rgb, face))
    d = ImageDraw.Draw(img, "RGBA")
    # 머리카락(뒤통수와 귀 둘레)
    hair = poly_mask(W, H, [(1.6 * CK, 6.8 * CK), (2.0 * CK, 3.6 * CK), (6.0 * CK, 3.0 * CK), (6.6 * CK, 5.6 * CK), (4.6 * CK, 6.2 * CK), (4.0 * CK, 9.4 * CK), (2.4 * CK, 9.6 * CK)])
    img = Image.alpha_composite(img, to_img(np.zeros((H, W, 3)) + hexc("#17131a"), hair))
    d = ImageDraw.Draw(img, "RGBA")
    # 귀, 눈, 볼, 코, 입
    d.ellipse([4.3 * CK, 6.3 * CK, 5.6 * CK, 8.0 * CK], fill=(214, 160, 126, 255), outline=(140, 96, 72, 255))
    d.ellipse([7.9 * CK, 6.3 * CK, 8.8 * CK, 7.5 * CK], fill=(28, 20, 22, 255))
    d.ellipse([8.3 * CK, 6.45 * CK, 8.6 * CK, 6.75 * CK], fill=(250, 240, 230, 255))
    d.ellipse([7.4 * CK, 8.0 * CK, 9.2 * CK, 9.0 * CK], fill=(230, 120, 110, 90))
    d.polygon([(10.2 * CK, 7.0 * CK), (10.8 * CK, 8.0 * CK), (10.1 * CK, 8.2 * CK)], fill=tuple(int(v * 255) for v in hexc(skin) * 0.92) + (255,))
    d.line([(9.2 * CK, 9.5 * CK), (9.9 * CK, 9.4 * CK)], fill=(120, 60, 56, 220), width=2)
    # 흰 수건: 이마를 두르고 뒤에서 묶었다
    towel = poly_mask(W, H, [(1.4 * CK, 4.6 * CK), (2.6 * CK, 2.2 * CK), (6.0 * CK, 1.0 * CK), (9.4 * CK, 1.8 * CK), (10.6 * CK, 4.2 * CK), (10.4 * CK, 5.4 * CK), (6.0 * CK, 4.6 * CK), (2.0 * CK, 6.0 * CK)])
    trgb = np.zeros((H, W, 3)) + hexc("#ece7da")
    ts = shade_mask(towel, (-0.3, -0.9), 4)
    trgb = trgb * (1 + 0.25 * ts[..., None]) * (1 - 0.45 * edge_dark(towel, 1.4)[..., None])
    timg = to_img(trgb, towel)
    strokes(timg, 30, 30, 1.2, lambda x, y: hexc("#9a968c"), angle=-0.15, angle_jit=0.1, mask=towel, wrapx=False, alpha=(0.25, 0.5), curve=0.3, keep_alpha=True)
    img = Image.alpha_composite(img, timg)
    d = ImageDraw.Draw(img, "RGBA")
    d.ellipse([0.6 * CK, 4.2 * CK, 2.4 * CK, 6.0 * CK], fill=(226, 220, 206, 255), outline=(110, 104, 96, 220))  # 매듭
    save(img, "kid_head.png", CK, px=5.6, py=10.8)
    # 수건 끝(매듭에서 늘어진 두 가닥)
    part("tail", 2.6, 5.0, [(0.4, 0.0), (2.2, 0.0), (2.4, 4.8), (1.4, 4.4), (0.2, 4.9)], "#e4dfd2", (1.3, 0.3), blur=2, edge=1.2)
    # 쓰러진 몸 위를 덮는 뻘(몸이 묻혀 보이게)
    seed(66)
    W, H = 32 * CK // 2, 10 * CK // 2
    a = np.clip((np.arange(H)[:, None] - (H * 0.35 + wobble_line(W, 3, 4, 0)[None, :])) / 4, 0, 1)
    img = to_img(np.zeros((H, W, 3)) + hexc("#2a201b") * (0.8 + 0.4 * noise(H, W, 3, wrap=False)[..., None]), a)
    save(img, "kid_mudcover.png", CK // 2)


def adult():
    """어른(4장부터): 수건 없이 짧은 머리, 검은 장화, 짙은 작업 바지. 저고리와 팔은 아이 것을 그대로 쓴다."""
    seed(91)
    skin = "#d9a27e"

    def save_part(img, name, px, py):
        save(img, f"ad_{name}.png", CK, px=px, py=py)

    # 바지
    W, H = int(4.4 * CK), int(7.0 * CK)
    m = poly_mask(W, H, [(x * CK, y * CK) for x, y in [(0.3, 0.2), (4.1, 0.2), (3.9, 6.8), (0.6, 6.8)]])
    rgb = (np.zeros((H, W, 3)) + hexc("#3a3a40")) * (1 + 0.4 * shade_mask(m, (-0.5, -0.85), 5)[..., None]) * (1 - 0.55 * edge_dark(m, 1.6)[..., None])
    save_part(to_img(rgb, m), "thigh", 2.2, 0.8)
    # 검은 장화: 무릎까지 오는 고무 장화, 윗단이 조금 벌어졌다
    W, H = int(5.6 * CK), int(7.8 * CK)
    m = poly_mask(W, H, [(x * CK, y * CK) for x, y in [(0.3, 0.0), (3.7, 0.0), (3.4, 5.6), (5.4, 6.2), (5.4, 7.6), (0.6, 7.6), (0.7, 5.4)]])
    rgb = (np.zeros((H, W, 3)) + hexc("#16171a")) * (1 + 0.9 * shade_mask(m, (-0.6, -0.8), 3)[..., None])
    img = to_img(rgb, m)
    d = ImageDraw.Draw(img, "RGBA")
    d.line([(0.4 * CK, 0.6 * CK), (3.6 * CK, 0.6 * CK)], fill=(70, 72, 78, 255), width=2)
    d.line([(1.0 * CK, 1.5 * CK), (1.2 * CK, 5.0 * CK)], fill=(110, 116, 124, 120), width=2)  # 고무의 번들거림
    d.line([(0.6 * CK, 7.3 * CK), (5.3 * CK, 7.3 * CK)], fill=(40, 40, 44, 255), width=3)
    save_part(img, "shin", 1.95, 0.4)
    # 머리: 짧은 검은 머리, 조금 길어진 얼굴과 굵은 턱, 수건 없음
    W, H = 12 * CK, 12 * CK
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    face = ellipse_mask(W, H, (2.2 * CK, 1.8 * CK, 10.4 * CK, 11.4 * CK))
    rgb = np.zeros((H, W, 3)) + hexc(skin)
    rgb = rgb * (1 + 0.35 * shade_mask(face, (-0.3, -0.9), 7)[..., None]) * (1 - 0.5 * edge_dark(face, 1.6)[..., None])
    img = Image.alpha_composite(img, to_img(rgb, face))
    hair = poly_mask(W, H, [(1.8 * CK, 6.6 * CK), (2.0 * CK, 3.0 * CK), (4.6 * CK, 1.4 * CK), (8.4 * CK, 1.4 * CK), (10.4 * CK, 3.2 * CK), (9.6 * CK, 4.0 * CK), (6.4 * CK, 3.6 * CK), (5.2 * CK, 6.0 * CK), (4.0 * CK, 9.0 * CK), (2.4 * CK, 9.2 * CK)])
    himg = to_img(np.zeros((H, W, 3)) + hexc("#151216"), hair)
    strokes(himg, 30, 12, 1.0, lambda x, y: hexc("#3a3440"), angle=-0.4, angle_jit=0.3, mask=hair, wrapx=False, alpha=(0.2, 0.4), keep_alpha=True)
    img = Image.alpha_composite(img, himg)
    d = ImageDraw.Draw(img, "RGBA")
    d.ellipse([4.3 * CK, 6.2 * CK, 5.6 * CK, 7.9 * CK], fill=(200, 146, 112, 255), outline=(130, 88, 66, 255))
    d.line([(7.6 * CK, 5.4 * CK), (9.0 * CK, 5.2 * CK)], fill=(30, 22, 22, 230), width=2)  # 짙은 눈썹
    d.ellipse([7.9 * CK, 6.2 * CK, 8.7 * CK, 7.2 * CK], fill=(28, 20, 22, 255))
    d.polygon([(10.2 * CK, 6.8 * CK), (10.9 * CK, 8.0 * CK), (10.1 * CK, 8.3 * CK)], fill=tuple(int(v * 255) for v in hexc(skin) * 0.9) + (255,))
    d.line([(9.0 * CK, 9.6 * CK), (9.9 * CK, 9.5 * CK)], fill=(110, 56, 50, 220), width=2)
    beard = ellipse_mask(W, H, (6.2 * CK, 8.6 * CK, 10.4 * CK, 11.4 * CK)) * face
    img = Image.alpha_composite(img, to_img(np.zeros((H, W, 3)) + hexc("#3a2c2a"), beard * 0.35))
    save(img, "ad_head.png", CK, px=5.6, py=10.8)


def lantern():
    seed(71)
    K = CK
    W, H = 10 * K, 16 * K
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    # 손잡이 고리
    d.arc([3 * K, 0, 7 * K, 4 * K], 180, 360, fill=(40, 30, 22, 255), width=K // 2)
    d.line([(5 * K, 0), (5 * K, 2 * K)], fill=(40, 30, 22, 255), width=K // 3)
    # 지붕과 바닥
    d.polygon([(1.4 * K, 4.2 * K), (8.6 * K, 4.2 * K), (7.4 * K, 2.6 * K), (2.6 * K, 2.6 * K)], fill=(52, 36, 24, 255))
    d.rectangle([1.4 * K, 13.4 * K, 8.6 * K, 14.6 * K], fill=(52, 36, 24, 255))
    # 빛나는 종이
    glow = np.zeros((H, W))
    glow[int(4.2 * K) : int(13.4 * K), int(2.0 * K) : int(8.0 * K)] = 1
    g = noise(H, W, 4, wrap=False)
    yy = np.arange(H)[:, None]
    hot = np.exp(-((yy - 9 * K) ** 2) / (2 * (3 * K) ** 2)) * np.exp(-((np.arange(W)[None, :] - 5 * K) ** 2) / (2 * (2.2 * K) ** 2))
    rgb = lerp(hexc("#e8a050"), hexc("#fff3c8"), np.clip(hot * 1.2 + g * 0.15, 0, 1)[..., None])
    img = Image.alpha_composite(img, to_img(rgb, glow))
    d = ImageDraw.Draw(img, "RGBA")
    for x in (2.0, 5.0, 8.0):
        d.line([(x * K, 4.2 * K), (x * K, 13.4 * K)], fill=(52, 36, 24, 255), width=K // 2)
    d.line([(2 * K, 8.8 * K), (8 * K, 8.8 * K)], fill=(70, 46, 30, 180), width=2)
    save(img, "lantern.png", K, px=5, py=0.2)


def bird():
    """넋: 옅게 빛나는 흰 새(날개 두 장: 펼침·접음)."""
    seed(81)
    K = CK
    for nm, wing in (("bird_up", [(6, 6), (3, 0), (9, 1.5), (10, 6)]), ("bird_dn", [(6, 6), (2.5, 11), (8, 10), (10, 6.5)])):
        W, H = 16 * K, 12 * K
        body = poly_mask(W, H, [(x * K, y * K) for x, y in [(1, 6.5), (4, 5.2), (11, 5.0), (13.5, 4.2), (15.4, 4.8), (13.6, 5.6), (11.5, 7.4), (5, 7.6)]])
        wg = poly_mask(W, H, [(x * K, y * K) for x, y in wing])
        m = np.clip(body + wg, 0, 1)
        rgb = np.zeros((H, W, 3)) + hexc("#f4f6f8")
        s = shade_mask(m, (-0.2, -1), 3)
        rgb = rgb * (1 + 0.2 * s[..., None]) * (1 - 0.3 * edge_dark(m, 1.2)[..., None])
        img = to_img(rgb, m)
        d = ImageDraw.Draw(img, "RGBA")
        d.ellipse([12.6 * K, 4.3 * K, 13.2 * K, 4.9 * K], fill=(30, 30, 36, 255))
        d.polygon([(15.4 * K, 4.8 * K), (16 * K, 5.0 * K), (15.2 * K, 5.2 * K)], fill=(220, 170, 90, 255))
        save(img, f"{nm}.png", K, px=8, py=6)


if __name__ == "__main__":
    ground_top()
    ground_body()
    rock()
    mud(0)
    mud(1)
    oysters()
    stake()
    wardrobe()
    table()
    door()
    for tod in ("dusk", "night"):
        hills(tod)
        flats(tod, "flats_far", 1600, 50, 2, 226, 0)
        flats(tod, "flats_mid", 1300, 40, 3, 260, 1)
        clouds(tod)
    kid()
    adult()
    lantern()
    bird()
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump(META, f, ensure_ascii=False, indent=1)
    tot = sum(os.path.getsize(os.path.join(OUT, v["file"])) for v in META.values())
    print(len(META), "장", round(tot / 1024), "KB")
