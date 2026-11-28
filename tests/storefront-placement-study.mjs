// Static placement contract only; no engine or mesh export.
import {readFileSync} from "node:fs";
function placement(p){
 const eps=1e-9,check=(v,m)=>{if(!v)throw Error(m)},w=p.width,d=p.depth,h=p.height,ft=p.floor_thickness;
 const frames=[{id:"threshold",pos:[0,0,0]},{id:"sign",pos:[0,(p.facade.sign_band_bottom+p.facade.sign_band_top)/2,0]},{id:"roof",pos:[0,h-p.parapet_height,-d/2]},{id:"edge/negative-x",pos:[-w/2,0,0]},{id:"edge/positive-x",pos:[w/2,0,0]}];
 const boxes=[{id:"shell",min:[-w/2,0,-d],max:[w/2,h,0]},{id:"foundation",min:[-w/2,-ft,-d],max:[w/2,0,0]}];
 const near=(a,b)=>Math.abs(a-b)<=eps;
 function validate(tangent,normal){const [x,z]=tangent,[nx,nz]=normal;check(near(x*x+z*z,1)&&near(nx*nx+nz*nz,1)&&near(x*nx+z*nz,0)&&near(x*nz-z*nx,1),"invalid frontage frame");}
 const transform=(v,origin,t,n)=>[origin[0]+v[0]*t[0]+v[2]*n[0],origin[1]+v[1],origin[2]+v[0]*t[1]+v[2]*n[1]];
 let poses=0,points=0;
 for(const [t,n] of [[[1,0],[0,1]],[[0,1],[-1,0]], [[Math.cos(.37),Math.sin(.37)],[-Math.sin(.37),Math.cos(.37)]]]){
 validate(t,n);const o=[13,.5,-7],adj=[o[0]+w*t[0],o[1],o[2]+w*t[1]],a=transform(frames[4].pos,o,t,n),b=transform(frames[3].pos,adj,t,n);
 check(a.every((v,i)=>near(v,b[i])),"adjacent edge gap");
 for(const box of boxes)for(const x of [box.min[0],box.max[0]])for(const y of [box.min[1],box.max[1]])for(const z of [box.min[2],box.max[2]]){
 const v=transform([x,y,z],o,t,n),dx=v[0]-o[0],dz=v[2]-o[2];check(near(dx*t[0]+dz*t[1],x)&&near(dx*n[0]+dz*n[1],z)&&near(v[1]-o[1],y),"placement envelope mismatch");points++;
 }poses++;
 }
 let reject=false;try{validate([1,0],[0,-1])}catch(e){reject=String(e).includes("invalid frontage frame")}check(reject,"reversed facing negative");
 return {frames,boxes,poses,corner_checks:points,adjacent_edge_checks:poses,negative_tests:["reflected frontage frame"]};
}
console.log(JSON.stringify(placement(JSON.parse(readFileSync(process.argv[2],"utf8"))),null,2));
