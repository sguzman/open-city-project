import {writeFileSync,readFileSync} from "node:fs";import {setTimeout as wait} from "node:timers/promises";
const [port,out,logPath]=process.argv.slice(2),need=(x,m)=>{if(!x)throw Error(m)};let page;
for(let i=0;i<40&&!page;i++){try{const tabs=await(await fetch("http://127.0.0.1:"+port+"/json/list")).json();page=tabs.find(t=>t.type==="page"&&t.url.includes("/combined/"))}catch{}if(!page)await wait(250)}need(page,"combined page missing");
const ws=new WebSocket(page.webSocketDebuggerUrl),pending=new Map();let seq=0;ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}});await new Promise((ok,bad)=>{ws.addEventListener("open",ok,{once:true});ws.addEventListener("error",bad,{once:true})});
const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout "+method))},method==="Page.captureScreenshot"?60000:10000);pending.set(id,{resolve:v=>{clearTimeout(t);resolve(v)},reject:e=>{clearTimeout(t);reject(e)}});ws.send(JSON.stringify({id,method,params}))});
const evalv=async e=>(await call("Runtime.evaluate",{expression:e,returnByValue:true})).result.value;

try{await call("Page.bringToFront");for(let i=0;i<80;i++){const s=await evalv("document.querySelector('#activate').disabled");if(s===false)break;await wait(250)}need(await evalv("!document.querySelector('#activate').disabled"),"activation button disabled");
 const r=await evalv("document.querySelector('#activate').getBoundingClientRect().toJSON()"),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);await call("Input.dispatchMouseEvent",{type:"mousePressed",x,y,button:"left",clickCount:1});await call("Input.dispatchMouseEvent",{type:"mouseReleased",x,y,button:"left",clickCount:1});
 let log="";const readLog=()=>readFileSync(logPath,"utf8");const untilLog=async (p,start=0)=>{const t=Date.now();while(Date.now()-t<30000){log=readLog();if(p.test(log.slice(start)))return;await wait(250)}throw Error("runtime marker timeout "+p)};
 await untilLog(/OCP_RESIDENTIAL_INTERFACES anchors=17 proxy_boxes=35 proxy_corners=280/);await untilLog(/OCP_RESIDENTIAL_IMPORTED instances=5 primitives=34 triangles=21628/);await untilLog(/OCP_COMBINED_SCENE_VERIFIED/);await untilLog(/OCP_COMBINED_AUDIO_READY/);
 const canvas=await evalv("document.querySelector('#lab-canvas').getBoundingClientRect().toJSON()");
 const cx=Math.round(canvas.x+canvas.width/2),cy=Math.round(canvas.y+canvas.height/2);
 await call("Input.dispatchMouseEvent",{type:"mousePressed",x:cx,y:cy,button:"left",clickCount:1});
 await call("Input.dispatchMouseEvent",{type:"mouseReleased",x:cx,y:cy,button:"left",clickCount:1});
 need(await evalv("document.activeElement===document.querySelector('#lab-canvas')"),"canvas focus missing");
 await evalv("window.ocpKeyTrace=[];document.addEventListener('keydown',e=>window.ocpKeyTrace.push({code:e.code,trusted:e.isTrusted,target:e.target.id}),true);true");

 const key=async k=>{const n=k.toUpperCase().charCodeAt(0);await call("Input.dispatchKeyEvent",{type:"rawKeyDown",code:"Key"+k.toUpperCase(),key:k,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n});if(k==="w"){await untilLog(/OCP_INSPECTION_MOVED/);}else{await wait(1800);}await call("Input.dispatchKeyEvent",{type:"keyUp",code:"Key"+k.toUpperCase(),key:k,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n});await wait(500);};
 // Capture actual browser mixer output from the dedicated virtual PulseAudio sink.
 const sample=async name=>{
  const {spawnSync}=await import("node:child_process");
  const r=spawnSync("timeout",["5s","parec","--device=ocp_qa.monitor","--format=s16le","--rate=48000","--channels=2"],{maxBuffer:2*1024*1024});
  need(r.status===124&&r.stdout.length>=192000,"virtual sink capture failed "+String(r.stderr));
  const pcm=r.stdout.subarray(0,r.stdout.length-r.stdout.length%2);
  let sum=0,peak=0;for(let i=0;i<pcm.length;i+=2){const v=pcm.readInt16LE(i);sum+=v*v;peak=Math.max(peak,Math.abs(v));}
  const result={name,bytes:pcm.length,rms:Math.sqrt(sum/(pcm.length/2))/32768,peak:peak/32768};
  console.log("OCP_BROWSER_OUTPUT_SIGNAL",JSON.stringify(result));return result;
 };
 await key("f");await untilLog(/OCP_INSPECTION_MODE active=true/);await evalv("document.querySelector('#lab-canvas').focus();true");await key("w");await untilLog(/OCP_INSPECTION_MOVED/);await key("n");console.log("OCP_INPUT_TRACE",JSON.stringify(await evalv("window.ocpKeyTrace")));await untilLog(/OCP_COMBINED_AUDIO_GAIN listener=promenade/);const audible=await sample("active");await key("m");await untilLog(/OCP_COMBINED_AUDIO_MUTE muted=true/);await wait(1000);const muted=await sample("muted");await key("m");await untilLog(/OCP_COMBINED_AUDIO_MUTE muted=false/);const restored=await sample("restored");need(audible.rms>0.002&&restored.rms>0.002&&muted.rms<Math.min(audible.rms,restored.rms)*0.1&&audible.peak<0.99&&restored.peak<0.99,"browser mixer output signal/mute regression");
 const residentialViews=[],districtViews=[];
 for(const [digit,view] of [["1","overview"],["3","top"],["7","courtyard"],["8","bungalows"],["9","apartment"]]){
  const start=readLog().length;
  const n=digit.charCodeAt(0),code="Digit"+digit;
  await call("Input.dispatchKeyEvent",{type:"rawKeyDown",code,key:digit,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n});
  await untilLog(new RegExp("OCP_STREET_VIEW "+view),start);
  await call("Input.dispatchKeyEvent",{type:"keyUp",code,key:digit,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n});
  await wait(4500);
  const capture=await call("Page.captureScreenshot",{format:"png",fromSurface:true});
  const bytes=Buffer.from(capture.data,"base64");need(bytes.length>1000&&bytes.readUInt32BE(16)>=320,"invalid residential screenshot "+view);
  const path=out.replace(/\.json$/,"-"+view+".png");writeFileSync(path,bytes);
  if(digit==="1"||digit==="3"){districtViews.push({view,path});console.log("OCP_DISTRICT_VIEW_CAPTURED",view);}
  else{residentialViews.push({view,path});console.log("OCP_RESIDENTIAL_VIEW_CAPTURED",view);}
 }
 // Same street camera and weather, rain visibility toggle only. No audio changes.
 const pressDigit=async digit=>{const n=digit.charCodeAt(0),code="Digit"+digit;await call("Input.dispatchKeyEvent",{type:"rawKeyDown",code,key:digit,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n});await wait(1800);await call("Input.dispatchKeyEvent",{type:"keyUp",code,key:digit,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n});await wait(500);};
 const captureRain=async name=>{await wait(2500);const shot=await call("Page.captureScreenshot",{format:"png",fromSurface:true});const bytes=Buffer.from(shot.data,"base64");need(bytes.length>1000&&bytes.readUInt32BE(16)>=320,"invalid rain screenshot");const path=out.replace(/\.json$/,"-"+name+".png");writeFileSync(path,bytes);return {name,path};};
 await pressDigit("2");await pressDigit("6");await untilLog(/OCP_RAIN_STATE active=384 cap=384 rate=8\.000 enabled=true perspective=true/);await untilLog(/OCP_RAIN_MOTION active=384/);
 const rainOn=await captureRain("rain-on");
 await key("r");await untilLog(/OCP_RAIN_STATE active=0 cap=384 rate=8\.000 enabled=false perspective=true/);const rainOff=await captureRain("rain-off");
 const wetStart=readLog().length;await key("u");await untilLog(/OCP_WET_SURFACE amount=0\.000 surfaces=\d+ roughness=0\.900/);const wetOff=await captureRain("wet-off");need(/OCP_WET_SURFACE amount=0\.000 surfaces=\d+ roughness=0\.900/.test(readLog().slice(wetStart)),"fresh wet-off marker missing");
 const wetRestore=readLog().length;await key("u");await untilLog(/OCP_WET_SURFACE amount=0\.650 surfaces=\d+ roughness=0\.54[23]/);const wetOn=await captureRain("wet-on");need(/OCP_WET_SURFACE amount=0\.650 surfaces=\d+ roughness=0\.54[23]/.test(readLog().slice(wetRestore)),"fresh wet-on marker missing");
 await key("r");await pressDigit("4");await untilLog(/OCP_RAIN_STATE active=0 cap=384 rate=0\.000 enabled=true perspective=true/);const dry=await captureRain("dry");
 const shot=await call("Page.captureScreenshot",{format:"png",fromSurface:true});const b=Buffer.from(shot.data,"base64");need(b.length>1000&&b.readUInt32BE(16)>=320,"invalid screenshot");const image=out.replace(/\.json$/,".png");writeFileSync(image,b);const result={trusted_activation:true,scene:true,audio_sink:true,inspection_camera:true,output_signal:{audible,muted,restored},listener_cycle:true,mute_restore:true,district_views:districtViews,residential_views:residentialViews,rain_views:[rainOn,rainOff,dry],wet_views:[wetOff,wetOn],screenshot:image};writeFileSync(out,JSON.stringify(result,null,2)+"\n");console.log("OCP_COMBINED_BROWSER_VERIFIED",JSON.stringify(result));
 await key("l");await untilLog(/OCP_LIVING_STARTED seed=1 actors=2 hz=20/);await untilLog(/OCP_LIVING_TRANSFORMS tick=\d+ actors=2/);
 await key("k");await untilLog(/OCP_LIVING_RESET seed=1/);console.log("OCP_LIVING_BROWSER_VERIFIED");
 await key("p");await untilLog(/OCP_PLAYER_STARTED/);
 // Reacquire the current canvas focus and hold movement until the actual
 // simulation acknowledgement, rather than using a wall-clock tap.
 const playerCanvas=await evalv("document.querySelector('#lab-canvas').getBoundingClientRect().toJSON()");
 const px=Math.round(playerCanvas.x+playerCanvas.width/2),py=Math.round(playerCanvas.y+playerCanvas.height/2);
 await call("Page.bringToFront");
 await call("Input.dispatchMouseEvent",{type:"mousePressed",x:px,y:py,button:"left",buttons:1,clickCount:1});
 await call("Input.dispatchMouseEvent",{type:"mouseReleased",x:px,y:py,button:"left",buttons:0,clickCount:1});
 await evalv("document.querySelector('#lab-canvas').focus();window.ocpPlayerKeys=[];for(const kind of ['keydown','keyup'])document.addEventListener(kind,e=>window.ocpPlayerKeys.push({kind,code:e.code,trusted:e.isTrusted,target:e.target.id}),true);true");
 need(await evalv("document.hasFocus()&&document.activeElement===document.querySelector('#lab-canvas')"),"player keyboard canvas focus missing");
 const playerStart=readLog().length;
 const sKey={code:"KeyS",key:"s",windowsVirtualKeyCode:83,nativeVirtualKeyCode:83};
 await call("Input.dispatchKeyEvent",{type:"rawKeyDown",...sKey});
 try{await untilLog(/OCP_PLAYER_MOVED tick=\d+ x_mm=\d+ y_mm=\d+ follow=true/,playerStart);}
 finally{
  await call("Input.dispatchKeyEvent",{type:"keyUp",...sKey});
  console.log("OCP_PLAYER_KEY_INPUT",JSON.stringify(await evalv("window.ocpPlayerKeys")));
  console.log("OCP_PLAYER_KEY_FOCUS",JSON.stringify(await evalv("({focused:document.hasFocus(),active:document.activeElement?.id})")));
  console.log("OCP_PLAYER_RUNTIME_TAIL",readLog().slice(playerStart).split("\n").filter(x=>x.includes("OCP_PLAYER_")).slice(-12).join("\n"));
 }
 const mouseStart=readLog().length;
 await evalv("window.ocpMouseTrace=[];for(const kind of ['mousedown','mousemove','mouseup'])window.addEventListener(kind,e=>window.ocpMouseTrace.push({kind,trusted:e.isTrusted,button:e.button,buttons:e.buttons,target:e.target.id,x:e.clientX,y:e.clientY}),true);true");
 need(await evalv("document.activeElement===document.querySelector('#lab-canvas')&&document.hasFocus()"),"player mouse canvas focus missing");
 need(await evalv("document.elementFromPoint("+px+","+py+").id==='lab-canvas'"),"mouse target not canvas");
 const waitEvent=async predicate=>{
  for(let i=0;i<40;i++){if(await evalv("window.ocpMouseTrace.some("+predicate+")"))return;await wait(250);}
  throw Error("trusted canvas mouse event missing "+predicate);
 };
 await call("Input.dispatchMouseEvent",{type:"mouseMoved",x:px,y:py,button:"none",buttons:0});
 await call("Input.dispatchMouseEvent",{type:"mousePressed",x:px,y:py,button:"left",buttons:1,clickCount:1});
 try{
  await waitEvent("e=>e.kind==='mousedown'&&e.trusted&&e.button===0&&e.target==='lab-canvas'");
  for(let i=1;i<=4;i++){
   await call("Input.dispatchMouseEvent",{type:"mouseMoved",x:px+15*i,y:py+5*i,button:"left",buttons:1});
   await wait(300);
  }
  await waitEvent("e=>e.kind==='mousemove'&&e.trusted&&(e.buttons&1)&&e.target==='lab-canvas'");
  await untilLog(/OCP_PLAYER_MOUSE_ORBIT yaw=\d+\.\d+ pitch=\d+\.\d+/,mouseStart);
 }finally{
  await call("Input.dispatchMouseEvent",{type:"mouseReleased",x:px+60,y:py+20,button:"left",buttons:0,clickCount:1});
  console.log("OCP_PLAYER_MOUSE_INPUT",JSON.stringify(await evalv("window.ocpMouseTrace")));
 }
 console.log("OCP_PLAYER_MOUSE_BROWSER_VERIFIED");
 const resetStart=readLog().length;await key("k");await untilLog(/OCP_PLAYER_RESET/,resetStart);console.log("OCP_PLAYER_BROWSER_VERIFIED");
}finally{ws.close()}
