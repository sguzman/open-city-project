// Drive the already running exact browser package through real CDP key events.
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {setTimeout as wait} from "node:timers/promises";
const [port,dir,logPath]=process.argv.slice(2);
const need=(v,m)=>{if(!v)throw Error(m)};
need(port&&dir&&logPath,"usage: capture-browser.mjs PORT DIR LOG");
mkdirSync(dir);
const tabs=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
const target=tabs.find(t=>t.type==="page"&&t.url.includes("/open-city-project/demo/"));
need(target,"missing exact browser target");
const ws=new WebSocket(target.webSocketDebuggerUrl);let seq=0;const pending=new Map();
ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result);}});
await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true});});
async function call(method,params={}){
 const id=++seq;
 return new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout "+method));},30000);
 pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}});
 ws.send(JSON.stringify({id,method,params}));
 });
}
async function key(code,key){
 const n=key.length===1?key.toUpperCase().charCodeAt(0):0;
 const params={code,key,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
 await call("Input.dispatchKeyEvent",{type:"keyDown",...params});
 // Hold across a real rendered update, then release.
 await wait(900);
 await call("Input.dispatchKeyEvent",{type:"keyUp",...params});
}
try{
 await call("Page.enable");await call("Page.bringToFront");
 // Click the existing Bevy canvas to focus it rather than assuming body focus.
 const rect=(await call("Runtime.evaluate",{expression:"JSON.stringify(document.querySelector('canvas')?.getBoundingClientRect().toJSON())",returnByValue:true})).result.value;
 need(rect,"missing Bevy canvas");const b=JSON.parse(rect);need(b.width>0&&b.height>0,"empty canvas");
 const x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2);
 await call("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});
 await call("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});
 const names=["sidewalk","bench","storefront","sedan","palm"];
 for(let i=0;i<names.length;i++){
 // Go through a different view first so each orbit selection has fresh evidence.
 await key("Digit"+(i+1),String(i+1));await key("KeyF","f");
 const before=readFileSync(logPath,"utf8").length;
 await key("KeyO","o");
 const marker="OCP_INSPECTION_SELECTED asset="+names[i]+" view=Orbit";
 let matched=false;
 for(let j=0;j<25;j++){if(readFileSync(logPath,"utf8").slice(before).includes(marker)){matched=true;break;}await wait(500);}
 need(matched,"keyboard selection not observed: "+marker);
 await wait(1500);
 const shot=await call("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false});
 need(typeof shot.data==="string"&&shot.data.length>100,"missing screenshot");
 writeFileSync(join(dir,names[i]+"-orbit.png"),Buffer.from(shot.data,"base64"),{flag:"wx"});
 console.log("OCP_BROWSER_CAPTURE_SAVED asset="+names[i]+" view=Orbit");
 }
 console.log("OCP_BROWSER_CAPTURE_COMPLETE images=5");
}finally{ws.close();}
