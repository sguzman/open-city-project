// Validate the approved district's first coastal increment, not production geometry.
import {readFileSync} from "node:fs";
const read=name=>JSON.parse(readFileSync("spec/world/regions/R01/"+name,"utf8"));
const a=read("coastal-frontage-a.json"),b=read("street-block-v0.json"),r=read("region.json");
const need=(v,m)=>{if(!v)throw Error(m)};
const eps=1e-7,near=(x,y)=>Math.abs(x-y)<eps;
const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const inside=(a,b)=>a[0]>=b[0]-eps&&a[1]>=b[1]-eps&&a[2]<=b[2]+eps&&a[3]<=b[3]+eps;
const box=([x,y,w,h])=>[x,y,x+w,y+h];
const overlap=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>eps&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>eps;
const local={sidewalk:[-.9,0,.9,6],storefront:[-3,-8,3,0],bench:[-.85,-.45,.85,.27],palm:[-.32,-.32,.32,.32],sedan:[-.91,-2.4,.91,2.4]};
function footprint(i){const l=local[i.asset];need(l&&[0,90,180,270].includes(i.heading_deg)&&[i.x,i.y].every(Number.isFinite),"instance type/pose");const t=i.heading_deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);const p=[[l[0],l[1]],[l[0],l[3]],[l[2],l[1]],[l[2],l[3]]].map(([x,z])=>[i.x+c*x+s*z,i.y-s*x+c*z]);return [Math.min(...p.map(p=>p[0])),Math.min(...p.map(p=>p[1])),Math.max(...p.map(p=>p[0])),Math.max(...p.map(p=>p[1]))]}
function verify(a,b,r){
 need(eq(a.bounds,[0,66,112,246])&&a.ocean_preview.playable===false&&eq(a.ocean_preview.bounds,[-96,66,96,246]),"coastal bounds");
 need(eq(a.zones.map(z=>z.bounds),[[0,66,49,246],[49,66,29,246]])&&eq(a.strips,b.strips),"zone/strip drift");
 need(eq(a.instances.filter(i=>i.section==="V0").map(({section,...i})=>i),b.instances),"V0 placement drift");
 need(a.sections.length===3,"section count");
 const sections=new Map(a.sections.map(s=>[s.id,s]));need(sections.size===3,"section ids");
 const nodes=new Map(r.nodes.map(n=>[n.id,n]));
 const spans=[];
 for(const s of a.sections){const e=r.roads.find(e=>e.id===s.edge),p=r.parcels.find(p=>p.id===s.parcel);need(e&&p&&e.kind==="coastal_local","section parent");const n=nodes.get(e.from),m=nodes.get(e.to);need(n.x===92&&m.x===92&&s.start>=n.y+12&&s.start+s.length<=m.y-12&&s.length%6===0,"section extent");need(p.bounds[0]===104&&s.start>=p.bounds[1]&&s.start+s.length<=p.bounds[1]+p.bounds[3],"parcel extent");spans.push([s.start,s.start+s.length]);}
 for(const q of [...a.intersection_reservations,...a.tail_reservations]){need(q.bounds[0]===78&&q.bounds[2]===26&&q.bounds[3]>0,"reserve extent");spans.push([q.bounds[1],q.bounds[1]+q.bounds[3]]);}
 spans.sort((a,b)=>a[0]-b[0]);need(spans[0][0]===66&&spans.at(-1)[1]===312,"road reservation span");for(let k=1;k<spans.length;k++)need(near(spans[k-1][1],spans[k][0]),"road gap/overlap");
 const ids=new Set(),all=[],counts={};
 for(const i of a.instances){need(!ids.has(i.id)&&sections.has(i.section),"instance identity");ids.add(i.id);const s=sections.get(i.section),f=footprint(i);const side=i.x<92?"west":"east";const band=a.strips.find(s=>s.id===side+"-"+(i.asset==="sidewalk"?"walk":i.asset==="sedan"?"parking":"furnishing"));const target=i.asset==="storefront"?[104,s.start,112,s.start+s.length]:[band.x_min,s.start,band.x_max,s.start+s.length];need(inside(f,target),"out of strip "+i.id);if(i.asset==="storefront")need(i.heading_deg===270&&i.x===104,"storefront facing");all.push({i,f});counts[i.asset]=(counts[i.asset]||0)+1;}
 let seams=0,walkLength=0;
 for(const s of a.sections)for(const side of ["west","east"]){const w=all.filter(({i})=>i.section===s.id&&i.asset==="sidewalk"&&(i.x<92?"west":"east")===side).sort((a,b)=>a.f[1]-b.f[1]);need(w.length===s.length/6&&near(w[0].f[1],s.start)&&near(w.at(-1).f[3],s.start+s.length),"sidewalk extent");for(let k=0;k<w.length;k++){need(w[k].i.heading_deg===(side==="west"?0:180),"sidewalk facing");if(k){need(near(w[k-1].f[3],w[k].f[1]),"sidewalk seam");seams++;}walkLength+=6;}}
 let pairs=0;for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){pairs++;need(!overlap(all[i].f,all[j].f),"footprint overlap "+all[i].i.id+" "+all[j].i.id);}
 need(all.length===90&&counts.sidewalk===48&&counts.storefront===12&&counts.bench===6&&counts.palm===12&&counts.sedan===12,"counts");
 return {instances:all.length,counts,pairs,seams,walkLength,triangles:counts.sidewalk*36+counts.storefront*432+counts.bench*216+counts.palm*19136+counts.sedan*4596,coastal_extent_m:[112,246],road_reservation_m:246};
}
const result=verify(a,b,r);
let negatives=0;
for(const mutate of [x=>x.instances[0].x+=.1,x=>x.instances.find(i=>i.section==="V1"&&i.asset==="sedan").x=92,x=>x.sections[1].length=60,x=>x.tail_reservations[0].bounds[3]=1,x=>x.instances.push({...x.instances.at(-1)}),x=>x.ocean_preview.playable=true]){
 const x=JSON.parse(JSON.stringify(a));mutate(x);let rejected=false;try{verify(x,b,r)}catch{rejected=true}need(rejected,"bad candidate accepted");negatives++;
}
console.log(JSON.stringify({...result,negative_tests:negatives},null,2));
