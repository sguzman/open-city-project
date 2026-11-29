// Generate an exact, compact data table from the approved test plan.
import {readFileSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
const out=process.argv[2];if(!out)throw Error("output path required");
execFileSync(process.execPath,["tests/r01-street-block-study.mjs"],{stdio:"inherit"});
const plan=JSON.parse(readFileSync("spec/world/regions/R01/street-block-v0.json","utf8"));
const rows=["OCP-STREET-BLOCK-V0",...plan.strips.map(s=>["strip",s.id,s.x_min-78,s.x_max-78].join("\t")),...plan.instances.map(i=>["asset",i.id,i.asset,i.x-78,i.y-90,i.heading_deg].join("\t"))];
writeFileSync(out,rows.join("\n")+"\n");
