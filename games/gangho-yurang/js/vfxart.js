'use strict';
// =====================================================================
//  강호유랑 — vfxart: 호랑이 머리와 손바닥을 입체로 계산해 그린다 (그림 파일을 쓰지 않는다)
//  1) 셰이더가 입체 모양(거리 함수)에 빛을 비춰 밝기 · 결 방향 · 재질을 뽑고
//  2) 호랑이는 그 위에 털 수만 가닥을 붓으로 한 올씩 심는다
//  한 번 만들어 두고 이펙트(tiger · palm 조각)가 그 결과를 가져다 쓴다.
// =====================================================================
(function (G) {
  const COMMON = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o; uniform int PASS; uniform sampler2D N;
  float sat(float x){return clamp(x,0.,1.);} float ss(float a,float b,float x){return smoothstep(a,b,x);}
  float smin(float a,float b,float k){float h=sat(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1.-h);} float smax(float a,float b,float k){return -smin(-a,-b,k);}
  float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
  float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 q=p-a,d=b-a;float h=sat(dot(q,d)/dot(d,d));return length(q-d*h)-mix(r1,r2,h);}
  mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);} mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);} mat3 rz(float a){float s=sin(a),c=cos(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
  float n1(vec2 p){return textureLod(N,p,1.).r;} float nf(vec2 p){return textureLod(N,p,1.).a;}
  `;
  // ------------------------------------------------------------- 손바닥 (손바닥이 앞을 본다)
  const PALM = COMMON + `
  float finger(vec3 p,vec3 b,float ang,float L,float r,float curl){ // 세 마디 · 마디마다 살이 도톰하다
    p-=b; p=rz(-ang)*p; float l1=L*.44,l2=L*.30,l3=L*.26; float d=cap(p,vec3(0.,-.10,0.),vec3(0.,l1,0.),r*1.04,r*.98);
    vec3 q=p-vec3(0.,l1,0.); q=rx(curl)*q; d=smin(d,cap(q,vec3(0.),vec3(0.,l2,0.),r*.97,r*.90),.028); d=smin(d,ell(q-vec3(0.,l2*.5,r*.30),vec3(r*.80,l2*.50,r*.80)),.03);
    d=smin(d,ell(p-vec3(0.,l1*.56,r*.30),vec3(r*.86,l1*.42,r*.82)),.03);
    q-=vec3(0.,l2,0.); q=rx(curl*.8)*q; d=smin(d,cap(q,vec3(0.),vec3(0.,l3-r*.62,-r*.10),r*.89,r*.74),.026); d=smin(d,ell(q-vec3(0.,l3*.42,r*.26),vec3(r*.74,l3*.52,r*.74)),.03); return d; }
  float map(vec3 p){
    float pm=ell(p-vec3(.0,-.33,0.),vec3(.40,.50,.165)); pm=smin(pm,cap(p,vec3(-.255,.05,.0),vec3(.27,.0,.0),.145,.125),.12); // 손바닥 · 손가락 뿌리 언덕
    pm=smin(pm,ell(rz(-.42)*(p-vec3(-.235,-.42,.085)),vec3(.165,.31,.155)),.085); // 엄지 두덩
    pm=smin(pm,ell(rz(.10)*(p-vec3(.265,-.42,.060)),vec3(.135,.34,.135)),.09);  // 새끼 두덩
    pm=smax(pm,-ell(p-vec3(.035,-.27,.300),vec3(.19,.27,.165)),.12); // 가운데 오목한 곳
    for(int i=0;i<3;i++){ float fx=-.165+float(i)*.170; pm=smin(pm,ell(p-vec3(fx,.055-abs(fx)*.12,.085),vec3(.075,.062,.055)),.05); }
    float f=finger(p,vec3(-.285,.085,.0),.165,.655,.092,-.10); f=min(f,finger(p,vec3(-.100,.125,.0),.035,.745,.096,-.07)); f=min(f,finger(p,vec3(.088,.110,.0),-.085,.690,.092,-.10)); f=min(f,finger(p,vec3(.262,.045,.0),-.265,.535,.078,-.15));
    float d=smin(pm,f,.045);
    vec3 a=vec3(-.300,-.46,.05),b=vec3(-.505,-.175,.10),c=vec3(-.625,.055,.095),e=vec3(-.675,.215,.075); float th=cap(p,a,b,.150,.112); th=smin(th,cap(p,b,c,.106,.094),.035); th=smin(th,cap(p,c,e,.094,.070),.03); th=smin(th,ell(rz(-.28)*(p-vec3(-.640,.110,.135)),vec3(.078,.130,.070)),.03);
    d=smin(d,th,.055); d=smin(d,cap(p,vec3(.0,-.70,-.02),vec3(.01,-1.4,-.05),.235,.25),.13); return d; }
  // 손금 · 마디 주름: 선까지의 거리
  float qb(vec2 p,vec2 A,vec2 B,vec2 C,out float s){ float m=1e3; s=0.; vec2 l=A; for(int i=1;i<=14;i++){ float u=float(i)/14.; vec2 c=mix(mix(A,B,u),mix(B,C,u),u); vec2 q=p-l,d=c-l; float h=sat(dot(q,d)/dot(d,d)); float e=length(q-d*h); if(e<m){m=e;s=u;} l=c; } return m; }
  float line(vec2 p,vec2 A,vec2 B,vec2 C,float w){ float s; float d=qb(p,A,B,C,s); w*=.35+.65*sin(3.1416*sat(s*.86+.10)); return exp(-pow(d/w,2.)); }
  float crease(vec2 p){ vec2 q=p+(vec2(n1(p*.35),n1(p*.35+.4))-.5)*.030; float c=0.;
    c=max(c,line(q,vec2(-.385,-.095),vec2(-.045,-.16),vec2(-.110,-.735),.0115));   // 생명선
    c=max(c,line(q,vec2(-.385,-.100),vec2(-.05,-.150),vec2(.310,-.395),.0105));   // 두뇌선
    c=max(c,line(q,vec2(.385,-.150),vec2(.110,-.150),vec2(-.125,.045),.0110));    // 감정선
    c=max(c,line(q,vec2(-.035,-.700),vec2(.085,-.44),vec2(.030,-.120),.0060)*.34);  // 운명선
    c=max(c,line(q,vec2(.170,-.600),vec2(.265,-.42),vec2(.205,-.215),.0050)*.20);
    c=max(c,line(q,vec2(-.27,-.20),vec2(-.20,-.40),vec2(-.24,-.60),.0050)*.16); c=max(c,line(q,vec2(-.33,-.24),vec2(-.29,-.42),vec2(-.32,-.56),.0045)*.14);
    c=max(c,line(q,vec2(-.22,-.845),vec2(.0,-.875),vec2(.23,-.840),.0085)*.9); c=max(c,line(q,vec2(-.20,-.890),vec2(.0,-.915),vec2(.21,-.885),.0060)*.6);
    { float g1=nf(q*1.15+.2),g2=nf(rz(1.1)[0].xy*q.x+rz(1.1)[1].xy*q.y+.6); float fl=ss(.045,.0,abs(g1-.5))*.10+ss(.035,.0,abs(g2-.52))*.07; c=max(c,fl*ss(.20,-.05,p.y)*ss(-.80,-.6,p.y)); } // 잔손금
    // 손가락 마디 주름
    for(int i=0;i<4;i++){ vec2 b=i==0?vec2(-.285,.085):i==1?vec2(-.100,.125):i==2?vec2(.088,.110):vec2(.262,.045); float an=i==0?.165:i==1?.035:i==2?-.085:-.265; float L=i==0?.655:i==1?.745:i==2?.690:.535; float r=i==3?.078:.094; float s=sin(an),k=cos(an); vec2 e=p-b; e=vec2(e.x*k+e.y*s,-e.x*s+e.y*k);
      float w=ss(r*1.05,r*.55,abs(e.x)); for(int j=0;j<3;j++){ float yy=(j==0?.055:j==1?L*.435:L*.722)+e.x*e.x*(j==0?-2.2:-1.4)+(n1(p*.9+float(i)*.3)-.5)*.012; c=max(c,exp(-pow((e.y-yy)/.0078,2.))*w*(j==0?.9:.85)); if(j==1)c=max(c,exp(-pow((e.y-yy-.026)/.0060,2.))*w*.55); if(j==2)c=max(c,exp(-pow((e.y-yy-.018)/.0045,2.))*w*.30); } }
    { vec2 e=p-vec2(-.505,-.175); float an=.47; float s=sin(an),k=cos(an); e=vec2(e.x*k+e.y*s,-e.x*s+e.y*k); float w=ss(.115,.055,abs(e.x)); c=max(c,exp(-pow((e.y-.012+e.x*e.x*1.4)/.0080,2.))*w*.8); c=max(c,exp(-pow((e.y-.235+e.x*e.x*1.2)/.0075,2.))*w*.75); c=max(c,exp(-pow((e.y-.258+e.x*e.x*1.2)/.005,2.))*w*.35); }
    return c; }
  float bump(vec3 p){ float c=crease(p.xy); float sk=(n1(p.xy*.55)-.5)*.010+(nf(p.yx*2.1)-.5)*.0011; return c*.0090+sk*.45; }
  void main(){ vec2 p=uv*vec2(.86,1.); vec3 ro=vec3(p.x-.05,p.y-.02,2.); vec3 rd=normalize(vec3(p*.055,-1.)); float z=0.,d=1.; bool hit=false; float mn=1e3; for(int i=0;i<72;i++){ vec3 q=ro+rd*z; d=map(q); mn=min(mn,d); if(d<.0009){hit=true;break;} z+=d*.86; if(z>3.2)break; }
    float px=1.6/float(textureSize(N,0).x); if(!hit&&mn>.010){ o=vec4(0.); return; }
    vec3 q=ro+rd*z; vec3 nn=vec3(0.),ns=vec3(0.); for(int i=0;i<4;i++){ vec3 e=vec3(i==0||i==1?1.:-1.,i==0||i==2?1.:-1.,i==0||i==3?1.:-1.); vec3 k=q+e*.0095; ns+=e*map(k); nn+=e*bump(q+e*.0022)/.0022; } ns=normalize(ns); nn=normalize(ns+(nn-ns*dot(nn,ns))*.30);
    vec3 l1=normalize(vec3(-.66,.66,.52)),l2=normalize(vec3(.8,-.25,.35)); float df=sat(dot(nn,l1)*.80+.20),d2=sat(dot(nn,l2)); float sh=1.; { float tt=.03; for(int i=0;i<18;i++){ float h=map(q+l1*tt); sh=min(sh,6.*h/tt); tt+=clamp(h,.02,.12); if(tt>1.)break; } sh=mix(.55,1.,sat(sh)); }
    float ao=0.; for(int i=1;i<=5;i++){ float h=float(i)*.036; ao+=(h-map(q+ns*h))/float(i); } ao=sat(1.-ao*4.6);
    float c=crease(q.xy); float sp=pow(sat(dot(nn,normalize(l1+vec3(0.,0.,1.)))),26.)*.16; float rim=pow(1.-sat(ns.z),2.2);
    float v=df*sh*.92+d2*.13+.07; v*=mix(.36,1.,ao); v+=sp; v*=1.-c*.30; v*=.90+.20*n1(q.xy*.5+.3); // 살의 얼룩
    float red=sat(ss(.35,.9,length((q.xy-vec2(.02,-.30))*vec2(1.,.8)))*.5+ss(.45,.8,q.y)*.6); // 손끝 · 둘레의 혈색
    float al=ss(.010,.0,mn); o=vec4(sat(v),c,rim*.75+red*.25,al); }`;
  // ------------------------------------------------------------- 호랑이 머리
  //  단위: 두 눈 사이가 약 .56, 콧등이 앞(+z)으로 나온다. 아래에서 올려다본 각도
  const TIGER = COMMON + `
  const float JAW=-.46;
  vec2 mu(vec2 a,vec2 b){return a.x<b.x?a:b;}
  float skull(vec3 p){ vec3 q=vec3(sqrt(p.x*p.x+.0004),p.y,p.z);
    float d=ell(q-vec3(0.,.33,-.10),vec3(.72,.60,.62)); // 넓은 이마
    d=smin(d,ell(q-vec3(.47,-.02,-.10),vec3(.40,.50,.42)),.16); // 볼
    d=smin(d,ell(q-vec3(.0,.05,.34),vec3(.38,.32,.34)),.14);
    d=smin(d,cap(q,vec3(0.,.52,.40),vec3(0.,.12,.86),.180,.200),.09); // 넓고 곧은 콧등
    d=smin(d,cap(q,vec3(.10,.345,.520),vec3(.52,.590,.27),.105,.112),.045); // 안으로 내리꽂힌 눈썹 뼈
    d=smax(d,-ell(rz(-.42)*(q-vec3(.300,.262,.58)),vec3(.150,.070,.13)),.05); // 깊은 눈구멍
    d=smin(d,ell(q-vec3(.37,.09,.36),vec3(.22,.13,.24)),.08); // 광대
    d=smin(d,ell(rz(-.34)*(q-vec3(.215,-.110,.73)),vec3(.265,.172,.260)),.045); // 두툼한 주둥이
    d=smin(d,ell(q-vec3(0.,-.02,.80),vec3(.12,.12,.17)),.04);
    d=smin(d,ell(q-vec3(.30,-.52,-.42),vec3(.50,.62,.34)),.14); // 목덜미 갈기
    return d; }
  vec3 ep(vec3 p){ vec3 q=vec3(abs(p.x),p.yz)-vec3(.560,.790,-.20); return ry(-.35)*(rz(.55)*q); }
  float ear(vec3 p){ vec3 q=ep(p); float d=ell(q,vec3(.165,.185,.080)); return smax(d,-ell(q-vec3(0.,-.02,.090),vec3(.112,.128,.075)),.03); }
  vec3 jp(vec3 p){ return rx(JAW)*(p-vec3(0.,-.14,.06)); }
  float jaw(vec3 p){ vec3 q=jp(vec3(sqrt(p.x*p.x+.0004),p.yz)); float d=cap(q,vec3(0.,-.200,.08),vec3(0.,-.195,.56),.215,.170); d=smin(d,ell(q-vec3(.17,-.15,.34),vec3(.13,.13,.36)),.06); d=smin(d,ell(q-vec3(0.,-.255,.66),vec3(.175,.125,.125)),.05); d=smax(d,-ell(q-vec3(0.,.03,.44),vec3(.185,.160,.36)),.03); return d; }
  float mouth(vec3 p){ return min(ell(vec3(p.x,p.y+.375,p.z-.50),vec3(.270,.215,.46)),ell(vec3(abs(p.x)-.20,p.y+.33,p.z-.42),vec3(.15,.16,.34))); }
  float fang(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,d=b-a; float h=sat(dot(q,d)/dot(d,d)); vec3 c=a+d*h; c.z+=(h*h-h)*.13; return length(p-c)-r*pow(max(1.-h,.0),.62)-.003; }
  float teeth(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); float d=fang(q,vec3(.205,-.190,.850),vec3(.198,-.570,.875),.060);
    for(int i=0;i<3;i++){ float x=.024+float(i)*.040; d=min(d,ell(q-vec3(x,-.255-.006*float(i),.920-.012*float(i)),vec3(.0190,.040,.020))); }
    vec3 j=jp(q); d=min(d,fang(j,vec3(.108,-.100,.690),vec3(.116,.085,.725),.040)); for(int i=0;i<3;i++){ float x=.019+float(i)*.031; d=min(d,ell(j-vec3(x*.72,-.080,.745-.012*float(i)),vec3(.0110,.024,.014))); }
    return d; }
  float tongue(vec3 p){ vec3 j=jp(p); j.y+=.10*j.z*j.z; float d=ell(j-vec3(0.,-.045,.42),vec3(.125,.055,.300)); return d+exp(-pow(j.x/.016,2.))*.012; }
  float nose(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); q=(q-vec3(0.,.075,.965))/1.38; float d=ell(q,vec3(.128,.066,.075)); d=smin(d,ell(q-vec3(.0,-.080,.010),vec3(.042,.062,.050)),.04); d=smin(d,ell(q-vec3(.095,-.020,-.005),vec3(.056,.048,.060)),.03); d=smax(d,-ell(q-vec3(.066,-.036,.075),vec3(.030,.022,.050)),.014); d=smax(d,-ell(q-vec3(.122,-.050,.035),vec3(.036,.011,.05)),.010); return d*1.38; }
  vec3 EC=vec3(.300,.248,.432);
  float eyeb(vec3 p){ return length(vec3(abs(p.x),p.yz)-EC)-.108; }
  float wr(vec3 p){ float x=abs(p.x); // 콧등 · 미간의 주름
    float a=ss(.46,.62,p.z)*ss(.06,.13,p.y)*ss(.46,.34,p.y)*ss(.025,.075,nose(p)); float w=a*ss(.03,.08,x)*ss(.27,.17,x)*sin((p.y+x*1.15)*58.)*.0150; w+=ss(.36,.44,p.y)*ss(.62,.50,p.y)*ss(.13,.03,x)*sin(x*78.+1.6)*.012; return w; }
  vec2 map(vec3 p){ float d=skull(p)+wr(p); d=smax(d,-mouth(p),.03); vec2 r=vec2(min(smin(d,ear(p),.05),smin(jaw(p),d,.03)),1.);
    r=mu(r,vec2(nose(p),2.)); r=mu(r,vec2(teeth(p),3.)); r=mu(r,vec2(tongue(p),4.)); r=mu(r,vec2(eyeb(p),5.)); return r; }
  float br(vec2 p,vec2 a,vec2 b,float w,float bend){ vec2 d=b-a; float L=length(d); d/=L; vec2 q=p-a; float h=dot(q,d)/L,y=dot(q,vec2(-d.y,d.x))-bend*sin(3.1416*sat(h)); float ww=w*pow(sat(1.-h),.55)*ss(-.02,.14,h); return ss(ww+.012,ww-.010,abs(y))*step(-.02,h)*step(h,1.); }
  float stripes(vec3 p){ vec2 q=vec2(abs(p.x),p.y)+(vec2(n1(p.xy*.40+.1),n1(p.yx*.40+.6))-.5)*.05; float s=0.;
    // 이마의 王
    s=max(s,br(q,vec2(-.02,.930),vec2(.33,.875),.044,.02)); s=max(s,br(q,vec2(-.02,.790),vec2(.30,.750),.046,.02)); s=max(s,br(q,vec2(-.02,.655),vec2(.23,.640),.040,.015)); s=max(s,ss(.036,.016,q.x)*ss(.565,.61,p.y)*ss(1.0,.93,p.y));
    // 이마 옆으로 흐르는 줄
    s=max(s,br(q,vec2(.66,.80),vec2(.34,.735),.044,-.03)); s=max(s,br(q,vec2(.72,.66),vec2(.33,.625),.046,-.02)); s=max(s,br(q,vec2(.74,.52),vec2(.50,.520),.040,-.02));
    // 눈꼬리 · 볼을 감싸는 굵은 줄
    s=max(s,br(q,vec2(.40,.262),vec2(.74,.400),.034,.02)); s=max(s,br(q,vec2(.90,.36),vec2(.52,.235),.056,-.05)); s=max(s,br(q,vec2(.95,.14),vec2(.54,.110),.060,-.05)); s=max(s,br(q,vec2(.95,-.08),vec2(.52,-.020),.060,-.03)); s=max(s,br(q,vec2(.90,-.30),vec2(.48,-.140),.058,.0)); s=max(s,br(q,vec2(.80,-.50),vec2(.44,-.270),.054,.03)); s=max(s,br(q,vec2(.95,-.62),vec2(.46,-.55),.06,.03)); s=max(s,br(q,vec2(.85,-.86),vec2(.36,-.76),.06,.03)); s=max(s,br(q,vec2(.62,-.66),vec2(.36,-.420),.044,.03)); 
    return s; }
  void main(){ vec2 p=uv*1.12; mat3 R=ry(-.20)*rx(.10); vec3 ro=R*vec3(p.x+.02,p.y-.02,4.2),rd=R*normalize(vec3(p*.10,-1.)); float z=2.2; vec2 d=vec2(1.); bool hit=false; for(int i=0;i<110;i++){ d=map(ro+rd*z); if(abs(d.x)<.0011){hit=true;break;} z+=d.x*.72; if(z>6.4)break; }
    if(!hit){ o=vec4(0.); return; } vec3 q=ro+rd*z; vec3 nn=vec3(0.); for(int i=0;i<4;i++){ vec3 e=vec3(i==0||i==1?1.:-1.,i==0||i==2?1.:-1.,i==0||i==3?1.:-1.); nn+=e*map(q+e*.0032).x; } nn=normalize(nn); vec3 nv=transpose(R)*nn; float x=abs(q.x); int m=int(d.y+.5); float ed=ear(q),mo=mouth(q);
    if(PASS==1){ if(m!=1||mo<.006){ o=vec4(.5,.5,0.,m==1?.75:float(m)/8.); return; }
      vec3 fd=normalize(q-vec3(q.x*.15,.16,1.00)); fd=mix(fd,vec3(sign(q.x)*.75,-.62,-.25),ss(.36,.70,x)*ss(.35,-.15,q.y)*.75); fd=mix(fd,vec3(sign(q.x)*.45*ss(.0,.3,x),1.,-.35),ss(.48,.66,q.y)*.55); fd-=nn*dot(fd,nn); fd=transpose(R)*normalize(fd);
      float L=mix(.10,.62,ss(.30,.95,length(vec3(q.x*1.05,q.y-.15,(q.z-.9)*.9)))); L=mix(L,1.,ss(.50,.80,x)*ss(.45,.10,q.y)); L=mix(L,.75,ss(-.55,-.70,q.y)*.6); L=max(L,ss(-.15,-.4,q.z)*ss(.1,-.2,q.y)); L*=mix(1.,.42,ss(.44,.56,q.y)*ss(.70,.45,x)); if(ed<.02)L=.28; o=vec4(fd.xy*.5+.5,sat(L),1./8.); return; }
    vec3 l1=normalize(vec3(-.45,.85,.50)),l2=normalize(vec3(.95,.05,.05)); float df=sat(dot(nv,l1)*.74+.26),d2=pow(sat(dot(nv,l2)),1.5); vec3 lw=R*l1; float sh=1.; { float tt=.04; for(int i=0;i<18;i++){ float h=map(q+lw*tt).x; sh=min(sh,7.*h/tt); tt+=clamp(h,.025,.14); if(tt>1.3)break; } sh=mix(.34,1.,sat(sh)); }
    float ao=0.; for(int i=1;i<=5;i++){ float h=float(i)*.050; ao+=(h-map(q+nn*h).x)/float(i); } ao=sat(1.-ao*2.9); float v=(df*sh*.92+d2*.34+.07)*mix(.26,1.,ao); vec3 a;
    if(m==1){ float wn=n1(q.xy*.7); a=mix(vec3(.36,.325,.29),vec3(.25,.22,.19),ss(.30,.95,q.y+wn*.2)); vec2 w=vec2(x,q.y); float wh=0.; wh=max(wh,ss(1.35,.55,length((rz(-.50)*vec3(w-vec2(.350,.470),0.)).xy/vec2(.165,.046)))); wh=max(wh,ss(.50,.64,q.z)*ss(.10,.0,q.y)); wh=max(wh,ss(1.25,.5,length((w-vec2(.58,-.12))/vec2(.27,.36)))); wh=max(wh,ss(-.36,-.50,q.y)*ss(-.35,-.1,q.z)); a=mix(a,vec3(.34,.31,.28),ss(-.1,-.35,q.z)*ss(-.1,-.4,q.y)); wh=max(wh,ss(1.2,.6,length((w-vec2(.34,.135))/vec2(.13,.030)))*.7); a=mix(a,vec3(.92,.885,.82),wh);
      if(ed<.012){ vec3 eq=ep(q); a=mix(vec3(.05),vec3(.60,.56,.50),ss(.130,.075,length(eq.xy))); }
      float s=stripes(q)*mix(ss(.72,.56,q.z),ss(1.,.8,q.z),ss(.45,.55,q.y)); if(nose(q)<.045&&q.z>.80)s=max(s,ss(.045,.004,nose(q))*.95); if(ed<.012)s=0.; a=mix(a,vec3(.020,.018,.017),s*.98);
      vec2 el=(rz(-.42)*vec3(w-vec2(.295,.256),0.)).xy; a=mix(a,vec3(.012),ss(1.22,.95,length(el/vec2(.172,.070)))); a=mix(a,vec3(.012),br(w,vec2(.20,.22),vec2(.125,.06),.026,.01)); a=mix(a,vec3(.03),ss(.018,.006,x)*ss(.0,-.03,q.y)*ss(.7,.8,q.z)*.85);
      for(int i=0;i<4;i++){ float yy=-.035-float(i)*.046; float dd=abs(q.y-yy-(x-.16)*.20); float sp=abs(fract((x-.10)*14.+float(i)*.5)-.5); if(q.z>.62)a=mix(a,vec3(.03),ss(.012,.005,dd)*ss(.24,.12,sp)*ss(.10,.13,x)*ss(.36,.31,x)*.85); }
      a=mix(a,vec3(.020,.012,.012),ss(.032,.010,mo)); if(mo<.006){ a=mix(vec3(.16,.022,.026),vec3(.010,.004,.005),ss(.70,.25,q.z)); } }
    else if(m==2){ a=vec3(.085,.050,.048)*(.8+.4*n1(q.xy*3.)); v+=pow(sat(dot(nv,normalize(l1+vec3(0.,0.,1.)))),30.)*2.6; }
    else if(m==3){ float gy=n1(q.xy*2.); a=mix(vec3(1.,.965,.88),vec3(.62,.50,.36),ss(-.24,-.18,q.y)*.55*step(jaw(q),.2)*step(q.y,-.1)+gy*.12); v=max(v,.24)*1.15+pow(sat(dot(nv,normalize(l1+vec3(0.,0.,1.)))),30.)*.6; }
    else if(m==4){ a=vec3(.42,.055,.060); v=v*1.05+.05+pow(sat(dot(nv,normalize(l1+vec3(0.,0.,1.)))),20.)*.5; }
    else { vec3 ec=vec3(sign(q.x)*EC.x,EC.yz); vec3 g=normalize(q-ec); vec3 lk=normalize(vec3(-.16,-.02,1.)); float an=acos(sat(dot(g,lk))); float ir=ss(.70,.62,an); a=mix(vec3(.05,.02,.02),mix(vec3(.98,.80,.40),vec3(.42,.13,.02),ss(.14,.62,an)+(n1(vec2(atan(g.y,g.x)*.8,an*.3))-.5)*.4),ir); a=mix(a,vec3(.004),ss(.215,.170,an)); v=.95; vec2 el=(rz(-.42)*vec3(vec2(x,q.y)-vec2(.295,.256),0.)).xy; float lid=.026-.030*ss(.05,-.12,el.x); a*=mix(1.,.03,ss(lid-.012,lid+.012,el.y))*mix(1.,.35,ss(-.030,-.060,el.y)); v+=ss(.10,.05,length(g-normalize(vec3(-.30,.12,1.))))*2.; }
    if(m==1){ v*=1.-.45*ss(.10,.02,abs(q.y-.365-(x-.25)*.45))*ss(.55,.40,x)*ss(.04,.12,x); v*=mix(1.,.40,ss(-.10,-.36,q.z)*ss(.05,-.35,q.y)*ss(.75,.30,x)); v*=mix(1.,.72,ss(.55,1.0,x)); v*=mix(1.,.45,ss(-.62,-1.10,q.y)); } vec3 col=clamp(a*v*1.18,0.,1.); col=mix(col,col*col*(3.-2.*col),.45); o=vec4(sqrt(clamp(col,0.,1.)),1.); }`;

  const V = G.vfx, SRC = { palm: PALM, tiger: TIGER };
  const NEED = { peng: 'tiger', shaolin: 'palm', gwisu: 'palm', heukmak: 'palm' }; // 이 문파가 나오는 판에서만 만든다
  const A = G.vfxart = {
    tx: {}, job: {}, pg: {},
    // 셰이더 준비 (컴파일은 뒤에서 돌게 두고 끝났는지 묻는다)
    prog(k) {
      const gl = V.gl; let p = this.pg[k];
      if (!p) {
        const mk = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); return x; }; p = this.pg[k] = gl.createProgram();
        gl.attachShader(p, mk(gl.VERTEX_SHADER, `#version 300 es
  layout(location=0) in vec2 c; out vec2 uv; void main(){ uv=c; gl_Position=vec4(c,0.,1.); }`)); p.fs = mk(gl.FRAGMENT_SHADER, SRC[k]); gl.attachShader(p, p.fs); gl.linkProgram(p);
        p.ext = gl.getExtension('KHR_parallel_shader_compile');
      }
      return p;
    },
    compiled(k) { const p = this.prog(k); return !p.ext || V.gl.getProgramParameter(p, p.ext.COMPLETION_STATUS_KHR); },
    // 한 번 돌려 픽셀을 돌려받는다 (위에서 아래 순서)
    run(k, w, h, pass) {
      const gl = V.gl, p = this.prog(k); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ': ' + (gl.getShaderInfoLog(p.fs) || gl.getProgramInfoLog(p)));
      const ow = V.cv.width, oh = V.cv.height; V.size(w, h); gl.viewport(0, 0, w, h); gl.useProgram(p); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, V.ntex);
      gl.uniform1i(gl.getUniformLocation(p, 'N'), 0); gl.uniform1i(gl.getUniformLocation(p, 'PASS'), pass);
      gl.bindVertexArray(V.vao); for (let i = 1; i < 8; i++) gl.disableVertexAttribArray(i);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let i = 1; i < 8; i++) gl.enableVertexAttribArray(i); gl.enable(gl.BLEND); V.size(ow, oh);
      const out = new Uint8ClampedArray(w * h * 4), row = w * 4; for (let y = 0; y < h; y++) out.set(px.subarray((h - 1 - y) * row, (h - y) * row), y * row); return out;
    },
    // 그림 하나를 이펙트 셰이더가 읽을 텍스처로 올린다
    put(k, src, w, h) {
      const gl = V.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t);
      if (src.getContext) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(src.buffer));
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0); this.tx[k] = t;
    },
    *palm() { const w = V.soft ? 400 : 860, h = Math.round(w / 0.86), d = this.run('palm', w, h, 0); this.put('palm', d, w, h); this.rawPalm = [d, w, h]; },
    *tiger() {
      const w = V.soft ? 480 : 900, u = w / 720, col = this.run('tiger', w, w, 0); yield; const dat = this.run('tiger', w, w, 1); yield;
      const c = this.cvT = G.makeCanvas(w, w), x = c.getContext('2d', { willReadFrequently: true }), b = G.makeCanvas(w, w), bx = b.getContext('2d');
      let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      bx.putImageData(new ImageData(col.slice(), w, w), 0, 0); x.drawImage(b, 0, 0);
      // 털 심기: 바깥(긴 갈기)부터 안쪽(짧은 얼굴 털)으로 겹쳐 간다
      const list = [], N = V.soft ? 22000 : 62000;
      for (let i = 0; i < N * 3 && list.length < N; i++) { const px = rnd() * w | 0, py = rnd() * w | 0, o = (py * w + px) * 4, L = dat[o + 2] / 255; if (L < 0.02 || col[o + 3] < 200) continue; list.push([px, py, o, L + rnd() * 0.24]); }
      list.sort((p, q) => q[3] - p[3]); x.lineCap = 'round'; yield; let cnt = 0;
      for (const [px, py, o] of list) {
        if (++cnt % 700 === 0) yield;
        const L = dat[o + 2] / 255; let dx = dat[o] / 127.5 - 1, dy = 1 - dat[o + 1] / 127.5; const m = Math.hypot(dx, dy); if (m < 0.03) continue; const jt = (rnd() - 0.5) * 0.42, cs = Math.cos(jt), sn = Math.sin(jt); [dx, dy] = [(dx * cs - dy * sn) / m, (dx * sn + dy * cs) / m];
        const len = (5 + (L * 26 + L * L * L * 52) * (0.5 + rnd() * 0.8)) * u * (0.45 + 0.55 * Math.min(1, m * 1.4)), g = 0.82 + rnd() * 0.36, bend = (rnd() - 0.5) * len * 0.35 + len * 0.12 * L;
        x.strokeStyle = `rgba(${Math.min(255, col[o] * g + 5 | 0)},${Math.min(255, col[o + 1] * g + 4 | 0)},${Math.min(255, col[o + 2] * g + 4 | 0)},${(0.62 + rnd() * 0.3).toFixed(2)})`; x.lineWidth = (0.55 + L * 1.1 * rnd()) * u;
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + dx * len * 0.55 - dy * bend, py + dy * len * 0.55 + dx * bend, px + dx * len, py + dy * len + L * len * 0.10); x.stroke();
      }
      yield;
      // 털이 없는 곳(눈 · 코 · 이빨 · 혀)은 또렷하게 다시 얹는다. 가장자리는 이웃과 섞어 매끄럽게
      const hd = col.slice(), is = (i) => dat[i + 3] > 48 ? 1 : 0; for (let y = 1; y < w - 1; y++) for (let i = (y * w + 1) * 4, e = i + (w - 2) * 4; i < e; i += 4) hd[i + 3] = is(i) ? 255 * (is(i) * 4 + is(i - 4) + is(i + 4) + is(i - w * 4) + is(i + w * 4)) / 8 : 0;
      bx.clearRect(0, 0, w, w); bx.putImageData(new ImageData(hd, w, w), 0, 0); x.drawImage(b, 0, 0);
      // 수염: 먹 그림자 위에 흰 줄
      for (const [ox, oy, dir] of [[330, 362, -1], [492, 360, 1]]) for (let i = 0; i < 6; i++) {
        const sx = (ox + dir * i * 5) * u, sy = (oy - 16 + i * 9) * u, L = (180 + 30 * rnd()) * u, ex = sx + dir * L, ey = sy + (-46 + i * 26 + rnd() * 14) * u, mx = sx + dir * L * 0.5, my = (sy + ey) / 2 - (26 - i * 3) * u;
        for (const [off, cl, wd] of [[1.6, 'rgba(12,9,8,0.55)', 2.4], [0, 'rgba(250,246,234,0.92)', 1.7]]) for (let k = 0; k < 14; k++) { const P = (q) => [(1 - q) * (1 - q) * sx + 2 * q * (1 - q) * mx + q * q * ex, (1 - q) * (1 - q) * sy + 2 * q * (1 - q) * my + q * q * ey + off * u], a = k / 14, [x1, y1] = P(a), [x2, y2] = P((k + 1.2) / 14); x.strokeStyle = cl; x.lineWidth = wd * (1 - a * 0.8) * u; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); }
      }
      // 목 아래는 먹이 번지듯 사라진다
      x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { const X = rnd() * w, Y = (640 + rnd() * 90) * u - Math.abs(X / w - 0.5) * 120 * u, R = (26 + rnd() * 46) * u, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); }
      x.globalCompositeOperation = 'source-over'; yield; this.put('tiger', c);
    },
    // 조금씩 나눠 만든다 (한 번에 6밀리초쯤). 다 되기 전에 쓰이면 그 조각은 그리지 않는다
    warm(k) {
      if (!V.gl || !V.vao || this.tx[k] || this.job[k]) return; const gen = V.tx0;
      const step = () => {
        if (V.gl.isContextLost() || V.tx0 !== gen) { delete this.job[k]; return; }
        try { if (!this.compiled(k)) { setTimeout(step, 30); return; } const it = this.job[k].it || (this.job[k].it = this[k]()), end = performance.now() + 6; let d; do d = it.next().done; while (!d && performance.now() < end); if (d) delete this.job[k]; else setTimeout(step, 4); }
        catch (e) { console.warn('입체 그림을 만들지 못함', e); }
      };
      this.job[k] = {}; setTimeout(step, 0);
    },
    need(sect) { const k = NEED[sect.key] || NEED[{ paeng: 'peng', sorim: 'shaolin' }[sect.sprite] || sect.sprite]; if (k) this.warm(k); },
    reset() { this.tx = {}; this.job = {}; this.pg = {}; },
  };
})(window.G);
