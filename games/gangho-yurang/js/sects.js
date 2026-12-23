'use strict';
// =====================================================================
//  강호유랑 — sects: 문파 데이터 (기술 · 프레임 데이터 · 판정)
//  자세 이름은 fighter.js 의 SP 표(스프라이트 0~15)로 이어진다.
//  판정 box: [앞 시작, 위, 앞 끝, 아래] (발 기준, 오른쪽을 볼 때)
//  lv: 'high'(상단: 서서 막기) · 'mid'(중단: 어느 막기든) · 'low'(하단: 앉아 막기)
// =====================================================================
(function (G) {
  // ----- 일반 공격: Z 중단 1회 · 앞+Z 상단 · ↓+Z 하단 · 공중 Z
  function normals(o = {}) {
    const s = o.sp || 0, D = o.dmg || 1, R = o.reach || 1;
    const box = (b) => [b[0] * R, b[1], b[2] * R, b[3]];
    const sw = (w) => Object.assign({}, w, { x: w.x * R, w: w.w * R });
    const fist = o.fist;
    return {
      L1: { name: '베기', frames: [[4 + s, 'L1w', 'out'], [3, 'L1h', 'snap'], [11 + s, 'idle', 'io']], vx: [[4 + s, 7]], sfx: [[4 + s, 'swingL']],
        hits: [{ from: 4 + s, to: 7 + s, box: box([60, -265, 320, -175]), dmg: 5 * D, stun: 17, kb: 7, lvl: 'L', lv: 'mid', ang: 0,
          sw: fist ? { img: 'fx_impact_02', x: 230 * R, y: -260, w: 260, a: 0.7 } : sw({ img: 'fx_thrust_01', x: 250, y: -285, w: 560 }) }],
        chain: { after: 6 + s, onContact: true, to: ['L2', 'S1', 'S2', 'ULT'] } },
      // 연계 2타: 1타가 닿은 뒤 Z
      L2: { name: '가로베기', frames: [[4 + s, 'L2w', 'out'], [3, 'L2h', 'snap'], [12 + s, 'idle', 'io']], vx: [[4 + s, 7]], sfx: [[4 + s, 'swingL']],
        hits: [{ from: 4 + s, to: 7 + s, box: box([40, -330, 330, -130]), dmg: 5 * D, stun: 19, kb: 6, lvl: 'L', lv: 'mid', ang: 0.6,
          sw: fist ? { img: 'fx_impact_02', x: 230 * R, y: -250, w: 280, a: 0.7 } : sw({ img: 'fx_slash_03', x: 180, y: -240, w: 600 }) }],
        chain: { after: 6 + s, onHit: true, to: ['FIN', 'S1', 'S2', 'ULT'] } },
      // 연계 3타 (마무리): 2타가 맞은 뒤 Z — 회전베기로 넘어뜨림
      FIN: { name: '연계 마무리', frames: [[5, 'spinW', 'out'], [4, 'spinA', 'lin'], [4, 'spinB', 'lin'], [4, 'spinD', 'snap'], [18, 'idle', 'io']], vx: [[5, 10]], sfx: [[5, 'spin'], [9, 'swingH']],
        onFrame(f, me, opp, game) { if (f === 1) game.fx.text(me.x + me.facing * 40, me.y - 480, '3연계', '#a3241a', 70); },
        hits: [{ from: 9, to: 14, box: box([-20, -380, 340, -40]), dmg: 9 * D, stun: 26, kb: 14, kbY: -15, knock: true, lvl: 'H', lv: 'mid', ang: -0.5,
          sw: fist ? { img: 'fx_impact_01', x: 220 * R, y: -220, w: 420, a: 0.85 } : sw({ img: 'fx_slash_02', x: 170, y: -250, w: 760, rot: -12 }) }],
        chain: { after: 16, onHit: true, to: ['S1', 'S2', 'ULT'] } },
      // 3연계 마무리 변형: ↑ + Z = 하늘로 띄우는 올려베기 / ↓ + Z = 다리를 쓸어 넘어뜨림
      FINU: { name: '연계 마무리 · 상단', frames: [[5, 'L3w', 'out'], [4, 'L3h', 'snap'], [20, 'idle', 'io']], vx: [[5, 9]], sfx: [[5, 'spin'], [8, 'swingH']],
        onFrame(f, me, opp, game) { if (f === 1) game.fx.text(me.x + me.facing * 40, me.y - 480, '3연계 · 상단', '#a3241a', 66); },
        hits: [{ from: 8, to: 13, box: box([-10, -460, 330, -60]), dmg: 9 * D, stun: 30, kb: 5, kbY: -31, knock: true, lvl: 'H', lv: 'mid', ang: -1.3,
          sw: fist ? { img: 'fx_impact_01', x: 200 * R, y: -330, w: 420, a: 0.85 } : sw({ img: 'fx_slash_02', x: 150, y: -300, w: 760, rot: -60 }) }],
        chain: { after: 15, onHit: true, to: ['S1', 'S2', 'ULT'] } },
      FIND: { name: '연계 마무리 · 하단', frames: [[5, 'LOw', 'out'], [4, 'LOh', 'snap'], [20, 'crouch', 'io']], vx: [[5, 11]], sfx: [[5, 'spin'], [8, 'swingH']],
        onFrame(f, me, opp, game) { if (f === 1) game.fx.text(me.x + me.facing * 40, me.y - 480, '3연계 · 하단', '#a3241a', 66); },
        hits: [{ from: 8, to: 13, box: box([20, -170, 350, 10]), dmg: 9 * D, stun: 30, kb: 9, kbY: -7, knock: true, lvl: 'H', lv: 'mid', ang: 0.35,
          sw: fist ? { img: 'fx_dust_01', x: 220 * R, y: -40, w: 420, a: 0.9 } : sw({ img: 'fx_slash_02', x: 200, y: -90, w: 700, rot: 22 }) }],
        chain: { after: 15, onHit: true, to: ['S1', 'S2', 'ULT'] } },
      // 상단 올려베기 (↑ + Z): 맞으면 상대가 위로 뜬다. 서서 막아야 함
      HI: { name: '상단 올려베기', frames: [[7 + s, 'L3w', 'out'], [4, 'L3h', 'snap'], [17 + s, 'idle', 'io']], vx: [[7 + s, 6]], sfx: [[7 + s, 'swingH']], armor: o.armorHi ? [2, 7 + s] : null,
        hits: [{ from: 7 + s, to: 11 + s, box: box([30, -430, 300, -80]), dmg: 8 * D, stun: 26, kb: 4, kbY: -25, lvl: 'H', lv: 'high', ang: -1.2, chip: 1,
          sw: fist ? { img: 'fx_impact_01', x: 200 * R, y: -300, w: 380, a: 0.8 } : sw({ img: 'fx_slash_03', x: 150, y: -280, w: 640, fy: true }) }],
        chain: { after: 10 + s, onHit: true, to: ['L2', 'S1', 'S2', 'ULT'] } },
      LO: { name: '하단 쓸어베기', frames: [[6 + s, 'LOw', 'out'], [4, 'LOh', 'snap'], [15 + s, 'crouch', 'io']], vx: [[6 + s, 8]], sfx: [[6 + s, 'swingL']],
        hits: [{ from: 6 + s, to: 10 + s, box: box([40, -160, 330, 10]), dmg: 6 * D, stun: 18, kb: 7, lvl: 'L', lv: 'low', ang: 0.3,
          sw: fist ? { img: 'fx_dust_01', x: 200 * R, y: -40, w: 360, a: 0.8 } : sw({ img: 'fx_slash_03', x: 200, y: -90, w: 560, rot: 28 }) }],
        chain: { after: 9 + s, onContact: true, to: ['S1', 'S2', 'ULT'] } },
      A: { name: '공중 내려찍기', air: true, frames: [[4, 'Aw', 'out'], [5, 'Ah', 'snap'], [10, 'fall', 'io']], sfx: [[4, 'swingL']],
        hits: [{ from: 4, to: 9, box: box([0, -290, 290, 30]), dmg: 6 * D, stun: 18, kb: 6, lvl: 'L', lv: 'high', ang: 1.0,
          sw: fist ? { img: 'fx_impact_02', x: 160, y: -160, w: 300, a: 0.7 } : sw({ img: 'fx_slash_03', x: 130, y: -170, w: 480, rot: 15 }) }] },
    };
  }

  // ----- 필살 틀 ①: 세 번 스쳐 베고 상대 위치에서 큰 이펙트 (화산 · 팽가)
  function linkUlt(name, slash, fin) {
    return { name, cost: 100, ult: true, invuln: [0, 60],
      frames: [[4, 'ahW', 'out'], [6, 'dash', 'lin'], [4, 'L2h', 'snap'], [6, 'dash', 'lin'], [4, 'L3h', 'snap'], [6, 'dash', 'lin'], [4, 'Hh', 'snap'], [34, 'ultEnd', 'out'], [10, 'idle', 'io']],
      onFrame(f, me, opp, game) {
        if (f === 4) { me.ultLink = Math.abs(opp.x - me.x) < 680 && (opp.x - me.x) * me.facing > -60 && opp.state !== 'ko'; if (me.ultLink) game.lockVictim(opp, 80); }
        if (!me.ultLink) { if (f >= 4 && f < 10) me.vx = me.facing * 24; return; }
        if (f === 9 || f === 19 || f === 29) {
          me.x = G.clamp(opp.x + me.facing * 190, 150, G.WORLD_W - 150); me.vx = 0;
          me.faceTo(opp); game.ultSlash(me, opp, slash, f === 29);
        }
        if (f === 44) game.ultFinish(me, opp, fin, 'bloom');
      },
      sfx: [[4, 'vanish'], [14, 'vanish'], [24, 'vanish']] };
  }
  // ----- 필살 틀 ②: 하늘에서 거대한 이펙트가 떨어짐 (종남 · 소림 · 당가)
  function dropUlt(name, fin) {
    return { name, cost: 100, ult: true, invuln: [0, 40],
      frames: [[10, 'ultRaise', 'out'], [24, 'ultRaise', 'lin'], [6, 'ultDown', 'snap'], [30, 'ultDown', 'lin'], [12, 'idle', 'io']],
      onFrame(f, me, opp, game) {
        if (f === 10) { me.ultX = opp.x; game.fx.mountainSword(me.ultX, 0, me); G.audio.play('ultCast', { f: me }); }
        if (f === 34) game.ultFinish(me, opp, fin, 'msword');
      } };
  }

  // ----- 필살 틀 ③: 한 호흡에 베고 지나가 등 뒤에 착지한다. 한 박자 고요 → 칼을 거두는 순간 칼금이 잇달아 터진다 (무형검)
  function flashUlt(name) {
    const N = 8, F0 = 50, GAP = 4, END = F0 + N * GAP + 5; // 첫 칼금 · 간격 · 마지막 큰 칼금
    return { name, cost: 100, ult: true, invuln: [0, END + 6],
      frames: [[14, 'iaiW', 'out'], [5, 'dash', 'snap'], [END - 15, 'iaiLand', 'out'], [18, 'iaiEnd', 'io'], [14, 'idle', 'io']],
      onFrame(f, me, opp, game) {
        const S = game.fx.styleOf(me);
        if (f === 14) {
          const dx = (opp.x - me.x) * me.facing; me.ultLink = dx > -60 && dx < 760 && opp.y > -210 && opp.invuln <= 0 && !['ko', 'down', 'getup'].includes(opp.state);
          me.ultX0 = me.x; me.ultX = G.clamp(me.ultLink ? opp.x + me.facing * 430 : me.x + me.facing * 760, 150, G.WORLD_W - 150);
          if (me.ultLink) { game.lockVictim(opp, 200); if (Math.abs(me.ultX - opp.x) < 260) opp.x = me.ultX - me.facing * 300; } // 벽에 몰린 상대는 조금 당겨 등 뒤에 설 자리를 만든다
          G.audio.play('ultCast', { f: me }); S.dash(game.fx, me, me.x, me.ultX); game.shake(14); game.flash = 0.7; game.fx.dimT = Math.max(game.fx.dimT, 110);
        }
        if (f >= 14 && f < 18) { me.x = me.ultX0 + (me.ultX - me.ultX0) * (f - 13) / 4; me.vx = 0; game.afterimage(me); }
        if (f === 19) { me.vx = me.facing * 9; G.audio.play('land', { f: me }); if (me.ultLink) S.still(game.fx, me, opp); else game.fx.dust(me.x, 0, 6, me.facing); }
        if (f > 19 && f < 30 && f % 3 === 0) game.fx.dust(me.x - me.facing * 40, 0, 1, me.facing);
        if (f === 44) G.audio.play('sheath', { f: me }); // 착
        if (!me.ultLink) return;
        const i = (f - F0) / GAP;
        if (i >= 0 && i < N && Number.isInteger(i)) game.ultTick(me, opp, 2, i, N);
        if (f === END) { game.fx.dimT = Math.max(game.fx.dimT, 40); S.finalBurst(game.fx, me, opp); game.hitDirect(me, opp, 19, { launch: -17, kb: 9, red: true, ult: true }); }
      } };
  }

  // 모든 문파의 힘은 같다: 체력 100 · 일반 공격 같은 수치 · 초식1 합 11 · 초식2 합 10 (보통 초식은 내공 없이 · 강화는 1칸) · 필살 35 · 막기 깎임 0.7
  G.QS = 100 / 3; // 내공 한 칸 (모두 세 칸)
  // 초식을 쓰면 필살 게이지가 줄어든다: 날리는 초식(암기·장풍·부채·독안개·진) 20, 몸으로 쓰는 초식 15
  G.SKILL_COST = { melee: 15, ranged: 20 };
  G.skillCost = (m) => (m.proj ? G.SKILL_COST.ranged : G.SKILL_COST.melee);
  G.PROJ_CD = 72;        // 날리는 초식 재사용 대기 (1.2초). 게이지가 모자라면 날리는 초식은 못 쓴다
  G.PROJ_FAR = 960;      // 이보다 멀리서 맞히면 (화면 반) 피해 · 밀려남 절반
  G.PROJ_QI = 2;         // 날리는 초식으로 맞혔을 때 게이지 (가까이 맞히면 7)
  G.SECTS = {
    hwasan: {
      key: 'hwasan', sprite: 'hwasan', name: '화산파', title: '매화검수', hanja: '華山', seal: '華',
      desc: '빠른 쾌검으로 몰아친다. 연속 공격과 순간 접근에 능하지만 몸이 가볍다.',
      hp: 90, walk: 8.6, back: 6.2, dash: 26, jump: -27, chipMul: 0.7, scale: 1.15, size: 1,
      img: { full: 'hwasan_full', portrait: 'hwasan_portrait', cutin: 'hwasan_cutin' }, ultFx: 'fx_ult_hwasan',
      face: { cx: 0.635, cy: 0.375, r: 0.175 },
      skills: [
        { key: 'S1', name: '매화낙영', input: '초식', desc: '꽃잎을 흩뿌리는 회전 베기 (2타)' },
        { key: 'S2', name: '암향부동', input: '앞 + 초식', desc: '그림자처럼 스쳐 지나가며 찌른다' },
        { key: 'ULT', name: '매화만개', input: '공격 + 초식', desc: '필살 · 세 번 스쳐 베고 매화를 피운다' },
      ],
      moves: Object.assign(normals({ sp: 0 }), {
        S1: { name: '매화낙영', cost: 25, frames: [[6, 'spinW', 'out'], [4, 'spinA', 'lin'], [4, 'spinB', 'lin'], [4, 'spinC', 'lin'], [4, 'spinD', 'lin'], [16, 'idle', 'io']],
          vx: [[6, 10]], sfx: [[6, 'spin'], [7, 'swingL'], [17, 'swingH']], petals: [6, 22],
          hits: [{ from: 7, to: 11, box: [-50, -230, 300, 0], dmg: 5, stun: 18, kb: 4, lvl: 'L', ang: 0.2, petals: 10, sw: { img: 'fx_slash_01', x: 110, y: -210, w: 640, fx: true } },
                 { from: 17, to: 22, box: [-40, -390, 320, -50], dmg: 6, stun: 24, kb: 13, lvl: 'H', ang: -0.6, petals: 16, sw: { img: 'fx_slash_02', x: 160, y: -260, w: 720, rot: -12 } }],
          chain: { after: 26, onHit: true, to: ['ULT'] } },
        S2: { name: '암향부동', cost: 30, frames: [[3, 'ahW', 'out'], [7, 'dash', 'lin'], [3, 'ahH', 'snap'], [14, 'idle', 'io']],
          invuln: [2, 8], ghost: [2, 10], vanish: [2, 10], sfx: [[2, 'vanish'], [10, 'swingH']],
          onFrame(f, me, opp) { if (f >= 3 && f < 10) { me.vx = me.facing * 31; } if (f === 10) { me.vx = me.facing * 4; me.faceTo(opp); } },
          hits: [{ from: 10, to: 13, box: [50, -285, 380, -185], dmg: 10, stun: 22, kb: 10, lvl: 'H', ang: 0, petals: 8, sw: { img: 'fx_thrust_01', x: 290, y: -285, w: 780 } }],
          chain: { after: 13, onHit: true, to: ['ULT'] } },
        ULT: linkUlt('매화만개', 7, 14),
      }),
    },

    jongnam: {
      key: 'jongnam', sprite: 'jongnam', name: '종남파', title: '운해검객', hanja: '終南', seal: '終',
      desc: '정직한 중검. 단단한 막기와 상대의 수를 읽는 간파에 능하다.',
      hp: 110, walk: 7.8, back: 6.0, dash: 23, jump: -26, chipMul: 0.7, scale: 1.15, size: 1,
      img: { full: 'jongnam_full', portrait: 'jongnam_portrait', cutin: 'jongnam_cutin' }, ultFx: 'fx_ult_jongnam',
      face: { cx: 0.568, cy: 0.283, r: 0.172 },
      skills: [
        { key: 'S1', name: '종남일기', input: '초식', desc: '간파 자세 · 공격을 받아내면 즉시 반격' },
        { key: 'S2', name: '운해검류', input: '앞 + 초식', desc: '구름을 타듯 미끄러지며 길게 벤다' },
        { key: 'ULT', name: '태을검강', input: '공격 + 초식', desc: '필살 · 하늘에서 산만 한 검강을 내리꽂는다' },
      ],
      moves: Object.assign(normals({ sp: 0, dmg: 1.08 }), {
        S1: { name: '종남일기', cost: 25, frames: [[4, 'stance', 'out'], [28, 'stance', 'lin'], [10, 'idle', 'io']], counter: [3, 30], sfx: [[1, 'draw']], mistAura: true, hits: [] },
        RIP: { name: '종남일기 · 반격', frames: [[2, 'Hw', 'snap'], [4, 'Hh', 'snap'], [18, 'idle', 'io']], invuln: [0, 6], sfx: [[1, 'swingH']],
          onFrame(f, me, opp) { if (f === 0) { me.faceTo(opp); me.x = G.clamp(opp.x - me.facing * 200, 150, G.WORLD_W - 150); } },
          hits: [{ from: 2, to: 6, box: [10, -420, 340, -20], dmg: 11, stun: 30, kb: 14, kbY: -14, knock: true, lvl: 'H', ang: 1.0, unblockable: true, sw: { img: 'fx_slash_02', x: 190, y: -240, w: 760, rot: -8 } }] },
        S2: { name: '운해검류', cost: 30, frames: [[6, 'glideW', 'out'], [10, 'glide', 'out'], [16, 'idle', 'io']], vx: [[6, 27]], sfx: [[5, 'dash'], [7, 'swingH']], mistTrail: [6, 16],
          hits: [{ from: 8, to: 15, box: [30, -260, 370, -60], dmg: 10, stun: 24, kb: 12, lvl: 'H', lv: 'low', ang: 0.15, sw: { img: 'fx_slash_03', x: 220, y: -190, w: 780, rot: -22 } }],
          chain: { after: 18, onHit: true, to: ['ULT'] } },
        ULT: dropUlt('태을검강', 35),
      }),
    },

    peng: {
      key: 'peng', sprite: 'paeng', name: '하북팽가', title: '오호도객', hanja: '彭家', seal: '彭',
      desc: '느리지만 한 방이 크다. 상단 내려베기와 초식은 맞아도 끊기지 않는다.',
      hp: 93, walk: 6.4, back: 4.8, dash: 19, jump: -25, chipMul: 0.7, scale: 1.2, size: 1.08,
      img: { full: 'peng_full', portrait: 'peng_portrait', cutin: 'peng_cutin' }, ultFx: 'fx_ult_paeng',
      face: { cx: 0.695, cy: 0.312, r: 0.182 },
      skills: [
        { key: 'S1', name: '맹호출림', input: '초식', desc: '호랑이처럼 뛰어들며 내려벤다 · 버팀' },
        { key: 'S2', name: '호포산하', input: '앞 + 초식', desc: '포효의 충격파로 주변을 날려 버린다 · 버팀' },
        { key: 'ULT', name: '오호단혼도', input: '공격 + 초식', desc: '필살 · 세 번 베고 다섯 호랑이를 풀어놓는다' },
      ],
      moves: Object.assign(normals({ sp: 2, reach: 1.08, armorHi: true }), {
        S1: { name: '맹호출림', cost: 25, frames: [[8, 'Hw', 'io'], [6, 'dash', 'lin'], [4, 'Hh', 'snap'], [20, 'idle', 'io']], armor: [0, 14],
          vx: [[8, 30]], sfx: [[8, 'dash'], [13, 'swingH']],
          hits: [{ from: 14, to: 18, box: [20, -430, 370, -20], dmg: 11, stun: 26, kb: 18, knock: true, lvl: 'H', lv: 'high', ang: 1.0, chip: 3, sw: { img: 'fx_slash_02', x: 200, y: -230, w: 800, rot: -8 } }],
          chain: { after: 20, onHit: true, to: ['ULT'] } },
        S2: { name: '호포산하', cost: 30, frames: [[10, 'ultRaise', 'out'], [16, 'stance', 'lin'], [12, 'idle', 'io']], armor: [0, 26], sfx: [[9, 'roar'], [10, 'land']],
          onFrame(f, me, opp, game) { if (f === 10) { const S = G.FXSTYLE.paeng, own = me.sect.sprite === 'hyeoldo'; if (!own) S.roar(game.fx, me); game.fx.dust(me.x, 0, 6); game.shake(12); } },
          hits: [{ from: 10, to: 14, box: [-160, -400, 320, 0], dmg: 10, stun: 24, kb: 22, knock: true, lvl: 'H', ang: 0, hs: 'roar' }],
          chain: { after: 18, onHit: true, to: ['ULT'] } },
        ULT: linkUlt('오호단혼도', 7, 14),
      }),
    },

    shaolin: {
      key: 'shaolin', sprite: 'sorim', name: '소림사', title: '나한무승', hanja: '少林', seal: '少',
      desc: '단단한 몸과 빠른 주먹. 백보신권으로 먼 거리도 친다.',
      hp: 112, walk: 7.6, back: 5.6, dash: 22, jump: -26, chipMul: 0.7, scale: 1.12, size: 1.02,
      img: { full: 'shaolin_full', portrait: 'shaolin_portrait', cutin: 'shaolin_cutin' }, ultFx: 'fx_ult_sorim',
      face: { cx: 0.54, cy: 0.255, r: 0.222 },
      skills: [
        { key: 'S1', name: '나한권', input: '초식', desc: '눈에 보이지 않을 만큼 빠른 5연타' },
        { key: 'S2', name: '백보신권', input: '앞 + 초식', desc: '주먹의 권풍을 멀리 날린다' },
        { key: 'ULT', name: '금강복마', input: '공격 + 초식', desc: '필살 · 하늘에서 거대한 불수가 내려친다' },
      ],
      moves: Object.assign(normals({ sp: 0, reach: 0.78, fist: true }), {
        S1: { name: '나한권', cost: 25, frames: [[4, 'L1w', 'out'], [3, 'L1h', 'snap'], [3, 'L2h', 'snap'], [3, 'L1h', 'snap'], [3, 'L2h', 'snap'], [3, 'L1h', 'snap'], [14, 'idle', 'io']],
          vx: [[4, 6], [10, 4], [16, 4]], sfx: [[4, 'swingL'], [7, 'swingL'], [10, 'swingL'], [13, 'swingL'], [16, 'swingH']],
          hits: [4, 7, 10, 13].map((fr) => ({ from: fr, to: fr + 3, box: [40, -310, 270, -150], dmg: 1.75, stun: 14, kb: 2, lvl: 'L', ang: 0, sw: { img: 'fx_impact_02', x: 220, y: -250, w: 220, a: 0.6 } }))
            .concat([{ from: 16, to: 19, box: [40, -310, 280, -150], dmg: 4, stun: 22, kb: 13, lvl: 'H', ang: 0, sw: { img: 'fx_impact_01', x: 230, y: -240, w: 320, a: 0.8 } }]),
          chain: { after: 20, onHit: true, to: ['ULT'] } },
        S2: { name: '백보신권', cost: 30, frames: [[8, 'L1w', 'out'], [4, 'L1h', 'snap'], [16, 'idle', 'io']], sfx: [[8, 'qi']],
          proj: [{ f: 8, x: 170, y: -250, vx: 22, life: 52, w: 170, h: 160, img: 'fx_impact_02', imgW: 300, vr: 0.12, hit: { dmg: 10, stun: 22, kb: 12, lvl: 'H', lv: 'mid', ang: 0, hs: 'burst' } }],
          chain: { after: 14, onHit: true, to: ['ULT'] } },
        ULT: dropUlt('금강복마', 35),
      }),
    },

    tang: {
      key: 'tang', sprite: 'dang', name: '사천당가', title: '만천비화', hanja: '唐門', seal: '唐',
      desc: '가장 빠르지만 몸이 약하다. 비도와 독안개로 거리를 지배한다.',
      hp: 110, walk: 8.8, back: 6.6, dash: 27, jump: -28, chipMul: 0.7, scale: 1.1, size: 0.96,
      img: { full: 'tang_full', portrait: 'tang_portrait', cutin: 'tang_cutin' }, ultFx: 'fx_ult_dang',
      face: { cx: 0.69, cy: 0.355, r: 0.18 },
      skills: [
        { key: 'S1', name: '비도술', input: '초식', desc: '비도 세 자루를 부채꼴로 던진다' },
        { key: 'S2', name: '독무', input: '앞 + 초식', desc: '앞에 독안개를 깔아 지속 피해를 준다' },
        { key: 'ULT', name: '만천화우', input: '공격 + 초식', desc: '필살 · 하늘에서 암기가 비처럼 쏟아진다' },
      ],
      moves: Object.assign(normals({ sp: 0, reach: 0.85 }), {
        S1: { name: '비도술', cost: 25, frames: [[5, 'L1w', 'out'], [3, 'L1h', 'snap'], [14, 'idle', 'io']], sfx: [[5, 'throw']],
          proj: [-1.6, 0, 1.6].map((vy, i) => ({ f: 5, x: 150, y: -290 + i * 30, vx: 30, vy, life: 40, w: 90, h: 40, img: 'wpn_dang_knife', imgW: 130,
            rot: Math.atan2(vy, 30), hit: { dmg: 11 / 3, stun: 14, kb: 4, lvl: 'L', lv: 'mid', ang: 0, hs: 'stab' } })),
          chain: { after: 12, onHit: true, to: ['ULT'] } },
        S2: { name: '독무', cost: 30, frames: [[6, 'L2w', 'out'], [3, 'L2h', 'snap'], [16, 'idle', 'io']], sfx: [[6, 'swingL'], [7, 'poison']],
          proj: [{ f: 6, x: 230, y: -160, vx: 9, drag: 0.92, life: 170, w: 320, h: 320, img: 'fx_poison_01', imgW: 620, vr: 0.004, zone: true, every: 14, zdmg: 0.85, alpha: 1 }] },
        ULT: dropUlt('만천화우', 35),
      }),
    },
  };
  // 아미파: 연검과 불진 · 날아오는 기술을 지우고 물러났다 파고드는 반격형
  G.SECTS.emei = {
    key: 'emei', sprite: 'emei', name: '아미파', title: '월하검희', hanja: '峨嵋', seal: '峨',
    desc: '연검과 불진을 쓴다. 날아오는 기술을 지우고, 물러났다가 파고드는 반격에 능하다.',
    hp: 100, walk: 8.0, back: 7.0, dash: 25, jump: -27, chipMul: 0.7, scale: 1.12, size: 1,
    img: { full: 'emei_full', portrait: 'emei_portrait', cutin: 'emei_cutin' }, ultFx: 'fx_ult_emei',
    face: { cx: 0.61, cy: 0.28, r: 0.16 },
    skills: [
      { key: 'S1', name: '불광보조', input: '초식', desc: '불진으로 빛의 원을 그려 날아오는 기술을 지운다 (2타)' },
      { key: 'S2', name: '월영섬', input: '앞 + 초식', desc: '달그림자처럼 물러났다가 미끄러지며 찌른다' },
      { key: 'ULT', name: '금정월광', input: '공격 + 초식', desc: '필살 · 하늘에서 달빛 기둥을 내리꽂는다' },
    ],
    moves: Object.assign(normals({ sp: 0 }), {
      S1: { name: '불광보조', frames: [[5, 'spinW', 'out'], [12, 'spinA', 'lin'], [14, 'idle', 'io']], sfx: [[5, 'spin'], [6, 'wind']],
        onFrame(f, me, opp, game) {
          if (f === 5) { game.fx.ring(me.x + me.facing * 60, -230, 70, 34, 22); game.fx.mist(me.x, -220, 6, 80); }
          if (f >= 5 && f < 17) for (const p of game.projs) {
            if (p.owner === me || p.done || p.zone || Math.abs(p.x - me.x) > 360) continue;
            p.done = true; p.life = Math.min(p.life, 3); game.fx.sparks(p.x, p.y, -me.facing); game.fx.text(me.x, me.y - 470, '불광', '#2b3a52', 60); G.audio.play('reflect', { f: me });
          }
        },
        hits: [{ from: 6, to: 10, box: [-40, -330, 280, -40], dmg: 5, stun: 18, kb: 4, lvl: 'L', ang: 0.3, sw: { img: 'fx_slash_01', x: 90, y: -220, w: 600, fx: true } },
               { from: 13, to: 17, box: [-30, -360, 300, -40], dmg: 6, stun: 24, kb: 13, lvl: 'H', ang: -0.5, sw: { img: 'fx_slash_02', x: 140, y: -250, w: 680, rot: -12 } }],
        chain: { after: 24, onHit: true, to: ['ULT'] } },
      S2: { name: '월영섬', frames: [[8, 'bdash', 'out'], [3, 'ahW', 'snap'], [4, 'ahH', 'snap'], [15, 'idle', 'io']],
        invuln: [0, 8], sfx: [[0, 'dash'], [9, 'swingL']],
        onFrame(f, me, opp, game) {
          if (f < 7) { me.vx = -me.facing * 17; if (f % 2 === 0) game.afterimage(me); }
          if (f === 8) { me.faceTo(opp); me.vx = me.facing * 36; game.fx.mist(me.x, -150, 5, 70, me.facing); }
          if (f > 8 && f < 13) game.afterimage(me);
        },
        hits: [{ from: 10, to: 14, box: [40, -300, 420, -170], dmg: 10, stun: 22, kb: 10, lvl: 'H', ang: 0, sw: { img: 'fx_thrust_01', x: 300, y: -275, w: 800 } }],
        chain: { after: 15, onHit: true, to: ['ULT'] } },
      ULT: dropUlt('금정월광', 35),
    }),
  };
  // 제갈세가: 철선(쇠살 부채) · 던지면 돌아오는 부채와 땅에 까는 팔진도로 거리를 두는 책사
  G.SECTS.jegal = {
    key: 'jegal', sprite: 'jegal', name: '제갈세가', title: '철선책사', hanja: '諸葛', seal: '諸',
    desc: '던지면 돌아오는 쇠살 부채와 땅에 까는 진으로 거리를 두고 상대를 묶는다.',
    hp: 92, walk: 7.6, back: 6.4, dash: 23, jump: -26, chipMul: 0.7, scale: 1.15, size: 1,
    img: { full: 'jegal_full', portrait: 'jegal_portrait', cutin: 'jegal_cutin' }, ultFx: 'fx_ult_jegal',
    face: { cx: 0.64, cy: 0.3, r: 0.165 },
    skills: [
      { key: 'S1', name: '선풍회류', input: '초식', desc: '부채를 던지면 날아갔다가 되돌아온다 (갈 때 1타 · 올 때 1타)' },
      { key: 'S2', name: '팔진도', input: '앞 + 초식', desc: '앞쪽 땅에 팔괘 진을 깐다. 밟으면 발이 묶인다 (막을 수 없음)' },
      { key: 'ULT', name: '천기신산', input: '공격 + 초식', desc: '필살 · 하늘의 팔괘에서 깃털 칼날이 쏟아진다' },
    ],
    moves: Object.assign(normals({ sp: 0, reach: 0.95 }), {
      S1: { name: '선풍회류', frames: [[5, 'spinW', 'out'], [4, 'spinA', 'snap'], [16, 'idle', 'io']], sfx: [[5, 'swingL'], [6, 'fanfly']],
        proj: [{ f: 6, x: 140, y: -280, vx: 31, life: 110, w: 130, h: 110, img: 'wpn_jegal_fan', imgW: 170, vr: 0.45, boomer: true,
          hit: { dmg: 5, stun: 16, kb: 5, lvl: 'L', lv: 'mid', ang: 0, hs: 'fan' }, hit2: { dmg: 6, stun: 20, kb: 8, lvl: 'L', lv: 'mid', ang: 0, hs: 'fan' } }],
        chain: { after: 12, onHit: true, to: ['ULT'] } },
      S2: { name: '팔진도', frames: [[7, 'Hw', 'out'], [4, 'formation', 'snap'], [16, 'formation', 'lin'], [6, 'idle', 'io']], sfx: [[8, 'array']],
        onFrame(f, me, opp, game) { if (f === 8) { game.fx.dust(me.x + me.facing * 120, 0, 3, me.facing); game.shake(3); } },
        proj: [{ f: 8, x: 330, y: -12, vx: 0, life: 170, w: 300, h: 70, img: 'fx_jegal_bagua', imgW: 440, alpha: 0.95, trap: true, arm: 14,
          hit: { dmg: 7, stun: 45, kb: 0, lvl: 'H', lv: 'mid', ang: -1.2, unblockable: true, hs: 'trap' } }] },
      ULT: dropUlt('천기신산', 35),
    }),
  };
  // ----- 필살 틀 ④: 상대 발밑에서 얼음산이 솟아 통째로 얼리고, 한 호흡 뒤 산산이 부순다 (북해빙궁)
  function iceUlt(name) {
    const UP = 34, BREAK = 84;
    return { name, cost: 100, ult: true, invuln: [0, 40],
      frames: [[10, 'ultRaise', 'out'], [24, 'ultRaise', 'lin'], [6, 'ultDown', 'snap'], [34, 'ultDown', 'lin'], [6, 'spinW', 'out'], [18, 'ultEnd', 'snap'], [12, 'idle', 'io']],
      onFrame(f, me, opp, game) {
        if (f === 10) { me.ultX = opp.x; me.ultLink = false; game.fx.mountainSword(me.ultX, 0, me); G.audio.play('ultCast', { f: me }); }
        if (f === UP) me.ultLink = game.iceRise(me, opp, 12, BREAK - UP + 20);
        if (f === BREAK && me.ultLink) { game.fx.styleOf(me).shatter(game.fx, me, opp); opp.iceT = 0; G.audio.play('iceBreak', { f: opp }); game.hitDirect(me, opp, 23, { launch: -18, kb: 10, ult: true }); }
      } };
  }

  // 북해빙궁: 빙백신공 · 땅에서 얼음 기둥을 세우고 얼음창을 던져 상대의 발을 무겁게 만든다
  G.SECTS.binggung = {
    key: 'binggung', sprite: 'binggung', name: '북해빙궁', title: '빙백신녀', hanja: '北海', seal: '氷',
    desc: '빙백신공을 쓴다. 솟는 얼음 기둥과 얼음창에 맞으면 한기가 들어 걸음이 느려진다.',
    hp: 96, walk: 7.8, back: 6.6, dash: 24, jump: -26, chipMul: 0.7, scale: 1.12, size: 1,
    img: { full: 'binggung_full', portrait: 'binggung_portrait', cutin: 'binggung_cutin' }, ultFx: 'fx_ult_binggung',
    face: { cx: 0.61, cy: 0.28, r: 0.16 },
    skills: [
      { key: 'S1', name: '빙백신장', input: '초식', desc: '땅을 타고 얼음 기둥이 잇달아 솟는다 (2타 · 한기)' },
      { key: 'S2', name: '빙정창', input: '앞 + 초식', desc: '얼음창을 던진다. 맞으면 한기가 들어 느려진다' },
      { key: 'ULT', name: '만년빙옥', input: '공격 + 초식', desc: '필살 · 얼음산에 가두었다가 산산이 부순다' },
    ],
    moves: Object.assign(normals({ sp: 0 }), {
      S1: { name: '빙백신장', frames: [[7, 'Hw', 'out'], [4, 'LOh', 'snap'], [15, 'LOh', 'lin'], [9, 'idle', 'io']], sfx: [[2, 'wind'], [9, 'iceRise'], [16, 'iceRise']],
        hits: [{ from: 9, to: 13, box: [60, -290, 330, 10], dmg: 5, stun: 22, kb: 5, lvl: 'L', lv: 'mid', ang: -0.9, chill: 100, hs: 'ice' },
               { from: 16, to: 21, box: [120, -380, 560, 10], dmg: 6, stun: 26, kb: 12, lvl: 'H', lv: 'mid', ang: -1.1, chill: 130, hs: 'ice' }],
        chain: { after: 24, onHit: true, to: ['ULT'] } },
      S2: { name: '빙정창', frames: [[8, 'L1w', 'out'], [4, 'L1h', 'snap'], [18, 'idle', 'io']], sfx: [[3, 'wind'], [8, 'iceThrow']],
        proj: [{ f: 9, x: 210, y: -262, vx: 25, life: 56, w: 190, h: 90, img: 'ice_spear', imgW: 300,
          hit: { dmg: 10, stun: 22, kb: 11, lvl: 'H', lv: 'mid', ang: 0, chill: 130, hs: 'ice' } }],
        chain: { after: 14, onHit: true, to: ['ULT'] } },
      ULT: iceUlt('만년빙옥'),
    }),
  };
  G.SECT_ORDER = ['hwasan', 'jongnam', 'peng', 'shaolin', 'tang', 'emei', 'jegal', 'binggung'];
  // 살기 얼굴 (복수행에서 살기 50 이상) · 기술 카드 그림 (선택 화면)
  // 살기 얼굴 그림에서 얼굴 자리
  const SAL = { hwasan: { cx: 0.6, cy: 0.455, r: 0.155 }, jongnam: { cx: 0.58, cy: 0.39, r: 0.15 }, peng: { cx: 0.637, cy: 0.42, r: 0.155 }, shaolin: { cx: 0.557, cy: 0.36, r: 0.195 }, tang: { cx: 0.59, cy: 0.45, r: 0.15 }, emei: { cx: 0.595, cy: 0.28, r: 0.155 }, jegal: { cx: 0.61, cy: 0.355, r: 0.16 }, binggung: { cx: 0.595, cy: 0.28, r: 0.155 } };
  for (const [k, pre] of [['hwasan', 'hwasan'], ['jongnam', 'jongnam'], ['peng', 'paeng'], ['shaolin', 'sorim'], ['tang', 'dang'], ['emei', 'emei'], ['jegal', 'jegal'], ['binggung', 'binggung']]) {
    const sc = G.SECTS[k]; sc.img.sal = 'char_' + pre + '_portrait_sal'; sc.salFace = SAL[k];
    sc.skills.forEach((sk, i) => { sk.img = 'skill_' + pre + '_' + ['1', '2', 'ult'][i]; });
  }

  // ----- 원수 전용 초식 (그림이 있으면 그것을, 없으면 비슷한 기존 이펙트를 쓴다)
  G.bossMoves = function (key) {
    const I = (a, b) => (G.hasImg(a) ? a : b);
    const fin = (m, k) => { m.key = k; m.total = m.frames.reduce((x, f) => x + f[0], 0); m.hits = m.hits || [];
      const f = m.hits.map((h) => h.from).concat((m.proj || []).map((p) => p.f)); m.firstHit = f.length ? Math.min(...f) : (m.counter ? m.counter[0] : 999); return m; };
    const out = {};
    if (key === 'muhyeong' || key === 'heukmak') {
      // 천리일선: 바늘 같은 검기를 멀리 쏜다
      out.S2 = { name: '천리일선', cost: 25, frames: [[8, 'L1w', 'out'], [3, 'L1h', 'snap'], [16, 'idle', 'io']], sfx: [[8, 'needle']],
        proj: [{ f: 8, x: 180, y: -270, vx: 40, life: 34, w: 160, h: 40, img: I('fx_muhyeong_needle', 'wpn_muhyeong_sword'), imgW: 360, alpha: 0.95,
          hit: { dmg: 8, stun: 20, kb: 9, lvl: 'H', lv: 'mid', ang: 0, hs: 'needle' } }],
        chain: { after: 14, onHit: true, to: ['ULT'] } };
    }
    if (key === 'muhyeong') {
      // 무영섬: 모습을 감췄다가 보이지 않는 검으로 길게 벤다
      out.S1 = { name: '무영섬', cost: 20, frames: [[4, 'ahW', 'out'], [10, 'dash', 'lin'], [3, 'ahH', 'snap'], [16, 'idle', 'io']],
        invuln: [2, 12], ghost: [2, 14], vanish: [2, 14], sfx: [[2, 'vanish'], [14, 'swingH']],
        onFrame(f, me, opp) { if (f >= 4 && f < 14) me.vx = me.facing * 22; if (f === 14) { me.vx = me.facing * 3; me.faceTo(opp); } },
        hits: [{ from: 14, to: 17, box: [20, -320, 520, -80], dmg: 11, stun: 24, kb: 12, lvl: 'H', lv: 'mid', ang: 0.1,
          sw: { img: I('fx_muhyeong_slash', 'fx_thrust_01'), x: 300, y: -250, w: 900, a: G.img.fx_muhyeong_slash ? 1 : 0.4 } }],
        chain: { after: 18, onHit: true, to: ['ULT'] } };
      out.ULT = flashUlt('무형무적');
    }
    if (key === 'rujoo') {
      // 흑염파: 땅을 기는 검은 불길 (앉아서 막아야 한다)
      out.S1 = { name: '흑염파', cost: 25, frames: [[8, 'L2w', 'out'], [3, 'LOh', 'snap'], [18, 'idle', 'io']], sfx: [[8, 'flame']],
        proj: [{ f: 9, x: 160, y: -90, vx: 16, life: 56, w: 240, h: 170, img: I('fx_rujoo_flame', 'fx_boss_rujoo'), imgW: 420, vr: 0.03, alpha: 0.95,
          hit: { dmg: 9, stun: 22, kb: 10, lvl: 'H', lv: 'low', ang: 0.3, hs: 'flame' } }],
        chain: { after: 16, onHit: true, to: ['ULT'] } };
      // 영영분신: 그림자 분신을 남기고 상대 등 뒤로 돌아가 벤다
      out.S2 = { name: '영영분신', cost: 30, frames: [[4, 'ahW', 'out'], [8, 'dash', 'lin'], [4, 'L3h', 'snap'], [16, 'idle', 'io']],
        invuln: [1, 12], ghost: [0, 14], vanish: [3, 12], sfx: [[2, 'vanish'], [12, 'swingH']],
        onFrame(f, me, opp, game) {
          if (f === 2 && game) { game.fx.mist(me.x, -200, 8, 60); }
          if (f === 11) { me.x = G.clamp(opp.x - opp.facing * 170, 150, G.WORLD_W - 150); me.vx = 0; me.faceTo(opp); if (game) game.fx.mist(me.x, -200, 8, 60); }
        },
        hits: [{ from: 12, to: 15, box: [0, -360, 330, -40], dmg: 12, stun: 26, kb: 13, kbY: -10, knock: true, lvl: 'H', lv: 'mid', ang: -0.4,
          sw: { img: I('fx_rujoo_slash', 'fx_slash_02'), x: 170, y: -250, w: 760, rot: -10 } }],
        chain: { after: 16, onHit: true, to: ['ULT'] } };
    }
    if (key === 'heukmak') {
      // 천마수: 손바닥에서 검은 기운을 터뜨려 밀어낸다 (막아도 크게 밀림)
      out.S1 = { name: '천마수', cost: 25, frames: [[10, 'stance', 'out'], [4, 'L1h', 'snap'], [18, 'idle', 'io']], sfx: [[9, 'qi']],
        onFrame(f, me, opp, game) { if (f === 10 && game) game.fx.mist(me.x + me.facing * 200, -220, 14, 90); },
        hits: [{ from: 10, to: 15, box: [40, -380, 380, 0], dmg: 13, stun: 28, kb: 22, kbY: -12, knock: true, chip: 3, lvl: 'H', lv: 'mid', ang: 0, hs: 'burst',
          sw: { img: I('fx_heukmak_palm', 'fx_impact_01'), x: 240, y: -220, w: 520, a: 0.9 } }],
        chain: { after: 18, onHit: true, to: ['ULT'] } };
    }
    for (const k in out) fin(out[k], k);
    return out;
  };

  // 프레임 총 길이와 첫 판정 프레임 미리 계산
  for (const s of Object.values(G.SECTS)) {
    for (const [k, m] of Object.entries(s.moves)) {
      m.key = k;
      m.total = m.frames.reduce((a, f) => a + f[0], 0);
      m.hits = m.hits || [];
      const firsts = m.hits.map((h) => h.from).concat((m.proj || []).map((p) => p.f));
      m.firstHit = firsts.length ? Math.min(...firsts) : (m.counter ? m.counter[0] : 999);
    }
  }
})(window.G);
