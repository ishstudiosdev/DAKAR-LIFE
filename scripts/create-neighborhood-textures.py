import random, math
from PIL import Image, ImageDraw
from pathlib import Path
p=Path('public/materials/dakar-neighborhoods');random.seed(43)
for name,base in [('garden-lawn',(139,164,96)),('terracotta-walk',(193,124,91)),('plaza-mosaic',(177,198,191))]:
 im=Image.new('RGB',(512,512));px=im.load()
 for y in range(512):
  for x in range(512):
   n=random.randint(-8,8);px[x,y]=tuple(max(0,min(255,v+n)) for v in base)
 d=ImageDraw.Draw(im)
 if name=='garden-lawn':
  for i in range(12000):
   x=random.randrange(512);y=random.randrange(512);c=random.choice([(118,147,78),(155,178,107),(134,158,91)]);d.line((x,y,x+1,y-3),fill=c)
 elif name=='terracotta-walk':
  for y in range(0,512,64):
   d.line((0,y,512,y),fill=(220,188,155),width=3)
   for x in range(-64,576,128):d.line((x+(64 if y//64%2 else 0),y,x+(64 if y//64%2 else 0),y+64),fill=(220,188,155),width=3)
 else:
  for y in range(0,512,64):
   for x in range(0,512,64):
    d.rectangle((x,y,x+63,y+63),outline=(222,218,195),width=2)
    if (x//64+y//64)%4==0:d.polygon([(x+32,y+8),(x+56,y+32),(x+32,y+56),(x+8,y+32)],fill=(67,121,123))
 im.save(p/(name+'-color.jpg'),quality=88,optimize=True)
