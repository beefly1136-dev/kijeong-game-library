# 시험 도구

- `node engine.js`: 규칙 점검
- `node sim.js [난이도 0~2] [라운드] [마지막 상자 배수]`: 전략을 섞은 모의 대결 수치
- `SHOTS=폴더 node solo.js [가로] [세로] [turn|take]`: 혼자 해 보기로 처음부터 끝까지 진행하며 화면을 저장
- `node toll.js`: 여러 번 빼돌린 사람이 문 앞에서 대가를 치르는 화면 확인
- `node time.js`: 남은 시간 조절 단추 확인
- `node voice.js`: 설명 더빙이 장면마다 맞게 나오는지, 이전 단추와 방향키로 돌아가는지 확인
- `SHOTS=폴더 NODE_PATH=peer가_설치된_node_modules:$NODE_PATH node rtc.js 30 [마지막 배신 비율]`: 학생 30명을 실제 연결(WebRTC)로 접속시켜 이탈, 늦은 입장, 새로고침까지 확인

그림은 Python 3.13에 `pip install bpy==5.3.1`을 설치하고 `python art/scenes.py 이름 hi`로 만든다. 지금 폴더의 `out/`에 저장되며, `python art/conv.py out`이 WebP로 바꾼다.

설명 문장을 고치면 `python art/voice.py 모델폴더 이름`으로 그 문장의 더빙을 다시 만든다. 준비 방법은 파일 첫머리에 있다.
