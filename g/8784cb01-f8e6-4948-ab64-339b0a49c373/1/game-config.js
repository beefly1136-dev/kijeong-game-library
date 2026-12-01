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
    blackboard: [35, 26, 28, 28], // 칠판 (미션 1)
    blueprint: [20, 75, 61, 18], // 바닥 작업대 설계 도면
    printer: [9.5, 41, 13, 19], // 3D 프린터
    drawers: [10, 60.5, 10.5, 22.5], // 서랍장 (3구역 안내)
    "drawers-right": [63, 59, 8, 14], // 오른쪽 서랍 (3구역 안내)
    doorlock: [80, 21, 15, 56], // 출입문 도어락 (최종 탈출)
  },
  // ZONE 02 · 2구역 지식재산권 심사실
  room_left: {
    "ip-boards": [20.5, 19.5, 60.5, 16], // 벽면 5가지 권리 안내 현판
    "ip-bookshelf": [0, 15, 14.5, 80], // 왼쪽 책장 (교과서 핵심 정리)
    "ip-desk": [15, 67, 68.5, 33], // 심사대 책상 (미션 2)
    "ip-door": [83.5, 15.5, 16.5, 65], // 실습실로 가는 문
  },
  // ZONE 03 · 3구역 KIPRIS 조사실과 금고
  room_right: {
    "stage3-materials": [4, 26.5, 25, 63], // 신소재 보관함 (서랍 퀴즈)
    "kipris-terminal": [31.5, 16, 32.5, 36], // KIPRIS 검색 화면 (미션 3)
    "invention-notebook": [36.5, 63, 8, 8.5], // 책상 위 발명 노트
    "vault-door": [68, 15, 26.5, 70], // 보안 금고
  },
  // ZONE 04 · 4구역 시제품 제작소
  room_stage2: {
    "assembly-bench": [5, 28, 45, 48], // 시제품 조립대 (미션 4)
    "filing-terminal": [53.5, 26, 16.5, 50], // 특허 전자출원 단말기 (미션 5)
  },
};
