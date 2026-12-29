# 기정T의 기술가정 놀이터

학생용 주소: https://beefly1136-dev.github.io/kijeong-game-library/

GitHub Pages와 GitHub Actions만으로 사이트·게임·이미지·음악을 제공합니다. Cloudflare 서버, D1, KV와 연결하지 않습니다.

## 홈 화면

- 홈은 게임 카드가 원형 진열대 위에서 도는 3D 화면입니다(three.js). 드래그·←/→로 돌리고(마우스 휠은 페이지 스크롤), 정면 카드를 누르거나 Enter로 상세 정보를 엽니다.
- 화면 폭 768px 이하에서는 옆으로 넘기는 카드 화면으로 자동 전환됩니다.
- PC에서 3D(WebGL)를 쓸 수 없으면 같은 배치를 CSS로 그린 진열대가 나옵니다. 모바일용 카드로 바뀌지 않습니다.
- three.js는 외부 주소가 아니라 `games/home-banner/three-r128.min.js`에서 불러옵니다(학교 인터넷 차단 대비).
- 격자형 목록은 `게임 목록`(games.html)에 그대로 있습니다. 홈 화면 코드는 `github-pages-build.mjs` 안의 `site/public/index.html`, `assets/ring.js`, `assets/ring.css`입니다.

## 게임 관리

- 게임 목록: `site-catalog.json`. 번호, 제목, 설명, 분류, 실행 경로, 썸네일, 공개 여부를 관리합니다. 기존 번호를 변경하지 마세요.
- 새 게임: `games/영문이름/index.html`과 이미지·음악을 상대 경로 그대로 업로드하고, 목록에 새 번호로 등록합니다. ZIP 자체는 실행되지 않습니다.
- 썸네일: `covers/`에 새 파일명으로 업로드하고 목록의 `thumbnail_url`을 변경합니다.
- `play_url`은 저장소 안의 상대 경로입니다. 예: `games/new-game/index.html`.
- `is_published: 0`은 목록에서 숨깁니다. 공개 저장소 파일의 비밀 보관 기능은 아닙니다.
- `sort_order`가 작을수록 최신순 목록 앞에 표시됩니다.
- 인기순은 이전 당시 누적 플레이 횟수 기준입니다. 새 플레이 횟수는 수집하지 않습니다.

저장하면 `.github/workflows/deploy-pages.yml`이 자동으로 검증하고 배포합니다. [배포 상태](https://github.com/beefly1136-dev/kijeong-game-library/actions/workflows/deploy-pages.yml)에서 성공 여부를 확인하세요. 검증이 실패하면 직전 정상 배포가 유지됩니다.

`github-pages-build.mjs`에는 사이트 템플릿·스타일·작은 로고 폰트와 빌드 코드가 포함되어 있습니다. 실행 시 임시 `site/` 소스와 `.pages-dist/` 배포본을 만듭니다. 기존 게임 원본은 수정하지 않고 배포본에서 GitHub Pages 주소로 경로를 바꿉니다. 비밀번호·개인정보·토큰을 공개 저장소에 올리지 마세요.

주소가 바뀌므로 기존 사이트의 브라우저별 게임 저장 기록은 자동 이동되지 않습니다. 게임이 제공하는 내보내기·불러오기를 사용할 수 있습니다.

## 실시간 연결 게임: 주사위 랠리

- 실행 주소: `games/dice-rally/` (https://beefly1136-dev.github.io/kijeong-game-library/games/dice-rally/). 선생님 화면 브라우저가 게임 방이 되고, TV 무대와 학생 폰은 PeerJS로 직접 연결합니다. 별도 서버가 필요 없습니다.
- `games/dice-rally/`는 빌드 결과물입니다. 직접 고치지 말고 원본 `servers/dice-rally/`를 고친 뒤 `npm run build:pages`로 다시 만드세요.
- `servers/dice-rally/`는 교실 PC에서 Node 서버로 돌리는 버전도 그대로 지원합니다(`게임_시작.bat`). 자세한 내용은 `servers/dice-rally/사용방법_README.txt`를 보세요.

## 실시간 연결 게임: 더 딜레마

- 실행 주소: `games/the-dilemma/`. 한 방에서 두 개의 열쇠, 거짓말 금고, 무너지는 다리, 한계 수심을 골라 하는 교실용 게임입니다. 선생님 브라우저가 방이 되고 학생 기기는 PeerJS로 직접 연결합니다. 별도 서버가 필요 없습니다.
- 학생이 적는 이름은 선생님 브라우저에만 남고 다른 곳에 저장하지 않습니다.
- 원본은 `claude/exciting-ptolemy-lya0xq` 브랜치의 `standalone/the-dilemma/`입니다. 원본을 고친 뒤 `hub.js`, `shared/`, `games/`의 세 게임 폴더를 다시 복사합니다. `games.js`, `hub.css`, `index.html`은 한계 수심이 들어 있는 사이트 쪽을 고칩니다.
- 한계 수심의 원본은 `claude/two-keys` 브랜치의 `standalone/deep-limit/`입니다. 원본을 고친 뒤 그 폴더의 `hub.py`로 `games/the-dilemma/games/deep-limit/`를 다시 만듭니다.

## 실시간 연결 게임: 버텨라! 구조물 실험실

- 실행 주소: `games/structure-lab/`. 부재를 3D로 쌓고 무게를 올려 보는 건설 구조 게임입니다. 혼자 하기, 수업 모드, 실시간 대결이 있습니다. 대결은 선생님 브라우저가 방이 되고 학생 기기는 PeerJS로 직접 연결합니다.
- 학생이 적는 이름은 선생님 브라우저에만 남고 다른 곳에 저장하지 않습니다.
- 혼자 하기는 마을 지도에서 판을 고릅니다. 판을 깨면 학생이 쌓은 구조물이 마을에 세워지고 다음 판이 열립니다. 세 번 실패해도 다음 판이 열리고, 잠긴 판도 `그래도 열기`로 바로 할 수 있습니다. 별, 동전, 산 물건은 그 기기의 브라우저에만 남습니다.
- 동전으로 사는 무게 모양과 비버 모자는 겉모습만 바꾸고 점수에는 영향을 주지 않습니다.
- 배경음악은 `audio/`의 세 곡(`main` 지도와 쌓기, `test` 무게 올리기, `battle` 실시간 대결)이며 이 게임을 위해 새로 만든 곡입니다. 재생은 `sound.js`가 맡습니다. 대결 중에는 선생님 화면에서만 음악이 나옵니다.
- 판의 내용, 부재 수, 버티는 무게와 점수 규칙은 `core.js`, 부재 모양은 `pieces.js`, 3D 화면은 `view.js`, 화면 흐름은 `app.js`에 있습니다.
- 기둥, 보, 다리 기둥돌, 다포의 공포는 정해진 칸 없이 0.1칸 단위로 원하는 곳에 놓고, 놓은 간격으로 버티는 무게를 계산합니다. 놓을 수 있는 범위와 최소 간격은 `core.js`의 `rails`에 있습니다.
- 비버 목수와 풍경은 `world/`의 GLB이며 이 게임을 위해 새로 만든 모형입니다. 비버에는 대기, 지켜보기, 폴짝, 환호, 겁먹음, 어지러움, 손 흔들기, 걷기 동작이 들어 있습니다. 풍경은 빛을 미리 구워 두어 학교 기기에서도 가볍게 그립니다. 불러오기와 조명은 `world.js`가 맡습니다.
- 주소 뒤에 `?demo`를 붙이면 인터넷 연결 없이 같은 브라우저의 탭끼리 대결을 연습할 수 있습니다.
