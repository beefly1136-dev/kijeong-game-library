/* 사이트에 들어 있는 게임. 고르는 화면에 이 차례로 나온다.
   from: 원본 저장 이름의 앞글자(설정과 이어 하기 기록), min: 시작할 수 있는 인원 */
window.GAMES = [
  { id: 'two-keys', name: '두 개의 열쇠', line: '함께 돌릴까, 빼돌릴까', key: 'tk', min: 4, tone: '#F0BE7A' },
  { id: 'lie-vault', name: '거짓말 금고', line: '보석일까, 함정일까', key: 'lv', min: 2, tone: '#BFE3FF' },
  { id: 'falling-bridge', name: '무너지는 다리', line: '말한 대로 건널까, 말까', key: 'fb', min: 4, tone: '#F2EA5A' },
  { id: 'deep-limit', name: '한계 수심', line: '올라갈까, 더 내려갈까', key: 'dl', min: 4, tone: '#FF9E4A' }
];
