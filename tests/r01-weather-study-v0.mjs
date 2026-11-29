import {readFileSync} from "node:fs";
function validate(p){
 const need=(b,m)=>{if(!b)throw Error(m)};
 const ids=new Set(),fields=Object.keys(p.units_and_lab_bounds);
 need(fields.length===8&&p.states.length===3&&p.transitions.length===2,"contract size");
 for(const s of p.states){need(typeof s.id==="string"&&s.id&&!ids.has(s.id),"state id");ids.add(s.id);need(Object.keys(s).length===fields.length+1,"unexpected state field");for(const f of fields){const [lo,hi]=p.units_and_lab_bounds[f];need(Number.isFinite(s[f])&&s[f]>=lo&&s[f]<=hi&&(f!=="sun_azimuth_deg"||s[f]<360),"field "+f);}}
 for(const t of p.transitions)need(ids.has(t.from)&&ids.has(t.to)&&t.from!==t.to&&Number.isFinite(t.duration_s)&&t.duration_s>0,"transition");
 function blend(a,b,t){need(Number.isFinite(t),"bad time");t=Math.max(0,Math.min(1,t));const out={};for(const f of fields){if(f==="sun_azimuth_deg"){const delta=((b[f]-a[f]+540)%360)-180;out[f]=(a[f]+delta*t+360)%360;}else out[f]=a[f]+(b[f]-a[f])*t;}return out;}
 let samples=0;
 for(const t of p.transitions){const a=p.states.find(s=>s.id===t.from),b=p.states.find(s=>s.id===t.to);for(let i=0;i<=100;i++){const x=blend(a,b,i/100);for(const f of fields){const [lo,hi]=p.units_and_lab_bounds[f];need(x[f]>=lo&&x[f]<=hi,"blend range");if(i===0)need(Math.abs(x[f]-a[f])<1e-10,"start");if(i===100)need(Math.abs(x[f]-b[f])<1e-10,"end");}samples++;}}
 need(blend({...p.states[0],sun_azimuth_deg:350},{...p.states[0],sun_azimuth_deg:10},.5).sun_azimuth_deg===0,"angle wrap");
 need(blend(p.states[0],p.states[1],-1).cloud_cover===p.states[0].cloud_cover,"clamp start");
 need(Math.abs(blend(p.states[0],p.states[1],2).cloud_cover-p.states[1].cloud_cover)<1e-10,"clamp end");
 return {states:p.states.length,transitions:p.transitions.length,samples,fields:fields.length,angle_wrap:true};
}
function study(p){const result=validate(p);let negative=0;for(const mutate of [q=>q.states[0].cloud_cover=1.1,q=>q.states[0].sun_azimuth_deg=360,q=>q.states[0].wind_east_mps=NaN,q=>q.states[0].wetness=-.1,q=>q.states[1].id=q.states[0].id,q=>q.transitions[0].to="missing",q=>q.transitions[0].duration_s=0,q=>delete q.states[0].precip_mm_h]){const q=JSON.parse(JSON.stringify(p));mutate(q);try{validate(q)}catch{negative++;}}if(negative!==8)throw Error("negative cases accepted");return {...result,negative};}
const p=JSON.parse(readFileSync("spec/world/regions/R01/weather-study-v0.json","utf8"));
console.log("OCP_WEATHER_STUDY "+JSON.stringify(study(p)));
