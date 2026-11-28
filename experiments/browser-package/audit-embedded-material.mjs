// Conservative source inventory, not proof of actual linkage or clearance.
import {readFileSync,writeFileSync,readdirSync,mkdirSync,copyFileSync,statSync} from "node:fs";
import {join,dirname,relative,resolve,basename} from "node:path";
import {createHash} from "node:crypto";
const [inventory,outArg]=process.argv.slice(2);
if(!inventory||!outArg)throw Error("usage: audit-embedded-material.mjs INVENTORY OUTPUT");
const out=resolve(outArg);mkdirSync(out,{recursive:true});
const metadata=JSON.parse(readFileSync(join(inventory,"metadata.json"),"utf8"));
const ids=new Set(metadata.resolve.nodes.map(x=>x.id));
const pkgs=metadata.packages.filter(x=>ids.has(x.id)).sort((a,b)=>a.name.localeCompare(b.name)||a.version.localeCompare(b.version));
const resources=[],nested=[],sites=[],headers=[],skipped=[],packageRows=[];
const hash=b=>createHash("sha256").update(b).digest("hex");
const legal=/^(license|licence|copying|notice|copyright|unlicense|ofl)([-_. ].*|s)?$/i;
const resource=/\.(ttf|otf|ttc|woff2?|wgsl|glsl|vert|frag|spv|hlsl|metal|glb|gltf|png|jpe?g|webp|dds|ktx2?|ico|svg|wav|ogg|mp3|flac|bin|dat)$/i;
const vendor=/(^|\/)(vendor|vendored|third[_-]?party|external|bundled)(\/|$)/i;
const source=/\.(rs|c|cc|cpp|h|hpp|js|mjs|wgsl|glsl|vert|frag|toml|md|txt)$/i;
const inclusion=/\b(include_bytes|include_str|include|embedded_asset|load_internal_asset|load_internal_binary_asset|load_shader_library|include_spirv)\s*!/;
const attribution=/SPDX-License-Identifier|SPDX-FileCopyrightText|copyright\s*(?:\(c\)|©|\d{4})|licensed under|license notice/i;
function walk(dir,fn){
 for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
  const p=join(dir,e.name);
  if(e.isSymbolicLink()){skipped.push({path:p,reason:"symlink"});continue;}
  if(e.isDirectory()){if(![".git","target","node_modules"].includes(e.name))walk(p,fn);}
  else if(e.isFile())fn(p);
 }
}
for(const pkg of pkgs){
 const root=dirname(pkg.manifest_path),id=pkg.name+"-"+pkg.version;
 if(!/^[a-zA-Z0-9_+.-]+$/.test(id))throw Error("unsafe package id");
 let fileCount=0;
 walk(root,p=>{
  const path=relative(root,p).split("\\").join("/");fileCount++;
  const size=statSync(p).size;
  if(legal.test(basename(p))&&path.includes("/")){
   const b=readFileSync(p);const dest=join(out,"nested-texts",id,path);
   mkdirSync(dirname(dest),{recursive:true});copyFileSync(p,dest);
   nested.push({id,path,bytes:size,sha256:hash(b)});
  }
  if(resource.test(path)||vendor.test(path)){
   const b=readFileSync(p);
   resources.push({id,path,bytes:size,sha256:hash(b),kind:resource.test(path)?"resource-extension":"vendor-path"});
  }
  if(!source.test(path))return;
  if(size>4*1024*1024){skipped.push({id,path,reason:"source exceeds 4 MiB scan cap",bytes:size});return;}
  const lines=readFileSync(p,"utf8").split(/\r?\n/);
  for(let i=0;i<lines.length;i++){
   if(inclusion.test(lines[i]))sites.push({id,path,line:i+1,excerpt:lines[i].trim().slice(0,500)});
   if(attribution.test(lines[i]))headers.push({id,path,line:i+1,excerpt:lines[i].trim().slice(0,500)});
  }
 });
 packageRows.push({id,license:pkg.license,license_file:pkg.license_file,source:pkg.source,files:fileCount});
}
const write=(name,x)=>writeFileSync(join(out,name+".json"),JSON.stringify(x,null,2)+"\n");
write("packages",packageRows);write("resource-candidates",resources);write("nested-legal-files",nested);write("inclusion-sites",sites);write("attribution-candidates",headers);write("skipped",skipped);
const summary={packages:packageRows.length,files:packageRows.reduce((a,x)=>a+x.files,0),resource_candidates:resources.length,nested_legal_files:nested.length,inclusion_sites:sites.length,attribution_candidates:headers.length,skipped:skipped.length};
write("summary",summary);console.log("OCP_EMBEDDED_MATERIAL_AUDIT",JSON.stringify(summary));
