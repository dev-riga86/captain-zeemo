import math, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
import numpy as np
W=2048; random.seed(7); np.random.seed(7)
RED=(215,38,46); RED_D=(170,24,34); NAVY=(30,42,90); CREAM=(255,243,220); PAPER=(255,250,240); TAN=(120,74,36)
F='/tmp/fonts/Fredoka.ttf'
def font(sz,w=700,wd=100):
    f=ImageFont.truetype(F,sz); f.set_variation_by_axes([w,wd]); return f
def felt(color,amt=22,size=W):
    n=np.random.normal(0,1,(size,size)).astype('float32')
    n=np.array(Image.fromarray(((n*40)+128).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7)),dtype='float32')-128
    n2=np.array(Image.fromarray(((np.random.normal(0,1,(size//6,size//6))*40)+128).clip(0,255).astype('uint8')).resize((size,size),Image.BICUBIC),dtype='float32')-128
    t=(n*amt/50+n2*amt/90)
    arr=np.zeros((size,size,3),'float32')+np.array(color,'float32'); arr+=t[...,None]
    return Image.fromarray(arr.clip(0,255).astype('uint8')).convert('RGBA')
def mask(): return Image.new('L',(W,W),0)
def dil(m,r): return m.filter(ImageFilter.MaxFilter(r*2+1)) if r<20 else m.filter(ImageFilter.GaussianBlur(r)).point(lambda v:255 if v>8 else 0)
def soft(m,r=2): return m.filter(ImageFilter.GaussianBlur(r))
def paste_layer(base,color_img,m): base.alpha_composite(Image.composite(color_img,Image.new('RGBA',(W,W),(0,0,0,0)),m))
def shade(m,inner=60,strength=70):
    # darken near edges inside mask -> felt puffiness
    e=m.filter(ImageFilter.GaussianBlur(inner)); arr=np.array(e,'float32')/255
    return Image.fromarray(((1-arr)*strength*(np.array(m)>0)).clip(0,255).astype('uint8'))
def ell_rot(cx,cy,rx,ry,ang):
    pts=[]
    for i in range(120):
        t=2*math.pi*i/120; x=rx*math.cos(t); y=ry*math.sin(t)
        a=math.radians(ang); pts.append((cx+x*math.cos(a)-y*math.sin(a),cy+x*math.sin(a)+y*math.cos(a)))
    return pts
cx,cy=1024,1010; S=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
def sc(v): return v*S
def P(x,y): return (cx+(x)*S, cy+(y)*S)
# ears
ears=mask(); de=ImageDraw.Draw(ears)
def earpoly(sx):
    # outline: top attaches at upper side of head, hangs down, scalloped fringe bottom
    pts=[]
    top=(sx*400,-300)
    ctrl=[(sx*360,-400),(sx*470,-410),(sx*570,-350),(sx*640,-230),(sx*690,-60),(sx*715,130),(sx*705,300),(sx*670,420)]
    for p in ctrl: pts.append(P(*p))
    # fringe bottom from outer to inner: 3 points
    fr=[(sx*630,490),(sx*590,440),(sx*545,500),(sx*500,445),(sx*455,485),(sx*425,400)]
    for p in fr: pts.append(P(*p))
    inner=[(sx*420,250),(sx*390,0),(sx*340,-250)]
    for p in inner: pts.append(P(*p))
    return pts
for sx in (-1,1): de.polygon(earpoly(sx),fill=255)
ears=soft(ears,10).point(lambda v:255 if v>128 else 0)
tips=mask(); dt=ImageDraw.Draw(tips)
for sx in (-1,1):
    pts=[P(sx*740,300),P(sx*660,270),P(sx*600,300),P(sx*530,265),P(sx*450,295),P(sx*400,300),P(sx*400,700),P(sx*760,700)]
    dt.polygon(pts,fill=255)
tips=soft(tips,6).point(lambda v:255 if v>128 else 0)
tips=ImageChops.multiply(tips,ears)
face=mask(); df=ImageDraw.Draw(face)
x0,y0=P(-500,-420); x1,y1=P(500,470); df.ellipse((x0,y0,x1,y1),fill=255)
for (tx,ty,r) in [(-300,-380,120),(-150,-455,125),(0,-480,130),(150,-455,125),(300,-380,120)]:
    a_,b_=P(tx-r,ty-r); c_,d_=P(tx+r,ty+r); df.ellipse((a_,b_,c_,d_),fill=255)
a_,b_=P(-300,300); c_,d_=P(300,540); df.ellipse((a_,b_,c_,d_),fill=255)
face=soft(face,3).point(lambda v:255 if v>128 else 0)
allm=ImageChops.lighter(face,ears)
paper=dil(allm,int(sc(34)))
out=felt(NAVY,14)
# shadow
sh=soft(paper.transform((W,W),Image.AFFINE,(1,0,0,0,1,-int(sc(26)))),int(sc(22)))
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(8,12,35,170)),Image.new('RGBA',(W,W),(0,0,0,0)),sh))
paste_layer(out,felt(PAPER,10),soft(paper,1.5))
paste_layer(out,felt(RED_D,22),soft(ears,1.5))
paste_layer(out,felt(TAN,20),soft(tips,1.5))
strk=mask(); ds=ImageDraw.Draw(strk)
for sx in (-1,1):
    for off in (0,1):
        pts=[P(sx*(500+off*90+k*0.0),-260+off*40) for k in range(1)]
        pts=[P(sx*(480+off*85+20*math.sin(t/120)),t) for t in range(-250+off*60,260,20)]
        ds.line(pts,fill=255,width=int(sc(12)),joint='curve')
strk=ImageChops.multiply(soft(strk,2),ears)
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(110,10,20,200)),Image.new('RGBA',(W,W),(0,0,0,0)),strk))
# face shadow onto ears
fs=soft(face.transform((W,W),Image.AFFINE,(1,0,0,0,1,-int(sc(10)))),int(sc(14)))
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(40,0,0,140)),Image.new('RGBA',(W,W),(0,0,0,0)),ImageChops.multiply(fs,ImageChops.invert(face))))
paste_layer(out,felt(RED,22),soft(face,1.5))
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(90,0,10,255)),Image.new('RGBA',(W,W),(0,0,0,0)),shade(face,int(sc(70)),75)))
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(60,0,5,255)),Image.new('RGBA',(W,W),(0,0,0,0)),shade(ears,int(sc(50)),60)))
WORDS=len(sys.argv)<3 or sys.argv[2]!='notext'
def text_layer(draw_fn):
    m=mask(); draw_fn(ImageDraw.Draw(m)); return m
if WORDS:
    fz=font(int(sc(300)),700,104); fc=font(int(sc(150)),700,100)
    # ZEEMO
    tm=text_layer(lambda d:d.text(P(0,40),'ZEEMO',font=fz,anchor='mm',fill=255))
    # CAPTAIN arc
    cap=mask(); R=sc(900); word='CAPTAIN'
    widths=[fc.getlength(ch)+sc(8) for ch in word]; tot=sum(widths); ang0=-tot/R/2; acc=0
    ccx,ccy=P(0,850)
    for ch,w in zip(word,widths):
        th=ang0+(acc+w/2)/R; acc+=w
        g=Image.new('L',(int(sc(260)),int(sc(260))),0); ImageDraw.Draw(g).text((g.width/2,g.height/2),ch,font=fc,anchor='mm',fill=255)
        g=g.rotate(-math.degrees(th),resample=Image.BICUBIC)
        px=ccx+R*math.sin(th); py=ccy-R*math.cos(th)-sc(150)
        cap.paste(255,(int(px-g.width/2),int(py-g.height/2)),g)
    txt=ImageChops.lighter(tm,cap)
    outline=dil(txt,int(sc(16))); pap=dil(txt,int(sc(30)))
    tsh=soft(pap.transform((W,W),Image.AFFINE,(1,0,0,0,1,-int(sc(12)))),int(sc(10)))
    out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(60,0,10,150)),Image.new('RGBA',(W,W),(0,0,0,0)),tsh))
    paste_layer(out,felt(PAPER,8),soft(pap,1.5))
    paste_layer(out,felt(NAVY,14),soft(outline,1.5))
    paste_layer(out,felt(CREAM,16),soft(txt,1.2))
    out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(150,110,70,255)),Image.new('RGBA',(W,W),(0,0,0,0)),shade(txt,int(sc(12)),60)))
# bow tie
bt=mask(); db=ImageDraw.Draw(bt); bx,by=P(0,520)
wing=lambda s:[(bx,by-sc(20)),(bx+s*sc(70),by-sc(110)),(bx+s*sc(230),by-sc(150)),(bx+s*sc(270),by-sc(40)),(bx+s*sc(265),by+sc(60)),(bx+s*sc(220),by+sc(150)),(bx+s*sc(70),by+sc(110)),(bx,by+sc(20))]
for s in (-1,1): db.polygon(wing(s),fill=255)
bt=soft(bt,int(sc(14))).point(lambda v:255 if v>128 else 0)
knot=mask(); ImageDraw.Draw(knot).rounded_rectangle((bx-sc(70),by-sc(80),bx+sc(70),by+sc(80)),radius=sc(40),fill=255)
btall=ImageChops.lighter(bt,knot); bpap=dil(btall,int(sc(22)))
bsh=soft(bpap.transform((W,W),Image.AFFINE,(1,0,0,0,1,-int(sc(18)))),int(sc(14)))
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(10,10,40,170)),Image.new('RGBA',(W,W),(0,0,0,0)),bsh))
paste_layer(out,felt(PAPER,8),soft(bpap,1.5))
paste_layer(out,felt((225,40,48),22),soft(bt,1.5))
dots=mask(); dd=ImageDraw.Draw(dots)
for (dx,dy) in [(-215,-90),(-150,-20),(-220,40),(-120,70),(-110,-75),(-190,110)]:
    for s in (-1,1):
        r=sc(19); x,y=bx+s*sc(-dx)*-1 if False else bx+s*sc(abs(dx)), by+sc(dy); dd.ellipse((x-r,y-r,x+r,y+r),fill=255)
dots=ImageChops.multiply(dots,bt.filter(ImageFilter.MinFilter(9)))
paste_layer(out,felt(PAPER,8),soft(dots,1.2))
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(90,0,10,255)),Image.new('RGBA',(W,W),(0,0,0,0)),shade(bt,int(sc(30)),70)))
ks=soft(knot.transform((W,W),Image.AFFINE,(1,0,0,0,1,-int(sc(6)))),int(sc(8)))
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(60,0,5,160)),Image.new('RGBA',(W,W),(0,0,0,0)),ks))
paste_layer(out,felt((200,30,40),22),soft(knot,1.5))
out.alpha_composite(Image.composite(Image.new('RGBA',(W,W),(90,0,10,255)),Image.new('RGBA',(W,W),(0,0,0,0)),shade(knot,int(sc(20)),70)))
name=sys.argv[3] if len(sys.argv)>3 else 'out'
out.convert('RGB').resize((1024,1024),Image.LANCZOS).save(f'/home/user/icon/{name}.png')
