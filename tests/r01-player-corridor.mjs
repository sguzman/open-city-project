// Generate a bounded player corridor from the verified RD01 sidewalk.
// The full widened swept footprint, not just the centerline, is checked.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {fixture,front,obstacles,transformed,m,box,overlap,gap} from './r01-mobility-straight.mjs';
const out=process.argv[2];assert(out);
const a=fixture.nodes.find(n=>n.id==='walk-east/N'),b=fixture.nodes.find(n=>n.id==='walk-east/S');
assert.deepEqual([a.x_mm,a.y_mm,b.x_mm,b.y_mm],[100300,94000,100300,134000]);
const bounds=[a.x_mm-500,a.y_mm,a.x_mm+500,b.y_mm];
const swept=box('player-east',bounds[0]-250,bounds[1]-250,bounds[2]+250,bounds[3]+250);
const strip=front.strips.find(s=>s.id==='east-walk');
assert(swept.x0>=strip.x_min*1000&&swept.x1<=strip.x_max*1000);
const cover=front.instances.filter(i=>i.asset==='sidewalk'&&i.section==='V0'&&Math.round(i.x*1000)===a.x_mm).map(i=>transformed(i.id,i.x,i.y,i.heading_deg,m.sidewalk.bounds)).sort((a,b)=>a.y0-b.y0);
let end=swept.y0;
for(const c of cover){if(c.x0<=swept.x0&&c.x1>=swept.x1&&c.y0<=end&&c.y1>end)end=c.y1;}
assert(end>=swept.y1,'incomplete widened sidewalk coverage');
assert(!obstacles.some(o=>overlap(swept,o)),'widened player sweep overlaps obstacle');
assert(swept.y1<138000,'player reaches shared junction');
const minGap=Math.floor(Math.min(...obstacles.map(o=>gap(swept,o))));
console.log('OCP_PLAYER_CORRIDOR_PASSED',JSON.stringify({bounds,swept,min_gap_mm:minGap}));

// An isolated east-parking driving corridor between two existing parked
// cars. Preserve all 84 static obstacles and both NPC traffic lanes.
const carX=96700,docks=[114000,126000],halfW=910,halfL=2470;
const parking=front.strips.find(s=>s.id==='east-parking');
assert(parking&&parking.x_min*1000<=carX-halfW&&parking.x_max*1000>=carX+halfW);
assert.deepEqual(m.sedan.collision.boxes[0].min,[-.91,0,-2.47]);
assert.deepEqual(m.sedan.collision.boxes[0].max,[.91,1.43,2.33]);
const carSweep=box('player-vehicle',carX-halfW,docks[0]-halfL,carX+halfW,docks[1]+halfL);
assert(carSweep.y0>=90000&&carSweep.y1<138000);
const clear=s=>{assert(!obstacles.some(o=>overlap(s,o)),s.id+' obstacle overlap');return Math.floor(Math.min(...obstacles.map(o=>gap(s,o))));};
const carGap=clear(carSweep);
for(const npc of fixture.sweeps)assert(!overlap(carSweep,npc),'player vehicle conflicts with NPC approach');
assert(!overlap(carSweep,swept),'player vehicle conflicts with sidewalk');
// At either dock, a transfer to the door is valid throughout the
// allowed +/-500mm approach band. 40mm separation before seat transfer.
const accessX=carX+halfW+290,accessHalf=500;
const accessGaps=docks.map(y=>{
 assert(y-accessHalf>=bounds[1]&&y+accessHalf<=bounds[3]);
 const path=box('player-door-'+y,accessX-250,y-accessHalf-250,bounds[2]+250,y+accessHalf+250);
 assert(!overlap(path,carSweep),'door approach overlaps car footprint');
 for(const npc of fixture.sweeps.filter(n=>n.id!=='walk-east'))assert(!overlap(path,npc),'door approach conflicts with NPC corridor');
 return clear(path);
});
assert.throws(()=>clear({...carSweep,y0:107000}),/obstacle overlap/);
assert.throws(()=>clear({...carSweep,y1:133000}),/obstacle overlap/);
writeFileSync(out,'pub(crate) const BOUNDS:[i64;4]=['+bounds.join(',')+'];\n'+
 'pub(crate) const CAR_X:i64='+carX+';\n'+
 'pub(crate) const DOCKS:[i64;2]=['+docks.join(',')+'];\n'+
 'pub(crate) const ACCESS_HALF:i64='+accessHalf+';\n');
console.log('OCP_PLAYER_DRIVE_CORRIDOR_PASSED',JSON.stringify({car_x_mm:carX,docks_mm:docks,car_gap_mm:carGap,access_gaps_mm:accessGaps}));
