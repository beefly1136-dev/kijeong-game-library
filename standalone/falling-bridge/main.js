/* 첫 화면 */
(function () {
  'use strict';
  const { $, params, esc, LS, SS, acts } = App, room = (params.get('room') || '').replace(/\D/g, '').slice(0, 4);
  function home(msg, r) {
    document.body.className = 'is-home'; const code = r || room, sv = !room && Host.saved();
    $('#app').innerHTML = `<main class="home"><div class="hb"></div><div class="hc"><h1>무너지는 다리</h1><p class="lead">말한 다리로 갈까, 다른 다리로 갈까</p>
      <form id="f">${room ? '' : `<label>방 번호<input id="fr" inputmode="numeric" maxlength="4" autocomplete="off" value="${esc(code)}"></label>`}<label>이름<input id="fn" maxlength="8" autocomplete="off" value="${esc(LS.get('name') || '')}"></label><button class="go">입장</button></form>
      <div class="foot"><p class="err" role="alert">${esc(msg || '')}</p>
      ${room ? '' : `<div class="t">${sv ? `<button data-a="resume">방 ${sv.room} 이어서 열기</button>` : ''}<button data-a="host">선생님: 새 방 열기</button><button data-a="solo">혼자 해 보기</button></div>`}</div></div></main>`;
    $('#f').onsubmit = e => { e.preventDefault(); const c = room || $('#fr').value.trim(), n = $('#fn').value.trim().replace(/\s+/g, ' ').slice(0, 8), er = t => { $('.err').textContent = t; }; if (!/^\d{4}$/.test(c)) return er('방 번호 4자리를 입력하세요.'); if (!n) return er('이름을 입력하세요.'); if (!Net.available()) return er('연결 기능을 불러오지 못했습니다. 새로고침해 주세요.'); Player.join(c, n); };
  }
  acts.host = () => Host.open(null); acts.resume = () => Host.open(Host.saved()); acts.solo = () => Host.open(null, true);
  window.Main = { home };
  /* FB_PREVIEW, FB_STUDENT: 기기 없이 보는 미리보기에서만 쓴다 */
  if (window.FB_PREVIEW) Host.open(null, true);
  else if ((params.has('local') || window.FB_STUDENT) && parent !== window) Player.join('', '나', true);
  else { const sv = Host.saved(), st = SS.get('stu'); if (!room && sv && SS.get('host') === sv.room) Host.open(sv); else if (st && (!room || room === st.room)) Player.join(st.room, st.name); else home(); }
})();
