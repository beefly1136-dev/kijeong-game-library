# 시험 도구

- `node engine.js`: 규칙 점검과 모의 대결 수치
- `SHOTS=폴더 node solo.js`: 혼자 해 보기로 처음부터 끝까지 진행하며 화면을 저장
- `SHOTS=폴더 NODE_PATH=peer가_설치된_node_modules:$NODE_PATH node rtc.js 30`: 학생 30명을 실제 연결(WebRTC)로 접속시켜 이탈, 늦은 입장, 새로고침까지 확인
- `node dub.js`: 설명과 연습에서 화면 문장과 더빙이 맞는지 확인
- `node time.js`: 남은 시간 늘리기와 줄이기 확인

그림은 Python 3.13에 `pip install bpy==5.3.1`을 설치하고 `art/scenes.py`로 만든다. `art/conv.py`가 `hi_*.png`를 WebP로 바꾼다.
