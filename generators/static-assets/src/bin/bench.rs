use ocp_static_assets::bench::{build,glb,streams};
use std::{env,fs,path::PathBuf};
fn main()->Result<(),Box<dyn std::error::Error>>{
    let args:Vec<_>=env::args().skip(1).collect();
    if args.len()!=24{return Err("usage: bench NEW_OUT ROOT_SEED 22 ordered numeric fields".into());}
    let out=PathBuf::from(&args[0]);let root:u64=args[1].parse()?;
    let input:Vec<f64>=args[2..].iter().map(|x|x.parse()).collect::<Result<_,_>>()?;
    let p:[f64;22]=input.try_into().map_err(|_|"wrong parameter count")?;
    let b=build(p)?;let data=glb(&b,root)?;let s=streams(root);
    let parts=b.parts.iter().map(|p|p.json()).collect::<Vec<_>>().join(",");
    let proxies=b.proxies.iter().map(|p|p.json()).collect::<Vec<_>>().join(",");
    let anchors=b.anchors.iter().enumerate().map(|(i,p)|format!(r#"{{"id":"seat/anchor/{i}","position":{p:?},"quaternion_xyzw":[0,0,0,1]}}"#)).collect::<Vec<_>>().join(",");
    let report=format!(r#"{{"type_id":"A09.furniture.02","variant":"lower-back","generator_version":"bench-v1","seed_stream_version":"OCP-SEED-V1","root_seed":"{root}","seeds":{{"geometry":"{}","materials":"{}","wear":"{}"}},"units":"m","coordinate_convention":"right-handed +Y up +Z front -X right","pivot_kind":"ground","pivot":[0,0,0],"bounds":{{"min":[-0.85,0,-0.37],"max":[0.85,0.92,0.27]}},"logical_vertices":144,"logical_triangles":216,"render_vertices":432,"render_triangles":216,"material_roles":["timber","coated-metal"],"components":[{parts}],"collision":{{"kind":"ten-box-proxy","boxes":[{proxies}]}},"attachments":[{anchors}],"feet":{:?},"lod":0,"validation":"candidate-unaccepted"}}"#,s[0],s[1],s[2],b.feet);
    fs::create_dir(&out)?;fs::write(out.join("bench.glb"),data)?;fs::write(out.join("geometry.json"),report+"\n")?;Ok(())
}
