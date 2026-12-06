import {readFileSync,writeFileSync} from "node:fs";
import {parseQa} from "./hardware-qa-parse.mjs";
const dir=process.argv[2],log=readFileSync(dir+"/native.log","utf8");
if(!log.includes("OCP_QA_CAPTURED"))throw Error("native QA capture missing");
writeFileSync(dir+"/native-results.json",JSON.stringify({cases:parseQa(log),adapter_lines:log.split("\n").filter(x=>/AdapterInfo|adapter info|adapter.*backend/i.test(x)).slice(0,10)},null,2)+"\n");
