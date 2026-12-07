// Bounded offline scenario authoring adapter; no runtime JSON parser.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [input,graphPath,output]=process.argv.slice(2);
const raw=readFileSync(input,'utf8');
const graphRaw=readFileSync(graphPath);
const graph=JSON.parse(graphRaw);
const sha=createHash('sha256').update(graphRaw).digest('hex');
const keys=['schema_version','generator_version','region_id','content_revision','graph_sha256','root_seed','tick_hz','actors'];
const exact=(o,k)=>{assert(o&&typeof o==='object'&&!Array.isArray(o));assert.deepEqual(Object.keys(o).sort(),[...k].sort());};
function normalize(s){
 exact(s,keys);
 assert.equal(s.schema_version,1);assert.equal(s.generator_version,1);assert.equal(s.region_id,'R01');
 assert.equal(s.content_revision,'640d5a811a8917da9c4fb7b27f5ae15ac2b016f0');assert.equal(s.graph_sha256,sha);assert.equal(s.tick_hz,20);
 assert(typeof s.root_seed==='string'&&/^(0|[1-9][0-9]{0,19})$/.test(s.root_seed)&&BigInt(s.root_seed)<=18446744073709551615n,'seed');
 assert(Array.isArray(s.actors)&&s.actors.length>=1&&s.actors.length<=4);
 const ids=new Set(),corridors=new Set();
 const actors=s.actors.map(a=>{
  exact(a,['id','edge']);assert(typeof a.id==='string'&&/^R01\/(ped|veh)\/(?!000000)[0-9]{6}$/.test(a.id),'actor ID');
  assert(!ids.has(a.id),'duplicate actor');ids.add(a.id);
  const e=graph.edges.find(e=>e.id===a.edge);assert(e,'edge');
  assert.equal(e.mode,a.id.includes('/veh/')?'vehicle':'walk');
  const n=graph.nodes.find(n=>n.id===e.from);assert(n);
  assert(!corridors.has(n.x_mm),'occupied corridor');corridors.add(n.x_mm);
  return {id:a.id,edge:a.edge};
 }).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 return Object.fromEntries(keys.map(k=>[k,k==='actors'?actors:s[k]]));
}
// Require canonical source bytes: rejects duplicate JSON members, reordered
// fields and noncanonical whitespace; authoring tool can regenerate separately.
const parsed=JSON.parse(raw),canonical=normalize(parsed);
assert.equal(raw,JSON.stringify(canonical,null,2)+'\n','noncanonical scenario');
for(const bad of [{...canonical,root_seed:'01'},{...canonical,root_seed:'18446744073709551616'},{...canonical,schema_version:2},{...canonical,graph_sha256:'bad'},{...canonical,extra:1},{...canonical,actors:[canonical.actors[0],canonical.actors[0]]},{...canonical,actors:[{...canonical.actors[0],edge:'E01'}]}])assert.throws(()=>normalize(bad));
assert.deepEqual(normalize({...canonical,actors:[...canonical.actors].reverse()}),canonical);
const q=JSON.stringify;
writeFileSync(output,'const SCENARIO_SEED: &str = '+q(canonical.root_seed)+';\nconst SCENARIO_GRAPH: &str = '+q(canonical.graph_sha256)+';\nconst SCENARIO_REVISION: &str = '+q(canonical.content_revision)+';\nconst ACTORS: [ActorSpec<\'static>; '+canonical.actors.length+'] = [\n'+canonical.actors.map(a=>' ActorSpec { id: '+q(a.id)+', edge: '+q(a.edge)+' },').join('\n')+'\n];\n');
console.log('OCP_SCENARIO_COMPILED',createHash('sha256').update(raw).digest('hex'),'negative_cases=7');
