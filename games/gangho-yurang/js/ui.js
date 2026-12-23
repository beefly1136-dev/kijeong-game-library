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
    fullArt(name, x, y, h, alpha = 1, flip = false, dye = null) {
      const im = dye ? G.dyedArt(name, dye) : G.img[name]; if (!im) return;
      const w = h * im.width / im.height, c = this.ctx;
      c.save(); c.globalAlpha *= alpha;
      if (flip) { c.translate(x, y); c.scale(-1, 1); c.drawImage(im, -w / 2, 0, w, h); } // 가운데 기준으로 뒤집기
      else c.drawImage(im, x - w / 2, y, w, h);
      c.restore();
    }
    portrait(sect, cx, cy, r, grey = false, sal = false, flip = false) {
      const salIm = sal && sect.img.sal && G.img[sect.img.sal];
      const im = salIm || G.img[sect.img.portrait], c = this.ctx; if (!im) return;
      const f = (salIm ? sect.salFace : sect.face) || { cx: 0.5, cy: 0.38, r: 0.24 };
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
      c.fillStyle = '#e6dcc2'; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      const side = f.r * 2 * im.width; // 정사각형으로 잘라야 세로로 긴 그림도 얼굴이 찌그러지지 않는다
      flip = flip && !f.l; // 그림이 이미 왼쪽을 보면 뒤집지 않는다
      if (flip) { c.save(); c.translate(cx * 2, 0); c.scale(-1, 1); }
      c.drawImage(im, f.cx * im.width - side / 2, f.cy * im.height - side / 2, side, side, cx - r, cy - r, r * 2, r * 2);
      if (flip) c.restore();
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

    // 판에 쓸 그림을 받는 동안 (보통 한순간)
    drawAssetWait(t, fighters) {
      const c = this.ctx;
      c.fillStyle = PAPER; c.fillRect(0, 0, G.W, G.H);
      if (fighters && fighters.length === 2) {
        this.fullArt(fighters[0].sect.img.full, 430, 120, 860, 0.9);
        this.fullArt(fighters[1].sect.img.full, G.W - 430, 120, 860, 0.9, true);
      }
      G.text(c, '對', G.W / 2, G.H / 2 - 40, 200, RED);
      const n = 3, a = (t / 12) % n;
      for (let i = 0; i < n; i++) { c.fillStyle = `rgba(22,17,13,${0.25 + 0.6 * (Math.abs(i - a) < 0.5 ? 1 : 0)})`; c.beginPath(); c.arc(G.W / 2 + (i - 1) * 46, G.H / 2 + 120, 11, 0, Math.PI * 2); c.fill(); }
      G.text(c, '먹을 가는 중…', G.W / 2, G.H / 2 + 190, 40, 'rgba(22,17,13,0.75)');
    }

    // ------------------------------------------------------------- 제목
    drawTitle(menu) {
      const c = this.ctx, g = this.g;
      const bg = G.img.bg_title;
      if (bg) { const z = 1 + Math.sin(this.time * 0.003) * 0.012; c.drawImage(bg, (G.W - G.W * z) / 2, (G.H - G.H * z) / 2, G.W * z, G.H * z); }
      const gr = c.createLinearGradient(G.W * 0.45, 0, G.W, 0);
      gr.addColorStop(0, 'rgba(236,226,201,0)'); gr.addColorStop(0.3, 'rgba(236,226,201,0.6)'); gr.addColorStop(1, 'rgba(236,226,201,0.74)'); // 썸네일 그림의 핏빛 달과 노인이 메뉴 뒤로 비치도록 옅게
      c.fillStyle = gr; c.fillRect(0, 0, G.W, G.H);
      const cx = 1420;
      G.text(c, '강호유랑', cx, 250, 210, INK, { stroke: 'rgba(236,226,201,0.6)', strokeW: 10 });
      G.text(c, '江 湖 流 浪', cx, 372, 34, 'rgba(22,17,13,0.8)', { serif: true, weight: 700 });
      G.seal(c, cx + 320, 180, 78, '復讐', -0.08);
      G.text(c, '— 혈월야, 사부를 잃은 밤 —', cx, 430, 36, 'rgba(22,17,13,0.75)');
      const n = menu.items.length, y0 = n > 10 ? 492 : n > 5 ? 500 : 580, dy = n > 5 ? Math.min(70, (n > 10 ? 496 : 430) / (n - 1)) : 96, fs = n > 10 ? 38 : n > 8 ? 44 : n > 5 ? 52 : 62, bh = n > 10 ? 44 : n > 8 ? 50 : n > 5 ? 60 : 72;
      menu.items.forEach((it, i) => {
        const y = y0 + i * dy, sel = i === menu.sel;
        if (sel) { c.fillStyle = 'rgba(22,17,13,0.92)'; G.brushBarPath(c, cx - 250, y - bh / 2, 500, bh, 9 + i); c.fill(); }
        G.text(c, it.label, cx, y, fs, sel ? PAPER : (it.disabled ? 'rgba(22,17,13,0.35)' : INK));
        if (it.note) G.text(c, it.note, cx + 265, y + 4, 26, 'rgba(163,36,26,0.85)', { align: 'left' });
        this.region(cx - 260, y - dy / 2, 520, dy, () => g.menuPick(i));
      });
      G.text(c, G.touchUI ? '눌러서 선택' : '↑·↓ 로 고르고 Z 또는 Enter 로 결정', cx, 1036, 28, 'rgba(22,17,13,0.65)', { serif: true });
      G.text(c, '검증판 v0.4', G.W - 24, G.H - 22, 22, 'rgba(22,17,13,0.45)', { serif: true, align: 'right' });
      // 전체 화면 버튼 (오른쪽 위)
      if (G.fs.show()) {
        const on = G.fs.on(), bx = G.W - 190, by = 36, bw = 160, bh = 58;
        c.fillStyle = 'rgba(22,17,13,0.85)'; G.brushBarPath(c, bx, by, bw, bh, 4); c.fill();
        const ix = bx + 30, iy = by + bh / 2; c.strokeStyle = PAPER; c.lineWidth = 4; c.beginPath();
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.moveTo(ix + sx * 13, iy + sy * 5); c.lineTo(ix + sx * 13, iy + sy * 13); c.lineTo(ix + sx * 5, iy + sy * 13); } // 네 모서리 꺾쇠
        c.stroke();
        G.text(c, on ? '창 화면' : '전체 화면', bx + 98, iy + 2, 26, PAPER, { serif: true, weight: 700 });
        this.region(bx - 10, by - 10, bw + 20, bh + 20, () => G.fs.toggle());
      }
    }

    // ------------------------------------------------------------- 문파 선택
    drawSelect(sel) {
      const c = this.ctx, g = this.g, order = sel.order || G.SECT_ORDER;
      this.paperOverlay(0.55);
      // 선택된 문파 전신
      const s1 = G.SECTS[order[sel.cur[0]]], s2 = G.SECTS[order[sel.cur[1]]];
      const soloish = sel.mode === 'solo' || sel.mode === 'practice';
      const showP2 = sel.mode === 'versus' || (soloish && sel.step === 1), runDiff = (sel.mode === 'run' && sel.step === 1) || (sel.mode === 'solo' && sel.step === 2);
      this.fullArt(s1.img.full, 330, 90, 860, s1.locked ? 0.35 : 1);
      if (showP2) this.fullArt(s2.img.full, G.W - 330, 90, 860, s2.locked ? 0.35 : 1, true);
      G.text(c, sel.mode === 'trial' ? '콤보 과제를 풀 문파를 고르시오' : sel.mode === 'story' ? '이야기를 따라갈 문파를 고르시오' : sel.mode === 'practice' ? ['나의 문파를 고르시오', '허수아비 문파를 고르시오'][sel.step] : sel.mode === 'run' ? ['복수의 길에 오를 문파를 고르시오', '복수행의 난이도를 고르시오'][sel.step] : sel.mode === 'solo' ? ['나의 문파를 고르시오', '맞설 상대를 고르시오', 'CPU 실력을 고르시오'][sel.step] : '두 무인은 문파를 고르시오', G.W / 2, 92, 72, INK);
      // 정보 패널
      const wrap = (str, n) => { const out = []; let line = ''; for (const w of str.split(' ')) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; };
      const info = (s, x, align, who) => {
        const gx = align === 'left' ? x - 30 : x - 400;
        const gr = c.createLinearGradient(gx, 0, gx + 430, 0);
        gr.addColorStop(align === 'left' ? 0 : 1, 'rgba(236,228,206,0.92)'); gr.addColorStop(align === 'left' ? 1 : 0, 'rgba(236,228,206,0)');
        c.fillStyle = gr; c.fillRect(gx, 560, 430, 440);
        if (s.locked) { G.text(c, s.boss ? '???' : s.name, x, 660, 64, 'rgba(22,17,13,0.5)', { align }); G.text(c, s.lockNote || '준비 중', x, 722, s.lockNote ? 32 : 38, RED, { align }); return; }
        G.text(c, who, x, 590, 30, RED, { align });
        G.text(c, s.name, x, 642, 66, INK, { align });
        G.text(c, s.title, x, 700, 38, 'rgba(22,17,13,0.75)', { align });
        wrap(s.desc, 17).forEach((ln, i) => G.text(c, ln, x, 752 + i * 34, 25, 'rgba(22,17,13,0.82)', { align, serif: true }));
        s.skills.forEach((k, i) => {
          const y = 876 + i * 42, icon = k.img && G.img[k.img], sg = align === 'left' ? 1 : -1, off = icon ? 48 : 0;
          if (icon) { const ix = align === 'left' ? x : x - 38; c.drawImage(icon, ix, y - 30, 38, 38); c.strokeStyle = 'rgba(22,17,13,0.6)'; c.lineWidth = 2; c.strokeRect(ix, y - 30, 38, 38); }
          G.text(c, k.name, x + sg * off, y, 36, i === 2 ? RED : INK, { align });
          G.text(c, k.input, x + sg * (150 + off), y + 2, 21, 'rgba(22,17,13,0.6)', { align, serif: true });
        });
      };
      if (!runDiff) info(s1, 600, 'left', sel.mode !== 'versus' ? '나' : '1P');
      if (showP2) info(s2, G.W - 600, 'right', sel.mode === 'solo' ? 'CPU' : sel.mode === 'practice' ? '허수아비' : '2P');
      if (sel.mode === 'story' && G.STORIES[s1.key] && !s1.locked) G.text(c, `「${G.STORIES[s1.key].title}」` + ((G.Records.get().stories || {})[s1.key] ? '  · 완료' : ''), 600, 545, 38, RED, { align: 'left' });
      if (sel.mode === 'trial' && !s1.locked) G.text(c, `과제 ${Math.min((G.Records.get().trials || {})[s1.key] || 0, 7)} / 7 완료`, 600, 545, 38, RED, { align: 'left' });
      // 문파 카드
      const many = order.length > 6, cw = many ? 128 : 150, gap = many ? 16 : 26, pr = many ? 56 : 64, total = order.length * cw + (order.length - 1) * gap, x0 = G.W / 2 - total / 2, cy = 360;
      // 카드 줄 뒤에 옅은 종이 띠 (전신 그림 위에서도 이름이 읽히게)
      { const bx = x0 - 40, bw = total + 80, gr = c.createLinearGradient(bx, 0, bx + bw, 0);
        gr.addColorStop(0, 'rgba(236,228,206,0)'); gr.addColorStop(0.06, 'rgba(236,228,206,0.82)'); gr.addColorStop(0.94, 'rgba(236,228,206,0.82)'); gr.addColorStop(1, 'rgba(236,228,206,0)');
        c.fillStyle = gr; c.fillRect(bx, cy - pr - 64, bw, pr + 64 + 152); }
      order.forEach((k, i) => {
        const s = G.SECTS[k], cx = x0 + i * (cw + gap) + cw / 2;
        this.portrait(s, cx, cy, pr, !!s.locked);
        G.text(c, s.locked && s.boss ? '???' : s.name, cx, cy + 100, many ? 31 : 36, s.locked ? 'rgba(22,17,13,0.45)' : INK);
        if (s.locked) G.text(c, s.boss ? '봉인' : '준비 중', cx, cy + 134, 22, 'rgba(163,36,26,0.7)', { serif: true });
        else if (s.boss) G.text(c, '원수', cx, cy + 134, 22, 'rgba(163,36,26,0.8)', { serif: true });
        const mark = (who, col, dy) => { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, pr + 18 + dy, 0, Math.PI * 2); c.stroke(); G.text(c, who, cx, cy - pr - 34 - dy, 30, col); };
        if (sel.cur[0] === i && (sel.mode === 'versus' || sel.step === 0)) mark(sel.mode !== 'versus' ? '나' : '1P', RED, 0);
        if (sel.cur[1] === i && (sel.mode === 'versus' || (soloish && sel.step === 1))) mark(sel.mode === 'solo' ? 'CPU' : sel.mode === 'practice' ? '허수' : '2P', '#2b3a52', 10);
        { const rw = Math.min(160, cw + gap); this.region(cx - rw / 2, cy - 90, rw, 240, () => g.selectTap(i)); }
      });
      // 확정 표시
      if (sel.mode === 'versus') {
        sel.ready.forEach((r, i) => { if (r) G.seal(c, i === 0 ? 560 : G.W - 560, 200, 90, '決', i ? 0.08 : -0.08); });
      } else if (sel.step >= 1) G.seal(c, 560, 200, 90, '決', -0.08);
      if (sel.mode === 'solo' && sel.step === 2) {
        // 두 무인 소개 대신 대진을 짧게 보여 준다
        G.text(c, `${s1.name}  對  ${s2.name}`, G.W / 2, 520, 56, INK, { stroke: 'rgba(236,228,206,0.9)', strokeW: 8 });
        c.translate(0, 70);
        this.inkPanel(G.W / 2 - 330, 520, 660, 230, 0.95);
        G.AI_LEVELS.slice(0, 3).forEach((lv, i) => {
          const x = G.W / 2 - 200 + i * 200, on = sel.level === i;
          if (on) { c.fillStyle = INK; G.brushBarPath(c, x - 70, 600, 140, 80, 20 + i); c.fill(); }
          G.text(c, lv.name, x, 640, 64, on ? PAPER : INK);
          this.region(x - 80, 660, 160, 100, () => g.selectLevel(i));
        });
        G.text(c, 'CPU 실력', G.W / 2, 560, 34, RED);
        G.text(c, '결정하면 비무가 시작된다', G.W / 2, 722, 26, 'rgba(22,17,13,0.6)', { serif: true });
        c.translate(0, -70);
        if (showP2 === false) this.fullArt(s2.img.full, G.W - 330, 90, 860, 1, true);
      }
      if (sel.mode === 'run' && sel.step === 1) {
        const D = G.RUN_DIFF, pw = 1120;
        c.translate(0, 60);
        this.inkPanel(G.W / 2 - pw / 2, 500, pw, 300, 0.96);
        G.text(c, '난이도', G.W / 2, 545, 34, RED);
        D.forEach((d, i) => {
          const x = G.W / 2 - pw / 2 + 140 + i * 280, on = sel.diff === i;
          if (on) { c.fillStyle = INK; G.brushBarPath(c, x - 115, 585, 230, 92, 20 + i); c.fill(); }
          G.text(c, d.name, x, 630, 60, on ? PAPER : i === 3 ? RED : INK);
          this.region(x - 125, 635, 250, 120, () => g.selectLevel(i));
        });
        const d = D[sel.diff];
        G.text(c, d.desc, G.W / 2, 722, 30, INK, { serif: true, weight: 600 });
        G.text(c, `CPU ${['약함', '보통', '강함', '매우 강함'][sel.diff]} · 적 체력 ×${d.hp} · 적 공격력 ×${d.atk}`, G.W / 2, 764, 25, 'rgba(22,17,13,0.65)', { serif: true });
        c.translate(0, -60);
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
    drawControls(onBack) {
      const c = this.ctx, g = this.g;
      this.paperOverlay(onBack ? 0.94 : 0.8);
      G.text(c, '조작 안내', G.W / 2, 90, 90, INK);
      const col = (x, title, rows) => {
        G.text(c, title, x, 200, 50, RED);
        const dy = rows.length > 9 ? 39 : 54, fa = rows.length > 9 ? 29 : 34, fb = rows.length > 9 ? 23 : 28;
        rows.forEach(([a, b], i) => { G.text(c, a, x - 20, 262 + i * dy, fa, INK, { align: 'right' }); G.text(c, b, x + 20, 264 + i * dy, fb, 'rgba(22,17,13,0.8)', { align: 'left', serif: true, weight: 600 }); });
      };
      if (G.touchUI) {
        col(G.W / 2, '모바일 (1인)', [['왼쪽 화면', '끌어서 이동 · 위로 끌면 도약'], ['막기', '막기 버튼 누르고 있기 · 아래로 끌면 하단 막기'], ['공격', '위로 끌며 누르면 상단(띄우기) · 아래로 끌면 하단 · 연타 마무리도 같은 방식'], ['초식', '앞으로 끌고 누르면 둘째 초식 · 내공 조금 씀'], ['경공 / 필살', '빠르게 내딛기 / 내공이 가득 차면 빛남'], ['막기 + 초식', '강화 초식 (내공 1칸)'], ['막는 중 공격 + 초식', '밀쳐내기 (내공 1칸)'], ['쓰러졌을 때', '뒤로 끌면 구르기 · 아래 늦게 · 위 빨리 일어나기'], ['멈춤', '화면 위쪽 가운데 ⏸ 단추']]);
      } else {
        col(460, '홀로 비무 (1인)', [['← · →', '이동 · 앞 두 번은 경공'], ['↑ · ↓', '도약(공중에서 한 번 더) · 앉기'], ['Z (맞히며 연타)', '중단 베기 → 가로베기 → 3연계 마무리'], ['↑ + Z', '상단 올려베기 · 맞으면 뜸 (서서 막아야 함)'], ['↓ + Z', '하단 쓸어베기 (앉아 막아야 함)'], ['연타 중 ↑/↓ + Z', '마무리가 띄우기 / 쓰러뜨리기로 바뀜'], ['X · 앞 + X', '초식 · 둘째 초식 (내공 조금 씀)'], ['↓↙← X · ↓↘→ X', '커맨드 초식 「정통」 피해 +10%'], ['C + X', '강화 초식 (내공 1칸 · 피해 ×1.3)'], ['막는 중 Z + X', '밀쳐내기 (내공 1칸)'], ['C · ↓ + C', '막기 · 하단 막기'], ['Z + X · ↓↘→↓↘→ X', '필살 (내공 3칸)'], ['쓰러졌을 때', '← 구르기 · ↓ 늦게 · ↑ 빨리 일어나기']]);
        col(1380, '둘이서 비무 (2인)', [['1P', 'A·D 이동 · W 도약 · S 아래'], ['', 'F 공격 · G 초식 · H 막기'], ['', 'F + G 필살 · H + G 강화 초식'], ['2P', '←·→ 이동 · ↑ 도약 · ↓ 아래'], ['', ', 공격 · . 초식 · / 막기'], ['', ', + . 필살 · / + . 강화 초식'], ['공통', '위+공격 상단 · 아래+공격 하단'], ['멈춤 · 소리', 'Esc · P · M · 위쪽 ⏸']]);
      }
      this.inkPanel(260, 760, G.W - 520, 200, 0.6);
      G.text(c, '전투 요령', G.W / 2, 800, 40, RED);
      ['상단은 서서, 하단은 앉아서 막는다. 막기만 계속하면 막기 기력이 차서 「막기 깨짐」.', '내공 세 칸: 강화 초식·밀쳐내기 1칸, 필살 3칸, 초식도 조금 쓴다. 날리는 초식은 내공 부족이면 못 쓰고 멀면 약하다.', '상대가 기술을 내기 직전에 맞히면 「반격」으로 피해가 커진다.']
        .forEach((t, i) => G.text(c, t, G.W / 2, 850 + i * 38, 26, INK, { serif: true }));
      G.text(c, G.touchUI ? '화면을 눌러 돌아가기' : 'Esc · Enter 로 돌아가기', G.W / 2, 1030, 28, 'rgba(22,17,13,0.6)', { serif: true });
      this.region(0, 0, G.W, G.H, onBack || (() => g.back()));
    }

    // ------------------------------------------------------------- 수련 과제
    drawTutorial(t, steps) {
      const c = this.ctx, n = steps.length;
      if (t.finished) return;
      const st = steps[t.i], w = 1180, x = (G.W - w) / 2, y = 292, h = 150;
      c.save();
      c.fillStyle = 'rgba(236,228,206,0.93)'; c.fillRect(x, y, w, h);
      c.fillStyle = RED; c.fillRect(x, y, 10, h);
      G.text(c, `수련 ${t.i + 1}/${n}`, x + 40, y + 42, 30, RED, { align: 'left' });
      G.text(c, st.title, x + 200, y + 44, 54, INK, { align: 'left' });
      c.font = `600 30px ${G.FONT_SERIF}`;
      let how = st.how; while (c.measureText(how).width > w - 80 && how.length > 4) how = how.slice(0, -1);
      G.text(c, how, x + 40, y + 108, 30, 'rgba(22,17,13,0.9)', { align: 'left', serif: true, weight: 600 });
      if (st.count) G.text(c, `${st.count(t)} / 3`, x + w - 40, y + 44, 40, RED, { align: 'right' });
      for (let i = 0; i < n; i++) { c.fillStyle = i < t.i ? RED : i === t.i ? INK : 'rgba(22,17,13,0.2)'; c.beginPath(); c.arc(x + w / 2 - (n - 1) * 14 + i * 28, y + h + 18, 8, 0, Math.PI * 2); c.fill(); }
      if (t.okT > 0) G.seal(c, x + w - 90, y + h / 2 + 10, 90 + t.okT * 0.6, '可', 0.1, Math.min(1, t.okT / 20));
      G.text(c, G.touchUI ? '막히면 ⏸ → 이 단계 건너뛰기' : '막히면 Esc → 이 단계 건너뛰기', G.W / 2, y + h + 50, 24, 'rgba(22,17,13,0.6)', { serif: true, stroke: 'rgba(236,228,206,0.8)', strokeW: 5 });
      c.restore();
    }

    // ------------------------------------------------------------- 연습 · 콤보 과제
    drawPractice(z) {
      const c = this.ctx, g = this.g, w = 900, x = (G.W - w) / 2, y = 290;
      c.save(); c.fillStyle = 'rgba(236,228,206,0.85)'; c.fillRect(x, y, w, 96); c.fillStyle = '#2b3a52'; c.fillRect(x, y, 8, 96);
      G.text(c, '연습', x + 36, y + 34, 30, '#2b3a52', { align: 'left' });
      G.text(c, `허수아비: ${g.pracDummyNames[z.dummy]}`, x + 130, y + 34, 30, INK, { align: 'left' });
      const cur = z.cur.hits ? z.cur : z.last;
      G.text(c, cur ? `연타 ${cur.hits}회 · 피해 ${cur.dmg}` : '연타 —', x + w - 30, y + 34, 32, RED, { align: 'right' });
      G.text(c, `최고 피해 ${z.best} · ${z.boxes ? '판정 보이는 중' : ''}`, x + w - 30, y + 74, 22, 'rgba(22,17,13,0.6)', { align: 'right', serif: true });
      G.text(c, G.touchUI ? '⏸ 에서 허수아비 · 판정 보기 바꾸기' : 'Esc 에서 허수아비 · 판정 보기 · 위치 초기화', x + 36, y + 74, 22, 'rgba(22,17,13,0.6)', { align: 'left', serif: true });
      c.restore();
    }
    drawTrial(t) {
      if (t.finished) return;
      const c = this.ctx, g = this.g, cur = t.list[t.i], w = 1240, x = (G.W - w) / 2, y = 290, h = 160;
      c.save(); c.fillStyle = 'rgba(236,228,206,0.92)'; c.fillRect(x, y, w, h); c.fillStyle = RED; c.fillRect(x, y, 10, h);
      G.text(c, `과제 ${t.i + 1}/${t.list.length}`, x + 40, y + 40, 30, RED, { align: 'left' });
      G.text(c, cur.name, x + 220, y + 42, 48, INK, { align: 'left' });
      const M = g.f1.sect.moves, n = cur.seq.length, cw = Math.min(280, (w - 80) / n);
      cur.seq.forEach((k, i) => {
        const cx = x + 40 + cw * i + cw / 2, cy = y + 112, done = i < t.prog;
        if (done) { c.fillStyle = INK; G.brushBarPath(c, cx - cw / 2 + 10, cy - 30, cw - 20, 60, 30 + i); c.fill(); }
        G.text(c, (M[k] && M[k].name) || k, cx, cy - 4, 28, done ? PAPER : INK);
        G.text(c, G.moveHint(k), cx, cy + 22, 20, done ? 'rgba(236,226,204,0.8)' : 'rgba(22,17,13,0.6)', { serif: true });
        if (i < n - 1) G.text(c, '→', x + 40 + cw * (i + 1), cy, 30, 'rgba(22,17,13,0.5)');
      });
      if (t.okT > 0) G.seal(c, x + w - 80, y + 60, 80 + t.okT * 0.5, '可', 0.1, Math.min(1, t.okT / 20));
      G.text(c, '연타가 끊기지 않게 이어서 맞힌다' + (cur.qi ? ' · 내공은 가득 채워 둔다' : ''), G.W / 2, y + h + 30, 24, 'rgba(22,17,13,0.65)', { serif: true, stroke: 'rgba(236,228,206,0.8)', strokeW: 5 });
      c.restore();
    }

    // ------------------------------------------------------------- 기록
    drawRecords() {
      const c = this.ctx, g = this.g, R = G.Records.get(), han = G.Run.hanTotal();
      this.paperOverlay(0.9);
      G.text(c, '기록', G.W / 2, 90, 96, INK);
      G.seal(c, G.W / 2 + 130, 70, 56, '錄', 0.08);
      // 왼쪽: 숫자
      const L = [['복수행 시작', `${R.runs}번`], ['쓰러진 횟수', `${R.deaths}번`], ['가장 멀리 간 곳', R.bestCh >= 4 ? '무영루 끝까지' : R.bestCh > 0 ? `제${R.bestCh}장 돌파` : '—'],
        ['벤 적', `${R.kills}명`], ['쓰러뜨린 원수', `${R.bosses}명`], ['필살 일격 K.O', `${R.ultKO}번`], ['모은 은자', `${R.silver}냥`], ['쌓인 한(恨)', `${han}`], ['수련', R.tutorial ? '마침' : '아직']];
      this.inkPanel(120, 190, 720, 620, 0.85);
      L.forEach(([a, b], i) => { const y = 240 + i * 64; G.text(c, a, 170, y, 36, 'rgba(22,17,13,0.75)', { align: 'left' }); G.text(c, b, 790, y, 40, INK, { align: 'right' }); });
      // 오른쪽 위: 난이도 정복
      const rx = 960;
      G.text(c, '정복한 난이도', rx, 220, 40, RED, { align: 'left' });
      G.RUN_DIFF.forEach((d, i) => {
        const x = rx + 40 + i * 200, on = !!R.clears[i];
        if (on) G.seal(c, x + 40, 300, 84, '破', -0.06); else { c.strokeStyle = 'rgba(22,17,13,0.3)'; c.lineWidth = 3; c.strokeRect(x, 258, 84, 84); }
        G.text(c, d.name, x + 42, 378, 34, on ? INK : 'rgba(22,17,13,0.4)');
      });
      // 오른쪽 가운데: 엔딩
      G.text(c, '모은 엔딩', rx, 450, 40, RED, { align: 'left' });
      Object.keys(G.ENDINGS).forEach((k, i) => {
        const E = G.ENDINGS[k], x = rx + i * 205, y = 480, w = 190, h = 107, on = !!R.endings[k], im = G.img[E.img];
        c.fillStyle = '#1a1511'; c.fillRect(x, y, w, h);
        if (on && im) c.drawImage(im, x, y, w, h); else G.text(c, '?', x + w / 2, y + h / 2, 70, 'rgba(236,228,206,0.35)');
        c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x, y, w, h);
        G.text(c, on ? E.name : '???', x + w / 2, y + h + 30, 32, on ? INK : 'rgba(22,17,13,0.4)');
        G.text(c, E.how, x + w / 2, y + h + 62, 19, 'rgba(22,17,13,0.6)', { serif: true });
      });
      // 아래: 문파별 복수행
      G.text(c, '문파별 복수행', rx, 740, 40, RED, { align: 'left' });
      const mx = Math.max(1, ...Object.values(R.sects));
      G.SECT_ORDER.forEach((k, i) => {
        const s = G.SECTS[k], x = rx + 40 + i * Math.min(165, 820 / G.SECT_ORDER.length), n = R.sects[k] || 0;
        this.portrait(s, x + 40, 820, 40, !n);
        c.fillStyle = 'rgba(22,17,13,0.15)'; c.fillRect(x, 880, 80, 14); c.fillStyle = RED; c.fillRect(x, 880, 80 * n / mx, 14);
        G.text(c, s.name, x + 40, 920, G.SECT_ORDER.length > 7 ? 19 : 22, INK, { serif: true, weight: 700 }); G.text(c, `${n}`, x + 40, 950, 26, n ? RED : 'rgba(22,17,13,0.5)', { serif: true, weight: 700 });
      });
      G.text(c, G.touchUI ? '화면을 눌러 돌아가기' : 'Esc · Enter 로 돌아가기', G.W / 2, 1030, 28, 'rgba(22,17,13,0.6)', { serif: true });
      this.region(0, 0, G.W, G.H, () => g.back());
    }

    // ------------------------------------------------------------- HUD
    // 체력 막대 재료를 한 번만 굽는다: 바탕 · 먹 · 뒤따르는 피 · 위험 · 번쩍
    bakeBar(len, H, seed) {
      const mk = (fn) => { const cv = G.makeCanvas((len + 24) * 2, (H + 28) * 2), x = cv.getContext('2d'); x.scale(2, 2); x.translate(12, 14); fn(x); return cv; };
      const fill = (st, tex, hi, a = 1) => mk((x) => {
        x.save(); G.brushBarPath(x, 0, 0, len, H, seed); x.clip();
        const g = x.createLinearGradient(0, 0, 0, H); st.forEach((v, n) => g.addColorStop(n / (st.length - 1), v)); x.globalAlpha = a; x.fillStyle = g; x.fillRect(-4, -4, len + 8, H + 8);
        if (tex) { const rnd = (n) => { const v = Math.sin(n * 91.7 + seed * 13.1) * 43758.5453; return v - Math.floor(v); }; for (let n = 0; n < 150; n++) { const y = rnd(n) * H, X = rnd(n + 200) * len, w = 40 + rnd(n + 400) * 260; x.fillStyle = `rgba(${tex},${0.03 + rnd(n + 600) * 0.1})`; x.fillRect(X, y, w, 0.6 + rnd(n + 800) * 1.4); } } // 붓결
        if (hi) { x.fillStyle = hi; x.fillRect(0, 4, len, 2.4); }
        x.restore();
      });
      return {
        bg: mk((x) => { x.shadowColor = 'rgba(236,226,204,0.9)'; x.shadowBlur = 14; G.brushBarPath(x, -5, -5, len + 10, H + 10, seed); x.fillStyle = 'rgba(20,14,12,0.9)'; x.fill(); x.shadowBlur = 0; G.brushBarPath(x, 0, 0, len, H, seed); x.fillStyle = '#b9ab8d'; x.fill(); x.fillStyle = 'rgba(40,28,20,0.32)'; x.fill(); }),
        ink: fill(['#4a423c', '#241d19', '#120d0b'], '236,226,204', 'rgba(240,232,214,0.26)'),
        lag: fill(['#c8402e', '#a3241a', '#741410'], '40,6,4', 'rgba(255,220,200,0.3)'),
        low: fill(['#6d2a22', '#43130f', '#210706'], '236,200,190', 'rgba(255,220,210,0.25)'),
        hot: fill(['#e0503a', '#c02c1e', '#8a160f'], null, null), white: fill(['#fff8ea', '#fff8ea'], null, null),
      };
    }
    bakeEnso() { // 붓으로 한 번에 돌린 원
      const cv = G.makeCanvas(360, 360), x = cv.getContext('2d'); x.scale(2, 2); x.translate(90, 90);
      const g = x.createRadialGradient(0, 0, 10, 0, 0, 62); g.addColorStop(0, 'rgba(240,231,212,0.85)'); g.addColorStop(0.8, 'rgba(240,231,212,0.6)'); g.addColorStop(1, 'rgba(240,231,212,0)'); x.fillStyle = g; x.fillRect(-90, -90, 180, 180);
      const rnd = (n) => { const v = Math.sin(n * 78.233) * 43758.5453; return v - Math.floor(v); };
      for (let b = 0; b < 26; b++) { // 갈라진 붓털 여러 가닥
        const r = 53 + b * 0.5 + rnd(b), a0 = -1.25 + rnd(b + 40) * 0.12, a1 = a0 + 5.5 + rnd(b + 80) * 0.55 - Math.abs(b - 13) * 0.018; x.lineCap = 'round';
        for (let s = 0; s < 40; s++) { const u = s / 40, dry = u > 0.6 && rnd(b * 50 + s) < (u - 0.6) * 1.5; if (dry) continue; x.strokeStyle = `rgba(22,17,13,${0.85 - u * 0.25})`; x.lineWidth = 1.5 - u * 0.5; const a = a0 + (a1 - a0) * u; x.beginPath(); x.arc(0, 0, r + Math.sin(u * 5) * 1.6, a, a + (a1 - a0) / 38); x.stroke(); }
      }
      return cv;
    }
    drawHUD() {
      const c = this.ctx, g = this.g;
      g.fighters.forEach((f, i) => {
        const left = i === 0, s = f.sect;
        const sal = left && g.runFight && g.run && g.run.r && g.run.r.karma >= 50; // 살기가 높으면 얼굴이 바뀐다
        this.portrait(s, left ? 108 : G.W - 108, 104, 72, false, sal, !left); // 서로 마주 본다
        const len = 660, x0 = left ? 204 : G.W - 204 - len, y = 54, H = 34, E = this.hudE || (this.hudE = [{ hp: 1, fl: 0, q: 0, qp: [0, 0, 0] }, { hp: 1, fl: 0, q: 0, qp: [0, 0, 0] }]), e = E[i];
        const hr = clamp(f.hp / f.hpMax, 0, 1), lr = clamp(f.lagHp / f.hpMax, 0, 1), low = hr > 0 && hr < 0.25;
        if (hr < e.hp - 0.001) e.fl = 1; e.hp = hr; e.fl *= 0.86;
        // 붓 모양 바탕 · 뒤따라 줄어드는 피 · 먹 체력
        const Bp = this.hudBar || (this.hudBar = [0, 1].map((n) => this.bakeBar(len, H, 3 + n)));
        const part = (cv, w0, a) => { if (w0 < 1) return; c.globalAlpha = a; const sw = (w0 + 12) * 2; if (left) c.drawImage(cv, 0, 0, sw, cv.height, x0 - 12, y - 14, w0 + 12, cv.height / 2); else c.drawImage(cv, cv.width - sw, 0, sw, cv.height, x0 + len - w0, y - 14, w0 + 12, cv.height / 2); c.globalAlpha = 1; };
        const B = Bp[i];
        c.drawImage(B.bg, x0 - 12, y - 14, len + 24, H + 28);
        part(B.lag, len * lr, 0.95); part(low ? B.low : B.ink, len * hr, 1);
        if (low) part(B.hot, len * hr, 0.35 + 0.35 * Math.sin(this.time * 0.16));
        if (e.fl > 0.03) part(B.white, len * hr, e.fl * 0.8);
        if (hr > 0.004 && hr < 0.997) { const ex = left ? x0 + len * hr : x0 + len - len * hr; c.fillStyle = `rgba(163,36,26,${0.75 + e.fl * 0.25})`; c.fillRect(ex - 2, y + 1, 4, H - 3); }
        // 내공 세 칸 (비스듬한 칸, 다 찬 칸은 빛난다)
        const ql = 440, qx = left ? x0 : x0 + len - ql, qy = 100, sw = (ql - 16) / 3, sk = left ? 9 : -9, full = f.qi >= 100;
        for (let n = 0; n < 3; n++) {
          const v = clamp((f.qi - n * 100 / 3) / (100 / 3), 0, 1), X = left ? qx + n * (sw + 8) : qx + ql - (n + 1) * sw - n * 8, done = v > 0.995;
          if (done && e.qp[n] === 0) e.qp[n] = 1.0001; else if (!done) e.qp[n] = 0; if (e.qp[n] > 0.02) e.qp[n] *= 0.93;
          const para = (a, b, y0, y1) => { c.beginPath(); c.moveTo(a + (sk > 0 ? sk : 0), y0); c.lineTo(b + (sk > 0 ? sk : 0), y0); c.lineTo(b - (sk > 0 ? 0 : -sk) + (sk > 0 ? 0 : -sk) + (sk > 0 ? 0 : 0), y1); c.lineTo(a, y1); c.closePath(); };
          para(X, X + sw, qy, qy + 15); c.fillStyle = 'rgba(24,17,14,0.34)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(24,17,14,0.7)'; c.stroke();
          if (v > 0.01) {
            const a = left ? X : X + sw - sw * v, b = left ? X + sw * v : X + sw, g2 = c.createLinearGradient(0, qy, 0, qy + 15);
            const pu = full ? 0.5 + 0.5 * Math.sin(this.time * 0.22 - n * 0.9) : 0;
            g2.addColorStop(0, done ? `rgb(${216 + pu * 30 | 0},${58 + pu * 50 | 0},${44 + pu * 40 | 0})` : '#8e2a20'); g2.addColorStop(0.5, done ? '#b3281c' : '#741d16'); g2.addColorStop(1, done ? '#7c130f' : '#54120e');
            para(a, b, qy + 1.5, qy + 13.5); c.fillStyle = g2; c.fill();
            if (done) { c.fillStyle = 'rgba(255,236,214,0.4)'; c.fillRect(a + 8, qy + 3, b - a - 9, 2); }
          }
          if (e.qp[n] > 0.03) { const q = e.qp[n]; para(X - 8 * (1 - q), X + sw + 8 * (1 - q), qy - 8 * (1 - q), qy + 15 + 8 * (1 - q)); c.strokeStyle = `rgba(190,38,28,${q})`; c.lineWidth = 4 * q + 1; c.stroke(); c.fillStyle = `rgba(255,240,222,${q * 0.7})`; c.fill(); }
        }
        if (full) G.seal(c, left ? qx + ql + 34 : qx - 34, qy + 8, 42 + 3 * Math.sin(this.time * 0.25), '必', 0, 0.8 + 0.2 * Math.sin(this.time * 0.25));
        // 막기 한계 (막을수록 차고, 가득 차면 막기가 깨진다)
        if (f.gb > 1) {
          const gw = len * Math.min(1, f.gb / 100), gx = left ? x0 : x0 + len - gw, danger = f.gb > 70;
          c.fillStyle = danger ? `rgba(200,120,30,${0.7 + 0.3 * Math.sin(this.time * 0.4)})` : 'rgba(120,96,60,0.75)';
          c.fillRect(gx, y + H + 1, gw, 5);
        }
        G.text(c, f.name + (g.mode === 'solo' && i === 1 && !g.tut ? ' (CPU)' : ''), left ? x0 + 18 : x0 + len - 18, 164, G.touchUI ? 48 : 44, INK, { align: left ? 'left' : 'right', stroke: 'rgba(236,226,204,0.8)', strokeW: 6 });
        for (let w = 0; w < 2; w++) {
          const sx = left ? x0 + len - 20 - w * 34 : x0 + 20 + w * 34;
          if (g.wins[i] > w) G.seal(c, sx, 160, 26, '勝', 0); else { c.save(); c.translate(sx, 160); c.rotate(Math.PI / 4); c.fillStyle = 'rgba(24,17,14,0.22)'; c.fillRect(-9, -9, 18, 18); c.strokeStyle = 'rgba(24,17,14,0.75)'; c.lineWidth = 2; c.strokeRect(-9, -9, 18, 18); c.restore(); }
        }
      });
      // 엔소 타이머
      const inf = g.prac || g.trial, sec = Math.ceil(g.timer / 60), hurry = !inf && sec <= 10 && g.fstate === 'fight';
      c.drawImage(this.enso || (this.enso = this.bakeEnso()), G.W / 2 - 90, 2, 180, 180);
      G.text(c, inf ? '∞' : String(sec), G.W / 2, 96, hurry ? 78 + 12 * (g.timer % 60) / 60 : 78, hurry ? '#a3241a' : INK);
      G.text(c, `제${g.round}합`, G.W / 2, 178, 32, 'rgba(22,17,13,0.75)');
      const rf = g.runFight, O = rf && rf.obj && G.RUN_OBJS[rf.obj];
      if (O) {
        const st = rf.stat, fail = O.fail && O.fail(st), ok = O.done && O.done(st);
        G.text(c, `목표 「${O.name}」 ${O.desc}` + (fail ? ' — 실패' : ok ? ' — 달성' : ''), 218, 214, 26, fail ? 'rgba(22,17,13,0.45)' : ok ? '#a3241a' : 'rgba(22,17,13,0.8)', { align: 'left', serif: true, weight: 700, stroke: 'rgba(236,226,204,0.85)', strokeW: 6 });
      }
    }
    drawBanner(b) {
      if (!b) return;
      const c = this.ctx, t = b.t; let a = Math.min(1, t / 8); if (t > b.dur - 15) a = Math.max(0, (b.dur - t) / 15);
      const sc = 1 + Math.max(0, 1 - t / 10) * 0.35;
      c.save(); c.globalAlpha = a;
      if (!this.banBg) { // 위아래도 부드럽게 풀리는 종이 안개
        const cv = this.banBg = G.makeCanvas(240, 80), x = cv.getContext('2d'); x.translate(120, 40); x.scale(120, 40);
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(240,231,210,0.92)'); g.addColorStop(0.5, 'rgba(238,228,206,0.7)'); g.addColorStop(1, 'rgba(236,226,201,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2);
      }
      c.drawImage(this.banBg, G.W * 0.08, G.H / 2 - 290, G.W * 0.84, b.sub ? 400 : 340);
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
    // 멈춤 단추 — 전투 중엔 시계 아래, 복수행 화면에선 오른쪽 위
    pauseBtnPos(fight) { return fight ? [G.W / 2, 238] : [G.W - 70, 210]; }
    drawPauseButton(fight) {
      const c = this.ctx, g = this.g, [x, y] = this.pauseBtnPos(fight), r = 30;
      if (g.pz) return;
      c.save();
      c.fillStyle = 'rgba(236,226,204,0.75)'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(22,17,13,0.8)'; c.lineWidth = 4; c.stroke();
      c.fillStyle = INK; c.fillRect(x - 11, y - 13, 8, 26); c.fillRect(x + 3, y - 13, 8, 26);
      c.restore();
      this.region(x - r - 14, y - r - 14, (r + 14) * 2, (r + 14) * 2, () => g.openPause());
    }
    // 소리 단추 — 어느 화면에서나 눌러 소리를 끄고 켠다
    mutePos() {
      const g = this.g;
      if (g.scene === 'fight') return [G.W / 2 + 125, 238];
      if (g.scene === 'run') return [G.W - 70, 290];
      if (g.scene === 'title') return [G.W - 70, 150];
      return [G.W - 70, 70];
    }
    hitMute(x, y) { const [mx, my] = this.mutePos(); return Math.hypot(x - mx, y - my) < 50; }
    toggleMute() { const m = G.audio.toggleMute(); this.g.toast = { text: m ? '소리 끔' : '소리 켬', t: 70 }; if (!m) G.audio.play('select'); }
    drawMuteButton() {
      const c = this.ctx, g = this.g, [x, y] = this.mutePos(), r = 30, off = G.audio.muted;
      if (g.pz) return;
      c.save();
      c.fillStyle = 'rgba(236,226,204,0.75)'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(22,17,13,0.8)'; c.lineWidth = 4; c.stroke();
      c.fillStyle = INK; c.beginPath(); // 스피커
      c.moveTo(x - 16, y - 6); c.lineTo(x - 8, y - 6); c.lineTo(x + 2, y - 15); c.lineTo(x + 2, y + 15); c.lineTo(x - 8, y + 6); c.lineTo(x - 16, y + 6); c.closePath(); c.fill();
      c.lineWidth = 3.5; c.lineCap = 'round';
      if (off) { c.strokeStyle = RED; c.beginPath(); c.moveTo(x + 8, y - 8); c.lineTo(x + 20, y + 8); c.moveTo(x + 20, y - 8); c.lineTo(x + 8, y + 8); c.stroke(); }
      else { c.strokeStyle = INK; c.beginPath(); c.arc(x + 3, y, 9, -0.9, 0.9); c.stroke(); c.beginPath(); c.arc(x + 3, y, 16, -0.9, 0.9); c.stroke(); }
      c.restore();
      this.region(x - r - 12, y - r - 12, (r + 12) * 2, (r + 12) * 2, () => this.toggleMute());
    }
    drawPauseOverlay(z) {
      const c = this.ctx, g = this.g;
      this.regions.length = 0; // 멈춘 동안에는 아래 화면을 누를 수 없다
      if (z.screen === 'controls') { this.drawControls(() => { g.pz = { screen: 'menu', sel: 2 }; G.audio.play('move'); }); return; }
      c.fillStyle = 'rgba(20,16,12,0.45)'; c.fillRect(0, 0, G.W, G.H);
      const nItems = z.screen === 'menu' ? g.pauseItems().length : 0, dense = nItems > 5;
      const pw = 900, ph = z.screen === 'menu' ? (dense ? 1000 : 760) : 720, px = (G.W - pw) / 2, py = (G.H - ph) / 2 + 10;
      this.inkPanel(px, py, pw, ph, 0.96);
      G.seal(c, px + pw - 70, py + 70, 70, '止', 0.08);
      if (z.screen === 'menu') {
        G.text(c, '잠시 멈춤', G.W / 2, py + (dense ? 80 : 100), dense ? 90 : 110, INK);
        const items = g.pauseItems(), step = dense ? Math.min(100, 760 / items.length) : 112, fs = dense ? 46 : 56;
        items.forEach((it, i) => {
          const y = py + (dense ? 190 : 250) + i * step, sel = i === z.sel, note = it.note && (!dense || sel);
          if (sel) { c.fillStyle = INK; G.brushBarPath(c, G.W / 2 - 280, y - step * 0.4, 560, note ? step * 0.9 : step * 0.76, 40 + i); c.fill(); }
          G.text(c, it.label, G.W / 2, y - (note && dense ? 8 : 0), fs, sel ? PAPER : INK);
          if (note) G.text(c, it.note, G.W / 2, y + (dense ? 26 : 40), dense ? 20 : 24, sel ? 'rgba(236,226,204,0.85)' : 'rgba(22,17,13,0.65)', { serif: true, weight: 600 });
          this.region(G.W / 2 - 290, y - step / 2, 580, step, () => { z.sel = i; G.audio.play('select'); it.fn(); });
        });
        G.text(c, G.touchUI ? '고를 것을 누르시오' : '↑↓ 고르기 · Enter 결정 · Esc 계속하기', G.W / 2, py + ph - 34, 26, 'rgba(22,17,13,0.6)', { serif: true });
      } else if (z.screen === 'sound') {
        G.text(c, '소리 설정', G.W / 2, py + 100, 100, INK);
        const rows = g.soundRows();
        rows.forEach((row, i) => {
          const y = py + 240 + i * 120, sel = i === z.sel;
          if (sel) { c.fillStyle = 'rgba(163,36,26,0.12)'; c.fillRect(px + 40, y - 52, pw - 80, 104); c.fillStyle = RED; c.fillRect(px + 40, y - 52, 8, 104); }
          if (row.back) {
            if (sel) { c.fillStyle = INK; G.brushBarPath(c, G.W / 2 - 180, y - 36, 360, 72, 61); c.fill(); }
            G.text(c, row.label, G.W / 2, y, 52, sel ? PAPER : INK);
            this.region(G.W / 2 - 200, y - 50, 400, 100, () => { g.pz = { screen: 'menu', sel: 1 }; G.audio.play('move'); });
            return;
          }
          G.text(c, row.label, px + 90, y, 50, INK, { align: 'left' });
          if (row.toggle) {
            const on = row.get();
            ['켬', '끔'].forEach((lb, j) => {
              const bx = px + 470 + j * 180, act = on === (j === 0);
              c.fillStyle = act ? INK : 'rgba(22,17,13,0.12)'; G.brushBarPath(c, bx, y - 34, 150, 68, 70 + j); c.fill();
              G.text(c, lb, bx + 75, y, 46, act ? PAPER : 'rgba(22,17,13,0.6)');
              this.region(bx - 6, y - 46, 162, 92, () => { z.sel = i; if (G.audio.muted !== (j === 1)) G.audio.setMute(j === 1); G.audio.play('select'); });
            });
            return;
          }
          // 막대: - [=====] +
          const v = row.get(), bx = px + 400, bw = 340;
          const btn = (xx, lb, d) => {
            c.fillStyle = 'rgba(22,17,13,0.85)'; c.beginPath(); c.arc(xx, y, 30, 0, Math.PI * 2); c.fill();
            G.text(c, lb, xx, y + 2, 46, PAPER, { serif: true, weight: 900 });
            this.region(xx - 42, y - 42, 84, 84, () => { z.sel = i; g.soundAdjust(row, d); });
          };
          btn(bx - 40, '−', -1); btn(bx + bw + 40, '+', 1);
          c.fillStyle = 'rgba(22,17,13,0.14)'; G.brushBarPath(c, bx + 10, y - 14, bw - 20, 28, 80 + i); c.fill();
          if (v > 0.01) { c.fillStyle = RED; G.brushBarPath(c, bx + 10, y - 14, (bw - 20) * v, 28, 80 + i); c.fill(); }
          G.text(c, `${Math.round(v * 10)}`, px + pw - 60, y, 44, INK, { align: 'right' });
          this.region(bx + 10, y - 40, bw - 20, 80, () => { z.sel = i; const mx = g.lastTapX != null ? g.lastTapX : bx; G.audio.setVol(row.kind, clamp((mx - bx - 10) / (bw - 20), 0, 1)); if (row.kind === 'sfx') G.audio.play('hitL'); });
        });
        G.text(c, G.touchUI ? '− + 를 눌러 조절' : '↑↓ 고르기 · ←→ 조절 · Esc 돌아가기', G.W / 2, py + ph - 34, 26, 'rgba(22,17,13,0.6)', { serif: true });
      }
    }
    // 필살기로 끝장낸 순간 — 먹물 컷신
    drawKoCut(k) {
      const c = this.ctx, f = k.f, t = k.t, dur = k.dur, left = f === this.g.fighters[0];
      const inT = G.ease.out(clamp(t / 14, 0, 1)), outT = t > dur - 18 ? G.ease.in((t - (dur - 18)) / 18) : 0, a = 1 - outT;
      c.save();
      // 바탕: 먹으로 물든 화면
      c.globalAlpha = a; c.fillStyle = '#120e0b'; c.fillRect(0, 0, G.W, G.H);
      const foe = this.g.fighters.find((x) => x !== f), special = (foe && !f.sect.boss && G.img['ko_boss_' + foe.sect.sprite]) || G.img['ko_' + f.sect.sprite];
      if (special) {
        const s = Math.max(G.W / special.width, G.H / special.height) * (1.06 - 0.06 * clamp(t / dur, 0, 1));
        const w = special.width * s, h = special.height * s;
        c.save(); c.globalAlpha = a * inT;
        if (!left) { c.translate(G.W, 0); c.scale(-1, 1); }
        c.drawImage(special, (G.W - w) / 2, (G.H - h) / 2, w, h); c.restore();
      } else {
        // 대체: 종이 띠 + 컷인 그림 + 핏빛 먹 번짐
        c.fillStyle = PAPER; c.fillRect(0, G.H * 0.14, G.W, G.H * 0.72);
        c.fillStyle = c.createPattern(G.tex.grain, 'repeat'); c.globalAlpha = a * 0.5; c.fillRect(0, G.H * 0.14, G.W, G.H * 0.72); c.globalAlpha = a;
        const rnd = G.seeded(77);
        c.fillStyle = 'rgba(150,26,18,0.85)';
        for (let i = 0; i < 9; i++) { const sp = clamp((t - i * 2) / 16, 0, 1); const sx = (left ? 1180 : 740) + (rnd() - 0.5) * 900, sy = 300 + rnd() * 480, sr = (60 + rnd() * 150) * sp, im = G.img[i % 2 ? 'fx_splatter_red_01' : 'fx_splatter_red_02']; if (sp > 0 && im) c.drawImage(im, sx - sr, sy - sr, sr * 2, sr * 2); }
        const im = G.img[f.sect.img.cutin] || G.img[f.sect.img.full];
        if (im) {
          const h = G.H * 0.9, w = h * im.width / im.height, x = left ? lerp(-w * 0.4, 60, inT) : lerp(G.W - w * 0.6, G.W - w - 60, inT);
          c.save(); c.beginPath(); c.rect(0, G.H * 0.14, G.W, G.H * 0.72); c.clip();
          if (!left) { c.translate(x + w / 2, 0); c.scale(-1, 1); c.translate(-(x + w / 2), 0); }
          c.drawImage(im, x, G.H * 0.08, w, h); c.restore();
        }
        c.fillStyle = INK; c.fillRect(0, G.H * 0.14 - 8, G.W, 12); c.fillRect(0, G.H * 0.86 - 4, G.W, 12);
        // 베어낸 한 획
        const sl = clamp((t - 6) / 10, 0, 1);
        if (sl > 0) { c.save(); c.strokeStyle = 'rgba(22,17,13,0.92)'; c.lineCap = 'round'; c.lineWidth = 26 * (1 - sl * 0.5); c.beginPath(); c.moveTo(left ? 820 : 1100, 760); c.lineTo(lerp(left ? 820 : 1100, left ? 1820 : 100, sl), lerp(760, 260, sl)); c.stroke(); c.restore(); }
      }
      // 큰 글씨: 一擊必殺
      const ta = clamp((t - 18) / 10, 0, 1) * a, tx = left ? G.W - 400 : 400, sc = 1 + Math.max(0, 1 - (t - 18) / 8) * 0.6;
      if (ta > 0) {
        c.save(); c.globalAlpha = ta; c.translate(tx, G.H / 2 - 20); c.scale(sc, sc);
        ['一', '擊', '必', '殺'].forEach((ch, i) => G.text(c, ch, (i % 2 ? 1 : -1) * 92, -110 + Math.floor(i / 2) * 200, 170, i >= 2 ? '#b0281c' : INK, { serif: true, weight: 900, stroke: 'rgba(236,226,204,0.95)', strokeW: 14 }));
        c.restore();
        G.text(c, f.move ? f.move.name : '필살', tx, G.H / 2 + 270, 64, special ? PAPER : INK, { alpha: ta, stroke: special ? 'rgba(18,14,11,0.9)' : 'rgba(236,226,204,0.9)', strokeW: 10 });
        G.seal(c, tx + (left ? 230 : -230), G.H / 2 - 300, 80, f.sect.seal, 0.1, ta);
      }
      c.restore();
    }
    drawResult(menu, winner, a, line) {
      const c = this.ctx, g = this.g;
      c.save(); c.globalAlpha = a;
      this.paperOverlay(0.78);
      const left = winner === g.fighters[0];
      this.fullArt(winner.sect.img.full, left ? 420 : G.W - 420, 60, 980, 1, !left, winner.dye);
      const tx = left ? 1250 : 670;
      G.seal(c, tx, 250, 170, '勝', -0.08);
      G.text(c, winner.name, tx, 440, 80, INK);
      G.text(c, line ? `「${line}」` : '비무에서 이기다', tx, 525, line && line.length > 18 ? 36 : 44, 'rgba(22,17,13,0.85)', { serif: true, weight: 700 });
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
