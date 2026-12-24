# 기정T의 기술가정 놀이터

학생용 주소: https://beefly1136-dev.github.io/kijeong-game-library/

GitHub Pages와 GitHub Actions만으로 사이트·게임·이미지·음악을 제공합니다. Cloudflare 서버, D1, KV와 연결하지 않습니다.

## 홈 화면

- 홈은 게임 카드가 원형 진열대 위에서 도는 3D 화면입니다(three.js). 드래그·←/→로 돌리고(마우스 휠은 페이지 스크롤), 정면 카드를 누르거나 Enter로 상세 정보를 엽니다.
- 화면 폭 768px 이하이거나 3D를 쓸 수 없는 기기에서는 옆으로 넘기는 카드 화면으로 자동 전환됩니다.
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

## 실시간 연결 게임: 거짓말 금고

- 실행 주소: `games/lie-vault/`. 학생 1인 1기기로 하는 개인전 심리전 게임입니다. 선생님 브라우저가 방이 되고 TV·학생 기기는 PeerJS로 직접 연결합니다(골든벨과 같은 방식, 별도 서버 없음).
- 빌드 과정이 없습니다. `engine.js`(규칙), `scenes.js`(안내 8장면), `app.js`(선생님·TV·학생 화면), `net.js`(연결)를 바로 고치면 됩니다.
- 방 나누기, 보석 최대 수, 점수, 걸 수 있는 코인은 접속 인원에 맞춰 라운드마다 자동으로 바뀝니다. 선생님 화면의 `인원 맞춤 설정`에서 직접 정할 수도 있습니다.
- 혼자 시험하기: 새 방을 만들고 `가상 학생`을 넣으세요. 주소 뒤에 `?demo`를 붙이면 같은 브라우저 탭끼리만 연결합니다.
- 공개 전 한 페이지 미리보기는 `tools/lie-vault-preview/`에 있습니다. 이 폴더의 파일과 `games/lie-vault/`의 `style.css`, `*.js`(`peerjs.min.js` 제외)를 한 폴더에 모아 `index.html`을 열면 선생님·TV·학생 화면이 함께 나옵니다. 사이트에는 배포되지 않습니다.
