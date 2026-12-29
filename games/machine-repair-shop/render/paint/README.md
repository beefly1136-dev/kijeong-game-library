# 인물·배경 그림 만들기

- 모델: black-forest-labs/FLUX.2-klein-4B (Apache 2.0). 폴더 `k/`에 내려받아 CPU로 실행한다.
- `fx.py 작업.json`: 프롬프트로 그림을 그린다. `refs`에 기존 그림을 넣으면 같은 인물의 표정이나 자세를 바꾼다.
- `key.py`: 초록 배경을 지워 투명한 그림으로 만든다.
- `prompts.json`: 시안에 쓴 프롬프트와 시드.
