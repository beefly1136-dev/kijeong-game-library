'use strict';
// =====================================================================
//  강호유랑 — fighter: 무인 (스프라이트 자세 · 상태 기계 · 판정 데이터 연동)
//  전투 실루엣 시트의 4자세(0 서기 · 1 찌르기 · 2 막기 · 3 도약)를
//  회전 · 비틀기 · 크기 · 교차 페이드로 이어 붙여 동작을 만든다.
// =====================================================================
(function (G) {
  const LEAD = { swingL: 3, swingH: 5, spin: 3 }; // 휘두르는 바람 소리는 판정보다 조금 먼저 나야 맞는 순간에 가장 커진다
  const { lerp, clamp, rand, D2R } = G;

  // ----- 동작 이름 -> 스프라이트 자세
  // s: 스프라이트 번호, rot: 기울기(° · 앞으로 숙이면 +), dx/dy: 위치, sx/sy: 크기, flip: 좌우 반전
  const V = (s, rot = 0, dx = 0, dy = 0, sx = 1, sy = 1, flip = false) => ({ s, rot, dx, dy, sx, sy, flip });
  // 스프라이트 번호: 0 서기 · 1 찌르기 · 2 막기 · 3 도약
  //   4 내려베기 준비 · 5 내려베기 끝 · 6 가로베기 · 7 올려베기
  //   8 맞음 · 9 날아감 · 10 쓰러짐 · 11 경공 질주
  //   12 회전베기 · 13 공중 내려찍기 · 14 필살 기 모으기 · 15 승리
  const SP = {
    idle: V(0), intro: V(0), win: V(15),
    guard: V(2), block: V(2, -7, -12), cguard: V(12, 0, -8, 0, 1, 0.95), cblock: V(12, -6, -16, 0, 1, 0.95), crouch: V(12, 0, 0, 0, 1, 0.96), LOw: V(0, 6, -6, 10, 1, 0.94), LOh: V(5, 10, 18, 10), stance: V(14, 0, 0, 0, 1, 0.98),
    jump: V(3, -10, 0, 0, 1, 1.04), fall: V(3, 6), land: V(2, 4, 0, 0, 1.04, 0.9),
    dash: V(11, 4, 10), bdash: V(2, -12, -10),
    hit: V(8, -4, -10), stagger: V(8, -8, -16), air: V(9, 0, 0, 0, 1, 1, true), down: V(10, 0, 0, 0, 1, 1, true), ko: V(10, 0, 0, 0, 1, 1, true), getup: V(2, 8, 0, 0, 1, 0.9),
    L1w: V(2, -4, -14, 0, 0.98, 1), L1h: V(1, 0, 8),
    L2w: V(0, -6, -6), L2h: V(6, 0, 12),
    L3w: V(5, 0, 0, 0, 1, 0.96), L3h: V(7, 0, 8, -8),
    Hw: V(4, -4, -10), Hh: V(5, 4, 22),
    Aw: V(3, -18), Ah: V(13, 4, 8),
    spinW: V(2, 6, -6), spinA: V(12, 0, 10), spinB: V(6, -4, 6, -10), spinC: V(12, 0, -4, 0, 1, 1, true), spinD: V(6, 6, 14),
    ahW: V(11, 0, -8), ahH: V(1, 2, 18),
    ultEnd: V(15, 0, 0, 0, 1, 1, true),
    glideW: V(0, -6, -10), glide: V(12, 4, 16, 6),
    ultRaise: V(14, 0, 0, -10, 1, 1.03), ultDown: V(5, 6, 24),
    formation: V(12, 6, 10, 0, 1, 0.94),
    iaiW: V(28, 3, -18, 4, 1.02, 0.96), iaiLand: V(19), iaiEnd: V(38), // 발도 준비 · 베고 착지 · 칼을 거둔 뒷모습
  };
  // 새 자세 그림 (16~35). 그림이 들어오면 ALT 자세를 쓰고, 없으면 위 SP 자세로 흉내 낸다.
  //   16 앉기 · 17 앉아 막기 · 18 앉아 쓸기 · 19 착지(웅크림)        ← _sil_crouch
  //   20~23 걷기 한 바퀴                                          ← _sil_walk
  //   24 도약 준비 · 25 솟구침 · 26 정점 · 27 낙하                   ← _sil_jump
  //   28 찌르기 준비 · 29 가로베기 준비 · 30 공중베기 준비 · 31 하단 준비 ← _sil_windup
  //   32 가벼운 맞음 · 33 막기 충격 · 34 일어서기 · 35 휘청임           ← _sil_hit
  const ALT = { bdash: V(36, -4, -6), // 뒤로 물러나는 그림이 있는 문파 (아미파)
    formation: V(37, 0, 10), // 땅에 손바닥을 짚어 진을 그림 (제갈세가)

    crouch: V(16), cguard: V(17), cblock: V(17, -4, -10), LOh: V(18, 0, 10), land: V(19),
    jump0: V(24), jump: V(25), jumpTop: V(26), fall: V(27),
    L1w: V(28, 0, -6), L2w: V(29), Aw: V(30, -6), LOw: V(31),
    hit: V(32, -2, -8), block: V(33, 0, -10), getup: V(34), stagger: V(35, -3, -12),
  };
  SP.jump0 = V(2, 4, 0, 8, 1.03, 0.9); SP.jumpTop = SP.jump; SP.hitH = SP.hit; // 세게 맞으면 원래 맞는 그림, 가볍게 맞으면 32번
  // 그림이 없을 때 대신 쓸 자세 번호 (차례로 따라간다)
  const FB = { 12: 6, 13: 3, 14: 2, 15: 0, 16: 12, 17: 12, 18: 5, 19: 2, 20: 0, 21: 0, 22: 0, 23: 0, 24: 2, 25: 3, 26: 3, 27: 3,
    28: 2, 29: 0, 30: 3, 31: 0, 32: 8, 33: 2, 34: 2, 35: 8, 36: 2, 37: 12, 38: 0 };
  const LYING = 10;
  // 사이 그림 번호 (그림이 들어오면 자동으로 쓴다)
  //   38~41 서서 숨쉬기 ← _sil_idle
  //   42~45 휘두르는 중간: 찌르기·가로베기·올려베기·쓸어베기 ← _sil_mid
  //   46~49 친 뒤 되돌아오는 중간: 같은 순서 ← _sil_follow
  //   50~53 걷기 사이 컷 (50·20·51·21·52·22·53·23 차례. 20~23 은 50~53 두 컷 사이를 다리까지 맞춰 만든 그림) ← _sil_walk2
  const MID = { L1h: 42, L2h: 43, L3h: 44, LOh: 45 }, FOLLOW = { L1h: 46, L2h: 47, L3h: 48, LOh: 49 };
  const WALK8 = [50, 20, 51, 21, 52, 22, 53, 23];
  // 그림마다 발이 나아간 거리가 다르면 그 거리만큼 시간을 나눠 준다 (한 걸음 = 네 컷, 0~1). 없으면 고르게 나눈다
  const WSTEP = { binggung: [0, 0.395, 0.52, 0.94, 1] };
  const walkIdx = (w, sp) => { const T = WSTEP[sp]; if (!T) return w * 8; const h = Math.floor(w * 2), r = w * 2 - h; let j = 0; while (j < 3 && r >= T[j + 1]) j++; return h * 4 + j + (r - T[j]) / (T[j + 1] - T[j]); };
  const SPRITE_H = 440; // 화면 기준 서 있는 키 (월드 픽셀)

  G.Fighter = class {
    constructor(sectKey, idx) {
      this.sect = typeof sectKey === 'string' ? G.SECTS[sectKey] : sectKey; this.mods = G.defaultMods(); this.idx = idx; this.sc = this.sect.scale || 1;
      this.meta = (G.SPRITE_META || {})[this.sect.sprite || this.sect.key] || [];
      const m0 = this.meta[0];
      this.spScale = m0 ? SPRITE_H * (this.sect.size || 1) / (m0.by - m0.top) : 1;
      this.name = this.sect.name + ' · ' + this.sect.title;
      this.reset(G.WORLD_W / 2 + (idx ? 330 : -330), idx ? -1 : 1);
    }
    reset(x, facing) {
      Object.assign(this, {
        x, y: 0, vx: 0, vy: 0, facing, hpMax: this.sect.hp, hp: this.sect.hp, lagHp: this.sect.hp, lagT: 0, qi: 0,
        state: 'intro', t: 0, move: null, moveKey: '', mf: 0, hitDone: [], contact: false, connected: false, stun: 0,
        airJumps: 1, airAtk: false, juggle: 0, comboScale: 1, koRot: 0, alpha: 1, lock: 0, ghost: false, invuln: 0, knock: false,
        buf: { a: 0, s: 0, up: 0, dashF: 0, dashB: 0, ult: 0 }, inp: G.EMPTY_PAD, walkPh: 0, curKey: 'intro', ultLink: false,
        holdBack: false, flashT: 0, landT: 0, turnT: 0, prevS: -1, fadeT: 0, fadeN: 3, swooshDone: {}, bleed: 0, chillT: 0, iceT: 0,
        gb: 0, gbT: 0, ex: false, cmd: false, wake: '', hist: [], clock: 0, projCD: 0, lastDir: 5,
      });
      this.vis = { ...SP.intro }; this.target = SP.intro;
      const s0 = this.meta[38] ? 38 : 0; this.mo = { a: s0, b: s0, fa: false, fb: false, t: 1, pt: 1, u: 1, dur: 1, ez: 'lin', blur: 0 }; this.idlePh = 0; this.leanX = 0; this.leanV = 0; this.swayA = 1.5; this.pv = null;
    }
    setState(s) { this.state = s; this.t = 0; if (s !== 'move') this.move = null; }
    faceTo(o) { if (Math.abs(o.x - this.x) > 4) { const nf = o.x > this.x ? 1 : -1; if (nf !== this.facing) this.turnT = 7; this.facing = nf; } }
    get actionable() { return this.state === 'idle' || this.state === 'walk' || this.state === 'guard' || this.state === 'crouch'; }
    // 바라보는 쪽 기준 숫자 방향 (6 = 앞, 4 = 뒤, 2 = 아래, 3 = 앞아래 …)
    dirNum(inp) {
      const f = this.facing > 0 ? inp.right : inp.left, b = this.facing > 0 ? inp.left : inp.right;
      const h = f && !b ? 1 : b && !f ? -1 : 0, v = inp.down ? -1 : inp.up ? 1 : 0;
      return 5 + h + v * 3;
    }
    // 최근 입력 기록에서 순서대로 나온 방향 찾기 (사이에 다른 방향이 끼어도 된다)
    cmdIn(seq, win) {
      let j = seq.length - 1;
      for (let i = this.hist.length - 1; i >= 0 && j >= 0; i--) {
        const e = this.hist[i]; if (this.clock - e.c > win) break;
        if (e.d === seq[j]) j--;
      }
      return j < 0;
    }
    tipW() { return [this.x + this.facing * 330, this.y - 270]; }

    // =========================================================== 갱신
    update(inp, opp, game) {
      this.t++; this.inp = inp; this.clock++; if (this.projCD > 0) this.projCD--;
      const dn = this.dirNum(inp);
      if (dn !== this.lastDir) { this.lastDir = dn; this.hist.push({ d: dn, c: this.clock }); if (this.hist.length > 16) this.hist.shift(); }
      if (this.gbT > 0) this.gbT--; else if (this.gb > 0) this.gb = Math.max(0, this.gb - 0.7);
      const b = this.buf; for (const k in b) if (b[k] > 0) b[k]--;
      if (inp.aP) b.a = 7; if (inp.sP) b.s = 7; if (inp.upP) b.up = 5; if (inp.ultP) b.ult = 6;
      if (inp.dashDir) { const d = inp.dashDir === 2 ? this.facing : inp.dashDir; if (d === this.facing) b.dashF = 6; else b.dashB = 6; }
      const fwd = this.facing > 0 ? inp.right : inp.left, back = this.facing > 0 ? inp.left : inp.right;
      const dirIn = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      const S = this.sect;
      this.holdBack = (back || inp.guard) && this.y >= 0; this.crouch = !!inp.down;
      if (this.invuln > 0) this.invuln--;
      if (this.flashT > 0) this.flashT--;
      if (this.landT > 0) this.landT--;
      if (this.turnT > 0) this.turnT--;
      if (this.lagT > 0) this.lagT--; else this.lagHp = Math.max(this.hp, this.lagHp - 0.45);
      if (this.state !== 'ko') this.qi = Math.min(100, this.qi + 0.03);
      if (this.bleed > 0) { this.bleed--; if (this.state !== 'ko' && this.hp > 1) this.hp = Math.max(1, this.hp - 0.035); if (this.bleed % 20 === 0 && game.fx) game.fx.ink(this.x, this.y - 200, -this.facing, 2, { red: 1, power: 4 }); }
      if (this.iceT > 0) this.iceT--;
      if (this.chillT > 0) { this.chillT--; if (this.chillT % 9 === 0 && game.fx && this.state !== 'ko') game.fx.frostBite(this); } // 한기: 걸음이 무거워지고 몸에서 서리가 떨어진다
      this.alpha = 1; this.ghost = false;
      const threat = opp.state === 'move' && Math.abs(opp.x - this.x) < 700;

      switch (this.state) {
        case 'idle': case 'walk': case 'guard': case 'crouch':
          this.faceTo(opp); this.comboScale = 1;
          if (this.tryAct(fwd, opp, game)) break;
          if (inp.guard || (back && threat)) { if (this.state !== 'guard') this.setState('guard'); this.vx *= 0.5; break; }
          // ↓ : 그 자리에 앉는다 (하단 막기는 ↓ + 뒤 / 막기)
          if (this.crouch) { this.vx *= 0.5; if (this.state !== 'crouch') this.setState('crouch'); break; }
          if (dirIn) {
            const f = dirIn === this.facing; this.vx = dirIn * (f ? S.walk : S.back) * (this.chillT > 0 ? 0.72 : 1);
            const st0 = Math.floor(this.walkPh / Math.PI);
            this.walkPh += (f ? 1 : -1) * (this.sect.sprite === 'heukmak' ? 0.17 : this.sect.sprite === 'binggung' ? 0.108 : this.meta[50] ? 0.1 : 0.16) * (Math.abs(this.vx) / 6); // 그려진 보폭만큼 나아가야 발이 미끄러지지 않는다 (청허자는 좁은 보폭으로 미끄러지듯 걷는다)
            if (Math.floor(this.walkPh / Math.PI) !== st0) G.audio.play('step', { f: this }); // 발이 땅에 닿는 순간
            if (this.state !== 'walk') this.setState('walk');
          } else { this.vx *= 0.6; if (this.state !== 'idle') this.setState('idle'); }
          break;
        case 'jump':
          // ↑를 누른 직후(4프레임 안) Z → 도약을 취소하고 상단 올려베기
          if (this.t <= 4 && b.a && inp.up && this.airJumps > 0 && !this.airAtk) { b.a = 0; this.y = 0; this.vy = 0; this.vx = 0; this.startMove('HI', opp, game); break; }
          this.vx = clamp(this.vx + dirIn * 0.35, -S.walk * 1.15, S.walk * 1.15);
          if (!this.airAtk && b.a) { b.a = 0; this.airAtk = true; this.startMove('A', opp, game); break; }
          if (b.up && this.airJumps > 0) {
            b.up = 0; this.airJumps--; this.vy = S.jump * 0.82; this.vx = dirIn * S.walk * 1.1;
            game.fx.mist(this.x, this.y - 10, 4, 60); G.audio.play('jump', { f: this });
          }
          break;
        case 'dash':
          if (this.mods.dashInv && this.t < 9) this.invuln = 2;
          if (this.t <= 10) this.vx = this.facing * S.dash * (1 - this.t / 14); else this.vx *= 0.8;
          if (this.t % 3 === 0) game.afterimage(this);
          if (this.t >= 15) this.setState('idle'); else if (this.t > 5) this.tryAct(fwd, opp, game);
          break;
        case 'bdash':
          if (this.t < (this.mods.dashInv ? 16 : 9)) this.invuln = 2;
          if (this.t <= 8) this.vx = -this.facing * S.dash * 0.8; else this.vx *= 0.75;
          if (this.t % 3 === 0 && this.t < 9) game.afterimage(this);
          if (this.t >= 17) this.setState('idle');
          break;
        case 'move': this.updateMove(opp, game); break;
        case 'hit': this.stun--; if (this.y >= 0) this.slide(0.87, game); if (this.stun <= 0 && this.y >= 0) this.setState('idle'); break;
        case 'block':
          // 밀쳐내기: 막는 중 공격 + 초식 (내공 1칸)
          if (b.a && b.s && this.qi >= G.QS && this.t >= 2) { b.a = b.s = 0; this.qi -= G.QS; game.pushblock(this, opp); break; }
          this.stun--; this.slide(0.84, game); if (this.stun <= 0) this.setState(back || inp.guard ? 'guard' : 'idle'); break;
        case 'roll':
          this.invuln = 2; this.koRot = lerp(this.koRot, 0, 0.3); this.vx = this.wakeDir * (this.t < 14 ? 15 : 15 * (1 - (this.t - 14) / 8)); if (this.t % 3 === 0) game.afterimage(this);
          if (this.t >= 22) { this.koRot = 0; this.setState('idle'); } break;
        case 'stagger': this.stun--; this.vx *= 0.85; if (this.stun <= 0) this.setState('idle'); break;
        case 'air': break;
        case 'down': {
          this.vx *= 0.85; this.invuln = 2; this.koRot = lerp(this.koRot, 1.5, 0.25);
          // 기상 선택: 뒤 = 뒤로 구르기 · 아래 = 늦게 일어나기 · 위/공격 = 빨리 일어나기
          if (!this.wake && this.t >= 6) { if (back) this.wake = 'roll'; else if (inp.down) this.wake = 'late'; else if (inp.up || b.a || b.up) this.wake = 'quick'; }
          const at = this.wake === 'quick' ? 20 : this.wake === 'late' ? 62 : this.wake === 'roll' ? 16 : 34;
          if (this.t >= at) {
            if (this.wake === 'roll') { this.wakeDir = -this.facing; this.setState('roll'); G.audio.play('roll', { f: this }); game.fx.dust(this.x, 0, 4, this.facing); }
            else this.setState('getup');
            if (this.wake && this.wake !== 'late' && game.fx) game.fx.text(this.x, this.y - 300, this.wake === 'roll' ? '구르기' : '낙법', '#5e554c', 44);
            this.wake = '';
          }
          break; }
        case 'getup': this.invuln = 2; this.koRot = lerp(this.koRot, 0, 0.25); if (this.t >= 16) { this.koRot = 0; this.setState('idle'); } break;
        case 'land': this.vx *= 0.6; if (this.t >= 4) this.setState('idle'); else if (this.t >= 2) this.tryAct(fwd, opp, game); break;
        case 'ko': if (this.y >= 0) this.vx *= 0.88; this.koRot = lerp(this.koRot, this.y >= 0 ? 1.5 : 0.6, 0.12); break;
        case 'locked': this.vx = 0; this.vy = 0; if (--this.lock <= 0 && this.state === 'locked') { this.setState('air'); this.vy = -3; } break;
        case 'win': case 'intro': this.vx *= 0.8; break;
      }

      if (this.state !== 'locked' && (this.y < 0 || this.vy < 0)) {
        this.vy += 1.25; this.y += this.vy;
        if (this.y >= 0) { this.y = 0; this.vy = 0; this.onLand(game); }
      }
      this.x = clamp(this.x + this.vx, 130, G.WORLD_W - 130);
      this.updateVisual();
    }

    // 밀려나기: 처음엔 빠르게, 느려지면 짧게 멈추고, 미끄러지는 동안 발밑에 흙먼지
    slide(fr, game) {
      this.vx *= Math.abs(this.vx) < 2.5 ? 0.68 : fr;
      if (Math.abs(this.vx) > 4 && this.t % 3 === 0 && game.fx) game.fx.dust(this.x - Math.sign(this.vx) * 30, 0, 1, -Math.sign(this.vx));
    }
    tryAct(fwd, opp, game) {
      const b = this.buf, M = this.sect.moves, down = this.inp.down;
      const full = this.qi >= 100;
      if ((b.ult || (b.a && b.s) || (b.s && this.cmdIn([2, 3, 6, 2, 3, 6], 34))) && full && M.ULT) { const c = !b.ult && !(b.a && b.s); b.ult = b.a = b.s = 0; this.startMove('ULT', opp, game); if (c) this.markCmd(game); return true; }
      if (full && ((b.a > 4 && !b.s) || (b.s > 4 && !b.a))) return false; // 동시 누르기 여유
      if (b.s) { b.s = 0; if (this.trySkill(fwd, opp, game)) return true; }
      if (b.a) { b.a = 0; this.startMove(down ? 'LO' : this.inp.up ? 'HI' : 'L1', opp, game); return true; }
      if (b.dashF) { b.dashF = 0; this.setState('dash'); G.audio.play('dash', { f: this }); game.fx.dust(this.x, 0, 3, -this.facing); return true; }
      if (b.dashB) { b.dashB = 0; this.setState('bdash'); G.audio.play('bdash', { f: this }); game.fx.dust(this.x, 0, 2, this.facing); return true; }
      if (b.up) {
        b.up = 0; const dirIn = (this.inp.right ? 1 : 0) - (this.inp.left ? 1 : 0);
        this.vy = this.sect.jump; this.vx = dirIn * this.sect.walk * 1.15; this.y = -1; this.airJumps = 1; this.airAtk = false;
        this.setState('jump'); G.audio.play('jump', { f: this }); game.fx.dust(this.x, 0, 3); return true;
      }
      return false;
    }

    // 초식: ↓↘→ / ↓↙← 커맨드면 피해 보너스 · 막기를 누른 채면 강화 초식 (내공 1칸)
    trySkill(fwd, opp, game, chainTo) {
      const M = this.sect.moves;
      const qcf = this.cmdIn([2, 3, 6], 18), qcb = this.cmdIn([2, 1, 4], 18);
      const key = qcf ? 'S2' : qcb ? 'S1' : fwd ? 'S2' : 'S1', m = M[key];
      if (!m || (chainTo && !chainTo.includes(key))) return false;
      if (m.proj && !m.proj[0].zone && !m.proj[0].trap && game.projs && game.projs.some((p) => p.owner === this && !p.zone && !p.trap && !p.done)) { G.audio.play('deny'); game.fx.text(this.x, this.y - 470, '아직 날아가는 중', '#5e554c', 40); return false; }
      const ex = this.inp.guard && this.qi >= G.QS;
      // 날리는 초식: 게이지가 모자라면 못 쓰고, 쓴 뒤 1.2초 동안은 다시 못 쓴다 (뒤에서 던지기만 하는 것 막기)
      if (m.proj && !ex) {
        const say = (t) => { if (!(game.ai && this === game.f2)) game.fx.text(this.x, this.y - 470, t, '#5e554c', 40); };
        if (this.projCD > 0) { say('아직 못 날린다'); return false; }
        if (this.qi < G.skillCost(m)) { say('내공 부족'); return false; }
      }
      if (m.proj) this.projCD = G.PROJ_CD;
      if (ex) this.qi -= G.QS; // 강화 초식은 내공 한 칸
      else this.qi = Math.max(0, this.qi - G.skillCost(m)); // 보통 초식도 필살 게이지를 조금 쓴다
      this.startMove(key, opp, game);
      this.ex = ex;
      if (ex) { game.fx.text(this.x, this.y - 520, '강화', '#a3241a', 60); G.audio.play('ex', { f: this }); game.flash = Math.max(game.flash, 0.3); }
      if (qcf || qcb) this.markCmd(game);
      return true;
    }
    markCmd(game) { this.cmd = true; this.hist.length = 0; if (game.fx) game.fx.text(this.x - this.facing * 40, this.y - 560, '정통', '#2b3a52', 40); }
    startMove(key, opp, game) {
      const m = this.sect.moves[key]; if (!m) return;
      if (game && game.onMoveStart) game.onMoveStart(this, key);
      if (m.ult) this.qi = Math.max(0, this.qi - 100); // 필살은 게이지를 모두 쓴다 (보통 초식의 소모는 trySkill 에서)
      this.state = 'move'; this.t = 0; this.move = m; this.moveKey = key; this.mf = 0;
      this.ex = false; this.cmd = false;
      this.hitDone = m.hits.map(() => false); this.contact = false; this.connected = false; this.ultLink = false; this.swooshDone = {};
      this.startVis = { ...this.vis };
      if (m.ult) game.startUlt(this);
      this.frameEvents(opp, game);
    }
    updateMove(opp, game) {
      const m = this.move; this.mf++;
      this.frameEvents(opp, game);
      if (this.state !== 'move' || this.move !== m) return;
      if (this.y >= 0 && !m.air) this.vx *= 0.84;
      const ch = m.chain;
      if (ch && this.mf >= ch.after && (ch.onContact ? this.contact : ch.onHit ? this.connected : true)) {
        const b = this.buf, fwd = this.facing > 0 ? this.inp.right : this.inp.left, to = ch.to, M = this.sect.moves;
        let next = null;
        if (to.includes('ULT') && this.qi >= 100 && (b.ult || (b.a && b.s) || (b.s && this.cmdIn([2, 3, 6, 2, 3, 6], 34)))) next = 'ULT';
        else if (b.s) { b.s = 0; if (this.trySkill(fwd, opp, game, to)) { b.a = b.ult = b.up = 0; return; } }
        else if (b.a) {
          // 연계 중 ↑/↓ + 공격은 마무리(3타)에만 적용: 띄우기 / 넘어뜨리기
          const up = this.inp.up, dn = this.inp.down;
          if (to.includes('FIN')) next = up && M.FINU ? 'FINU' : dn && M.FIND ? 'FIND' : 'FIN';
          else if (to.includes('L2')) next = 'L2'; // 연계 중 ↑·↓는 마무리 한 방에만 적용된다
        }
        if (next) { b.a = b.s = b.ult = b.up = 0; this.startMove(next, opp, game); return; }
      }
      if (this.mf >= m.total) { if (this.y < 0) { this.setState('jump'); this.airAtk = true; } else this.setState('idle'); }
    }
    frameEvents(opp, game) {
      const m = this.move, f = this.mf;
      if (m.vx) for (const [fr, v] of m.vx) if (fr === f) this.vx = this.facing * v;
      if (m.sfx) for (const [fr, s] of m.sfx) if (f === (LEAD[s] ? Math.max(0, fr - LEAD[s]) : fr)) G.audio.play(s, { f: this });
      if (m.onFrame) m.onFrame(f, this, opp, game);
      if (this.state !== 'move' || this.move !== m) return;
      // 휘두르기 먹선 (빗나가도 나옴)
      m.hits.forEach((h, i) => { if (h.sw && f === h.from && !this.swooshDone[i]) { this.swooshDone[i] = true; game.fx.swoosh(this, h.sw, this.moveKey, i); } });
      if (m.swoosh) for (const s of m.swoosh) if (s.f === f) game.fx.swoosh(this, s, this.moveKey, 0);
      if (game.fx.castFrame) game.fx.castFrame(this, f);
      if (m.proj) for (const s of m.proj) if (s.f === f) game.spawnProj(this, s);
      if (m.invuln && f >= m.invuln[0] && f < m.invuln[1]) this.invuln = 2;
      if (m.ghost && f >= m.ghost[0] && f < m.ghost[1]) this.ghost = true;
      if (m.vanish && f >= m.vanish[0] && f < m.vanish[1]) { this.alpha = 0.25; if (f % 2 === 0) game.afterimage(this); }
      if (m.ult && this.ultLink && this.curKey === 'dash') { this.alpha = 0.2; this.ghost = true; if (f % 2 === 0) game.afterimage(this); }
      if (m.mistTrail && f >= m.mistTrail[0] && f < m.mistTrail[1]) game.fx.mist(this.x - this.facing * 40, -rand(30, 160), 1, 90, -this.facing);
      if (m.mistAura && f % 4 === 0 && f < 32) game.fx.mist(this.x + rand(-80, 80), -rand(40, 320), 1, 70);
      if (m.petals && f >= m.petals[0] && f < m.petals[1] && f % 2 === 0) { const tp = this.tipW(); game.fx.petals(tp[0], tp[1], 2, 0.8); }
    }
    onLand(game) {
      const s = this.state;
      this.landT = 6;
      if (s === 'jump' || (s === 'move' && this.move && this.move.air)) { this.setState('land'); G.audio.play('land', { f: this }); game.fx.dust(this.x, 0, 3); this.airJumps = 1; }
      else if (s === 'air') {
        this.juggle = 0;
        if (this.knock || this.hp <= 0) { this.setState('down'); this.koRot = 0.9; G.audio.play(this.hp <= 0 ? 'knockKO' : 'knock', { f: this }); game.fx.dust(this.x, 0, 6); game.shake(5); }
        else this.setState('land');
        this.knock = false;
      } else if (s === 'ko') { G.audio.play('knockKO', { f: this }); game.fx.dust(this.x, 0, 8); game.shake(6); }
    }

    // =========================================================== 자세 (스프라이트)
    poseOf(name) { const a = ALT[name]; if (a && this.meta[a.s]) return a; const p = SP[name] || SP.idle; return p.flip && this.meta[p.s] && this.meta[p.s].nf ? { ...p, flip: false } : p; } // nf: 이미 뒤로 날아가는 모습으로 그려진 그림은 뒤집지 않는다
    idleS() { return 38; } // 서 있는 그림은 한 장으로 고정 (네 장을 돌리면 키가 달라 몸이 들썩인다)
    realS(s) { for (let n = 0; !this.meta[s] && n < 4; n++) s = FB[s] ?? 0; return s; }
    // 자세 바꾸기: 지금 보이는 그림에서 새 그림으로 dur 프레임에 걸쳐 몸이 움직인다 (morph.js)
    poseTo(s, flip, dur, ez = 'out', blur = 0) {
      const m = this.mo; if (m.b === s && m.fb === !!flip) return;
      const cur = m.t > 0.5 ? [m.b, m.fb] : [m.a, m.fa];
      this.mo = { a: cur[0], fa: cur[1], b: s, fb: !!flip, t: 0, pt: 0, u: 0, dur: Math.max(1, dur), ez, blur };
    }
    tickMorph(tg) {
      const m = this.mo;
      if (tg.loop && m.t >= 1) { // 걷기 · 숨쉬기: 끊김 없이 이어지는 고리
        const [a, b, t] = tg.loop; const same = m.loopA === a && m.loopB === b;
        this.mo = { a, b, fa: false, fb: false, t, pt: same ? m.pt : (m.loopA === b && m.loopB === a ? 1 - m.pt : t < 0.5 ? 0 : 1), u: 1, dur: 1, ez: 'lin', blur: 0, loopA: a, loopB: b, isLoop: true }; return;
      }
      if (m.isLoop) { m.isLoop = false; const nb = m.t >= 0.5 ? m.b : m.a; this.mo = { a: nb, b: nb, fa: false, fb: false, t: 1, pt: 1, u: 1, dur: 1, ez: 'lin', blur: 0 }; if (tg.s !== nb || tg.flip) this.poseTo(tg.s, tg.flip, tg.dur || 3, tg.ez2, tg.blur); }
      const n = this.mo; if (n.u < 1) { n.u = Math.min(1, n.u + 1 / n.dur); n.t = n.ez === 'io' ? n.u * n.u * (3 - 2 * n.u) : n.ez === 'out' ? 1 - (1 - n.u) * (1 - n.u) : n.u; }
    }
    updateVisual() {
      let tg, k = 0.35, s = this.state;
      if (s === 'move') {
        const m = this.move, f = this.mf; let acc = 0, prev = this.startVis || this.vis, found = false;
        for (let j = 0; j < m.frames.length; j++) {
          const [d, name, ez] = m.frames[j];
          let p = this.poseOf(name);
          // 초식이 끝나 서는 자세는 기본 서기(0) 대신 숨쉬기 그림으로 (끝난 뒤 그림이 한 번 더 튀지 않게)
          if (name === 'idle' && p.s === 0 && this.meta[38]) p = { ...p, s: G.morph.ok ? 38 : this.idleS() };
          if (f < acc + d) {
            const t = clamp((f - acc + 1) / d, 0, 1), e = (G.ease[ez] || G.ease.lin)(t);
            const nx = m.frames[j + 1], windup = nx && nx[2] === 'snap';
            // 준비 자세(다음이 내려치기)는 처음부터 보여 준다 — 힘을 모으는 모습이 눈에 남게
            const on = ez === 'snap' || windup || G.morph.ok || t >= 0.4;
            tg = { dur: ez === 'snap' ? 2 : windup ? Math.min(5, Math.max(2, d - 1)) : ez === 'io' ? 8 : Math.min(4, d), ez2: ez === 'io' ? 'io' : 'out', blur: ez === 'snap' ? 0.5 : 0, s: on ? p.s : prev.s, rot: lerp(prev.rot, p.rot, e), dx: lerp(prev.dx, p.dx, e), dy: lerp(prev.dy, p.dy, e), sx: lerp(prev.sx, p.sx, e), sy: lerp(prev.sy, p.sy, e), flip: (on ? p.flip : prev.flip) };
            // 사이 그림: 준비 자세 마지막 한두 프레임엔 휘두르는 중간 그림, 친 뒤 돌아올 땐 따라 휘두른 그림 (그림이 있을 때만)
            const mid = windup && MID[nx[1]], fol = j > 0 && FOLLOW[m.frames[j - 1][1]];
            if (mid && acc + d - f <= Math.max(1, Math.round(d * 0.25)) && this.meta[mid]) { tg.s = mid; tg.dur = 1; tg.blur = 0.7; }
            else if (fol && ez === 'io' && t < 0.45 && this.meta[fol]) { tg.s = fol; tg.dur = 4; tg.ez2 = 'out'; }
            this.curKey = name; found = true; break;
          }
          acc += d; prev = p;
        }
        if (!found) { tg = { ...prev }; }
        k = 0.85;
      } else {
        const map = { guard: this.crouch ? 'cguard' : 'guard', block: this.crouch ? 'cblock' : 'block', walk: 'idle', jump: this.t < 4 ? 'jump0' : this.vy < -9 ? 'jump' : this.vy < 4 ? 'jumpTop' : 'fall', hit: this.hitHeavy ? 'hitH' : 'hit', locked: 'hit', roll: 'getup', ko: this.y < -20 ? 'air' : 'ko' };
        tg = { ...this.poseOf(map[s] || s) };
        const DUR = { hit: 2, block: 2, guard: 4, crouch: 4, jump: this.t < 4 ? 2 : 6, fall: 5, land: 2, dash: 3, bdash: 3, air: 3, down: 4, ko: 4, getup: 7, roll: 4, win: 11, stagger: 4, locked: 2, idle: 7, walk: 4 };
        tg.dur = DUR[s] || 4; tg.ez2 = s === 'idle' || s === 'win' || s === 'getup' ? 'io' : 'out'; tg.blur = s === 'hit' ? 0.5 : s === 'dash' ? 0.32 : 0;
        // 가만히 서 있을 때: 그림 한 장으로 굳게 서고, 살아 있는 느낌은 옷자락 · 머리카락의 느린 흔들림(morph.js)으로만 낸다
        if ((s === 'idle' || s === 'intro') && this.meta[38]) tg.s = 38;
        if (s === 'walk') {
          const ph = this.walkPh;
          const wc = (((ph / (2 * Math.PI)) % 1) + 1) % 1;
          if (this.meta[20]) {
            const n8 = this.meta[50] ? 8 : 4, WT = n8 === 8 && WSTEP[this.sect.sprite], wi = (w) => (n8 === 8 ? walkIdx(w, this.sect.sprite) : w * n8), at = (i) => { i = ((i % n8) + n8) % n8; return n8 === 8 ? WALK8[i] : 20 + i; };
            if (G.morph.ok) {
              const fw = this.vx * this.facing >= 0;
              if (this.t <= 1 && !this.mo.isLoop) this.walkIn = true;
              if (this.walkIn) { tg.s = at(fw ? 1 : -1); if (this.mo.t >= 1 && this.mo.b === tg.s) { this.walkIn = false; this.walkPh = WT ? Math.PI * (fw ? WT[1] + 1e-4 : WT[3] - 1) : (fw ? 1 : -1) * 2 * Math.PI / n8; } }
              if (!this.walkIn) { const c2 = wi((((this.walkPh / (2 * Math.PI)) % 1) + 1) % 1), i = Math.floor(c2), q = c2 - i; tg.loop = [at(i), at(i + 1), q]; tg.s = at(q < 0.5 ? i : i + 1); }
            } else tg.s = at(Math.floor(wi(wc))); if (n8 === 8) tg.rot += Math.sin(ph * 2) * 0.5; else { tg.dy -= Math.abs(Math.sin(ph * 2)) * 4; tg.rot += Math.sin(ph * 2) * 0.8; } } // 걷기 그림이 있으면 한 바퀴 4컷 (한 걸음마다 몸이 살짝 뜬다)
          else { tg.dy -= Math.abs(Math.sin(ph)) * 7; tg.rot += Math.sin(ph) * 2.5 + 3; tg.sy *= 1 - Math.abs(Math.cos(ph)) * 0.015; }
        }
        k = s === 'ko' || s === 'down' ? 0.2 : 0.4;
      }
      if (this.landT > 0) { tg.sy *= 1 - this.landT * 0.012; tg.sx *= 1 + this.landT * 0.008; }
      if (this.turnT > 0 && s !== 'move') { const e = this.turnT / 7; tg.sx *= 1 - e * e * 0.22; } // 돌아설 때 한순간 몸을 좁혔다 편다
      const v = this.vis;
      // 자세 잇기를 쓸 수 있으면 두 그림 사이를 움직여 잇고, 없으면 상태가 바뀔 때만 2프레임 짧게 겹친다
      if (G.morph.ok) {
        if (!tg.loop || this.mo.t < 1) this.poseToSoft(tg);
        this.tickMorph(tg); this.fadeT = 0; v.s = this.mo.t > 0.5 ? this.mo.b : this.mo.a;
      } else if (tg.s !== v.s) { const soft = !(s === 'move' || s === 'walk' || (s === 'idle' && tg.s >= 38 && tg.s <= 41 && v.s >= 38 && v.s <= 41)); this.prevS = v.s; this.prevFlip = v.flip; this.fadeN = soft ? 2 : 0; this.fadeT = this.fadeN; v.s = tg.s; }
      // 옷자락 · 머리카락: 움직임보다 늦게 따라오다가 멈추면 앞으로 한 번 쏠린다
      { const vr = this.vx * this.facing, want = clamp(-vr * 1.5, -30, 30); this.leanV = (this.leanV + (want - this.leanX) * 0.13) * 0.80; this.leanX = clamp(this.leanX + this.leanV, -44, 44);
        const still = s === 'idle' || s === 'intro' || s === 'win' || s === 'ko' || s === 'down'; this.swayT = (this.swayT ?? this.idx * 37) + (still ? 0.42 : 1);
        this.swayA = lerp(this.swayA, s === 'ko' || s === 'down' ? 0.3 : (still ? 1.1 : 1.7) + Math.min(3.2, Math.abs(this.vx) * 0.22 + Math.abs(this.vy) * 0.1), 0.15); }
      v.flip = tg.flip;
      for (const key of ['rot', 'dx', 'dy', 'sx', 'sy']) v[key] = lerp(v[key], tg[key], k);
      if (this.fadeT > 0) this.fadeT--;
    }
    poseToSoft(tg) { const m = this.mo; if (m.isLoop) return; if (m.b !== tg.s || m.fb !== !!tg.flip) this.poseTo(tg.s, tg.flip, tg.dur || 3, tg.ez2, tg.blur); }
    drawSprite(ctx, s, flip, alpha) {
      // 그림이 없는 자세는 비슷한 자세로 대신한다 (FB 표)
      for (let n = 0; !this.meta[s] && n < 4; n++) s = FB[s] ?? 0;
      const m = this.meta[s], img = G.img['atl/' + (this.sect.sprite || this.sect.key)];
      if (!m || !img) return;
      // 시트마다 그려진 크기가 달라 자세별 보정값 k 를 곱한다 (meta.js)
      const S = this.spScale * (m.k || 1), ax = m.wx ?? (s === 3 ? m.cx : m.fx); // 걷기 그림은 몸통 기준으로 고정 (발 기준이면 앞뒤로 튐)
      ctx.save(); ctx.globalAlpha *= alpha;
      if (flip) ctx.scale(-1, 1);
      const fr = img.frames && img.frames[s];
      if (fr) ctx.drawImage(fr, -ax * S, -m.by * S, m.w * S, m.h * S); else if (!img.frames) ctx.drawImage(img, m.ax, m.ay, m.w, m.h, -ax * S, -m.by * S, m.w * S, m.h * S);
      ctx.restore();
    }
    drawBody(ctx, q0) {
      const v = this.vis, pivot = -SPRITE_H * 0.45;
      ctx.save();
      ctx.translate(this.x, this.y); ctx.scale(this.facing, 1);
      if (this.koRot && v.s !== LYING && v.s !== 9) ctx.rotate(-this.koRot);
      ctx.translate(v.dx, v.dy);
      ctx.translate(0, pivot); ctx.rotate(v.rot * D2R); ctx.translate(0, -pivot);
      ctx.scale(v.sx, v.sy);
      if (G.morph.ok) {
        const q = clamp((q0 || 1) * (this.sect.size || 1) * 1.05, 0.35, 1), cv = G.morph.draw(this, this.mo, q);
        if (cv) { const z = this.sect.size || 1, M = G.morph; ctx.drawImage(cv, 0, 0, M.vw, M.vh, M.X0 * z, M.Y0 * z, M.WW * z, M.WH * z); ctx.restore(); return; }
      }
      this.drawSprite(ctx, v.s, v.flip, 1);
      // 앞 그림을 위에 엷게 겹쳐 서서히 지운다 (몸이 비쳐 보이지 않게 새 그림은 늘 진하게)
      if (this.fadeT > 0 && this.prevS >= 0 && this.prevS !== v.s) { const e = this.fadeT / this.fadeN; this.drawSprite(ctx, this.prevS, this.prevFlip, e * (2 - e) * 0.6); }
      ctx.restore();
    }
    drawShadow(ctx) { // 넓고 옅은 그림자 + 발밑의 짙은 접지 그림자
      const h = -this.y, s = Math.max(0.35, 1 - h / 420), down = this.state === 'down' || this.state === 'ko' || this.state === 'getup';
      const T = G.shadowTex || (G.shadowTex = (() => { const c = G.makeCanvas(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(14,10,8,1)'); g.addColorStop(0.35, 'rgba(14,10,8,0.62)'); g.addColorStop(0.7, 'rgba(14,10,8,0.18)'); g.addColorStop(1, 'rgba(14,10,8,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })());
      const w = (down ? 480 : 380) * s * (this.sect.size || 1);
      ctx.save(); ctx.globalAlpha = 0.42 * s; ctx.drawImage(T, this.x - w / 2 - 14, 4 - w * 0.075, w, w * 0.15);
      ctx.globalAlpha = 0.6 * s * s; ctx.drawImage(T, this.x - w * 0.33, 1 - w * 0.03, w * 0.66, w * 0.06); ctx.restore();
    }
    drawTrail() { /* 먹선은 fx.swoosh 로 대체 */ }
  };
})(window.G);
