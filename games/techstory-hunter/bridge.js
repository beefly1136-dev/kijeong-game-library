// 다리 놓기: 이음매(노드)는 모두 자유롭게 도는 핀이고, 부재는 늘거나 줄면 버티는 힘이 생기는 막대예요.
// 정해 둔 정답은 없어요. 수레의 무게가 막대를 타고 흐르는 힘을 실제로 계산해서, 한계를 넘은 막대가 끊어져요.
function makeBridge(x0, x1, budget = 10) {
  const N = 4, W = (x1 - x0) / N, HI = 58, LIMIT = 1150, LOAD = 420, KS = 5200, SELF = 16, H = 1 / 1200;
  const home = [], deck = []; for (let i = 0; i <= N; i++) home.push({ x: x0 + i * W, y: 0, col: i, fix: i === 0 || i === N }); for (let i = 1; i < N; i++) home.push({ x: x0 + i * W, y: -HI, col: i, up: true }); for (let i = 0; i < N; i++) deck.push([i, i + 1]);
  const B = { x0, x1, budget, state: 'edit', nodes: [], beams: [], links: [], cart: x0 - 40, t: 0, tries: 0, bad: new Set() };
  const id = (a, b) => Math.min(a, b) + '-' + Math.max(a, b);
  const rest = () => { B.nodes = home.map(n => ({ ...n, vx: 0, vy: 0 })); B.beams = deck.map(d => [...d, true]).concat(B.links.map(l => [...l, false])).map(([a, b, isDeck]) => ({ a, b, isDeck, id: id(a, b), L: Math.hypot(home[a].x - home[b].x, home[a].y - home[b].y), f: 0, broken: false })); };
  B.can = (a, b) => a !== b && Math.abs(home[a].col - home[b].col) <= 1 && !(!home[a].up && !home[b].up);
  B.has = (a, b) => B.links.some(l => id(...l) === id(a, b));
  B.toggle = (a, b) => { if (B.state !== 'edit' || !B.can(a, b)) return 0; B.bad.clear(); if (B.has(a, b)) { B.links = B.links.filter(l => id(...l) !== id(a, b)); rest(); return -1; } if (B.links.length >= budget) return 0; B.links.push([a, b]); rest(); return 1; };
  B.test = () => { if (B.state !== 'edit') return; rest(); B.state = 'test'; B.cart = x0 - 46; B.t = 0; B.tries++; B.fallen = 0; B.bad.clear(); };
  B.edit = () => { B.state = 'edit'; rest(); };
  function sub(h) {
    const n = B.nodes; for (const p of n) { p.fx = -p.vx * 9; p.fy = -p.vy * 9 + SELF; }
    if (!B.fallen && B.cart > x0 && B.cart < x1) { const u = (B.cart - x0) / W, i = Math.min(N - 1, u | 0), k = u - i; n[i].fy += LOAD * (1 - k); n[i + 1].fy += LOAD * k; }
    for (const b of B.beams) if (!b.broken) { const p = n[b.a], q = n[b.b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, vr = ((q.vx - p.vx) * dx + (q.vy - p.vy) * dy) / d, f = KS / b.L * (d - b.L) * 12 + vr * 14; b.f += (f - b.f) * .02; const X = f * dx / d, Y = f * dy / d; p.fx += X; p.fy += Y; q.fx -= X; q.fy -= Y; }
    for (const p of n) { if (p.fix) continue; if (B.fallen) p.fy += 520; p.vx += p.fx * h; p.vy += p.fy * h; p.x += p.vx * h; p.y += p.vy * h; }
  }
  // 한 프레임 진행. 끊어진 막대 목록을 돌려줘요
  B.step = dt => {
    if (B.state !== 'test') return []; const out = []; B.t += dt; if (!B.fallen) B.cart += 78 * dt; const m = Math.round(dt / H); for (let i = 0; i < m; i++) sub(H);
    const sag = Math.max(...B.nodes.slice(1, N).map(p => p.y)); for (const b of B.beams) if (!b.broken && (Math.abs(b.f) > LIMIT || (sag > 13 && b.isDeck && !B.fallen && B.cart > Math.min(home[b.a].x, home[b.b].x) - 6 && B.cart < Math.max(home[b.a].x, home[b.b].x) + 6))) { b.broken = true; out.push(b); B.bad.add(b.id); }
    if (out.length && !B.fallen) { B.fallen = .001; } if (B.fallen) { B.fallen += dt; if (B.fallen > 1.5) { B.state = 'edit'; const bad = B.bad; rest(); B.bad = bad; } } else if (B.cart > x1 + 46) { B.state = 'done'; for (const b of B.beams) b.f = 0; } return out;
  };
  B.strain = b => Math.min(1, Math.abs(b.f) / LIMIT); B.deckY = x => { if (x <= x0 || x >= x1) return 0; const u = (x - x0) / W, i = u | 0, k = u - i; return B.nodes[i].y * (1 - k) + B.nodes[i + 1].y * k; }; rest(); return B;
}
