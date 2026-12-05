import {readFile,lstat,mkdir,mkdtemp,rm,link,chmod} from "node:fs/promises";
import {spawnSync} from "node:child_process";
import {join,resolve,basename} from "node:path";
import {homedir} from "node:os";
import {createHash} from "node:crypto";
const check=(v,m)=>{if(!v)throw Error(m)};
const sha=b=>createHash("sha256").update(b).digest("hex");
function run(cmd,args,cwd){const r=spawnSync(cmd,args,{cwd,maxBuffer:64*1024*1024});check(r.status===0,cmd+" failed: "+String(r.stderr??r.error??""));return r.stdout;}
export async function exportZip({dir,label,files,downloads=join(homedir(),"Downloads")}){
 check(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,120}$/.test(label),"invalid archive label");
 check(Array.isArray(files)&&files.length>0&&files.length<=32&&new Set(files).size===files.length,"invalid archive file list");
 const hashes={};
 for(const f of files){
  check(typeof f==="string"&&/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*(?:\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*)?$/.test(f),"unsafe archive member");
  let path=dir;
  for(const part of f.split("/")){path=join(path,part);const st=await lstat(path);check(!st.isSymbolicLink(),"refusing symlink "+f);}
  const st=await lstat(path);check(st.isFile()&&st.size<=32*1024*1024,"invalid archive member "+f);
  hashes[f]=sha(await readFile(path));
 }
 await mkdir(downloads,{recursive:true});
 const staging=await mkdtemp(join(downloads,".ocp-zip-")),temp=join(staging,"bundle.zip"),target=join(downloads,label+".zip");
 try{
  run("zip",["-q","-X",temp,...files],dir);
  await chmod(temp,0o600);
  run("unzip",["-tqq",temp],dir);
  const entries=run("unzip",["-Z1",temp],dir).toString().trim().split("\n");
  check(entries.length===files.length&&entries.every(x=>Object.hasOwn(hashes,x)),"archive membership mismatch");
  for(const f of files)check(sha(run("unzip",["-p",temp,f],dir))===hashes[f],"archive bytes mismatch "+f);
  try{await link(temp,target);}catch(e){
   if(e.code!=="EEXIST")throw e;
   const st=await lstat(target);check(st.isFile()&&!st.isSymbolicLink(),"existing archive not a regular file");
   const prior=run("unzip",["-Z1",target],dir).toString().trim().split("\n");
   check(prior.length===files.length&&prior.every(x=>Object.hasOwn(hashes,x)),"existing archive differs; refusing overwrite");
   run("unzip",["-tqq",target],dir);
   for(const f of files)check(sha(run("unzip",["-p",target,f],dir))===hashes[f],"existing archive differs; refusing overwrite");
  }
  console.log("Upload this ZIP:",target);return target;
 }finally{await rm(staging,{recursive:true,force:true});}
}
export function batchLabel(job,dir){return "ocp-"+job+"-"+basename(resolve(dir));}
