// Bounded profile integrity, not a check of external source truth or production geometry.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const dir="campaigns/C14-neighborhood-fidelity/";
const root="spec/world/regions/R01/";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const profile=read(dir+"r01-profile-v0.json"),base=read(dir+"r01-baseline.json"),region=read(root+"region.json"),layout=read(root+"layout-review-v1.json"),ground=read(root+"district-b-ground.json"),massing=read(root+"district-b-massing.json"),catalog=read("spec/assets/catalog.json");
const need=(x,m)=>{if(!x)throw Error(m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const unique=a=>new Set(a).size===a.length;
const sorted=a=>[...a].sort();
const blob=p=>{const b=readFileSync(p);return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")};
for(const [name,sha] of Object.entries(base.source_blobs))need(blob(root+name)===sha,"authored baseline blob changed "+name);
const types=new Map(catalog.families.flatMap(f=>f.branches.flatMap(b=>b.types)).map(t=>[t.id,t]));
function verify(p,b){
 need(p.id==="R01-C14-pilot"&&p.schema_version===1&&p.status==="research-draft","profile identity");
 need(p.boundary.kind==="fictional"&&eq(p.boundary.extent_m,[300,340])&&eq(p.boundary.extent_m,layout.extent)&&eq(b.extent_m,region.coordinate_system.extent)&&eq(p.boundary.extent_m,b.extent_m),"footprint drift");
 need(p.era==="alternate 2026"&&b.external_geometry_ingested===false,"fictional baseline");
 const added=ground.tiles.reduce((s,t)=>s+t.bounds[2]*t.bounds[3],0);
 need(added===b.increment_b_area_m2&&ground.checks.preservedArea===b.preserved_increment_a_area_m2&&added+b.preserved_increment_a_area_m2===b.ground_area_m2&&b.ground_area_m2===102000,"area accounting");
 need(b.road_nodes===region.nodes.length&&b.roads===region.roads.length&&b.ports===region.expansion_ports.length&&b.places===region.places.length&&b.increment_b_ground_tiles===ground.tiles.length&&b.placeholder_masses===massing.placeholder_masses.length,"inventory counts");
 const parcels=region.parcels.map(x=>({id:x.id,use:x.use,program:region.places.filter(y=>y.container===x.id).map(y=>y.kind),area_m2:x.bounds[2]*x.bounds[3],masses:massing.placeholder_masses.filter(y=>y.parcel===x.id).map(y=>y.id)}));
 need(eq(b.parcels,parcels)&&eq(b.zones,region.zones.map(z=>({id:z.id,type:z.type,area_m2:z.bounds[2]*z.bounds[3]}))),"inventory mapping");
 const keys=[...region.parcels,...region.zones].map(x=>x.id);
 need(eq(sorted(Object.keys(p.parcel_and_zone_profiles)),sorted(keys)),"profile coverage");
 need(p.sources.length===4&&unique(p.sources.map(x=>x.id))&&p.sources.every(x=>/^R01-R\d\d$/.test(x.id)&&new URL(x.url).protocol==="https:"&&x.access&&x.observation&&x.rights==="reference facts only; no external media or dataset ingestion"),"source record");
 const reps=p.representatives.map(x=>x.id);
 need(reps.length===6&&unique(reps)&&p.representatives.every(x=>types.get(x.id)?.label===x.label&&x.stage==="unscoped"),"candidate inventory");
 const used=[];
 for(const v of Object.values(p.parcel_and_zone_profiles)){
  need(v.role&&v.design&&Array.isArray(v.candidate)&&Array.isArray(v.reuse)&&unique([...v.candidate,...v.reuse]),"profile row");
  need(v.candidate.every(id=>reps.includes(id))&&v.reuse.every(id=>types.has(id)&&!reps.includes(id)),"asset reference");
  used.push(...v.candidate);
 }
 need(eq(sorted(new Set(used)),sorted(reps)),"unused candidate");
 need(p.unknowns.length>=7&&p.exclusions.includes("production mesh approval")&&p.exclusions.includes("population behavior inference"),"scope boundary");
 return {profiles:keys.length,sources:p.sources.length,candidates:reps.length,baseline_blobs:Object.keys(b.source_blobs).length,area_m2:b.ground_area_m2};
}
const result=verify(profile,base);
const mutations=[
 p=>p.boundary.extent_m[0]++,p=>delete p.parcel_and_zone_profiles.P02,p=>p.sources[1].id=p.sources[0].id,p=>p.sources[0].rights="cleared",p=>p.parcel_and_zone_profiles.P02.candidate.push("missing"),p=>p.representatives[0].label="wrong",p=>p.representatives.pop(),(p,b)=>b.increment_b_area_m2++,p=>p.exclusions.pop()
];
for(const mutate of mutations){const p=structuredClone(profile),b=structuredClone(base);mutate(p,b);let rejected=false;try{verify(p,b)}catch{rejected=true}need(rejected,"negative fixture accepted")}
console.log("OCP_R01_PROFILE_VERIFIED "+JSON.stringify({...result,negative_tests:mutations.length}));
