import {writeFileSync} from "node:fs";
import {setTimeout as wait} from "node:timers/promises";
const [port,out]=process.argv.slice(2);
const need=(v,m)=>{if(!v)throw Error(m)};
let page;
for(let i=0;i<40&&!page;i++){
 try{const tabs=await(await fetch("http://127.0.0.1:"+port+"/json/list")).json();page=tabs.find(t=>t.type==="page"&&t.url.includes("/open-city-project/audio/"))}catch{}
 if(!page)await wait(250)
}
need(page,"audio page missing");
const ws=new WebSocket(page.webSocketDebuggerUrl),pending=new Map();let seq=0;
ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result)}});
await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true})});
const call=(method,params={})=>new Promise((resolve,reject)=>{
 const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout "+method))},10000);
 pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});
 ws.send(JSON.stringify({id,method,params}));
});
const evaluate=async expression=>(await call("Runtime.evaluate",{expression,returnByValue:true})).result.value;
async function state(expected){
 for(let i=0;i<80;i++){
  const s=await evaluate("window.result");
  if(s?.status==="failed")throw Error(s.error);
  if(s?.status===expected)return s;
  await wait(250)
 }throw Error("timed out: "+expected)
}
try{
 await call("Page.bringToFront");
 const before=await state("ready");
 need(before.initialized===false,"engine started before activation");
 await wait(400);
 need((await evaluate("window.result.status"))==="ready","unexpected activation");
 const rect=await evaluate("document.querySelector('#activate').getBoundingClientRect().toJSON()");
 const x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
 await call("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});
 await call("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});
 const result=await state("passed");
 need(result.trusted&&result.initialized&&result.phases.includes(1)&&result.phases.includes(2)&&result.phases.at(-1)===3,"engine sink lifecycle evidence missing");
 writeFileSync(out,JSON.stringify(result,null,2)+"\n");
 console.log("OCP_BEVY_AUDIO_BROWSER_VERIFIED",JSON.stringify(result));
}finally{ws.close()}
