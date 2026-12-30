/* 연결: 진행 화면(교사 브라우저)이 방이 되고 학생 기기가 직접 연결한다(PeerJS, WebRTC).
   따로 만든 서버나 데이터베이스가 없고, 게임 내용은 어디에도 저장하지 않는다.
   ?peerhost=host:port 는 시험용 신호 서버를 쓸 때만 붙인다. */
(function () {
  'use strict';
  const PREFIX = 'mind-class-room-';
  const params = new URLSearchParams(location.search);

  function peerOpts() {
    const h = params.get('peerhost');
    if (h) {
      const [host, port] = h.split(':');
      return { host, port: +port || 9000, path: '/', secure: false, debug: 0 };
    }
    return {
      debug: 0,
      config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' },
        /* 기기끼리 바로 못 잇는 망에서만 거쳐 가는 PeerJS 기본 중계 서버(공개 계정). 내용은 암호화되어 지나간다. */
        { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] }
    };
  }

  /* ---------------- 돌아가는 길 ----------------
     와이파이 가운데는 기기끼리 바로 이어지는 것을 막는 곳이 있다. 그런 기기만 누구나 쓰는 공개 MQTT 중계 서버를 거쳐 주고받는다.
     내용은 두 기기가 그 자리에서 정한 열쇠(ECDH P-256, AES-GCM)로 암호화해서, 거쳐 가는 서버는 읽을 수 없다.
     ?relay=ws://... 는 시험용 중계 서버를 쓸 때만 붙인다. */
  const RELAY = params.get('relay') ? params.get('relay').split(',') : params.get('peerhost') ? [] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const C = window.crypto && crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' }, enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = b => { b = new Uint8Array(b); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(t); };
  const raw = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  /* 아주 작은 MQTT 3.1.1: 한 주제만 듣고, 한 번씩만 보낸다(QoS 0). will은 기기가 사라졌을 때 서버가 대신 전하는 말이다. */
  class Wire {
    constructor(url, topic, o) {
      this.o = o; this.live = false; const str = t => { const e = enc.encode(t); return [e.length >> 8, e.length & 255, ...e]; };
      this.pk = (h, body) => { const l = []; let n = body.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; l.push(d); } while (n); const u = new Uint8Array(1 + l.length + body.length); u[0] = h; u.set(l, 1); u.set(body, 1 + l.length); try { this.ws.send(u); } catch (_) {} };
      this.str = str; let buf = new Uint8Array(0), w; try { w = this.ws = new WebSocket(url, 'mqtt'); } catch (_) { setTimeout(() => this.down(), 0); return; } w.binaryType = 'arraybuffer';
      w.onopen = () => this.pk(0x10, [...str('MQTT'), 4, o.will ? 6 : 2, 0, 50, ...str('mc' + Math.random().toString(36).slice(2, 14)), ...(o.will ? [...str(o.will[0]), ...str(o.will[1])] : [])]);
      w.onclose = w.onerror = () => this.down();
      w.onmessage = e => {
        const d = new Uint8Array(e.data), j = new Uint8Array(buf.length + d.length); j.set(buf); j.set(d, buf.length); buf = j;
        for (;;) {
          let n = 0, m = 0, i = 1; for (;; i++) { if (i >= buf.length) return; n += (buf[i] & 127) << m; m += 7; if (!(buf[i] & 128)) break; if (m > 21) return this.close(); } const at = i + 1; if (buf.length < at + n) return;
          const k = buf[0] >> 4, b = buf.slice(at, at + n); buf = buf.slice(at + n);
          if (k === 2) { if (b[1]) return this.close(); this.pk(0x82, [0, 1, ...str(topic), 0]); }
          else if (k === 9) { if (b[2] > 2) return this.close(); this.live = true; this.beat = setInterval(() => this.pk(0xC0, []), 25000); o.up(); }
          else if (k === 3) { const q = (b[0] << 8 | b[1]) + 2; let x = null; try { x = JSON.parse(dec.decode(b.subarray(q))); } catch (_) {} if (x && typeof x === 'object') o.msg(x); }
        }
      };
      this.t = setTimeout(() => { if (!this.live) this.close(); }, 12000);
    }
    say(topic, m) { if (!this.live) return; const t = this.str(topic), p = enc.encode(JSON.stringify(m)), u = new Uint8Array(t.length + p.length); u.set(t); u.set(p, t.length); this.pk(0x30, u); }
    down() { if (this.gone) return; this.gone = true; this.live = false; clearTimeout(this.t); clearInterval(this.beat); this.o.down(); }
    close() { if (this.live) this.pk(0xE0, []); try { this.ws && this.ws.close(); } catch (_) {} this.down(); }
  }
  const keys = async () => { const k = await C.generateKey(EC, false, ['deriveKey']); return { priv: k.privateKey, pub: b64(await C.exportKey('raw', k.publicKey)) }; };
  const share = async (priv, pub) => C.deriveKey({ name: 'ECDH', public: await C.importKey('raw', raw(pub), EC, false, []) }, priv, { name: 'AES-GCM', length: 128 }, false, ['encrypt', 'decrypt']);
  /* 차례를 지키는 암호 통로. 중간에 하나라도 빠지면 lost를 불러 다시 잇게 한다 */
  class Pipe {
    constructor(key, out) { this.key = key; this.out = out; this.n = this.m = 0; this.a = this.b = Promise.resolve(); this.open = true; this.data = this.lost = () => {}; }
    send(d) { const t = JSON.stringify([this.n++, d]); this.a = this.a.then(async () => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = await C.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(t)); if (this.open) this.out({ t: 'm', i: b64(iv), d: b64(c) }); }).catch(() => {}); }
    take(p) { this.b = this.b.then(async () => { if (!this.open) return; const [n, d] = JSON.parse(dec.decode(await C.decrypt({ name: 'AES-GCM', iv: raw(p.i) }, this.key, raw(p.d)))); if (n !== this.m) return this.end(); this.m++; this.data(d); }).catch(() => this.end()); }
    end() { if (!this.open) return; this.open = false; this.lost(); }
    close() { if (!this.open) return; this.open = false; this.out({ t: 'x' }); }
  }

  /* ---------------- 호스트(선생님) ---------------- */
  class PeerHost {
    constructor() { this.conns = new Map(); this.mcb = () => {}; this.lcb = () => {}; this.scb = () => {}; this.rel = new Map(); this.wires = []; this.me = C ? keys().catch(() => null) : null; }
    onMessage(cb) { this.mcb = cb; }
    onLeave(cb) { this.lcb = cb; }
    onStatus(cb) { this.scb = cb; }
    /* 신호 서버(PeerJS)는 기기를 서로 소개만 한다. 이미 이어진 학생은 신호가 끊겨도 그대로이므로,
       여기서는 새로 들어올 학생을 위해 조용히 다시 잇는다. */
    open(room) {
      return new Promise((resolve, reject) => {
        let settled = false, wait = 0, tries = 0;
        const fail = (p, r) => { settled = true; try { p.destroy(); } catch (_) {} reject(r); };
        const again = f => { if (this.closed || wait) return; this.scb('server'); wait = setTimeout(() => { wait = 0; if (!this.closed) f(); }, Math.min(8000, 1000 + 1500 * tries++)); };
        const make = () => {
          const p = this.peer = new Peer(PREFIX + room, peerOpts());
          p.on('open', () => { tries = 0; this.scb('ok'); if (!settled) { settled = true; if (this.me) RELAY.forEach((u, i) => this.wire(u, i, room, 0)); resolve(); } });
          p.on('error', e => { if (!settled) fail(p, (e && e.type) || 'error'); });
          p.on('disconnected', () => { if (settled && this.peer === p && !p.destroyed) again(() => { if (!p.destroyed && p.disconnected) { try { p.reconnect(); } catch (_) {} } }); });
          p.on('close', () => { if (settled && this.peer === p) again(make); });   /* 아예 닫혔으면 같은 번호로 새로 연다 */
          p.on('connection', c => {
            c.on('open', () => {
              const k = c.connectionId;
              this.conns.set(k, c);
              c.on('data', d => this.mcb(k, d));
              c.on('close', () => { if (this.conns.delete(k)) this.lcb(k); });
            });
            c.on('error', () => {});
          });
          return p;
        };
        const p = make();
        setTimeout(() => { if (!settled) fail(p, 'timeout'); }, 15000);
      });
    }
    /* 중계 서버마다 방 하나의 귀를 열어 둔다. 아무도 돌아서 오지 않으면 오가는 것이 없다. */
    wire(url, i, room, n) {
      if (this.closed) return; let up = 0;
      this.wires[i] = new Wire(url, `${PREFIX}${room}/h`, { up: () => { up = Date.now(); }, msg: m => this.relay(i, room, m), down: () => { if (!this.closed) setTimeout(() => this.wire(url, i, room, up && Date.now() - up > 20000 ? 0 : n + 1), Math.min(60000, 1000 * Math.pow(2, n))); } });
    }
    async relay(i, room, m) {
      const f = String(m.f || ''), h = m.h; if (!/^[a-z0-9]{6,40}$/.test(f)) return;
      const o = this.rel.get(f), same = o && o.h === h && o.i === i, out = x => { x.h = h; this.wires[i] && this.wires[i].say(`${PREFIX}${room}/${f}`, x); };
      if (m.t === 'x') { if (same) o.pipe.end(); return; }
      if (m.t === 'm') { if (same) o.pipe.take(m); else out({ t: 'x' }); return; }
      if (m.t !== 'hi') return; if (o && o.h === h) { if (same) out({ t: 'ok', pub: o.pub }); return; }   /* 같은 인사가 또 오면 대답만 다시 하고, 두 서버로 함께 오면 먼저 온 쪽만 받는다 */
      if (!o && this.rel.size >= 150) return; const mark = { h, i }; if (o && o.pipe) o.pipe.end(); this.rel.set(f, mark);
      try { const me = await this.me; mark.pub = me.pub; const key = await share(me.priv, m.pub); if (this.closed || this.rel.get(f) !== mark) return; mark.pipe = new Pipe(key, out); } catch (_) { if (this.rel.get(f) === mark) this.rel.delete(f); return; }
      const k = 'r:' + f + ':' + h, pipe = mark.pipe; this.conns.set(k, pipe);
      pipe.data = d => this.mcb(k, d); pipe.lost = () => { if (this.rel.get(f) === mark) this.rel.delete(f); if (this.conns.delete(k)) this.lcb(k); };
      out({ t: 'ok', pub: mark.pub });
    }
    send(k, m) { const c = this.conns.get(k); if (c && c.open) { try { c.send(m); } catch (_) {} } }
    broadcast(m, except) { for (const [k, c] of this.conns) if (k !== except && c.open) { try { c.send(m); } catch (_) {} } }
    drop(k) { const c = this.conns.get(k); if (c) { this.conns.delete(k); setTimeout(() => { try { c.close(); } catch (_) {} for (const [s, o] of this.rel) if (o.pipe === c) this.rel.delete(s); }, 400); } }
    close() { this.closed = true; for (const c of this.conns.values()) { try { c.close(); } catch (_) {} } for (const w of this.wires) setTimeout(() => w.close(), 300); try { this.peer.destroy(); } catch (_) {} }
  }

  /* ---------------- 학생 ---------------- */
  /* 이 기기가 돌아가는 길을 써야 하는지 이 창에서만 기억한다. 바로 이은 연결이 1분도 못 가고 두 번 끊겨도 돌아가는 길로 바꾼다. */
  let weak = 0; const far0 = v => { try { if (v) sessionStorage.setItem('mc.far', '1'); return sessionStorage.getItem('mc.far') === '1'; } catch (_) { return !!v; } };
  class PeerClient {
    constructor() { this.mcb = () => {}; this.ccb = () => {}; }
    onMessage(cb) { this.mcb = cb; }
    onClose(cb) { this.ccb = cb; }
    /* 먼저 바로 잇기를 해 보고, 4초 안에 안 되면 돌아가는 길도 함께 두드려 먼저 열리는 쪽을 쓴다. 한 번 막혔던 기기는 다음부터 돌아가는 길로 바로 간다. */
    connect(room) {
      this.dispose();
      this.gone = false;
      return new Promise((resolve, reject) => {
        let settled = false, met = false, going = false, why = 'timeout'; const wires = this.wires = []; const dst = PREFIX + room, p = this.peer = new Peer(peerOpts()), far = far0();
        const mine = () => this.peer === p, stop = () => { for (const w of wires) if (w !== this.w) w.close(); };
        const fail = r => { if (settled) return; settled = true; stop(); if (mine()) this.dispose(); reject(r); };
        const win = c => { if (settled) return false; settled = true; stop(); this.c = c; this.at = Date.now(); resolve(); return true; };
        p.on('error', e => {
          if (!mine()) return;
          const t = e && e.type;
          /* 이어진 뒤의 신호 서버 오류는 무시한다. 선생님 기기와의 연결은 따로 살아 있고, 정말 끊기면 아래 close나 응답 확인이 알아챈다. */
          if (settled) return; if (t === 'peer-unavailable') return fail('noroom');
          why = t === 'webrtc' ? 'direct' : t || 'error'; if (C && RELAY.length) around(); else fail(why);
        });
        const around = async () => {
          if (going || settled || !mine()) return; if (!C || !RELAY.length) return; going = true;
          const h = Math.random().toString(36).slice(2, 10), f = 's' + h + Math.random().toString(36).slice(2, 10), to = `${dst}/h`; let me, pipe = null, left = RELAY.length; try { me = await keys(); } catch (_) { return; }
          if (settled || !mine()) return;
          for (const url of RELAY) {
            const say = y => { y.f = f; y.h = h; w.say(to, y); }, hi = () => { if (pipe || settled || !mine()) return; say({ t: 'hi', pub: me.pub }); setTimeout(hi, 2500); };
            const w = new Wire(url, `${dst}/${f}`, {
              will: [to, JSON.stringify({ t: 'x', f, h })], up: hi,
              down: () => { if (w === this.w) { if (pipe) pipe.end(); } else if (!--left && !settled && (!direct || !direct.peerConnection)) fail(why); },
              msg: async x => {
                if (x.h !== h || !mine()) return;
                if (x.t === 'ok' && !pipe && !settled) {
                  const q = pipe = new Pipe(null, say); try { q.key = await share(me.priv, x.pub); } catch (_) { pipe = null; return; }
                  q.data = d => { if (mine()) this.mcb(d); }; q.lost = () => { if (mine() && this.c === q) this._closed(); };
                  if (mine() && !settled) { this.w = w; this.relay = true; win(q); far0(true); try { direct && direct.close(); } catch (_) {} } else q.close();
                } else if (w === this.w && x.t === 'm') pipe.take(x); else if (w === this.w && x.t === 'x') pipe.end();
              }
            }); wires.push(w);
          }
        };
        let direct = null;
        p.on('open', () => {
          if (met || !mine()) return; met = true;
          why = 'direct'; if (far && C && RELAY.length) return around();
          const c = direct = p.connect(dst, { serialization: 'json', reliable: true });
          c.on('open', () => { if (mine() && !win(c)) { try { c.close(); } catch (_) {} } });
          c.on('data', d => { if (mine() && this.c === c) this.mcb(d); });
          c.on('close', () => { if (!mine()) return; if (this.c === c) { if (Date.now() - this.at < 60000 && ++weak >= 2) far0(true); this._closed(); } else if (!settled) { if (C && RELAY.length) around(); else fail('direct'); } });
          c.on('error', () => {});
        });
        setTimeout(around, 4000); setTimeout(() => fail(why), 20000);   /* direct: 신호는 되는데 선생님 기기에 닿지 못한다 */
      });
    }
    _closed() { if (this.gone) return; this.gone = true; this.ccb(); }
    send(m) { if (this.c && this.c.open) { try { this.c.send(m); } catch (_) {} } }
    dispose() { this.gone = true; try { this.c && this.c.close(); } catch (_) {} for (const w of this.wires || []) w.close(); this.wires = null; this.w = null; try { this.peer && this.peer.destroy(); } catch (_) {} this.c = null; this.peer = null; this.relay = false; }
    connected() { return !!(this.c && this.c.open); }
    reset() { this.gone = false; }
  }

  /* 연결 점검: 이 기기의 인터넷에서 어느 길이 열리는지 본다 */
  const check = () => {
    const t0 = Date.now(), took = v => v ? Date.now() - t0 : 0, lim = (p, ms) => Promise.race([p, new Promise(f => setTimeout(() => f(0), ms))]);
    return {
      signal: lim(new Promise(f => { let p; try { p = new Peer(peerOpts()); } catch (_) { return f(0); } p.on('open', () => { f(took(1)); p.destroy(); }); p.on('error', () => { f(0); }); }), 12000),
      direct: lim(new Promise(f => { let c; try { c = new RTCPeerConnection(peerOpts().config); } catch (_) { return f(0); } c.onicecandidate = e => { if (e.candidate && / typ (srflx|relay)/.test(e.candidate.candidate)) { f(took(1)); c.close(); } }; c.createDataChannel('x'); c.createOffer().then(o => c.setLocalDescription(o)).catch(() => f(0)); }), 8000),
      relay: lim(new Promise(f => { let left = RELAY.length; if (!left || !C) return f(0); const all = RELAY.map(u => { const top = PREFIX + 'check/' + Math.random().toString(36).slice(2), w = new Wire(u, top, { up: () => w.say(top, { ok: 1 }), msg: () => { f(took(1)); all.forEach(x => x.close()); }, down: () => { if (!--left) f(0); } }); return w; }); }), 13000)
    };
  };

  window.Peerlink = { check, available: () => typeof Peer === 'function', host: () => new PeerHost(), client: () => new PeerClient() };
})();
