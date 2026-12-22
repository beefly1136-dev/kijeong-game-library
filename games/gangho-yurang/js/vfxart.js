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
  const float A0=.235,A1=.055,A2=-.120,A3=-.340;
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
    float f=finger(p,vec3(-.285,.085,.0),A0,.655,.092,-.20); f=min(f,finger(p,vec3(-.100,.125,.0),A1,.745,.096,-.15)); f=min(f,finger(p,vec3(.088,.110,.0),A2,.690,.092,-.19)); f=min(f,finger(p,vec3(.262,.045,.0),A3,.535,.078,-.26));
    float d=smin(pm,f,.045);
    vec3 a=vec3(-.300,-.46,.05),b=vec3(-.505,-.175,.10),c=vec3(-.625,.055,.095),e=vec3(-.675,.215,.075); float th=cap(p,a,b,.150,.112); th=smin(th,cap(p,b,c,.106,.094),.035); th=smin(th,cap(p,c,e,.094,.070),.03); th=smin(th,ell(rz(-.28)*(p-vec3(-.640,.110,.135)),vec3(.078,.130,.070)),.03);
    d=smin(d,th,.055); d=smin(d,cap(p,vec3(.0,-.60,-.10),vec3(.02,-.72,-.95),.215,.24),.12); return d; }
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
    for(int i=0;i<4;i++){ vec2 b=i==0?vec2(-.285,.085):i==1?vec2(-.100,.125):i==2?vec2(.088,.110):vec2(.262,.045); float an=i==0?A0:i==1?A1:i==2?A2:A3; float L=i==0?.655:i==1?.745:i==2?.690:.535; float r=i==3?.078:.094; float s=sin(an),k=cos(an); vec2 e=p-b; e=vec2(e.x*k+e.y*s,-e.x*s+e.y*k);
      float w=ss(r*1.05,r*.55,abs(e.x)); for(int j=0;j<3;j++){ float yy=(j==0?.055:j==1?L*.435:L*.722)+e.x*e.x*(j==0?-2.2:-1.4)+(n1(p*.9+float(i)*.3)-.5)*.012; c=max(c,exp(-pow((e.y-yy)/.0078,2.))*w*(j==0?.62:.72)); if(j==1)c=max(c,exp(-pow((e.y-yy-.026)/.0060,2.))*w*.22); if(j==2)c=max(c,exp(-pow((e.y-yy-.018)/.0045,2.))*w*.12); } }
    { vec2 e=p-vec2(-.505,-.175); float an=.47; float s=sin(an),k=cos(an); e=vec2(e.x*k+e.y*s,-e.x*s+e.y*k); float w=ss(.115,.055,abs(e.x)); c=max(c,exp(-pow((e.y-.012+e.x*e.x*1.4)/.0080,2.))*w*.8); c=max(c,exp(-pow((e.y-.235+e.x*e.x*1.2)/.0075,2.))*w*.75); c=max(c,exp(-pow((e.y-.258+e.x*e.x*1.2)/.005,2.))*w*.35); }
    return c; }
  float bump(vec3 p){ float c=crease(p.xy); float sk=(n1(p.xy*.55)-.5)*.010+(nf(p.yx*2.1)-.5)*.0011; return c*.0090+sk*.45; }
  // 손톱: 손끝에서 이어지는 뾰족한 뿔 (천마수)
  float claws(vec3 p){ float d=1e3; for(int i=0;i<4;i++){ vec3 b=i==0?vec3(-.285,.085,.0):i==1?vec3(-.100,.125,.0):i==2?vec3(.088,.110,.0):vec3(.262,.045,.0); float an=i==0?A0:i==1?A1:i==2?A2:A3; float L=i==0?.655:i==1?.745:i==2?.690:.535; vec3 dr=vec3(-sin(an),cos(an),0.); vec3 a=b+dr*(L-.085)+vec3(0.,0.,.075); vec3 q=p-a; float h=sat(dot(q,dr)/.30); vec3 c=dr*.30*h+vec3(0.,0.,.13*h*h); d=min(d,length(q-c)-.062*pow(1.-h,.75)); }
    { vec3 dr=normalize(vec3(-.30,.95,0.)); vec3 q=p-vec3(-.685,.235,.10); float h=sat(dot(q,dr)/.24); d=min(d,length(q-dr*.24*h-vec3(0.,0.,.09*h*h))-.052*pow(1.-h,.75)); } return d; }
  uniform float CL;
  float mapc(vec3 p){ float d=map(p); return CL>.5?min(d,claws(p)):d; }
  void main(){ vec2 p=uv*vec2(.86,1.)*(CL>.5?1.26:1.02)+vec2(-.035,CL>.5?.38:.25); mat3 R=rx(-.80)*rz(.06); vec3 ct=vec3(-.05,-.12,.0); vec3 ro=R*vec3(0.,0.,2.2)+ct,rd=R*normalize(vec3(p,-2.02)); float z=.8,d=1.; bool hit=false; for(int i=0;i<90;i++){ d=mapc(ro+rd*z); if(d<.0009){hit=true;break;} z+=d*.84; if(z>4.4)break; }
    if(!hit){ o=vec4(0.); return; }
    vec3 q=ro+rd*z; vec3 ns=vec3(0.); for(int i=0;i<4;i++){ vec3 e=vec3(i==0||i==1?1.:-1.,i==0||i==2?1.:-1.,i==0||i==3?1.:-1.); ns+=e*mapc(q+e*.0075); } ns=normalize(ns); vec3 nv=transpose(R)*ns; bool cl=CL>.5&&claws(q)<map(q);
    if(PASS==1){ o=vec4(nv.xy*.5+.5,sat((z-.9)/2.2),1.); return; }
    vec3 l1=normalize(vec3(-.50,.80,.42)); vec3 lw=R*l1; float df=sat(dot(nv,l1)*.62+.62); float sh=1.; { float tt=.03; for(int i=0;i<18;i++){ float h=mapc(q+lw*tt); sh=min(sh,5.*h/tt); tt+=clamp(h,.02,.12); if(tt>1.)break; } sh=mix(.45,1.,sat(sh)); }
    float ao=0.; for(int i=1;i<=5;i++){ float h=float(i)*.036; ao+=(h-mapc(q+ns*h))/float(i); } ao=sat(1.-ao*4.4); float v=df*sh*mix(.30,1.,ao); float c=cl||ns.z<.1?0.:crease(q.xy)*ss(.1,.45,ns.z); if(cl)v*=.22; v=pow(v,.80)*1.06; o=vec4(sat(v),c,cl?1.:0.,1.); }`;
  // ------------------------------------------------------------- 호랑이 머리 (포효)
  //  실제 비율: 눈은 작고 가늘게, 콧등은 길고 넓게, 턱은 크게 벌어진다. 비스듬히 본 각도
  const TIGER = COMMON + `
  const float JAW=-.66;
  vec2 mu(vec2 a,vec2 b){return a.x<b.x?a:b;}
  vec3 mr(vec3 p){return vec3(sqrt(p.x*p.x+.0004),p.y,p.z);}
  vec3 EC=vec3(.262,.300,.520);
  vec3 ef(vec3 p){ vec3 q=vec3(abs(p.x),p.yz)-EC; return ry(-.30)*(rz(-.44)*q); }
  float skull(vec3 p){ vec3 q=mr(p);
    float d=ell(q-vec3(0.,.30,-.14),vec3(.60,.50,.60));
    d=smin(d,ell(q-vec3(.40,.06,.02),vec3(.29,.30,.42)),.14); // 광대에서 귀 밑까지
    d=smin(d,ell(q-vec3(.44,-.26,-.22),vec3(.30,.42,.34)),.16); // 볼 갈기
    d=smin(d,ell(q-vec3(.32,-.62,-.44),vec3(.42,.52,.30)),.16); // 목덜미
    d=smin(d,cap(q,vec3(.060,.44,.44),vec3(.075,-.045,.930),.130,.128),.09); // 길고 넓은 콧등
    d=smin(d,ell(q-vec3(.0,-.02,.46),vec3(.30,.26,.36)),.10);
    d=smin(d,cap(q,vec3(.095,.385,.545),vec3(.400,.500,.300),.085,.100),.11); // 눈썹 뼈
    d=smin(d,cap(q,vec3(.170,.190,.540),vec3(.42,.150,.330),.070,.100),.11); // 눈 밑
    d=smax(d,-ell(ef(p)-vec3(.0,.0,.05),vec3(.106,.048,.130)),.022); // 눈구멍
    d=smin(d,ell(rz(-.42)*(q-vec3(.175,-.235,.840)),vec3(.205,.140,.250)),.095); // 윗입술 (으르렁대며 들렸다)
    d=smin(d,ell(q-vec3(.0,-.17,.90),vec3(.10,.10,.14)),.04);
    return d; }
  vec3 ep(vec3 p){ vec3 q=vec3(abs(p.x),p.yz)-vec3(.560,.600,-.30); return ry(-.75)*(rz(.95)*q); }
  float ear(vec3 p){ vec3 q=ep(p); float d=ell(q,vec3(.150,.185,.075)); return smax(d,-ell(q-vec3(0.,-.02,.085),vec3(.105,.135,.075)),.025); }
  vec3 jp(vec3 p){ return rx(JAW)*(p-vec3(0.,-.235,.02)); }
  float jaw(vec3 p){ vec3 q=jp(mr(p)); float d=cap(q,vec3(.10,-.150,.06),vec3(.055,-.150,.66),.190,.135); d=smin(d,ell(q-vec3(.0,-.175,.72),vec3(.150,.120,.125)),.05); d=smin(d,cap(q,vec3(.24,-.04,.02),vec3(.145,-.075,.60),.085,.055),.05); d=smax(d,-ell(q-vec3(0.,.04,.40),vec3(.170,.150,.43)),.03); return d; }
  float mouth(vec3 p){ vec3 q=mr(p); float d=ell(q-vec3(0.,-.47,.40),vec3(.200,.215,.50)); d=min(d,ell(q-vec3(.17,-.43,.34),vec3(.150,.185,.36))); return d; }
  float fang(vec3 p,vec3 a,vec3 b,float r,float cv){ vec3 q=p-a,d=b-a; float h=sat(dot(q,d)/dot(d,d)); vec3 c=a+d*h; c.z+=(h*h-h)*cv; return length((p-c)*vec3(1.12,1.,.92))-r*pow(max(1.-h,.0),.60)-.003; }
  float teeth(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); float d=fang(q,vec3(.172,-.290,.880),vec3(.162,-.615,.845),.054,.15);
    for(int i=0;i<3;i++){ float x=.021+float(i)*.037; d=min(d,ell(q-vec3(x,-.318-.004*float(i),.965-.016*float(i)),vec3(.0175,.034,.018))); }
    vec3 j=jp(q); d=min(d,fang(j,vec3(.118,-.080,.745),vec3(.122,.205,.795),.048,.10)); for(int i=0;i<3;i++){ float x=.015+float(i)*.026; d=min(d,ell(j-vec3(x,-.052,.800-.012*float(i)),vec3(.0125,.026,.014))); }
    for(int i=0;i<3;i++){ float zz=.60-float(i)*.135,s=1.-abs(float(i)-1.)*.25; d=min(d,ell(q-vec3(.188,-.330,zz),vec3(.028,.075*s,.060))); d=min(d,ell(j-vec3(.150,-.010,zz-.06),vec3(.026,.078*s,.058))); } return d; }
  float tongue(vec3 p){ vec3 j=jp(p); j.y+=.22*(j.z-.40)*(j.z-.40)-.02; float d=ell(j-vec3(0.,-.040,.42),vec3(.112,.045,.330)); return d+exp(-pow(j.x/.016,2.))*.012; }
  float nose(vec3 p){ vec3 q=vec3(abs(p.x),p.yz)-vec3(0.,-.070,1.020); float d=ell(q-vec3(0.,.0,-.02),vec3(.135,.058,.075)); d=smin(d,ell(q-vec3(.095,-.018,-.030),vec3(.060,.050,.065)),.03); d=smin(d,ell(q-vec3(.0,-.072,-.010),vec3(.038,.070,.050)),.035); d=smax(d,-ell(q-vec3(.064,-.026,.045),vec3(.032,.023,.055)),.012); d=smax(d,-cap(q,vec3(.088,-.034,.040),vec3(.150,-.030,.0),.010,.012),.010); return d; }
  float eyeb(vec3 p){ return max(length(vec3(abs(p.x),p.yz)-EC+vec3(0.,0.,.050))-.100,(length(ef(p).xy/vec2(.112,.050))-1.)*.045); }
  float wr(vec3 p){ float x=abs(p.x); // 콧등과 볼에 깊게 잡힌 주름
    float a=ss(.50,.66,p.z)*ss(-.12,-.02,p.y)*ss(.34,.20,p.y)*ss(.02,.08,nose(p))*ss(.03,.09,x)*ss(.40,.24,x); float ph=(p.y*1.05+x*.95)*50.+sin(x*17.)*.5; float w=-a*pow(.5+.5*sin(ph),2.5)*.0145; // 으르렁 주름: 골이 깊고 마루가 넓다
    w+=-ss(.38,.46,p.y)*ss(.64,.52,p.y)*ss(.12,.05,x)*ss(.2,.4,p.z)*pow(.5+.5*sin(x*62.),2.)*.012;
    float b=ss(.22,.30,x)*ss(.52,.40,x)*ss(.10,.0,p.y)*ss(-.30,-.18,p.y)*ss(.15,.35,p.z); w+=-b*pow(.5+.5*sin((x*1.2-p.y*.30)*46.),2.)*.012; return w; }
  vec2 map(vec3 p){ float d=skull(p)+wr(p); d=smax(d,-mouth(p),.03); vec2 r=vec2(min(smin(d,ear(p),.05),smin(jaw(p),d,.035)),1.);
    r=mu(r,vec2(nose(p),2.)); r=mu(r,vec2(teeth(p),3.)); r=mu(r,vec2(tongue(p),4.)); r=mu(r,vec2(eyeb(p),5.)); return r; }
  float br(vec2 p,vec2 a,vec2 b,float w,float bend){ vec2 d=b-a; float L=length(d); d/=L; vec2 q=p-a; float h=dot(q,d)/L,y=dot(q,vec2(-d.y,d.x))-bend*sin(3.1416*sat(h)); float ww=w*pow(sat(1.-h),.6)*ss(-.02,.18,h); return ss(ww+.010,ww-.008,abs(y))*step(-.02,h)*step(h,1.); }
  float stripes(vec3 p){ vec2 q=vec2(abs(p.x),p.y)+(vec2(n1(p.xy*.38+.1),n1(p.yx*.38+.6))-.5)*.075; float side=n1(vec2(step(0.,p.x)*.5+.2,.3)); q.y+=(side-.5)*.06; float s=0.;
    s=max(s,br(q,vec2(.035,.80),vec2(.30,.735),.026,.03)); s=max(s,br(q,vec2(.030,.715),vec2(.25,.655),.024,.025)); s=max(s,br(q,vec2(.030,.635),vec2(.19,.585),.020,.02)); // 이마
    s=max(s,br(q,vec2(.022,.90),vec2(.018,.52),.018,.0)); s=max(s,br(q,vec2(.115,.565),vec2(.075,.43),.016,.0));
    s=max(s,br(q,vec2(.44,.79),vec2(.20,.60),.024,-.03)); s=max(s,br(q,vec2(.56,.68),vec2(.27,.60),.026,-.02)); s=max(s,br(q,vec2(.62,.55),vec2(.42,.560),.022,-.02));
    s=max(s,br(q,vec2(.36,.335),vec2(.68,.500),.030,.02)); s=max(s,br(q,vec2(.70,.36),vec2(.44,.270),.030,-.03)); // 눈꼬리
    s=max(s,br(q,vec2(.82,.26),vec2(.46,.130),.036,-.05)); s=max(s,br(q,vec2(.84,.10),vec2(.50,.020),.034,-.05)); s=max(s,br(q,vec2(.86,-.06),vec2(.47,-.100),.040,-.04)); s=max(s,br(q,vec2(.86,-.24),vec2(.50,-.220),.034,-.01)); s=max(s,br(q,vec2(.84,-.42),vec2(.46,-.330),.040,.01)); s=max(s,br(q,vec2(.78,-.62),vec2(.44,-.500),.038,.03)); s=max(s,br(q,vec2(.76,-.84),vec2(.36,-.680),.046,.04)); s=max(s,br(q,vec2(.66,-1.04),vec2(.28,-.900),.046,.03));
    return s; }
  void main(){ vec2 p=uv*.98; p.x-=.088; p.y-=.177; mat3 R=ry(-.46)*rx(.04); vec3 ct=vec3(.02,-.03,.25); vec3 ro=R*vec3(0.,0.,3.7)+ct,rd=R*normalize(vec3(p.x,p.y,-3.45)); float z=2.0; vec2 d=vec2(1.); bool hit=false; for(int i=0;i<130;i++){ d=map(ro+rd*z); if(abs(d.x)<.0010){hit=true;break;} z+=d.x*.68; if(z>5.4)break; }
    if(!hit){ o=vec4(0.); return; } vec3 q=ro+rd*z; vec3 nn=vec3(0.); for(int i=0;i<4;i++){ vec3 e=vec3(i==0||i==1?1.:-1.,i==0||i==2?1.:-1.,i==0||i==3?1.:-1.); nn+=e*map(q+e*.0032).x; } nn=normalize(nn); vec3 nv=transpose(R)*nn; float x=abs(q.x); int m=int(d.y+.5); float ed=ear(q),mo=mouth(q),nd=nose(q); vec3 jq=jp(q); float jd=jaw(q),sk=skull(q);
    bool isJ=jd<sk; float inM=isJ?ss(.02,-.01,ell(mr(jq)-vec3(0.,.04,.40),vec3(.170,.150,.43))-.012):ss(.012,.0,mo); // 입 안
    if(PASS==1){ if(m!=1||inM>.5||(m==1&&length(ef(q)/vec3(.112,.052,.2))<.95&&q.z>.42)){ o=vec4(.5,.5,0.,m==1?.75:float(m)/8.); return; }
      vec3 fd=normalize(vec3(q.x*.55,.10+(q.y+.05)*.9,-.75)); fd=mix(fd,vec3(sign(q.x)*.80,-.50,-.35),ss(.34,.62,x)*ss(.30,-.10,q.y)*.85); fd=mix(fd,vec3(sign(q.x)*.30,-.25,-.9),ss(.72,.86,q.z)); if(isJ)fd=vec3(sign(q.x)*.35,-.75,-.45); fd-=nn*dot(fd,nn); fd=transpose(R)*normalize(fd);
      float L=mix(.05,.26,ss(.25,.85,length(vec3(q.x,q.y-.05,(q.z-.9)*.8)))); L=mix(L,1.,ss(.40,.66,x)*ss(.28,-.10,q.y)); L=mix(L,.80,ss(-.35,-.75,q.y)*ss(.45,.1,q.z)); if(isJ)L=mix(.20,.55,ss(.72,.30,jq.z)); if(ed<.02)L=ep(q).z>.02?.42:.20; o=vec4(fd.xy*.5+.5,sat(L),1./8.); return; }
    vec3 l1=normalize(vec3(-.30,.92,.42)),l2=normalize(vec3(.96,.0,-.10)); float df=sat(dot(nv,l1)*.78+.22),d2=pow(sat(dot(nv,l2)),1.6); vec3 lw=R*l1; float sh=1.; { float tt=.05; for(int i=0;i<24;i++){ float h=map(q+nn*.015+lw*tt).x; sh=min(sh,3.2*h/tt); tt+=clamp(h*.7,.020,.10); if(tt>1.2)break; } sh=sat(sh); sh=mix(.42,1.,sh*sh*(3.-2.*sh)); }
    float ao=0.; for(int i=1;i<=5;i++){ float h=float(i)*.045; ao+=(h-map(q+nn*h).x)/float(i); } ao=sat(1.-ao*3.1); float v=(df*sh*.98+d2*.38+.075)*mix(.22,1.,ao); vec3 a; vec3 hv=normalize(l1+vec3(0.,0.,1.));
    vec3 ee=ef(q); vec2 w=vec2(x,q.y);
    if(m==1){ float wn=n1(q.xy*.7),w2=n1(q.yx*1.3+.3); a=mix(vec3(.62,.300,.095),vec3(.44,.190,.060),ss(.25,.85,q.y+wn*.25)); a*=.86+.28*w2; // 황갈색 바탕
      float wh=0.; wh=max(wh,ss(1.25,.55,length((rz(-.42)*vec3(w-vec2(.300,.462),0.)).xy/vec2(.135,.052)))); wh=max(wh,ss(1.2,.55,length((w-vec2(.300,.178))/vec2(.140,.040)))*.92); wh=max(wh,ss(.60,.74,q.z)*ss(-.03,-.12,q.y+.10*ss(.12,.0,x))); wh=max(wh,ss(1.25,.5,length((w-vec2(.55,-.24))/vec2(.26,.34)))*.95); wh=max(wh,ss(-.42,-.60,q.y)*.9); wh*=1.-.80*ss(.60,.78,x)*ss(-.75,-.5,q.y); if(isJ)wh=1.; a=mix(a,vec3(.90,.850,.765),wh);
      if(ed<.012){ vec3 eq=ep(q); a=mix(vec3(.030),vec3(.58,.50,.42),ss(.125,.070,length(eq.xy*vec2(1.,.85)))*step(0.,eq.z+.03)); }
      float s=stripes(q)*mix(ss(.66,.50,q.z),1.,ss(.38,.46,q.y)); if(ed<.012||isJ)s=0.; a=mix(a,vec3(.014,.011,.010),s*.98);
      float el=length(ee.xy/vec2(.120,.054)); a=mix(a,vec3(.010),ss(1.14,.94,el)*step(.40,q.z)); a=mix(a,vec3(.010),br(w,vec2(.165,.245),vec2(.105,.040),.020,.008)*step(.5,q.z)); // 눈 둘레 · 눈물선
      a=mix(a,vec3(.02),ss(.016,.005,x)*ss(-.10,-.14,q.y)*ss(.8,.9,q.z)*step(.0,-float(isJ)+.5));
      if(!isJ&&q.z>.66)for(int i=0;i<4;i++){ float yy=-.175-float(i)*.040; float dd=abs(q.y-yy-(x-.16)*.30); float sp=abs(fract((x-.10)*15.+float(i)*.5)-.5); a=mix(a,vec3(.020),ss(.011,.004,dd)*ss(.22,.10,sp)*ss(.10,.13,x)*ss(.34,.29,x)*.9); }
      if(nd<.050&&q.z>.80)a=mix(a,vec3(.03,.018,.015),ss(.045,.006,nd));
      float lip=isJ?ss(.050,.012,abs(ell(mr(jq)-vec3(0.,.04,.40),vec3(.170,.150,.43)))):ss(.050,.016,mo); a=mix(a,vec3(.022,.014,.014),max(lip,ss(.030,.008,abs(jd-sk))*ss(.16,.05,mo))); // 검은 입술
      if(inM>.5){ float rg=.7+.3*sin(q.z*70.+x*12.); a=isJ?vec3(.40,.095,.085):mix(vec3(.46,.150,.125)*rg,vec3(.055,.008,.008),ss(.62,.20,q.z)); v=v*1.15+.02+pow(sat(dot(nv,hv)),24.)*.35; } }
    else if(m==2){ float rim=ss(.0,.05,abs(x-.0)-.115); a=mix(vec3(.43,.185,.150),vec3(.09,.040,.035),max(rim*.7,ss(-.085,-.11,q.y)*.5))*(.75+.5*n1(q.xy*3.)); a=mix(a,vec3(.012),ss(.045,.020,length((vec3(x,q.yz)-vec3(.068,-.098,1.060))*vec3(1.,1.3,.6)))); v=v*1.05+pow(sat(dot(nv,hv)),22.)*.55; }
    else if(m==3){ float gy=n1(q.xy*2.); float up=ss(-.40,-.30,q.y),lo=ss(-.02,-.09,jq.y); float rt=isJ||jq.y<.24&&q.y<-.45?lo:up; a=mix(vec3(.93,.875,.76),vec3(.52,.36,.21),rt*.75+gy*.14); v=max(v,.12)*1.18+pow(sat(dot(nv,hv)),34.)*.55; }
    else if(m==4){ a=vec3(.52,.135,.125)*(.8+.4*nf(q.xz*2.)); v=v*1.1+.04+pow(sat(dot(nv,hv)),18.)*.40; }
    else { vec3 c=vec3(sign(q.x)*EC.x,EC.y,EC.z-.050); vec3 g=normalize(q-c); vec3 lk=normalize(vec3(-.40,-.03,1.)); float an=acos(sat(dot(g,lk))); vec3 iris=mix(vec3(.92,.70,.22),vec3(.50,.27,.05),ss(.22,.80,an)); iris*=.82+.45*(n1(vec2(atan(g.y,g.x)*.9,an*.25))-.35); a=mix(vec3(.10,.05,.03),iris,ss(.98,.90,an)); a=mix(a,vec3(.02,.01,.0),ss(.70,.88,an)); a=mix(a,vec3(.002),ss(.165,.130,an));
      float X=ee.x/.098; float top=.021*(1.-X*X)+.010*X-.003,bot=-.037*(1.-X*X*.9)+.004; float op=ss(-.003,.006,top-ee.y)*ss(-.003,.006,ee.y-bot); v=.92*mix(.35,1.,ss(.0,.035,top-ee.y)); v+=ss(.085,.045,length(g-normalize(vec3(-.52,.20,1.))))*1.8*op; a=mix(vec3(.010),a,op); v=mix(.6,v,op); }
    if(m==1){ v*=1.-.68*ss(.080,.02,abs(q.y-.368-(x-.22)*.46))*ss(.46,.34,x)*ss(.05,.12,x)*ss(.25,.48,q.z); v*=mix(1.,.36,ss(-.12,-.42,q.z)*ss(-.05,-.50,q.y)*ss(.80,.30,x)); v*=mix(1.,.45,ss(-.72,-1.15,q.y)*(isJ?0.:1.)); }
    vec3 col=clamp(a*v*1.30,0.,1.); col=mix(col,col*col*(3.-2.*col),.30); o=vec4(sqrt(clamp(col,0.,1.)),1.); }`;

  const V = G.vfx, SRC = { palm: PALM, tiger: TIGER };
  const NEED = { peng: 'tiger', shaolin: 'palm', gwisu: 'palmc', heukmak: 'palmc' }; // 이 문파가 나오는 판에서만 만든다
  const A = G.vfxart = {
    tx: {}, job: {}, pg: {}, has: (k) => k === 'tiger' || k === 'palm' || k === 'palmc',
    // 셰이더 준비 (컴파일은 뒤에서 돌게 두고 끝났는지 묻는다)
    prog(k) {
      if (k === 'palmc') k = 'palm';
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
    run(k, w, h, pass, claw = 0) {
      const gl = V.gl, p = this.prog(k); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ': ' + (gl.getShaderInfoLog(p.fs) || gl.getProgramInfoLog(p)));
      const ow = V.cv.width, oh = V.cv.height; V.size(w, h); gl.viewport(0, 0, w, h); gl.useProgram(p); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, V.ntex);
      gl.uniform1i(gl.getUniformLocation(p, 'N'), 0); gl.uniform1i(gl.getUniformLocation(p, 'PASS'), pass); gl.uniform1f(gl.getUniformLocation(p, 'CL'), claw);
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
    *palm() { yield* this.hand('palm', 0); },
    *palmc() { yield* this.hand('palmc', 1); },
    // 손: 입체에서 윤곽 · 주름 · 그늘만 뽑아 붓과 펜으로 휘갈겨 그린다 (밝기 = 먹의 짙기)
    *hand(key, claw) {
      const w = V.soft ? 480 : 900, h = Math.round(w / 0.86), u = w / 900, col = this.run('palm', w, h, 0, claw); yield; const dat = this.run('palm', w, h, 1, claw); yield;
      const c = G.makeCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, rr = (a, b) => a + (b - a) * rnd();
      const n = w * h, S0 = new Float32Array(n), E = new Float32Array(n), at = (X, Y) => (Y | 0) * w + (X | 0), ins = (X, Y) => X > 2 && Y > 2 && X < w - 3 && Y < h - 3;
      // 밑칠: 종이빛 살 위에 옅은 먹이 얼룩진다. 매끈한 명암은 넣지 않는다
      const base = new ImageData(w, h), b = base.data;
      for (let i = 0; i < n; i++) { const o = i * 4; if (!col[o + 3]) continue; const v = col[o] / 255; S0[i] = v; const t = v > 0.56 ? 0.97 : v > 0.36 ? 0.86 : v > 0.20 ? 0.66 : 0.42; b[o] = b[o + 1] = b[o + 2] = 255 * t; b[o + 3] = 246; }
      const tmp = G.makeCanvas(w, h), tx = tmp.getContext('2d'); tx.putImageData(base, 0, 0); x.drawImage(tmp, 0, 0); // 단계진 그늘(붓 한 겹씩)
      x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 260; i++) { const X = rnd() * w, Y = rnd() * h, R = rr(14, 70) * u, g = x.createRadialGradient(X, Y, R * 0.2, X, Y, R), k = rnd() < 0.5 ? '255,255,255' : '70,70,70'; g.addColorStop(0, `rgba(${k},0.10)`); g.addColorStop(0.8, `rgba(${k},0.07)`); g.addColorStop(1, `rgba(${k},0)`); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); }
      x.globalCompositeOperation = 'source-over'; yield;
      // 선이 될 곳: 실루엣 · 앞뒤가 겹치는 곳 · 꺾이는 곳 · 손금
      const k = Math.max(1, Math.round(1.6 * u)), D = (i, j) => { const a = i * 4, e = j * 4; if (!dat[a + 3] !== !dat[e + 3]) return 1; if (!dat[a + 3]) return 0; const dz = Math.abs(dat[a + 2] - dat[e + 2]) / 255, dn = Math.hypot(dat[a] - dat[e], dat[a + 1] - dat[e + 1]) / 255; return Math.min(1, Math.max(0, dz - 0.012) * 26 + Math.max(0, dn - 0.16) * 2.6); };
      for (let y = k; y < h - k; y++) for (let X = k; X < w - k; X++) { const i = y * w + X; E[i] = Math.max(D(i - k, i + k), D(i - k * w, i + k * w), col[i * 4 + 1] / 255 * 1.15); }
      yield;
      const blur = (src, R) => { const t = new Float32Array(n), o = new Float32Array(n), q = 1 / (2 * R + 1); for (let y = 0; y < h; y++) { let a = 0; for (let X = -R; X < w; X++) { if (X + R < w) a += src[y * w + X + R]; if (X - R - 1 >= 0) a -= src[y * w + X - R - 1]; if (X >= 0) t[y * w + X] = a * q; } } for (let X = 0; X < w; X++) { let a = 0; for (let y = -R; y < h; y++) { if (y + R < h) a += t[(y + R) * w + X]; if (y - R - 1 >= 0) a -= t[(y - R - 1) * w + X]; if (y >= 0) o[y * w + X] = a * q; } } return o; };
      const B = blur(E, Math.round(3 * u) || 1); yield; const gx = new Float32Array(n), gy = new Float32Array(n), gz = new Float32Array(n);
      for (let y = 1; y < h - 1; y++) for (let X = 1; X < w - 1; X++) { const i = y * w + X, p = B[i + 1] - B[i - 1], q = B[i + w] - B[i - w]; gx[i] = p * p; gy[i] = q * q; gz[i] = p * q; } yield;
      const Rk = Math.round(5 * u) || 1, J1 = blur(gx, Rk), J2 = blur(gy, Rk), J3 = blur(gz, Rk); yield;
      const dirE = (i) => { const a = 0.5 * Math.atan2(2 * J3[i], J1[i] - J2[i]) + Math.PI / 2; return [Math.cos(a), Math.sin(a)]; };
      const dirH = (i) => { const nx = dat[i * 4] / 127.5 - 1, ny = 1 - dat[i * 4 + 1] / 127.5; const a = nx * 0.9 + 0.42, e = ny * 0.9 + 0.62, m = Math.hypot(a, e) || 1; return [a / m, e / m]; }; // 살을 감싸며 비스듬히
      const trace = (X, Y, dir, len, ok, st = 3) => { const run = (sg) => { const P = []; let a = X, e = Y, px = 0, py = 0; for (let q = 0; q < len / 2; q += st) { if (!ins(a, e)) break; const i = at(a, e); if (!ok(i)) break; let [dx, dy] = dir(i); if (px * dx + py * dy < 0 || (!px && !py && sg < 0)) { dx = -dx; dy = -dy; } if (px || py) { dx = px * 0.6 + dx * 0.4; dy = py * 0.6 + dy * 0.4; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; } px = dx; py = dy; a += dx * st; e += dy * st; P.push([a, e]); } return P; }; return run(-1).reverse().concat([[X, Y]], run(1)); };
      // 붓 한 획: 눌렀다 빼는 굵기, 끝에서 갈라지는 마른 털, 획 끝이 형태 밖으로 삐쳐 나간다
      const brush = (P, wd, ink, o = {}) => {
        if (P.length < 4) return; const N = P.length, ov = (o.over || 0) * u, j = (o.jit || 0) * u, ox = rr(-j, j), oy = rr(-j, j), ph = rnd() * 9, Q = P.map(([a, e], i) => { const f = i / (N - 1); return [a + ox + Math.sin(f * 5 + ph) * j * 0.5, e + oy + Math.cos(f * 4 + ph) * j * 0.5]; });
        if (ov) { const [a, e] = Q[N - 1], [a0, e0] = Q[Math.max(0, N - 4)], m = Math.hypot(a - a0, e - e0) || 1; for (let i = 1; i <= 4; i++) Q.push([a + (a - a0) / m * ov * i / 4, e + (e - e0) / m * ov * i / 4]); }
        const M = Q.length, L = [], R = [], pk = rr(0.18, 0.45); for (let i = 0; i < M; i++) { const f = i / (M - 1), [a, e] = Q[i], [a1, e1] = Q[Math.min(M - 1, i + 1)], [a0, e0] = Q[Math.max(0, i - 1)], m = Math.hypot(a1 - a0, e1 - e0) || 1, nx = -(e1 - e0) / m, ny = (a1 - a0) / m; const g = (f < pk ? 0.35 + 0.65 * (f / pk) : Math.pow(1 - (f - pk) / (1 - pk), 0.75)) * wd * u * (0.78 + 0.5 * Math.sin(f * 9 + ph) * Math.sin(f * 21 + ph * 2)) * 0.5 + 0.35 * u; L.push([a + nx * g, e + ny * g]); R.push([a - nx * g, e - ny * g]); }
        x.fillStyle = `rgba(${ink},${ink},${ink},${o.a ?? 0.94})`; x.beginPath(); x.moveTo(L[0][0], L[0][1]); for (const q of L) x.lineTo(q[0], q[1]); for (let i = R.length - 1; i >= 0; i--) x.lineTo(R[i][0], R[i][1]); x.fill();
        if (wd * u > 4 && !o.wet) for (let t = 0; t < wd * 0.55; t++) { const f0 = rr(0.35, 0.75), f1 = Math.min(1, f0 + rr(0.15, 0.5)), z = rr(0.12, 0.88); x.strokeStyle = `rgba(226,226,226,${rr(0.35, 0.8)})`; x.lineWidth = rr(0.5, 1.5) * u; x.beginPath(); for (let i = f0 * (M - 1) | 0, a = 1; i < f1 * (M - 1); i++, a = 0) { const X = L[i][0] * z + R[i][0] * (1 - z), Y = L[i][1] * z + R[i][1] * (1 - z); if (a) x.moveTo(X, Y); else x.lineTo(X, Y); } x.stroke(); } // 비백
      };
      x.lineCap = x.lineJoin = 'round';
      // 1) 그늘: 비스듬한 펜 빗금을 여러 겹
      let cnt = 0; for (const [num, thr, len, wd, ink] of [[1300, 0.60, 130, 2.2, 70], [1500, 0.42, 110, 3.2, 40], [1300, 0.27, 90, 4.6, 18]]) for (let i = 0; i < num * (V.soft ? 0.7 : 1); i++) {
        if (++cnt % 40 === 0) yield; const X = rnd() * w, Y = rnd() * h, q = at(X, Y); if (!col[q * 4 + 3] || S0[q] > thr * rr(0.75, 1.15)) continue;
        brush(trace(X, Y, dirH, rr(0.5, 1.2) * len * u, (i) => col[i * 4 + 3] && S0[i] < thr * 1.25), rr(0.6, 1.3) * wd, ink, { a: rr(0.5, 0.9), jit: 2, over: rr(0, 8), wet: 1 });
      }
      // 살결을 따라 도는 가는 선 (밝은 곳에도 드문드문)
      for (let i = 0; i < 420; i++) { if (i % 40 === 0) yield; const X = rnd() * w, Y = rnd() * h, q = at(X, Y); if (!col[q * 4 + 3] || S0[q] < 0.4) continue; brush(trace(X, Y, dirH, rr(20, 70) * u, (i) => col[i * 4 + 3]), rr(0.8, 1.7), 96, { a: rr(0.25, 0.55), jit: 2, wet: 1 }); }
      // 2) 윤곽 · 손금: 같은 자리를 두세 번 휘갈긴다. 굵은 붓 → 가는 펜
      const seeds = []; for (let i = 0; i < 26000; i++) { const X = 4 + rnd() * (w - 8), Y = 4 + rnd() * (h - 8), q = at(X, Y); if (E[q] > 0.34) seeds.push([X, Y]); } yield;
      const cover = new Uint8Array(n), onE = (i) => B[i] > 0.10; const mark = (P, R) => { for (const [a, e] of P) for (let y = -R; y <= R; y += 2) for (let X = -R; X <= R; X += 2) if (ins(a + X, e + y)) cover[at(a + X, e + y)]++; };
      for (const [wd, len, lim, ink, jit, over, R] of [[21, 360, 1, 8, 3, 44, 10], [9, 300, 2, 14, 7, 70, 8], [3.4, 340, 5, 24, 12, 90, 6]]) { cover.fill(0); let q = 0;
        for (const [X, Y] of seeds) { if (++q % 60 === 0) yield; const i = at(X, Y); if (cover[i] >= lim) continue; const P = trace(X, Y, dirE, rr(0.55, 1.15) * len * u, onE); if (P.length < 7) continue; mark(P, Math.round(R * u) || 1); const cr = col[i * 4 + 1] / 255 > 0.3; brush(rnd() < 0.5 ? P : P.reverse(), wd * rr(0.45, 1.25) * (cr ? 0.40 : 1), ink, { jit, over: over * rr(0, 1) * (cr ? 0.4 : 1), a: 0.95 }); } }
      // 3) 튄 먹
      for (let i = 0; i < 70; i++) { const [X, Y] = seeds[rnd() * seeds.length | 0], a = rnd() * 6.28, d = rr(6, 46) * u; x.fillStyle = `rgba(14,14,14,${rr(0.5, 0.95)})`; x.beginPath(); x.ellipse(X + Math.cos(a) * d, Y + Math.sin(a) * d, rr(0.8, 3.4) * u, rr(0.6, 2.2) * u, a, 0, 6.3); x.fill(); }
      yield; this.put(key, c);
    },
    *tiger() {
      const w = V.soft ? 480 : 900, u = w / 720, col = this.run('tiger', w, w, 0); yield; const dat = this.run('tiger', w, w, 1); yield;
      const c = this.cvT = G.makeCanvas(w, w), x = c.getContext('2d', { willReadFrequently: true }), b = G.makeCanvas(w, w), bx = b.getContext('2d');
      let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      bx.putImageData(new ImageData(col.slice(), w, w), 0, 0); x.drawImage(b, 0, 0);
      // 털 심기: 바깥(긴 갈기)부터 안쪽(짧은 얼굴 털)으로 겹쳐 간다
      const list = [], N = V.soft ? 30000 : 95000;
      for (let i = 0; i < N * 3 && list.length < N; i++) { const px = rnd() * w | 0, py = rnd() * w | 0, o = (py * w + px) * 4, L = dat[o + 2] / 255; if (L < 0.02 || col[o + 3] < 200) continue; list.push([px, py, o, L + rnd() * 0.24]); }
      list.sort((p, q) => q[3] - p[3]); x.lineCap = 'round'; yield; let cnt = 0;
      for (const [px, py, o] of list) {
        if (++cnt % 700 === 0) yield;
        const L = dat[o + 2] / 255; let dx = dat[o] / 127.5 - 1, dy = 1 - dat[o + 1] / 127.5; const m = Math.hypot(dx, dy); if (m < 0.03) continue; const jt = (rnd() - 0.5) * 0.42, cs = Math.cos(jt), sn = Math.sin(jt); [dx, dy] = [(dx * cs - dy * sn) / m, (dx * sn + dy * cs) / m];
        const len = (4.5 + (L * 22 + L * L * L * 62) * (0.5 + rnd() * 0.8)) * u * (0.45 + 0.55 * Math.min(1, m * 1.4)), g = 0.82 + rnd() * 0.36, bend = (rnd() - 0.5) * len * 0.35 + len * 0.12 * L;
        x.strokeStyle = `rgba(${Math.min(255, col[o] * g + 5 | 0)},${Math.min(255, col[o + 1] * g + 4 | 0)},${Math.min(255, col[o + 2] * g + 4 | 0)},${(0.62 + rnd() * 0.3).toFixed(2)})`; x.lineWidth = (0.5 + L * 0.9 * rnd()) * u;
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + dx * len * 0.55 - dy * bend, py + dy * len * 0.55 + dx * bend, px + dx * len, py + dy * len + L * len * 0.10); x.stroke();
      }
      yield;
      // 털이 없는 곳(눈 · 코 · 이빨 · 혀)은 또렷하게 다시 얹는다. 가장자리는 이웃과 섞어 매끄럽게
      const hd = col.slice(), is = (i) => dat[i + 3] > 48 ? 1 : 0; for (let y = 1; y < w - 1; y++) for (let i = (y * w + 1) * 4, e = i + (w - 2) * 4; i < e; i += 4) hd[i + 3] = is(i) ? 255 * (is(i) * 4 + is(i - 4) + is(i + 4) + is(i - w * 4) + is(i + w * 4)) / 8 : 0;
      bx.clearRect(0, 0, w, w); bx.putImageData(new ImageData(hd, w, w), 0, 0); x.drawImage(b, 0, 0);
      // 수염: 먹 그림자 위에 흰 줄
      for (const [ox, oy, dir, L0] of [[452, 350, -1, 215], [622, 356, 1, 96]]) for (let i = 0; i < 8; i++) {
        const sx = (ox + dir * (i % 3) * 11) * u, sy = (oy - 18 + i * 8) * u, L = (L0 + (rnd() - 0.5) * 50) * u, ex = sx + dir * L, ey = sy + (-34 + i * 24 + rnd() * 16) * u, mx = sx + dir * L * 0.5, my = (sy + ey) / 2 - (30 - i * 4) * u;
        for (const [off, cl, wd] of [[1.5, 'rgba(12,9,8,0.5)', 2.2], [0, 'rgba(250,246,234,0.95)', 1.6]]) for (let k = 0; k < 14; k++) { const P = (q) => [(1 - q) * (1 - q) * sx + 2 * q * (1 - q) * mx + q * q * ex, (1 - q) * (1 - q) * sy + 2 * q * (1 - q) * my + q * q * ey + off * u], a = k / 14, [x1, y1] = P(a), [x2, y2] = P((k + 1.2) / 14); x.strokeStyle = cl; x.lineWidth = wd * (1 - a * 0.8) * u; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); }
      }
      // 목 아래는 먹이 번지듯 사라진다
      x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { const X = rnd() * w, Y = (672 + rnd() * 70) * u - Math.max(0, 0.42 - X / w) * 210 * u, R = (26 + rnd() * 46) * u, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); }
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
