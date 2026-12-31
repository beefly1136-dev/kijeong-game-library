"""확대 작업대 그림을 img/w_*.webp 로: python pack_work.py <렌더폴더/work> <img폴더>"""
import sys,os,glob; from PIL import Image
for f in sorted(glob.glob(sys.argv[1]+'/*.png')):
    n=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGBA'); to={'scrap':'tool_scrap','bulbs':'good_lights'}.get(n,'w_'+n)
    if n in('scrap','bulbs'): im=im.crop(im.getchannel('A').getbbox())
    im.save(f'{sys.argv[2]}/{to}.webp',quality=88,method=6)
