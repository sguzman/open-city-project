import assert from "node:assert/strict";
import {parseQa,CASES} from "./hardware-qa-parse.mjs";
const raw=JSON.stringify(Array.from({length:120},(_,i)=>i+1));
const log=CASES.map(name=>"OCP_QA_CASE case="+name+" viewport=1280x720 samples=120 median_ms=60.500000 p95_ms=114.000000 raw_ms="+raw).join("\n")+"\nOCP_QA_DONE cases=4";
assert.equal(parseQa(log).length,4);
for(const bad of [log.replace("p95_ms=114","p95_ms=115"),log.replace("overview","bad"),log.replace("OCP_QA_DONE","missing"),log.replace("1280x720","0x720")])assert.throws(()=>parseQa(bad));
console.log("OCP_HARDWARE_QA_PARSER_PASSED");

const short=CASES.map(name=>"OCP_QA_CASE case="+name+" viewport=1280x720 samples=8 median_ms=4.500000 p95_ms=8.000000 raw_ms=[1,2,3,4,5,6,7,8]").join("\n")+"\nOCP_QA_DONE cases=4";assert.equal(parseQa(short,8).length,4);assert.throws(()=>parseQa(short));assert.throws(()=>parseQa(log,8));
