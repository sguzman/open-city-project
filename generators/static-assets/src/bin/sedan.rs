use ocp_static_assets::sedan::{body,wheels,export,streams};
use std::{env,fs,path::PathBuf};
fn main()->Result<(),Box<dyn std::error::Error>>{
 let a:Vec<_>=env::args().skip(1).collect();if a.len()!=55{return Err("usage: sedan NEW_OUT ROOT_SEED 18 dimensions 35 station fields".into());}
 let out=PathBuf::from(&a[0]);let root:u64=a[1].parse()?;let values:Vec<f64>=a[2..].iter().map(|x|x.parse()).collect::<Result<_,_>>()?;
 let dim:[f64;18]=values[..18].try_into()?;let stations:[[f64;5];7]=std::array::from_fn(|i|values[18+i*5..23+i*5].try_into().unwrap());
 let b=body(dim,stations)?;let w=wheels(dim)?;let(bytes,nv,np)=export(&b,&w,root)?;let s=streams(root);
 let frames=w.iter().map(|x|format!(r#"{{"id":"{}","position":{:?},"quaternion_xyzw":[0,0,0,1],"spin_axis":[1,0,0]}}"#,x.id,x.center)).collect::<Vec<_>>().join(",");
 let cutouts=b.clearance.iter().map(|c|format!(r#"{{"min":{:?},"max":{:?}}}"#,c.min,c.max)).collect::<Vec<_>>().join(",");
 let keys=b.boundary_keys.iter().map(|k|format!(r#"{{"support":{:?},"active":{:?}}}"#,k.support,k.active)).collect::<Vec<_>>().join(",");
 let report=format!(r#"{{"type_id":"A02.car.01","variant":"nominal-rectangular","generator_version":"sedan-v1","seed_stream_version":"OCP-SEED-V1","root_seed":"{root}","seeds":{{"geometry":"{}","materials":"{}","wear":"{}"}},"units":"m","coordinate_convention":"right-handed +Y up +Z front -X right","pivot_kind":"ground-axle-midpoint","pivot":[0,0,0],"bounds":{{"min":[-0.91,0,-2.47],"max":[0.91,1.43,2.33]}},"logical_vertices":2308,"logical_triangles":4596,"render_vertices":{nv},"render_triangles":4596,"primitives":{np},"material_roles":["body-paint","wheelhouse","rubber","rim-metal"],"body":{{"logical_vertices":764,"triangles":1524,"role_triangles":[1112,412],"fragments":{},"canonical_vertices":{},"observations":{},"max_scatter_m":{},"max_residual_m":{},"volumes_m3":{{"input":{},"retained":{},"removed":{}}},"boundary_keys":[{keys}]}},"wheels":{{"assemblies":4,"tire_vertices":288,"tire_triangles":576,"rim_vertices":98,"rim_triangles":192,"segments":48}},"clearance_boxes":[{cutouts}],"collision":{{"kind":"stationary-exterior-envelope","boxes":[{{"id":"vehicle","min":[-0.91,0,-2.47],"max":[0.91,1.43,2.33]}}]}},"attachments":[{frames}],"lod":0,"validation":"candidate-unaccepted"}}"#,s[0],s[1],s[2],b.fragments,b.canonical_vertices,b.observations,b.max_scatter,b.max_residual,b.input_volume,b.retained_volume,b.removed_volume);
 fs::create_dir(&out)?;fs::write(out.join("sedan.glb"),bytes)?;fs::write(out.join("geometry.json"),report+"\n")?;Ok(())
}
