export function inspectResidential(bytes,expected){
 const need=(b,m)=>{if(!b)throw Error(m)},d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 need(bytes.length>=28&&d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===bytes.length,"GLB header");
 const jl=d.getUint32(12,true),at=20+jl;need(jl%4===0&&at+8<=bytes.length&&d.getUint32(16,true)===0x4e4f534a,"JSON chunk");
 const g=JSON.parse(String.fromCharCode(...bytes.subarray(20,at)));const bl=d.getUint32(at,true),start=at+8;
 need(bl%4===0&&start+bl===bytes.length&&d.getUint32(at+4,true)===0x004e4942,"BIN chunk");
 need(g.asset.version==="2.0"&&g.buffers.length===1&&!g.buffers[0].uri&&g.buffers[0].byteLength<=bl&&bl-g.buffers[0].byteLength<4,"buffer declaration");
 need(!g.images&&!g.textures&&g.meshes.length===1&&g.scene===0&&JSON.stringify(g.scenes[0].nodes)==="[0]","scene resources");
 let vertices=0,triangles=0;const roles=[],used=new Set();
 function read(index,type,shape,target){
 const a=g.accessors[index],v=g.bufferViews[a?.bufferView],n=shape==="VEC3"?3:shape==="VEC2"?2:1,size=type===5126?4:2;
 need(a&&v&&a.componentType===type&&a.type===shape&&Number.isInteger(a.count)&&a.count>0&&!a.sparse&&!a.normalized&&v.buffer===0&&v.target===target&&!v.byteStride,"accessor declaration");
 const off=(v.byteOffset??0)+(a.byteOffset??0),len=a.count*n*size;need(off%4===0&&off>=0&&len===v.byteLength&&off+len<=g.buffers[0].byteLength,"accessor range");
 need(!used.has(a.bufferView),"shared buffer view");used.add(a.bufferView);
 const out=[];for(let i=0;i<a.count*n;i++){const x=type===5126?d.getFloat32(start+off+i*size,true):d.getUint16(start+off+i*size,true);need(Number.isFinite(x),"finite attribute");out.push(x)}
 return {a,out,n};
 }
 const intervals=g.bufferViews.map(v=>[v.byteOffset??0,(v.byteOffset??0)+v.byteLength]).sort((a,b)=>a[0]-b[0]);need(intervals.every((v,i)=>v[0]>=0&&v[1]<=g.buffers[0].byteLength&&(i===0||v[0]>=intervals[i-1][1])),"overlap");
 for(const p of g.meshes[0].primitives){
 const role=g.materials[p.material]?.name;need(role&&!roles.includes(role)&&p.mode===4,"primitive role");roles.push(role);
 const pos=read(p.attributes.POSITION,5126,"VEC3",34962),norm=read(p.attributes.NORMAL,5126,"VEC3",34962),uv=read(p.attributes.TEXCOORD_0,5126,"VEC2",34962),ind=read(p.indices,5123,"SCALAR",34963);
 const n=pos.a.count;need(norm.a.count===n&&uv.a.count===n&&ind.out.length%3===0&&ind.out.every(x=>x<n),"primitive counts");
 for(let k=0;k<3;k++){const v=pos.out.filter((_,i)=>i%3===k);need(pos.a.min[k]===Math.min(...v)&&pos.a.max[k]===Math.max(...v),"position bounds")}
 for(let i=0;i<n;i++)need(Math.abs(Math.hypot(...norm.out.slice(3*i,3*i+3))-1)<1e-5,"normal length");
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 for(let i=0;i<ind.out.length;i+=3){const ids=ind.out.slice(i,i+3),q=ids.map(k=>pos.out.slice(3*k,3*k+3)),t=ids.map(k=>uv.out.slice(2*k,2*k+2)),n0=cross(sub(q[1],q[0]),sub(q[2],q[0])),area=Math.hypot(...n0)/2;
 need(area>1e-12&&ids.every(k=>dot(n0,norm.out.slice(3*k,3*k+3))>0),"triangle winding");
 const a=sub(t[1],t[0]),b=sub(t[2],t[0]),ua=(a[0]*b[1]-a[1]*b[0])/2;need(ua>0&&Math.abs(ua-area)<=1e-5*Math.max(1,area),"UV orientation/area");
 }
 vertices+=n;triangles+=ind.out.length/3;
 }
 need(vertices===expected.render_vertices&&triangles===expected.triangles&&roles.length===expected.primitives&&used.size===g.bufferViews.length,"nominal counts");
 need(g.nodes[0].name===expected.id&&g.nodes[0].mesh===0&&!g.nodes[0].rotation&&!g.nodes[0].translation&&!g.nodes[0].scale,"root transform");
 return {id:expected.id,bytes:bytes.length,vertices,triangles,primitives:roles.length,roles,anchors:g.nodes.slice(1)};
}
