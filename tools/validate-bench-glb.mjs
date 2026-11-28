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
 need(near(vol,expectedVolume,1e-7)&&vol>0,"volume");return vol;
}
function seed(root,domain,id){let h=0xcbf29ce484222325n;const u=n=>{const a=Buffer.alloc(8);a.writeBigUInt64LE(BigInt(n));return a;};for(const b of Buffer.concat([Buffer.from("OCP-SEED-V1"),u(root),u(Buffer.byteLength(domain)),Buffer.from(domain),u(Buffer.byteLength(id)),Buffer.from(id)]))h=BigInt.asUintN(64,(h^BigInt(b))*0x100000001b3n);return h.toString();}

function expected(p){
 const w=p.width/2,d=p.seat_depth/2,h=p.seat_height,u=h-p.slat_thickness,r=u-p.rail_height,z=-p.back_reach+p.back_upright_depth;
 const parts=[],proxies=[],feet=[],box=(id,min,max,material)=>({id,min,max,material});
 proxies.push(box("seat",[-w,u,-d],[w,h,d],0),box("back",[-w,p.back_lower_edge,z],[w,p.back_height,z+p.back_slat_thickness],0));
 for(let i=0;i<p.slat_count;i++){const a=-d+i*(p.slat_width+p.slat_gap);parts.push(box("seat/slat/"+i,[-w,u,a],[w,h,a+p.slat_width],0));}
 for(let i=0;i<p.back_slat_count;i++){const a=p.back_lower_edge+i*(p.back_slat_height+p.back_slat_gap);parts.push(box("back/slat/"+i,[-w,a,z],[w,a+p.back_slat_height,z+p.back_slat_thickness],0));}
 for(const sign of [-1,1]){
 const x=sign*p.support_offset,a=x-p.support_width/2,b=x+p.support_width/2,id="frame/"+(sign<0?"negative":"positive");
 const group=[box(id+"/rail",[a,r,-p.back_reach],[b,u,d],1),box(id+"/upright",[a,u,-p.back_reach],[b,p.back_height,z],1)];
 for(const s of [-1,1]){const f=s*p.foot_offset;group.push(box(id+"/leg/"+(s<0?"rear":"front"),[a,0,f-p.leg_depth/2],[b,r,f+p.leg_depth/2],1));feet.push([x,0,f]);}
 parts.push(...group);proxies.push(...group);
 }
 const anchors=Array.from({length:p.anchor_count},(_,i)=>({id:"seat/anchor/"+i,position:[(i-(p.anchor_count-1)/2)*p.anchor_spacing,h,0],quaternion_xyzw:[0,0,0,1]}));
 return {parts,proxies,feet,anchors};
}
function boxeq(a,b,e=1e-5){return a.id===b.id&&a.material===b.material&&vec(a.min,b.min,e)&&vec(a.max,b.max,e);}
function contact(parts){
 const counts=[0,0,0,0],edges=[],e=1e-6;let pairs=0;
 for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){pairs++;const a=parts[i],b=parts[j],o=a.min.map((x,k)=>Math.min(a.max[k],b.max[k])-Math.max(x,b.min[k]));need(!o.every(x=>x>e),"component overlap");
 if(o.filter(x=>Math.abs(x)<=e).length!==1||o.filter(x=>x>e).length!==2)continue;
 const s=a.id+"|"+b.id,k=s.includes("seat/slat")&&s.includes("/rail")?0:s.includes("back/slat")&&s.includes("/upright")?1:s.includes("/rail")&&s.includes("/leg/")?2:s.includes("/rail")&&s.includes("/upright")?3:-1;need(k>=0,"unexpected contact");counts[k]++;edges.push([i,j]);}
 need(eq(counts,[12,8,4,2]),"missing contact");
 const seen=new Set(),q=[0];while(q.length){const i=q.pop();if(seen.has(i))continue;seen.add(i);for(const [a,b] of edges)if(a===i)q.push(b);else if(b===i)q.push(a);}
 need(seen.size===18,"disconnected assembly");return {pairs,counts,connected:seen.size};
}
function mesh(d,m,p){
 const {g,arrays}=d,E=expected(p);
 need(g.scene===0&&eq(g.scenes,[{nodes:Array.from({length:18},(_,i)=>i)}])&&g.nodes.length===18&&g.meshes.length===18&&g.accessors.length===72&&g.bufferViews.length===72,"scene counts");
 need(!g.animations&&!g.skins&&!g.extensionsRequired&&!g.images&&!g.textures,"static original materials");
 need(eq(g.materials.map(x=>x.name),["timber","coated-metal"])&&g.materials.every(x=>{const a=x.pbrMetallicRoughness;return a.baseColorFactor.length===4&&a.baseColorFactor.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&!a.baseColorTexture;}),"material roles");
 let totalVolume=0,triangles=0,renderVertices=0;const decoded=[];
 for(let i=0;i<18;i++){
 const box=E.parts[i],n=g.nodes[i],me=g.meshes[i],a=i*4,pr=me.primitives[0];
 need(eq(n,{name:box.id,mesh:i})&&me.name===box.id&&me.primitives.length===1&&eq(pr.attributes,{POSITION:a,NORMAL:a+1,TEXCOORD_0:a+2})&&pr.indices===a+3&&pr.material===box.material&&(pr.mode??4)===4,"component identity/material");
 need(g.accessors.slice(a,a+4).every((v,j)=>v.bufferView===a+j&&v.componentType===(j===3?5123:5126)&&v.type===["VEC3","VEC3","VEC2","SCALAR"][j]),"component accessor layout");
 const [pos,normal,uv,idx]=arrays.slice(a,a+4);need(pos.length===24&&normal.length===24&&uv.length===24&&idx.length===36,"component render counts");
 const lo=[0,1,2].map(k=>Math.min(...pos.map(x=>x[k]))),hi=[0,1,2].map(k=>Math.max(...pos.map(x=>x[k])));need(vec(lo,box.min)&&vec(hi,box.max),"component bounds");decoded.push({...box,min:lo,max:hi});
 const corners=[];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])corners.push([x,y,z]);
 const weld=pos.map(v=>{const ids=corners.flatMap((x,j)=>vec(v,x)?[j]:[]);need(ids.length===1,"corner identity");return ids[0];});
 const ts=[],used=new Set(),faces=[0,0,0,0,0,0];const ids=idx.flat();
 for(let j=0;j<36;j+=3){const t=ids.slice(j,j+3);need(t.every(k=>safe(k)&&k<24),"index range");t.forEach(k=>used.add(k));
 const [v,w,z]=t.map(k=>pos[k]),raw=cross(sub(w,v),sub(z,v)),len=norm(raw);need(len>1e-10,"face area");const unit=raw.map(x=>x/len),axis=unit.findIndex(x=>Math.abs(x)>=.99999);need(axis>=0,"axis normal");const sign=unit[axis]>0?1:0;faces[axis*2+sign]++;
 for(const k of t){const v=pos[k];need(near(v[axis],sign?hi[axis]:lo[axis])&&near(norm(normal[k]),1)&&dot(normal[k],unit)>=.99999,"normal/winding");const wanted=axis===0?[v[2],v[1]]:axis===1?[v[0],v[2]]:[v[0],v[1]];need(vec(uv[k],wanted),"UV metre phase");}
 ts.push(t.map(k=>weld[k]));}
 need(used.size===24&&faces.every(x=>x===2),"box face coverage");
 const volume=hi.reduce((v,x,k)=>v*(x-lo[k]),1);totalVolume+=closed(corners,ts,8,12,volume);triangles+=12;renderVertices+=24;
 }
 const contacts=contact(decoded);
 need(m.type_id==="A09.furniture.02"&&m.variant==="lower-back"&&m.units==="m"&&m.pivot_kind==="ground"&&eq(m.pivot,[0,0,0])&&m.lod===0&&m.logical_vertices===144&&m.logical_triangles===216&&m.render_vertices===432&&m.render_triangles===216,"manifest counts/pivot");
 need(vec(m.bounds.min,[-.85,0,-.37])&&vec(m.bounds.max,[.85,.92,.27]),"manifest envelope");
 need(m.components.length===18&&m.components.every((x,i)=>boxeq(x,E.parts[i]))&&eq(m.material_roles,["timber","coated-metal"]),"component metadata");
 const proxies=m.collision.boxes;need(m.collision.kind==="ten-box-proxy"&&proxies.length===10&&proxies.every((x,i)=>boxeq(x,E.proxies[i])),"proxy metadata");
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){const a=proxies[i],b=proxies[j];need(!a.min.every((x,k)=>Math.min(a.max[k],b.max[k])-Math.max(x,b.min[k])>1e-6),"proxy overlap");}
 for(const part of decoded){need(proxies.some(b=>part.min.every((x,k)=>x>=b.min[k]-1e-5&&part.max[k]<=b.max[k]+1e-5)),"proxy containment");}
 need(m.feet.length===4&&m.feet.every((v,i)=>vec(v,E.feet[i]))&&m.attachments.length===3&&m.attachments.every((a,i)=>a.id===E.anchors[i].id&&vec(a.position,E.anchors[i].position)&&eq(a.quaternion_xyzw,[0,0,0,1])),"feet/anchor metadata");
 need(eq(m.parameters,p),"parameter provenance");
 return {components:18,logical_vertices:144,render_vertices:renderVertices,triangles,closed_components:18,material_roles:2,component_pairs:contacts.pairs,contacts:contacts.counts,connected:contacts.connected,volume_m3:totalVolume,collision_boxes:10,collision_triangles:120,feet:4,anchors:3};
}
function load(dir){
 const bytes=readFileSync(join(dir,"bench.glb")),m=JSON.parse(readFileSync(join(dir,"manifest.json"),"utf8")),pBytes=readFileSync("spec/assets/families/A09/furniture/variants/lower-back.json"),p=JSON.parse(pBytes);
 need(m.asset_sha256===hash(bytes)&&m.parameter_sha256===hash(pBytes)&&m.nix_lock_sha256===hash(readFileSync("flake.lock"))&&m.source_revision===execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()&&m.toolchain===execFileSync("rustc",["--version"],{encoding:"utf8"}).trim(),"provenance hashes/revision");
 const manifest=JSON.parse(readFileSync("spec/assets/families/A09/furniture/manifest.json"));need(m.spec_revision===manifest.revision&&m.provenance.license==="repository LICENSE"&&m.seed_stream_version==="OCP-SEED-V1","spec/provenance revision");
 for(const d of ["geometry","materials","wear"])need(m.seeds[d]===seed(m.root_seed,d,"A09.furniture.02/lower-back"),"seed vector");
 const d=decode(bytes);need(d.g.extras.root_seed===m.root_seed,"root seed");const result=mesh(d,m,p);result.glb_bytes=bytes.length;return {bytes,m,d,result,p};
}
const [a,b,c]=process.argv.slice(2).map(load);
need(a.bytes.equals(b.bytes)&&eq(a.m,b.m),"repeatability");
need(!a.bytes.equals(c.bytes)&&eq(a.d.arrays,c.d.arrays)&&eq(a.m.collision,c.m.collision)&&eq(a.m.attachments,c.m.attachments)&&!eq(a.d.g.materials,c.d.g.materials),"material/geometry independence");
const negative=[];
function reject(name,fn){let bad=false;try{fn();}catch{bad=true;}need(bad,"negative accepted: "+name);negative.push(name);}
reject("bad GLB length",()=>{const x=Buffer.from(a.bytes);x.writeUInt32LE(x.length+1,8);decode(x);});
reject("bad index",()=>{const d=decode(a.bytes);d.arrays[3][0][0]=99;mesh(d,a.m,a.p);});
reject("reversed winding",()=>{const d=decode(a.bytes);[d.arrays[3][0],d.arrays[3][1]]=[d.arrays[3][1],d.arrays[3][0]];mesh(d,a.m,a.p);});
reject("UV phase",()=>{const d=decode(a.bytes);d.arrays[2][0][0]+=.01;mesh(d,a.m,a.p);});
reject("wrong material",()=>{const d=decode(a.bytes);d.g.meshes[0].primitives[0].material=1;mesh(d,a.m,a.p);});
reject("rail gap",()=>{const parts=expected(a.p).parts;parts[10].max[1]-=.001;contact(parts);});
reject("proxy overlap",()=>{const m=structuredClone(a.m);m.collision.boxes[0].min[1]-=.01;mesh(a.d,m,a.p);});
reject("anchor outside",()=>{const m=structuredClone(a.m);m.attachments[0].position[0]=.95;mesh(a.d,m,a.p);});
console.log(JSON.stringify({...a.result,sha256:hash(a.bytes),repeatability:true,material_geometry_independence:true,negative_tests:negative,scope:"bounded decoded static bench, not general glTF conformance or runtime import"},null,2));
