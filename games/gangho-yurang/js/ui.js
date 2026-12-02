'use strict';
// =====================================================================
//  강호유랑 — ui: 화면 (로딩 · 제목 · 문파 선택 · 조작 안내 · HUD · 컷인 · 결과 · 멈춤)
// =====================================================================
(function (G) {
  const { clamp, lerp } = G;
  const INK = '#16120e', RED = '#a3241a', PAPER = '#ece2c9';

  G.UI = class {
    constructor(game) { this.g = game; this.regions = []; this.time = 0; }
    get ctx() { return this.g.ctx; }
    region(x, y, w, h, fn) { this.regions.push({ x, y, w, h, fn }); }
    tap(x, y) {
      for (let i = this.regions.length - 1; i >= 0; i--) { const r = this.regions[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { r.fn(); return true; } }
      return false;
    }
    begin() { this.regions.length = 0; this.time++; }

    paperOverlay(a) { const c = this.ctx; c.fillStyle = `rgba(236,226,201,${a})`; c.fillRect(0, 0, G.W, G.H); }
    inkPanel(x, y, w, h, a = 0.9) {
      const c = this.ctx; c.save();
      c.fillStyle = `rgba(236,228,206,${a})`; c.fillRect(x, y, w, h);
      c.fillStyle = INK;
      for (const [yy, s] of [[y, 1], [y + h, 2]]) { G.brushBarPath(c, x - 10, yy - 4, w + 20, 8, s); c.fill(); }
      c.restore();
    }
    fullArt(name, x, y, h, alpha = 1, flip = false) {
      const im = G.img[name]; if (!im) return;
      const w = h * im.width / im.height, c = this.ctx;
      c.save(); c.globalAlpha *= alpha;
      if (flip) { c.translate(x + w / 2, y); c.scale(-1, 1); c.drawImage(im, -w / 2, 0, w, h); }
      else c.drawImage(im, x - w / 2, y, w, h);
      c.restore();
    }
    portrait(sect, cx, cy, r, grey = false) {
      const im = G.img[sect.img.portrait], c = this.ctx; if (!im) return;
      const f = sect.face || { cx: 0.5, cy: 0.38, r: 0.24 };
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
      c.fillStyle = '#e6dcc2'; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      c.drawImage(im, (f.cx - f.r) * im.width, (f.cy - f.r) * im.height, f.r * 2 * im.width, f.r * 2 * im.height, cx - r, cy - r, r * 2, r * 2);
      if (grey) { c.fillStyle = 'rgba(236,226,201,0.55)'; c.fillRect(cx - r, cy - r, r * 2, r * 2); }
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.arc(cx, cy, r + 3, -1.2, 4.7); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r + 9, 0.3, 2.2); c.stroke();
    }

    // ------------------------------------------------------------- 로딩
    drawLoading(p) {
      const c = this.ctx; c.setTransform(this.g.k, 0, 0, this.g.k, 0, 0);
      c.fillStyle = PAPER; c.fillRect(0, 0, G.W, G.H);
      G.text(c, '강호유랑', G.W / 2, G.H / 2 - 60, 140, INK);
      c.fillStyle = 'rgba(22,17,13,0.15)'; G.brushBarPath(c, G.W / 2 - 300, G.H / 2 + 60, 600, 16, 5); c.fill();
      c.fillStyle = INK; if (G.brushBarPath(c, G.W / 2 - 300, G.H / 2 + 60, 600 * p, 16, 5)) c.fill();
      G.text(c, '먹을 가는 중…', G.W / 2, G.H / 2 + 120, 34, 'rgba(22,17,13,0.7)');
    }

    // ------------------------------------------------------------- 제목
    drawTitle(menu) {
      const c = this.ctx, g = this.g;
      const bg = G.img.bg_title;
      if (bg) { const z = 1 + Math.sin(this.time * 0.003) * 0.012; c.drawImage(bg, (G.W - G.W * z) / 2, (G.H - G.H * z) / 2, G.W * z, G.H * z); }
      const gr = c.createLinearGradient(G.W * 0.45, 0, G.W, 0);
      gr.addColorStop(0, 'rgba(236,226,201,0)'); gr.addColorStop(0.35, 'rgba(236,226,201,0.78)'); gr.addColorStop(1, 'rgba(236,226,201,0.9)');
      c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      const cx = 1420;
      G.text(c, '강호유랑', cx, 250, 210, INK, { stroke: 'rgba(236,226,201,0.6)', strokeW: 10 });
      G.text(c, '江 湖 流 浪', cx, 372, 34, 'rgba(22,17,13,0.8)', { serif: true, weight: 700 });
      G.seal(c, cx + 320, 180, 78, '復讐', -0.08);
      G.text(c, '— 혈월야, 사부를 잃은 밤 —', cx, 430, 36, 'rgba(22,17,13,0.75)');
      menu.items.forEach((it, i) => {
        const y = 580 + i * 96, sel = i === menu.sel;
        if (sel) { c.fillStyle = 'rgba(22,17,13,0.92)'; G.brushBarPath(c, cx - 250, y - 36, 500, 72, 9 + i); c.fill(); }
        G.text(c, it.label, cx, y, 62, sel ? PAPER : (it.disabled ? 'rgba(22,17,13,0.35)' : INK));
        if (it.note) G.text(c, it.note, cx + 270, y + 4, 26, 'rgba(163,36,26,0.8)', { align: 'left' });
        this.region(cx - 260, y - 40, 520, 80, () => g.menuPick(i));
      });
      G.text(c, G.touchUI ? '눌러서 선택' : '↑·↓ 로 고르고 Z 또는 Enter 로 결정', cx, 1010, 28, 'rgba(22,17,13,0.65)', { serif: true });
      G.text(c, '검증판 v0.2 · 화산 대 종남', G.W - 24, G.H - 22, 22, 'rgba(22,17,13,0.45)', { serif: true, align: 'right' });
    }

    // ------------------------------------------------------------- 문파 선택
    drawSelect(sel) {
      const c = this.ctx, g = this.g, order = G.SECT_ORDER;
      this.paperOverlay(0.55);
      // 선택된 문파 전신
      const s1 = G.SECTS[order[sel.cur[0]]], s2 = G.SECTS[order[sel.cur[1]]];
      const showP2 = sel.mode === 'versus' || sel.step >= 1;
      this.fullArt(s1.img.full, 330, 90, 860, s1.locked ? 0.35 : 1);
      if (showP2) this.fullArt(s2.img.full, G.W - 330, 90, 860, s2.locked ? 0.35 : 1, true);
      G.text(c, sel.mode === 'run' ? '복수의 길에 오를 문파를 고르시오' : sel.mode === 'solo' ? ['나의 문파를 고르시오', '맞설 상대를 고르시오', 'CPU 실력을 고르시오'][sel.step] : '두 무인은 문파를 고르시오', G.W / 2, 92, 72, INK);
      // 정보 패널
      const wrap = (str, n) => { const out = []; let line = ''; for (const w of str.split(' ')) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; };
      const info = (s, x, align, who) => {
        const gx = align === 'left' ? x - 30 : x - 400;
        const gr = c.createLinearGradient(gx, 0, gx + 430, 0);
        gr.addColorStop(align === 'left' ? 0 : 1, 'rgba(236,228,206,0.92)'); gr.addColorStop(align === 'left' ? 1 : 0, 'rgba(236,228,206,0)');
        c.fillStyle = gr; c.fillRect(gx, 560, 430, 440);
        if (s.locked) { G.text(c, s.name, x, 660, 64, 'rgba(22,17,13,0.5)', { align }); G.text(c, '준비 중', x, 722, 38, RED, { align }); return; }
        G.text(c, who, x, 590, 30, RED, { align });
        G.text(c, s.name, x, 642, 66, INK, { align });
        G.text(c, s.title, x, 700, 38, 'rgba(22,17,13,0.75)', { align });
        wrap(s.desc, 17).forEach((ln, i) => G.text(c, ln, x, 752 + i * 34, 25, 'rgba(22,17,13,0.82)', { align, serif: true }));
        s.skills.forEach((k, i) => {
          const y = 876 + i * 42;
          G.text(c, k.name, x, y, 36, i === 2 ? RED : INK, { align });
          G.text(c, k.input, x + (align === 'left' ? 150 : -150), y + 2, 21, 'rgba(22,17,13,0.6)', { align, serif: true });
        });
      };
      info(s1, 600, 'left', sel.mode !== 'versus' ? '나' : '1P');
      if (showP2) info(s2, G.W - 600, 'right', sel.mode === 'solo' ? 'CPU' : '2P');
      // 문파 카드
      const cw = 150, gap = 26, total = order.length * cw + (order.length - 1) * gap, x0 = G.W / 2 - total / 2, cy = 360;
      order.forEach((k, i) => {
        const s = G.SECTS[k], cx = x0 + i * (cw + gap) + cw / 2;
        this.portrait(s, cx, cy, 64, !!s.locked);
        G.text(c, s.name, cx, cy + 100, 36, s.locked ? 'rgba(22,17,13,0.45)' : INK);
        if (s.locked) G.text(c, '준비 중', cx, cy + 134, 22, 'rgba(163,36,26,0.7)', { serif: true });
        const mark = (who, col, dy) => { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, 82 + dy, 0, Math.PI * 2); c.stroke(); G.text(c, who, cx, cy - 98 - dy, 30, col); };
        if (sel.cur[0] === i && (sel.mode === 'versus' || sel.step === 0)) mark(sel.mode !== 'versus' ? '나' : '1P', RED, 0);
        if (sel.cur[1] === i && (sel.mode === 'versus' || sel.step === 1)) mark(sel.mode === 'solo' ? 'CPU' : '2P', '#2b3a52', 10);
        this.region(cx - 80, cy - 90, 160, 240, () => g.selectTap(i));
      });
      // 확정 표시
      if (sel.mode === 'versus') {
        sel.ready.forEach((r, i) => { if (r) G.seal(c, i === 0 ? 560 : G.W - 560, 200, 90, '決', i ? 0.08 : -0.08); });
      } else if (sel.step >= 1) G.seal(c, 560, 200, 90, '決', -0.08);
      if (sel.mode === 'solo' && sel.step === 2) {
        this.inkPanel(G.W / 2 - 330, 520, 660, 230, 0.95);
        G.AI_LEVELS.forEach((lv, i) => {
          const x = G.W / 2 - 200 + i * 200, on = sel.level === i;
          if (on) { c.fillStyle = INK; G.brushBarPath(c, x - 70, 600, 140, 80, 20 + i); c.fill(); }
          G.text(c, lv.name, x, 640, 64, on ? PAPER : INK);
          this.region(x - 80, 590, 160, 100, () => g.selectLevel(i));
        });
        G.text(c, 'CPU 실력', G.W / 2, 560, 34, RED);
        G.text(c, '결정하면 비무가 시작된다', G.W / 2, 722, 26, 'rgba(22,17,13,0.6)', { serif: true });
      }
      const hint = G.touchUI ? '' : (sel.mode !== 'versus' ? '←·→ 고르기 · Z 결정 · X 뒤로' : '1P: A·D · F 결정    2P: ←·→ · , 결정    Esc 뒤로');
      if (hint) G.text(c, hint, G.W / 2, 1035, 28, 'rgba(22,17,13,0.6)', { serif: true });
      if (G.touchUI) this.touchButtons([['결정', () => g.selectConfirm(0)], ['뒤로', () => g.back()]]);
    }
    touchButtons(list) {
      const c = this.ctx;
      list.forEach(([label, fn], i) => {
        const x = G.W - 260 - i * 250, y = 960;
        c.fillStyle = i === 0 ? INK : 'rgba(22,17,13,0.55)'; G.brushBarPath(c, x, y, 220, 80, 30 + i); c.fill();
        G.text(c, label, x + 110, y + 42, 48, PAPER);
        this.region(x, y - 10, 220, 100, fn);
      });
    }

    // ------------------------------------------------------------- 조작 안내
    drawControls() {
      const c = this.ctx, g = this.g;
      this.paperOverlay(0.8);
      G.text(c, '조작 안내', G.W / 2, 90, 90, INK);
      const col = (x, title, rows) => {
        G.text(c, title, x, 200, 50, RED);
        rows.forEach(([a, b], i) => { G.text(c, a, x - 20, 270 + i * 54, 34, INK, { align: 'right' }); G.text(c, b, x + 20, 272 + i * 54, 28, 'rgba(22,17,13,0.8)', { align: 'left', serif: true, weight: 600 }); });
      };
      if (G.touchUI) {
        col(G.W / 2, '모바일 (1인)', [['왼쪽 화면', '끌어서 이동 · 위로 끌면 도약'], ['막기', '막기 버튼 누르고 있기 · 아래로 끌면 하단 막기'], ['공격', '중단 · 위로 끌며 누르면 상단(띄우기) · 아래로 끌면 하단 · 맞히며 연타하면 3연계'], ['초식', '앞으로 끌고 누르면 둘째 초식'], ['경공 / 필살', '빠르게 내딛기 / 내공이 가득 차면 빛남']]);
      } else {
        col(460, '홀로 비무 (1인)', [['← · →', '이동 · 앞 두 번은 경공'], ['↑', '도약 · 공중에서 한 번 더'], ['Z (맞히며 연타)', '중단 베기 → 가로베기 → 3연계 마무리'], ['↑ + Z', '상단 올려베기 · 맞으면 뜸 (서서 막아야 함)'], ['↓ + Z', '하단 쓸어베기 (앉아 막아야 함)'], ['X · 앞 + X', '초식 · 둘째 초식'], ['C · ↓ + C', '막기 · 하단 막기'], ['Z + X', '필살 (내공 가득)']]);
        col(1380, '둘이서 비무 (2인)', [['1P', 'A·D 이동 · W 도약 · S 아래'], ['', 'F 공격 · G 초식 · H 막기'], ['', 'F + G 필살'], ['2P', '←·→ 이동 · ↑ 도약 · ↓ 아래'], ['', ', 공격 · . 초식 · / 막기'], ['', ', + . 필살'], ['공통', '위+공격 상단(띄우기) · 아래+공격 하단 · 연타 3연계'], ['멈춤 · 소리', 'Esc · M']]);
      }
      this.inkPanel(260, 760, G.W - 520, 200, 0.6);
      G.text(c, '전투 요령', G.W / 2, 800, 40, RED);
      ['상단은 서서, 하단은 앉아서(↓) 막는다. 중단은 어느 쪽으로도 막힌다.', '상대가 기술을 내기 직전에 맞히면 「반격」으로 피해가 커진다.', '내공은 때리고 맞고 막을 때 차오른다. 가득 차면 두 버튼을 함께 눌러 필살.']
        .forEach((t, i) => G.text(c, t, G.W / 2, 850 + i * 38, 26, INK, { serif: true }));
      G.text(c, G.touchUI ? '화면을 눌러 돌아가기' : 'Esc · Enter 로 돌아가기', G.W / 2, 1030, 28, 'rgba(22,17,13,0.6)', { serif: true });
      this.region(0, 0, G.W, G.H, () => g.back());
    }

    // ------------------------------------------------------------- HUD
    drawHUD() {
      const c = this.ctx, g = this.g;
      g.fighters.forEach((f, i) => {
        const left = i === 0, s = f.sect;
        this.portrait(s, left ? 108 : G.W - 108, 104, 72);
        const len = 660, x0 = left ? 204 : G.W - 204 - len, y = 56;
        const bar = (w, fill, seed, h = 30, yy = y) => { if (w < 2) return; const x = left ? x0 : x0 + len - w; if (G.brushBarPath(c, x, yy, w, h, seed)) { c.fillStyle = fill; c.fill(); } };
        bar(len, 'rgba(22,17,13,0.14)', 3 + i);
        bar(len * clamp(f.lagHp / f.hpMax, 0, 1), 'rgba(163,36,26,0.75)', 3 + i);
        const hw = len * clamp(f.hp / f.hpMax, 0, 1), stroke = G.img.tex_stroke_thick_01;
        if (stroke && hw > 2) {
          const x = left ? x0 : x0 + len - hw;
          c.save(); G.brushBarPath(c, x, y - 2, hw, 34, 3 + i); c.clip();
          c.save(); if (!left) { c.translate(x0 * 2 + len, 0); c.scale(-1, 1); } c.drawImage(stroke, x0 - 30, y - 22, len + 60, 78); c.restore();
          c.fillStyle = 'rgba(22,17,13,0.82)'; c.fillRect(x, y - 2, hw, 34); c.restore();
        } else bar(hw, G.pattern(c, G.tex.ink), 3 + i);
        // 내공
        const ql = 440, qx = left ? x0 : x0 + len - ql, qy = 100;
        c.fillStyle = 'rgba(22,17,13,0.12)'; G.brushBarPath(c, qx, qy, ql, 15, 8 + i); c.fill();
        const qw = ql * f.qi / 100;
        if (qw > 2) {
          const full = f.qi >= 100, pulse = full ? 0.75 + 0.25 * Math.sin(this.time * 0.25) : 0.85;
          G.brushBarPath(c, left ? qx : qx + ql - qw, qy, qw, 15, 8 + i); c.fillStyle = `rgba(163,36,26,${pulse})`; c.fill();
          if (full) G.seal(c, left ? qx + ql + 30 : qx - 30, qy + 8, 40, '必', 0, pulse);
        }
        G.text(c, f.name + (g.mode === 'solo' && i === 1 ? ' (CPU)' : ''), left ? x0 : x0 + len, 160, 44, INK, { align: left ? 'left' : 'right', stroke: 'rgba(236,226,204,0.8)', strokeW: 6 });
        for (let w = 0; w < 2; w++) {
          const sx = left ? x0 + len - 20 - w * 34 : x0 + 20 + w * 34;
          if (g.wins[i] > w) G.seal(c, sx, 160, 26, '勝', 0); else { c.strokeStyle = 'rgba(163,36,26,0.45)'; c.lineWidth = 2; c.strokeRect(sx - 12, 148, 24, 24); }
        }
      });
      // 엔소 타이머
      c.strokeStyle = 'rgba(22,17,13,0.88)'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.arc(G.W / 2, 92, 58, -1.2, 4.75); c.stroke();
      G.text(c, String(Math.ceil(g.timer / 60)), G.W / 2, 96, 78, INK);
      G.text(c, `제${g.round}합`, G.W / 2, 178, 32, 'rgba(22,17,13,0.75)');
    }
    drawBanner(b) {
      if (!b) return;
      const c = this.ctx, t = b.t; let a = Math.min(1, t / 8); if (t > b.dur - 15) a = Math.max(0, (b.dur - t) / 15);
      const sc = 1 + Math.max(0, 1 - t / 10) * 0.35;
      c.save(); c.globalAlpha = a;
      const gr = c.createLinearGradient(0, 0, G.W, 0);
      gr.addColorStop(0, 'rgba(236,226,201,0)'); gr.addColorStop(0.5, 'rgba(236,226,201,0.82)'); gr.addColorStop(1, 'rgba(236,226,201,0)');
      c.fillStyle = gr; c.fillRect(0, G.H / 2 - 230, G.W, b.sub ? 290 : 230);
      c.translate(G.W / 2, G.H / 2 - 120); c.scale(sc, sc);
      G.text(c, b.main, 0, 0, b.serif ? 150 : 180, b.col || INK, { serif: b.serif, weight: b.serif ? 900 : '' });
      if (b.sub) G.text(c, b.sub, 0, 115, 52, 'rgba(22,17,13,0.85)');
      c.restore();
    }

    // ------------------------------------------------------------- 필살 컷인
    drawCutin(ci) {
      const c = this.ctx, f = ci.f, t = ci.t, dur = ci.dur, left = f === this.g.fighters[0];
      const inT = G.ease.out(clamp(t / 12, 0, 1)), outT = t > dur - 10 ? G.ease.in((t - (dur - 10)) / 10) : 0;
      c.save();
      c.fillStyle = `rgba(20,16,12,${0.45 * (1 - outT)})`; c.fillRect(0, 0, G.W, G.H);
      const cy = G.H / 2, bh = 460 * (1 - outT) * inT, slant = 90;
      c.beginPath(); c.moveTo(0, cy - bh / 2 + slant); c.lineTo(G.W, cy - bh / 2 - slant); c.lineTo(G.W, cy + bh / 2 - slant); c.lineTo(0, cy + bh / 2 + slant); c.closePath();
      c.save(); c.clip();
      c.fillStyle = PAPER; c.fillRect(0, 0, G.W, G.H);
      c.fillStyle = c.createPattern(G.tex.grain, 'repeat'); c.globalAlpha = 0.5; c.fillRect(0, 0, G.W, G.H); c.globalAlpha = 1;
      const im = G.img[f.sect.img.cutin];
      if (im) {
        const h = 620, w = h * im.width / im.height, drift = t * 1.2 * (left ? 1 : -1);
        const x = left ? lerp(-w, 120, inT) + drift : lerp(G.W, G.W - w - 120, inT) + drift;
        c.save(); if (!left) { c.translate(x + w / 2, 0); c.scale(-1, 1); c.translate(-(x + w / 2), 0); }
        c.drawImage(im, x, cy - h / 2 + 20, w, h); c.restore();
      }
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 10;
      c.beginPath(); c.moveTo(0, cy - bh / 2 + slant); c.lineTo(G.W, cy - bh / 2 - slant); c.stroke();
      c.beginPath(); c.moveTo(0, cy + bh / 2 + slant); c.lineTo(G.W, cy + bh / 2 - slant); c.stroke();
      c.strokeStyle = RED; c.lineWidth = 4; c.beginPath(); c.moveTo(0, cy + bh / 2 + slant + 16); c.lineTo(G.W, cy + bh / 2 - slant + 16); c.stroke();
      const tx = left ? G.W - 420 : 420, ta = clamp((t - 8) / 10, 0, 1) * (1 - outT);
      c.globalAlpha = ta;
      G.text(c, f.move ? f.move.name : '', tx, cy - 10, 150, INK, { stroke: 'rgba(236,226,204,0.9)', strokeW: 12 });
      G.text(c, '필살 초식', tx, cy + 92, 40, RED);
      G.seal(c, tx + (left ? 230 : -230), cy - 90, 80, f.sect.seal, 0.1);
      c.restore();
    }

    // ------------------------------------------------------------- 멈춤 · 결과
    drawPause(menu) {
      const c = this.ctx, g = this.g;
      this.paperOverlay(0.82);
      G.text(c, '멈춤', G.W / 2, 330, 160, INK);
      menu.items.forEach((it, i) => {
        const y = 540 + i * 96, sel = i === menu.sel;
        if (sel) { c.fillStyle = INK; G.brushBarPath(c, G.W / 2 - 230, y - 34, 460, 68, 40 + i); c.fill(); }
        G.text(c, it.label, G.W / 2, y, 58, sel ? PAPER : INK);
        this.region(G.W / 2 - 240, y - 40, 480, 80, () => g.menuPick(i));
      });
    }
    drawResult(menu, winner, a) {
      const c = this.ctx, g = this.g;
      c.save(); c.globalAlpha = a;
      this.paperOverlay(0.78);
      const left = winner === g.fighters[0];
      this.fullArt(winner.sect.img.full, left ? 420 : G.W - 420, 60, 980, 1, !left);
      const tx = left ? 1250 : 670;
      G.seal(c, tx, 250, 170, '勝', -0.08);
      G.text(c, winner.name, tx, 440, 80, INK);
      G.text(c, '비무에서 이기다', tx, 520, 56, 'rgba(22,17,13,0.85)');
      menu.items.forEach((it, i) => {
        const y = 660 + i * 90, sel = i === menu.sel;
        if (sel) { c.fillStyle = INK; G.brushBarPath(c, tx - 220, y - 32, 440, 64, 50 + i); c.fill(); }
        G.text(c, it.label, tx, y, 52, sel ? PAPER : INK);
        this.region(tx - 230, y - 38, 460, 76, () => g.menuPick(i));
      });
      c.restore();
    }
    drawRotate() {
      const c = this.ctx; c.setTransform(this.g.k, 0, 0, this.g.k, 0, 0);
      c.fillStyle = PAPER; c.fillRect(0, 0, G.W, G.H);
      G.text(c, '기기를 가로로 돌려 주세요', G.W / 2, G.H / 2, 90, INK);
    }
  };
})(window.G);
