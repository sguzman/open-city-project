import {readFileSync,mkdtempSync,writeFileSync,renameSync,rmSync,existsSync} from "node:fs";
import {dirname,resolve,join} from "node:path";
import {createHash} from "node:crypto";
import {nominalMeshes} from "./residential-mesh.mjs";
import {encodeResidential} from "./residential-glb.mjs";
import {inspectResidential} from "./inspect-residential-glb.mjs";
const root="spec/assets/families/A08/residential/",hash=b=>createHash("sha256").update(b).digest("hex"),pins={"parameters.json":"947e31cded1ff10deaa0fd501dea16bed88c90d4","components.json":"bd536e5e2835518fd7ce47909dd23d688efe11e0","component-report.json":"a1bd1f4df576d696c24c2dfef937b8f3015bc660"};
const read=name=>{const b=readFileSync(root+name),id=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");if(id!==pins[name])throw Error("unpinned nominal input "+name);return JSON.parse(b)};
if(process.argv.length!==3)throw Error("usage: node tools/export-residential.mjs NEW_OUTPUT_DIR");
const out=resolve(process.argv[2]);if(existsSync(out))throw Error("refuse existing output");
const p=read("parameters.json"),s=read("components.json"),r=read("component-report.json"),meshes=nominalMeshes(p,s,r),staged=[];
for(const [i,m] of meshes.entries()){const bytes=encodeResidential(m,r[i]),d=inspectResidential(bytes,m);if(bytes.length>[524288,786432][i])throw Error("GLB budget");const file=i===0?"bungalow.glb":"apartment.glb";staged.push({file,bytes,manifest:{schema_version:1,type_id:m.id,variant:"nominal-v1",generator:"residential-v1",generator_source_sha256:Object.fromEntries(["tools/residential-mesh.mjs","tools/residential-glb.mjs","tools/export-residential.mjs"].map(path=>[path,hash(readFileSync(path))])),input_blobs:pins,source_revision:"91fff7e3a80c1ac79d6b70aa4e8f0cef40cda9b1",provenance:{kind:"original-project-geometry",license:"PCL-1.0-Draft-2",reference_only:"campaigns/C04-assets/research/A08/residential/references.md",external_geometry:false},units:"m",forward:"+Z",up:"+Y",pivot:[0,0,0],seed:null,attachments:d.anchors,proxies:r[i].proxies,artifact:file,sha256:hash(bytes),bytes:bytes.length,vertices:d.vertices,triangles:d.triangles,primitives:d.primitives,validation:"initial decode checks only; G2 pending"}})}
const temp=mkdtempSync(join(dirname(out),".residential-stage-"));try{for(const x of staged){writeFileSync(join(temp,x.file),x.bytes);writeFileSync(join(temp,x.file+".json"),JSON.stringify(x.manifest,null,2)+"\n")}if(existsSync(out))throw Error("refuse existing output");renameSync(temp,out)}finally{if(existsSync(temp))rmSync(temp,{recursive:true,force:true})}
console.log("OCP_RESIDENTIAL_GLB_EXPORTED "+JSON.stringify(staged.map(x=>x.manifest)));
