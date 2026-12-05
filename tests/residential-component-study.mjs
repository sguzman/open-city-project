// Analytical surface ownership and component envelopes, not a mesh generator.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
function analyze(p,s){
 const need=(v,m)=>{if(!v)throw Error(m)}, eps=1e-8, near=(a,b)=>Math.abs(a-b)<eps;
 const inside=(a,b)=>a[0]>=b[0]-eps&&a[1]>=b[1]-eps&&a[0]+a[2]<=b[0]+b[2]+eps&&a[1]+a[3]<=b[1]+b[3]+eps;
 const overlap=(a,b)=>Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])>eps&&Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])>eps;
 const area=r=>r[2]*r[3], report=[];
 need(s.schema_version===1&&s.status==="study-only"&&s.units==="m"&&s.surface_policy==="closed-solid-flush-material-partition","study scope");
 need(Number.isFinite(s.frame_width)&&s.frame_width>0,"frame width");
 need(new Set(s.materials).size===s.materials.length&&["wall","base","frame","closed-door","opaque-glazing","roof","porch-platform","porch-support"].every(x=>s.materials.includes(x)),"material roles");
 for(const v of p.variants){
  const names=["front","rear","negative_x","positive_x"],sets=s.facades[v.id],roof=s.roofs[v.id];need(sets&&roof&&Object.keys(sets).length===4,"variant components");
  const partitions=[],anchors=[],parts=[],proxies=[];let apertureCount=0,doorCount=0,windowCount=0,cellCount=0,areaChecks=0,facadeArea=0;
  const addBox=(id,x0,y0,z0,x1,y1,z1,role)=>{need([x0,y0,z0,x1,y1,z1].every(Number.isFinite)&&x1>x0&&y1>y0&&z1>z0,"box dimensions "+id);need(x0>=-v.width/2-eps&&x1<=v.width/2+eps&&z0>=-v.depth/2-eps&&z1<=v.depth/2+eps&&y0>=-eps&&y1<=v.height+eps,"component outside envelope "+id);parts.push({id,min:[x0,y0,z0],max:[x1,y1,z1],role})};
  const [bx,bz,bw,bd]=v.body,[rx,rz,rw,rd]=v.roof;
  addBox("base",bx,0,bz,bx+bw,v.base_height,bz+bd,"base");
  addBox("body",bx,v.base_height,bz,bx+bw,v.eave_height,bz+bd,"wall");
  const floorHeight=(v.eave_height-v.base_height)/v.stories;
  for(const name of names){
   const d=sets[name],width=name==="front"||name==="rear"?bw:bd;
   need(Number.isInteger(d.bays)&&d.bays>=1&&d.bays<=12&&Array.isArray(d.ground_doors)&&new Set(d.ground_doors).size===d.ground_doors.length&&d.ground_doors.every(i=>Number.isInteger(i)&&i>=0&&i<d.bays),"bay policy "+name);
   need(name==="front"||d.ground_doors.length===0,"nonfront door");
   if(name==="front")need(d.bays===v.facade_bays,"front bay drift");
   const domain=[-width/2,v.base_height,width,v.eave_height-v.base_height], apertures=[];
   for(let level=0;level<v.stories;level++)for(let j=0;j<d.bays;j++){
    const door=level===0&&d.ground_doors.includes(j), w=door?v.door_width:v.window_width,h=door?v.door_height:v.window_height,center=-width/2+(j+.5)*width/d.bays,low=v.base_height+level*floorHeight+(door?0:v.window_sill);
    const b=[center-w/2,low,w,h],inset=[b[0]+s.frame_width,b[1]+s.frame_width,w-2*s.frame_width,h-2*s.frame_width];need(inset[2]>eps&&inset[3]>eps&&inside(b,domain)&&inside(inset,b)&&low+h<=v.base_height+(level+1)*floorHeight-eps,"aperture containment");
    need(w+.2<width/d.bays,"bay clearance");
    const id=name+"/"+level+"/"+j;apertures.push({id,b,inset,role:door?"closed-door":"opaque-glazing"});apertureCount++;if(door){doorCount++;anchors.push({id:"entry/"+id,position:[center,v.base_height,bz+bd],normal:[0,0,1]})}else windowCount++;
   }
   for(let i=0;i<apertures.length;i++)for(let j=i+1;j<apertures.length;j++)need(!overlap(apertures[i].b,apertures[j].b),"overlapping apertures");
   const xs=[domain[0],domain[0]+domain[2]],ys=[domain[1],domain[1]+domain[3]];for(const a of apertures)for(const b of [a.b,a.inset]){xs.push(b[0],b[0]+b[2]);ys.push(b[1],b[1]+b[3])}
   const cuts=a=>a.sort((x,y)=>x-y).filter((x,i)=>i===0||!near(x,a[i-1]));const x=cuts(xs),y=cuts(ys);let sum=0;const roles={wall:0,frame:0,"closed-door":0,"opaque-glazing":0};
   for(let i=0;i<x.length-1;i++)for(let j=0;j<y.length-1;j++){
    const b=[x[i],y[j],x[i+1]-x[i],y[j+1]-y[j]],mid=[b[0]+b[2]/2,b[1]+b[3]/2,0,0];need(area(b)>eps&&inside(b,domain),"bad facade cell");
    const a=apertures.find(a=>inside(mid,a.b));const role=a?(inside(mid,a.inset)?a.role:"frame"):"wall";roles[role]+=area(b);sum+=area(b);cellCount++;
   }
   need(near(sum,area(domain)),"face coverage");for(const role of ["closed-door","opaque-glazing"]){need(near(roles[role],apertures.filter(a=>a.role===role).reduce((a,b)=>a+area(b.inset),0)),"insert area "+role)}
   need(near(roles.frame,apertures.reduce((a,b)=>a+area(b.b)-area(b.inset),0)),"frame area");facadeArea+=sum;areaChecks+=4;
   partitions.push({face:name,apertures:apertures.length,area_m2:sum,role_areas_m2:roles});
  }
  need(doorCount===(v.stories===1?1:2),"nominal door count");
  if(roof.kind==="gable"){
   need(v.roof_kind==="gable"&&roof.ridge_axis==="z"&&near(roof.base_y,v.eave_height)&&near(roof.ridge_y,v.ridge_height)&&roof.ridge_y>roof.base_y&&inside(v.body,v.roof),"gable dimensions");
   const slope=(roof.ridge_y-roof.base_y)/(rw/2);need(slope>0&&slope<1,"gable slope");
   // The wedge's rectangular bottom contacts the body top; exterior overhang only is rendered.
   addBox("roof-envelope",rx,roof.base_y,rz,rx+rw,roof.ridge_y,rz+rd,"roof");
   anchors.push({id:"roof/ridge",position:[rx+rw/2,roof.ridge_y,rz+rd/2],normal:[0,1,0]});
   const a=s.porch,q=v.porch;need(q&&a.variant===v.id&&near(a.platform_height,v.base_height)&&a.canopy_bottom>a.platform_height&&a.canopy_top>a.canopy_bottom&&a.canopy_top<v.eave_height&&near(q[1],bz+bd),"porch interface");
   addBox("porch/platform",q[0],0,q[1],q[0]+q[2],a.platform_height,q[1]+q[3],"porch-platform");
   addBox("porch/canopy",q[0],a.canopy_bottom,q[1],q[0]+q[2],a.canopy_top,q[1]+q[3],"roof");
   need(a.post_centers.length===2&&a.post_size>0,"post count");const posts=a.post_centers.map(([x,z])=>[x-a.post_size/2,z-a.post_size/2,a.post_size,a.post_size]);need(posts.every(b=>inside(b,q))&&!overlap(posts[0],posts[1]),"post contact");
   for(const [i,b] of posts.entries()){addBox("porch/post/"+i,b[0],a.platform_height,b[1],b[0]+b[2],a.canopy_bottom,b[1]+b[3],"porch-support");anchors.push({id:"porch/post/"+i,position:[a.post_centers[i][0],a.platform_height,a.post_centers[i][1]],normal:[0,1,0]})}
   const entry=anchors.find(x=>x.id.startsWith("entry/"));need(entry&&entry.position[0]>=q[0]&&entry.position[0]<=q[0]+q[2]&&near(entry.position[2],q[1]),"entry/porch contact");
  }else{
   need(roof.kind==="flat-parapet"&&v.roof_kind===roof.kind&&roof.slab_thickness>0&&roof.parapet_thickness>0&&2*roof.parapet_thickness<Math.min(rw,rd),"parapet dimensions");
   const top=v.eave_height+roof.slab_thickness,t=roof.parapet_thickness;need(top<v.ridge_height&&v.ridge_height<=v.height,"parapet height");addBox("roof/slab",rx,v.eave_height,rz,rx+rw,top,rz+rd,"roof");
   addBox("roof/parapet/front",rx,top,rz+rd-t,rx+rw,v.ridge_height,rz+rd,"roof");addBox("roof/parapet/rear",rx,top,rz,rx+rw,v.ridge_height,rz+t,"roof");
   addBox("roof/parapet/negative-x",rx,top,rz+t,rx+t,v.ridge_height,rz+rd-t,"roof");addBox("roof/parapet/positive-x",rx+rw-t,top,rz+t,rx+rw,v.ridge_height,rz+rd-t,"roof");
   anchors.push({id:"roof/datum",position:[rx+rw/2,top,rz+rd/2],normal:[0,1,0]});
  }
  let pairs=0;for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){const a=parts[i],b=parts[j];need(!a.min.every((n,k)=>Math.min(a.max[k],b.max[k])-Math.max(n,b.min[k])>eps),"positive-volume component overlap "+a.id+" "+b.id);pairs++}
  need(new Set(anchors.map(a=>a.id)).size===anchors.length&&anchors.every(a=>a.position.every(Number.isFinite)&&near(a.normal.reduce((s,x)=>s+x*x,0),1)),"attachment frames");for(const a of parts)proxies.push({id:a.id,min:a.min,max:a.max});
  report.push({id:v.id,facades:partitions.length,apertures:apertureCount,doors:doorCount,windows:windowCount,partition_cells:cellCount,area_checks:areaChecks,facade_area_m2:+facadeArea.toFixed(6),component_envelopes:parts.length,component_pairs:pairs,attachments:anchors.length,proxy_boxes:proxies.length,partitions,parts,anchors,proxies});
 }
 return report;
}
const root="spec/assets/families/A08/residential/",raw=readFileSync(root+"parameters.json"),p=JSON.parse(raw),s=JSON.parse(readFileSync(root+"components.json","utf8"));
if(createHash("sha1").update("blob "+raw.length+"\0").update(raw).digest("hex")!==s.parameter_blob)throw Error("nominal parameters changed");
const result=analyze(p,s);const mutations=[s=>s.frame_width=1,s=>s.facades["A08.residential.01"].front.ground_doors=[3],s=>s.facades["A08.residential.03"].rear.ground_doors=[1],s=>s.roofs["A08.residential.01"].ridge_y=2.5,s=>s.roofs["A08.residential.03"].parapet_thickness=8,s=>s.porch.post_centers[0]=[0,8],s=>s.porch.canopy_top=2.9,s=>s.porch.post_centers[1]=s.porch.post_centers[0],s=>s.facades["A08.residential.01"].front.ground_doors=[],s=>s.materials.pop()];
for(const mutate of mutations){const q=structuredClone(s);mutate(q);let fail=false;try{analyze(p,q)}catch{fail=true}if(!fail)throw Error("negative accepted")}
if(process.argv.includes("--report"))console.log(JSON.stringify(result,null,2));else console.log("OCP_RESIDENTIAL_COMPONENTS_VERIFIED "+JSON.stringify({variants:result.map(({partitions,parts,anchors,proxies,...r})=>r),negative_tests:mutations.length}));
