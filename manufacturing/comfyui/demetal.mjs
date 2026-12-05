import {readFile,mkdir,writeFile} from "node:fs/promises";
import {join,resolve} from "node:path";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {flacInfo} from "./wind.mjs";
import {exportZip,batchLabel} from "./upload-zip.mjs";
const recipe=JSON.parse(await readFile(new URL("jobs/r01-wind-v1/demetal-v1.json",import.meta.url),"utf8"));
const sha=b=>createHash("sha256").update(b).digest("hex");
const check=(v,m)=>{if(!v)throw Error(m)};
const ffmpeg=(args)=>{const p=spawnSync("ffmpeg",args,{stdio:"inherit"});check(p.status===0,"ffmpeg failed");};
const args=process.argv.slice(2);
check(args.length===1,"usage: comfyui-wind-demetal /absolute/private/batch/directory");
const dir=resolve(args[0]),dest=join(dir,recipe.id);
const manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
check(manifest.job===recipe.source_job,"wrong job");
for(const v of recipe.variants){
 const file="wind-"+v.seed+".flac",entry=manifest.runs.find(r=>r.seed===v.seed);
 const bytes=await readFile(join(dir,file));
 check(entry?.file===file&&entry.sha256===v.input_sha256&&sha(bytes)===v.input_sha256,"wrong source bytes "+file);
 flacInfo(bytes);
}
await mkdir(dest,{mode:0o700});
const results=[];
for(const v of recipe.variants){
 const file="wind-"+v.seed+".flac",output="wind-"+v.seed+"-demetal-v1.flac";
 const filter=["highpass=f="+recipe.highpass_hz,"lowpass=f="+recipe.lowpass_hz,...recipe.notch_centers_hz.map(f=>"equalizer=f="+f+":t=h:w="+recipe.equalizer_width_hz+":g="+recipe.equalizer_gain_db),"volume="+v.gain_db+"dB"].join(",");
 console.log("Processing",file);
 ffmpeg(["-v","error","-n","-i",join(dir,file),"-af",filter,"-sample_fmt","s16","-c:a","flac",join(dest,output)]);
 const bytes=await readFile(join(dest,output));
 results.push({seed:v.seed,source_sha256:v.input_sha256,output,sha256:sha(bytes),...flacInfo(bytes),filter});
}
const version=spawnSync("ffmpeg",["-version"],{encoding:"utf8"}).stdout?.split("\n")[0];
await writeFile(join(dest,"manifest.json"),JSON.stringify({recipe:recipe.id,ffmpeg:version,results},null,2)+"\n",{flag:"wx",mode:0o600});
console.log("Private filtered candidates:",dest);

await exportZip({dir:dest,label:batchLabel(recipe.id,dir),files:["manifest.json",...results.map(r=>r.output)]});
