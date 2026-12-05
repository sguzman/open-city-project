// Analytical residential attachment frames; no runtime or GLB import.
import {readFileSync} from "node:fs";
function study(p,r){
 const eps=1e-8,need=(b,m)=>{if(!b)throw Error(m)},near=(a,b)=>Math.abs(a-b)<eps,eq=(a,b)=>a.length===b.length&&a.every((x,i)=>near(x,b[i])),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const inv=q=>[-q[0],-q[1],-q[2],q[3]],rot=(q,v)=>mul(mul(q,[...v,0]),inv(q)).slice(0,3),yaw=a=>[0,Math.sin(a/2),0,Math.cos(a/2)],I=[0,0,0,1],adapter=[0,1,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
 const basis=q=>[X,Y,Z].map(v=>rot(q,v)),valid=q=>{const [x,y,z]=basis(q);need(q.every(Number.isFinite)&&near(dot(q,q),1)&&[x,y,z].every(v=>near(dot(v,v),1))&&near(dot(x,y),0)&&near(dot(x,z),0)&&near(dot(y,z),0)&&eq(cross(x,y),z),"invalid right-handed rotation")};
 const clean=v=>v.map(x=>Math.abs(x)<eps?0:+x.toFixed(9)),local=[],placements=[];
 for(const v of p.variants){
 const rr=r.find(a=>a.id===v.id);need(rr&&new Set(rr.anchors.map(a=>a.id)).size===rr.anchors.length,"anchor identity");
 const frames=rr.anchors.map(a=>{
 const entry=a.id.startsWith("entry/"),q=entry?I:[-Math.SQRT1_2,0,0,Math.SQRT1_2];valid(q);
 need(eq(rot(q,Z),a.normal),"local anchor normal");
 need(a.position.every(Number.isFinite)&&Math.abs(a.position[0])<=v.width/2+eps&&Math.abs(a.position[2])<=v.depth/2+eps&&a.position[1]>=-eps&&a.position[1]<=v.height+eps,"anchor envelope");
 need(entry?eq(rot(q,Y),Y):eq(rot(q,Y),[0,0,-1]),"anchor roll");
 return {id:a.id,position:clean(a.position),rotation_xyzw:clean(q),normal:a.normal};
 });local.push({id:v.id,frames});
 }
 for(const pl of p.placements){
 const v=p.variants.find(x=>x.id===pl.variant),rr=r.find(x=>x.id===pl.variant),frames=local.find(x=>x.id===pl.variant).frames;
 need(v&&rr&&frames&&["east","west"].includes(pl.front),"placement identity");
 const facing=pl.front==="east"?X:[-1,0,0],angle=pl.front==="east"?Math.PI/2:-Math.PI/2,desired=yaw(angle),pose=mul(desired,inv(adapter)),combined=mul(pose,adapter),o=[pl.center[0],0,pl.center[1]];
 valid(pose);valid(combined);need(eq(rot(combined,Z),facing)&&eq(rot(combined,Y),Y),"world facing");
 need(!eq(rot(pose,Z),facing)&&!eq(rot(mul(combined,adapter),Z),facing),"adapter omission/double application undetected");
 const world=frames.map(a=>{
 const pos=add(o,rot(pose,rot(adapter,a.position))),q=mul(combined,a.rotation_xyzw);valid(q);
 need(eq(pos,add(o,rot(desired,a.position)))&&eq(rot(q,Z),rot(desired,a.normal)),"attachment transform");
 need(eq(rot(inv(combined),sub(pos,o)),a.position),"attachment inverse");
 if(a.id.startsWith("entry/"))need(eq(rot(q,Z),facing)&&near(pos[1],v.base_height),"entry facing");
 return {id:a.id,position:clean(pos),rotation_xyzw:clean(q),normal:clean(rot(q,Z))};
 });
 let corners=0;for(const b of rr.proxies)for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]])for(const z of [b.min[2],b.max[2]]){
 const pt=[x,y,z],w=add(o,rot(combined,pt));need(eq(rot(inv(combined),sub(w,o)),pt)&&Math.abs(w[0]-o[0])<=v.depth/2+eps&&Math.abs(w[2]-o[2])<=v.width/2+eps&&w[1]>=-eps&&w[1]<=v.height+eps,"proxy placement");corners++;
 }
 placements.push({mass:pl.mass,origin:o,adapter_xyzw:adapter,instance_xyzw:clean(pose),combined_xyzw:clean(combined),front:facing,frames:world,proxy_corners:corners});
 }
 const a=placements.find(x=>x.mass===p.court.between[0]),b=placements.find(x=>x.mass===p.court.between[1]),[cx,cz,cw,cd]=p.court.bounds;
 need(a&&b&&eq(a.front,X)&&eq(b.front,[-1,0,0]),"court facing");
 for(const q of [a,b])for(const f of q.frames.filter(f=>f.id.startsWith("entry/")))need(f.position[2]>=cz-eps&&f.position[2]<=cz+cd+eps&&(q===a?f.position[0]<cx:f.position[0]>cx+cw),"court threshold");
 return {local,placements,local_frames:local.reduce((n,x)=>n+x.frames.length,0),world_frames:placements.reduce((n,x)=>n+x.frames.length,0),proxy_corners:placements.reduce((n,x)=>n+x.proxy_corners,0)};
}
function run(p,r){
 const out=study(p,r),copy=x=>JSON.parse(JSON.stringify(x));
 if(out.local_frames!==7||out.world_frames!==14||out.proxy_corners!==224)throw Error("nominal count");
 const mutations=[(p,r)=>r[0].anchors[0].normal=[0,0,-1],(p,r)=>r[0].anchors[1].position[1]=99,(p,r)=>r[0].anchors[1].id=r[0].anchors[0].id,(p,r)=>p.placements[1].front="east",(p,r)=>p.placements[0].center[1]=999];
 for(const mutate of mutations){const a=copy(p),b=copy(r);mutate(a,b);let rejected=false;try{study(a,b)}catch{rejected=true}if(!rejected)throw Error("negative accepted")}
 return {...out,negative_tests:mutations.length};
}
const root="spec/assets/families/A08/residential/",read=p=>JSON.parse(readFileSync(root+p,"utf8"));
console.log("OCP_RESIDENTIAL_ATTACHMENTS_VERIFIED "+JSON.stringify(run(read("parameters.json"),read("component-report.json"))));
