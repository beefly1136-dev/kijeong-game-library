/*
 * 지식재산 방탈출 게임: 그림을 바꿀 때 고치는 설정 파일
 *
 * 1) 그림 바꾸기
 *    images 폴더의 파일을 "같은 이름"으로 덮어쓰면 됩니다. (목록과 프롬프트: IMAGE-PROMPTS.md)
 *    구역 배경은 16:9 비율(예: 1920×1080)이어야 클릭 위치가 맞습니다.
 *
 * 2) 클릭 영역 위치 맞추기
 *    배경 그림을 바꾸면 칠판·프린터 같은 물건의 위치가 달라질 수 있습니다.
 *    게임에서 Ctrl+Shift+A → 관리자 콘솔 → "클릭 영역 표시"를 켜면 영역이 노란 상자로 보입니다.
 *    아래 숫자는 [왼쪽, 위, 너비, 높이]이며 모두 배경 그림 크기에 대한 백분율(%)입니다.
 *
 * 3) 파일 형식이나 이름이 달라질 때
 *    예를 들어 배경을 PNG로 만들었다면 아래 ROOM_IMAGES에 새 파일 이름을 적습니다.
 */

// 구역 배경 파일 (비워 두면 기본 파일을 씁니다)
window.ROOM_IMAGES = {
  // room_center: "images/room-zone1-lab.webp",
  // room_left: "images/room-zone2-ip-office.webp",
  // room_right: "images/room-zone3-kipris-vault.webp",
  // room_stage2: "images/room-zone4-prototype.webp",
};

window.HOTSPOT_LAYOUT = {
  // ZONE 01 · 1구역 중앙 실습실
  room_center: {
    blackboard: [35.5, 23, 28, 28], // 칠판 (미션 1)
    blueprint: [15, 78, 67, 18], // 앞쪽 작업대 설계 도면
    printer: [15.5, 40.5, 10.5, 15], // 3D 프린터
    drawers: [15, 57, 20.5, 16], // 작업대 아래 서랍장 (3구역 안내)
    "drawers-right": [54.5, 55.5, 9, 17], // 칠판 아래 작은 서랍 (3구역 안내)
    "door-wood": [1.5, 22, 12.5, 50.5], // 왼쪽 나무 문 → 2구역
    "door-glass": [65, 22, 17.5, 50], // 청록 유리문 → 3구역
    doorlock: [85, 21.5, 13.5, 50.5], // 빨간 키패드 철문 (최종 탈출)
  },
  // ZONE 02 · 2구역 지식재산권 심사실
  room_left: {
    "ip-boards": [20.5, 19.5, 60.5, 16], // 벽면 5가지 권리 안내 현판
    "ip-bookshelf": [0, 15, 14.5, 80], // 왼쪽 책장 (교과서 핵심 정리)
    "ip-desk": [15, 67, 68.5, 33], // 심사대 책상 (미션 2)
    "ip-door": [83.5, 15.5, 16.5, 65], // 오른쪽 나무 문 → 1구역
  },
  // ZONE 03 · 3구역 KIPRIS 조사실과 금고
  room_right: {
    "door-glass-back": [1, 23, 18, 54], // 왼쪽 청록 유리문 → 1구역
    "stage3-materials": [19.5, 28, 15.5, 50.5], // 신소재 보관함 (서랍 퀴즈)
    "kipris-terminal": [35.5, 24, 27, 28], // KIPRIS 검색 화면 (미션 3)
    "invention-notebook": [40, 58, 6.5, 7.5], // 책상 위 발명 노트
    "vault-door": [63.5, 27, 21, 50], // 보안 금고
    "door-stripe": [86.2, 24, 13, 53], // 오른쪽 줄무늬 철문 → 4구역
  },
  // ZONE 04 · 4구역 시제품 제작소
  room_stage2: {
    "door-stripe-back": [2.5, 24, 13, 54], // 왼쪽 줄무늬 철문 → 3구역
    "assembly-bench": [16.5, 28, 40, 40], // 시제품 조립대 (미션 4)
    "filing-terminal": [57, 31, 14, 49], // 특허 전자출원 단말기 (미션 5)
  },
};
