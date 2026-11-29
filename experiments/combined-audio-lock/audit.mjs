// Inspect exact registry identity and features, not just package names.
import {readFileSync} from "node:fs";
const out=process.argv[2];if(!out)throw Error("evidence directory required");
const read=p=>readFileSync(p,"utf8");
const lock=p=>read(p).split("[[package]]").slice(1).map(s=>({name:s.match(/^name = "([^"]+)"/m)?.[1],version:s.match(/^version = "([^"]+)"/m)?.[1],source:s.match(/^source = "([^"]+)"/m)?.[1]||"local",checksum:s.match(/^checksum = "([^"]+)"/m)?.[1]||null}));
const key=p=>[p.name,p.version,p.source,p.checksum].join("|");
const graphics=lock("experiments/runtime-smoke/Cargo.lock"),audio=lock("experiments/bevy-audio-fixture/Cargo.lock"),candidate=lock(out+"/Cargo.lock");
const g=new Set(graphics.map(key)),a=new Set(audio.map(key)),c=new Set(candidate.map(key));
const need=(ok,why)=>{if(!ok)throw Error(why)};
for(const name of ["bevy","bevy_audio","rodio","cpal","hound","wasm-bindgen"]){
 const expected=audio.filter(p=>p.name===name&&p.source!=="local");
 need(expected.length===1,"ambiguous audio baseline pin "+name);
 need(candidate.some(p=>key(p)===key(expected[0])),"missing verified audio pin "+name);
}
const targets={};
for(const target of ["x86_64-unknown-linux-gnu","wasm32-unknown-unknown"]){
 const m=JSON.parse(read(out+"/"+target+".json"));const nodes=m.resolve.nodes;
 const root=nodes.find(n=>n.id===m.resolve.root);need(root,"missing root");
 const reachable=new Set(),byId=new Map(nodes.map(n=>[n.id,n]));
 function visit(id){if(reachable.has(id))return;reachable.add(id);const n=byId.get(id);need(n,"unresolved node");for(const d of n.deps)visit(d.pkg);}
 visit(root.id);
 const packages=m.packages.filter(p=>reachable.has(p.id));
 const bevy=packages.find(p=>p.name==="bevy"&&p.version==="0.19.1");
 need(bevy,"missing bevy 0.19.1");
 const features=byId.get(bevy.id).features;
 for(const f of ["bevy_audio","wav","bevy_pbr","bevy_render","bevy_gltf"])need(features.includes(f),"missing feature "+f);
 if(target.startsWith("wasm"))need(features.includes("web"),"missing web feature");
 for(const name of ["bevy_audio","rodio","cpal","hound","bevy_pbr","bevy_render"])need(packages.some(p=>p.name===name),"missing runtime "+name);
 targets[target]={reachable_nodes:reachable.size,bevy_features:features,licenses:packages.map(p=>({name:p.name,version:p.version,license:p.license})).sort((x,y)=>x.name.localeCompare(y.name)||x.version.localeCompare(y.version))};
}
console.log(JSON.stringify({graphics_records:graphics.length,audio_records:audio.length,candidate_records:candidate.length,added:candidate.filter(p=>!g.has(key(p))),removed:graphics.filter(p=>!c.has(key(p))),outside_verified_union:candidate.filter(p=>p.source!=="local"&&!g.has(key(p))&&!a.has(key(p))),targets},null,2));
