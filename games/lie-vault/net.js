/* 네트워크: 선생님 브라우저가 방(호스트)이 되고 학생 기기가 연결해요.
   - 기본: PeerJS(WebRTC). 별도 서버 계정·설정이 필요 없어요.
   - ?demo : 같은 브라우저의 탭끼리만 연결(BroadcastChannel) — 연습·시험용
   - ?peerhost=host:port : 직접 띄운 PeerJS 서버 사용(시험용) */
(function () {
  'use strict';
  const PREFIX = 'kjgl-lievault-';
  const params = window.LV ? LV.params : new URLSearchParams(location.search);
  const DEMO = params.has('demo');

  function peerOpts() {
    const h = params.get('peerhost');
    if (h) {
      const [host, port] = h.split(':');
      return { host, port: +port || 9000, path: '/', secure: false, debug: 0 };
    }
    return {
      debug: 0,
      config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] }
    };
  }

  /* ---------------- 호스트(선생님) ---------------- */
  class PeerHost {
    constructor() { this.conns = new Map(); this.mcb = () => {}; this.lcb = () => {}; this.scb = () => {}; }
    onMessage(cb) { this.mcb = cb; }
    onLeave(cb) { this.lcb = cb; }
    onStatus(cb) { this.scb = cb; }
    open(room) {
      return new Promise((resolve, reject) => {
        let settled = false;
        const p = new Peer(PREFIX + room, peerOpts());
        this.peer = p;
        p.on('open', () => { settled = true; this.scb('ok'); resolve(); });
        p.on('error', e => {
          const t = e && e.type;
          if (!settled) { settled = true; try { p.destroy(); } catch (_) {} reject(t || 'error'); return; }
          if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') this.scb('server');
        });
        p.on('disconnected', () => {
          if (this.closed) return;
          this.scb('server');
          setTimeout(() => { if (!p.destroyed && !this.closed) { try { p.reconnect(); } catch (_) {} } }, 2000);
        });
        p.on('connection', c => {
          c.on('open', () => {
            const k = c.connectionId;
            this.conns.set(k, c);
            c.on('data', d => this.mcb(k, d));
            c.on('close', () => { if (this.conns.delete(k)) this.lcb(k); });
          });
          c.on('error', () => {});
        });
        setTimeout(() => { if (!settled) { settled = true; try { p.destroy(); } catch (_) {} reject('timeout'); } }, 15000);
      });
    }
    send(k, m) { const c = this.conns.get(k); if (c && c.open) { try { c.send(m); } catch (_) {} } }
    broadcast(m, except) { for (const [k, c] of this.conns) if (k !== except && c.open) { try { c.send(m); } catch (_) {} } }
    drop(k) { const c = this.conns.get(k); if (c) { this.conns.delete(k); setTimeout(() => { try { c.close(); } catch (_) {} }, 400); } }
    close() { this.closed = true; for (const c of this.conns.values()) { try { c.close(); } catch (_) {} } try { this.peer.destroy(); } catch (_) {} }
  }

  /* ---------------- 학생 ---------------- */
  class PeerClient {
    constructor() { this.mcb = () => {}; this.ccb = () => {}; }
    onMessage(cb) { this.mcb = cb; }
    onClose(cb) { this.ccb = cb; }
    connect(room) {
      this.dispose();
      this.gone = false;
      return new Promise((resolve, reject) => {
        let settled = false;
        const fail = r => { if (settled) return; settled = true; if (this.peer === p) this.dispose(); reject(r); };
        const p = new Peer(peerOpts());
        this.peer = p;
        p.on('error', e => {
          if (this.peer !== p) return;
          const t = e && e.type;
          if (!settled) return fail(t === 'peer-unavailable' ? 'noroom' : (t || 'error'));
          if (t === 'peer-unavailable' || t === 'network' || t === 'webrtc') this._closed();
        });
        p.on('open', () => {
          const c = p.connect(PREFIX + room, { serialization: 'json', reliable: true });
          this.c = c;
          c.on('open', () => { if (settled) return; settled = true; resolve(); });
          c.on('data', d => { if (this.peer === p) this.mcb(d); });
          c.on('close', () => { if (this.peer === p) this._closed(); });
          c.on('error', () => {});
        });
        setTimeout(() => fail('timeout'), 12000);
      });
    }
    _closed() { if (this.gone) return; this.gone = true; this.ccb(); }
    send(m) { if (this.c && this.c.open) { try { this.c.send(m); } catch (_) {} } }
    dispose() { this.gone = true; try { this.c && this.c.close(); } catch (_) {} try { this.peer && this.peer.destroy(); } catch (_) {} this.c = null; this.peer = null; }
    connected() { return !!(this.c && this.c.open); }
    reset() { this.gone = false; }
  }

  /* ---------------- 데모(같은 브라우저 탭끼리) ---------------- */
  class DemoHost {
    constructor() { this.conns = new Set(); this.mcb = () => {}; this.lcb = () => {}; this.scb = () => {}; }
    onMessage(cb) { this.mcb = cb; }
    onLeave(cb) { this.lcb = cb; }
    onStatus(cb) { this.scb = cb; }
    open(room) {
      return new Promise((resolve, reject) => {
        const bc = new BroadcastChannel(PREFIX + room);
        let taken = false;
        bc.onmessage = e => {
          const m = e.data;
          if (m.k === 'host-here') { taken = true; return; }
          if (m.to !== 'host') return;
          if (m.k === 'ping-host') { if (this.ready) bc.postMessage({ k: 'host-here' }); return; }
          if (m.k === 'join') { this.conns.add(m.from); bc.postMessage({ to: m.from, k: 'welcome' }); return; }
          if (!this.conns.has(m.from)) return;
          if (m.k === 'msg') this.mcb(m.from, m.d);
          if (m.k === 'bye') { this.conns.delete(m.from); this.lcb(m.from); }
        };
        this.bc = bc;
        bc.postMessage({ to: 'host', k: 'ping-host' });
        setTimeout(() => {
          if (taken) { bc.close(); reject('unavailable-id'); return; }
          this.ready = true;
          addEventListener('pagehide', () => this.close());
          resolve();
        }, 350);
      });
    }
    send(k, m) { if (this.conns.has(k)) this.bc.postMessage({ to: k, k: 'msg', d: m }); }
    broadcast(m, except) { for (const k of this.conns) if (k !== except) this.bc.postMessage({ to: k, k: 'msg', d: m }); }
    drop(k) { if (this.conns.delete(k)) this.bc.postMessage({ to: k, k: 'gone' }); }
    close() { if (!this.bc || this.closed) return; this.closed = true; for (const k of this.conns) this.bc.postMessage({ to: k, k: 'gone' }); this.bc.close(); }
  }

  class DemoClient {
    constructor() { this.mcb = () => {}; this.ccb = () => {}; this.id = 'd' + Math.random().toString(36).slice(2, 10); }
    onMessage(cb) { this.mcb = cb; }
    onClose(cb) { this.ccb = cb; }
    connect(room) {
      this.dispose();
      return new Promise((resolve, reject) => {
        const bc = new BroadcastChannel(PREFIX + room);
        this.bc = bc; this.gone = false; this.ok = false;
        bc.onmessage = e => {
          const m = e.data;
          if (m.to !== this.id) return;
          if (m.k === 'welcome') { this.ok = true; resolve(); }
          else if (m.k === 'msg') this.mcb(m.d);
          else if (m.k === 'gone') this._closed();
        };
        bc.postMessage({ to: 'host', k: 'join', from: this.id });
        setTimeout(() => { if (!this.ok) { this.dispose(); reject('noroom'); } }, 1500);
        if (!this.hooked) { this.hooked = true; addEventListener('pagehide', () => this.dispose()); }
      });
    }
    _closed() { if (this.gone) return; this.gone = true; this.ok = false; this.ccb(); }
    send(m) { if (this.ok) this.bc.postMessage({ to: 'host', k: 'msg', from: this.id, d: m }); }
    dispose() { if (this.bc) { if (this.ok) this.bc.postMessage({ to: 'host', k: 'bye', from: this.id }); try { this.bc.close(); } catch (_) {} } this.bc = null; this.ok = false; this.gone = true; }
    connected() { return this.ok; }
    reset() { this.gone = false; }
  }

  window.LVNet = {
    DEMO,
    available: () => DEMO || typeof Peer === 'function',
    host: () => DEMO ? new DemoHost() : new PeerHost(),
    client: () => DEMO ? new DemoClient() : new PeerClient()
  };
})();
