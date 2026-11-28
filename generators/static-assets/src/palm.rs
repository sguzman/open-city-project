//! Fixed fuller-crown palm; original static geometry, no wind or skirt.
use crate::{V,sub,cross,dot,volume};
use ocp_geometry_fixtures::{Mesh,validate_closed};
use std::collections::{BTreeMap,BTreeSet};
const E:f64=1e-9;
pub const ID:&str="A06.palm.01/fuller-crown";
pub const DIMENSIONS:[f64;20]=[20.,0.32,0.16,1.2,0.6,32.,1.25,1.1,0.8,32.,140.,0.025,0.3,0.08,0.,25.,0.025,0.012,0.55,0.12];
pub const ROLES:[&str;3]=["trunk","petiole","blade"];
#[derive(Clone,Copy,Debug)]
pub struct Frame{pub x:V,pub y:V,pub z:V,pub radial:V}
#[derive(Clone,Debug)]
pub struct Frond{pub root:V,pub tip:V,pub anchor:V,pub reference_height:f64,pub root_frame:Frame,pub tip_frame:Frame,pub centers:Vec<V>,pub tube:Mesh,pub blade:Mesh}
pub struct Palm{pub trunk:Mesh,pub fronds:Vec<Frond>,pub local_blade:Mesh,pub crown_radius:f64,pub crown_y:[f64;2],pub min_cap_margin:f64,pub min_root_spacing:f64,pub min_capsule_gap:f64,pub min_blade_stem_gap:f64,pub min_post_root_gap:f64,pub min_station_gap:f64,pub min_forward_gap:f64}
fn add(a:V,b:V)->V{std::array::from_fn(|i|a[i]+b[i])}
fn mul(a:V,s:f64)->V{a.map(|x|x*s)}
fn norm(a:V)->f64{dot(a,a).sqrt()}
fn frame(a:f64,b:f64)->Frame{let u=[0.,1.,0.];let r=[a.cos(),0.,a.sin()];Frame{x:cross(u,r),y:add(mul(u,b.cos()),mul(r,-b.sin())),z:add(mul(r,b.cos()),mul(u,b.sin())),radial:r}}
fn valid(f:Frame)->bool{[f.x,f.y,f.z].iter().all(|v|(norm(*v)-1.).abs()<E)&&dot(f.x,f.y).abs()<E&&dot(f.x,f.z).abs()<E&&dot(f.y,f.z).abs()<E&&dot(cross(f.x,f.y),f.z)>1.-E}
fn map(o:V,f:Frame,v:V)->V{add(o,add(mul(f.x,v[0]),add(mul(f.y,v[1]),mul(f.z,v[2]))))}
fn orient(mut m:Mesh)->Result<Mesh,&'static str>{if volume(&m)<0.{for t in &mut m.triangles{t.swap(1,2);}}validate_closed(&m)?;Ok(m)}
fn topology(m:&Mesh,open:bool)->Result<(),&'static str>{
 let mut edges=BTreeMap::<(usize,usize),Vec<i32>>::new();let mut faces=BTreeSet::new();let mut links=vec![BTreeMap::<usize,Vec<usize>>::new();m.vertices.len()];
 for t in &m.triangles{if t.iter().any(|i|*i>=m.vertices.len()){return Err("index range");}let mut key=*t;key.sort();if !faces.insert(key){return Err("duplicate face");}
 let [a,b,c]=t.map(|i|m.vertices[i]);if norm(cross(sub(b,a),sub(c,a)))<=1e-10{return Err("degenerate face");}
 for j in 0..3{let a=t[j];let b=t[(j+1)%3];let c=t[(j+2)%3];edges.entry((a.min(b),a.max(b))).or_default().push(if a<b{1}else{-1});links[a].entry(b).or_default().push(c);links[a].entry(c).or_default().push(b);}
 }
 let mut boundary=vec![0;m.vertices.len()];let mut count=0;
 for (&(a,b),e) in &edges{match e.as_slice(){[x,y] if x+y==0=>{},[_] if open=>{boundary[a]+=1;boundary[b]+=1;count+=1;},_=>return Err("edge incidence")}}
 if open{if count!=196||m.vertices.len()+m.triangles.len()!=edges.len()+1||boundary.iter().any(|n|*n!=0&&*n!=2){return Err("blade boundary topology");}}else{if m.vertices.len()+m.triangles.len()!=edges.len()+2{return Err("solid Euler");}validate_closed(m)?;}
 for(i,l)in links.iter().enumerate(){if l.is_empty(){return Err("unused vertex");}let ends=l.values().filter(|a|a.len()==1).count();if l.values().any(|a|a.len()>2)||ends!=boundary[i]{return Err("vertex link degree");}let mut seen=BTreeSet::new();let mut q=vec![*l.keys().next().unwrap()];while let Some(v)=q.pop(){if seen.insert(v){q.extend(&l[&v]);}}if seen.len()!=l.len(){return Err("disconnected vertex link");}}
 let mut seen=BTreeSet::new();let mut q=vec![0];while let Some(i)=q.pop(){if seen.insert(i){q.extend(links[i].keys().copied());}}if seen.len()!=m.vertices.len(){return Err("disconnected mesh");}Ok(())
}
fn trunk()->Result<Mesh,&'static str>{
 let mut vertices=Vec::new();for(y,r)in [(0.,0.32),(1.2,0.192),(19.4,0.16),(20.,0.16)]{for j in 0..24{let a=std::f64::consts::TAU*j as f64/24.;vertices.push([r*a.cos(),y,r*a.sin()]);}}
 vertices.extend([[0.,0.,0.],[0.,20.,0.]]);let mut triangles=Vec::new();
 for i in 0..3{for j in 0..24{let k=(j+1)%24;let a=24*i+j;let b=24*i+k;let c=24*(i+1)+j;let d=24*(i+1)+k;triangles.extend([[a,c,d],[a,d,b]]);}}
 for j in 0..24{let k=(j+1)%24;triangles.extend([[96,j,k],[97,72+k,72+j]]);}
 let m=orient(Mesh{vertices,triangles})?;topology(&m,false)?;Ok(m)
}
fn local_blade()->Result<Mesh,&'static str>{
 let alpha=140f64.to_radians()/2.;let edge=1.1/(2.*alpha.sin());let k=(0.8f64.powi(2)/edge.powi(2)-alpha.cos().powi(2))/alpha.sin().powi(2);
 let n=32;let c=0.55;let step=2.*alpha/n as f64;
 let point=|t:f64,a:f64,ridge:f64|{let s=a.sin();let q=a.cos();let r=0.8/(q*q+k*s*s).sqrt();[t*r*s,-0.3*t*t+ridge*0.025*t,t*r*q]};
 let mut vertices=vec![[0.,0.,0.]];
 for t in [c/2.,c]{for j in 0..=2*n{let ridge=if j%2==0{0.}else if ((j-1)/2)%2==0{1.}else{-1.};vertices.push(point(t,-alpha+step*j as f64/2.,ridge));}}
 for t in [(1.+c)/2.,1.]{for j in 0..n{let mid=-alpha+step*(j as f64+0.5);let gap=0.12*(t-c)/(1.-c);vertices.extend([point(t,mid-step/2.*(1.-gap),0.),point(t,mid,if j%2==0{1.}else{-1.}),point(t,mid+step/2.*(1.-gap),0.)]);}}
 let ring=2*n+1;let distal=1+2*ring;let mut triangles=Vec::new();
 let strip=|a,b,c,d|[[a,c,d],[a,d,b]];
 for i in 0..2*n{triangles.push([0,1+i,2+i]);triangles.extend(strip(1+i,2+i,1+ring+i,2+ring+i));}
 for s in 0..n{for j in 0..2{let a=1+ring+2*s+j;let b=distal+3*s+j;triangles.extend(strip(a,a+1,b,b+1));triangles.extend(strip(b,b+1,b+3*n,b+3*n+1));}}
 let m=Mesh{vertices,triangles};if m.vertices.len()!=323||m.triangles.len()!=448{return Err("blade budget");}topology(&m,true)?;
 for t in &m.triangles{let [a,b,c]=t.map(|i|m.vertices[i]);if cross(sub(b,a),sub(c,a))[1]<=1e-12{return Err("blade projected winding");}}
 Ok(m)
}
fn seg_dist(a:V,b:V,c:V,d:V)->f64{
 let u=sub(b,a);let v=sub(d,c);let w=sub(a,c);let aa=dot(u,u);let bb=dot(u,v);let cc=dot(v,v);let dd=dot(u,w);let ee=dot(v,w);let det=aa*cc-bb*bb;
 let clamp=|t:f64|t.clamp(0.,1.);
 let mut candidates=vec![(0.,clamp(ee/cc)),(1.,clamp((ee+bb)/cc)),(clamp(-dd/aa),0.),(clamp((bb-dd)/aa),1.)];
 if det>1e-18{let s=(bb*ee-cc*dd)/det;let t=(aa*ee-bb*dd)/det;if (0.0..=1.0).contains(&s)&&(0.0..=1.0).contains(&t){candidates.push((s,t));}}
 candidates.into_iter().map(|(s,t)|norm(sub(add(a,mul(u,s)),add(c,mul(v,t))))).fold(f64::INFINITY,f64::min)
}
fn radius_at(y:f64)->f64{if y<=1.2{0.32+(0.192-0.32)*y.max(0.)/1.2}else if y<19.4{0.16+0.032*(19.4-y)/(19.4-1.2)}else{0.16}}
fn cap_margin(root:V,f:Frame,normals:&[V],ap:f64)->f64{
 normals.iter().map(|n|ap-dot(*n,root)-0.025*dot(*n,f.x).hypot(dot(*n,f.y))).fold(f64::INFINITY,f64::min).min(20.-root[1]-0.025*f.y[1].abs()).min(root[1]-19.4-0.025*f.y[1].abs())
}
pub fn build(dim:[f64;20])->Result<Palm,&'static str>{
 if dim!=DIMENSIONS{return Err("unsupported fuller palm tuple");}
 let trunk=trunk()?;let local_blade=local_blade()?;let bend=25f64.to_radians();let length=1.25;
 let ap=0.16*(std::f64::consts::PI/24.).cos();let normals:Vec<V>=(0..24).map(|j|{let a=(j as f64+0.5)*std::f64::consts::TAU/24.;[a.cos(),0.,a.sin()]}).collect();
 let mut fronds=Vec::new();let(mut min_cap_margin,mut min_root_spacing,mut min_capsule_gap,mut min_blade_stem_gap,mut min_post_root_gap,mut min_station_gap,mut min_forward_gap)=(f64::INFINITY,f64::INFINITY,f64::INFINITY,f64::INFINITY,f64::INFINITY,f64::INFINITY,f64::INFINITY);
 let reach=length+0.8f64.hypot(0.325);let crown_radius=0.16+reach;let crown_y=[19.4-reach,20.+reach];
 for i in 0..32{let u=i as f64/31.;let a=((i as f64*137.50776405003785)%360.).to_radians();let b=(25.-40.*u).to_radians();let f=frame(a,b);if !valid(f){return Err("invalid root frame");}
 let surface=ap/normals.iter().map(|n|dot(*n,f.radial)).fold(f64::NEG_INFINITY,f64::max);let h=20.-0.025-(0.6-2.*0.025)*u;
 let anchor=add([0.,h,0.],mul(f.radial,surface));let root=sub(anchor,mul(f.radial,0.025));let margin=cap_margin(root,f,&normals,ap);if margin< -E{return Err("root cap not seated");}min_cap_margin=min_cap_margin.min(margin);
 if cap_margin(add(root,mul(f.radial,0.05)),f,&normals,ap)>=0.{return Err("detached cap negative");}
 let mut centers=Vec::new();let mut vertices=Vec::new();
 for j in 0..9{let t=j as f64/8.;let aa=bend*t;let center=map(root,f,[0.,length*(1.-aa.cos())/bend,length*aa.sin()/bend]);centers.push(center);let section=frame(a,b+aa);let rad=0.025+(0.012-0.025)*t;
 for k in 0..8{let angle=k as f64*std::f64::consts::FRAC_PI_4;vertices.push(map(center,section,[rad*angle.cos(),rad*angle.sin(),0.]));}}
 let tip=centers[8];let end=frame(a,b+bend);if !valid(end){return Err("invalid tip frame");}
 let tip_margin=normals.iter().map(|n|dot(*n,tip)-ap-0.012*dot(*n,end.x).hypot(dot(*n,end.y))).fold(f64::NEG_INFINITY,f64::max);if tip_margin<=E{return Err("tip cap not emerged");}
 vertices.extend([root,tip]);let mut triangles=Vec::new();
 for j in 0..8{for k in 0..8{let l=(k+1)%8;let a=8*j+k;let b=8*j+l;let c=8*(j+1)+k;let d=8*(j+1)+l;triangles.extend([[a,d,c],[a,b,d]]);}}
 for k in 0..8{let l=(k+1)%8;triangles.extend([[72,l,k],[73,64+k,64+l]]);}
 let tube=Mesh{vertices,triangles};topology(&tube,false)?;
 let blade=Mesh{vertices:local_blade.vertices.iter().map(|v|map(tip,end,*v)).collect(),triangles:local_blade.triangles.clone()};topology(&blade,true)?;
 if norm(sub(blade.vertices[0],tip))>E{return Err("blade root detached");}
 for v in blade.vertices.iter().skip(1){let gap=dot(sub(*v,tip),end.z);if gap<=E{return Err("own blade behind tip plane");}min_forward_gap=min_forward_gap.min(gap);}
 for j in 0..9{let section=frame(a,b+bend*j as f64/8.);for k in 0..9{if j==k{continue;}for v in &tube.vertices[8*k..8*k+8]{let signed=dot(sub(*v,centers[j]),section.z)*if k>j{1.}else{-1.};if signed<=E{return Err("station plane crossing");}min_station_gap=min_station_gap.min(signed);}}}
 let gap=|vs:&[V]|vs.iter().map(|v|dot(*v,f.radial)).fold(f64::INFINITY,f64::min)-radius_at(vs.iter().map(|v|v[1]).fold(f64::INFINITY,f64::min));
 let blade_gap=gap(&blade.vertices);let tube_gap=gap(&tube.vertices[8..72]);if blade_gap<=E||tube_gap<=E{return Err("stem intrusion after root");}min_blade_stem_gap=min_blade_stem_gap.min(blade_gap);min_post_root_gap=min_post_root_gap.min(tube_gap);
 if tube.vertices.iter().chain(&blade.vertices).any(|v|v[0].hypot(v[2])>crown_radius+E||v[1]<crown_y[0]-E||v[1]>crown_y[1]+E){return Err("crown bounds");}
 fronds.push(Frond{root,tip,anchor,reference_height:20.-0.6*u,root_frame:f,tip_frame:end,centers,tube,blade});
 }
 let rad=|j:usize|0.025+(0.012-0.025)*j as f64/8.;
 for(i,a)in fronds.iter().enumerate(){for b in fronds.iter().skip(i+1){let spacing=norm(sub(a.root,b.root));if spacing<=0.05{return Err("root balls intersect");}min_root_spacing=min_root_spacing.min(spacing);
 for j in 0..8{for k in 0..8{let gap=seg_dist(a.centers[j],a.centers[j+1],b.centers[k],b.centers[k+1])-rad(j)-rad(k);if gap<=E{return Err("foreign tube capsules intersect");}min_capsule_gap=min_capsule_gap.min(gap);}}}}
 let v=trunk.vertices.len()+fronds.iter().map(|f|f.tube.vertices.len()+f.blade.vertices.len()).sum::<usize>();let t=trunk.triangles.len()+fronds.iter().map(|f|f.tube.triangles.len()+f.blade.triangles.len()).sum::<usize>();if(v,t)!=(12802,19136){return Err("palm budget");}
 Ok(Palm{trunk,fronds,local_blade,crown_radius,crown_y,min_cap_margin,min_root_spacing,min_capsule_gap,min_blade_stem_gap,min_post_root_gap,min_station_gap,min_forward_gap})
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn fuller(){let p=build(DIMENSIONS).unwrap();assert_eq!(p.fronds.len(),32);assert_eq!((p.trunk.vertices.len(),p.trunk.triangles.len()),(98,192));assert!((p.min_cap_margin-0.0008518543427754217).abs()<E);assert!((p.min_capsule_gap-0.0657726191).abs()<1e-8);assert!((p.min_forward_gap-0.055050497932762094).abs()<E);}
 #[test]fn repeat(){let a=build(DIMENSIONS).unwrap();let b=build(DIMENSIONS).unwrap();assert_eq!(a.trunk,b.trunk);for (x,y) in a.fronds.iter().zip(&b.fronds){assert_eq!(x.tube,y.tube);assert_eq!(x.blade,y.blade);}}
 #[test]fn negative(){let mut d=DIMENSIONS;d[5]=24.;assert!(build(d).is_err());let mut b=local_blade().unwrap();b.triangles[0].swap(1,2);assert!(topology(&b,true).is_err());}
}

pub fn streams(root:u64)->[u64;3]{["geometry","materials","wear"].map(|d|ocp_geometry_fixtures::seed_v1(root,d,ID))}
fn render_mesh(mesh:&Mesh,role:usize,local:Option<&Mesh>)->Result<crate::Render,&'static str>{
 let mut out=crate::Render{positions:vec![],normals:vec![],uv:vec![],indices:vec![]};
 for t in &mesh.triangles{
  let p=t.map(|i|mesh.vertices[i]);let raw=cross(sub(p[1],p[0]),sub(p[2],p[0]));let len=norm(raw);if len<=1e-10{return Err("degenerate render triangle");}let unit=mul(raw,1./len);
  let uv:[[f64;2];3]=if role==2{
   let m=local.ok_or("missing blade chart")?;
   // Radial chart uses normalized fan-local angle and exact radial station.
   t.map(|i|{let v=m.vertices[i];let u=if i==0{0.5}else{0.5+v[0].atan2(v[2])/140f64.to_radians()};let radial=match i{0=>0.,1..=65=>0.275,66..=130=>0.55,131..=226=>0.775,_=>1.};[u,radial]})
  }else{
   let(n,rings) = if role==0{(24,4)}else{(8,9)};let cap=t.iter().any(|i|*i>=n*rings);
   if cap{t.map(|i|if i>=n*rings{[0.,0.]}else{let a=(i%n)as f64*std::f64::consts::TAU/n as f64;let r=if role==0{if i/n==0{0.32}else{0.16}}else if i/n==0{0.025}else{0.012};[r*a.cos(),r*a.sin()]})}
   else{let mut u=t.map(|i|(i%n)as f64/n as f64);if u.iter().copied().fold(f64::NEG_INFINITY,f64::max)-u.iter().copied().fold(f64::INFINITY,f64::min)>0.5{for x in &mut u{if *x<0.5{*x+=1.;}}}
    std::array::from_fn(|i|[u[i],if role==0{p[i][1]}else{1.25*(t[i]/n)as f64/8.}])
   }
  };
  for i in 0..3{let k=u16::try_from(out.positions.len()).map_err(|_|"render index overflow")?;out.positions.push(p[i].map(|x|x as f32));out.normals.push(unit.map(|x|x as f32));out.uv.push(uv[i].map(|x|x as f32));out.indices.push(k);}
 }
 Ok(out)
}
pub fn export(p:&Palm,root:u64)->Result<(Vec<u8>,usize,usize),&'static str>{
 let mut objects=Vec::new();objects.push(("stem/trunk".to_string(),vec![(0,render_mesh(&p.trunk,0,None)?)]));
 for(i,f)in p.fronds.iter().enumerate(){objects.push((format!("crown/frond/{i}/petiole"),vec![(1,render_mesh(&f.tube,1,None)?)]));objects.push((format!("crown/frond/{i}/blade"),vec![(2,render_mesh(&f.blade,2,Some(&p.local_blade))?)]));}
 let mut bin=Vec::new();let(mut views,mut accessors,mut nodes,mut meshes)=(Vec::new(),Vec::new(),Vec::new(),Vec::new());let(mut nv,mut np)=(0,0);
 for(i,(name,parts))in objects.into_iter().enumerate(){let mut primitives=Vec::new();
  for(k,r)in parts{let a=accessors.len();let count=r.positions.len();nv+=count;np+=1;
   for(kind,values)in [("VEC3",r.positions.iter().flatten().copied().collect::<Vec<_>>()),("VEC3",r.normals.iter().flatten().copied().collect()),("VEC2",r.uv.iter().flatten().copied().collect())]{
    while bin.len()%4!=0{bin.push(0);}let offset=bin.len();for x in &values{bin.extend(x.to_le_bytes());}let v=views.len();views.push(format!(r#"{{"buffer":0,"byteOffset":{offset},"byteLength":{},"target":34962}}"#,bin.len()-offset));
    let range=if v==a{let lo:[f32;3]=std::array::from_fn(|k|r.positions.iter().map(|v|v[k]).fold(f32::INFINITY,f32::min));let hi:[f32;3]=std::array::from_fn(|k|r.positions.iter().map(|v|v[k]).fold(f32::NEG_INFINITY,f32::max));format!(r#","min":{lo:?},"max":{hi:?}"#)}else{String::new()};
    accessors.push(format!(r#"{{"bufferView":{v},"componentType":5126,"count":{count},"type":"{kind}"{range}}}"#));
   }
   while bin.len()%4!=0{bin.push(0);}let offset=bin.len();for x in &r.indices{bin.extend(x.to_le_bytes());}let v=views.len();views.push(format!(r#"{{"buffer":0,"byteOffset":{offset},"byteLength":{},"target":34963}}"#,bin.len()-offset));
   accessors.push(format!(r#"{{"bufferView":{v},"componentType":5123,"count":{},"type":"SCALAR","min":[0],"max":[{}]}}"#,r.indices.len(),count-1));
   primitives.push(format!(r#"{{"attributes":{{"POSITION":{a},"NORMAL":{},"TEXCOORD_0":{}}},"indices":{},"material":{k}}}"#,a+1,a+2,a+3));
  }
  nodes.push(format!(r#"{{"name":"{name}","mesh":{i}}}"#));meshes.push(format!(r#"{{"name":"{name}","primitives":[{}]}}"#,primitives.join(",")));
 }
 let ids=(0..nodes.len()).map(|i|i.to_string()).collect::<Vec<_>>().join(",");
 let tone=0.85+((streams(root)[1]>>56) as f64/255.)*0.15;
 let colors=[[0.40,0.30,0.20],[0.28,0.36,0.16],[0.26,0.42,0.13]];
 let materials=ROLES.iter().zip(colors).enumerate().map(|(i,(name,c))|{let color=[c[0]*tone,c[1]*tone,c[2]*tone,1.];let double=i==2;format!(r#"{{"name":"{name}","doubleSided":{double},"pbrMetallicRoughness":{{"baseColorFactor":{color:?},"metallicFactor":0,"roughnessFactor":0.85}}}}"#)}).collect::<Vec<_>>();
 let mut json=format!(r#"{{"asset":{{"version":"2.0","generator":"OCP palm-v1"}},"scene":0,"scenes":[{{"nodes":[{ids}]}}],"nodes":[{}],"meshes":[{}],"materials":[{}],"buffers":[{{"byteLength":{}}}],"bufferViews":[{}],"accessors":[{}],"extras":{{"type_id":"A06.palm.01","variant":"fuller-crown","root_seed":"{root}"}}}}"#,nodes.join(","),meshes.join(","),materials.join(","),bin.len(),views.join(","),accessors.join(",")).into_bytes();
 while json.len()%4!=0{json.push(b' ');}while bin.len()%4!=0{bin.push(0);}let mut out=Vec::new();out.extend(b"glTF");out.extend(2u32.to_le_bytes());out.extend(((28+json.len()+bin.len())as u32).to_le_bytes());out.extend((json.len()as u32).to_le_bytes());out.extend(b"JSON");out.extend(json);out.extend((bin.len()as u32).to_le_bytes());out.extend(b"BIN\0");out.extend(bin);Ok((out,nv,np))
}

#[cfg(test)]
mod export_tests{
 use super::*;
 #[test]fn full_export(){let p=build(DIMENSIONS).unwrap();let a=export(&p,42).unwrap();assert_eq!(&a.0[..4],b"glTF");assert_eq!((a.1,a.2),(57408,65));assert_eq!(a,export(&p,42).unwrap());assert_ne!(a,export(&p,43).unwrap());}
}
