"""에필로그와 끝 장면의 새벽 갯벌: 1장 해 질 녘 그림(산·갯벌)을 같은 모양 그대로 새벽빛으로 다시 물들인다: python3 art/make_dawn1.py
make_ch1.py를 다시 돌린 뒤에는 이것도 다시 돌린다(meta.json에 세 장을 더 적는다)."""
import os, json
import numpy as np
from PIL import Image

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ch1")
META = json.load(open(os.path.join(D, "meta.json")))


def hx(s):
    return np.array([int(s[i : i + 2], 16) for i in (1, 3, 5)], float)


def tint(name, stops, haze, h0):
    """밝기를 새 빛깔 띠로 바꾸고, 아래로 갈수록(h0부터) 새벽 안개 빛을 섞는다."""
    a = np.array(Image.open(os.path.join(D, name + "_dusk.webp")).convert("RGBA")).astype(float)
    al = a[..., 3]
    l = a[..., :3] @ [0.3, 0.59, 0.11]
    v = l[al > 200]
    lo, hi = np.percentile(v, [2, 98])
    t = np.clip((l - lo) / (hi - lo), 0, 1)
    xs = np.linspace(0, 1, len(stops))
    cs = np.array([hx(c) for c in stops])
    rgb = np.stack([np.interp(t, xs, cs[:, i]) for i in range(3)], -1)
    y = np.linspace(0, 1, a.shape[0])[:, None, None]
    k = np.clip((y - h0) / (1 - h0), 0, 1) if h0 >= 0 else np.clip(1 + (y / h0), 0, 1)
    rgb += (hx(haze) - rgb) * k * 0.62
    out = Image.fromarray(np.dstack([rgb, al]).clip(0, 255).astype("uint8"), "RGBA")
    out.save(os.path.join(D, name + "_dawn.webp"), "WEBP", quality=84, method=6)
    META[name + "_dawn"] = dict(META[name + "_dusk"], file=name + "_dawn.webp")


tint("hills", ["#5c5a86", "#776c93", "#a98795"], "#d9a99a", 0.6)
tint("flats_far", ["#a98a80", "#c8a590", "#f0cfae"], "#f3c9a4", -0.7)
tint("flats_mid", ["#94786c", "#b8947c", "#ecc8a2"], "#e8bd98", -0.5)
json.dump(META, open(os.path.join(D, "meta.json"), "w"), ensure_ascii=False, indent=1)
