import {readFileSync} from "node:fs";
function diagram(p,s,r){
 const need=(b,m)=>{if(!b)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-8,fmt=x=>String(+x.toFixed(5)), esc=x=>String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
 const colors={base:"#8d9496",wall:"#d7cbb5",roof:"#a17b68","porch-platform":"#b49d7e","porch-support":"#9b866d",frame:"#f3ede0","closed-door":"#846c56","opaque-glazing":"#7897a5"};
 let out='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1000" viewBox="0 0 1200 1000"><rect width="1200" height="1000" fill="#f8f6f0"/><g font-family="sans-serif" fill="#283944">';
 const text=(x,y,t,size=13)=>{out+='<text x="'+fmt(x)+'" y="'+fmt(y)+'" font-size="'+size+'">'+esc(t)+'</text>'};
 text(24,30,"Residential component elevations — nominal metres",22);text(24,52,"Same scale 18 px/m. Local coordinate projections; not construction drawings or final art.");
 let total=0,doors=0,anchors=0;
 for(const [i,v] of p.variants.entries()){
 const rr=r.find(x=>x.id===v.id), y0=92+i*440;need(rr,"missing component report");
 text(24,y0,v.name+" — "+v.id,18);
 for(const [j,name] of ["front","rear","positive_x","negative_x"].entries()){
 const front=name==="front",side=name.endsWith("_x"),axis=side?2:0,rev=name==="rear"||name==="positive_x",sign=rev?-1:1,ox=side?1000:325,base=y0+(j%2===0?165:335),scale=18;
 const px=x=>ox+sign*x*scale,py=y=>base-y*scale;
 const rect=(lo,hi,y,z,role,id)=>{const x=Math.min(px(lo),px(hi));out+='<rect data-id="'+esc(id)+'" x="'+fmt(x)+'" y="'+fmt(py(z))+'" width="'+fmt(Math.abs(px(hi)-px(lo)))+'" height="'+fmt((z-y)*scale)+'" fill="'+colors[role]+'" stroke="#45545b" stroke-width=".65"/>'};
 const box=b=>rect(b.min[axis],b.max[axis],b.min[1],b.max[1],b.role,b.id);
 text(side?790:24,base-140,name+" ("+(side?"Z":"X")+" horizontal)");
 const body=rr.parts.find(b=>b.id==="body"),roof=rr.parts.find(b=>b.id==="roof-envelope");
 box(rr.parts.find(b=>b.id==="base"));box(body);
 if(roof&&!side){out+='<path d="M '+fmt(px(roof.min[0]))+' '+fmt(py(roof.min[1]))+' L '+fmt(px((roof.min[0]+roof.max[0])/2))+' '+fmt(py(roof.max[1]))+' L '+fmt(px(roof.max[0]))+' '+fmt(py(roof.min[1]))+' Z" fill="'+colors.roof+'" stroke="#45545b"/>'}
 else if(roof)box(roof);else{box(rr.parts.find(b=>b.id==="roof/slab"));box(rr.parts.find(b=>b.id==="roof/parapet/"+(side?(name==="positive_x"?"positive-x":"negative-x"):name)))}
 const d=s.facades[v.id][name],lo=body.min[axis],hi=body.max[axis],width=hi-lo,fh=(v.eave_height-v.base_height)/v.stories;let count=0;
 for(let l=0;l<v.stories;l++)for(let k=0;k<d.bays;k++){
 const door=l===0&&d.ground_doors.includes(k),w=door?v.door_width:v.window_width,h=door?v.door_height:v.window_height,c=lo+(k+.5)*width/d.bays,y=v.base_height+l*fh+(door?0:v.window_sill),f=s.frame_width,id=name+"/"+l+"/"+k;
 need(w>2*f&&h>2*f&&c-w/2>=lo&&c+w/2<=hi,"aperture bounds");
 rect(c-w/2,c+w/2,y,y+h,"frame",id+"/frame");rect(c-w/2+f,c+w/2-f,y+f,y+h-f,door?"closed-door":"opaque-glazing",id+"/insert");count++;total++;if(door)doors++;
 }
 need(count===rr.partitions.find(f=>f.face===name).apertures,"aperture count");
 if(v.porch&&(front||side))for(const b of rr.parts.filter(b=>b.id.startsWith("porch/")))box(b);
 if(front)for(const a of rr.anchors){const x=px(a.position[0]),y=py(a.position[1]);out+='<circle data-anchor="'+esc(a.id)+'" cx="'+fmt(x)+'" cy="'+fmt(y)+'" r="3" fill="#bd3e35" stroke="white" stroke-width=".7"/>';anchors++}
 out+='<path d="M '+fmt(px(-((side?v.depth:v.width)/2)))+' '+fmt(base+4)+' H '+fmt(px((side?v.depth:v.width)/2))+'" stroke="#60717b" stroke-dasharray="3 3"/>';
 text(side?790:24,base+20,"Envelope "+(side?v.depth:v.width)+" m × "+v.height+" m");
 }
 text(24,y0+370,"Door "+v.door_width+" × "+v.door_height+" m; window "+v.window_width+" × "+v.window_height+" m; frame "+s.frame_width+" m.");
 text(24,y0+389,"Red dots: front-projected local attachment datums (including hidden roof datum).");
 }
 need(total===42&&doors===3&&anchors===7,"drawing totals");
 text(24,985,"Original diagnostic colors; exact geometry defined by parameter and component records.");
 return {svg:out+'</g></svg>\n',apertures:total,doors,anchors};
}
const root="spec/assets/families/A08/residential/",read=p=>JSON.parse(readFileSync(root+p,"utf8"));
const d=diagram(read("parameters.json"),read("components.json"),read("component-report.json"));
if(process.argv.includes("--svg"))process.stdout.write(d.svg);else console.log("OCP_RESIDENTIAL_COMPONENT_DRAWING_VERIFIED "+JSON.stringify({apertures:d.apertures,doors:d.doors,anchors:d.anchors}));
