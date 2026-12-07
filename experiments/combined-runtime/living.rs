//! Opt-in presentation of the bounded, shared Mixed simulation.
use super::*;
use crate::navigation::{LiveScene,SceneFrame,ActorPose,runtime_xz_mm};
#[derive(Component)]pub(super) struct LivingActor(usize);
#[derive(Resource,Default)]pub(super) struct LivingDisplay{
 scene:Option<LiveScene>,previous:Option<SceneFrame>,lag:f64,reported:bool,overloaded:bool,pub(super) ci:bool
}
impl LivingDisplay{pub(super) fn active(&self)->bool{self.scene.is_some()} pub(super) fn motion_verified(&self)->bool{self.reported}}
fn pose(p:ActorPose)->Vec3{
 let (x,z)=runtime_xz_mm(p);
 // Sidewalk manifest top = .0135m; keep pedestrian soles above the
 // sidewalk throughout the flat crossing (<=18.5mm presentation offset).
 Vec3::new(x as f32/1000.,if p.id.contains("/ped/"){0.0135+0.875}else{0.},z as f32/1000.)
}
fn presentation(a:ActorPose,b:ActorPose,alpha:f32)->Transform{
 Transform::from_translation(pose(a).lerp(pose(b),alpha)).with_rotation(rotation(b.heading_deg))
}
pub(super) fn update(
 mut commands:Commands,mut living:ResMut<LivingDisplay>,state:Res<State>,
 keys:Res<ButtonInput<KeyCode>>,time:Res<Time<Real>>,server:Res<AssetServer>,
 mut meshes:ResMut<Assets<Mesh>>,mut materials:ResMut<Assets<StandardMaterial>>,
 mut actors:Query<(&LivingActor,&mut Transform),Without<ViewCamera>>,
 mut cameras:Query<(&mut Transform,&mut Projection),(With<ViewCamera>,Without<LivingActor>)>
){
 if !state.verified{return}
 if living.scene.is_none(){
  if !(living.ci||keys.just_pressed(KeyCode::KeyL)){return}
  let scene=LiveScene::new(1);let frame=scene.frame();
  for (i,p) in frame.actors.into_iter().enumerate(){
   let mut e=commands.spawn((Name::new(p.id),LivingActor(i),presentation(p,p,0.),Visibility::Inherited));
   if i==0{
    e.insert((Mesh3d(meshes.add(Capsule3d::new(0.25,1.25))),MeshMaterial3d(materials.add(Color::srgb(0.16,0.65,0.84)))));
   }else{
    e.insert(WorldAssetRoot(server.load(GltfAssetLabel::Scene(0).from_asset("lab/sedan/sedan.glb"))));
   }
  }
  living.previous=Some(frame);living.scene=Some(scene);
  if let Ok((mut t,mut projection))=cameras.single_mut(){
   *projection=Projection::Perspective(PerspectiveProjection::default());
   *t=Transform::from_xyz(74.,14.,47.).looking_at(Vec3::new(92.,0.8,84.),Vec3::Y);
  }
  info!("OCP_LIVING_STARTED seed=1 actors=2 hz=20");return
 }
 if keys.just_pressed(KeyCode::KeyK){
  let scene=LiveScene::new(1);living.previous=Some(scene.frame());living.scene=Some(scene);
  living.lag=0.;living.reported=false;living.overloaded=false;
  info!("OCP_LIVING_RESET seed=1");
 }else{
  living.lag+=time.delta_secs_f64();
 }
 let mut steps=0;
 while living.lag>=0.05&&steps<4{
  let scene=living.scene.as_mut().unwrap();
  let previous=scene.frame();
  if previous.complete{living.lag=0.;living.previous=Some(previous);break}
  scene.step().expect("authoritative living step");
  living.previous=Some(previous);living.lag-=0.05;steps+=1;
 }
 let overload=living.lag>=0.05;
 if overload&&!living.overloaded{warn!("OCP_LIVING_BACKLOG retained_ticks={}",(living.lag/0.05).floor());}
 living.overloaded=overload;
 let current=living.scene.as_ref().unwrap().frame();
 let previous=living.previous.unwrap();
 let alpha=(living.lag/0.05).clamp(0.,1.) as f32;
 let mut count=0;
 for (actor,mut t) in &mut actors{
  *t=presentation(previous.actors[actor.0],current.actors[actor.0],alpha);
  assert!(t.translation.is_finite());count+=1;
 }
 if count==2&&current.tick>=40&&!living.reported{
  living.reported=true;
  assert!(current.actors[0].y_mm>134000&&current.actors[1].y_mm>94000);
  info!("OCP_LIVING_TRANSFORMS tick={} actors={} ped_y_mm={} car_y_mm={}",current.tick,count,current.actors[0].y_mm,current.actors[1].y_mm);
 }
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn presentation_mapping(){
  let frame=LiveScene::new(1).frame();
  let p=frame.actors[0];let c=frame.actors[1];
  assert!((pose(p)-Vec3::new(83.7,0.8885,68.)).length()<0.0001);
  assert!((pose(c)-Vec3::new(90.25,0.,28.)).length()<0.0001);
  let mut q=p;q.y_mm+=1000;
  assert!((presentation(p,q,0.5).translation.z-68.5).abs()<0.0001);
 }
}
