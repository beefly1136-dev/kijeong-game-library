/* 미리보기의 각 화면(iframe)에서 게임보다 먼저 실행한다.
   저장소는 화면마다 따로 두고, 화면끼리의 통신은 바깥 페이지가 전달한다. */
{
  const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
  window.LV = { params: new URLSearchParams(window.name), ls: mem(), ss: mem() };
  const open = new Set();
  window.BroadcastChannel = class {
    constructor(name) { this.name = name; open.add(this); }
    postMessage(d) { parent.postMessage({ lv: 'relay', ch: this.name, d }, '*'); }
    close() { open.delete(this); }
  };
  addEventListener('message', e => {
    if (e.source !== parent || !e.data) return;
    if (e.data.lv === 'relay') for (const c of [...open]) if (c.name === e.data.ch && c.onmessage) c.onmessage({ data: e.data.d });
    if (e.data.lv === 'cmd' && LV.cmd) LV.cmd(e.data.c, e.data.v);
  });
}
