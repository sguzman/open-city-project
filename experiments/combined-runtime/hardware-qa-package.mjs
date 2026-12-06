import {readFile,lstat} from "node:fs/promises";
import {basename,resolve} from "node:path";
import {exportZip} from "../../manufacturing/comfyui/upload-zip.mjs";
import {parseQa} from "./hardware-qa-parse.mjs";
const dir=resolve(process.argv[2]??"");
if(!/^run-[A-Za-z0-9]+$/.test(basename(dir)))throw Error("expected QA run directory");
for(const kind of ["native","browser"]){
 const log=await readFile(dir+"/"+kind+".log","utf8"),expected=parseQa(log,process.argv.includes('--ci')?8:120),result=JSON.parse(await readFile(dir+"/"+kind+"-results.json","utf8"));
 if(JSON.stringify(result.cases)!==JSON.stringify(expected))throw Error("result mismatch "+kind);
 const png=await readFile(dir+"/"+kind+".png");
 if(png.length<1000||png.subarray(0,8).toString("hex")!=="89504e470d0a1a0a")throw Error("invalid screenshot "+kind);
}
await exportZip({dir,label:"ocp-r01-hardware-qa-"+basename(dir),files:["revision.txt","hardware.txt","native-results.json","native.png","native.log","browser-results.json","browser.png","browser.log","browser-gpu.json","browser-version.txt","browser-package-bytes.txt","browser-build.log"]});
