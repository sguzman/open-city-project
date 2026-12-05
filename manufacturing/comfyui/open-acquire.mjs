import {mkdir,lstat,open,link,unlink,mkdtemp,writeFile} from "node:fs/promises";
import {spawn} from "node:child_process";
import {homedir} from "node:os";
import {join,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {cfg,inspect} from "./open-preflight.mjs";
import {roots,hashFile} from "./wind.mjs";
import {exportZip,batchLabel} from "./upload-zip.mjs";
const job="r01-stable-open-acquire-v1";
const check=(v,m)=>{if(!v)throw Error(m)};
async function exists(p){try{return await lstat(p)}catch(e){if(e.code==="ENOENT")return null;throw e;}}
export async function transfer(url,path,bytes,offset){
 // Fresh signed redirects on every invocation. No automatic destructive retry.
 const args=["--disable","--fail","--location","--max-redirs","8","--proto","=https","--proto-redir","=https","--connect-timeout","30","--speed-limit","1024","--speed-time","120","--max-filesize",String(bytes),"--progress-bar","--output",path];
 if(offset>0)args.push("--continue-at",String(offset));
 args.push("--",url);
 await new Promise((ok,bad)=>{const p=spawn("curl",args,{stdio:"inherit"});p.on("error",bad);p.on("close",(code,signal)=>code===0?ok():bad(Error("transfer interrupted ("+(signal??code)+"); partial retained; rerun same command to resume")));});
}
export async function acquireOne(root,m,{hash=hashFile,download=transfer,log=console.log}={}){
 const folder=m.folders[0],dir=join(root,"models",folder),dest=join(dir,m.filename),partial=dest+".ocp-"+m.sha256.slice(0,16)+".part";
 await mkdir(dir,{recursive:true});
 async function verify(path,s){check(s?.isFile()&&!s.isSymbolicLink()&&s.size===m.bytes,"unexpected file type or size: "+m.filename);check(await hash(path)===m.sha256,"checksum mismatch: "+m.filename);}
 let final=await exists(dest);
 if(final){await verify(dest,final);return {id:m.id,folder,filename:m.filename,bytes:m.bytes,sha256:m.sha256,status:"reused",resumed_from:0,transferred_bytes:0};}
 let s=await exists(partial);
 if(!s){const f=await open(partial,"wx",0o600);await f.close();s=await lstat(partial);}
 check(s.isFile()&&!s.isSymbolicLink()&&s.size<=m.bytes,"invalid partial; refusing to overwrite "+m.filename);
 const offset=s.size;
 if(offset<m.bytes){log("Downloading "+m.filename+" from byte "+offset+" of "+m.bytes);await download(m.source,partial,m.bytes,offset);}
 await verify(partial,await exists(partial));
 // Atomic no-replace publish, on the same filesystem. Never overwrite an existing model.
 try{await link(partial,dest);}catch(e){if(e.code!=="EEXIST")throw e;await verify(dest,await exists(dest));}
 await unlink(partial);
 return {id:m.id,folder,filename:m.filename,bytes:m.bytes,sha256:m.sha256,status:"acquired",resumed_from:offset,transferred_bytes:m.bytes-offset};
}
export async function execute({port=8188,root,out,downloads,approved=false,terms=false,discover=roots,models=cfg.models,hash=hashFile,download=transfer,log=console.log}={}){
 check(approved&&terms,"requires --download and --accept-model-terms; read the model license first");
 check(Number.isInteger(port)&&port>0&&port<65536,"invalid loopback port");
 const candidates=await discover(root);check(candidates.length===1,"start existing ComfyUI or pass --comfy-root");
 root=candidates[0];
 async function get(path){const r=await fetch("http://127.0.0.1:"+port+path,{redirect:"error",signal:AbortSignal.timeout(30000)});check(r.ok,"HTTP "+r.status+" "+path);return r.json();}
 const [stats,info]=await Promise.all([get("/system_stats"),get("/object_info")]);
 const pre=await inspect({root,info,stats,models,hash,log});
 check(Object.values(pre.nodes).every(Boolean),"missing required native node");
 check(!pre.unresolved.length,"unresolved existing model candidates; refusing duplicate download");
 check(pre.not_discovered_bytes<=cfg.max_missing_bytes,"transfer exceeds approved bound");
 const results=[];
 for(const [i,m] of models.entries()){
  const r=pre.models[i];
  if(r.status==="verified_local"){
   const x=r.local.find(x=>x.status==="verified");
   results.push({id:m.id,folder:x.folder,filename:x.filename,bytes:x.bytes,sha256:x.sha256,status:"reused",resumed_from:0,transferred_bytes:0});
  }else{check(r.status==="not_discovered","unexpected discovery status");results.push(await acquireOne(root,m,{hash,download,log}));}
 }
 const report={job,version:pre.version,models:results,approved_max_bytes:cfg.max_missing_bytes,model_terms_acknowledged:true,inference_performed:false,transferred_bytes:results.reduce((n,r)=>n+r.transferred_bytes,0)};
 await mkdir(out,{recursive:true});const dir=await mkdtemp(join(out,"report-"));
 await writeFile(join(dir,"acquisition.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600,flag:"wx"});
 await exportZip({dir,label:batchLabel(job,dir),files:["acquisition.json"],downloads});
 return report;
}
async function main(){
 let port=8188,root,approved=false,terms=false;const args=process.argv.slice(2);
 while(args.length){const k=args.shift();if(k==="--port")port=Number(args.shift());else if(k==="--comfy-root"){root=args.shift();check(root,"missing package directory");}else if(k==="--download")approved=true;else if(k==="--accept-model-terms")terms=true;else throw Error("unknown argument "+k);}
 await execute({port,root,approved,terms,out:join(homedir(),".local/state/open-city-project/comfyui",job)});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error("Stable Audio Open acquisition:",e.message);process.exitCode=1});
