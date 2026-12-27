const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const official=require('./official.cjs');
const {createPushManager}=require('./push.cjs');
const push=createPushManager(()=>official.schedule());
const port=Number(process.env.PORT)||8765;
const host=process.env.RENDER?'0.0.0.0':'127.0.0.1';
const files={
  '/':['index.html','text/html; charset=utf-8'],
  '/index.html':['index.html','text/html; charset=utf-8'],
  '/robots.txt':['robots.txt','text/plain; charset=utf-8'],
  '/sitemap.xml':['sitemap.xml','application/xml; charset=utf-8'],
  '/favicon.svg':['favicon.svg','image/svg+xml'],
  '/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],
  '/sw.js':['sw.js','text/javascript; charset=utf-8'],
  '/icons/icon-192.png':['icons/icon-192.png','image/png'],
  '/icons/icon-512.png':['icons/icon-512.png','image/png'],
  '/icons/icon-maskable-512.png':['icons/icon-maskable-512.png','image/png'],
  '/icons/apple-touch-icon.png':['icons/apple-touch-icon.png','image/png'],
  '/enhancements.js':['enhancements.js','text/javascript; charset=utf-8'],
  '/live.js':['live.js','text/javascript; charset=utf-8'],
  '/polish.js':['polish.js','text/javascript; charset=utf-8'],
  '/install.js':['install.js','text/javascript; charset=utf-8'],
  '/winter.js':['winter.js','text/javascript; charset=utf-8'],
  '/push.js':['push.js','text/javascript; charset=utf-8'],
  '/extras.js':['extras.js','text/javascript; charset=utf-8']
};
function readJson(req){
  return new Promise((resolve,reject)=>{
    let data='';
    req.on('data',chunk=>{
      data+=chunk;
      if(data.length>16384){reject(Error('Body too large'));req.destroy()}
    });
    req.on('end',()=>{try{resolve(JSON.parse(data||'{}'))}catch(e){reject(e)}});
    req.on('error',reject);
  });
}
const server=http.createServer(async(req,res)=>{
  const route=new URL(req.url,'http://127.0.0.1').pathname;
  if(req.method==='POST'&&(route==='/push/subscribe'||route==='/push/unsubscribe')){
    try{
      const body=await readJson(req);
      const out=route==='/push/subscribe'?push.subscribe(body):push.unsubscribe(body);
      res.writeHead(out.ok?200:400,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(out));
    }catch{
      res.writeHead(400,{'Content-Type':'application/json'}).end('{"ok":false}');
    }
    return;
  }
  if(req.method!=='GET'){res.writeHead(405).end();return}
  if(route==='/push/public-key'){
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify({publicKey:push.getPublicKey()}));
    return;
  }
  if(route==='/official-schedule'||route.startsWith('/official-address/')){
    try{
      const [, ,part,id]=route.split('/');
      const result=route==='/official-schedule'
        ?await official.schedule():await official.address(part,id);
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(result));
    }catch{
      res.writeHead(502,{'Content-Type':'application/json'}).end('{}');
    }
    return;
  }
  if(!Object.hasOwn(files,route)){res.writeHead(404).end();return}
  const [file,type]=files[route];
  fs.readFile(path.join(__dirname,file),(err,body)=>{
    if(err){res.writeHead(500).end();return}
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'}).end(body);
  });
});
server.on('error',err=>{
  console.error('Не удалось запустить Gridlight:',err.message);
  process.exitCode=1;
});
server.listen(port,host,()=>{
  push.start();
  const url=`http://127.0.0.1:${port}/`;
  console.log('Gridlight:',url,'\nДля остановки закройте это окно.');
  if(process.platform==='win32'&&!process.argv.includes('--no-open')){
    const browser=spawn('cmd.exe',['/c','start','',url],{stdio:'ignore',windowsHide:true});
    browser.on('error',()=>{});
  }
});
