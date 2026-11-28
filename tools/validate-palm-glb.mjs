// Independent bounded decoder. No generator imports, npm, or general glTF certification.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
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
function topology(vertices,triangles,open){
 const edges=new Map(),faces=new Set(),links=vertices.map(()=>new Map());let vol=0;
 for(const t of triangles){need(t.length===3&&t.every(i=>safe(i)&&i<vertices.length)&&new Set(t).size===3,"index range");
 const key=[...t].sort((a,b)=>a-b).join(",");need(!faces.has(key),"duplicate face");faces.add(key);
 const [a,b,c]=t.map(i=>vertices[i]);need(norm(cross(sub(b,a),sub(c,a)))>1e-10,"degenerate face");vol+=dot(a,cross(b,c))/6;
 for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],c=t[(j+2)%3],key=[a,b].sort((x,y)=>x-y).join(",");if(!edges.has(key))edges.set(key,[]);edges.get(key).push(a<b?1:-1);const l=links[a];for(const [v,w] of [[b,c],[c,b]]){if(!l.has(v))l.set(v,[]);l.get(v).push(w);}}
 }
 const boundary=vertices.map(()=>0);let count=0;
 for(const [key,d] of edges){if(d.length===1&&open){count++;for(const i of key.split(",").map(Number))boundary[i]++;}else need(d.length===2&&d[0]+d[1]===0,"edge incidence");}
 need(count===(open?196:0)&&vertices.length-edges.size+triangles.length===(open?1:2)&&boundary.every(n=>n===0||n===2),"Euler/boundary");
 for(let i=0;i<links.length;i++){const l=links[i];need(l.size>0&&[...l.values()].every(a=>a.length===1||a.length===2)&&[...l.values()].filter(a=>a.length===1).length===boundary[i],"vertex link degree");const seen=new Set(),q=[l.keys().next().value];while(q.length){const x=q.pop();if(seen.has(x))continue;seen.add(x);q.push(...l.get(x));}need(seen.size===l.size,"vertex link connectivity");}
 const seen=new Set(),q=[0];while(q.length){const x=q.pop();if(seen.has(x))continue;seen.add(x);q.push(...links[x].keys());}need(seen.size===vertices.length,"component connectivity");
 if(!open)need(vol>0,"solid volume");return {vol,boundary:count};
}
function seed(root,domain,id){let h=0xcbf29ce484222325n;const u=n=>{const a=Buffer.alloc(8);a.writeBigUInt64LE(BigInt(n));return a;};for(const b of Buffer.concat([Buffer.from("OCP-SEED-V1"),u(root),u(Buffer.byteLength(domain)),Buffer.from(domain),u(Buffer.byteLength(id)),Buffer.from(id)]))h=BigInt.asUintN(64,(h^BigInt(b))*0x100000001b3n);return h.toString();}


const roles=["trunk","petiole","blade"],paramPath="spec/assets/families/A06/palm/variants/fuller-crown.json",E=1e-9;
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s);
const range=a=>[Math.min(...a),Math.max(...a)];
function reference(p){
 const g=JSON.parse(execFileSync(process.execPath,["tests/palm-crown-mount-feasibility.mjs",paramPath,"--mesh"],{encoding:"utf8",maxBuffer:8*1024*1024}));
 const m=JSON.parse(execFileSync(process.execPath,["tests/palm-crown-mount-feasibility.mjs",paramPath],{encoding:"utf8",maxBuffer:8*1024*1024}));
 const vertices=[],triangles=[];for(const [y,r] of [[0,.32],[1.2,.192],[19.4,.16],[20,.16]])for(let j=0;j<24;j++){const a=2*Math.PI*j/24;vertices.push([r*Math.cos(a),y,r*Math.sin(a)]);}
 vertices.push([0,0,0],[0,20,0]);
 for(let i=0;i<3;i++)for(let j=0;j<24;j++){const k=(j+1)%24,a=24*i+j,b=24*i+k,c=24*(i+1)+j,d=24*(i+1)+k;triangles.push([a,c,d],[a,d,b]);}
 for(let j=0;j<24;j++){const k=(j+1)%24;triangles.push([96,j,k],[97,72+k,72+j]);}
 const volume=triangles.reduce((s,t)=>{const[a,b,c]=t.map(i=>vertices[i]);return s+dot(a,cross(b,c))/6;},0);if(volume<0)triangles.forEach(t=>{[t[1],t[2]]=[t[2],t[1]];});
 const objects=[{name:"stem/trunk",vertices,triangles,role:0}];
 for(let i=0;i<g.geometry.length;i++){const h=g.geometry[i],ts=[];for(let j=0;j<8;j++)for(let k=0;k<8;k++){const l=(k+1)%8,a=j*8+k,b=j*8+l,c=(j+1)*8+k,d=(j+1)*8+l;ts.push([a,d,c],[a,b,d]);}
 for(let k=0;k<8;k++){const l=(k+1)%8;ts.push([72,l,k],[73,64+k,64+l]);}
 objects.push({name:"crown/frond/"+i+"/petiole",vertices:[...h.tube.flat(),h.root,h.tip],triangles:ts,role:1});
 objects.push({name:"crown/frond/"+i+"/blade",vertices:h.blade,triangles:g.faces,role:2});}
 return {g,m,objects};
}
function key(t){const i=t.indexOf(Math.min(...t));return [t[i],t[(i+1)%3],t[(i+2)%3]].join(",");}
function expectedUV(t,o,R){
 if(o.role===2)return t.map(i=>{const v=R.g.localBlade[i],u=i===0?.5:.5+Math.atan2(v[0],v[2])/(140*Math.PI/180),radial=i===0?0:i<=65?.275:i<=130?.55:i<=226?.775:1;return[u,radial];});
 const n=o.role===0?24:8,rings=o.role===0?4:9;
 if(t.some(i=>i>=n*rings))return t.map(i=>{if(i>=n*rings)return[0,0];const a=2*Math.PI*(i%n)/n,r=o.role===0?(i<n?.32:.16):(i<n?.025:.012);return[r*Math.cos(a),r*Math.sin(a)];});
 const u=t.map(i=>(i%n)/n);if(Math.max(...u)-Math.min(...u)>.5)for(let i=0;i<3;i++)if(u[i]<.5)u[i]+=1;
 return t.map((j,i)=>[u[i],o.role===0?o.vertices[j][1]:1.25*Math.floor(j/n)/8]);
}
function box(points){return [0,1,2].map(k=>range(points.map(v=>v[k])));}
const overlap=(a,b,e=E)=>a.every((v,i)=>v[1]>=b[i][0]-e&&b[i][1]>=v[0]-e);
function prep(t,verts){const p=t.map(i=>verts[i]),e=p.map((v,i)=>sub(p[(i+1)%3],v)),n=cross(e[0],e[1]);return {t,p,e,n,b:box(p)};}
function hit(a,b,tol=E){
 const axes=[a.n,b.n];for(const u of a.e)for(const v of b.e)axes.push(cross(u,v));for(const u of a.e)axes.push(cross(a.n,u));for(const v of b.e)axes.push(cross(b.n,v));
 for(const v of axes){const l=norm(v);if(l<1e-14)continue;const x=range(a.p.map(p=>dot(p,v)/l)),y=range(b.p.map(p=>dot(p,v)/l));if(x[1]<y[0]-tol||y[1]<x[0]-tol)return false;}return true;
}
// For triangles sharing a simplex, remove a small neighbourhood of that
// simplex in barycentric coordinates and test each remainder against the
// entire other triangle. This detects overlap beyond the allowed tolerance,
// not exact-arithmetic exclusion of arbitrarily tiny incident contacts.
function trimmed(a,shared){
 const keep=a.t.map(i=>shared.includes(i)?0:1),cut=1e-4,poly=[];
 for(let j=0;j<3;j++){const k=(j+1)%3,x=keep[j],y=keep[k];if(x>=cut)poly.push(a.p[j]);if((x<cut)!==(y<cut))poly.push(add(a.p[j],mul(sub(a.p[k],a.p[j]),(cut-x)/(y-x))));}
 return poly.slice(1,-1).map((_,i)=>prep([0,i+1,i+2],poly));
}
function contacts(R,actual){
 const components=R.objects.map((o,i)=>({o,verts:actual[i],tris:o.triangles.map(t=>prep(t,actual[i])),b:box(actual[i])}));
 let bladePairs=0,foreignPairs=0,tubePairs=0,crossNarrow=0,incidentPairs=0,nonincidentPairs=0,selfNarrow=0,projectedPairs=0,stationChecks=0,minStation=Infinity,minForward=Infinity,minCap=Infinity,minStem=Infinity,minPost=Infinity;
 // Verify cross-component surface separation, with the designed trunk
 // seating and own blade/tube root contact checked separately.
 for(let i=1;i<components.length;i++)for(let j=i+1;j<components.length;j++){
 const a=components[i],b=components[j],same=Math.floor((i-1)/2)===Math.floor((j-1)/2);if(same)continue;
 if(a.o.role===2&&b.o.role===2)bladePairs++;else if(a.o.role===1&&b.o.role===1)tubePairs++;else foreignPairs++;
 if(!overlap(a.b,b.b))continue;for(const x of a.tris)for(const y of b.tris)if(overlap(x.b,y.b)){crossNarrow++;need(!hit(x,y),"foreign crown surface contact");}
 }
 for(let i=0;i<32;i++){
 const t=components[1+2*i],b=components[2+2*i],h=R.g.geometry[i],f=h.stationFrames;
 // Actual tube triangulation: incident contacts beyond a 1e-4 barycentric
 // neighbourhood rejected; nonincident triangles tested without trimming.
 for(let j=0;j<t.tris.length;j++)for(let k=j+1;k<t.tris.length;k++){
 const a=t.tris[j],b=t.tris[k],shared=a.t.filter(v=>b.t.includes(v));if(shared.length){incidentPairs++;for(const [x,y] of [[a,b],[b,a]])for(const part of trimmed(x,shared))if(overlap(part.b,y.b))need(!hit(part,y,1e-10),"unexpected incident tube contact");}else{nonincidentPairs++;if(overlap(a.b,b.b)){selfNarrow++;need(!hit(a,b),"nonincident tube contact");}}
 }
 for(let j=0;j<9;j++)for(let k=0;k<9;k++)if(j!==k)for(const v of t.verts.slice(k*8,k*8+8)){const d=Math.sign(k-j)*dot(sub(v,h.centers[j]),f[j].Z);need(d>1e-6,"decoded station ordering");minStation=Math.min(minStation,d);stationChecks++;}
 need(vec(b.verts[0],t.verts[73],1e-7),"decoded blade root contact");
 for(const v of b.verts.slice(1)){const d=dot(sub(v,t.verts[73]),h.end.Z);need(d>1e-6,"own blade tip plane");minForward=Math.min(minForward,d);}
 const ap=.16*Math.cos(Math.PI/24);for(const v of [...t.verts.slice(0,8),t.verts[72]]){const margin=Math.min(20-v[1],v[1]-19.4,...Array.from({length:24},(_,j)=>{const a=(j+.5)*2*Math.PI/24;return ap-v[0]*Math.cos(a)-v[2]*Math.sin(a);}));need(margin>1e-6,"decoded root seating");minCap=Math.min(minCap,margin);}
 const radius=y=>y<=1.2?.32+(.192-.32)*Math.max(0,y)/1.2:y<19.4?.16+.032*(19.4-y)/18.2:.16;
 const gap=vs=>Math.min(...vs.map(v=>dot(v,h.R)))-radius(Math.min(...vs.map(v=>v[1])));
 const sg=gap(b.verts),tg=gap(t.verts.slice(8,72));need(sg>1e-6&&tg>1e-6,"decoded stem separation");minStem=Math.min(minStem,sg);minPost=Math.min(minPost,tg);
 // Project actual blade back into its local XZ frame. Shared vertices
 // remain exactly shared; check every AABB candidate in the planar graph.
 const pts=b.verts.map(v=>{const w=sub(v,h.tip);return[dot(w,h.end.X),dot(w,h.end.Z)];});
 const ori=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const local=b.o.triangles.map(t=>({t,p:t.map(j=>pts[j]),b:[0,1].map(k=>range(t.map(j=>pts[j][k])))}));
 for(const a of local)need(ori(...a.p)<-1e-10,"decoded blade projected winding");
 for(let j=0;j<local.length;j++)for(let k=j+1;k<local.length;k++){projectedPairs++;const a=local[j],b=local[k];if(!overlap(a.b,b.b,1e-8))continue;const shared=a.t.filter(v=>b.t.includes(v));
 for(const [x,y] of [[a,b],[b,a]])for(let q=0;q<3;q++)if(!shared.includes(x.t[q]))need(!y.p.every((v,i)=>ori(v,y.p[(i+1)%3],x.p[q])<=1e-10),"decoded blade nonshared vertex overlap");
 for(let q=0;q<3;q++)for(let l=0;l<3;l++){const A=a.p[q],B=a.p[(q+1)%3],C=b.p[l],D=b.p[(l+1)%3],u=ori(A,B,C),v=ori(A,B,D),w=ori(C,D,A),z=ori(C,D,B);need(!(u*v<0&&w*z<0&&Math.min(Math.abs(u),Math.abs(v),Math.abs(w),Math.abs(z))>1e-10),"decoded blade projected crossing");}
 }
 }
 return {blade_pairs:bladePairs,foreign_blade_tube_pairs:foreignPairs,foreign_tube_pairs:tubePairs,cross_narrow_tests:crossNarrow,triangle_contacts:0,incident_tube_pairs:incidentPairs,incident_trim_barycentric:1e-4,nonincident_tube_pairs:nonincidentPairs,self_narrow_tests:selfNarrow,projected_blade_pairs:projectedPairs,station_checks:stationChecks,min_station_gap_m:minStation,min_own_tip_gap_m:minForward,min_root_vertex_margin_m:minCap,min_blade_stem_gap_m:minStem,min_post_root_gap_m:minPost};
}
function mesh(d,m,p,R,full=true){
 const {g,arrays}=d;need(g.scene===0&&eq(g.scenes,[{nodes:Array.from({length:65},(_,i)=>i)}])&&g.nodes.length===65&&g.meshes.length===65&&g.accessors.length===260&&g.bufferViews.length===260,"scene counts");
 need(!g.images&&!g.textures&&!g.animations&&!g.skins&&!g.extensionsRequired,"original static materials");
 need(eq(g.materials.map(x=>x.name),roles)&&g.materials.every((x,i)=>x.doubleSided===(i===2)&&x.pbrMetallicRoughness.baseColorFactor.length===4&&x.pbrMetallicRoughness.baseColorFactor[3]===1&&x.pbrMetallicRoughness.baseColorFactor.every(v=>Number.isFinite(v)&&v>=0&&v<=1)),"material roles/two-sided blade");
 const actual=[];let logical=0,render=0,triangles=0,maxError=0,minTubeVolume=Infinity;const counts=[0,0,0];
 for(let i=0;i<65;i++){
 const o=R.objects[i],me=g.meshes[i],a=4*i;need(eq(g.nodes[i],{name:o.name,mesh:i})&&me.name===o.name&&me.primitives.length===1,"component identity");
 const pr=me.primitives[0];need(pr.material===o.role&&eq(pr.attributes,{POSITION:a,NORMAL:a+1,TEXCOORD_0:a+2})&&pr.indices===a+3&&(pr.mode??4)===4,"primitive references");
 need(g.accessors.slice(a,a+4).every((v,j)=>v.bufferView===a+j&&v.componentType===(j===3?5123:5126)&&v.type===["VEC3","VEC3","VEC2","SCALAR"][j]),"accessor layout");
 const [pos,normals,uv,idx]=arrays.slice(a,a+4);need(pos.length===normals.length&&pos.length===uv.length&&idx.length===pos.length&&idx.length%3===0,"render counts");
 const weldRef=o.vertices.map(v=>v.map(Math.fround)),vertices=Array(o.vertices.length).fill(null);
 const weld=pos.map(v=>{const ids=weldRef.flatMap((x,j)=>vec(x,v,2e-6)?[j]:[]);need(ids.length===1,"unique reference vertex");const k=ids[0];maxError=Math.max(maxError,norm(sub(v,o.vertices[k])));if(vertices[k])need(vec(vertices[k],v,1e-7),"render seam");else vertices[k]=v;return k;});
 const wanted=new Set(o.triangles.map(key)),seen=new Set(),ts=[],used=new Set(),indices=idx.flat();need(wanted.size===o.triangles.length,"reference faces");
 for(let j=0;j<indices.length;j+=3){const t=indices.slice(j,j+3);need(t.every(k=>safe(k)&&k<pos.length),"index range");t.forEach(k=>used.add(k));const wt=t.map(k=>weld[k]),k=key(wt);need(wanted.has(k)&&!seen.has(k),"triangle reference/winding");seen.add(k);ts.push(wt);
 const [v,w,z]=t.map(k=>pos[k]),raw=cross(sub(w,v),sub(z,v)),len=norm(raw);need(len>1e-10,"face area");const unit=raw.map(x=>x/len);
 const rp=wt.map(k=>o.vertices[k]),rn=cross(sub(rp[1],rp[0]),sub(rp[2],rp[0])),ru=rn.map(x=>x/norm(rn));need(dot(unit,ru)>=.99999,"decoded direction");
 const wantedUV=expectedUV(wt,o,R);for(let k=0;k<3;k++){const v=t[k];need(near(norm(normals[v]),1)&&dot(normals[v],ru)>=.99999,"vertex normal");need(vec(uv[v],wantedUV[k],1e-5),"UV chart");}
 }
 need(seen.size===wanted.size&&used.size===pos.length&&vertices.every(Boolean),"reference coverage");
 const topo=topology(vertices,ts,o.role===2);if(o.role===1)minTubeVolume=Math.min(minTubeVolume,topo.vol);
 actual.push(vertices);logical+=vertices.length;render+=pos.length;triangles+=ts.length;counts[o.role]+=ts.length;
 }
 need(logical===12802&&render===57408&&triangles===19136&&eq(counts,[192,4608,14336]),"logical budgets");
 need(m.type_id==="A06.palm.01"&&m.variant==="fuller-crown"&&m.units==="m"&&m.pivot_kind==="stem-ground"&&eq(m.pivot,[0,0,0])&&m.lod===0&&m.wind===false&&m.logical_vertices===logical&&m.logical_triangles===triangles&&m.render_vertices===render&&m.render_triangles===triangles&&m.primitives===65&&m.fronds===32&&m.blade_boundary_edges===196&&eq(m.material_roles,roles),"manifest counts/pivot");
 const radius=R.g.contacts.static_crown_radius_m,cy=R.g.contacts.static_crown_y_m;need(vec(m.bounds.min,[-radius,0,-radius])&&vec(m.bounds.max,[radius,cy[1],radius])&&vec(m.crown_y,cy)&&m.bounds.kind==="conservative","conservative bounds");
 need(actual.flat().every(v=>v.every((x,k)=>x>=m.bounds.min[k]-1e-5&&x<=m.bounds.max[k]+1e-5)),"decoded bounds");
 need(eq(m.collision,{kind:"stem-only-tapered-24",rings:[[0,.32],[1.2,.192],[19.4,.16],[20,.16]],segments:24,logical_vertices:98,triangles:192,phase:"+X toward +Z",canopy_collision:false}),"stem proxy");
 const frameEq=(a,b)=>vec(a.x,b.X)&&vec(a.y,b.Y)&&vec(a.z,b.Z)&&dot(cross(a.x,a.y),a.z)>.99999;
 need(m.attachments.length===32&&m.attachments.every((a,i)=>{const h=R.g.geometry[i],v=R.m.mounts[i];return a.id==="crown/frond/"+i&&near(a.reference_height,v.reference_height)&&vec(a.surface_anchor,v.anchor)&&vec(a.root,h.root)&&vec(a.tip,h.tip)&&frameEq(a.root_frame,h.stationFrames[0])&&frameEq(a.tip_frame,h.end);}),"attachment frames");
 need(eq(m.parameters,p)&&near(m.margins_m.root_cap,R.m.min_cap_margin_m,1e-9)&&near(m.margins_m.capsules,R.g.contacts.min_tube_capsule_gap_m,1e-9),"parameter/margin provenance");
 const result={components:65,closed_components:33,open_blades:32,logical_vertices:logical,render_vertices:render,triangles,role_triangles:Object.fromEntries(roles.map((r,i)=>[r,counts[i]])),max_reference_error_m:maxError,min_tube_volume_m3:minTubeVolume,blade_boundary_edges_each:196,stem_proxy:true,root_tip_frame_pairs:32};
 if(full){
  result.contacts=contacts(R,actual);
  // Every decoded tube triangle lies in its reference interval capsule
  // enlarged by the maximum measured position error, by convexity.
  // A tip lies in its own tube envelope, which is disjoint from all
  // foreign envelopes. Connected blades and the surface tests then
  // exclude foreign containment under the closed-tube model.
  const margin=R.g.contacts.min_tube_capsule_gap_m-2*maxError;
  need(margin>1e-6&&R.g.contacts.unresolved_capsule_pairs===0,"decoded capsule separation");
  result.contacts.conservative_capsule_gap_m=margin;
  result.contacts.foreign_containment_pairs=32*31;
 }
 return result;
}
const pBytes=readFileSync(paramPath),p=JSON.parse(pBytes),R=reference(p);
function load(dir,full){
 const bytes=readFileSync(join(dir,"palm.glb")),m=JSON.parse(readFileSync(join(dir,"manifest.json"),"utf8"));
 need(m.asset_sha256===hash(bytes)&&m.parameter_sha256===hash(pBytes)&&m.nix_lock_sha256===hash(readFileSync("flake.lock"))&&m.source_revision===execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()&&m.toolchain===execFileSync("rustc",["--version"],{encoding:"utf8"}).trim(),"provenance hashes/revision");
 const manifest=JSON.parse(readFileSync("spec/assets/families/A06/palm/manifest.json"));need(m.spec_revision===manifest.revision&&m.provenance.license==="repository LICENSE"&&m.seed_stream_version==="OCP-SEED-V1","spec/provenance revision");
 for(const d of ["geometry","materials","wear"])need(m.seeds[d]===seed(m.root_seed,d,"A06.palm.01/fuller-crown"),"seed vector");
 const d=decode(bytes);need(d.g.extras.root_seed===m.root_seed,"root seed");const result=mesh(d,m,p,R,full);result.glb_bytes=bytes.length;return{bytes,m,d,result};
}
const [a,b,c]=process.argv.slice(2).map((dir,i)=>load(dir,i===0));
need(a.bytes.equals(b.bytes)&&eq(a.m,b.m),"repeatability");
need(!a.bytes.equals(c.bytes)&&eq(a.d.arrays,c.d.arrays)&&eq(a.m.collision,c.m.collision)&&eq(a.m.attachments,c.m.attachments)&&!eq(a.d.g.materials,c.d.g.materials),"material/geometry independence");
const negative=[];function reject(name,fn){let bad=false;try{fn();}catch{bad=true;}need(bad,"negative accepted: "+name);negative.push(name);}
const check=(d,m=a.m)=>mesh(d,m,p,R,false);
reject("bad GLB length",()=>{const x=Buffer.from(a.bytes);x.writeUInt32LE(x.length+1,8);decode(x);});
reject("bad index",()=>{const d=decode(a.bytes);d.arrays[3][0][0]=65535;check(d);});
reject("reversed blade winding",()=>{const d=decode(a.bytes);[d.arrays[11][0],d.arrays[11][1]]=[d.arrays[11][1],d.arrays[11][0]];check(d);});
reject("radial UV phase",()=>{const d=decode(a.bytes);d.arrays[10][0][0]+=.01;check(d);});
reject("one-sided blade",()=>{const d=decode(a.bytes);d.g.materials[2].doubleSided=false;check(d);});
reject("detached blade root",()=>{const d=decode(a.bytes);d.arrays[8][0][0]+=.01;check(d);});
reject("reflected attachment",()=>{const m=structuredClone(a.m);m.attachments[0].root_frame.x=m.attachments[0].root_frame.x.map(x=>-x);check(a.d,m);});
reject("canopy collision",()=>{const m=structuredClone(a.m);m.collision.canopy_collision=true;check(a.d,m);});
console.log(JSON.stringify({...a.result,sha256:hash(a.bytes),repeatability:true,material_geometry_independence:true,negative_tests:negative,scope:"bounded decoded fuller palm, tolerance-limited incident contact checks, not general glTF or runtime certification"},null,2));
