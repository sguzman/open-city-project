import assert from "node:assert/strict";
import {acquireOne,execute} from "./open-acquire.mjs";
import {mkdtemp,mkdir,writeFile,readFile,appendFile,rm,readdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
const root=await mkdtemp(join(tmpdir(),"ocp-open-acquire-"));
const payload=Buffer.from("verified model");
const hash=async p=>createHash("sha256").update(await readFile(p)).digest("hex");
const m={id:"checkpoint",filename:"model.safetensors",folders:["checkpoints"],bytes:payload.length,sha256:createHash("sha256").update(payload).digest("hex"),source:"https://example.invalid/model"};
try{
 await assert.rejects(()=>execute({approved:false,terms:true}),/requires/);
 await assert.rejects(()=>execute({approved:true,terms:false}),/requires/);
 const dir=join(root,"models","checkpoints"),dest=join(dir,m.filename),part=dest+".ocp-"+m.sha256.slice(0,16)+".part";
 await assert.rejects(()=>acquireOne(root,m,{hash,download:async(u,p,b,o)=>{assert.equal(o,0);await appendFile(p,payload.subarray(0,4));throw Error("interrupted");},log:()=>{}}),/interrupted/);
 assert.deepEqual(await readFile(part),payload.subarray(0,4));assert.deepEqual(await readdir(dir),[part.split("/").at(-1)]);
 const r=await acquireOne(root,m,{hash,download:async(u,p,b,o)=>{assert.equal(o,4);await appendFile(p,payload.subarray(o));},log:()=>{}});
 assert.equal(r.resumed_from,4);assert.deepEqual(await readFile(dest),payload);
 assert.deepEqual(await readdir(dir),[m.filename]);
 assert.equal((await acquireOne(root,m,{hash,download:async()=>{throw Error("duplicate");}})).status,"reused");
 await writeFile(dest,Buffer.alloc(payload.length));
 await assert.rejects(()=>acquireOne(root,m,{hash,download:async()=>{throw Error("duplicate");}}),/checksum/);
 await rm(dest);
 await assert.rejects(()=>acquireOne(root,m,{hash,download:async(u,p)=>appendFile(p,Buffer.alloc(payload.length)),log:()=>{}}),/checksum/);
 assert.deepEqual(await readdir(dir),[part.split("/").at(-1)]);
 console.log("OCP_OPEN_ACQUIRE_RESUME_PASSED");
}finally{await rm(root,{recursive:true,force:true});}
