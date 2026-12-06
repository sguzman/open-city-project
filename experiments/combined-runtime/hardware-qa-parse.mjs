// Shared evidence parser. Raw intervals are update cadence, not GPU frame timings.
export const CASES=["overview","street-clear","street-rain","apartment-clear"];
export function parseQa(log,expectedCount=120){
 if(![8,120].includes(expectedCount))throw Error("invalid expected sample count");
 const matches=[...log.matchAll(/OCP_QA_CASE case=([a-z-]+) viewport=(\d+)x(\d+) samples=(\d+) median_ms=([\d.]+) p95_ms=([\d.]+) raw_ms=(\[[^\n]+?\])/g)];
 if(matches.length!==4||!log.includes("OCP_QA_DONE cases=4"))throw Error("incomplete QA cases");
 return matches.map((m,i)=>{
  const [,name,w,h,count,median,p95,raw]=m,values=JSON.parse(raw),sorted=[...values].sort((a,b)=>a-b);
  if(name!==CASES[i]||+w<1||+h<1||+count!==expectedCount||values.length!==expectedCount||values.some(v=>!Number.isFinite(v)||v<=0))throw Error("invalid QA sample "+name);
  const med=(sorted[expectedCount/2-1]+sorted[expectedCount/2])/2,p=sorted[Math.ceil(expectedCount*.95)-1];
  if(Math.abs(+median-med)>1e-5||Math.abs(+p95-p)>1e-5)throw Error("QA statistics mismatch "+name);
  return {name,width:+w,height:+h,median_ms:med,p95_ms:p,raw_ms:values};
 });
}
