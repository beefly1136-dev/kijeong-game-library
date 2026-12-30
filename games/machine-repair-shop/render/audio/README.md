# 소리 만들기

- 배경 음악: ACE-Step 1.5 XL turbo(MIT, `ACE-Step/acestep-v15-xl-turbo-diffusers`)로 직접 만들었다. 모델을 `x/`에 내려받고 `music.py music.json` 을 실행한 뒤, `loop.py title=곡.wav day1=곡.wav day2=곡.wav`(day2는 `MIN=88`) 로 끊김 없이 반복되게 자른다. 반복 구간은 `../../snd/loops.json` 에 있다.
- 효과음: `sfx.py files.json`. CC0 1.0 녹음(Kenney, SFX Kit by Wyzowl, OpenGameArt, FSD50K 중 CC0)을 겹치고 다듬었다. npm 패키지 `game-sound-effects`, `@fastmotion/sfx`, `media-cut-workbench-sounds-sfx` 에서 받는다. `files.json` 은 파일 이름과 경로를 짝지은 목록이다.
- 손님 목소리(`voice1~5`)는 녹음이 아니라 `sfx.py` 에서 합성한 소리다.
