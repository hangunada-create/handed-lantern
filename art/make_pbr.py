"""질감마다 요철과 거칠기 무늬를 만든다: python3 art/make_pbr.py → art/tex/*_n.jpg (2026-12-29, 주소 끝 ?pbr 로만 쓴다)
빨강·초록 = 노멀(면의 기울기), 파랑 = 러프니스(0 번들거림, 1 뿌염).
make_tex.py를 같은 씨앗으로 다시 돌리며 쓰인 얼룩을 받아 적으므로, 고인 물·물결 자국이 색 그림과 같은 자리에 온다. 색 그림은 다시 저장하지 않는다."""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
import make_tex as mt

REC = []
_noise = mt.noise


def rec(*a, **k):
    n = _noise(*a, **k)
    REC.append(n)
    return n


mt.noise = rec
mt.save = lambda img, name, world, base: LAST.__setitem__(name, np.asarray(img.convert("L")).astype(float) / 255)
LAST = {}
clip = lambda x: np.clip(x, 0, 1)
blur = lambda x, s: gaussian_filter(x, s, mode="wrap")


def out(name, h, rough, amp):
    """h: 높이(0~1쯤), amp: 요철의 세기"""
    h = blur(h, 0.7)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * amp
    dy = -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * amp  # 그림은 아래로, 텍스처 좌표는 위로 자란다
    l = np.sqrt(dx * dx + dy * dy + 1)
    a = np.dstack([-dx / l * 0.5 + 0.5, -dy / l * 0.5 + 0.5, clip(rough)])
    p = os.path.join(mt.OUT, name + "_n.jpg")
    Image.fromarray((clip(a) * 255).round().astype(np.uint8)).save(p, quality=88, subsampling=0)
    print(name, os.path.getsize(p) // 1024, "KB", "거칠기 %.2f~%.2f" % (np.percentile(rough, 2), np.percentile(rough, 98)))


def run(fn, *a):
    REC.clear()
    fn(*a)
    return list(REC)


def fine(name, s=5):
    """색 그림의 잔결(금, 구멍, 붓결)을 얕은 요철로"""
    l = LAST[name]
    return l - blur(l, s)


n1, n2, n3, warp, rm, pn = run(mt.flat)
N = mt.N
yy = np.mgrid[0:N, 0:N][0].astype(float)
rip = (np.sin((yy + warp * 50) / N * 2 * np.pi * 26) * 0.5 + 0.5) ** 2 * clip((rm - 0.3) * 2.5)
pud = clip((pn - 0.60) * 9)
wet = clip((n1 - 0.38) * 2.4)
h = rip * 0.2 + n2 * 1.1 + n3 * 0.12 + fine("flat") * 1.2
out("flat", h * (1 - pud) + 0.35 * pud, (0.82 - 0.36 * wet + 0.1 * (n3 - 0.5)) * (1 - pud) + 0.12 * pud, 9)

run(mt.strata)
f = fine("strata", 8)
out("strata", f * 3 + REC[1] * 0.5, 0.86 - 0.3 * clip((REC[2] - 0.5) * 3), 8)

r = run(mt.rocktex)
out("rock", r[2] * 1.6 + r[1] * 0.8 + fine("rock", 6) * 2.4, 0.85 - 0.4 * clip((r[0] - 0.5) * 3), 9)

for deep, name in ((0, "mud"), (1, "mud_deep")):
    a, b, c = run(mt.mudtex, deep)
    p = clip((c - 0.56) * 7)
    h = a * 2.2 + b * 0.5 + fine(name) * 1.5
    out(name, h * (1 - p) + 1.0 * p, (0.46 - 0.16 * (1 - a)) * (1 - p) + 0.08 * p, 9)

run(mt.woodtex)
out("wood", fine("wood", 10) * 3, 0.8 - 0.8 * fine("wood", 10), 8)
for nm, base in (("indigo", "#2c4468"), ("towel", "#f3efe2")):
    run(mt.clothtex, nm, base)
    out(nm, fine(nm, 5) * 2, np.full((N, N), 0.93), 5)
