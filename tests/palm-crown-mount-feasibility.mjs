// Static crown mount feasibility only; no production mesh or dependencies.
import {readFileSync} from "node:fs";
function study(p,draw=false){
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
 const mounts=[], samples=[], geometry=[], reachBound=rad+p.petiole_length+Math.hypot(p.blade_radial_length,p.droop+p.pleat_amplitude), bend=p.petiole_bend_deg*deg;
 for(let i=0;i<p.frond_count;i++){
 const u=i/(p.frond_count-1),a=(i*137.50776405003785%360)*deg,b=(25-40*u)*deg, f=frame(a,b);
 assert(valid(f),"invalid root frame");
 const surfaceRadius=ap/Math.max(...normals.map(n=>dot(n,f.R)));
 const h=H-rr-(D-2*rr)*u, anchor=add(mul(U,h),mul(f.R,surfaceRadius)), root=sub(anchor,mul(f.R,rr));
 assert(Math.abs(Math.max(...normals.map(n=>dot(n,anchor)))-ap)<eps,"anchor off faceted stem");
 const margin=capMargin(root,f);assert(margin>=-eps,"root cap not seated");
 assert(capMargin(add(root,mul(f.R,2*rr)),f)<0,"detached cap negative failed");
 assert(!valid({...f,X:mul(f.X,-1)}),"left-handed frame negative failed");
 let tip; const tube=[], centers=[];
 for(let j=0;j<9;j++){const t=j/8,A=bend*t, local=bend===0?[0,0,p.petiole_length*t]:[0,p.petiole_length*(1-Math.cos(A))/bend,p.petiole_length*Math.sin(A)/bend];tip=map(root,f,local);samples.push(tip);centers.push(tip);const section=frame(a,b+A),radius=rr+(p.petiole_tip_radius-rr)*t;tube.push(Array.from({length:8},(_,k)=>map(tip,section,[radius*Math.cos(k*Math.PI/4),radius*Math.sin(k*Math.PI/4),0])));}
 const end=frame(a,b+bend);assert(valid(end),"invalid tip frame");
 assert(Math.max(...normals.map(n=>dot(n,tip)))>ap,"petiole tip did not emerge");
 const world=blade.map(v=>map(tip,end,v));assert(norm(sub(world[0],tip))<eps,"blade detached");samples.push(...world);
 const tipMargin=Math.max(...normals.map(n=>dot(n,tip)-ap-p.petiole_tip_radius*Math.hypot(dot(n,end.X),dot(n,end.Y))));
 assert(tipMargin>eps,"tip cap not fully outside stem side");
 geometry.push({tube,centers,blade:world,root,tip,tipMargin,R:f.R,end,stationFrames:Array.from({length:9},(_,j)=>frame(a,b+bend*j/8))});
 mounts.push({id:"frond-"+i,reference_height:H-D*u,anchor,root,pitch_deg:25-40*u,azimuth_deg:a/deg,cap_margin_m:margin,tip});
 }
 let minSpacing=Infinity;
 for(let i=0;i<mounts.length;i++)for(let j=i+1;j<mounts.length;j++)minSpacing=Math.min(minSpacing,norm(sub(mounts[i].root,mounts[j].root)));
 assert(minSpacing>2*rr,"root enclosing balls intersect");
 const maxR=Math.max(...samples.map(v=>Math.hypot(v[0],v[2]))), minY=Math.min(...samples.map(v=>v[1])),maxY=Math.max(...samples.map(v=>v[1]));
 assert(maxR<=reachBound+eps,"sample outside radial bound");

 // Face list mirrors tools/palm-blade-incidence.jq; no alternate blade design.
 const faces=[],ring=2*N+1,distal=1+2*ring;
 function strip(a,b,c,d){faces.push([a,c,d],[a,d,b]);}
 for(let i=0;i<2*N;i++){faces.push([0,1+i,2+i]);strip(1+i,2+i,1+ring+i,2+ring+i);}
 for(let s=0;s<N;s++)for(let j=0;j<2;j++){const a=1+ring+2*s+j,b=distal+3*s+j;strip(a,a+1,b,b+1);strip(b,b+1,b+3*N,b+3*N+1);}
 assert(faces.length===14*N,"unexpected blade face count");
 const bladeTriangles=geometry.flatMap(g=>faces.map(f=>f.map(i=>g.blade[i])));
 const tubeTriangles=[];
 for(const g of geometry){
 for(let j=0;j<8;j++)for(let k=0;k<8;k++){const l=(k+1)%8,a=g.tube[j][k],b=g.tube[j][l],c=g.tube[j+1][k],d=g.tube[j+1][l];tubeTriangles.push([a,d,c],[a,b,d]);}
 for(const [j,center] of [[0,g.root],[8,g.tip]])for(let k=0;k<8;k++)tubeTriangles.push(j===0?[center,g.tube[j][(k+1)%8],g.tube[j][k]]:[center,g.tube[j][k],g.tube[j][(k+1)%8]]);
 }
 const tubePoints=geometry.flatMap(g=>g.tube.flat()), meshSamples=samples.concat(tubePoints);
 const tubeRadius=Math.max(...tubePoints.map(v=>Math.hypot(v[0],v[2])));
 assert(tubeRadius<=reachBound+eps,"tube sample outside crown bound");

 // Each polygonal tube interval is contained in the convex hull of its rings,
 // hence within the capsule of its center segment and maximum endpoint radius.
 function segDist(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),w=sub(a,c),A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w),det=A*C-B*B,clamp=t=>Math.min(1,Math.max(0,t));
 const candidates=[[0,clamp(E/C)],[1,clamp((E+B)/C)],[clamp(-D/A),0],[clamp((B-D)/A),1]];
 if(det>1e-18){const s=(B*E-C*D)/det,t=(A*E-B*D)/det;if(s>=0&&s<=1&&t>=0&&t<=1)candidates.push([s,t]);}
 return Math.min(...candidates.map(([s,t])=>norm(sub(add(a,mul(u,s)),add(c,mul(v,t))))));
 }
 assert(Math.abs(segDist([0,0,0],[1,0,0],[.5,-1,0],[.5,1,0]))<eps,"crossing segment check");
 assert(Math.abs(segDist([0,0,0],[1,0,0],[0,2,0],[1,2,0])-2)<eps,"parallel segment check");
 const radiusAt=j=>rr+(p.petiole_tip_radius-rr)*j/8;
 let minTubeGap=Infinity, capsulePairs=0, unresolvedTubePairs=0, minBladeStemGap=Infinity, minPostRootGap=Infinity;
 const tubePairIds=[];
 for(let i=0;i<geometry.length;i++){
 const g=geometry[i];
 // Trunk radius below the crown band is slightly larger; use the maximum
 // radius on the height range of a component, and radial half-space along R.
 const stemRadiusAt=y=>y<=p.flare_height?p.base_radius+(p.upper_radius+(p.base_radius-p.upper_radius)*.2-p.base_radius)*Math.max(0,y)/p.flare_height:y<H-D?p.upper_radius+(p.base_radius-p.upper_radius)*.2*(H-D-y)/(H-D-p.flare_height):p.upper_radius;
 const gap=points=>Math.min(...points.map(x=>dot(x,g.R)))-stemRadiusAt(Math.min(...points.map(x=>x[1])));
 minBladeStemGap=Math.min(minBladeStemGap,gap(g.blade));
 // Permit seating in first interval only if all later ring hulls have
 // strictly positive separation in the same outward half-space.
 minPostRootGap=Math.min(minPostRootGap,gap(g.tube.slice(1).flat()));
 for(let j=i+1;j<geometry.length;j++){
 const h=geometry[j];let unresolved=false;
 for(let k=0;k<8;k++)for(let l=0;l<8;l++){
 const d=segDist(g.centers[k],g.centers[k+1],h.centers[l],h.centers[l+1])-radiusAt(k)-radiusAt(l);
 minTubeGap=Math.min(minTubeGap,d);capsulePairs++;if(d<=eps){unresolvedTubePairs++;unresolved=true;}
 }
 if(unresolved)tubePairIds.push([i,j]);
 }}
 const runtimeRadius=reachBound, runtimeY=[H-D-(p.petiole_length+Math.hypot(p.blade_radial_length,p.droop+p.pleat_amplitude)),H+p.petiole_length+Math.hypot(p.blade_radial_length,p.droop+p.pleat_amplitude)];
 assert(meshSamples.every(v=>v[1]>=runtimeY[0]-eps&&v[1]<=runtimeY[1]+eps),"static vertical bound");
 assert(minBladeStemGap>eps,"blade stem separation failed");
 const contacts={capsule_pairs:capsulePairs,min_tube_capsule_gap_m:minTubeGap,unresolved_capsule_pairs:unresolvedTubePairs,unresolved_frond_pairs:tubePairIds,min_blade_stem_halfspace_gap_m:minBladeStemGap,min_post_root_ring_halfspace_gap_m:minPostRootGap,static_crown_radius_m:runtimeRadius,static_crown_y_m:runtimeY};

 if(draw)return {bladeTriangles,tubeTriangles,H,reachBound,fronds:p.frond_count,geometry,localBlade:blade,faces,contacts};

 return {contacts,blade_triangles:bladeTriangles.length,tube_triangles:tubeTriangles.length,min_tip_cap_side_margin_m:Math.min(...geometry.map(g=>g.tipMargin)),max_tube_sample_radius_m:tubeRadius,combined_sample_height_m:[Math.min(...meshSamples.map(v=>v[1])),Math.max(...meshSamples.map(v=>v[1]))],fronds:mounts.length,blade_samples_per_frond:blade.length,world_samples:samples.length,root_frames:mounts.length,tip_frames:mounts.length,min_cap_margin_m:Math.min(...mounts.map(m=>m.cap_margin_m)),min_root_center_spacing_m:minSpacing,max_sample_radial_m:maxR,sample_height_m:[minY,maxY],conservative_radial_bound_m:reachBound,negative_checks:["detached root cap","left-handed frame"],mounts};
}

// Orthographic occupancy: fixed 20 mm pixel-centre sampling, not exact union area.
// Paint both component classes separately to keep petiole structure visible.
function projection(g,view){
 const step=.02,w=250,h=view==="top"?250:150,xmin=-2.5,ymin=view==="top"?-2.5:-1;
 const a=new Uint8Array(w*h),project=v=>[v[0],view==="top"?v[2]:v[1]-g.H];
 function stamp(tris,bit){
 for(const t of tris){const [p,q,r]=t.map(project),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),area=cross(p,q,r);if(Math.abs(area)<1e-14)continue;
 const x0=Math.max(0,Math.ceil((Math.min(p[0],q[0],r[0])-xmin)/step-.5)),x1=Math.min(w-1,Math.floor((Math.max(p[0],q[0],r[0])-xmin)/step-.5)),y0=Math.max(0,Math.ceil((Math.min(p[1],q[1],r[1])-ymin)/step-.5)),y1=Math.min(h-1,Math.floor((Math.max(p[1],q[1],r[1])-ymin)/step-.5));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const v=[xmin+(x+.5)*step,ymin+(y+.5)*step],s=Math.sign(area);if([cross(p,q,v),cross(q,r,v),cross(r,p,v)].every(z=>s*z>=-1e-12))a[y*w+x]|=bit;}
 }}
 stamp(g.bladeTriangles,1);stamp(g.tubeTriangles,2);
 let blade=0,tube=0,total=0;for(const v of a){if(v&1)blade++;if(v&2)tube++;if(v)total++;}
 if(!total)throw Error("empty projection");
 // Row spans, in pixel units; deterministic and compact.
 function spans(bit){let d="";for(let y=0;y<h;y++)for(let x=0;x<w;){if(!(a[y*w+x]&bit)){x++;continue;}const start=x;while(x<w&&(a[y*w+x]&bit))x++;d+="M"+start+" "+(h-y-1)+"h"+(x-start)+"v1h-"+(x-start)+"z";}return d;}
 return {w,h,blade:spans(1),tube:spans(2),area:{blade_cells:blade,tube_cells:tube,union_cells:total,cell_m2:step*step}};
}
function compare(p,q){
 const gs=[study(p,true),study(q,true)], out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 830" width="900" height="830">','<rect width="900" height="830" fill="#ffffff"/>','<g font-family="sans-serif" fill="#24352d">','<text x="24" y="34" font-size="24">A06.palm.01 — static crown projection comparison</text>','<text x="24" y="58" font-size="13">Same scale · 20 mm occupancy cells · analytical, not shaded rendering</text>'];
 const results=[];
 for(let i=0;i<2;i++){const g=gs[i],x=45+i*440;
 out.push('<text x="'+x+'" y="93" font-size="17">'+(i?"Fuller crown":"Baseline")+' — '+g.fronds+' fronds</text>');
 for(const view of ["top","side"]){const v=projection(g,view),y=view==="top"?120:548;
 results.push({fronds:g.fronds,view,...v.area});
 out.push('<text x="'+x+'" y="'+(y-8)+'" font-size="13">'+(view==="top"?"Top (XZ)":"Side (XY, height relative to stem top)")+'</text>');
 out.push('<g transform="translate('+x+' '+y+') scale(1.55)">','<rect width="'+v.w+'" height="'+v.h+'" fill="#f4f6f2" stroke="#ccd5cc" stroke-width=".6"/>','<path d="M125 0V'+v.h+'M0 '+(view==="top"?125:100)+'H250" stroke="#b9c4bb" stroke-width=".6"/>','<path d="'+v.blade+'" fill="#52845b"/>','<path d="'+v.tube+'" fill="#8b7046"/>');
 if(view==="top")out.push('<circle cx="125" cy="125" r="'+(g.reachBound/.02).toFixed(3)+'" fill="none" stroke="#557064" stroke-dasharray="3 2" stroke-width=".7"/>');
 out.push('</g>');
 }}
 out.push('<rect x="45" y="795" width="14" height="14" fill="#52845b"/><text x="65" y="807" font-size="13">Blade occupancy</text><rect x="235" y="795" width="14" height="14" fill="#8b7046"/><text x="255" y="807" font-size="13">Petiole occupancy</text><text x="465" y="807" font-size="13">Dashed circle: conservative crown radius</text>','</g></svg>');
 return {svg:out.join("\n")+"\n",results};
}


// Static triangle intersection: AABB rejection followed by separating axes.
// Extra in-plane axes handle coplanar triangles; near contacts count conservatively.
function surfaceContacts(g){
 const eps=1e-9, sub=(a,b)=>a.map((x,i)=>x-b[i]), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>Math.hypot(...a);
 function bounds(t){return [0,1,2].map(i=>[Math.min(...t.map(v=>v[i])),Math.max(...t.map(v=>v[i]))]);}
 function overlap(a,b){return a.every((v,i)=>v[1]>=b[i][0]-eps&&b[i][1]>=v[0]-eps);}
 function prepare(t){const e=t.map((v,i)=>sub(t[(i+1)%3],v)),n=cross(e[0],e[1]);if(norm(n)<1e-14)throw Error("degenerate triangle");return {t,e,n,b:bounds(t)};}
 function hit(a,b){
 const axes=[a.n,b.n];for(const u of a.e)for(const v of b.e)axes.push(cross(u,v));
 for(const u of a.e)axes.push(cross(a.n,u));for(const v of b.e)axes.push(cross(b.n,v));
 for(const v of axes){const l=norm(v);if(l<1e-14)continue;const x=a.t.map(p=>dot(p,v)/l),y=b.t.map(p=>dot(p,v)/l);if(Math.max(...x)<Math.min(...y)-eps||Math.max(...y)<Math.min(...x)-eps)return false;}
 return true;
 }
 const test=([[0,0,0],[1,0,0],[0,1,0]]), a=prepare(test);
 const cases=[
 [[[.2,.2,-1],[.2,.2,1],[.8,.2,0]],true],
 [[[.2,.2,0],[.4,.2,0],[.2,.4,0]],true],
 [[[.8,.8,0],[1,.8,0],[.8,1,0]],false],
 [[[0,0,1],[1,0,1],[0,1,1]],false],
 [[[1,0,0],[2,0,0],[1,1,0]],true]
 ];
 for(const [t,expected] of cases)if(hit(a,prepare(t))!==expected)throw Error("triangle contact self-test failed");
 const components=[];
 for(let i=0;i<g.fronds;i++)for(const [role,all,n] of [["blade",g.bladeTriangles,448],["tube",g.tubeTriangles,144]]){
 const tris=all.slice(i*n,(i+1)*n).map(prepare);components.push({i,role,tris,b:bounds(tris.flatMap(t=>t.t))});
 }
 const report={blade_blade:{component_pairs:0,aabb_pairs:0,narrow_tests:0,triangle_contacts:0,frond_pairs:[]},blade_tube:{component_pairs:0,aabb_pairs:0,narrow_tests:0,triangle_contacts:0,frond_pairs:[]}};
 for(let i=0;i<components.length;i++)for(let j=i+1;j<components.length;j++){
 const a=components[i],b=components[j];if(a.i===b.i||a.role==="tube"&&b.role==="tube")continue;
 const key=a.role===b.role?"blade_blade":"blade_tube",o=report[key];o.component_pairs++;if(!overlap(a.b,b.b))continue;o.aabb_pairs++;
 let count=0;
 for(const x of a.tris)for(const y of b.tris)if(overlap(x.b,y.b)){o.narrow_tests++;if(hit(x,y))count++;}
 if(count){o.triangle_contacts+=count;o.frond_pairs.push({a:a.i,a_role:a.role,b:b.i,b_role:b.role,triangle_contacts:count});}
 }

 // The local XZ projection of each blade is a piecewise-linear graph.
 // Check all pairs for overlap other than their actual common simplex.
 const point2=v=>[v[0],v[2]], orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const on=(a,b,c)=>Math.abs(orient(a,b,c))<=1e-12&&[0,1].every(k=>c[k]>=Math.min(a[k],b[k])-eps&&c[k]<=Math.max(a[k],b[k])+eps);
 const inside=(a,t)=>{const s=Math.sign(orient(...t));return t.every((v,i)=>s*orient(v,t[(i+1)%3],a)>=-1e-12);};
 const local=g.faces.map(f=>({ids:f,pts:f.map(i=>point2(g.localBlade[i]))}));
 let bladePairs=0,bladeAdjacent=0;
 for(const a of local)if(Math.abs(orient(...a.pts))<=1e-12)throw Error("degenerate projected blade");
 for(let i=0;i<local.length;i++)for(let j=i+1;j<local.length;j++){
 const a=local[i],b=local[j];bladePairs++;
 const shared=a.ids.filter(x=>b.ids.includes(x));if(shared.length)bladeAdjacent++;
 for(const [x,y] of [[a,b],[b,a]])for(let k=0;k<3;k++)if(!shared.includes(x.ids[k])&&inside(x.pts[k],y.pts))throw Error("unexpected projected blade vertex contact");
 for(let k=0;k<3;k++)for(let l=0;l<3;l++){
 const A=a.pts[k],B=a.pts[(k+1)%3],C=b.pts[l],D=b.pts[(l+1)%3],u=orient(A,B,C),v=orient(A,B,D),w=orient(C,D,A),z=orient(C,D,B);
 if(u*v<0&&w*z<0&&Math.min(Math.abs(u),Math.abs(v),Math.abs(w),Math.abs(z))>1e-12)throw Error("crossing projected blade edges");
 }
 }
 let stationChecks=0,minStationGap=Infinity,minOwnBlade=Infinity,ownRootTests=0,closedTubes=0,nonincidentPairs=0,narrowSelf=0,minTubeVolume=Infinity;
 for(let i=0;i<g.geometry.length;i++){
 const h=g.geometry[i],tris=g.tubeTriangles.slice(i*144,(i+1)*144),verts=[...h.tube.flat(),h.root,h.tip],ids=new Map(verts.map((v,i)=>[v,i])),edges=new Map();
 let vol=0;
 for(const t of tris){const p=t.map(v=>sub(v,h.root));vol+=dot(p[0],cross(p[1],p[2]))/6;
 for(let k=0;k<3;k++){const a=ids.get(t[k]),b=ids.get(t[(k+1)%3]),key=[a,b].sort((a,b)=>a-b).join(",");if(!edges.has(key))edges.set(key,[]);edges.get(key).push(a<b?1:-1);}}
 if(edges.size!==216||[...edges.values()].some(a=>a.length!==2||a[0]+a[1]!==0)||vol<=eps)throw Error("tube winding/closure");
 closedTubes++;minTubeVolume=Math.min(minTubeVolume,vol);
 for(let j=0;j<9;j++)for(let k=0;k<9;k++)if(j!==k)for(const v of h.tube[k]){
 const d=Math.sign(k-j)*dot(sub(v,h.centers[j]),h.stationFrames[j].Z);if(d<=eps)throw Error("tube station ordering");minStationGap=Math.min(minStationGap,d);stationChecks++;}
 for(const v of h.blade.slice(1)){const d=dot(sub(v,h.tip),h.end.Z);if(d<=eps)throw Error("blade behind tip plane");minOwnBlade=Math.min(minOwnBlade,d);}
 ownRootTests++;
 const t=tris.map(prepare);
 for(let j=0;j<t.length;j++)for(let k=j+1;k<t.length;k++)if(!tris[j].some(v=>tris[k].includes(v))){
 nonincidentPairs++;if(overlap(t[j].b,t[k].b)){narrowSelf++;if(hit(t[j],t[k]))throw Error("nonincident tube self-contact");}}
 }
 // Foreign containment: disjoint capsule envelopes put every tip root
 // outside every foreign tube; connected blade plus zero surface contacts
 // rules out wholly contained blade for the closed nominal tube surface.
 if(g.contacts.unresolved_capsule_pairs!==0||report.blade_tube.triangle_contacts!==0)throw Error("foreign containment unresolved");
 const self={blade_projected_pairs:bladePairs,blade_incident_pairs:bladeAdjacent,closed_tubes:closedTubes,min_tube_volume_m3:minTubeVolume,station_checks:stationChecks,min_station_separation_m:minStationGap,nonincident_tube_pairs:nonincidentPairs,narrow_tube_tests:narrowSelf,own_tip_plane_checks:ownRootTests,min_blade_forward_m:minOwnBlade,foreign_containment_pairs:g.fronds*(g.fronds-1)};

 return {fronds:g.fronds,epsilon_m:eps,self_tests:cases.length,self,...report};
}

const p=JSON.parse(readFileSync(process.argv[2] ?? "spec/assets/families/A06/palm/parameters.json","utf8"));
if(process.argv[3]==='--mesh'){
 const g=study(p,true);console.log(JSON.stringify({geometry:g.geometry,localBlade:g.localBlade,faces:g.faces,contacts:g.contacts}));
}else if(process.argv[3]==='--contacts')console.log(JSON.stringify(surfaceContacts(study(p,true)),null,2));else if(process.argv[3]){const q=JSON.parse(readFileSync(process.argv[3],"utf8"));const c=compare(p,q);if(process.argv.includes("--svg"))process.stdout.write(c.svg);else console.log(JSON.stringify(c.results,null,2));}else console.log(JSON.stringify(study(p),null,2));
