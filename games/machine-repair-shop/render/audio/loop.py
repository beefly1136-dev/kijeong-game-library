"""긴 곡에서 마디가 맞는 구간을 찾아 끊김 없이 반복되는 배경 음악으로 만든다: python loop.py 이름=곡.wav ..."""
import sys, os, json, subprocess, numpy as np, librosa, soundfile as sf, pyloudnorm, warnings; warnings.filterwarnings('ignore')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../snd'); J = os.path.join(OUT, 'loops.json'); L = json.load(open(J)) if os.path.exists(J) else {}
for a in sys.argv[1:]:
    name, f = a.split('='); x, sr = sf.read(f); y = librosa.resample(x.mean(1), orig_sr=sr, target_sr=22050); H = 512
    _, b = librosa.beat.beat_track(y=y, sr=22050, hop_length=H); C = librosa.util.normalize(librosa.feature.chroma_cqt(y=y, sr=22050, hop_length=H), axis=0); M = librosa.power_to_db(librosa.feature.melspectrogram(y=y, sr=22050, hop_length=H, n_mels=64)); M = (M - M.mean()) / M.std(); F = np.vstack([C * 1.5, M * .5]); fps = 22050 / H
    rms = librosa.feature.rms(y=y, hop_length=H)[0]; ok = np.flatnonzero(rms > .45 * np.median(rms)); hi = ok[-1] - int(3.2 * fps); W = int(2.4 * fps); best = (9e9,)
    for i in range(len(b)):
        if b[i] < 2.2 * fps: continue
        for n in range(int(os.environ.get('MIN', 64)), len(b) - i, 8):   # 16마디 이상(MIN=박 수), 두 마디 단위
            if b[i + n] + W // 2 > hi: break
            p, q = b[i], b[i + n]; e = np.abs(F[:, p - W // 2:p + W // 2] - F[:, q - W // 2:q + W // 2]).mean() - .0006 * n
            if e < best[0]: best = (e, p, q, n)
    e, p, q, n = best; s, t = int(p * H / 22050 * sr), int(q * H / 22050 * sr); w = int(.25 * sr); m = x.mean(1); r = m[s - w:s + w]; k = int(.045 * sr); cc = [float(np.dot(r, m[t - w + d:t + w + d]) / (np.linalg.norm(r) * np.linalg.norm(m[t - w + d:t + w + d]) + 1e-9)) for d in range(-k, k, 4)]; d = int(np.argmax(cc)) * 4 - k; t += d
    fade = int(.18 * sr); u = np.linspace(0, 1, fade)[:, None]; body = x[s:t].copy(); body[-fade:] = x[t - fade:t] * np.cos(u * np.pi / 2) + x[s - fade:s] * np.sin(u * np.pi / 2)   # 끝에서 시작 직전 소리로 넘어간다
    P = len(body); tail = int(.4 * sr); z = np.vstack([body, body[:tail]]); g = -17.5 - pyloudnorm.Meter(sr).integrated_loudness(z); z = z * 10 ** (g / 20); z = np.tanh(z / .97) * .97 if np.abs(z).max() > .97 else z
    sf.write('/tmp/_l.wav', z, sr); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/_l.wav', '-c:a', 'libmp3lame', '-b:a', '128k', f'{OUT}/bgm_{name}.mp3'], check=True); L['bgm_' + name] = [.2, round(.2 + P / sr, 5)]
    print(name, f'시작 {s / sr:.2f}s 길이 {P / sr:.2f}s = {n}박, 이음 차이 {e:.3f}, 파형 일치 {max(cc):.2f}, {os.path.getsize(f"{OUT}/bgm_{name}.mp3") // 1024}KB')
json.dump(L, open(J, 'w'))
