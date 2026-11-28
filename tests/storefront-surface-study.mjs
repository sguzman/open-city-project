// Analytical surface partition only; consumes the existing jq box report.
import {readFileSync} from "node:fs";
function study(p,b){
 const e=1e-9,near=(a,b)=>Math.abs(a-b)<=e,assert=(x,m)=>{if(!x)throw Error(m)},f=p.facade,rb=p.height-p.parapet_height-p.roof_thickness,rt=p.height-p.parapet_height;
 assert(b.length===32&&new Set(b.map(x=>x.id)).size===32,"box count/ID");
 const grid=xs=>[...new Set(xs.map(x=>Math.round(x/e)))].sort((a,b)=>a-b).map(x=>x*e);
 let adj=[],pairs=0;
 for(let i=0;i<b.length;i++){const a=b[i];assert(a.min.every((v,k)=>a.max[k]-v>e),"nonpositive box");
 for(let j=i+1;j<b.length;j++){const c=b[j],o=a.min.map((v,k)=>Math.min(a.max[k],c.max[k])-Math.max(v,c.min[k]));pairs++;assert(!o.every(x=>x>e),"volume overlap");if(o.filter(x=>near(x,0)).length===1&&o.filter(x=>x>e).length===2)adj.push({a:a.id,b:c.id,axis:o.findIndex(x=>near(x,0)),area:o.filter(x=>x>e).reduce((s,v)=>s*v,1)});}
 }
 const seen=new Set(),q=[b[0].id];while(q.length){const id=q.pop();if(seen.has(id))continue;seen.add(id);for(const a of adj)if(a.a===id)q.push(a.b);else if(a.b===id)q.push(a.a);}
 assert(seen.size===b.length,"disconnected assembly");
 // Interior depth within all closed inserts; no inferred access or real glazing.
 const z=-f.glazing_recess-f.glazing_thickness/2, slice=b.filter(a=>z>a.min[2]+e&&z<a.max[2]-e);
 const xs=grid(slice.flatMap(a=>[a.min[0],a.max[0]])),ys=grid(slice.flatMap(a=>[a.min[1],a.max[1]]));
 let cells=0,area=0;
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){const x=(xs[i]+xs[i-1])/2,y=(ys[j]+ys[j-1])/2;const n=slice.filter(a=>x>a.min[0]&&x<a.max[0]&&y>a.min[1]&&y<a.max[1]).length;assert(n===1,"facade section gap or overlap");cells++;area+=(xs[i]-xs[i-1])*(ys[j]-ys[j-1]);}
 assert(near(area,p.width*(p.height+p.floor_thickness)),"section extent");
 const roles={},role=(id)=>id==="roof"?"roof":id.endsWith("/glass")?"glazing":id==="entry/leaf"?"door":/\/(jamb-[ab]|sill|head)$/.test(id)?"trim":"opaque_wall";
 let cuts=0,vertices=0,triangles=0,signArea=0,baseArea=0;
 const items=[];
 for(const a of b){
 const front=near(a.max[2],0),rr=role(a.id),sign=front&&(rr==="opaque_wall"||rr==="roof"),cutsY=sign?[f.sign_band_bottom,f.sign_band_top].filter(y=>y>a.min[1]+e&&y<a.max[1]-e):[];
 const levels=[a.min[1],...cutsY,a.max[1]],n=levels.length-1;
 cuts+=cutsY.length;vertices+=4*levels.length;triangles+=8*n+4;
 const add=(k,v)=>roles[k]=(roles[k]??0)+v;add(rr,6*n+4);
 for(let j=0;j<n;j++){const lo=levels[j],hi=levels[j+1],mid=(lo+hi)/2;
 let k=rr;if(sign&&mid>=f.sign_band_bottom&&mid<=f.sign_band_top){k="sign_backing";signArea+=(a.max[0]-a.min[0])*(hi-lo);}else if(front&&a.id.endsWith("/bulkhead")){k="base_panel";baseArea+=(a.max[0]-a.min[0])*(hi-lo);}add(k,2);}
 items.push({id:a.id,cut_y:cutsY,triangles:8*n+4});
 }
 assert(near(signArea,p.width*(f.sign_band_top-f.sign_band_bottom)),"sign band coverage");
 assert(near(baseArea,2*f.window_width*f.bulkhead_height),"base panel coverage");
 assert(Object.values(roles).reduce((s,v)=>s+v,0)===triangles,"role count");
 return {component_count:b.length,pairs,face_adjacencies:adj.length,contact_area_m2:adj.reduce((s,v)=>s+v.area,0),connected_components:1,facade_section:{z,cells,area_m2:area},material_splits:cuts,logical_vertices:vertices,logical_triangles:triangles,roles,sign_area_m2:signArea,base_panel_area_m2:baseArea,items,adj};
}
const p=JSON.parse(readFileSync(process.argv[2],"utf8")),b=JSON.parse(readFileSync(process.argv[3],"utf8"));
const report=study(p,b);
const bad=structuredClone(b);bad.find(a=>a.id==="display-left/glass").max[0]-=.01;
let rejected=false;try{study(p,bad)}catch(e){rejected=String(e).includes("facade section gap");}if(!rejected)throw Error("gap negative not rejected");
console.log(JSON.stringify({...report,negative_tests:["missing glazing strip"]},null,2));
