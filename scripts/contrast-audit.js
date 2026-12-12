/**
 * Contrast audit (B-08, B-27, B-25): for every visible element with its own text, the WCAG contrast of its colour
 * against the nearest opaque background, in light and dark. Prints count, failures under 4.5:1 and the worst case,
 * and saves a screenshot per route and scheme to $OUT (default .). CLICK="Tab label" taps a tab first.
 *   OUT=/tmp node scripts/contrast-audit.js expo/dist standard  # full shared set
 *   node scripts/contrast-audit.js expo/dist after /appstore/references
 *   PREFS='{"contrast":"increased"}' node scripts/contrast-audit.js expo/dist increased /today   (Y-06)
 */
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const {routes: defaults, unavailable} = require('./accessibility-routes');
const waitForScreen = require('./wait-for-screen');
const [dist,label,...selected]=process.argv.slice(2);
const routes = selected.length ? selected : defaults;
const srv=http.createServer((q,r)=>{let f=path.join(dist,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){const h=f.endsWith('/')?f+'index.html':f+'.html';f=fs.existsSync(h)?h:path.join(dist,'index.html');}
const ty={'.js':'application/javascript','.html':'text/html','.css':'text/css','.ttf':'font/ttf'}[path.extname(f)];if(ty)r.setHeader('content-type',ty);fs.createReadStream(f).pipe(r);}).listen(0,async()=>{
const b=await chromium.launch();
for (const scheme of ['light','dark']) for (const route of routes) {
 const pg=await b.newPage({viewport:{width:393,height:852},colorScheme:scheme,deviceScaleFactor:2});
 // Y-06: PREFS='{"contrast":"increased"}' stores those preferences first (the third theme: increased contrast).
 if(process.env.PREFS)await pg.addInitScript(p=>localStorage.setItem('gas:preferences:v1',JSON.stringify({version:1,data:{theme:'system',role:'resident',mode:'quick',favorites:[],recents:[],institution:'',emergencyContact:'',concentrations:'',...JSON.parse(p)}})),process.env.PREFS);
 await pg.goto('http://localhost:'+srv.address().port+route,{waitUntil:'networkidle'});
 await waitForScreen(pg,route);
 await pg.waitForTimeout(600);if(process.env.CLICK){await pg.getByText(process.env.CLICK,{exact:true}).first().click();await pg.waitForTimeout(500);}
 if(await unavailable(pg)) throw new Error('Unavailable screen: '+route);
 const res=await pg.evaluate(()=>{
  const parse=c=>{const m=c.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0];};
  const lum=([r,g,b])=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bgOf=el=>{for(let e=el;e;e=e.parentElement){const c=parse(getComputedStyle(e).backgroundColor);if((c[3]===undefined||c[3]>0.9)&&getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)')return c;}return [255,255,255];};
  let n=0,fail=0,min=99,worst='';const bodyBg=getComputedStyle(document.body).backgroundColor;
  for(const el of document.querySelectorAll('div,span')){const own=[...el.childNodes].some(x=>x.nodeType===3&&x.textContent.trim());if(!own)continue;const r=el.getBoundingClientRect();if(!r.width)continue;
   const fg=parse(getComputedStyle(el).color),bg=bgOf(el);const [a,b2]=[lum(fg),lum(bg)].sort((x,y)=>y-x);const cr=(a+.05)/(b2+.05);n++;if(cr<4.5){fail++;}if(cr<min){min=cr;worst=el.textContent.trim().slice(0,30)+' '+getComputedStyle(el).color+' on '+bg.join(',');}}
  return {n,fail,min:min.toFixed(2),worst,bodyBg};});
 if(!res.n) throw new Error('No measurable text on '+scheme+' '+route);
 if(res.fail) process.exitCode=1;
 console.log(label,scheme,route,JSON.stringify(res));
 await pg.screenshot({path:`${process.env.OUT||'.'}/${label}-${scheme}-${route.replace(/\W+/g,'_')}.png`});await pg.close();}
await b.close();srv.close();});
