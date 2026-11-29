// Deterministic rectilinear partition of the approved R01 ground, excluding executed A coverage.
import {readFileSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
function districtPartition(region,layout,a,m){
 const [W,H]=region.coordinate_system.extent;
 const area=b=>b[2]*b[3], end=b=>[b[0]+b[2],b[1]+b[3]], inside=(x,y,b)=>x>=b[0]&&x<b[0]+b[2]&&y>=b[1]&&y<b[1]+b[3];
 const intersects=(a,b)=>Math.min(a[0]+a[2],b[0]+b[2])>Math.max(a[0],b[0])&&Math.min(a[1]+a[3],b[1]+b[3])>Math.max(a[1],b[1]);
 const need=(v,msg)=>{if(!v)throw Error(msg)};
 const half=layout.corridors.reservation_width_m/2;
 const nodes=new Map(region.nodes.map(n=>[n.id,[n.x,n.y]]));
 function corridor(id,p,q){need(p&&q&&(p[0]===q[0]||p[1]===q[1]),"noncardinal "+id);return {id,bounds:p[0]===q[0]?[p[0]-half,Math.min(p[1],q[1]),2*half,Math.abs(p[1]-q[1])]:[Math.min(p[0],q[0]),p[1]-half,Math.abs(p[0]-q[0]),2*half]};}
 const roads=[...region.roads.map(e=>corridor(e.id,nodes.get(e.from),nodes.get(e.to))),...region.nodes.map(n=>({id:n.id,bounds:[n.x-half,n.y-half,2*half,2*half]})),...layout.ports.map(p=>corridor(p.id,nodes.get(p.node),p.end))];
 const preserved=[...a.zones.map(z=>z.bounds),...a.sections.map(s=>[78,s.start,34,s.length]),...a.intersection_reservations.map(x=>x.bounds),...a.tail_reservations.map(x=>x.bounds)];
 const shapes=[...region.zones.map(z=>z.bounds),...roads.map(r=>r.bounds),...region.parcels.map(p=>p.bounds),...preserved];
 for(const b of shapes)need(b.every(Number.isInteger)&&b[0]>=0&&b[1]>=0&&b[2]>0&&b[3]>0&&end(b)[0]<=W&&end(b)[1]<=H,"invalid rectangle");
 for(let i=0;i<preserved.length;i++)for(let j=i+1;j<preserved.length;j++)need(!intersects(preserved[i],preserved[j]),"overlapping A coverage");
 const xs=[...new Set([0,W,...shapes.flatMap(b=>[b[0],end(b)[0]])])].sort((a,b)=>a-b);
 const ys=[...new Set([0,H,...shapes.flatMap(b=>[b[1],end(b)[1]])])].sort((a,b)=>a-b);
 function classify(x,y){if(preserved.some(b=>inside(x,y,b)))return "preserved";const z=region.zones.find(z=>inside(x,y,z.bounds));if(z)return z.type;if(roads.some(r=>inside(x,y,r.bounds)))return "road";const p=region.parcels.find(p=>inside(x,y,p.bounds));return p?"parcel-"+p.id:"open-ground";}
 const tiles=[];let prev=new Map();let cells=0;
 for(let j=0;j<ys.length-1;j++){const y=ys[j],h=ys[j+1]-y;const runs=[];for(let i=0;i<xs.length-1;i++){const x=xs[i],w=xs[i+1]-x,k=classify(x+w/2,y+h/2);cells++;const last=runs[runs.length-1];if(last&&last.kind===k)last.bounds[2]+=w;else runs.push({kind:k,bounds:[x,y,w,h]});}const next=new Map();for(const t of runs){if(t.kind==="preserved")continue;const key=[t.kind,t.bounds[0],t.bounds[2]].join(":");const old=prev.get(key);if(old){old.bounds[3]+=h;next.set(key,old);}else{tiles.push(t);next.set(key,t);}}prev=next;}
 function verify(tiles){const seen=new Set();let added=0,pairs=0,roadCells=0;for(const t of tiles){need(!seen.has(t.id),"duplicate tile");seen.add(t.id);const b=t.bounds;need(b.every(Number.isInteger)&&b[0]>=0&&b[1]>=0&&b[2]>0&&b[3]>0&&end(b)[0]<=W&&end(b)[1]<=H,"invalid tile");need(!preserved.some(p=>intersects(p,b)),"A overlap");added+=area(b);}
 for(let i=0;i<tiles.length;i++)for(let j=i+1;j<tiles.length;j++){pairs++;need(!intersects(tiles[i].bounds,tiles[j].bounds),"tile overlap");}
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){const x=(xs[i]+xs[i+1])/2,y=(ys[j]+ys[j+1])/2;const matches=tiles.filter(t=>inside(x,y,t.bounds));const k=classify(x,y);need(k==="preserved"?matches.length===0:matches.length===1&&matches[0].kind===k,"cell coverage/classification");if(roads.some(r=>inside(x,y,r.bounds))){roadCells++;need(k==="road"||k==="preserved","road reservation lost");}}
 const preservedArea=preserved.reduce((s,b)=>s+area(b),0);need(added+preservedArea===W*H,"area conservation");
 for(const p of layout.ports){const [x,y]=p.end;const px=Math.max(.5,Math.min(W-.5,x)),py=Math.max(.5,Math.min(H-.5,y));need(classify(px,py)==="road","port missing");}
 for(const b of m.placeholder_masses){need(!preserved.some(p=>intersects(p,b.bounds)),"massing intersects A");const p=region.parcels.find(p=>p.id===b.parcel);need(p&&b.bounds[0]>=p.bounds[0]&&b.bounds[1]>=p.bounds[1]&&end(b.bounds)[0]<=end(p.bounds)[0]&&end(b.bounds)[1]<=end(p.bounds)[1],"mass outside parcel");for(const t of tiles.filter(t=>intersects(t.bounds,b.bounds)))need(t.kind==="parcel-"+b.parcel,"mass ground class");}
 return {tiles:tiles.length,pairs,cells,roadCells,preservedArea,addedArea:added,totalArea:W*H,roads:region.roads.length,intersections:region.nodes.length,ports:layout.ports.length,masses:m.placeholder_masses.length};
 }
 tiles.forEach((t,i)=>t.id="G"+String(i+1).padStart(3,"0"));
 const checks=verify(tiles);let negative=0;
 for(const mutate of [t=>t.pop(),t=>t.push({...t[0],id:"extra"}),t=>t[0].bounds=[0,66,1,1],t=>t[0].kind="wrong",t=>t[0].bounds[2]+=1,t=>t[1].id=t[0].id]){const t=JSON.parse(JSON.stringify(tiles));mutate(t);try{verify(t)}catch{negative++;}}
 need(negative===6,"negative cases accepted");
 return {tiles,checks:{...checks,negative}};
}
const root="spec/world/regions/R01/";
const load=name=>JSON.parse(readFileSync(root+name+".json","utf8"));
const result=districtPartition(load("region"),load("layout-review-v1"),load("coastal-frontage-a"),load("district-b-massing"));
const frozen=load("district-b-ground");
if(JSON.stringify(result.tiles)!==JSON.stringify(frozen.tiles)||JSON.stringify(result.checks)!==JSON.stringify(frozen.checks))throw Error("frozen partition drift");
console.log("OCP_DISTRICT_PARTITION "+JSON.stringify(result.checks));
