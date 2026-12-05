// G2 nominal mesh construction; derived from the independently reviewed analytical budget study.
export function residentialMesh(r,v,s){
 const need=(b,m)=>{if(!b)throw Error(m)},round=x=>Math.round(x*1e9)/1e9,clean=a=>a.map(round),cuts=a=>[...new Set(a.map(round))].sort((a,b)=>a-b),key=a=>a.join(","),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const boxes=r.parts.map(p=>({...p,min:clean(p.min),max:clean(p.max)})),gable=boxes.find(p=>p.id==="roof-envelope");
 const domains=["front","rear","negative_x","positive_x"].map(name=>{
 const axis=name==="front"||name==="rear"?0:2,body=boxes.find(b=>b.id==="body"),lo=body.min[axis],hi=body.max[axis],width=hi-lo,d=s.facades[v.id][name],ap=[];
 for(let level=0;level<v.stories;level++)for(let j=0;j<d.bays;j++){
 const door=level===0&&d.ground_doors.includes(j),w=door?v.door_width:v.window_width,h=door?v.door_height:v.window_height,c=lo+(j+.5)*width/d.bays,y=v.base_height+level*(v.eave_height-v.base_height)/v.stories+(door?0:v.window_sill),f=s.frame_width;
 ap.push({outer:clean([c-w/2,y,c+w/2,y+h]),inner:clean([c-w/2+f,y+f,c+w/2-f,y+h-f]),role:door?"closed-door":"opaque-glazing"});
 }return {name,axis,ap};
 });
 const materialCuts=axis=>domains.filter(d=>axis===1||d.axis===axis).flatMap(d=>d.ap.flatMap(a=>[a.outer,a.inner].flatMap(b=>axis===1?[b[1],b[3]]:[b[0],b[2]])));
 const xs=cuts([...materialCuts(0),...boxes.flatMap(b=>[b.min[0],b.max[0]]),...(gable?[(gable.min[0]+gable.max[0])/2]:[])]),ys=cuts([...materialCuts(1),...boxes.flatMap(b=>[b.min[1],b.max[1]])]),zs=cuts([...materialCuts(2),...boxes.flatMap(b=>[b.min[2],b.max[2]])]);
 const faces=new Map(),cancelled=new Set();let solidCells=0,interfaces=0;
 const reverse=(a,b)=>a.length===b.length&&a.some((_,i)=>a.every((x,j)=>x===b[(i-j+b.length)%b.length]));
 const emit=(points,owner,faceIndex)=>{
  const poly=points.map(clean).filter((x,i,a)=>i===0||key(x)!==key(a[i-1]));if(poly.length>1&&key(poly[0])===key(poly.at(-1)))poly.pop();if(poly.length<3)return;
  const ids=poly.map(key);need(new Set(ids).size===ids.length,"non-simple face");const k=[...ids].sort().join("|");need(!cancelled.has(k),"third incident cell face");
  if(faces.has(k)){need(reverse(ids,faces.get(k).poly.map(key)),"interface winding");faces.delete(k);cancelled.add(k);interfaces++}else faces.set(k,{poly,owner,faceIndex});
 };
 const indices=[[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5],[0,3,2,1],[4,5,6,7]];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++)for(let k=0;k<zs.length-1;k++){
  const lo=[xs[i],ys[j],zs[k]],hi=[xs[i+1],ys[j+1],zs[k+1]],mid=lo.map((x,n)=>(x+hi[n])/2);
  const owners=boxes.filter(b=>mid.every((x,n)=>x>b.min[n]&&x<b.max[n]));need(owners.length<=1,"overlapping solid cells");if(!owners.length)continue;solidCells++;
  const [x0,y0,z0]=lo,[x1,y1,z1]=hi,owner=owners[0],g=owner.id==="roof-envelope";
  const top=x=>g?round(owner.min[1]+(owner.max[1]-owner.min[1])*(1-Math.abs(2*(x-owner.min[0])/(owner.max[0]-owner.min[0])-1))):y1;
  if(g)need(y0===owner.min[1]&&y1===owner.max[1],"unexpected roof vertical cut");
  const pts=[[x0,y0,z0],[x1,y0,z0],[x1,top(x1),z0],[x0,top(x0),z0],[x0,y0,z1],[x1,y0,z1],[x1,top(x1),z1],[x0,top(x0),z1]];
  for(const [fi,face] of indices.entries())emit(face.map(n=>pts[n]),owner,fi);
 }
 const verts=new Map(),triangles=[],edges=new Map(),adj=new Map(),links=new Map();let volume=0,surface=0,minArea=Infinity;
 const id=p=>{const k=key(p);if(!verts.has(k))verts.set(k,p);return k};
 const roleAreas={},faceAreas={},renderKeys=new Set(),roles=new Set(),groups=new Map();let maxUv=0,minUvArea=Infinity;
 for(const {poly,owner,faceIndex} of faces.values())for(let i=1;i<poly.length-1;i++){
  const ps=[poly[0],poly[i],poly[i+1]],t=ps.map(id),n=cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])),area=Math.hypot(...n)/2;
  need(area>1e-12,"degenerate triangle");
 let role=owner.role;
 const name=({2:"negative_x",3:"positive_x",4:"rear",5:"front"})[faceIndex];
 if(owner.id==="body"&&name){
 const d=domains.find(d=>d.name===name),mid=[0,1,2].map(k=>ps.reduce((sum,q)=>sum+q[k],0)/3),u=mid[d.axis],y=mid[1],inside=(b)=>u>b[0]&&u<b[2]&&y>b[1]&&y<b[3];
 const a=d.ap.find(a=>inside(a.outer));role=a?(inside(a.inner)?a.role:"frame"):"wall";
 const rect=a?(role==="frame"?a.outer:a.inner):null;
 if(rect)need(ps.every(q=>q[d.axis]>=rect[0]-1e-9&&q[d.axis]<=rect[2]+1e-9&&q[1]>=rect[1]-1e-9&&q[1]<=rect[3]+1e-9),"material boundary crossed");
 faceAreas[name]??={};faceAreas[name][role]=(faceAreas[name][role]??0)+area;
 }
 need(s.materials.includes(role),"unknown material");
 roleAreas[role]=(roleAreas[role]??0)+area;
 // Orthogonal planar mapping. Choose the least aligned global axis, with stable ties.
 const normal=n.map(x=>x/Math.hypot(...n)),axes=[[1,0,0],[0,1,0],[0,0,1]];
 const ref=axes.reduce((a,b)=>Math.abs(dot(normal,b))<Math.abs(dot(normal,a))-1e-12?b:a);
 const u0=cross(ref,normal),u=u0.map(x=>x/Math.hypot(...u0)),v0=cross(normal,u);
 const uv=ps.map(q=>[dot(q,u),dot(q,v0)]);
 const uvArea=((uv[1][0]-uv[0][0])*(uv[2][1]-uv[0][1])-(uv[1][1]-uv[0][1])*(uv[2][0]-uv[0][0]))/2;
 need(uvArea>0&&Math.abs(uvArea-area)<1e-8,"UV area or handedness");
 minUvArea=Math.min(minUvArea,uvArea);maxUv=Math.max(maxUv,...uv.flat().map(Math.abs));roles.add(role);
 if(!groups.has(role))groups.set(role,{role,vertices:[],indices:[],keys:new Map()});
 const group=groups.get(role);
 for(let j=0;j<3;j++){
 const k=JSON.stringify([role,clean(ps[j]),clean(normal),clean(uv[j])]);renderKeys.add(k);
 if(!group.keys.has(k)){group.keys.set(k,group.vertices.length);group.vertices.push({position:clean(ps[j]),normal:clean(normal),uv:clean(uv[j])})}
 group.indices.push(group.keys.get(k));
 }
 
 surface+=area;minArea=Math.min(minArea,area);volume+=dot(ps[0],cross(ps[1],ps[2]))/6;triangles.push(t);
  for(let k=0;k<3;k++){
   const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3],e=[a,b].sort().join("|");if(!edges.has(e))edges.set(e,[]);edges.get(e).push([a,b]);
   if(!adj.has(a))adj.set(a,new Set());adj.get(a).add(b);if(!adj.has(b))adj.set(b,new Set());adj.get(b).add(a);
   if(!links.has(a))links.set(a,new Map());const l=links.get(a);if(!l.has(b))l.set(b,[]);if(!l.has(c))l.set(c,[]);l.get(b).push(c);l.get(c).push(b);
  }
 }
 for(const e of edges.values())need(e.length===2&&e[0][0]===e[1][1]&&e[0][1]===e[1][0],"boundary edge incidence");
 const visit=(g,start)=>{const seen=new Set(),stack=[start];while(stack.length){const u=stack.pop();if(seen.has(u))continue;seen.add(u);stack.push(...g.get(u))}return seen.size};
 need(visit(adj,verts.keys().next().value)===verts.size,"disconnected boundary");for(const [a,l] of links)need([...l.values()].every(x=>x.length===2)&&visit(l,l.keys().next().value)===l.size,"nonmanifold vertex "+a);
 const expected=boxes.reduce((s,b)=>s+b.min.reduce((p,x,i)=>p*(b.max[i]-x),1)*(b.id==="roof-envelope"?.5:1),0);need(Math.abs(volume-expected)<1e-6&&volume>0,"volume mismatch");
 const euler=verts.size-edges.size+triangles.length,genus=(2-euler)/2;need(genus===(gable?2:0),"unexpected topology "+euler);
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 for(const f of r.partitions)for(const [role,a] of Object.entries(f.role_areas_m2)){
 const hidden=gable&&f.face==="front"&&role==="wall"?v.porch[2]*(s.porch.canopy_top-s.porch.canopy_bottom):0;
 need(near(faceAreas[f.face]?.[role]??0,a-hidden),"exposed material area "+f.face+" "+role);
 }
 need(near(Object.values(roleAreas).reduce((a,b)=>a+b,0),surface),"surface material coverage");
 return {primitives_data:s.materials.filter(role=>groups.has(role)).map(role=>{const {keys,...g}=groups.get(role);return g}),id:v.id,solid_cells:solidCells,removed_interfaces:interfaces,boundary_polygons:faces.size,vertices:verts.size,edges:edges.size,triangles:triangles.length,euler,genus,volume_m3:+volume.toFixed(6),surface_m2:+surface.toFixed(6),min_triangle_area_m2:+minArea.toFixed(9),vertex_links:links.size,role_areas:roleAreas,face_areas:faceAreas,render_vertices:renderKeys.size,primitives:roles.size,max_abs_uv:maxUv,min_uv_area:minUvArea};
}
export function nominalMeshes(p,s,r){
 const need=(x,m)=>{if(!x)throw Error(m)};
 need(p.variants.length===2&&r.length===2&&p.variants.every((v,i)=>v.id===r[i].id),"nominal identity");
 return p.variants.map((v,i)=>{
 const mesh=residentialMesh(r[i],v,s), expected=[[3296,2759,8],[5012,3884,6]][i];
 need(mesh.triangles===expected[0]&&mesh.render_vertices===expected[1]&&mesh.primitives===expected[2],"nominal regression");
 let vertices=0,triangles=0;for(const g of mesh.primitives_data){
 need(g.vertices.length>0&&g.vertices.length<65536&&g.indices.length%3===0,"primitive counts");
 need(g.indices.every(x=>Number.isInteger(x)&&x>=0&&x<g.vertices.length),"indices");
 for(const v of g.vertices)need([...v.position,...v.normal,...v.uv].every(Number.isFinite)&&Math.abs(Math.hypot(...v.normal)-1)<1e-8,"vertex attributes");
 vertices+=g.vertices.length;triangles+=g.indices.length/3;
 }
 need(vertices===mesh.render_vertices&&triangles===mesh.triangles,"render counts");
 return mesh;
 });
}
