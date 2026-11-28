//! Fixed lower-back bench construction, derived from the reviewed contact fixture.
use crate::{V,Surface,Render,render};
use ocp_geometry_fixtures::{Mesh,validate_closed,seed_v1};
pub const ID:&str="A09.furniture.02/lower-back";
pub const NOMINAL:[f64;22]=[1.7,0.45,0.54,6.,0.08,0.012,0.035,0.63,0.06,0.92,0.37,3.,0.48,0.045,0.05,0.19,4.,0.09,0.02,0.035,0.04,0.5];
#[derive(Clone,Debug)]
pub struct Part{pub id:String,pub min:V,pub max:V,pub material:usize}
impl Part{
    fn new(id:impl Into<String>,min:V,max:V,material:usize)->Self{Self{id:id.into(),min,max,material}}
    pub fn json(&self)->String{format!(r#"{{"id":"{}","min":{:?},"max":{:?},"material":{}}}"#,self.id,self.min,self.max,self.material)}
    pub fn mesh(&self)->Result<(Mesh,Render),&'static str>{
        if (0..3).any(|i|!self.min[i].is_finite()||!self.max[i].is_finite()||self.max[i]<=self.min[i]){return Err("invalid box");}
        let [x,y,z]=self.min;let [x_hi,y_hi,z_hi]=self.max;
        let vertices=vec![[x,y,z],[x_hi,y,z],[x_hi,y_hi,z],[x,y_hi,z],[x,y,z_hi],[x_hi,y,z_hi],[x_hi,y_hi,z_hi],[x,y_hi,z_hi]];
        let surfaces=vec![
          Surface{role:"top",normal:[0.,1.,0.],faces:vec![[3,7,6,2]]},
          Surface{role:"bottom",normal:[0.,-1.,0.],faces:vec![[0,1,5,4]]},
          Surface{role:"positive-x",normal:[1.,0.,0.],faces:vec![[1,2,6,5]]},
          Surface{role:"negative-x",normal:[-1.,0.,0.],faces:vec![[0,4,7,3]]},
          Surface{role:"near",normal:[0.,0.,-1.],faces:vec![[0,3,2,1]]},
          Surface{role:"far",normal:[0.,0.,1.],faces:vec![[4,5,6,7]]},
        ];
        let triangles=surfaces.iter().flat_map(|s|s.faces.iter().flat_map(|q|[[q[0],q[1],q[2]],[q[0],q[2],q[3]]])).collect();
        let m=Mesh{vertices,triangles};validate_closed(&m)?;let r=render(&m,&surfaces)?;Ok((m,r))
    }
}
pub struct Bench{pub parts:Vec<Part>,pub proxies:Vec<Part>,pub anchors:Vec<V>,pub feet:Vec<V>}
pub fn build(p:[f64;22])->Result<Bench,&'static str>{
    if p!=NOMINAL{return Err("unsupported bench parameter tuple");}
    let [width,h,depth,n,sw,gap,thick,offset,support,bh,reach,an,spacing,rh,ld,foot,bn,bsh,bgap,bt,ud,lower]=p;
    let w=width/2.;let d=depth/2.;let under=h-thick;let rail=under-rh;let zback=-reach+ud;
    let mut parts=Vec::new();let mut proxies=vec![
        Part::new("seat",[-w,under,-d],[w,h,d],0),
        Part::new("back",[-w,lower,zback],[w,bh,zback+bt],0)
    ];
    let mut feet=Vec::new();
    for i in 0..n as usize{let z=-d+i as f64*(sw+gap);parts.push(Part::new(format!("seat/slat/{i}"),[-w,under,z],[w,h,z+sw],0));}
    for i in 0..bn as usize{let y=lower+i as f64*(bsh+bgap);parts.push(Part::new(format!("back/slat/{i}"),[-w,y,zback],[w,y+bsh,zback+bt],0));}
    for (side,x) in [("negative",-offset),("positive",offset)]{
        let a=x-support/2.;let b=x+support/2.;
        let components=[
            Part::new(format!("frame/{side}/rail"),[a,rail,-reach],[b,under,d],1),
            Part::new(format!("frame/{side}/upright"),[a,under,-reach],[b,bh,zback],1),
            Part::new(format!("frame/{side}/leg/rear"),[a,0.,-foot-ld/2.],[b,rail,-foot+ld/2.],1),
            Part::new(format!("frame/{side}/leg/front"),[a,0.,foot-ld/2.],[b,rail,foot+ld/2.],1),
        ];
        parts.extend(components.iter().cloned());proxies.extend(components);
        feet.extend([[x,0.,-foot],[x,0.,foot]]);
    }
    let anchors=(0..an as usize).map(|i|[(i as f64-(an-1.)/2.)*spacing,h,0.]).collect();
    let b=Bench{parts,proxies,anchors,feet};validate(&b)?;Ok(b)
}
fn overlap(a:&Part,b:&Part)->V{std::array::from_fn(|i|a.max[i].min(b.max[i])-a.min[i].max(b.min[i]))}
pub fn validate(b:&Bench)->Result<(),&'static str>{
    if b.parts.len()!=18||b.proxies.len()!=10||b.anchors.len()!=3||b.feet.len()!=4{return Err("bench counts");}
    let mut ids=std::collections::BTreeSet::new();for p in &b.parts{if !ids.insert(&p.id){return Err("duplicate role");}p.mesh()?;}
    let mut edges=Vec::new();let mut counts=[0;4];
    for (i,a) in b.parts.iter().enumerate(){for (j,c) in b.parts.iter().enumerate().skip(i+1){
        let o=overlap(a,c);if o.iter().all(|x|*x>1e-9){return Err("component overlap");}
        if o.iter().filter(|x|x.abs()<=1e-9).count()!=1||o.iter().filter(|x|**x>1e-9).count()!=2{continue;}
        let pair=format!("{}|{}",a.id,c.id);
        let k=if pair.contains("seat/slat")&&pair.contains("/rail"){0}else if pair.contains("back/slat")&&pair.contains("/upright"){1}else if pair.contains("/rail")&&pair.contains("/leg/"){2}else if pair.contains("/rail")&&pair.contains("/upright"){3}else{return Err("unexpected contact");};
        counts[k]+=1;edges.push((i,j));
    }}
    if counts!=[12,8,4,2]{return Err("missing contact");}
    let mut seen=std::collections::BTreeSet::new();let mut q=vec![0];while let Some(i)=q.pop(){if seen.insert(i){for &(a,b) in &edges{if a==i{q.push(b)}else if b==i{q.push(a)}}}}
    if seen.len()!=18{return Err("disconnected bench");}
    for (i,a) in b.proxies.iter().enumerate(){a.mesh()?;for c in b.proxies.iter().skip(i+1){if overlap(a,c).iter().all(|x|*x>1e-9){return Err("proxy overlap");}}}
    Ok(())
}
pub fn streams(root:u64)->[u64;3]{["geometry","materials","wear"].map(|d|seed_v1(root,d,ID))}
pub fn glb(b:&Bench,root:u64)->Result<Vec<u8>,&'static str>{
    validate(b)?;
    let mut bin=Vec::new();let(mut views,mut accessors,mut nodes,mut meshes)=(Vec::new(),Vec::new(),Vec::new(),Vec::new());
    for (i,p) in b.parts.iter().enumerate(){
        let (_,r)=p.mesh()?;let a=i*4;
        for (kind,values) in [("VEC3",r.positions.iter().flatten().copied().collect::<Vec<_>>()),("VEC3",r.normals.iter().flatten().copied().collect()),("VEC2",r.uv.iter().flatten().copied().collect())]{
            let offset=bin.len();for x in &values{bin.extend(x.to_le_bytes());}
            let v=views.len();views.push(format!(r#"{{"buffer":0,"byteOffset":{offset},"byteLength":{},"target":34962}}"#,bin.len()-offset));
            let range=if v==a{format!(r#","min":{:?},"max":{:?}"#,p.min.map(|x|x as f32),p.max.map(|x|x as f32))}else{String::new()};
            accessors.push(format!(r#"{{"bufferView":{v},"componentType":5126,"count":24,"type":"{kind}"{range}}}"#));
        }
        let offset=bin.len();for x in &r.indices{bin.extend(x.to_le_bytes());}
        let v=views.len();views.push(format!(r#"{{"buffer":0,"byteOffset":{offset},"byteLength":{},"target":34963}}"#,bin.len()-offset));
        accessors.push(format!(r#"{{"bufferView":{v},"componentType":5123,"count":36,"type":"SCALAR","min":[0],"max":[23]}}"#));
        nodes.push(format!(r#"{{"name":"{}","mesh":{i}}}"#,p.id));
        meshes.push(format!(r#"{{"name":"{}","primitives":[{{"attributes":{{"POSITION":{a},"NORMAL":{},"TEXCOORD_0":{}}},"indices":{},"material":{}}}]}}"#,p.id,a+1,a+2,a+3,p.material));
    }
    let ids=(0..b.parts.len()).map(|i|i.to_string()).collect::<Vec<_>>().join(",");
    let s=streams(root)[1];let tone=0.85+((s>>56) as f64/255.)*0.15;
    let wood=[0.34*tone,0.21*tone,0.105*tone,1.];let metal=[0.065*tone,0.075*tone,0.085*tone,1.];
    let mut json=format!(r#"{{"asset":{{"version":"2.0","generator":"OCP bench-v1"}},"scene":0,"scenes":[{{"nodes":[{ids}]}}],"nodes":[{}],"meshes":[{}],"materials":[{{"name":"timber","pbrMetallicRoughness":{{"baseColorFactor":{wood:?},"metallicFactor":0,"roughnessFactor":0.85}}}},{{"name":"coated-metal","pbrMetallicRoughness":{{"baseColorFactor":{metal:?},"metallicFactor":0.2,"roughnessFactor":0.7}}}}],"buffers":[{{"byteLength":{}}}],"bufferViews":[{}],"accessors":[{}],"extras":{{"type_id":"A09.furniture.02","variant":"lower-back","root_seed":"{root}"}}}}"#,nodes.join(","),meshes.join(","),bin.len(),views.join(","),accessors.join(",")).into_bytes();
    while json.len()%4!=0{json.push(b' ');}while bin.len()%4!=0{bin.push(0);}
    let mut out=Vec::new();out.extend(b"glTF");out.extend(2u32.to_le_bytes());out.extend(((28+json.len()+bin.len()) as u32).to_le_bytes());out.extend((json.len() as u32).to_le_bytes());out.extend(b"JSON");out.extend(json);out.extend((bin.len() as u32).to_le_bytes());out.extend(b"BIN\0");out.extend(bin);Ok(out)
}
#[cfg(test)]
mod tests{
    use super::*;
    #[test] fn nominal(){let b=build(NOMINAL).unwrap();for p in &b.parts{let(m,r)=p.mesh().unwrap();assert_eq!((m.vertices.len(),m.triangles.len(),r.positions.len(),r.indices.len()),(8,12,24,36));}assert_eq!(b.parts.len(),18);assert_eq!(b.proxies.len(),10);}
    #[test] fn reject_gap(){let mut b=build(NOMINAL).unwrap();b.parts[10].max[1]-=0.001;assert_eq!(validate(&b),Err("missing contact"));}
    #[test] fn repeat(){let b=build(NOMINAL).unwrap();assert_eq!(glb(&b,42).unwrap(),glb(&b,42).unwrap());assert_ne!(glb(&b,42).unwrap(),glb(&b,43).unwrap());let mut p=NOMINAL;p[21]=0.555;assert!(build(p).is_err());}
}
