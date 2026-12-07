// Compile verified analytical graph into a bounded Rust fixture.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [input,output]=process.argv.slice(2);
const raw=readFileSync(input);
const hash=createHash('sha256').update(raw).digest('hex');
assert.equal(hash,'dc5afc17d52d7be71850359358f91918d66f2b555422bd6a97d149b837011260','unexpected graph revision');
const g=JSON.parse(raw);
assert.equal(g.schema_version,1);
assert.deepEqual(g.closed_ports,['E01','E02','E03']);
const nodes=new Map(g.nodes.map(n=>[n.id,n]));
assert.equal(nodes.size,8);
assert.equal(g.edges.length,6);
const ids=new Set();
const lines=g.edges.map(e=>{
 assert(!ids.has(e.id));ids.add(e.id);
 const a=nodes.get(e.from),b=nodes.get(e.to);
 assert(a&&b&&a.x_mm===b.x_mm);
 assert.equal(Math.abs(a.y_mm-b.y_mm),e.length_mm);
 assert.equal(e.length_mm,40000);
 assert(['walk','vehicle'].includes(e.mode));
 return 'Edge { id: '+JSON.stringify(e.id)+', x: '+a.x_mm+', start: '+a.y_mm+', end: '+b.y_mm+', vehicle: '+(e.mode==='vehicle')+' },';
});
writeFileSync(output,'pub const GRAPH_SHA: &str = "'+hash+'";\npub const EDGES: &[Edge] = &[\n'+lines.join('\n')+'\n];\n');
