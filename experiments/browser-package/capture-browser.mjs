// Drive the already running exact browser package through real CDP key events.
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {setTimeout as wait} from "node:timers/promises";
const [port,dir,logPath,densityArg='1',mode='viewport',overlayArg='false',humanArg='false']=process.argv.slice(2);
const density=Number(densityArg),legacy=mode==='legacy',overlay=overlayArg==='true',human=humanArg==='true';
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
async function waitViewport(label,expected={}){
 let last=null;
 for(let i=0;i<40;i++){last=await viewport();if(fits(last)&&Object.entries(expected).every(([k,v])=>last[k]===v)){console.log("OCP_BROWSER_VIEWPORT_VERIFIED "+label+" "+JSON.stringify(last));return last;}await wait(250);}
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
// Retry only idempotent keys, and verify actual application log transitions.
const log=()=>readFileSync(logPath,"utf8");
const lastSelection=()=>[...log().matchAll(/OCP_INSPECTION_SELECTED asset=(\w+) view=(\w+)/g)].at(-1)?.slice(1).join("/");
async function acknowledge(code,k,condition,label){
 for(let attempt=1;attempt<=3;attempt++){
 await key(code,k);
 for(let j=0;j<10;j++){if(condition())return;await wait(500);}
 console.log("OCP_BROWSER_INPUT_RETRY "+label+" attempt="+attempt);
 }
 throw Error("keyboard selection not observed: "+label);
}
async function capture(name,suffix){
 await wait(1500);
 const v=legacy?null:await waitViewport(name+"-"+suffix+"@"+density,{dpr:density});
 const shot=await call("Page.captureScreenshot",{format:"png",fromSurface:true,captureBeyondViewport:false});
 need(typeof shot.data==="string"&&shot.data.length>100,"missing screenshot");
 const png=Buffer.from(shot.data,"base64");
 if(v)need(png.length>=24&&Math.abs(png.readUInt32BE(16)-v.width*v.dpr)<=2&&Math.abs(png.readUInt32BE(20)-v.height*v.dpr)<=2,"screenshot viewport size mismatch");
 writeFileSync(join(dir,name+"-"+suffix+".png"),png,{flag:"wx"});
 console.log("OCP_BROWSER_CAPTURE_SAVED asset="+name+" view="+suffix);
}
try{
 await call("Page.enable");await call("Page.bringToFront");
 // Test the physical browser startup scale separately from live CDP emulation.
 // CDP's dynamic DPR override alone changes CSS DPR without resizing the Winit surface.
 let b;
 if(legacy){
 const rect=(await call("Runtime.evaluate",{expression:"JSON.stringify(document.querySelector('canvas')?.getBoundingClientRect().toJSON())",returnByValue:true})).result.value;
 need(rect,"missing legacy canvas");b=JSON.parse(rect);need(b.width>0&&b.height>0,"empty legacy canvas");
 }else{
 const first=await waitViewport("initial@"+density,{dpr:density});
 await call("Emulation.setDeviceMetricsOverride",{width:800,height:600,deviceScaleFactor:density,mobile:false});
 await waitViewport("800x600@"+density,{width:800,height:600,dpr:density});
 await call("Emulation.clearDeviceMetricsOverride");
 const restored=await waitViewport("restored@"+density,{width:first.width,height:first.height,dpr:density});
 b=restored.canvas;
 }
 const x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2);
 await call("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});
 await call("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});
 const names=["sidewalk","bench","storefront","sedan","palm"];
 for(let i=0;i<names.length;i++){
 const n=names[i];
 // Each idempotent transition must reach the expected state; Orbit must
 // follow an acknowledged Front state, not merely a historical log marker.
 await acknowledge("Digit"+(i+1),String(i+1),()=>lastSelection()?.startsWith(n+"/"),n+" selected");
 await acknowledge("KeyF","f",()=>lastSelection()===n+"/Front",n+" Front");
 await acknowledge("KeyO","o",()=>lastSelection()===n+"/Orbit",n+" Orbit");
 await capture(n,"orbit");
 if(overlay){
 for(const [mode,keyCode,suffix] of [[1,"7","overlay"],[2,"8","isolated"]]){
 const before=log().length,marker="OCP_OVERLAY_SELECTED asset="+n+" mode="+mode+" segments=";
 await acknowledge("Digit"+keyCode,keyCode,()=>log().slice(before).includes(marker),marker);
 await capture(n,suffix);
 }
 const before=log().length;
 await acknowledge("Digit6","6",()=>log().slice(before).includes("OCP_OVERLAY_OFF"),n+" overlay off");
 }
 }
 if(human){
 await acknowledge("KeyH","h",()=>lastSelection()?.startsWith("human/"),"human selected");
 await acknowledge("KeyF","f",()=>lastSelection()==="human/Front","human Front");
 await capture("human","front");
 await acknowledge("KeyO","o",()=>lastSelection()==="human/Orbit","human Orbit");
 await capture("human","orbit");
 }
 console.log("OCP_BROWSER_CAPTURE_COMPLETE images="+((overlay?15:5)+(human?2:0)));
 if(!legacy)console.log("OCP_BROWSER_VIEWPORT_COMPLETE dpr="+density);
}finally{ws.close();}
