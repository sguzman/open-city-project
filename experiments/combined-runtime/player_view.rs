//! First opt-in player and follow camera on the verified sidewalk.
use super::*;
use bevy::window::PrimaryWindow;
use bevy::input::gamepad::{Gamepad,GamepadAxis};
use crate::player::{Player,Input,ID,stick_axis,movement_axes};
const DEFAULT_PITCH:f32=0.523;
const MOUSE_RAD_PER_PIXEL:f32=0.006;
// On web, accept only canvas drag deltas supplied by the trusted DOM
// adapter. Do not depend on two consecutive Winit cursor snapshots.
#[cfg(target_arch="wasm32")]
thread_local!{static WEB_ORBIT:std::cell::Cell<Vec2>=const{std::cell::Cell::new(Vec2::ZERO)};}
#[cfg(target_arch="wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen]
pub fn player_mouse_drag(dx:f32,dy:f32){
 let d=Vec2::new(dx,dy);
 if d.is_finite(){WEB_ORBIT.with(|v|v.set((v.get()+d).clamp(Vec2::splat(-100.),Vec2::splat(100.))));}
}
#[cfg(target_arch="wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen]
pub fn player_mouse_clear(){WEB_ORBIT.with(|v|v.set(Vec2::ZERO));}
fn apply_mouse(yaw:f32,pitch:f32,delta:Vec2)->(f32,f32){
 if !delta.is_finite(){return (yaw,pitch)}
 let d=delta.clamp(Vec2::splat(-100.),Vec2::splat(100.));
 ((yaw-d.x*MOUSE_RAD_PER_PIXEL).rem_euclid(std::f32::consts::TAU),(pitch+d.y*MOUSE_RAD_PER_PIXEL).clamp(0.15,1.1))
}
#[derive(Component)]pub(super) struct PlayerRoot;
#[derive(Resource,Default)]pub(super) struct PlayerDisplay{
 player:Option<Player>,previous:Option<Player>,follow:bool,lag:f64,yaw:f32,pitch:f32,reported:bool,mouse_prev:Option<Vec2>,mouse_reported:bool,input_observed:Option<(bool,i16,i16)>
}
fn orbit_offset(yaw:f32,pitch:f32)->Vec3{
 let d=5.2;Vec3::new(yaw.sin()*pitch.cos()*d,pitch.sin()*d,yaw.cos()*pitch.cos()*d)
}
fn position(p:Player)->Vec3{Vec3::new(p.x as f32/1000.,0.8885,(p.y-66000) as f32/1000.)}
pub(super) fn update(
 mut commands:Commands,living:Res<living::LivingDisplay>,mut display:ResMut<PlayerDisplay>,mut state:ResMut<State>,
 keys:Res<ButtonInput<KeyCode>>,mouse:Res<ButtonInput<MouseButton>>,gamepads:Query<(Entity,&Gamepad)>,time:Res<Time<Real>>,windows:Query<&Window,With<PrimaryWindow>>,
 mut meshes:ResMut<Assets<Mesh>>,mut materials:ResMut<Assets<StandardMaterial>>,
 mut players:Query<&mut Transform,(With<PlayerRoot>,Without<ViewCamera>)>,
 mut cameras:Query<(&mut Transform,&mut Projection),(With<ViewCamera>,Without<PlayerRoot>)>,
 mut exit:MessageWriter<AppExit>
){
 #[cfg(target_arch="wasm32")]
 let web_delta=WEB_ORBIT.with(|v|v.replace(Vec2::ZERO));
 if !state.verified||!living.active(){return}
 if display.player.is_none(){
  if !(living.ci||keys.just_pressed(KeyCode::KeyP)){return}
  let p=Player::new();
  commands.spawn((Name::new(ID),PlayerRoot,Mesh3d(meshes.add(Capsule3d::new(0.25,1.25))),MeshMaterial3d(materials.add(Color::srgb(0.94,0.48,0.12))),Transform::from_translation(position(p))));
  display.player=Some(p);display.previous=Some(p);display.follow=true;display.pitch=DEFAULT_PITCH;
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
  let p=Player::new();display.player=Some(p);display.previous=Some(p);display.lag=0.;display.yaw=0.;display.pitch=DEFAULT_PITCH;display.mouse_prev=None;display.mouse_reported=false;display.reported=false;
  info!("OCP_PLAYER_RESET");
 }
 let window=windows.single().ok();
 let focused=window.is_some_and(|w|w.focused);
 let axis=|positive,negative|1000*((keys.pressed(positive) as i16)-(keys.pressed(negative) as i16));
 const ZERO:(i16,i16)=(0,0);
 let pad=gamepads.iter().min_by_key(|(entity,_)|entity.to_bits()).map(|(_,pad)|pad);
 let read=|a:GamepadAxis|pad.map_or(0,|p|stick_axis(p.get(a).unwrap_or(0.)));
 let (east,south)=movement_axes((axis(KeyCode::KeyD,KeyCode::KeyA),axis(KeyCode::KeyS,KeyCode::KeyW)),(read(GamepadAxis::LeftStickX),-read(GamepadAxis::LeftStickY)));
 let look=movement_axes((axis(KeyCode::ArrowRight,KeyCode::ArrowLeft),axis(KeyCode::ArrowUp,KeyCode::ArrowDown)),(read(GamepadAxis::RightStickX),read(GamepadAxis::RightStickY)));
 let (look_x,look_y)=if focused{look}else{ZERO};
 if display.follow{
  let observed=(focused,east,south);
  if display.input_observed!=Some(observed){
   info!("OCP_PLAYER_INPUT focused={} east={} south={}",focused,east,south);
   display.input_observed=Some(observed);
  }
 }else{display.input_observed=None;}
 if display.follow{
  display.lag+=time.delta_secs_f64();
  let dt=time.delta_secs().min(0.05);
  display.yaw+=look_x as f32/1000.*dt*1.5;
  display.pitch=(display.pitch+look_y as f32/1000.*dt*1.2).clamp(0.15,1.1);
  #[cfg(not(target_arch="wasm32"))]
  let delta={
   let cursor=if focused&&(mouse.pressed(MouseButton::Left)||mouse.pressed(MouseButton::Right)){window.and_then(|w|w.cursor_position())}else{None};
   let delta=match(display.mouse_prev,cursor){(Some(prev),Some(cur))=>cur-prev,_=>Vec2::ZERO};
   display.mouse_prev=cursor;delta
  };
  #[cfg(target_arch="wasm32")]
  let delta=if focused{web_delta}else{Vec2::ZERO};
  let before=(display.yaw,display.pitch);
  let (yaw,pitch)=apply_mouse(before.0,before.1,delta);
  display.yaw=yaw;display.pitch=pitch;
  if (yaw,pitch)!=before&&!display.mouse_reported{
   display.mouse_reported=true;
   info!("OCP_PLAYER_MOUSE_ORBIT yaw={:.3} pitch={:.3}",yaw,pitch);
  }
  if delta==Vec2::ZERO{display.mouse_reported=false;}
  display.yaw=display.yaw.rem_euclid(std::f32::consts::TAU);
  let mut steps=0;
  while display.lag>=0.05&&steps<4{
   let mut p=display.player.unwrap();display.previous=Some(p);
   let input=if living.ci{Some(Input{tick:p.tick+1,sequence:p.tick+1,east:0,south:-1000})}else if focused{Some(Input{tick:p.tick+1,sequence:p.tick+1,east,south})}else{None};
   p.step(input).expect("bounded player step");display.player=Some(p);display.lag-=0.05;steps+=1;
  }
 }else{display.mouse_prev=None;display.mouse_reported=false;}
 let p=display.player.unwrap();let prev=display.previous.unwrap();
 let alpha=if display.follow{(display.lag/0.05).clamp(0.,1.) as f32}else{1.};
 let pos=position(prev).lerp(position(p),alpha);
 if let Ok(mut t)=players.single_mut(){*t=Transform::from_translation(pos).with_rotation(rotation(p.heading));}
 if display.follow{
  if let Ok((mut t,mut proj))=cameras.single_mut(){
   *proj=Projection::Perspective(PerspectiveProjection::default());
   let target=pos+Vec3::Y*0.4;
   let offset=orbit_offset(display.yaw,display.pitch);
   *t=Transform::from_translation(target+offset).looking_at(target,Vec3::Y);
   if !display.reported&&(p.y-Player::new().y).abs()>=500{
    display.reported=true;info!("OCP_PLAYER_MOVED tick={} x_mm={} y_mm={} follow=true",p.tick,p.x,p.y);
   }
  }
 }
 if living.ci&&living.motion_verified()&&display.reported{info!("OCP_PLAYER_NATIVE_VERIFIED");exit.write(AppExit::Success);}
}

#[cfg(test)]mod tests{
 use super::*;
 #[test]fn mouse_delta_contract(){
  assert_eq!(apply_mouse(0.,DEFAULT_PITCH,Vec2::new(f32::NAN,1.)),(0.,DEFAULT_PITCH));
  let (y,p)=apply_mouse(1.,DEFAULT_PITCH,Vec2::new(60.,20.));
  assert!((y-0.64).abs()<0.0001&&(p-0.643).abs()<0.0001);
  assert_eq!(apply_mouse(0.,1.,Vec2::new(0.,1000.)).1,1.1);
  assert_eq!(apply_mouse(0.,0.2,Vec2::new(0.,-1000.)).1,0.15);
 }
 #[test]fn orbit_distance_and_elevation(){for yaw in [0.,1.57,3.14,6.28]{for pitch in [0.15,DEFAULT_PITCH,1.1]{let p=orbit_offset(yaw,pitch);assert!(p.is_finite());assert!((p.length()-5.2).abs()<0.0001);assert!(p.y>0.);}}}
}
