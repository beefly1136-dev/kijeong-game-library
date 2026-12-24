"""세 게임의 원본을 가져와 games/에 넣는다. 원본 폴더는 바꾸지 않는다.
   python build.py            각 게임의 브랜치에서 최신 내용을 가져온다(git fetch를 먼저 한다)
   원본이 달라져 고칠 자리를 못 찾으면 멈추고 알려 준다."""
import io, pathlib, re, shutil, subprocess, tarfile
HERE = pathlib.Path(__file__).resolve().parent
TOP = subprocess.run(['git', 'rev-parse', '--show-toplevel'], cwd=HERE, check=True, capture_output=True, text=True).stdout.strip()
GAMES = {'two-keys': ('origin/claude/two-keys', 'TK'), 'lie-vault': ('origin/claude/exciting-ptolemy-lya0xq', 'LV'), 'falling-bridge': ('origin/claude/falling-bridge', 'FB')}
SKIP = ('test/', 'art/', 'README.md', '.gitignore', 'main.js', 'peerjs.min.js', 'qrcode.js')


def swap(s, a, b, what):
    assert s.count(a) == 1, f'{what}: 고칠 자리를 찾지 못했습니다: {a[:60]}'
    return s.replace(a, b)


for g, (ref, up) in GAMES.items():
    out = HERE / 'games' / g; shutil.rmtree(out, ignore_errors=True)
    tar = tarfile.open(fileobj=io.BytesIO(subprocess.run(['git', 'archive', f'{ref}:standalone/{g}'], cwd=TOP, check=True, capture_output=True).stdout))
    for m in tar.getmembers():
        if m.isfile() and not m.name.startswith(SKIP): p = out / m.name; p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(tar.extractfile(m).read())
    h = (out / 'host.js').read_text()
    h = swap(h, 'String(1000 + Math.floor(Math.random() * 9000))', "(window.HUB && HUB.room) || String(1000 + Math.floor(Math.random() * 9000))", g)
    h = swap(h, 'const link = () => {', 'const link = () => { if (window.HUB) return HUB.link;', g)
    h = swap(h, "${solo ? b('leave', '나가기') : ''}", "${b('leave', '게임 고르기')}${b('full', '전체 화면')}", g)
    h = swap(h, f"(window.{up}_PREVIEW ? 'student.html' : '?local')", "'student.html'", g)
    h = swap(h, '(location.host + location.pathname)', '(window.HUB && HUB.site || location.host + location.pathname)', g)
    (out / 'host.js').write_text(h)
    p = (out / 'player.js').read_text()
    (out / 'player.js').write_text(swap(p, '<button data-a="rules">규칙</button>', '<button data-a="full">전체 화면</button><button data-a="rules">규칙</button>', g))
    i = (out / 'index.html').read_text()
    i = swap(i, '&display=swap">', '&display=swap" media="print" onload="this.media=\'all\'">', g)   # 글꼴이 늦어도 화면은 바로 나온다
    i = swap(i, '<script src="peerjs.min.js"></script>\n', '<script src="../../shared/pre.js"></script>\n', g)
    i = swap(i, 'src="qrcode.js"', 'src="../../shared/qrcode.js"', g)
    i = swap(i, '<script src="net.js"></script>', '<script src="net.js"></script>\n<script src="../../shared/net.js"></script>', g)
    i = swap(i, 'src="main.js"', 'src="../../shared/boot.js"', g)
    i = re.sub(r'<meta property="og:[^>]*>\n', '', i)
    for f in ('index.html', 'student.html'): (out / f).write_text(i)
    print(g, subprocess.run(['git', 'log', '-1', '--format=%h %s', ref, '--', f':/standalone/{g}'], cwd=HERE, capture_output=True, text=True).stdout.strip())
