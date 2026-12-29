// 얼굴 그림(눈·눈썹·입·볼)을 벡터로 그려 PNG로 저장한다. 사용: node faces.js 폴더
const { chromium } = require('playwright'), out = process.argv[2];
const IR = { hero: ['#0c4a52', '#1fa39a', '#9ff0d8'], girl: ['#4a1a12', '#b5532a', '#ffc27a'], granny: ['#2b2440', '#6a5a9a', '#cfc0f0'], boy: ['#10214a', '#2f62c4', '#9cd0ff'], uncle: ['#24140c', '#6b4023', '#d9a066'] };
const LASH = { hero: '#3b1d12', girl: '#3f1a14', granny: '#4d4550', boy: '#17141c', uncle: '#1e1512' }, BROW = { hero: '#6b3a1e', girl: '#7d3f20', granny: '#a9a2a6', boy: '#241f26', uncle: '#2a1c16' };
const D = process.env.STYLE === 'D';
function eyeD(k, m, s) {   // 만화풍: 세로로 긴 단순한 눈
  const [d, c] = IR[k], L = LASH[k], fem = k === 'girl' || k === 'granny';
  if (m === 'happy' || m === 'blink') return `<path d="M-14 ${m === 'happy' ? 6 : -1}Q0 ${m === 'happy' ? -18 : 10} 14 ${m === 'happy' ? 6 : -1}" fill="none" stroke="${L}" stroke-width="7" stroke-linecap="round"/>`;
  return `<g transform="scale(${s} 1)"><ellipse rx="12.5" ry="19" fill="${L}"/><path d="M-10.500 4Q0 -1 10.500 4Q8 17 0 17Q-8 17 -10.500 4z" fill="${c}"/>${fem ? `<path d="M9 -14q7 -1 10 -6M11.500 -8q6 0 10 -3" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/>` : ''}</g><ellipse cx="-3.500" cy="-8" rx="5" ry="6.500" fill="#fff"/><circle cx="4" cy="9" r="2.600" fill="#fff"/>`;
}
function eye(k, m, s) {
  if (D) return eyeD(k, m, s);   // 오른쪽 눈 기준(가운데 0,0), s=-1 이면 좌우 반전
  const [d, c, l] = IR[k], L = LASH[k], fem = k === 'girl' || k === 'granny', id = k + m + (s > 0 ? 'r' : 'l');
  if (m === 'happy' || m === 'blink') { const y = m === 'happy' ? -1 : .7; return `<g transform="scale(${s} 1)"><path d="M-16 ${m === 'happy' ? 8 : -2}Q0 ${y * 22} 17 ${m === 'happy' ? 7 : -3}" fill="none" stroke="${L}" stroke-width="5.6" stroke-linecap="round"/>${fem ? `<path d="M15 5l7-4M12 ${m === 'happy' ? 0 : 3}l7-5" stroke="${L}" stroke-width="3" stroke-linecap="round"/>` : ''}</g>`; }
  const hy = m === 'worry' ? 2 : 0;
  return `<defs><radialGradient id="i${id}" cx=".5" cy=".95" r="1"><stop offset="0" stop-color="${l}"/><stop offset=".38" stop-color="${c}"/><stop offset=".85" stop-color="${d}"/></radialGradient><clipPath id="c${id}"><path d="M-17 -4Q-14 -21 2 -21Q17 -20 18 -2Q18 15 3 20Q-14 20 -17 -4z" transform="scale(${s} 1)"/></clipPath></defs>
  <g clip-path="url(#c${id})"><rect x="-26" y="-26" width="52" height="52" fill="#fffdfb"/><g transform="translate(0 ${hy})"><ellipse rx="15.4" ry="19.6" fill="${d}"/><ellipse rx="14.2" ry="18.4" fill="url(#i${id})"/><ellipse cy="-1" rx="6" ry="8.6" fill="${d}"/><path d="M-9 8Q0 19 9 8Q5 15 0 15.4Q-5 15 -9 8z" fill="#fff" opacity=".5"/>
  <ellipse cx="-5" cy="-8.4" rx="4.9" ry="6" fill="#fff"/><circle cx="6" cy="7" r="2.6" fill="#fff" opacity=".95"/><circle cx="6.6" cy="-9" r="1.5" fill="#fff" opacity=".8"/></g><path d="M-26 -26h52v13Q0 -22 -26 -8z" fill="${d}" opacity=".28"/></g>
  <g transform="scale(${s} 1)"><path d="M-18 -3Q-15 -22.500 2 -23.500Q18 -23 ${fem ? '23 -8L18.500 -8.500' : '20 -7L17 -5'}Q15 -17.500 2 -18.600Q-12 -18 -18 -3z" fill="${L}" stroke="${L}" stroke-width="1.6" stroke-linejoin="round"/>${fem ? `<path d="M17 -14l7.500 -6M20 -9.500l7 -2.500" stroke="${L}" stroke-width="2.700" stroke-linecap="round"/>` : ''}<path d="M-9 19.500Q3 22.500 13 14" fill="none" stroke="${L}" stroke-width="1.700" stroke-linecap="round" opacity=".75"/><path d="M-11 -27.500Q2 -32 15 -26" fill="none" stroke="#c7785a" stroke-width="1.300" stroke-linecap="round" opacity=".55"/></g>`;
}
function face(k, m) {
  const by = { worry: [-43, 14], talk: [-42, 2], happy: [-45, -2], blink: [-43, 14], smile: [-44, 0] }[m], w = k === 'uncle' ? 8 : k === 'boy' || k === 'hero' ? 5 : 3.8, X = 41, Y = 17;
  const brow = s => `<path transform="translate(${s * X} ${Y + by[0] + (k === 'uncle' ? 3 : 0)}) scale(${s} 1) rotate(${by[1]})" d="M-15 2Q-1 -7 16 0Q0 ${-7 + w} -15 ${1 + w * .9}Q-18 3 -15 2z" fill="${BROW[k]}"/>`;
  const mouth = m === 'worry' || m === 'blink' ? '<path d="M-7 3Q0 -4.500 7 3" fill="none" stroke="#8c3a30" stroke-width="2.600" stroke-linecap="round"/>'
    : m === 'talk' ? '<path d="M-8 -4Q0 -7 8 -4Q9 10 0 11Q-9 10 -8 -4z" fill="#8c2430"/><path d="M-5.500 6Q0 2 5.500 6Q3 10.500 0 10.500Q-3 10.500 -5.500 6z" fill="#ff8d86"/><path d="M-8 -4Q0 -7 8 -4Q9 10 0 11Q-9 10 -8 -4z" fill="none" stroke="#7a2a24" stroke-width="1.500"/>'
    : '<path d="M-15 -5Q0 -1 15 -5Q13 14 0 15Q-13 14 -15 -5z" fill="#8c2430"/><path d="M-13.500 -4.300Q0 -.8 13.500 -4.300L12.600 0Q0 3 -12.600 0z" fill="#fff"/><path d="M-9 9Q0 3 9 9Q5 14.500 0 14.500Q-5 14.500 -9 9z" fill="#ff8d86"/><path d="M-16 -6Q0 -1 16 -6M-15 -5Q-13 14 0 15Q13 14 15 -5" fill="none" stroke="#7a2a24" stroke-width="1.700" stroke-linecap="round"/>';
  const blush = s => `<ellipse cx="${s * 62}" cy="42" rx="15" ry="9" fill="url(#b)"/><path d="M${s * 62 - 6} 44l3 -5M${s * 62} 44l3 -5M${s * 62 + 6} 44l3 -5" stroke="#e8604f" stroke-width="1.500" stroke-linecap="round" opacity=".6"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -120 240 240" width="2048" height="2048"><defs><radialGradient id="b"><stop offset="0" stop-color="#ff7466" stop-opacity=".62"/><stop offset="1" stop-color="#ff7466" stop-opacity="0"/></radialGradient></defs>${blush(1)}${blush(-1)}${brow(1)}${brow(-1)}
  <g transform="translate(${X} ${Y}) scale(1.08)">${eye(k, m, 1)}</g><g transform="translate(${-X} ${Y}) scale(1.08)">${eye(k, m, -1)}</g><path d="M-1.500 39.500Q0 41 2 39.500" fill="none" stroke="#d9785c" stroke-width="2.400" stroke-linecap="round"/><g transform="translate(0 54)">${mouth}</g></svg>`;
}
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2048, height: 2048 } }); for (const a of process.argv.slice(3)) { const [k, m] = a.split(':'); await p.setContent(`<body style="margin:0">${face(k, m)}`); await p.screenshot({ path: `${out}/${k}_${m}.png`, omitBackground: true }); } await b.close(); })();
