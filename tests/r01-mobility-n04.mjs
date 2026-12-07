// Analytical N04 pedestrian connectivity on unchanged M02 surfaces.
// Flat intersection reservation is NOT a marked crossing or live traffic proof.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fixture,front,obstacles,transformed,m,box,overlap,gap} from './r01-mobility-straight.mjs';
const region=JSON.parse(readFileSync('spec/world/regions/R01/region.json','utf8'));
const n=region.nodes.find(n=>n.id==='N04');
assert.deepEqual([n.x,n.y],[92,150]);
const reservation=front.intersection_reservations.find(r=>r.bounds[1]===138);
assert.deepEqual(reservation.bounds,[78,138,26,24]);
const source=box('N04-flat',78000,138000,104000,162000);
const radius=250;
const nodes=fixture.nodes.filter(n=>n.id.startsWith('walk-')).map(n=>({...n}));
const edges=fixture.edges.filter(e=>e.mode==='walk').map(e=>({...e,kind:'walk',conflict:null}));
const added=[];
for(const [side,x] of [['west',83700],['east',100300]]){
 nodes.push({id:'N04/'+side,x_mm:x,y_mm:150000},{id:'RD02/'+side+'/N',x_mm:x,y_mm:166000});
 // Check continuous coverage of the actual V0/V1 sidewalk pieces at
 // each seam. The intervening flat reservation is a distinct surface.
 const intervals=front.instances.filter(i=>i.asset==='sidewalk'&&Math.round(i.x*1000)===x&&['V0','V1'].includes(i.section)).map(i=>transformed(i.id,i.x,i.y,i.heading_deg,m.sidewalk.bounds));
 for(const [lo,hi] of [[133750,138000],[162000,166250]]){
  let end=lo;
  for(const b of intervals.sort((a,b)=>a.y0-b.y0)){
   if(b.x0<=x-radius&&b.x1>=x+radius&&b.y0<=end&&b.y1>end)end=b.y1;
  }
  assert(end>=hi,'sidewalk seam coverage');
 }
 added.push(['walk-'+side+'/S','N04/'+side,'junction-walk'],['N04/'+side,'RD02/'+side+'/N','junction-walk']);
}
added.push(['N04/west','N04/east','crossing-candidate']);
const byId=new Map(nodes.map(n=>[n.id,n]));
assert.equal(byId.size,nodes.length);
const sweeps=[];
function validate(a,b,obs){
 assert(a.x_mm===b.x_mm||a.y_mm===b.y_mm,'non-cardinal');
 const s=box(a.id+'>'+b.id,Math.min(a.x_mm,b.x_mm)-radius,Math.min(a.y_mm,b.y_mm)-radius,Math.max(a.x_mm,b.x_mm)+radius,Math.max(a.y_mm,b.y_mm)+radius);
 assert(s.x0>=source.x0&&s.x1<=source.x1&&s.y0>=133750&&s.y1<=166250,'outside bounded junction study');
 if(a.y_mm===b.y_mm)assert(s.y0>=source.y0&&s.y1<=source.y1,'crossing outside reservation');
 else assert([83700,100300].includes(a.x_mm),'outside walkway center');
 assert(!obs.some(o=>overlap(s,o)),'obstacle overlap');
 return {...s,min_obstacle_gap_mm:Math.floor(Math.min(...obs.map(o=>gap(s,o)))+1e-7)};
}
for(const [from,to,kind] of added){
 const a=byId.get(from),b=byId.get(to);assert(a&&b);
 const s=validate(a,b,obstacles);sweeps.push(s);
 const length=Math.abs(a.x_mm-b.x_mm)+Math.abs(a.y_mm-b.y_mm);
 assert(length>0);
 for(const [f,t] of [[from,to],[to,from]])edges.push({id:f+'>'+t,from:f,to:t,length_mm:length,mode:'walk',kind,conflict:'N04-exclusive'});
}
assert.equal(nodes.length,8);assert.equal(edges.length,14);
assert.equal(new Set(edges.map(e=>e.id)).size,14);
assert(edges.every(e=>byId.has(e.from)&&byId.has(e.to)));
function reachable(from,blocked){
 const seen=new Set([from]),todo=[from];
 while(todo.length){const a=todo.shift();for(const e of edges)if(e.from===a&&!blocked.includes(e.id)&&!seen.has(e.to)){seen.add(e.to);todo.push(e.to);}}
 return seen;
}
assert.equal(reachable('walk-west/N',[]).size,8);
assert.equal(reachable('walk-west/N',['N04/west>N04/east','N04/east>N04/west']).size,4);
assert.throws(()=>validate({...byId.get('N04/west'),x_mm:80000},byId.get('RD02/west/N'),obstacles),/non-cardinal/);
assert.throws(()=>validate(byId.get('N04/west'),byId.get('N04/east'),[...obstacles,box('injected',92000,149900,92100,150100)]),/obstacle overlap/);
assert.throws(()=>validate({...byId.get('N04/west'),y_mm:137000},{...byId.get('N04/east'),y_mm:137000},obstacles),/crossing outside reservation/);
const result={schema_version:1,id:'R01-N04-pedestrian-candidate-v0',status:'analytical-only-traffic-disabled',closed_ports:fixture.closed_ports,nodes,edges,conflict_zones:[{id:'N04-exclusive',bounds_mm:[78000,138000,104000,162000],rule:'exclusive candidate; no live vehicle movement'}],sweeps,negative_cases:3,limitations:['flat reservation, not marked crossing','no dynamic traversal or simultaneous traffic','RD02 exterior path stubs only; no place access']};
const data=JSON.stringify(result,null,2)+'\n';
if(process.argv[2])writeFileSync(process.argv[2],data);
console.log('OCP_N04_PEDESTRIAN_CANDIDATE_PASSED',createHash('sha256').update(data).digest('hex'));
console.log(data);
