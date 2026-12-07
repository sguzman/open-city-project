// RD01 straight-path analytical fixture; no runtime physics.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const base='spec/world/regions/R01/';
const manifests={
 sidewalk:'A09.road.04/sidewalk-v1', sedan:'A02.car.01/sedan-v1',
 palm:'A06.palm.01/palm-v1', storefront:'A08.commercial.01/storefront-v1',
 bench:'A09.furniture.02/bench-v1'
};
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const front=read(base+'coastal-frontage-a.json');
const mass=read(base+'district-b-massing.json');
const reports=read('spec/assets/families/A08/residential/component-report.json');
const residential=read('spec/assets/families/A08/residential/parameters.json').placements;
residential.push({mass:'B12',variant:'A08.residential.03',center:[243.5,264],front:'west'});
const m=Object.fromEntries(Object.entries(manifests).map(([k,v])=>[k,read('assets/generated/'+v+'/manifest.json')]));
const mm=n=>Math.round(n*1000);
const box=(id,x0,y0,x1,y1)=>({id,x0,y0,x1,y1});
function transformed(id,x,y,h,b){
 const points=[b.min[0],b.max[0]].flatMap(u=>[b.min[2],b.max[2]].map(v=>{
  const q={0:[u,v],90:[v,-u],180:[-u,-v],270:[-v,u]}[h];
  assert(q,'non-cardinal heading');return [x+q[0],y+q[1]];
 }));
 return box(id,Math.floor(Math.min(...points.map(p=>p[0]))*1000+1e-7),Math.floor(Math.min(...points.map(p=>p[1]))*1000+1e-7),Math.ceil(Math.max(...points.map(p=>p[0]))*1000-1e-7),Math.ceil(Math.max(...points.map(p=>p[1]))*1000-1e-7));
}
const overlap=(a,b)=>a.x0<=b.x1&&a.x1>=b.x0&&a.y0<=b.y1&&a.y1>=b.y0;
const gap=(a,b)=>Math.hypot(Math.max(0,a.x0-b.x1,b.x0-a.x1),Math.max(0,a.y0-b.y1,b.y0-a.y1));
const obstacles=front.instances.filter(i=>i.asset!=='sidewalk').map(i=>{
 const b=i.asset==='palm'?{min:[-.32,0,-.32],max:[.32,1.2,.32]}:m[i.asset].bounds;
 return transformed(i.id,i.x,i.y,i.heading_deg,b);
});
for(const b of mass.placeholder_masses.filter(b=>!residential.some(r=>r.mass===b.id))){
 const [x,y,w,h]=b.bounds;obstacles.push(box(b.id,mm(x),mm(y),mm(x+w),mm(y+h)));
}
for(const r of residential){
 const report=reports.find(x=>x.id===r.variant);assert(report);
 for(const p of report.proxies)obstacles.push(transformed(r.mass+'/'+p.id,...r.center,r.front==='east'?90:270,p));
}
assert.equal(obstacles.length,84);
const section=front.sections.find(s=>s.id==='V0');assert.deepEqual([section.start,section.length],[90,48]);
const nodes=[],edges=[],sweeps=[];
const routes=[
 {id:'walk-west',x:83700,strip:'west-walk',halfWidth:250,halfLength:250,bidirectional:true},
 {id:'walk-east',x:100300,strip:'east-walk',halfWidth:250,halfLength:250,bidirectional:true},
 {id:'lane-south',x:90250,strip:'travel',halfWidth:910,halfLength:2470,bidirectional:false},
 {id:'lane-north',x:93750,strip:'travel',halfWidth:910,halfLength:2470,bidirectional:false}
];
assert.deepEqual(m.sedan.collision.boxes[0].min,[-.91,0,-2.47]);
assert.deepEqual(m.sedan.collision.boxes[0].max,[.91,1.43,2.33]);
function validateSweep(s,r,obs){
 const strip=front.strips.find(x=>x.id===r.strip);assert(strip);
 assert(s.x0>=mm(strip.x_min)&&s.x1<=mm(strip.x_max),'outside strip');
 assert(s.y0>=90000&&s.y1<=138000,'outside section');
 if(r.id.startsWith('lane'))assert(r.id==='lane-south'?s.x1<92000:s.x0>92000,'wrong lane');
 assert(!obs.some(o=>overlap(s,o)),'obstacle overlap');
}
for(const r of routes){
 const s=box(r.id,r.x-r.halfWidth,94000-r.halfLength,r.x+r.halfWidth,134000+r.halfLength);
 validateSweep(s,r,obstacles);
 if(r.bidirectional){
  const coverage=front.instances.filter(i=>i.section==='V0'&&i.asset==='sidewalk'&&mm(i.x)===r.x).map(i=>transformed(i.id,i.x,i.y,i.heading_deg,m.sidewalk.bounds)).sort((a,b)=>a.y0-b.y0);
  assert.equal(coverage.length,8);assert.equal(coverage[0].y0,90000);assert.equal(coverage[7].y1,138000);
  for(let i=0;i<coverage.length;i++){assert(coverage[i].x0<=s.x0&&coverage[i].x1>=s.x1);if(i)assert.equal(coverage[i-1].y1,coverage[i].y0);}
 }
 const n=r.id+'/N',q=r.id+'/S';
 nodes.push({id:n,x_mm:r.x,y_mm:94000},{id:q,x_mm:r.x,y_mm:134000});
 const add=(from,to)=>edges.push({id:from+'>'+to,from,to,length_mm:40000,mode:r.bidirectional?'walk':'vehicle'});
 if(r.bidirectional||r.id==='lane-south')add(n,q);
 if(r.bidirectional||r.id==='lane-north')add(q,n);
 sweeps.push({...s,min_obstacle_gap_mm:Math.floor(Math.min(...obstacles.map(o=>gap(s,o)))+1e-7)});
}
for(let i=0;i<sweeps.length;i++)for(let j=i+1;j<sweeps.length;j++)assert(!overlap(sweeps[i],sweeps[j]),'route overlap');
assert.equal(new Set(nodes.map(n=>n.id)).size,8);assert.equal(edges.length,6);
const ids=new Set(nodes.map(n=>n.id));for(const e of edges)assert(ids.has(e.from)&&ids.has(e.to));
assert.throws(()=>validateSweep({...sweeps[0],x0:82000},routes[0],obstacles),/outside strip/);
assert.throws(()=>validateSweep({...sweeps[0],y0:89999},routes[0],obstacles),/outside section/);
assert.throws(()=>validateSweep(sweeps[0],routes[0],[...obstacles,box('injected',83700,110000,83800,110100)]),/obstacle overlap/);
assert.throws(()=>validateSweep({...sweeps[2],x1:93000},routes[2],obstacles),/wrong lane/);
const fixture={schema_version:1,id:'R01-RD01-straight-v0',status:'analytical-only',coordinates:'map east/south mm; runtime z=y-66000 mm',closed_ports:['E01','E02','E03'],nodes,edges,sweeps,obstacle_count:obstacles.length,negative_cases:4};
const data=JSON.stringify(fixture,null,2)+'\n';
export {fixture,front,obstacles,transformed,m,box,overlap,gap};
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2])writeFileSync(process.argv[2],data);
 console.log('OCP_RD01_MOBILITY_ANALYTICAL_PASSED',createHash('sha256').update(data).digest('hex'));
 console.log(data);
}
