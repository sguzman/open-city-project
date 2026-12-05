import {mkdir,writeFile,rename,mkdtemp} from "node:fs/promises";
import {homedir} from "node:os";
import {join,basename} from "node:path";
import {exportZip} from "./upload-zip.mjs";
import {resolve,dirname} from "node:path";
import {pathToFileURL} from "node:url";
const audio=/audio|sound|stableaudio|sfx|mmaudio|foley|music|ace.step|audioldm|tango/i;
const safeToken=s=>typeof s==="string"&&/^[A-Za-z0-9_.+ -]{1,150}$/.test(s);
const modelName=s=>{
 if(typeof s!=="string"||s.startsWith("/")||s.includes(":")||s.includes("\\")||s.split("/").includes(".."))return null;
 const name=s.split("/").at(-1);
 return safeToken(name)&&/\.(safetensors|ckpt|pt|pth|bin|gguf|onnx)$/i.test(name)?name:null;
};
export function sanitize(stats,objects){
 const nodes={};const models=new Set();
 for(const [name,node] of Object.entries(objects)){
  const relevant=audio.test(name)||audio.test(node.category??"")||(node.output??[]).some(v=>v==="AUDIO")||Object.values(node.input??{}).some(group=>Object.values(group??{}).some(v=>Array.isArray(v)&&v[0]==="AUDIO"));
  if(!relevant||!safeToken(name))continue;
  const inputs={};
  for(const section of ["required","optional"]){
   inputs[section]={};
   for(const [field,spec] of Object.entries(node.input?.[section]??{})){
    if(!safeToken(field)||!Array.isArray(spec))continue;
    const type=spec[0];
    if(Array.isArray(type)){
     const files=[...new Set(type.map(modelName).filter(Boolean))].sort();files.forEach(x=>models.add(x));
     inputs[section][field]={type:"COMBO",model_filenames:files};
    }else if(safeToken(type)){inputs[section][field]={type};}
   }
  }
  nodes[name]={inputs,outputs:(node.output??[]).filter(safeToken),api_node:node.api_node===true};
 }
 return {schema_version:1,comfyui_version:safeToken(stats.system?.comfyui_version)?stats.system.comfyui_version:"unknown",vram_bytes:(stats.devices??[]).map(d=>d.vram_total).filter(v=>Number.isSafeInteger(v)&&v>0),audio_nodes:Object.fromEntries(Object.entries(nodes).sort(([a],[b])=>a.localeCompare(b))),audio_node_model_filenames:[...models].sort(),audio_named_models:[]};
}
export async function inventory(port=8188){
 if(!Number.isInteger(port)||port<1||port>65535)throw Error("invalid loopback port");
 const get=async path=>{const response=await fetch("http://127.0.0.1:"+port+path,{method:"GET",redirect:"error",signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error(path+" HTTP "+response.status);return response.json()};
 const [stats,objects]=await Promise.all([get("/system_stats"),get("/object_info")]);
 if(!objects||typeof objects!=="object"||Array.isArray(objects))throw Error("unexpected object_info");
 const result=sanitize(stats,objects);
 // The public report never contains full model paths or arbitrary model lists.
 for(const folder of ["checkpoints","diffusion_models","unet","text_encoders","clip","vae","audio_encoders"]){
  try{const names=await get("/models/"+folder);if(Array.isArray(names))for(const raw of names){const name=modelName(raw);if(name&&audio.test(name))result.audio_named_models.push({folder,filename:name})}}catch{result.model_endpoint_unavailable??=[];result.model_endpoint_unavailable.push(folder);}
 }
 return result;
}
async function main(){
 const args=process.argv.slice(2);
 if(args.length>1||args.some(x=>!/^\d+$/.test(x)))throw Error("usage: comfyui-inventory [local port]");
 const report=await inventory(args.length?Number(args[0]):8188);
 const base=join(homedir(),".local/state/open-city-project/comfyui/inventory");await mkdir(base,{recursive:true});const dir=await mkdtemp(join(base,"report-"));const target=join(dir,"inventory.local.json");
 await mkdir(dirname(target),{recursive:true});
 await writeFile(target+".tmp",JSON.stringify(report,null,2)+"\n",{mode:0o600});
 await rename(target+".tmp",target);
 console.log("Inventory written:",target);await exportZip({dir,label:"ocp-comfyui-inventory-"+basename(dir),files:["inventory.local.json"]});
 console.log("Audio-related nodes:",Object.keys(report.audio_nodes).length,"model filename candidates:",report.audio_node_model_filenames.length+report.audio_named_models.length);
 console.log("Review report, then return it to the agent. No jobs submitted, downloads or uploads performed.");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error("ComfyUI inventory failed:",e.message);process.exitCode=1});
