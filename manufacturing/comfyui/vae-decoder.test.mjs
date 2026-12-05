import assert from "node:assert/strict";
import {cfg,validateManifest,pack} from "./vae-decoder.mjs";
import {mkdtemp,mkdir,writeFile,rm,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
const sha=b=>createHash("sha256").update(b).digest("hex");
const root=await mkdtemp(join(tmpdir(),"ocp-decoder-"));
try{
 const dir=join(root,"batch"),downloads=join(root,"Downloads");await mkdir(dir);
 const latent=Buffer.alloc(cfg.channels*cfg.latent_frames*4),audio=Buffer.alloc(cfg.latent_frames*4096*8);
 const m={...Object.fromEntries(["job","pin","checkpoint_sha256","reference_sha256","offset","latent_frames"].map(k=>[k,cfg[k]])),
  dtype:"torch.float32",device:"cuda:0",tf32_matmul:false,tf32_cudnn:false,
  audit:{matched_tensors:244,source_tensors:244,target_tensors:244,remapped:{}},
  full_latent_sha256:cfg.prior_latent_sha256,prior_latent_match:true,
  latent_sha256:Object.fromEntries(["fixed","zero","constant"].map(k=>[k,sha(latent)])),
  results:cfg.cases.map(c=>({...c,frames:cfg.latent_frames*4096,channels:2,rate:44100,latent_sha256:sha(latent),float_sha256:sha(audio),rms:0,peak:0,clipped_samples:0}))};
 assert.equal(validateManifest(m),m);assert.throws(()=>validateManifest({...m,results:m.results.slice(1)}),/incomplete/);
 assert.throws(()=>validateManifest({...m,audit:{...m.audit,matched_tensors:243}}),/audit/);
 await writeFile(join(dir,"manifest.json"),JSON.stringify(m));
 for(const k of ["fixed","zero","constant"])await writeFile(join(dir,k+"-latent.f32le"),latent);
 for(const c of cfg.cases)await writeFile(join(dir,c.id+".f32le"),audio);
 const target=await pack(dir,downloads);assert.equal(target,join(downloads,"ocp-r01-vae-decoder-v1-batch.zip"));
 assert.equal(await pack(dir,downloads),target);
 await writeFile(join(dir,"zero-off.f32le"),Buffer.from("invalid"));
 await assert.rejects(()=>pack(dir,downloads),/checksum/);
 assert.deepEqual(await readdir(downloads),["ocp-r01-vae-decoder-v1-batch.zip"]);
 console.log("OCP_AE_DECODER_PACKAGE_PASSED");
}finally{await rm(root,{recursive:true,force:true})}
