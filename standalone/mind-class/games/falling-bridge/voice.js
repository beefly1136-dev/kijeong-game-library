/* 게임 설명 더빙: voice/00.mp3부터 설명 순서대로 튼다. 앞 화면에서만 나온다.
   녹음 파일이 없으면 브라우저의 한국어 음성으로 읽는다. */
(function () {
  'use strict';
  const LEAD = 450, cache = {}, src = i => `voice/${String(i).padStart(2, '0')}.mp3`;
  let on = true, cur = null, timer = 0, turn = 0;
  try { on = localStorage.getItem('fb.voice') !== '0'; } catch (_) {}
  const load = i => { if (!cache[i]) { const a = cache[i] = new Audio(); a.preload = 'auto'; a.src = src(i); a.onerror = () => { a.bad = true; }; } return cache[i]; };
  function read(t) { try { const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find(x => x.lang.startsWith('ko')); u.lang = 'ko-KR'; if (v) u.voice = v; speechSynthesis.speak(u); } catch (_) {} }
  function stop() { turn++; clearTimeout(timer); if (cur) { cur.pause(); cur = null; } try { speechSynthesis.cancel(); } catch (_) {} }
  function play(i, text, count) {
    stop(); if (!on || !Sound.isOn()) return;
    const my = turn, a = load(i); if (i + 1 < count) load(i + 1);
    timer = setTimeout(() => {
      if (a.bad) return read(text);
      cur = a; a.currentTime = 0;
      /* 누르기 전에 막힌 경우(NotAllowedError)와 멈춘 경우(AbortError)는 조용히 넘어간다 */
      a.play().catch(e => { if (my === turn && (a.bad || e.name === 'NotSupportedError')) read(text); });
    }, LEAD);
  }
  window.Voice = { play, stop, isOn: () => on, toggle() { on = !on; try { localStorage.setItem('fb.voice', on ? '1' : '0'); } catch (_) {} if (!on) stop(); return on; } };
})();
