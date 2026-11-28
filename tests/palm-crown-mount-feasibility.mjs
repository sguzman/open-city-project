// Static crown mount feasibility only; no production mesh or dependencies.
import {readFileSync} from "node:fs";
function study(p){
 const eps=1e-9, deg=Math.PI/180, assert=(b,m)=>{if(!b)throw Error(m)}, add=(a,b)=>a.map((v,i)=>v+b[i]), mul=(a,s)=>a.map(v=>v*s), sub=(a,b)=>add(a,mul(b,-1)), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>Math.sqrt(dot(a,a)), U=[0,1,0], H=p.stem_height, D=p.crown_depth, rr=p.petiole_root_radius, rad=p.upper_radius, n=24, ap=rad*Math.cos(Math.PI/n), normals=Array.from({length:n},(_,j)=>[Math.cos((j+.5)*2*Math.PI/n),0,Math.sin((j+.5)*2*Math.PI/n)]);
 assert(D>2*rr&&rad>rr&&p.maintenance==="trimmed","unsupported mounting domain");
 function frame(a,b){const R=[Math.cos(a),0,Math.sin(a)], X=cross(U,R), Y=add(mul(U,Math.cos(b)),mul(R,-Math.sin(b))), Z=add(mul(R,Math.cos(b)),mul(U,Math.sin(b)));return {X,Y,Z,R}}
 function valid(f){const {X,Y,Z}=f;return [X,Y,Z].every(v=>Math.abs(norm(v)-1)<eps)&&Math.abs(dot(X,Y))<eps&&Math.abs(dot(X,Z))<eps&&Math.abs(dot(Y,Z))<eps&&dot(cross(X,Y),Z)>1-eps}
 function map(o,f,v){return add(o,add(mul(f.X,v[0]),add(mul(f.Y,v[1]),mul(f.Z,v[2]))))}
 function capMargin(o,f){return Math.min(...normals.map(n=>ap-dot(n,o)-rr*Math.hypot(dot(n,f.X),dot(n,f.Y))),H-o[1]-rr*Math.abs(f.Y[1]),o[1]-(H-D)-rr*Math.abs(f.Y[1]))}
 const alpha=p.fan_opening_deg*deg/2, edge=p.blade_span/(2*Math.sin(alpha)), k=(p.blade_radial_length**2/edge**2-Math.cos(alpha)**2)/Math.sin(alpha)**2, N=p.segment_count,c=p.blade_connected_fraction, step=2*alpha/N;
 const point=(t,a,ridge)=>{const s=Math.sin(a),q=Math.cos(a),r=p.blade_radial_length/Math.sqrt(q*q+k*s*s);return [t*r*s,-p.droop*t*t+ridge*p.pleat_amplitude*t,t*r*q]};
 const blade=[[0,0,0]];
 for(const t of [c/2,c])for(let j=0;j<=2*N;j++)blade.push(point(t,-alpha+step*j/2,j%2===0?0:((j-1)/2)%2===0?1:-1));
 for(const t of [(c+1)/2,1])for(let j=0;j<N;j++){const mid=-alpha+step*(j+.5),gap=p.tip_gap_fraction*(t-c)/(1-c);blade.push(point(t,mid-step/2*(1-gap),0),point(t,mid,j%2===0?1:-1),point(t,mid+step/2*(1-gap),0))}
 const mounts=[], samples=[], reachBound=rad+p.petiole_length+Math.hypot(p.blade_radial_length,p.droop+p.pleat_amplitude), bend=p.petiole_bend_deg*deg;
 for(let i=0;i<p.frond_count;i++){
 const u=i/(p.frond_count-1),a=(i*137.50776405003785%360)*deg,b=(25-40*u)*deg, f=frame(a,b);
 assert(valid(f),"invalid root frame");
 const surfaceRadius=ap/Math.max(...normals.map(n=>dot(n,f.R)));
 const h=H-rr-(D-2*rr)*u, anchor=add(mul(U,h),mul(f.R,surfaceRadius)), root=sub(anchor,mul(f.R,rr));
 assert(Math.abs(Math.max(...normals.map(n=>dot(n,anchor)))-ap)<eps,"anchor off faceted stem");
 const margin=capMargin(root,f);assert(margin>=-eps,"root cap not seated");
 assert(capMargin(add(root,mul(f.R,2*rr)),f)<0,"detached cap negative failed");
 assert(!valid({...f,X:mul(f.X,-1)}),"left-handed frame negative failed");
 let tip;
 for(let j=0;j<9;j++){const t=j/8,A=bend*t, local=bend===0?[0,0,p.petiole_length*t]:[0,p.petiole_length*(1-Math.cos(A))/bend,p.petiole_length*Math.sin(A)/bend];tip=map(root,f,local);samples.push(tip);}
 const end=frame(a,b+bend);assert(valid(end),"invalid tip frame");
 assert(Math.max(...normals.map(n=>dot(n,tip)))>ap,"petiole tip did not emerge");
 const world=blade.map(v=>map(tip,end,v));assert(norm(sub(world[0],tip))<eps,"blade detached");samples.push(...world);
 mounts.push({id:"frond-"+i,reference_height:H-D*u,anchor,root,pitch_deg:25-40*u,azimuth_deg:a/deg,cap_margin_m:margin,tip});
 }
 let minSpacing=Infinity;
 for(let i=0;i<mounts.length;i++)for(let j=i+1;j<mounts.length;j++)minSpacing=Math.min(minSpacing,norm(sub(mounts[i].root,mounts[j].root)));
 assert(minSpacing>2*rr,"root enclosing balls intersect");
 const maxR=Math.max(...samples.map(v=>Math.hypot(v[0],v[2]))), minY=Math.min(...samples.map(v=>v[1])),maxY=Math.max(...samples.map(v=>v[1]));
 assert(maxR<=reachBound+eps,"sample outside radial bound");
 return {fronds:mounts.length,blade_samples_per_frond:blade.length,world_samples:samples.length,root_frames:mounts.length,tip_frames:mounts.length,min_cap_margin_m:Math.min(...mounts.map(m=>m.cap_margin_m)),min_root_center_spacing_m:minSpacing,max_sample_radial_m:maxR,sample_height_m:[minY,maxY],conservative_radial_bound_m:reachBound,negative_checks:["detached root cap","left-handed frame"],mounts};
}
const p=JSON.parse(readFileSync(process.argv[2] ?? "spec/assets/families/A06/palm/parameters.json","utf8"));
console.log(JSON.stringify(study(p),null,2));
