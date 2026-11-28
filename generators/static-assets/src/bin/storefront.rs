use ocp_static_assets::storefront::{build,glb,streams};
use std::{env,fs,path::PathBuf};
fn main()->Result<(),Box<dyn std::error::Error>>{
 let a:Vec<_>=env::args().skip(1).collect();if a.len()!=24{return Err("usage: storefront NEW_OUT ROOT_SEED 22 ordered numeric fields".into());}
 let out=PathBuf::from(&a[0]);let root:u64=a[1].parse()?;let values:Vec<f64>=a[2..].iter().map(|x|x.parse()).collect::<Result<_,_>>()?;
 let p:[f64;22]=values.try_into().map_err(|_|"wrong parameter count")?;let b=build(p)?;let(bytes,nv,np)=glb(&b,root)?;let s=streams(root);
 let components=b.iter().map(|x|x.json()).collect::<Vec<_>>().join(",");
 let frames=[("threshold",[0.,0.,0.]),("sign",[0.,3.375,0.]),("roof",[0.,3.75,-4.]),("edge/negative-x",[-3.,0.,0.]),("edge/positive-x",[3.,0.,0.])].iter().map(|(id,pos)|format!(r#"{{"id":"{id}","position":{pos:?},"quaternion_xyzw":[0,0,0,1]}}"#)).collect::<Vec<_>>().join(",");
 let report=format!(r#"{{"type_id":"A08.commercial.01","variant":"nominal-closed","generator_version":"storefront-v1","seed_stream_version":"OCP-SEED-V1","root_seed":"{root}","seeds":{{"geometry":"{}","materials":"{}","wear":"{}"}},"units":"m","coordinate_convention":"right-handed +Y up +Z front -X right","pivot_kind":"frontage-ground","pivot":[0,0,0],"bounds":{{"min":[-3,-0.12,-8],"max":[3,4.2,0]}},"logical_vertices":280,"logical_triangles":432,"render_vertices":{nv},"render_triangles":432,"primitives":{np},"material_roles":["opaque_wall","roof","trim","glazing","door","base_panel","sign_backing"],"components":[{components}],"collision":{{"kind":"closed-exterior-proxy","boxes":[{{"id":"shell","min":[-3,0,-8],"max":[3,4.2,0]}},{{"id":"foundation","min":[-3,-0.12,-8],"max":[3,0,0]}}]}},"attachments":[{frames}],"lod":0,"interior_access":false,"validation":"candidate-unaccepted"}}"#,s[0],s[1],s[2]);
 fs::create_dir(&out)?;fs::write(out.join("storefront.glb"),bytes)?;fs::write(out.join("geometry.json"),report+"\n")?;Ok(())
}
