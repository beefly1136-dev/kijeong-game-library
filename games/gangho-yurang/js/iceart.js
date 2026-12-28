'use strict';
// =====================================================================
//  강호유랑 — iceart: 얼음 수정 · 눈 결정 · 얼음판을 코드로 만든다 (그림 파일을 쓰지 않는다)
//  얼음: 육각 수정을 3D 로 세워 두고 빛줄기를 따라가며(굴절 → 속에서 되비침 → 빠져나감) 그린다. 무거운 계산이라 한 번만 구워 두고 쓴다.
//  눈 결정: 물기가 육각 격자에 얼어붙으며 자라는 과정을 그대로 흉내 내 키운다.
//  구운 그림은 vfx.js 의 ice · icearc · icefrag · snow · flake · icefloor 조각이 쓴다.
// =====================================================================
(function (G) {
  const V = G.vfx, A = G.vfxart, PI = Math.PI, MAX = 20;
  const S0 = 2048; // 그림판 한 변. 칸 = [x, y, 너비, 높이] (y 는 위로)
  const CELL = G.ICECELL = { mount: 0, tallA: 1, tallB: 2, ridgeA: 3, ridgeB: 4, block: 5, spear: 6, spike: 7, chip: 8 }; // chip 은 8~17
  const RECT = [[0, 0, 1024, 1024], [1024, 0, 512, 768], [1536, 0, 512, 768], [0, 1024, 1024, 384], [0, 1408, 1024, 384], [1024, 768, 640, 768], [1664, 768, 192, 1024], [1856, 768, 192, 1024]];
  for (let i = 0; i < 10; i++) RECT.push([1024 + (i % 5) * 128, 1536 + (i / 5 | 0) * 128, 128, 128]);
  const CREST = [0, 1792, 2048, 256];
  G.ICERECT = RECT.map((r) => r.map((v) => v / S0));

  const QUAD = `#version 300 es
  layout(location=0) in vec2 c; void main(){ gl_Position=vec4(c,0.,1.); }`;

  // 공통: 잡음과 둘레 빛
  const LIB = `#version 300 es
  precision highp float; precision highp int;
  float h11(float x){ return fract(sin(x*127.1)*43758.5453); }
  float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
  float ns(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fb(vec3 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*ns(p); p=p*2.03+7.1; a*=.5; } return v; }
  float ss(float a,float b,float x){ return smoothstep(a,b,x); } float sat(float x){ return clamp(x,0.,1.); }
  `;

  // ------------------------------------------------------------- 얼음 수정: 빛줄기 추적
  const ICEFS = LIB + `
  #define MX ${MAX}
  uniform vec4 B[MX]; // 밑동 xyz, 굵기
  uniform vec4 D[MX]; // 방향 xyz, 길이
  uniform vec4 E[MX]; // 돌린 각, 씨앗, 뾰족함, 양끝이면 1
  uniform int CN; uniform vec4 VW; uniform vec4 RC; uniform int AA; uniform vec4 LK; // VW: 월드 왼쪽아래 xy · 너비 · 높이, RC: 칸 픽셀, LK: 서리 · 흐림 · 바닥 서리 · 깊이색
  layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  struct Cr{ mat3 m; vec3 b; float r,L,s,tp; bool two; };
  Cr get(int i){ Cr c; vec3 y=normalize(D[i].xyz); vec3 x=normalize(cross(abs(y.z)<.9?vec3(0,0,1):vec3(1,0,0),y)); vec3 z=cross(x,y); float a=E[i].x; vec3 x2=x*cos(a)+z*sin(a); z=cross(x2,y); c.m=mat3(x2,y,z); c.b=B[i].xyz; c.r=B[i].w; c.L=D[i].w; c.s=E[i].y; c.tp=E[i].z; c.two=E[i].w>.5; return c; }
  // 면 i 의 바깥 방향과 거리 (수정 제 좌표)
  vec4 pl(Cr c,int i){ float fi=float(i%6); float h=h11(c.s*7.3+float(i)*1.37),h2=h11(c.s*3.1+float(i)*2.91); float a=fi*1.0471976+(h-.5)*.42;
    if(i<6){ vec3 n=normalize(vec3(cos(a),.045+.05*h2,sin(a))); return vec4(n,c.r*(.74+.34*h2)+n.y*c.L*.30); }
    if(i<12){ float e=c.tp*(.75+.6*h2); vec3 n=normalize(vec3(cos(a),e,sin(a))); vec3 ap=vec3((h11(c.s+1.3)-.5)*c.r*.9,c.L,(h11(c.s+2.7)-.5)*c.r*.6); return vec4(n,dot(n,ap)-c.r*.22*h*h); }
    if(c.two){ float e=c.tp*(1.0+.8*h2); vec3 n=normalize(vec3(cos(a),-e,sin(a))); return vec4(n,-c.r*.10*h); }
    return vec4(0.,-1.,0.,.6); }
  float hit(Cr c,vec3 o,vec3 d,out float tf,out int ni,out int nf){ float tn=-1e9; tf=1e9; ni=0; nf=0; for(int i=0;i<18;i++){ vec4 p=pl(c,i); float q=dot(p.xyz,d),s=p.w-dot(p.xyz,o); if(abs(q)<1e-5){ if(s<0.)return 1e9; continue; } float t=s/q; if(q<0.){ if(t>tn){tn=t;ni=i;} } else if(t<tf){tf=t;nf=i;} } return tn<tf?tn:1e9; }
  // 둘레 빛: 짙은 남빛 바닥, 흰 하늘, 세로로 선 빛판 셋. 밝고 어두운 차이가 커야 얼음이 맑아 보인다
  vec3 env(vec3 d){ float y=d.y; vec2 h=normalize(d.xz+1e-4); vec3 c=mix(vec3(.012,.060,.165),vec3(.10,.36,.60),ss(-.75,.25,y)); c=mix(c,vec3(.62,.88,1.),ss(.15,.95,y));
    float b1=ss(.90,.97,dot(h,normalize(vec2(-.80,.55)))),b2=ss(.955,.985,dot(h,normalize(vec2(.93,.25)))),b3=ss(.90,.985,dot(h,normalize(vec2(.25,-.95)))),k=ss(-.55,-.1,y);
    c+=vec3(1.5,1.7,1.8)*b1*k+vec3(.75,1.15,1.35)*b2*k+vec3(.45,.85,1.1)*b3*k; c*=1.-.72*ss(.90,.97,dot(h,normalize(vec2(-.30,.95))))*ss(.7,.2,y); c*=1.-.55*ss(.93,.98,dot(h,normalize(vec2(.62,-.78)))); return c*(.86+.28*ns(d*2.2+4.)); }
  void main(){ vec4 acc=vec4(0.); vec4 ax=vec4(0.); int K=AA*AA;
    for(int s=0;s<K;s++){ vec2 j=(vec2(float(s%AA),float(s/AA))+.5)/float(AA); vec2 q=(floor(gl_FragCoord.xy)+j-RC.xy)/RC.zw; vec3 ro=vec3(VW.xy+q*VW.zw,6.),rd=normalize(vec3(0.,-.07,-1.)); ro-=rd*0.; ro.y+=.42;
      float T0[MX]; for(int i=0;i<CN;i++){ vec3 y=normalize(D[i].xyz); vec3 a=B[i].xyz,w=ro-a; vec3 cr0=cross(rd,y); float cl=length(cr0); float dl=cl>1e-3?abs(dot(w,cr0/cl)):0.; T0[i]=1e9; if(dl>B[i].w*1.35)continue; Cr c=get(i); int a1,a2; float tf; vec3 lo=(ro-c.b)*c.m,ld=rd*c.m; T0[i]=hit(c,lo,ld,tf,a1,a2); }
      vec3 col=vec3(0.); float al=0.; float last=-1e8; vec4 a0=vec4(.5,.5,0.,0.);
      for(int L=0;L<5;L++){ int b=-1; float bt=1e8; for(int i=0;i<CN;i++)if(T0[i]>last&&T0[i]<bt){bt=T0[i];b=i;} if(b<0)break; last=bt; Cr c=get(b); vec3 lo=(ro-c.b)*c.m,ld=rd*c.m; float tf; int ni,nf; float tn=hit(c,lo,ld,tf,ni,nf); vec3 p=lo+ld*tn; vec3 n=pl(c,ni).xyz; vec3 wp=ro+rd*tn;
        // 모서리: 옆 면까지의 거리로 깎인 날을 만든다
        float e1=1e9; vec3 n2=n; for(int i=0;i<18;i++){ if(i==ni)continue; vec4 f=pl(c,i); float dd=(f.w-dot(f.xyz,p))/max(length(cross(f.xyz,n)),.05); if(dd<e1&&dot(f.xyz,ld)<.35){e1=dd;n2=f.xyz;} }
        float bw=min(c.r*.055,.0085)+.003; float bv=ss(bw,0.,e1); vec3 nn=normalize(n+n2*bv*.8+ (vec3(ns(p*7./c.r+c.s),ns(p*7./c.r+c.s+9.),ns(p*7./c.r+c.s+19.))-.5)*.10+(vec3(ns(p*2./c.r+c.s),ns(p*2./c.r+c.s+5.),ns(p*2./c.r+c.s+11.))-.5)*.16);
        float ci=sat(-dot(ld,nn)); float F=.05+.95*pow(1.-ci,5.); vec3 refl=env(c.m*reflect(ld,nn)); vec3 inn=vec3(0.),th=vec3(1.); vec3 io=p-nn*1e-3*0.+ld*1e-4,idr=refract(ld,nn,1./1.33); if(dot(idr,idr)<.1)idr=ld; float white=0.;
        for(int k=0;k<6;k++){ float t2=1e9; vec3 m=n; for(int i=0;i<18;i++){ vec4 f=pl(c,i); float qd=dot(f.xyz,idr); if(qd>1e-4){ float tt=(f.w-dot(f.xyz,io))/qd; if(tt<t2){t2=tt;m=f.xyz;} } } t2=clamp(t2,0.,c.L*2.5); float sg=t2/c.r;
          // 속: 뿌연 심, 금 간 면, 기포
          for(int z=0;z<4;z++){ vec3 sp=io+idr*t2*(float(z)+.5)/4.; float hgt=sp.y/c.L; float core=ss(.75,.0,length(sp.xz)/c.r); float cd=fb(vec3(sp.x,sp.y*.28,sp.z)*3.0/c.r+c.s*5.); float dn=ss(.55,.80,cd+.10*core+LK.y*(.42-hgt)*.36)*.22*min(sg,1.5); white+=dn*th.y; inn+=th*vec3(.74,.91,1.)*dn*(.55+.6*ss(-1.,1.,(c.m*sp).y/c.L)); th*=1.-dn*.75; }
          for(int z=0;z<3;z++){ float fz=float(z); vec3 fnm=normalize(vec3(h11(c.s+fz*3.3)-.5,(h11(c.s+fz*5.1)-.5)*1.6,h11(c.s+fz*7.7)-.5)); float fd=dot(fnm,vec3(0.,c.L*(.18+.27*fz+.12*h11(c.s+fz)),0.)); float dq=dot(fnm,idr); float tt=(fd-dot(fnm,io))/(abs(dq)<1e-3?1e-3:dq); if(tt>0.&&tt<t2){ vec3 fp=io+idr*tt; float mk=.7*ss(.52,.68,fb(fp*4.5/c.r+c.s*3.+fz)); float rays=.6+.7*ns(vec3(atan(fp.z,fp.x)*7.,fz,c.s)); inn+=th*vec3(.70,.93,1.08)*mk*rays*.60; th*=1.-mk*.40; white+=mk*.35*th.y; } }
          th*=exp(-vec3(.95,.27,.085)*sg*LK.w); vec3 ep=io+idr*t2; float cj=dot(idr,m); vec3 od=refract(idr,-m,1.33); float Fo=1.; if(dot(od,od)>.1){ Fo=.04+.96*pow(1.-sat(dot(od,m)),5.); inn+=th*(1.-Fo)*env(c.m*od); } th*=Fo; if(max(th.y,th.z)<.03)break; idr=reflect(idr,m); io=ep+idr*1e-4; }
        inn+=th*vec3(.05,.22,.42);
        vec3 cc=mix(inn,refl,sat(F*1.05+.05)); vec3 wn=c.m*nn; float sun=pow(sat(dot(reflect(rd,wn),normalize(vec3(-.55,.62,.62)))),90.)+.35*pow(sat(dot(reflect(rd,wn),normalize(vec3(.75,.35,.55)))),50.); cc+=vec3(1.,1.05,1.1)*sun*1.5;
        float lam=.35+.65*sat(dot(wn,normalize(vec3(-.45,.7,.55))));
        cc=mix(cc,vec3(1.,1.06,1.1)*(.55+.6*lam),bv*(.42+.5*h11(c.s+float(ni)*.7)));
        // 서리: 밑동과 모서리에 희게 앉는다
        float gr=fb(wp*26.+3.),g2=fb(wp*7.); float fr=ss(.50,.80,g2*.7+gr*.45+LK.z*ss(.45,.0,wp.y)-.18+LK.x)*.85; cc=mix(cc,vec3(.84,.94,1.)*(.42+.72*lam)*(.82+.4*gr),fr);
        cc*=mix(1.,.78,float(min(L,3))*.33); cc*=.74+.34*ss(-.1,.95,wp.y);
        float a=sat(.70+.35*F+.4*white+bv*.5+fr*.4+.1*float(L)); col+=(1.-al)*a*cc; al+=(1.-al)*a; if(L==0)a0=vec4(wn.xy*.5+.5,sat(max(bv,fr*.6)),sat(white*.8)); if(al>.985)break; }
      col=col/max(al,1e-3); col=col*(1.+col*.10)/(1.+col*.42); col=pow(max(col,0.),vec3(.86)); float lm=dot(col,vec3(.3,.5,.2)); col=mix(vec3(lm),col,1.12); col=clamp((col-.42)*1.42+.47,0.,1.); col=mix(col,col*col*(3.-2.*col),.30); { float l=dot(col,vec3(.25,.55,.20)); vec3 g=mix(vec3(.045,.125,.270),vec3(.30,.56,.79),ss(.02,.50,l)); g=mix(g,vec3(.76,.915,.99),ss(.40,.74,l)); g=mix(g,vec3(1.),ss(.72,.97,l)); col=mix(col,g,.88); }
      acc+=vec4(col*al,al); ax+=a0*al; }
    o0=acc/float(K); o1=acc.a>.001?ax/acc.a:vec4(.5,.5,0.,0.); }`;

  // ------------------------------------------------------------- 얼음판: 금 간 얼음 위로 서리가 고사리처럼 번진다. o1 = (얼어붙는 차례, 금, 서리, 반짝임)
  const FLOORFS = LIB + `
  uniform vec4 RC; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  vec3 vor(vec2 p){ vec2 b=floor(p),f=p-b; float a=9.,c=9.; vec2 id=b; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 r=g+h22(b+g)*.9-f; float d=dot(r,r); if(d<a){a=d;id=b+g;} } vec2 mr=id-b+h22(id)*.9-f; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=id-b+vec2(x,y); vec2 r=g+h22(b+g)*.9-f; if(dot(r-mr,r-mr)>1e-4)c=min(c,dot(.5*(mr+r),normalize(r-mr))); } return vec3(c,h22(id+3.)); }
  void main(){ vec2 u=(gl_FragCoord.xy-RC.xy)/RC.zw*2.-1.; float r=length(u),a=atan(u.y,u.x); vec2 w=vec2(fb(vec3(u*2.6,1.)),fb(vec3(u*2.6,5.)))-.47; vec2 p=u+w*.16;
    vec3 v1=vor(p*3.6),v2=vor(p*7.5+9.),v3=vor((u+w*.05)*3.0+vec2(4.3,1.7)); float rr=log(r+.05); vec3 v4=vor(vec2(a*2.3873,rr*2.2+3.));
    float dp=fb(vec3(p*3.,9.)),d2=fb(vec3(p*11.,2.)); vec3 c=mix(vec3(.10,.34,.56),vec3(.42,.76,.92),ss(.25,.72,dp+.18*(v1.y-.5)+.12*(v2.y-.5))); c=mix(c,vec3(.80,.95,1.),ss(.62,.95,v1.z)*.35+ss(.6,.9,d2)*.3);
    c=mix(c,vec3(.75,.93,1.),ss(.30,.0,v3.x)*.35*v3.y); // 깊은 곳의 금 (한쪽만 밝은 면)
    float ck=max(ss(.017,.003,v1.x)*.85,max(ss(.020,.003,v2.x)*step(.45,v2.y)*.65,ss(.030,.004,v4.x)*ss(.95,.25,r)*.95)); c=mix(c,vec3(.97,1.,1.),ck*.9); c=mix(c,vec3(1.),ss(.07,.0,v1.x)*.20);
    float A2=a*14.+w.x*7.; float fern=0.; for(int i=0;i<3;i++){ float f=float(i); float k=pow(2.,f); float br=abs(fract(A2*.32*k+f*.37+(r*9.*k)*(mod(floor(A2*.32*k+f*.37),2.)*2.-1.)*.35)-.5)*2.; fern+=ss(.30,.0,br)*(.6-.13*f)*ns(vec3(u*9.*k,f)); }
    float fr=sat(fern*1.3+fb(vec3(u*30.,3.))*.5-.15)*ss(.12,.75,r); c=mix(c,vec3(.93,.98,1.),fr*.75);
    float ed=.80+.17*(fb(vec3(cos(a)*3.,sin(a)*3.,7.))-.5)*2.+.10*(ns(vec3(cos(a)*16.,sin(a)*16.,3.))-.5); float al=ss(ed+.10,ed-.22,r+(fern-.4)*.16); al*=.80+.2*ss(.2,.8,dp); al=max(al*.92,ck*ss(1.,.7,r)*al);
    float gl=pow(h31(vec3(floor(gl_FragCoord.xy*.5),1.)),160.); c+=gl*.8; float ord=r*.92+.16*(fb(vec3(cos(a)*4.,sin(a)*4.,1.))-.47)+.05*(v2.y-.5); c=min(c,1.); o0=vec4(c*al,al); o1=vec4(sat(ord),ck,fr,gl); }`;

  // ------------------------------------------------------------- 어디에 어떤 수정을 세울지
  function plan() {
    const R = G.seeded(7341), r = (a, b) => a + (b - a) * R(), L = [];
    const cr = (x, y, z, rad, len, ax, az, o = {}) => ({ B: [x, y, z, rad], D: [ax, 1, az, len], E: [r(0, 6.28), r(1, 60), o.tp ?? r(0.42, 0.75), o.two ? 1 : 0] });
    // 한 포기: 가운데가 가장 크고 바깥으로 갈수록 작고 눕는다
    const clump = (n, W, H, rad, o = {}) => { const c = [cr(o.cx ?? 0, -0.12, 0, rad, H, o.ax ?? 0.04, 0.02, { tp: 0.9 }), cr((o.cx ?? 0) - W * 0.20, -0.12, 0.12, rad * 0.74, H * 0.74, -0.13, 0.04, { tp: 0.7 }), cr((o.cx ?? 0) + W * 0.21, -0.12, 0.20, rad * 0.62, H * 0.58, 0.19, 0.05, { tp: 0.8 })]; for (let i = 1; i < n; i++) { const k = i / n, s = i % 2 ? 1 : -1, x = s * W * (0.12 + 0.72 * Math.pow(k, 0.85)) * r(0.82, 1.1), u = Math.abs(x) / W, h = H * (1 - 0.78 * Math.pow(u, 0.8)) * r(0.66, 1); c.push(cr(x * 0.72, -0.12, r(-0.35, 0.35), rad * r(0.42, 0.8) * (1 - 0.35 * u), h, s * u * r(0.35, 0.65) * (o.fan ?? 1), r(-0.12, 0.2))); } for (let i = 0; i < (o.small ?? 8); i++) { const x = r(-0.86, 0.86) * W; c.push(cr(x, -0.1, r(0.3, 0.6), rad * r(0.16, 0.30), H * r(0.13, 0.30), x / W * r(0.4, 0.9), r(0, 0.3))); } return c; };
    const cell = (i, w, h, list, lk, y0 = 0) => L.push({ rc: RECT[i], vw: [-w / 2, y0, w, h], list, lk });
    cell(0, 2, 2, clump(24, 0.92, 1.96, 0.165, { small: 22, ax: 0.05 }), [0, 0.5, 0.34, 0.85]);
    cell(1, 1.333, 2, clump(11, 0.58, 1.98, 0.135, { small: 10, fan: 0.8, ax: -0.04 }), [0, 0.4, 0.32, 0.8]);
    cell(2, 1.333, 2, clump(10, 0.60, 1.92, 0.155, { small: 10, fan: 1.05, cx: 0.04, ax: 0.09 }), [0, 0.7, 0.36, 0.8]);
    for (const [i, lean] of [[3, 0.75], [4, 0.45]]) { const c = []; for (let k = 0; k < 26; k++) { const x = -1.36 + 2.72 * (k + r(0.1, 0.9)) / 26, e = 1 - Math.pow(Math.abs(x) / 1.5, 3); c.push(cr(x, -0.1, r(-0.4, 0.4), r(0.055, 0.115), r(0.45, 1.05) * e + 0.12, lean * r(0.5, 1.3), r(-0.1, 0.25))); } cell(i, 3.2, 1.2, c, [0, 0.4, 0.30, 0.75]); }
    cell(5, 1.667, 2, [cr(-0.02, -0.12, 0, 0.56, 1.96, 0.02, 0, { tp: 0.95 }), cr(-0.38, -0.12, 0.15, 0.30, 1.42, -0.10, 0.02), cr(0.40, -0.12, 0.12, 0.29, 1.58, 0.09, 0.02), cr(-0.16, -0.12, 0.5, 0.17, 0.62, -0.22, 0.1), cr(0.20, -0.12, 0.5, 0.20, 0.78, 0.16, 0.1), cr(0.55, -0.12, 0.4, 0.15, 0.55, 0.4, 0.1), cr(-0.56, -0.12, 0.4, 0.14, 0.5, -0.42, 0.1), cr(0, -0.1, 0.7, 0.10, 0.34, 0.1, 0.2)], [-0.06, -0.1, 0.42, 0.42]);
    cell(6, 0.375, 2, [cr(0, 0.03, 0, 0.125, 1.92, 0, 0, { two: 1, tp: 0.16 }), cr(-0.06, 0.12, 0.05, 0.055, 1.10, 0.028, 0, { two: 1, tp: 0.14 }), cr(0.07, 0.10, 0.06, 0.05, 0.92, -0.03, 0, { two: 1, tp: 0.14 })], [-0.03, 0.1, 0, 0.8]);
    cell(7, 0.375, 2, [cr(0, 0.05, 0, 0.145, 1.86, 0, 0, { two: 1, tp: 0.20 }), cr(0.03, 0.30, 0.10, 0.07, 1.0, -0.04, 0, { two: 1, tp: 0.2 })], [-0.03, 0.1, 0, 0.8]);
    for (let i = 0; i < 10; i++) { const long = i % 5 < 3, a = r(-0.35, 0.35); const len = long ? r(1.45, 1.8) : r(1.15, 1.45), rad = long ? r(0.13, 0.22) : r(0.24, 0.31); cell(8 + i, 2, 2, [cr(-a * len / 2, 1 - len / 2, 0, rad, len, a, r(-0.3, 0.3), { two: 1, tp: long ? r(0.16, 0.3) : r(0.25, 0.45) })], [-0.05, 0.1, 0, 0.8]); }
    const c = [], W = 16, n = 58; for (let k = 0; k < n; k++) { const x = W * (k + r(0, 0.95)) / n, big = k % 3 === 0, q = cr(x, -0.12, big ? r(0.1, 0.6) : r(-0.5, 0.3), big ? r(0.22, 0.33) : r(0.09, 0.19), big ? r(1.75, 2.45) : r(0.6, 1.7), -r(0.65, 1.15), r(-0.1, 0.2), { tp: r(0.22, 0.42) }); for (const s of [0, W, -W]) if (x + s > -1 && x + s < W + 3) c.push({ ...q, B: [x + s, q.B[1], q.B[2], q.B[3]] }); }
    L.push({ rc: CREST, vw: [0, 0, W, 2], list: c, lk: [-0.02, 0.2, 0.22, 0.75] });
    return L;
  }

  const link = (gl, fsrc) => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, fsrc); gl.attachShader(p, sh(gl.VERTEX_SHADER, QUAD)); gl.attachShader(p, f); gl.linkProgram(p); return [p, f]; };
  function* ready(gl, P) { const e = gl.getExtension('KHR_parallel_shader_compile'); if (e) for (let i = 0; i < 600 && !gl.getProgramParameter(P[0], e.COMPLETION_STATUS_KHR); i++) yield 1; if (!gl.getProgramParameter(P[0], gl.LINK_STATUS)) throw new Error('얼음 셰이더: ' + gl.getShaderInfoLog(P[1])); }
  const target = (gl, S) => { const mk = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, Math.log2(S) + 1 | 0, gl.RGBA8, S, S); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0); return t; };
    const c = mk(), n = mk(), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, n, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { c, n, f, S }; };
  // 네모 하나를 굽는다. 상태는 쓰고 나서 되돌린다 (이펙트가 같은 화면 장치를 함께 쓴다)
  const paint = (gl, T, p, x, y, w, h, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.viewport(0, 0, T.S, T.S); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.disable(gl.BLEND); gl.useProgram(p); gl.bindVertexArray(T.vao); set(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  // 앞서 시킨 그리기가 끝날 때까지 기다린다 (일이 쌓여 화면이 멈추지 않게)
  function* settle(gl) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; f && i < 400; i++) { yield 1; const r = gl.clientWaitSync(f, 0, 0); if (r !== gl.TIMEOUT_EXPIRED) break; } if (f) gl.deleteSync(f); }
  const quadVao = (gl) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return v; };
  const finish = (gl, T) => { gl.activeTexture(gl.TEXTURE2); for (const t of [T.c, T.n]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } gl.activeTexture(gl.TEXTURE0); gl.deleteFramebuffer(T.f); gl.deleteVertexArray(T.vao); };

  // ------------------------------------------------------------- WebGL 이 없는 기기: 같은 수정들을 면마다 물들여 2D 로 그려 둔다
  let flatIce = null, flatFlake = null;
  const ramp = (v, a) => { const K = [[24, 58, 108], [72, 138, 194], [150, 206, 238], [226, 246, 255]], q = G.clamp(v, 0, 0.999) * 3, i = q | 0, t = q - i; return `rgba(${K[i].map((c, j) => c + (K[i + 1][j] - c) * t | 0).join()},${a})`; };
  function facet(c, q, R) {
    const [x, y, , r] = q.B, [ax, , az, len] = q.D, n = Math.hypot(ax, 1, az), dx = ax / n, dy = 1 / n, nx = dy, ny = -dx, cap = Math.min(len * 0.6, r / Math.max(0.12, q.E[2])), two = q.E[3], tail = two ? cap * 0.6 : 0, th = q.E[0], P = (u, v) => [x + dx * v + nx * u, y + dy * v + ny * u], V6 = [];
    for (let i = 0; i < 6; i++) { const a = th + i * PI / 3; V6.push([Math.cos(a) * r, Math.sin(a), (R() - 0.5) * cap * 0.35]); }
    const tip = P((R() - 0.5) * r * 0.4, len), bot = P(0, 0), poly = (L) => { c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
    for (let i = 0; i < 6; i++) { const a = V6[i], b = V6[(i + 1) % 6]; if (a[1] + b[1] <= 0.02) continue; // 보는 쪽 면만
      const m = th + (i + 0.5) * PI / 3, lit = 0.40 - Math.cos(m) * 0.34 + (R() - 0.5) * 0.18, p0 = P(a[0], tail), p1 = P(b[0], tail), p2 = P(b[0] * 0.86, len - cap + b[2]), p3 = P(a[0] * 0.86, len - cap + a[2]);
      const g = c.createLinearGradient(...P(0, 0), ...P(0, len)); g.addColorStop(0, ramp(lit + 0.28, 0.97)); g.addColorStop(0.35, ramp(lit - 0.10, 0.93)); g.addColorStop(0.7, ramp(lit + 0.10, 0.88)); g.addColorStop(1, ramp(lit + 0.35, 0.94));
      c.fillStyle = g; poly([p0, p1, p2, p3]); c.fill(); c.save(); c.clip(); for (let j = 0; j < 3; j++) { const u = a[0] + (b[0] - a[0]) * R(), v = R() * len; c.fillStyle = ramp(0.95, 0.10 + R() * 0.18); poly([P(u, v), P(u + r * 0.22, v + r * 0.5), P(u + r * 0.10, v + len * 0.45), P(u - r * 0.05, v + len * 0.40)]); c.fill(); } c.restore();
      c.fillStyle = ramp(lit + 0.32, 0.95); poly([p3, p2, tip]); c.fill(); if (two) { c.fillStyle = ramp(lit - 0.12, 0.95); poly([p0, p1, bot]); c.fill(); }
      c.strokeStyle = 'rgba(244,252,255,0.80)'; c.lineWidth = Math.min(0.012, r * 0.07); c.lineJoin = 'round'; poly([p0, p1, p2, p3]); c.stroke(); poly([p3, p2, tip]); c.stroke(); }
  }
  G.iceFlat = {
    ice() { if (flatIce) return flatIce; const Z = 1024, k = Z / S0, R = G.seeded(99); flatIce = G.makeCanvas(Z, Z); const c = flatIce.getContext('2d');
      for (const q of plan()) { const [rx, ry, rw, rh] = q.rc.map((v) => v * k); c.save(); c.beginPath(); c.rect(rx + 1, Z - ry - rh + 1, rw - 2, rh - 2); c.clip(); c.translate(rx, Z - ry); c.scale(rw / q.vw[2], -rh / q.vw[3]); c.translate(-q.vw[0], -q.vw[1]); for (const e of q.list.slice().sort((a, b) => a.B[2] - b.B[2])) facet(c, e, R); c.restore(); }
      return flatIce; },
    cell(i) { const [x, y, w, h] = RECT[i].map((v) => v / 2); return [x + 2, 1024 - y - h + 2, w - 4, h - 3]; },
    flake() { if (flatFlake) return flatFlake; flatFlake = G.makeCanvas(256, 256); const c = flatFlake.getContext('2d'); c.translate(128, 128); c.lineCap = 'round';
      const br = (L, w, n, lv) => { c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke(); if (lv) for (let i = 1; i < n; i++) { const t = i / n, l = L * 0.38 * Math.sin(PI * Math.pow(t, 0.7)) + 2; for (const s of [-1, 1]) { c.save(); c.translate(L * t, 0); c.rotate(s * PI / 3); br(l, w * 0.62, 4, lv - 1); c.restore(); } } };
      for (const [st, m, off] of [['rgba(70,140,196,0.9)', 1.7, 1.5], ['#eefaff', 1, 0]]) { c.strokeStyle = st; c.save(); c.translate(off, off); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * PI / 3); br(120, 5.5 * m, 7, 2); c.restore(); } c.restore(); } return flatFlake; },
  };

  Object.assign(A.make, {
    *ice() {
      const gl = V.gl, S = V.soft || G.lv === 0 ? 1024 : G.isTouch ? 1024 : 2048, k = S / S0, aa = V.soft ? 1 : 2, P = link(gl, ICEFS); yield 1; yield* ready(gl, P); const p = P[0], T = target(gl, S); T.vao = quadVao(gl);
      const u = {}; for (const n of ['B', 'D', 'E', 'CN', 'VW', 'RC', 'AA', 'LK']) u[n] = gl.getUniformLocation(p, n); const TS = V.soft ? 64 : 128;
      for (const c of plan()) { const [rx, ry, rw, rh] = c.rc.map((v) => v * k), pad = c.rc === CREST ? 0 : 5 * k; // 칸끼리 번지지 않게 둘레를 조금 비운다
        for (let y = 0; y < rh; y += TS) for (let x = 0; x < rw; x += TS) {
          const w = Math.min(TS, rw - x), h = Math.min(TS, rh - y), X0 = c.vw[0] + x / rw * c.vw[2], X1 = X0 + w / rw * c.vw[2], Y0 = c.vw[1] + y / rh * c.vw[3], Y1 = Y0 + h / rh * c.vw[3];
          const near = c.list.filter((q) => { const [ax, ay, az] = q.D, n = Math.hypot(ax, ay, az), ex = q.B[0] + ax / n * q.D[3], ey = q.B[1] + ay / n * q.D[3], m = q.B[3] * 1.4; // 이 네모를 지나는 수정만 (축과의 거리로 거른다)
            const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, dx = ex - q.B[0], dy = ey - q.B[1], t = G.clamp(((cx - q.B[0]) * dx + (cy - q.B[1]) * dy) / (dx * dx + dy * dy + 1e-6), -0.2, 1.05), D = Math.hypot(q.B[0] + dx * t - cx, q.B[1] + dy * t - cy); return D < m + Math.hypot(X1 - X0, Y1 - Y0) / 2 + 0.05; });
          if (!near.length) continue; near.sort((a, b) => b.B[2] - a.B[2] || b.B[3] - a.B[3]); const use = near.slice(0, MAX);
          paint(gl, T, p, rx + x + (x ? 0 : pad), ry + y, w - (x ? 0 : pad) - (x + w >= rw ? pad : 0), h - (y + h >= rh ? pad : 0), () => { for (const n of ['B', 'D', 'E']) { const f = new Float32Array(MAX * 4); use.forEach((q, i) => f.set(q[n], i * 4)); gl.uniform4fv(u[n], f); } gl.uniform1i(u.CN, use.length); gl.uniform4f(u.VW, ...c.vw); gl.uniform4f(u.RC, rx, ry, rw, rh); gl.uniform1i(u.AA, aa); gl.uniform4f(u.LK, ...c.lk); });
          yield* settle(gl);
        } }
      if (V.soft) { // 가벼운 모드: 구운 얼음을 캔버스로 옮겨 두고 바로 붙여 쓴다
        const px = new Uint8Array(S * S * 4), cv = G.makeCanvas(S, S), x = cv.getContext('2d'), im = x.createImageData(S, S), d = im.data; gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); yield 1;
        for (let y = 0; y < S; y++) for (let i = (S - 1 - y) * S * 4, j = y * S * 4, e = j + S * 4; j < e; i += 4, j += 4) { const a = px[i + 3]; if (!a) continue; const m = 255 / a; d[j] = px[i] * m; d[j + 1] = px[i + 1] * m; d[j + 2] = px[i + 2] * m; d[j + 3] = a; } x.putImageData(im, 0, 0); const cs = G.makeCanvas(S, S), z = cs.getContext('2d'); [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([a, b], i) => { z.globalAlpha = 1 / (i + 1); z.drawImage(cv, a, b); }); flatIce = cs; } // 반 칸씩 겹쳐 계단진 가장자리를 다듬는다
      finish(gl, T); gl.deleteProgram(p); this.tx.ice = this.tx.icearc = this.tx.icefrag = T.c; this.ty.ice = this.ty.icearc = this.ty.icefrag = T.n;
    },
    *icefloor() {
      const gl = V.gl, S = V.soft || G.isTouch ? 512 : 1024, P = link(gl, FLOORFS); yield 1; yield* ready(gl, P); const p = P[0], T = target(gl, S); T.vao = quadVao(gl); const rc = gl.getUniformLocation(p, 'RC');
      for (let y = 0; y < S; y += 128) for (let x = 0; x < S; x += 128) { paint(gl, T, p, x, y, 128, 128, () => gl.uniform4f(rc, 0, 0, S, S)); yield* settle(gl); }
      finish(gl, T); gl.deleteProgram(p); this.tx.icefloor = T.c; this.ty.icefloor = T.n;
    },
    // 눈 결정 두 송이: 육각 격자에서 물기가 번지고, 얼음에 닿은 칸은 얼어붙는다 (라이터 모형). 이웃과의 높이 차로 면의 빛을 낸다
    *flake() {
      const N = V.soft ? 150 : 236, out = G.makeCanvas(1024, 512), ox = out.getContext('2d'), Z = 512;
      // 열두 겹 대칭이라 한 쐐기(고리 m, 자리 k ≤ m/2)만 키운다. 이웃은 대칭으로 접어 찾는다
      const off = [0]; for (let m = 0; m <= N; m++) off.push(off[m] + (m >> 1) + 1); const n = off[N + 1], at = (x, y) => { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(x + y), M = Math.max(a, b, c), k = Math.min(a, b, c); return M > N ? n : off[M] + k; };
      const nb = new Int32Array(n * 6); for (let m = 0; m <= N; m++) for (let k = 0; k <= m >> 1; k++) { const i = (off[m] + k) * 6, x = m - k, y = k; [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].forEach(([a, b], j) => { nb[i + j] = at(x + a, y + b); }); } yield 0;
      for (const [idx, be, ga, dif] of [[0, 0.40, 0.0010, 0.5], [1, 0.35, 0.0030, 1]]) {
        const s = new Float32Array(n + 1).fill(be), u = new Float32Array(n + 1), w = new Uint8Array(n + 1), born = new Float32Array(n + 1); s[0] = 1; let R = 0, it = 0;
        for (; it < 12000 && R < N * 0.90; it++) {
          const e = off[Math.min(N, R + 30) + 1];
          for (let i = 0, j = 0; i < e; i++, j += 6) { const q = s[i] >= 1 || s[nb[j]] >= 1 || s[nb[j + 1]] >= 1 || s[nb[j + 2]] >= 1 || s[nb[j + 3]] >= 1 || s[nb[j + 4]] >= 1 || s[nb[j + 5]] >= 1; w[i] = q ? 1 : 0; u[i] = q ? 0 : s[i]; }
          for (let i = e; i < off[Math.min(N, R + 32) + 1]; i++) { u[i] = s[i]; w[i] = 0; } u[n] = be;
          for (let i = 0, j = 0; i < e; i++, j += 6) { const v = u[i] + dif * ((u[nb[j]] + u[nb[j + 1]] + u[nb[j + 2]] + u[nb[j + 3]] + u[nb[j + 4]] + u[nb[j + 5]]) / 6 - u[i]), q = (w[i] ? s[i] + ga : 0) + v; if (q >= 1 && s[i] < 1) born[i] = it; s[i] = q; }
          while (R < N && s[off[R + 1]] >= 1) R++; if (it % 6 === 0) yield 0;
        }
        // 두께: 먼저 언 가운데가 도톰하고, 자란 자리마다 나이테 같은 마루가 남는다
        const hgt = new Float32Array(n + 1); for (let i = 0; i < n; i++) if (s[i] >= 1) { const a = 1 - born[i] / it; hgt[i] = 0.40 + 0.30 * Math.min(1, Math.sqrt((s[i] - 1) * 0.35)) + 0.10 * a + 0.12 * Math.pow(0.5 + 0.5 * Math.sin(born[i] / it * 64), 3); } hgt[n] = 0; yield 0;
        const im = ox.createImageData(Z, Z), K = R / (Z * 0.485), H = (x, y) => { const v = y / 0.8660254, U = x - v / 2, iu = Math.floor(U), iv = Math.floor(v), fu = U - iu, fv = v - iv; return (hgt[at(iu, iv)] * (1 - fu) + hgt[at(iu + 1, iv)] * fu) * (1 - fv) + (hgt[at(iu, iv + 1)] * (1 - fu) + hgt[at(iu + 1, iv + 1)] * fu) * fv; };
        for (let y = 0; y < Z; y++) { for (let x = 0; x < Z; x++) { const X = (x - Z / 2) * K, Y = (y - Z / 2) * K, h = H(X, Y), i = (y * Z + x) * 4; const d = K * 1.2, gx = H(X + d, Y) - H(X - d, Y), gy = H(X, Y + d) - H(X, Y - d); if (h < 0.004 && !gx && !gy) continue; im.data[i] = G.clamp(0.46 - gx * 0.9 - gy * 1.05 + (h - 0.6) * 0.8, 0, 1) * 255; im.data[i + 1] = Math.min(255, Math.hypot(gx, gy) * 330); im.data[i + 2] = h * 255; im.data[i + 3] = G.clamp(h * 2.6, 0, 1) * 255; } if (y % 10 === 0) yield 0; }
        ox.putImageData(im, idx * 512, 0); yield 0;
      }
      this.put('flake', out); this.tx.snow = this.tx.flake;
    },
  });
})(window.G);
