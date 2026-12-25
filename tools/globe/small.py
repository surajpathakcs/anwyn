import numpy as np,sys,os
from PIL import Image
os.chdir(sys.argv[1]); W=128
L=lambda n: np.asarray(Image.open(n).convert('RGB').resize((1024,512),Image.BOX)).astype(float)/255
d=L('day.png')**2.2; c=L('clouds.png')
a=np.clip(c*1.05,0,1)**1.45*.96
m=d*(1-a)+.82*a
m=m.reshape(64,8,W,8,3).mean((1,3))
sys.path.insert(0,sys.argv[1]); from gf import gaussian_filter
m=np.stack([gaussian_filter(m[...,i].astype(np.float32),.45) for i in range(3)],-1)
im=Image.fromarray((np.clip(m,0,1)**(1/2.2)*255+.5).astype(np.uint8))
q=im.quantize(64,method=Image.MEDIANCUT,kmeans=4,dither=Image.NONE); pal=q.getpalette()[:192]
A="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
s=''.join(A[i] for i in np.asarray(q).ravel())
import base64,json
json.dump({'pal':''.join('%02x'%v for v in pal),'px':s},open('small.json','w')); q.convert('RGB').resize((1024,512)).save('sheet.png'); print(len(s))
