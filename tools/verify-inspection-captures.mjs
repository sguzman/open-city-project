// Mechanical evidence only: check exact filenames, PNG decoding and nonuniform pixels.
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {inflateSync} from "node:zlib";
const names=["sidewalk","bench","storefront","sedan","palm"];
const views=["front","rear","right","left","top","orbit"];
const need=(v,m)=>{if(!v)throw Error(m)};
const sha=b=>createHash("sha256").update(b).digest("hex");
const crcTable=Array.from({length:256},(_,i)=>{let x=i;for(let k=0;k<8;k++)x=(x>>>1)^((x&1)?0xedb88320:0);return x>>>0});
function crc(b){let x=0xffffffff;for(const v of b)x=(x>>>8)^crcTable[(x^v)&255];return (x^0xffffffff)>>>0;}
function png(bytes){
 need(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),"PNG signature");
 let p=8,w=0,h=0,bpp=0,ended=false;const data=[];
 while(p+12<=bytes.length){
 const n=bytes.readUInt32BE(p),end=p+12+n;need(end<=bytes.length,"PNG truncated chunk");
 const type=bytes.toString("ascii",p+4,p+8),b=bytes.subarray(p+8,p+8+n);
 need(crc(bytes.subarray(p+4,p+8+n))===bytes.readUInt32BE(p+8+n),"PNG CRC");
 if(type==="IHDR"){need(p===8&&n===13,"IHDR");w=b.readUInt32BE(0);h=b.readUInt32BE(4);bpp=b[9]===2?3:b[9]===6?4:0;need(w>=320&&h>=240&&w<=4096&&h<=4096&&b[8]===8&&bpp&&b[10]===0&&b[11]===0&&b[12]===0,"unsupported PNG layout");}
 if(type==="IDAT")data.push(b);
 if(type==="IEND"){need(n===0&&end===bytes.length,"IEND");ended=true;break;}p=end;
 }
 need(ended&&w&&h&&data.length,"PNG incomplete");
 const stride=w*bpp,raw=inflateSync(Buffer.concat(data),{maxOutputLength:(stride+1)*h});
 need(raw.length===(stride+1)*h,"PNG data length");
 let prev=Buffer.alloc(stride),row=Buffer.alloc(stride),colors=new Set(),bottomColors=new Set(),samples=[];
 function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
 for(let y=0;y<h;y++){
 const pos=y*(stride+1),filter=raw[pos];need(filter<=4,"PNG filter");
 for(let i=0;i<stride;i++){const a=i>=bpp?row[i-bpp]:0,b=prev[i],c=i>=bpp?prev[i-bpp]:0;row[i]=(raw[pos+1+i]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;}
 for(let x=0;x<w;x+=2){const i=x*bpp,k=(row[i]<<16)|(row[i+1]<<8)|row[i+2];colors.add(k);if(y>=h*0.45){bottomColors.add(k);if(y%4===0&&x%4===0)samples.push(k);}}
 [prev,row]=[row,prev];
 }
 need(colors.size>=16&&bottomColors.size>=8,"trivial screenshot pixel distribution");
 return {width:w,height:h,unique_sampled_rgb:colors.size,lower_region_sampled_rgb:bottomColors.size,samples};
}
const [dir,countText]=process.argv.slice(2),count=Number(countText);
need(dir&&[5,15,17,30,40,42].includes(count),"usage: verify-inspection-captures.mjs DIR 5|15|17|30|40|42");
const diagnostic=[15,17,40,42].includes(count);const human=[17,42].includes(count);const normal=[5,15,17].includes(count)?["orbit"]:views;
const expected=names.flatMap(n=>[...normal,...(diagnostic?["overlay","isolated"]:[])].map(v=>n+"-"+v+".png")).concat(human?["human-front.png","human-orbit.png"]:[]).sort();
const got=readdirSync(dir).filter(n=>n.endsWith(".png")).sort();need(JSON.stringify(got)===JSON.stringify(expected),"capture inventory mismatch");
const samples=new Map();
const files=expected.map(file=>{const b=readFileSync(join(dir,file));const {samples:s,...stats}=png(b);samples.set(file,s);return {file,sha256:sha(b),bytes:b.length,...stats};});
const changes=[];
if(diagnostic)for(const n of names){
 const normal=files.find(f=>f.file===n+"-orbit.png");
 for(const mode of ["overlay","isolated"]){
 const file=n+"-"+mode+".png",f=files.find(f=>f.file===file);
 need(f.width===normal.width&&f.height===normal.height,"diagnostic viewport differs");
 const a=samples.get(normal.file),b=samples.get(file);need(a.length===b.length,"diagnostic sample count");
 let changed=0;for(let i=0;i<a.length;i++){const x=a[i],y=b[i];if(Math.abs((x>>16)-(y>>16))+Math.abs(((x>>8)&255)-((y>>8)&255))+Math.abs((x&255)-(y&255))>30)changed++;}
 need(changed>=20,"diagnostic lower image unchanged: "+file);
 changes.push({file,changed_lower_samples:changed,total_lower_samples:a.length});
 }
}
need(new Set(files.map(f=>f.sha256)).size===count,"duplicate screenshot bytes");
const report={scope:"mechanical PNG and variation checks; visual approval pending",count,files,diagnostic_changes:changes};
writeFileSync(join(dir,"capture-inventory.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report));
console.log("OCP_CAPTURE_FILES_VERIFIED images="+count);
