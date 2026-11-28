// Independent bounded decoder. No generator imports, npm, or general glTF certification.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const need=(v,m)=>{if(!v)throw Error(m)};
const canonical=x=>Array.isArray(x)?x.map(canonical):x!==null&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const eq=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const near=(a,b,e=1e-5)=>Math.abs(a-b)<=e;
const vec=(a,b,e=1e-5)=>a.length===b.length&&a.every((x,i)=>near(x,b[i],e));
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const norm=a=>Math.hypot(...a);
const hash=b=>createHash("sha256").update(b).digest("hex");
const safe=n=>Number.isSafeInteger(n)&&n>=0;
function decode(bytes){
 need(bytes.length>=28&&bytes.toString("ascii",0,4)==="glTF"&&bytes.readUInt32LE(4)===2&&bytes.readUInt32LE(8)===bytes.length,"GLB header");
 const j=bytes.readUInt32LE(12),b=20+j;
 need(j%4===0&&b+8<=bytes.length&&bytes.toString("ascii",16,20)==="JSON","JSON chunk");
 const n=bytes.readUInt32LE(b);
 need(n%4===0&&b+8+n===bytes.length&&bytes.toString("ascii",b+4,b+8)==="BIN\0","BIN chunk");
 const g=JSON.parse(bytes.toString("utf8",20,b)),bin=bytes.subarray(b+8);
 need(g.asset.version==="2.0"&&g.buffers.length===1&&!g.buffers[0].uri&&safe(g.buffers[0].byteLength)&&n-g.buffers[0].byteLength>=0&&n-g.buffers[0].byteLength<=3,"embedded buffer");
 need(bin.subarray(g.buffers[0].byteLength).every(x=>x===0),"BIN padding");
 const views=g.bufferViews.map(v=>{
   need(v.buffer===0&&safe(v.byteOffset??0)&&safe(v.byteLength)&&v.byteLength>0&&(v.byteOffset??0)%4===0&&(v.byteOffset??0)+v.byteLength<=g.buffers[0].byteLength&&!v.byteStride,"bufferView range");
   return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
 });
 for(let i=0;i<g.bufferViews.length;i++)for(let k=i+1;k<g.bufferViews.length;k++){const a=g.bufferViews[i],b=g.bufferViews[k];need((a.byteOffset??0)+a.byteLength<=(b.byteOffset??0)||(b.byteOffset??0)+b.byteLength<=(a.byteOffset??0),"overlapping views");}
 const arrays=g.accessors.map(a=>{
   const width={SCALAR:1,VEC2:2,VEC3:3}[a.type],size={5123:2,5126:4}[a.componentType],v=views[a.bufferView],offset=a.byteOffset??0;
   need(width&&size&&v&&safe(a.count)&&a.count>0&&safe(offset)&&offset%size===0&&!a.sparse&&!a.normalized&&offset+a.count*width*size<=v.length,"accessor range/type");
   const data=Array.from({length:a.count},(_,i)=>Array.from({length:width},(_,k)=>a.componentType===5126?v.readFloatLE(offset+(i*width+k)*size):v.readUInt16LE(offset+(i*width+k)*size)));
   need(data.flat().every(Number.isFinite),"nonfinite accessor");
   for(const [key,fn] of [["min",Math.min],["max",Math.max]])if(a[key])need(vec(a[key],Array.from({length:width},(_,k)=>fn(...data.map(v=>v[k])))),"accessor bounds");
   return data;
 });
 return {g,views,arrays,bin};
}
function closed(vertices,triangles,expectedV,expectedF,expectedVolume,euler=2){
 need(vertices.length===expectedV&&triangles.length===expectedF&&vertices.every(v=>v.length===3&&v.every(Number.isFinite)),"logical counts");
 const edges=new Map(),faces=new Set(),used=new Set(),links=new Map();let vol=0;
 for(const t of triangles){need(t.length===3&&t.every(i=>safe(i)&&i<vertices.length)&&new Set(t).size===3,"index range");const k=t.slice().sort((a,b)=>a-b).join(",");need(!faces.has(k),"duplicate face");faces.add(k);t.forEach(i=>used.add(i));
 const [a,b,c]=t.map(i=>vertices[i]);need(norm(cross(sub(b,a),sub(c,a)))>1e-10,"degenerate triangle");vol+=dot(a,cross(b,c))/6;
 for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],c=t[(j+2)%3],k=[a,b].sort((x,y)=>x-y).join(",");if(!edges.has(k))edges.set(k,[]);edges.get(k).push(a<b?1:-1);if(!links.has(a))links.set(a,new Map());const l=links.get(a);for(const [v,w] of [[b,c],[c,b]]){if(!l.has(v))l.set(v,[]);l.get(v).push(w);}}
 }
 need(used.size===vertices.length&&[...edges.values()].every(a=>a.length===2&&a[0]+a[1]===0)&&vertices.length-edges.size+triangles.length===euler,"closed edge topology");
 for(const l of links.values()){need([...l.values()].every(a=>a.length===2),"vertex link degree");const seen=new Set(),q=[l.keys().next().value];while(q.length){const v=q.pop();if(seen.has(v))continue;seen.add(v);q.push(...l.get(v));}need(seen.size===l.size,"disconnected vertex link");}
 need(near(vol,expectedVolume,1e-5)&&vol>0,"volume");return vol;
}
function seed(root,domain,id){let h=0xcbf29ce484222325n;const u=n=>{const a=Buffer.alloc(8);a.writeBigUInt64LE(BigInt(n));return a;};for(const b of Buffer.concat([Buffer.from("OCP-SEED-V1"),u(root),u(Buffer.byteLength(domain)),Buffer.from(domain),u(Buffer.byteLength(id)),Buffer.from(id)]))h=BigInt.asUintN(64,(h^BigInt(b))*0x100000001b3n);return h.toString();}


const roles=["body-paint","wheelhouse","rubber","rim-metal"],paramPath="spec/assets/families/A02/car/parameters.json";
function reference(p){
 const body=JSON.parse(execFileSync(process.execPath,["tests/sedan-partition-feasibility.mjs",paramPath,"--mesh"],{encoding:"utf8",maxBuffer:8*1024*1024}));
 need(body.vertices.length===764&&body.triangles.length===1524&&body.keys.length===357,"reference body");
 const n=p.wheel_segments,half=p.tire_width/2,r=p.wheel_radius,b=p.wheel_bore_radius,s=p.wheel_shoulder_radius,t=p.wheel_tread_half_width,rm=p.rim_half_width;
 const profile=[[-half,b],[-half,s],[-t,r],[t,r],[half,s],[half,b]];
 const objects=[{name:"body/shell",vertices:body.vertices,triangles:body.triangles,roles:body.roles,euler:2}];const frames=[];
 function orient(o){let vol=o.triangles.reduce((s,t)=>{const [a,b,c]=t.map(i=>o.vertices[i]);return s+dot(a,cross(b,c))/6;},0);if(vol<0)o.triangles.forEach(t=>{[t[1],t[2]]=[t[2],t[1]];});return o;}
 for(const [axle,track,z] of [["front",p.front_track,p.wheelbase/2],["rear",p.rear_track,-p.wheelbase/2]])for(const [side,sign] of [["right",-1],["left",1]]){
 const name="rolling/"+axle+"/"+side,center=[sign*track/2,r,z],point=(a,rad,j)=>[center[0]+a,r+rad*Math.cos(2*Math.PI*j/n),z+rad*Math.sin(2*Math.PI*j/n)];
 frames.push({id:name,position:center,quaternion_xyzw:[0,0,0,1],spin_axis:[1,0,0]});
 const tire={name:name+"/tire",vertices:profile.flatMap(([a,rad])=>Array.from({length:n},(_,j)=>point(a,rad,j))),triangles:[],euler:0,center};
 for(let i=0;i<6;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=((i+1)%6)*n+j,d=((i+1)%6)*n+(j+1)%n;tire.triangles.push([a,b,d],[a,d,c]);}
 tire.roles=tire.triangles.map(()=>2);objects.push(orient(tire));
 const rim={name:name+"/rim",vertices:[...[-rm,rm].flatMap(a=>Array.from({length:n},(_,j)=>point(a,b,j))),[center[0]-rm,r,z],[center[0]+rm,r,z]],triangles:[],euler:2,center};
 for(let j=0;j<n;j++){const k=(j+1)%n;rim.triangles.push([j,k,n+k],[j,n+k,n+j],[2*n,k,j],[2*n+1,n+j,n+k]);}
 rim.roles=rim.triangles.map(()=>3);objects.push(orient(rim));
 }
 return {objects,body,frames};
}
function orientedKey(t){const i=t.indexOf(Math.min(...t));return [t[i],t[(i+1)%3],t[(i+2)%3]].join(",");}
function uvExpected(o,t,unit,p,mat){
 if(mat<2){let a=0;for(let i=1;i<3;i++)if(Math.abs(unit[i])>=Math.abs(unit[a]))a=i;return t.map(i=>{const v=o.vertices[i];return a===0?[v[2],v[1]]:a===1?[v[0],v[2]]:[v[0],v[1]];});}
 const center=o.center,n=p.wheel_segments;
 if(mat===3&&Math.abs(unit[0])>.99999)return t.map(i=>[o.vertices[i][1]-center[1],o.vertices[i][2]-center[2]]);
 const u=t.map(i=>(i%n)/n);if(Math.max(...u)-Math.min(...u)>.5)for(let i=0;i<3;i++)if(u[i]<.5)u[i]+=1;
 if(mat===3)return t.map((j,i)=>[u[i],o.vertices[j][0]-center[0]]);
 const half=p.tire_width/2,side=p.wheel_shoulder_radius-p.wheel_bore_radius,slope=Math.hypot(half-p.wheel_tread_half_width,p.wheel_radius-p.wheel_shoulder_radius),tw=2*p.wheel_tread_half_width;
 const meridian=[0,side,side+slope,side+slope+tw,side+2*slope+tw,2*side+2*slope+tw];
 const seam=t.some(i=>Math.floor(i/n)===5)&&t.some(i=>Math.floor(i/n)===0);
 return t.map((j,i)=>{const ring=Math.floor(j/n);return [u[i],seam&&ring===0?meridian[5]+2*half:meridian[ring]];});
}
function mesh(d,m,p,R){
 const {g,arrays}=d;need(g.scene===0&&eq(g.scenes,[{nodes:Array.from({length:9},(_,i)=>i)}])&&g.nodes.length===9&&g.meshes.length===9&&g.accessors.length===40&&g.bufferViews.length===40,"scene counts");
 need(!g.animations&&!g.skins&&!g.extensionsRequired&&!g.images&&!g.textures,"static original materials");
 need(eq(g.materials.map(x=>x.name),roles)&&g.materials.every(x=>{const a=x.pbrMetallicRoughness;return a.baseColorFactor.length===4&&a.baseColorFactor[3]===1&&a.baseColorFactor.every(v=>Number.isFinite(v)&&v>=0&&v<=1);}),"material roles");
 const roleCounts=[0,0,0,0],volumes=[],all=[];let accessor=0,renderVertices=0,logicalVertices=0,triangles=0,minSeparation=Infinity,maxError=0;
 for(let i=0;i<R.objects.length;i++){
 const o=R.objects[i],me=g.meshes[i],expected=new Map(o.triangles.map((t,j)=>[orientedKey(t),o.roles[j]]));need(expected.size===o.triangles.length,"reference duplicate face");
 need(eq(g.nodes[i],{name:o.name,mesh:i})&&me.name===o.name&&me.primitives.length===(i===0?2:1),"component identity");
 const welded=o.vertices.map(v=>v.map(Math.fround));for(let a=0;a<welded.length;a++)for(let b=a+1;b<welded.length;b++)minSeparation=Math.min(minSeparation,norm(sub(welded[a],welded[b])));
 const ts=[],seen=new Set(),actual=Array(o.vertices.length).fill(null);
 for(const pr of me.primitives){
 const a=accessor;accessor+=4;need(eq(pr.attributes,{POSITION:a,NORMAL:a+1,TEXCOORD_0:a+2})&&pr.indices===a+3&&(pr.mode??4)===4,"primitive references");
 need(g.accessors.slice(a,a+4).every((v,j)=>v.bufferView===a+j&&v.componentType===(j===3?5123:5126)&&v.type===["VEC3","VEC3","VEC2","SCALAR"][j]),"accessor layout");
 const [pos,normals,uv,idx]=arrays.slice(a,a+4);need(pos.length===normals.length&&pos.length===uv.length&&idx.length===pos.length&&idx.length%3===0,"render counts");renderVertices+=pos.length;
 const weld=pos.map(v=>{const ids=welded.flatMap((x,j)=>vec(x,v,2e-6)?[j]:[]);need(ids.length===1,"unique reference vertex");const k=ids[0];maxError=Math.max(maxError,norm(sub(v,o.vertices[k])));if(actual[k])need(vec(actual[k],v,1e-7),"inconsistent render seam");else actual[k]=v;return k;});
 const ids=idx.flat(),used=new Set();
 for(let j=0;j<ids.length;j+=3){const t=ids.slice(j,j+3);need(t.every(k=>safe(k)&&k<pos.length),"index range");t.forEach(k=>used.add(k));
 const wt=t.map(k=>weld[k]),key=orientedKey(wt);need(expected.get(key)===pr.material&&!seen.has(key),"reference triangle orientation/material");seen.add(key);ts.push(wt);roleCounts[pr.material]++;
 const [v,w,z]=t.map(k=>pos[k]),raw=cross(sub(w,v),sub(z,v)),len=norm(raw);need(len>1e-10,"face area");const unit=raw.map(x=>x/len);
 const rp=wt.map(k=>o.vertices[k]),rn=cross(sub(rp[1],rp[0]),sub(rp[2],rp[0])),ru=rn.map(x=>x/norm(rn));need(dot(unit,ru)>=.99999,"decoded face direction");
 const wanted=uvExpected(o,wt,ru,p,pr.material);
 for(let k=0;k<3;k++){const v=t[k];need(near(norm(normals[v]),1)&&dot(normals[v],unit)>=.99999,"vertex normal");
 // Dominant-axis body charts may tie at analytical normal precision.
 const alternatives=[wanted[k]];if(pr.material<2){const P=o.vertices[wt[k]],mx=Math.max(...ru.map(Math.abs));for(let ax=0;ax<3;ax++)if(mx-Math.abs(ru[ax])<1e-9)alternatives.push(ax===0?[P[2],P[1]]:ax===1?[P[0],P[2]]:[P[0],P[1]]);}
 need(alternatives.some(x=>vec(uv[v],x,1e-5)),"UV chart");}
 }
 need(used.size===pos.length,"unused render vertices");
 }
 need(seen.size===expected.size&&actual.every(Boolean),"complete reference coverage");
 const expectedVolume=o.triangles.reduce((s,t)=>{const [a,b,c]=t.map(i=>o.vertices[i]);return s+dot(a,cross(b,c))/6;},0);
 volumes.push(closed(actual,ts,o.vertices.length,o.triangles.length,expectedVolume,o.euler));logicalVertices+=actual.length;triangles+=ts.length;all.push(actual);
 }
 need(accessor===40&&logicalVertices===2308&&triangles===4596&&renderVertices===13788&&eq(roleCounts,[1112,412,2304,768]),"logical/render role counts");
 need(near(volumes[0],7.8279158376615845,1e-5),"clipped body volume");
 const boxes=R.body.boxes.map(x=>({min:x.lo,max:x.hi}));need(m.clearance_boxes.length===4&&m.clearance_boxes.every((b,i)=>vec(b.min,boxes[i].min)&&vec(b.max,boxes[i].max)),"clearance metadata");
 for(let i=0;i<4;i++){const box=boxes[i],t=all[1+i*2],rim=all[2+i*2],center=R.frames[i].position;
 for(const v of [...t,...rim])need(v.every((x,k)=>x>=box.min[k]-1e-6&&x<=box.max[k]+1e-6),"wheelhouse clearance");
 const lo=[0,1,2].map(k=>Math.min(...t.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...t.map(v=>v[k])));need(near(lo[1],0)&&near(hi[1],2*p.wheel_radius)&&near(lo[2],center[2]-p.wheel_radius)&&near(hi[2],center[2]+p.wheel_radius),"ground/radial envelope");
 const n=p.wheel_segments,half=p.tire_width/2;
 for(let j=0;j<n;j++)for(let k=0;k<2;k++){const a=k===0?-p.rim_half_width:p.rim_half_width,expected=t[j].map((x,axis)=>x+(t[5*n+j][axis]-x)*(a+half)/(2*half));need(vec(rim[k*n+j],expected,1e-6),"rim bore phase/contact");}
 }
 need(m.type_id==="A02.car.01"&&m.variant==="nominal-rectangular"&&m.units==="m"&&m.pivot_kind==="ground-axle-midpoint"&&eq(m.pivot,[0,0,0])&&m.lod===0&&m.logical_vertices===logicalVertices&&m.logical_triangles===triangles&&m.render_vertices===renderVertices&&m.render_triangles===triangles&&m.primitives===10&&eq(m.material_roles,roles),"manifest counts/pivot");
 need(vec(m.bounds.min,[-.91,0,-2.47])&&vec(m.bounds.max,[.91,1.43,2.33]),"manifest bounds");
 const combined=all.flat();need(vec([0,1,2].map(k=>Math.min(...combined.map(v=>v[k]))),m.bounds.min)&&vec([0,1,2].map(k=>Math.max(...combined.map(v=>v[k]))),m.bounds.max),"actual assembly bounds");
 need(m.collision.kind==="stationary-exterior-envelope"&&eq(m.collision.boxes,[{id:"vehicle",min:[-.91,0,-2.47],max:[.91,1.43,2.33]}]),"collision envelope");
 need(m.attachments.length===4&&m.attachments.every((a,i)=>a.id===R.frames[i].id&&vec(a.position,R.frames[i].position)&&eq(a.spin_axis,[1,0,0])&&eq(a.quaternion_xyzw,[0,0,0,1])),"wheel frames");
 const keys=m.body.boundary_keys.map(k=>k.support.join(",")+"|"+k.active.join(",")).sort();
 need(eq(keys,R.body.keys)&&m.body.fragments===594&&m.body.canonical_vertices===592&&m.body.observations===4040&&m.body.max_scatter_m<1e-9&&m.body.max_residual_m<1e-9,"canonical body identity metadata");
 need(near(m.body.volumes_m3.retained,7.8279158376615845,1e-9)&&near(m.body.volumes_m3.removed,.15198524405461605,1e-9)&&eq(m.parameters,p),"parameter/volume provenance");
 return {components:9,logical_vertices:logicalVertices,render_vertices:renderVertices,triangles,role_triangles:Object.fromEntries(roles.map((r,i)=>[r,roleCounts[i]])),canonical_boundary_keys:keys.length,closed_components:9,body_volume_m3:volumes[0],wheel_volumes_m3:volumes.slice(1),max_reference_error_m:maxError,min_reference_vertex_separation_m:minSeparation,clearance_boxes:4,collision_boxes:1,wheel_frames:4};
}
function load(dir){
 const bytes=readFileSync(join(dir,"sedan.glb")),m=JSON.parse(readFileSync(join(dir,"manifest.json"),"utf8")),pBytes=readFileSync(paramPath),p=JSON.parse(pBytes),R=reference(p);
 need(m.asset_sha256===hash(bytes)&&m.parameter_sha256===hash(pBytes)&&m.nix_lock_sha256===hash(readFileSync("flake.lock"))&&m.source_revision===execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()&&m.toolchain===execFileSync("rustc",["--version"],{encoding:"utf8"}).trim(),"provenance hashes/revision");
 const manifest=JSON.parse(readFileSync("spec/assets/families/A02/car/manifest.json"));need(m.spec_revision===manifest.revision&&m.provenance.license==="repository LICENSE"&&m.seed_stream_version==="OCP-SEED-V1","spec/provenance revision");
 for(const d of ["geometry","materials","wear"])need(m.seeds[d]===seed(m.root_seed,d,"A02.car.01/nominal-rectangular"),"seed vector");
 const d=decode(bytes);need(d.g.extras.root_seed===m.root_seed,"root seed");const result=mesh(d,m,p,R);result.glb_bytes=bytes.length;return {bytes,m,d,result,p,R};
}
const [a,b,c]=process.argv.slice(2).map(load);
need(a.bytes.equals(b.bytes)&&eq(a.m,b.m),"repeatability");
need(!a.bytes.equals(c.bytes)&&eq(a.d.arrays,c.d.arrays)&&eq(a.m.collision,c.m.collision)&&eq(a.m.attachments,c.m.attachments)&&!eq(a.d.g.materials,c.d.g.materials),"material/geometry independence");
const negative=[];function reject(name,fn){let bad=false;try{fn();}catch{bad=true;}need(bad,"negative accepted: "+name);negative.push(name);}
const check=(d,m=a.m)=>mesh(d,m,a.p,a.R);
reject("bad GLB length",()=>{const x=Buffer.from(a.bytes);x.writeUInt32LE(x.length+1,8);decode(x);});
reject("bad index",()=>{const d=decode(a.bytes);d.arrays[3][0][0]=65535;check(d);});
reject("reversed winding",()=>{const d=decode(a.bytes);[d.arrays[3][0],d.arrays[3][1]]=[d.arrays[3][1],d.arrays[3][0]];check(d);});
reject("UV seam phase",()=>{const d=decode(a.bytes);d.arrays[10][0][0]+=.01;check(d);});
reject("wrong wheelhouse material",()=>{const d=decode(a.bytes);d.g.meshes[0].primitives[1].material=0;check(d);});
reject("canonical identity",()=>{const m=structuredClone(a.m);m.body.boundary_keys[0].support=[999];check(a.d,m);});
reject("wheel intrusion",()=>{const d=decode(a.bytes);d.arrays[8][0][0]+=.02;check(d);});
reject("wheel frame",()=>{const m=structuredClone(a.m);m.attachments[0].position[0]+=.1;check(a.d,m);});
console.log(JSON.stringify({...a.result,sha256:hash(a.bytes),repeatability:true,material_geometry_independence:true,negative_tests:negative,scope:"bounded decoded static sedan, not general glTF conformance or runtime import"},null,2));
