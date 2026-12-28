/* 혼자 해 보기에서 진행 화면과 옆의 학생 화면(iframe)을 잇는다. 여러 기기의 연결은 로비(peer.js)가 맡고 shared/net.js가 바꿔 끼운다. */
(function () {
  'use strict';
  class Host {
    constructor() { this.c = new Map(); this.m = () => {}; }
    onMessage(f) { this.m = f; } onLeave() {} onStatus() {}
    open() { addEventListener('message', e => { const f = [...document.querySelectorAll('iframe')].find(x => x.contentWindow === e.source), d = e.data; if (!f || !d || !d.gl) return; if (d.gl === 'join') { this.c.set(f.name, e.source); e.source.postMessage({ gl: 'ok' }, '*'); } if (d.gl === 'msg' && this.c.has(f.name)) this.m(f.name, d.d); }); return Promise.resolve(); }
    send(k, d) { const w = this.c.get(k); if (w) w.postMessage({ gl: 'msg', d }, '*'); } drop() {}
  }
  class Client {
    constructor() { this.m = () => {}; }
    onMessage(f) { this.m = f; } onClose() {}
    connect() { return new Promise(ok => { addEventListener('message', e => { if (e.source !== parent || !e.data) return; if (e.data.gl === 'ok') { this.ok = true; ok(); } if (e.data.gl === 'msg') this.m(e.data.d); }); parent.postMessage({ gl: 'join' }, '*'); }); }
    send(d) { parent.postMessage({ gl: 'msg', d }, '*'); } connected() { return !!this.ok; } dispose() {} reset() {}
  }
  window.Net = { available: () => true, host: () => new Host(), client: () => new Client() };
})();
