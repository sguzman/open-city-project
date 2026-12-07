//! First opt-in player and follow camera on the verified sidewalk.
use super::*;
use bevy::window::PrimaryWindow;
use crate::player::{Player,Input,ID};
#[derive(Component)]pub(super) struct PlayerRoot;
#[derive(Resource,Default)]pub(super) struct PlayerDisplay{
 player:Option<Player>,previous:Option<Player>,follow:bool,lag:f64,yaw:f32,reported:bool
}
fn position(p:Player)->Vec3{Vec3::new(p.x as f32/1000.,0.8885,(p.y-66000) as f32/1000.)}
pub(super) fn update(
 mut commands:Commands,living:Res<living::LivingDisplay>,mut display:ResMut<PlayerDisplay>,mut state:ResMut<State>,
 keys:Res<ButtonInput<KeyCode>>,time:Res<Time<Real>>,windows:Query<&Window,With<PrimaryWindow>>,
 mut meshes:ResMut<Assets<Mesh>>,mut materials:ResMut<Assets<StandardMaterial>>,
 mut players:Query<&mut Transform,(With<PlayerRoot>,Without<ViewCamera>)>,
 mut cameras:Query<(&mut Transform,&mut Projection),(With<ViewCamera>,Without<PlayerRoot>)>,
 mut exit:MessageWriter<AppExit>
){
 if !state.verified||!living.active(){return}
 if display.player.is_none(){
  if !(living.ci||keys.just_pressed(KeyCode::KeyP)){return}
  let p=Player::new();
  commands.spawn((Name::new(ID),PlayerRoot,Mesh3d(meshes.add(Capsule3d::new(0.25,1.25))),MeshMaterial3d(materials.add(Color::srgb(0.94,0.48,0.12))),Transform::from_translation(position(p))));
  display.player=Some(p);display.previous=Some(p);display.follow=true;
  state.inspection=false;state.view=1;
  info!("OCP_PLAYER_STARTED id={ID}");return
 }
 if keys.just_pressed(KeyCode::KeyP){
  display.follow=!display.follow;
  if display.follow{state.inspection=false;state.view=1;}
  display.lag=0.;display.previous=display.player;
 }
 if [KeyCode::KeyF,KeyCode::Digit1,KeyCode::Digit2,KeyCode::Digit3,KeyCode::Digit7,KeyCode::Digit8,KeyCode::Digit9,KeyCode::KeyB,KeyCode::KeyJ].into_iter().any(|k|keys.just_pressed(k)){display.follow=false;display.lag=0.;display.previous=display.player;}
 if keys.just_pressed(KeyCode::KeyK){
  let p=Player::new();display.player=Some(p);display.previous=Some(p);display.lag=0.;display.yaw=0.;display.reported=false;
  info!("OCP_PLAYER_RESET");
 }
 let focused=windows.single().map(|w|w.focused).unwrap_or(false);
 let axis=|positive,negative|1000*((keys.pressed(positive) as i16)-(keys.pressed(negative) as i16));
 let east=axis(KeyCode::KeyD,KeyCode::KeyA);let south=axis(KeyCode::KeyS,KeyCode::KeyW);
 if display.follow{
  display.lag+=time.delta_secs_f64();
  if focused{display.yaw+=axis(KeyCode::ArrowRight,KeyCode::ArrowLeft) as f32/1000.*time.delta_secs().min(0.05)*1.5;}
  let mut steps=0;
  while display.lag>=0.05&&steps<4{
   let mut p=display.player.unwrap();display.previous=Some(p);
   let input=if living.ci{Some(Input{tick:p.tick+1,sequence:p.tick+1,east:0,south:-1000})}else if focused{Some(Input{tick:p.tick+1,sequence:p.tick+1,east,south})}else{None};
   p.step(input).expect("bounded player step");display.player=Some(p);display.lag-=0.05;steps+=1;
  }
 }
 let p=display.player.unwrap();let prev=display.previous.unwrap();
 let alpha=if display.follow{(display.lag/0.05).clamp(0.,1.) as f32}else{1.};
 let pos=position(prev).lerp(position(p),alpha);
 if let Ok(mut t)=players.single_mut(){*t=Transform::from_translation(pos).with_rotation(rotation(p.heading));}
 if display.follow{
  if let Ok((mut t,mut proj))=cameras.single_mut(){
   *proj=Projection::Perspective(PerspectiveProjection::default());
   let target=pos+Vec3::Y*0.4;
   let offset=Vec3::new(display.yaw.sin()*4.5,2.6,display.yaw.cos()*4.5);
   *t=Transform::from_translation(target+offset).looking_at(target,Vec3::Y);
   if !display.reported&&(p.y-Player::new().y).abs()>=500{
    display.reported=true;info!("OCP_PLAYER_MOVED tick={} x_mm={} y_mm={} follow=true",p.tick,p.x,p.y);
   }
  }
 }
 if living.ci&&living.motion_verified()&&display.reported{info!("OCP_PLAYER_NATIVE_VERIFIED");exit.write(AppExit::Success);}
}
