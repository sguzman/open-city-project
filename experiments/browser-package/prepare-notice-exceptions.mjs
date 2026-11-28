// Convert collected packaged provenance into exact upstream selection; never invent VCS data.
import {readFileSync,writeFileSync,existsSync,readdirSync} from "node:fs";
import {join} from "node:path";
const [out,baseline]=process.argv.slice(2);
if(!out||!baseline)throw Error("usage: prepare-notice-exceptions.mjs INVENTORY BASELINE_TSV");
const read=p=>readFileSync(p,"utf8").trim();
const json=p=>JSON.parse(read(p));
const missing=join(out,"no-root-text.txt");
const ids=existsSync(missing)?read(missing).split("\n").filter(Boolean):[];
const exceptions=[],unresolved=[];
function nested(dir,base=dir){
 if(!existsSync(dir))return [];
 return readdirSync(dir,{withFileTypes:true}).flatMap(e=>{const p=join(dir,e.name);return e.isDirectory()?nested(p,base):[p.slice(base.length+1)];}).sort();
}
for(const id of ids){
 if(!/^[a-zA-Z0-9_+.-]+$/.test(id)||id==="."||id==="..")throw Error("unsafe id");
 const dir=join(out,"exceptions",id),p=json(join(dir,"package.json")),v=join(dir,"vcs-info.json");
 const vcs=existsSync(v)?json(v):null;
 const row={id,name:p.name,version:p.version,license:p.license,repository:p.repository,nested:nested(join(dir,"nested")),vcs};
 if(!/^https:\/\/(github\.com|gitlab\.com)\//.test(p.repository??"")||!/^[a-f0-9]{40}$/.test(vcs?.git?.sha1??""))unresolved.push(row);
 else exceptions.push(row);
}
const prior=read(baseline).split("\n"),current=read(join(out,"inventory.tsv")).split("\n");
const delta={prior_count:prior.length,current_count:current.length,added:current.filter(x=>!prior.includes(x)),removed:prior.filter(x=>!current.includes(x)),root_text_exceptions:ids.length,upstream_candidates:exceptions.length,unresolved_provenance:unresolved.length};
writeFileSync(join(out,"integrated-exceptions.json"),JSON.stringify({source_revision:read(join(out,"source-revision.txt")),exceptions,unresolved},null,2)+"\n");
writeFileSync(join(out,"inventory-delta.json"),JSON.stringify(delta,null,2)+"\n");
console.log("OCP_INTEGRATED_NOTICE_DELTA",JSON.stringify(delta));
