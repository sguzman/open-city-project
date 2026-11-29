//! R01 bounded static integration fixture; not the production map.
use bevy::{app::AppExit,asset::{io::Reader,AssetLoader,LoadContext,LoadState},core_pipeline::tonemapping::Tonemapping,gltf::{Gltf,GltfMesh},mesh::VertexAttributeValues,prelude::*,reflect::TypePath};
use std::collections::BTreeMap;
const TYPES:[(&str,usize,usize);5]=[("sidewalk",2,36),("bench",18,216),("storefront",40,432),("sedan",10,4596),("palm",65,19136)];
#[derive(Clone)]
struct Instance{id:String,kind:usize,x:f32,z:f32,heading:u16}
#[derive(Clone)]
struct Strip{id:String,lo:f32,hi:f32}
#[derive(Asset,TypePath)]
struct Plan{strips:Vec<Strip>,instances:Vec<Instance>}
fn parse(s:&str)->Result<Plan,&'static str>{
 let mut lines=s.lines();if lines.next()!=Some("OCP-STREET-BLOCK-V0"){return Err("header")}
 let mut p=Plan{strips:vec![],instances:vec![]};
 let f=|s:&str|s.parse::<f32>().ok().filter(|n|n.is_finite()).ok_or("coordinate");
 for l in lines{let a:Vec<_>=l.split('\t').collect();match a.as_slice(){
  ["strip",id,lo,hi]=>p.strips.push(Strip{id:id.to_string(),lo:f(lo)?,hi:f(hi)?}),
  ["asset",id,kind,x,z,h]=>{let kind=TYPES.iter().position(|t|t.0==*kind).ok_or("asset")?;let heading=h.parse::<u16>().map_err(|_|"heading")?;if ![0,90,180,270].contains(&heading)||p.instances.iter().any(|i|i.id==*id){return Err("instance identity")}p.instances.push(Instance{id:id.to_string(),kind,x:f(x)?,z:f(z)?,heading});}
  _=>return Err("row")
 }}
 if p.strips.len()!=9||p.instances.len()!=30{return Err("counts")}
 let mut counts=[0;5];for i in &p.instances{counts[i.kind]+=1;if !(0.0..=34.0).contains(&i.x)||!(0.0..=48.0).contains(&i.z){return Err("position")}}
 if counts!=[16,2,4,4,4]{return Err("type counts")}
 for (j,s) in p.strips.iter().enumerate(){if s.lo>=s.hi||j>0&&(p.strips[j-1].hi-s.lo).abs()>1e-4{return Err("strip geometry")}}
 if p.strips[0].lo.abs()>1e-4||(p.strips[8].hi-26.0).abs()>1e-4{return Err("strip extent")}
 Ok(p)
}
#[derive(Default,TypePath)]
struct PlanLoader;
impl AssetLoader for PlanLoader{
 type Asset=Plan;type Settings=();type Error=std::io::Error;
 async fn load(&self,r:&mut dyn Reader,_:&(),_:&mut LoadContext<'_>)->Result<Plan,Self::Error>{let mut b=vec![];r.read_to_end(&mut b).await?;let bad=|e:&str|std::io::Error::new(std::io::ErrorKind::InvalidData,e.to_owned());parse(std::str::from_utf8(&b).map_err(|_|bad("utf8"))?).map_err(bad)}
 fn extensions(&self)->&[&str]{&["ocpstreet"]}
}
#[derive(Resource,Default)]
struct State{plan:Option<Handle<Plan>>,gltfs:Vec<Handle<Gltf>>,placed:bool,verified:bool,frames:u32,samples:Vec<f64>,auto_exit:bool}
#[derive(Component)]
struct StreetCamera;
fn transform(i:&Instance)->Transform{
 // World +X east, +Z south. Baseline import half-turn, then placement
 // yaw heading-PI cancels that basis conversion exactly once.
 let basis=Quat::from_rotation_y(std::f32::consts::PI);
 let placement=Quat::from_rotation_y((i.heading as f32).to_radians()-std::f32::consts::PI);
 Transform::from_xyz(i.x,0.,i.z).with_rotation(placement*basis)
}
fn main(){
 #[cfg(not(target_arch="wasm32"))] let auto_exit=std::env::args().any(|a|a=="--smoke-exit");
 #[cfg(target_arch="wasm32")] let auto_exit=false;
 #[cfg(target_arch="wasm32")] let plugins=DefaultPlugins.set(WindowPlugin{primary_window:Some(Window{canvas:Some("#lab-canvas".into()),fit_canvas_to_parent:true,..default()}),..default()});
 #[cfg(not(target_arch="wasm32"))] let plugins=DefaultPlugins;
 App::new().add_plugins(plugins).insert_resource(State{auto_exit,..default()}).init_asset::<Plan>().init_asset_loader::<PlanLoader>().add_systems(Startup,setup).add_systems(Update,(assemble,verify,inspect,measure).chain()).run();
}
fn setup(mut c:Commands,s:Res<AssetServer>,mut state:ResMut<State>){
 state.plan=Some(s.load("street.ocpstreet"));
 state.gltfs=TYPES.iter().map(|t|s.load(format!("lab/{0}/{0}.glb",t.0))).collect();
 c.spawn((StreetCamera,Camera3d::default(),Tonemapping::ReinhardLuminance,Transform::from_xyz(-35.,42.,72.).looking_at(Vec3::new(17.,5.,24.),Vec3::Y)));
 c.spawn((DirectionalLight{illuminance:16000.,shadows_enabled:true,..default()},Transform::from_xyz(-12.,30.,20.).looking_at(Vec3::ZERO,Vec3::Y)));
 info!("OCP_STREET_PLAN_REQUESTED");
}
fn band(c:&mut Commands,mesh:&mut Assets<Mesh>,m:&mut Assets<StandardMaterial>,lo:f32,hi:f32,y:f32,color:Color){
 c.spawn((Mesh3d(mesh.add(Plane3d::default().mesh().size(hi-lo,48.))),MeshMaterial3d(m.add(color)),Transform::from_xyz((lo+hi)*0.5,y,24.)));
}
fn assemble(mut c:Commands,s:Res<AssetServer>,mut state:ResMut<State>,plans:Res<Assets<Plan>>,mut meshes:ResMut<Assets<Mesh>>,mut materials:ResMut<Assets<StandardMaterial>>){
 if state.placed{return}
 let h=state.plan.as_ref().unwrap();assert!(!matches!(s.get_load_state(h.id()),Some(LoadState::Failed(_))),"OCP_STREET_PLAN_FAILED");
 let Some(p)=plans.get(h)else{return};
 for strip in &p.strips{
  let color=match strip.id.as_str(){"travel"=>Color::srgb(.20,.23,.26),"west-parking"|"east-parking"=>Color::srgb(.28,.30,.32),"west-furnishing"|"east-furnishing"=>Color::srgb(.43,.53,.34),"west-walk"|"east-walk"=>Color::srgb(.55,.55,.51),_=>Color::srgb(.72,.65,.50)};
  // Keep road/ground below the lowest sidewalk top; no z-fighting.
  let y=if strip.id.ends_with("-walk"){-.12}else{-.015};
  band(&mut c,&mut meshes,&mut materials,strip.lo,strip.hi,y,color);
 }
 band(&mut c,&mut meshes,&mut materials,26.,34.,-.015,Color::srgb(.64,.57,.48));
 let stripe=meshes.add(Cuboid::new(.10,.004,2.));let mat=materials.add(Color::srgb(.82,.68,.29));
 for z in (2..48).step_by(4){c.spawn((Mesh3d(stripe.clone()),MeshMaterial3d(mat.clone()),Transform::from_xyz(14.,-.01,z as f32)));}
 for i in &p.instances{
  let name=TYPES[i.kind].0;
  c.spawn((Name::new(i.id.clone()),Visibility::Inherited,WorldAssetRoot(s.load(GltfAssetLabel::Scene(0).from_asset(format!("lab/{name}/{name}.glb")))),transform(i)));
 }
 state.placed=true;info!("OCP_STREET_ROOTS_CREATED count=30");
}
fn near(a:Vec3,b:Vec3)->bool{a.is_finite()&&b.is_finite()&&a.distance(b)<.001}
fn verify(mut state:ResMut<State>,plans:Res<Assets<Plan>>,s:Res<AssetServer>,gltfs:Res<Assets<Gltf>>,gm:Res<Assets<GltfMesh>>,meshes:Res<Assets<Mesh>>,q:Query<(&Mesh3d,&GlobalTransform)>){
 if state.verified||!state.placed{return}
 let p=plans.get(state.plan.as_ref().unwrap()).unwrap();
 let mut expected=BTreeMap::new();
 for (k,h) in state.gltfs.iter().enumerate(){
  assert!(!matches!(s.get_load_state(h.id()),Some(LoadState::Failed(_))),"OCP_STREET_GLB_FAILED");
  let Some(g)=gltfs.get(h)else{return};let mut ids=vec![];
  for mh in &g.meshes{let Some(m)=gm.get(mh)else{return};for prim in &m.primitives{ids.push(prim.mesh.id());}}
  assert_eq!(ids.len(),TYPES[k].1);assert_eq!(ids.iter().collect::<std::collections::BTreeSet<_>>().len(),ids.len());
  expected.insert(k,ids);
 }
 let mut triangles=0;let mut primitives=0;let mut bounds=Vec::new();
 for i in &p.instances{
  let t=transform(i);let mut lo=Vec3::splat(f32::INFINITY);let mut hi=Vec3::splat(f32::NEG_INFINITY);
  let mut itri=0;
  for id in &expected[&i.kind]{
   let Some(mesh)=meshes.get(*id)else{return};let Some(VertexAttributeValues::Float32x3(pos))=mesh.attribute(Mesh::ATTRIBUTE_POSITION)else{panic!("positions")};
   let found:Vec<_>=q.iter().filter(|(m,g)|m.0.id()==*id&&near(g.translation(),t.translation)).collect();
   if found.is_empty(){return}assert_eq!(found.len(),1,"duplicate mesh instance");
   let g=found[0].1;
   for axis in [Vec3::X,Vec3::Y,Vec3::Z]{assert!(near(g.transform_point(axis),t.transform_point(axis)),"OCP_STREET_TRANSFORM_FAILED {}",i.id);}
   for v in pos{let local=Vec3::from_array(*v);let a=g.transform_point(local);let b=t.transform_point(local);assert!(near(a,b),"OCP_STREET_VERTEX_FAILED");lo=lo.min(a);hi=hi.max(a);}
   itri+=mesh.indices().expect("indices").len()/3;primitives+=1;
  }
  assert_eq!(itri,TYPES[i.kind].2);triangles+=itri;
  if i.kind!=4 {assert!(lo.x>=-.001&&hi.x<=34.001&&lo.z>=-.001&&hi.z<=48.001,"OCP_STREET_BOUNDS_FAILED {}",i.id);}
  bounds.push((i.id.clone(),lo,hi));
 }
 assert_eq!(triangles,97664);
 for (id,lo,hi) in bounds{info!("OCP_STREET_INSTANCE id={id} min={lo:?} max={hi:?}");}
 info!("OCP_STREET_GEOMETRY_VERIFIED instances=30 primitives={primitives} triangles={triangles}");
 state.verified=true;
}
fn inspect(keys:Res<ButtonInput<KeyCode>>,mut cameras:Query<&mut Transform,With<StreetCamera>>){
 for mut t in &mut cameras{
  if keys.just_pressed(KeyCode::Digit1){*t=Transform::from_xyz(-35.,42.,72.).looking_at(Vec3::new(17.,5.,24.),Vec3::Y);info!("OCP_STREET_VIEW overview");}
  if keys.just_pressed(KeyCode::Digit2){*t=Transform::from_xyz(14.,1.7,45.).looking_at(Vec3::new(17.,3.,12.),Vec3::Y);info!("OCP_STREET_VIEW street");}
  if keys.just_pressed(KeyCode::Digit3){*t=Transform::from_xyz(17.,72.,24.).looking_at(Vec3::new(17.,0.,24.),Vec3::NEG_Z);info!("OCP_STREET_VIEW top");}
 }
}
fn measure(mut state:ResMut<State>,time:Res<Time<Real>>,w:Query<&Window>,mut exit:MessageWriter<AppExit>){
 if !state.verified||state.frames>=72{return}state.frames+=1;if state.frames<=12{return}
 state.samples.push(time.delta_secs_f64()*1000.);
 if state.samples.len()==60{
  let mut sorted=state.samples.clone();sorted.sort_by(f64::total_cmp);
  let size=w.iter().next().map(|w|(w.physical_width(),w.physical_height())).unwrap_or_default();
  info!("OCP_STREET_MEASURED samples=60 physical={}x{} median_ms={:.6} p95_ms={:.6} raw_ms={:?}",size.0,size.1,(sorted[29]+sorted[30])*.5,sorted[56],state.samples);
  if state.auto_exit{exit.write(AppExit::Success);}
 }
}
