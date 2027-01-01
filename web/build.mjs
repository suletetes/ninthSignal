import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
process.chdir(import.meta.dirname);
mkdirSync('dist',{recursive:true});
const read=f=>readFileSync(f,'utf8');
const put=(file,data)=>writeFileSync('dist/'+file,data);
const source=f=>read('../public/'+f);
const template=source('index.html');
const start=template.match(/<button id="start".*?<\/button>/)[0];
const html=template.replace(start,'').replace('<div class="network">',start+'<div class="network">')
.replace('</head>','<link rel="manifest" href="/manifest.webmanifest"></head>')
.replace('<span class="sep">/</span> LOCAL SYSTEM','<span id="offline">This browser</span>')
.replace(' · <a href="/operator">Operator ↗</a>','')
.replace('OFFLINE FIRST / NO PERSONAL DATA','PROGRESS SAVED IN THIS BROWSER')
.replace('Pass a verified contribution forward.','Pass the device or play all nine turns yourself.')
.replace('<button id="continue"','<button id="export" type="button">Export proof</button><button id="continue"');
if(html.includes('/operator')||!html.includes('id="export"'))throw Error('Review changed kiosk layout');
put('index.html',html);
put('spectator.html',html);
put('404.html','<!doctype html><title>Ninth Signal</title><a href="/">Return to Ninth Signal</a>');
put('favicon.svg',source('favicon.svg'));
put('style.css',source('style.css')+'\n'+read('web.css'));
put('manifest.webmanifest',JSON.stringify({name:'Ninth Signal',short_name:'Ninth Signal',start_url:'/',display:'standalone',background_color:'#080e17',theme_color:'#080e17',icons:[{src:'/favicon.svg',sizes:'any',type:'image/svg+xml'}]}));
put('_headers',"/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'\n  Cache-Control: no-cache\n");
await build({entryPoints:['entry.js'],bundle:true,format:'esm',outfile:'dist/app.js',minify:true,
 plugins:[{name:'browser',setup(b){
  b.onResolve({filter:/^node:crypto$/},()=>({path:resolve('digest.js')}));
  b.onResolve({filter:/^\/skins.js$/},()=>({path:resolve('../public/skins.js')}));
 }}]});
const allowed=['index.html','spectator.html','404.html','favicon.svg','style.css','manifest.webmanifest','_headers','app.js','sw.js'];
const digest=createHash('sha256');
for(const file of allowed.filter(f=>f!=='sw.js'))digest.update(read('dist/'+file));
put('sw.js',read('sw.js').replace('__VERSION__',digest.digest('hex').slice(0,16)));
if(readdirSync('dist').some(f=>!allowed.includes(f)))throw Error('Unexpected publish artifact');
