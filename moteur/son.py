"""Bande-son + minutage. Usage : python moteur/son.py <episode>   (FFMPEG=chemin si besoin)"""
import json,os,subprocess,sys,wave,pathlib,numpy as np
FF=os.environ.get("FFMPEG","ffmpeg");SR=44100;R=np.random.default_rng(7);NOM=sys.argv[1]
EP=json.loads(pathlib.Path(f"episodes/{NOM}.json").read_text("utf8"))
MOTS=json.loads(pathlib.Path(f"voix/{NOM}/mots.json").read_text("utf8"))["mots"]
def dec(f):
    r=subprocess.run([FF,"-v","error","-i",f,"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True)
    return np.frombuffer(r.stdout,np.float32).copy()
t=.15;lignes=[];clips=[];plans=[]
for i,(l,w) in enumerate(zip(EP["lignes"],MOTS)):
    a=dec(f"voix/{NOM}/{i:02}.mp3");s=max(0,w[0][1]-.06);e=w[-1][1]+w[-1][2]+.14
    c=a[int(s*SR):int(e*SR)];n=int(.02*SR);c[:n]*=np.linspace(0,1,n);c[-n:]*=np.linspace(1,0,n)
    clips.append((t,c));fin=t+len(c)/SR
    att=[m for m in l["texte"].split() if any(ch.isalnum() for ch in m)]
    if len(att)!=len(w):sys.exit(f"{NOM} ligne {i} : {len(att)} mots écrits, {len(w)} mots dits : {[x[0] for x in w]}")
    for p in l["plans"]:
        k=p["mot"]
        if k!="fin" and k>=len(w):sys.exit(f"{NOM} ligne {i} : le mot {k} n'existe pas")
        q=dict(p);q["t"]=0 if not plans else fin if k=="fin" else t+w[k][1]-s-.06;plans.append(q)
    # sous-titres : le mot tel qu'écrit, sans ponctuation finale
    lignes.append(dict(words=[[m.strip(".,:!?…"),t+x[1]-s,x[2]] for m,x in zip(att,w)]));t=fin+l["pause"]
D=t+.2;N=int(D*SR);out=pathlib.Path(f"travail/{NOM}");out.mkdir(parents=True,exist_ok=True)
(out/"timeline.json").write_text(json.dumps(dict(dur=D,lines=lignes,plans=plans,panneau=EP["panneau"],panneau2=EP.get("panneau2"),heros=EP.get("heros"),figurants=EP.get("figurants")),ensure_ascii=False),"utf8")
v=np.zeros(N);fx=np.zeros(N);mu=np.zeros(N)
def add(b,t,x,g=1.):
    i=max(0,int(t*SR));x=x[:max(0,N-i)];b[i:i+len(x)]+=x*g
for a,c in clips:add(v,a,c)
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(F*np.exp(-np.maximum(0,lo-f)/(lo*.25+1))*np.exp(-np.maximum(0,f-hi)/(hi*.25)),len(x))
def whoosh(d=.28):z=T(d);return bp(R.standard_normal(len(z)),500,2500)*np.sin(np.pi*z/d)**2
def pop():z=T(.12);return np.sin(2*np.pi*(300*z+2200*z*z))*np.exp(-z*30)
def clank():z=T(.4);return sum(np.sin(2*np.pi*f*z)*np.exp(-z*k) for f,k in((1870,14),(2950,18),(4310,25)))/3
def slam():z=T(.6);return np.sin(2*np.pi*70*z)*np.exp(-z*9)+.4*clank()[:1].sum()+.35*bp(R.standard_normal(len(z)),100,900)*np.exp(-z*14)
def bell(d):z=T(d);return (np.sin(2*np.pi*1500*z)+np.sin(2*np.pi*2230*z))*.4*(np.sin(2*np.pi*14*z)>0)*np.minimum(1,(d-z)*20)
def siren(d):z=T(d);f=650+250*np.sin(2*np.pi*1.6*z);return np.tanh(2*np.sin(2*np.pi*np.cumsum(f)/SR))*np.minimum(1,np.minimum(z*8,(d-z)*6))
def beep(f=880,d=.16):z=T(d);return np.sin(2*np.pi*f*z)*np.exp(-z*12)
def yawn(d,base):
    z=T(d);u=z/d;f=base*(1+.5*np.sin(np.pi*np.minimum(1,u*1.25))-.35*u)*(1+.012*np.sin(2*np.pi*5*z))
    ph=2*np.pi*np.cumsum(f)/SR;x=np.zeros(len(z));F1=350+450*np.sin(np.pi*u)**.7;F2=800+500*np.sin(np.pi*u)
    for h in range(1,22):
        fr=f*h;x+=np.sin(ph*h)/h*(np.exp(-((fr-F1)/170)**2)+.6*np.exp(-((fr-F2)/220)**2)+.08)
    x+=.12*bp(R.standard_normal(len(z)),400,2600)
    return x/np.abs(x).max()*np.sin(np.pi*u)**.6
def snore(d=.8):z=T(d);return bp(R.standard_normal(len(z)),90,700)*(.5+.5*np.sign(np.sin(2*np.pi*32*z)))*np.sin(np.pi*z/d)
nz=lambda x:x/np.abs(x).max()
def atchoum():
    z=T(.75);n=R.standard_normal(len(z));a=bp(n,300,1200)*np.exp(-((z-.13)/.09)**2)*.35;b=bp(n,1500,7000)*np.where(z>.3,np.exp(-(z-.3)*9),0);return nz(a+b)
def rires(d,base):
    x=np.zeros(int(d*SR))
    for i,k in enumerate(np.arange(0,d-.15,.17)):
        h=yawn(.13,base*(1.25-.05*(i%5)));j=int(k*SR);x[j:j+len(h)]+=h
    return x
def boing():z=T(.4);return np.sin(2*np.pi*np.cumsum(180+500*z/.4)/SR)*np.exp(-z*6)
def voc(a,d,base,g):
    if a=="bailler":return yawn(min(d,1.15),base),g
    if a=="eternuer":return atchoum(),g*1.1
    if a=="rire":return rires(min(d,1.6),base*1.3),g*.8
    if a=="sauter":return boing(),g*.6
    if a=="crier":return beep(520,.3),g*.4
    if a=="choc":return boing(),g*.4
    return None,0
for i,p in enumerate(plans):
    a=p["t"];d=(plans[i+1]["t"] if i+1<len(plans) else D)-a;k=p["plan"];chef=p.get("qui")=="chef" or k=="chefPrison"
    if i:add(fx,a-.1,nz(whoosh()),.16)
    if k=="menottes":add(fx,a,nz(clank()),.3)
    elif k in("prison","cellule"):add(fx,a-.03,nz(slam()),.5)
    elif k=="peine" or p.get("tag") or p.get("second"):add(fx,a+.05,pop(),.25)
    if k=="reveil":add(fx,a,bell(d),.13)
    if k=="alarme":add(fx,a,siren(d),.08)
    if k=="police":add(fx,a,siren(d),.10)
    if k=="compte":
        for j in range(3):add(fx,a+j*.5,beep(),.4)
    if k=="chefArrive":
        for j in range(int(d/.36)):add(fx,a+.06+j*.36,nz(slam()),.3)
    if k=="dodo":add(fx,a+max(0,d-.85),nz(snore()),.35)
    if k=="sursaut":add(fx,a+.05,beep(1200),.3)
    s=p.get("son")
    if s=="toc":
        for j in range(3):add(fx,a+.08+j*.2,nz(slam()),.55)
    elif s=="vibre":
        z=T(.5);add(fx,a+.05,np.sign(np.sin(2*np.pi*150*z))*(np.sin(2*np.pi*9*z)>-.3)*np.minimum(1,(.5-z)*20),.16)
    elif s=="grince":z=T(.9);add(fx,a,nz(np.sin(2*np.pi*np.cumsum(260+130*np.sin(z*5)+40*np.sin(z*70))/SR)*(np.sin(2*np.pi*31*z)>.2)*np.sin(np.pi*z/.9)),.13)
    elif s=="sifflet":z=T(.7);add(fx,a+.1,np.sin(2*np.pi*2350*z+6*np.sin(2*np.pi*28*z))*np.minimum(1,np.minimum(z*30,(.7-z)*12)),.28)
    elif s=="caisse":
        for j,f in enumerate((1568,2093)):z=T(.6);add(fx,a+.1+j*.1,np.sin(2*np.pi*f*z)*np.exp(-z*8),.25)
    elif s=="cloche":z=T(1.6);add(fx,a+.02,(np.sin(2*np.pi*523*z)+.6*np.sin(2*np.pi*1244*z)+.3*np.sin(2*np.pi*1580*z))*np.exp(-z*3),.22)
    elif s=="eteint":z=T(1.1);add(fx,a+.1,nz(np.sin(2*np.pi*np.cumsum(420*np.exp(-z*2.4)+40)/SR)+.7*bp(R.standard_normal(len(z)),150,900))*np.exp(-z*1.5)*np.minimum(1,z*20),.5)
    elif s=="alarme":add(fx,a,siren(d),.09)
    elif s=="applaudir":
        for j in range(60):add(fx,a+R.random()*min(d,1.8),bp(R.standard_normal(1300),900,4200)*np.exp(-np.arange(1300)/230),.12)
    if p.get("bulle") or any(isinstance(q,dict) and q.get("bulle") for q in p.get("qui",[])):add(fx,a+(.45 if k=="victime" else .2)*d,pop(),.22)
    if p.get("a"):
        seul=k in("action","victime","chefPrison");base=95 if chef else 185
        if k in("agents","ville","cellule"):
            for j in range(4 if p["a"]=="rire" else 6):
                x,g=voc(p["a"],d,115+25*(j*3%7),.13)
                if x is not None:add(fx,a+.1+j*.2,x,g)
        else:
            x,g=voc(p["a"],d,base,.5 if plans[i]["mot"]=="fin" else .2 if seul else .13)
            if x is not None:add(fx,a+(.3*d if k=="victime" else 0),x,g)
# musique originale : pizzicato + basse, 112 bpm
AMB={"nuit":(84,[(38,53,57,62),(38,53,56,62),(34,53,58,62),(33,52,57,61)]),"douce":(96,[(41,57,60,65),(36,55,60,64),(38,57,62,65),(34,58,62,65)]),"fanfare":(124,[(36,55,60,64),(41,57,60,65),(43,55,59,62),(36,55,60,64)])}
bpm,pr=AMB.get(EP.get("ambiance"),(112,[(45,57,60,64),(41,57,60,65),(38,57,62,65),(40,56,59,64)]));b=60/bpm
hz=lambda m:440*2**((m-69)/12)
def pluck(m,d=.35):z=T(d);f=hz(m);return (np.sin(2*np.pi*f*z)+.4*np.sin(4*np.pi*f*z)+.15*np.sin(6*np.pi*f*z))*np.exp(-z*11)
n=0
while n*b/2<D:
    ch=pr[(n//8)%4];tt=n*b/2
    if n%4==0:add(mu,tt,pluck(ch[0],.5),.9)
    add(mu,tt,pluck(ch[1+[0,1,2,1,0,2,1,2][n%8]]+12),.35 if n%2 else .5)
    if n%4==2:add(mu,tt,bp(R.standard_normal(2200),3000,8000)*np.exp(-np.arange(2200)/400),.5)
    n+=1
v=v/np.abs(v).max()*.85
env=np.convolve(np.abs(v),np.ones(4410)/4410,"same");duck=1-.45*np.minimum(1,env/.06)
m=v+fx*.75+nz(mu)*.16*duck
m=np.tanh(m*1.1);m=m/np.abs(m).max()*.89;n=int(.25*SR);m[-n:]*=np.linspace(1,0,n)
with wave.open(str(out/"mix.wav"),"wb") as f:
    f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((m*32767).astype("<i2").tobytes())
print(NOM,f"{D:.1f} s,",len(plans),"plans")
