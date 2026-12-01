# 문으로 이동하는 구역 배경 프롬프트

모든 구역을 **그림 속 문을 눌러** 이동하도록 1·3·4구역 배경을 다시 만듭니다.
2구역(심사실)은 지금 그림의 오른쪽 나무 문을 그대로 쓰므로 **다시 만들지 않아도 됩니다.**

## 문 연결 지도

글자를 넣으면 그림이 깨지므로, **문 모양으로 어디로 가는지 구분**합니다. 같은 통로는 양쪽 방에서 같은 모양의 문으로 보입니다.

| 문 모양 | 잇는 구역 | 어디에 있나 |
|---|---|---|
| 🚪 갈색 나무 문 | 1구역 ↔ 2구역 | 1구역 왼쪽 끝 / 2구역 오른쪽 끝(지금 그림) |
| 🟦 청록 불빛 유리 자동문 | 1구역 ↔ 3구역 | 1구역 오른쪽 / 3구역 왼쪽 끝 |
| 🟨 노랑·검정 줄무늬 철문 | 3구역 ↔ 4구역 | 3구역 오른쪽 끝 / 4구역 왼쪽 끝 |
| 🔴 빨간 키패드 철문 | 최종 탈출문 | 1구역 오른쪽 끝 |

방 순서가 자연스럽게 이어지도록 배치했습니다: **2구역 → (나무 문) → 1구역 → (유리문) → 3구역 → (줄무늬 철문) → 4구역**

## 만들 때 지킬 것

- 크기: **1920×1080 (16:9)**. 비율이 다르면 클릭 위치가 어긋납니다.
- 문은 **닫힌 상태**로, 바닥까지 다 보이게 그립니다. 문에 글자·숫자·표지판은 넣지 않습니다.
- 괄호 안 퍼센트는 화면 왼쪽 위를 0%로 한 대략적인 위치입니다. 그림이 오면 제가 클릭 위치를 맞춥니다.
- 아래 프롬프트는 공통 스타일 문장까지 다 들어 있어 **그대로 복사**하면 됩니다.

부정 프롬프트(입력칸이 있는 도구만):
```
text, letters, korean characters, numbers, writing, signage, logo, emblem, flag, watermark, caption, open door, people, extra doors, blurry, lowres
```

---

## 1) `room-zone1-lab.webp` · 1구역 발명 실습실 (문 3개)

배치:
- 왼쪽 끝: **갈색 나무 문** → 2구역 (가로 1~13%, 세로 18~88%)
- 왼쪽: **3D 프린터** 가 놓인 작업대 (가로 15~28%, 세로 40~60%)
- 왼쪽 아래: 철제 **서랍장** (가로 15~27%, 세로 62~85%)
- 가운데 벽: 큰 **빈 칠판** (가로 32~58%, 세로 24~52%)
- 칠판 오른쪽 아래: 낮은 **작은 서랍 캐비닛** (가로 60~68%, 세로 56~72%)
- 오른쪽: **청록 불빛 유리 자동문** → 3구역 (가로 70~83%, 세로 18~82%)
- 오른쪽 끝: 두꺼운 철문과 **빨간 숫자 키패드 도어락** = 탈출문 (가로 86~99%, 세로 18~86%)
- 앞쪽 바닥: 넓은 작업대 위에 펼쳐진 **설계 도면** (가로 20~80%, 세로 72~98%)

```
Wide front view of a modern school invention lab locked down in an emergency, 16:9, three clearly different closed doors. Far left edge: a closed warm brown wooden office door with a brass handle, fully visible from floor to top. Left: a workbench with a 3D printer, and below it a metal drawer cabinet. Center back wall: a large blank dark-green chalkboard with nothing written on it. Right of the chalkboard, low: a small metal drawer unit. Right side: a closed frosted-glass automatic sliding door with a glowing teal light strip around its frame. Far right edge: a heavy steel security door with an electronic numeric keypad lock glowing red. Foreground across the bottom: a large worktable with blank blueprint sheets spread out. Pegboard with tools, a few dark monitors, red emergency lights, no people.
Style: clean semi-realistic anime illustration for a middle school educational game, soft cinematic lighting, cool teal and navy palette with warm amber accent lights, crisp outlines, high detail, consistent art style.
Strictly no text, no letters, no numbers, no words, no signage, no logos, no watermark, no UI elements.
```

다시 만들어야 하는 경우: 문이 3개가 아님 / 나무 문이 왼쪽 끝에 없음 / 유리문과 탈출 철문이 붙어서 구분이 안 됨 / 키패드에 숫자가 읽힘.

---

## 2) `room-zone3-kipris-vault.webp` · 3구역 특허 정보 조사실 (문 2개 + 금고)

배치:
- 왼쪽 끝: **청록 불빛 유리 자동문** → 1구역 (가로 1~12%, 세로 18~86%)
- 왼쪽: 유리문 달린 **신소재 보관함** (가로 14~30%, 세로 30~82%)
- 가운데 위: 큰 **검색 모니터** (가로 34~64%, 세로 12~50%), 화면은 추상적인 막대·점만
- 가운데 책상 위: 작은 **발명 노트** (가로 40~47%, 세로 60~70%)
- 오른쪽: 둥근 핸들이 달린 **보안 금고 문** (가로 66~84%, 세로 16~80%)
- 오른쪽 끝: **노랑·검정 줄무늬 철문** → 4구역 (가로 87~99%, 세로 18~88%)

```
Wide front view of a patent research room with a security vault, 16:9. Far left edge: a closed frosted-glass automatic sliding door with a glowing teal light strip around its frame, fully visible from floor to top. Left: a glass-front cabinet holding material samples in jars and boxes. Center: a large wall monitor showing an abstract search interface with blank bars and dots, above a desk with a small closed notebook on it. Right: a massive round steel vault door with a wheel handle and blinking lights. Far right edge: a closed heavy industrial steel door with yellow and black hazard stripes on its frame and a small round indicator light above it. Blue-green data glow, no people.
Style: clean semi-realistic anime illustration for a middle school educational game, soft cinematic lighting, cool teal and navy palette with warm amber accent lights, crisp outlines, high detail, consistent art style.
Strictly no text, no letters, no numbers, no words, no signage, no logos, no watermark, no UI elements.
```

다시 만들어야 하는 경우: 금고 문과 줄무늬 철문이 겹쳐 보임 / 유리문 색이 1구역 유리문과 너무 다름 / 모니터에 글자가 보임.

---

## 3) `room-zone4-prototype.webp` · 4구역 시제품 제작소 (문 1개)

배치:
- 왼쪽 끝: **노랑·검정 줄무늬 철문** → 3구역 (가로 1~13%, 세로 18~88%)
- 왼쪽: 넓은 **조립 작업대** 와 그 위의 우산 뼈대 (가로 16~48%, 세로 26~76%)
- 가운데 오른쪽: 화면이 달린 **전자 출원 단말기** (가로 54~70%, 세로 26~68%)
- 오른쪽 끝은 장식(선반, 공구)만

```
Wide front view of a high-tech prototype workshop, 16:9. Far left edge: a closed heavy industrial steel door with yellow and black hazard stripes on its frame and a small round indicator light above it, fully visible from floor to top. Left half: a large assembly workbench under a bright lamp with an umbrella frame lying on it and small parts trays. Center-right: a standing electronic filing terminal kiosk with a blank glowing screen and a slot for documents. Far right: shelves with tools and boxes, no door on the right side. Clean futuristic maker space, no people.
Style: clean semi-realistic anime illustration for a middle school educational game, soft cinematic lighting, cool teal and navy palette with warm amber accent lights, crisp outlines, high detail, consistent art style.
Strictly no text, no letters, no numbers, no words, no signage, no logos, no watermark, no UI elements.
```

다시 만들어야 하는 경우: 줄무늬 철문이 3구역 것과 모양이 많이 다름 / 오른쪽에도 문이 생김.

---

## 그림을 받은 뒤 제가 할 일

1. 세 그림을 넣고 문마다 클릭 위치를 맞춥니다.
2. 화면 끝 ‹ › 화살표는 없애고, 문을 누르면 이동하게 바꿉니다. (4구역이 잠겨 있을 때 줄무늬 철문을 누르면 민지가 "아직 잠겨 있어"라고 말합니다.)
3. 처음부터 탈출까지 다시 해 보고 PR에 올립니다.
