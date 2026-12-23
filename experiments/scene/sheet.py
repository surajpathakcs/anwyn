import sys
from PIL import Image
S,n=sys.argv[1:3];a=[Image.open(f'{S}/{n}-{f}.png').convert('RGB') for f in ['asleep','waking','hero','paper']];w,h=a[0].size
im=Image.new('RGB',(w*2,h*2))
for i,x in enumerate(a): im.paste(x,(i%2*w,i//2*h))
im.resize((1800,1800*h//w)).save(f'{S}/{n}-sheet.jpg',quality=92)
