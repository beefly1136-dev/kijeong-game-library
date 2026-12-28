/* 게임의 첫 화면(main.js)을 대신한다. 방 번호와 이름은 로비에서 이미 받았으므로 바로 들어간다. */
(function () {
  'use strict';
  const up = m => parent.postMessage(Object.assign({ mc: 1 }, m), '*'), H = window.HUB;
  /* 전체 화면은 로비가 켠다. 지원하지 않는 기기와 혼자 체험하기 속 학생 화면에는 단추를 숨긴다. */
  const hub = H && parent.Hub; App.acts.full = () => hub && hub.full();
  if (!hub || !hub.canFull) document.head.appendChild(document.createElement('style')).textContent = '[data-a=full]{display:none!important}';
  window.Main = { home: msg => { if (H) up({ t: 'home', msg: msg || '' }); } };
  if (!H) { if (parent !== window) Player.join('', '나', true); return; }
  App.acts.leave = () => {
    const G = Host.state(), mid = G && !['lobby', 'final'].includes(G.phase); if (!mid) return up({ t: 'exit' });
    App.sheet('<h1>게임을 멈출까요?</h1><p>게임을 고르는 화면으로 돌아갑니다. 같은 게임을 다시 고르면 이어서 할 수 있습니다.</p><button class="go" data-a="close">계속하기</button><button data-a="hubexit">게임 고르러 가기</button>');
  };
  App.acts.hubexit = () => up({ t: 'exit' });
  /* 배경음악은 진행 화면에서만 나온다. 학생 기기 서른 대가 함께 울리지 않게 한다. */
  if (H.role !== 'student') { const s = document.createElement('script'), id = window.DPC || (location.pathname.match(/games\/([a-z-]+)\/[^/]*$/) || [])[1]; s.src = new URL('music.js', document.currentScript.src).href; s.onload = () => Music.start(id, () => !window.Sound || !Sound.isOn || Sound.isOn()); document.head.append(s); }
  if (H.role === 'student') return void Player.join(H.room, H.name);
  if (H.role === 'solo') return void Host.open(null, true);
  const sv = Host.saved(), keep = H.resume && sv && sv.room === H.room;
  if (!keep) App.LS.del('host');
  Promise.resolve(Host.open(keep ? sv : null)).then(() => up({ t: 'ready' }));
  let was = ''; setInterval(() => { const G = Host.state(); if (!G || G.phase === was) return; was = G.phase; up({ t: 'phase', p: was }); }, 400);
})();
