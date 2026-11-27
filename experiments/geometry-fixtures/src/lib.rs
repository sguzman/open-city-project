//! Isolated geometry feasibility fixtures. Not a production asset generator.
use std::collections::BTreeMap;
type V = [f64; 3];
#[derive(Clone, Debug, PartialEq)]
pub struct Mesh {
    pub vertices: Vec<V>,
    pub triangles: Vec<[usize; 3]>,
}
fn sub(a: V, b: V) -> V { [a[0]-b[0],a[1]-b[1],a[2]-b[2]] }
fn cross(a: V, b: V) -> V { [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]] }
fn dot(a: V,b: V)->f64 { a[0]*b[0]+a[1]*b[1]+a[2]*b[2] }

pub fn cube(size: f64) -> Result<Mesh, &'static str> {
    if !size.is_finite() || size<=0.0 { return Err("invalid size"); }
    let h=size/2.0;
    Ok(Mesh {
        vertices: vec![[-h,0.,-h],[h,0.,-h],[h,0.,h],[-h,0.,h],[-h,size,-h],[h,size,-h],[h,size,h],[-h,size,h]],
        triangles: vec![[0,1,2],[0,2,3],[4,6,5],[4,7,6],[0,4,5],[0,5,1],[1,5,6],[1,6,2],[2,6,7],[2,7,3],[3,7,4],[3,4,0]],
    })
}
pub fn bounds(mesh: &Mesh) -> Result<(V,V), &'static str> {
    if mesh.vertices.is_empty() { return Err("empty vertices"); }
    let mut lo=[f64::INFINITY;3]; let mut hi=[f64::NEG_INFINITY;3];
    for v in &mesh.vertices {
        for i in 0..3 {
            if !v[i].is_finite() { return Err("nonfinite vertex"); }
            lo[i]=lo[i].min(v[i]); hi[i]=hi[i].max(v[i]);
        }
    }
    Ok((lo,hi))
}
/// Closed fixture check: finite coordinates, valid indices, nonzero area,
/// oppositely directed edge pairs, and positive signed volume.
pub fn validate_closed(mesh: &Mesh) -> Result<(), &'static str> {
    bounds(mesh)?;
    if mesh.triangles.is_empty() { return Err("empty triangles"); }
    let mut edges: BTreeMap<(usize,usize),(u32,i32)>=BTreeMap::new();
    let mut volume=0.0;
    for &[a,b,c] in &mesh.triangles {
        let [va,vb,vc]=[a,b,c].map(|i|mesh.vertices.get(i).copied());
        let (Some(va),Some(vb),Some(vc))=(va,vb,vc) else {return Err("index out of range");};
        let n=cross(sub(vb,va),sub(vc,va));
        let area2=dot(n,n);
        if !area2.is_finite() || area2<=1e-20 {return Err("degenerate triangle");}
        volume+=dot(va,cross(vb,vc))/6.0;
        for (i,j) in [(a,b),(b,c),(c,a)] {
            let e=edges.entry((i.min(j),i.max(j))).or_default();
            e.0+=1; e.1+=if i<j {1} else {-1};
        }
    }
    if edges.values().any(|&(count,direction)|count!=2 || direction!=0) {return Err("unpaired or inconsistent edge");}
    if !volume.is_finite() || volume<=0.0 {return Err("nonpositive signed volume");}
    Ok(())
}
/// FNV-1a 64 over version tag, little-endian root, length-prefixed domain
/// and stable ID. Deliberately non-cryptographic; no floating-point input.
pub fn seed_v1(root:u64,domain:&str,id:&str)->u64 {
    let mut h=0xcbf29ce484222325u64;
    for b in b"OCP-SEED-V1".iter().copied()
        .chain(root.to_le_bytes())
        .chain((domain.len() as u64).to_le_bytes()).chain(domain.bytes())
        .chain((id.len() as u64).to_le_bytes()).chain(id.bytes()) {
        h=(h^u64::from(b)).wrapping_mul(0x100000001b3);
    }
    h
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn cube_scale_and_topology() {
        let m=cube(1.).unwrap(); assert_eq!(m.vertices.len(),8);assert_eq!(m.triangles.len(),12);
        assert_eq!(bounds(&m),Ok(([-0.5,0.,-0.5],[0.5,1.,0.5])));assert_eq!(validate_closed(&m),Ok(()));
    }
    #[test] fn invalid_dimensions() {for s in [0.,-1.,f64::NAN,f64::INFINITY] {assert!(cube(s).is_err());}}
    #[test] fn invalid_index() {let mut m=cube(1.).unwrap();m.triangles[0][0]=99;assert_eq!(validate_closed(&m),Err("index out of range"));}
    #[test] fn nonfinite_vertex() {let mut m=cube(1.).unwrap();m.vertices[0][0]=f64::NAN;assert_eq!(validate_closed(&m),Err("nonfinite vertex"));}
    #[test] fn degenerate() {let mut m=cube(1.).unwrap();m.triangles[0][1]=m.triangles[0][0];assert_eq!(validate_closed(&m),Err("degenerate triangle"));}
    #[test] fn missing_face() {let mut m=cube(1.).unwrap();m.triangles.pop();assert_eq!(validate_closed(&m),Err("unpaired or inconsistent edge"));}
    #[test] fn reversed_winding() {let mut m=cube(1.).unwrap();for t in &mut m.triangles {t.swap(1,2);}assert_eq!(validate_closed(&m),Err("nonpositive signed volume"));}
    #[test] fn seed_domains_and_repeatability() {assert_eq!(seed_v1(42,"geometry","cube"),seed_v1(42,"geometry","cube"));assert_ne!(seed_v1(42,"geometry","cube"),seed_v1(42,"material","cube"));assert_ne!(seed_v1(42,"ab","c"),seed_v1(42,"a","bc"));assert_ne!(seed_v1(42,"geometry","cube"),seed_v1(43,"geometry","cube"));}
}

// Fixed-layout GLB for the isolated directional fixture only.
pub fn directional_glb() -> Vec<u8> {
    let m=cube(1.0).expect("valid unit cube");
    validate_closed(&m).expect("valid closed cube");
    let mut pos=Vec::new();let mut norm=Vec::new();let mut idx=Vec::new();
    for t in &m.triangles {
        let [a,b,c]=t.map(|i|m.vertices[i]);
        let n=cross(sub(b,a),sub(c,a));
        let len=dot(n,n).sqrt();
        for v in [a,b,c] {
            for x in v {pos.extend_from_slice(&(x as f32).to_le_bytes());}
            for x in n {norm.extend_from_slice(&((x/len) as f32).to_le_bytes());}
        }
    }
    for i in 0u16..36 {idx.extend_from_slice(&i.to_le_bytes());}
    let mut bin=pos;bin.extend(norm);bin.extend(idx);
    assert_eq!(bin.len(),936);
    let mut json=br#"{"asset":{"version":"2.0","generator":"OCP isolated fixture v1"},"scene":0,"scenes":[{"nodes":[0,1,2]}],"nodes":[{"name":"body","mesh":0},{"name":"front-plus-z","mesh":1,"translation":[0,0.25,0.6],"scale":[0.3,0.3,0.3]},{"name":"right-minus-x","mesh":2,"translation":[-0.65,0.25,0],"scale":[0.2,0.2,0.2]}],"meshes":[{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1},"indices":2,"material":0}]},{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1},"indices":2,"material":1}]},{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1},"indices":2,"material":2}]}],"materials":[{"name":"neutral","pbrMetallicRoughness":{"baseColorFactor":[0.4,0.5,0.6,1],"metallicFactor":0,"roughnessFactor":0.8}},{"name":"front-green","pbrMetallicRoughness":{"baseColorFactor":[0.1,0.8,0.2,1],"metallicFactor":0,"roughnessFactor":0.8}},{"name":"right-red","pbrMetallicRoughness":{"baseColorFactor":[0.8,0.1,0.1,1],"metallicFactor":0,"roughnessFactor":0.8}}],"buffers":[{"byteLength":936}],"bufferViews":[{"buffer":0,"byteOffset":0,"byteLength":432,"target":34962},{"buffer":0,"byteOffset":432,"byteLength":432,"target":34962},{"buffer":0,"byteOffset":864,"byteLength":72,"target":34963}],"accessors":[{"bufferView":0,"componentType":5126,"count":36,"type":"VEC3","min":[-0.5,0,-0.5],"max":[0.5,1,0.5]},{"bufferView":1,"componentType":5126,"count":36,"type":"VEC3"},{"bufferView":2,"componentType":5123,"count":36,"type":"SCALAR","min":[0],"max":[35]}]}"#.to_vec();
    while json.len()%4!=0 {json.push(b' ');}
    let total=12+8+json.len()+8+bin.len();
    let mut out=Vec::with_capacity(total);
    out.extend_from_slice(b"glTF");out.extend_from_slice(&2u32.to_le_bytes());
    out.extend_from_slice(&(total as u32).to_le_bytes());
    out.extend_from_slice(&(json.len() as u32).to_le_bytes());out.extend_from_slice(b"JSON");out.extend(json);
    out.extend_from_slice(&(bin.len() as u32).to_le_bytes());out.extend_from_slice(b"BIN\0");out.extend(bin);
    out
}
#[cfg(test)]
mod directional_tests {
    use super::*;
    #[test] fn seed_known_vectors() {
        assert_eq!(seed_v1(42,"geometry","cube"),0xcfeebc80688e99ca);
        assert_eq!(seed_v1(42,"material","cube"),0x51ec10f3c1125323);
        assert_eq!(seed_v1(0,"",""),0xd2f57808076b6259);
    }
    #[test] fn glb_container_and_repeatability() {
        let a=directional_glb();assert_eq!(a,directional_glb());
        let u=|i:usize|u32::from_le_bytes(a[i..i+4].try_into().unwrap()) as usize;
        assert_eq!(&a[..4],b"glTF");assert_eq!(u(4),2);assert_eq!(u(8),a.len());
        let j=u(12);assert_eq!(j%4,0);assert_eq!(&a[16..20],b"JSON");
        let b=20+j;assert_eq!(u(b),936);assert_eq!(&a[b+4..b+8],b"BIN\0");assert_eq!(b+8+936,a.len());
    }
    #[test] fn mating_edge_coordinates() {
        let a=cube(1.0).unwrap();
        let b=cube(1.0).unwrap();
        let mut far:Vec<_>=a.vertices.iter().filter(|v|v[2]==0.5).copied().collect();
        let mut near:Vec<_>=b.vertices.iter().filter(|v|v[2]==-0.5).map(|v|[v[0],v[1],v[2]+1.0]).collect();
        let order=|a:&V,b:&V|a[0].total_cmp(&b[0]).then(a[1].total_cmp(&b[1]));
        far.sort_by(order);near.sort_by(order);assert_eq!(far,near);assert_eq!(far.len(),4);
    }
}
