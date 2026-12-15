import sys; sys.argv=['x','1.0','notext','tmp']
exec(open('/home/user/icon/draw.py').read().split("cx,cy=1024,1010")[0])  # reuse felt(), helpers, W=2048
from PIL import Image, ImageDraw, ImageFilter, ImageChops
def M(): return Image.new('L',(W,W),0)
out=felt(NAVY,14)
CX,CY,R=1024,900,700
ring=M(); ImageDraw.Draw(ring).ellipse((CX-R-70,CY-R-70,CX+R+70,CY+R+70),fill=255)
pap=dil(ring,30)
sh=soft(pap.transform((W,W),Image.AFFINE,(1,0,0,0,1,-30)),30)
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(5,8,30,180)),Image.new('RGBA',(W,W),(0,0,0,0)),sh))
paste_layer(out,felt(PAPER,8),soft(pap,1.5))
paste_layer(out,felt(RED,20),soft(ring,1.5))
disc=M(); ImageDraw.Draw(disc).ellipse((CX-R,CY-R,CX+R,CY+R),fill=255)
ds=soft(disc.transform((W,W),Image.AFFINE,(1,0,0,0,1,-14)),16)
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(80,0,10,160)),Image.new('RGBA',(W,W),(0,0,0,0)),ImageChops.multiply(ds,ImageChops.invert(disc))))
paste_layer(out,felt((250,226,170),14),soft(disc,1.5))  # warm sunny cream inside
# Zeemo head from A-004
z=Image.open('/mnt/project-files/art-source/style-test/A-004_soft-felt-paper.png').convert('RGBA')
zc=z.crop((330,70,1010,720))  # head + bow tie
s=1500/zc.width; zc=zc.resize((int(zc.width*s),int(zc.height*s)),Image.LANCZOS)
layer=Image.new('RGBA',(W,W),(0,0,0,0)); layer.paste(zc,(CX-zc.width//2+40,CY-R-10),zc)
inner=disc.filter(ImageFilter.MinFilter(9))
la=ImageChops.multiply(layer.split()[3],inner); layer.putalpha(la)
out.alpha_composite(layer)
out.convert('RGB').resize((1024,1024),Image.LANCZOS).save('/home/user/icon2/notab.png')
