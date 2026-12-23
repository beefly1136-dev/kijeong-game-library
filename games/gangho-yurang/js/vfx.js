'use strict';
// =====================================================================
//  강호유랑 — vfx: 셰이더로 그리는 수묵 이펙트 엔진 (WebGL2 · 그림 파일을 쓰지 않는다)
//  화면 크기의 투명 캔버스 하나에 획 · 찌르기 · 파열 · 연기 · 꽃잎 · 진법 같은 조각을 그려 2D 화면 위에 얹는다.
//  조각 하나 = 사각형 하나. 모양 · 결 · 번짐 · 사라짐은 모두 셰이더가 계산한다.
// =====================================================================
(function (G) {
  const NF = 28; // 조각 하나에 필요한 숫자 개수

  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 c; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3; layout(location=4) in vec4 a4; layout(location=5) in vec4 a5; layout(location=6) in vec4 a6; layout(location=7) in vec4 a7;
  uniform vec4 C; uniform vec2 V;
  out vec2 uv; flat out vec4 M; flat out vec4 P; flat out vec4 Q; flat out vec4 I; flat out vec4 A; flat out vec4 K;
  void main(){ uv=c; vec2 p=c*a1.zw; p.x*=a2.y; float s=sin(a2.x),k=cos(a2.x); p=vec2(p.x*k-p.y*s,p.x*s+p.y*k)+a1.xy;
    vec2 q=p*C.z+C.xy; gl_Position=vec4(q.x/V.x*2.-1.,1.-q.y/V.y*2.,0.,1.);
    M=vec4(a2.zw,a1.zw); P=a3; Q=a4; I=a5; A=a6; K=a7; }`;

  const HEAD = `#version 300 es
  precision highp float;
  in vec2 uv; flat in vec4 M; flat in vec4 P; flat in vec4 Q; flat in vec4 I; flat in vec4 A; flat in vec4 K;
  uniform sampler2D N; uniform sampler2D X; uniform sampler2D Y; uniform float T; out vec4 o;
  #define PI 3.14159265
  #define t M.x
  #define sd M.y
  float n(vec2 p){return texture(N,p).r;} float n2(vec2 p){return texture(N,p).g;} float cr(vec2 p){return texture(N,p).b;} float fine(vec2 p){return texture(N,p).a;}
  float ss(float a,float b,float x){return smoothstep(a,b,x);} float sat(float x){return clamp(x,0.,1.);}
  vec4 ov(vec4 d,vec3 c,float a){a=sat(a);return vec4(c*a,a)+d*(1.-a);}
  mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
  float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*sat(dot(q,d)/dot(d,d)));}
  `;

  const PALM = `void main(){ vec2 u=uv; u.x+=(n(vec2(u.y*.5+sd,sd))-.5)*.010; vec4 m=texture(X,u*.5+.5); vec4 c=vec4(0.); float wn=n(uv*.6+sd),st=fine(uv*.7+sd); float ha=textureLod(X,(uv+vec2(wn-.5,st-.5)*.16)*.5+.5,5.2).a;
      float cl=step(.05,P.w); c=ov(c,mix(A.rgb,I.rgb,cl*.6),ha*ha*(.18+.37*cl)*P.y*ss(1.,.8,max(abs(uv.x),abs(uv.y)))); vec3 px=m.rgb/max(m.a,.001);
      float v=m.r/max(m.a,.001); vec3 b=mix(I.rgb*.55,A.rgb*.80,ss(.04,.50,v)); b=mix(b,mix(K.rgb,A.rgb,cl*.45),ss(.42,.93,v)); b*=1.-.14*ss(.5,.8,st)*ss(.3,.9,v); b=mix(mix(mix(I.rgb*.5,K.rgb,v),px,ss(.15,.45,px.r-px.g)),b,cl); c=ov(c,b,m.a);
      if(P.z>0.){ float ck=cr(uv*.60+sd); vec3 hc=mix(A.rgb*.6,vec3(.80,.07,.08),cl); float vn=ss(.17,.02,ck)*m.a*ss(.10,.5,v+wn*.3); c=ov(c,hc,vn*P.z*.8); c=ov(c,mix(K.rgb,vec3(1.,.58,.44),cl),ss(.05,.0,ck)*m.a*P.z*.8*ss(.15,.5,v)); }
      c=mix(c,ov(c,I.rgb,m.a*(.18+.37*cl)*ss(.30,.95,uv.y+(st-.5)*.3)),1.); float e=(1.-ss(.6,1.,t+(st-.5)*.6))*ss(0.,.05,t+.01); o=c*I.a*e; if(o.a<.004)discard; }`;

  const TIGER = `void main(){ float en=ss(0.,.14,t); vec2 w=vec2(n(uv*vec2(.9,.35)+vec2(sd,T*.002))-.5,n2(uv*vec2(.9,.35)+vec2(sd,-T*.002))-.5); float gl=sin(t*9.+uv.x*2.6)*.5; vec2 u=uv; u.y+=gl*.030*(1.-uv.x*.4); u.x=u.x*(1.+.05*gl*ss(.1,.9,abs(uv.x)))+.0; vec2 uw=u+w*vec2(.05,.12)*(.12+3.*ss(.66,1.,t)); float inb=step(max(abs(uw.x),abs(uw.y)),1.);
      vec4 m=texture(X,uw*.5+.5)*inb; float ha=textureLod(X,(u+w*vec2(.10,.28))*.5+.5,5.).a*ss(1.,.80,abs(uv.x))*ss(1.,.72,abs(uv.y)); float sm=n2(uv*vec2(1.3,.5)+vec2(sd,-T*.004)),st=fine(uv*vec2(1.3,.5)+sd); vec4 c=vec4(0.);
      c=ov(c,mix(I.rgb,A.rgb,.35*st),ss(.12,.80,ha+(sm-.5)*.8)*ss(.02,.25,ha)*.62);
      vec3 px=m.rgb/max(m.a,.001); vec3 col=mix(mix(I.rgb*.6,K.rgb,px.g),px,ss(.12,.42,px.r-px.g)); c=ov(c,col,m.a);
      float e1=length((u-vec2(.467,-.540))*vec2(2.61,1.)); c=ov(c,vec3(1.,.72,.16),(exp(-e1*60.)*.75+exp(-e1*16.)*.08)*P.y*(.85+.15*sin(t*70.))*m.a);
      float e=1.-ss(.66,1.,t+(sm-.5)*.6); e*=ss(.0,.12,t+(st-.5)*.10+uv.x*.05); o=c*I.a*e; if(o.a<.004)discard; }`;

  const FS = {
    // 휘두른 획: P=(시작각, 휩쓴 각(부호=방향), 두께, 결 촘촘함) Q=(안개 번짐, 그려지는 속도, 밝은 날, 갈라짐)
    slash: `void main(){
      float r=length(uv),an=atan(uv.y,uv.x),dir=sign(P.y),sw=abs(P.y);
      float s=mod(dir*(an-P.x),2.*PI)/sw; if(s>1.||r>1.02)discard;
      float hd=1.-pow(1.-sat(t/Q.y),3.),tl=ss(.22,1.,t)*.8; if(s>hd+.002)discard;
      float u=sat((s-tl*.5)/max(hd-tl*.5,.001));
      float wob=(n(vec2(s*sw*.22+sd,sd*3.7))-.5);
      float prof=pow(sat(u),.62)*(1.-pow(u,9.)); float th=P.z*(prof+.015)*(1.+wob*.9);
      float R=.965-.05*wob-.02*ss(.0,1.,t); float q=(R-r)/max(th,.002);
      float L=s*sw;
      float st=n(vec2(L*.16+sd*1.3,(R-r)*P.w+sd)), st2=fine(vec2(L*.07+sd,(R-r)*P.w*2.3+sd*2.)), cl=n2(vec2(L*.45-t*.35+sd,r*1.3+sd));
      float hair=st*.62+st2*.38;
      float e=ss(.18,1.,t)*1.15+(1.-u)*.34+Q.w*.2;
      float inn=1.-q; // 1=바깥 날, 0=안쪽
      float bodyv=inn*.92+(hair-.5)*(1.75+Q.w)-e*.72+.05;
      float a=ss(.06,.30,bodyv)*ss(-.035,.012,q);
      a=mix(a,a*ss(.25,.75,cl+inn*.45),Q.x);
      a*=1.-ss(.72,1.,t);
      // 갈필: 안쪽으로 갈수록 마른 붓 자국
      float dry=ss(.35,.7,hair+inn*.55); a*=mix(1.,dry,ss(.15,.7,q));
      vec4 c=vec4(0.);
      // 획 바깥 옅은 번짐 (기운)
      float halo=exp(-abs(q+.04)*9.)*ss(.05,.5,u)*(1.-ss(.25,.7,t)); c=ov(c,A.rgb,halo*.14*A.a);
      vec3 ink=mix(I.rgb,I.rgb*1.6+.05,st2*.5); c=ov(c,ink,a);
      float band=ss(.02,.09,q)*(1.-ss(.12,.42,q+st*.22)); c=ov(c,A.rgb,band*ss(.38,.6,hair+.10)*A.a*a*(1.-ss(.55,.95,t))); c=ov(c,A.rgb,ss(.60,.72,st2)*ss(.3,.6,q)*a*.55*A.a);
      // 날빛: 바깥 날에 붙은 가는 흰 선, 머리 쪽이 가장 밝다
      float ed=ss(-.02,.012,q)*(1.-ss(.02,.035+.075*u*Q.z,q)); float cf=(1.-ss(.18,.62,t))*pow(u,1.4);
      c=ov(c,K.rgb,ed*cf*Q.z*(.75+.5*st));
      float tip=exp(-length(vec2((s-hd)*sw*3.2,q*.9-.1))*4.)*(1.-ss(.0,.45,t)); c=ov(c,K.rgb,tip*Q.z);
      o=c*I.a; }`,

    // 찌르기: P=(그려지는 속도, 굵기, 결, 나선) Q=(안개, 밝은 심, 꼬리 길이, -)
    thrust: `void main(){
      float hd=1.-pow(1.-sat(t/P.x),4.),x=uv.x*.5+.5; if(x>hd+.002)discard; float x2=x/hd;
      float tl=ss(.2,1.,t); float w=ss(0.,.72,x2)*pow(max(1.-x2,0.),.62)*1.75*P.y*(1.-.55*tl);
      float y=uv.y+(n(vec2(x*.5+sd,sd))-.5)*.10*(1.-x2);
      float q=abs(y)/max(w,.002); if(q>2.6)discard;
      float asp=M.z/M.w; float st=n(vec2(x*.42-t*.5+sd,y*P.z*.55+sd*3.)),st2=fine(vec2(x*.22-t*.3+sd,y*P.z+sd));
      float hair=st*.6+st2*.4,e=tl*1.1+(1.-x2)*.55;
      float a=ss(.0,.3,(1.-q)*.9+(hair-.5)*1.4-e*.7)*(1.-ss(.7,1.,t));
      vec4 c=vec4(0.);
      float halo=exp(-max(q-.6,0.)*2.4)*ss(.1,.8,x2)*(1.-ss(.2,.75,t)); c=ov(c,A.rgb,halo*.15*A.a);
      // 감아 도는 바람 결
      if(P.w>0.){ float ph=x*18.-t*9.+sd*6.; float h1=sin(ph)*w*1.7*(1.-.4*x2),h2=sin(ph+PI)*w*1.7*(1.-.4*x2);
        float l=ss(.05,.0,abs(y-h1))*ss(-.6,1.,cos(ph))+ss(.05,.0,abs(y-h2))*ss(-.6,1.,cos(ph+PI)); c=ov(c,I.rgb,l*P.w*ss(.05,.4,x2)*(1.-ss(.3,.8,t))*ss(.3,.6,st+.2)); }
      c=ov(c,mix(I.rgb,I.rgb*1.6+.05,st2*.5),a);
      c=ov(c,A.rgb,a*ss(.25,.55,q)*(1.-ss(.6,1.,q))*ss(.42,.62,hair)*A.a);
      float co=ss(.24,.0,q)*(1.-ss(.2,.65,t))*ss(.1,.6,x2); c=ov(c,K.rgb,co*Q.y);
      float fl=exp(-length(vec2((x-hd*.97)*asp*2.4,y*1.3))*7.)*(1.-ss(0.,.4,t)); c=ov(c,K.rgb,fl*Q.y);
      o=c*I.a; }`,

    // 파열: P=(가시 수, 가시 길이 차이, 앞쪽 쏠림, 가운데 비움) Q=(번쩍임, 고리, 거칠기, -)
    burst: `void main(){
      float r=length(uv); if(r>1.)discard; float an=atan(uv.y,uv.x)/(2.*PI); float g=1.-pow(1.-t,4.);
      float k=n(vec2(an*P.x*.25+sd,sd*2.3)),k2=fine(vec2(an*P.x*.5+sd,sd)); float ca=uv.x/max(r,.001);
      float R=mix(.34,1.,pow(sat(k*1.25-.12+(k2-.5)*.35),1.+P.y*1.6))*(1.-P.z*.45*(1.-ca))*g;
      float st=fine(vec2(an*P.x*1.4+sd,r*.16-t*.1)),cl=n2(uv*.55+sd-t*.06);
      float d=(R-r)/max(R,.01); float hole=ss(P.w*g*g*.9,P.w*g*g*.9+.35,r+(cl-.5)*.5);
      float a=ss(.0,.22,d+(st-.5)*.45*Q.z)*hole*(1.-ss(.45,1.,t+(cl-.5)*.5));
      vec4 c=vec4(0.); c=ov(c,A.rgb,exp(-r*4.2)*(1.-ss(.1,.6,t))*.26*A.a);
      c=ov(c,mix(I.rgb,I.rgb*1.8+.04,st*.6),a); c=ov(c,A.rgb,a*ss(.35,.75,cl+.12)*ss(.75,.2,d)*A.a);
      if(Q.y>0.){ float r0=.94*g,th=.05+.10*(1.-t); float ri=ss(th,0.,abs(r-r0+(k-.5)*.06)); c=ov(c,I.rgb,ri*Q.y*(1.-ss(.3,.9,t))*ss(.3,.65,st+.2)); }
      float fa=(1.-ss(.0,.42,t))*Q.x; vec2 p=rot(sd*6.)*uv; float star=exp(-abs(p.x)*abs(p.y)*190.-r*4.2)+exp(-r*r*80.)*1.1; vec2 p2=rot(.7)*p; star+=.5*exp(-abs(p2.x)*abs(p2.y)*420.-r*6.5);
      c=ov(c,A.rgb,star*fa*.32*A.a); c=ov(c,K.rgb,1.-exp(-star*fa*.95)); o=c*I.a; }`,

    // 충격 고리: P=(두께, 거칠기, 안쪽 빛살, 시작 반지름) Q=(밝은 앞선)
    ring: `void main(){
      float r=length(uv); if(r>1.)discard; float an=atan(uv.y,uv.x)/(2.*PI),g=1.-pow(1.-t,3.); float k=n(vec2(an*2.+sd,sd)),st=fine(vec2(an*5.+sd,r*.12));
      float r0=mix(P.w,.93,g)+(k-.5)*.08*P.y,th=P.x*(1.-t*.75); float d=r0-r;
      float a=ss(0.,.015,d)*ss(th,0.,d)*ss(.22,.62,st+(1.-P.y)*.5+.1); float in2=ss(0.,.02,d)*ss(.55*P.z,0.,d)*ss(.5,.75,st)*.6*step(.001,P.z);
      vec4 c=vec4(0.); float f=1.-ss(.35,1.,t); c=ov(c,A.rgb,exp(-abs(d)*20.)*.18*A.a*f); c=ov(c,I.rgb,max(a,in2)*f); c=ov(c,A.rgb,a*ss(th*.7,0.,d)*.6*A.a*f); c=ov(c,K.rgb,exp(-abs(d-.006)*110.)*Q.x*(1.-ss(.1,.55,t))*ss(.34,.62,st+(1.-t)*.12)); o=c*I.a; }`,

    // 연기 · 구름 · 먹안개: P=(짙기, 결 크기, 흐름, 입체감) A=밝은 쪽 색
    smoke: `float den(vec2 p){ vec2 w=vec2(n(p*.31*P.y+sd+vec2(P.z*t,0.)),n2(p*.31*P.y-sd+vec2(0.,t*.12)))-.5; float d=1.-length(p*vec2(1.,1.05)+w*.95); float f=n(p*.42*P.y+w*.5+sd*2.-vec2(P.z*t*.6,0.)); float f2=cr(p*.6*P.y+w*.4+sd); return d*1.35+(f-.5)*1.5+(f2-.5)*.45; }
      void main(){ float d=den(uv); float gr=ss(0.,.18,t); float er=mix(.15,1.35,ss(.12,1.,t)); float a=ss(er,er+.62,d+gr*.15)*gr; a*=1.-ss(.8,1.,t); a*=ss(1.,.72,length(uv));
      if(a<.004)discard; float l=sat((d-den(uv+vec2(-.09,-.13)))*1.5+.42); l=mix(.4,l,P.w); vec3 c=mix(I.rgb,A.rgb,l); float rim=ss(.5,.0,a)*ss(.02,.2,a); c=mix(c,K.rgb,rim*K.a); o=vec4(c,1.)*a*P.x*I.a; }`,

    // 불꽃 · 기운: 아래가 뿌리. P=(폭, 솟는 속도, 갈라짐, 검은불(1이면 속이 검고 테두리가 색)) Q=(시간)
    flame: `void main(){ float y=(1.-uv.y)*.5,x=uv.x; float T2=T*P.y+sd*9.; float w1=n(vec2(x*.35+sd,y*.45+T2*.35))-.5,w2=n2(vec2(x*.8-sd,y*.9+T2*.7))-.5;
      x+=(w1*1.5+w2*.55)*(.15+y)*P.z; float li=cr(vec2(x*.75+w1*.4,y*.42+T2*.5)+sd),l2=fine(vec2(x*.42+w2*.25,y*.16+T2*.22)+sd); float sh=(1.-pow(y,.8))*1.1-pow(abs(x)/max(P.x*(.62+.55*sin(PI*min(y*1.5+.16,1.)))*(1.-y*.55),.05),2.); float f=sh+(li-.55)*(.55+.9*y)+(l2-.5)*.5+w2*.25;
      float env=ss(0.,.14,t)*(1.-ss(.55,1.,t)); f-=(1.-env)*.95; float bt=ss(0.,.30,y+(l2-.5)*.16); float a=ss(.05,.24,f)*bt*ss(1.,.85,y); if(a<.004)discard;
      vec3 hot=mix(I.rgb,A.rgb,ss(.1,.42,f)); hot=mix(hot,K.rgb,ss(.55,1.,f)); float vein=ss(.60,.78,li+(l2-.5)*.4)*ss(.2,.5,f); vec3 blk=mix(A.rgb,I.rgb,ss(.14,.46,f)); blk=mix(K.rgb,blk,ss(.05,.16,f)); blk=mix(blk,A.rgb*.8,vein*.75); a*=mix(1.,.72+.28*l2,P.w*ss(.3,.7,f)); vec3 c=mix(hot,blk,P.w); o=vec4(c,1.)*a*I.a; }`,

    // 알갱이: P=(모양, 기울기, 늘어남/값, 값2)
    part: `float petal(vec2 p){ p.x+=.12; float r=length(p*vec2(1.,1.18)); float a=atan(p.y,p.x); float R=.80+.10*cos(a)-.24*exp(-a*a*26.)*ss(0.,.6,p.x); return R-r; }
      void main(){ int k=int(P.x+.5); vec2 p=uv; vec4 c=vec4(0.); float fo=1.;
      if(k==0){ float e=P.z; p.x=(p.x>0.)?p.x*(1.):p.x; vec2 q=vec2(p.x*1.0,p.y*(1.+e*1.4*ss(.3,-1.,p.x))); q.x-=.0; float w=(n(uv*.35+sd)-.5)*.35; float d=.62+w-length(vec2(q.x>.35?(q.x-.35)*1.6+.35:q.x*(.62),q.y)); float a=ss(0.,.09,d); c=ov(c,I.rgb,a); c=ov(c,I.rgb*2.+.12,ss(.12,.0,length(p-vec2(.28,-.24)))*.6*a); }
      else if(k==1||k==6){ float ti=cos(P.y); float fz=mix(.16,1.,abs(ti)); p.y/=fz; if(abs(p.y)>1.)discard; float d=k==1?petal(p):min(.78-length(vec2(p.x*.62,abs(p.y)+.42*p.x*p.x*.9))*1.05,1.); float a=ss(0.,.07,d); if(a<.004)discard;
        vec3 b=mix(I.rgb,A.rgb,ss(-.9,.55,p.x)); b=mix(b,K.rgb,ss(.55,1.,p.x+.1*n(p*.4+sd))*.55); b*=.86+.24*n(vec2(p.x*.12+sd,atan(p.y,p.x+1.1)*1.4)); b*=ti>0.?1.:.66; b*=1.-.4*ss(.13,.0,d); c=ov(c,b,a); }
      else if(k==2){ float x=uv.x; float w=(1.-x*x)*ss(-1.,.7,x); float d=abs(uv.y)/max(w,.01); c=ov(c,I.rgb,ss(1.,.55,d)*.9); c=ov(c,A.rgb,ss(.75,.25,d)*A.a); c=ov(c,K.rgb,ss(.42,.05,d)); c*=1.-ss(.45,1.,t); }
      else if(k==3){ float x=uv.x; float w=.26*ss(1.,.55,x)*ss(-1.,-.9,x); w*=mix(.55,1.,ss(-.2,.5,x)); float d=abs(uv.y)-w; float a=ss(.05,-.03,d); c=ov(c,I.rgb,a); c=ov(c,K.rgb,ss(.05,0.,abs(uv.y+.06)-.03)*a*ss(-.6,.5,x)); float rb=ss(-.45,-.62,x)*ss(.18,.05,abs(uv.y-.35*sin(x*9.+T*.3+sd*6.)*(-x-.5)*2.)); c=ov(c,A.rgb,rb*A.a); }
      else if(k==4){ float x=uv.x,cv=.22*x*x-.1; float y=uv.y-cv; float w=.46*pow(ss(-1.,-.1,x),.7)*pow(ss(1.02,.2,x),.6); float barb=fine(vec2((x-abs(y)*.8)*1.3+sd,.3)); float cut=step(.80,n(vec2((x-abs(y)*.7)*1.6+sd,.7)))*ss(.05,.25,abs(y)); float a=ss(.03,-.03,abs(y)-w)*(1.-cut); float q=ss(.035,.012,abs(y))*step(x,.95); a=max(a,q*step(-1.,x)); vec3 b=mix(K.rgb,A.rgb,ss(.05,.45,abs(y))*.55+barb*.25); b=mix(b,I.rgb,ss(.55,1.,x)*.75); b=mix(b,I.rgb,q*.6); c=ov(c,b,a); c=ov(c,I.rgb,ss(.05,.0,abs(abs(y)-w))*a*.6); }
      else if(k==5){ float x=uv.x; float ay=abs(uv.y); float bl=x>-.15?.42*ss(1.,.1,x)*(1.-.12*ss(.2,-.15,x)):0.; float d=ay-bl; float a=ss(.035,-.02,d)*step(-.15,x); vec3 m=mix(I.rgb*1.6+.06,K.rgb,uv.y<0.?.85:.35); m*=.8+.35*fine(vec2(x*.4,uv.y*.2+sd)); c=ov(c,m,a); c=ov(c,I.rgb,ss(.06,.0,abs(d))*step(-.15,x)*.9*step(x,.98)); float gu=ss(.03,-.01,max(abs(x+.17)-.045,ay-.36)); c=ov(c,I.rgb,gu); float ha=ss(.03,-.01,max(abs(x+.42)-.23,ay-.12)); c=ov(c,mix(I.rgb,A.rgb,step(.5,fract(x*11.))),ha); float rg=ss(.05,.01,abs(length(uv-vec2(-.76,0.))-.13)); c=ov(c,I.rgb*1.7+.04,rg); }
      else if(k==7){ float bl=P.z; float r=length(p)/max(bl,.05); if(r>1.)discard; float a=atan(p.y,p.x)+P.y; float f=2.*PI/5.; float m=mod(a+f*.5,f)-f*.5; float R=.66+.30*pow(sat(cos(m*2.5)),.45)-.10*exp(-m*m*150.); float al=ss(0.,.05,R-r); vec3 b=mix(I.rgb,A.rgb,ss(.0,.7,r)); b=mix(b,K.rgb,ss(.55,.95,r)*.55); b*=1.-.45*exp(-pow(abs(m)-f*.5,2.)*220.)*ss(.15,.5,r); b*=.9+.2*n(vec2(m*.8+sd,r*.3)); b*=1.-.35*ss(.09,.0,R-r); c=ov(c,b,al); float sf=2.*PI/14.; float ms=mod(a+sf*.5,sf)-sf*.5; float lr=.36+.12*fine(vec2(floor((a+PI)/sf)*.13+sd,.1)); float sl=ss(.03,.008,abs(ms)*r)*ss(.05,.12,r)*step(r,lr); c=ov(c,vec3(.98,.93,.80),sl*.8); float dt=ss(.05,.02,length(vec2(r-lr,ms*r))); c=ov(c,vec3(.97,.86,.55),dt); c=ov(c,I.rgb,ss(.10,.06,r)); }
      else if(k==9){ float r=length(p); float a=atan(p.y,p.x); for(int i=0;i<3;i++){ float fi=float(i); float sz=(1.-fi*.26)*ss(fi*.18,fi*.18+.5,P.z); float f=2.*PI/8.; float m=mod(a+f*(.5+.5*fi),f)-f*.5; float rr=r/max(sz,.01); float w=(.36-.0*rr)*sin(PI*pow(sat(rr),.72)); float d=w-abs(m)*rr*1.0; float al=ss(0.,.05,d)*step(rr,1.); vec3 b=mix(I.rgb,A.rgb,ss(.1,.75,rr)); b=mix(b,K.rgb,ss(.6,1.,rr)); b*=.88+.22*fine(vec2(m*1.8,rr*.1)); b=mix(b,I.rgb*.8,ss(.07,.0,d)*.55); c=ov(c,b,al); } c=ov(c,vec3(.98,.9,.62),ss(.12,.07,r)*ss(.3,.8,P.z)); }
      else if(k==10){ // 쇠살 부채
        p=uv; p.y=p.y-.62; float r=length(p); float a=atan(p.x,-p.y); float H=1.18; float sp=2.*H/11.; float m=mod(a+H,sp)-sp*.5; float cell=floor((a+H)/sp); float inn=ss(H+.02,H-.0,abs(a)); float R=1.34+.10*(1.-abs(m)/(sp*.5)); float leaf=ss(R+.01,R-.01,r)*ss(.60,.62,r)*inn; vec3 b=mix(I.rgb,A.rgb,.35+.5*ss(-sp*.5,sp*.5,m)); b*=.75+.4*n(vec2(a*.5+.2,r*.5)); float wv=ss(.028,.008,abs(r-1.05-.06*sin(a*9.))); b=mix(b,K.rgb,wv*.85); wv=ss(.02,.006,abs(r-.93-.05*sin(a*9.+1.))); b=mix(b,K.rgb,wv*.5); c=ov(c,b,leaf); c=ov(c,K.rgb*.92,ss(.02,.006,abs(r-1.25))*leaf); float rib=ss(.030,.012,abs(m)*r)*step(r,1.28)*step(.05,r)*inn; c=ov(c,mix(K.rgb*.6,K.rgb,ss(.62,.5,r)),rib); float bl=ss(.015,-.01,abs(m)*r-(1.52-r)*.42)*step(1.27,r)*inn; c=ov(c,mix(vec3(.93,.96,.97),vec3(.45,.52,.55),step(0.,m)),bl); c=ov(c,K.rgb,ss(.08,.06,r)); float ts=ss(.05,.02,abs(p.x-.05*sin(p.y*12.+T*.2)))*step(0.05,p.y); c=ov(c,A.rgb*1.3,ts); }
      else if(k==11){ // 염주 · 돌조각 (각진 먹 조각)
        float a=atan(p.y,p.x); float R=.62+.3*(n(vec2(a*.35+sd,sd))-.5)+.1*sign(sin(a*3.+sd*9.)); float al=ss(0.,.08,R-length(p)); c=ov(c,mix(I.rgb,I.rgb*2.4+.1,ss(.3,-.5,p.y+p.x*.4)),al); }
      else if(k==12){ // 얼음 조각: 각진 면마다 밝기가 다르다
        float a=atan(p.y,p.x+.0); float sg=floor((a+PI)/(2.*PI)*5.+sd*5.); float R=.55+.42*fract(sin(sg*17.3+sd*40.)*43.7); float nx=fract((a+PI)/(2.*PI)*5.+sd*5.); float R2=.55+.42*fract(sin((mod(sg+1.,5.)+floor(sd*5.))*17.3+sd*40.)*43.7); float rr=mix(R,R2,nx)*(1.-.18*sin(PI*nx)); float r=length(p); float al=ss(0.,.05,rr-r); float f=fract(sin((sg+sd*9.)*7.7)*91.3); float gl=.5+.5*sin(P.y*3.+f*6.28); vec3 b=mix(I.rgb,A.rgb,.25+.75*f); b=mix(b,K.rgb,ss(.55,1.,gl)*.85); c=ov(c,b,al*.92); c=ov(c,K.rgb,al*max(ss(.10,.0,rr-r),ss(.10,.0,min(nx,1.-nx)*r))*.75); }
      else if(k==13){ // 작은 눈송이
        float r=length(p); float a=atan(p.y,p.x)+P.y; float s=PI/3.; float m=mod(a+s*.5,s)-s*.5; vec2 q=vec2(cos(m),abs(sin(m)))*r; float g=ss(.10,.03,q.y)*step(q.x,.92); g=max(g,ss(.09,.02,seg(q,vec2(.42,0.),vec2(.62,.30)))); g=max(g,ss(.09,.02,seg(q,vec2(.66,0.),vec2(.80,.20)))); c=ov(c,A.rgb,exp(-r*r*4.)*.35); c=ov(c,K.rgb,g); }
      if(c.a<.004)discard; fo=mix(1.,1.-ss(P.w,1.,t),step(.001,P.w)); o=c*I.a*fo; }`,

    // 빛: P=(종류 0 번짐 · 1 십자별 · 2 달 · 3 빛살 · 4 눈빛, 회전, 세기)
    glow: `void main(){ float r=length(uv); if(r>1.)discard; int k=int(P.x+.5); float a=0.; vec3 c=A.rgb; float f=ss(1.,.7,r);
      if(k==0){ a=exp(-r*r*4.5)*f; c=mix(A.rgb,K.rgb,exp(-r*r*16.)); }
      else if(k==1){ vec2 p=rot(P.y)*uv; a=exp(-abs(p.x)*abs(p.y)*420.-r*4.2)*.62+exp(-r*r*60.)*.8+exp(-r*5.)*.25; a=1.-exp(-a*1.25); c=mix(A.rgb,K.rgb,sat(a*1.2)); }
      else if(k==2){ float R=.62; float in_=ss(R+.008,R-.008,r); float cra=n(uv*.55+.31)*.6+cr(uv*.7+.2)*.4; vec3 mo=mix(K.rgb,A.rgb,ss(.42,.68,cra)*.75); mo*=1.-.25*ss(.2,.62,r)*ss(-.6,.8,uv.x+uv.y); a=max(in_,exp(-(r-R)*7.)*.55*(1.-in_)*f); c=mix(A.rgb*1.1,mo,in_); }
      else if(k==3){ float an=atan(uv.y,uv.x)+P.y; float ry=n(vec2(an/(2.*PI)*3.,sd))*.65+fine(vec2(an/(2.*PI)*2.,sd+.4))*.45; a=ss(.46,.86,ry)*exp(-r*2.)*f+exp(-r*r*9.)*.8; c=mix(A.rgb,K.rgb,sat(a)); }
      a*=P.z*ss(0.,.08,t+.0001)*(1.-ss(.45,1.,t)); if(a<.004)discard; o=vec4(c,1.)*sat(a)*I.a; }`,

    // 빛기둥: P=(내려오는 정도, 폭, 결 세기, 띠)
    beam: `void main(){ float y=uv.y*.5+.5; if(y>P.x)discard; float w=P.y*(.62+.38*y); float x=uv.x/w; float st=fine(vec2(x*.32+sd,y*.10-T*.012)),st2=n(vec2(x*.5+sd,y*.22-T*.02)); float body=exp(-x*x*2.6); float e=1.-ss(.55,1.,t); float a=body*(.42+.75*(st*.6+st2*.5)*P.z)*ss(0.,.10,y)*e; a+=exp(-x*x*22.)*.75*e; if(P.x<.985){float g=P.x-y; a*=ss(0.,.30,g+body*.12*st2); }
      vec3 c=mix(A.rgb,K.rgb,sat(a*a*1.1)); float ln=ss(.0,.05,st-.62)*body*P.w*e; vec4 r=vec4(c,1.)*sat(a); r=ov(r,I.rgb,ln*.55); r*=ss(1.,.9,abs(uv.x))*ss(1.,.86,y); if(r.a<.004)discard; o=r*I.a; }`,

    // 진법 문양: P=(0 팔괘 · 1 법륜 · 2 연화 · 3 부적 고리, 회전, 드러남, 빛)
    sigil: `float bar(vec2 p,float w,float h){vec2 d=abs(p)-vec2(w,h);return ss(.008,-.004,max(d.x,d.y));} float li(float d,float w){return ss(w,w*.35,abs(d));}
      void main(){ float r=length(uv); if(r>1.)discard; vec2 p=rot(P.y)*uv; float a=atan(p.y,p.x); int k=int(P.x+.5); float ln=0.,fi=0.,gd=0.;
      if(k==0){ ln=max(li(r-.95,.018),li(r-.58,.012)); ln=max(ln,li(r-.90,.006)); fi=ss(.95,.94,r)*ss(.58,.59,r)*.82; float f=2.*PI/8.; float id=floor((a+PI)/f); float m=(fract((a+PI)/f)-.5)*f; vec2 q=vec2(m*r,r); int bits=int(mod(id*3.+5.,8.)); for(int i=0;i<3;i++){ float yy=.66+float(i)*.075; float b=bar(q-vec2(0.,yy),.115,.021); if(((bits>>i)&1)==0) b*=ss(.014,.022,abs(q.x)); gd=max(gd,b);} float tr=li(fract((a+PI)/f+.0)-.0,.0); 
        vec2 z=rot(-P.y*2.6)*p; float R=.44; float rz=length(z); float yy=0.; if(rz<R){ float s1=length(z-vec2(0.,R*.5)),s2=length(z+vec2(0.,R*.5)); float dk=z.x>0.?1.:0.; if(s1<R*.5)dk=1.; if(s2<R*.5)dk=0.; if(s1<R*.13)dk=0.; if(s2<R*.13)dk=1.; yy=dk; fi=max(fi,.85); gd=max(gd,(1.-dk)*.92);} ln=max(ln,li(rz-R,.012)); ln=max(ln,li(r-.505,.02)*step(.5,fract(a*18./PI))); }
      else if(k==1){ ln=max(li(r-.93,.03),li(r-.72,.022)); ln=max(ln,li(r-.2,.03)); float f=2.*PI/8.; float m=(fract((a+PI)/f+.5)-.5)*f; ln=max(ln,ss(.028,.014,abs(m)*r)*step(.2,r)*step(r,.93)); gd=max(gd,ss(.085,.07,length(vec2(m*r,r-.97)))); gd=max(gd,ss(.06,.045,length(vec2(m*r,r-.52)))); fi=ss(.93,.92,r)*ss(.72,.73,r)*.55; float g=2.*PI/32.; float mg=(fract((a+PI)/g)-.5)*g; gd=max(gd,ss(.028,.016,length(vec2(mg*r,r-.825)))); gd=max(gd,ss(.12,.10,r)); }
      else if(k==2){ for(int i=0;i<3;i++){ float f=2.*PI/(8.+float(i)*4.); float m=(fract((a+PI)/f+.5*float(i))-.5)*f; float r0=.22+float(i)*.22,r1=r0+.32; float rr=(r-r0)/(r1-r0); if(rr>0.&&rr<1.){ float w=f*.5*sin(PI*pow(1.-rr,.8)*.98+.02); float d=(w-abs(m))*r; ln=max(ln,ss(.022,.008,abs(d))); fi=max(fi,ss(0.,.03,d)*(.25+.3*rr)); ln=max(ln,ss(.012,.004,abs(m)*r)*.5*step(.2,rr)); } } ln=max(ln,li(r-.95,.012)); ln=max(ln,li(r-.20,.014)); gd=ss(.1,.06,r); }
      else { ln=max(li(r-.95,.02),li(r-.7,.014)); float f=2.*PI/24.; float id=floor((a+PI)/f); float m=(fract((a+PI)/f)-.5)*f; vec2 q=vec2(m*r,r-.825)*18.; float g=step(.48,n(floor(vec2(q.x*2.2,q.y*1.6))*.171+id*.37+sd)); gd=g*step(abs(q.x),1.25)*step(abs(q.y),1.5); float tri=abs(mod(a,2.*PI/3.)-PI/3.); float dt=cos(tri)*r-.35; ln=max(ln,li(dt,.012)*step(r,.7)); float tri2=abs(mod(a+PI,2.*PI/3.)-PI/3.); ln=max(ln,li(cos(tri2)*r-.35,.012)*step(r,.7)); fi=ss(.95,.94,r)*.35; }
      float rv=ss(0.,.06,P.z*1.12-fract((a+PI)/(2.*PI))*.75-r*.3); float br=ss(.2,.5,n(uv*.8+sd)+.25); vec4 c=vec4(0.); c=ov(c,I.rgb,fi*br); float g2=max(ln,gd); c=ov(c,A.rgb,g2*br); c=ov(c,K.rgb,g2*P.w*(.55+.45*sin(T*.12+r*9.)));
      c*=rv; float hl=exp(-abs(r-.95)*24.)*P.w*.5+exp(-r*3.)*P.w*.25; c=ov(vec4(A.rgb,1.)*sat(hl)*rv,c.rgb/max(c.a,.001),c.a); float e=1.-ss(.7,1.,t); e*=ss(0.,.05,t+.02); if(c.a<.004)discard; o=c*I.a*e; }`,

    // 거대한 검 (아래로 꽂힘): 위가 자루. P=(드러남, 빛, 종류 0 태을검 · 1 무형검)
    sword: `void main(){ float y=uv.y,x=uv.x; vec4 c=vec4(0.); float hw=.36; float bl; float ty=ss(1.,.62,y); bl=hw*pow(ty,.75)*step(-.52,y); float d=abs(x)-bl; float wn=n(vec2(x*.4+sd,y*.6)),st=fine(vec2(x*.5+sd,y*.05));
      if(P.z<.5){
      c=ov(c,A.rgb,exp(-max(d,0.)*9.)*.55*P.y*ss(-.75,-.4,y)*ss(1.,.7,y));
      float in_=ss(.012,-.012,d)*step(-.52,y); vec3 m=x<0.?mix(K.rgb,A.rgb,.18+.4*st):mix(A.rgb,I.rgb,.38+.35*st); m=mix(m,K.rgb,ss(.05,.0,abs(d+.03))*.9); float fu=ss(.05,.03,abs(x))*ss(.72,.55,y); m=mix(m,I.rgb,fu*.8); m=mix(m,I.rgb,ss(.58,.78,wn)*.45);
      c=ov(c,m,in_); c=ov(c,I.rgb,ss(.028,.0,abs(d))*step(-.52,y)*ss(1.,.985,y)*.95);
      float gy=y+.56; float g=abs(gy)-.045*(1.-.4*abs(x)); float gw=ss(.02,-.01,max(g,abs(x)-.92))*1.; c=ov(c,mix(I.rgb,I.rgb*2.2+.1,ss(.03,-.04,gy)),gw); c=ov(c,A.rgb,ss(.10,.07,length(vec2(x*.5,gy)))*.9);
      float hd=max(abs(y+.77)-.17,abs(x)-.13); c=ov(c,mix(I.rgb,I.rgb*2.+.08,step(.5,fract((y+x*.35)*16.))),ss(.02,-.01,hd)); c=ov(c,I.rgb,ss(.02,-.01,length(vec2(x*.45,(y+.96)*1.2))-.05)); }
      else { float in_=ss(.02,-.02,d)*step(-.52,y); c=ov(c,K.rgb,in_*(.25+.5*st)); c=ov(c,I.rgb,ss(.05,.0,abs(d))*step(-.52,y)*.75); c=ov(c,K.rgb,ss(.05,.0,abs(x))*in_); float g=max(abs(y+.55)-.02,abs(x)-.8); c=ov(c,I.rgb,ss(.02,-.01,g)*.8); c=ov(c,I.rgb,ss(.02,-.01,max(abs(y+.75)-.18,abs(x)-.09))*.7); }
      float e=1.-ss(.62,1.,t+(wn-.5)*.5); o=c*I.a*e; if(o.a<.004)discard; }`,

    // 거대한 손바닥 (불수 · 천마수): 소림 필살 그림에서 옮긴 손(vfxart.js)에 먹빛을 입힌다. palmc 는 손톱이 있는 손. P=(-, 빛, 금 간 정도, -)
    palm: PALM, palmc: PALM,

    // 소용돌이 권풍: P=(팔 수, 도는 속도, 감김, 거칠기) Q=(심 밝기, 앞뒤 쏠림)
    vortex: `void main(){ float r=length(uv); if(r>1.)discard; float a=atan(uv.y,uv.x); float ph=a+P.z*log(r+.06)-T*P.y; float s=.5+.5*cos(ph*P.x+(n(uv*.4+sd)-.5)*4.*P.w); float st=fine(vec2(ph/(2.*PI)*2.,r*1.1+sd)); float en=ss(0.,.1,t)*(1.-ss(.7,1.,t)); float al=ss(.42,.85,s*.75+st*.5-.12)*ss(1.,.55,r)*ss(.05,.25,r)*en;
      vec4 c=vec4(0.); c=ov(c,A.rgb,exp(-r*r*3.4)*.55*en*A.a); c=ov(c,mix(I.rgb,I.rgb*1.8+.05,st),al); c=ov(c,A.rgb,ss(.72,.95,s)*al*.5*A.a); float co=exp(-r*r*26.)*Q.x*en; c=ov(c,K.rgb,co); float ln=ss(.86,1.,s*.8+st*.35)*ss(.9,.3,r)*en*Q.x*.7; c=ov(c,K.rgb,ln); o=c*I.a; if(o.a<.004)discard; }`,

    // 베인 자국 · 발톱 · 가지: P=(휨, 거칠기, 그려지는 속도, 굵기 모양 0 양끝 뾰족 · 1 뿌리 굵음) Q=(밝은 심, 남는 시간, 갈라짐)
    gash: `void main(){ float x=uv.x*.5+.5; float hd=1.-pow(1.-sat(t/P.z),3.); if(x>hd)discard; float y=uv.y-P.x*(1.-uv.x*uv.x)+P.x*.5; float w=P.w<.5?pow(max(sin(PI*pow(x/hd,.8)),0.),.8)*.42:mix(.42,.10,x)*ss(0.,.02,x)*ss(1.,.97,x/hd); float k=n(vec2(x*.5+sd,sd))-.5,k2=fine(vec2(x*.7+sd,uv.y*.35+sd)); w*=1.+k*P.y; float jag=(cr(vec2(x*1.1+sd,step(0.,y)*.5+sd))-.5)*P.y*.12; float q=(abs(y)+jag)/max(w,.003); float e=ss(Q.y,1.,t);
      float a=ss(1.05,.72,q+(k2-.5)*Q.z)*(1.-ss(.0,.5,e+(k2-.5)*.5)); vec4 c=vec4(0.); c=ov(c,A.rgb,exp(-max(q-.8,0.)*3.4)*.16*A.a*(1.-ss(.1,.6,t))*ss(0.,.1,x)); c=ov(c,mix(I.rgb,I.rgb*1.9+.05,k2*.6),a); c=ov(c,A.rgb,ss(.56,.20,q+(k2-.5)*.5)*A.a*a*(1.-e)); float cf=1.-ss(.10,.55,t); c=ov(c,K.rgb,ss(.17,.02,q)*Q.x*cf*ss(.02,.2,x)*ss(1.,.8,x)); o=c*I.a; if(o.a<.004)discard; }`,

    // 산수화 능선: P=(솟음, 봉우리 수, 준법 짙기)
    mount: `float hh(float x,float s,float f){ float v=0.,a=.5; for(int i=0;i<4;i++){ float q=n(vec2(x*f+s,s*1.7)); v+=a*(1.-abs(q*2.-1.)); f*=2.1; a*=.52; } return v; }
      void main(){ float x=uv.x,y=1.-(uv.y*.5+.5); vec4 c=vec4(0.); float en=exp(-x*x*2.2); for(int i=0;i<3;i++){ float fi=float(i); float H=(hh(x*.5+.5,sd+fi*.31,.22*P.y)*1.05-.12)*en*(1.-fi*.24)*P.x; float d=H-y; if(d>0.){ float st=n(vec2(x*1.8+d*.7+sd,d*.55+fi)),s2=fine(vec2(x*1.2-d*.4,d*.35+sd)); float al=ss(0.,.012,d); float ton=ss(.0,.42,d)*.9; vec3 b=mix(I.rgb,A.rgb,sat(ton+.18*(2.-fi)+(st-.55)*P.z*1.3)); b=mix(b,I.rgb,ss(.55,.75,s2)*.55*ss(.5,.05,d)); al*=1.-ss(.15,.62,d+(st-.5)*.3)*.95; c=ov(c,b,al*(.55+.2*fi)); c=ov(c,I.rgb,ss(.012,.0,d)*.8*al); } } float e=(1.-ss(.62,1.,t))*ss(0.,.06,t+.01); o=c*I.a*e*ss(1.,.75,abs(x)); if(o.a<.004)discard; }`,

    // 뛰어드는 호랑이: 하북팽가 필살 그림에서 옮긴 획(vfxart.js)이 먹안개를 뚫고 나온다. P=(-, 눈빛, -, -)
    tiger: TIGER, tigers: TIGER,

    // 감아 오르는 기운: 원통을 도는 붓띠, 뒤로 돌아간 띠는 옅다. P=(감긴 바퀴, 도는 속도, 띠 굵기, 거칠기) Q=(0 위로 벌어짐 · 1 위로 모임, 띠 수, 밝은 날, 진하기)
    helix: `void main(){ float y=1.-(uv.y*.5+.5),x=uv.x; float R=mix(.40+.52*pow(y,.8),.92-.62*y,Q.x)*(1.+(n(vec2(y*.55-T*.005+sd,sd))-.5)*.34); float q=x/R; if(abs(q)>1.)discard; float ph=asin(q),gr=1.-pow(1.-sat(t/.30),3.),e=ss(.55,1.,t); vec4 c=vec4(0.);
      for(int i=0;i<2;i++){ float f=i==0?PI-ph:ph,fr=float(i); float s=f/(2.*PI); float v=(s+y*P.x-T*P.y*.01)*Q.y+sd; float id=floor(v),u=fract(v); float hs=fract(sin((id+1.)*12.98+sd*7.)*43.7); float w=P.z*(.55+.75*hs)*(.35+.65*gr)*(1.-.6*e); float st=fine(vec2(s*1.1+y*.20-T*.006,u*.55+hs)),st2=n(vec2(s*.9-T*.004,u*.8+hs)); float d=abs(u-.5)/max(w*.5,.01);
        float a=ss(1.05,.45,d+(st-.5)*1.1*P.w+(st2-.5)*.5+e*1.1)*ss(gr*1.08,gr*1.08-.16,y+(st2-.5)*.12)*ss(0.,.10,y)*ss(1.,.80,y)*ss(1.,.93,abs(q))*Q.w; float sh=mix(.42,1.,fr);
        c=ov(c,A.rgb,exp(-d*1.5)*.13*A.a*sh*(1.-e)*ss(gr,gr-.2,y)*ss(0.,.12,y)*ss(1.,.7,y)); c=ov(c,mix(I.rgb,I.rgb*1.7+.05,st*.7),a*sh); c=ov(c,A.rgb,a*sh*ss(.42,.72,st2+.18*(u-.5))*A.a*.9); float ed=ss(.16,.0,abs((u-.5)/max(w*.5,.01)+.72+(st-.5)*.4)); c=ov(c,K.rgb,ed*a*Q.z*mix(.35,1.,fr)*(1.-e)); }
      o=c*I.a; if(o.a<.004)discard; }`,

    // 집중선: 가장자리에서 가운데로 몰리는 먹선. P=(촘촘함, 빈 가운데, 떨림 속도, 굵기)
    focus: `void main(){ float r=length(uv); float an=atan(uv.y,uv.x)/(2.*PI)+.5; float j=floor(T*P.z)*.37+sd; float k=n(vec2(an*P.x,j)),k2=fine(vec2(an*P.x*.7,j*1.3)); float r0=P.y+.42*n2(vec2(an*P.x*1.3,j+.4)); float en=ss(0.,.10,t)*(1.-ss(.45,1.,t)); float a=ss(1.-P.w,1.-P.w+.10,k*.62+k2*.45)*ss(r0,r0+.45,r)*en; if(a<.004)discard; vec3 c=mix(I.rgb,A.rgb,ss(.62,.80,k2)*A.a); c=mix(c,K.rgb,ss(.80,.90,k2)*.9); o=vec4(c,1.)*a*I.a; }`,

    // 밀려오는 물결 (구름바다 · 피바다 · 독 · 검은 불): P=(높이, 물결 수, 거품, 흐름)
    wave: `void main(){ float x=uv.x,y=1.-(uv.y*.5+.5); float en=ss(0.,.20,t)*(1.-ss(.55,1.,t)),env=ss(1.,.45,abs(x)); vec4 c=vec4(0.);
      for(int i=0;i<3;i++){ float fi=float(i); float xx=x*P.y*(1.+fi*.18)+fi*.41+sd*3.-T*P.w*.01*(1.+fi*.45); float tr=fract(xx),id=floor(xx); float hs=fract(sin((id+fi*7.+1.)*12.98)*43.7); float cre=pow(tr,2.1)*(1.-ss(.80,1.,tr)); float wn=n(vec2(xx*.33,sd+fi*.3))-.5; float H=(.26+(.50+.35*hs)*cre+.34*wn)*P.x*en*env*(1.-fi*.24); float d=H-y; float fg=(cr(vec2(xx*1.5+sd,y*1.7-T*.004))-.42);
        float al=ss(-.012,.012,d+fg*.06*P.z); if(al<=0.)continue; float ln=fine(vec2(xx*.35+d*.25,d*1.15+fi*.3)),ln2=n(vec2(xx*.7-d*.5,d*.9)); vec3 b=mix(I.rgb,A.rgb,sat(.10+.95*ss(.40,.74,ln*.6+ln2*.5)*A.a)); b=mix(b,I.rgb,ss(.05,.45,d)*.35); float fo=ss(.085,.0,d+fg*.12)*ss(.10,.5,cre+.25); al*=(1.-ss(.45,1.,t+(ln2-.5)*.5))*ss(.0,.16,y+(ln2-.5)*.08); c=ov(c,b,al*(.80+.08*fi)); c=ov(c,K.rgb,fo*al*P.z); c=ov(c,I.rgb,ss(.020,.004,abs(d-.004))*al*.7*(1.-P.z*.5)); }
      o=c*I.a; if(o.a<.004)discard; }`,

    // 먹번개: 밝은 심 · 물든 빛 · 바깥은 먹. P=(굵기, 꺾임, 떨림 속도, 곁가지)
    bolt: `float px(float y,float j){ return ((n(vec2(y*.42+j,sd))-.5)*1.0+(fine(vec2(y*.23+j,sd+.3))-.5)*.42)*P.y*ss(-.05,.35,1.-abs(y*2.-1.)+.25); }
      void main(){ float y=uv.y*.5+.5,x=uv.x; float j=floor(T*P.z)*.173+sd; float hd=sat(t/.10); if(y>hd)discard; float e=1.-ss(.35,1.,t); float fl=.65+.35*step(.35,fract(sin(floor(T*.5)*91.7+sd*50.)*43.7)); float w=P.x*(1.-.55*y); float d=abs(x-px(y,j)); for(int i=0;i<5;i++){ float fi=float(i); float y0=.10+.17*fi,dy=y-y0; if(dy<0.||dy>.42||P.w<=0.)continue; float s=mod(fi+floor(sd*9.),2.)<1.?1.:-1.; float bx=px(y0,j)+s*dy*(1.0+.5*fract(sd*7.+fi*.37))+(n(vec2(dy*.9+fi,j))-.5)*.34*ss(0.,.08,dy); d=min(d,abs(x-bx)+w*.9*ss(0.,.42,dy)+w*(1.-P.w)); }
      vec4 c=vec4(0.); c=ov(c,A.rgb,exp(-d/w*.42)*.36*A.a*fl); c=ov(c,I.rgb,ss(w*1.9,w*1.0,d)*.85); c=ov(c,A.rgb,ss(w*1.05,w*.6,d)); c=ov(c,K.rgb,ss(w*.62,w*.18,d)); o=c*e*I.a*ss(1.,.94,y+.0); if(o.a<.004)discard; }`,

    // 허공에 가는 금: 유리처럼 깨져 조각마다 따로 사라진다. P=(촘촘함, 번지는 속도, 면 밝기, 금 굵기)
    shard: `vec2 h2(vec2 i){ return fract(sin(vec2(dot(i,vec2(127.1,311.7))+sd*31.,dot(i,vec2(269.5,183.3))+sd*57.))*43758.5); }
      void main(){ float r=length(uv); if(r>1.)discard; float g=1.-pow(1.-sat(t/P.y),3.); vec2 p=uv/(.26+r)*P.x; vec2 b=floor(p),f=fract(p); float F1=9.,F2=9.; vec2 id=vec2(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=vec2(float(x),float(y)); vec2 h=h2(b+q); float d=length(q+h*.92-f); if(d<F1){F2=F1;F1=d;id=b+q;}else if(d<F2)F2=d; } vec2 hh=h2(id+3.); float lv=1.-ss(.42+.40*hh.x,.56+.40*hh.x,t); float on=ss(g+.02,g-.06,r+(hh.y-.5)*.16)*lv; float wl=P.w*(1.3-r); float ln=ss(wl,wl*.25,F2-F1); float fa=(hh.x>.62?1.:0.)*(.35+.65*ss(.0,.8,F1))+.12; vec4 c=vec4(0.); c=ov(c,A.rgb,fa*P.z*on*ss(1.,.4,r)); c=ov(c,I.rgb,ss(wl*2.6,wl*.9,F2-F1)*on*.75*ss(1.,.7,r)); c=ov(c,K.rgb,ln*on*ss(1.,.7,r)); o=c*I.a; if(o.a<.004)discard; }`,

    // 날아가는 검기 초승달: 볼록한 쪽(+x)이 날. P=(두께, 결, 찢김, 0) Q=(날빛, 붉은 심, 속빛, 벌어진 각)
    moon: `void main(){ float ph=Q.w>0.?Q.w:.74,C=.55,Ro=1.42; vec2 p=vec2(uv.x+C,uv.y); float a=atan(p.y,p.x),r=length(p); float g=1.-pow(1.-sat(t/.16),3.); float w=abs(a)/(ph*mix(.35,1.,g)); if(w>1.)discard;
      float pf=pow(max(cos(w*PI*.5),0.),.72); float jg=(n(vec2(a*.7+sd,sd*3.))-.5); float R=Ro-.05*jg-.03*t; float th=max(P.x*pf*(1.+jg*.7),.004); float q=(R-r)/th; if(q<-.35||q>2.4)discard;
      float st=n(vec2(a*1.5+sd,r*.10*P.y-t*.10)),s2=fine(vec2(a*2.6+sd*2.,r*.12*P.y-t*.12)),cl=n2(vec2(a*.6+sd,r*.7-t*.4)); float hair=st*.55+s2*.45; float e=ss(.30,1.,t); vec4 c=vec4(0.);
      float drag=q-(hair-.5)*1.5*P.z; float body=ss(-.02,.03,q)*ss(1.05,.55,drag+e*1.25); 
      c=ov(c,A.rgb,exp(-abs(q-.1)*3.2)*.20*A.a*(1.-e)*pf);
      vec3 b=mix(I.rgb,I.rgb*1.9+.05,s2*.55); c=ov(c,b,body*(.92-.35*ss(.25,.9,q))); c=ov(c,A.rgb,body*ss(.52,.68,hair+.12*q)*.75*A.a); c=ov(c,A.rgb,ss(.05,.0,abs(q-.42-.10*(st-.5)))*body*.65*A.a*(1.-e)); c=ov(c,vec3(.72,.04,.07),ss(.055,.0,abs(q-.21-.06*(cl-.5)))*body*Q.y*(1.-e)*pf);
      float rim=ss(-.03,.0,q)*ss(.09+.10*pf,.0,q); c=ov(c,K.rgb,rim*Q.x*(1.-ss(.35,.9,t))*ss(0.,.25,pf)); c=ov(c,K.rgb,exp(-abs(q)*9.)*Q.z*(1.-e)*pf*.55); o=c*I.a*(1.-ss(.72,1.,t)); if(o.a<.004)discard; }`,

    // ---- 얼음 (그림은 iceart.js 가 코드로 구워 둔다. X: 색, Y: 면의 방향 · 모서리 · 뿌연 정도)
    // 솟는 얼음 수정: P=(칸, 솟는 시간, 스러지기 시작, 반짝임) Q=(비침 0~1, 땅에 묻힘 1, 막 언 빛, 0)
    ice: `const vec4 CE[18]=vec4[18](@CE); float hh(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23))+sd*7.)*43758.5); }
      void main(){ vec4 ce=CE[int(P.x+.5)]; float X0=uv.x*.5+.5,Y0=.5-uv.y*.5; float s=sat(t/P.y),q=s-1.; float g=1.+2.2*q*q*q+1.2*q*q; float y=mix(Y0/max(g,.02),g<1.?Y0+1.-g:Y0/g,Q.y); if(y>1.||y<0.)discard; float x=X0;
      vec2 u=ce.xy+vec2(x,y)*ce.zw; vec4 m=texture(X,u); if(m.a<.01)discard; vec4 a=texture(Y,u); vec3 c=m.rgb/m.a; vec2 nn=a.rg*2.-1.; float fid=fract(sin(dot(floor(nn*9.),vec2(41.3,17.7)))*913.7); float al=m.a;
      float ph=T*.045+sd*6.28; vec2 L=vec2(cos(ph),.35+.4*sin(ph*.7))*.62; float sp=pow(sat(1.-length(nn-L)*1.25),5.); c+=vec3(.75,.95,1.)*sp*P.w*.75; float bd=X0*.55+Y0-fract(t*1.7+sd)*2.2+.35; c+=vec3(.8,.95,1.)*exp(-bd*bd*160.)*P.w*(.25+.5*fid);
      float bi=exp(-s*3.2)*(1.-s*.6); c=mix(c,vec3(.90,.98,1.),bi*Q.z*(.55+.45*ss(.3,1.,y))); c+=vec3(.55,.85,1.)*a.b*bi*Q.z*.6;
      c=c*(1.+sp*.2); float lm=dot(c,vec3(.33)); al*=mix(1.,sat(.10+.42*ss(.62,1.,lm)+a.b*.75+a.a*.22+.5*ss(.16,.0,Y0)),Q.x); al*=mix(1.,ss(-.005,.045,Y0),Q.y);
      float k=P.z<.985?ss(P.z,1.,t):0.; if(k>0.){ vec2 cc=floor(vec2(X0*6.,Y0*9.)+vec2(n(uv*.5+sd),n2(uv*.5+sd))*2.4); float h=hh(cc); float v=1.-ss(h*.7,h*.7+.22,k); c=mix(vec3(.93,.99,1.),c,v); al*=v; }
      c=min(c,1.); o=vec4(c*al,al)*I.a; if(o.a<.004)discard; }`,

    // 깨진 얼음 조각: 얼음 그림을 금대로 잘라 한 조각만 보인다. P=(칸, 가로 번호, 세로 번호, 뒤집힌 각) Q=(가로 수, 세로 수, 씨앗, 0)
    icefrag: `const vec4 CE[18]=vec4[18](@CE); vec2 h2(vec2 i){ return fract(sin(vec2(dot(i,vec2(127.1,311.7))+Q.z*31.,dot(i,vec2(269.5,183.3))+Q.z*57.))*43758.5); }
      void main(){ vec4 ce=CE[int(P.x+.5)]; float cs=cos(P.w); vec2 q=vec2(uv.x,-uv.y); q.y/=max(abs(cs),.10); if(abs(q.y)>1.)discard; vec2 id=vec2(P.y,P.z); vec2 p=q*1.25+.5; vec2 b=floor(p); float F1=9.,F2=9.; vec2 w=vec2(9.); for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=b+vec2(float(x),float(y)); float d=length(g+.1+h2(g+id)*.8-p); if(d<F1){F2=F1;F1=d;w=g;}else if(d<F2)F2=d; } if(abs(w.x)+abs(w.y)>.5)discard;
      vec2 sc=(id+p)/Q.xy; if(sc.x<0.||sc.y<0.||sc.x>1.||sc.y>1.)discard; vec2 u=ce.xy+sc*ce.zw; vec4 m=texture(X,u); if(m.a<.05)discard; vec4 a=texture(Y,u); vec3 c=m.rgb/m.a; float ed=ss(.13,.02,F2-F1); c=mix(c,vec3(.92,.99,1.),ed*.85); float gl=pow(abs(sin(P.w*1.3+sd*6.)),14.); c=mix(c*(.72+.42*abs(cs)),vec3(1.),gl*.75); float al=m.a*mix(.9,1.,ed)*(1.-ss(.62,1.,t)); c=min(c,1.); o=vec4(c*al,al)*I.a; if(o.a<.004)discard; }`,

    // 얼음 검기: 날 뒤로 수정 갈기가 얼어붙어 따라온다. P=(시작각, 휩쓴 각, 두께, 갈기 촘촘함) Q=(찬 안개, 그려지는 속도, 날빛, 0)
    icearc: `float hh(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23))+sd*7.)*43758.5); }
      void main(){ float r=length(uv),an=atan(uv.y,uv.x),dir=sign(P.y),sw=abs(P.y); float s=mod(dir*(an-P.x),2.*PI)/sw; float hd=1.-pow(1.-sat(t/Q.y),3.),tl=ss(.30,1.,t)*.55; float over=s>1.?1.:0.; float L=s*sw; vec2 du=vec2(L/(8.*P.z)*P.w+sd,0.); vec2 gx=vec2(dFdx(uv.x),0.),gy=vec2(0.,dFdy(uv.y)); if(over>.5||r>1.02||s>hd+.002)discard;
      float u=sat((s-tl*.5)/max(hd-tl*.5,.001)); float wob=n(vec2(s*sw*.18+sd,sd*3.7))-.5; float pf=pow(sat(u),.60)*(1.-pow(u,14.)); float th=P.z*(pf+.01)*(1.+wob*.5); float R=.955-.03*wob; float q=(R-r)/max(th,.002); float e=ss(.34,1.,t); vec4 c=vec4(0.);
      float st=n(vec2(L*.10+sd,r*1.6+sd)),s2=fine(vec2(L*.05-t*.1+sd,r*1.9+sd)); // 결을 따라 흐르는 찬 기운
      float mist=ss(-.02,.25,q)*ss(2.1,.2,q+st*.9)*pf; c=ov(c,mix(vec3(.36,.68,.90),vec3(.90,.97,1.),ss(.25,.8,st*.6+s2*.5)),mist*(.35+.6*s2)*Q.x*(1.-ss(.45,1.,t+(st-.5)*.3)));
      float hal=exp(-abs(q+.02)*4.5)*pf*(1.-e); c=ov(c,vec3(.42,.78,1.),hal*.45);
      float v=q; if(v>=0.&&v<1.){ vec2 b=vec2(0.,.875),z=vec2(1.,.125); vec2 uvv=vec2(fract(du.x),b.y+clamp(v,.004,.992)*z.y); float dr=fwidth(r); vec2 g1=vec2(dr/(8.*P.z)*P.w,0.),g2=vec2(0.,dr/max(th,.01)*z.y); vec4 m=textureGrad(X,uvv,g1,g2); if(m.a>.01){ vec4 a=textureGrad(Y,uvv,g1,g2); vec3 k=m.rgb/m.a; vec2 nn=a.rg*2.-1.; float fid=hh(floor(nn*7.)+floor(vec2(L*7.,v*2.))); k*=mix(.80,1.06,ss(.0,.8,v)); float al=m.a*(1.-ss(fid*.55+.05,fid*.55+.30,e*1.05+(1.-u)*.30*ss(.1,.5,t))); vec2 lt=vec2(cos(L*3.-t*9.),sin(L*3.-t*9.))*.5; float sp=pow(sat(1.-length(nn-lt)*1.2),4.); k+=vec3(.8,.95,1.)*sp*.8; k=mix(k,vec3(.93,.99,1.),exp(-(hd-s)*9.)*.55+exp(-v*5.)*.35); c=ov(c,min(k,1.),al*ss(0.,.10,u)); } }
      float ln=ss(.0,-.012,-(q*th)+.0)*0.+exp(-pow((R-r)/.0065,2.))*pf; c=ov(c,vec3(1.),ln*Q.z*(1.-ss(.4,.95,t))); float l2=exp(-pow((R-r-th*.16)/.0045,2.))*pf*ss(.3,.6,st); c=ov(c,vec3(.95,1.,1.),l2*.7*(1.-e));
      vec2 gp=vec2(L*9.,r*16.); vec2 gi=floor(gp); float gh=hh(gi); vec2 gf=fract(gp)-.5-(vec2(hh(gi+7.),hh(gi+13.))-.5)*.6; float tw=step(.80,gh)*ss(.0,.2,q+.3)*ss(2.4,1.2,q)*pow(abs(sin(t*9.+gh*40.)),3.); c=ov(c,vec3(1.),(ss(.16,.0,length(gf))+ss(.5,.0,abs(gf.x))*ss(.05,.0,abs(gf.y))+ss(.5,.0,abs(gf.y))*ss(.05,.0,abs(gf.x)))*tw*pf*(1.-ss(.8,1.,t)));
      o=c*I.a; if(o.a<.004)discard; }`,

    // 커다란 눈 결정: P=(회전, 드러남, 빛, 0 · 1 어느 송이)
    flake: `void main(){ float r=length(uv); if(r>1.)discard; vec2 p=rot(P.x)*uv; vec2 u=vec2((p.x*.5+.5)*.5+.5*P.w,p.y*.5+.5); vec4 m=texture(X,u); float on=ss(P.y,P.y-.14,r+(n(uv*.7+sd)-.5)*.10); float e=(1.-ss(.68,1.,t+(n2(uv*.9+sd)-.5)*.4))*ss(0.,.05,t+.01); vec4 c=vec4(0.); c=ov(c,vec3(.45,.80,1.),exp(-r*2.4)*.30*P.z*on*ss(1.,.7,r)); vec3 q=m.rgb/max(m.a,.004); float ha=textureLod(X,u,4.).a; c=ov(c,vec3(.50,.82,1.),ha*.35*on*P.z*ss(1.,.85,r));
      float a=atan(p.y,p.x); float swp=pow(.5+.5*cos(a*1.-T*.07+r*3.+sd*6.),8.); vec3 b=mix(vec3(.16,.44,.70),vec3(.62,.88,1.),ss(.15,.55,q.r)); b=mix(b,vec3(1.),ss(.50,.85,q.r)); b=mix(b,vec3(.97,1.,1.),q.g*.55); b+=swp*.5; c=ov(c,min(b,1.),m.a*on*(.66+.30*ss(.3,.8,q.r)+.3*q.g)); c=ov(c,vec3(1.),exp(-abs(r-P.y)*15.)*P.z*.55*ss(1.2,.9,P.y)*(.25+.75*m.a)*step(r,P.y+.1)); o=c*I.a*e; if(o.a<.004)discard; }`,

    // 흩날리는 작은 눈송이: P=(돌아간 각, 기운 각, 어느 송이, 0)
    snow: `void main(){ vec2 p=rot(P.x)*uv; float ct=cos(P.y); p.y/=max(abs(ct),.14); if(abs(p.y)>1.||abs(p.x)>1.)discard; float r=length(p); vec2 u=vec2((p.x*.5+.5)*.5+.5*P.z,p.y*.5+.5); vec4 m=texture(X,u); float gl=pow(abs(sin(P.y*1.+sd*6.)),10.); vec4 c=vec4(0.); c=ov(c,vec3(.62,.88,1.),exp(-r*r*5.)*.30); vec3 q=m.rgb/max(m.a,.004); c=ov(c,min(mix(vec3(.30,.58,.84),vec3(.97,1.,1.),ss(.30,.72,q.r))+gl*.45,1.),m.a*.96); o=c*I.a*(1.-ss(.6,1.,t))*ss(0.,.08,t+.01); if(o.a<.004)discard; }`,

    // 얼어붙는 바닥: P=(번지는 속도, 빛, 녹기 시작, 0)
    icefloor: `void main(){ float r=length(uv); if(r>1.)discard; float an=sd*6.28; vec2 p=rot(an)*uv; vec2 u=p*.5+.5; vec4 m=texture(X,u); if(m.a<.01)discard; vec4 a=texture(Y,u); float g=(1.-pow(1.-sat(t/P.x),3.))*1.12; float d=g-a.r; if(d<-.02)discard; float on=ss(-.02,.03,d); vec3 c=m.rgb/m.a; float fr=ss(.12,.0,d); c=mix(c,vec3(.95,1.,1.),fr*.9); float bd=uv.x*.8+uv.y*.4-(fract(t*1.4+sd)*3.4-1.7); c+=vec3(.75,.93,1.)*exp(-bd*bd*22.)*(.18+.5*a.b); float tw=pow(abs(sin(T*.09+a.a*50.+p.x*40.+p.y*63.)),12.); c+=ss(.3,.9,a.a)*tw; c+=vec3(.5,.85,1.)*exp(-r*3.)*P.y*(1.-ss(.05,.7,t)); float al=m.a*on*.94; float k=ss(P.z,1.,t); al*=1.-ss(a.r*0.+(1.-a.r)*.6,(1.-a.r)*.6+.4,k*1.0); c=min(c,1.); o=vec4(c*al,al)*I.a; if(o.a<.004)discard; }`,

    // 찬 안개: 땅을 타고 흐르며 위쪽이 빛을 받아 환하다. P=(짙기, 결, 흐름, 위로 피어오름)
    fog: `void main(){ vec2 p=uv; float r=length(p*vec2(1.,1.05)); if(r>1.)discard; float a2=M.z/max(M.w,.01); vec2 q=vec2(p.x*min(a2,3.),p.y)*.26*P.y; vec2 w=vec2(n(q*.9+vec2(sd-t*P.z,sd)),n2(q*.9+vec2(-sd,t*P.w)))-.5; float d1=n(q+w*.45+vec2(t*P.z*.6+sd,t*P.w*.5)),d2=n2(q*2.1+w*.6-vec2(sd,-t*P.w*.8)),d3=fine(q*1.3+w*.5+sd); float d=d1*.58+d2*.30+d3*.12; float b=ss(1.,.15,r+(d2-.5)*.35); float den=ss(.30,.78,d*(.45+.75*b))*b; float e=ss(0.,.16,t)*(1.-ss(.45,1.,t+(d1-.5)*.35)); float up=n(q+w*.45+vec2(t*P.z*.6+sd,t*P.w*.5-.05)); float li=sat(.55+(d1-up)*5.-p.y*.35); vec3 c=mix(vec3(.42,.66,.84),vec3(.97,1.,1.),li); float al=sat(den*1.25)*P.x*e*I.a; o=vec4(c*al,al); if(o.a<.004)discard; }`,

    // 눈보라: 깊이가 다른 눈발 네 겹 (가까울수록 크고 흐리며 빠르다) + 바람에 쓸리는 찬 안개. P=(기울기, 빠르기, 짙기, 안개)
    blizz: `void main(){ float e=ss(0.,.15,t)*(1.-ss(.65,1.,t)); vec4 c=vec4(0.); float asp=M.z/M.w; vec2 p0=vec2(uv.x*asp,uv.y); float env=ss(1.,.55,abs(uv.x))*ss(1.,.6,abs(uv.y)); vec2 pw=vec2(p0.x-p0.y*.2,p0.y-p0.x*P.x); float f1=n(vec2(pw.x*.10-T*.0060*P.y,pw.y*.42+sd)),f2=n2(vec2(pw.x*.22-T*.0105*P.y,pw.y*.95+sd)),f3=fine(vec2(pw.x*.07-T*.0080*P.y,pw.y*.55+sd)); float fg=f1*.5+f2*.33+f3*.2; c=ov(c,mix(vec3(.55,.76,.90),vec3(.97,1.,1.),ss(.35,.75,f2*.6+f1*.4)),ss(.44,.86,fg)*P.w*.62);
      for(int i=0;i<4;i++){ float fi=float(i); float sc=22.-fi*5.2; vec2 p=pw; p.x-=T*.0085*P.y*(1.+fi*.75); p.y-=T*.0016*(1.+fi); p.y+=sin(p.x*1.7+fi*2.+T*.013)*.05; vec2 q=p*vec2(sc*.62,sc)+fi*17.3+sd*3.; vec2 id=floor(q),f=fract(q)-.5; float h=fract(sin(dot(id,vec2(12.99,78.23))+fi*3.1)*43758.5),hh=fract(h*91.7),h3=fract(h*37.3); vec2 of=vec2(h-.5,hh-.5)*.5; float s=step(1.-P.z*.75,h3); vec2 d=f-of; d.x*=.62; float rr=(.045+.12*hh*hh)*(1.+fi*.12); float a=ss(rr,rr*(.30-.07*fi),length(d*vec2(.75,1.)))*s; c=ov(c,vec3(.97,1.,1.),a*(.35+.5*h)*(1.-.12*fi)); }
      o=c*I.a*e*env; if(o.a<.004)discard; }`,

    // 먹 자국 (바닥에 떨어진 얼룩)
    splat: `void main(){ float r=length(uv); float a=atan(uv.y,uv.x)/(2.*PI); float k=n(vec2(a*2.+sd,sd)),k2=fine(vec2(a*3.+sd,sd*2.)); float R=.36+.34*pow(k,1.5)+.30*pow(k2,4.); float d=R-r+(n(uv*.5+sd)-.5)*.2; float al=ss(0.,.05,d); for(int i=0;i<9;i++){ float fi=float(i)+sd*7.; float aa=fi*2.4,rr=.55+.35*fract(fi*.618); vec2 c=vec2(cos(aa),sin(aa))*rr; al=max(al,ss(.0,.02,.02+.06*fract(fi*.37)-length(uv-c))); } al*=.75+.35*n(uv*.7+sd); o=vec4(I.rgb,1.)*sat(al)*ss(1.,.9,r)*I.a; }`,
  };
  // 텍스처를 많이 읽지 않는 조각들은 어떤 기기에서도 가볍다. 켤 수 없으면(G.vfx.ok=false) 2D 붓획으로 대신한다.

  function noiseTex() {
    const S = 256, rnd = G.seeded(20411), out = new Uint8Array(S * S * 4);
    const layer = (cell, sharp) => { const m = S / cell, g = new Float32Array(m * m); for (let i = 0; i < g.length; i++) g[i] = rnd(); const f = new Float32Array(S * S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const gx = x / cell, gy = y / cell, x0 = gx | 0, y0 = gy | 0; let u = gx - x0, v = gy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const x1 = (x0 + 1) % m, y1 = (y0 + 1) % m;
        f[y * S + x] = (g[y0 * m + x0] * (1 - u) + g[y0 * m + x1] * u) * (1 - v) + (g[y1 * m + x0] * (1 - u) + g[y1 * m + x1] * u) * v; } return f; };
    const fbm = (cells, gain) => { const f = new Float32Array(S * S); let a = 1; for (const c of cells) { const l = layer(c); for (let i = 0; i < f.length; i++) f[i] += l[i] * a; a *= gain; } let lo = 1e9, hi = -1e9; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < f.length; i++) f[i] = (f[i] - lo) / (hi - lo); return f; };
    const A = fbm([64, 32, 16, 8, 4], 0.55), B = fbm([64, 32, 16, 8, 4], 0.55), D = fbm([8, 4, 2, 1], 0.8), C = fbm([32, 16, 8, 4], 0.5);
    for (let i = 0; i < S * S; i++) { out[i * 4] = A[i] * 255; out[i * 4 + 1] = B[i] * 255; out[i * 4 + 2] = Math.min(1, Math.abs(C[i] * 2 - 1) * 1.7) * 255; out[i * 4 + 3] = G.clamp((D[i] - 0.5) * 1.5 + 0.5, 0, 1) * 255; }
    return { S, out };
  }

  const V = G.vfx = {
    ok: false, prog: {}, buf: new Float32Array(NF * 1200), T: 0,
    init() {
      if (this.ok || this.dead) return this.ok;
      try {
        const cv = this.cv = G.makeCanvas(16, 16);
        const gl = this.gl = cv.getContext('webgl2', { failIfMajorPerformanceCaveat: !G.softGL, alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
        if (!gl) { this.dead = true; return false; }
        const slow = G.slowGL(gl);
        cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; });
        cv.addEventListener('webglcontextrestored', () => { this.prog = {}; this.setup(); });
        this.setup(); if (slow && this.ok) { this.ok = false; this.soft = true; this.dead = true; this.tiles = new Map(); this.px = 0; } // 매 프레임 그리기엔 느리다: 조각을 구워 두고 쓴다
        if (this.ok || this.soft) { this.size(24, 24); for (const k in this.prog) this.draw([{ k, x: 12, y: 12, w: 24, h: 24, t: 0.4, sd: 0.3, a: 1, I: [0, 0, 0], A: [0, 0, 0], K: [0, 0, 0] }], [0, 0, 1], 24, 24); } // 모든 셰이더를 한 번씩 돌려 둔다
        this.ready = true; if (this.soft) G.lv = 1;
        return this.ok;
      } catch (e) { console.warn('이펙트 엔진을 켜지 못함', e); this.dead = true; return false; }
    },
    setup() {
      if (G.vfxart) G.vfxart.reset();
      const gl = this.gl, sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      gl.getExtension('KHR_parallel_shader_compile');
      const vs = sh(gl.VERTEX_SHADER, VS), P = {}, ce = (G.ICERECT || []).map((r) => `vec4(${r.map((v) => v.toFixed(6)).join()})`).join();
      for (const k in FS) { const p = gl.createProgram(), fs = sh(gl.FRAGMENT_SHADER, HEAD + FS[k].replace('@CE', ce)); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); P[k] = [p, fs]; }
      for (const k in P) { const [p, fs] = P[k]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error('셰이더 ' + k + ': ' + (gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(p))); continue; }
        this.prog[k] = { p, C: gl.getUniformLocation(p, 'C'), V: gl.getUniformLocation(p, 'V'), T: gl.getUniformLocation(p, 'T'), N: gl.getUniformLocation(p, 'N'), X: gl.getUniformLocation(p, 'X'), Y: gl.getUniformLocation(p, 'Y') }; }
      const nt = this.nt || (this.nt = noiseTex()), tx = this.ntex = this.tx0 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, nt.S, nt.S, 0, gl.RGBA, gl.UNSIGNED_BYTE, nt.out); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
      const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 7; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribDivisor(i + 1, 1); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
      this.ok = Object.keys(this.prog).length > 0;
    },
    size(w, h) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } },
    // 조각 목록을 그린다. C = [옮김x, 옮김y, 크기] (월드 → 논리 화면), vw·vh = 논리 화면 크기
    draw(list, C, vw, vh) {
      const gl = this.gl, B = this.buf, max = 1200;
      gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clear(gl.COLOR_BUFFER_BIT); if (!list.length) return;
      gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib);
      const runs = []; let n = 0, cur = null;
      for (const p of list) {
        if (n >= max) break; if (!this.prog[p.k]) continue;
        if ((G.vfxart.has(p.k)) && this.ready && !G.vfxart.tx[p.k]) { G.vfxart.warm(p.k); continue; } // 아직 굽는 중
        if (!cur || cur.k !== p.k) { cur = { k: p.k, a: n, c: 0 }; runs.push(cur); }
        cur.c++; const o = n++ * NF, P = p.P || Z, Q = p.Q || Z, i = p.I, a = p.A, c = p.K;
        B[o] = p.x; B[o + 1] = p.y; B[o + 2] = p.w / 2; B[o + 3] = p.h / 2; B[o + 4] = p.rot || 0; B[o + 5] = p.fx ? -1 : 1; B[o + 6] = p.t; B[o + 7] = p.sd;
        B[o + 8] = P[0]; B[o + 9] = P[1]; B[o + 10] = P[2]; B[o + 11] = P[3]; B[o + 12] = Q[0]; B[o + 13] = Q[1]; B[o + 14] = Q[2]; B[o + 15] = Q[3];
        B[o + 16] = i[0]; B[o + 17] = i[1]; B[o + 18] = i[2]; B[o + 19] = p.a; B[o + 20] = a[0]; B[o + 21] = a[1]; B[o + 22] = a[2]; B[o + 23] = p.aa ?? 1; B[o + 24] = c[0]; B[o + 25] = c[1]; B[o + 26] = c[2]; B[o + 27] = p.ka || 0;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, B, 0, n * NF);
      for (const r of runs) {
        const g = this.prog[r.k]; gl.useProgram(g.p); gl.uniform4f(g.C, C[0], C[1], C[2], 0); gl.uniform2f(g.V, vw, vh); gl.uniform1f(g.T, this.T); gl.uniform1i(g.N, 0);
        if (g.X) { gl.uniform1i(g.X, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (G.vfxart && G.vfxart.tx[r.k]) || this.ntex); gl.activeTexture(gl.TEXTURE0); }
        if (g.Y) { gl.uniform1i(g.Y, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, (G.vfxart && G.vfxart.ty[r.k]) || this.ntex); gl.activeTexture(gl.TEXTURE0); }
        for (let i = 0; i < 7; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, NF * 4, (r.a * NF + i * 4) * 4);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, r.c);
      }
    },
    // 느린 기기용: 같은 모양의 조각을 단계별로 한 번만 구워 재사용한다. 한 프레임에 굽는 수는 정해 둔다
    tile(p) {
      const N = p.k === 'part' ? 1 : p.k === 'smoke' || p.k === 'glow' ? 5 : 8, ti = Math.min(N - 1, p.t * N | 0), r = (v, q) => Math.round(v * q) / q;
      const P = p.P || Z, Q = p.Q || Z, asp = Math.round(Math.log2(Math.max(0.02, p.w / p.h)) * 3), big = p.k === 'part' ? 0 : Math.max(p.w, p.h) > 520 ? 2 : 1, sp = p.k === 'part' ? 1.3 : 6;
      const base = p.k + asp + '/' + big + '/' + (p.sd * 2 | 0) + '/' + r(P[0], 6) + ',' + (p.k === 'part' ? r(P[1] % 6.283, sp) : r(P[1], sp)) + ',' + r(P[2], 6) + ',' + r(P[3], 6) + '/' + Q.map((v) => r(v, 5)).join() + '/' + p.I.concat(p.A, p.K).map((v) => v * 12 | 0).join('') + r(p.aa ?? 1, 4) + r(p.ka || 0, 4) + '/';
      let c = this.tiles.get(base + ti);
      const art = G.vfxart.has(p.k); if (art && !G.vfxart.tx[p.k]) { G.vfxart.warm(p.k); return null; }
      if (!c && this.left > 0 && (this.left > 9 || performance.now() < this.until)) {
        this.left--;
        const m = art ? 460 : [64, 200, 320][big], s = Math.min(1, m / Math.max(p.w, p.h)), bw = Math.max(6, Math.ceil(p.w * s)), bh = Math.max(6, Math.ceil(p.h * s));
        this.size(bw, bh); this.draw([{ ...p, x: p.w / 2, y: p.h / 2, rot: 0, fx: false, a: 1, t: N === 1 ? 0.3 : (ti + 0.5) / N, sd: (p.sd * 2 | 0) * 0.5 + 0.21 }], [0, 0, 1], p.w, p.h);
        c = G.makeCanvas(bw, bh); c.getContext('2d').drawImage(this.cv, 0, 0); this.tiles.set(base + ti, c); this.px += bw * bh;
        if (this.px > 24e6) for (const [k, v] of this.tiles) { this.tiles.delete(k); this.px -= v.width * v.height; if (this.px < 18e6) break; }
      }
      for (let d = 1; !c && d < N; d++) c = this.tiles.get(base + (ti - d)) || this.tiles.get(base + (ti + d));
      return c;
    },
    // 조각 하나를 작은 캔버스로 구워 둔다 (바닥 얼룩 · 떠다니는 꽃잎처럼 늘 나오는 것)
    bake(p, w, h) {
      const ow = this.cv.width, oh = this.cv.height; this.size(w, h);
      this.draw([Object.assign({ x: w / 2, y: h / 2, w, h, t: 0.3, sd: 0.3, a: 1 }, p)], [0, 0, 1], w, h);
      const c = G.makeCanvas(w, h); c.getContext('2d').drawImage(this.cv, 0, 0); this.size(ow, oh); return c;
    },
  };
  const Z = [0, 0, 0, 0];
  G.rgb = (h) => h.length === 4 ? G.rgb('#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]) : [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
})(window.G);
