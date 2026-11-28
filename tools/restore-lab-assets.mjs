// Restore immutable G2 assets to a new staging directory; no geometry generation.
import {readFileSync,writeFileSync,readdirSync,mkdirSync,renameSync,mkdtempSync,rmSync,existsSync} from "node:fs";
import {resolve,join,dirname,basename} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {gunzipSync} from "node:zlib";
import {describeInterfaces,interfaceRows,negativeInterfaces} from "./lab-interfaces.mjs";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const records=[
 ["sidewalk","A09.road.04","sidewalk-v1","87fc42a4ff7e184c606131ddfcc072f8721317c673c824c541cfbb659dc404b1",13892,36,48],
 ["bench","A09.furniture.02","bench-v1","69f6c38230869553057b2d8501688574f624a3a28113977e10bfad5bb0d0b46d",29280,216,432],
 ["storefront","A08.commercial.01","storefront-v1","9ba66a11af879a9d0067f2cddbc02dc20a03c31a913ce9cb75268a1ea661b980",61028,432,864],
 ["sedan","A02.car.01","sedan-v1","1fe125e55633f7b1e508e14f90c13abf5385bef9b06c5bd66b96231bdc983c44",477520,4596,13788],
 ["palm","A06.palm.01","palm-v1","ef82321717b226175be4464597b671fa40ed5054727b9fc5dd631570133bf1cf",2005916,19136,57408]
];
const hash=b=>createHash("sha256").update(b).digest("hex");
const need=(v,msg)=>{if(!v)throw Error(msg)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=v=>Array.isArray(v)&&v.every(Number.isFinite);
function decode64(s){
 const x=s.replace(/\r?\n/g,"");
 need(x.length%4===0&&/^[A-Za-z0-9+/]*={0,2}$/.test(x),"invalid Base64");
 const b=Buffer.from(x,"base64");need(b.toString("base64")===x,"noncanonical Base64");return b;
}
function verify(b,digest,label){need(hash(b)===digest,"checksum mismatch: "+label);return b;}
function checksums(text){
 const out=new Map();for(const line of text.trimEnd().split("\n")){const m=line.match(/^([a-f0-9]{64})  ([A-Za-z0-9_.-]+)$/);need(m&&!out.has(m[2]),"invalid checksum list");out.set(m[2],m[1]);}return out;
}
function describe(bytes,m){
 need(bytes.length>=28&&bytes.subarray(0,4).toString()==="glTF"&&bytes.readUInt32LE(4)===2&&bytes.readUInt32LE(8)===bytes.length,"invalid GLB header");
 const n=bytes.readUInt32LE(12);need(n%4===0&&20+n+8<=bytes.length&&bytes.subarray(16,20).toString()==="JSON","invalid GLB JSON chunk");
 const g=JSON.parse(bytes.subarray(20,20+n).toString("utf8"));const binLength=bytes.readUInt32LE(20+n);
 need(bytes.subarray(24+n,28+n).toString()==="BIN\0"&&28+n+binLength===bytes.length,"invalid GLB BIN chunk");
 need(g.asset.version==="2.0"&&g.buffers.length===1&&!g.buffers[0].uri&&g.buffers[0].byteLength<=binLength&&binLength-g.buffers[0].byteLength<=3,"embedded GLB only");
 need(g.scene===0&&g.scenes.length===1&&g.nodes.every(x=>x.mesh!==undefined&&!x.children&&!x.matrix&&!x.translation&&!x.rotation&&!x.scale),"flat identity-transform v1 nodes required");
 need(eq(g.scenes[0].nodes,g.nodes.map((_,i)=>i))&&g.nodes.length===g.meshes.length,"scene node ownership");
 need(g.nodes.every((v,i)=>v.mesh===i),"unique mesh ownership");
 need(g.materials.every(x=>typeof x.name==="string")&&eq(g.materials.map(x=>x.name),m.material_roles),"material identity mismatch");
 need((g.images??[]).every(x=>x.bufferView!==undefined&&!x.uri),"external image rejected");
 const all=[],positionAccessors=new Set();let triangles=0,vertices=0,primitiveVertices=0;
 for(let i=0;i<g.nodes.length;i++){
 const node=g.nodes[i],mesh=g.meshes[node.mesh];need(typeof node.name==="string"&&node.name.length>0,"unnamed node");
 const primitives=mesh.primitives.map((pr,j)=>{
 const a=g.accessors[pr.attributes.POSITION],idx=g.accessors[pr.indices];
 need(a?.type==="VEC3"&&a.componentType===5126&&finite(a.min)&&finite(a.max)&&a.min.length===3&&a.max.length===3&&idx?.type==="SCALAR"&&idx.count%3===0&&(pr.mode??4)===4&&Number.isInteger(pr.material)&&g.materials[pr.material],"invalid primitive description");
 const p={index:j,vertices:a.count,indices:idx.count,material:g.materials[pr.material].name,min:a.min,max:a.max};all.push(p);primitiveVertices+=p.vertices;if(!positionAccessors.has(pr.attributes.POSITION)){positionAccessors.add(pr.attributes.POSITION);vertices+=p.vertices;}triangles+=p.indices/3;return p;
 });
 need(primitives.length>0,"empty mesh");
 }
 const lo=[0,1,2].map(k=>Math.min(...all.map(p=>p.min[k]))),hi=[0,1,2].map(k=>Math.max(...all.map(p=>p.max[k])));
 need(lo.every((x,i)=>x>=m.bounds.min[i]-1e-5&&hi[i]<=m.bounds.max[i]+1e-5),"manifest bounds mismatch");
 need(triangles===m.render_triangles&&vertices===m.render_vertices,"manifest geometry counts mismatch");
 return {nodes:g.nodes.map((node,i)=>({name:node.name,primitives:g.meshes[i].primitives.map(pr=>{const a=g.accessors[pr.attributes.POSITION],idx=g.accessors[pr.indices];return {vertices:a.count,indices:idx.count,material:g.materials[pr.material].name,min:a.min,max:a.max}})})),materials:g.materials.map(x=>x.name),embedded_images:(g.images??[]).length,primitives:all.length,vertices,primitive_vertices:primitiveVertices,triangles,actual_bounds:{min:lo,max:hi}};
}
function restore(output){
 need(!existsSync(output),"refuse existing output: "+output);
 need(existsSync(dirname(output)),"output parent must exist");
 const tmp=mkdtempSync(join(dirname(output),".ocp-lab-stage-"));
 try{
 const assets=[],interfaces=[];let interfaceNegatives=0;
 for(const [name,id,version,digest,size,triangles,vertices] of records){
 const dir=join(root,"assets/generated",id,version),filename=name+".glb";
 const sum=checksums(readFileSync(join(dir,"SHA256SUMS"),"utf8"));
 need(sum.get(filename)===digest,"pinned archive digest mismatch: "+name);
 const metadata=verify(readFileSync(join(dir,"manifest.json")),sum.get("manifest.json"),name+" manifest");
 const validation=verify(readFileSync(join(dir,"validation.json")),sum.get("validation.json"),name+" validation");
 const m=JSON.parse(metadata),v=JSON.parse(validation);
 need(m.type_id===id&&m.asset_sha256===digest&&m.root_seed==="42"&&m.lod===0&&m.render_triangles===triangles&&m.render_vertices===vertices&&v.sha256===digest,"archive metadata identity mismatch: "+name);
 let bytes;
 if(sum.has(filename+".gz")){
 const parts=readdirSync(dir).filter(s=>s.startsWith(filename+".gz.b64.part-")).sort();
 need(parts.length===(name==="palm"?19:3)&&parts.every((p,i)=>p===filename+".gz.b64.part-"+String(i+1).padStart(3,"0")),"archive part sequence mismatch: "+name);
 const compressed=verify(decode64(parts.map(p=>readFileSync(join(dir,p),"utf8")).join("")),sum.get(filename+".gz"),name+" compressed");
 bytes=gunzipSync(compressed,{maxOutputLength:size});
 }else bytes=decode64(readFileSync(join(dir,filename+".b64"),"utf8"));
 need(bytes.length===size,"GLB size mismatch: "+name);verify(bytes,digest,name);
 const description=describe(bytes,m);
 interfaces.push(describeInterfaces(name,m,hash(metadata)));
 interfaceNegatives+=negativeInterfaces(name,m,hash(metadata));
 const assetDir=join(tmp,name);mkdirSync(assetDir);
 writeFileSync(join(assetDir,filename),bytes);writeFileSync(join(assetDir,"manifest.json"),metadata);writeFileSync(join(assetDir,"validation.json"),validation);
 assets.push({name,type_id:id,variant:m.variant,root_seed:m.root_seed,source_revision:m.source_revision,asset_sha256:digest,manifest_sha256:hash(metadata),validation_sha256:hash(validation),glb_bytes:size,pivot:m.pivot,declared_bounds:m.bounds,...description});
 }
 const total={assets:assets.length,glb_bytes:assets.reduce((s,a)=>s+a.glb_bytes,0),vertices:assets.reduce((s,a)=>s+a.vertices,0),triangles:assets.reduce((s,a)=>s+a.triangles,0),primitives:assets.reduce((s,a)=>s+a.primitives,0),primitive_vertices:assets.reduce((s,a)=>s+a.primitive_vertices,0)};
 need(total.assets===5&&total.glb_bytes===2587636&&total.vertices===72540&&total.primitive_vertices===72588&&total.triangles===24416,"inventory totals");
 writeFileSync(join(tmp,"inventory.json"),JSON.stringify({schema_version:1,scope:"exact archived static inspection assets; no runtime import claim",total,assets},null,2)+"\n");
 // Generate small, deterministic dependency-free runtime assertions. The
 // source is data from the exact archive, not a replacement for its G2 checks.
 const rows=["OCP-LAB-IMPORT-V1"];
 for(const a of assets){rows.push(["asset",a.name,a.type_id,a.variant,a.asset_sha256,a.nodes.length,a.primitives,a.vertices,a.triangles].join("\t"));for(const n of a.nodes)for(const [j,p] of n.primitives.entries())rows.push(["primitive",a.name,n.name,j,p.vertices,p.indices,p.material,...p.min,...p.max].join("\t"));}
 writeFileSync(join(tmp,"expected.ocplab"),rows.join("\n")+"\n");
 const summary=interfaces.reduce((s,a)=>({collision_shapes:s.collision_shapes+a.collisionShapes,clearance_shapes:s.clearance_shapes+a.clearanceShapes,frames:s.frames+a.frames.length,points:s.points+a.points.length,edges:s.edges+a.lines.length}),{collision_shapes:0,clearance_shapes:0,frames:0,points:0,edges:0});
 need(eq(summary,{collision_shapes:15,clearance_shapes:4,frames:78,points:41,edges:390})&&interfaceNegatives===38,"interface totals");
 writeFileSync(join(tmp,"interfaces.ocpiface"),interfaceRows(interfaces));
 writeFileSync(join(tmp,"interfaces.json"),JSON.stringify({schema_version:1,scope:"local static diagnostic interface; no physics acceptance",summary,negative_tests:interfaceNegatives,assets:interfaces},null,2)+"\n");
 renameSync(tmp,output);console.log(JSON.stringify(total));console.log("OCP_LAB_INTERFACES_STAGED "+JSON.stringify(summary)+" negatives="+interfaceNegatives);
 }catch(e){rmSync(tmp,{recursive:true,force:true});throw e;}
}
function selfTest(){
 for(const [label,fn] of [["bad base64",()=>decode64("abcd!")==null],["duplicate digest",()=>checksums("a".repeat(64)+"  file\n"+"b".repeat(64)+"  file\n")],["digest mismatch",()=>verify(Buffer.from("bad"),"0".repeat(64),"negative")],["invalid header",()=>describe(Buffer.alloc(28),{})]]){
 let rejected=false;try{fn();}catch{rejected=true;}need(rejected,"negative accepted: "+label);
 }
 console.log("OCP_LAB_RESTORE_NEGATIVES=4");
}
if(process.argv.length!==3)throw Error("usage: node tools/restore-lab-assets.mjs NEW_DIRECTORY|--self-test");
if(process.argv[2]==="--self-test")selfTest();else restore(resolve(process.argv[2]));
