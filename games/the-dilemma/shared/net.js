/* 게임의 연결을 로비의 연결로 바꿔 끼운다. 게임은 원래처럼 Net을 쓰지만, 실제 통신은 로비가 한 번만 맺은 연결로 오간다. */
(function () {
  'use strict';
  if (!window.HUB || HUB.role === 'solo') return;
  const up = m => parent.postMessage(Object.assign({ mc: 1 }, m), '*');
  const listen = f => addEventListener('message', e => { if (e.source === parent && e.data && e.data.mc) f(e.data); });
  class HubHost {
    constructor() { this.mcb = this.lcb = () => {}; }
    onMessage(cb) { this.mcb = cb; } onLeave(cb) { this.lcb = cb; } onStatus() {}
    open() { listen(m => { if (m.t === 'msg') this.mcb(m.k, m.d); if (m.t === 'leave') this.lcb(m.k); }); return Promise.resolve(); }
    send(k, d) { up({ t: 'send', k, d }); }
    drop() {}                                     /* 연결은 로비의 것이라 게임이 끊지 않는다 */
    close() {}
  }
  let live = false, cur = null; const waits = [];
  listen(m => {
    if (HUB.role !== 'student') return;
    if (m.t === 'up') { live = true; waits.splice(0).forEach(f => f()); }
    if (m.t === 'down') { live = false; if (cur) cur.ccb(); }
    if (m.t === 'msg' && cur) cur.mcb(m.d);
  });
  class HubClient {
    constructor() { this.mcb = this.ccb = () => {}; }
    onMessage(cb) { this.mcb = cb; } onClose(cb) { this.ccb = cb; }
    connect() { cur = this; return live ? Promise.resolve() : new Promise(r => { waits.push(r); up({ t: 'hello' }); }); }
    send(d) { up({ t: 'send', d }); }
    dispose() { if (cur === this) cur = null; }
    connected() { return cur === this && live; }
    reset() {}
  }
  const o = window.Net; window.Net = { available: () => true, host: s => s ? o.host(true) : new HubHost(), client: s => s ? o.client(true) : new HubClient() };
})();
