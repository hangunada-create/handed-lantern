"""2~5장과 꿈의 방의 먼 배경(하늘의 구름·먼 풍경·바다)을 만든다: python3 art/make_bg.py
결과는 art/bg/ 에 쌓인다. js/draw3d.js가 3D 뒤에 배경 그림으로 깐다(1장은 art/ch1/의 그림).
좌표: 그림의 아랫변(먼 풍경) 또는 윗변(바다)이 지평선 y 226에 온다. 1단위 = K px."""
import os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from paint import *

OUT = os.path.join(os.path.dirname(__file__), "bg")
os.makedirs(OUT, exist_ok=True)
META = {}
HZ = 226


def save(img, name, scale, **kw):
    img.save(os.path.join(OUT, name), "WEBP", quality=84, method=6)
    META[name.split(".")[0]] = dict(file=name, k=scale, w=img.size[0], h=img.size[1], **kw)


def C(s, a=255):
    return tuple(int(v * 255) for v in hexc(s)) + (a,)


# 장면마다 색: 하늘 구름(cl, cl_lit), 먼 땅(land, land2), 안개(fog), 바다(sea, sea2), 물에 비친 빛(ref), 불빛(lamp)
PAL = {
    "port": dict(cl="#1c2438", cl_lit="#3a3a52", land="#0c111c", land2="#151c2c", fog="#26324a", sea="#0a1220", sea2="#16233a", ref="#7f95b8", lamp="#ffc27a"),
    "tide": dict(cl="#1a2740", cl_lit="#4a6488", land="#0d1522", land2="#17233a", fog="#2c4262", sea="#0c1a2a", sea2="#1c3450", ref="#a8c4e0", lamp="#ffd9a0"),
    "storm": dict(cl="#121a20", cl_lit="#33434a", land="#0b1418", land2="#152227", fog="#24343a", sea="#08141a", sea2="#173038", ref="#7c9aa2", lamp="#bfe8ee"),
    "seanight": dict(cl="#162036", cl_lit="#3e4c6e", land="#0c1220", land2="#141c30", fog="#2a3854", sea="#0a1424", sea2="#18284a", ref="#9fb6d8", lamp="#ffd9a0"),
    "dawn": dict(cl="#6a6a8a", cl_lit="#ffd2a0", land="#3a3a52", land2="#5a5068", fog="#e8b890", sea="#3a4a66", sea2="#8a8aa0", ref="#ffe2b0", lamp="#fff0c8"),
}


def clouds(sc, heavy=0.0):
    """하늘의 구름 띠. heavy가 크면 하늘을 덮는 폭풍 구름."""
    seed(101 + len(sc))
    P = PAL[sc]
    W, H = 2400, 220
    yy = np.arange(H)[:, None].repeat(W, 1)
    n = noise(H, W, 40) * 0.7 + noise(H, W, 10) * 0.3
    band = np.exp(-((yy - 120) ** 2) / (2 * 50 ** 2)) + 0.6 * np.exp(-((yy - 60) ** 2) / (2 * 25 ** 2))
    band = band * (1 - heavy) + heavy
    a = np.clip((n - 0.48 + heavy * 0.22) * 3.2, 0, 1) * band
    lit = np.clip(yy / H, 0, 1)[..., None]
    rgb = lerp(hexc(P["cl"]), hexc(P["cl_lit"]), lit * (0.5 + 0.5 * n[..., None]))
    img = to_img(rgb, a * (0.85 + heavy * 0.15))
    strokes(img, 1400, 60, 6, lambda x, y: hexc(P["cl_lit"]), angle=-0.06 * heavy, angle_jit=0.08, mask=(a > 0.2).astype(float), alpha=(0.04, 0.14))
    if heavy:
        # 비의 장막: 비스듬히 드리운 옅은 줄
        d = ImageDraw.Draw(img, "RGBA")
        for _ in range(60):
            x = RNG.random() * W
            for k in range(14):
                xx = x + RNG.normal() * 30
                al = int(8 + RNG.random() * 14)
                for ox in (-W, 0, W):  # 좌우가 이어지게
                    d.line([(xx + ox, H * 0.45), (xx - 40 + ox, H)], fill=C(P["fog"], al), width=1)
    img = img.filter(ImageFilter.GaussianBlur(1.2))
    save(img, f"clouds_{sc}.webp", 1, y0=0)


def land_mask(W, H, hh):
    return gaussian_filter((np.arange(H)[:, None] > (H - hh)[None, :]).astype(float), 0.8)


def far_base(sc, W, H, isl_h):
    """지평선 위 먼 섬들(옅게)과 지평선 안개."""
    P = PAL[sc]
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hh = isl_h * (0.4 + noise(1, W, 160)[0]) * (noise(1, W, 300)[0] > 0.42) + 6
    m = land_mask(W, H, hh)
    img = Image.alpha_composite(img, to_img(np.zeros((H, W, 3)) + hexc(P["land2"]), m * 0.8))
    return img


def far_fog(img, sc, H, W, h=70, k=0.55):
    yy = np.arange(H)[:, None]
    fog = np.clip(1 - (H - yy) / h, 0, 1) ** 1.6
    return Image.alpha_composite(img, to_img(np.zeros((H, W, 3)) + hexc(PAL[sc]["fog"]), (fog * k).repeat(W, 1)))


def solid(img, m, col, col2=None, depth=140):
    H, W = m.shape
    yy = np.arange(H)[:, None]
    top = np.argmax(m > 0.5, axis=0)
    shade = np.clip((yy - top[None, :]) / depth, 0, 1)
    ridge = np.clip(noise(H, W, 14) - 0.5, 0, 1) * 0.5 + np.clip(noise(H, W, 40) - 0.45, 0, 1) * 0.4
    rgb = lerp(hexc(col2 or col), hexc(col), shade[..., None]) * (0.92 + ridge[..., None])
    return Image.alpha_composite(img, to_img(rgb, m))


def far_port():
    """2장 포구의 밤: 유달산 자락에 기대 선 집들의 불빛, 부두의 크레인과 매인 어선들."""
    sc = "port"
    seed(201)
    P = PAL[sc]
    K = 2
    W, H = 3200, 340
    img = far_base(sc, W, H, 26)
    xs = np.arange(W)
    # 산(유달산 자락): 왼쪽에 높게
    c, half = 900, 760
    t = np.clip(1 - np.abs(xs - c) / half, 0, 1)
    peaks = sum(ph * np.exp(-((xs - px) ** 2) / (2 * 30 ** 2)) for px, ph in [(760, 70), (880, 90), (980, 60), (1060, 40)])
    hh = (np.sin(t * np.pi / 2) ** 1.3) * 170 + peaks * (t > 0) + wobble_line(W, 1, 6) * 14 * (t > 0.05)
    img = solid(img, land_mask(W, H, hh), P["land"], P["land2"])
    d = ImageDraw.Draw(img, "RGBA")
    # 산자락의 집들: 비탈을 따라 층층이
    for _ in range(420):
        x = 200 + RNG.random() * 2600
        top = H - max(18, hh[int(x)] * (0.25 + 0.6 * RNG.random())) if hh[int(x)] > 30 else H - 10 - RNG.random() * 30
        w, h = 10 + RNG.random() * 22, 8 + RNG.random() * 12
        d.rectangle([x, top, x + w, top + h], fill=C(P["land2"]))
        d.polygon([(x - 2, top), (x + w / 2, top - 5 - RNG.random() * 4), (x + w + 2, top)], fill=C(P["land"]))
        if RNG.random() < 0.55:
            for _ in range(1 + int(RNG.random() * 2)):
                wx = x + 2 + RNG.random() * (w - 6)
                d.rectangle([wx, top + 3, wx + 3, top + 6], fill=C(P["lamp"], int(160 + RNG.random() * 90)))
    # 부두: 낮은 선창, 크레인, 매인 어선의 돛대와 불빛
    d.rectangle([1500, H - 14, 3100, H], fill=C(P["land"]))
    for x in (1700, 2050, 2600):
        d.line([(x, H - 14), (x, H - 120)], fill=C(P["land2"]), width=4)
        d.line([(x - 20, H - 118), (x + 110, H - 104)], fill=C(P["land2"]), width=3)
        d.line([(x + 100, H - 104), (x + 100, H - 60)], fill=C(P["land2"], 160), width=1)
    for _ in range(26):
        x = 1520 + RNG.random() * 1560
        bw = 30 + RNG.random() * 26
        d.polygon([(x, H - 18), (x + bw, H - 18), (x + bw - 6, H - 8), (x + 6, H - 8)], fill=C(P["land2"]))
        d.rectangle([x + bw * 0.55, H - 28, x + bw * 0.8, H - 18], fill=C(P["land"]))
        d.line([(x + bw * 0.3, H - 18), (x + bw * 0.3, H - 60 - RNG.random() * 20)], fill=C(P["land"]), width=2)
        d.ellipse([x + bw * 0.3 - 2, H - 62, x + bw * 0.3 + 2, H - 58], fill=C(P["lamp"], 230))
    # 가로등의 번진 빛
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow, "RGBA")
    for x in np.arange(1540, 3100, 90) + RNG.random(18) * 30:
        gd.ellipse([x - 16, H - 46, x + 16, H - 14], fill=C(P["lamp"], 60))
        gd.line([(x, H - 14), (x, H - 30)], fill=C(P["land2"]), width=2)
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(4)))
    img = far_fog(img, sc, H, W, 50, 0.45)
    save(img, f"far_{sc}.webp", K, y0=HZ - 170)


def far_tide():
    """3장 물때의 밤: 길게 뻗은 방조제, 낮은 섬들, 멀리 불 꺼진 등대."""
    sc = "tide"
    seed(301)
    P = PAL[sc]
    K = 2
    W, H = 3200, 340
    img = far_base(sc, W, H, 34)
    xs = np.arange(W)
    hh = np.zeros(W)
    for cx, w, h in [(500, 380, 70), (1350, 260, 46), (2500, 420, 90)]:
        hh = np.maximum(hh, h * np.clip(1 - ((xs - cx) / w) ** 2, 0, 1) ** 0.7 + wobble_line(W, 1, 8) * 6 * (np.abs(xs - cx) < w))
    img = solid(img, land_mask(W, H, hh), P["land"], P["land2"], 80)
    d = ImageDraw.Draw(img, "RGBA")
    # 방조제: 섬과 섬을 잇는 낮고 곧은 둑, 일정한 간격의 돌
    d.rectangle([800, H - 16, 2100, H - 6], fill=C(P["land"]))
    for x in range(800, 2100, 18):
        d.line([(x, H - 16), (x + 4, H - 20)], fill=C(P["land2"]), width=3)
    # 먼 섬의 등대(불 꺼진 채)
    lx = 2560
    top = H - 90 * 0.98 - 46
    d.polygon([(lx - 6, H - 88), (lx + 6, H - 88), (lx + 4, top), (lx - 4, top)], fill=C(P["land2"]))
    d.rectangle([lx - 6, top - 8, lx + 6, top], fill=C(P["land"]))
    img = far_fog(img, sc, H, W, 60, 0.5)
    save(img, f"far_{sc}.webp", K, y0=HZ - 170)


def far_storm():
    """4장 폭풍: 지평선을 덮는 큰 너울의 등, 물보라."""
    sc = "storm"
    seed(401)
    P = PAL[sc]
    K = 2
    W, H = 3200, 340
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    xs = np.arange(W)
    for layer, (amp, base, per, col) in enumerate([(60, 30, 800, P["land2"]), (80, 10, 3200 / 6, P["land"])]):
        ph = RNG.random() * 6
        hh = base + amp * np.clip(np.sin(xs / per * 2 * np.pi + ph) * 0.5 + 0.5, 0, 1) ** 2.2 + wobble_line(W, 1, 10) * 10 + 8
        m = land_mask(W, H, hh)
        img = solid(img, m, col, P["fog"], 60)
        # 너울 등의 흰 물보라
        d = ImageDraw.Draw(img, "RGBA")
        for x in range(0, W, 3):
            if hh[x] > base + amp * 0.55 and RNG.random() < 0.5:
                y = H - hh[x]
                d.line([(x, y), (x + RNG.normal() * 6, y - 4 - RNG.random() * 10)], fill=C("#d8e6e8", int(60 + RNG.random() * 120)), width=2)
    img = img.filter(ImageFilter.GaussianBlur(0.8))
    img = far_fog(img, sc, H, W, 90, 0.6)
    save(img, f"far_{sc}.webp", K, y0=HZ - 170)


def far_sea(sc):
    """5장: 폭풍이 지나간 바다. 멀리 낮은 섬 몇 개(밤과 새벽 두 벌)."""
    seed(501)
    P = PAL[sc]
    K = 2
    W, H = 3200, 340
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    xs = np.arange(W)
    hh = np.zeros(W)
    for cx, w, h in [(300, 200, 30), (1100, 340, 52), (1900, 160, 24), (2700, 300, 40)]:
        hh = np.maximum(hh, h * np.clip(1 - ((xs - cx) / w) ** 2, 0, 1) ** 0.6 + wobble_line(W, 1, 7) * 4 * (np.abs(xs - cx) < w))
    img = solid(img, land_mask(W, H, hh), P["land"], P["land2"], 50)
    img = far_fog(img, sc, H, W, 80, 0.6)
    save(img, f"far_{sc}.webp", K, y0=HZ - 170)


def sea(sc, lights=(), caps=0.0):
    """지평선부터 가까이 오는 바다: 물결 획, 비친 하늘, 불빛의 기둥, 흰 물마루(caps)."""
    seed(601 + len(sc))
    P = PAL[sc]
    K = 2
    W, H = 3200, 160  # 1600 x 80 단위
    yy = np.arange(H)[:, None].repeat(W, 1).astype(float)
    depth = yy / H
    n = noise(H, W, 30)
    rgb = lerp(hexc(P["sea2"]), hexc(P["sea"]), (depth * 0.8 + n * 0.2)[..., None])
    img = to_img(rgb)
    strokes(img, int(W * H / 500), 26, 1.6, lambda x, y: hexc(P["ref"]), angle=0.0, angle_jit=0.05 + caps * 0.2, alpha=(0.04, 0.16 + caps * 0.1), curve=0.3)
    strokes(img, int(W * H / 700), 30, 1.8, lambda x, y: hexc(P["sea"]) * 0.6, angle=0.0, angle_jit=0.05, alpha=(0.1, 0.25), curve=0.3)
    d = ImageDraw.Draw(img, "RGBA")
    for x in lights:
        for k in range(40):
            y = RNG.random() * H
            w = (6 + 18 * (y / H)) * (0.5 + RNG.random())
            xx = x + RNG.normal() * (4 + 10 * y / H)
            d.line([(xx - w / 2, y), (xx + w / 2, y)], fill=C(P["lamp"], int(40 + RNG.random() * 110)), width=2)
    if caps:
        for _ in range(int(W * caps * 0.3)):
            x, y = RNG.random() * W, RNG.random() * H
            w = (4 + 26 * (y / H)) * (0.5 + RNG.random())
            d.line([(x, y), (x + w, y - w * 0.1)], fill=C("#dfe9ea", int(50 + RNG.random() * 120)), width=2)
    img = img.filter(ImageFilter.GaussianBlur(0.6))
    a = np.clip(yy / (H * 0.06), 0, 1)
    img.putalpha(Image.fromarray((a * 255).astype(np.uint8)))
    fog = np.clip(1 - yy / (H * 0.4), 0, 1) ** 2
    img = Image.alpha_composite(img, to_img(np.zeros((H, W, 3)) + hexc(P["fog"]), fog * 0.5 * a))
    save(img, f"sea_{sc}.webp", K, y0=HZ)


if __name__ == "__main__":
    clouds("port")
    clouds("tide")
    clouds("storm", heavy=0.75)
    clouds("seanight")
    clouds("dawn")
    far_port()
    far_tide()
    far_storm()
    far_sea("seanight")
    far_sea("dawn")
    sea("port", lights=[1560 + 120 * i for i in range(13)])
    sea("tide", lights=[2400])
    sea("storm", caps=1.0)
    sea("seanight")
    sea("dawn", lights=[2200])
    with open(os.path.join(OUT, "meta.json"), "w") as f:
        json.dump(META, f, ensure_ascii=False, indent=1)
    tot = sum(os.path.getsize(os.path.join(OUT, v["file"])) for v in META.values())
    print(len(META), "장", round(tot / 1024), "KB")
