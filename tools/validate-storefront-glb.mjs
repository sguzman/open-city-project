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
function closed(vertices,triangles,expectedV,expectedF,expectedVolume){
 need(vertices.length===expectedV&&triangles.length===expectedF&&vertices.every(v=>v.length===3&&v.every(Number.isFinite)),"logical counts");
 const edges=new Map(),faces=new Set(),used=new Set(),links=new Map();let vol=0;
 for(const t of triangles){need(t.length===3&&t.every(i=>safe(i)&&i<vertices.length)&&new Set(t).size===3,"index range");const k=t.slice().sort((a,b)=>a-b).join(",");need(!faces.has(k),"duplicate face");faces.add(k);t.forEach(i=>used.add(i));
 const [a,b,c]=t.map(i=>vertices[i]);need(norm(cross(sub(b,a),sub(c,a)))>1e-10,"degenerate triangle");vol+=dot(a,cross(b,c))/6;
 for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],c=t[(j+2)%3],k=[a,b].sort((x,y)=>x-y).join(",");if(!edges.has(k))edges.set(k,[]);edges.get(k).push(a<b?1:-1);if(!links.has(a))links.set(a,new Map());const l=links.get(a);for(const [v,w] of [[b,c],[c,b]]){if(!l.has(v))l.set(v,[]);l.get(v).push(w);}}
 }
 need(used.size===vertices.length&&[...edges.values()].every(a=>a.length===2&&a[0]+a[1]===0)&&vertices.length-edges.size+triangles.length===2,"closed edge topology");
 for(const l of links.values()){need([...l.values()].every(a=>a.length===2),"vertex link degree");const seen=new Set(),q=[l.keys().next().value];while(q.length){const v=q.pop();if(seen.has(v))continue;seen.add(v);q.push(...l.get(v));}need(seen.size===l.size,"disconnected vertex link");}
 need(near(vol,expectedVolume,1e-5)&&vol>0,"volume");return vol;
}
function seed(root,domain,id){let h=0xcbf29ce484222325n;const u=n=>{const a=Buffer.alloc(8);a.writeBigUInt64LE(BigInt(n));return a;};for(const b of Buffer.concat([Buffer.from("OCP-SEED-V1"),u(root),u(Buffer.byteLength(domain)),Buffer.from(domain),u(Buffer.byteLength(id)),Buffer.from(id)]))h=BigInt.asUintN(64,(h^BigInt(b))*0x100000001b3n);return h.toString();}


const roles=["opaque_wall","roof","trim","glazing","door","base_panel","sign_backing"];
const expectedCounts=[230,18,132,24,12,4,12];
const paramPath="spec/assets/families/A08/commercial/parameters.json";
function expectedBoxes(){
 const report=JSON.parse(execFileSync("jq",["-e","-f","tools/validate-storefront-study.jq",paramPath],{encoding:"utf8"}));
 return JSON.parse(execFileSync("jq",["--argjson","report",JSON.stringify([report]),"-f","tools/storefront-study-boxes.jq",paramPath],{encoding:"utf8"}));
}
function boxeq(a,b){return a.id===b.id&&vec(a.min,b.min)&&vec(a.max,b.max);}
function contacts(b,p){
 const e=1e-6,adj=[];let pairs=0,area=0;
 for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){
 const a=b[i],c=b[j],o=a.min.map((v,k)=>Math.min(a.max[k],c.max[k])-Math.max(v,c.min[k]));pairs++;
 need(!o.every(x=>x>e),"component overlap");
 if(o.filter(x=>Math.abs(x)<=e).length===1&&o.filter(x=>x>e).length===2){adj.push([i,j]);area+=o.filter(x=>x>e).reduce((s,x)=>s*x,1);}
 }
 need(adj.length===86&&near(area,25.4398,1e-4),"contact adjacency/area");
 const q=[0],seen=new Set();while(q.length){const i=q.pop();if(seen.has(i))continue;seen.add(i);for(const [a,c] of adj)if(a===i)q.push(c);else if(c===i)q.push(a);}
 need(seen.size===32,"disconnected shell");
 const z=-p.facade.glazing_recess-p.facade.glazing_thickness/2,slice=b.filter(a=>z>a.min[2]+e&&z<a.max[2]-e);
 const grid=a=>[...new Set(a.map(x=>Math.round(x/e)))].sort((a,b)=>a-b).map(x=>x*e);
 const xs=grid(slice.flatMap(a=>[a.min[0],a.max[0]])),ys=grid(slice.flatMap(a=>[a.min[1],a.max[1]]));let cells=0,sectionArea=0;
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){const x=(xs[i]+xs[i-1])/2,y=(ys[j]+ys[j-1])/2;need(slice.filter(a=>x>a.min[0]&&x<a.max[0]&&y>a.min[1]&&y<a.max[1]).length===1,"facade section gap/overlap");cells++;sectionArea+=(xs[i]-xs[i-1])*(ys[j]-ys[j-1]);}
 need(cells===130&&near(sectionArea,25.92,1e-4),"section coverage");
 return {pairs,adjacencies:adj.length,contact_area_m2:area,section_cells:cells,section_area_m2:sectionArea,connected:seen.size};
}
function mesh(d,m,p,E){
 const {g,arrays}=d;
 need(g.scene===0&&eq(g.scenes,[{nodes:Array.from({length:32},(_,i)=>i)}])&&g.nodes.length===32&&g.meshes.length===32,"scene counts");
 need(!g.animations&&!g.skins&&!g.extensionsRequired&&!g.images&&!g.textures,"static original materials");
 need(eq(g.materials.map(x=>x.name),roles)&&g.materials.every(x=>{const a=x.pbrMetallicRoughness;return a.baseColorFactor.length===4&&a.baseColorFactor[3]===1&&a.baseColorFactor.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&!a.baseColorTexture&&(x.alphaMode??"OPAQUE")==="OPAQUE";}),"material roles");
 let totalV=0,totalF=0,renderV=0,primitives=0,cuts=0,volume=0,accessor=0,signArea=0,baseArea=0;const roleCounts=roles.map(()=>0),decoded=[];
 for(let i=0;i<32;i++){
 const b=E[i],me=g.meshes[i];need(eq(g.nodes[i],{name:b.id,mesh:i})&&me.name===b.id,"component identity");
 const base=b.id==="roof"?1:b.id.endsWith("/glass")?3:b.id==="entry/leaf"?4:/\/(jamb-[ab]|sill|head)$/.test(b.id)?2:0;
 const front=near(b.max[2],0),sign=front&&(base===0||base===1),f=p.facade;
 const ys=[b.min[1],...(sign?[f.sign_band_bottom,f.sign_band_top].filter(y=>y>b.min[1]+1e-9&&y<b.max[1]-1e-9):[]),b.max[1]];
 cuts+=ys.length-2;
 const corners=[];for(const y of ys)for(const x of [b.min[0],b.max[0]])for(const z of [b.min[2],b.max[2]])corners.push([x,y,z].map(Math.fround));
 const rectangles=[];
 function rect(axis,side,level,low,high,material){
 const coords=corners.flatMap((v,i)=>near(v[axis],side?b.max[axis]:b.min[axis])&&(axis===1||v[1]>=low-1e-6&&v[1]<=high+1e-6)?[i]:[]);
 need(coords.length===4,"expected rectangle corners");
 const other=[0,1,2].filter(k=>k!==axis);const area=other.reduce((s,k)=>s*(Math.max(...coords.map(j=>corners[j][k]))-Math.min(...coords.map(j=>corners[j][k]))),1);
 rectangles.push({axis,side,level,coords,area,material,triangles:[],actualArea:0});
 }
 rect(1,0,-1,0,0,base);rect(1,1,-1,0,0,base);
 for(let j=1;j<ys.length;j++){const lo=ys[j-1],hi=ys[j],mid=(lo+hi)/2;
 rect(0,0,j,lo,hi,base);rect(0,1,j,lo,hi,base);rect(2,0,j,lo,hi,base);
 const mat=sign&&mid>=f.sign_band_bottom&&mid<=f.sign_band_top?6:front&&b.id.endsWith("/bulkhead")?5:base;
 rect(2,1,j,lo,hi,mat);
 }
 const allPos=[],triangles=[],materials=new Set();
 for(const pr of me.primitives){
 const a=accessor;accessor+=4;primitives++;
 need(!materials.has(pr.material)&&safe(pr.material)&&pr.material<7,"duplicate/invalid material primitive");materials.add(pr.material);
 need(eq(pr.attributes,{POSITION:a,NORMAL:a+1,TEXCOORD_0:a+2})&&pr.indices===a+3&&(pr.mode??4)===4,"primitive references");
 need(g.accessors.slice(a,a+4).every((v,j)=>v.bufferView===a+j&&v.componentType===(j===3?5123:5126)&&v.type===["VEC3","VEC3","VEC2","SCALAR"][j]),"accessor layout");
 const [pos,normals,uv,idx]=arrays.slice(a,a+4);need(pos.length===normals.length&&pos.length===uv.length&&idx.length%3===0,"render counts");renderV+=pos.length;allPos.push(...pos);
 const weld=pos.map(v=>{const ids=corners.flatMap((c,i)=>vec(v,c,1e-6)?[i]:[]);need(ids.length===1,"ring corner identity");return ids[0];});
 const ids=idx.flat(),used=new Set();
 for(let j=0;j<ids.length;j+=3){
 const t=ids.slice(j,j+3);need(t.every(k=>safe(k)&&k<pos.length),"index range");t.forEach(k=>used.add(k));
 const [v,w,z]=t.map(k=>pos[k]),raw=cross(sub(w,v),sub(z,v)),len=norm(raw);need(len>1e-10,"face area");const unit=raw.map(x=>x/len),axis=unit.findIndex(x=>Math.abs(x)>=.99999);need(axis>=0,"axis normal");const side=unit[axis]>0?1:0,wt=t.map(k=>weld[k]);
 const matches=rectangles.filter(r=>r.axis===axis&&r.side===side&&wt.every(k=>r.coords.includes(k)));need(matches.length===1,"nonconforming ring triangle");const rec=matches[0];need(rec.material===pr.material,"face material ownership");rec.triangles.push(wt);rec.actualArea+=len/2;
 for(const k of t){const v=pos[k];need(near(norm(normals[k]),1)&&dot(normals[k],unit)>=.99999,"vertex normal");need(vec(uv[k],axis===0?[v[2],v[1]]:axis===1?[v[0],v[2]]:[v[0],v[1]]),"UV metre phase");}
 triangles.push(wt);roleCounts[pr.material]++;if(pr.material===6)signArea+=len/2;if(pr.material===5)baseArea+=len/2;
 }
 need(used.size===pos.length,"unused vertices");
 }
 for(const rec of rectangles){need(rec.triangles.length===2&&near(rec.actualArea,rec.area,1e-5)&&new Set(rec.triangles.flat()).size===4,"rectangle coverage");const [a,b]=rec.triangles;const shared=a.filter(x=>b.includes(x));need(shared.length===2,"rectangle diagonal");const delta=sub(corners[shared[0]],corners[shared[1]]);need(delta.filter(x=>Math.abs(x)>1e-6).length===2,"non-diagonal split");}
 const lo=[0,1,2].map(k=>Math.min(...allPos.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...allPos.map(v=>v[k])));need(vec(lo,b.min)&&vec(hi,b.max),"component bounds");
 decoded.push({id:b.id,min:lo,max:hi});const v=hi.reduce((s,x,k)=>s*(x-lo[k]),1);volume+=closed(corners,triangles,4*ys.length,8*(ys.length-1)+4,v);totalV+=corners.length;totalF+=triangles.length;
 }
 need(accessor===g.accessors.length&&accessor===g.bufferViews.length&&cuts===6&&totalV===280&&totalF===432&&eq(roleCounts,expectedCounts),"topology/material budgets");need(near(signArea,3.3,1e-5)&&near(baseArea,1.8,1e-5),"sign/base area");
 const contact=contacts(decoded,p);
 need(m.type_id==="A08.commercial.01"&&m.variant==="nominal-closed"&&m.units==="m"&&m.pivot_kind==="frontage-ground"&&eq(m.pivot,[0,0,0])&&m.lod===0&&m.interior_access===false&&m.logical_vertices===totalV&&m.logical_triangles===totalF&&m.render_vertices===renderV&&m.render_triangles===totalF&&m.primitives===primitives,"manifest counts/pivot");
 need(vec(m.bounds.min,[-3,-.12,-8])&&vec(m.bounds.max,[3,4.2,0])&&m.components.length===32&&m.components.every((b,i)=>boxeq(b,E[i]))&&eq(m.material_roles,roles),"manifest components");
 const proxy=[{id:"shell",min:[-3,0,-8],max:[3,4.2,0]},{id:"foundation",min:[-3,-.12,-8],max:[3,0,0]}];
 need(m.collision.kind==="closed-exterior-proxy"&&m.collision.boxes.length===2&&m.collision.boxes.every((b,i)=>boxeq(b,proxy[i])),"collision bounds");
 for(const b of decoded)need(proxy.some(c=>b.min.every((x,k)=>x>=c.min[k]-1e-5&&b.max[k]<=c.max[k]+1e-5)),"collision coverage");
 const frames=[["threshold",[0,0,0]],["sign",[0,3.375,0]],["roof",[0,3.75,-4]],["edge/negative-x",[-3,0,0]],["edge/positive-x",[3,0,0]]];
 need(m.attachments.length===5&&m.attachments.every((a,i)=>a.id===frames[i][0]&&vec(a.position,frames[i][1])&&eq(a.quaternion_xyzw,[0,0,0,1])),"attachment frames");
 need(eq(m.parameters,p),"parameter provenance");
 return {components:32,closed_components:32,logical_vertices:totalV,render_vertices:renderV,triangles:totalF,primitives,material_splits:cuts,role_triangles:Object.fromEntries(roles.map((r,i)=>[r,roleCounts[i]])),sign_area_m2:signArea,base_area_m2:baseArea,volume_m3:volume,...contact,collision_boxes:2,attachments:5};
}
function load(dir){
 const bytes=readFileSync(join(dir,"storefront.glb")),m=JSON.parse(readFileSync(join(dir,"manifest.json"),"utf8")),pBytes=readFileSync(paramPath),p=JSON.parse(pBytes),E=expectedBoxes();
 need(m.asset_sha256===hash(bytes)&&m.parameter_sha256===hash(pBytes)&&m.nix_lock_sha256===hash(readFileSync("flake.lock"))&&m.source_revision===execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()&&m.toolchain===execFileSync("rustc",["--version"],{encoding:"utf8"}).trim(),"provenance hashes/revision");
 const manifest=JSON.parse(readFileSync("spec/assets/families/A08/commercial/manifest.json"));need(m.spec_revision===manifest.revision&&m.provenance.license==="repository LICENSE"&&m.seed_stream_version==="OCP-SEED-V1","spec/provenance revision");
 for(const d of ["geometry","materials","wear"])need(m.seeds[d]===seed(m.root_seed,d,"A08.commercial.01/nominal-closed"),"seed vector");
 const d=decode(bytes);need(d.g.extras.root_seed===m.root_seed,"root seed");const result=mesh(d,m,p,E);result.glb_bytes=bytes.length;return {bytes,m,d,result,p,E};
}
const [a,b,c]=process.argv.slice(2).map(load);
need(a.bytes.equals(b.bytes)&&eq(a.m,b.m),"repeatability");
need(!a.bytes.equals(c.bytes)&&eq(a.d.arrays,c.d.arrays)&&eq(a.m.collision,c.m.collision)&&eq(a.m.attachments,c.m.attachments)&&!eq(a.d.g.materials,c.d.g.materials),"material/geometry independence");
const negative=[];
function reject(name,fn){let bad=false;try{fn();}catch{bad=true;}need(bad,"negative accepted: "+name);negative.push(name);}
const check=(d,m=a.m)=>mesh(d,m,a.p,a.E);
reject("bad GLB length",()=>{const x=Buffer.from(a.bytes);x.writeUInt32LE(x.length+1,8);decode(x);});
reject("bad index",()=>{const d=decode(a.bytes);d.arrays[3][0][0]=999;check(d);});
reject("reversed winding",()=>{const d=decode(a.bytes);[d.arrays[3][0],d.arrays[3][1]]=[d.arrays[3][1],d.arrays[3][0]];check(d);});
reject("UV phase",()=>{const d=decode(a.bytes);d.arrays[2][0][0]+=.01;check(d);});
reject("wrong sign material",()=>{const d=decode(a.bytes);d.g.meshes.find(m=>m.primitives.some(p=>p.material===6)).primitives.find(p=>p.material===6).material=5;check(d);});
reject("missing glazing strip",()=>{const e=structuredClone(a.E);e.find(b=>b.id==="display-left/glass").max[0]-=.01;contacts(e,a.p);});
reject("collision envelope",()=>{const m=structuredClone(a.m);m.collision.boxes[0].max[1]-=.1;check(a.d,m);});
reject("misaligned attachment",()=>{const m=structuredClone(a.m);m.attachments[4].position[0]+=.1;check(a.d,m);});
console.log(JSON.stringify({...a.result,sha256:hash(a.bytes),repeatability:true,material_geometry_independence:true,negative_tests:negative,scope:"bounded decoded static storefront, not general glTF conformance or runtime import"},null,2));
