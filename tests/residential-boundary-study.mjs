// Nominal exposed boundary topology; no GLB, material cuts or runtime import.
import {readFileSync} from "node:fs";
function boundary(r,v){
 const need=(b,m)=>{if(!b)throw Error(m)},round=x=>Math.round(x*1e9)/1e9,clean=a=>a.map(round),cuts=a=>[...new Set(a.map(round))].sort((a,b)=>a-b),key=a=>a.join(","),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const boxes=r.parts.map(p=>({...p,min:clean(p.min),max:clean(p.max)})),gable=boxes.find(p=>p.id==="roof-envelope");
 const xs=cuts([...boxes.flatMap(b=>[b.min[0],b.max[0]]),...(gable?[(gable.min[0]+gable.max[0])/2]:[])]),ys=cuts(boxes.flatMap(b=>[b.min[1],b.max[1]])),zs=cuts(boxes.flatMap(b=>[b.min[2],b.max[2]]));
 const faces=new Map(),cancelled=new Set();let solidCells=0,interfaces=0;
 const reverse=(a,b)=>a.length===b.length&&a.some((_,i)=>a.every((x,j)=>x===b[(i-j+b.length)%b.length]));
 const emit=points=>{
  const poly=points.map(clean).filter((x,i,a)=>i===0||key(x)!==key(a[i-1]));if(poly.length>1&&key(poly[0])===key(poly.at(-1)))poly.pop();if(poly.length<3)return;
  const ids=poly.map(key);need(new Set(ids).size===ids.length,"non-simple face");const k=[...ids].sort().join("|");need(!cancelled.has(k),"third incident cell face");
  if(faces.has(k)){need(reverse(ids,faces.get(k).map(key)),"interface winding");faces.delete(k);cancelled.add(k);interfaces++}else faces.set(k,poly);
 };
 const indices=[[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5],[0,3,2,1],[4,5,6,7]];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++)for(let k=0;k<zs.length-1;k++){
  const lo=[xs[i],ys[j],zs[k]],hi=[xs[i+1],ys[j+1],zs[k+1]],mid=lo.map((x,n)=>(x+hi[n])/2);
  const owners=boxes.filter(b=>mid.every((x,n)=>x>b.min[n]&&x<b.max[n]));need(owners.length<=1,"overlapping solid cells");if(!owners.length)continue;solidCells++;
  const [x0,y0,z0]=lo,[x1,y1,z1]=hi,owner=owners[0],g=owner.id==="roof-envelope";
  const top=x=>g?round(owner.min[1]+(owner.max[1]-owner.min[1])*(1-Math.abs(2*(x-owner.min[0])/(owner.max[0]-owner.min[0])-1))):y1;
  if(g)need(y0===owner.min[1]&&y1===owner.max[1],"unexpected roof vertical cut");
  const pts=[[x0,y0,z0],[x1,y0,z0],[x1,top(x1),z0],[x0,top(x0),z0],[x0,y0,z1],[x1,y0,z1],[x1,top(x1),z1],[x0,top(x0),z1]];
  for(const face of indices)emit(face.map(n=>pts[n]));
 }
 const verts=new Map(),triangles=[],edges=new Map(),adj=new Map(),links=new Map();let volume=0,surface=0,minArea=Infinity;
 const id=p=>{const k=key(p);if(!verts.has(k))verts.set(k,p);return k};
 for(const poly of faces.values())for(let i=1;i<poly.length-1;i++){
  const ps=[poly[0],poly[i],poly[i+1]],t=ps.map(id),n=cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])),area=Math.hypot(...n)/2;
  need(area>1e-12,"degenerate triangle");surface+=area;minArea=Math.min(minArea,area);volume+=dot(ps[0],cross(ps[1],ps[2]))/6;triangles.push(t);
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
 return {id:v.id,solid_cells:solidCells,removed_interfaces:interfaces,boundary_polygons:faces.size,vertices:verts.size,edges:edges.size,triangles:triangles.length,euler,genus,volume_m3:+volume.toFixed(6),surface_m2:+surface.toFixed(6),min_triangle_area_m2:+minArea.toFixed(9),vertex_links:links.size};
}
const root="spec/assets/families/A08/residential/",read=p=>JSON.parse(readFileSync(root+p,"utf8")),p=read("parameters.json"),r=read("component-report.json");
const result=r.map((x,i)=>boundary(x,p.variants[i]));
const mutations=[r=>r.parts.find(x=>x.id==="porch/post/0").min[1]+=.1,r=>r.parts.find(x=>x.id==="porch/canopy").max[1]=2.9,r=>r.parts.find(x=>x.id==="porch/post/1").min[1]=0.1,r=>r.parts.push({...r.parts[0],id:"duplicate"})];
for(const mutate of mutations){const q=JSON.parse(JSON.stringify(r[0]));mutate(q);let rejected=false;try{boundary(q,p.variants[0])}catch{rejected=true}if(!rejected)throw Error("negative accepted")}
console.log("OCP_RESIDENTIAL_BOUNDARY_VERIFIED "+JSON.stringify({variants:result,negative_tests:mutations.length}));
