import {readFile,stat,mkdir,mkdtemp,writeFile} from "node:fs/promises";
import {homedir} from "node:os";
import {join,basename,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {roots,hashFile} from "./wind.mjs";
import {exportZip,batchLabel} from "./upload-zip.mjs";
const here=fileURLToPath(new URL(".",import.meta.url));
export const cfg=JSON.parse(await readFile(join(here,"jobs/r01-wind-v1/alternate-model-v1.json"),"utf8"));
const check=(v,m)=>{if(!v)throw Error(m)};
const safeName=x=>typeof x==="string"&&/^[a-zA-Z0-9._-]{1,150}$/.test(x);
function registered(info,m){
 const options=info[m.loader]?.input?.required?.[m.field]?.[0];
 if(!Array.isArray(options))return {available:false,matches:[]};
 const matches=options.filter(x=>typeof x==="string").map(x=>x.split(/[\\/]/).at(-1)).filter(x=>m.aliases.includes(x));
 return {available:true,matches:[...new Set(matches)].sort()};
}
export async function inspect({root,info,stats,models=cfg.models,hash=hashFile,log=console.log}){
 const nodes=Object.fromEntries(cfg.required_nodes.map(n=>[n,Boolean(info[n]&&!info[n].api_node)]));
 const reports=[];
 for(const m of models){
  const api=registered(info,m),local=[];
  for(const folder of m.folders)for(const name of m.aliases){
   const path=join(root,"models",folder,name);
   let s;try{s=await stat(path)}catch(e){if(e.code==="ENOENT"||e.code==="ENOTDIR")continue;throw e;}
   if(!s.isFile()){local.push({folder,filename:name,status:"not_regular"});continue;}
   if(s.size!==m.bytes){local.push({folder,filename:name,bytes:s.size,status:"size_mismatch"});continue;}
   log("Verifying existing "+name);const digest=await hash(path);
   local.push({folder,filename:name,bytes:s.size,sha256:digest,status:digest===m.sha256?"verified":"hash_mismatch"});
  }
  const verified=local.some(x=>x.status==="verified");
  // Registered names outside direct package folders are not assumed missing.
  const status=verified?"verified_local":local.length||api.matches.length?"candidate_needs_resolution":api.available?"not_discovered":"unknown";
  reports.push({id:m.id,expected_bytes:m.bytes,expected_sha256:m.sha256,registered:api,local,status});
 }
 const version=stats.system?.comfyui_version;
 return {job:cfg.job,version:safeName(version)?version:"unknown",vram_bytes:(stats.devices??[]).map(d=>d.vram_total).filter(v=>Number.isSafeInteger(v)&&v>0),nodes,models:reports,
  not_discovered_bytes:reports.filter(r=>r.status==="not_discovered").reduce((a,r)=>a+r.expected_bytes,0),
  verified_local_bytes:reports.filter(r=>r.status==="verified_local").reduce((a,r)=>a+r.expected_bytes,0),
  unresolved:reports.filter(r=>r.status==="candidate_needs_resolution"||r.status==="unknown").map(r=>r.id),
  download_performed:false,inference_performed:false};
}
export async function execute({port=8188,root,out,downloads,discover=roots,models=cfg.models,hash=hashFile,log=console.log}={}){
 check(Number.isInteger(port)&&port>0&&port<65536,"invalid loopback port");
 const candidates=await discover(root);check(candidates.length===1,"start existing ComfyUI or pass --comfy-root");
 async function get(path){const r=await fetch("http://127.0.0.1:"+port+path,{redirect:"error",signal:AbortSignal.timeout(30000)});check(r.ok,"HTTP "+r.status+" "+path);return r.json();}
 const [stats,info]=await Promise.all([get("/system_stats"),get("/object_info")]);
 const report=await inspect({root:candidates[0],info,stats,models,hash,log});
 await mkdir(out,{recursive:true});const dir=await mkdtemp(join(out,"report-"));
 await writeFile(join(dir,"preflight.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600,flag:"wx"});
 for(const m of report.models)log(m.id+": "+m.status);
 log("Bytes not discovered in checked locations: "+report.not_discovered_bytes);
 log("No download or inference performed.");
 await exportZip({dir,label:batchLabel(cfg.job,dir),files:["preflight.json"],downloads});
 return report;
}
async function main(){
 let port=8188,root;const args=process.argv.slice(2);
 while(args.length){const k=args.shift();if(k==="--port")port=Number(args.shift());else if(k==="--comfy-root"){root=args.shift();check(root,"missing package directory");}else throw Error("unknown argument "+k);}
 await execute({port,root,out:join(homedir(),".local/state/open-city-project/comfyui",cfg.job)});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error("Stable Audio Open preflight:",e.message);process.exitCode=1});
