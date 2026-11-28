// Nominal static interface study, no actual physics or mesh export.
import {readFileSync} from "node:fs";
function sidewalk(p){
 const e=1e-9,assert=(b,m)=>{if(!b)throw Error(m)},w=p.width,l=p.length,n=p.modules_per_fixture,s=p.cross_slope,t=p.thickness,L=l*n;
 function profile(z,slope=s){return [-w/2,w/2].flatMap(x=>[[x,-slope*x,z],[x,-slope*x-t,z]])}
 const same=(a,b)=>a.every((v,i)=>v.every((x,k)=>Math.abs(x-b[i][k])<=e));
 const rings=Array.from({length:n+1},(_,i)=>profile(i*l));
 for(let i=1;i<n;i++)assert(same(profile((i-1)*l+l),rings[i]),"seam mismatch");
 assert(!same(profile(l,s+.001),rings[1]),"slope mismatch negative");
 const bands=Array.from({length:n-1},(_,i)=>({id:"joint/"+(i+1),z:(i+1)*l,range:[(i+1)*l-p.joint_visual_width/2,(i+1)*l+p.joint_visual_width/2]}));
 assert(bands.every((b,i)=>b.range[0]>0&&b.range[1]<L&&(i===0||b.range[0]>bands[i-1].range[1])),"band overlap");
 let samples=0,maxJump=0;
 for(let i=1;i<n;i++)for(const x of [-w/2,0,w/2]){const [a,b]=[rings[i][0],rings[i][2]],y=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);maxJump=Math.max(maxJump,Math.abs(y+s*x));samples++;}
 assert(maxJump<=e,"proxy plane mismatch");
 return {run_length_m:L,crossfall_m:w*s,volume_m3:w*L*t,proxy_vertices:8,proxy_triangles:12,visual_vertices:4*(n+1),visual_triangles:8*n+4,normal:[s/Math.hypot(s,1),1/Math.hypot(s,1),0],bounds:{min:[-w/2,-s*w/2-t,0],max:[w/2,s*w/2,L]},seam_samples:samples,max_height_jump_m:maxJump,bands,negative_checks:["mismatched slope"]};
}
function bench(p){
 const e=1e-9,assert=(b,m)=>{if(!b)throw Error(m)},w=p.width/2,d=p.seat_depth/2,h=p.seat_height,bottom=h-p.slat_thickness,rail=bottom-p.rail_height,reach=p.back_reach,backFront=-reach+p.back_upright_depth+p.back_slat_thickness;
 const box=(id,min,max)=>({id,min,max}),seat=box("seat",[-w,bottom,-d],[w,h,d]),back=box("back",[-w,p.back_lower_edge,-reach+p.back_upright_depth],[w,p.back_height,backFront]),proxies=[seat,back],feet=[],anchors=[];
 for(const x of [-p.support_offset,p.support_offset]){
 const a=x-p.support_width/2,b=x+p.support_width/2;proxies.push(box("rail/"+x,[a,rail,-reach],[b,bottom,d]),box("upright/"+x,[a,bottom,-reach],[b,p.back_height,-reach+p.back_upright_depth]));
 for(const z of [-p.foot_offset,p.foot_offset]){proxies.push(box("foot/"+x+"/"+z,[a,0,z-p.leg_depth/2],[b,rail,z+p.leg_depth/2]));feet.push([x,0,z]);}}
 function validate(ps,as){
 assert(ps.length===10&&new Set(ps.map(p=>p.id)).size===10,"proxy count/ID");
 for(const b of ps)assert(b.min.every((x,i)=>b.max[i]-x>e),"nonpositive proxy");
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++)assert(!ps[i].min.every((x,k)=>Math.min(ps[i].max[k],ps[j].max[k])-Math.max(x,ps[j].min[k])>e),"proxy overlap");
 const s=ps.find(x=>x.id==="seat");for(const a of as)assert(Math.abs(a[1]-s.max[1])<e&&a[0]>s.min[0]&&a[0]<s.max[0]&&a[2]>s.min[2]&&a[2]<s.max[2],"anchor outside seat");
 assert(!ps.some(b=>b.min[0]<0&&b.max[0]>0&&b.min[1]<rail-e),"center underside blocked");
 }
 for(let i=0;i<p.anchor_count;i++)anchors.push([(i-(p.anchor_count-1)/2)*p.anchor_spacing,h,0]);
 validate(proxies,anchors);
 const bad=anchors.map(a=>a.slice());bad[0][0]=w+.01;let reject=false;try{validate(proxies,bad)}catch(e){reject=String(e).includes("anchor outside seat")}assert(reject,"anchor negative failed");
 const contains=(a,b)=>a.min.every((x,i)=>x<=b.min[i]+e&&a.max[i]>=b.max[i]-e);
 for(let i=0;i<p.slat_count;i++){const z=-d+i*(p.slat_width+p.slat_gap);assert(contains(seat,box("",[-w,bottom,z],[w,h,z+p.slat_width])),"seat coverage")}
 for(let i=0;i<p.back_slat_count;i++){const y=p.back_lower_edge+i*(p.back_slat_height+p.back_slat_gap);assert(contains(back,box("",[-w,y,back.min[2]],[w,y+p.back_slat_height,backFront])),"back coverage")}
 return {proxy_count:proxies.length,proxy_triangles:12*proxies.length,feet,anchors,seat_gap_fill_m2:p.width*(p.slat_count-1)*p.slat_gap,back_gap_fill_m2:p.width*(p.back_slat_count-1)*p.back_slat_gap,underseat_clear_width_m:2*p.support_offset-p.support_width,underseat_clear_height_m:rail,back_lower_gap_m:p.back_lower_edge-h,proxies,negative_checks:["anchor outside seat"]};
}
const [s,b,q]=process.argv.slice(2).map(path=>JSON.parse(readFileSync(path,"utf8")));
console.log(JSON.stringify({sidewalk:sidewalk(s),bench:bench(b),lower_back:bench(q)},null,2));
