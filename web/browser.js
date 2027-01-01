import {puzzle, certificate, verifyChain, route, hash, SLOTS, ENGINE_VERSION} from '../engine.mjs';

const uuid = () => crypto.randomUUID();
const fresh = () => ({id:uuid(),seed:uuid(),engineVersion:ENGINE_VERSION,symbols:[],certificates:[],session:null});
const db = new Promise((resolve,reject)=>{
  const request = indexedDB.open('ninth-signal',1);
  request.onupgradeneeded = () => request.result.createObjectStore('missions');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
const spectator = location.pathname === '/spectator';
const expired = () => Object.assign(Error('This turn ended. Start again to continue.'),{status:410});

function action(m,path,body,store){
  if(m.engineVersion!==ENGINE_VERSION) throw Error('This saved mission needs a compatible version.');
  const now=Date.now(), version=m.symbols.length;
  if(m.session?.expiresAt<=now) m.session=null;
  const snapshot=()=>({mode:spectator?'spectator':'web demo',id:m.id,version:m.symbols.length,symbols:m.symbols,
    complete:m.symbols.length===SLOTS,activeSession:m.session?.session});
  if(path==='state')return snapshot();
  if(spectator)throw Error('Read-only display');
  if(path==='finale/ack'){
    if(version!==SLOTS || body.id!==m.id)throw expired();
    store.put(m,'last');
    Object.assign(m,fresh());
    return snapshot();
  }
  if(path==='export'){
    const content={state:m};
    return {...content,manifest:{checksum:hash(content)}};
  }
  if(version>=SLOTS)throw expired();
  if(path==='session'){
    m.session??={session:uuid(),wrong:0,hints:0};
    m.session.expiresAt=now+120000;
    return {...m.session,version,graph:puzzle(m.seed,version).graph};
  }
  const turn=m.session;
  if(!turn || body.session!==turn.session)throw expired();
  turn.expiresAt=now+120000;
  if(path==='heartbeat')return {expiresAt:turn.expiresAt};
  if(path==='quit'){m.session=null;return {};}
  const p=puzzle(m.seed,version);
  if(path==='hint'){
    const guided=++turn.hints>=2 || turn.wrong>=2;
    const steps=route(p.graph);
    return guided?{guided,route:steps}:{edge:steps.slice(0,2)};
  }
  if(path!=='answer'||body.version!==version)throw expired();
  if(body.choice!==p.answer){turn.wrong++;return {accepted:false};}
  const cert=certificate(m,body.choice,p,turn.hints>0);
  m.symbols.push(body.choice);
  m.certificates.push(cert);
  m.session=null;
  const verified=verifyChain(m.certificates,{mission:m.id,seed:m.seed,symbols:m.symbols});
  if(!verified.ok)throw Error('Mission verification failed.');
  return {accepted:true,certificate:cert};
}

// A single read/write transaction serializes turns between tabs. Resolve only after commit.
export async function api(path,body={}){
  const database=await db;
  return new Promise((resolve,reject)=>{
    const tx=database.transaction('missions','readwrite');
    const store=tx.objectStore('missions');
    const get=store.get('current');
    let result;
    tx.oncomplete=()=>resolve(result);
    tx.onabort=()=>reject(tx.error || Error('Could not save this turn.'));
    get.onsuccess=()=>{
      try{
        const mission=get.result??fresh();
        result=action(mission,path,body,store);
        if(!get.result || path!=='state')store.put(mission,'current');
      }catch(e){reject(e);tx.abort();}
    };
  });
}

window.ninthWeb=api;
const status=document.querySelector('#offline');
function showStatus(){
  status.textContent=navigator.serviceWorker?.controller ?
    (navigator.onLine?'Offline ready':'Offline') : 'This browser';
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js').catch(()=>{status.textContent='Online only';});
  navigator.serviceWorker.addEventListener('controllerchange',showStatus);
}
showStatus();
addEventListener('online',showStatus);
addEventListener('offline',showStatus);
const link=document.querySelector('a[href="/spectator"]');
if(spectator){
  link.href='/';link.textContent='Return to game';
  document.querySelector('#continue').hidden=true;
  document.querySelector('#export').hidden=true;
}else{
  link.target='_blank';link.rel='noopener';
  document.querySelector('#export').onclick=async()=>{
    const data=await api('export');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    a.download='ninth-signal.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
}
