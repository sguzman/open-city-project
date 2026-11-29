import {readFileSync} from "node:fs";
function evaluate(study,region,weather,catalog){
 const need=(b,m)=>{if(!b)throw Error(m)};const finite=x=>typeof x==="number"&&Number.isFinite(x);
 const [width,height]=region.coordinate_system.extent;
 need(study.cues.length===2&&study.cues[0].id==="SND-001"&&study.cues[1].id==="SND-002","cue ids");
 need(finite(study.gain_cap)&&study.gain_cap>0&&study.gain_cap<=1&&finite(study.wind_reference_mps)&&study.wind_reference_mps>0&&finite(study.wind_floor)&&study.wind_floor>=0&&study.wind_floor<=1,"gain policy");
 const zones=study.cues.map(c=>{const z=region.zones.find(z=>z.id===c.zone),s=catalog.sounds.find(s=>s.id===c.id);need(z&&s&&s.context===z.id&&s.status==="planned"&&s.artifact===null,"cue zone or catalog mismatch");need(finite(c.fade_m)&&c.fade_m>0&&finite(c.max_gain)&&c.max_gain>=0&&c.max_gain<=study.gain_cap,"cue gains");return z;});
 need(study.cues.reduce((a,c)=>a+c.max_gain,0)<=study.gain_cap+1e-9,"sum cap");
 function mix(x,y,w){need(finite(x)&&finite(y)&&x>=0&&x<=width&&y>=0&&y<=height,"listener out of bounds");need(finite(w.wind_east_mps)&&finite(w.wind_south_mps),"wind invalid");
 const wind=study.wind_floor+(1-study.wind_floor)*Math.min(1,Math.hypot(w.wind_east_mps,w.wind_south_mps)/study.wind_reference_mps);
 const g=study.cues.map((c,i)=>{const [a,b,dx,dy]=zones[i].bounds;const d=Math.hypot(Math.max(a-x,0,x-a-dx),Math.max(b-y,0,y-b-dy));return c.max_gain*Math.max(0,1-d/c.fade_m)*(i===1?wind:1);});
 const combined=g.reduce((a,b)=>a+b,0);need(combined<=study.gain_cap+1e-9&&g.every(v=>finite(v)&&v>=0),"mixed gain cap");return {waves:g[0],wind:g[1],combined};}
 const samples=[];for(const w of weather.states)for(const f of study.fixtures)samples.push({weather:w.id,listener:f.id,...mix(f.x,f.y,w)});
 let grid=0;for(const w of weather.states)for(let x=0;x<=width;x++)for(let y of [0,150,height]){mix(x,y,w);grid++;}
 for(const w of weather.states){const waves=study.fixtures.map(f=>mix(f.x,f.y,w).waves);need(waves.every((v,i)=>!i||v<=waves[i-1]+1e-9),"nonmonotone coast falloff");for(const x of [49,78,139,188]){const a=mix(x-.001,150,w),b=mix(x+.001,150,w);need(Math.abs(a.combined-b.combined)<.00001,"discontinuity");}}
 for(const f of study.fixtures){const wind=weather.states.map(w=>mix(f.x,f.y,w).wind);need(wind.every((v,i)=>!i||v>=wind[i-1]-1e-9),"nonmonotone wind response");}
 return {samples,grid_checks:grid,fixture_checks:samples.length,continuous:true};
}
function verify(study,region,weather,catalog){const result=evaluate(study,region,weather,catalog);let negative=0;for(const mutate of [s=>s.cues[0].zone="missing",s=>s.cues[0].max_gain=.4,s=>s.cues[1].fade_m=0,s=>s.gain_cap=.1,s=>s.fixtures[0].x=-1,s=>s.wind_reference_mps=0]){const s=JSON.parse(JSON.stringify(study));mutate(s);try{evaluate(s,region,weather,catalog)}catch{negative++;}}if(negative!==6)throw Error("invalid audio study accepted");return {...result,negative};}
const load=p=>JSON.parse(readFileSync(p,"utf8"));
const root="spec/world/regions/R01/";
const r=verify(load(root+"audio-zone-study-v0.json"),load(root+"region.json"),load(root+"weather-study-v0.json"),load("spec/audio/catalog.json"));
console.log("OCP_AUDIO_ZONE_STUDY "+JSON.stringify(r));
