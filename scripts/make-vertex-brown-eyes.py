from PIL import Image
p='.local-data/vertex-pack/Eyes.png';im=Image.open(p).convert('RGBA');pixels=im.load()
for y in range(im.height):
 for x in range(im.width):
  r,g,b,a=pixels[x,y]
  if b>r*1.13 and b>g*1.05 and b-r>8:
   v=b;pixels[x,y]=(int(v*.66),int(v*.36),int(v*.19),a)
im.save('.local-data/vertex-pack/Eyes-brown.png')
