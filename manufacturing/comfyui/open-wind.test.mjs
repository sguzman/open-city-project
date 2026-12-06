import assert from "node:assert/strict";
import {job,base,graph,run,pack} from "./open-wind.mjs";
import {cfg} from "./open-preflight.mjs";
import {mkdtemp,rm,readdir,readFile,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createServer} from "node:http";
const g=graph(job.cases[2],"test");
assert.equal(g["1"].inputs.ckpt_name,cfg.models[0].filename);assert.equal(g["2"].inputs.clip_name,cfg.models[1].filename);
assert.equal(g["6"].inputs.steps,50);assert.equal(g["6"].inputs.cfg,4.98);assert.equal(graph(job.cases[3],"test")["6"].inputs.seed,418202);
const types={CheckpointLoaderSimple:["MODEL","CLIP","VAE"],CLIPLoader:["CLIP"],CLIPTextEncode:["CONDITIONING"],EmptyLatentAudio:["LATENT"],KSampler:["LATENT"],VAEDecodeAudio:["AUDIO"],SaveAudio:[],LoadAudio:["AUDIO"],VAEEncodeAudio:["LATENT"]};
const info={};for(const c of job.cases){const gr=graph(c,"test","placeholder.wav");for(const n of Object.values(gr)){
 const req={};for(const [k,v] of Object.entries(n.inputs))req[k]=[Array.isArray(v)?types[gr[v[0]].class_type][v[1]]:typeof v==="number"?"FLOAT":["ckpt_name","clip_name","audio","sampler_name","scheduler","type","device"].includes(k)?[v]:"STRING"];
 info[n.class_type]={input:{required:req},output:types[n.class_type]};
}}
const raw=Buffer.alloc(43);raw.write("fLaC");raw[4]=128;raw.writeUIntBE(34,5,3);const rate=44100;raw.writeUIntBE((rate<<4)|2,18,3);raw[20]=((rate&15)<<4)|2|1;raw[21]=7<<4;raw.writeUInt32BE(rate*24,22);
let active,submitted=[],uploads=0;
const server=createServer(async(req,res)=>{const reply=x=>res.end(JSON.stringify(x));if(req.url==="/system_stats")return reply({system:{comfyui_version:"mock"}});if(req.url==="/object_info")return reply(info);
 if(req.url==="/upload/image"){let bytes=[];for await(const b of req)bytes.push(b);const body=Buffer.concat(bytes).toString("latin1");const name=/filename="(ocp-diagnostic-[a-f0-9-]+\.wav)"/.exec(body)?.[1];assert(name);info.LoadAudio.input.required.audio=[[name]];uploads++;return reply({name,type:"input"});}
 if(req.url==="/prompt"){let s="";for await(const b of req)s+=b;active=JSON.parse(s).prompt;submitted.push(active);return reply({prompt_id:"p"+submitted.length,node_errors:{}});}
 if(req.url.startsWith("/history/")){const p=active["8"].inputs.filename_prefix.split("/");const filename=p.pop()+"_00001_.flac";return reply({["p"+submitted.length]:{status:{completed:true,status_str:"success"},outputs:{"8":{audio:[{filename,subfolder:p.join("/"),type:"output"}]}}}});}
 if(req.url.startsWith("/view?"))return res.end(raw);res.statusCode=404;res.end();
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const root=await mkdtemp(join(tmpdir(),"ocp-open-wind-")),out=join(root,"out"),downloads=join(root,"Downloads");
try{
 const args={port:server.address().port,out,verify:async()=>cfg.models.map(m=>({filename:m.filename,sha256:m.sha256,bytes:m.bytes})),delay:async()=>{},watch:()=>()=>{},log:()=>{},packageResult:dir=>pack(dir,downloads)};
 await run(args);assert.equal(submitted.length,0);assert.equal(uploads,0);
 const r=await run({...args,run:true});assert.equal(r.job,job.id);assert.equal(uploads,1);assert.equal(submitted.length,4);assert(!submitted[0]["1"]);assert(!submitted[1]["6"]);assert.equal(submitted[2]["6"].inputs.seed,418201);
 const [batch]=await readdir(out);const d=join(out,batch);assert.equal((await readdir(downloads)).length,1);
 const target=await pack(d,downloads);assert(target.endsWith(".zip"));
 await writeFile(join(d,"wind-418201.flac"),Buffer.from("bad"));
 await assert.rejects(()=>pack(d,downloads),/checksum/);
 console.log("OCP_OPEN_WIND_BATCH_PASSED");
}finally{server.close();await rm(root,{recursive:true,force:true})}
