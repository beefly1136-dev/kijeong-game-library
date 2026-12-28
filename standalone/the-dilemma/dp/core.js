/* 데블스 플랜 원작 규칙 게임의 진행기. 화면과 통신을 모르는 계산만 있다.
   게임은 DP.add({...})로 자기 규칙을 넘긴다. 진행은 제너레이터 play(T)에 차례대로 적는다.
     yield T.ask({k, who, ms, ok, auto, bot, on, race})  고르기를 기다린다. {자리: 고른 것}이 돌아온다.
       ok(i,a)   규칙에 맞는 선택인가. true면 a 그대로, 다른 값이면 그 값으로 받는다. false면 버린다.
       auto(i)   시간이 다 되었을 때 대신 고르는 값
       bot(i)    가상 상대의 선택. bots(i)는 여러 번 고를 수 있는 단계에서 쓴다.
       on(i,a)   고를 때마다 부른다. 'end'면 단계를 바로 끝내고 'done'이면 그 사람만 끝낸다.
     yield T.wait(ms)  보여 주기만 하고 넘어간다.
   view(T,i)가 자리 i에 보일 것만 만든다. i가 -1이면 구경하는 화면이다. return 값은 순위([[자리,...],...])다. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.DP = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const G = {}, order = [];
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = (n, f) => Array.from({ length: n }, (_, i) => f ? f(i) : i), sum = a => a.reduce((x, y) => x + y, 0), cl = (x, a, b) => Math.max(a, Math.min(b, x));
  function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* 점수 배열로 순위를 만든다. 점수가 같으면 같은 순위다. */
  function ranks(n, key) { const a = range(n), cmp = (x, y) => { const p = [].concat(key(x)), q = [].concat(key(y)); for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return q[i] - p[i]; return 0; }; a.sort((x, y) => cmp(x, y) || x - y); const out = []; a.forEach((x, i) => { if (i && cmp(a[i - 1], x) === 0) out[out.length - 1].push(x); else out.push([x]); }); return out; }

  /* 이름 뒤의 이/가, 은/는, 을/를, 과/와를 받침에 맞춘다. 글은 모두 '이, 은, 을, 과'로 적어 둔다. */
  const batchim = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : /[013678lmnrLMNR]$/.test(w); }, JO = { 이: '가', 은: '는', 을: '를', 과: '와' };
  const josa = (t, names) => { t = String(t == null ? '' : t); for (const n of names) if (n && !batchim(n) && t.includes(n)) for (const k in JO) t = t.split(n + k + ' ').join(n + JO[k] + ' '); return t; };

  class Table {
    /* seats: [{name, bot}], opts: 게임 설정, rnd: 난수, now: 시계 */
    constructor(id, seats, opts, rnd, now) {
      const d = this.def = G[id]; this.id = id; this.seats = seats; this.n = seats.length; this.rnd = rnd || Math.random; this.now = now || Date.now;
      this.o = {}; for (const x of d.opts || []) this.o[x.k] = opts && x.v.some(v => v[0] === opts[x.k]) ? opts[x.k] : typeof x.d === 'function' ? x.d(this.n) : x.d;
      this.S = {}; this.note = ''; this.big = null; this.seq = 0; this.over = null; this.req = null; this.rev = 0; this.paused = 0; this.bt = {};
      this.gen = d.play(this); this._run();
    }
    ask(q) { return Object.assign({ k: 'x', who: range(this.n), ms: 60000 }, q); }
    wait(ms) { return { k: 'wait', who: [], ms, show: true }; }
    say(t) { this.note = josa(t, this.seats.map(s => s.name)); }                                           /* 판 위 한 줄 알림 */
    pop(h, p, tone) { const N = this.seats.map(s => s.name); this.big = h ? { h: josa(h, N), p: josa(p, N), tone: tone || '' } : null; }   /* 가운데 크게 보이는 결과 */
    fx(k) { this.snd = [k, (this.snd ? this.snd[1] : 0) + 1]; }                                             /* 물건 소리 */
    nm(i) { return this.seats[i].name; }
    pick(a) { return a[Math.floor(this.rnd() * a.length)]; } mix(a) { return mix(a, this.rnd); } int(n) { return Math.floor(this.rnd() * n); }
    left() { return this.over || !this.req ? 0 : this.paused ? this.paused : Math.max(0, this.end - this.now()); }
    _run(v) {
      const r = this.gen.next(v); this.rev++;
      if (r.done) { this.req = null; this.over = r.value || [range(this.n)]; this.big = null; return; }
      const q = this.req = r.value; this.seq++; this.got = {}; this.did = new Set(); this.bt = {}; const paused = this.paused; q.span = q.ms; this.end = this.now() + q.ms; if (paused) this.paused = q.ms;
      if (!q.show && !q.who.length) this._run({});
    }
    _finish() { const q = this.req; for (const i of q.who) if (!(i in this.got) && q.auto) { const a = q.auto(i); if (a !== undefined) this.got[i] = a; } this.big = null; this._run(this.got); }
    waiting() { return this.req && !this.over ? this.req.who.filter(i => !this.did.has(i)) : []; }
    act(i, a) {
      const q = this.req; if (this.over || !q || !q.who.includes(i) || this.did.has(i) || a === undefined || a === null) return false;
      let v; try { v = q.ok ? q.ok(i, a) : true; } catch (_) { v = false; } if (!v) return false; if (v === true) v = a; this.rev++;
      if (q.on) { const r = q.on(i, v); if (r === 'end') { this._finish(); return true; } if (r === 'done') this.did.add(i); }
      else { this.got[i] = v; this.did.add(i); if (q.race) { this._finish(); return true; } }
      if (q.who.every(x => this.did.has(x))) this._finish(); return true;
    }
    isBot(i) { const s = this.seats[i]; return s.bot || s.away; }
    /* 0.2초쯤마다 부른다. 바뀐 것이 있으면 true */
    beat() {
      if (this.over || this.paused || !this.req) return false; const t = this.now(), q = this.req, r0 = this.rev;
      if (!q.show) for (const i of this.waiting()) {
        if (!this.isBot(i)) continue; if (this.req !== q) break; if (!(i in this.bt)) { const [a, b] = q.think || [900, 2600]; this.bt[i] = t + a + this.rnd() * (b - a); } if (t < this.bt[i]) continue;
        delete this.bt[i]; const a = q.bot ? q.bot(i) : q.auto ? q.auto(i) : null; if (a === null || a === undefined) { this.bt[i] = t + 1500; continue; } if (!this.act(i, a) && this.req === q) { const z = q.auto && q.auto(i); if (z === undefined || z === null || !this.act(i, z)) this.bt[i] = t + 2000; }
      }
      if (this.req === q && !this.over && t >= this.end) this._finish(); return this.rev !== r0;
    }
    pause() { if (this.over || !this.req) return; if (this.paused) { this.end = this.now() + this.paused; this.paused = 0; } else this.paused = Math.max(500, this.left()); this.rev++; }
    shift(d) { if (this.over || !this.req || this.req.show) return; const z = cl(this.left() + d, 3000, 3600e3); if (this.paused) this.paused = z; else this.end = this.now() + z; this.req.span = Math.max(this.req.span, z); this.rev++; }
    skip() { if (this.req && !this.over && !this.paused) { this._finish(); return true; } return false; }
    view(i) {
      const d = this.def, q = this.req, w = this.waiting();
      return { g: this.id, me: i, n: this.n, o: this.o, seq: this.seq, k: q ? q.k : 'over', mine: w.includes(i), wait: q && !q.quiet ? w : [], left: this.left(), span: q ? q.span : 0, show: !!(q && q.show), paused: !!this.paused, note: this.note, big: this.big, fx: this.snd || null, over: this.over,
        seats: this.seats.map((s, j) => ({ n: s.name, b: s.bot ? 1 : 0, a: s.away ? 1 : 0, t: d.seat ? d.seat(this, j, i) : '', c: d.tint ? d.tint(this, j) : '' })), v: d.view(this, i) };
    }
  }
  return { G, order, add(g) { G[g.id] = g; order.push(g.id); return g; }, Table, mix, range, sum, cl, seeded, ranks, josa };
});
