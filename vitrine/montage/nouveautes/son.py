import numpy as np, subprocess, wave, os
from scipy.signal import lfilter, butter
R=48000; DUREE=120; n=int(R*DUREE); rng=np.random.default_rng(2)
def lire(f,filtre=None): 
    c=['ffmpeg','-v','error','-i',f]+(['-af',filtre] if filtre else [])+['-ac','2','-ar',str(R),'-f','f32le','-']; return np.frombuffer(subprocess.run(c,capture_output=True).stdout,dtype=np.float32).reshape(-1,2).astype(float)
def pose(b,s,t,g=1):
    i=int(t*R); s=s[:max(0,n-i)]
    if s.ndim==1: s=np.stack([s,s],1)
    b[i:i+len(s)]+=s*g
ENF='equalizer=f=180:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1:g=2'; DOU='equalizer=f=250:t=q:w=1:g=1.5'
# (numéro, quand, qui) : les voix d'Eyzi ; celle du doudou est un peu plus haute, comme dans l'application
V=[(1,4.55,'e'),(41,7.3,'d'),(2,19.3,'e'),(42,20.35,'d'),(3,23.15,'e'),(4,23.95,'e'),(43,25.15,'d'),(5,27.65,'e'),(44,28.8,'d'),(6,31.35,'e'),(45,32.65,'d'),(46,44.25,'d'),(50,59.2,'e'),(51,63.15,'e'),(9,70.6,'e'),(49,73.6,'e'),(48,88.15,'e')]
D=lambda t:t+10 if t>=14.98 else t      # la séquence des quatre mondes, insérée à 15 s
V=[(k,D(t),q) for k,t,q in V]+[(23,15.3,'e'),(24,17.15,'e'),(25,19.05,'e'),(26,20.9,'e'),(47,115.7,'d')]
voix=np.zeros((n,2))
for k,t,q in V:
    s=lire(f'voix/{k:04d}.wav',DOU if q=='d' else ENF) if os.path.exists(f'voix/{k:04d}.wav') else np.zeros((4800,2))+.03; s=s/np.sqrt((s[np.abs(s).max(1)>.02]**2).mean())*.13; pose(voix,s,t); print(k,t,round(len(s)/R,2),end=' | ')
# les bruitages, faits ici
T=lambda d:np.arange(int(R*d))/R
def pop(f0=420): t=T(.13); return np.sin(2*np.pi*(f0*t+260*(1-np.exp(-t*40))/40*3))*np.exp(-t*34)*.5
def ding(f=1046): t=T(1.1); return (np.sin(2*np.pi*f*t)*np.exp(-t*5)+.5*np.sin(2*np.pi*f*1.5*t)*np.exp(-t*6))*np.minimum(1,t/.004)*.3
def vent(d=.55): t=T(d); x=rng.normal(0,1,len(t)); a=lfilter(*butter(2,[500/(R/2),4200/(R/2)],'band'),x); return a*np.sin(np.pi*t/d)**2*.28
def tic(): t=T(.03); return rng.normal(0,1,len(t))*np.exp(-t*210)*.16
def sonne(): 
    t=T(.9); return (np.sin(2*np.pi*659*t)+np.sin(2*np.pi*830*t))*(np.sin(2*np.pi*11*t)>-.2)*np.minimum(1,t/.02)*np.minimum(1,(.9-t)/.1)*.1
def scintille(d=2): 
    b=np.zeros(int(R*(d+.6)))
    for k in range(34): i=int(rng.uniform(0,d)*R); t=T(.5); s=np.sin(2*np.pi*rng.choice([1568,1760,2093,2637,3136])*t)*np.exp(-t*11)*.1*(.3+i/R/d); b[i:i+len(s)]+=s[:len(b)-i]
    return b
fx=np.zeros((n,2)); base=pose
def pose(b,s,t,g=1): base(b,s,D(t) if b is fx else t,g)
for t in (6.45,7.3,12.5,15.05,19.55,20.35,23.8,25.1,27.55,28.75,31.3,32.6,33.65,44.2,46.3,47.4,50.1,65.1,90.05,91.2,101.6): pose(fx,pop(),t,.42)
for t in (4.5,16.4,17.75,19.05,58.75,62.95,66.95,73.45,87.85): pose(fx,ding(),t,.5)
for t in (2.45,11.15,19.4,34.9,43.6,49.9,56.7,58.85,64.9,79.9,89.9,94.95,99.95,104.95): pose(fx,vent(),t,.5)
for t in (37.75,38.5,39.25): pose(fx,vent(.3),t-.05,.5); pose(fx,pop(230),t+.16,.5)
pose(fx,scintille(1.9),41.6,.8); pose(fx,scintille(.7),54.2,.5); pose(fx,ding(1318),57.55,.6); [pose(fx,pop(300),t,.4) for t in (54,55.95,57.5)]; pose(fx,np.concatenate([tic()*3,np.zeros(int(R*.05)),tic()*2.4]),51.95,1.4); pose(fx,sonne(),67.5,.8)
for i in range(4): base(fx,pop(330+70*i),15+1.875*i,.5); base(fx,vent(.4),16.45+1.875*i,.4)
base(fx,pop(),22.65,.4); base(fx,vent(),24.75,.5)
for k in range(18): pose(fx,tic(),52.7+k/17,.8)
for k in range(38): pose(fx,tic(),82.9+k/22,.65)
for k in range(5): pose(fx,pop(380+60*k),85+.28*k,.4)
m=lire('musique.wav')[:n]
# la musique s'efface quand on parle
e=np.abs(voix).max(1); w=int(R*.02); e=np.convolve(e,np.ones(w)/w,'same')>.004; g=np.where(e,1.,0.); a1,a2=np.exp(-1/(R*.06)),np.exp(-1/(R*.4)); y=np.zeros(n//48+1); v=0
for i in range(len(y)): x=g[min(n-1,i*48)]; c=a1**48 if x>v else a2**48; v=c*v+(1-c)*x; y[i]=v
y=np.interp(np.arange(n),np.arange(len(y))*48,y)[:,None]
S=m*.62*(1-.66*y)+voix*1.25+fx*.55; S=np.tanh(S*1.05); wv=wave.open('mix.wav','wb'); wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(R); wv.writeframes((np.clip(S,-1,1)*32000).astype('<i2').tobytes()); wv.close()
print(); 
for k,t,q in V[:17]: 
    i=int(t*R); j=i+int(.6*R); print(k, 'voix/musique', round(20*np.log10(np.sqrt(((voix[i:j]*1.25)**2).mean())/np.sqrt(((m[i:j]*.62*(1-.66*y[i:j]))**2).mean())),1),'dB',end=' ; ')
