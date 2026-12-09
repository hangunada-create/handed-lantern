"""3D 화면에 입힐 질감(무늬)을 만든다: python3 art/make_tex.py → art/tex/
모양은 3D(three.js)가 세우고, 겉의 질감만 이 그림들로 입힌다(세계 좌표에 붙는 삼면 투영).
모든 그림은 위아래·좌우가 이어진다. 평균 색은 3D 재질의 색에 맞췄다."""
import os, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from paint import *

OUT = os.path.join(os.path.dirname(__file__), "tex")
os.makedirs(OUT, exist_ok=True)
N = 512
META = {}


def wrapstrokes(img, *a, **k):
    """위아래도 이어지게: 그림을 세 번 겹쳐 그리고 가운데를 잘라 낸다."""
    W, H = img.size
    big = Image.new(img.mode, (W, H * 3))
    for i in range(3):
        big.paste(img, (0, H * i))
    strokes(big, *a, **k)
    return big.crop((0, H, W, H * 2))


def wrapdots(img, *a, **k):
    W, H = img.size
    big = Image.new(img.mode, (W, H * 3))
    for i in range(3):
        big.paste(img, (0, H * i))
    dots(big, *a, **k)
    return big.crop((0, H, W, H * 2))


def match(img, target_hex, amt=1.0):
    """평균 색을 맞춘다(무늬는 그대로)."""
    a = np.asarray(img.convert("RGB")).astype(float) / 255
    t = hexc(target_hex)
    m = a.reshape(-1, 3).mean(0)
    a = a * (lerp(np.ones(3), t / (m + 1e-6), amt))
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def save(img, name, world, base):
    img = match(img, base)
    img.save(os.path.join(OUT, name + ".jpg"), quality=88)
    META[name] = dict(file=name + ".jpg", world=world)


def flat():
    """물 빠진 갯벌 윗면(위에서 본): 젖은 회갈색, 물결 자국, 고인 물, 게 구멍, 뻘 알갱이."""
    seed(101)
    n1, n2, n3 = noise(N, N, 60), noise(N, N, 14), noise(N, N, 4)
    wet = np.clip((n1 - 0.38) * 2.4, 0, 1)
    rgb = lerp(hexc("#9a8b78"), hexc("#6e6458"), wet[..., None]) * (0.86 + 0.28 * n2[..., None]) * (0.95 + 0.1 * n3[..., None])
    # 물결 자국: 굽이진 줄무늬(물이 빠져나간 결)
    yy, xx = np.mgrid[0:N, 0:N].astype(float)
    warp = noise(N, N, 40) * 50
    rip = np.sin((yy + warp) / N * 2 * np.pi * 26) * 0.5 + 0.5
    rip = rip ** 3 * np.clip((noise(N, N, 50) - 0.35) * 2.5, 0, 1)
    rgb = rgb * (1 - 0.18 * rip[..., None]) + hexc("#d9ccb6") * 0.10 * np.roll(rip, 3, 0)[..., None]
    # 고인 물(하늘빛, 번들)
    pud = np.clip((noise(N, N, 22) - 0.63) * 7, 0, 1)
    rgb = lerp(rgb, hexc("#8d9aa6"), pud[..., None] * 0.75)
    img = to_img(rgb)
    img = wrapdots(img, 220, 2.2, hexc("#231d18"), alpha=(0.6, 0.9))  # 게 구멍
    img = wrapdots(img, 900, 0.8, hexc("#e3d6c0"), alpha=(0.2, 0.5))  # 뻘 알갱이
    img = wrapstrokes(img, 500, 18, 1.6, lambda x, y: hexc("#4a4036"), angle=0.0, angle_jit=0.25, alpha=(0.06, 0.18), curve=0.5)
    save(img, "flat", 120, "#8a8072")


def strata():
    """땅의 단면: 켜켜이 쌓인 뻘."""
    seed(102)
    yy = np.mgrid[0:N, 0:N][0].astype(float)
    n = noise(N, N, 50)
    band = np.sin((yy + n * 160) / N * 2 * np.pi * 15) * 0.5 + 0.5
    rgb = lerp(hexc("#4c4036"), hexc("#7a6a5a"), (band * 0.22 + noise(N, N, 8) * 0.48 + noise(N, N, 40) * 0.3)[..., None])
    img = to_img(rgb)
    img = wrapstrokes(img, 900, 40, 3, lambda x, y: hexc("#8a7a68") * (0.8 + 0.4 * RNG.random()), angle=0.0, angle_jit=0.3, alpha=(0.04, 0.12))
    img = wrapstrokes(img, 500, 40, 3, lambda x, y: hexc("#2b231d"), angle=0.0, angle_jit=0.12, alpha=(0.06, 0.2))
    img = wrapdots(img, 300, 1.8, hexc("#b5a690"), alpha=(0.2, 0.5))
    save(img, "strata", 110, "#6e6252")


def rocktex():
    """갯바위: 회청빛, 결마다 다른 밝기, 금, 따개비."""
    seed(103)
    n = noise(N, N, 50)
    rgb = lerp(hexc("#59636a"), hexc("#8f989d"), noise(N, N, 16)[..., None]) * (0.78 + 0.4 * n[..., None])
    facet = noise(N, N, 28, oct=1)
    rgb = rgb * (0.8 + 0.4 * facet[..., None])
    img = to_img(rgb)
    img = wrapstrokes(img, 260, 110, 30, lambda x, y: hexc("#aab3b8"), angle=-0.9, angle_jit=0.3, alpha=(0.04, 0.12))
    img = wrapstrokes(img, 260, 110, 30, lambda x, y: hexc("#323a40"), angle=0.7, angle_jit=0.3, alpha=(0.05, 0.14))
    img = wrapstrokes(img, 40, 90, 2.2, lambda x, y: hexc("#1c2226"), angle=1.0, angle_jit=0.7, alpha=(0.3, 0.55), curve=0.15)
    img = wrapdots(img, 260, 2.0, hexc("#d8d4c8"), alpha=(0.35, 0.75))
    save(img, "rock", 90, "#7c8688")


def mudtex(deep):
    """펄 구덩이 윗면: 짙고 젖어 번들, 고인 물과 뻘 덩이."""
    seed(104 + deep)
    n = noise(N, N, 30)
    base, low = (hexc("#3e4a52"), hexc("#1f272d")) if deep else (hexc("#6a5d4f"), hexc("#3d342b"))
    rgb = lerp(low, base, n[..., None]) * (0.9 + 0.2 * noise(N, N, 6)[..., None])
    pud = np.clip((noise(N, N, 26) - 0.6) * 6, 0, 1)
    rgb = lerp(rgb, hexc("#7e8a94") if not deep else hexc("#56646e"), pud[..., None] * 0.6)
    img = to_img(rgb)
    img = wrapstrokes(img, 700, 30, 5, lambda x, y: base * 1.35, angle=0.0, angle_jit=1.5, alpha=(0.04, 0.12), curve=1.0)
    img = wrapdots(img, 160, 3.2, low * 0.6, alpha=(0.4, 0.8))
    save(img, "mud_deep" if deep else "mud", 90, "#35424a" if deep else "#5e5448")


def woodtex():
    seed(106)
    xx = np.mgrid[0:N, 0:N][1].astype(float)
    n = noise(N, N, 40)
    grain = np.sin((xx + n * 40) / N * 2 * np.pi * 7) * 0.5 + 0.5
    rgb = lerp(hexc("#4f3a28"), hexc("#94765a"), (grain * 0.6 + noise(N, N, 6) * 0.4)[..., None])
    img = to_img(rgb)
    img = wrapstrokes(img, 600, 90, 1.4, lambda x, y: hexc("#2b1e14"), angle=np.pi / 2, angle_jit=0.04, alpha=(0.1, 0.3))
    save(img, "wood", 40, "#7a5c3e")


def clothtex(name, base):
    """옷감: 촘촘한 올과 손때."""
    seed(107)
    yy, xx = np.mgrid[0:N, 0:N].astype(float)
    weave = (np.sin(xx / N * 2 * np.pi * 64) * np.sin(yy / N * 2 * np.pi * 64)) * 0.5 + 0.5
    n = noise(N, N, 30)
    rgb = np.zeros((N, N, 3)) + hexc(base)
    rgb = rgb * (0.85 + 0.12 * weave[..., None] + 0.2 * (n[..., None] - 0.5))
    img = to_img(rgb)
    img = wrapstrokes(img, 400, 40, 6, lambda x, y: hexc(base) * 1.3, angle=1.3, angle_jit=0.6, alpha=(0.04, 0.1))
    save(img, name, 14, base)


if __name__ == "__main__":
    flat()
    strata()
    rocktex()
    mudtex(0)
    mudtex(1)
    woodtex()
    clothtex("indigo", "#2c4468")
    clothtex("towel", "#f3efe2")
    json.dump(META, open(os.path.join(OUT, "meta.json"), "w"), indent=1)
    print(len(META), "장", round(sum(os.path.getsize(os.path.join(OUT, v["file"])) for v in META.values()) / 1024), "KB")
