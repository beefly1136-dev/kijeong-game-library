'use strict';
// =====================================================================
//  강호유랑 — ai: CPU 무인 (실력 하 · 중 · 상)
// =====================================================================
(function (G) {
  const LEVELS = [
    { name: '하', react: 0.035, aggr: 0.5, combo: 0.25, skill: 0.15, anti: 0.1, think: 26, ult: 0.08, punish: 0 },
    { name: '중', react: 0.075, aggr: 0.65, combo: 0.55, skill: 0.3, anti: 0.3, think: 15, ult: 0.18, punish: 0.05 },
    { name: '상', react: 0.14, aggr: 0.8, combo: 0.9, skill: 0.45, anti: 0.55, think: 8, ult: 0.35, punish: 0.15 },
    // 복수행 고난이도 전용: 반응이 빠르고 빈틈을 놓치지 않는다
    { name: '극', react: 0.22, aggr: 0.88, combo: 1, skill: 0.55, anti: 0.75, think: 5, ult: 0.5, punish: 0.35 },
    { name: '절', react: 0.32, aggr: 0.95, combo: 1, skill: 0.65, anti: 0.9, think: 3, ult: 0.7, punish: 0.6 },
  ];
  G.AI_LEVELS = LEVELS;

  G.AI = class {
    constructor(level) { this.p = LEVELS[level]; this.cool = 40; this.guardT = 0; this.retreat = false; this.approach = false; }
    think(me, op, game) {
      const o = { left: false, right: false, up: false, down: false, upP: false, guard: false, aP: false, sP: false, dashDir: 0, ultP: false };
      if (game.fstate !== 'fight' || me.state === 'ko' || op.state === 'ko') return o;
      const p = this.p, dx = op.x - me.x, dist = Math.abs(dx), tw = dx > 0 ? 'right' : 'left', aw = dx > 0 ? 'left' : 'right';
      const R = Math.random;

      // 공격 중: 연계
      if (me.state === 'move') {
        if (me.contact && R() < p.combo * 0.3) {
          const k = me.moveKey;
          if (me.qi >= 100 && me.connected && R() < p.ult) o.ultP = true;
          else if (me.connected && R() < p.skill * 0.6) { o.sP = true; if (R() < 0.5) o[tw] = true; if (me.qi >= G.QS && me.qi < 100 && R() < p.skill * 0.5) o.guard = true; }
          else if (['L1', 'L2', 'HI'].includes(k) && R() < 0.75) { o.aP = true; if (k === 'L2' && R() < p.combo * 0.6) o[R() < 0.5 ? 'up' : 'down'] = true; }
        }
        return o;
      }
      // 쓰러졌을 때: 기상 방식을 고른다
      if (me.state === 'down') { if (me.t === 6) this.wakeP = R(); const w = this.wakeP ?? 1; if (w < 0.25) o[aw] = true; else if (w < 0.45) o.down = true; else if (w < 0.7) o.up = true; return o; }
      // 막는 중: 밀쳐내기
      if (me.state === 'block') { if (me.t === 2 && me.qi >= G.QS && dist < 300 && R() < p.react * 2.2) { o.aP = o.sP = true; } o.guard = true; o.down = !!this.guardLow && this.guardT > 0; return o; }
      if (me.state === 'jump') { if (dist < 300 && R() < 0.22) o.aP = true; o[tw] = true; return o; }
      if (!me.actionable && me.state !== 'land' && me.state !== 'dash') return o;

      // 반응: 상대가 기술을 내는 중
      const opMove = op.state === 'move' ? op.move : null;
      if (opMove && opMove.ult && dist < 900 && R() < p.react * 3) this.guardT = 45;
      if (opMove && !opMove.ult && op.mf < opMove.firstHit && dist < 440 && this.guardT === 0 && R() < p.react * 1.7) {
        if ((me.sect.baseKey || me.sect.key) === 'jongnam' && R() < p.skill * 0.9) { o.sP = true; return o; }
        this.guardT = 14 + ((R() * 12) | 0); this.guardLow = opMove.hits.some((h) => h.lv === 'low'); this.guardHigh = opMove.hits.some((h) => h.lv === 'high');
      }
      if (this.guardT > 0) { this.guardT--; o.guard = true; o.down = this.guardLow && !(this.guardHigh && R() < 0.5); return o; }

      // 빈틈 찌르기: 상대 기술이 끝나 가는 순간(헛친 뒤) 바로 반격
      if (opMove && !opMove.ult && op.mf > opMove.firstHit + 5 && dist < 380 && R() < p.punish) { o.aP = true; if (R() < 0.4) o.down = true; this.cool = 6; return o; }

      // 대공
      if (op.state === 'jump' && dist < 330 && op.y < -60 && R() < p.anti * 0.15) { o.upP = true; o[tw] = true; this.cool = 6; return o; }

      if (this.cool > 0) { this.cool--; if (this.retreat) o[aw] = true; else if (this.approach) o[tw] = true; return o; }
      this.retreat = false; this.approach = false;

      // 필살
      const ultRange = (me.sect.baseKey || me.sect.key) === 'hwasan' ? 600 : me.sect.sprite === 'muhyeong' ? 700 : 1000;
      if (me.qi >= 100 && dist < ultRange && op.state !== 'down' && R() < p.ult * 0.5) { o.ultP = true; this.cool = 50; return o; }

      if (dist > 380) {
        if (dist < 640 && R() < p.skill * 0.12) { o.sP = true; o[tw] = true; this.cool = 30; return o; }
        if (R() < 0.05) { o.dashDir = dx > 0 ? 1 : -1; this.cool = 12; return o; }
        o[tw] = true; if (R() < 0.006) o.upP = true;
        this.approach = true; this.cool = (R() * p.think) | 0; return o;
      }
      const r = R();
      if (r < p.aggr * 0.45) { o.aP = true; this.cool = 8 + ((R() * p.think) | 0); }
      else if (r < p.aggr * 0.62) { o.aP = true; o.down = true; this.cool = 14 + ((R() * p.think) | 0); }
      else if (r < p.aggr * 0.8) { o.aP = true; o.up = true; this.cool = 22 + ((R() * p.think) | 0); }
      else if (r < p.aggr * 0.8 + 0.08) { o.sP = true; if (me.qi >= G.QS * 2 && R() < 0.3) o.guard = true; if ((me.sect.baseKey || me.sect.key) === 'jongnam') o[tw] = true; this.cool = 32; }
      else if (r < 0.9) { this.retreat = true; this.cool = 12 + ((R() * 20) | 0); if (R() < 0.2) o.dashDir = dx > 0 ? -1 : 1; }
      else { o.upP = true; o[tw] = true; this.cool = 16; }
      return o;
    }
  };
})(window.G);
