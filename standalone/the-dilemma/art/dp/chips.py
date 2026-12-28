"""칩 앞면을 SVG로 그려 dp/poker.css의 맨 끝에 넣는다: python3 art/dp/chips.py"""
import math, re, urllib.parse
P = 'dp/poker.css'; C = {1: ('#F3EEE2', '#2B4C86', '#1D2F55'), 5: ('#B7241C', '#F6EEDC', '#FFF3DA'), 10: ('#1E4E9C', '#F6EEDC', '#FFF3DA'), 25: ('#17653F', '#F6EEDC', '#FFF3DA')}
def chip(v, base, spot, ink):
    arc = lambda r0, r1, a, w: 'M%.1f %.1fA%s %s 0 0 1 %.1f %.1fL%.1f %.1fA%s %s 0 0 0 %.1f %.1fz' % (50+r1*math.cos(a-w), 50+r1*math.sin(a-w), r1, r1, 50+r1*math.cos(a+w), 50+r1*math.sin(a+w), 50+r0*math.cos(a+w), 50+r0*math.sin(a+w), r0, r0, 50+r0*math.cos(a-w), 50+r0*math.sin(a-w))
    spots = ''.join(f'<path d="{arc(36, 50, i*math.pi/3, .17)}"/>' for i in range(6)); dots = ''.join(f'<path d="{arc(39, 47, i*math.pi/3+math.pi/6, .045)}"/>' for i in range(6))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="a" cx=".36" cy=".28" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient></defs><circle cx="50" cy="50" r="50" fill="{base}"/><g fill="{spot}">{spots}{dots}</g><circle cx="50" cy="50" r="35" fill="{base}"/><circle cx="50" cy="50" r="33.500" fill="none" stroke="{ink}" stroke-width="1.600" stroke-dasharray="3.500 2.600" opacity=".8"/><circle cx="50" cy="50" r="26.500" fill="none" stroke="{ink}" stroke-width="1" opacity=".7"/><text x="50" y="{61 if v < 10 else 60}" font-family="Georgia,serif" font-weight="900" font-size="{32 if v < 10 else 28}" text-anchor="middle" fill="{ink}">{v}</text><circle cx="50" cy="50" r="50" fill="url(#a)"/><circle cx="50" cy="50" r="49" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/></svg>'''
s = open(P).read().split('/* 칩 앞면 */')[0].rstrip(); o = []
for v, (b, sp, ink) in C.items():
    o.append(f".pk .v{v}{{--e:{b};--t:{sp};--g:url(\"data:image/svg+xml,{urllib.parse.quote(chip(v, b, sp, ink), safe=chr(32)+'=/:,.()')}\")}}".replace('"', "'", 0))
open(P, 'w').write(s + '\n/* 칩 앞면 */\n' + '\n'.join(o) + '\n')
