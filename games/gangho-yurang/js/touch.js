'use strict';
// =====================================================================
//  강호유랑 — touch: 모바일 1인 조작 (왼쪽 가상 막대 + 오른쪽 버튼)
// =====================================================================
(function (G) {
  const BTN = [
    { k: 'a', label: '공격', x: 1580, y: 880, r: 104 },
    { k: 's', label: '초식', x: 1790, y: 740, r: 92 },
    { k: 'dash', label: '경공', x: 1360, y: 900, r: 76 },
    { k: 'ult', label: '필살', x: 1640, y: 610, r: 80 },
    { k: 'g', label: '막기', x: 1800, y: 955, r: 80 },
  ];
  const fresh = () => ({ left: false, right: false, up: false, down: false, upP: false, aP: false, sP: false, dashP: false, ultP: false });

  G.touch = {
    state: fresh(), stick: null, held: new Map(), game: null, inFight: false, qiFull: false,
    init(canvas, game) {
      this.game = game; this.canvas = canvas;
      const opt = { passive: false };
      canvas.addEventListener('touchstart', (e) => this.onStart(e), opt);
      canvas.addEventListener('touchmove', (e) => this.onMove(e), opt);
      canvas.addEventListener('touchend', (e) => this.onEnd(e), opt);
      canvas.addEventListener('touchcancel', (e) => this.onEnd(e), opt);
      canvas.addEventListener('mousedown', (e) => { G.audio.unlock(); const p = this.pos(e); game.onTap(p[0], p[1]); });
    },
    pos(t) { const r = this.canvas.getBoundingClientRect(); return [(t.clientX - r.left) / r.width * G.W, (t.clientY - r.top) / r.height * G.H]; },
    onStart(e) {
      e.preventDefault(); G.audio.unlock();
      if (!G.touchUI) { G.touchUI = true; }
      for (const t of e.changedTouches) {
        const [x, y] = this.pos(t);
        if (!this.inFight) { this.game.onTap(x, y); continue; }
        if (x > G.W / 2 - 80 && x < G.W / 2 + 80 && y < 290) { this.game.onTap(x, y, 'pause'); continue; }
        if (x < G.W * 0.45) { if (!this.stick) this.stick = { id: t.identifier, ox: x, oy: y, x, y, wasUp: false }; continue; }
        let best = null, bd = 1e9;
        for (const b of BTN) { const d = Math.hypot(x - b.x, y - b.y); if (d < b.r * 1.25 && d < bd) { best = b; bd = d; } }
        if (best) { this.held.set(t.identifier, best.k); this.press(best.k); }
      }
    },
    onMove(e) {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (this.stick && t.identifier === this.stick.id) { const [x, y] = this.pos(t); this.stick.x = x; this.stick.y = y; }
      }
    },
    onEnd(e) {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (this.stick && t.identifier === this.stick.id) this.stick = null;
        this.held.delete(t.identifier);
      }
    },
    press(k) {
      const s = this.state;
      if (k === 'a') s.aP = true; else if (k === 's') s.sP = true;
      else if (k === 'dash') s.dashP = true; else if (k === 'ult') s.ultP = true;
    },
    update() {
      const s = this.state;
      s.left = s.right = s.up = s.down = false;
      s.guard = [...this.held.values()].includes('g');
      if (this.stick) {
        const dx = this.stick.x - this.stick.ox, dy = this.stick.y - this.stick.oy;
        if (dx < -35) s.left = true; if (dx > 35) s.right = true;
        if (dy > 60 && Math.abs(dx) < 90) s.down = true;
        const up = dy < -70;
        if (up && !this.stick.wasUp) s.upP = true;
        s.up = up; this.stick.wasUp = up;
        const d = Math.hypot(dx, dy); if (d > 130) { this.stick.ox = this.stick.x - dx / d * 130; this.stick.oy = this.stick.y - dy / d * 130; }
      }
    },
    endFrame() { const s = this.state; s.upP = s.aP = s.sP = s.dashP = s.ultP = false; },
    draw(ctx, qiFull) {
      if (!G.touchUI || !this.inFight) return;
      ctx.save();
      // 막대
      const st = this.stick;
      const ox = st ? st.ox : 260, oy = st ? st.oy : 820;
      ctx.globalAlpha = st ? 0.55 : 0.28;
      ctx.strokeStyle = '#16120e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(ox, oy, 130, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(22,17,13,0.25)'; ctx.fill();
      ctx.globalAlpha = st ? 0.85 : 0.4; ctx.fillStyle = '#16120e';
      ctx.beginPath(); ctx.arc(st ? st.x : ox, st ? st.y : oy, 56, 0, Math.PI * 2); ctx.fill();
      // 버튼
      const active = new Set(this.held.values());
      for (const b of BTN) {
        if (b.k === 'ult' && !qiFull) { ctx.globalAlpha = 0.18; } else ctx.globalAlpha = active.has(b.k) ? 0.9 : 0.55;
        ctx.fillStyle = b.k === 'ult' ? '#a3241a' : '#16120e';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        G.text(ctx, b.label, b.x, b.y + 4, b.r * 0.55, 'rgba(240,232,214,0.95)');
      }
      // 멈춤
      ctx.globalAlpha = 0.6; ctx.fillStyle = '#16120e'; ctx.fillRect(G.W / 2 - 22, 214, 14, 44); ctx.fillRect(G.W / 2 + 8, 214, 14, 44);
      ctx.restore();
    },
  };
})(window.G);
