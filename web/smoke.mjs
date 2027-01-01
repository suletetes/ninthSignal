import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
process.chdir(import.meta.dirname);
const url=process.argv[2];
assert(url?.startsWith('https://'));
mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:chromium.executablePath()});
const errors=[];
function watch(page){
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,170));});
  page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())});
}
function solve(text){
 const links=[...text.matchAll(/(IN|[A-C]|\d+) to (IN|[A-C]|\d+)/g)];
 const seen=new Set(['IN']);
 for(const from of seen)for(const [,a,b] of links)if(a===from)seen.add(b);
 const exits=[...'ABC'].filter(c=>seen.has(c));
 assert.equal(exits.length,1);
 return exits[0];
}
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:960}});
 const p=await ctx.newPage();watch(p);
 const wait=sel=>p.waitForSelector(sel);
 const click=sel=>p.click(sel);
 const count=(page,n)=>page.waitForFunction(n=>parseInt(document.querySelector('#count').textContent)===n,n);
 const answer=async()=>solve(await p.textContent('#edges'));
 const choose=c=>click('button[aria-label="Choose exit '+c+'"]');
 const res=await p.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
 console.log('GET',res.status(),p.url());assert.equal(res.status(),200);
 await wait('#start:enabled');
 await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
 assert(await p.evaluate(()=>document.querySelector('#start').getBoundingClientRect().bottom<=innerHeight));
 const bundle=await ctx.request.get(url+'/app.js');
 assert.equal(await bundle.text(),readFileSync('dist/app.js','utf8'),'Public bundle differs from local build');
 for(const path of ['/operator','/api/state']){
   const page=await ctx.request.get(url+path);
   assert.equal(page.status(),404);
 }
 await p.screenshot({path:'artifacts/home.png',fullPage:true});
 assert.equal(await p.locator('[href="/operator"]').count(),0);
 await click('#mute');assert.equal(await p.getAttribute('#mute','aria-pressed'),'true');
 await p.reload();await wait('#start:enabled');
 assert.equal(await p.getAttribute('#mute','aria-pressed'),'true');await click('#mute');
 const [spec]=await Promise.all([ctx.waitForEvent('page'),click('a[href="/spectator"]')]);watch(spec);
 await spec.waitForSelector('body.spectator');assert.equal(await spec.isVisible('#start'),false);
 await p.bringToFront();await click('#start');await wait('#play');
 await click('summary');await wait('#edges');const right=await answer();
 await choose([...'ABC'].find(c=>c!==right));await wait('#feedback.error');await count(p,0);
 await click('#hint');await wait('text=Trace the edge');await click('#hint');await wait('text=Guided route');
 assert(await p.evaluate(()=>document.querySelector('#feedback').getBoundingClientRect().bottom<=innerHeight+1));
 await click('#quit');await wait('#start:enabled');
 console.log('PASS sound persistence, spectator, text, wrong answer, hints, quit');
 for(let i=1;i<=9;i++){
   await click('#start');await wait('#play');
   if(i===1){await click('#hint');await wait('text=Trace the edge');}
   if(i===3){
     const before=await p.textContent('#edges');
     await ctx.setOffline(true);await p.reload();await wait('#start:enabled');
     await wait('text=Resume your signal');await click('#start');await wait('#play');
     assert.equal(await p.textContent('#edges'),before);
     await spec.reload();await spec.waitForSelector('body.spectator');
     console.log('PASS offline reload and resume');
   }
   if(i===6)await ctx.setOffline(false);
   await choose(await answer());await count(p,i);
   assert.equal(Number((await p.textContent('#possibilities')).replace(/\D/g,'')),3**(9-i));
   if(i===1||i===5||i===9)await count(spec,i);
 }
 await wait('#finale');await click('#replay');await click('#skip');
 assert.equal(await p.locator('#chain .lit').count(),9);
 assert.equal(await spec.isVisible('#continue'),false);
 const [download]=await Promise.all([p.waitForEvent('download'),click('#export')]);
 await download.saveAs('artifacts/mission.json');
 const result=execFileSync(process.execPath,['../scripts/verify.mjs','artifacts/mission.json'],{encoding:'utf8'});
 assert.match(result,/OK \(9\/9 signals\)/);assert.match(result,/manifest: OK/);console.log(result);
 assert.equal(JSON.parse(readFileSync('artifacts/mission.json')).state.certificates[0].assisted,true);
 await click('#continue');await wait('#handoff');await count(spec,0);await wait('#start:visible');
 console.log('PASS nine turns, spectator synchronization, replay, skip, export, handoff');
 const mobile=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const m=await mobile.newPage();watch(m);
 for(const query of ['?skin=lattice','?skin=orbital&baseline=1']){
   await m.goto(url+'/'+query);await m.waitForSelector('#start:enabled');
   await m.tap('#start');await m.waitForSelector('#play');
   await m.screenshot({path:'artifacts/mobile.png',fullPage:true});
   assert(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await m.tap('button[aria-label="Choose exit '+solve(await m.textContent('#edges'))+'"]');
   await count(m,query.includes('baseline')?2:1);
 }
 await count(p,0);
 console.log('PASS mobile touch, skins, baseline, separate browser storage');
 const keyboard=await browser.newPage({viewport:{width:1280,height:720}});watch(keyboard);
 await keyboard.clock.install();
 await keyboard.goto(url);await keyboard.waitForSelector('#start:enabled');
 await keyboard.locator('#start').focus();await keyboard.keyboard.press('Enter');
 await keyboard.waitForSelector('#play');
 await keyboard.clock.fastForward(106000);
 await keyboard.waitForSelector('#timer.warn');
 await keyboard.keyboard.press('Tab');
 await keyboard.waitForFunction(()=>!document.querySelector('#timer').classList.contains('warn'));
 await keyboard.clock.fastForward(123000);
 await keyboard.waitForSelector('#start:enabled');
 await keyboard.waitForSelector('text=Session expired');
 await keyboard.locator('#start').focus();await keyboard.keyboard.press('Space');
 await keyboard.waitForSelector('#play');
 const key=solve(await keyboard.textContent('#edges'));
 await keyboard.locator('button[aria-label="Choose exit '+key+'"]').press('Enter');
 await count(keyboard,1);
 console.log('PASS keyboard, timeout warning, renewal, expiry and restart');
 assert.deepEqual(errors,[]);
}finally{console.log('Browser errors',errors);await browser.close();}
