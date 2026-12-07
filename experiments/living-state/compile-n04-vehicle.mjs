// Exact verified through-lane graph, sorted directed arcs.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [input,output]=process.argv.slice(2);
const raw=readFileSync(input),sha=createHash('sha256').update(raw).digest('hex');
assert.equal(sha,'1a9b68c558f008590e8f63676f64155be720ed3bd347c849179cdd610243441b');
const g=JSON.parse(raw);
assert.equal(g.schema_version,1);
assert.deepEqual(g.proxy_mm,{half_width:910,half_length:2470});
assert.equal(g.conflict_zones[0].id,'N04-exclusive');
const nodes=new Map(g.nodes.map(n=>[n.id,n]));
assert.equal(nodes.size,6);assert.equal(g.edges.length,4);
const edges=[...g.edges].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
const q=JSON.stringify;
const rows=edges.map(e=>{
 const a=nodes.get(e.from),b=nodes.get(e.to);assert(a&&b);
 assert.equal(e.mode,'vehicle');assert.equal(a.x_mm,b.x_mm);
 assert.equal(Math.abs(b.y_mm-a.y_mm),e.length_mm);
 return 'Lane { id: '+q(e.id)+', from: '+q(e.from)+', to: '+q(e.to)+', x: '+a.x_mm+', y0: '+a.y_mm+', y1: '+b.y_mm+', length: '+e.length_mm+', exclusive: '+(e.conflict==='N04-exclusive')+' },';
});
writeFileSync(output,'const GRAPH_SHA: &str = '+q(sha)+';\nconst LANES: &[Lane] = &[\n'+rows.join('\n')+'\n];\n');
