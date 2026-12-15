/**
 * Contrast audit (B-08, B-27, B-25): for every visible element with its own text, the WCAG contrast of its colour
 * against the nearest opaque background, in light and dark. Prints count, failures under 4.5:1 and the worst case,
 * and saves a screenshot per route and scheme to $OUT (default .). CLICK="Tab label" taps a tab first.
 *   OUT=/tmp node scripts/contrast-audit.js expo/dist standard  # full shared set
 *   node scripts/contrast-audit.js expo/dist after /appstore/references
 *   PREFS='{"contrast":"increased"}' node scripts/contrast-audit.js expo/dist increased /today   (Y-06)
 *   SEED_LISTS=1 node scripts/contrast-audit.js expo/dist lists /my-checklists /my-checklists/my-audit-1   (S-046a:
 *   a synthetic list the resident owns, scripts/synthetic-lists.js, is stored first)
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
 if(process.env.SEED_LISTS)await pg.addInitScript(s=>{for(const [k,v] of Object.entries(s))localStorage.setItem(k,v);},require('./synthetic-lists').myListSeed());
 await pg.goto('http://localhost:'+srv.address().port+route,{waitUntil:'networkidle'});
 await waitForScreen(pg,route);
 await pg.waitForTimeout(600);if(process.env.CLICK){await pg.getByText(process.env.CLICK,{exact:true}).first().click();await pg.waitForTimeout(500);}
 if(await unavailable(pg)) throw new Error('Unavailable screen: '+route);
 const res=await require('./contrast-measure')(pg);
 if(!res.n) throw new Error('No measurable text on '+scheme+' '+route);
 if(res.fail) process.exitCode=1;
 console.log(label,scheme,route,JSON.stringify(res));
 await pg.screenshot({path:`${process.env.OUT||'.'}/${label}-${scheme}-${route.replace(/\W+/g,'_')}.png`});await pg.close();}
await b.close();srv.close();});
