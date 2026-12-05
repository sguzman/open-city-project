export function encodeResidential(mesh,report){
 const need=(x,m)=>{if(!x)throw Error(m)},chunks=[],views=[],accessors=[],materials=[],primitives=[];let offset=0;
 const palette={wall:[.76,.65,.48,1],base:[.43,.45,.44,1],frame:[.9,.88,.8,1],"closed-door":[.29,.19,.11,1],"opaque-glazing":[.12,.24,.32,1],roof:[.43,.26,.18,1],"porch-platform":[.55,.48,.36,1],"porch-support":[.65,.56,.42,1]};
 function append(values,type,components,target){
 const size=type===5126?4:2,n=values.length/components;need(Number.isInteger(n)&&n>0,"accessor shape");
 const padding=(4-offset%4)%4;if(padding){chunks.push(new Uint8Array(padding));offset+=padding}
 const bytes=new Uint8Array(values.length*size),d=new DataView(bytes.buffer);
 for(let i=0;i<values.length;i++){const v=values[i];need(Number.isFinite(v),"nonfinite");if(type===5126)d.setFloat32(i*size,v,true);else{need(Number.isInteger(v)&&v>=0&&v<65536,"index range");d.setUint16(i*size,v,true)}}
 const vi=views.length;views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});chunks.push(bytes);offset+=bytes.length;
 const acc={bufferView:vi,componentType:type,count:n,type:components===3?"VEC3":components===2?"VEC2":"SCALAR"};
 if(target===34962&&components===3&&arguments[4]==="POSITION"){acc.min=[0,1,2].map(k=>Math.min(...values.filter((_,i)=>i%3===k).map(Math.fround)));acc.max=[0,1,2].map(k=>Math.max(...values.filter((_,i)=>i%3===k).map(Math.fround)))}
 accessors.push(acc);return accessors.length-1;
 }
 for(const g of mesh.primitives_data){
 need(palette[g.role],"unknown material");
 const material=materials.length;materials.push({name:g.role,pbrMetallicRoughness:{baseColorFactor:palette[g.role],metallicFactor:0,roughnessFactor:.85},alphaMode:"OPAQUE",doubleSided:false});
 const attributes={POSITION:append(g.vertices.flatMap(v=>v.position),5126,3,34962,"POSITION"),NORMAL:append(g.vertices.flatMap(v=>v.normal),5126,3,34962),TEXCOORD_0:append(g.vertices.flatMap(v=>v.uv),5126,2,34962)};
 primitives.push({attributes,indices:append(g.indices,5123,1,34963),material,mode:4});
 }
 const anchors=report.anchors.map(a=>({name:a.id,translation:a.position.map(x=>Math.abs(x)<1e-9?0:x),rotation:a.id.startsWith("entry/")?[0,0,0,1]:[-Math.SQRT1_2,0,0,Math.SQRT1_2]}));
 const nodes=[{name:mesh.id,mesh:0,children:anchors.map((_,i)=>i+1)},...anchors];
 const gltf={asset:{version:"2.0",generator:"Open City residential nominal v1"},scene:0,scenes:[{nodes:[0]}],nodes,meshes:[{name:mesh.id,primitives}],materials,accessors,bufferViews:views,buffers:[{byteLength:offset}]};
 // JSON is ASCII by construction (all identifiers and metadata above).
 const json=JSON.stringify(gltf);need([...json].every(c=>c.charCodeAt(0)<128),"non-ASCII metadata");
 const jlen=(json.length+3)&~3,blen=(offset+3)&~3,bytes=new Uint8Array(12+8+jlen+8+blen),d=new DataView(bytes.buffer);
 d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,bytes.length,true);d.setUint32(12,jlen,true);d.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jlen);for(let i=0;i<json.length;i++)bytes[20+i]=json.charCodeAt(i);
 const at=20+jlen;d.setUint32(at,blen,true);d.setUint32(at+4,0x004e4942,true);let pos=at+8;for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.length}
 need(pos===at+8+offset,"binary offset");
 return bytes;
}
