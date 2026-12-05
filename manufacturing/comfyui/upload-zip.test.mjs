import assert from "node:assert/strict";
import {mkdtemp,mkdir,writeFile,readFile,symlink,rm,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {exportZip} from "./upload-zip.mjs";
import {packagePrecision} from "./vae-precision.mjs";
import {diagnosticFixture} from "./wind.mjs";
import {createHash} from "node:crypto";
const sha=b=>createHash("sha256").update(b).digest("hex");
const root=await mkdtemp(join(tmpdir(),"ocp-zip-"));try{
 const dir=join(root,"batch"),downloads=join(root,"Downloads");await mkdir(dir);
 const wav=diagnosticFixture(),raw=Buffer.alloc(44100*24*8);
 await writeFile(join(dir,"reference.wav"),wav);
 const results=[];
 for(const mode of ["default","fp32"]){const d=join(dir,mode);await mkdir(d);const r={mode,device:"cuda:0",dtype:mode==="fp32"?"torch.float32":"torch.bfloat16",dynamic_vram:false,seed:418201,rate:44100,channels:2,frames:44100*24,peak:.1,rms:.05,source_sha256:Object.fromEntries(["a","b","c","d"].map(x=>[x,"0".repeat(64)])),float_sha256:sha(raw),wav_sha256:sha(wav)};results.push(r);await writeFile(join(d,"result.json"),JSON.stringify(r));await writeFile(join(d,"roundtrip.wav"),wav);await writeFile(join(d,"decoded.f32le"),raw);}
 await writeFile(join(dir,"manifest.json"),JSON.stringify({job:"r01-vae-precision-v1",checkpoint_sha256:"ed9cf1b6172f1a8c2921a9560c21109ff3239524563ced9dce6dcdef41e2f515",reference_sha256:sha(wav),results}));
 await writeFile(join(dir,"unrelated.txt"),"do not include");
 const zip=await packagePrecision(dir,downloads);assert.equal(zip,join(downloads,"ocp-r01-vae-precision-v1-batch.zip"));const bytes=await readFile(zip);assert.equal(await packagePrecision(dir,downloads),zip);assert.deepEqual(await readFile(zip),bytes);
 await writeFile(join(dir,"default/decoded.f32le"),Buffer.from("bad"));await assert.rejects(()=>packagePrecision(dir,downloads),/checksum/);
 await assert.rejects(()=>exportZip({dir,label:"bad",files:["../secret"],downloads}),/unsafe/);
 await symlink(join(dir,"unrelated.txt"),join(dir,"linked.txt"));await assert.rejects(()=>exportZip({dir,label:"bad",files:["linked.txt"],downloads}),/symlink/);
 assert.deepEqual(await readdir(downloads),["ocp-r01-vae-precision-v1-batch.zip"]);
 console.log("OCP_UPLOAD_ZIP_TEST_PASSED");
}finally{await rm(root,{recursive:true,force:true});}
