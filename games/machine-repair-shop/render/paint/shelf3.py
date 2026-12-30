"""전동용 부품 여섯 개를 놓을 세 칸짜리 선반. shop.webp 의 두 칸짜리 선반을 가로로 잘라 이어 붙인다. python shelf3.py img폴더"""
import sys, numpy as np; from PIL import Image
D = sys.argv[1]; a = np.asarray(Image.open(D + '/shop.webp').convert('RGB')).astype('f')[260:820, 60:1040]; H, W = a.shape[:2]   # 화면 좌표 30,130 에서 490 x 280
P = [(0, 210), (340, 650), (375, 620), (765, W)]   # 이어 붙일 원본의 가로 구간. 끊는 곳은 모두 회색 판 위
F = 30; out = np.zeros_like(a); w = np.zeros(W); x = 0
for i, (s, e) in enumerate(P):
    l, r = F if i else 0, F if i < 3 else 0; n = np.arange(s - l, e + r); d = n - s + x; k = np.ones(len(n))
    if l: k = np.minimum(k, (d - x + F) / (2 * F))
    if r: k = np.minimum(k, 1 - (d - (x + e - s) + F) / (2 * F))
    out[:, d] += a[:, n] * k[None, :, None]; w[d] += k; x += e - s
out /= w[None, :, None]; m = np.zeros((H, W)); m[101:503] = 1; m[503:511] = np.linspace(1, 0, 8)[:, None]; m = m[..., None]; Image.fromarray(np.clip(out * m + a * (1 - m), 0, 255).astype('u1')).save(D + '/shelf3.webp', quality=92, method=6); print(x, W)
