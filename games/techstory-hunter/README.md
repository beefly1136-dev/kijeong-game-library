# 테크스토리: 깨진 코어

이음마을에서 시작해, 문제를 만나면 알맞은 기술(제조, 건설, 수송, 정보통신, 생명)로 바꿔 해결하고 개념을 고르는 도트 사냥 게임이에요. 1장부터 결말까지 이어져요. 기존 테크스토리와는 별개예요.

`index.html`을 웹 서버로 열면 실행돼요.

- `story.js` 사람, 대화, 도입부, 할 일 문장. 이야기를 고칠 때는 이 파일만 바꿔요
- `learn.js` 문제 상황, 개념 고르기 문장, 도감
- `stage.js` 지형, 몬스터 배치, 건물과 사람의 자리
- `bridge.js` 트러스교 계산
- `labs.js` 신호 잇기, 유전자 재조합, 현수교 놓기
- `labs2.js` 핵치환, 미생물로 물 되살리기
- `report.js` 활동 보고서 PNG, 교사 모드 비밀번호 창 (비밀번호는 해시값만 들어 있어요)
- `fx.js` 도트 이펙트, `audio.js` 효과음
- `music.js` 맵마다 다른 배경 음악 14곡의 악보와 악단. 어느 곡을 틀지는 `game.js`의 `tune()`이 정해요
- `game.js` 조작, 전투, 직업, 이야기 진행, 만들기 장면, 화면. 진행은 이 기기의 브라우저에 저장해요 (장면 고르기로 시작하면 저장하지 않아요)
- `assets/` 그림과 글꼴

그림은 코드로 만들어요. 차례대로 실행해요.

```
A=<기존 테크스토리 assets 폴더>
python3 tools/make_hero.py $A   # 직업 6개와 마을 사람 (새로 그린 원본은 tools/src, 단장 서윤은 tools/chief.py)
python3 tools/make_town.py $A
python3 tools/make_world.py $A
python3 tools/make_deep.py      # 유리 온실 숲, 코어 탑, 새 몬스터와 보스
python3 tools/make_fox.py       # 여우
python3 tools/make_cards.py     # 문제 그림 51장, 달구기와 쇳물 붓기 장면
python3 tools/make_thumbnail.py $A <큰 그림.png>   # 사이트 표지. covers/에 들어가요
```
