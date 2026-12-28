/* 게임 안에서 가장 먼저 실행된다. 로비가 iframe의 이름(window.name)에 적어 준 역할을 읽는다.
   role: host(진행 화면), student(학생 기기), solo(혼자 체험하기). 없으면 혼자 체험하기 속 학생 화면이다. */
(function () {
  'use strict';
  let h = null; try { h = JSON.parse(window.name); } catch (_) {}
  if (!h || !h.role) { if (parent === window) location.replace(window.UP || '../../'); return; }
  window.HUB = h;
  const set = (k, v) => { try { localStorage.setItem(h.key + '.' + k, v); } catch (_) {} };
  if (h.role !== 'student') { set('voice', h.dub ? '1' : '0'); set('nodub', h.dub ? '0' : '1'); }
  else try { sessionStorage.setItem(h.key + '.tok', JSON.stringify(h.tok)); } catch (_) {}
})();
