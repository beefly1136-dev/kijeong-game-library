import sys,subprocess,numpy as np
from scipy.signal import stft,welch
def load(f,sr=44100):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(b,np.float32).astype(float)
def rep(name,x,sr=44100):
    pk=np.abs(x).max(); 
    w=int(.01*sr); e=np.sqrt(np.convolve(x**2,np.ones(w)/w,'same')); i=e.argmax()
    on=np.argmax(e>e.max()*.05)/sr; att=i/sr-on; j=np.where(e>e.max()*10**(-30/20))[0]; dur=(j[-1]-j[0])/sr
    f,P=welch(x,sr,nperseg=4096 if len(x)>=4096 else len(x)); T=P.sum()
    b=lambda a,c:100*P[(f>=a)&(f<c)].sum()/T
    cen=(f*P).sum()/T; 
    q=P[(f>150)&(f<12000)]; flat=np.exp(np.log(q+1e-20).mean())/(q.mean()+1e-20)
    k=int(.05*sr); m50=20*np.log10(np.sqrt(np.convolve(x**2,np.ones(k)/k,'same').max())+1e-9)
    print(f'{name:22s} len{len(x)/sr:5.2f} dur{dur:5.2f} on{on*1000:4.0f} att{att*1000:4.0f}ms pk{pk:5.2f} rms50 {m50:6.1f}dB cen{cen:6.0f} | <120 {b(20,120):4.0f} 120-500 {b(120,500):4.0f} .5-2k {b(500,2000):4.0f} 2-5k {b(2000,5000):4.0f} >5k {b(5000,22050):4.0f} flat {flat:.3f}')
if __name__=='__main__':
    for f in sys.argv[1:]: rep(f.split('/')[-1],load(f))
