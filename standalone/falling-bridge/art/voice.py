"""게임 설명 더빙을 만든다. 인터넷으로 대본을 보내지 않고 이 컴퓨터에서 합성한다.
   pip install supertonic / 모델: huggingface.co/Supertone/supertonic-3 (OpenRAIL-M)
   python art/voice.py <모델 폴더> <출력 폴더> [목소리] [장면 번호,...]
   brief.js의 문장을 고치면 여기 문장도 고치고 다시 만든다. 숫자는 읽는 그대로 한글로 쓴다."""
import subprocess, sys, tempfile, os
import numpy as np
LINES = [
    ['깊은 협곡 앞에 섰습니다.', '같은 편은 없습니다.'],
    ['마지막에 코인이 가장 많은 한 사람이 이깁니다.'],
    ['다리마다 버티는 인원과, 걸린 코인이 다릅니다.'],
    ['세 명이 건너면, 한 사람은 몇 코인을 얻을까요?'],
    ['버티면, 걸린 코인을 똑같이 나눕니다.', '이십 코인씩입니다.'],
    ['다섯 명이 올라서면 어떻게 될까요?'],
    ['다리가 무너집니다.', '그 위의 모두가 영 코인입니다.'],
    ['건너기 전에, 어느 다리로 갈지 모두에게 말합니다.', '직접 찾아가 자리를 나누세요.'],
    ['앞 화면에는 몇 명이 말했는지만 나옵니다.', '누가 말했는지는 나오지 않습니다.'],
    ['그다음, 실제로 건널 다리를 몰래 고릅니다.', '약속을 지켜도, 어겨도 됩니다.'],
    ['다리가 하나도 무너지지 않으면, 누가 코인을 더 받을까요?'],
    ['모두가 무사하면, 약속을 지킨 사람은 코인을 더 받습니다.'],
    ['방금 건넌 다리는, 바로 다음 라운드에 건널 수 없습니다.'],
    ['마지막 라운드에는 다리 하나가 끊어집니다.', '자리는 모자라고, 코인은 세 배입니다.'],
    ['이제, 점수 없는 연습 한 판을 해 봅니다.'],
]
GAP, SPEED, STEPS = .7, float(os.environ.get('SPEED', '.93')), int(os.environ.get('STEPS', '32'))
PITCH = float(os.environ.get('PITCH', '0'))   # 반음. 0이면 목소리 그대로(변조 느낌이 없다)


def trim(w, sr):
    e = np.abs(w); on = np.where(e > e.max() * .012)[0]; a, b = max(0, on[0] - int(.04 * sr)), min(len(w), on[-1] + int(.12 * sr))
    w = w[a:b].copy(); n = int(.02 * sr); w[:n] *= np.linspace(0, 1, n); w[-n:] *= np.linspace(1, 0, n); return w


def main():
    from supertonic import TTS
    model, out, voice = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'F5'
    pick = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else range(len(LINES))
    tts = TTS(model_dir=model, auto_download=False); st = tts.get_voice_style(voice); sr = tts.sample_rate; os.makedirs(out, exist_ok=True)
    for i in pick:
        np.random.seed(100 + i); parts = []
        for t in LINES[i]:
            w, _ = tts.synthesize(t, voice_style=st, total_steps=STEPS, speed=SPEED, lang='ko'); parts += [np.zeros(int(GAP * sr)), trim(np.asarray(w).reshape(-1), sr)]
        raw = np.concatenate(parts[1:]).astype('<f4').tobytes()
        # 크기를 고르게 맞추고, 협곡의 울림을 아주 옅게 얹는다
        k = 2 ** (PITCH / 12)
        fx = f'rubberband=pitch={k:.5f}:pitchq=quality,' if PITCH else ''
        fx += 'highpass=f=60,equalizer=f=190:t=q:w=0.9:g=3,equalizer=f=5500:t=q:w=0.8:g=-3,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,apad=pad_dur=0.5,aecho=0.9:0.5:90|170:0.13|0.08,loudnorm=I=-17:TP=-1.5:LRA=7'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', fx, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', f'{out}/{i:02d}.mp3'], input=raw, check=True)
        print(voice, i, round(len(raw) / 4 / sr, 2), flush=True)


if __name__ == '__main__':
    main()
