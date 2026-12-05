import assert from "node:assert/strict";
import {buildGraph,checkGraph,flacInfo,execute,progressLine,diagnosticFixture,diagnosticGraph} from "./wind.mjs";
import {createServer} from "node:http";
import {mkdtemp,rm,readdir,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
const g=buildGraph(418201,"test");
const fixture=diagnosticFixture();assert.equal(fixture.length,44+44100*24*4);assert.equal(fixture.toString("ascii",0,4),"RIFF");assert.deepEqual(fixture,diagnosticFixture());
const v=diagnosticGraph({id:"vae-roundtrip",kind:"vae"},"test","ref.wav");assert.equal(v["10"].class_type,"VAEEncodeAudio");assert(!Object.values(v).some(n=>n.class_type==="KSampler"));
const s=diagnosticGraph({seconds:12,steps:8},"test");assert.equal(s["5"].inputs.seconds,12);assert(s["3"].inputs.text.endsWith("12 seconds"));
const t=diagnosticGraph({seconds:24,steps:16},"test");assert.equal(t["6"].inputs.steps,16);assert.equal(t["6"].inputs.seed,418201);
const types={CheckpointLoaderSimple:["MODEL","CLIP","VAE"],CLIPLoader:["CLIP"],CLIPTextEncode:["CONDITIONING"],EmptyLatentAudio:["LATENT"],KSampler:["LATENT"],VAEDecodeAudio:["AUDIO"],SaveAudio:[]};
const info={};for(const n of Object.values(g)){const req={};for(const [k,v] of Object.entries(n.inputs))req[k]=[Array.isArray(v)?types[g[v[0]].class_type][v[1]]:typeof v==="number"?"FLOAT":k==="ckpt_name"||k==="clip_name"?[v]:"STRING"];info[n.class_type]={input:{required:req},output:types[n.class_type]};}
assert.equal(progressLine({type:"executing",data:{prompt_id:"p",node:"6"}},"p",g),"Executing KSampler");
assert.equal(progressLine({type:"progress",data:{prompt_id:"p",value:3,max:8}},"p",g),"Progress 3/8 (38%)");
assert.equal(progressLine({type:"progress",data:{prompt_id:"other",value:3,max:8}},"p",g),null);
assert.equal(progressLine({type:"progress",data:{prompt_id:"p",value:9,max:8}},"p",g),null);
checkGraph(g,info);const bad=structuredClone(info);bad.CheckpointLoaderSimple.input.required.ckpt_name=[["absent"]];assert.throws(()=>checkGraph(g,bad),/unavailable option/);
const raw=Buffer.alloc(43);raw.write("fLaC");raw[4]=128;raw.writeUIntBE(34,5,3);const rate=44100,frames=rate*24;raw.writeUIntBE((rate<<4)|2,18,3);raw[20]=((rate&15)<<4)|2|1;raw[21]=7<<4;raw.writeUInt32BE(frames,22);assert.equal(flacInfo(raw).seconds,24);assert.throws(()=>flacInfo(Buffer.alloc(50)));
let graph,submitted=0,polls=0;const server=createServer(async(req,res)=>{const reply=x=>res.end(JSON.stringify(x));if(req.url==="/system_stats")return reply({system:{comfyui_version:"mock"}});if(req.url==="/object_info")return reply(info);if(req.url==="/prompt"){let s="";for await(const b of req)s+=b;graph=JSON.parse(s).prompt;submitted++;polls=0;return reply({prompt_id:"p"+submitted,node_errors:{}})}if(req.url==="/queue")return reply({queue_running:[[0,"p"+submitted]],queue_pending:[]});if(req.url.startsWith("/history/")){if(polls++===0)return reply({});const p=graph["8"].inputs.filename_prefix.split("/");const filename=p.pop()+"_00001_.flac";return reply({["p"+submitted]:{status:{completed:true,status_str:"success"},outputs:{"8":{audio:[{filename,subfolder:p.join("/"),type:"output"}]}}}})}if(req.url.startsWith("/view?"))return res.end(raw);res.statusCode=404;res.end()});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));const out=await mkdtemp(join(tmpdir(),"ocp-wind-"));
try{const logs=[];let stopped=0;const args={port:server.address().port,out,verify:async()=>[{filename:"mock",sha256:"mock"}],delay:async()=>{},heartbeatMs:0,log:s=>logs.push(s),watch:()=>()=>{stopped++}};await execute(args);assert.equal(submitted,0);const r=await execute({...args,run:true});assert.equal(submitted,3);assert.equal(stopped,1);assert.equal(logs.filter(l=>l.includes("running; elapsed")).length,3);assert.equal(logs.filter(l=>l.includes("Submitting seed")).length,3);assert(logs.some(l=>l.includes("Batch complete")));assert(r.runs.every(x=>x.status==="collected"));const dirs=await readdir(out);assert.equal(dirs.length,1);const manifest=JSON.parse(await readFile(join(out,dirs[0],"manifest.json")));assert.equal(manifest.runs.length,3);console.log("OCP_WIND_BATCH_MOCK_PASSED");}finally{server.close();await rm(out,{recursive:true,force:true});}
