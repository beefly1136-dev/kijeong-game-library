/* 연결: 진행 화면(교사 브라우저)이 방이 되고 학생 기기가 직접 연결한다(PeerJS, WebRTC).
   따로 만든 서버나 데이터베이스가 없고, 게임 내용은 어디에도 저장하지 않는다.
   ?peerhost=host:port 는 시험용 신호 서버를 쓸 때만 붙인다. */
(function () {
  'use strict';
  const PREFIX = 'deep-limit-game-';
  const params = new URLSearchParams(location.search);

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
            if (this.conns.get(k) === c) return;                 /* 열림 신호가 두 번 오는 때가 있다. 그대로 두면 한 번 보낸 말이 두 번 처리된다 */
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

  /* ---------------- 혼자 해 보기: 같은 페이지 안의 학생 화면(iframe)과 직접 주고받는다 ---------------- */
  class LocalHost {
    constructor() { this.conns = new Map(); this.mcb = this.lcb = () => {}; }
    onMessage(cb) { this.mcb = cb; }
    onLeave(cb) { this.lcb = cb; }
    onStatus() {}
    open() {
      addEventListener('message', e => {
        const f = [...document.querySelectorAll('iframe')].find(x => x.contentWindow === e.source); if (!f || !e.data || !e.data.tk) return;
        if (e.data.tk === 'join') { this.conns.set(f.name, e.source); e.source.postMessage({ tk: 'ok' }, '*'); }
        if (e.data.tk === 'msg' && this.conns.has(f.name)) this.mcb(f.name, e.data.d);
      });
      return Promise.resolve();
    }
    send(k, d) { const w = this.conns.get(k); if (w) w.postMessage({ tk: 'msg', d }, '*'); }
    drop(k) { this.conns.delete(k); }
  }
  class LocalClient {
    constructor() { this.mcb = () => {}; }
    onMessage(cb) { this.mcb = cb; }
    onClose() {}
    connect() {
      return new Promise(res => {
        addEventListener('message', e => { if (e.source !== parent || !e.data) return; if (e.data.tk === 'ok') { this.ok = true; res(); } if (e.data.tk === 'msg') this.mcb(e.data.d); });
        parent.postMessage({ tk: 'join' }, '*');
      });
    }
    send(d) { parent.postMessage({ tk: 'msg', d }, '*'); }
    dispose() {}
    connected() { return !!this.ok; }
  }

  window.Net = {
    available: () => typeof Peer === 'function',
    host: solo => solo ? new LocalHost() : new PeerHost(),
    client: solo => solo ? new LocalClient() : new PeerClient()
  };
})();
