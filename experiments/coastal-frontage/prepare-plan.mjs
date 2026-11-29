// Generate a staged scene from the persisted approved-scope plan.
import {readFileSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
const out=process.argv[2];if(!out)throw Error("output path required");
for(const t of ["r01-layout-review-study","r01-coastal-frontage-study"]){
 execFileSync(process.execPath,["tests/"+t+".mjs"],{stdio:"inherit"});
}
const p=JSON.parse(readFileSync("spec/world/regions/R01/coastal-frontage-a.json","utf8"));
const surfaces=[...p.zones,{id:"ocean",bounds:p.ocean_preview.bounds},...p.intersection_reservations.map((r,i)=>({id:"intersection-"+i,bounds:r.bounds})),...p.tail_reservations.map((r,i)=>({id:"tail-"+i,bounds:r.bounds}))];
const rows=["OCP-COASTAL-FRONTAGE-A",
 ...p.strips.map(s=>["strip",s.id,s.x_min,s.x_max]),
 ...p.sections.map(s=>["section",s.id,s.start-66,s.start-66+s.length]),
 ...surfaces.map(s=>["surface",s.id,s.bounds[0],s.bounds[1]-66,s.bounds[2],s.bounds[3]]),
 ...p.instances.map(i=>["asset",i.id,i.asset,i.x,i.y-66,i.heading_deg,i.section])];
writeFileSync(out,rows.map(r=>Array.isArray(r)?r.join("\t"):r).join("\n")+"\n");
