// Isolated nominal feasibility test; no production geometry or dependencies.
import {readFileSync} from "node:fs";
function study(p,draw=false,mesh=false){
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
 for(const fs of cs){const vs=unique(fs.flat()),m=avg(vs),inside=boxes.some(b=>m.every((x,i)=>x>b.lo[i]+e&&x<b.hi[i]-e));if(inside)must(boxes.some(b=>vs.every(x=>x.every((v,i)=>v>=b.lo[i]-e&&v<=b.hi[i]+e))),"discard not contained");else for(const b of boxes)must([0,1,2].some(i=>vs.every(x=>x[i]<=b.lo[i]+e)||vs.every(x=>x[i]>=b.hi[i]-e)),"retained clearance violation");cells.push({fs,keep:!inside,parent:t})}}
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


// Independent vertex identity audit: minimal original simplex support plus
// all active grid planes. Barycentric classification is tolerance-based.
const originalIds=new Map(rings.flatMap((ring,s)=>ring.map((v,j)=>[id(v),s*6+j])));
const bySupport=new Map(),byCoordinate=new Map();
let observations=0,maxScatter=0,minPositiveWeight=1,maxReconstructionError=0;
function provenance(v,t){
 const total=signed(...t),weights=t.map((_,i)=>signed(...t.map((x,j)=>i===j?v:x))/total);
 must(weights.every(w=>w>=-e&&w<=1+e)&&Math.abs(weights.reduce((s,w)=>s+w,0)-1)<e,"invalid barycentric weights");
 const reconstructed=weights.reduce((a,w,i)=>add(a,mul(t[i],w)),[0,0,0]);maxReconstructionError=Math.max(maxReconstructionError,norm(sub(v,reconstructed)));
 const support=t.flatMap((x,i)=>weights[i]>e?[originalIds.get(id(x))]:[]).sort((a,b)=>a-b);
 for(const w of weights)if(w>e)minPositiveWeight=Math.min(minPositiveWeight,w);
 must(support.length>0&&support.every(x=>Number.isInteger(x)),"unknown original support");
 const active=planes.flatMap(([a,x],i)=>Math.abs(v[a]-x)<=e?[i]:[]);
 // Rank of active plane normals restricted to the support affine span.
 const origin=t.find(x=>originalIds.get(id(x))===support[0]),basis=support.slice(1).map(k=>sub(t.find(x=>originalIds.get(id(x))===k),origin));
 const rows=active.map(i=>basis.map(b=>b[planes[i][0]])),dim=basis.length;
 let rank=0;
 for(let j=0;j<dim;j++){let pivot=rank;while(pivot<rows.length&&Math.abs(rows[pivot][j])<=e)pivot++;if(pivot===rows.length)continue;[rows[rank],rows[pivot]]=[rows[pivot],rows[rank]];const row=rows[rank];for(let k=rank+1;k<rows.length;k++){const s=rows[k][j]/row[j];for(let l=j;l<dim;l++)rows[k][l]-=s*row[l];}rank++;}
 must(rank===dim,"underdetermined provenance");
 return support.join(",")+"|"+active.join(",");
}
for(const cell of cells)for(const v of unique(cell.fs.flat())){
 const key=provenance(v,cell.parent),coord=id(v),prior=bySupport.get(key),rev=byCoordinate.get(coord);
 must(!prior||prior.coord===coord,"provenance aliases multiple coordinate bins");
 must(rev===undefined||rev===key,"coordinate bin merges distinct provenance");
 if(prior)maxScatter=Math.max(maxScatter,norm(sub(v,prior.v)));else bySupport.set(key,{coord,v});
 byCoordinate.set(coord,key);observations++;
}
must(bySupport.size===byCoordinate.size&&maxScatter<e&&maxReconstructionError<e,"provenance audit mismatch");
const canonicalBoundaryVertices=new Set(boundary.flatMap(x=>x.f.map(v=>byCoordinate.get(id(v)))));
must(!canonicalBoundaryVertices.has(undefined)&&canonicalBoundaryVertices.size===topo.vertices,"boundary identity mismatch");
// Deliberately unrelated point cannot be attributed to the first tetrahedron.
let rejected=false;try{provenance([100,100,100],tets[0]);}catch(e){rejected=String(e).includes("invalid barycentric weights");}must(rejected,"unrelated vertex negative failed");
const provenanceReport={observations,canonical_vertices:bySupport.size,boundary_vertices:canonicalBoundaryVertices.size,max_scatter_m:maxScatter,max_reconstruction_error_m:maxReconstructionError,min_positive_weight:minPositiveWeight,negative_tests:["unrelated vertex"]};

 let triangles={body:0,wheelhouse:0};for(const {f,role} of boundary){const m=avg(f);for(let i=0;i<f.length;i++)must(norm(cross(sub(f[i],m),sub(f[(i+1)%f.length],m)))>ve,"degenerate face fan");triangles[role]+=f.length}

// Study sections use actual convex fragments; the side projection is a union
// of projected retained cells, not a visible-surface or hidden-line rendering.
function hull2(points){
 const q=[...new Map(points.map(v=>[v.map(x=>Math.round(x/e)).join(","),v])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 if(q.length<3)return [];
 const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 function half(q){const h=[];for(const v of q){while(h.length>=2&&turn(h[h.length-2],h[h.length-1],v)<=1e-12)h.pop();h.push(v);}return h;}
 const a=half(q),b=half(q.slice().reverse());return a.slice(0,-1).concat(b.slice(0,-1));
}
const area2=q=>Math.abs(q.reduce((s,v,i)=>s+v[0]*q[(i+1)%q.length][1]-v[1]*q[(i+1)%q.length][0],0))/2;
function section(fs,axis,value,axes){
 const points=[];for(const f of fs)for(let i=0;i<f.length;i++){
 const a=f[i],b=f[(i+1)%f.length],da=a[axis]-value,db=b[axis]-value;
 if(Math.abs(da)<=e)points.push(a);
 if(da*db<0&&Math.abs(da)>e&&Math.abs(db)>e)points.push(add(a,mul(sub(b,a),da/(da-db))));
 }
 return hull2(points.map(v=>axes.map(k=>v[k])));
}
function polygons(cs,axis,value,axes){
 const q=cs.map(c=>axis===null?hull2(unique(c.fs.flat()).map(v=>axes.map(k=>v[k]))):section(c.fs,axis,value,axes)).filter(a=>a.length>=3&&area2(a)>1e-12);
 return [...new Map(q.map(a=>[a.map(v=>v.map(x=>Math.round(x/e)).join(",")).sort().join(";"),a])).values()];
}
const outboard=0.70;
const views=[
 {name:"Whole-body side projection",axis:null,value:null,axes:[2,1],origin:[340,260],scale:112},
 {name:"Longitudinal section X = +0.700 m",axis:0,value:outboard,axes:[2,1],origin:[340,500],scale:112},
 {name:"Rear axle section",axis:2,value:-p.wheelbase/2,axes:[0,1],origin:[240,752],scale:146},
 {name:"Front axle section",axis:2,value:p.wheelbase/2,axes:[0,1],origin:[680,752],scale:146}
].map(v=>({...v,solid:polygons(retained,v.axis,v.value,v.axes),void:v.axis===null?[]:polygons(removed,v.axis,v.value,v.axes)}));
must(views.every(v=>v.solid.length>0),"empty study view");
must(views.slice(1).every(v=>v.void.length>0),"missing wheelhouse section");
for(const v of views.slice(1))for(const q of v.void)for(const xy of q){
 const point=[0,0,0];point[v.axis]=v.value;v.axes.forEach((a,i)=>point[a]=xy[i]);
 must(boxes.some(b=>point.every((x,i)=>x>=b.lo[i]-e&&x<=b.hi[i]+e)),"section void outside cutout");
}
const sectionReports=views.map(v=>({name:v.name,solid_polygons:v.solid.length,void_polygons:v.void.length,section_solid_area_m2:v.axis===null?null:v.solid.reduce((s,q)=>s+area2(q),0),section_void_area_m2:v.axis===null?null:v.void.reduce((s,q)=>s+area2(q),0)}));

 if (mesh) {
  const keys=[...canonicalBoundaryVertices].sort(),lookup=new Map(keys.map((k,i)=>[k,i]));
  const vertices=keys.map(k=>bySupport.get(k).v),triangles=[],roles=[];
  for(const {f,role} of boundary){const c=vertices.length;vertices.push(avg(f));for(let i=0;i<f.length;i++){triangles.push([c,lookup.get(byCoordinate.get(id(f[i]))),lookup.get(byCoordinate.get(id(f[(i+1)%f.length])))]);roles.push(role==="body"?0:1);}}
  return {vertices,triangles,roles,keys,boxes};
 }
 if (draw) return {views,boxes,p};
 return {provenance:provenanceReport,sections:sectionReports,input_tetrahedra:tets.length,input_boundary_triangles:rawBoundary.length,pairwise_sat_checks:pairs,planes,fragments:cells.length,retained:retained.length,removed:removed.length,volume_m3:{input:rawVolume,retained:rv,removed:dv},boundary_polygons:boundary.length,body_polygons:boundary.filter(x=>x.role==="body").length,wheelhouse_polygons:boundary.filter(x=>x.role==="wheelhouse").length,fan_triangles:triangles,singleton_faces_checked:singletonCount,boundary_topology:topo,negative_tests:["missing cap","mismatched subdivision","pinched vertex","unattributed singleton"]};
}
function render({views,boxes,p}){
 const fmt=x=>Number(x.toFixed(4)).toString(), line=(x,y,t,size=14)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'">'+t+'</text>';
 const out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 820" width="920" height="820">','<rect width="920" height="820" fill="#fff"/>','<g font-family="sans-serif" fill="#172633">',line(28,32,"A02.car.01 — rectangular wheelhouse study",23),line(28,56,"Nominal analytical geometry • metres • not production appearance",13)];
 const path=(q,v)=>'M'+q.map(a=>fmt(v.origin[0]+a[0]*v.scale)+','+fmt(v.origin[1]-a[1]*v.scale)).join('L')+'Z';
 for(const [i,v] of views.entries()){
 const [ox,oy]=v.origin, sc=v.scale;
 out.push(line(i<2?28:ox-170,oy-190,v.name,17));
 const bounds=i<2?[-p.wheelbase/2-p.rear_overhang,p.wheelbase/2+p.front_overhang]:[-p.width/2,p.width/2];
 out.push('<path d="M'+fmt(ox+bounds[0]*sc-12)+' '+oy+'H'+fmt(ox+bounds[1]*sc+12)+'" stroke="#8a969e" fill="none"/>');
 // Union via nonzero fill: each projected convex polygon has same orientation.
 out.push('<path d="'+v.solid.map(q=>path(q,v)).join('')+'" fill="#637f91" fill-rule="nonzero"/>');
 if(v.void.length)out.push('<path d="'+v.void.map(q=>path(q,v)).join('')+'" fill="#f5b66c" fill-rule="nonzero"/>');
 const rects=boxes.filter(b=>v.axis===null||v.value>=b.lo[v.axis]-1e-9&&v.value<=b.hi[v.axis]+1e-9);
 const keys=new Set();
 for(const b of rects){const [a,h]=v.axes,x=ox+b.lo[a]*sc,y=oy-b.hi[h]*sc,w=(b.hi[a]-b.lo[a])*sc,z=(b.hi[h]-b.lo[h])*sc;const k=[x,y,w,z].map(fmt).join(',');if(keys.has(k))continue;keys.add(k);out.push('<rect x="'+fmt(x)+'" y="'+fmt(y)+'" width="'+fmt(w)+'" height="'+fmt(z)+'" fill="none" stroke="#b45d19" stroke-dasharray="5 3" stroke-width="1.5"/>');}
 if(i<2){for(const z of [-p.wheelbase/2,p.wheelbase/2]){const x=ox+z*sc;out.push('<path d="M'+fmt(x)+' '+(oy-8)+'v18" stroke="#263c49"/>');out.push(line(fmt(x-28),oy+25,fmt(z)+' m',12));}}
 else out.push(line(ox-95,oy+23,"X ← 0 → X; ground datum Y=0",11));
 }
 out.push(line(660,105,"Legend",15),'<rect x="660" y="119" width="19" height="13" fill="#637f91"/>',line(686,130,"Retained solid",13),'<rect x="660" y="141" width="19" height="13" fill="#f5b66c"/>',line(686,152,"Removed body",13),'<rect x="660" y="163" width="19" height="13" fill="none" stroke="#b45d19" stroke-dasharray="5 3"/>',line(686,174,"Clearance box",13),line(660,204,"Cutout length: "+fmt(2*(p.wheel_radius+p.static_cutout_clearance))+" m",13),line(660,224,"Cutout top: "+fmt(2*p.wheel_radius+p.static_cutout_clearance)+" m",13),line(660,244,"Side projection includes",12),line(660,260,"inboard body behind voids.",12),line(660,276,"Use sections to inspect cuts.",12),'</g></svg>');
 return out.join('\n')+'\n';
}

const p=JSON.parse(readFileSync(process.argv[2] ?? "spec/assets/families/A02/car/parameters.json","utf8"));
if(process.argv.includes('--mesh')) console.log(JSON.stringify(study(p,false,true))); else if(process.argv.includes('--svg')) process.stdout.write(render(study(p,true))); else console.log(JSON.stringify(study(p),null,2));
