// Bounded analytical street-block draft; no production approval or renderer.
import {readFileSync} from "node:fs";
const [draftPath="spec/world/regions/R01/street-block-v0.json",regionPath="spec/world/regions/R01/region.json"]=process.argv.slice(2);
const d=JSON.parse(readFileSync(draftPath,"utf8")),r=JSON.parse(readFileSync(regionPath,"utf8"));
const require=(v,m)=>{if(!v)throw Error(m)};
const eps=1e-8;
const eq=(a,b)=>Math.abs(a-b)<eps;
const fits=(a,b)=>a[0]>=b[0]-eps&&a[1]>=b[1]-eps&&a[2]<=b[2]+eps&&a[3]<=b[3]+eps;
const overlap=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>eps&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>eps;
const footprint=(i,b)=>{
 const t=i.heading_deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
 const p=[[b[0],b[1]],[b[0],b[3]],[b[2],b[1]],[b[2],b[3]]].map(([x,z])=>[i.x+c*x+s*z,i.y-s*x+c*z]);
 return [Math.min(...p.map(p=>p[0])),Math.min(...p.map(p=>p[1])),Math.max(...p.map(p=>p[0])),Math.max(...p.map(p=>p[1]))];
};
// Nominal archived envelopes, from G2 specification and G3 interface records.
// Palm is stem footprint only; overhead canopy clearance is explicitly deferred.
const local={sidewalk:[-.9,0,.9,6],storefront:[-3,-8,3,0],bench:[-.85,-.45,.85,.27],palm:[-.32,-.32,.32,.32],sedan:[-.91,-2.4,.91,2.4]};
export function verify(d,r){
 require(d.status==="proposal-only"&&d.parent_region===r.id,"not draft");
 require(d.bounds.join(",")==="78,90,34,48","unexpected bounded scope");
 const edge=r.roads.find(x=>x.id===d.street_edge),p=r.parcels.find(x=>x.id===d.parcel);
 require(edge&&p&&edge.from==="N01"&&edge.to==="N04","parent edge/parcel mismatch");
 const n=edge&&r.nodes.find(x=>x.id===edge.from),m=edge&&r.nodes.find(x=>x.id===edge.to);
 require(n.x===92&&m.x===92&&n.y===78&&m.y===150,"parent alignment");
 require(d.reserve_intersections.length===2&&d.reserve_intersections[0].y_min===78&&d.reserve_intersections[0].y_max===90&&d.reserve_intersections[1].y_min===138&&d.reserve_intersections[1].y_max===150,"intersection reservations");
 const strips=d.strips;
 require(strips.length===9&&eq(strips[0].x_min,78)&&eq(strips.at(-1).x_max,104),"strip extent");
 for(let i=0;i<strips.length;i++){require(strips[i].x_max>strips[i].x_min,"invalid strip");if(i)require(eq(strips[i-1].x_max,strips[i].x_min),"strip gap/overlap")}
 const strip=id=>{const s=strips.find(s=>s.id===id);require(s,"missing strip "+id);return[s.x_min,90,s.x_max,138]};
 require(eq((strip("travel")[0]+strip("travel")[2])/2,92)&&eq(strip("travel")[2]-strip("travel")[0],7),"travel width/center");
 const unique=new Set(),groups={},all=[];
 for(const i of d.instances){
  require(!unique.has(i.id)&&Object.hasOwn(local,i.asset)&&[0,90,180,270].includes(i.heading_deg)&&[i.x,i.y].every(Number.isFinite),"invalid instance");
  unique.add(i.id);const b=footprint(i,local[i.asset]);const side=i.x<92?"west":"east";
  const parent=i.asset==="storefront"?[p.bounds[0],p.bounds[1],p.bounds[0]+p.bounds[2],p.bounds[1]+p.bounds[3]]:strip(side+"-"+(i.asset==="sidewalk"?"walk":i.asset==="sedan"?"parking":"furnishing"));
  require(fits(b,parent)&&fits(b,[78,90,112,138]),"out of allocated bounds: "+i.id);
  if(i.asset==="storefront")require(i.heading_deg===270&&eq(i.x,104)&&eq(b[0],104),"frontage orientation");
  (groups[i.asset]??=[]).push({i,b});all.push({i,b});
 }
 const counts=Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.length]));
 require(Object.entries({sidewalk:16,storefront:4,bench:2,palm:4,sedan:4}).every(([k,v])=>counts[k]===v),"instance count");
 for(const side of ["west","east"]){
  const a=groups.sidewalk.filter(({i})=>i.id.startsWith("walk-"+side)).sort((a,b)=>a.b[1]-b.b[1]);
  require(a.length===8&&eq(a[0].b[1],90)&&eq(a.at(-1).b[3],138),"walk extent");
  for(let j=0;j<a.length;j++){const {i,b}=a[j];require(i.heading_deg===(side==="west"?0:180),"downhill orientation");require(eq(b[2]-b[0],1.8)&&eq(b[3]-b[1],6),"walk dimensions");if(j)require(eq(a[j-1].b[3],b[1]),"walk seam")}
 }
 let pairs=0;for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){pairs++;require(!overlap(all[i].b,all[j].b),"footprint overlap "+all[i].i.id+" "+all[j].i.id)}
 return {instances:all.length,counts,pairs,sidewalk_seams:14,sidewalk_length_m:96,triangles:counts.sidewalk*36+counts.storefront*432+counts.bench*216+counts.palm*19136+counts.sedan*4596,limitations:["flat-plan footprint only","palm canopy excluded","no crossing geometry","no runtime placement or visual acceptance"]};
}
const result=verify(d,r);
let negatives=0;
for(const mutate of [a=>a.instances[1].y+=.1,a=>a.instances.find(i=>i.asset==="sedan").x=92,a=>a.instances.find(i=>i.asset==="storefront").heading_deg=90,a=>a.instances.push({...a.instances[0]}),a=>a.strips[1].x_min+=.1]){
 const a=JSON.parse(JSON.stringify(d));mutate(a);let rejected=false;try{verify(a,r)}catch{rejected=true}require(rejected,"invalid draft accepted");negatives++;
}
console.log(JSON.stringify({...result,negative_tests:negatives},null,2));
