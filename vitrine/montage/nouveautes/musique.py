# musique.py : la musique de la vidéo, composée ici (96 à la noire : une mesure = 2,5 s ; do majeur ; do sol la- fa)
import numpy as np, wave
from scipy.signal import lfilter, butter, fftconvolve
R=48000; N=96; T=60/N; M=4*T; DUREE=120; n=int(R*(DUREE+3)); L=np.zeros(n); D=np.zeros(n); rng=np.random.default_rng(4)
f=lambda m:440*2**((m-69)/12)
def pose(s,t,g=1,p=0):
    i=int(t*R)
    if i>=n or i<0: return
    s=s[:n-i]; L[i:i+len(s)]+=s*g*np.cos((p+1)*np.pi/4)*1.2; D[i:i+len(s)]+=s*g*np.sin((p+1)*np.pi/4)*1.2
cache={}
def corde(m,d=1.6,doux=.5):
    k=(m,d,doux)
    if k in cache: return cache[k]
    P=R/f(m); K=int(P); x=np.zeros(int(R*d)); b=rng.uniform(-1,1,K); b=lfilter([1-doux],[1,-doux],b); b-=b.mean(); x[:K]=b
    a=np.zeros(K+2); a[0]=1; r=P-K; q=.9965 if m<64 else .994; a[K]=-q*(1-r*.5-.25); a[K+1]=-q*(r*.5+.25); y=lfilter([1],a,x); y=lfilter(*butter(2,[120/(R/2),5200/(R/2)],'band'),y)
    y*=np.minimum(1,np.arange(len(y))/60)*np.minimum(1,(len(y)-np.arange(len(y)))/(R*.08)); y/=np.abs(y).max()+1e-9; cache[k]=y; return y
def cloche(m,d=1.8):
    t=np.arange(int(R*d))/R; return (np.sin(2*np.pi*f(m)*t)*np.exp(-t*3.2)+.35*np.sin(2*np.pi*f(m)*3.01*t)*np.exp(-t*7)+.15*np.sin(2*np.pi*f(m)*5.4*t)*np.exp(-t*12))*np.minimum(1,t/.003)*.6
def piano(m,d=2.6):
    t=np.arange(int(R*d))/R; s=sum(np.sin(2*np.pi*f(m)*k*(1+.0004*k*k)*t)*np.exp(-t*(1.1+.7*k))/k**1.5 for k in range(1,7)); return s*np.minimum(1,t/.006)*np.minimum(1,(d-t)/.1)*.5
def nappe(ms,d):
    t=np.arange(int(R*d))/R; s=sum(np.sin(2*np.pi*f(m)*(1+x)*t+k)+.3*np.sin(4*np.pi*f(m)*(1+x)*t) for k,m in enumerate(ms) for x in (-.0015,.0017)); return s*np.minimum(1,t/.7)*np.minimum(1,(d-t)/.8).clip(0)/len(ms)*.3
def basse(m,d=.55):
    t=np.arange(int(R*d))/R; return (np.sin(2*np.pi*f(m)*t)+.25*np.sin(4*np.pi*f(m)*t))*np.exp(-t*2.6)*np.minimum(1,t/.008)*np.minimum(1,(d-t)/.05)
def grosse(): t=np.arange(int(R*.28))/R; return np.sin(2*np.pi*(48*t+70*(1-np.exp(-t*28))/28))*np.exp(-t*13)
def souffle(d,a,b,k): t=np.arange(int(R*d))/R; return lfilter(*butter(2,[a/(R/2),b/(R/2)],'band'),rng.normal(0,1,len(t)))*np.exp(-t*k)
def mains(): s=np.zeros(int(R*.25)); q=souffle(.2,900,3800,26); 
def clap():
    s=np.zeros(int(R*.3)); q=souffle(.18,1000,4200,24)
    for o in (0,.011,.021): i=int(o*R); s[i:i+len(q)]+=q*.5
    return s
AC={'C':[60,64,67,72],'G':[59,62,67,71],'Am':[57,60,64,69],'F':[57,60,65,69],'Em':[59,64,67,71],'Dm':[57,62,65,69]}; BA={'C':36,'G':43,'Am':45,'F':41,'Em':40,'Dm':38}
suite=['C','G','Am','F']; ac=lambda b:('C' if b>=47 else ['F','G','C','F','G'][b-42] if 42<=b<47 else suite[b%4])
# mesures : 0-4 accroche ; 5 l'envol ; 6-13 le doudou ; 14-17 le sien ? (suspendu) ; 17,5-19 il est vivant ; 20-25 cahier ; 26-31 visio ; 32-37 web ; 38-42 fin
def niveau(t): 
    for a,b,v in ((0,12.5,'intro'),(12.5,22.5,'plein'),(22.5,25,'suspens'),(25,45,'plein'),(45,53.75,'suspens'),(53.75,60,'plein'),(60,75,'doux'),(75,90,'leger'),(90,100,'leger'),(100,110,'plein'),(110,120,'fin')):
        if a<=t<b: return v
    return 'rien'
mel=[(0,76,1),(1,79,.5),(1.5,81,.5),(2,79,1),(3,76,1), (4,74,1),(5,79,.5),(5.5,78,.5),(6,79,1),(7,74,1), (8,72,1),(9,76,.5),(9.5,79,.5),(10,81,1),(11,79,1), (12,77,1),(13,76,.5),(13.5,74,.5),(14,72,2)]
for b in range(48):
    t0=b*M; a=ac(b); N4=AC[a]
    for q in range(8):
        t=t0+q*T/2; v=niveau(t+.001)
        if v=='rien': continue
        sw=.018 if q%2 else 0
        if v=='intro':
            if q%2==0: pose(piano(N4[(0,2,3,1)[q//2]]+12),t,.17,.15*(q-3)/3)
        elif v=='suspens':
            pose(corde(N4[(0,2,1,3,2,3,1,2)[q]],1.2,.7),t+sw,.13+.012*((t-45) if t>40 else 4*(t-22.5)),-.3)
        elif v=='doux':
            if q in (0,3,4,6): pose(piano(N4[{0:0,3:2,4:3,6:1}[q]]+(12 if q>2 else 0)),t,.15,.2)
            if q%2: pose(corde(N4[q//2],1.2,.72),t+sw,.09,-.35)
        elif v=='fin':
            if t<117.4 and q%2==0: pose(corde(N4[q//2],2,.6),t,.17,-.2); 
        else: # le ukulélé : gratté, comme sur l'image
            fort={0:1,2:.55,3:.75,5:.6,6:.85,7:.6}.get(q)
            if fort:
                ordre=N4 if q not in(3,7) else N4[::-1]
                for k,m in enumerate(ordre): pose(corde(m,1.3 if v=='plein' else 1.0,.45),t+sw+k*.011,fort*(.125 if v=='plein' else .09),-.35+.05*k)
    v=niveau(t0+.001)
    if v!='rien': pose(nappe([x-12 for x in N4[:3]]+[N4[0]],M+.7),t0,{'intro':.16,'plein':.12,'suspens':.15,'doux':.17,'leger':.1,'fin':.17}[v])
    for q in range(4):
        t=t0+q*T; v=niveau(t+.001)
        if v in('plein','leger'):
            if q in(0,2): pose(basse(BA[a] if q==0 else BA[a]+7 if BA[a]<40 else BA[a]-5),t,.3 if v=='plein' else .22)
            if v=='plein' or q%2==0: pose(grosse(),t,(.42 if q%2==0 else .16) if v=='plein' else .24)
            if q%2 and (v=='plein' or b%2): pose(clap(),t,.17 if v=='plein' else .09,.1)
            for k in range(2): pose(souffle(.07,5500,11000,60),t+k*T/2+(.018 if k else 0),(.05 if k else .03)*(1 if v=='plein' else .7),.4)
        elif v in('doux','fin') and q==0 and t<117.4: pose(basse(BA[a],1.6),t,.2)
# le petit air de clochettes, dans les moments pleins ; plus discret ailleurs
for d0,fois,g,oct in ((15,.75,.085,12),(25,2,.085,12),(53.75,.63,.1,12),(75,1,.05,12),(100,1,.1,12)):
    for r in range(int(np.ceil(fois))):
        for (q,m,l) in mel:
            t=d0+r*4*M+q*T
            if t<d0+fois*4*M-.01: pose(cloche(m+oct-12 if g<.06 else m),t,g,.3)
# la montée avant « il est vivant » et avant la phrase sur l'IA ; les cymbales
for t1,d in ((12.5,1.25),(25,1.25),(53.75,2.5),(100,1.25)):
    s=souffle(d,2500,9000,0); s*=(np.arange(len(s))/len(s))**2.4; pose(s,t1-d,.11)
    c=souffle(2.2,4000,14000,1.9); pose(c,t1,.09)
for k,m in enumerate((60,64,67,72,76,79,84)): pose(cloche(m,2.8),117.5+k*.09,.1,-.3+.1*k); pose(corde(m-0 if m<80 else m-12,2.6,.5),117.5+k*.045,.15,-.2)
pose(piano(36,4),117.5,.35); pose(piano(48,4),117.5,.25)
# les grelots de la fin
for k in range(16):
    for o in (0,.012,.027): pose(souffle(.09,6500,13000,34),115+k*T/2+o,.055 if k%2 else .09,.25)
# un peu de pièce, puis le niveau
ir=rng.normal(0,1,int(R*1.1))*np.exp(-np.arange(int(R*1.1))/R*5.5); ir=lfilter(*butter(2,[300/(R/2),5000/(R/2)],'band'),ir); ir/=np.sqrt((ir**2).sum())
L2=L+.16*fftconvolve(L,ir)[:n]; D2=D+.16*fftconvolve(D,np.roll(ir,217))[:n]
S=np.stack([L2,D2],1); S=np.tanh(S/np.abs(S).max()*1.5)/np.tanh(1.5)*.8; k=int(DUREE*R); S=S[:k]; S[-int(R*1.6):]*=np.linspace(1,0,int(R*1.6))[:,None]
w=wave.open('musique.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((S*32767).astype('<i2').tobytes()); w.close()
for a,b in ((0,12.5),(12.5,22.5),(22.5,25),(25,45),(45,53.75),(60,75),(100,110),(110,117)): x=S[int(a*R):int(b*R)]; print(f'{a}-{b} s : {20*np.log10(np.sqrt((x**2).mean())+1e-9):.1f} dB, pic {np.abs(x).max():.2f}')
