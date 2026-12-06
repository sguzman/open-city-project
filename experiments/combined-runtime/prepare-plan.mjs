// Generate a staged scene from the persisted approved-scope plan.
import {readFileSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
const out=process.argv[2];if(!out)throw Error("output path required");
for(const t of ["r01-layout-review-study","r01-coastal-frontage-study","r01-district-b-massing-study","r01-district-b-ground-study","r01-weather-study-v0"]){
 execFileSync(process.execPath,["tests/"+t+".mjs"],{stdio:"inherit"});
}
const p=JSON.parse(readFileSync("spec/world/regions/R01/coastal-frontage-a.json","utf8"));
const surfaces=[...p.zones,{id:"ocean",bounds:p.ocean_preview.bounds},...p.intersection_reservations.map((r,i)=>({id:"intersection-"+i,bounds:r.bounds})),...p.tail_reservations.map((r,i)=>({id:"tail-"+i,bounds:r.bounds}))];
const ground=JSON.parse(readFileSync("spec/world/regions/R01/district-b-ground.json","utf8"));
const massing=JSON.parse(readFileSync("spec/world/regions/R01/district-b-massing.json","utf8"));
const residential=JSON.parse(readFileSync("spec/assets/families/A08/residential/parameters.json","utf8")).placements;
// Preserve the historical four-instance family fixture; extend only this combined scene.
const b12=massing.placeholder_masses.find(b=>b.id==="B12");
if(!b12||b12.parcel!=="P06"||b12.kind!=="apartment-placeholder"||b12.bounds.join(",")!=="235,248,17,32"||b12.height!==8)throw Error("B12 reservation changed");
residential.push({mass:"B12",variant:"A08.residential.03",center:[243.5,264],front:"west"});
const replaced=new Set(residential.map(x=>x.mass));if(replaced.size!==5||!["B03","B04","B10","B11","B12"].every(id=>replaced.has(id)))throw Error("unexpected residential scope");
const boxes=[...ground.tiles.map(t=>({...t,height:0.04})),{id:"ocean-north",kind:"ocean",bounds:[-96,0,96,66],height:0.04},{id:"ocean-south",kind:"ocean",bounds:[-96,312,96,28],height:0.04},...massing.placeholder_masses.filter(b=>!replaced.has(b.id))];
const reports=JSON.parse(readFileSync("spec/assets/families/A08/residential/component-report.json","utf8"));
const rows=["OCP-DISTRICT-B",
 ...boxes.map(b=>["box",b.id,b.kind,b.bounds[0],b.bounds[1]-66,b.bounds[2],b.bounds[3],b.height]),
 ...p.strips.map(s=>["strip",s.id,s.x_min,s.x_max]),
 ...p.sections.map(s=>["section",s.id,s.start-66,s.start-66+s.length]),
 ...surfaces.map(s=>["surface",s.id,s.bounds[0],s.bounds[1]-66,s.bounds[2],s.bounds[3]]),
 ...residential.map(i=>{const b=massing.placeholder_masses.find(b=>b.id===i.mass);if(!b)throw Error("missing mass");return ["residential",i.mass,i.variant==="A08.residential.01"?"bungalow":"apartment",i.center[0],i.center[1]-66,i.front==="east"?90:270,b.bounds[0],b.bounds[1]-66,b.bounds[2],b.bounds[3],b.height]}),
 ...residential.flatMap(i=>{const report=reports.find(r=>r.id===i.variant);if(!report)throw Error("missing component report");return [...report.anchors.map(a=>["anchor",i.mass,a.id,...a.position,...a.normal]),...report.proxies.map(p=>["proxy",i.mass,p.id,...p.min,...p.max])]}),
 ...p.instances.map(i=>["asset",i.id,i.asset,i.x,i.y-66,i.heading_deg,i.section])];
writeFileSync(out,rows.map(r=>Array.isArray(r)?r.join("\t"):r).join("\n")+"\n");

const weather=JSON.parse(readFileSync("spec/world/regions/R01/weather-study-v0.json","utf8"));
const fields=["sun_elevation_deg","sun_azimuth_deg","cloud_cover","wind_east_mps","wind_south_mps","fog_extinction_per_m","precip_mm_h","wetness"];
writeFileSync(out+".weather",["OCP-WEATHER-V0",...weather.states.map(w=>[w.id,...fields.map(k=>w[k])].join("\t"))].join("\n")+"\n");

writeFileSync(out+".transitions",weather.transitions.map(t=>t.duration_s).join("\n")+"\n");

const cloud=JSON.parse(readFileSync("spec/world/regions/R01/cloud-layer-study-v1.json","utf8"));
writeFileSync(out+".clouds",cloud.layers.map(l=>[l.altitude_m,l.extent_m].join("\t")).join("\n")+"\n");

const audio=JSON.parse(readFileSync("spec/world/regions/R01/audio-zone-study-v0.json","utf8"));
const region=JSON.parse(readFileSync("spec/world/regions/R01/region.json","utf8"));
const audioRows=["OCP-AUDIO-ZONES-V0",...audio.cues.map(c=>{const z=region.zones.find(z=>z.id===c.zone);if(!z)throw Error("missing audio zone");return ["zone",c.id,z.bounds[0],z.bounds[1],z.bounds[2],z.bounds[3],c.max_gain,c.fade_m,c.id==="SND-002"?1:0].join("\t")}),...audio.fixtures.map(f=>["listener",f.id,f.x,f.y].join("\t"))];
writeFileSync(out+".audio",audioRows.join("\n")+"\n");
