/**
 * Render check: serve a web export with an SPA fallback and open each route in Playwright Chromium at 393x852;
 * prints the visible text length and page errors per route. Run from the repo root after `npx expo export --platform web`:
 *   node scripts/render-check.js expo/dist /appstore/calculators /library/drug-1
 * Uses the Playwright the cloud image provides (require('playwright')).
 */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const PORT = require("./port-arg")(8099); // --port <n>, 0 = any free port
const dist=process.argv[2];const routes=process.argv.slice(3);
const types={'.js':'application/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.ttf':'font/ttf','.json':'application/json'};
const srv=http.createServer((q,r)=>{let f=path.join(dist,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){const h=f.endsWith('/')?f+'index.html':f+'.html';f=fs.existsSync(h)?h:path.join(dist,'index.html');}r.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r);}).listen(PORT,async()=>{
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:393,height:852}});let errs=[];pg.on('pageerror',e=>errs.push(e.message));
for(const r of routes){errs=[];await pg.goto('http://localhost:'+srv.address().port+r,{waitUntil:'networkidle'});await pg.waitForTimeout(500);const t=(await pg.innerText('body')).trim().length;console.log(r,'text',t,'errors',errs.length,errs[0]||'');}
await b.close();srv.close();});
