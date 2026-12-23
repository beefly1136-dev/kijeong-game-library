# 강호유랑 효과음 제작기: 외부 음원 없이 물리적인 요소(접촉 · 살 · 몸통 · 쇠 · 바람)를 겹쳐 만든다
import numpy as np
from scipy.signal import resample_poly, butter, sosfilt, sosfiltfilt, fftconvolve
SR=44100
class K:                      # 소리 한 개를 만드는 동안 쓰는 난수
    r=np.random.default_rng(1)
def seed(s): K.r=np.random.default_rng(s)
U=lambda a,b: K.r.uniform(a,b)
N=lambda d: int(round(d*SR))
T=lambda n: np.arange(n)/SR
db=lambda x: 10**(x/20)
def bp(x,lo,hi,o=2):
    lo=max(20,lo); hi=min(SR*.47,hi); return sosfilt(butter(o,[lo,hi],'bandpass',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.47),'lowpass',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'highpass',fs=SR,output='sos'),x)
def white(n): return K.r.standard_normal(n)
def dec(n,tau,att=.0004): t=T(n); return (1-np.exp(-t/att))*np.exp(-t/tau)
def drive(x,g):               # 4배로 늘려서 눌러 준다 (찌그러진 고음이 접혀 들어오지 않게)
    y=resample_poly(x,4,1); y=np.tanh(y*g)/np.tanh(g); return resample_poly(y,1,4)[:len(x)]
def mix(d,*parts):            # (소리, 시작초, 크기)
    out=np.zeros(N(d))
    for x,t,g in parts:
        i=N(t); m=min(len(x),len(out)-i)
        if m>0: out[i:i+m]+=x[:m]*g
    return out
def norm(x): return x/(np.abs(x).max()+1e-9)
# ---- 시간에 따라 움직이는 띠 잡음 (바람 · 베임)
def sweep(n,f,q,x=None):
    x=white(n) if x is None else x; f=np.minimum(np.broadcast_to(f,(n,)),SR/6.5); y=np.empty(n); lo=ba=0.; F=2*np.sin(np.pi*f/SR); Q=np.broadcast_to(1/np.asarray(q,float),(n,))
    for i in range(n):
        lo+=F[i]*ba; h=x[i]-lo-Q[i]*ba; ba+=F[i]*h; y[i]=ba
    return y*Q
def curve(n,pts):             # [(위치0~1, 값)] 부드럽게 (로그 보간)
    p=np.array(pts,float); u=np.linspace(0,1,n); return np.exp(np.interp(u,p[:,0],np.log(np.maximum(p[:,1],1e-4))))
# ---- 접촉: 아주 짧은 '딱'
def crack(lo=1800,hi=9000,tau=.0022,d=.03):
    n=N(d); x=bp(white(n)*dec(n,tau,.00005),lo,hi); return norm(x)
# ---- 살 · 옷이 눌리는 '퍽': 여러 점이 아주 조금씩 어긋나 닿는다
def slap(lo,hi,tau,k=5,spread=.009,d=.2):
    n=N(d); out=np.zeros(n)
    for j in range(k):
        i=N(0 if j==0 else abs(K.r.normal(0,spread))); m=n-i
        out[i:]+=bp(white(m)*dec(m,tau*U(.6,1.3),.0003),lo*U(.8,1.25),hi*U(.8,1.2))*(1 if j==0 else U(.35,.85))
    return norm(out)
# ---- 몸통: 음이 빠르게 떨어지는 '쿵'. 눌러서 중음 배음을 만들면 작은 스피커에서도 들린다
def thump(f0,f1,pt,tau,d,g=2.4,wob=.03):
    n=N(d); t=T(n); f=(f1+(f0-f1)*np.exp(-t/pt))*(1+wob*np.interp(t,np.linspace(0,d,12),K.r.standard_normal(12)))
    x=np.sin(2*np.pi*np.cumsum(f)/SR+U(0,.6))*dec(n,tau,.0012); return norm(drive(x,g)*np.exp(-t/(tau*2.2)))
# ---- 알갱이: 젖은 베임 · 옷 · 흙 · 부스러기
def grains(d,rate,lo,hi,env,gt=.0016):
    n=N(d); u=np.linspace(0,1,n); e=np.interp(u,[p[0] for p in env],[p[1] for p in env])
    imp=(K.r.random(n)<rate*e/SR)*K.r.normal(0,1,n)*np.sqrt(e+1e-6)
    m=N(gt*8); ker=white(m)*np.exp(-T(m)/gt); return norm(bp(fftconvolve(imp,ker)[:n],lo,hi))
# ---- 쇠: 배음이 맞지 않는 진동 여러 개. 음정이 들리지 않게 빽빽하고 짧게
def steel(base,k,tau,d,bright=1.,spread=9.,beat=6.,hit=.0006):
    n=N(d); t=T(n); out=np.zeros(n)
    fr=np.sort(base*np.exp(K.r.uniform(0,np.log(spread),k)))
    for f in fr:
        if f>17000: continue
        a=(f/base)**(-.55/bright)*U(.45,1); ta=tau*(base/f)**.45*U(.6,1.3)
        for q in(0,1): out+=a*(.6 if q else 1)*np.sin(2*np.pi*(f+q*U(1,beat))*t+U(0,6.28))*np.exp(-t/ta)
    return norm(out*(1-np.exp(-t/hit)))
def scrape(d,f0,f1,rough,env,q=2.2):  # 날이 스치는 소리
    n=N(d); x=sweep(n,curve(n,[(0,f0),(1,f1)]),q)
    am=1+.8*np.sign(np.sin(2*np.pi*np.cumsum(rough*(1+.25*lp(white(n),60)*8))/SR))*K.r.random(n)**.3
    return norm(x*am*np.interp(np.linspace(0,1,n),[p[0] for p in env],[p[1] for p in env]))
def whoosh(d,peak,lo,hi,q=1.1,tail=.35,rough=0.): # 휘두름: 가까워질 때 높고 커지고 지나가며 낮아진다
    n=N(d); u=np.linspace(0,1,n); e=np.where(u<peak,(u/peak)**2.2,np.exp(-(u-peak)/(tail*(1-peak))*1.9))*np.clip((1-u)/.12,0,1)
    f=curve(n,[(0,lo),(peak,hi),(1,lo*.75)]); x=sweep(n,f,q)+.35*sweep(n,f*2.3,q*1.4)
    if rough: x*=1+rough*norm(lp(white(n),55))
    return norm(x*e)
def swirl(d,env,lo,hi): # 넓은 바람 · 기운
    n=N(d); u=np.linspace(0,1,n); e=np.interp(u,[p[0] for p in env],[p[1] for p in env]); return norm(bp(white(n),lo,hi)*e*(1+.35*norm(lp(white(n),9))))
def room(x,size,amt,damp=4200,pre=.006): # 짧은 공간 울림
    n=N(size); ir=lp(white(n),damp)*np.exp(-T(n)/(size*.24)); 
    for _ in range(7): ir[N(U(.004,min(.045,size*.5)))]+=U(-6,6)
    ir=norm(ir); w=hp(fftconvolve(x,ir),160); w*=np.sqrt((x**2).sum()/((w**2).sum()+1e-9)); out=np.zeros(len(x)+n+N(pre)); out[:len(x)]=x; out[N(pre):N(pre)+len(w)]+=w[:len(out)-N(pre)]*amt; return out
def tilt(x,lo,mid,hi_): # 저 · 중 · 고 크기 손질
    a=lp(x,180); c=hp(x,3200); return a*db(lo)+(x-a-c)*db(mid)+c*db(hi_)
def master(x,rms,ceil=-1.,clip=1.6,hpf=32,trim=-52):
    x=hp(x,hpf); x=norm(x); 
    if clip: x=drive(x,clip)                  # 봉우리를 눌러 단단하게
    k=N(.05); m=np.sqrt(np.convolve(x**2,np.ones(k)/k,'same').max()); g=min(db(rms)/m,1e9); x=x*g; c=db(ceil)
    x=np.where(np.abs(x)>c*.8,np.sign(x)*(c*.8+c*.2*np.tanh((np.abs(x)-c*.8)/(c*.2))),x)
    w=N(.004); e=np.sqrt(np.convolve(x**2,np.ones(w)/w,'same')); j=np.where(e>e.max()*db(trim))[0]; x=x[:min(len(x),j[-1]+N(.01))]
    f=min(N(.02),len(x)//4); x[-f:]*=np.linspace(1,0,f)**1.5; return x
# ---- 균형: 저음(<150) · 고음(>5k) 비중의 윗선을 정하고 넘치면 줄인다
def share(x):
    X=np.abs(np.fft.rfft(x,1<<int(np.ceil(np.log2(len(x))))))**2; f=np.linspace(0,SR/2,len(X)); s=X.sum()+1e-12; return X[f<150].sum()/s, X[f>5000].sum()/s
def balance(x,lo,hi):
    for _ in range(14):
        a,b=share(x)
        if a>lo*1.04: l=lp(x,170,1); x=x-l*(1-max(.45,np.sqrt(lo*(1-a)/(a*(1-lo)))))
        if b>hi*1.04: h=hp(x,4600,1); x=x-h*(1-max(.45,np.sqrt(hi*(1-b)/(b*(1-hi)))))
        if a<=lo*1.04 and b<=hi*1.04: break
    return x
def kw(x):  # 귀에 들리는 크기에 가깝게 (저음은 덜, 2~5k 는 더)
    return hp(x,90,1)+.45*bp(x,1800,6500,1)
def loud(x,d=.05): k=N(d); return 20*np.log10(np.sqrt(np.convolve(kw(x)**2,np.ones(k)/k,'full').max())+1e-9)
def master2(x,L,lo,hi,ceil=-.8,clip=1.6,trim=-46,head=True):
    x=balance(hp(x,38),lo,hi); x=drive(norm(x),clip) if clip else x; x=balance(x,lo,hi); c=db(ceil)
    for _ in range(4):
        x=x*db(L-loud(x)); x=np.where(np.abs(x)>c*.75,np.sign(x)*(c*.75+c*.25*np.tanh((np.abs(x)-c*.75)/(c*.25))),x)
    w=N(.004); e=np.sqrt(np.convolve(x**2,np.ones(w)/w,'same')); j=np.where(e>e.max()*db(trim))[0]; i=max(0,j[0]-N(.001)) if head else 0; x=x[i:min(len(x),j[-1]+N(.01))].copy()
    f=min(N(.03),len(x)//4); x[-f:]*=np.linspace(1,0,f)**1.5; return x

# 쇠끼리 부딪힘: 배음 수백 개를 촘촘히 겹쳐 한 음이 도드라지지 않는다
def clash(lo,hi,tau,d,k=260):
    n=N(d); t=T(n); out=np.zeros(n)
    for f in lo*np.exp(K.r.uniform(0,np.log(hi/lo),k)): out+=(f/lo)**-.35*U(.5,1)*np.sin(2*np.pi*f*t+U(0,6.28))*np.exp(-t/(tau*(lo*2/f)**.35*U(.7,1.2)))
    return norm(out*(1-np.exp(-t/.0005)))
