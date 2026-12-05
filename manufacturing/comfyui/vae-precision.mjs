import {readFile,mkdir,writeFile,stat} from "node:fs/promises";
import {spawn} from "node:child_process";
import {createHash,randomUUID} from "node:crypto";
import {homedir} from "node:os";
import {join,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {roots,hashFile,diagnosticFixture} from "./wind.mjs";
import {exportZip,batchLabel} from "./upload-zip.mjs";
const here=fileURLToPath(new URL(".",import.meta.url));
const expected="ed9cf1b6172f1a8c2921a9560c21109ff3239524563ced9dce6dcdef41e2f515";
const referenceHash="099f58898fb96396b4e54570b1940984ad0a65b150aa8bd313eb1ccfbcf14be9";
const sha=b=>createHash("sha256").update(b).digest("hex");
const require=(v,m)=>{if(!v)throw Error(m)};
export function validateResult(r,mode,wav,raw){
 require(r.mode===mode&&/^cuda(?::\d+)?$/.test(r.device),"unexpected mode/device");
 require(["torch.float16","torch.bfloat16","torch.float32"].includes(r.dtype),"unexpected VAE dtype");
 require(mode!=="fp32"||r.dtype==="torch.float32","fp32 not selected");
 require(r.dynamic_vram===false&&r.seed===418201&&r.rate===44100&&r.channels===2&&Number.isSafeInteger(r.frames)&&r.frames>=23*44100&&r.frames<=25*44100,"unexpected result metadata");
 require(wav.length===44+r.frames*4&&wav.toString("ascii",0,4)==="RIFF"&&wav.toString("ascii",8,12)==="WAVE"&&wav.readUInt16LE(22)===2&&wav.readUInt32LE(24)===44100&&wav.readUInt16LE(34)===16&&wav.readUInt32LE(40)===r.frames*4,"unexpected WAV");
 require(raw.length===r.frames*8&&sha(raw)===r.float_sha256&&sha(wav)===r.wav_sha256,"output checksum mismatch");
 require(Number.isFinite(r.peak)&&Number.isFinite(r.rms)&&r.rms>=0&&r.peak>=r.rms,"nonfinite measurements");
 require(Object.keys(r.source_sha256??{}).length===4&&Object.values(r.source_sha256).every(x=>/^[0-9a-f]{64}$/.test(x)),"missing source fingerprints");
 return r;
}
export async function runChild(python,args,dir){
 await new Promise((ok,bad)=>{
  const child=spawn(python,args,{cwd:dir,stdio:"inherit",env:{...process.env,PYTHONDONTWRITEBYTECODE:"1",PYTHONUNBUFFERED:"1",HF_HUB_OFFLINE:"1",TRANSFORMERS_OFFLINE:"1",HF_HUB_DISABLE_TELEMETRY:"1",DO_NOT_TRACK:"1"}});
  let timedOut=false;const timeout=setTimeout(()=>{timedOut=true;child.kill("SIGTERM");},10*60*1000);
  let force;const stop=()=>{child.kill("SIGTERM");force??=setTimeout(()=>child.kill("SIGKILL"),5000);};
  const interrupt=()=>stop();process.once("SIGINT",interrupt);process.once("SIGTERM",interrupt);
  child.once("error",e=>{clearTimeout(timeout);clearTimeout(force);process.removeListener("SIGINT",interrupt);process.removeListener("SIGTERM",interrupt);bad(e)});
  child.once("close",(code,signal)=>{clearTimeout(timeout);clearTimeout(force);process.removeListener("SIGINT",interrupt);process.removeListener("SIGTERM",interrupt);if(code===0&&!timedOut)ok();else bad(Error("VAE probe failed: "+(timedOut?"timeout":code??signal)))});
 });
}
export async function runPrecision({root,out,launch=runChild,packageResult}){
 const candidates=await roots(root);require(candidates.length===1,"Start existing ComfyUI to discover its package, or pass --comfy-root");
 root=candidates[0];const python=join(root,"venv/bin/python"),checkpoint=join(root,"models/checkpoints/stable_audio_3_small_sfx.safetensors");
 require((await stat(python)).isFile(),"existing ComfyUI venv interpreter not found");
 console.log("Verifying existing checkpoint");require(await hashFile(checkpoint)===expected,"checkpoint checksum mismatch");
 const fixture=diagnosticFixture();require(sha(fixture)===referenceHash,"reference fixture hash differs from original diagnostic");
 await mkdir(out,{recursive:true});const dir=join(out,randomUUID());await mkdir(dir,{mode:0o700});
 const ref=join(dir,"reference.wav");await writeFile(ref,fixture,{flag:"wx",mode:0o600});
 const meta={job:"r01-vae-precision-v1",checkpoint_sha256:expected,reference_sha256:referenceHash,mode:"isolated-direct-vae",results:[]};
 const persist=()=>writeFile(join(dir,"manifest.json"),JSON.stringify(meta,null,2)+"\n",{mode:0o600});
 await persist();console.log("Private comparison folder:",dir);
 for(const mode of ["default","fp32"]){
  console.log("Starting isolated VAE process:",mode);
  const dest=join(dir,mode);await mkdir(dest,{mode:0o700});
  await launch(python,[join(here,"vae-precision.py"),root,checkpoint,ref,dest,mode],dest);
  const r=JSON.parse(await readFile(join(dest,"result.json"),"utf8"));
  meta.results.push(validateResult(r,mode,await readFile(join(dest,"roundtrip.wav")),await readFile(join(dest,"decoded.f32le"))));await persist();
 }
 require(JSON.stringify(meta.results[0].source_sha256)===JSON.stringify(meta.results[1].source_sha256),"ComfyUI sources changed between cases");
 console.log("OCP_VAE_PRECISION_BATCH_COMPLETE",meta.results.map(r=>r.dtype).join(" vs "));
 console.log("Private comparison folder:",dir);
 if(packageResult)await packageResult(dir);
 return meta;
}
export async function packagePrecision(dir,downloads){
 dir=resolve(dir);
 const m=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
 require(m.job==="r01-vae-precision-v1"&&m.checkpoint_sha256===expected&&m.reference_sha256===referenceHash&&m.results?.length===2,"not a completed precision batch");
 require(sha(await readFile(join(dir,"reference.wav")))===referenceHash,"reference mismatch");
 const files=["manifest.json","reference.wav"];
 for(const [i,mode] of ["default","fp32"].entries()){
  const base=join(dir,mode);
  const r=JSON.parse(await readFile(join(base,"result.json"),"utf8"));
  require(JSON.stringify(r)===JSON.stringify(m.results[i]),"case manifest mismatch "+mode);
  validateResult(r,mode,await readFile(join(base,"roundtrip.wav")),await readFile(join(base,"decoded.f32le")));
  files.push(mode+"/result.json",mode+"/roundtrip.wav",mode+"/decoded.f32le");
 }
 return exportZip({dir,label:batchLabel(m.job,dir),files,downloads});
}
async function main(){
 const a=process.argv.slice(2);let root;
 if(a[0]==="--package"){require(a.length===2,"usage: --package BATCH_DIRECTORY");await packagePrecision(a[1]);return;}
 if(a.length){require(a.length===2&&a[0]==="--comfy-root","usage: comfyui-vae-precision [--comfy-root PACKAGE_DIR | --package BATCH_DIRECTORY]");root=resolve(a[1]);}
 await runPrecision({root,out:join(homedir(),".local/state/open-city-project/comfyui/r01-vae-precision-v1"),packageResult:packagePrecision});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error("VAE precision:",e.message);process.exitCode=1});
