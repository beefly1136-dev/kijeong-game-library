"""가게 그림의 간판만 바꾼다: python sign.py <가게.webp> <sign.png> <저장할 가게.webp>
sign.png 는 ../shop.py shop 장면의 가로 500~820, 세로 60~175 (1280×800 기준)를 두 배 크기로 렌더링한 것"""
import sys; from PIL import Image,ImageFilter,ImageDraw,ImageEnhance
n=Image.open(sys.argv[1]).convert('RGB'); c=Image.open(sys.argv[2]).convert('RGB').crop((32,28,602,204)).resize((594,188),Image.LANCZOS); c=ImageEnhance.Brightness(c).enhance(1.04)
m=Image.new('L',c.size,0); ImageDraw.Draw(m).rounded_rectangle((2,2,c.width-3,c.height-3),8,fill=255); n.paste(c,(1018,144),m.filter(ImageFilter.GaussianBlur(1.2))); n.save(sys.argv[3],quality=92,method=6)
