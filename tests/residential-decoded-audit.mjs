import {readFileSync} from "node:fs";
import {nominalMeshes} from "../tools/residential-mesh.mjs";
import {inspectResidential} from "../tools/inspect-residential-glb.mjs";
import {auditResidential} from "../tools/audit-residential-glb.mjs";
const root="spec/assets/families/A08/residential/",read=p=>JSON.parse(readFileSync(root+p,"utf8")),p=read("parameters.json"),s=read("components.json"),r=read("component-report.json"),m=nominalMeshes(p,s,r);
const dir=process.argv[2];if(!dir)throw Error("output directory required");
const results=m.map((x,i)=>{const file=i===0?"bungalow.glb":"apartment.glb",b=readFileSync(dir+"/"+file);inspectResidential(b,x);return auditResidential(b,r[i],p.variants[i],x)});
console.log("OCP_RESIDENTIAL_DECODED_TOPOLOGY_VERIFIED "+JSON.stringify(results));
