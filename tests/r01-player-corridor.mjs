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
writeFileSync(out,'pub(crate) const BOUNDS:[i64;4]=['+bounds.join(',')+'];\n');
const minGap=Math.floor(Math.min(...obstacles.map(o=>gap(swept,o))));
console.log('OCP_PLAYER_CORRIDOR_PASSED',JSON.stringify({bounds,swept,min_gap_mm:minGap}));
