import {readFileSync} from "node:fs";
import {nominalMeshes} from "../tools/residential-mesh.mjs";
const root="spec/assets/families/A08/residential/",read=p=>JSON.parse(readFileSync(root+p,"utf8"));
const a=nominalMeshes(read("parameters.json"),read("components.json"),read("component-report.json")),b=nominalMeshes(read("parameters.json"),read("components.json"),read("component-report.json"));
if(JSON.stringify(a)!==JSON.stringify(b))throw Error("nonrepeatable mesh");
console.log("OCP_RESIDENTIAL_RENDER_MESH_VERIFIED "+JSON.stringify(a.map(({primitives_data,...m})=>({id:m.id,vertices:m.render_vertices,triangles:m.triangles,primitives:m.primitives}))));
