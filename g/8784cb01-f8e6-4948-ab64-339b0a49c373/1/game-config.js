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
 *    예를 들어 4구역 배경을 SVG 대신 WEBP로 만들었다면 아래 ROOM_IMAGES에 새 파일 이름을 적습니다.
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
    blackboard: [36.2, 29.5, 25.8, 26.5], // 칠판 (미션 1)
    blueprint: [17, 71, 66, 27], // 바닥 작업대 설계 도면
    printer: [7.5, 45.5, 12, 20], // 3D 프린터
    drawers: [11, 65.5, 9, 20], // 서랍장 (3구역 안내)
    "drawers-right": [65.5, 60.5, 6.5, 15], // 오른쪽 서랍 (3구역 안내)
    doorlock: [82.5, 33.5, 15.5, 50], // 출입문 도어락 (최종 탈출)
  },
  // ZONE 02 · 2구역 지식재산권 심사실
  room_left: {
    "ip-boards": [20, 18, 61, 18], // 벽면 5가지 권리 안내 현판
    "ip-bookshelf": [0, 15, 20, 80], // 왼쪽 책장 (교과서 핵심 정리)
    "ip-desk": [19.5, 66, 61, 33], // 심사대 책상 (미션 2)
    "ip-door": [82, 18, 17.5, 80], // 실습실로 가는 문
  },
  // ZONE 03 · 3구역 KIPRIS 조사실과 금고
  room_right: {
    "stage3-materials": [6, 30, 22, 52], // 신소재 보관함 (서랍 퀴즈)
    "kipris-terminal": [33.5, 14, 33, 40], // KIPRIS 검색 화면 (미션 3)
    "invention-notebook": [38, 59.8, 6.5, 11], // 책상 위 발명 노트
    "vault-door": [71, 18, 25.5, 64], // 보안 금고
  },
  // ZONE 04 · 4구역 시제품 제작소
  room_stage2: {
    "assembly-bench": [12.5, 22, 34, 55], // 시제품 조립대 (미션 4)
    "filing-terminal": [51.5, 26, 19, 42], // 특허 전자출원 단말기 (미션 5)
  },
};
