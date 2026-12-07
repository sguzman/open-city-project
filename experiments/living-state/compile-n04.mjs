// Compile the exact CI-verified N04 pedestrian candidate. No vehicle use.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [input,output]=process.argv.slice(2);
const raw=readFileSync(input);
const sha=createHash('sha256').update(raw).digest('hex');
assert.equal(sha,'47b88a3c7e3c55d83ee70796b7c2bc7fdd9536d5865dd7f7c07d92cbc9f1b7be');
const g=JSON.parse(raw);
assert.equal(g.status,'analytical-only-traffic-disabled');
assert.equal(g.schema_version,1);
assert.deepEqual(g.closed_ports,['E01','E02','E03']);
const nodes=[...g.nodes].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
const ids=new Map(nodes.map((n,i)=>[n.id,i]));
assert.equal(ids.size,8);
const edges=[...g.edges].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
assert.equal(new Set(edges.map(e=>e.id)).size,14);
const q=JSON.stringify;
const lines=edges.map(e=>{
 const a=ids.get(e.from),b=ids.get(e.to);assert(a!==undefined&&b!==undefined&&a!==b);
 assert.equal(e.mode,'walk');assert(Number.isSafeInteger(e.length_mm)&&e.length_mm>0);
 const x=nodes[a],y=nodes[b];
 assert(x.x_mm===y.x_mm||x.y_mm===y.y_mm);
 assert.equal(Math.abs(x.x_mm-y.x_mm)+Math.abs(x.y_mm-y.y_mm),e.length_mm);
 return 'Arc { id: '+q(e.id)+', from: '+a+', to: '+b+', length: '+e.length_mm+', crossing: '+(e.kind==='crossing-candidate')+', exclusive: '+(e.conflict==='N04-exclusive')+' },';
});
writeFileSync(output,'const GRAPH_SHA: &str = '+q(sha)+';\nconst NODES: &[&str] = &[\n'+nodes.map(n=>q(n.id)+',').join('\n')+'\n];\nconst ARCS: &[Arc] = &[\n'+lines.join('\n')+'\n];\n');

appendFileSync(output,'const COORDS: &[(i64,i64)] = &[\n'+nodes.map(n=>'('+n.x_mm+','+n.y_mm+'),').join('\n')+'\n];\n');
