// Nominal un-beveled bench contact check; no production geometry.
import {readFileSync} from "node:fs";
function contacts(p){
 const e=1e-9,assert=(v,m)=>{if(!v)throw Error(m)},near=(a,b)=>Math.abs(a-b)<=e,boxes=[],w=p.width/2,d=p.seat_depth/2,h=p.seat_height,under=h-p.slat_thickness,rail=under-p.rail_height,zback=-p.back_reach+p.back_upright_depth;
 const box=(id,min,max)=>boxes.push({id,min,max});
 for(let i=0;i<p.slat_count;i++){const z=-d+i*(p.slat_width+p.slat_gap);box("seat/slat/"+i,[-w,under,z],[w,h,z+p.slat_width]);}
 for(let i=0;i<p.back_slat_count;i++){const y=p.back_lower_edge+i*(p.back_slat_height+p.back_slat_gap);box("back/slat/"+i,[-w,y,zback],[w,y+p.back_slat_height,zback+p.back_slat_thickness]);}
 for(const [side,x] of [["negative", -p.support_offset],["positive",p.support_offset]]){
 const a=x-p.support_width/2,b=x+p.support_width/2;
 box("frame/"+side+"/rail",[a,rail,-p.back_reach],[b,under,d]);
 box("frame/"+side+"/upright",[a,under,-p.back_reach],[b,p.back_height,zback]);
 for(const [end,z] of [["rear",-p.foot_offset],["front",p.foot_offset]])box("frame/"+side+"/leg/"+end,[a,0,z-p.leg_depth/2],[b,rail,z+p.leg_depth/2]);}
 function evaluate(bs){
 const edges=[],counts={seat_rail:0,back_upright:0,rail_leg:0,rail_upright:0};let pairs=0;
 assert(bs.length===18&&new Set(bs.map(x=>x.id)).size===18,"component count");
 for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){
 const a=bs[i],b=bs[j],o=a.min.map((v,k)=>Math.min(a.max[k],b.max[k])-Math.max(v,b.min[k]));pairs++;
 assert(!o.every(v=>v>e),"positive-volume overlap");
 if(o.filter(v=>near(v,0)).length!==1||o.filter(v=>v>e).length!==2)continue;
 const s=[a.id,b.id].join("|"),k=s.includes("seat/slat")&&s.includes("/rail")?"seat_rail":s.includes("back/slat")&&s.includes("/upright")?"back_upright":s.includes("/rail")&&s.includes("/leg/")?"rail_leg":s.includes("/rail")&&s.includes("/upright")?"rail_upright":null;
 assert(k!==null,"unexpected contact");counts[k]++;edges.push([a.id,b.id]);
 }
 assert(counts.seat_rail===12&&counts.back_upright===8&&counts.rail_leg===4&&counts.rail_upright===2,"missing contact");
 const seen=new Set(),q=[bs[0].id];while(q.length){const id=q.pop();if(seen.has(id))continue;seen.add(id);for(const [a,b] of edges)if(a===id)q.push(b);else if(b===id)q.push(a);}
 assert(seen.size===18,"disconnected bench");return {components:18,pairs,contacts:counts,connected:seen.size,logical_vertices:144,logical_triangles:216};
 }
 const report=evaluate(boxes);
 const bad=boxes.map(b=>({id:b.id,min:b.min.slice(),max:b.max.slice()}));const railBox=bad.find(b=>b.id==="frame/negative/rail");railBox.max[1]-=.001;
 let rejected=false;try{evaluate(bad)}catch(e){rejected=String(e).includes("missing contact")}assert(rejected,"floating slat negative failed");
 return {...report,negative_tests:["rail contact gap"]};
}
console.log(JSON.stringify(contacts(JSON.parse(readFileSync(process.argv[2],"utf8"))),null,2));
