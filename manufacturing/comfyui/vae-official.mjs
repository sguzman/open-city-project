import {readFile,mkdir,writeFile,stat} from "node:fs/promises";
import {spawnSync} from "node:child_process";
import {createHash,randomUUID} from "node:crypto";
import {homedir} from "node:os";
import {join,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {roots,hashFile,diagnosticFixture} from "./wind.mjs";
import {exportZip,batchLabel} from "./upload-zip.mjs";
import {runChild} from "./vae-precision.mjs";
const here=fileURLToPath(new URL(".",import.meta.url));
const pin="4007b6f2987bcb760626c2b4ae3e3541753984e9",job="r01-vae-official-v1";
const checkpointHash="ed9cf1b6172f1a8c2921a9560c21109ff3239524563ced9dce6dcdef41e2f515";
const sha=b=>createHash("sha256").update(b).digest("hex");
const check=(v,m)=>{if(!v)throw Error(m)};
export function alignedFixture(){
 const b=Buffer.from(diagnosticFixture().subarray(0,44+1056768*4));
 b.writeUInt32LE(b.length-8,4);b.writeUInt32LE(b.length-44,40);return b;
}
const blobs={
 "stable_audio_3/models/autoencoders.py":"b822af8ceda19296dc766471270db0e7c38b326e",
 "stable_audio_3/models/transformer.py":"72989d665c9d4ba054cca05c913cec8df6865263",
 "stable_audio_3/models/pretransforms.py":"b8b414002c3e086a3eebbe04e04fdb2b715c17af",
 "stable_audio_3/models/bottleneck.py":"3aa068c71c57a4281153b98ae0eb4fcf6dbd6908",
 "stable_audio_3/models/blocks.py":"32b644114515baaf8421b2066d81d56172b2ec40",
 "stable_audio_3/models/utils.py":"f3d8f36f4d2ea1ae228edad87e69b49a0d412626",
 "stable_audio_3/data/utils.py":"9b5f68abb47da930b6c38dac9b9d683fb92a815e",
 "stable_audio_3/inference/audio_utils.py":"a375b2185b9ecc013cf1c49d5b111de00d15e38a"
};
const git=(cwd,args)=>{const p=spawnSync("git",["-c","core.hooksPath=/dev/null","-c","protocol.file.allow=never",...args],{cwd,encoding:"utf8",timeout:120000,env:{...process.env,GIT_TERMINAL_PROMPT:"0",GIT_CONFIG_GLOBAL:"/dev/null",GIT_CONFIG_SYSTEM:"/dev/null"}});check(p.status===0,"official source acquisition failed: "+(p.stderr||p.error||""));return p.stdout.trim();};
async function source(dir){
 const upstream=join(dir,"upstream");await mkdir(upstream);
 console.log("Fetching pinned official source only (no model weights)");
 git(upstream,["init","-q"]);git(upstream,["remote","add","origin","https://github.com/Stability-AI/stable-audio-3.git"]);
 git(upstream,["fetch","--depth=1","--no-tags","origin",pin]);git(upstream,["checkout","--detach","--quiet","FETCH_HEAD"]);
 check(git(upstream,["rev-parse","HEAD"])===pin,"wrong upstream revision");
 for(const [p,h] of Object.entries(blobs)){const b=await readFile(join(upstream,p));const actual=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");check(actual===h,"upstream blob mismatch "+p);}
 return upstream;
}
export function validate(r,mode,raw,lat,wav){
 check(r.mode===mode&&r.dtype==="torch.float32"&&r.device==="cuda:0"&&r.frames===1056768&&r.rate===44100&&r.channels===2&&r.seed===418201&&r.tf32_matmul===false&&r.tf32_cudnn===false,"case metadata mismatch");
 check(JSON.stringify(r.latent_shape)==="[1,256,258]","latent shape mismatch");
 check(raw.length===1056768*8&&lat.length===256*258*4&&wav.length===44+1056768*4,"wrong sizes");
 check(sha(raw)===r.float_sha256&&sha(lat)===r.latent_sha256&&sha(wav)===r.wav_sha256,"output checksum mismatch");
 if(mode==="official")check(r.audit?.matched_tensors>0&&r.audit.matched_tensors===r.audit.source_tensors&&r.audit.matched_tensors===r.audit.target_tensors,"incomplete AE weight audit");
 return r;
}
export async function pack(dir,downloads){
 dir=resolve(dir);const m=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
 check(m.job===job&&m.pin===pin&&m.checkpoint_sha256===checkpointHash&&m.results?.length===2,"incomplete comparison");
 check(sha(await readFile(join(dir,"reference.wav")))===m.reference_sha256&&m.reference_sha256===sha(alignedFixture()),"reference mismatch");
 const files=["manifest.json","reference.wav"];
 for(const [i,mode] of ["comfy","official"].entries()){
  const d=join(dir,mode),r=JSON.parse(await readFile(join(d,"result.json"),"utf8"));
  check(JSON.stringify(r)===JSON.stringify(m.results[i]),"manifest mismatch");
  validate(r,mode,...await Promise.all(["decoded.f32le","latent.f32le","roundtrip.wav"].map(f=>readFile(join(d,f)))));
  files.push(...["result.json","decoded.f32le","latent.f32le","roundtrip.wav"].map(f=>mode+"/"+f));
 }
 return exportZip({dir,label:batchLabel(job,dir),files,downloads});
}
async function main(){
 const args=process.argv.slice(2);if(args[0]==="--package"){check(args.length===2,"usage --package BATCH_DIRECTORY");await pack(args[1]);return;}
 check(args.length===0||(args.length===2&&args[0]==="--comfy-root"),"usage: comfyui-vae-official [--comfy-root PACKAGE_DIR | --package BATCH_DIRECTORY]");
 const candidates=await roots(args[1]);check(candidates.length===1,"start existing ComfyUI or pass --comfy-root");
 const root=candidates[0],python=join(root,"venv/bin/python"),checkpoint=join(root,"models/checkpoints/stable_audio_3_small_sfx.safetensors");
 check((await stat(python)).isFile(),"existing interpreter missing");
 console.log("Verifying checkpoint");check(await hashFile(checkpoint)===checkpointHash,"checkpoint mismatch");
 const base=join(homedir(),".local/state/open-city-project/comfyui",job);await mkdir(base,{recursive:true});const dir=join(base,randomUUID());await mkdir(dir,{mode:0o700});
 const upstream=await source(dir),fixture=alignedFixture(),ref=join(dir,"reference.wav");
 await writeFile(ref,fixture,{mode:0o600,flag:"wx"});
 const m={job,pin,checkpoint_sha256:checkpointHash,reference_sha256:sha(fixture),results:[]};
 const persist=()=>writeFile(join(dir,"manifest.json"),JSON.stringify(m,null,2)+"\n",{mode:0o600});
 await persist();console.log("Private comparison folder:",dir);
 // Test dependency imports with existing environment, no pip installation.
 await runChild(python,["-c","import torch, torchaudio, einops, packaging, numpy, safetensors; print('Existing AE dependencies import OK')"],dir);
 for(const mode of ["comfy","official"]){
  console.log("Starting",mode,"FP32 VAE");const dest=join(dir,mode);await mkdir(dest,{mode:0o700});
  await runChild(python,[join(here,"vae-official.py"),root,upstream,checkpoint,ref,dest,mode],dest);
  const r=JSON.parse(await readFile(join(dest,"result.json"),"utf8"));
  m.results.push(validate(r,mode,...await Promise.all(["decoded.f32le","latent.f32le","roundtrip.wav"].map(f=>readFile(join(dest,f))))));await persist();
 }
 console.log("OCP_AE_COMPARE_COMPLETE");await pack(dir);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error("Official VAE comparison:",e.message);process.exitCode=1});
