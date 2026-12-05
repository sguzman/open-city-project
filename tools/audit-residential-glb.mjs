export function auditResidential(bytes,report,variant,baseline){
 const need=(b,m)=>{if(!b)throw Error(m)},near=(a,b,e=1e-5)=>Math.abs(a-b)<=e,eq=(a,b)=>a.length===b.length&&a.every((v,i)=>near(v,b[i])),d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),at=20+d.getUint32(12,true),start=at+8,g=JSON.parse(String.fromCharCode(...bytes.subarray(20,at)));
 const read=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],n=a.type==="VEC3"?3:a.type==="VEC2"?2:1,off=start+(v.byteOffset??0)+(a.byteOffset??0),size=a.componentType===5126?4:2;return Array.from({length:a.count},(_,j)=>Array.from({length:n},(_,k)=>a.componentType===5126?d.getFloat32(off+(j*n+k)*size,true):d.getUint16(off+(j*n+k)*size,true)))};
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const verts=new Set(),edges=new Map(),links=new Map(),adj=new Map(),tris=new Set(),areas={},faceAreas={};let volume=0,surface=0,count=0;
 const connect=(map,a,b)=>{if(!map.has(a))map.set(a,new Set());map.get(a).add(b)};
 const key=p=>p.map(x=>x===0?0:x).join(",");
 const body=report.parts.find(x=>x.id==="body");
 for(const prim of g.meshes[0].primitives){
 const mat=g.materials[prim.material],role=mat.name;need(mat.alphaMode==="OPAQUE"&&mat.doubleSided===false&&mat.pbrMetallicRoughness.baseColorFactor.length===4&&mat.pbrMetallicRoughness.baseColorFactor.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&mat.pbrMetallicRoughness.baseColorFactor[3]===1,"material contract");
 const pos=read(prim.attributes.POSITION),norm=read(prim.attributes.NORMAL),uv=read(prim.attributes.TEXCOORD_0),indices=read(prim.indices).flat();
 for(let i=0;i<indices.length;i+=3){
 const ids=indices.slice(i,i+3),q=ids.map(k=>pos[k]),ks=q.map(key),n=cross(sub(q[1],q[0]),sub(q[2],q[0])),area=Math.hypot(...n)/2;
 need(new Set(ks).size===3&&area>1e-12,"degenerate welded face");const t=[...ks].sort().join("|");need(!tris.has(t),"duplicate welded face");tris.add(t);
 const unit=n.map(x=>x/(2*area));need(ids.every(k=>dot(unit,norm[k])>1-1e-5),"flat normal");
 for(let k=0;k<3;k++){const a=ks[k],b=ks[(k+1)%3],c=ks[(k+2)%3],e=[a,b].sort().join("|");verts.add(a);if(!edges.has(e))edges.set(e,[]);edges.get(e).push([a,b]);connect(adj,a,b);connect(adj,b,a);if(!links.has(a))links.set(a,new Map());connect(links.get(a),b,c);connect(links.get(a),c,b)}
 volume+=dot(q[0],cross(q[1],q[2]))/6;surface+=area;areas[role]=(areas[role]??0)+area;count++;
 for(const x of q)need(x[0]>=-variant.width/2-1e-5&&x[0]<=variant.width/2+1e-5&&x[1]>=-1e-5&&x[1]<=variant.height+1e-5&&x[2]>=-variant.depth/2-1e-5&&x[2]<=variant.depth/2+1e-5,"envelope");
 }
 }
 const visit=(graph,start)=>{const seen=new Set(),stack=[start];while(stack.length){const x=stack.pop();if(seen.has(x))continue;seen.add(x);stack.push(...graph.get(x))}return seen.size};
 need([...edges.values()].every(e=>e.length===2&&e[0][0]===e[1][1]&&e[0][1]===e[1][0]),"welded edge incidence");
 need(visit(adj,verts.values().next().value)===verts.size,"disconnected surface");
 for(const [k,l] of links)need([...l.values()].every(a=>a.size===2)&&visit(l,l.keys().next().value)===l.size,"vertex link "+k);
 const genus=(2-(verts.size-edges.size+count))/2;
 need(verts.size===baseline.vertices&&count===baseline.triangles&&genus===baseline.genus,"welded counts/genus");
 need(volume>0&&near(volume,baseline.volume_m3,1e-5*baseline.volume_m3)&&near(surface,baseline.surface_m2,1e-5*baseline.surface_m2),"surface/volume");
 need(Object.keys(areas).length===Object.keys(baseline.role_areas).length,"material role set");
 for(const [role,a] of Object.entries(baseline.role_areas))need(near(areas[role],a,1e-5*Math.max(1,a)),"material area "+role);
 const nodes=g.nodes.slice(1);need(nodes.length===report.anchors.length&&new Set(nodes.map(x=>x.name)).size===nodes.length&&JSON.stringify(g.nodes[0].children)===JSON.stringify(nodes.map((_,i)=>i+1)),"anchor hierarchy");
 for(const a of report.anchors){const n=nodes.find(n=>n.name===a.id),q=a.id.startsWith("entry/")?[0,0,0,1]:[-Math.SQRT1_2,0,0,Math.SQRT1_2];need(n&&!n.mesh&&!n.scale&&!n.matrix&&!n.children&&eq(n.translation,a.position)&&eq(n.rotation,q),"attachment "+a.id)}
 need(bytes.length<=(variant.id.endsWith(".01")?524288:786432),"byte cap");
 return {id:variant.id,logical_vertices:verts.size,edges:edges.size,triangles:count,genus,volume_m3:volume,surface_m2:surface,material_roles:Object.keys(areas).length,anchors:nodes.length};
}
