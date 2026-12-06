import {readFile,readdir,readlink,mkdir,writeFile,stat} from "node:fs/promises";
import {createReadStream} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {homedir} from "node:os";
import {join,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {setTimeout as sleep} from "node:timers/promises";
import {exportZip,batchLabel} from "./upload-zip.mjs";
const here=fileURLToPath(new URL(".",import.meta.url));
const job=JSON.parse(await readFile(join(here,"jobs/r01-wind-v1/job.json"),"utf8"));
const base=JSON.parse(await readFile(join(here,"jobs/r01-wind-v1/workflow.api.json"),"utf8"));
const assert=(v,m)=>{if(!v)throw Error(m)};
const diagnosticJob=JSON.parse(await readFile(join(here,"jobs/r01-wind-v1/diagnostic-v1.json"),"utf8"));
export function diagnosticFixture(){
 // Known broadband signal plus two off-grid tones; stationary spectrum except short edge fades.
 const rate=44100,frames=rate*24,b=Buffer.alloc(44+frames*4);
 b.write("RIFF",0);b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(frames*4,40);
 let x=0x713249ab,low=[0,0];
 for(let i=0;i<frames;i++){const t=i/rate,fade=Math.min(1,t/.1,(frames-1-i)/rate/.1);
 for(let c=0;c<2;c++){x^=x<<13;x^=x>>>17;x^=x<<5;const white=(x>>>0)/2147483648-1;low[c]=.85*low[c]+.15*white;
 const v=fade*(.18*low[c]+.035*white+.025*Math.sin(2*Math.PI*997*t)+.018*Math.sin(2*Math.PI*2371*t));
 b.writeInt16LE(Math.round(v*32767),44+i*4+c*2);}}
 return b;
}
export function diagnosticGraph(c,prefix,filename){
 if(c.kind){
  const g={"9":{class_type:"LoadAudio",inputs:{audio:filename}},"8":{class_type:"SaveAudio",inputs:{audio:["9",0],filename_prefix:prefix}}};
  if(c.kind==="vae"){g["1"]=structuredClone(base["1"]);g["10"]={class_type:"VAEEncodeAudio",inputs:{audio:["9",0],vae:["1",2]}};g["7"]={class_type:"VAEDecodeAudio",inputs:{samples:["10",0],vae:["1",2]}};g["8"].inputs.audio=["7",0];}
  return g;
 }
 const g=buildGraph(diagnosticJob.reference_seed,prefix);
 g["5"].inputs.seconds=c.seconds;g["6"].inputs.steps=c.steps;
 g["3"].inputs.text=c.prompt??job.prompt.replace("Length: 24 seconds","Length: "+c.seconds+" seconds");
 return g;
}
export const buildGraph=(seed,prefix)=>{const g=structuredClone(base);g["6"].inputs.seed=seed;g["8"].inputs.filename_prefix=prefix;return g};
export function checkGraph(g,info){
 for(const [id,n] of Object.entries(g)){
  const node=info[n.class_type];assert(node&&!node.api_node,"missing or remote node "+n.class_type);
  const req=node.input?.required??{},opt=node.input?.optional??{};
  for(const k of Object.keys(req))assert(k in n.inputs,"missing input "+n.class_type+"."+k);
  for(const [k,v] of Object.entries(n.inputs)){
   const spec=req[k]??opt[k];assert(spec,"unknown input "+n.class_type+"."+k);
   if(Array.isArray(v)){const upstream=g[v[0]];assert(upstream&&info[upstream.class_type]?.output?.[v[1]]===spec[0],"invalid link "+id+"."+k);}
   else if(Array.isArray(spec[0]))assert(spec[0].includes(v),"unavailable option "+n.class_type+"."+k+": "+v);
   else if(typeof v==="number"){assert(Number.isFinite(v)&&v>=(spec[1]?.min??-Infinity)&&v<=(spec[1]?.max??Infinity),"out of range "+k);}
  }
 }
}
export async function hashFile(path){
 const h=createHash("sha256"),total=(await stat(path)).size;let read=0,last=Date.now();
 for await(const b of createReadStream(path)){h.update(b);read+=b.length;if(Date.now()-last>=2000){console.log("  Checksum:",Math.floor(read/total*100)+"%");last=Date.now();}}
 return h.digest("hex");
}
export async function roots(explicit){
 if(explicit)return [resolve(explicit)];
 const candidates=new Set();
 // Discover the package directory of running local ComfyUI processes, not arbitrary home files.
 for(const pid of await readdir("/proc"))if(/^\d+$/.test(pid)){
  try{const argv=(await readFile("/proc/"+pid+"/cmdline","utf8")).split("\0");const cwd=await readlink("/proc/"+pid+"/cwd");for(const v of argv)if(/(^|\/)main\.py$/.test(v)){const root=resolve(cwd,v,"..");if((await stat(join(root,"comfy","model_management.py"))).isFile())candidates.add(root);}}catch{}
 }
 return [...candidates];
}
async function verifyModels(explicit){
 const candidates=await roots(explicit),valid=[];
 for(const root of candidates){let files=[];for(const m of job.models){const alternatives=[join(root,"models",m.folder,m.filename),...(m.folder==="text_encoders"?[join(root,"models","clip",m.filename)]:[])];let found;for(const p of alternatives){try{if((await stat(p)).isFile()){found=p;break}}catch{}}if(found)files.push(found);}
 if(files.length===job.models.length)valid.push(files);}
 assert(valid.length===1,"could not uniquely locate both model files in running ComfyUI package; use --comfy-root with package directory (no download performed)");
 const result=[];for(let i=0;i<job.models.length;i++){const m=job.models[i];console.log("Checking model:",m.filename);const actual=await hashFile(valid[0][i]);assert(actual===m.sha256,"checksum mismatch: "+m.filename);result.push({filename:m.filename,sha256:actual});}return result;
}
export function flacInfo(b,minSeconds=20,maxSeconds=30){
 assert(b.length>42&&b.toString("ascii",0,4)==="fLaC"&&(b[4]&127)===0&&b.readUIntBE(5,3)===34,"invalid FLAC streaminfo");
 const rate=b.readUIntBE(18,3)>>>4,channels=((b[20]>>>1)&7)+1,bits=(((b[20]&1)<<4)|(b[21]>>>4))+1,frames=(b[21]&15)*4294967296+b.readUInt32BE(22);
 assert(channels===2&&rate>=32000&&rate<=96000&&bits>=16&&frames/rate>=minSeconds&&frames/rate<=maxSeconds,"unexpected FLAC format or duration");return {rate,channels,bits,frames,seconds:frames/rate};
}
// Only report events explicitly attributable to the active prompt. Never infer sampling
// steps from elapsed time, and never print events belonging to unrelated jobs.
export function progressLine(message,promptId,graph){
 const d=message?.data;if(!promptId||d?.prompt_id!==promptId)return null;
 if(message.type==="execution_start")return "Execution started";
 if(message.type==="executing"&&typeof d.node==="string"&&graph[d.node])return "Executing "+graph[d.node].class_type;
 if(message.type==="progress"&&Number.isFinite(d.value)&&Number.isFinite(d.max)&&d.max>0&&d.value>=0&&d.value<=d.max)return "Progress "+d.value+"/"+d.max+" ("+Math.round(d.value/d.max*100)+"%)";
 if(message.type==="execution_cached"&&Array.isArray(d.nodes))return "Cached nodes: "+d.nodes.length;
 if(message.type==="execution_success")return "Execution finished";
 if(message.type==="execution_error")return "Execution error (see ComfyUI history)";
 return null;
}
export function watchProgress(port,clientId,active,log=console.log){
 let socket;
 try{
  socket=new WebSocket("ws://127.0.0.1:"+port+"/ws?clientId="+encodeURIComponent(clientId));
  socket.addEventListener("open",()=>log("Live ComfyUI event stream connected"));
  socket.addEventListener("message",e=>{if(typeof e.data!=="string")return;try{const a=active();const line=progressLine(JSON.parse(e.data),a?.id,a?.graph);if(line)log("  "+line);}catch{}});
  socket.addEventListener("error",()=>log("Live event stream unavailable; continuing with history polling"));
 }catch{log("Live event stream unavailable; continuing with history polling");}
 return ()=>{try{socket?.close()}catch{}};
}
export async function execute({port=8188,out,run=false,comfyRoot,verify=verifyModels,delay=sleep,watch=watchProgress,log=console.log,heartbeatMs=5000,diagnostic=false,packageResult,alternative}){
 const start=Date.now(),elapsed=since=>((Date.now()-since)/1000).toFixed(1)+"s";
 log("Connecting to local ComfyUI on port "+port+"; "+(run?"generation batch":"read-only preflight"));
 assert(Number.isInteger(port)&&port>0&&port<=65535,"invalid port");
 const url="http://127.0.0.1:"+port;
 async function request(path,options={}){const r=await fetch(url+path,{redirect:"error",signal:AbortSignal.timeout(30000),...options});assert(r.ok,"HTTP "+r.status+" "+path);return r;}
 async function json(path,options){return (await request(path,options)).json();}
 const [stats,info]=await Promise.all([json("/system_stats"),json("/object_info")]);
 const selectedBase=alternative?.base??base;
 const makeGraph=alternative?.graph??diagnosticGraph;
 assert(!alternative||diagnostic,"alternative requires diagnostic batch");
 checkGraph(selectedBase,info);
 log("Workflow nodes and input options verified; locating and hashing existing model files");
 const models=await verify(comfyRoot);
 const jobId=alternative?.job.id??(diagnostic?diagnosticJob.id:job.id);
 const meta={job:jobId,version:stats.system?.comfyui_version??"unknown",models,source:alternative?.job.source??job.source,mode:run?"private-candidate":"preflight",runs:[]};
 console.log("OCP_WIND_PREFLIGHT_OK",JSON.stringify({version:meta.version,models}));
 if(!run)return meta;
 const batch=randomUUID();await mkdir(out,{recursive:true});const dir=join(out,batch);await mkdir(dir,{mode:0o700});
 const persist=()=>writeFile(join(dir,"manifest.json"),JSON.stringify(meta,null,2)+"\n",{mode:0o600});
 await persist();
 let fixtureName;
 const cases=alternative?.job.cases??(diagnostic?diagnosticJob.cases:job.seeds.map(seed=>({id:"wind-"+seed,seed,seconds:job.seconds})));
 if(diagnostic){
  // Precheck all generation graphs before uploading the deterministic original fixture.
  for(const c of cases.filter(c=>!c.kind))checkGraph(makeGraph(c,"test"),info);
  for(const k of ["LoadAudio","VAEEncodeAudio","VAEDecodeAudio","SaveAudio"])assert(info[k]&&!info[k].api_node,"missing diagnostic node "+k);
  const fixture=diagnosticFixture();fixtureName="ocp-diagnostic-"+batch+".wav";
  await writeFile(join(dir,"reference.wav"),fixture,{flag:"wx",mode:0o600});
  meta.reference={file:"reference.wav",sha256:createHash("sha256").update(fixture).digest("hex")};await persist();
  const form=new FormData();form.append("image",new Blob([fixture],{type:"audio/wav"}),fixtureName);form.append("type","input");form.append("overwrite","false");
  const uploaded=await json("/upload/image",{method:"POST",body:form});
  assert(uploaded.name===fixtureName&&uploaded.type==="input"&&(!uploaded.subfolder),"unexpected local fixture upload descriptor");
  const fresh=await json("/object_info");
  for(const c of cases.filter(c=>c.kind))checkGraph(makeGraph(c,"test",fixtureName),fresh);
 }
 log("Starting "+cases.length+" sequential "+(diagnostic?"diagnostic cases":job.seconds+"-second candidates"));
 let active=null;const stop=watch(port,batch,()=>active,log);
 try{for(const [index,c] of cases.entries()){
  const seed=diagnostic?(c.seed??diagnosticJob.reference_seed):c.seed,label=c.id;
  const started=Date.now();log("["+ (index+1)+"/"+cases.length+"] Submitting "+(diagnostic?label:"seed "+seed));
  const prefix="audio/ocp/"+jobId+"/"+batch+"/"+label;
  const g=diagnostic?makeGraph(c,prefix,fixtureName):buildGraph(seed,prefix);
  const entry={...(diagnostic?{case:label}:{}),seed: c.kind?null:seed,graph:g,status:"submitting"};meta.runs.push(entry);await persist();
  const queued=await json("/prompt",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:g,client_id:batch})});
  assert(typeof queued.prompt_id==="string"&&/^[a-zA-Z0-9_-]+$/.test(queued.prompt_id)&&!Object.keys(queued.node_errors??{}).length,"queue rejected");
  entry.prompt_id=queued.prompt_id;entry.status="queued";active={id:queued.prompt_id,graph:g};await persist();log("  Accepted by ComfyUI; waiting for execution ("+queued.prompt_id+")");
  const end=Date.now()+30*60*1000;let history,lastLog=Date.now();
  while(Date.now()<end){
   const h=(await json("/history/"+queued.prompt_id))[queued.prompt_id];
   if(h?.status?.status_str==="error")throw Error("ComfyUI generation failed; inspect local UI history");
   if(h?.status?.completed){history=h;break}
   if(Date.now()-lastLog>=heartbeatMs){
    let phase="awaiting completion";
    try{const q=await json("/queue");if(q.queue_running?.some(x=>x[1]===queued.prompt_id))phase="running";else if(q.queue_pending?.some(x=>x[1]===queued.prompt_id))phase="queued";}catch{}
    log("  "+label+": "+phase+"; elapsed "+elapsed(started));lastLog=Date.now();
   }
   await delay(1500);
  }
  assert(history&&history.status.status_str==="success","generation incomplete or timed out; do not blindly resubmit");
  const audio=history.outputs?.["8"]?.audio;assert(Array.isArray(audio)&&audio.length===1,"missing expected audio output");const f=audio[0];
  assert(f.type==="output"&&typeof f.filename==="string"&&f.filename.startsWith(label+"_")&&/^\d+_?\.flac$/.test(f.filename.slice(label.length+1))&&f.subfolder==="audio/ocp/"+jobId+"/"+batch,"unexpected output descriptor");
  const query=new URLSearchParams({filename:f.filename,subfolder:f.subfolder,type:"output"});
  log("  Collecting generated FLAC");
  const raw=Buffer.from(await (await request("/view?"+query)).arrayBuffer());assert(raw.length<32*1024*1024,"oversized audio");const measured=diagnostic?flacInfo(raw,c.seconds-1,c.seconds+1):flacInfo(raw);
  const name=label+".flac";await writeFile(join(dir,name),raw,{flag:"wx",mode:0o600});
  Object.assign(entry,{status:"collected",file:name,sha256:createHash("sha256").update(raw).digest("hex"),...measured,elapsed_ms:Date.now()-started});await persist();console.log("OCP_WIND_COLLECTED",name);log("["+ (index+1)+"/"+cases.length+"] Done: "+name+" ("+measured.seconds.toFixed(2)+"s audio, "+elapsed(started)+" elapsed)");active=null;
 }}finally{stop()}
 log("Batch complete in "+elapsed(start));console.log("Private batch folder:",dir);if(packageResult)await packageResult(dir);return meta;
}
export async function packageWind(dir,downloads){
 dir=resolve(dir);const m=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
 const diag=m.job===diagnosticJob.id;assert(diag||m.job===job.id,"wrong wind job");
 const names=diag?diagnosticJob.cases.map(c=>c.id+".flac"):job.seeds.map(s=>"wind-"+s+".flac");
 assert(m.runs?.length===names.length,"incomplete batch");const files=["manifest.json"];
 for(const [i,name] of names.entries()){const r=m.runs[i];assert(r.file===name&&r.status==="collected","incomplete case "+name);const b=await readFile(join(dir,name));assert(createHash("sha256").update(b).digest("hex")===r.sha256,"checksum mismatch "+name);flacInfo(b,diag?diagnosticJob.cases[i].seconds-1:20,diag?diagnosticJob.cases[i].seconds+1:30);files.push(name);}
 if(diag){const b=await readFile(join(dir,"reference.wav"));assert(m.reference?.file==="reference.wav"&&createHash("sha256").update(b).digest("hex")===m.reference.sha256,"reference mismatch");files.push("reference.wav");}
 return exportZip({dir,label:batchLabel(m.job,dir),files,downloads});
}
async function main(){
 const args=process.argv.slice(2);if(args[0]==="--package"){assert(args.length===2,"usage: --package BATCH_DIRECTORY");await packageWind(args[1]);return;}let port=8188,comfyRoot,run=false,diagnostic=false;
 while(args.length){const k=args.shift();if(k==="--run")run=true;else if(k==="--diagnostic")diagnostic=true;else if(k==="--port")port=Number(args.shift());else if(k==="--comfy-root")comfyRoot=args.shift();else throw Error("unknown argument "+k);}
 // The default destination is independent of invoking working directory.
 await execute({port,comfyRoot,run,diagnostic,packageResult:packageWind,out:join(homedir(),".local/state/open-city-project/comfyui",diagnostic?diagnosticJob.id:job.id)});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error("Wind batch:",e.message);process.exitCode=1});
