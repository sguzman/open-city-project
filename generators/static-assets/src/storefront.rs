//! Bounded exterior storefront, derived from storefront-study-boxes.jq and surface-study.md.
use crate::{V,Surface,Render,render};
use ocp_geometry_fixtures::{Mesh,validate_closed,seed_v1};
pub const ID:&str="A08.commercial.01/nominal-closed";
pub const ROLES:[&str;7]=["opaque_wall","roof","trim","glazing","door","base_panel","sign_backing"];
pub const NOMINAL:[f64;22]=[6.,4.2,8.,0.25,0.45,0.18,0.18,0.12,0.35,2.,1.3,0.9,2.2,0.45,2.9,3.1,3.65,0.05,0.08,0.012,0.035,1.];
#[derive(Clone,Debug)]
pub struct Part{pub id:String,pub min:V,pub max:V}
impl Part{
 fn new(id:impl Into<String>,min:V,max:V)->Self{Self{id:id.into(),min,max}}
 pub fn json(&self)->String{format!(r#"{{"id":"{}","min":{:?},"max":{:?}}}"#,self.id,self.min,self.max)}
 fn base_role(&self)->usize{if self.id=="roof"{1}else if self.id.ends_with("/glass"){3}else if self.id=="entry/leaf"{4}else if ["/jamb-a","/jamb-b","/sill","/head"].iter().any(|s|self.id.ends_with(s)){2}else{0}}
 pub fn geometry(&self)->Result<(Mesh,Vec<(usize,Render)>),&'static str>{
  let [x,y,z]=self.min;let [xh,yh,zh]=self.max;
  if (0..3).any(|i|!self.min[i].is_finite()||!self.max[i].is_finite()||self.max[i]<=self.min[i]){return Err("invalid box");}
  let base=self.base_role();let front=zh.abs()<1e-9;let sign=front&&(base==0||base==1);
  let mut ys=vec![y];if sign{for cut in [3.1,3.65]{if cut>y+1e-9&&cut<yh-1e-9{ys.push(cut)}}}ys.push(yh);
  let mut vertices=Vec::new();for &y in &ys{vertices.extend([[x,y,z],[xh,y,z],[xh,y,zh],[x,y,zh]]);}
  let mut groups:Vec<(usize,Surface)>=Vec::new();
  let mut face=|material,role,normal,q|groups.push((material,Surface{role,normal,faces:vec![q]}));
  let last=(ys.len()-1)*4;
  face(base,"bottom",[0.,-1.,0.],[0,1,2,3]);
  face(base,"top",[0.,1.,0.],[last,last+3,last+2,last+1]);
  for i in 0..ys.len()-1{
   let a=4*i;let b=a+4;let mid=(ys[i]+ys[i+1])/2.;
   let material=if sign&&(3.1..=3.65).contains(&mid){6}else if front&&self.id.ends_with("/bulkhead"){5}else{base};
   face(base,"near",[0.,0.,-1.],[a,b,b+1,a+1]);
   face(base,"negative-x",[-1.,0.,0.],[a,a+3,b+3,b]);
   face(base,"positive-x",[1.,0.,0.],[a+1,b+1,b+2,a+2]);
   face(material,"far",[0.,0.,1.],[a+3,a+2,b+2,b+3]);
  }
  let triangles=groups.iter().flat_map(|(_,s)|s.faces.iter().flat_map(|q|[[q[0],q[1],q[2]],[q[0],q[2],q[3]]])).collect();
  let mesh=Mesh{vertices,triangles};validate_closed(&mesh)?;
  let mut output=Vec::new();
  for k in 0..ROLES.len(){let surfaces:Vec<_>=groups.iter().filter(|(m,_)|*m==k).map(|(_,s)|s.clone()).collect();if !surfaces.is_empty(){output.push((k,render(&mesh,&surfaces)?));}}
  Ok((mesh,output))
 }
}
pub fn build(p:[f64;22])->Result<Vec<Part>,&'static str>{
 if p!=NOMINAL{return Err("unsupported storefront parameter tuple");}
 let [width,h,d,t,ph,roof,pt,ft,pier,window,entry,door,dh,bulk,gt,_sb,_st,fw,fd,glass,recess,_]=p;
 let w=width/2.;let rt=h-ph;let rb=rt-roof;let gz=-recess;let gx=gz-glass;let dy=dh+fw;let dx=door/2.+fw;
 let mut b=Vec::new();let mut add=|id:String,x0,x1,y0,y1,z0,z1|b.push(Part::new(id,[x0,y0,z0],[x1,y1,z1]));
 add("floor".into(),-w,w,-ft,0.,-d,0.);add("roof".into(),-w,w,rb,rt,-d,0.);
 add("rear".into(),-w,w,0.,rb,-d,-d+t);
 add("side-negative".into(),-w,-w+t,0.,rb,-d+t,-t);add("side-positive".into(),w-t,w,0.,rb,-d+t,-t);
 add("parapet-front".into(),-w,w,rt,h,-pt,0.);add("parapet-rear".into(),-w,w,rt,h,-d,-d+pt);
 add("parapet-negative".into(),-w,-w+pt,rt,h,-d+pt,-pt);add("parapet-positive".into(),w-pt,w,rt,h,-d+pt,-pt);
 let mut a=-w;
 for (id,span) in [("pier-left",pier),("display-left",window),("entry",entry),("display-right",window),("pier-right",pier)]{
  let c=a+span;
  if id.starts_with("pier"){add(id.into(),a,c,0.,rb,-t,0.);}
  else if id.starts_with("display"){
   add(format!("{id}/bulkhead"),a,c,0.,bulk,-t,0.);add(format!("{id}/header"),a,c,gt,rb,-t,0.);
   add(format!("{id}/jamb-a"),a,a+fw,bulk,gt,-fd,0.);add(format!("{id}/jamb-b"),c-fw,c,bulk,gt,-fd,0.);
   add(format!("{id}/sill"),a+fw,c-fw,bulk,bulk+fw,-fd,0.);add(format!("{id}/head"),a+fw,c-fw,gt-fw,gt,-fd,0.);
   add(format!("{id}/glass"),a+fw,c-fw,bulk+fw,gt-fw,gx,gz);
  }else{
   add("entry/wall-a".into(),a,-dx,0.,dy,-t,0.);add("entry/wall-b".into(),dx,c,0.,dy,-t,0.);add("entry/header".into(),a,c,dy,rb,-t,0.);
   add("entry/jamb-a".into(),-dx,-door/2.,0.,dy,-fd,0.);add("entry/jamb-b".into(),door/2.,dx,0.,dy,-fd,0.);
   add("entry/head".into(),-door/2.,door/2.,dh,dy,-fd,0.);add("entry/leaf".into(),-door/2.,door/2.,0.,dh,gx,gz);
  }a=c;
 }
 validate(&b)?;Ok(b)
}
pub fn validate(b:&[Part])->Result<(),&'static str>{
 if b.len()!=32{return Err("component count");}
 let mut ids=std::collections::BTreeSet::new();let mut edges=Vec::new();let mut area=0.;let(mut v,mut t)=(0,0);let mut roles=[0;7];
 for(i,a)in b.iter().enumerate(){if !ids.insert(&a.id){return Err("duplicate component");}let(m,r)=a.geometry()?;v+=m.vertices.len();t+=m.triangles.len();for(k,r)in r{roles[k]+=r.indices.len()/3;}
  for(j,c)in b.iter().enumerate().skip(i+1){let o:V=std::array::from_fn(|k|a.max[k].min(c.max[k])-a.min[k].max(c.min[k]));if o.iter().all(|x|*x>1e-9){return Err("component overlap");}if o.iter().filter(|x|x.abs()<=1e-9).count()==1&&o.iter().filter(|x|**x>1e-9).count()==2{edges.push((i,j));area+=o.iter().filter(|x|**x>1e-9).product::<f64>();}}
 }
 if (v,t)!=(280,432)||roles!=[230,18,132,24,12,4,12]{return Err("logical/material budget");}
 if edges.len()!=86||(area-25.4398).abs()>1e-9{return Err("contact mismatch");}
 let mut seen=std::collections::BTreeSet::new();let mut q=vec![0];while let Some(i)=q.pop(){if seen.insert(i){for &(a,b) in &edges{if a==i{q.push(b)}else if b==i{q.push(a)}}}}
 if seen.len()!=32{return Err("disconnected shell");}Ok(())
}
pub fn streams(root:u64)->[u64;3]{["geometry","materials","wear"].map(|d|seed_v1(root,d,ID))}
pub fn glb(b:&[Part],root:u64)->Result<(Vec<u8>,usize,usize),&'static str>{
 validate(b)?;let mut bin=Vec::new();let(mut views,mut accessors,mut nodes,mut meshes)=(Vec::new(),Vec::new(),Vec::new(),Vec::new());let(mut nv,mut np)=(0,0);
 for(i,p)in b.iter().enumerate(){let(_,parts)=p.geometry()?;let mut primitives=Vec::new();
  for(k,r)in parts{let a=accessors.len();let count=r.positions.len();nv+=count;np+=1;
   for(kind,values)in [("VEC3",r.positions.iter().flatten().copied().collect::<Vec<_>>()),("VEC3",r.normals.iter().flatten().copied().collect()),("VEC2",r.uv.iter().flatten().copied().collect())]{
    let offset=bin.len();for x in &values{bin.extend(x.to_le_bytes());}let v=views.len();views.push(format!(r#"{{"buffer":0,"byteOffset":{offset},"byteLength":{},"target":34962}}"#,bin.len()-offset));
    let range=if v==a{let lo: [f32;3]=std::array::from_fn(|k|r.positions.iter().map(|v|v[k]).fold(f32::INFINITY,f32::min));let hi: [f32;3]=std::array::from_fn(|k|r.positions.iter().map(|v|v[k]).fold(f32::NEG_INFINITY,f32::max));format!(r#","min":{lo:?},"max":{hi:?}"#)}else{String::new()};
    accessors.push(format!(r#"{{"bufferView":{v},"componentType":5126,"count":{count},"type":"{kind}"{range}}}"#));
   }
   let offset=bin.len();for x in &r.indices{bin.extend(x.to_le_bytes());}let v=views.len();views.push(format!(r#"{{"buffer":0,"byteOffset":{offset},"byteLength":{},"target":34963}}"#,bin.len()-offset));
   accessors.push(format!(r#"{{"bufferView":{v},"componentType":5123,"count":{},"type":"SCALAR","min":[0],"max":[{}]}}"#,r.indices.len(),count-1));
   primitives.push(format!(r#"{{"attributes":{{"POSITION":{a},"NORMAL":{},"TEXCOORD_0":{}}},"indices":{},"material":{k}}}"#,a+1,a+2,a+3));
  }
  nodes.push(format!(r#"{{"name":"{}","mesh":{i}}}"#,p.id));meshes.push(format!(r#"{{"name":"{}","primitives":[{}]}}"#,p.id,primitives.join(",")));
 }
 let ids=(0..b.len()).map(|i|i.to_string()).collect::<Vec<_>>().join(",");
 let tone=0.9+((streams(root)[1]>>56) as f64/255.)*0.1;
 let colors=[[0.68,0.62,0.52],[0.25,0.25,0.23],[0.10,0.13,0.14],[0.18,0.28,0.34],[0.22,0.30,0.33],[0.43,0.39,0.30],[0.62,0.56,0.44]];
 let materials=ROLES.iter().zip(colors).map(|(name,c)|{let color=[c[0]*tone,c[1]*tone,c[2]*tone,1.];format!(r#"{{"name":"{name}","pbrMetallicRoughness":{{"baseColorFactor":{color:?},"metallicFactor":0,"roughnessFactor":0.85}}}}"#)}).collect::<Vec<_>>();
 let mut json=format!(r#"{{"asset":{{"version":"2.0","generator":"OCP storefront-v1"}},"scene":0,"scenes":[{{"nodes":[{ids}]}}],"nodes":[{}],"meshes":[{}],"materials":[{}],"buffers":[{{"byteLength":{}}}],"bufferViews":[{}],"accessors":[{}],"extras":{{"type_id":"A08.commercial.01","variant":"nominal-closed","root_seed":"{root}"}}}}"#,nodes.join(","),meshes.join(","),materials.join(","),bin.len(),views.join(","),accessors.join(",")).into_bytes();
 while json.len()%4!=0{json.push(b' ');}while bin.len()%4!=0{bin.push(0);}let mut out=Vec::new();out.extend(b"glTF");out.extend(2u32.to_le_bytes());out.extend(((28+json.len()+bin.len())as u32).to_le_bytes());out.extend((json.len()as u32).to_le_bytes());out.extend(b"JSON");out.extend(json);out.extend((bin.len()as u32).to_le_bytes());out.extend(b"BIN\0");out.extend(bin);Ok((out,nv,np))
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn nominal(){let b=build(NOMINAL).unwrap();let(g,n,p)=glb(&b,42).unwrap();assert_eq!(&g[..4],b"glTF");assert!(n>=280&&p>=32);}
 #[test]fn repeat(){let b=build(NOMINAL).unwrap();assert_eq!(glb(&b,42).unwrap(),glb(&b,42).unwrap());assert_ne!(glb(&b,42).unwrap(),glb(&b,43).unwrap());}
 #[test]fn invalid(){let mut p=NOMINAL;p[0]=6.1;assert!(build(p).is_err());let mut b=build(NOMINAL).unwrap();b[0].max[1]=0.01;assert!(validate(&b).is_err());}
}
