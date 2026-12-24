/* 설정 — 소리, 애니메이션 간소화, 캐릭터 변경, 저장 내보내기/가져오기, 초기화 */
(function () {
  'use strict';
  const BPF = window.BPF, ui = BPF.ui, I = BPF.Input;
  BPF.scenes.settings = {
    enter(p) { this.back = p.back || 'village'; this.pw = null; },
    exit() { ui.hideInput(); this.pw = null; this.dragVol = null; },
    update() { if (!ui.modal && !this.pw && I.key('Escape')) BPF.go(this.back); },
    // 교사용 관리자 모드: 비밀번호 확인
    openPw() {
      this.pw = { err: '' };
      ui.showInput(440, 330, 400, 64, '', { password: true, onEnter: () => this.checkPw() });
    },
    checkPw() {
      if (ui.inputValue() === BPF.ADMIN_PW) { ui.hideInput(); this.pw = null; BPF.adminOK = true; BPF.audio.sfx('ok'); BPF.go('admin', { back: 'settings', back2: this.back }); }
      else { this.pw.err = '비밀번호가 맞지 않아요.'; BPF.audio.sfx('bad'); document.getElementById('nameInput').value = ''; }
    },
    draw(ctx) {
      const d = BPF.save.data, S = d.settings;
      ui.bg(ctx, '#d9ccff', '#bfe0ff');
      const realModal = ui.modal; if (this.pw && !realModal) ui.modal = { block: true }; // 비밀번호 창이 떠 있으면 뒤 버튼 막기
      ui.panel(ctx, 240, 60, 800, 620, { title: '설정' });
      const toggle = (y, label, key, desc) => {
        ui.text(ctx, label, 300, y + 28, { size: 22, align: 'left' });
        ui.text(ctx, desc, 300, y + 56, { size: 14, align: 'left', color: '#7a6a99', weight: 'normal' });
        if (ui.button(ctx, 820, y + 6, 160, 52, S[key] ? '켜짐' : '꺼짐', { color: S[key] ? '#47c46b' : '#b8b0c8', size: 20 })) { S[key] = !S[key]; BPF.save.write('settings'); }
      };
      // 음량: 막대를 누르거나 끌어서 조절
      const vol = (y, label, key, on, flip) => {
        ui.text(ctx, label, 300, y + 26, { size: 22, align: 'left' });
        const bx = 430, bw = 340, by = y + 14, bh = 24, v = S[key] == null ? 0.7 : S[key];
        ui.round(ctx, bx, by, bw, bh, 12, '#e2d8f5', '#3a2a6b', 3);
        if (v > 0.02) ui.round(ctx, bx + 3, by + 3, Math.max(18, (bw - 6) * v), bh - 6, 9, on ? '#ff8fb8' : '#b8b0c8');
        ctx.beginPath(); ctx.arc(bx + bw * v, by + 12, 17, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#3a2a6b'; ctx.stroke();
        if (!ui.modal && I.pressedMouse && BPF.inRect(I.px, I.py, { x: bx - 20, y: by - 14, w: bw + 40, h: 52 })) this.dragVol = key;
        if (this.dragVol === key) {
          S[key] = BPF.clamp((I.mx - bx) / bw, 0, 1); S.mute = false; if (key === 'bgmVol') S.bgm = S[key] > 0;
          if (!I.mdown) { this.dragVol = null; I.consume(); BPF.save.write('settings'); if (key === 'sfxVol') BPF.audio.sfx('ok'); }
        }
        if (ui.button(ctx, 820, y, 160, 52, on ? '켜짐' : '꺼짐', { color: on ? '#47c46b' : '#b8b0c8', size: 20 })) { flip(); BPF.save.write('settings'); }
      };
      // 음소거(일시정지 메뉴의 소리 끄기)는 둘 다 꺼진 것으로 보여 주고, 하나를 켜면 그것만 켠다
      const sOn = !S.mute && S.sfxVol > 0, bOn = !S.mute && S.bgm && S.bgmVol > 0;
      vol(106, '효과음', 'sfxVol', sOn, () => { if (sOn) S.sfxVol = 0; else { if (S.mute) S.bgm = false; S.mute = false; S.sfxVol = S.sfxVol || 0.8; } });
      vol(178, '배경음', 'bgmVol', bOn, () => { if (bOn) S.bgm = false; else { if (S.mute) S.sfxVol = 0; S.mute = false; S.bgm = true; S.bgmVol = S.bgmVol || 0.7; } });
      toggle(250, '애니메이션 간소화', 'reduceMotion', '흔들림·반짝임을 줄여요 (어지러울 때)');
      ui.text(ctx, '플레이어 캐릭터', 300, 360, { size: 22, align: 'left' });
      BPF.drawImg(ctx, `face_${BPF.save.player}_idle`, 520, 326, 60, 60);
      if (ui.button(ctx, 820, 338, 160, 52, '변경', { color: '#3f8cff', size: 20 })) BPF.go('playerSelect', { back: 'settings' });
      ui.text(ctx, '저장 파일', 300, 440, { size: 22, align: 'left' });
      ui.text(ctx, '자동으로 저장돼요. 다른 컴퓨터로 옮길 때는 내보내기!', 300, 468, { size: 14, align: 'left', color: '#7a6a99', weight: 'normal' });
      if (ui.button(ctx, 640, 418, 160, 52, '내보내기', { color: '#ffb648', size: 19 })) BPF.save.export();
      if (ui.button(ctx, 820, 418, 160, 52, '가져오기', { color: '#ff9a4d', size: 19 })) BPF.save.import();
      if (BPF.save.lastError) ui.text(ctx, '⚠ 최근 저장 실패: 내보내기로 백업하세요', 300, 500, { size: 15, align: 'left', color: '#b03040' });
      ui.text(ctx, '처음부터', 300, 540, { size: 22, align: 'left' });
      if (ui.button(ctx, 820, 516, 160, 52, '초기화', { color: '#ff7a7a', size: 19 })) {
        ui.confirm('정말 초기화할까요?', '최고 기록·동물·마을이 모두 지워지고 되돌릴 수 없어요.', () => { BPF.save.reset(); BPF.save.write(); BPF.go('title'); });
      }
      if (ui.button(ctx, 300, 600, 200, 60, '🔒 교사용', { color: '#5a4a8b', size: 20 })) this.openPw();
      if (ui.button(ctx, 780, 600, 200, 60, '돌아가기', { color: '#8a7dff', size: 22, focus: true })) BPF.go(this.back);
      if (ui.modal && ui.modal.block) ui.modal = realModal;
      if (this.pw) {
        ctx.fillStyle = 'rgba(30,20,60,.6)'; ctx.fillRect(0, 0, BPF.W, BPF.H);
        ui.round(ctx, 400, 220, 480, 280, 24, '#fffaf0', '#3a2a6b', 5);
        ui.text(ctx, '🔒 교사용 관리자 모드', 640, 268, { size: 26, color: '#3a2a6b' });
        ui.text(ctx, '비밀번호를 입력하세요', 640, 306, { size: 16, color: '#7a6a99', weight: 'normal' });
        if (this.pw.err) ui.text(ctx, this.pw.err, 640, 412, { size: 16, color: '#b03040' });
        if (ui.button(ctx, 450, 430, 170, 54, '취소', { color: '#b8b0c8', size: 20 })) { ui.hideInput(); this.pw = null; }
        else if (ui.button(ctx, 660, 430, 170, 54, '확인', { color: '#3f8cff', size: 20, focus: true })) this.checkPw();
      }
      ui.drawModal(ctx, 1 / 60);
    }
  };
})();
