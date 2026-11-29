//! R01 increment A coastal frontage inspection fixture, separate from V0.
use bevy::{app::AppExit, core_pipeline::tonemapping::Tonemapping, mesh::VertexAttributeValues, prelude::*};
use std::collections::{BTreeMap,BTreeSet};
use bevy::camera::ScalingMode;
#[cfg(not(target_arch="wasm32"))]
use bevy::render::view::screenshot::{Screenshot,ScreenshotCaptured};

#[derive(Clone,Debug)]struct Item {id:String,kind:String,x:f32,z:f32,h:i32,section:String}
#[derive(Clone,Debug)]struct Strip {id:String,a:f32,b:f32}
#[derive(Clone,Debug)]struct Section {id:String,start:f32,end:f32}
#[derive(Clone,Debug)]struct Surface {id:String,x:f32,z:f32,w:f32,d:f32}
#[derive(Resource)]struct Plan {items:Vec<Item>,strips:Vec<Strip>,sections:Vec<Section>,surfaces:Vec<Surface>}
fn plan()->Plan{
 let mut rows=include_str!("plan.tsv").lines();
 assert_eq!(rows.next(),Some("OCP-COASTAL-FRONTAGE-A"));
 let mut items=Vec::new();let mut strips=Vec::new();let mut ids=BTreeSet::new();let mut sections=Vec::new();let mut surfaces=Vec::new();
 for row in rows {let p:Vec<_>=row.split('\t').collect();match p.as_slice(){
  ["strip",id,a,b]=>strips.push(Strip{id:id.to_string(),a:a.parse().unwrap(),b:b.parse().unwrap()}),
  ["section",id,start,end]=>sections.push(Section{id:id.to_string(),start:start.parse().unwrap(),end:end.parse().unwrap()}),
  ["surface",id,x,z,w,d]=>surfaces.push(Surface{id:id.to_string(),x:x.parse().unwrap(),z:z.parse().unwrap(),w:w.parse().unwrap(),d:d.parse().unwrap()}),
  ["asset",id,kind,x,z,h,section]=>{assert!(ids.insert(*id));items.push(Item{id:id.to_string(),kind:kind.to_string(),x:x.parse().unwrap(),z:z.parse().unwrap(),h:h.parse().unwrap(),section:section.to_string()})},
  _=>panic!("invalid plan row"),
 }}
 assert_eq!((items.len(),strips.len(),sections.len(),surfaces.len()),(90,9,3,9));
 Plan{items,strips,sections,surfaces}
}
// Asset local +Z forward. The existing G3 half-turn, followed by
// placement rotation relative to that converted forward (-Z).
fn rotation(h:i32)->Quat{
 let base=Quat::from_rotation_y(std::f32::consts::PI);
 Quat::from_rotation_y((h as f32).to_radians()-std::f32::consts::PI)*base
}
// Independent exact cardinal formula for expected mesh coordinates.
fn expected(p:Vec3,i:&Item)->Vec3{
 let (x,z)=match i.h{0=>(p.x,p.z),90=>(p.z,-p.x),180=>(-p.x,-p.z),270=>(-p.z,p.x),_=>panic!("invalid heading")};
 Vec3::new(i.x+x,p.y,i.z+z)
}
#[derive(Component)]struct Root(usize);
#[derive(Component)]struct ViewCamera;
#[derive(Component)]struct Caption;
#[derive(Resource,Default)]struct State{verified:bool,frames:u32,samples:Vec<f64>,view:u8,reported:bool,capture_requested:bool,capture_done:bool}
#[derive(Resource)]struct Auto(bool);
fn main(){
 #[cfg(not(target_arch="wasm32"))]
 let auto=std::env::args().any(|x|x=="--smoke-exit");
 #[cfg(target_arch="wasm32")]let auto=false;
 #[cfg(target_arch="wasm32")]
 let plugins=DefaultPlugins.set(WindowPlugin{primary_window:Some(Window{canvas:Some("#lab-canvas".into()),fit_canvas_to_parent:true,..default()}),..default()});
 #[cfg(not(target_arch="wasm32"))]
 let plugins=DefaultPlugins.set(WindowPlugin{primary_window:Some(Window{title:"Open City — R01 coastal frontage".into(),..default()}),..default()});
 App::new().add_plugins(plugins).insert_resource(plan()).insert_resource(Auto(auto)).init_resource::<State>()
 .add_systems(Startup,setup).add_systems(Update,(verify,drive).chain()).run();
}
fn setup(mut c:Commands,p:Res<Plan>,server:Res<AssetServer>,mut meshes:ResMut<Assets<Mesh>>,mut mats:ResMut<Assets<StandardMaterial>>){
 c.insert_resource(GlobalAmbientLight{color:Color::srgb(0.86,0.93,1.),brightness:450.,..default()});
 c.insert_resource(ClearColor(Color::srgb(0.56,0.73,0.84)));
 c.spawn((Camera3d::default(),Tonemapping::ReinhardLuminance,ViewCamera,Transform::from_xyz(-165.,170.,-105.).looking_at(Vec3::new(25.,0.,123.),Vec3::Y)));
 c.spawn((DirectionalLight{illuminance:18000.,shadow_maps_enabled:true,..default()},Transform::from_xyz(-30.,45.,-25.).looking_at(Vec3::ZERO,Vec3::Y)));
 c.spawn((Caption,Text::new("R01 A / loading"),TextColor(Color::WHITE),Visibility::Hidden,Node{position_type:PositionType::Absolute,left:px(8),bottom:px(8),padding:UiRect::all(px(6)),..default()},BackgroundColor(Color::srgba(0.04,0.06,0.08,0.88))));
 let mut surface=|name:&str,a:f32,b:f32,z:f32,d:f32,top:f32,color:Color|{
  c.spawn((Name::new(name.to_string()),Mesh3d(meshes.add(Cuboid::new(b-a,0.04,d))),MeshMaterial3d(mats.add(StandardMaterial{base_color:color,perceptual_roughness:0.9,..default()})),Transform::from_xyz((a+b)/2.,top-0.02,z+d/2.)));
 };
 for r in &p.surfaces {
  let (top,color)=match r.id.as_str(){
   "beach"=>(-0.005,Color::srgb(0.82,0.70,0.49)),
   "promenade"=>(-0.005,Color::srgb(0.71,0.63,0.48)),
   "ocean"=>(-0.08,Color::srgb(0.16,0.48,0.64)),
   _=>(-0.005,Color::srgb(0.29,0.32,0.34)),
  };
  surface(&r.id,r.x,r.x+r.w,r.z,r.d,top,color);
 }
 for section in &p.sections{
  let z=section.start;let d=section.end-z;
  surface("ground foundation",78.,112.,z,d,-0.13,Color::srgb(0.62,0.56,0.45));
  for s in &p.strips{
   if s.id.ends_with("-walk"){continue}
   let (top,color)=if s.id=="travel"||s.id.ends_with("-parking"){(0.,Color::srgb(0.23,0.26,0.29))}
    else if s.id.ends_with("-furnishing"){(0.,Color::srgb(0.48,0.56,0.43))}
    else{(0.,Color::srgb(0.71,0.63,0.48))};
   surface(&s.id,s.a,s.b,z,d,top,color);
  }
  surface("commercial parcel base",104.,112.,z,d,-0.005,Color::srgb(0.63,0.58,0.51));
 }
 drop(surface);
 let dash_mesh=meshes.add(Cuboid::new(0.10,0.005,2.0));let dash_mat=mats.add(Color::srgb(0.87,0.72,0.26));
 for section in &p.sections{
  for offset in (2..(section.end-section.start) as i32).step_by(5){
   c.spawn((Mesh3d(dash_mesh.clone()),MeshMaterial3d(dash_mat.clone()),Transform::from_xyz(92.,0.003,section.start+offset as f32)));
  }
 }
 for (index,i) in p.items.iter().enumerate(){
  let path=format!("lab/{0}/{0}.glb",i.kind);
  c.spawn((Name::new(i.id.clone()),Root(index),Visibility::Inherited,WorldAssetRoot(server.load(GltfAssetLabel::Scene(0).from_asset(path))),Transform::from_xyz(i.x,0.,i.z).with_rotation(rotation(i.h))));
 }
 info!("OCP_STREET_REQUESTED instances=90");
}
fn verify(p:Res<Plan>,mut state:ResMut<State>,roots:Query<(Entity,&Root,&GlobalTransform)>,parents:Query<&ChildOf>,instances:Query<(Entity,&Mesh3d,&GlobalTransform)>,meshes:Res<Assets<Mesh>>){
 if state.verified{return;}
 let root_ids:BTreeMap<_,_>=roots.iter().map(|(e,r,_)|(e,r.0)).collect();
 if root_ids.len()!=90{return}
 let mut counts=[0usize;90];let mut tris=[0usize;90];let mut min=[Vec3::splat(f32::INFINITY);90];let mut max=[Vec3::splat(f32::NEG_INFINITY);90];
 let mut full_max=[Vec3::splat(f32::NEG_INFINITY);90];let mut full_min=[Vec3::splat(f32::INFINITY);90];
 for (entity,mesh,t) in &instances{
  let mut e=entity;let index=loop{if let Some(i)=root_ids.get(&e){break Some(*i)}if let Ok(parent)=parents.get(e){e=parent.parent()}else{break None}};
  let Some(i)=index else{continue};let item=&p.items[i];let Some(m)=meshes.get(&mesh.0)else{return};
  let Some(VertexAttributeValues::Float32x3(pos))=m.attribute(Mesh::ATTRIBUTE_POSITION)else{panic!("missing mesh positions")};
  let Some(indices)=m.indices()else{panic!("missing mesh indices")};
  if t.transform_point(Vec3::ZERO).distance(expected(Vec3::ZERO,item))>0.0001{return;}
  for q in pos {let local=Vec3::from_array(*q);let v=t.transform_point(local);
   assert!(v.is_finite()&&v.distance(expected(local,item))<0.0002,"OCP_STREET_FAILED vertex transform {}",item.id);
   full_max[i]=full_max[i].max(v);full_min[i]=full_min[i].min(v);
   if item.kind!="palm"||local.y<=1.2 {min[i]=min[i].min(v);max[i]=max[i].max(v);}
  }
  counts[i]+=1;tris[i]+=indices.len()/3;
 }
 for(i,item)in p.items.iter().enumerate(){
  let (n,t)=match item.kind.as_str(){"sidewalk"=>(2,36),"storefront"=>(40,432),"bench"=>(18,216),"palm"=>(65,19136),"sedan"=>(10,4596),_=>panic!("bad kind")};
  if counts[i]<n{return}assert_eq!((counts[i],tris[i]),(n,t),"OCP_STREET_FAILED primitive totals {}",item.id);
  assert!(min[i].is_finite()&&max[i].is_finite());
  let side=if item.x<92.{"west"}else{"east"};
  let id=format!("{side}-{}",match item.kind.as_str(){"sidewalk"=>"walk","sedan"=>"parking",_=>"furnishing"});
  let(a,b)=if item.kind=="storefront"{(104.,112.)}else{let s=p.strips.iter().find(|s|s.id==id).unwrap();(s.a,s.b)};
  let section=p.sections.iter().find(|s|s.id==item.section).unwrap();
  assert!(min[i].x>=a-0.001&&max[i].x<=b+0.001&&min[i].z>=section.start-0.001&&max[i].z<=section.end+0.001,"OCP_STREET_FAILED footprint {} {:?} {:?}",item.id,min[i],max[i]);
 }
 let mut pairs=0;
 for i in 0..90{for j in i+1..90{pairs+=1;
  let x=max[i].x.min(max[j].x)-min[i].x.max(min[j].x);
  let z=max[i].z.min(max[j].z)-min[i].z.max(min[j].z);
  assert!(x<=0.001||z<=0.001,"OCP_STREET_FAILED footprint overlap {} {}",p.items[i].id,p.items[j].id);
 }}
 let mut seams=0;
 for section in &p.sections{for west in [true,false]{
  let mut a:Vec<_>=p.items.iter().enumerate().filter(|(_,x)|x.section==section.id&&x.kind=="sidewalk"&&(x.x<92.)==west).map(|(i,_)|i).collect();
  a.sort_by(|&i,&j|min[i].z.total_cmp(&min[j].z));
  assert_eq!(a.len(),((section.end-section.start)/6.) as usize);
  assert!((min[a[0]].z-section.start).abs()<0.001&&(max[*a.last().unwrap()].z-section.end).abs()<0.001);
  for w in a.windows(2){assert!((max[w[0]].z-min[w[1]].z).abs()<0.001);seams+=1}
 }}
 assert_eq!((pairs,seams,counts.iter().sum::<usize>()),(4005,42,1584));
 assert_eq!(tris.iter().sum::<usize>(),292992);
 state.verified=true;
 for(i,item)in p.items.iter().enumerate(){info!("OCP_STREET_INSTANCE id={} primitives={} triangles={} min={:?} max={:?} full_min={:?} full_max={:?}",item.id,counts[i],tris[i],min[i],max[i],full_min[i],full_max[i]);}
 info!("OCP_STREET_VERIFIED instances=90 primitives={} triangles=292992 footprint_pairs={} seams={}",counts.iter().sum::<usize>(),pairs,seams);
}
fn drive(mut c:Commands,mut state:ResMut<State>,keys:Res<ButtonInput<KeyCode>>,time:Res<Time<Real>>,auto:Res<Auto>,mut cameras:Query<(&mut Transform,&mut Projection),With<ViewCamera>>,mut labels:Query<(&mut Text,&mut Visibility),With<Caption>>,mut exit:MessageWriter<AppExit>){
 if !state.verified{return}
 state.frames+=1;
 if state.frames>12&&state.samples.len()<60{
  let ms=time.delta_secs_f64()*1000.;assert!(ms.is_finite()&&ms>=0.);state.samples.push(ms);
  if state.samples.len()==60{let mut s=state.samples.clone();s.sort_by(f64::total_cmp);info!("OCP_STREET_TIMING samples=60 median_ms={:.6} p95_ms={:.6} raw_ms={:?}",(s[29]+s[30])/2.,s[56],state.samples);}
 }
 if !state.reported {state.reported=true;info!("OCP_STREET_VIEW overview");}
 let next=if keys.just_pressed(KeyCode::Digit1){Some(0)}else if keys.just_pressed(KeyCode::Digit2){Some(1)}else if keys.just_pressed(KeyCode::Digit3){Some(2)}else{None};
 if let Some(v)=next{state.view=v;if let Ok((mut t,mut projection))=cameras.single_mut(){*projection=if v==2{Projection::Orthographic(OrthographicProjection{scaling_mode:ScalingMode::AutoMin{min_width:220.,min_height:260.},..OrthographicProjection::default_3d()})}else{Projection::Perspective(PerspectiveProjection::default())};*t=match v{1=>Transform::from_xyz(65.,3.2,8.).looking_at(Vec3::new(96.,2.,75.),Vec3::Y),2=>Transform::from_xyz(8.,300.,123.).looking_at(Vec3::new(8.,0.,123.),Vec3::NEG_Z),_=>Transform::from_xyz(-165.,170.,-105.).looking_at(Vec3::new(25.,0.,123.),Vec3::Y)};info!("OCP_STREET_VIEW {}",["overview","street","top"][v as usize]);}}
 if let Ok((mut l,mut vis))=labels.single_mut(){if keys.just_pressed(KeyCode::KeyH){*vis=if *vis==Visibility::Hidden{Visibility::Visible}else{Visibility::Hidden};info!("OCP_STREET_CAPTION visible={}",*vis==Visibility::Visible);}let label=format!("R01 A | {} | 1 Overview / 2 Street / 3 Top / H Help",["Overview","Street","Top"][state.view as usize]);if l.0!=label{**l=label;}}
 #[cfg(not(target_arch="wasm32"))]
 if auto.0&&state.samples.len()==60{
  if let Some(path)=std::env::var_os("OCP_STREET_CAPTURE"){
   if !state.capture_requested{
    state.capture_requested=true;let path=std::path::PathBuf::from(path);
    c.spawn(Screenshot::primary_window()).observe(move |event:On<ScreenshotCaptured>,mut s:ResMut<State>|{
     let img=event.image.clone().try_into_dynamic().expect("screenshot format").to_rgb8();
     let colors:BTreeSet<_>=img.pixels().step_by(8).map(|p|p.0).collect();assert!(colors.len()>32,"blank screenshot");
     img.save(&path).expect("capture write");s.capture_done=true;info!("OCP_STREET_CAPTURE_SAVED");
    });
   }
  }else{state.capture_done=true;}
  if state.capture_done{info!("OCP_STREET_NATIVE_EXIT");exit.write(AppExit::Success);}
 }
 #[cfg(target_arch="wasm32")]let _=(&mut c,&auto,&mut exit,state.capture_requested,state.capture_done);
}
#[cfg(test)]mod tests{
 use super::*;
 #[test]fn cardinal(){for h in [0,90,180,270]{let i=Item{id:"x".into(),kind:"x".into(),x:12.,z:18.,h,section:"V0".into()};for v in [Vec3::ZERO,Vec3::X,Vec3::Y,Vec3::Z]{assert!((rotation(h)*v+Vec3::new(i.x,0.,i.z)).distance(expected(v,&i))<1e-5)}}}
 #[test]fn plan_counts(){let p=plan();assert_eq!(p.items.len(),90);assert_eq!(p.strips.len(),9);assert_eq!(p.sections.len(),3)}
}
