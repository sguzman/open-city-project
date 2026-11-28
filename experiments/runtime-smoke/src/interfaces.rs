//! Static diagnostic interfaces from checksum-verified v1 archives, not physics.
use bevy::{asset::{io::Reader,AssetLoader,LoadContext,LoadState},prelude::*,reflect::TypePath};
use std::collections::{BTreeMap,BTreeSet};
const SOURCE:[(&str,&str,[usize;5]);5]=[
 ("sidewalk","6ce5cefe5a58c50a3489ee2e45a2c5625ab22aa8b12ac11f45bf9568fb8b2df3",[1,0,2,1,18]),
 ("bench","3fd76451c5d590a4d87fd9d1c58662cf02fcf34bc62d05a13a2070477708d08e",[10,0,3,5,120]),
 ("storefront","d2509d42e9aeaf4c8aa9503071e07e892e0222fd61c8652263636fb00d5ef08a",[2,0,5,1,24]),
 ("sedan","9b68175eb7fa6622ef9f9c5e6f4e009372f02a02a7980bf016e31bb5cce49427",[1,4,4,1,60]),
 ("palm","9ac7f5a9902151a5ddb8642d51196ebf412bf96fd0180992925dac76fe62538d",[1,0,64,33,168]),
];
#[derive(Clone,Debug)]struct Frame{id:String,p:Vec3,axes:[Vec3;3],spin:Option<Vec3>}
#[derive(Clone,Debug)]struct Point{id:String,p:Vec3}
#[derive(Clone,Debug)]struct Edge{id:String,clearance:bool,a:Vec3,b:Vec3}
#[derive(Default,Clone,Debug)]struct Interface{frames:Vec<Frame>,points:Vec<Point>,edges:Vec<Edge>}
fn safe(s:&str)->bool{!s.is_empty()&&s.bytes().all(|b|b.is_ascii_alphanumeric()||b"_.-/".contains(&b))}
fn v(s:&[&str])->Result<Vec3,&'static str>{if s.len()!=3{return Err("vector size");}let p=Vec3::new(s[0].parse().map_err(|_|"number")?,s[1].parse().map_err(|_|"number")?,s[2].parse().map_err(|_|"number")?);if !p.is_finite(){return Err("nonfinite");}Ok(p)}
fn near(a:Vec3,b:Vec3)->bool{a.is_finite()&&b.is_finite()&&a.distance(b)<1e-4}
fn valid_basis(a:[Vec3;3])->bool{a.iter().all(|v|v.is_finite()&&(v.length()-1.).abs()<1e-5)&&a[0].dot(a[1]).abs()<1e-5&&a[0].dot(a[2]).abs()<1e-5&&a[1].dot(a[2]).abs()<1e-5&&near(a[0].cross(a[1]),a[2])}
fn parse(s:&str)->Result<Vec<Interface>,&'static str>{
 let mut lines=s.lines();if lines.next()!=Some("OCP-LAB-INTERFACES-V1"){return Err("header");}
 let mut out:Vec<Interface>=Vec::new();
 for line in lines{
 let a:Vec<_>=line.split('\t').collect();
 match a.first().copied(){
 Some("asset") if a.len()==8=>{
 let want=SOURCE.get(out.len()).ok_or("extra asset")?;
 if a[1]!=want.0||a[2]!=want.1||a[3..].iter().zip(want.2).any(|(s,n)|s.parse::<usize>().ok()!=Some(n)){return Err("asset identity/count");}
 out.push(Interface::default());
 }
 Some("frame") if a.len()==14||a.len()==17=>{
 let i=out.last_mut().ok_or("frame before asset")?;if !safe(a[1]){return Err("frame ID");}
 let p=v(&a[2..5])?;let axes=[v(&a[5..8])?,v(&a[8..11])?,v(&a[11..14])?];if !valid_basis(axes){return Err("invalid basis");}
 let spin=if a.len()==17{let x=v(&a[14..17])?;if !near(x,Vec3::X){return Err("spin axis");}Some(x)}else{None};
 i.frames.push(Frame{id:a[1].into(),p,axes,spin});
 }
 Some("point") if a.len()==5=>{let i=out.last_mut().ok_or("point before asset")?;if !safe(a[1]){return Err("point ID");}i.points.push(Point{id:a[1].into(),p:v(&a[2..5])?});}
 Some("line") if a.len()==9=>{
 let i=out.last_mut().ok_or("line before asset")?;if !safe(a[2]){return Err("edge ID");}
 let clearance=match a[1]{"collision"=>false,"clearance"=>true,_=>return Err("edge kind")};
 let (p,q)=(v(&a[3..6])?,v(&a[6..9])?);if p.distance(q)<1e-8{return Err("zero edge");}
 i.edges.push(Edge{id:a[2].into(),clearance,a:p,b:q});
 }
 _=>return Err("unknown row"),
 }
 }
 if out.len()!=5{return Err("missing asset");}
 for (i,a) in out.iter().enumerate(){
 let want=SOURCE[i].2;
 let shapes:BTreeSet<_>=a.edges.iter().map(|e|(e.clearance,e.id.as_str())).collect();
 let ids:BTreeSet<_>=a.frames.iter().map(|f|f.id.as_str()).chain(a.points.iter().map(|p|p.id.as_str())).collect();
 if [shapes.iter().filter(|e|!e.0).count(),shapes.iter().filter(|e|e.0).count(),a.frames.len(),a.points.len(),a.edges.len()]!=want||ids.len()!=a.frames.len()+a.points.len()||a.points.iter().filter(|p|p.id=="pivot"&&p.p==Vec3::ZERO).count()!=1||a.frames.iter().any(|f|f.spin.is_some()!=(i==3)){return Err("record totals/identity");}
 }
 Ok(out)
}
#[derive(Asset,TypePath)]pub struct InterfaceData(Result<Vec<Interface>,&'static str>);
#[derive(Default,TypePath)]pub struct InterfaceLoader;
impl AssetLoader for InterfaceLoader{
 type Asset=InterfaceData;type Settings=();type Error=std::io::Error;
 async fn load(&self,reader:&mut dyn Reader,_:&(),_:&mut LoadContext<'_>)->Result<Self::Asset,Self::Error>{
 let mut b=Vec::new();reader.read_to_end(&mut b).await?;Ok(InterfaceData(std::str::from_utf8(&b).map_err(|_|"invalid UTF8").and_then(parse)))
 }
 fn extensions(&self)->&[&str]{&["ocpiface"]}
}
#[derive(Resource,Default)]pub struct InterfaceState{handle:Option<Handle<InterfaceData>>,pub(crate) ready:bool,records:Vec<Interface>,pub(crate) bounds:Vec<(Vec3,Vec3)>}
pub fn setup(server:Res<AssetServer>,mut state:ResMut<InterfaceState>){state.handle=Some(server.load("lab/interfaces.ocpiface"));}
fn rotate(v:Vec3)->Vec3{Vec3::new(-v.x,v.y,-v.z)}
fn world(i:usize,p:Vec3)->Vec3{crate::lab::placement(i)+rotate(p)}
pub fn verify(lab:Res<crate::lab::LabState>,mut state:ResMut<InterfaceState>,server:Res<AssetServer>,data:Res<Assets<InterfaceData>>,roots:Query<(&Name,&GlobalTransform)>){
 if state.ready||!lab.complete(){return;}
 let Some(h)=state.handle.as_ref()else{return;};
 assert!(!matches!(server.get_load_state(h.id()),Some(LoadState::Failed(_))),"OCP_INTERFACES_FAILED load");
 let Some(a)=data.get(h)else{return;};let records=a.0.as_ref().expect("OCP_INTERFACES_FAILED invalid inventory");
 for(i,a)in records.iter().enumerate(){
 let name=format!("lab/{}",SOURCE[i].0);
 let mut found=roots.iter().filter(|(n,_)|n.as_str()==name.as_str());
 let (_,t)=found.next().expect("OCP_INTERFACES_FAILED missing root");assert!(found.next().is_none());
 assert!(near(t.transform_point(Vec3::ZERO),world(i,Vec3::ZERO)));
 for p in a.points.iter().map(|p|p.p).chain(a.frames.iter().map(|f|f.p)).chain(a.edges.iter().flat_map(|e|[e.a,e.b])){
 assert!(near(t.transform_point(p),world(i,p)),"OCP_INTERFACES_FAILED point transform");
 }
 for f in &a.frames{
 let axes=f.axes.map(rotate);assert!(valid_basis(axes),"OCP_INTERFACES_FAILED world basis");
 for (local,w) in f.axes.into_iter().zip(axes){assert!(near(t.transform_point(local)-t.translation(),w),"OCP_INTERFACES_FAILED axis transform");}
 if let Some(s)=f.spin{assert!(near(rotate(s),Vec3::NEG_X)&&near(t.transform_point(s)-t.translation(),Vec3::NEG_X));}
 }
 info!("OCP_INTERFACES_ASSET_VERIFIED name={} frames={} points={} edges={}",SOURCE[i].0,a.frames.len(),a.points.len(),a.edges.len());
 }
 // Independent asymmetric landmarks detect reflections, zero and double turns.
 assert!(near(world(0,Vec3::new(0.,0.,6.)),Vec3::new(12.,0.,-6.)));
 assert!(near(world(3,Vec3::new(-0.785,0.32,1.39)),Vec3::new(48.785,0.32,-1.39)));
 info!("OCP_INTERFACES_VERIFIED assets=5 collision_shapes=15 clearance_shapes=4 frames=78 points=41 edges=390");
 crate::collision::verify(&box_proxies(records));
 crate::convex_collision::verify(&collision_vertices(&records[0],"continuous-prism"),&collision_vertices(&records[4],"stem"));
 state.records=records.clone();
 state.bounds=records.iter().enumerate().map(|(i,a)|overlay_bounds(i,a)).collect();
 state.ready=true;
}

// Unique local vertices from checksum-verified diagnostic edges.
fn collision_vertices(a:&Interface,id:&str)->Vec<Vec3>{
 let mut vertices=Vec::new();
 for e in a.edges.iter().filter(|e|!e.clearance){
  assert_eq!(e.id,id);
  for p in [e.a,e.b]{if !vertices.contains(&p){vertices.push(p);}}
 }
 vertices
}

// Only exact archived box shapes, excluding clearance and non-box proxies.
fn box_proxies(records:&[Interface])->Vec<crate::collision::BoxProxy>{
 let mut out=Vec::new();
 for (i,a) in records.iter().enumerate().take(4).skip(1){
  let mut groups:BTreeMap<&str,Vec<&Edge>>=BTreeMap::new();
  for e in a.edges.iter().filter(|e|!e.clearance){groups.entry(e.id.as_str()).or_default().push(e);}
  for (id,edges) in groups{
   assert_eq!(edges.len(),12);
   let (mut lo,mut hi)=(Vec3::splat(f32::INFINITY),Vec3::splat(f32::NEG_INFINITY));
   for e in &edges{for p in [world(i,e.a),world(i,e.b)]{lo=lo.min(p);hi=hi.max(p);}}
   assert!(lo.cmplt(hi).all());
   let corner=|p:Vec3|->u8{
    let mut mask=0;
    for k in 0..3{if p[k]==hi[k]{mask|=1<<k;}else{assert_eq!(p[k],lo[k]);}}
    mask
   };
   let mut pairs=BTreeSet::new();
   for e in edges{
    let (a,b)=(corner(world(i,e.a)),corner(world(i,e.b)));
    assert_eq!((a^b).count_ones(),1);
    assert!(pairs.insert((a.min(b),a.max(b))));
   }
   assert_eq!(pairs.len(),12);
   out.push(crate::collision::BoxProxy{asset:i,id:id.into(),min:lo,max:hi});
  }
 }
 out
}

// Unlit diagnostic cuboids, shared unit mesh; no new physics dependency.
// World-coordinate geometry is depth-tested. Isolated mode exposes occluded frames.
#[derive(Component)]pub struct OverlayPart(usize);
#[derive(Resource,Default)]pub struct OverlayState{spawned:bool,last:Option<(usize,u8)>}
fn axis_length(i:usize)->f32{[0.18,0.13,0.30,0.25,0.22][i]}
fn thickness(i:usize)->f32{[0.016,0.008,0.024,0.016,0.04][i]}
fn segments(i:usize,a:&Interface)->Vec<(usize,Vec3,Vec3,f32)>{
 let t=thickness(i);let l=axis_length(i);let mut out=Vec::new();
 for e in &a.edges{out.push((if e.clearance{1}else{0},world(i,e.a),world(i,e.b),t));}
 for f in &a.frames{let p=world(i,f.p);for(k,v)in f.axes.iter().enumerate(){out.push((2+k,p,p+rotate(*v)*l,t*0.85));}
 // Spin is +X in local frame for all four archived wheel anchors.
 if let Some(s)=f.spin{out.push((5,p,p+rotate(s)*(l*1.5),t*0.55));}}
 for p in &a.points{let w=world(i,p.p);let h=l*0.17;for v in [Vec3::X,Vec3::Y,Vec3::Z]{out.push((6,w-v*h,w+v*h,t));}}
 out
}
fn overlay_bounds(i:usize,a:&Interface)->(Vec3,Vec3){
 let mut lo=Vec3::splat(f32::INFINITY);let mut hi=Vec3::splat(f32::NEG_INFINITY);
 for(_,a,b,t)in segments(i,a){lo=lo.min(a.min(b)-Vec3::splat(t));hi=hi.max(a.max(b)+Vec3::splat(t));}
 assert!(lo.is_finite()&&hi.is_finite()&&lo.cmple(hi).all());(lo,hi)
}
pub fn draw(mut commands:Commands,interfaces:Res<InterfaceState>,inspection:Res<crate::inspection::InspectionState>,mut state:ResMut<OverlayState>,mut meshes:ResMut<Assets<Mesh>>,mut materials:ResMut<Assets<StandardMaterial>>,mut parts:Query<(&OverlayPart,&mut Visibility)>){
 if !interfaces.ready{return;}
 if !state.spawned{
 let unit=meshes.add(Cuboid::new(1.,1.,1.));
 let palette=[Color::srgb(0.05,0.9,1.),Color::srgb(1.,0.55,0.06),Color::srgb(1.,0.12,0.12),Color::srgb(0.15,1.,0.15),Color::srgb(0.28,0.45,1.),Color::srgb(1.,0.25,0.75),Color::srgb(1.,1.,0.15)];
 let mats=palette.map(|color|materials.add(StandardMaterial{base_color:color,unlit:true,..default()}));
 let mut total=0;
 for(i,a)in interfaces.records.iter().enumerate(){for(k,p,q,t)in segments(i,a){
 let d=q-p;let n=d.length();assert!(n.is_finite()&&n>0.);
 commands.spawn((OverlayPart(i),Visibility::Hidden,Mesh3d(unit.clone()),MeshMaterial3d(mats[k].clone()),Transform::from_translation((p+q)*0.5).with_rotation(Quat::from_rotation_arc(Vec3::Y,d/n)).with_scale(Vec3::new(t,n,t))));
 total+=1;
 }}
 assert_eq!(total,751,"OCP_OVERLAY_FAILED segment count");
 info!("OCP_OVERLAY_GEOMETRY_READY assets=5 segments={total}");
 state.spawned=true;
 }
 let (selected,mode)=inspection.overlay_selection();
 let mut visible=0;
 for(part,mut v)in &mut parts{let show=mode!=0&&part.0==selected;let target=if show{Visibility::Inherited}else{Visibility::Hidden};if *v!=target{*v=target;}if show{visible+=1;}}
 if mode!=0&&state.last!=Some((selected,mode)){
 assert_eq!(visible,segments(selected,&interfaces.records[selected]).len(),"OCP_OVERLAY_FAILED visible count");
 info!("OCP_OVERLAY_SELECTED asset={} mode={} segments={visible}",SOURCE[selected].0,mode);
 }
 if mode==0&&state.last.is_some_and(|(_,m)|m!=0){info!("OCP_OVERLAY_OFF");}
 state.last=Some((selected,mode));
}
#[cfg(test)]mod tests{
 use super::*;
 #[test]fn invalid_rows(){for x in ["","OCP-LAB-INTERFACES-V1\n","OCP-LAB-INTERFACES-V1\npoint\tpivot\t0\t0\t0","OCP-LAB-INTERFACES-V1\nasset\tsidewalk\tbad\t1\t0\t2\t1\t18"]{assert!(parse(x).is_err());}assert!(v(&["NaN","0","0"]).is_err());assert!(!valid_basis([Vec3::NEG_X,Vec3::Y,Vec3::Z]));assert!(!valid_basis([Vec3::X,Vec3::X,Vec3::Z]));}
 #[test]fn one_turn(){assert_eq!(rotate(Vec3::new(1.,2.,3.)),Vec3::new(-1.,2.,-3.));assert_eq!(world(2,Vec3::new(1.,2.,3.)),Vec3::new(35.,2.,-3.));assert!(valid_basis([Vec3::NEG_X,Vec3::Y,Vec3::NEG_Z]));}
}
