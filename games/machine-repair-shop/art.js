/* 그림: 모두 직접 그린 SVG입니다. 좌표 원점은 각 그림의 가운데입니다. */
const INK = '#4b2e25';
const S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const s2 = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;

const ART = {
  /* ───────── 부품 ───────── */
  bolt: () => `
    <path d="M-66-26h24v52h-24q-8-26 0-52z" fill="#b9c6cf" ${S}/><path d="M-66-9h24M-66 9h24" fill="none" ${s2}/>
    <path d="M-42-13h100v26h-100z" fill="#dfe7ec" ${S}/>
    <path d="M-14-13l7 26M-2-13l7 26M34-13l7 26M46-13l7 26" fill="none" ${s2}/>
    <path d="M8-25h22v50h-22z" fill="#f2b84b" ${S}/><path d="M8-8h22M8 8h22" fill="none" ${s2}/>`,
  parallel: () => `
    <path d="M-60-14h120v28h-120z" fill="#cdd9e0" ${S}/><ellipse cx="60" cy="0" rx="8" ry="14" fill="#eef3f6" ${S}/>
    <path d="M-60-14a8 14 0 0 0 0 28" fill="#cdd9e0" ${S}/><path d="M-52-6h98" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  taper: () => `
    <path d="M-60-22L62-8V8L-60 22z" fill="#cdd9e0" ${S}/><path d="M-60-22a9 22 0 0 0 0 44" fill="#cdd9e0" ${S}/>
    <ellipse cx="62" cy="0" rx="4" ry="8" fill="#eef3f6" ${S}/><path d="M-52-10L44-3" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  split: () => `
    <circle cx="-46" cy="0" r="19" fill="#cdd9e0" ${S}/><circle cx="-46" cy="0" r="8" fill="#fff8e6" ${S}/>
    <path d="M-30-10H64q5 4 0 8H-30z" fill="#dfe7ec" ${S}/><path d="M-30 2H48q5 4 0 8H-30z" fill="#b9c6cf" ${S}/>`,

  /* ───────── 손님이 가져온 물건 (fixed: 고침, run: 시운전 중) ───────── */
  chain: ({ fixed, run }) => {
    const plate = (x, c) => `<path d="M${x}-17a17 17 0 1 0 0 34q24-13 48 0a17 17 0 1 0 0-34q-24 13-48 0z" fill="${c}" ${S}/>`;
    const pin = x => `<circle cx="${x}" cy="0" r="7.5" fill="#f6fafb" ${s2}/>`;
    return `<g class="${run ? 'slide' : ''}">
      ${plate(-96, '#8fa3b0')}${plate(-48, '#c3d0d8')}${pin(-96)}${pin(-48)}
      <g transform="${fixed ? '' : 'translate(4 16) rotate(17 0 0)'}">${plate(0, '#8fa3b0')}${plate(48, '#c3d0d8')}${pin(48)}${pin(96)}
      ${fixed ? `<circle r="9" fill="#ffd75a" ${s2}/>` : `<circle r="8" fill="#5b3b30" ${s2}/>`}</g>
      ${fixed ? '' : `<circle cx="0" cy="0" r="8" fill="#5b3b30" ${s2}/>`}</g>`;
  },
  crank: ({ fixed, run }) => `<g class="${run ? 'spin' : ''}">
      <path d="M-76-17a24 24 0 1 0 0 38L52 13a13 13 0 0 0 0-26z" transform="translate(6 0)" fill="#9fb2be" ${S}/>
      <circle cx="-82" cy="2" r="11" fill="#5b3b30" ${s2}/>
      <g transform="${fixed ? 'translate(58 0)' : 'translate(74 24) rotate(24)'}">
        <path d="M-14-34h46q8 0 8 8v52q0 8-8 8h-46z" fill="#59636b" ${S}/><path d="M-6-26h36v11h-36zM-6 15h36v11h-36z" fill="#ff8b4a" ${s2}/>
        <circle r="10" fill="${fixed ? '#ffd75a' : '#5b3b30'}" ${s2}/></g></g>`,
  wheel: ({ fixed, run }) => {
    let sp = ''; for (let i = 0; i < 8; i++) sp += `<path d="M0 0V-46" transform="rotate(${i * 45})" ${s2}/>`;
    return `<g class="${run ? 'spin' : ''}"><circle r="60" fill="#59636b" ${S}/><circle r="47" fill="#fff8e6" ${S}/>${sp}</g>
      <circle r="19" fill="#c3d0d8" ${S}/>
      <g transform="${fixed ? '' : 'translate(9 -9) rotate(20)'}"><path d="M-13 0L-7-12H7L13 0L7 12H-7z" fill="#f2b84b" ${s2}/><circle r="4.5" fill="#5b3b30"/></g>
      ${fixed ? `<path d="M-24-2H18M18-2l12-9M18-2l12 9" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M-24-2H18M18-2l12-9M18-2l12 9" fill="none" stroke="#ffd75a" stroke-width="4.5" stroke-linecap="round"/>` : ''}`;
  },
  stool: ({ fixed, run }) => `<g class="${run ? 'bounce' : ''}">
      <path d="M-46-18L-62 58M-6-16V56" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M-46-18L-62 58M-6-16V56" stroke="#e0a25f" stroke-width="10" stroke-linecap="round"/>
      <g transform="${fixed ? '' : 'translate(18 8) rotate(-22 40 -10)'}"><path d="M40-18L58 58" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M40-18L58 58" stroke="#e0a25f" stroke-width="10" stroke-linecap="round"/></g>
      <path d="M-74-44h148q10 13 0 27h-148q-10-14 0-27z" fill="#59c1b5" ${S}/><path d="M-62-37h92" stroke="#b5ece4" stroke-width="5" stroke-linecap="round"/>
      <circle cx="-46" cy="-30" r="6" fill="#dfe7ec" ${s2}/><circle cx="0" cy="-30" r="6" fill="#dfe7ec" ${s2}/>
      <circle cx="46" cy="-30" r="7" fill="${fixed ? '#ffd75a' : '#5b3b30'}" ${s2}/></g>`,
  rust: item => `<g fill="#c4622d" stroke="#8d3f1b" stroke-width="2.4" opacity=".95">${{
      chain: [[-84, 2, 1], [-34, -6, .8], [24, 14, .9], [74, 38, .8]], crank: [[-62, 2, 1], [-18, -2, .9], [22, 2, .8], [78, 28, .8]],
      wheel: [[-46, -30, .8], [40, 34, .9], [-6, 15, .7], [34, -42, .7]], stool: [[-22, -31, .8], [-54, 22, .7], [-6, 30, .7], [20, -31, .6]],
    }[item].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-13-3q7-12 19-5 11 7 1 15-14 6-20-10z"/>`).join('')}</g>`,

  /* ───────── 살펴보기: 구멍의 생김새 (단면) ───────── */
  look: {
    chain: `<path d="M-120-62h240v124h-240z" fill="#c3d0d8" ${S}/><path d="M-120-17h240v34h-240z" fill="#5b3b30" ${s2}/><path d="M-100-17v34M100-17v34" stroke="#ff5a4e" stroke-width="5" stroke-linecap="round" fill="none"/>`,
    crank: `<path d="M-120-62h240v124h-240z" fill="#c3d0d8" ${S}/><path d="M-120-34L120-11v22L-120 34z" fill="#5b3b30" ${s2}/><path d="M-100-30v60M100-11v22" stroke="#ff5a4e" stroke-linecap="round" stroke-width="5" fill="none"/>`,
    wheel: `<path d="M-120-14h190v28h-190z" fill="#dfe7ec" ${S}/><path d="M-30-46h56v92h-56z" fill="#f2b84b" ${S}/><path d="M-30-15h56M-30 15h56" ${s2}/><path d="M40-14h14v28h-14z" fill="#5b3b30" ${s2}/><path d="M47-62v34M47 62v-34" stroke="#ff5a4e" stroke-width="6" stroke-linecap="round"/><path d="M38-38l9 12 9-12M38 38l9-12 9 12" fill="none" stroke="#ff5a4e" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`,
    stool: `<path d="M-120-58h240v54h-240z" fill="#59c1b5" ${S}/><path d="M-120 4h240v54h-240z" fill="#e0a25f" ${S}/><path d="M-16-58h32v116h-32z" fill="#5b3b30" ${s2}/><path d="M-16-46l32 8M-16-28l32 8M-16-10l32 8M-16 10l32 8M-16 28l32 8M-16 44l32 8" stroke="#c9a48f" stroke-width="3.4"/>`,
  },

  /* ───────── 인물 ───────── */
  face(kind, mood = 'worry') {
    const P = {
      hero: { skin: '#ffdcb8', hair: '#7a4526', eye: '#2f8f86', top: '#ff8b4a', inner: '#fff8e6' },
      boy: { skin: '#ffdcb8', hair: '#33302f', eye: '#5a7bd0', top: '#5fa8e8', inner: '#fff' },
      girl: { skin: '#ffe2c6', hair: '#a4502c', eye: '#8a5bc0', top: '#f4709a', inner: '#fff' },
      granny: { skin: '#f8d2ad', hair: '#dcdfe2', eye: '#6b5147', top: '#a688d8', inner: '#ffeec2' },
      uncle: { skin: '#eebd90', hair: '#4a352b', eye: '#6b5147', top: '#6fae4e', inner: '#fff4d0' },
    }[kind];
    const eyes = mood === 'happy'
      ? `<path d="M-29 6q9-12 18 0M11 6q9-12 18 0" fill="none" ${S}/>`
      : [-20, 20].map(x => `<ellipse cx="${x}" cy="5" rx="9.5" ry="13" fill="#fff"/><ellipse cx="${x}" cy="7" rx="8" ry="11" fill="${P.eye}"/><ellipse cx="${x}" cy="8" rx="4.4" ry="7" fill="#2b1a15"/><circle cx="${x - 3}" cy="1.5" r="3.4" fill="#fff"/><circle cx="${x + 3.4}" cy="12" r="1.8" fill="#fff"/><path d="M${x - 11}-2q11-13 22 0" fill="none" ${S}/>`).join('');
    const brow = mood === 'worry' ? `<path d="M-32-14l16-7M32-14l-16-7" fill="none" ${S}/>` : `<path d="M-32-18q8-6 17-2M32-18q-8-6-17-2" fill="none" ${S}/>`;
    const mouth = { worry: `<path d="M-8 27q8-8 16 0" fill="none" ${S}/>`, talk: `<path d="M-9 22h18q-1 13-9 13t-9-13z" fill="#c8413a" ${s2}/>`, happy: `<path d="M-13 20h26q-2 17-13 17t-13-17z" fill="#c8413a" ${s2}/><path d="M-7 31q7-6 14 0-3 5-7 5t-7-5z" fill="#ff9d94"/>` }[mood];
    const back = {
      hero: '', boy: '', uncle: '',
      girl: `<path d="M-46-20q-34 6-30 52 14 6 22-8zM46-20q34 6 30 52-14 6-22-8z" fill="${P.hair}" ${S}/>`,
      granny: `<circle cx="0" cy="-58" r="19" fill="${P.hair}" ${S}/><path d="M-26-62h52" stroke="#e2574c" stroke-width="7" stroke-linecap="round"/>`,
    }[kind];
    const front = {
      hero: `<path d="M-47 0q-6-22 0-34l94 0q6 12 0 34-8-6-10-18-7 8-16 8 0-8-3-11-12 13-28 13 2-7 1-12-14 6-20 2-10 6-18 18z" fill="${P.hair}" ${S}/>
        <path d="M-51-28q0-42 51-42t51 42q-51-16-102 0z" fill="#ff8b4a" ${S}/><path d="M-50-28q50-17 100 0 24 2 26 12-62-14-126-2z" fill="#e8662c" ${S}/>
        <path d="M-32-52h64v16q-32-7-64 0z" fill="#5b3b30" ${s2}/><ellipse cx="-16" cy="-46" rx="13" ry="10" fill="#a9ecf0" ${S}/><ellipse cx="16" cy="-46" rx="13" ry="10" fill="#a9ecf0" ${S}/><path d="M-22-49l6-4M10-49l6-4" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>`,
      boy: `<path d="M-48 2q-10-58 34-60 6-8 16-6 48 0 46 66-7-8-9-20-14 2-22-8-10 12-26 8-6 2-12-2-14 6-27 22z" fill="${P.hair}" ${S}/>`,
      girl: `<path d="M-48 2q-8-60 48-60t48 60q-8-8-10-22-20 2-30-14-16 22-42 18-8 6-14 18z" fill="${P.hair}" ${S}/><path d="M22-50q12-16 22-4 12-6 10 10-4 10-16 6-10 6-16-12z" fill="#ffd75a" ${s2}/>`,
      granny: `<path d="M-47-2q-8-50 47-50t47 50q-14-6-20-26-14 12-27 12t-27-12q-6 20-20 26z" fill="${P.hair}" ${S}/><circle cx="-20" cy="6" r="16" fill="none" ${s2}/><circle cx="20" cy="6" r="16" fill="none" ${s2}/><path d="M-4 5h8" ${s2}/>`,
      uncle: `<path d="M-47-6q-6-48 47-48t47 48q-8-6-12-20-34-6-70 0-4 14-12 20z" fill="${P.hair}" ${S}/>`,
    }[kind];
    const extra = kind === 'uncle' ? `<path d="M-18 21q9-9 18-2 9-7 18 2-9 4-18 0-9 4-18 0z" fill="#4a352b" ${s2}/>` : kind === 'granny' ? `<path d="M-40 20q5 3 3 9M40 20q-5 3-3 9" fill="none" ${s2}/>` : '';
    const body = kind === 'hero'
      ? `<path d="M-60 112q-2-54 34-60h52q36 6 34 60z" fill="#fff8e6" ${S}/><path d="M-36 112V74q36 14 72 0v38z" fill="#2f9c92" ${S}/><path d="M-34 76l-6-22M34 76l6-22" stroke="${INK}" stroke-width="15"/><path d="M-34 76l-6-22M34 76l6-22" stroke="#2f9c92" stroke-width="8"/><circle cx="-33" cy="80" r="5" fill="#ffd75a" ${s2}/><circle cx="33" cy="80" r="5" fill="#ffd75a" ${s2}/>`
      : `<path d="M-60 112q-2-54 34-60h52q36 6 34 60z" fill="${P.top}" ${S}/><path d="M-20 52q20 26 40 0z" fill="${P.inner}" ${S}/>`;
    return `${back}${body}<path d="M-11 34h22v20q-11 10-22 0z" fill="${P.skin}" ${S}/>
      <circle cx="-47" cy="8" r="9" fill="${P.skin}" ${S}/><circle cx="47" cy="8" r="9" fill="${P.skin}" ${S}/>
      <path d="M-47-8q0-40 47-40t47 40q2 28-14 42-14 12-33 12t-33-12q-16-14-14-42z" fill="${P.skin}" ${S}/>
      <ellipse cx="-33" cy="21" rx="8" ry="5" fill="#ff9d84" opacity=".7"/><ellipse cx="33" cy="21" rx="8" ry="5" fill="#ff9d84" opacity=".7"/>
      ${eyes}${brow}${mouth}${extra}${front}`;
  },

  /* ───────── 도구 ───────── */
  oil: () => `<path d="M-52 78q-8-70 12-92h72q20 22 12 92z" fill="#ff7043" ${S}/><path d="M-36 66q-5-48 6-66" fill="none" stroke="#ffb08f" stroke-width="9" stroke-linecap="round"/>
      <path d="M-34-14q36-34 60 0z" fill="#e2502a" ${S}/><path d="M-20-24q-14-34-74-62l-6 9Q-50-46-42-14z" fill="#c3d0d8" ${S}/>
      <path d="M30-10q52-26 40 34-6 26-28 32" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path d="M30-10q52-26 40 34-6 26-28 32" fill="none" stroke="#5b636b" stroke-width="10" stroke-linecap="round"/>
      <path d="M-4 8q22 27 0 41-22-14 0-41z" fill="#ffd75a" ${S}/><path d="M-56 78h104" ${S}/>`,
  lock: `<path d="M-7-2v-6a7 7 0 0 1 14 0v6" fill="none" ${s2}/><rect x="-10" y="-3" width="20" height="15" rx="4" fill="#ffd75a" ${s2}/>`,
  nut: (r, c = '#f2b84b') => `<path d="M${-r} 0L${-r / 2} ${-r * .87}H${r / 2}L${r} 0L${r / 2} ${r * .87}H${-r / 2}z" fill="${c}" ${s2}/><circle r="${r * .42}" fill="#fff8e6" ${s2}/>`,

  /* ───────── 가게 배경 ───────── */
  shop() {
    let aw = ''; for (let i = 0; i < 13; i++) { const x = i * 78 - 7, t = i % 2; aw += `<path d="M${x}-6h78v40q0 24-39 24t-39-24z" fill="${t ? '#fff8e6' : '#22a699'}" ${S}/><g transform="translate(${x + 39} 34)">${ART.nut(10, t ? '#22a699' : '#ffd75a')}</g>`; }
    let dots = ''; for (let y = 184; y < 330; y += 22) for (let x = 424; x < 596; x += 22) dots += `<circle cx="${x}" cy="${y}" r="2.6"/>`;
    let wall = ''; for (let x = 20; x < 1000; x += 56) wall += `<path d="M${x} 50V350" stroke="#ffe3a3" stroke-width="14"/>`;
    const stand = (x, y) => `<ellipse cx="${x}" cy="${y + 13}" rx="84" ry="20" fill="#174f55" opacity=".35"/><path d="M${x - 74} ${y}v11a74 18 0 0 0 148 0v-11z" fill="#6d7f8a" ${S}/><ellipse cx="${x}" cy="${y}" rx="74" ry="18" fill="#a9bac4" ${S}/><ellipse cx="${x}" cy="${y}" rx="50" ry="10" fill="none" stroke="#6d7f8a" stroke-width="3"/>`;
    let knobs = ''; for (const x of [250, 640]) knobs += `<rect x="${x - 42}" y="640" width="84" height="12" rx="6" fill="#ffd75a" ${s2}/>`;
    return `<rect width="1000" height="700" fill="#fff0c4"/>${wall}
      <rect x="-6" y="318" width="1012" height="34" fill="#f7c873" ${S}/>
      <rect x="410" y="170" width="184" height="160" rx="10" fill="#e7b172" ${S}/><g fill="#a86d3a">${dots}</g>
      <g transform="translate(452 250) rotate(-14)"><path d="M-9-10h18v64q-9 9-18 0z" fill="#e2574c" ${S}/><path d="M-20-52q-6 34 11 42h18q17-8 11-42l-12 8v20h-16v-20z" fill="#c3d0d8" ${S}/></g>
      <g transform="translate(512 248) rotate(6)"><path d="M-7-12h14v70h-14z" fill="#f2b84b" ${S}/><path d="M-30-40h48q14 4 16 16-12-2-18 12h-46z" fill="#8fa3b0" ${S}/></g>
      <g transform="translate(563 246)"><path d="M-10 6h20l-3 50h-14z" fill="#2f9c92" ${S}/><path d="M-4-54h8v60h-8z" fill="#c3d0d8" ${S}/></g>
      <path d="M612 168h374v168h-374z" fill="#aee3f2" ${S}/><path d="M612 300q50-46 92-14 40-52 96-10 62-40 104 6 40-22 82 6v48h-374z" fill="#93cf7a"/><path d="M660 206q12-22 34-10 24-8 24 12 0 10-12 10h-44q-14-2-2-12zM860 192q10-18 28-8 20-6 20 10 0 9-10 9h-37q-12-2-1-11z" fill="#fff"/>
      <path d="M612 168h374v168h-374z" fill="none" ${S}/>
      <path d="M-6 352h690l74 262H-6z" fill="#2f9c92" ${S}/><path d="M12 366h660l12 40H12z" fill="#45b8ac" opacity=".6"/>
      <path d="M684 352h322v262H758z" fill="#ffd89a" ${S}/><path d="M700 364h292v12H704z" fill="#ffe9c2"/>
      <rect x="-6" y="612" width="1012" height="94" fill="#ff9d5c" ${S}/><path d="M-6 626h1012" stroke="#ffc493" stroke-width="7"/>${knobs}
      ${stand(150, 402)}${stand(376, 402)}${stand(122, 571)}${stand(354, 571)}
      <g transform="translate(868 540)"><path d="M-104 22v18q104 34 208 0v-18z" fill="#c94f3d" ${S}/><ellipse cy="20" rx="104" ry="30" fill="#ff7461" ${S}/><ellipse cy="18" rx="74" ry="19" fill="#ffb3a4" stroke="#c94f3d" stroke-width="3"/></g>
      ${aw}`;
  },
};
const STANDS = [[150, 402], [376, 402], [122, 571], [354, 571]];
