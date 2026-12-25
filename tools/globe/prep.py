import sys, numpy as np
from PIL import Image
sys.path.insert(0,sys.argv[2]); from gf import *; import os; os.chdir(sys.argv[2]+"/dl")
Image.MAX_IMAGE_PIXELS=None
W=int(sys.argv[1]); H=W//2
def load(f,w,mode='RGB'): return np.asarray(Image.open(f).convert(mode).resize((w,w//2),Image.LANCZOS)).astype(np.float32)/255
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def blur(a,s):
    if a.ndim==3: return np.stack([blur(a[...,i],s) for i in range(a.shape[2])],-1)
    return gaussian_filter(a,s,mode=('nearest','wrap'))
def poles(a):
    # along each parallel, as wide as the map stretches it there, so that the poles are clean
    h,w=a.shape[:2]; out=a.copy()
    for y in range(h):
        lat=abs(90-(y+.5)/h*180); c=np.cos(np.radians(lat))
        s=.35*(1/max(c,1e-3)-1)
        if s>.5: out[y]=gaussian_filter1d(a[y],min(s,w/5),axis=0,mode='wrap')
    return out
def lat(h): return (90-(np.arange(h)+.5)/h*180)[:,None]
day=load('day8.jpg',W); base=load('base8.jpg',W); lum=day@np.array([.3,.59,.11],np.float32)
# sea is the one flat colour of the map without the sea floor
b=np.asarray(Image.open('base8.jpg').convert('RGB')).astype(np.float32)
sea=((b[...,2]-b[...,0]>6)&(b.max(-1)<48)).astype(np.float32)
sea=np.asarray(Image.fromarray((sea*255).astype(np.uint8)).resize((W,H),Image.BOX)).astype(np.float32)/255
sea=np.maximum(sea,ss(.03,.09,day[...,2]-day[...,0])*ss(.55,.35,day[...,0]))
ice=load('ice.jpg',2048); ic=ss(.45,.8,ice.min(-1)); ic=np.asarray(Image.fromarray((ic*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(np.float32)/255
icelum=np.asarray(Image.fromarray((ice.min(-1)*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(np.float32)/255
fl=blur(lum*sea,W/900)/np.maximum(blur(sea,W/900),.02)
t=ss(.10,.42,fl)[...,None]; t2=ss(.02,.14,fl)[...,None]
deep=np.array([.030,.085,.170]); mid=np.array([.036,.108,.200]); shelf=np.array([.085,.225,.300])
ocean=(deep*(1-t2)+mid*t2)*(1-t)+shelf*t
ocean=ocean*(1-.0)
land=np.where(sea[...,None]>.02,np.maximum(day,0),day)
# keep the coasts free of the bright shelf of the sea-floor map
w=(1-sea); land=np.where((sea>.02)[...,None], blur(day*(w>.98)[...,None],1.2)/np.maximum(blur((w>.98).astype(np.float32),1.2),.01)[...,None], day)
land=np.where((blur((w>.98).astype(np.float32),1.2)<.02)[...,None], np.array([.25,.25,.18]), land)
g=(land@np.array([.3,.59,.11]))[...,None]
land=g+(land-g)*.86
land=np.clip(land,0,1)**.92
rng=np.random.default_rng(3); P=1536; f=sum(blur(rng.standard_normal((P,P)).astype(np.float32),k)*k for k in (1.2,2.4,5,12)); f/=f.std()
th=np.radians(90-lat(H)); lo=np.radians((np.arange(W)+.5)/W*360)[None]; rr=np.sin(th/2)*P*.98; X=np.clip(P/2+rr*np.sin(lo),0,P-1).astype(int); Y=np.clip(P/2+rr*np.cos(lo),0,P-1).astype(int); f=f[Y,X]
fl_=np.clip(.92+.035*f-.3*ss(1.2,2.3,f),.5,1); icelum=np.where(lat(H)>70,np.minimum(icelum,.95),icelum)*fl_
icy=(ic*ss(64,72,lat(H))*sea)[...,None]
out=ocean*sea[...,None]+land*(1-sea[...,None])
out=out*(1-icy)+(np.clip(icelum,.0,.95)[...,None]*np.array([.95,.98,1.0]))*icy
polar=icy[...,0]*ss(76,80,lat(H))
ice_=out.copy(); out=np.clip(out+.55*(out-blur(out,1.1)),0,1)
out=poles(out); out=out*(1-polar[...,None])+ice_*polar[...,None]
def save(a,n): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save('../'+n+'.png')
save(out,'day')
# clouds
CW=2048; c=load('cloud.jpg',CW,'L'); L=lat(CW//2)
print('seam',np.abs(c[:,0]-c[:,-1]).mean(),np.abs(c[:,1]-c[:,0]).mean())
c=c*(ss(-87,-70,L)*(1-ss(80,87,L)))
c=np.clip((c-.05)/.9,0,1)
c=poles(c); save(c,'clouds')
# lights: the greys are linear enough; small towns kept
n=np.asarray(Image.open('night.jpg').convert('L').resize((W,H),Image.BOX)).astype(np.float32)/255
print('night',np.percentile(n,[50,90,99,99.9]),n.max())
n=np.clip((n-.012)/.75,0,1)**.62
n*=1-ss(72,76,np.abs(lat(H)))
save(n,'lights')
e=load('elev.jpg',1024,'L'); print('elev',e.max())
e=np.maximum(blur(e,.6),0)**.7; e=poles(e); save(e/e.max(),'height')
# the small one: with its clouds
def small(a,w): return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((w,w//2),Image.BOX)).astype(np.float32)/255
