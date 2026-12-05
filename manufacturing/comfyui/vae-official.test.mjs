import assert from "node:assert/strict";
import {alignedFixture,validate,source} from "./vae-official.mjs";
import {createHash} from "node:crypto";
const sha=b=>createHash("sha256").update(b).digest("hex");
const wav=alignedFixture(),raw=Buffer.alloc(1056768*8),lat=Buffer.alloc(256*258*4);
assert.equal(wav.readUInt32LE(40),1056768*4);assert.equal(wav.length,44+1056768*4);
const r={mode:"official",dtype:"torch.float32",device:"cuda:0",frames:1056768,rate:44100,channels:2,seed:418201,tf32_matmul:false,tf32_cudnn:false,latent_shape:[1,256,258],float_sha256:sha(raw),latent_sha256:sha(lat),wav_sha256:sha(wav),audit:{matched_tensors:5,source_tensors:5,target_tensors:5}};
assert.equal(validate(r,"official",raw,lat,wav),r);assert.throws(()=>validate({...r,audit:{matched_tensors:4,source_tensors:5,target_tensors:5}},"official",raw,lat,wav),/audit/);assert.throws(()=>validate({...r,tf32_cudnn:true},"official",raw,lat,wav),/metadata/);
console.log("OCP_AE_COMPARE_VALIDATION_PASSED");

await source();console.log("OCP_AE_VENDOR_BLOBS_PASSED");
