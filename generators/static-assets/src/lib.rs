//! Bounded M01 static manufacturing, not an arbitrary parameter sampler.
use ocp_geometry_fixtures::{Mesh, validate_closed, bounds, seed_v1};

pub type V = [f64; 3];
pub const TYPE_ID: &str = "A09.road.04";
pub const VARIANT: &str = "nominal-four-module";
pub const VERSION: &str = "sidewalk-v1";
#[derive(Clone, Copy, Debug)]
pub struct Sidewalk {
    pub width: f64, pub length: f64, pub thickness: f64, pub slope: f64,
    pub modules: usize, pub joint_width: f64, pub joint_depth: f64,
}
impl Sidewalk {
    pub fn validate(self) -> Result<(), &'static str> {
        // Only the approved nominal tuple is admitted in v1.
        if [self.width,self.length,self.thickness,self.slope,self.joint_width,self.joint_depth]
            != [1.8,1.5,0.1,0.015,0.005,0.002] || self.modules != 4 {
            return Err("unsupported sidewalk parameter tuple");
        }
        Ok(())
    }
    pub fn total(self) -> f64 { self.length*self.modules as f64 }
    pub fn top_normal(self) -> V {
        let n=self.slope.hypot(1.0);
        [self.slope/n,1.0/n,0.0]
    }
}
#[derive(Clone, Debug)]
pub struct Surface {
    pub role: &'static str,
    pub normal: V,
    pub faces: Vec<[usize; 4]>,
}
/// Ring order: negative X bottom, positive X bottom, positive X top,
/// negative X top. The ring is counterclockwise as viewed from +Z; the near cap reverses it.
pub fn logical(p: Sidewalk, n: usize) -> Result<(Mesh,Vec<Surface>), &'static str> {
    p.validate()?;
    if n!=1 && n!=p.modules {return Err("unsupported strip mode");}
    let mut vertices=Vec::new();
    for i in 0..=n {
        let z=i as f64*p.length;
        for (x,dy) in [(-p.width/2.0,-p.thickness),(p.width/2.0,-p.thickness),(p.width/2.0,0.0),(-p.width/2.0,0.0)] {
            vertices.push([x,-p.slope*x+dy,z]);
        }
    }
    let t=p.top_normal();
    let mut surfaces=vec![
        Surface{role:"top",normal:t,faces:vec![]},
        Surface{role:"bottom",normal:t.map(|x|-x),faces:vec![]},
        Surface{role:"positive-x",normal:[1.,0.,0.],faces:vec![]},
        Surface{role:"negative-x",normal:[-1.,0.,0.],faces:vec![]},
        Surface{role:"near",normal:[0.,0.,-1.],faces:vec![[0,3,2,1]]},
        Surface{role:"far",normal:[0.,0.,1.],faces:vec![[4*n,4*n+1,4*n+2,4*n+3]]},
    ];
    for i in 0..n {
        let a=4*i; let b=a+4;
        surfaces[0].faces.push([a+3,b+3,b+2,a+2]);
        surfaces[1].faces.push([a,a+1,b+1,b]);
        surfaces[2].faces.push([a+1,a+2,b+2,b+1]);
        surfaces[3].faces.push([a,b,b+3,a+3]);
    }
    let triangles=surfaces.iter().flat_map(|s|s.faces.iter().flat_map(|q|[[q[0],q[1],q[2]],[q[0],q[2],q[3]]])).collect();
    let mesh=Mesh{vertices,triangles};
    validate_closed(&mesh)?;
    Ok((mesh,surfaces))
}
fn sub(a:V,b:V)->V {std::array::from_fn(|i|a[i]-b[i])}
fn cross(a:V,b:V)->V {[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
fn dot(a:V,b:V)->f64 {a.iter().zip(b).map(|(x,y)|x*y).sum()}
pub fn volume(m:&Mesh)->f64 {m.triangles.iter().map(|t|{let [a,b,c]=t.map(|i|m.vertices[i]);dot(a,cross(b,c))/6.0}).sum()}
#[derive(Debug)]
pub struct Render {
    pub positions: Vec<[f32;3]>, pub normals: Vec<[f32;3]>,
    pub uv: Vec<[f32;2]>, pub indices: Vec<u16>,
}
pub fn render(m:&Mesh,surfaces:&[Surface])->Result<Render,&'static str>{
    let mut r=Render{positions:vec![],normals:vec![],uv:vec![],indices:vec![]};
    for s in surfaces {
        let mut remap=std::collections::BTreeMap::new();
        for q in &s.faces {
            let [a,b,c,_]=q.map(|i|m.vertices[i]);
            if dot(cross(sub(b,a),sub(c,a)),s.normal)<=0.0 {return Err("face normal mismatch");}
            let mut ids=[0u16;4];
            for (j,&i) in q.iter().enumerate(){
                let idx=if let Some(&index)=remap.get(&i){index}else{
                    let v=m.vertices[i];let index=u16::try_from(r.positions.len()).map_err(|_|"render index overflow")?;
                    r.positions.push(v.map(|x|x as f32));r.normals.push(s.normal.map(|x|x as f32));
                    let uv=match s.role {"top"|"bottom"=>[v[0],v[2]],"positive-x"|"negative-x"=>[v[2],v[1]],_=>[v[0],v[1]]};
                    r.uv.push(uv.map(|x|x as f32));remap.insert(i,index);index
                };
                ids[j]=idx;
            }
            r.indices.extend_from_slice(&[ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]]);
        }
    }
    Ok(r)
}
pub fn streams(root:u64)->[u64;3]{
    let id=format!("{TYPE_ID}/{VARIANT}");
    ["geometry","materials","wear"].map(|d|seed_v1(root,d,&id))
}

/// Original diagnostic joint texture: 1 x 2400 RGB texels, 2.5 mm/row.
/// PNG uses a single uncompressed DEFLATE block; no external image assets.
pub fn joint_png(p: Sidewalk) -> Vec<u8> {
    let rows=(p.total()/0.0025).round() as usize;
    let mut raw=Vec::with_capacity(rows*4);
    for i in 0..rows {
        let z=(i as f64+0.5)*p.total()/rows as f64;
        let joint=(1..p.modules).any(|j|(z-j as f64*p.length).abs()<p.joint_width/2.0);
        let value=if joint {135u8} else {255u8};
        raw.extend([0,value,value,value]);
    }
    fn chunk(out:&mut Vec<u8>,kind:&[u8;4],data:&[u8]){
        out.extend((data.len() as u32).to_be_bytes());
        out.extend(kind);out.extend(data);
        let mut crc=0xffffffffu32;
        for &b in kind.iter().chain(data){crc^=u32::from(b);for _ in 0..8{crc=if crc&1!=0{(crc>>1)^0xedb88320}else{crc>>1};}}
        out.extend((!crc).to_be_bytes());
    }
    let mut out=b"\x89PNG\r\n\x1a\n".to_vec();
    let mut header=1u32.to_be_bytes().to_vec();header.extend((rows as u32).to_be_bytes());header.extend([8,2,0,0,0]);chunk(&mut out,b"IHDR",&header);
    let len=u16::try_from(raw.len()).expect("bounded texture size");
    let mut zlib=vec![0x78,0x01,0x01];zlib.extend(len.to_le_bytes());zlib.extend((!len).to_le_bytes());zlib.extend(&raw);
    let(mut a,mut b)=(1u32,0u32);for &x in &raw{a=(a+u32::from(x))%65521;b=(b+a)%65521;}zlib.extend(((b<<16)|a).to_be_bytes());
    chunk(&mut out,b"IDAT",&zlib);chunk(&mut out,b"IEND",&[]);out
}
pub fn glb(p:Sidewalk,root:u64,material_seed:u64)->Result<Vec<u8>, &'static str>{
    let (m,s)=logical(p,p.modules)?;
    let r=render(&m,&s)?;
    let (lo,hi)=bounds(&m)?;
    let mut bin=Vec::new();
    for v in &r.positions {for x in v {bin.extend(x.to_le_bytes());}}
    let normal_offset=bin.len();
    for v in &r.normals {for x in v {bin.extend(x.to_le_bytes());}}
    let uv_offset=bin.len();
    for v in &r.uv {for x in v {bin.extend(x.to_le_bytes());}}
    let texture_uv_offset=bin.len();
    for v in &r.positions {for x in [0.5f32,v[2]/p.total() as f32] {bin.extend(x.to_le_bytes());}}
    let top_index_offset=bin.len();
    let top_count=p.modules*6;
    for i in &r.indices[..top_count] {bin.extend(i.to_le_bytes());}
    let rest_index_offset=bin.len();
    for i in &r.indices[top_count..] {bin.extend(i.to_le_bytes());}
    let image_offset=bin.len();
    let png=joint_png(p);let image_len=png.len();bin.extend(png);
    let nv=r.positions.len();let ni=r.indices.len();
    let tone=0.45+((material_seed>>56) as f64/255.0)*0.1;
    let json=format!(r#"{{"asset":{{"version":"2.0","generator":"OCP {VERSION}"}},"scene":0,"scenes":[{{"nodes":[0]}}],"nodes":[{{"name":"sidewalk-strip","mesh":0}}],"meshes":[{{"primitives":[{{"attributes":{{"POSITION":0,"NORMAL":1,"TEXCOORD_0":2,"TEXCOORD_1":3}},"indices":4,"material":0}},{{"attributes":{{"POSITION":0,"NORMAL":1,"TEXCOORD_0":2,"TEXCOORD_1":3}},"indices":5,"material":1}}]}}],"materials":[{{"name":"concrete-top","pbrMetallicRoughness":{{"baseColorFactor":[{tone},{tone},{tone},1],"baseColorTexture":{{"index":0,"texCoord":1}},"metallicFactor":0,"roughnessFactor":0.9}}}},{{"name":"concrete-support","pbrMetallicRoughness":{{"baseColorFactor":[{tone},{tone},{tone},1],"metallicFactor":0,"roughnessFactor":0.9}}}}],"samplers":[{{"magFilter":9728,"minFilter":9728,"wrapS":33071,"wrapT":33071}}],"textures":[{{"sampler":0,"source":0}}],"images":[{{"bufferView":6,"mimeType":"image/png"}}],"buffers":[{{"byteLength":{bin_len}}}],"bufferViews":[{{"buffer":0,"byteOffset":0,"byteLength":{normal_offset},"target":34962}},{{"buffer":0,"byteOffset":{normal_offset},"byteLength":{normal_len},"target":34962}},{{"buffer":0,"byteOffset":{uv_offset},"byteLength":{uv_len},"target":34962}},{{"buffer":0,"byteOffset":{texture_uv_offset},"byteLength":{texuv_len},"target":34962}},{{"buffer":0,"byteOffset":{top_index_offset},"byteLength":{top_len},"target":34963}},{{"buffer":0,"byteOffset":{rest_index_offset},"byteLength":{rest_len},"target":34963}},{{"buffer":0,"byteOffset":{image_offset},"byteLength":{image_len}}}],"accessors":[{{"bufferView":0,"componentType":5126,"count":{nv},"type":"VEC3","min":{lo:?},"max":{hi:?}}},{{"bufferView":1,"componentType":5126,"count":{nv},"type":"VEC3"}},{{"bufferView":2,"componentType":5126,"count":{nv},"type":"VEC2"}},{{"bufferView":3,"componentType":5126,"count":{nv},"type":"VEC2"}},{{"bufferView":4,"componentType":5123,"count":{top_count},"type":"SCALAR","min":[0],"max":[{top_max}]}},{{"bufferView":5,"componentType":5123,"count":{rest_count},"type":"SCALAR","min":[{rest_min}],"max":[{rest_max}]}}],"extras":{{"type_id":"{TYPE_ID}","variant":"{VARIANT}","root_seed":"{root}","joint_signal":"embedded-base-color","joint_centers_m":[1.5,3.0,4.5],"joint_width_m":0.005}}}}"#,
        bin_len=bin.len(),normal_len=uv_offset-normal_offset,uv_len=texture_uv_offset-uv_offset,texuv_len=top_index_offset-texture_uv_offset,top_len=rest_index_offset-top_index_offset,rest_len=image_offset-rest_index_offset,lo=lo.map(|x|x as f32),hi=hi.map(|x|x as f32),top_max=r.indices[..top_count].iter().max().unwrap(),rest_count=ni-top_count,rest_min=r.indices[top_count..].iter().min().unwrap(),rest_max=r.indices[top_count..].iter().max().unwrap());
    let mut json=json.into_bytes();while json.len()%4!=0{json.push(b' ');}
    while bin.len()%4!=0{bin.push(0);}
    let mut out=Vec::new();
    out.extend(b"glTF");out.extend(2u32.to_le_bytes());out.extend(((28+json.len()+bin.len()) as u32).to_le_bytes());
    out.extend((json.len() as u32).to_le_bytes());out.extend(b"JSON");out.extend(json);
    out.extend((bin.len() as u32).to_le_bytes());out.extend(b"BIN\0");out.extend(bin);
    Ok(out)
}
#[cfg(test)]
mod tests {
    use super::*;
    fn p()->Sidewalk{Sidewalk{width:1.8,length:1.5,thickness:0.1,slope:0.015,modules:4,joint_width:0.005,joint_depth:0.002}}
    #[test] fn topology(){for n in [1,4]{let (m,s)=logical(p(),n).unwrap();assert_eq!(m.vertices.len(),4*(n+1));assert_eq!(m.triangles.len(),8*n+4);assert!((volume(&m)-1.8*1.5*n as f64*0.1).abs()<1e-9);let r=render(&m,&s).unwrap();assert_eq!(r.positions.len(),8*(n+1)+8);assert_eq!(r.indices.len(),3*(8*n+4));}}
    #[test] fn invalid(){let mut a=p();a.slope=0.016;assert!(logical(a,4).is_err());assert!(logical(p(),2).is_err());}
    #[test] fn deterministic(){let a=glb(p(),42,streams(42)[1]).unwrap();assert_eq!(a,glb(p(),42,streams(42)[1]).unwrap());assert_ne!(a,glb(p(),42,streams(43)[1]).unwrap());assert_eq!(&a[..4],b"glTF");assert_eq!(u32::from_le_bytes(a[8..12].try_into().unwrap()) as usize,a.len());}
}

pub mod bench;

pub mod storefront;

pub mod sedan;

pub mod palm;
