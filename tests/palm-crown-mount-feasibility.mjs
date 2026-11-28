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
 let tip; const tube=[];
 for(let j=0;j<9;j++){const t=j/8,A=bend*t, local=bend===0?[0,0,p.petiole_length*t]:[0,p.petiole_length*(1-Math.cos(A))/bend,p.petiole_length*Math.sin(A)/bend];tip=map(root,f,local);samples.push(tip);const section=frame(a,b+A),radius=rr+(p.petiole_tip_radius-rr)*t;tube.push(Array.from({length:8},(_,k)=>map(tip,section,[radius*Math.cos(k*Math.PI/4),radius*Math.sin(k*Math.PI/4),0])));}
 const end=frame(a,b+bend);assert(valid(end),"invalid tip frame");
 assert(Math.max(...normals.map(n=>dot(n,tip)))>ap,"petiole tip did not emerge");
 const world=blade.map(v=>map(tip,end,v));assert(norm(sub(world[0],tip))<eps,"blade detached");samples.push(...world);
 const tipMargin=Math.max(...normals.map(n=>dot(n,tip)-ap-p.petiole_tip_radius*Math.hypot(dot(n,end.X),dot(n,end.Y))));
 assert(tipMargin>eps,"tip cap not fully outside stem side");
 geometry.push({tube,blade:world,root,tip,tipMargin});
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
 for(let j=0;j<8;j++)for(let k=0;k<8;k++){const l=(k+1)%8,a=g.tube[j][k],b=g.tube[j][l],c=g.tube[j+1][k],d=g.tube[j+1][l];tubeTriangles.push([a,c,d],[a,d,b]);}
 for(const [j,center] of [[0,g.root],[8,g.tip]])for(let k=0;k<8;k++)tubeTriangles.push([center,g.tube[j][k],g.tube[j][(k+1)%8]]);
 }
 const tubePoints=geometry.flatMap(g=>g.tube.flat()), meshSamples=samples.concat(tubePoints);
 const tubeRadius=Math.max(...tubePoints.map(v=>Math.hypot(v[0],v[2])));
 assert(tubeRadius<=reachBound+eps,"tube sample outside crown bound");
 if(draw)return {bladeTriangles,tubeTriangles,H,reachBound,fronds:p.frond_count};

 return {blade_triangles:bladeTriangles.length,tube_triangles:tubeTriangles.length,min_tip_cap_side_margin_m:Math.min(...geometry.map(g=>g.tipMargin)),max_tube_sample_radius_m:tubeRadius,combined_sample_height_m:[Math.min(...meshSamples.map(v=>v[1])),Math.max(...meshSamples.map(v=>v[1]))],fronds:mounts.length,blade_samples_per_frond:blade.length,world_samples:samples.length,root_frames:mounts.length,tip_frames:mounts.length,min_cap_margin_m:Math.min(...mounts.map(m=>m.cap_margin_m)),min_root_center_spacing_m:minSpacing,max_sample_radial_m:maxR,sample_height_m:[minY,maxY],conservative_radial_bound_m:reachBound,negative_checks:["detached root cap","left-handed frame"],mounts};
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

const p=JSON.parse(readFileSync(process.argv[2] ?? "spec/assets/families/A06/palm/parameters.json","utf8"));
if(process.argv[3]){const q=JSON.parse(readFileSync(process.argv[3],"utf8"));const c=compare(p,q);if(process.argv.includes("--svg"))process.stdout.write(c.svg);else console.log(JSON.stringify(c.results,null,2));}else console.log(JSON.stringify(study(p),null,2));
