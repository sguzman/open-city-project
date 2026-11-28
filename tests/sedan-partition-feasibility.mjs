// Isolated nominal feasibility test; no production geometry or dependencies.
import {readFileSync} from "node:fs";
function study(p){
 const e=1e-9, ve=1e-12, must=(ok,msg)=>{if(!ok)throw Error(msg)}, add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,s)=>a.map(x=>x*s), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>Math.sqrt(dot(a,a)), avg=a=>mul(a.reduce(add,[0,0,0]),1/a.length), id=a=>a.map(x=>Math.round(x/e)).join(","), unique=a=>[...new Map(a.map(v=>[id(v),v])).values()], faceKey=f=>f.map(id).sort().join(";"), signed=(a,b,c,d)=>dot(sub(b,a),cross(sub(c,a),sub(d,a)))/6;
 const rings=p.body_stations.map(s=>{const z=-p.wheelbase/2-p.rear_overhang+s.u*p.length,w=s.width_fraction*p.width/2,c=w*s.crown_width_fraction,h=s.shoulder_fraction*p.height,k=s.crown_height_fraction*p.height,l=w*p.sill_width_fraction,y=p.ground_clearance;return [[-l,y,z],[-w,h,z],[-c,k,z],[c,k,z],[w,h,z],[l,y,z]]});
 const tets=[];
 for(let s=0;s<6;s++)for(let j=1;j<5;j++){const [a,b,c]=[rings[s][0],rings[s][j],rings[s][j+1]], [A,B,C]=[rings[s+1][0],rings[s+1][j],rings[s+1][j+1]];
 for(const t of [[a,b,c,C],[a,b,B,C],[a,A,B,C]]){must(Math.abs(signed(...t))>ve,"degenerate tetra");if(signed(...t)<0)[t[0],t[1]]=[t[1],t[0]];tets.push(t)}}
 const faces=t=>[[0,2,1],[0,1,3],[0,3,2],[1,2,3]].map(f=>f.map(i=>t[i]));
 const volume=fs=>fs.reduce((sum,f)=>sum+f.slice(1,-1).reduce((v,b,i)=>v+dot(f[0],cross(b,f[i+2]))/6,0),0);
 const opposite=(a,b)=>{const x=a.map(id),y=b.map(id),j=y.indexOf(x[0]);return x.length===y.length&&j>=0&&x.every((v,i)=>v===y[(j-i+y.length)%y.length])};
 function incidence(cells){const map=new Map();for(const cell of cells)for(const f of cell.fs){const key=faceKey(f);if(!map.has(key))map.set(key,[]);map.get(key).push({f,keep:cell.keep});}for(const a of map.values()){must(a.length<=2,"nonmanifold face");if(a.length===2)must(opposite(a[0].f,a[1].f),"face orientation/segmentation");}return map;}
 const raw=incidence(tets.map(t=>({fs:faces(t),keep:true}))), rawBoundary=[...raw.values()].filter(a=>a.length===1).map(a=>a[0].f);
 const rawVolume=tets.reduce((s,t)=>s+signed(...t),0);must(tets.length===72&&rawBoundary.length===80,"unexpected nominal partition");must(Math.abs(volume(rawBoundary)-rawVolume)<e,"raw volume disagreement");
 const edges=t=>t.flatMap((v,i)=>t.slice(i+1).map(w=>sub(w,v)));
 function separated(a,b){const ea=edges(a),eb=edges(b);const axes=[...faces(a).concat(faces(b)).map(f=>cross(sub(f[1],f[0]),sub(f[2],f[0]))),...ea.flatMap(x=>eb.map(y=>cross(x,y)))];return axes.some(n=>{const l=norm(n);if(l<1e-12)return false;const x=a.map(v=>dot(v,n)/l),y=b.map(v=>dot(v,n)/l);return Math.max(...x)<=Math.min(...y)+e||Math.max(...y)<=Math.min(...x)+e})}
 let pairs=0;for(let i=0;i<tets.length;i++)for(let j=i+1;j<tets.length;j++){must(separated(tets[i],tets[j]),"positive tetra overlap "+i+"/"+j);pairs++}
 const boxes=[];for(const [track,z] of [[p.front_track,p.wheelbase/2],[p.rear_track,-p.wheelbase/2]])for(const s of [-1,1]){const c=p.static_cutout_clearance,x=s*track/2,a=p.tire_width/2,d=p.wheel_radius+c;boxes.push({lo:[s<0?-p.width/2-c:x-a-c,-c,z-d],hi:[s<0?x+a+c:p.width/2+c,2*p.wheel_radius+c,z+d]})}
 const min=[-p.width/2,p.ground_clearance,rings[0][0][2]],max=[p.width/2,p.height,rings[6][0][2]];
 const planes=[];for(let a=0;a<3;a++)for(const v of [...new Set(boxes.flatMap(b=>[b.lo[a],b.hi[a]]).map(x=>Math.round(x/e)*e))].sort((x,y)=>x-y))if(v>min[a]+e&&v<max[a]-e)planes.push([a,v]);
 must(planes.length===9,"unexpected plane count");
 function clip(fs,a,v,side){
 const dist=x=>side*(x[a]-v), out=[], cap=[];
 for(const f of fs){const g=[];for(let j=0;j<f.length;j++){const x=f[j],y=f[(j+1)%f.length],dx=dist(x),dy=dist(y);if(dx<=e){g.push(x);if(Math.abs(dx)<=e)cap.push(x)}if((dx>e&&dy< -e)||(dx< -e&&dy>e)){const w=add(x,mul(sub(y,x),dx/(dx-dy)));w[a]=v;g.push(w);cap.push(w)}}const u=unique(g);if(u.length>=3)out.push(u)}
 const q=unique(cap);if(q.length>=3){const m=avg(q),u=(a+1)%3,w=(a+2)%3;q.sort((x,y)=>side*(Math.atan2(x[w]-m[w],x[u]-m[u])-Math.atan2(y[w]-m[w],y[u]-m[u])));out.push(q)}
 return out;
 }
 const cells=[];for(const t of tets){let cs=[faces(t)];for(const [a,v] of planes){const ns=[];for(const fs of cs){const vs=unique(fs.flat()),ds=vs.map(x=>x[a]-v);if(Math.min(...ds)>=-e||Math.max(...ds)<=e){ns.push(fs);continue}for(const s of [-1,1]){const f=clip(fs,a,v,s);must(volume(f)>ve,"nonpositive fragment");ns.push(f)}}cs=ns}
 must(Math.abs(cs.reduce((s,f)=>s+volume(f),0)-signed(...t))<e,"per-tetra volume mismatch");
 for(const fs of cs){const vs=unique(fs.flat()),m=avg(vs),inside=boxes.some(b=>m.every((x,i)=>x>b.lo[i]+e&&x<b.hi[i]-e));if(inside)must(boxes.some(b=>vs.every(x=>x.every((v,i)=>v>=b.lo[i]-e&&v<=b.hi[i]+e))),"discard not contained");else for(const b of boxes)must([0,1,2].some(i=>vs.every(x=>x[i]<=b.lo[i]+e)||vs.every(x=>x[i]>=b.hi[i]-e)),"retained clearance violation");cells.push({fs,keep:!inside})}}
 const map=incidence(cells), boundary=[];
 for(const a of map.values()){const retained=a.filter(x=>x.keep);if(retained.length===1)boundary.push({f:retained[0].f,role:a.length===2?"wheelhouse":"body"});}
 const retained=cells.filter(c=>c.keep),removed=cells.filter(c=>!c.keep),rv=retained.reduce((s,c)=>s+volume(c.fs),0),dv=removed.reduce((s,c)=>s+volume(c.fs),0);
 must(Math.abs(rv+dv-rawVolume)<e&&Math.abs(volume(boundary.map(x=>x.f))-rv)<e,"boundary volume mismatch");
 function closed(bs){const m=new Map();for(const {f} of bs)for(let i=0;i<f.length;i++){const a=id(f[i]),b=id(f[(i+1)%f.length]),k=[a,b].sort().join(";");if(!m.has(k))m.set(k,[]);m.get(k).push(a<b?1:-1)}return [...m.values()].every(a=>a.length===2&&a[0]+a[1]===0)}
 must(closed(boundary),"boundary open or nonconforming");
 const capIndex=boundary.findIndex(x=>x.role==="wheelhouse");must(capIndex>=0,"no caps");must(!closed(boundary.filter((x,i)=>i!==capIndex)),"missing cap negative failed");const cap=boundary.find(x=>x.role==="wheelhouse"&&x.f.length>3);must(cap&&!closed(boundary.map(x=>x===cap?{...x,f:x.f.slice(1)}:x)),"subdivision negative failed");

// Independently locate each singleton in one original exterior triangle;
// use normalized plane distance and oriented edge half-spaces.
function containsTriangle(t,f){
 const n=cross(sub(t[1],t[0]),sub(t[2],t[0])), l=norm(n);
 return f.every(v=>Math.abs(dot(sub(v,t[0]),n)/l)<=e &&
 t.every((a,i)=>{const edge=sub(t[(i+1)%3],a);return dot(cross(edge,sub(v,a)),n)/(l*norm(edge))>=-e;}));
}
let singletonCount=0;
for(const a of map.values())if(a.length===1){
 must(rawBoundary.filter(t=>containsTriangle(t,a[0].f)).length===1,"unattributed singleton face");
 singletonCount++;
}
// A link around every boundary vertex must be one connected cycle.
// A pair of otherwise closed shells sharing only a vertex fails this.
function topology(bs){
 const links=new Map(), edges=new Set();
 for(const {f} of bs)for(let i=0;i<f.length;i++){
 const v=id(f[i]), a=id(f[(i+f.length-1)%f.length]), b=id(f[(i+1)%f.length]);
 if(!links.has(v))links.set(v,new Map());
 const g=links.get(v);for(const [u,w] of [[a,b],[b,a]]){if(!g.has(u))g.set(u,[]);g.get(u).push(w);}
 edges.add([v,b].sort().join(";"));
 }
 function cycle(g){
 if([...g.values()].some(a=>a.length!==2))return false;
 const seen=new Set(), queue=[g.keys().next().value];
 while(queue.length){const v=queue.pop();if(seen.has(v))continue;seen.add(v);queue.push(...g.get(v));}
 return seen.size===g.size;
 }
 const bad=[...links.values()].filter(g=>!cycle(g)).length;
 const graph=new Map();for(const {f} of bs)for(let i=0;i<f.length;i++){const a=id(f[i]),b=id(f[(i+1)%f.length]);if(!graph.has(a))graph.set(a,new Set());graph.get(a).add(b);}
 const seen=new Set(), queue=[graph.keys().next().value];
 while(queue.length){const v=queue.pop();if(seen.has(v))continue;seen.add(v);queue.push(...graph.get(v));}
 return {vertices:links.size,edges:edges.size,faces:bs.length,euler:links.size-edges.size+bs.length,bad_vertex_links:bad,connected:seen.size===links.size};
}
const topo=topology(boundary);must(topo.bad_vertex_links===0&&topo.connected&&topo.euler===2,"boundary topology mismatch");
const touchA=[[0,0,0],[1,0,0],[0,1,0],[0,0,1]],touchB=[[0,0,0],[-1,0,0],[0,-1,0],[0,0,-1]];
const pinch=[...faces(touchA),...faces(touchB)].map(f=>({f,role:"test"}));
must(closed(pinch)&&topology(pinch).bad_vertex_links===1,"pinched vertex negative failed");
must(!rawBoundary.some(t=>containsTriangle(t,faces(touchA)[0])),"unattributed singleton negative failed");

 let triangles={body:0,wheelhouse:0};for(const {f,role} of boundary){const m=avg(f);for(let i=0;i<f.length;i++)must(norm(cross(sub(f[i],m),sub(f[(i+1)%f.length],m)))>ve,"degenerate face fan");triangles[role]+=f.length}
 return {input_tetrahedra:tets.length,input_boundary_triangles:rawBoundary.length,pairwise_sat_checks:pairs,planes,fragments:cells.length,retained:retained.length,removed:removed.length,volume_m3:{input:rawVolume,retained:rv,removed:dv},boundary_polygons:boundary.length,body_polygons:boundary.filter(x=>x.role==="body").length,wheelhouse_polygons:boundary.filter(x=>x.role==="wheelhouse").length,fan_triangles:triangles,singleton_faces_checked:singletonCount,boundary_topology:topo,negative_tests:["missing cap","mismatched subdivision","pinched vertex","unattributed singleton"]};
}
const p=JSON.parse(readFileSync(process.argv[2] ?? "spec/assets/families/A02/car/parameters.json","utf8"));
console.log(JSON.stringify(study(p),null,2));
