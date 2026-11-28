// Compare exact original binary resource slices; no claim of absence of transformed data.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const [oldPath,newPath]=process.argv.slice(2);
if(!oldPath||!newPath)throw Error("usage: compare-lut-binaries.mjs ORIGINAL_WASM CANDIDATE_WASM");
const old=readFileSync(oldPath),next=readFileSync(newPath);
if(old.length!==78248841)throw Error("wrong original WASM length");
const sha=b=>createHash("sha256").update(b).digest("hex");
const resources=[
 ["FiraMono-subset.ttf",42991826,18848,true],
 ["SMAAAreaLUT.ktx2",44552270,36413,false],
 ["SMAASearchLUT.ktx2",44588720,293,false],
 ["Blender_-11_12.ktx2",44649414,308985,false],
 ["AgX-default_contrast.ktx2",44958403,17922,false],
 ["tony_mc_mapface.ktx2",44976325,354320,false]
];
let valid=true;
for(const [name,offset,length,expected] of resources){
 const b=old.subarray(offset,offset+length);
 if(name.endsWith(".ktx2")&&!b.subarray(0,12).equals(Buffer.from("ab4b5458203230bb0d0a1a0a","hex")))throw Error("bad baseline KTX2 signature: "+name);
 if(expected&&sha(b)!=="45131c5e913a5c7b4311101303e3c320a97b93a27a64b7262b533ee0d31ae03c")throw Error("wrong font baseline");
 const match=next.indexOf(b);
 console.log(JSON.stringify({name,bytes:length,sha256:sha(b),candidate_offset:match,expected_present:expected}));
 valid&&=(match>=0)===expected;
}
if(!valid)throw Error("resource presence mismatch");
console.log("OCP_LUT_FREE_BINARY_VERIFIED old="+old.length+" new="+next.length+" absent_luts=5 present_font=1");
