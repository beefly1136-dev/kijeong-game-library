# 인물·배경 그림 만들기

- 모델: black-forest-labs/FLUX.2-klein-4B (Apache 2.0). 폴더 `k/`에 내려받아 CPU로 실행한다.
- `fx.py 작업.json`: 프롬프트로 그림을 그린다. `refs`에 기존 그림을 넣으면 같은 인물의 표정이나 자세를 바꾼다.
- `put.py`, `build.py img폴더`: 초록 배경을 지우고, 말하기·눈 감기는 입과 눈 부분만 합성한다.
- `shop.py img폴더 원본가게.webp`: 새 배경에 간판과 공구판(3D 렌더링)을 얹는다.
- `shelf3.py img폴더`: 가게 그림의 선반을 이어 붙여 전동용에 쓰는 세 칸짜리 선반을 만든다.
- `prompts.json`: 프롬프트와 시드. 여학생은 j11의 c_girl32를 c_girl_worry로 쓴다.
- 부품과 기계는 모양이 정확해야 하므로 `../things.py`의 3D 모델을 렌더링해 쓴다.
- `hand_draft.py`, `hand_put.py`: 주인공 손가락을 다섯 개로 고친다. `sign.py`: 가게 그림의 간판만 새 이름으로 바꾼다.
