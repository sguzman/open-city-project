import assert from "node:assert/strict";
import {createServer} from "node:http";
import {sanitize,inventory} from "./inventory.mjs";
const stats={system:{comfyui_version:"0.9.1",argv:["--token","SECRET","/home/private"]},devices:[{name:"PRIVATE",vram_total:25769803776}]};
const nodes={AudioLoader:{category:"audio",input:{required:{checkpoint:[["audio.safetensors","nested/sfx.ckpt","/home/private/secret.pt","../secret.pt","https://private/file.pt","not-a-model"],{default:"SECRET"}]}},output:["AUDIO"]},Unrelated:{category:"image",input:{required:{model:[["private-image.safetensors"]]}},output:["IMAGE"]}};
const result=sanitize(stats,nodes);
assert.deepEqual(result.audio_node_model_filenames,["audio.safetensors","sfx.ckpt"]);assert.deepEqual(Object.keys(result.audio_nodes),["AudioLoader"]);
assert(!/SECRET|private|argv/.test(JSON.stringify(result)));
const server=createServer((req,res)=>{assert.equal(req.method,"GET");res.setHeader("Content-Type","application/json");if(req.url==="/system_stats")res.end(JSON.stringify(stats));else if(req.url==="/object_info")res.end(JSON.stringify(nodes));else if(req.url==="/models/checkpoints")res.end(JSON.stringify(["stable_audio.safetensors","private-image.safetensors"]));else{res.statusCode=404;res.end("{}")}});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
try{const r=await inventory(server.address().port);assert.deepEqual(r.audio_named_models,[{folder:"checkpoints",filename:"stable_audio.safetensors"}]);assert.equal(r.model_endpoint_unavailable.length,6);assert(!/SECRET|private|argv/.test(JSON.stringify(r)));console.log("OCP_COMFYUI_INVENTORY_TEST_PASSED");}finally{server.close();}
