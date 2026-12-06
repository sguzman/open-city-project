import {readFile,stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import {homedir} from "node:os";
import {join,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {cfg} from "./open-preflight.mjs";
import {roots,hashFile,diagnosticFixture,flacInfo,execute} from "./wind.mjs";
import {exportZip,batchLabel} from "./upload-zip.mjs";
const here=fileURLToPath(new URL(".",import.meta.url));
const dirName=join(here,"jobs/r01-wind-v1");
export const job=JSON.parse(await readFile(join(dirName,"open-wind-v1.json"),"utf8"));
export const base=JSON.parse(await readFile(join(dirName,"open-wind-v1.api.json"),"utf8"));
const check=(v,m)=>{if(!v)throw Error(m)};
const sha=b=>createHash("sha256").update(b).digest("hex");
export function graph(c,prefix,filename){
 if(c.kind){
  const g={"9":{class_type:"LoadAudio",inputs:{audio:filename}},"8":{class_type:"SaveAudio",inputs:{audio:["9",0],filename_prefix:prefix}}};
  if(c.kind==="vae"){g["1"]=structuredClone(base["1"]);g["10"]={class_type:"VAEEncodeAudio",inputs:{audio:["9",0],vae:["1",2]}};g["7"]={class_type:"VAEDecodeAudio",inputs:{samples:["10",0],vae:["1",2]}};g["8"].inputs.audio=["7",0];}
  else check(c.kind==="io","unknown control");
  return g;
 }
 const g=structuredClone(base);g["6"].inputs.seed=c.seed;g["5"].inputs.seconds=c.seconds;g["8"].inputs.filename_prefix=prefix;return g;
}
export async function verifyModels(explicit){
 const candidates=await roots(explicit);check(candidates.length===1,"start existing ComfyUI or pass --comfy-root");
 const result=[];
 for(const m of cfg.models){
  const p=join(candidates[0],"models",m.folders[0],m.filename);
  check((await stat(p)).isFile()&&(await stat(p)).size===m.bytes,"model file size mismatch: "+m.filename);
  console.log("Verifying",m.filename);check(await hashFile(p)===m.sha256,"model checksum mismatch: "+m.filename);
  result.push({filename:m.filename,sha256:m.sha256,bytes:m.bytes});
 }
 return result;
}
export async function pack(dir,downloads){
 dir=resolve(dir);const m=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
 check(m.job===job.id&&m.mode==="private-candidate"&&m.runs?.length===job.cases.length,"incomplete alternate batch");
 check(m.models?.length===cfg.models.length&&cfg.models.every((x,i)=>m.models[i].filename===x.filename&&m.models[i].sha256===x.sha256&&m.models[i].bytes===x.bytes),"model manifest mismatch");
 const ref=await readFile(join(dir,"reference.wav"));
 check(m.reference?.file==="reference.wav"&&sha(ref)===m.reference.sha256&&sha(ref)===sha(diagnosticFixture()),"reference mismatch");
 const files=["manifest.json","reference.wav"];
 for(const [i,c] of job.cases.entries()){
  const r=m.runs[i],f=c.id+".flac";
  check(r.case===c.id&&r.status==="collected"&&r.file===f&&r.seed===(c.kind?null:c.seed),"case mismatch");
  const b=await readFile(join(dir,f));check(sha(b)===r.sha256,"checksum mismatch "+f);
  const measured=flacInfo(b,23,25);check(measured.rate===44100&&Object.entries(measured).every(([k,v])=>r[k]===v),"FLAC metadata mismatch "+f);
  const prefix=r.graph?.["8"]?.inputs?.filename_prefix,fixture=r.graph?.["9"]?.inputs?.audio;
  check(typeof prefix==="string"&&prefix.startsWith("audio/ocp/"+job.id+"/")&&prefix.endsWith("/"+c.id),"output prefix mismatch");
  check(JSON.stringify(r.graph)===JSON.stringify(graph(c,prefix,fixture)),"graph mismatch "+f);
  files.push(f);
 }
 return exportZip({dir,label:batchLabel(job.id,dir),files,downloads});
}
export async function run(args={}){
 return execute({...args,diagnostic:true,alternative:{job,base,graph},verify:args.verify??verifyModels,packageResult:args.packageResult??pack});
}
async function main(){
 const args=process.argv.slice(2);if(args[0]==="--package"){check(args.length===2,"usage --package BATCH_DIRECTORY");await pack(args[1]);return;}
 let port=8188,comfyRoot,perform=false;
 while(args.length){const k=args.shift();if(k==="--run")perform=true;else if(k==="--port")port=Number(args.shift());else if(k==="--comfy-root"){comfyRoot=args.shift();check(comfyRoot,"missing package directory");}else throw Error("unknown argument "+k);}
 await run({port,comfyRoot,run:perform,out:join(homedir(),".local/state/open-city-project/comfyui",job.id)});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error("Stable Audio Open wind batch:",e.message);process.exitCode=1});
