"""CC0 녹음을 겹치고 다듬어 ../../snd/*.mp3 를 만든다. python sfx.py files.json(이름→경로)
출처(모두 CC0 1.0): Kenney(kenney.nl), SFX Kit by Wyzowl, OpenGameArt·Freesound(FSD50K 중 CC0). 손님 목소리는 직접 합성"""
import sys, json, os, subprocess, numpy as np, librosa, soundfile as sf, pyloudnorm, warnings; from scipy import signal as sg; warnings.filterwarnings('ignore')
SR = 44100; F = json.load(open(sys.argv[1])); B = os.path.dirname(os.path.abspath(sys.argv[1])); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../snd'); db = lambda x: 10 ** (x / 20)
def L(n, a=0, b=None, st=0, lp=None, hp=None, trim=True):
    x, _ = librosa.load(os.path.join(B, F[n]), sr=SR, mono=False); x = np.atleast_2d(x); x = np.vstack([x, x]) if len(x) == 1 else x[:2]
    if trim: i = np.flatnonzero(np.abs(x).max(0) > .02 * np.abs(x).max()); x = x[:, max(0, i[0] - 60):i[-1] + 1]
    x = x[:, int(a * SR):None if b is None else int(b * SR)]
    if st: k = 2 ** (st / 12); x = np.stack([np.interp(np.arange(0, x.shape[1] - 1, k), np.arange(x.shape[1]), c) for c in x])
    if lp: x = sg.sosfilt(sg.butter(4, lp, 'low', fs=SR, output='sos'), x)
    if hp: x = sg.sosfilt(sg.butter(3, hp, 'high', fs=SR, output='sos'), x)
    return x / (np.abs(x).max() + 1e-9)
def mix(*ls):   # (소리, 크기dB, 시작초)
    n = max(int(t * SR) + x.shape[1] for x, g, t in ls); o = np.zeros((2, n))
    for x, g, t in ls: i = int(t * SR); o[:, i:i + x.shape[1]] += x * db(g)
    return o
def room(x, wet=.14, t=.35, lp=5200):   # 나무 가게 안의 짧은 울림
    r = np.random.default_rng(3); n = int(t * SR); ir = r.normal(size=(2, n)) * np.exp(-np.arange(n) / n * 6.5); ir = sg.sosfilt(sg.butter(2, [220, lp], 'band', fs=SR, output='sos'), ir); ir[:, :int(.008 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
    w = np.stack([sg.fftconvolve(a, b) for a, b in zip(x, ir)]); w[:, :x.shape[1]] += x / max(wet, 1e-3); return w * wet
def env(x, i=.002, o=.04):
    a, b = int(i * SR), min(int(o * SR), x.shape[1]); x = x.copy(); x[:, :a] *= np.linspace(0, 1, a); x[:, -b:] *= np.linspace(1, 0, b) ** 1.5; return x
def out(name, x, lufs=-18, wet=.12, o=.05, peak=-1.5):
    x = env(room(x, wet) if wet else x, o=o); e = np.flatnonzero(np.abs(x).max(0) > .0012 * np.abs(x).max()); x = env(x[:, :e[-1] + 1], o=min(o, .05)); p = x.T
    if len(p) < SR * .45: p = np.vstack([p, np.zeros((int(SR * .45) - len(p), 2))])
    g = lufs - pyloudnorm.Meter(SR).integrated_loudness(p); g = min(g, 14 - 20 * np.log10(np.abs(x).max()) - 14 + 9) if np.isfinite(g) else 0; x = x * db(g); lim = db(peak); m = np.abs(x).max(); x = np.tanh(x / lim) * lim if m > lim else x
    sf.write('/tmp/_s.wav', x.T, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/_s.wav', '-c:a', 'libmp3lame', '-b:a', '112k', f'{OUT}/{name}.mp3'], check=True); print(f'{name:9s} {x.shape[1] / SR:.2f}s peak {20 * np.log10(np.abs(x).max()):.1f} dB')
def seg(n, i, d, **k):   # 긴 녹음에서 i번째 타격을 잘라 낸다
    x = L(n, **k); m = x.mean(0); on = librosa.onset.onset_detect(y=m, sr=SR, units='samples', backtrack=True); s = int(on[min(i, len(on) - 1)]) if len(on) else 0; return x[:, s:s + int(d * SR)]
def loop(x, d, f=.12):   # 앞뒤를 겹쳐 이어 붙일 수 있게
    n, k = int(d * SR), int(f * SR); x = np.tile(x, (1, -(-(n + k) // x.shape[1]) + 0)) if x.shape[1] < n + k else x; y = x[:, :n].copy(); r = np.linspace(0, 1, k); y[:, :k] = y[:, :k] * r ** .5 + x[:, n:n + k] * (1 - r) ** .5; return y
def vowel(f0, F_, d=.1):
    n = int(d * SR); t = np.arange(n) / SR; f = f0 * (1 + .1 * np.exp(-t * 40) - .12 * t / d); ph = np.cumsum(f) / SR; s = 2 * (ph % 1) - 1; s = sg.sosfilt(sg.butter(1, 900, 'low', fs=SR, output='sos'), s); y = np.zeros(n)
    for fr, bw, g in zip(F_, (90, 120, 180), (1, .6, .25)): b, a = sg.iirpeak(fr, fr / bw, fs=SR); y += g * sg.lfilter(b, a, s)
    e = np.minimum(1, t / .008) * np.minimum(1, (d - t) / .035); y = y * e; return np.vstack([y, y]) / np.abs(y).max()

out('click', mix((L('click-button-medium'), 0, 0), (L('impactWood_light_001'), -10, .004)), -20, .06)
out('pick1', mix((L('impactMetal_light_003'), 0, 0), (L('metalClick', b=.2), -9, .01)), -20, .14); out('pick2', mix((L('impactMetal_light_000'), 0, 0), (L('handleCoins2', b=.2, hp=2500), -14, 0)), -20, .14)
out('put', mix((L('impactWood_light_000'), 0, 0), (L('foley-wood-touch'), -4, 0)), -22, .1)
out('can', mix((L('metalPot1', b=.55), 0, 0), (L('impactTin_medium_000'), -6, 0)), -20, .12)
out('pour', mix((L('pour-2', .25, 1.35), 0, 0), (L('pop-large-bubble'), -9, .12), (L('pop-medium-bubble'), -10, .42), (L('pop-large-bubble', st=3), -12, .72)), -19, .06, .25)
out('steam', L('hiss-2', lp=11000), -23, .08, .35); out('rust', mix((L('creak1'), 0, 0), (L('creak3'), -5, .5)), -21, .1)
out('ready', mix((L('tone-ding-mid'), 0, 0), (L('038-ding', st=0), -9, .09)), -20, .16)
for i, k in enumerate((1, 3, 6), 1): out(f'spanner{i}', mix((seg('wrench-2', k, .42), 0, 0), (L('mechanical-ratchet-heavy', st=i), -5, 0)), -18, .12, .1)
out('hammer1', mix((L('hammer-4'), 0, 0), (L('impactMetal_medium_000'), -7, 0), (L('impactWood_heavy_000'), -8, 0)), -16, .16); out('hammer2', mix((L('hammer-5'), 0, 0), (L('impactMetal_medium_001'), -7, 0), (L('impactWood_heavy_001'), -8, 0)), -16, .16); out('hammer3', mix((L('hammer-1'), 0, 0), (L('impactMetal_heavy_001'), -6, 0), (L('impactWood_heavy_002'), -7, 0)), -15, .18)
out('pliers1', mix((L('metalLatch'), 0, 0), (L('click-snap-firm'), -3, 0)), -18, .12); out('pliers2', mix((L('metalClick'), 0, 0), (L('click-snap-medium'), -3, .01)), -18, .12); out('pliers3', mix((L('metalLatch', st=-2), 0, 0), (L('impactMetal_light_002'), -5, .02)), -17, .14)
out('spring1', mix((L('spring-4', b=.4), 0, 0), (L('impactMetal_light_001'), -10, 0)), -18, .1); out('spring2', mix((L('spring-2'), 0, 0), (L('spring-4', b=.35, st=2), -6, .03)), -18, .1); out('spring3', mix((L('spring-5'), 0, 0), (L('mechanical-latch-heavy'), -4, .04)), -17, .12)
out('fix', mix((L('mechanical-lock-heavy'), 0, 0), (L('unlock-2', b=.4), -7, .02), (L('impactMetal_heavy_004'), -5, .05), (L('shimmer-short-bright'), -9, .16)), -15, .2)
out('good', L('notification-success-warm'), -18, .1); out('bad', L('notification-failure-wobble'), -18, .1)
out('sharp', mix((L('boom-hit-strong', b=1.2), -1, 0), (L('impactBell_heavy_000', b=1.4), -9, 0), (L('sting-bold-short'), -2, .12), (L('shimmer-medium-sparkle'), -10, .3)), -14, .15, .3)
out('wrong', mix((L('098-bonk', b=.5), 0, .0), (L('impactMetal_medium_002'), -5, .0), (L('087-boing', b=.9), -8, .1)), -18, .12, .2)
out('book', L('bookOpen'), -19, .06); out('page', L('bookFlip2'), -20, .06); out('close', L('bookClose'), -19, .08)
out('bell', L('props-shop-bell'), -20, .18, .3); out('pop', L('pop-small-in'), -21, .04); out('whoosh', L('swish-soft'), -22, .04)
out('drawer', mix((L('foley-wood-slide'), 0, 0), (L('impactWood_medium_000'), -6, .2)), -20, .1); out('stamp', mix((L('029-stamp'), 0, 0), (L('impactWood_heavy_003'), -4, 0)), -17, .12)
out('coins', mix((L('money-coins-pour'), 0, 0), (L('handleCoins'), -7, .1)), -19, .1); out('coin1', L('103-coin'), -22, .08); out('coin2', L('104-coin', b=.5), -22, .08); out('pay', mix((L('money-register'), 0, 0), (L('103-coin'), -9, .1)), -17, .1)
out('happy', L('notification-success-sparkle'), -19, .1); out('warn', L('notification-attention-soft'), -20, .06); out('leave', L('notification-failure-deflate'), -19, .08)
out('tick', L('time-clock', b=.28), -23, .05); out('shutter', mix((L('mechanical-ratchet-heavy', st=-2), -4, 0), (L('mechanical-ratchet-heavy', st=0), -4, .22), (L('mechanical-ratchet-heavy', st=2), -5, .42), (L('mechanical-slider-heavy', st=-3), -2, 0), (L('impactMetal_heavy_000', lp=2500), -5, .72)), -17, .16)
out('open', mix((L('sting-playful-short'), 0, 0), (L('props-shop-bell'), -9, .15)), -17, .1, .2); out('end', mix((L('notification-success-fanfare'), 0, 0), (L('celebration-popper'), -7, .25), (L('celebration-applause-small', b=2.6), -15, .3)), -16, .1, .5)
out('sort', mix((L('impactWood_medium_001'), 0, 0), (L('impactMetal_light_004'), -6, .02), (L('tone-ding-high'), -9, .06)), -18, .1); out('combo', L('notification-success-ding-ding'), -18, .1)
# 시운전 소리 (이어 붙여 반복)
D = 2.4
def amp(x, hz, lo=.35, p=1): t = np.arange(x.shape[1]) / SR; return x * (lo + (1 - lo) * (.5 + .5 * np.cos(tau * hz * t)) ** p)
tau = 2 * np.pi; hits = lambda x, hz, d=D, g=(0,): mix(*[(x, g[i % len(g)], i / hz) for i in range(int(d * hz))], (np.zeros((2, 10)), 0, d))[:, :int(d * SR)]
out('run_chain', mix((loop(L('chain-1'), D), 0, 0), (hits(L('impactMetal_light_002', hp=1500), 5, g=(0, -5, -3)), -12, 0)), -21, .05, .01)
out('run_crank', mix((hits(L('chain-4', b=.2), 7.5, g=(0, -4)), 0, 0), (hits(L('mechanical-ratchet-light', st=3), 2.5), -4, 0)), -21, .05, .01)
out('run_wheel', mix((hits(L('impactWood_light_002', lp=2600), 5, g=(0, -3, -5)), 0, 0), (hits(L('creak3', lp=3500), 1.25), -8, 0), (loop(L('foley-wood-slide', lp=1500), D), -8, 0)), -21, .08, .01)
out('run_stool', mix((L('impactWood_heavy_004'), 0, 0), (L('impactWood_medium_002'), -5, .16), (L('creak2', b=.5), -14, .5)), -18, .12)
out('run_mill', mix((loop(L('water_flow-2', 1), D), 0, 0), (hits(L('160-water-pour', lp=5000), 1.6667, g=(0, -4)), -6, 0), (hits(L('creak1', b=.35, lp=2500), .8333), -13, 0)), -22, .05, .01)
out('run_scooter', mix((hits(L('mechanical-ratchet-light', b=.05, st=7), 17.5, g=(0, -3, -6)), -4, 0), (loop(L('foley-plastic-slide', lp=2200), D), 0, 0)), -23, .05, .01)
out('run_saddle', hits(mix((L('spring-4', b=.45, st=-3), 0, 0), (L('foley-fabric-touch'), -8, .1)), 1.6667, g=(0, -3)), -20, .08, .01)
out('run_truck', mix((loop(L('car_start-1', b=2.9), D), 0, 0), (amp(loop(L('engineCircular_001', lp=700), D), 12.5, .3, 1), -9, 0), (hits(L('impactWood_medium_003', lp=1500), 1.6667, g=(0, -4)), -9, 0), (hits(L('spring-3', lp=3000), 1.6667), -15, .08)), -19, .06, .01)
# 달리다가(1.1초) 브레이크를 잡고(0.8초) 멈춘다. game.js 의 GRIP, HALT 와 맞춘다
def slow(x, hz, d=1.1, h=.8): return mix(*[(x, -3 * (i % 3), s) for i, s in enumerate([k / hz for k in range(int(d * hz))] + [d + h * (1 - (1 - q) ** .5) for q in np.arange(0, 1, 2 / hz / h)])])
def squeal(n, d, **k): x = L(n, **k); x = np.tile(x, (1, 1 + int(d * SR) // x.shape[1]))[:, :int(d * SR)]; return env(x * np.linspace(1, .45, x.shape[1]), .03, .25)
out('run_bike', mix((slow(L('mechanical-ratchet-light', b=.05, st=6), 20), -5, 0), (env(loop(L('foley-plastic-slide', lp=2600), 1.2), .1, .15), -7, 0), (L('metalLatch'), -6, 1.06), (squeal('174-tire-screech', .72, hp=900, lp=6500), -7, 1.12), (L('impactMetal_light_002'), -9, 1.88)), -20, .1)
out('run_moto', mix((env(loop(L('engineCircular_001', lp=1400), 1.35), .06, .3), -3, 0), (slow(L('mechanical-ratchet-light', b=.05, st=-2), 14), -10, 0), (L('mechanical-latch-heavy'), -5, 1.05), (squeal('tire_skid-2', .78, hp=350), -5, 1.12), (L('impactMetal_heavy_001', lp=3500), -7, 1.88)), -19, .1)
# 전동용: 시운전 2.6초 동안 한 번 튼다. 되풀이 간격은 game.js 의 FRAMES 와 맞춘다
E = 2.55; at = lambda x, ts, g=(0,): mix(*[(x, g[i % len(g)], s) for i, s in enumerate(ts)], (np.zeros((2, 10)), 0, E))[:, :int(E * SR)]; soft = lambda x: env(x, .06, .2)
out('run_cake', mix((soft(loop(L('engineCircular_000', lp=900), E)), -4, 0), (soft(loop(L('foley-plastic-slide', lp=1600), E)), -5, 0), (at(L('impactSoft_medium_000') if 'impactSoft_medium_000' in F else L('impactWood_light_002', lp=1500), np.arange(0, E, .4)), -12, 0)), -23, .08)
out('run_clock', mix((at(L('clock_tick-1', b=.2), np.arange(.05, E, .25), (0, -3)), 0, 0), (at(L('mechanical-ratchet-light', b=.05, st=8), np.arange(.05, E, .0833), (0, -4, -2)), -13, 0), (L('bell-1', b=1.2), -13, 1.75)), -20, .12, .2)
out('run_fan', mix((soft(loop(L('wind-1', lp=5000), E)), 0, 0), (soft(amp(loop(L('engineCircular_001', lp=700), E), 13.9, .4)), -7, 0)), -22, .05, .2)
out('run_rear', mix((soft(loop(L('chain-1'), E)), 0, 0), (at(L('chain-4', b=.2), np.arange(0, E, .1333), (0, -5, -3)), -7, 0), (at(L('mechanical-ratchet-light', b=.05, st=6), np.arange(0, E, .0667), (0, -4)), -11, 0)), -20, .05, .2)
hop = [.34, 1.44]; out('run_puppet', mix((at(L('mechanical-ratchet-light', b=.06, st=3), np.arange(0, E, .11), (0, -4, -2)), -12, 0), (at(L('pop-medium-out'), hop), -3, 0), (at(L('bird-1', b=.35), hop), -6, .03), (at(L('impactWood_light_001'), [h + .5 for h in hop]), -8, 0)), -20, .1, .1)
out('run_wiper', mix((at(env(L('foley-glass-slide', b=.6), .03, .15), np.arange(.02, E - .3, .65), (0, -2)), 0, 0), (soft(loop(L('engineCircular_001', lp=800), E)), -12, 0), (at(L('impactSoft_medium_001') if 'impactSoft_medium_001' in F else L('impactWood_light_000', lp=1800), np.arange(.6, E, .65)), -8, 0), (soft(loop(L('160-water-pour', lp=6000), E)), -16, 0)), -21, .06, .15)
for i, f in enumerate(((780, 1250, 2700), (480, 1900, 2600), (430, 850, 2500), (330, 2250, 3000), (360, 800, 2400)), 1): out(f'voice{i}', vowel(210, f, .1 if i % 2 else .085), -23, .04, .02)
