"""렌더링 결과 → ../img/*.webp"""
import os, sys, glob, json; import numpy as np; from PIL import Image, ImageFilter, ImageEnhance
OUT = os.environ['OUT']; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img'); os.makedirs(D, exist_ok=True)
def base(im):
    """그림자 받이의 옅은 바탕을 빼고 진한 그림자만 남긴다"""
    a = np.asarray(im).astype('f') / 255; al = a[..., 3]; dark = (a[..., :3].max(-1) * al < .035) & (al > .03) & (al < .8)
    if dark.sum() < 400: return im
    a0 = float(np.percentile(al[dark], 35)); a = a.copy(); a[..., 3] = np.clip((al - a0) / (1 - a0), 0, 1); return Image.fromarray((a * 255 + .5).astype('u1'), 'RGBA')
def soft(im, n=70):
    """그림 테두리에서 잘린 그림자 끝을 흐린다"""
    a = np.asarray(im).astype('f'); h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; e = np.clip(np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / n, 0, 1); k = e * e * (3 - 2 * e)
    dark = a[..., :3].max(-1) < 40; a[..., 3] *= np.where(dark, k, 1); return Image.fromarray(a.astype('u1'), 'RGBA')
def save(im, name, q=88): im.save(os.path.join(D, name + '.webp'), quality=q, method=6, alpha_quality=92)
def load(p): return Image.open(os.path.join(OUT, p))
if os.path.exists(os.path.join(OUT, 'shop.png')):
    s = load('shop.png').convert('RGB'); W, H = s.size; y, x = np.mgrid[0:H, 0:W]; v = 1 - .3 * np.clip(np.hypot((x / W - .5) * 1.25, (y / H - .52) * 1.15) - .38, 0, 1) ** 1.3 * 1.6
    s = Image.fromarray(np.clip(np.asarray(s) * v[..., None], 0, 255).astype('u1')); s = ImageEnhance.Contrast(s).enhance(1.06); save(s, 'shop', 86); save(s.resize((320, 200)).filter(ImageFilter.GaussianBlur(5)), 'blur', 70)
    save(load('outdoor.png').convert('RGB').filter(ImageFilter.GaussianBlur(3)), 'outdoor', 82)
for d in ('item', 'part', 'cut', 'char', 'ui'):
    for p in sorted(glob.glob(f'{OUT}/{d}/*.png')):
        im = Image.open(p).convert('RGBA'); save(soft(base(im)) if d == 'item' else im, d + '_' + os.path.basename(p)[:-4])
for k in ('chain', 'crank', 'wheel', 'stool', 'mill', 'scooter', 'saddle', 'truck', 'bike', 'moto', 'cake', 'clock', 'fan', 'rear', 'puppet', 'wiper'):
    if not glob.glob(f'{OUT}/run/{k}_*.png'): continue
    f = [base(Image.open(p).convert('RGBA')) for p in sorted(glob.glob(f'{OUT}/run/{k}_*.png'))]; w, h = f[0].size; c = min(4, len(f)); r = -(-len(f) // c); im = Image.new('RGBA', (w * c, h * r))
    for i, a in enumerate(f): im.paste(a, (i % c * w, i // c * h))
    save(im, 'run_' + k, 72 if len(f) > 20 else 86)
print(sum(os.path.getsize(p) for p in glob.glob(D + '/*')) // 1024, 'KB', len(os.listdir(D)))
