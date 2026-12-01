# 지식재산 방탈출 게임 · 이미지 다시 만들기 안내

이 문서는 게임에 쓰이는 그림을 새로 만들 때 쓰는 프롬프트 모음입니다.
그림을 만든 뒤 `images` 폴더에 **같은 파일 이름으로 덮어쓰면** 게임에 바로 반영됩니다.

---

## 1. 먼저 알아 둘 것

### 바꾸는 방법
1. 아래 프롬프트로 그림을 만듭니다.
2. 파일을 WEBP로 저장합니다(PNG·JPG도 되지만 용량이 커집니다). 무료 변환: squoosh.app
3. `images` 폴더에 표의 파일 이름 그대로 덮어씁니다.
4. 구역 배경을 바꿨다면 게임에서 **Ctrl+Shift+A → 관리자 콘솔 → "클릭 영역 표시"** 를 켜고, 노란 상자가 물건 위에 잘 놓였는지 확인합니다. 어긋나면 `game-config.js`의 숫자를 고칩니다(또는 Claude에게 스크린샷과 함께 맡기면 됩니다).

### 다시 생성해야 하는 경우 (하나라도 해당되면 다시)
- 그림 안에 **글자·숫자·간판·로고가 들어감** (한글은 거의 항상 깨집니다. 글자는 게임 화면이 따로 보여 줍니다)
- 실제 기관 로고(특허청 KIPO 마크, 태극 문양 등)나 실제 브랜드가 보임
- 손가락 개수, 팔다리, 눈동자 방향이 이상함
- 민지의 얼굴·머리 모양·옷이 다른 그림과 다름
- 구역 배경에서 클릭해야 하는 물건이 아래 "배치" 설명과 다른 곳에 있음
- 화면 비율이 표와 다름 (특히 배경은 반드시 16:9)

### 모든 그림에 붙이는 공통 스타일 문장
프롬프트 끝에 아래 문장을 그대로 붙이면 그림체가 통일됩니다.

```
Style: clean semi-realistic anime illustration for a middle school educational game, soft cinematic lighting, cool teal and navy palette with warm amber accent lights, crisp outlines, high detail, consistent art style.
Strictly no text, no letters, no numbers, no words, no signage, no logos, no watermark, no UI elements.
```

부정 프롬프트(입력칸이 있는 도구만):
```
text, letters, korean characters, numbers, writing, signage, logo, emblem, flag, watermark, caption, speech text, extra fingers, deformed hands, blurry, lowres
```

---

## 2. 주인공 민지 (가장 먼저 만들기)

민지 그림 세 장(초상, 전신, 엔딩)은 얼굴과 옷이 같아야 합니다.
**캐릭터 시트를 먼저 만들고**, 그 그림을 참고 이미지로 넣어 나머지를 만드는 것을 권합니다.

### 민지 고정 설정 (모든 민지 프롬프트에 그대로 넣기)
```
Minji: a 14-year-old Korean middle school girl, friendly and curious expression, shoulder-length straight black hair with side-swept bangs and a small teal hair clip on the left side, dark brown eyes, light skin.
Outfit: a white lab coat over a navy zip-up hoodie, a teal lanyard with a blank ID card, dark gray pants, white sneakers. Safety goggles resting on top of her head.
```

### 0) 캐릭터 시트 (게임에는 안 쓰고 참고용)
```
Character reference sheet of Minji, front view, three-quarter view and side view, full body, standing on plain light gray background, plus three small face close-ups (smiling, surprised, determined).
[민지 고정 설정]
[공통 스타일 문장]
```

### 1) `minji-portrait.webp` · 대화창 얼굴 사진
- 크기: **1024×1024 (1:1)**
- 쓰이는 곳: 대화창 왼쪽 동그란 얼굴 칸. 얼굴이 가운데 위쪽에 와야 잘리지 않습니다.
```
Bust portrait of Minji, head and shoulders, facing slightly toward the viewer, warm smile, face centered in the upper-middle of the frame with space around the head, soft blurred laboratory background in teal tones.
[민지 고정 설정]
[공통 스타일 문장]
```

### 2) `minji-fullbody.webp` · 등장 전신 컷
- 크기: **768×1376 (세로 9:16)**
- 쓰이는 곳: 대사 장면 옆에 서 있는 전신 그림. 위쪽 기준으로 잘리므로 머리 위 여백을 조금만 둡니다.
```
Full body standing pose of Minji, head to toe, one hand holding a tablet and the other giving a small wave, confident and cheerful, centered, plain dark navy gradient background with a subtle teal rim light.
[민지 고정 설정]
[공통 스타일 문장]
```

### 3) `ending-victory.webp` · 탈출 성공 엔딩
- 크기: **1376×768 (16:9)**
- 쓰이는 곳: 결과 화면 위쪽. 위아래가 조금 잘릴 수 있으니 인물을 가운데 띠에 둡니다.
```
Minji and three classmates (two boys, one girl, different hairstyles, wearing lab coats) celebrating together in front of an open heavy lab door with bright light pouring in, Minji in the center holding a finished umbrella-shaped prototype, jumping and cheering, confetti-like light particles, joyful mood.
[민지 고정 설정]
[공통 스타일 문장]
```

---

## 3. 구역 배경 4장

- 크기: **모두 1920×1080 (16:9)**. 비율이 다르면 클릭 위치가 어긋납니다.
- 시점: 방 안쪽을 정면에서 바라보는 넓은 화면. 사람은 넣지 않습니다.
- 칠판·모니터·현판은 **비어 있게** 그립니다. 내용은 게임이 띄웁니다.
- 괄호 안 퍼센트는 화면 왼쪽 위를 0%로 했을 때의 대략적인 위치입니다. 이 위치에 맞춰 두면 `game-config.js`를 거의 안 고쳐도 됩니다.

### 1) `room-zone1-lab.webp` · 1구역 발명 실습실
배치:
- 가운데 벽: 큰 **빈 칠판** (가로 36~62%, 세로 30~56%)
- 왼쪽: **3D 프린터** 가 놓인 작업대 (가로 8~20%, 세로 45~65%)
- 왼쪽 아래: 철제 **서랍장** (가로 11~20%, 세로 65~85%)
- 오른쪽 가운데: 작은 **서랍 캐비닛** (가로 65~72%, 세로 60~75%)
- 오른쪽 끝: 두꺼운 철문과 **숫자 키패드 도어락** (가로 82~98%, 세로 33~83%)
- 앞쪽 바닥: 넓은 작업대 위에 펼쳐진 **설계 도면** (가로 17~83%, 세로 71~98%)
```
Wide front view of a modern school invention lab locked down in an emergency, 16:9. Center back wall: a large blank dark-green chalkboard with nothing written on it. Left side: a workbench with a 3D printer. Lower left: a metal drawer cabinet. Right middle: a small metal drawer unit. Far right: a heavy steel door with an electronic numeric keypad lock glowing red. Foreground across the bottom: a large worktable with blueprint sheets spread out (blank technical lines only). Pegboard with tools, a few dark monitors, red emergency lights, no people.
[공통 스타일 문장]
```

### 2) `room-zone2-ip-office.webp` · 2구역 지식재산권 심사실
배치:
- 위쪽 벽: 나란히 걸린 **빈 현판 5개** (가로 20~81%, 세로 18~36%)
- 왼쪽: 높은 **책장** (가로 0~20%, 세로 15~95%)
- 앞쪽 가운데: 서류가 놓인 넓은 **심사 책상** (가로 20~80%, 세로 66~99%)
- 오른쪽 끝: 다른 방으로 가는 **문** (가로 82~99%, 세로 18~98%)
```
Wide front view of an intellectual property review office, 16:9. Upper wall: a row of five blank framed panels in five different accent colors (blue, green, purple, orange, pink) with simple icons only (gear, wrench, vase, tag, book). Left: a tall wooden bookshelf full of binders. Foreground center: a long examiner desk with blank documents, a magnifying glass, a stamp and a small balance scale. Far right: a wooden office door. Calm, official atmosphere, no people.
[공통 스타일 문장]
```

### 3) `room-zone3-kipris-vault.webp` · 3구역 특허 정보 조사실과 금고
배치:
- 왼쪽: 유리문 달린 **신소재 보관함** (가로 6~28%, 세로 30~82%)
- 가운데 위: 큰 **검색 모니터** (가로 34~66%, 세로 14~54%), 화면은 비어 있거나 추상적인 막대·점만
- 가운데 책상 위: 작은 **발명 노트** (가로 38~44%, 세로 60~71%)
- 오른쪽: 둥근 핸들이 달린 커다란 **보안 금고 문** (가로 71~96%, 세로 18~82%)
```
Wide front view of a patent research room with a security vault, 16:9. Left: a glass-front cabinet holding material samples in jars and boxes. Center: a large wall monitor showing an abstract search interface with blank bars and dots (no readable text), above a desk with a closed notebook on it. Right: a massive round steel vault door with a wheel handle and blinking lights. Blue-green data glow, no people.
[공통 스타일 문장]
```

### 4) `room-zone4-prototype.webp` · 4구역 시제품 제작소
배치:
- 왼쪽: 넓은 **조립 작업대** 와 그 위에 놓인 우산 뼈대 (가로 13~46%, 세로 22~77%)
- 가운데 오른쪽: 화면이 달린 **전자 출원 단말기** (가로 52~70%, 세로 26~68%)
- 오른쪽 끝은 장식(선반, 공구)만
```
Wide front view of a high-tech prototype workshop, 16:9. Left half: a large assembly workbench under a bright lamp with an umbrella frame lying on it and small parts trays. Center-right: a standing electronic filing terminal kiosk with a blank glowing screen and a slot for documents. Far right: shelves with tools and boxes. Clean futuristic maker space, no people.
[공통 스타일 문장]
```

---

## 4. 브리핑 그림

### `briefing-lockdown.webp` · 시작 화면 사건 그림
- 크기: **1024×1024 (1:1)** (세로가 조금 긴 4:5도 괜찮습니다)
- 쓰이는 곳: 첫 브리핑 창 왼쪽
```
Minji and two classmates in lab coats turning around in surprise as a heavy steel lab door slams shut behind them, red warning lights flashing, a keypad lock glowing red, tense but kid-friendly mood, medium shot.
[민지 고정 설정]
[공통 스타일 문장]
```

---

## 5. 발명 부품 아이템 5장

- 크기: **모두 1024×1024 (1:1)**
- 공통: 물건 하나만 가운데, 단색 짙은 남색 배경, 작게 보여도 알아볼 수 있게 단순한 모양
- 아이템 공통 문장(공통 스타일 문장과 함께 붙이기):
```
Single object centered, three-quarter view, plain dark navy background, soft studio lighting, game item icon, simple readable silhouette.
```

| 파일 | 물건 | 프롬프트 앞부분 |
|---|---|---|
| `item-umbrella-frame.webp` | 3D 프린터로 뽑은 우산 뼈대 | `A white 3D-printed umbrella frame skeleton with ribs and a central shaft, matte plastic with faint layer lines.` |
| `item-master-key.webp` | 금고용 황금 마스터 키카드 | `A golden security key card with an embedded chip and a small key-shaped hole punch, glossy.` |
| `item-elastic-gasket.webp` | 실리콘 탄성 링 | `A translucent teal silicone ring gasket, soft and flexible, slightly squeezed.` |
| `item-diatomite-cap.webp` | 물방울 모양 규조토 캡 | `A small water-drop shaped cap made of pale beige porous diatomite stone, matte texture.` |
| `item-magnetic-cup.webp` | 자석으로 붙는 물받이 컵 | `A small cylindrical drip cup in dark gray metal with a silver magnetic ring at the top.` |

---

## 6. 미션 2 사례 그림 5장

- 크기: **모두 1024×1024 (1:1)**
- 쓰이는 곳: 미션 2(5가지 권리 판별) 카드. 설명 문장은 게임이 따로 보여 줍니다.
- 공통: 흰색 또는 연한 종이색 배경의 "서류 속 그림" 느낌, 글자 없이

| 파일 | 내용 | 프롬프트 앞부분 |
|---|---|---|
| `case1-patent-gasket.webp` | 특허: 우산 천을 훑는 가스켓 원리 | `Technical cutaway diagram of an umbrella canopy with a silicone ring sliding down the shaft and squeezing water off, arrows showing motion and water drops, blueprint-style line art on off-white paper.` |
| `case2-utility-cup.webp` | 실용신안: 자석 컵 분해도 | `Exploded view diagram of an umbrella tip and a magnetic drip cup separating from it, dashed assembly lines, clean technical drawing on off-white paper.` |
| `case3-design-cap.webp` | 디자인: 캡 외관 6면도 | `Six-view product design drawing (front, back, left, right, top, bottom) of an elegant water-drop shaped umbrella tip cap, clean line art with soft shading on white paper.` |
| `case4-trademark-logo.webp` | 상표: 브랜드 심볼 | `A simple original brand symbol: a stylized umbrella combined with a water drop inside a shield shape, flat vector, teal and navy, centered on white. Symbol only, no lettering.` |
| `case5-copyright-webtoon.webp` | 저작권: 홍보 웹툰 | `A four-panel webtoon page: Minji getting wet in the rain, Minji having an idea, Minji drawing a design, Minji smiling with a dry umbrella. Speech bubbles are left empty.` + 민지 고정 설정 |

> 상표 그림에서 "AquaShield" 글자는 넣지 않습니다. 이름은 게임 문장이 보여 줍니다.

---

## 7. 바꾸지 않아도 되는 그림

| 파일 | 이유 |
|---|---|
| `prototype-complete.svg` | 직접 그린 벡터 그림. 글자 깨짐 없음 |
| `icon-judge-scale.svg` | 작은 아이콘. 글자 없음 |

---

## 8. 게임 썸네일 (게임 목록 카드)

- 크기: **1920×1080 (16:9)**. 사이트에는 960×540으로 줄여 올립니다.
- 제목 글자는 그림을 만든 뒤 따로 얹으므로, 왼쪽 위 3분의 1은 비워 둡니다.
```
Game cover thumbnail, 16:9, 1920x1080. Minji stands on the right third of the frame, three-quarter view, holding a transparent umbrella prototype in one hand and looking back at the viewer with a confident, excited smile.
Behind her: a dim high-tech invention lab locked down, a heavy steel door with a glowing red keypad lock, red emergency lights, faint blueprint lines and floating teal hologram icons (gear, light bulb, shield, water drop) around her.
Composition: the upper-left third is a clean, dark navy area with soft gradient and no objects, reserved for a title. Strong rim light on Minji, cinematic depth, eye-catching at small size.
[민지 고정 설정]
[공통 스타일 문장]
```

## 9. 다 바꾼 뒤 확인 목록

- [ ] 모든 파일 이름이 표와 똑같은가 (소문자, 하이픈)
- [ ] 배경 4장이 16:9인가
- [ ] Ctrl+Shift+A → "클릭 영역 표시"에서 노란 상자가 물건 위에 있는가
- [ ] 휴대폰 가로 화면에서 대화창 얼굴이 잘리지 않는가
- [ ] 그림 속에 글자·로고가 없는가
