// Original deterministic cloud alpha textures; no external artwork.
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {deflateSync} from "node:zlib";
import {createHash} from "node:crypto";
function textures(p){
 const n=p.texture_size,need=(v,m)=>{if(!v)throw Error(m)};
 need(n===256&&p.layers.length===2&&p.octaves.reduce((a,o)=>a+o.weight,0)===1,"cloud plan");
 function hash(x,y,seed){let h=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^seed;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
 const smooth=t=>t*t*(3-2*t);
 function value(x,y,c,seed){const a=x*c/n,b=y*c/n,i=Math.floor(a),j=Math.floor(b),u=smooth(a-i),v=smooth(b-j);const h=(x,y)=>hash((x+c)%c,(y+c)%c,seed);const l=h(i,j)*(1-u)+h(i+1,j)*u,r=h(i,j+1)*(1-u)+h(i+1,j+1)*u;return l*(1-v)+r*v;}
 return p.layers.map(l=>{const rgba=new Uint8Array(n*n*4);let sum=0,nonzero=0,opaque=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=p.octaves.reduce((a,o)=>a+o.weight*value(x,y,o.cells,p.seed+l.shift+o.cells),0);const edge=Math.min(x,y,n-1-x,n-1-y)/(n-1);const taper=smooth(Math.min(1,edge/p.edge_fade_fraction));const a=Math.round(255*taper*smooth(Math.max(0,Math.min(1,(v-l.threshold)/l.softness))));const i=(y*n+x)*4;rgba[i]=rgba[i+1]=rgba[i+2]=255;rgba[i+3]=a;sum+=a;nonzero+=+(a>0);opaque+=+(a===255);}
 for(let i=0;i<n;i++)need([i,n*(n-1)+i,n*i,n*i+n-1].every(k=>rgba[k*4+3]===0),"nonzero texture border");need(nonzero>0&&nonzero<n*n&&opaque>0,"degenerate mask");return {rgba,mean_alpha:sum/(255*n*n),nonzero,opaque};});
}
const p=JSON.parse(readFileSync("spec/world/regions/R01/cloud-layer-study-v1.json","utf8"));
const out=process.argv[2];if(!out)throw Error("cloud output directory required");mkdirSync(out,{recursive:true});
function crc(b){let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(name,data){const type=Buffer.from(name),len=Buffer.alloc(4),check=Buffer.alloc(4);len.writeUInt32BE(data.length);check.writeUInt32BE(crc(Buffer.concat([type,data])));return Buffer.concat([len,type,data,check]);}
function png(rgba,n){const header=Buffer.alloc(13);header.writeUInt32BE(n,0);header.writeUInt32BE(n,4);header[8]=8;header[9]=6;const scan=Buffer.alloc(n*(1+n*4));for(let y=0;y<n;y++)Buffer.from(rgba.subarray(y*n*4,(y+1)*n*4)).copy(scan,y*(1+n*4)+1);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(scan)),chunk("IEND",Buffer.alloc(0))]);}
const a=textures(p),b=textures(p);
for(let i=0;i<a.length;i++){const x=png(a[i].rgba,p.texture_size),y=png(b[i].rgba,p.texture_size);if(!x.equals(y))throw Error("nonrepeatable cloud texture");writeFileSync(out+"/layer-"+i+".png",x);console.log("OCP_CLOUD_TEXTURE layer="+i+" mean_alpha="+a[i].mean_alpha+" nonzero="+a[i].nonzero+" opaque="+a[i].opaque+" sha256="+createHash("sha256").update(x).digest("hex"));}
