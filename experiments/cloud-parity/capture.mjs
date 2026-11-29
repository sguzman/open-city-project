// Capture the rendered street scene via real Chrome DevTools input.
import {readFileSync,writeFileSync} from "node:fs";
import {setTimeout as wait} from "node:timers/promises";
const [port,dir,logPath]=process.argv.slice(2);
const need=(v,m)=>{if(!v)throw Error(m)};
let target;
for(let i=0;i<40&&!target;i++){try{target=(await(await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(t=>t.type==="page"&&t.url.includes("/street/"))}catch{}if(!target)await wait(250)}
need(target,"missing street target");
const ws=new WebSocket(target.webSocketDebuggerUrl);let seq=0;const pending=new Map();
ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}});
await new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true})});
function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout "+method))},30000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v)},reject:e=>{clearTimeout(t);reject(e)}});ws.send(JSON.stringify({id,method,params}))})}
const log=()=>readFileSync(logPath,"utf8");
async function marker(m,offset=0){for(let j=0;j<300;j++){const l=log().slice(offset);if(l.includes(m))return;need(!l.includes("OCP_STREET_FAILED")&&!l.includes("OCP_STREET_INIT_FAILED"),"runtime failed");await wait(250)}throw Error("missing marker "+m)}
try{
 await call("Page.enable");await call("Page.bringToFront");
 await marker("OCP_STREET_TIMING samples=60");
 const v=(await call("Runtime.evaluate",{expression:"document.querySelector('canvas').getBoundingClientRect().toJSON()",returnByValue:true})).result.value;
 need(v.width>=320&&v.height>=240,"invalid canvas");
 const x=Math.round(v.x+v.width/2),y=Math.round(v.y+v.height/2);
 await call("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});
 await call("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});
 for(const [digit,view] of [["1","overview"],["2","street"],["3","top"]]){
  const offset=log().length;
  const k={code:"Digit"+digit,key:digit,windowsVirtualKeyCode:Number(digit)+48,nativeVirtualKeyCode:Number(digit)+48};
  await call("Input.dispatchKeyEvent",{type:"keyDown",...k});await wait(1200);await call("Input.dispatchKeyEvent",{type:"keyUp",...k});
  await marker("OCP_STREET_VIEW "+view,offset);await wait(1500);
  const s=await call("Page.captureScreenshot",{format:"png",fromSurface:true});
  const b=Buffer.from(s.data,"base64");need(b.length>1000&&b.readUInt32BE(16)>=320&&b.readUInt32BE(20)>=240,"invalid PNG");
  writeFileSync(dir+"/"+view+".png",b);console.log("OCP_STREET_CAPTURE "+view);
 }
 // Exercise help visibility both ways and return to perspective after top.
 for(const visible of ["true","false"]){
  const offset=log().length;
  const k={code:"KeyH",key:"h",windowsVirtualKeyCode:72,nativeVirtualKeyCode:72};
  await call("Input.dispatchKeyEvent",{type:"keyDown",...k});await wait(1200);await call("Input.dispatchKeyEvent",{type:"keyUp",...k});
  await marker("OCP_STREET_CAPTION visible="+visible,offset);
 }
 const offset=log().length,k={code:"Digit1",key:"1",windowsVirtualKeyCode:49,nativeVirtualKeyCode:49};
 await call("Input.dispatchKeyEvent",{type:"keyDown",...k});await wait(1200);await call("Input.dispatchKeyEvent",{type:"keyUp",...k});
 await marker("OCP_STREET_VIEW overview",offset);
 // Same camera for all three weather states; wait for the actual binding log.
 async function digit(n,markerText){
  const offset=log().length,k={code:"Digit"+n,key:String(n),windowsVirtualKeyCode:n+48,nativeVirtualKeyCode:n+48};
  await call("Input.dispatchKeyEvent",{type:"keyDown",...k});await wait(2600);await call("Input.dispatchKeyEvent",{type:"keyUp",...k});
  await marker(markerText,offset);await wait(3500);
 }
 await digit(2,"OCP_STREET_VIEW street");
 // Start with overcast because clear is already selected; return to clear at end.
 for(const [n,name] of [[5,"overcast"],[6,"rain"],[4,"clear"]]){
  await digit(n,"OCP_WEATHER_APPLIED id="+name+"-diagnostic");
  const s=await call("Page.captureScreenshot",{format:"png",fromSurface:true});
  const b=Buffer.from(s.data,"base64");need(b.length>1000&&b.readUInt32BE(16)>=320&&b.readUInt32BE(20)>=240,"invalid weather PNG");
  writeFileSync(dir+"/weather-"+name+".png",b);
 }
 const images=["clear","overcast","rain"].map(n=>readFileSync(dir+"/weather-"+n+".png"));
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)need(!images[i].equals(images[j]),"identical weather captures");
 async function letter(code,key,markerText){
  const offset=log().length,k={code,key,windowsVirtualKeyCode:key.toUpperCase().charCodeAt(0),nativeVirtualKeyCode:key.toUpperCase().charCodeAt(0)};
  await call("Input.dispatchKeyEvent",{type:"keyDown",...k});await wait(2600);await call("Input.dispatchKeyEvent",{type:"keyUp",...k});
  await marker(markerText,offset);await wait(3500);
 }
 await letter("KeyC","c","OCP_CLOUD_VISIBLE false");
 const off=await call("Page.captureScreenshot",{format:"png",fromSurface:true});writeFileSync(dir+"/cloud-off.png",Buffer.from(off.data,"base64"));
 await letter("KeyC","c","OCP_CLOUD_VISIBLE true");
 const on=await call("Page.captureScreenshot",{format:"png",fromSurface:true});writeFileSync(dir+"/cloud-on.png",Buffer.from(on.data,"base64"));
 need(off.data!==on.data,"cloud comparison identical");
 await digit(5,"OCP_WEATHER_APPLIED id=overcast-diagnostic");
 await letter("KeyC","c","OCP_CLOUD_VISIBLE false");
 const overOff=await call("Page.captureScreenshot",{format:"png",fromSurface:true});writeFileSync(dir+"/overcast-off.png",Buffer.from(overOff.data,"base64"));
 await letter("KeyC","c","OCP_CLOUD_VISIBLE true");
 const overOn=await call("Page.captureScreenshot",{format:"png",fromSurface:true});writeFileSync(dir+"/overcast-on.png",Buffer.from(overOn.data,"base64"));
 need(overOff.data!==overOn.data,"overcast cloud comparison identical");
 await digit(4,"OCP_WEATHER_APPLIED id=clear-diagnostic");
 const transitionOffset=log().length;
 await letter("KeyT","t","OCP_TRANSITION_START");
 await marker("OCP_TRANSITION_MID",transitionOffset);
 await marker("OCP_TRANSITION_STAGE2",transitionOffset);
 await marker("OCP_TRANSITION_END",transitionOffset);
 await marker("OCP_WEATHER_APPLIED id=rain-diagnostic",transitionOffset);
 console.log("OCP_WEATHER_CAPTURE_VERIFIED states=3");
 console.log("OCP_CLOUD_COMPARISON_VERIFIED");
 console.log("OCP_STREET_INSPECTION_CONTROLS_VERIFIED");
}finally{ws.close()}
