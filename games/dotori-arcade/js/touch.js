// 터치 화면(휴대폰·태블릿) 조작: 화면 양옆에 플레이어별 버튼을 띄운다.
// 버튼은 키보드와 똑같은 키 코드를 DA.key로 보낸다. (1P 왼쪽, 2P 오른쪽, 3P는 오른쪽 아래)
(function () {
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const forced = /[?&]touch=1/.test(location.search);
  let left = null, right = null, rotate = null, sig = '';

  function build() {
    if (left) return;
    left = document.createElement('div'); left.id = 'tleft'; left.className = 'trail';
    right = document.createElement('div'); right.id = 'tright'; right.className = 'trail';
    rotate = document.createElement('div'); rotate.id = 'trotate';
    rotate.innerHTML = '<div><b>📱↻</b>휴대폰을 <u>가로로</u> 돌려 주세요!<small>가로 화면에서 양옆에 조작 버튼이 나와요.</small></div>';
    document.body.append(left, right, rotate);
    document.body.classList.add('touch');
    [left, right].forEach((r) => {
      r.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('[data-code]');
        if (!b) return;
        e.preventDefault();
        b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
        if (b.dataset.code === 'Escape' && !DA.inGame) return;
        DA.key({ code: b.dataset.code, repeat: false });
      });
      r.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  function turnOn() {
    if (DA.touchOn) return;
    DA.touchOn = true; build(); DA.fit(); sig = ''; tick();
  }

  // 한 플레이어 버튼 묶음: 위에 가운데 키(결정), 아래에 왼쪽·오른쪽 키
  const pad = (p, n, small) => {
    const codes = DA.KEYMAPS[n][p], lab = codes.map(DA.keyLabel);
    const b = (c, cls) => `<button class="tb ${cls}" data-code="${codes[c]}">${lab[c]}</button>`;
    return `<div class="tpad${small ? ' small' : ''}" style="--pc:${DA.PCOLORS[p]}"><span class="ttag">${p + 1}P</span>
      ${b(1, 'mid')}<div class="trow">${b(0, 'l')}${b(2, 'r')}</div></div>`;
  };

  function tick() {
    if (!DA.touchOn) return;
    // 버튼으로 조작하는 화면(캐릭터 선택·룰렛·준비·게임)에서만 버튼을 보인다. 메뉴는 화면을 직접 누른다.
    const playing = !!(DA.handler || DA.inGame);
    const menu = !playing && !!DA.onRaw;
    const n = DA.nPlayers || 1;
    const mode = playing ? 'play' : menu ? 'menu' : sig.split(':')[0] || 'menu';
    const s = `${mode}:${n}:${DA.railW}:${DA.inGame ? 1 : 0}`;
    if (s === sig) return;
    sig = s;
    [left, right].forEach((r) => { r.style.width = DA.railW + 'px'; });
    if (mode !== 'play') { left.innerHTML = ''; right.innerHTML = ''; return; }
    if (n === 1) {
      // 혼자: 왼손 ← →, 오른손 ↑
      const c = DA.KEYMAPS[1][0];
      left.innerHTML = `<div class="tpad" style="--pc:${DA.PCOLORS[0]}"><span class="ttag">1P</span><div class="tcol"><button class="tb l" data-code="${c[0]}">←</button><button class="tb r" data-code="${c[2]}">→</button></div></div>`;
      right.innerHTML = `<div class="tpad" style="--pc:${DA.PCOLORS[0]}"><span class="ttag">1P</span><button class="tb mid big" data-code="${c[1]}">↑</button></div>`;
    } else {
      left.innerHTML = pad(0, n, false);
      right.innerHTML = n === 2 ? pad(1, n, false) : pad(1, n, true) + pad(2, n, true);
    }
    if (DA.inGame) left.insertAdjacentHTML('beforeend', '<button class="tb tpause" data-code="Escape">⏸</button>');
  }

  // 화면 직접 누르기: 누른 곳(보기 카드, 구멍, 프라이팬 등) 안에 키 표시가 하나 있으면 그 키를 누른 것으로 친다
  const BADGE = '.hk, .kc, .k';
  function codeOfLabel(label) {
    const n = DA.nPlayers || 1, maps = DA.KEYMAPS[n] || [];
    for (const m of maps) for (const c of m) if (DA.keyLabel(c) === label) return c;
    return null;
  }
  function badgeAt(t) {
    let el = t;
    for (let up = 0; el && up < 6 && el.id !== 'screen'; up++, el = el.parentElement) {
      if (el.matches && el.matches(BADGE)) return el;
      const bs = el.querySelectorAll ? el.querySelectorAll(BADGE) : [];
      if (bs.length === 1) return bs[0];
      if (bs.length > 1) return null;
    }
    return null;
  }
  function stageTap(e) {
    if (!(DA.handler || DA.inGame) || DA.paused || DA.asking) return;
    if (e.target.closest('button, .btn, [data-home], #overlay, #volpanel')) return;
    const b = badgeAt(e.target);
    const code = b && codeOfLabel(b.textContent.trim());
    if (!code) return;
    e.preventDefault();
    const box = b.closest('.opt, .hole, .rkpan') || b;
    box.classList.remove('thit'); void box.offsetWidth; box.classList.add('thit');
    DA.key({ code, repeat: false });
  }
  window.addEventListener('DOMContentLoaded', () => DA.$('#stage').addEventListener('pointerdown', (e) => { if (DA.touchOn || e.pointerType === 'touch') stageTap(e); }));

  if (coarse || forced) window.addEventListener('DOMContentLoaded', turnOn);
  window.addEventListener('touchstart', turnOn, { once: true, passive: true });
  setInterval(tick, 150);
  DA.onFit = () => { sig = ''; };
})();
