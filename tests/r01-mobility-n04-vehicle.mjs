// N04 straight vehicle connectors only. No turning or live traffic.
// Reuse the exact RD01 proxy and M02 static obstacle inventory.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fixture,front,obstacles,m,box,overlap,gap} from './r01-mobility-straight.mjs';
const [pedInput,output]=process.argv.slice(2);
const raw=readFileSync(pedInput);
const pedSha=createHash('sha256').update(raw).digest('hex');
assert.equal(pedSha,'47b88a3c7e3c55d83ee70796b7c2bc7fdd9536d5865dd7f7c07d92cbc9f1b7be');
const ped=JSON.parse(raw);
const zone=ped.conflict_zones[0];
assert.equal(zone.id,'N04-exclusive');
assert.deepEqual(zone.bounds_mm,[78000,138000,104000,162000]);
const [x0,y0,x1,y1]=zone.bounds_mm;
assert.deepEqual(front.intersection_reservations.find(r=>r.bounds[1]===138).bounds,[78,138,26,24]);
const v0=front.sections.find(s=>s.id==='V0'),v1=front.sections.find(s=>s.id==='V1');
assert.deepEqual([v0.start,v0.length,v1.start,v1.length],[90,48,162,54]);
const travel=front.strips.find(s=>s.id==='travel');
assert.deepEqual([travel.x_min,travel.x_max],[88.5,95.5]);
assert.deepEqual(m.sedan.collision.boxes[0].min,[-.91,0,-2.47]);
assert.deepEqual(m.sedan.collision.boxes[0].max,[.91,1.43,2.33]);
const halfWidth=910,halfLength=2470;
const nodes=fixture.nodes.filter(n=>n.id.startsWith('lane-')).map(n=>({...n}));
const edges=fixture.edges.filter(e=>e.mode==='vehicle').map(e=>({...e,conflict:null}));
const sweeps=[];
const crossing=ped.sweeps.find(s=>s.id==='N04/west>N04/east');
assert(crossing);
function validate(a,b,side,obs){
 assert(a.x_mm===b.x_mm,'non-straight connector');
 const x=a.x_mm;
 assert.equal(x,side==='south'?90250:93750,'wrong lane center');
 assert(side==='south'?a.y_mm<b.y_mm:a.y_mm>b.y_mm,'wrong direction');
 const s=box(a.id+'>'+b.id,x-halfWidth,Math.min(a.y_mm,b.y_mm)-halfLength,x+halfWidth,Math.max(a.y_mm,b.y_mm)+halfLength);
 assert(s.x0>=88500&&s.x1<=95500,'outside travel strip');
 assert(side==='south'?s.x1<92000:s.x0>92000,'wrong lane half');
 assert(s.y0>=90000&&s.y1<=216000,'outside joined sections');
 assert(s.x0>=x0&&s.x1<=x1,'outside junction lateral bounds');
 assert(Math.min(a.y_mm,b.y_mm)+halfLength<y0&&Math.max(a.y_mm,b.y_mm)-halfLength>y1,'unsafe holding endpoint');
 assert(!obs.some(o=>overlap(s,o)),'obstacle overlap');
 assert(overlap(s,crossing),'missing pedestrian conflict');
 return {...s,min_obstacle_gap_mm:Math.floor(Math.min(...obs.map(o=>gap(s,o)))+1e-7),crossing_overlap:true};
}
for(const [side,x] of [['south',90250],['north',93750]]){
 const n=nodes.find(n=>n.id==='lane-'+side+'/S');
 assert.deepEqual([n.x_mm,n.y_mm],[x,134000]);
 const q={id:'RD02/lane-'+side+'/N',x_mm:x,y_mm:166000};
 nodes.push(q);
 const [a,b]=side==='south'?[n,q]:[q,n];
 sweeps.push(validate(a,b,side,obstacles));
 edges.push({id:a.id+'>'+b.id,from:a.id,to:b.id,length_mm:32000,mode:'vehicle',conflict:zone.id});
}
assert.equal(nodes.length,6);assert.equal(edges.length,4);
assert.equal(new Set(nodes.map(n=>n.id)).size,6);
assert.equal(new Set(edges.map(e=>e.id)).size,4);
assert(!overlap(sweeps[0],sweeps[1]),'opposing lane overlap');
const a=nodes.find(n=>n.id==='lane-south/S'),b=nodes.find(n=>n.id==='RD02/lane-south/N');
assert.throws(()=>validate(b,a,'south',obstacles),/wrong direction/);
assert.throws(()=>validate({...a,x_mm:93750},{...b,x_mm:93750},'south',obstacles),/wrong lane center/);
assert.throws(()=>validate({...a,y_mm:137000},b,'south',obstacles),/unsafe holding endpoint/);
assert.throws(()=>validate(a,b,'south',[...obstacles,box('injected',90250,149900,90350,150100)]),/obstacle overlap/);
const result={schema_version:1,id:'R01-N04-vehicle-through-v0',status:'analytical-only',pedestrian_graph_sha256:pedSha,closed_ports:fixture.closed_ports,proxy_mm:{half_width:halfWidth,half_length:halfLength},nodes,edges,sweeps,conflict_zones:[{id:zone.id,bounds_mm:zone.bounds_mm,rule:'exclusive across both modes; no simultaneous grants; retain until full footprint clear',vehicle_edges:edges.filter(e=>e.conflict).map(e=>e.id),pedestrian_edges:ped.edges.filter(e=>e.conflict===zone.id).map(e=>e.id)}],negative_cases:4,limitations:['straight only; no RD12 turns','flat surface analytical bounds, not staged mesh inspection','no live traffic, braking or runtime ownership yet']};
const data=JSON.stringify(result,null,2)+'\n';
writeFileSync(output,data);
console.log('OCP_N04_VEHICLE_CANDIDATE_PASSED',createHash('sha256').update(data).digest('hex'));
console.log(data);
