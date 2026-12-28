"""「더 딜레마」에 넣을 폴더를 만든다. python hub.py <저장소>/games/the-dilemma
로비가 방과 연결을 맡으므로 첫 화면(main.js)과 PeerJS는 빼고, 단추 몇 개만 로비의 것으로 바꾼다."""
import os,re,shutil,sys
here=os.path.dirname(os.path.abspath(__file__)); out=os.path.join(sys.argv[1],'games','deep-limit'); shutil.rmtree(out,ignore_errors=True); os.makedirs(out)
rd=lambda f:open(os.path.join(here,f),encoding='utf-8').read()
def wr(f,s): open(os.path.join(out,f),'w',encoding='utf-8').write(s)
def ed(s,subs):
    for a,b in subs:
        assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
    return s
for d in('img','voice'): shutil.copytree(os.path.join(here,d),os.path.join(out,d))
for f in('brief.js','common.js','dive.js','engine.js','net.js','sound.js','style.css'): shutil.copy(os.path.join(here,f),out)
h=rd('host.js').replace("'host2'","'host'")
wr('host.js',ed(h,[
 ("const link = () => { const u","const link = () => { if (window.HUB) return HUB.link; const u"),
 ("sv ? sv.room : String(","sv ? sv.room : (window.HUB && HUB.room) || String("),
 ("(window.DL_PREVIEW ? 'student.html' : '?local')","'student.html'"),
 ("esc((location.host + location.pathname)","esc((window.HUB && HUB.site || location.host + location.pathname)"),
 ("${solo ? b('leave', '나가기') : ''}","${b('leave', '게임 고르기')}${b('full', '전체 화면')}")]))
wr('player.js',ed(rd('player.js'),[("<button data-a=\"rules\">규칙</button>`);","<button data-a=\"full\">전체 화면</button><button data-a=\"rules\">규칙</button>`);")]))
p=rd('index.html'); p=re.sub(r'<meta property="og:.*\n','',p)
p=ed(p,[('<script src="peerjs.min.js"></script>\n<script src="qrcode.js"></script>\n<script src="net.js"></script>','<script src="../../shared/pre.js"></script>\n<script src="../../shared/qrcode.js"></script>\n<script src="net.js"></script>\n<script src="../../shared/net.js"></script>'),('<script src="main.js"></script>','<script src="../../shared/boot.js"></script>')])
wr('index.html',p); wr('student.html',p)
