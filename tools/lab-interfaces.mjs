// Exact v1 local-coordinate diagnostic adapter. No collider or interaction-pose claims.
const need=(v,m)=>{if(!v)throw Error("interface: "+m)};
const safe=s=>typeof s==="string"&&/^[A-Za-z0-9_.\/-]+$/.test(s);
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.sqrt(dot(a,a)),near=(a,b)=>Math.abs(a-b)<1e-6;
const unit=a=>vec(a)&&near(norm(a),1);
const ident=[[1,0,0],[0,1,0],[0,0,1]];
const expected={
 sidewalk:["continuous-prism",1,0,2,1,18],
 bench:["ten-box-proxy",10,0,3,5,120],
 storefront:["closed-exterior-proxy",2,0,5,1,24],
 sedan:["stationary-exterior-envelope",1,4,4,1,60],
 palm:["stem-only-tapered-24",1,0,64,33,168]
};
function basis(b){
 need(b&&unit(b.x)&&unit(b.y)&&unit(b.z),"invalid basis vector");
 need(near(dot(b.x,b.y),0)&&near(dot(b.x,b.z),0)&&near(dot(b.y,b.z),0)&&norm(sub(cross(b.x,b.y),b.z))<1e-6,"nonorthogonal or reflected basis");
 return [b.x,b.y,b.z];
}
function quat(q){
 need(Array.isArray(q)&&q.length===4&&q.every(Number.isFinite)&&near(Math.hypot(...q),1),"invalid quaternion");
 const [x,y,z,w]=q;
 return basis({x:[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],y:[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],z:[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]});
}
export function describeInterfaces(name,m,manifestHash){
 const want=expected[name];need(want&&/^[a-f0-9]{64}$/.test(manifestHash),"identity");
 need(m.units==="m"&&m.coordinate_convention.startsWith("right-handed +Y up +Z ")&&vec(m.pivot)&&m.pivot.every(x=>x===0),"coordinate contract");
 const lo=m.bounds?.min,hi=m.bounds?.max;
 need(vec(lo)&&vec(hi)&&lo.every((x,i)=>x<hi[i]),"bounds");
 const within=p=>vec(p)&&p.every((x,i)=>x>=lo[i]-1e-6&&x<=hi[i]+1e-6);
 const lines=[],frames=[],points=[],shapes=new Set(),ids=new Set();
 function claim(id){need(safe(id)&&!ids.has(id),"duplicate/invalid ID: "+id);ids.add(id);}
 function point(id,p){claim(id);need(within(p),"point outside bounds: "+id);points.push({id,p});}
 function frame(id,p,axes,spin=null){claim(id);need(within(p),"frame outside bounds: "+id);if(spin)need(unit(spin)&&norm(sub(spin,ident[0]))<1e-6,"spin axis");frames.push({id,p,axes,spin});}
 function shape(id,kind){need(safe(id)&&!shapes.has(kind+"/"+id),"duplicate shape");shapes.add(kind+"/"+id);}
 function line(id,kind,a,b){need(vec(a)&&vec(b)&&norm(sub(a,b))>1e-9,"invalid edge");if(kind==="collision")need(within(a)&&within(b),"collision edge outside bounds");else need([a,b].every(p=>p.every((x,i)=>x>=lo[i]-.1&&x<=hi[i]+.1)),"clearance edge outside envelope");lines.push({id,kind,a,b});}
 function box(b,id,kind){
 shape(id,kind);need(vec(b.min)&&vec(b.max)&&b.min.every((x,i)=>x<b.max[i]),"invalid box");
 const p=Array.from({length:8},(_,i)=>[0,1,2].map(k=>i&(1<<k)?b.max[k]:b.min[k]));
 for(let i=0;i<8;i++)for(let k=0;k<3;k++)if(!(i&(1<<k)))line(id,kind,p[i],p[i|(1<<k)]);
 }
 point("pivot",m.pivot);
 need(m.collision?.kind===want[0]&&Array.isArray(m.attachments),"collision/attachments identity");
 if(name==="sidewalk"){
 const {vertices:v,triangles:t}=m.collision;
 need(v.length===8&&v.every(within)&&t.length===12,"prism topology");
 const edges=new Map();shape("continuous-prism","collision");
 for(const tri of t){need(Array.isArray(tri)&&tri.length===3&&new Set(tri).size===3&&tri.every(i=>Number.isInteger(i)&&i>=0&&i<v.length),"triangle index");need(norm(cross(sub(v[tri[1]],v[tri[0]]),sub(v[tri[2]],v[tri[0]])))>1e-9,"degenerate triangle");
 for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3],k=[a,b].sort((a,b)=>a-b).join(":");const e=edges.get(k)??{count:0,winding:0,a,b};e.count++;e.winding+=a<b?1:-1;edges.set(k,e);}}
 for(const e of edges.values()){need(e.count===2&&e.winding===0,"open or misoriented prism");line("continuous-prism","collision",v[e.a],v[e.b]);}
 }else if(name==="palm"){
 const {rings,segments,phase,canopy_collision,logical_vertices,triangles}=m.collision;
 need(segments===24&&phase==="+X toward +Z"&&canopy_collision===false&&logical_vertices===98&&triangles===192&&Array.isArray(rings)&&rings.length===4,"stem descriptor");
 need(rings.every((r,i)=>Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&r[1]>0&&(i===0?r[0]===0:r[0]>rings[i-1][0])),"stem rings");
 shape("stem","collision");const v=rings.map(([y,r])=>Array.from({length:segments},(_,i)=>[r*Math.cos(i*2*Math.PI/segments),y,r*Math.sin(i*2*Math.PI/segments)]));
 for(let k=0;k<v.length;k++)for(let i=0;i<segments;i++){line("stem","collision",v[k][i],v[k][(i+1)%segments]);if(k>0)line("stem","collision",v[k-1][i],v[k][i]);}
 }else{
 need(Array.isArray(m.collision.boxes)&&m.collision.boxes.length===want[1],"collision box count");
 for(const b of m.collision.boxes)box(b,b.id,"collision");
 }
 if(name==="palm"){
 need(m.attachments.length===32,"palm attachment count");
 for(const [i,a] of m.attachments.entries()){need(a.id==="crown/frond/"+i,"frond identity");frame(a.id+"/root",a.root,basis(a.root_frame));frame(a.id+"/tip",a.tip,basis(a.tip_frame));point(a.id+"/surface",a.surface_anchor);}
 }else{
 const labels={sidewalk:["near","far"],bench:["seat/anchor/0","seat/anchor/1","seat/anchor/2"],storefront:["threshold","sign","roof","edge/negative-x","edge/positive-x"],sedan:["rolling/front/right","rolling/front/left","rolling/rear/right","rolling/rear/left"]}[name];
 need(m.attachments.length===labels.length,"attachment count");
 for(const [i,a] of m.attachments.entries()){need(a.id===labels[i],"attachment identity");if(name==="sedan")need(unit(a.spin_axis),"missing spin axis");frame(a.id,a.position,quat(a.quaternion_xyzw),name==="sedan"?a.spin_axis:null);}
 }
 if(name==="bench"){need(Array.isArray(m.feet)&&m.feet.length===4,"feet count");for(const [i,p] of m.feet.entries())point("foot/"+i,p);}
 if(name==="sedan"){need(Array.isArray(m.clearance_boxes)&&m.clearance_boxes.length===4,"clearance count");for(const [i,b] of m.clearance_boxes.entries())box(b,m.attachments[i].id,"clearance");}
 const counts=[...["collision","clearance"].map(k=>[...shapes].filter(x=>x.startsWith(k+"/")).length),frames.length,points.length,lines.length];
 need(counts.every((x,i)=>x===want[i+1]),"record totals");
 return {name,manifestHash,collisionShapes:counts[0],clearanceShapes:counts[1],frames,points,lines};
}
export function interfaceRows(assets){
 need(assets.length===5&&assets.every((a,i)=>a.name===Object.keys(expected)[i]),"asset ordering");
 const rows=["OCP-LAB-INTERFACES-V1"];
 for(const a of assets){
 rows.push(["asset",a.name,a.manifestHash,a.collisionShapes,a.clearanceShapes,a.frames.length,a.points.length,a.lines.length].join("\t"));
 for(const f of a.frames)rows.push(["frame",f.id,...f.p,...f.axes.flat(),...(f.spin??[])].join("\t"));
 for(const p of a.points)rows.push(["point",p.id,...p.p].join("\t"));
 for(const l of a.lines)rows.push(["line",l.kind,l.id,...l.a,...l.b].join("\t"));
 }
 return rows.join("\n")+"\n";
}
export function negativeInterfaces(name,m,digest){
 // Actual source records are cloned, never rewritten.
 const mutations=[a=>{a.pivot[0]=1},a=>{a.attachments.pop()},a=>{a.bounds.min[0]=Infinity},a=>{a.collision.kind="bad"}];
 if(name==="palm")mutations.push(a=>{a.attachments[0].root_frame.x=a.attachments[0].root_frame.x.map(x=>-x)},a=>{a.collision.rings[1][0]=0});
 else mutations.push(a=>{a.attachments[0].quaternion_xyzw=[0,0,0,2]},a=>{a.attachments[1].id=a.attachments[0].id});
 if(name==="sidewalk")mutations.push(a=>{a.collision.triangles[0][0]=99},a=>{a.collision.triangles[0].reverse()});
 if(name==="sedan")mutations.push(a=>{delete a.attachments[0].spin_axis},a=>{a.clearance_boxes[0].max[0]=a.clearance_boxes[0].min[0]});
 if(name==="bench"||name==="storefront")mutations.push(a=>{a.collision.boxes[1].id=a.collision.boxes[0].id},a=>{a.collision.boxes[0].max[0]=a.collision.boxes[0].min[0]});
 for(const mutate of mutations){const copy=structuredClone(m);mutate(copy);let failed=false;try{describeInterfaces(name,copy,digest)}catch{failed=true}need(failed,"negative accepted: "+name);}
 return mutations.length;
}
