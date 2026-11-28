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
async function viewport(){
 const result=await call("Runtime.evaluate",{expression:`JSON.stringify((()=>{
 const c=document.querySelector("#lab-canvas"),p=document.querySelector("#lab-stage");
 if(!c||!p)return null;
 return {canvas:c.getBoundingClientRect().toJSON(),parent:p.getBoundingClientRect().toJSON(),
 width:innerWidth,height:innerHeight,dpr:devicePixelRatio,bufferWidth:c.width,bufferHeight:c.height,
 scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,
 scrollX,scrollY,canvasCount:document.querySelectorAll("canvas").length};
 })())`,returnByValue:true});
 return JSON.parse(result.result.value);
}
function fits(v){
 if(!v)return false;
 const {canvas:c,parent:p}=v,near=(a,b)=>Math.abs(a-b)<=2;
 return v.canvasCount===1&&c.width>=320&&c.height>=240&&c.left>=-1&&c.top>=-1&&c.right<=v.width+1&&c.bottom<=v.height+1
 &&near(c.left,p.left)&&near(c.top,p.top)&&near(c.width,p.width)&&near(c.height,p.height)
 &&v.scrollWidth<=v.width+1&&v.scrollHeight<=v.height+1&&v.scrollX===0&&v.scrollY===0
 &&near(v.bufferWidth,c.width*v.dpr)&&near(v.bufferHeight,c.height*v.dpr);
}
async function waitViewport(label){
 let last=null;
 for(let i=0;i<40;i++){last=await viewport();if(fits(last)){console.log("OCP_BROWSER_VIEWPORT_VERIFIED "+label+" "+JSON.stringify(last));return last;}await wait(250);}
 throw Error("OCP_BROWSER_VIEWPORT_FAILED "+label+" "+JSON.stringify(last));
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
 // Verify backing-buffer geometry as well as DOM visibility, including resize and DPR.
 const first=await waitViewport("initial");
 await call("Emulation.setDeviceMetricsOverride",{width:800,height:600,deviceScaleFactor:1,mobile:false});
 const small=await waitViewport("800x600@1");need(small.width===800&&small.height===600,"resize not applied");
 await call("Emulation.setDeviceMetricsOverride",{width:960,height:640,deviceScaleFactor:2,mobile:false});
 const dense=await waitViewport("960x640@2");need(dense.width===960&&dense.height===640&&dense.dpr===2,"DPR override not applied");
 await call("Emulation.clearDeviceMetricsOverride");
 const restored=await waitViewport("restored");need(restored.width===first.width&&restored.height===first.height&&restored.dpr===first.dpr,"viewport restore mismatch");
 // Click the existing Bevy canvas to focus it rather than assuming body focus.
 const b=restored.canvas;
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
 const v=await waitViewport(names[i]+"-orbit");
 const shot=await call("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false});
 need(typeof shot.data==="string"&&shot.data.length>100,"missing screenshot");
 const png=Buffer.from(shot.data,"base64");
 need(png.length>=24&&Math.abs(png.readUInt32BE(16)-v.width*v.dpr)<=2&&Math.abs(png.readUInt32BE(20)-v.height*v.dpr)<=2,"screenshot viewport size mismatch");
 writeFileSync(join(dir,names[i]+"-orbit.png"),png,{flag:"wx"});
 console.log("OCP_BROWSER_CAPTURE_SAVED asset="+names[i]+" view=Orbit");
 }
 console.log("OCP_BROWSER_CAPTURE_COMPLETE images=5");
 console.log("OCP_BROWSER_VIEWPORT_COMPLETE");
}finally{ws.close();}
