"""그림 붓: 파이썬으로 손그림 같은 질감을 만드는 작은 도구들.
모든 무늬는 좌우(필요하면 위아래도)가 이어지게 만든다(gaussian wrap)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt

RNG = np.random.default_rng(7)


def seed(s):
    global RNG
    RNG = np.random.default_rng(s)


def noise(h, w, sigma, wrap=True, oct=3):
    """0~1 사이의 부드러운 얼룩(여러 겹). wrap이면 이어진다."""
    out = np.zeros((h, w))
    amp, tot = 1.0, 0.0
    for o in range(oct):
        n = gaussian_filter(RNG.random((h, w)), sigma / (2 ** o), mode="wrap" if wrap else "reflect")
        n = (n - n.min()) / (n.max() - n.min() + 1e-9)
        out += n * amp
        tot += amp
        amp *= 0.5
    return out / tot


def hexc(s):
    s = s.lstrip("#")
    return np.array([int(s[i : i + 2], 16) / 255 for i in (0, 2, 4)])


def lerp(a, b, t):
    return a + (b - a) * t


def to_img(rgb, a=None):
    rgb = np.clip(rgb, 0, 1)
    if a is None:
        return Image.fromarray((rgb * 255).astype(np.uint8), "RGB")
    arr = np.dstack([rgb, np.clip(a, 0, 1)[..., None]])
    return Image.fromarray((arr * 255).astype(np.uint8), "RGBA")


def arr(img):
    a = np.asarray(img.convert("RGBA")).astype(float) / 255
    return a[..., :3], a[..., 3]


def strokes(img, n, length, width, color_fn, angle=0.0, angle_jit=0.4, mask=None, wrapx=True, alpha=(0.08, 0.25), curve=0.0, keep_alpha=False):
    """붓질: 길쭉한 획을 겹쳐 찍는다. color_fn(x,y) -> (r,g,b) 0~1.
    keep_alpha: 투명한 그림(RGBA)에 획을 얹되 그림의 모양(알파)은 그대로 둔다.
    (그냥 그리면 획이 닿은 자리의 알파가 획의 옅은 알파로 바뀌어 구멍이 난다. 배경 그림은 이 구멍 난 결로 이미 맞춰 두어 기본값은 예전 그대로)"""
    if keep_alpha and img.mode == "RGBA":
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        strokes(layer, n, length, width, color_fn, angle, angle_jit, mask, wrapx, alpha, curve)
        a0 = img.getchannel("A")
        comp = Image.alpha_composite(img, layer)
        comp.putalpha(a0)
        img.paste(comp, (0, 0))
        return img
    W, H = img.size
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(n):
        x, y = RNG.random() * W, RNG.random() * H
        if mask is not None and mask[int(y) % H, int(x) % W] < 0.5:
            continue
        L = length * (0.5 + RNG.random())
        wd = width * (0.6 + RNG.random() * 0.8)
        a = angle + RNG.normal() * angle_jit
        c = color_fn(x, y)
        al = int(255 * (alpha[0] + RNG.random() * (alpha[1] - alpha[0])))
        col = tuple(int(np.clip(v, 0, 1) * 255) for v in c) + (al,)
        # 획: 끝이 가는 마름모꼴을 살짝 굽혀 여러 마디로
        segs = 4
        pts_l, pts_r = [], []
        for i in range(segs + 1):
            t = i / segs - 0.5
            bend = curve * (t * t - 0.25) * L
            cx = x + np.cos(a) * t * L - np.sin(a) * bend
            cy = y + np.sin(a) * t * L + np.cos(a) * bend
            hw = wd * 0.5 * np.sin(np.pi * (i / segs)) ** 0.6 + 0.3
            pts_l.append((cx - np.sin(a) * hw, cy + np.cos(a) * hw))
            pts_r.append((cx + np.sin(a) * hw, cy - np.cos(a) * hw))
        poly = pts_l + pts_r[::-1]
        offs = [0]
        if wrapx:
            if x < L:
                offs.append(W)
            if x > W - L:
                offs.append(-W)
        for ox in offs:
            d.polygon([(px + ox, py) for px, py in poly], fill=col)
    return img


def dots(img, n, r, color, alpha=(0.3, 0.8), mask=None, wrapx=True):
    W, H = img.size
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(n):
        x, y = RNG.random() * W, RNG.random() * H
        if mask is not None and mask[int(y) % H, int(x) % W] < 0.5:
            continue
        rr = r * (0.5 + RNG.random())
        al = int(255 * (alpha[0] + RNG.random() * (alpha[1] - alpha[0])))
        c = tuple(int(v * 255) for v in color) + (al,)
        for ox in [0, W, -W] if wrapx else [0]:
            d.ellipse([x - rr + ox, y - rr * 0.7, x + rr + ox, y + rr * 0.7], fill=c)
    return img


def shade_mask(mask, light=(-0.6, -0.8), blur=6.0):
    """모양(마스크)에서 둥근 입체 그늘을 만든다: 빛 쪽 가장자리는 밝고 반대쪽은 어둡다."""
    m = gaussian_filter(mask.astype(float), blur)
    gy, gx = np.gradient(m)
    s = -(gx * light[0] + gy * light[1])
    s = s / (np.abs(s).max() + 1e-9)
    return s  # -1~1


def edge_dark(mask, px=2.0):
    d = distance_transform_edt(mask > 0.5)
    return np.clip(1 - d / px, 0, 1)


def soft_alpha(mask, blur=0.8):
    return gaussian_filter(mask.astype(float), blur)


def poly_mask(W, H, pts, ss=4):
    im = Image.new("L", (W * ss, H * ss), 0)
    ImageDraw.Draw(im).polygon([(x * ss, y * ss) for x, y in pts], fill=255)
    return np.asarray(im.resize((W, H), Image.LANCZOS)).astype(float) / 255


def ellipse_mask(W, H, box, ss=4):
    im = Image.new("L", (W * ss, H * ss), 0)
    ImageDraw.Draw(im).ellipse([v * ss for v in box], fill=255)
    return np.asarray(im.resize((W, H), Image.LANCZOS)).astype(float) / 255


def wobble_line(n, amp, sigma, base=0.0):
    """이어지는 들쭉날쭉한 선(높이 배열)."""
    v = gaussian_filter(RNG.normal(size=n), sigma, mode="wrap")
    v = v / (np.abs(v).max() + 1e-9)
    return base + v * amp


def clip(img, a):
    """붓질이 모양 밖으로 삐져나간 것을 잘라 낸다."""
    rgb, al = arr(img)
    return to_img(rgb, np.minimum(al, a))


def creek(d, W, H, y0, wd, col, edge, K, length):
    """구불구불한 갯골 하나(일부 구간만). 끝으로 갈수록 가늘어진다."""
    x0 = RNG.random() * W
    n = int(length / 4)
    ys = y0 + np.cumsum(RNG.normal(0, 0.9, n)) * K * 0.4
    ys = gaussian_filter(ys, 6)
    top, bot = [], []
    for i in range(n):
        t = i / (n - 1)
        w = wd * np.sin(np.pi * t) ** 0.7 * (0.7 + 0.3 * np.sin(i / 7.0))
        x = x0 + i * 4
        top.append((x, ys[i] - w))
        bot.append((x, ys[i] + w * 0.8))
    for ox in (0, -W):
        d.polygon([(x + ox, y) for x, y in top + bot[::-1]], fill=col)
        d.line([(x + ox, y) for x, y in top], fill=edge, width=max(1, K // 2))
