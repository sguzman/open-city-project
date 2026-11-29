import {readFileSync} from "node:fs";
const root="spec/world/regions/R01/";
const region=JSON.parse(readFileSync(root+"region.json","utf8"));
const plan=JSON.parse(readFileSync(root+"district-b-massing.json","utf8"));
const overlap=(a,b)=>Math.min(a[0]+a[2],b[0]+b[2])>Math.max(a[0],b[0])&&Math.min(a[1]+a[3],b[1]+b[3])>Math.max(a[1],b[1]);
const inside=(a,b)=>a[0]>=b[0]&&a[1]>=b[1]&&a[0]+a[2]<=b[0]+b[2]&&a[1]+a[3]<=b[1]+b[3];
function validateMass(m,parcels){
 const ids=new Set();let pairs=0;
 for(const x of m){if(ids.has(x.id)||!x.id)throw Error("duplicate id");ids.add(x.id);const p=parcels.find(p=>p.id===x.parcel);if(!p||!x.bounds.every(Number.isFinite)||x.bounds[2]<=0||x.bounds[3]<=0||!inside(x.bounds,p.bounds)||!Number.isFinite(x.height)||x.height<=0)throw Error("invalid massing");if(["P01","P03","P05"].includes(x.parcel)&&x.bounds[0]<112)throw Error("A clearance");}
 for(let i=0;i<m.length;i++)for(let j=i+1;j<m.length;j++){pairs++;if(overlap(m[i].bounds,m[j].bounds))throw Error("overlap");}
 for(const p of parcels)if(!m.some(x=>x.parcel===p.id))throw Error("missing parcel");
 return {masses:m.length,pairs,parcels:parcels.length};
}
const checks=validateMass(plan.placeholder_masses,region.parcels);
let neg=0;
for(const mutate of [m=>m[0].id=m[1].id,m=>m[0].bounds=[110,96,18,14],m=>m[1].bounds=[116,96,18,14],m=>m[0].height=0,m=>m[0].bounds=[116,96,100,14],m=>m.splice(6,1)]){const m=JSON.parse(JSON.stringify(plan.placeholder_masses));mutate(m);try{validateMass(m,region.parcels)}catch{neg++;}}
if(neg!==6)throw Error("negative acceptance");
console.log(JSON.stringify({...checks,negative_tests:neg},null,2));
