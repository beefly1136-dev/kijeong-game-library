/* 사이트에 들어 있는 게임. 게임을 더하려면 build.py의 GAMES와 여기에 한 줄씩 넣는다.
   from: 원본 저장 이름의 앞글자(설정과 이어 하기 기록), min: 시작할 수 있는 인원 */
window.GAMES = [
  { id: 'two-keys', name: '두 개의 열쇠', line: '함께 돌릴까, 빼돌릴까', key: 'tk', min: 4, tone: '#F0BE7A' },
  { id: 'lie-vault', name: '거짓말 금고', line: '속이고, 의심하고, 빼앗아라', key: 'lv', min: 3, tone: '#BFE3FF' },
  { id: 'falling-bridge', name: '무너지는 다리', line: '말한 대로 건널까, 말까', key: 'fb', min: 4, tone: '#F2EA5A' }
];
