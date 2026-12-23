"""주사위 랠리 모둠 캐릭터(SVG)를 만듭니다.  python3 scripts/generate-characters.py"""
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'client', 'public', 'images')
INK = '#3b2440'


def frame(key, bg1, bg2, body):
    dots = ''.join(
        f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity=".18"/>'
        for x, y, r in [(34, 40, 7), (220, 52, 5), (206, 214, 8), (46, 206, 5), (128, 22, 4), (232, 140, 4)]
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
<defs>
<radialGradient id="bg-{key}" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="{bg1}"/><stop offset="1" stop-color="{bg2}"/></radialGradient>
<radialGradient id="shine-{key}" cx="35%" cy="25%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
<rect width="256" height="256" rx="60" fill="url(#bg-{key})"/>
{dots}
<ellipse cx="128" cy="236" rx="74" ry="12" fill="#000" opacity=".12"/>
{body}
</svg>
'''


def eyes(y=128, dx=34, r=14, cx=128):
    out = ''
    for x in (cx - dx, cx + dx):
        out += (f'<ellipse cx="{x}" cy="{y}" rx="{r - 1}" ry="{r + 2}" fill="{INK}"/>'
                f'<circle cx="{x - 4}" cy="{y - 6}" r="{r * .38:.1f}" fill="#fff"/>'
                f'<circle cx="{x + 5}" cy="{y + 5}" r="{r * .18:.1f}" fill="#fff"/>')
    return out


def blush(y=150, dx=54, cx=128, color='#ff7fa8'):
    return ''.join(f'<ellipse cx="{x}" cy="{y}" rx="15" ry="9" fill="{color}" opacity=".5"/>' for x in (cx - dx, cx + dx))


def smile(y=150, cx=128, w=9):
    return (f'<path d="M{cx - w * 2} {y} q{w} {w} {w * 2} 0 q{w} {w} {w * 2} 0" fill="none" stroke="{INK}" '
            f'stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')


def body(color, belly=None, y=206):
    b = f'<path d="M58 250 Q60 {y - 20} 128 {y - 26} Q196 {y - 20} 198 250 Z" fill="{color}"/>'
    if belly:
        b += f'<ellipse cx="128" cy="{y + 30}" rx="40" ry="34" fill="{belly}"/>'
    return b


def head(color, rx=86, ry=78, cy=126, key=''):
    return (f'<ellipse cx="128" cy="{cy}" rx="{rx}" ry="{ry}" fill="{color}"/>'
            f'<ellipse cx="128" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#shine-{key})"/>')


C = {}

C['fox'] = frame('fox', '#d4f8f2', '#2fbfae',
    body('#ff8f3a', '#fff3e0') +
    '<path d="M54 92 L62 24 L112 66 Z" fill="#ff8f3a"/><path d="M66 80 L70 42 L98 66 Z" fill="#ffe1c4"/>'
    '<path d="M202 92 L194 24 L144 66 Z" fill="#ff8f3a"/><path d="M190 80 L186 42 L158 66 Z" fill="#ffe1c4"/>'
    + head('#ff9b45', key='fox') +
    '<path d="M42 140 Q128 230 214 140 Q190 196 128 202 Q66 196 42 140 Z" fill="#fff6ea"/>'
    + eyes(126) + blush(156, 60) +
    '<ellipse cx="128" cy="150" rx="10" ry="7" fill="' + INK + '"/>' + smile(162, w=7))

C['penguin'] = frame('penguin', '#d6fbff', '#2cc4d8',
    body('#2d3f6b', '#ffffff') +
    head('#2d3f6b', 88, 80, key='penguin') +
    '<path d="M128 84 C104 64 58 76 56 120 C54 170 92 196 128 196 C164 196 202 170 200 120 C198 76 152 64 128 84 Z" fill="#fff"/>'
    '<path d="M118 50 Q128 30 140 48" fill="none" stroke="#2d3f6b" stroke-width="8" stroke-linecap="round"/>'
    + eyes(128, 32) + blush(156, 52) +
    '<path d="M114 148 L142 148 L128 166 Z" fill="#ffb02e" stroke="#f08a00" stroke-width="3" stroke-linejoin="round"/>')

C['frog'] = frame('frog', '#d8ffb8', '#5ccf6b',
    body('#5cc46a', '#e4ffc9') +
    '<circle cx="84" cy="70" r="36" fill="#6fd57c"/><circle cx="172" cy="70" r="36" fill="#6fd57c"/>'
    + head('#6fd57c', 96, 70, 138, key='frog') +
    '<circle cx="84" cy="70" r="24" fill="#fff"/><circle cx="172" cy="70" r="24" fill="#fff"/>'
    + eyes(72, 44, 13) + blush(150, 64) +
    '<path d="M86 158 Q128 196 170 158" fill="#ff6f8e" stroke="' + INK + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
    '<circle cx="118" cy="128" r="3" fill="#3c8f47"/><circle cx="138" cy="128" r="3" fill="#3c8f47"/>')

C['rabbit'] = frame('rabbit', '#f1dcff', '#a77bff',
    body('#ffffff', '#ffe3ee') +
    '<rect x="70" y="4" width="40" height="110" rx="20" fill="#fff" transform="rotate(-10 90 60)"/>'
    '<rect x="81" y="18" width="18" height="80" rx="9" fill="#ffb3cc" transform="rotate(-10 90 60)"/>'
    '<rect x="146" y="4" width="40" height="110" rx="20" fill="#fff" transform="rotate(10 166 60)"/>'
    '<rect x="157" y="18" width="18" height="80" rx="9" fill="#ffb3cc" transform="rotate(10 166 60)"/>'
    + head('#ffffff', 84, 76, 136, key='rabbit') + eyes(134, 32) + blush(160, 54) +
    '<path d="M120 152 L136 152 L128 160 Z" fill="#ff8fb1"/>'
    '<path d="M128 160 v8" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'
    '<rect x="119" y="168" width="8" height="11" rx="3" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>'
    '<rect x="129" y="168" width="8" height="11" rx="3" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>')

C['bear'] = frame('bear', '#ffd6e6', '#ff8fb6',
    body('#b9794d', '#f3d2b0') +
    '<circle cx="62" cy="64" r="30" fill="#b9794d"/><circle cx="62" cy="64" r="16" fill="#f3c9a5"/>'
    '<circle cx="194" cy="64" r="30" fill="#b9794d"/><circle cx="194" cy="64" r="16" fill="#f3c9a5"/>'
    + head('#c4855a', key='bear') + eyes(122, 36) + blush(148, 60) +
    '<ellipse cx="128" cy="158" rx="36" ry="27" fill="#f6dcc0"/>'
    '<ellipse cx="128" cy="148" rx="12" ry="8" fill="' + INK + '"/>' + smile(162, w=7))

C['shiba'] = frame('shiba', '#ffe0ea', '#ff6f91',
    body('#e7a04e', '#fff6e6') +
    '<path d="M50 96 L60 30 L110 70 Z" fill="#e39a47"/><path d="M62 84 L67 46 L96 70 Z" fill="#fff1df"/>'
    '<path d="M206 96 L196 30 L146 70 Z" fill="#e39a47"/><path d="M194 84 L189 46 L160 70 Z" fill="#fff1df"/>'
    + head('#e9a453', key='shiba') +
    '<path d="M48 126 Q60 204 128 206 Q196 204 208 126 Q186 150 128 150 Q70 150 48 126 Z" fill="#fff6e8"/>'
    '<ellipse cx="94" cy="100" rx="9" ry="6" fill="#fff6e8"/><ellipse cx="162" cy="100" rx="9" ry="6" fill="#fff6e8"/>'
    + eyes(124, 34) + blush(158, 58) +
    '<ellipse cx="128" cy="154" rx="11" ry="8" fill="' + INK + '"/>' + smile(166, w=7) +
    '<path d="M122 172 q6 14 12 0" fill="#ff7f9a"/>')

C['cat'] = frame('cat', '#ece6ff', '#9b8cff',
    body('#f6d58a', '#fff8e7') +
    '<path d="M48 96 L56 28 L108 66 Z" fill="#f4cf7b"/><path d="M60 84 L64 46 L94 68 Z" fill="#ffb3c6"/>'
    '<path d="M208 96 L200 28 L148 66 Z" fill="#f4cf7b"/><path d="M196 84 L192 46 L162 68 Z" fill="#ffb3c6"/>'
    + head('#f8d98f', key='cat') +
    '<path d="M116 56 q4 14 0 26 M128 52 q4 16 0 30 M140 56 q4 14 0 26" stroke="#e8a94a" stroke-width="6" fill="none" stroke-linecap="round"/>'
    + eyes(128, 36) + blush(154, 60) +
    '<path d="M121 146 L135 146 L128 154 Z" fill="#ff8fb1"/>' + smile(160, w=7) +
    '<path d="M30 140 L74 146 M30 158 L74 156 M226 140 L182 146 M226 158 L182 156" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>')

C['dragon'] = frame('dragon', '#e2e2ff', '#6c6cf0',
    body('#4fcf9a', '#fff1b8') +
    '<path d="M78 70 Q66 26 92 18 Q90 46 104 62 Z" fill="#ffd84a"/>'
    '<path d="M178 70 Q190 26 164 18 Q166 46 152 62 Z" fill="#ffd84a"/>'
    '<path d="M110 52 L120 30 L130 50 L140 30 L148 54 Z" fill="#ff8ab0"/>'
    + head('#56d6a1', 90, 78, key='dragon') +
    '<ellipse cx="128" cy="164" rx="52" ry="32" fill="#c9f7de"/>'
    + eyes(122, 36) + blush(150, 64) +
    '<ellipse cx="114" cy="160" rx="5" ry="4" fill="' + INK + '"/><ellipse cx="142" cy="160" rx="5" ry="4" fill="' + INK + '"/>'
    + smile(176, w=8))

C['panda'] = frame('panda', '#e6f7d9', '#7ccf75',
    body('#ffffff', None) + '<path d="M58 250 Q60 196 96 184 L96 250 Z M198 250 Q196 196 160 184 L160 250 Z" fill="#2f2b3a"/>' +
    '<circle cx="60" cy="62" r="28" fill="#2f2b3a"/><circle cx="196" cy="62" r="28" fill="#2f2b3a"/>'
    + head('#ffffff', key='panda') +
    '<ellipse cx="92" cy="128" rx="26" ry="32" fill="#2f2b3a" transform="rotate(20 92 128)"/>'
    '<ellipse cx="164" cy="128" rx="26" ry="32" fill="#2f2b3a" transform="rotate(-20 164 128)"/>'
    '<circle cx="94" cy="124" r="11" fill="#fff"/><circle cx="162" cy="124" r="11" fill="#fff"/>'
    '<circle cx="96" cy="126" r="7" fill="' + INK + '"/><circle cx="160" cy="126" r="7" fill="' + INK + '"/>'
    '<circle cx="93" cy="122" r="2.6" fill="#fff"/><circle cx="157" cy="122" r="2.6" fill="#fff"/>'
    + blush(166, 58) + '<ellipse cx="128" cy="156" rx="10" ry="7" fill="' + INK + '"/>' + smile(168, w=7))

C['chick'] = frame('chick', '#dff4ff', '#59b7f0',
    '<path d="M60 250 Q70 214 96 208 L106 222 L118 206 L128 222 L140 206 L150 222 L160 206 Q190 214 196 250 Z" fill="#ffffff" stroke="#f0e2c4" stroke-width="3"/>'
    + '<path d="M118 40 Q124 14 134 34 Q142 18 144 44" fill="#ffd93b" stroke="#f2b705" stroke-width="3"/>'
    + head('#ffe04d', 88, 86, 132, key='chick') +
    '<path d="M44 140 Q30 164 54 176" fill="#ffd23a"/><path d="M212 140 Q226 164 202 176" fill="#ffd23a"/>'
    + eyes(122, 32) + blush(152, 56) +
    '<path d="M112 148 Q128 138 144 148 Q128 166 112 148 Z" fill="#ff9d2e" stroke="#e57f00" stroke-width="3" stroke-linejoin="round"/>')

C['hamster'] = frame('hamster', '#ffe1d1', '#ff9f80',
    body('#f5b47a', '#fff4e6') +
    '<circle cx="70" cy="72" r="22" fill="#f5b47a"/><circle cx="70" cy="72" r="11" fill="#ffc6c6"/>'
    '<circle cx="186" cy="72" r="22" fill="#f5b47a"/><circle cx="186" cy="72" r="11" fill="#ffc6c6"/>'
    + head('#f7bb82', 92, 80, key='hamster') +
    '<ellipse cx="72" cy="158" rx="38" ry="32" fill="#fff4e6"/><ellipse cx="184" cy="158" rx="38" ry="32" fill="#fff4e6"/>'
    '<ellipse cx="128" cy="164" rx="30" ry="28" fill="#fff4e6"/>'
    '<path d="M128 60 v30" stroke="#e39b5e" stroke-width="8" stroke-linecap="round"/>'
    + eyes(122, 36, 12) + blush(150, 62) +
    '<ellipse cx="128" cy="148" rx="7" ry="5" fill="#ff8fa3"/>' + smile(158, w=6))

C['koala'] = frame('koala', '#dff0ff', '#7fb2e5',
    body('#a7adbd', '#e9ecf3') +
    '<circle cx="50" cy="96" r="40" fill="#a7adbd"/><circle cx="50" cy="96" r="24" fill="#f1e4ee"/>'
    '<circle cx="206" cy="96" r="40" fill="#a7adbd"/><circle cx="206" cy="96" r="24" fill="#f1e4ee"/>'
    + head('#b4bac9', 84, 76, 132, key='koala') + eyes(124, 38, 12) + blush(156, 58) +
    '<ellipse cx="128" cy="146" rx="18" ry="24" fill="#4a4458"/><ellipse cx="122" cy="136" rx="5" ry="7" fill="#fff" opacity=".4"/>'
    + smile(178, w=6))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for key, svg in C.items():
        with open(os.path.join(OUT, f'char-{key}.svg'), 'w', encoding='utf-8') as f:
            f.write(svg)
    print('wrote', len(C), 'characters to', os.path.abspath(OUT))
