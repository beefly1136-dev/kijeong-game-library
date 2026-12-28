/* 시험용 정적 서버 */
const http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg'};
module.exports=port=>new Promise(ok=>{const s=http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(p)]||'x/x'});r.end(d)})}).listen(port||0,()=>ok(s.address().port))});
