// Fresh browser profile followed by two same-profile normal reloads.
// Local HTTP cache behavior is observed, not assumed.
import {spawn} from "node:child_process";
import {mkdirSync,readFileSync,openSync,closeSync,writeFileSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {setTimeout as wait} from "node:timers/promises";
const [directory,browser]=process.argv.slice(2);
if(!directory||!browser)throw Error("usage: browser-load.mjs EVIDENCE CHROME");
const out=resolve(directory),root=resolve("experiments/browser-package/dist");
mkdirSync(out,{recursive:true});
const profile=join(out,"chrome-profile");
if(existsSync(profile))throw Error("require fresh browser profile");
const port=8770,debug=9230,url="http://127.0.0.1:"+port+"/";
const log=join(out,"browser.log");
function start(cmd,args,file){
 const fd=openSync(file,"wx");
 try{return spawn(cmd,args,{stdio:["ignore",fd,fd]});}finally{closeSync(fd);}
}
const server=start("python3",["-m","http.server",String(port),"--bind","127.0.0.1","--directory",root],join(out,"http.log"));
let chrome,ws;
const poll=async(fn,label,limit=180000)=>{
 const deadline=Date.now()+limit;
 while(Date.now()<deadline){const v=await fn();if(v)return v;await wait(250);}
 throw Error("timeout: "+label);
};
try{
 await poll(async()=>{try{return (await fetch(url+"build.json")).ok;}catch{return false;}},"server",30000);
 chrome=start(browser,["--headless","--no-sandbox","--disable-dev-shm-usage","--no-first-run","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--force-device-scale-factor=1","--window-size=1024,768","--remote-debugging-address=127.0.0.1","--remote-debugging-port="+debug,"--enable-logging=stderr","--user-data-dir="+profile,"about:blank"],log);
 const tab=await poll(async()=>{try{return (await(await fetch("http://127.0.0.1:"+debug+"/json/list")).json()).find(t=>t.type==="page");}catch{return false;}},"CDP",30000);
 ws=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((ok,no)=>{ws.addEventListener("open",ok,{once:true});ws.addEventListener("error",no,{once:true});});
 let seq=0;const pending=new Map();
 ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const {ok,no,timer}=pending.get(m.id);clearTimeout(timer);pending.delete(m.id);m.error?no(Error(JSON.stringify(m.error))):ok(m.result);}});
 function call(method,params={}){
  const id=++seq;
  return new Promise((ok,no)=>{const timer=setTimeout(()=>{pending.delete(id);no(Error("CDP timeout "+method));},60000);pending.set(id,{ok,no,timer});ws.send(JSON.stringify({id,method,params}));});
 }
 await call("Page.enable");await call("Network.enable");await call("Network.setCacheDisabled",{cacheDisabled:false});
 const rows=[];
 for(let trial=1;trial<=3;trial++){
  const before=readFileSync(log,"utf8").length;
  const startMs=Date.now();
  if(trial===1)await call("Page.navigate",{url});else await call("Page.reload",{ignoreCache:false});
  const evidence=await poll(()=>{
   const tail=readFileSync(log,"utf8").slice(before);
   if(tail.includes("OCP_PACKAGE_INIT_FAILED")||tail.includes("OCP_LAB_IMPORT_FAILED"))throw Error("runtime failed");
   const init=tail.match(/OCP_PACKAGE_INITIALIZED_MS=(\d+)/);
   const imported=tail.match(/OCP_LAB_IMPORT_VERIFIED [^\n]*elapsed_ms=([\d.]+)/);
   return init&&imported?{initialization_ms:+init[1],validated_import_ms:+imported[1]}:null;
  },"trial "+trial);
  const observation_ms=Date.now()-startMs;
  const perf=await call("Runtime.evaluate",{expression:"JSON.stringify({navigation:performance.getEntriesByType('navigation').map(x=>x.toJSON()),resources:performance.getEntriesByType('resource').map(x=>x.toJSON()),url:location.href,dpr:devicePixelRatio})",returnByValue:true});
  const page=JSON.parse(perf.result.value);
  if(page.url!==url||page.dpr!==1||page.navigation.length!==1||!page.resources.some(x=>x.name.endsWith("/smoke_bg.wasm")))throw Error("missing navigation/WASM evidence");
  const row={trial,condition:trial===1?"fresh-profile":"same-profile-reload",...evidence,observation_ms,page};
  rows.push(row);writeFileSync(join(out,"load.json"),JSON.stringify(rows,null,2)+"\n");
  console.log("OCP_T09_BROWSER_LOAD_TRIAL",JSON.stringify({trial,...evidence,observation_ms,wasm:page.resources.filter(x=>x.name.endsWith("/smoke_bg.wasm")).map(x=>({transferSize:x.transferSize,encodedBodySize:x.encodedBodySize,duration:x.duration}))}));
 }
 console.log("OCP_T09_BROWSER_LOAD_REPEAT_COMPLETE");
}finally{
 ws?.close();
 chrome?.kill("SIGTERM");server.kill("SIGTERM");
}
