// Serve the preview tree only on loopback, including byte ranges for mobile Safari.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const types={'.mp4':'video/mp4','.webm':'video/webm','.css':'text/css','.html':'text/html','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg'};
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:4173');
 const file=path.resolve('.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
 if(!file.startsWith(process.cwd()+'/')||!types[path.extname(file)]||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 const size=fs.statSync(file).size;
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(size-1,Number(range[2])):size-1;
 if(start>end){res.writeHead(416);res.end();return}
 const headers={'Connection':'close','Content-Type':types[path.extname(file)],'Content-Length':end-start+1,'Accept-Ranges':'bytes'};
 for(const h of require('../vercel.json').headers[0].headers)headers[h.key]=h.value.replace('; upgrade-insecure-requests','');
 if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
 res.writeHead(range?206:200,headers);if(req.method==='HEAD')res.end();else fs.createReadStream(file,{start,end}).pipe(res);
}).listen(4173,'127.0.0.1');
