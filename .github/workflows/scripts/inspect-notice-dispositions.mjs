// Bounded source inspection. A missing byte match is not proof of non-inclusion.
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from "node:fs";
import {join,relative} from "node:path";
import {createHash} from "node:crypto";
const root=process.argv[2];if(!root)throw Error("missing working directory");
const src=join(root,"sources"),out=join(root,"results");
mkdirSync(out,{recursive:true});
const read=p=>readFileSync(p,"utf8");
const sha=b=>createHash("sha256").update(b).digest("hex");
const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(p,e.name)):e.isFile()?[join(p,e.name)]:[]);
const write=(name,x)=>writeFileSync(join(out,name),JSON.stringify(x,null,2)+"\n");
const ids=read(join(root,"source-pins.tsv")).trim().split("\n").map(l=>l.split(/\s+/).slice(0,2).join("-"));
const sourceFiles=ids.flatMap(id=>walk(join(src,id)).map(p=>({id,path:relative(join(src,id),p),p})));
const mikkt=sourceFiles.filter(x=>x.id==="bevy_mikktspace-1.0.0"&&x.path.endsWith(".rs"));
const notices=[];
for(const x of mikkt){
 const s=read(x.p);
 const start=s.indexOf("Copyright (C) 2011 by Morten S. Mikkelsen");
 if(start<0)continue;
 const lines=s.slice(s.lastIndexOf("\n",start)+1).split("\n");
 const header=[];
 for(const l of lines){
  if(!l.startsWith("//! >"))break;
  header.push(l.replace(/^\/\/! > ?/,""));
 }
 const t=header.join("\n")+"\n";
 if(!/origin of this software must not be misrepresented/i.test(t)||!/notice may not be removed or altered/i.test(t))throw Error("incomplete Zlib header "+x.path);
 notices.push({path:x.path,source_sha256:sha(readFileSync(x.p)),text_sha256:sha(t),text:t});
}
if(notices.length!==6)throw Error("unexpected number of Mikkelsen notices "+notices.length);
const distinct=[...new Set(notices.map(x=>x.text))];
for(let i=0;i<distinct.length;i++)writeFileSync(join(out,"Mikkelsen-Zlib-"+(i+1)+".txt"),distinct[i]);
write("mikktspace-notices.json",notices);
const packageFiles=walk(join(root,"package")).map(p=>({path:relative(join(root,"package"),p),bytes:readFileSync(p)}));
const candidates=JSON.parse(read(join(root,"review/lut-free-embedded/resource-candidates.json")));
const selected=candidates.filter(x=>["gilrs-0.11.2","petgraph-0.8.3","bitflags-2.13.2","uuid-1.29.3"].includes(x.id));
const resourceMatches=[];
for(const x of selected){
 const b=readFileSync(join(src,x.id,x.path));
 if(sha(b)!==x.sha256||b.length!==x.bytes)throw Error("source audit mismatch "+x.path);
 resourceMatches.push({...x,matches:packageFiles.flatMap(p=>{const offset=p.bytes.indexOf(b);return offset<0?[]:[{path:p.path,offset}];})});
}
const mapping=sourceFiles.filter(x=>x.id==="gilrs-0.11.2"&&/gamecontrollerdb\.txt$/i.test(x.path));
if(!mapping.length)throw Error("controller database missing");
for(const x of mapping){
 const b=readFileSync(x.p),lines=read(x.p).split(/\r?\n/).filter(l=>/^[0-9a-f]{32},/i.test(l));
 const wasm=packageFiles.find(p=>p.path==="smoke_bg.wasm").bytes;
 const matches=lines.filter(l=>wasm.includes(Buffer.from(l)));
 resourceMatches.push({id:x.id,path:x.path,bytes:b.length,sha256:sha(b),wholeMatches:packageFiles.flatMap(p=>{const offset=p.bytes.indexOf(b);return offset<0?[]:[{path:p.path,offset}];}),mappingLines:lines.length,exactWasmLineMatches:matches.length});
}
write("resource-matches.json",resourceMatches);
const sourceReview=sourceFiles.filter(x=>selected.some(y=>y.id===x.id&&y.path===x.path&&y.kind==="vendor-path")||(["gilrs-0.11.2","petgraph-0.8.3"].includes(x.id)&&/\.(rs|md|toml)$/.test(x.path))||(["constgebra-0.1.4","hexf-parse-0.2.1"].includes(x.id)&&/\.(rs|md|toml)$/.test(x.path))).map(x=>{
 const lines=read(x.p).split(/\r?\n/);
 return {id:x.id,path:x.path,sha256:sha(readFileSync(x.p)),lines:lines.flatMap((l,i)=>/gamecontrollerdb|graphosaurus|pridosaurus|include_bytes!|include_str!|copyright|license|SPDX|^use |^pub use |compiler_builtins|const_soft_float/i.test(l)?[{line:i+1,text:l.slice(0,600)}]:[])};
});
write("source-review.json",sourceReview);
for(const x of sourceReview.filter(x=>selected.some(y=>y.id===x.id&&y.path===x.path&&y.kind==="vendor-path")))console.log("OCP_EXTERNAL_MODULE",JSON.stringify(x));
for(const x of sourceReview.filter(x=>x.lines.some(l=>/gamecontrollerdb|graphosaurus|pridosaurus/i.test(l.text))))console.log("OCP_RESOURCE_REFERENCE",JSON.stringify(x));
for(const x of resourceMatches)console.log("OCP_RESOURCE_MATCH",JSON.stringify(x));
for(const t of distinct)console.log("OCP_ZLIB_NOTICE_BEGIN\n"+t+"OCP_ZLIB_NOTICE_END");
console.log("OCP_BOUNDED_NOTICE_INSPECTION",JSON.stringify({locked_crates:ids.length,mikkelsen_headers:notices.length,distinct_headers:distinct.length,resource_candidates:resourceMatches.length,source_review_files:sourceReview.length}));
