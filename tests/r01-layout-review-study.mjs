// Analytical R01 planning review; not geometry or navigation verification.
import {readFileSync} from "node:fs";
const root="spec/world/regions/R01/";
const load=n=>JSON.parse(readFileSync(root+n,"utf8"));
const region=load("region.json"),proposal=load("layout-review-v1.json"),block=load("street-block-v0.json");
const need=(v,m)=>{if(!v)throw Error(m)};
const box=([x,y,w,h])=>[x,y,x+w,y+h];
const overlap=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>1e-8&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>1e-8;
const inside=(a,b)=>a[0]>=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]<=b[3];
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function verify(r,p,b){
 need(p.status==="review-proposal"&&eq(p.extent,r.coordinate_system.extent),"review extent");
 const [W,H]=p.extent,extent=[0,0,W,H];
 const half=p.corridors.reservation_width_m/2;
 need(half===12&&p.intersections.reservation_half_extent_m===half,"intersection reservation");
 for(const k of ["coastal_local","local","collector"]){
  const s=p.corridors[k];need(Object.values(s).every(v=>Number.isFinite(v)&&v>0),"profile dimension");
  need(Math.abs(s.travel+2*(s.parking_each+s.furnishing_each+s.walk_each)+s.remainder_buffer-2*half)<1e-8,"profile width");
 }
 need(eq(p.coast.beach,r.zones.find(z=>z.id==="Z01").bounds)&&eq(p.coast.promenade,r.zones.find(z=>z.id==="Z02").bounds),"coast drift");
 need(eq(p.parcel_program,r.parcels.map(({id,use,label,bounds})=>({id,use,label,bounds}))),"parcel drift");
 const nodes=new Map(r.nodes.map(n=>[n.id,[n.x,n.y]]));
 need(nodes.size===12&&nodes.size===r.nodes.length,"nodes");
 const occupied=[...r.parcels,...r.zones].map(a=>({id:a.id,b:box(a.bounds)}));
 for(let i=0;i<occupied.length;i++){need(inside(occupied[i].b,extent),"area outside region");for(let j=i+1;j<occupied.length;j++)need(!overlap(occupied[i].b,occupied[j].b),"area overlap")}
 const links=[],ids=new Set(),adj=new Map([...nodes.keys()].map(k=>[k,[]]));
 const add=(id,from,to,a,c,kind)=>{
  need(!ids.has(id)&&a&&c&&(a[0]===c[0])!==(a[1]===c[1]),"bad segment "+id);ids.add(id);
  const vertical=a[0]===c[0];
  const bb=vertical?[a[0]-half,Math.max(0,Math.min(a[1],c[1])-half),a[0]+half,Math.min(H,Math.max(a[1],c[1])+half)]:[Math.max(0,Math.min(a[0],c[0])-half),a[1]-half,Math.min(W,Math.max(a[0],c[0])+half),a[1]+half];
  need(inside(bb,extent),"road extent");for(const o of occupied)need(!overlap(bb,o.b),"road intersects "+o.id);
  links.push({id,from,to,bb,length:Math.abs(a[0]-c[0])+Math.abs(a[1]-c[1]),kind});
 };
 for(const e of r.roads){need(nodes.has(e.from)&&nodes.has(e.to)&&Object.hasOwn(p.corridors,e.kind),"bad road");add(e.id,e.from,e.to,nodes.get(e.from),nodes.get(e.to),e.kind);adj.get(e.from).push(e.to);adj.get(e.to).push(e.from)}
 const seen=new Set(),queue=[r.nodes[0].id];while(queue.length){const n=queue.pop();if(seen.has(n))continue;seen.add(n);queue.push(...adj.get(n))}
 need(seen.size===nodes.size&&r.roads.length===17,"disconnected road graph");
 need(p.ports.length===r.expansion_ports.length,"port count");
 for(const port of p.ports){const original=r.expansion_ports.find(e=>e.id===port.id);need(original&&original.node===port.node,"port identity");const a=nodes.get(port.node),c=port.end;need(eq(c,original.direction==="north"?[a[0],0]:original.direction==="east"?[W,a[1]]:[a[0],H]),"port boundary");add(port.id,port.node,port.id,a,c,"port")}
 for(let i=0;i<links.length;i++)for(let j=i+1;j<links.length;j++){const a=links[i],c=links[j];if(overlap(a.bb,c.bb))need([a.from,a.to].some(n=>n===c.from||n===c.to),"unconnected corridor overlap")}
 const placeIds=new Set(r.places.map(x=>x.id));need(placeIds.size===r.places.length&&r.places.every(x=>occupied.some(o=>o.id===x.container)),"place container");
 need(eq(b.bounds,[78,90,34,48])&&b.street_edge==="RD01"&&b.parcel==="P01","approved block changed");
 need(inside(box(b.bounds),extent),"block bounds");const road=links.find(l=>l.id===b.street_edge);const parcel=occupied.find(o=>o.id===b.parcel);
 need(road.bb[0]===80&&road.bb[2]===104&&parcel.b[0]===104&&p.coast.promenade[0]+p.coast.promenade[2]===78,"block interface");
 const strips=b.strips;need(strips[0].x_min===78&&strips.at(-1).x_max===104,"block buffer interface");
 for(const [id,width] of [["travel",7],["west-parking",2.4],["east-parking",2.4],["west-furnishing",1.5],["east-furnishing",1.5],["west-walk",1.8],["east-walk",1.8]]){const s=strips.find(s=>s.id===id);need(s&&Math.abs(s.x_max-s.x_min-width)<1e-8,"approved block profile changed")}
 return {extent_m:p.extent,area_m2:W*H,parcels:r.parcels.length,zones:r.zones.length,nodes:seen.size,roads:r.roads.length,ports:p.ports.length,places:r.places.length,road_centerline_m:links.filter(l=>l.kind!=="port").reduce((a,l)=>a+l.length,0),port_centerline_m:links.filter(l=>l.kind==="port").reduce((a,l)=>a+l.length,0),corridor_pairs:links.length*(links.length-1)/2,area_pairs:occupied.length*(occupied.length-1)/2,road_area_checks:links.length*occupied.length};
}
const result=verify(region,proposal,block);
let negatives=0;
for(const mutate of [(r,p)=>p.corridors.local.travel+=1,(r,p)=>p.ports[0].end[1]=1,(r,p)=>r.roads.pop(),(r,p)=>{r.parcels[0].bounds[0]=100;p.parcel_program[0].bounds[0]=100},(r,p)=>r.places[0].container="missing",(r,p,b)=>b.bounds[0]=79]){
 const [r,p,b]=[region,proposal,block].map(x=>JSON.parse(JSON.stringify(x)));mutate(r,p,b);let rejected=false;try{verify(r,p,b)}catch{rejected=true}need(rejected,"bad candidate accepted");negatives++;
}
console.log(JSON.stringify({...result,negative_tests:negatives},null,2));
