import {readFileSync,writeFileSync} from "node:fs";
import {setTimeout as wait} from "node:timers/promises";
import {parseQa} from "./hardware-qa-parse.mjs";
const [port,dir,mode]=process.argv.slice(2),ci=mode==='--ci',key=ci?'j':'b',code=ci?'KeyJ':'KeyB',vk=ci?74:66;
const need=(x,m)=>{if(!x)throw Error(m)};
const base="http://127.0.0.1:"+port;
let page,version;
for(let i=0;i<120&&!page;i++){try{version=await(await fetch(base+"/json/version")).json();page=(await(await fetch(base+"/json/list")).json()).find(t=>t.type==="page"&&t.url.includes("/combined/"));}catch{}if(!page)await wait(250);}
need(page,"QA browser page missing");
async function connect(url){
 const ws=new WebSocket(url);await new Promise((ok,bad)=>{ws.addEventListener("open",ok,{once:true});ws.addEventListener("error",bad,{once:true})});
 let seq=0;const pending=new Map();
 ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data),p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.t);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}});
 return {close:()=>ws.close(),call:(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout "+method))},60000);pending.set(id,{resolve,reject,t});ws.send(JSON.stringify({id,method,params}));})};
}
const browser=await connect(version.webSocketDebuggerUrl);
try{const info=await browser.call("SystemInfo.getInfo");writeFileSync(dir+"/browser-gpu.json",JSON.stringify({browser:version.Browser,gpu:info.gpu},null,2)+"\n");}finally{browser.close();}
const tab=await connect(page.webSocketDebuggerUrl),call=tab.call,evalv=async expression=>(await call("Runtime.evaluate",{expression,returnByValue:true})).result.value;
const until=async(fn,ms,label)=>{const start=Date.now();while(Date.now()-start<ms){const v=await fn();if(v)return v;await wait(250)}throw Error("QA timeout "+label)};
const log=()=>readFileSync(dir+"/browser.log","utf8");
try{
 await call("Page.bringToFront");
 await until(()=>evalv("!document.querySelector('#activate').disabled"),120000,"activation");
 const r=await evalv("document.querySelector('#activate').getBoundingClientRect().toJSON()"),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);
 await call("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await call("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});
 await until(()=>log().includes("OCP_COMBINED_SCENE_VERIFIED"),180000,"scene");
 await evalv("document.querySelector('#lab-canvas').focus();true");
 await call("Input.dispatchKeyEvent",{type:"rawKeyDown",code,key,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});await wait(1200);await call("Input.dispatchKeyEvent",{type:"keyUp",code,key,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});
 await until(()=>log().includes("OCP_QA_DONE cases=4"),300000,"four workloads");
 const cases=parseQa(log(),ci?8:120);
 const perf=await evalv("({visibility:document.visibilityState, dpr:devicePixelRatio, viewport:[innerWidth,innerHeight], resources:performance.getEntriesByType('resource').map(x=>({name:new URL(x.name).pathname,duration:x.duration,transferSize:x.transferSize,encodedBodySize:x.encodedBodySize})), navigation:performance.getEntriesByType('navigation').map(x=>({duration:x.duration,transferSize:x.transferSize}))})");
 need(perf.visibility==="visible","browser not visible");
 writeFileSync(dir+"/browser-results.json",JSON.stringify({cases,performance:perf},null,2)+"\n");
 const shot=await call("Page.captureScreenshot",{format:"png",fromSurface:true});const bytes=Buffer.from(shot.data,"base64");need(bytes.length>1000,"invalid browser capture");writeFileSync(dir+"/browser.png",bytes);
}finally{tab.close();}
