// Independent bounded decoder. No generator imports, npm, or general glTF certification.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {inflateSync} from "node:zlib";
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
function png(bytes){
 need(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),"PNG signature");
 const chunks=[];let o=8;
 while(o<bytes.length){need(o+12<=bytes.length,"PNG chunk header");const n=bytes.readUInt32BE(o),end=o+12+n;need(end<=bytes.length,"PNG chunk range");const type=bytes.toString("ascii",o+4,o+8),data=bytes.subarray(o+8,o+8+n);
 let crc=0xffffffff;for(const x of bytes.subarray(o+4,o+8+n)){crc^=x;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 need((~crc>>>0)===bytes.readUInt32BE(o+8+n),"PNG CRC");chunks.push({type,data});o=end;}
 need(eq(chunks.map(x=>x.type),["IHDR","IDAT","IEND"]),"PNG chunk order");
 const h=chunks[0].data;need(h.length===13&&h.readUInt32BE(0)===1&&h.readUInt32BE(4)===2400&&eq([...h.subarray(8)],[8,2,0,0,0])&&chunks[2].data.length===0,"PNG format");
 const raw=inflateSync(chunks[1].data,{maxOutputLength:9600});need(raw.length===9600,"PNG scanline length");
 const bands=[];for(let i=0;i<2400;i++){const [filter,r,g,b]=raw.subarray(i*4,i*4+4);need(filter===0&&r===g&&g===b&&(r===135||r===255),"PNG diagnostic pixels");if(r===135)bands.push(i);}
 need(eq(bands,[599,600,1199,1200,1799,1800]),"joint ownership/width");return bands;
}
function closed(vertices,triangles,expectedV,expectedF){
 need(vertices.length===expectedV&&triangles.length===expectedF&&vertices.every(v=>v.length===3&&v.every(Number.isFinite)),"logical counts");
 const edges=new Map(),faces=new Set(),used=new Set(),links=new Map();let vol=0;
 for(const t of triangles){need(t.length===3&&t.every(i=>safe(i)&&i<vertices.length)&&new Set(t).size===3,"index range");const k=t.slice().sort((a,b)=>a-b).join(",");need(!faces.has(k),"duplicate face");faces.add(k);t.forEach(i=>used.add(i));
 const [a,b,c]=t.map(i=>vertices[i]);need(norm(cross(sub(b,a),sub(c,a)))>1e-10,"degenerate triangle");vol+=dot(a,cross(b,c))/6;
 for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],c=t[(j+2)%3],k=[a,b].sort((x,y)=>x-y).join(",");if(!edges.has(k))edges.set(k,[]);edges.get(k).push(a<b?1:-1);if(!links.has(a))links.set(a,new Map());const l=links.get(a);for(const [v,w] of [[b,c],[c,b]]){if(!l.has(v))l.set(v,[]);l.get(v).push(w);}}
 }
 need(used.size===vertices.length&&[...edges.values()].every(a=>a.length===2&&a[0]+a[1]===0)&&vertices.length-edges.size+triangles.length===2,"closed edge topology");
 for(const l of links.values()){need([...l.values()].every(a=>a.length===2),"vertex link degree");const seen=new Set(),q=[l.keys().next().value];while(q.length){const v=q.pop();if(seen.has(v))continue;seen.add(v);q.push(...l.get(v));}need(seen.size===l.size,"disconnected vertex link");}
 need(near(vol,1.08),"volume");return vol;
}
function mesh(decoded,m,p){
 const {g,arrays,views}=decoded;
 need(g.scene===0&&eq(g.scenes,[{nodes:[0]}])&&eq(g.nodes,[{name:"sidewalk-strip",mesh:0}])&&g.meshes.length===1,"scene/pivot");
 need(!g.extensionsRequired&&!g.animations&&!g.skins&&g.meshes[0].primitives.length===2,"static primitives");
 const prim=g.meshes[0].primitives,attrs={POSITION:0,NORMAL:1,TEXCOORD_0:2,TEXCOORD_1:3};
 need(prim.every((x,i)=>eq(x.attributes,attrs)&&x.material===i&&x.indices===4+i&&(x.mode??4)===4),"primitive references");
 need(g.accessors.length===6&&g.accessors.every((a,i)=>a.componentType===(i<4?5126:5123)&&a.type===["VEC3","VEC3","VEC2","VEC2","SCALAR","SCALAR"][i]),"accessor layout");
 const [pos,normals,uv,uv1]=arrays;need([pos,normals,uv,uv1].every(a=>a.length===48),"render counts");
 const expected=[];for(let i=0;i<=4;i++)for(const x of [-.9,.9])for(const dy of [-.1,0])expected.push([x,-.015*x+dy,i*1.5]);
 const welded=pos.map(v=>{const ids=expected.flatMap((e,i)=>vec(v,e,1e-4)?[i]:[]);need(ids.length===1,"vertex position");return ids[0];});
 const normal=[.015/Math.hypot(.015,1),1/Math.hypot(.015,1),0];
 const roles=[normal,normal.map(x=>-x),[1,0,0],[-1,0,0],[0,0,-1],[0,0,1]],counts=[0,0,0,0,0,0],used=new Set(),tris=[];
 for(let k=0;k<2;k++){
 const indices=arrays[4+k].flat();need(indices.length===(k===0?24:84),"index count");
 for(let j=0;j<indices.length;j+=3){
 const t=indices.slice(j,j+3);need(t.every(i=>safe(i)&&i<48),"render index range");t.forEach(i=>used.add(i));
 const [a,b,c]=t.map(i=>pos[i]),n=cross(sub(b,a),sub(c,a)),l=norm(n);need(l>1e-10,"render face area");
 const unit=n.map(x=>x/l),role=roles.findIndex(x=>dot(x,unit)>=.99999);need(role>=0&&(k===0)===(role===0),"face normal/material");counts[role]++;
 const onPlane=v=>[near(v[1],-.015*v[0],1e-4),near(v[1],-.015*v[0]-.1,1e-4),near(v[0],.9,1e-4),near(v[0],-.9,1e-4),near(v[2],0,1e-4),near(v[2],6,1e-4)][role];
 for(const i of t){const v=pos[i];need(onPlane(v),"surface placement");need(near(norm(normals[i]),1)&&dot(normals[i],unit)>=.99999,"vertex normal");need(vec(uv[i],role<2?[v[0],v[2]]:role<4?[v[2],v[1]]:[v[0],v[1]])&&vec(uv1[i],[.5,v[2]/6]),"UV route phase");}
 tris.push(t.map(i=>welded[i]));
 }}
 need(used.size===48&&eq(counts,[8,8,8,8,2,2]),"surface coverage/counts");
 const vol=closed(expected,tris,20,36);
 // Exact decoded-position volume, not merely the ideal welded coordinates.
 const actualVol=prim.reduce((sum,x)=>{const ids=arrays[x.indices].flat();for(let j=0;j<ids.length;j+=3){const [a,b,c]=ids.slice(j,j+3).map(i=>pos[i]);sum+=dot(a,cross(b,c))/6;}return sum;},0);
 need(near(actualVol,1.08),"decoded volume");
 need(eq(g.materials.map(x=>x.name),["concrete-top","concrete-support"])&&g.materials.every(x=>x.pbrMetallicRoughness.baseColorFactor.every(v=>Number.isFinite(v)&&v>=0&&v<=1)),"material roles");
 need(eq(g.materials[0].pbrMetallicRoughness.baseColorTexture,{index:0,texCoord:1})&&!g.materials[1].pbrMetallicRoughness.baseColorTexture&&eq(g.textures,[{sampler:0,source:0}])&&eq(g.samplers,[{magFilter:9728,minFilter:9728,wrapS:33071,wrapT:33071}])&&g.images.length===1&&g.images[0].mimeType==="image/png"&&!g.images[0].uri,"texture references");
 const bands=png(views[g.images[0].bufferView]);
 need(eq(g.extras.joint_centers_m,[1.5,3,4.5])&&near(g.extras.joint_width_m,.005),"joint metadata");
 need(m.type_id==="A09.road.04"&&m.variant==="nominal-four-module"&&m.lod===0&&m.units==="m"&&eq(m.pivot,[0,0,0])&&m.logical_vertices===20&&m.logical_triangles===36&&m.render_vertices===48&&m.render_triangles===36&&near(m.volume_m3,vol)&&vec(m.top_normal,normal)&&vec(m.bounds.min,[-.9,-.1135,0])&&vec(m.bounds.max,[.9,.0135,6]),"manifest dimensions");
 need(eq(m.attachments.map(a=>a.id),["near","far"])&&m.attachments.every((a,i)=>vec(a.position,[0,0,i*6])&&eq(a.quaternion_xyzw,[0,0,0,1])),"attachment frames");
 const proxy=m.collision;need(proxy.kind==="continuous-prism"&&proxy.vertices.length===8,"collision kind");
 const expectedProxy=expected.filter(v=>v[2]===0||v[2]===6);need(proxy.vertices.every(v=>expectedProxy.some(e=>vec(v,e)))&&new Set(proxy.vertices.map(v=>v.join(","))).size===8,"collision bounds");
 closed(proxy.vertices,proxy.triangles,8,12);
 need(eq(m.joint_signal.centers_m,[1.5,3,4.5])&&m.joint_signal.depth_geometry_m===0&&near(m.joint_signal.width_m,.005)&&near(m.joint_signal.texel_m,.0025),"joint collision policy");
 need(eq(m.material_roles,g.materials.map(x=>x.name))&&m.parameters.width===p.width&&eq(m.parameters,p),"parameter provenance");
 return {logical_vertices:20,render_vertices:48,triangles:36,collision_triangles:12,volume_m3:actualVol,dark_texel_rows:bands,material_roles:2,glb_bytes:decoded.bin.length+0};
}
function seed(root,domain,id){let h=0xcbf29ce484222325n;const u=n=>{const a=Buffer.alloc(8);a.writeBigUInt64LE(BigInt(n));return a;};for(const b of Buffer.concat([Buffer.from("OCP-SEED-V1"),u(root),u(Buffer.byteLength(domain)),Buffer.from(domain),u(Buffer.byteLength(id)),Buffer.from(id)]))h=BigInt.asUintN(64,(h^BigInt(b))*0x100000001b3n);return h.toString();}
function load(dir){
 const bytes=readFileSync(join(dir,"sidewalk.glb")),m=JSON.parse(readFileSync(join(dir,"manifest.json"),"utf8")),pBytes=readFileSync("spec/assets/families/A09/road/parameters.json"),p=JSON.parse(pBytes);
 need(m.asset_sha256===hash(bytes)&&m.parameter_sha256===hash(pBytes)&&m.nix_lock_sha256===hash(readFileSync("flake.lock"))&&m.source_revision===execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()&&m.toolchain===execFileSync("rustc",["--version"],{encoding:"utf8"}).trim(),"provenance hashes/revision");
 const manifest=JSON.parse(readFileSync("spec/assets/families/A09/road/manifest.json"));need(m.spec_revision===manifest.revision&&m.provenance.license==="repository LICENSE"&&m.seed_stream_version==="OCP-SEED-V1","spec/provenance revision");
 for(const d of ["geometry","materials","wear"])need(m.seeds[d]===seed(m.root_seed,d,"A09.road.04/nominal-four-module"),"seed vector");
 const d=decode(bytes);need(d.g.extras.root_seed===m.root_seed,"root seed");const result=mesh(d,m,p);result.glb_bytes=bytes.length;return {bytes,m,d,result,p};
}
const [a,b,c]=process.argv.slice(2).map(load);
need(a.bytes.equals(b.bytes)&&eq(a.m,b.m),"repeatability");
need(!a.bytes.equals(c.bytes)&&eq(a.d.arrays,c.d.arrays)&&eq(a.m.collision,c.m.collision)&&eq(a.m.attachments,c.m.attachments)&&!eq(a.d.g.materials,c.d.g.materials),"material/geometry independence");
const negative=[];
function reject(name,fn){let bad=false;try{fn();}catch{bad=true;}need(bad,"negative accepted: "+name);negative.push(name);}
reject("bad GLB length",()=>{const x=Buffer.from(a.bytes);x.writeUInt32LE(x.length+1,8);decode(x);});
reject("index range",()=>{const d=decode(a.bytes);d.arrays[4][0][0]=999;mesh(d,a.m,a.p);});
reject("reversed winding",()=>{const d=decode(a.bytes);[d.arrays[4][0],d.arrays[4][1]]=[d.arrays[4][1],d.arrays[4][0]];mesh(d,a.m,a.p);});
reject("UV phase",()=>{const d=decode(a.bytes);d.arrays[2][0][1]+=0.01;mesh(d,a.m,a.p);});
reject("PNG corruption",()=>{const d=decode(Buffer.from(a.bytes));d.views[6][50]^=1;mesh(d,a.m,a.p);});
reject("collision gap",()=>{const m=structuredClone(a.m);m.collision.vertices[0][1]+=.01;mesh(a.d,m,a.p);});
console.log(JSON.stringify({...a.result,sha256:hash(a.bytes),repeatability:true,material_geometry_independence:true,negative_tests:negative,scope:"bounded decoded staging artifact; not general glTF conformance or runtime import"},null,2));
