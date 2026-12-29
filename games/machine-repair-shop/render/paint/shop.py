import sys; from PIL import Image,ImageFilter,ImageDraw,ImageEnhance
O=sys.argv[1]; o=Image.open(sys.argv[2]).convert('RGB'); n=Image.open('bg3.png').convert('RGB').resize((2560,1600),Image.LANCZOS)
def put(src,dst,rad):   # 1280 기준 좌표
    s=[int(v*2) for v in src]; d=[int(v*2) for v in dst]; c=o.crop(s).resize((d[2]-d[0],d[3]-d[1]),Image.LANCZOS); m=Image.new('L',c.size,0); ImageDraw.Draw(m).rounded_rectangle((2,2,c.width-3,c.height-3),rad,fill=255); n.paste(c,d[:2],m.filter(ImageFilter.GaussianBlur(1.2)))
put((536,196,787,357),(525,195,792,368),10); put((516,74,801,162),(509,72,806,166),8)
k=2560/1400; a=[int(v*k) for v in (284,154,402,200)]; c=n.crop(a); m=Image.new('L',c.size,0); ImageDraw.Draw(m).rectangle((5,5,c.width-6,c.height-6),fill=255); n.paste(c,(int(405*k),a[1]),m.filter(ImageFilter.GaussianBlur(2)))
n=ImageEnhance.Brightness(n).enhance(1.04); n.save(O+'/shop.webp',quality=90,method=6); n.resize((320,200),Image.LANCZOS).filter(ImageFilter.GaussianBlur(6)).save(O+'/blur.webp',quality=80)
Image.open('out1.png').convert('RGB').resize((1040,800),Image.LANCZOS).save(O+'/outdoor.webp',quality=86)
