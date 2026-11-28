use ocp_static_assets::{Sidewalk,glb,streams,logical,render,volume};
use std::{env,fs,path::PathBuf};
fn main()->Result<(),Box<dyn std::error::Error>>{
    let args:Vec<_>=env::args().skip(1).collect();
    if args.len()!=9{return Err("usage: ocp-static-assets OUT WIDTH LENGTH THICKNESS SLOPE MODULES JOINT_WIDTH JOINT_DEPTH SEED".into());}
    let out=PathBuf::from(&args[0]);
    let p=Sidewalk{width:args[1].parse()?,length:args[2].parse()?,thickness:args[3].parse()?,slope:args[4].parse()?,modules:args[5].parse()?,joint_width:args[6].parse()?,joint_depth:args[7].parse()?};
    let root:u64=args[8].parse()?;
    p.validate()?;
    let (m,s)=logical(p,p.modules)?;
    let r=render(&m,&s)?;
    let (proxy,_)=logical(p,1)?;
    // Same prism shape as one module; stretch along route only for collision.
    let proxy_vertices:Vec<_>=proxy.vertices.iter().map(|v|[v[0],v[1],v[2]*p.modules as f64]).collect();
    let seeds=streams(root);
    let bytes=glb(p,root,seeds[1])?;
    // A new directory is mandatory. Never overwrite a previous artifact.
    fs::create_dir(&out)?;
    fs::write(out.join("sidewalk.glb"),bytes)?;
    let report=format!(r#"{{"type_id":"A09.road.04","variant":"nominal-four-module","generator_version":"sidewalk-v1","seed_stream_version":"OCP-SEED-V1","root_seed":"{root}","seeds":{{"geometry":"{}","materials":"{}","wear":"{}"}},"units":"m","coordinate_convention":"right-handed +Y up +Z route +X downhill","pivot_kind":"route-surface-datum","pivot":[0,0,0],"logical_vertices":{},"logical_triangles":{},"render_vertices":{},"render_triangles":{},"volume_m3":{},"top_normal":{:?},"bounds":{{"min":[{},{},0],"max":[{},{},{}]}},"attachments":[{{"id":"near","position":[0,0,0],"quaternion_xyzw":[0,0,0,1]}},{{"id":"far","position":[0,0,{}],"quaternion_xyzw":[0,0,0,1]}}],"collision":{{"kind":"continuous-prism","vertices":{:?},"triangles":{:?}}},"lod":0,"material_roles":["concrete-top","concrete-support"],"joint_signal":{{"kind":"embedded-base-color","centers_m":[1.5,3.0,4.5],"width_m":0.005,"texel_m":0.0025,"depth_geometry_m":0,"depth_appearance_intent_m":0.002}},"validation":"candidate-unaccepted"}}"#,
        seeds[0],seeds[1],seeds[2],m.vertices.len(),m.triangles.len(),r.positions.len(),r.indices.len()/3,volume(&m),p.top_normal(),
        -p.width/2.0,-p.slope*p.width/2.0-p.thickness,p.width/2.0,p.slope*p.width/2.0,p.total(),p.total(),proxy_vertices,proxy.triangles);
    fs::write(out.join("geometry.json"),report+"\n")?;
    Ok(())
}
