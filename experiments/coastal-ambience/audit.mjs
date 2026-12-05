import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const [dir,baseline]=process.argv.slice(2);if(!dir||!baseline)throw Error("candidate directory and old bed WAV required");
function decode(b,seconds){
 assert.equal(b.length,44+seconds*48000*4);assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,16),"WAVEfmt ");assert.equal(b.toString("ascii",36,40),"data");
 for(const [offset,value] of [[4,b.length-8],[16,16],[24,48000],[28,192000],[40,b.length-44]])assert.equal(b.readUInt32LE(offset),value);
 for(const [offset,value] of [[20,1],[22,2],[32,4],[34,16]])assert.equal(b.readUInt16LE(offset),value);
 return new Int16Array(b.buffer,b.byteOffset+44,(b.length-44)/2);
}
function metrics(p){
 const n=p.length/2;let peak=0,sum=[0,0],sq=[0,0],cross=0,diff=0,maxStep=0;const windows=[];let w=0;
 for(let i=0;i<n;i++){const l=p[2*i],r=p[2*i+1];peak=Math.max(peak,Math.abs(l),Math.abs(r));sum[0]+=l;sum[1]+=r;sq[0]+=l*l;sq[1]+=r*r;cross+=l*r;w+=l*l+r*r;
 for(let c=0;c<2;c++){const d=p[2*i+c]-p[2*((i+n-1)%n)+c];diff+=d*d;maxStep=Math.max(maxStep,Math.abs(d));}
 if((i+1)%12000===0){windows.push(Math.sqrt(w/24000));w=0;}}
 const rms=sq.map(s=>Math.sqrt(s/n));return {peak,rms,dc:sum.map(x=>x/n),stereoCorrelation:(cross-sum[0]*sum[1]/n)/Math.sqrt((sq[0]-sum[0]**2/n)*(sq[1]-sum[1]**2/n)),seam:Math.max(Math.abs(p[0]-p[p.length-2]),Math.abs(p[1]-p[p.length-1])),maxStep,stepRms:Math.sqrt(diff/(2*n)),envelopeRatio:Math.max(...windows)/Math.min(...windows)};
}
function check(m){assert(m.peak>=100&&m.peak<=10000,"peak");assert(m.rms.every(x=>x>100&&x<5000),"rms");assert(m.dc.every(x=>Math.abs(x)<1),"dc");assert(Math.abs(m.stereoCorrelation)<0.995,"stereo");assert(m.seam<=m.maxStep&&m.seam<2500,"seam");assert(m.maxStep<10000,"step");assert(m.envelopeRatio>1.4&&m.envelopeRatio<30,"envelope");}
const old=readFileSync(baseline);console.log("OCP_AMBIENCE_BASELINE",JSON.stringify(metrics(decode(old,4))));
const clips=[];
for(const [name,seconds] of [["surf",12],["wind",17]]){const b=readFileSync(dir+"/"+name+".wav"),p=decode(b,seconds),m=metrics(p);check(m);clips.push(p);console.log("OCP_AMBIENCE_CANDIDATE",JSON.stringify({name,seconds,sha256:createHash("sha256").update(b).digest("hex"),...m}));
 const bad=Buffer.from(b);bad.writeUInt32LE(44100,24);assert.throws(()=>decode(bad,seconds));assert.throws(()=>check(metrics(new Int16Array(p.length))));const clipped=p.slice();clipped[50]=32767;assert.throws(()=>check(metrics(clipped))); }
let a=0,b=0,c=0;for(let i=0;i<clips[0].length;i++){a+=clips[0][i]*clips[1][i];b+=clips[0][i]**2;c+=clips[1][i]**2;}const correlation=a/Math.sqrt(b*c);assert(Math.abs(correlation)<0.15);console.log("OCP_AMBIENCE_AUDITED",JSON.stringify({correlation,negativeCases:6}));
