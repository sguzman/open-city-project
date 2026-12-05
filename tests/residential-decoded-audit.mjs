import {readFileSync} from "node:fs";
import {nominalMeshes} from "../tools/residential-mesh.mjs";
import {inspectResidential} from "../tools/inspect-residential-glb.mjs";
import {auditResidential} from "../tools/audit-residential-glb.mjs";
const root="spec/assets/families/A08/residential/",read=p=>JSON.parse(readFileSync(root+p,"utf8")),p=read("parameters.json"),s=read("components.json"),r=read("component-report.json"),m=nominalMeshes(p,s,r);
function negativeFixtures(bytes,baseline,report,variant){
 const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
 const json=b=>JSON.parse(String.fromCharCode(...b.subarray(20,20+view(b).getUint32(12,true))));
 function rewrite(b,mutate){
 const g=json(b);mutate(g);const str=JSON.stringify(g),len=(str.length+3)&~3,old=20+view(b).getUint32(12,true),out=new Uint8Array(20+len+b.length-old),d=view(out);
 out.set(b.subarray(0,20));d.setUint32(8,out.length,true);d.setUint32(12,len,true);out.fill(32,20,20+len);for(let i=0;i<str.length;i++)out[20+i]=str.charCodeAt(i);out.set(b.subarray(old),20+len);return out;
 }
 function binary(b,attr,mutate){
 const copy=new Uint8Array(b),g=json(copy),a=g.accessors[attr==="indices"?g.meshes[0].primitives[0].indices:g.meshes[0].primitives[0].attributes[attr]],v=g.bufferViews[a.bufferView],off=28+view(copy).getUint32(12,true)+(v.byteOffset??0)+(a.byteOffset??0);
 mutate(view(copy),off);return copy;
 }
 const fixtures=[
 ["magic",b=>{const c=new Uint8Array(b);c[0]=0;return c},"GLB header"],
 ["truncated",b=>b.slice(0,-4),"GLB header"],
 ["external buffer",b=>rewrite(b,g=>g.buffers[0].uri="external.bin"),"buffer declaration"],
 ["accessor overflow",b=>rewrite(b,g=>g.accessors[0].count+=100000),"accessor range"],
 ["index overflow",b=>binary(b,"indices",(d,o)=>d.setUint16(o,65535,true)),"primitive counts"],
 ["degenerate triangle",b=>binary(b,"indices",(d,o)=>d.setUint16(o+2,d.getUint16(o,true),true)),"triangle winding"],
 ["nonfinite normal",b=>binary(b,"NORMAL",(d,o)=>d.setFloat32(o,NaN,true)),"finite attribute"],
 ["collapsed UV",b=>binary(b,"TEXCOORD_0",(d,o)=>{for(let i=0;i<baseline.primitives_data[0].vertices.length*2;i++)d.setFloat32(o+4*i,0,true)}),"UV orientation/area"],
 ["transparent material",b=>rewrite(b,g=>g.materials[0].alphaMode="BLEND"),"material contract"],
 ["wrong anchor",b=>rewrite(b,g=>g.nodes[1].translation[0]+=1),"attachment"],
 ["duplicate anchor",b=>rewrite(b,g=>g.nodes[2].name=g.nodes[1].name),"anchor hierarchy"],
 ["root offset",b=>rewrite(b,g=>g.nodes[0].translation=[1,0,0]),"root transform"],
 ["duplicate face",b=>binary(b,"indices",(d,o)=>{for(let i=0;i<3;i++)d.setUint16(o+6+2*i,d.getUint16(o+2*i,true),true)}),"duplicate welded face"]
 ];
 return fixtures.map(([name,mutate,reason])=>{let error;try{const bad=mutate(bytes);inspectResidential(bad,baseline);auditResidential(bad,report,variant,baseline)}catch(e){error=String(e.message)}if(!error||!error.includes(reason))throw Error("fixture "+name+" expected "+reason+" got "+error);return {name,rejected:error}});
}

const dir=process.argv[2];if(!dir)throw Error("output directory required");
const results=m.map((x,i)=>{const file=i===0?"bungalow.glb":"apartment.glb",b=readFileSync(dir+"/"+file);inspectResidential(b,x);return {...auditResidential(b,r[i],p.variants[i],x),negative_fixtures:negativeFixtures(b,x,r[i],p.variants[i])}});
console.log("OCP_RESIDENTIAL_DECODED_TOPOLOGY_VERIFIED "+JSON.stringify(results));
