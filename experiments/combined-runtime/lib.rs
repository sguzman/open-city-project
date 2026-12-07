//! R01 combined graphics/audio diagnostic fixture; preserves all earlier baselines.
use bevy::audio::{AudioPlayer,AudioSink,PlaybackSettings,Volume};
use bevy::{app::AppExit, core_pipeline::tonemapping::Tonemapping, mesh::VertexAttributeValues, prelude::*};
use std::collections::{BTreeMap,BTreeSet};
#[allow(dead_code)] mod geometry;
#[allow(dead_code)] mod navigation;
#[allow(dead_code)] mod vehicle;
mod seed;
use seed::draw;
mod living;
mod player;
mod player_view;
use bevy::camera::ScalingMode;
use bevy::pbr::{DistanceFog,FogFalloff};
use bevy::light::NotShadowCaster;
#[cfg(not(target_arch="wasm32"))]
use bevy::render::view::screenshot::{Screenshot,ScreenshotCaptured};

#[derive(Clone,Debug)]struct Item {id:String,kind:String,x:f32,z:f32,h:i32,section:String}
#[derive(Clone,Debug)]struct Strip {id:String,a:f32,b:f32}
#[derive(Clone,Debug)]struct Section {id:String,start:f32,end:f32}
#[derive(Clone,Debug)]struct Surface {id:String,x:f32,z:f32,w:f32,d:f32}
#[derive(Clone,Debug)]struct BoxSpec {id:String,kind:String,x:f32,z:f32,w:f32,d:f32,h:f32}
#[derive(Component)]struct DistrictBox(usize);
#[derive(Clone,Debug)]struct Residential {item:Item,reservation:BoxSpec}
#[derive(Clone,Debug)]struct Interface {mass:String,id:String,a:Vec3,b:Vec3}
#[derive(Component)]struct ResidentialRoot(usize);
#[derive(Resource)]struct Plan {items:Vec<Item>,strips:Vec<Strip>,sections:Vec<Section>,surfaces:Vec<Surface>,boxes:Vec<BoxSpec>,residential:Vec<Residential>,anchors:Vec<Interface>,proxies:Vec<Interface>}
fn plan()->Plan{
 let mut rows=include_str!("plan.tsv").lines();
 assert_eq!(rows.next(),Some("OCP-DISTRICT-B"));
 let mut items=Vec::new();let mut strips=Vec::new();let mut ids=BTreeSet::new();let mut sections=Vec::new();let mut surfaces=Vec::new();let mut boxes=Vec::new();let mut residential=Vec::new();let mut anchors=Vec::new();let mut proxies=Vec::new();
 for row in rows {let p:Vec<_>=row.split('\t').collect();match p.as_slice(){
  ["strip",id,a,b]=>strips.push(Strip{id:id.to_string(),a:a.parse().unwrap(),b:b.parse().unwrap()}),
  ["section",id,start,end]=>sections.push(Section{id:id.to_string(),start:start.parse().unwrap(),end:end.parse().unwrap()}),
  ["surface",id,x,z,w,d]=>surfaces.push(Surface{id:id.to_string(),x:x.parse().unwrap(),z:z.parse().unwrap(),w:w.parse().unwrap(),d:d.parse().unwrap()}),
  ["box",id,kind,x,z,w,d,h]=>boxes.push(BoxSpec{id:id.to_string(),kind:kind.to_string(),x:x.parse().unwrap(),z:z.parse().unwrap(),w:w.parse().unwrap(),d:d.parse().unwrap(),h:h.parse().unwrap()}),
  ["residential",id,kind,x,z,h,bx,bz,bw,bd,bh]=>{assert!(ids.insert(*id));residential.push(Residential{item:Item{id:id.to_string(),kind:kind.to_string(),x:x.parse().unwrap(),z:z.parse().unwrap(),h:h.parse().unwrap(),section:String::new()},reservation:BoxSpec{id:id.to_string(),kind:kind.to_string(),x:bx.parse().unwrap(),z:bz.parse().unwrap(),w:bw.parse().unwrap(),d:bd.parse().unwrap(),h:bh.parse().unwrap()}})},
  [kind @ ("anchor"|"proxy"),mass,id,ax,ay,az,bx,by,bz]=>{let v=Interface{mass:mass.to_string(),id:id.to_string(),a:Vec3::new(ax.parse().unwrap(),ay.parse().unwrap(),az.parse().unwrap()),b:Vec3::new(bx.parse().unwrap(),by.parse().unwrap(),bz.parse().unwrap())};assert!(v.a.is_finite()&&v.b.is_finite());if *kind=="anchor"{anchors.push(v)}else{proxies.push(v)}},
  ["asset",id,kind,x,z,h,section]=>{assert!(ids.insert(*id));items.push(Item{id:id.to_string(),kind:kind.to_string(),x:x.parse().unwrap(),z:z.parse().unwrap(),h:h.parse().unwrap(),section:section.to_string()})},
  _=>panic!("invalid plan row"),
 }}
 assert_eq!((items.len(),strips.len(),sections.len(),surfaces.len()),(90,9,3,9));
 assert_eq!(boxes.len(),39);assert_eq!(residential.len(),5);
 assert_eq!((anchors.len(),proxies.len()),(17,35));
 Plan{items,strips,sections,surfaces,boxes,residential,anchors,proxies}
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

// Immutable data-derived weather fixtures. Lighting, fog, clouds and the bounded
// precipitation visualization consume the same interpolated snapshot. Wetness is
// retained as state; no accumulation or hydrology is simulated.
#[derive(Clone,Debug)]
struct Weather {id:String,elevation:f32,azimuth:f32,cloud:f32,wind_x:f32,wind_z:f32,fog:f32,rain:f32,wetness:f32}
#[derive(Resource)]
struct WeatherControl {presets:Vec<Weather>,applied:Option<usize>,selected:usize,transition_start:Option<f64>,transition_done:bool,midpoint:bool,second_stage:bool,clouds:bool,last_visibility:Option<bool>}
#[derive(Component)]struct CloudLayer(usize);
#[derive(Resource)]struct RainWeather(Weather);
#[derive(Component)]struct RainDrop(usize);
#[derive(Component)]struct WetSurface{dry:Color}
#[derive(Resource)]struct WetDisplay{enabled:bool,last:Option<f32>}
impl Default for WetDisplay{fn default()->Self{Self{enabled:true,last:None}}}
fn wet_parameters(w:f32)->(f32,f32){
 let w=w.clamp(0.,1.);(1.-0.32*w,0.9-0.55*w)
}
fn render_wetness(keys:Res<ButtonInput<KeyCode>>,scene:Res<State>,weather:Res<RainWeather>,mut wet_display:ResMut<WetDisplay>,surfaces:Query<(&WetSurface,&MeshMaterial3d<StandardMaterial>)>,mut mats:ResMut<Assets<StandardMaterial>>){
 if !scene.verified{return}
 if keys.just_pressed(KeyCode::KeyU){wet_display.enabled=!wet_display.enabled;}
 let amount=if wet_display.enabled{weather.0.wetness}else{0.};
 if wet_display.last==Some(amount){return}
 let (factor,roughness)=wet_parameters(amount);
 let mut count=0;
 for (surface,handle) in &surfaces{
  let mut m=mats.get_mut(&handle.0).expect("wet surface material");
  let dry=surface.dry.to_linear();
  m.base_color=if amount==0.{surface.dry}else{Color::linear_rgba(dry.red*factor,dry.green*factor,dry.blue*factor,dry.alpha)};
  m.perceptual_roughness=roughness;
  count+=1;
 }
 assert!(count>0);
 wet_display.last=Some(amount);
 info!("OCP_WET_SURFACE amount={:.3} surfaces={} roughness={:.3}",amount,count,roughness);
}
#[cfg(test)]mod wet_tests{
 use super::*;
 #[test]fn dry_exact_and_wet_bounded(){assert_eq!(wet_parameters(0.),(1.,0.9));assert_eq!(wet_parameters(-1.),wet_parameters(0.));assert_eq!(wet_parameters(2.),wet_parameters(1.));let mut prev=wet_parameters(0.);for i in 1..=100{let next=wet_parameters(i as f32/100.);assert!(next.0<=prev.0&&next.1<=prev.1&&next.0>=0.67&&next.1>=0.34);prev=next;}}
}
#[derive(Resource)]struct RainDisplay{enabled:bool,last_count:Option<usize>,last_mode:Option<(bool,bool,bool)>,last_motion:Option<Vec3>,motion_reported:bool}
impl Default for RainDisplay{fn default()->Self{Self{enabled:true,last_count:None,last_mode:None,last_motion:None,motion_reported:false}}}
const RAIN_CAP:usize=384;
fn rain_count(rate:f32,enabled:bool,perspective:bool)->usize{
 if !enabled||!perspective||!rate.is_finite()||rate<=0.{0}else{(rate.clamp(0.,8.)/8.*RAIN_CAP as f32).round() as usize}
}
fn rain_unit(index:usize,salt:u32)->f32{
 let mut x=(index as u32).wrapping_add(1).wrapping_mul(0x9e3779b9)^salt;
 x^=x>>16;x=x.wrapping_mul(0x7feb352d);x^=x>>15;x=x.wrapping_mul(0x846ca68b);x^=x>>16;
 (x>>8) as f32/16777216.
}
fn rain_velocity(w:&Weather)->Vec3{Vec3::new(w.wind_x,-8.,w.wind_z)}
// Camera-local inspection volume; positions wrap independently in world axes.
// Time is reduced in f64 before conversion; no per-frame random state.
fn rain_position(index:usize,seconds:f64,w:&Weather,center:Vec3)->Vec3{
 let v=rain_velocity(w);let wrap=|salt,velocity:f32,extent:f32|((rain_unit(index,salt) as f64*extent as f64+seconds*velocity as f64).rem_euclid(extent as f64)) as f32;
 Vec3::new(center.x-12.+wrap(0x1234,v.x,24.),(center.y-3.).max(0.25)+wrap(0xabcd,v.y,14.),center.z-12.+wrap(0x6789,v.z,24.))
}
// Smooth camera-near geometric taper; shared translucent material remains constant.
fn rain_near_scale(distance:f32)->f32{
 let t=((distance-0.75)/2.25).clamp(0.,1.);
 (t*t*(3.-2.*t)).max(0.001)
}
fn render_rain(keys:Res<ButtonInput<KeyCode>>,scene:Res<State>,weather:Res<RainWeather>,time:Res<Time<Real>>,camera:Query<&Transform,With<ViewCamera>>,mut rain_display:ResMut<RainDisplay>,mut drops:Query<(&RainDrop,&mut Transform,&mut Visibility),Without<ViewCamera>>){
 if !scene.verified{return}
 if keys.just_pressed(KeyCode::KeyR){rain_display.enabled=!rain_display.enabled;info!("OCP_RAIN_TOGGLE enabled={}",rain_display.enabled);}
 let perspective=scene.inspection||matches!(scene.view,1|3|4|5);
 let count=rain_count(weather.0.rain,rain_display.enabled,perspective);
 let changed=rain_display.last_count!=Some(count);
 let mode=(rain_display.enabled,perspective,weather.0.rain>0.);
 let mode_changed=rain_display.last_mode!=Some(mode);
 let cam=camera.single().expect("one rain inspection camera");
 let f=*cam.forward();let horizontal=Vec3::new(f.x,0.,f.z).normalize_or_zero();
 let center=cam.translation+horizontal*5.;
 let rotation=Quat::from_rotation_arc(Vec3::Y,rain_velocity(&weather.0).normalize());
 let mut visible=0;let mut first=None;
 for (drop,mut transform,mut vis) in &mut drops{
  let active=drop.0<count;
  if changed{*vis=if active{Visibility::Visible}else{Visibility::Hidden};}
  if active{
   let pos=rain_position(drop.0,time.elapsed_secs_f64(),&weather.0,center);
   assert!(pos.is_finite());
   transform.translation=pos;transform.rotation=rotation;transform.scale=Vec3::splat(rain_near_scale(pos.distance(cam.translation)));visible+=1;
   if drop.0==0{first=Some(pos);}
  }
 }
 assert_eq!(visible,count);
 if changed{rain_display.last_count=Some(count);rain_display.last_motion=None;rain_display.motion_reported=false;}
 if changed||mode_changed{rain_display.last_mode=Some(mode);info!("OCP_RAIN_STATE active={} cap={} rate={:.3} enabled={} perspective={}",count,RAIN_CAP,weather.0.rain,rain_display.enabled,perspective);}
 if let Some(pos)=first{
  if !rain_display.motion_reported&&rain_display.last_motion.is_some_and(|p|p.distance(pos)>0.001){info!("OCP_RAIN_MOTION active={}",count);rain_display.motion_reported=true;}
  rain_display.last_motion=Some(pos);
 }
}
#[cfg(test)]mod rain_tests{
 use super::*;
 #[test]fn near_taper_is_bounded_monotonic(){assert_eq!(rain_near_scale(0.),0.001);assert_eq!(rain_near_scale(0.75),0.001);assert_eq!(rain_near_scale(3.),1.);assert_eq!(rain_near_scale(100.),1.);let mut prev=0.;for i in 0..=400{let s=rain_near_scale(i as f32/100.);assert!(s.is_finite()&&s>=prev&&s<=1.);prev=s;}}
 #[test]fn bounded_counts(){assert_eq!(rain_count(0.,true,true),0);assert_eq!(rain_count(4.,true,true),192);assert_eq!(rain_count(8.,true,true),RAIN_CAP);assert_eq!(rain_count(100.,true,true),RAIN_CAP);assert_eq!(rain_count(8.,false,true),0);assert_eq!(rain_count(8.,true,false),0);assert_eq!(rain_count(f32::NAN,true,true),0);}
 #[test]fn deterministic_bounded_motion(){let w=weather_presets().remove(2);let center=Vec3::new(65.,3.2,8.);let a=rain_position(0,0.,&w,center);assert_eq!(a,rain_position(0,0.,&w,center));assert_ne!(a,rain_position(0,0.01,&w,center));for i in 0..RAIN_CAP{for t in [0.,0.01,1000000.]{let p=rain_position(i,t,&w,center);assert!((53. ..77.).contains(&p.x)&&(0.25..14.25).contains(&p.y)&&(-4. ..20.).contains(&p.z));}}}
}
fn transition_durations()->[f64;2]{let v:Vec<f64>=include_str!("plan.tsv.transitions").split_whitespace().map(|x|x.parse().unwrap()).collect();assert_eq!(v.len(),2);assert!(v.iter().all(|x|x.is_finite()&&*x>0.));[v[0],v[1]]}
fn blend(a:&Weather,b:&Weather,t:f32)->Weather{let t=t.clamp(0.,1.);let l=|a:f32,b:f32|a+(b-a)*t;let arc=(b.azimuth-a.azimuth+540.).rem_euclid(360.)-180.;Weather{id:"transition".into(),elevation:l(a.elevation,b.elevation),azimuth:(a.azimuth+arc*t).rem_euclid(360.),cloud:l(a.cloud,b.cloud),wind_x:l(a.wind_x,b.wind_x),wind_z:l(a.wind_z,b.wind_z),fog:l(a.fog,b.fog),rain:l(a.rain,b.rain),wetness:l(a.wetness,b.wetness)}}
fn transition_at(p:&[Weather],elapsed:f64,d:[f64;2])->Weather{if elapsed>=d[0]+d[1]{p[2].clone()}else if elapsed<d[0]{blend(&p[0],&p[1],(elapsed/d[0]) as f32)}else{blend(&p[1],&p[2],((elapsed-d[0])/d[1]) as f32)}}
fn weather_presets()->Vec<Weather>{
 let mut rows=include_str!("plan.tsv.weather").lines();
 assert_eq!(rows.next(),Some("OCP-WEATHER-V0"));
 let p:Vec<_>=rows.map(|row|{
  let fields:Vec<_>=row.split('\t').collect();assert_eq!(fields.len(),9);
  let n=|i:usize|fields[i].parse::<f32>().unwrap();
  let w=Weather{id:fields[0].to_string(),elevation:n(1),azimuth:n(2),cloud:n(3),wind_x:n(4),wind_z:n(5),fog:n(6),rain:n(7),wetness:n(8)};
  assert!([w.elevation,w.azimuth,w.cloud,w.wind_x,w.wind_z,w.fog,w.rain,w.wetness].iter().all(|x|x.is_finite()));
  assert!((-90. ..=90.).contains(&w.elevation)&&(0. ..360.).contains(&w.azimuth)&&(0. ..=1.).contains(&w.cloud)&&(0. ..=0.1).contains(&w.fog)&&(0. ..=1.).contains(&w.wetness));
  w
 }).collect();
 assert_eq!(p.iter().map(|w|w.id.as_str()).collect::<Vec<_>>(),["clear-diagnostic","overcast-diagnostic","rain-diagnostic"]);p
}
fn sun_vector(w:&Weather)->Vec3{
 let e=w.elevation.to_radians();let a=w.azimuth.to_radians();
 Vec3::new(e.cos()*a.sin(),e.sin(),-e.cos()*a.cos())
}
fn weather_params(w:&Weather)->(f32,f32,Color){
 let c=((w.cloud-0.12)/0.88).clamp(0.,1.);
 let illumination=18000.-15500.*c;
 let ambient=450.+180.*c;
 let sky=Color::srgb(0.56+0.09*c,0.73-0.06*c,0.84-0.14*c);
 (illumination,ambient,sky)
}
fn apply_weather(keys:Res<ButtonInput<KeyCode>>,qa:Res<HardwareQa>,state:Res<State>,auto:Res<Auto>,time:Res<Time<Real>>,mut w:ResMut<WeatherControl>,mut mats:ResMut<Assets<StandardMaterial>>,mut layers:Query<(&CloudLayer,&MeshMaterial3d<StandardMaterial>,&mut Visibility),Without<ViewCamera>>,
 mut rain_weather:ResMut<RainWeather>,mut ambient:ResMut<GlobalAmbientLight>,mut clear:ResMut<ClearColor>,
 mut sun:Query<(&mut DirectionalLight,&mut Transform),Without<ViewCamera>>,mut fog:Query<&mut DistanceFog,With<ViewCamera>>){
 if !state.verified{return}
 let now=time.elapsed_secs_f64();
 if keys.just_pressed(KeyCode::KeyC){w.clouds=!w.clouds;}
 for (key,i) in [(KeyCode::Digit4,0),(KeyCode::Digit5,1),(KeyCode::Digit6,2)]{if keys.just_pressed(key){w.selected=i;w.transition_start=None;w.applied=None;}}
 if qa.selecting{w.selected=QA_CASES[qa.case].2;w.transition_start=None;w.applied=None;w.clouds=true;}
 if auto.0 {match state.frames {1=>w.selected=0,3=>w.selected=1,5=>w.selected=2,9=>w.selected=0,_=>{}}if w.transition_done&&state.post_transition_frames>=1{if std::env::var_os("OCP_CLOUD_CAPTURE_DIR").is_some(){w.selected=if state.capture_index<2{0}else{1};w.clouds=state.capture_index%2==1;}else{w.selected=2;}}}
 if keys.just_pressed(KeyCode::KeyT)||(auto.0&&state.frames==12){w.transition_start=Some(now);w.transition_done=false;w.midpoint=false;w.second_stage=false;w.applied=None;info!("OCP_TRANSITION_START");}
 let visible=w.clouds&&state.view==1;
 let visibility_changed=w.last_visibility!=Some(visible);
 if visibility_changed{w.last_visibility=Some(visible);info!("OCP_CLOUD_VISIBLE {}",visible);}
 let d=transition_durations();
 let mut transitioning=false;
 let p=if let Some(begin)=w.transition_start{
  let elapsed=(now-begin).max(0.);let p=transition_at(&w.presets,elapsed,d);
  if elapsed>=d[0]+d[1]{w.transition_start=None;w.transition_done=true;w.selected=2;info!("OCP_TRANSITION_END elapsed={:.3}",elapsed);}
  else{transitioning=true;if elapsed>=d[0]/2.&&!w.midpoint{w.midpoint=true;info!("OCP_TRANSITION_MID elapsed={:.3} cloud={:.5} fog={:.6}",elapsed,p.cloud,p.fog);}if elapsed>=d[0]&&!w.second_stage{w.second_stage=true;info!("OCP_TRANSITION_STAGE2 elapsed={:.3}",elapsed);}}
  p
 }else{w.presets[w.selected].clone()};
 rain_weather.0=p.clone();
 let i=w.selected;
 let opacity=[(0.78+0.18*p.cloud).clamp(0.,1.),((p.cloud-0.12)/0.88).clamp(0.,1.)*0.95];
 let mut count=0;
 for (layer,material,mut vis) in &mut layers{
  count+=1;if visibility_changed{*vis=if visible{Visibility::Visible}else{Visibility::Hidden};}
  if transitioning||w.applied!=Some(i){let mut m=mats.get_mut(&material.0).expect("cloud material");
   let shade=1.-0.16*p.cloud;m.base_color=Color::srgba(shade,shade,shade+0.02,opacity[layer.0]);}
 }
 assert_eq!(count,2);
 if !transitioning&&w.applied==Some(i){return}
 let (lux,brightness,sky)=weather_params(&p);
 let (mut light,mut transform)=sun.single_mut().expect("one weather sun");
 light.illuminance=lux;*transform=Transform::from_translation(sun_vector(&p)*100.).looking_at(Vec3::ZERO,Vec3::Y);
 ambient.brightness=brightness;ambient.color=Color::srgb(0.86+0.10*p.cloud,0.93+0.03*p.cloud,1.);
 clear.0=sky;
 let mut f=fog.single_mut().expect("one weather camera");
 f.color=sky;f.falloff=FogFalloff::Exponential{density:p.fog};
 assert!((light.illuminance-lux).abs()<0.001&&(ambient.brightness-brightness).abs()<0.001);
 assert!((*transform.forward()).distance(-sun_vector(&p))<0.0001);
 assert!(matches!(&f.falloff,FogFalloff::Exponential{density} if (*density-p.fog).abs()<0.000001));
 if !transitioning{info!("OCP_WEATHER_APPLIED id={} cloud={} fog={} lux={} ambient={} wind_x={} wind_z={} rain={} wetness={}",p.id,p.cloud,p.fog,lux,brightness,p.wind_x,p.wind_z,p.rain,p.wetness);w.applied=Some(i);}else{w.applied=None;}
}

#[derive(Resource,Default)]struct State{verified:bool,inspection:bool,frames:u32,samples:Vec<f64>,view:u8,reported:bool,capture_requested:bool,capture_done:bool,post_transition_frames:u32,capture_index:usize,capture_settle:u32}
#[derive(Resource)]struct Auto(bool);
const QA_CASES:[(&str,u8,usize);4]=[("overview",0,0),("street-clear",1,0),("street-rain",1,2),("apartment-clear",5,0)];
#[derive(Resource,Default)]struct HardwareQa{active:bool,automatic:bool,ci_short:bool,started:bool,done:bool,selecting:bool,case:usize,warm:u32,samples:Vec<f64>,viewport:Option<(u32,u32)>}
fn hardware_qa(mut qa:ResMut<HardwareQa>,scene:Res<State>,keys:Res<ButtonInput<KeyCode>>,time:Res<Time<Real>>,windows:Query<&Window,With<bevy::window::PrimaryWindow>>){
 if !scene.verified||qa.done{return}
 if !qa.started&&(qa.automatic||keys.just_pressed(KeyCode::KeyB)||keys.just_pressed(KeyCode::KeyJ)){
  qa.ci_short|=keys.just_pressed(KeyCode::KeyJ);qa.started=true;qa.active=true;qa.selecting=true;
  info!("OCP_QA_START ready_elapsed_s={:.6}",time.elapsed_secs_f64());return
 }
 if !qa.active{return}
 qa.selecting=false;
 let Ok(window)=windows.single()else{return};
 let viewport=(window.physical_width(),window.physical_height());
 if viewport.0==0||viewport.1==0{return}
 if qa.viewport!=Some(viewport){qa.viewport=Some(viewport);qa.warm=0;qa.samples.clear();}
 let (warmup,target)=if qa.ci_short{(3,8)}else{(30,120)};
 if qa.warm<warmup{qa.warm+=1;return}
 let ms=time.delta_secs_f64()*1000.;
 if !ms.is_finite()||ms<=0.{return}
 qa.samples.push(ms);
 if qa.samples.len()==target{
  let mut sorted=qa.samples.clone();sorted.sort_by(f64::total_cmp);
  info!("OCP_QA_CASE case={} viewport={}x{} samples={} median_ms={:.6} p95_ms={:.6} raw_ms={:?}",QA_CASES[qa.case].0,viewport.0,viewport.1,target,(sorted[target/2-1]+sorted[target/2])/2.,sorted[(target*95).div_ceil(100)-1],qa.samples);
  qa.case+=1;qa.samples.clear();qa.warm=0;qa.viewport=None;
  if qa.case==QA_CASES.len(){qa.active=false;qa.done=true;info!("OCP_QA_DONE cases=4");}
  else{qa.selecting=true;}
 }
}
#[cfg(not(target_arch="wasm32"))]
fn finish_hardware_qa(mut c:Commands,qa:Res<HardwareQa>,mut requested:Local<bool>){
 if !qa.automatic||!qa.done||*requested{return}
 *requested=true;
 let path=std::path::PathBuf::from(std::env::var_os("OCP_QA_CAPTURE").expect("QA capture path"));
 c.spawn(Screenshot::primary_window()).observe(move |event:On<ScreenshotCaptured>,mut exit:MessageWriter<AppExit>|{
  let img=event.image.clone().try_into_dynamic().expect("QA screenshot format").to_rgb8();
  img.save(&path).expect("QA screenshot write");
  info!("OCP_QA_CAPTURED");exit.write(AppExit::Success);
 });
}
#[cfg(target_arch="wasm32")]
fn finish_hardware_qa(){}

#[derive(Component)]struct AmbienceBed;
#[derive(Clone,Debug)]struct AudioCue{id:String,x:f32,y:f32,w:f32,h:f32,max_gain:f32,fade:f32,wind:bool}
#[derive(Clone,Debug)]struct AudioListener{id:String,x:f32,y:f32}
#[derive(Resource)]struct AudioConfig{cues:Vec<AudioCue>,listeners:Vec<AudioListener>,gain_cap:f32,wind_reference:f32,wind_floor:f32}
#[derive(Resource,Default)]struct AudioState{capture_attempts:u8,capture_retry_after:u32,ready:bool,elapsed:f32,listener:usize,muted:bool,last_gain:Option<f32>,capture_requested:bool,capture_done:bool}
fn audio_config()->AudioConfig{
 let mut cues=Vec::new();let mut listeners=Vec::new();let mut rows=include_str!("plan.tsv.audio").lines();assert_eq!(rows.next(),Some("OCP-AUDIO-ZONES-V0"));
 for row in rows{let f:Vec<_>=row.split('\t').collect();match f.as_slice(){
 ["zone",id,x,y,w,h,gain,fade,wind]=>cues.push(AudioCue{id:(*id).into(),x:x.parse().unwrap(),y:y.parse().unwrap(),w:w.parse().unwrap(),h:h.parse().unwrap(),max_gain:gain.parse().unwrap(),fade:fade.parse().unwrap(),wind:*wind=="1"}),
 ["listener",id,x,y]=>listeners.push(AudioListener{id:(*id).into(),x:x.parse().unwrap(),y:y.parse().unwrap()}),
 _=>panic!("invalid audio zone row")}}
 assert_eq!(cues.len(),2);assert_eq!(listeners.len(),5);AudioConfig{cues,listeners,gain_cap:0.26,wind_reference:10.,wind_floor:0.3}
}
fn audio_gain(c:&AudioConfig,l:&AudioListener,w:&Weather)->f32{
 let wind=c.wind_floor+(1.-c.wind_floor)*(w.wind_x.hypot(w.wind_z)/c.wind_reference).min(1.);
 let gains:Vec<f32>=c.cues.iter().map(|z|{let dx=(z.x-l.x).max(0.).max(l.x-z.x-z.w);let dy=(z.y-l.y).max(0.).max(l.y-z.y-z.h);let d=dx.hypot(dy);z.max_gain*(1.-d/z.fade).max(0.)*if z.wind{wind}else{1.}}).collect();
 let total:f32=gains.iter().sum();assert!(total.is_finite()&&total>=0.&&total<=c.gain_cap+1e-6);total
}
fn build_app(auto:bool)->App{
 #[cfg(target_arch="wasm32")]
 let plugins=DefaultPlugins.set(WindowPlugin{primary_window:Some(Window{canvas:Some("#lab-canvas".into()),fit_canvas_to_parent:true,..default()}),..default()});
 #[cfg(not(target_arch="wasm32"))]
 let plugins=DefaultPlugins.set(WindowPlugin{primary_window:Some(Window{title:"Open City — R01 combined graphics/audio diagnostic".into(),..default()}),..default()});
 let mut app=App::new();
 app.add_plugins(plugins).insert_resource(plan()).insert_resource(Auto(auto)).insert_resource(WeatherControl{presets:weather_presets(),applied:None,selected:0,transition_start:None,transition_done:false,midpoint:false,second_stage:false,clouds:true,last_visibility:None}).insert_resource(audio_config()).insert_resource(RainWeather(weather_presets().remove(0))).init_resource::<RainDisplay>().init_resource::<WetDisplay>().init_resource::<AudioState>().init_resource::<State>().init_resource::<HardwareQa>().init_resource::<living::LivingDisplay>().init_resource::<player_view::PlayerDisplay>()
 .add_systems(Startup,setup).add_systems(Update,(verify,hardware_qa,drive,inspect_camera,apply_weather,render_rain,render_wetness,audio_drive,diagnostic_status,finish_combined,finish_hardware_qa).chain()).add_systems(Update,living::update.after(verify).after(inspect_camera)).add_systems(Update,player_view::update.after(living::update));
 app
}
#[cfg(not(target_arch="wasm32"))]
pub fn run_native(){let auto=std::env::args().any(|x|x=="--smoke-exit");let ci_short=std::env::args().any(|x|x=="--hardware-qa-ci");let qa=ci_short||std::env::args().any(|x|x=="--hardware-qa");assert!(!(auto&&qa));let living_ci=std::env::args().any(|x|x=="--living-ci");assert!(!(living_ci&&(auto||qa)));let mut app=build_app(auto);if living_ci{app.world_mut().resource_mut::<living::LivingDisplay>().ci=true;}if qa{app.insert_resource(HardwareQa{automatic:true,ci_short,..default()});}app.run();}
#[cfg(target_arch="wasm32")]
#[wasm_bindgen::prelude::wasm_bindgen]
pub fn begin(){build_app(false).run();}

fn setup(mut c:Commands,p:Res<Plan>,server:Res<AssetServer>,mut meshes:ResMut<Assets<Mesh>>,mut mats:ResMut<Assets<StandardMaterial>>){
 c.insert_resource(GlobalAmbientLight{color:Color::srgb(0.86,0.93,1.),brightness:450.,..default()});
 c.insert_resource(ClearColor(Color::srgb(0.56,0.73,0.84)));
 c.spawn((Camera3d::default(),Tonemapping::ReinhardLuminance,ViewCamera,DistanceFog{color:Color::srgb(0.56,0.73,0.84),falloff:FogFalloff::Exponential{density:0.},..default()},Projection::Orthographic(OrthographicProjection{scaling_mode:ScalingMode::AutoMin{min_width:550.,min_height:550.},..OrthographicProjection::default_3d()}),Transform::from_xyz(-260.,410.,-280.).looking_at(Vec3::new(102.,0.,104.),Vec3::Y)));
 c.spawn((DirectionalLight{illuminance:18000.,shadow_maps_enabled:true,..default()},Transform::from_xyz(-30.,45.,-25.).looking_at(Vec3::ZERO,Vec3::Y)));
 c.spawn((Caption,Text::new("R01 combined / loading"),TextColor(Color::WHITE),Visibility::Hidden,Node{position_type:PositionType::Absolute,left:px(8),bottom:px(8),padding:UiRect::all(px(6)),..default()},BackgroundColor(Color::srgba(0.04,0.06,0.08,0.88))));
 c.spawn((Name::new("R01 original synthetic ambience bed"),AmbienceBed,AudioPlayer::new(server.load("bed.wav")),PlaybackSettings::LOOP.with_volume(Volume::Linear(0.0))));
 let mut surface=|name:&str,a:f32,b:f32,z:f32,d:f32,top:f32,color:Color|{
  let mut entity=c.spawn((Name::new(name.to_string()),Mesh3d(meshes.add(Cuboid::new(b-a,0.04,d))),MeshMaterial3d(mats.add(StandardMaterial{base_color:color,perceptual_roughness:0.9,..default()})),Transform::from_xyz((a+b)/2.,top-0.02,z+d/2.)));
  if name=="promenade"||name=="travel"||name.ends_with("-parking"){entity.insert(WetSurface{dry:color});}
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
 // Shared, unlit diagnostic rain streak mesh, fixed pool (no per-frame spawn).
 let rain_mesh=meshes.add(Cuboid::new(0.009,0.30,0.009));
 let rain_mat=mats.add(StandardMaterial{base_color:Color::srgba(0.70,0.79,0.86,0.55),alpha_mode:AlphaMode::Blend,unlit:true,..default()});
 for i in 0..RAIN_CAP{c.spawn((RainDrop(i),NotShadowCaster,Mesh3d(rain_mesh.clone()),MeshMaterial3d(rain_mat.clone()),Transform::default(),Visibility::Hidden));}
 // Horizontal two-layer alpha textures; visible only from street inspection camera.
 let cloud_geometry:Vec<f32>=include_str!("plan.tsv.clouds").split_whitespace().map(|x|x.parse().unwrap()).collect();
 assert_eq!(cloud_geometry.len(),4);
 for (i,pair) in cloud_geometry.chunks_exact(2).enumerate(){let (height,extent)=(pair[0],pair[1]);assert!(height>20.&&extent>396.);
  let material=mats.add(StandardMaterial{base_color_texture:Some(server.load(format!("cloud/layer-{i}.png"))),base_color:Color::WHITE,unlit:true,alpha_mode:AlphaMode::Blend,cull_mode:None,fog_enabled:false,..default()});
  c.spawn((Name::new(format!("diagnostic cloud layer {i}")),CloudLayer(i),NotShadowCaster,Mesh3d(meshes.add(Rectangle::new(extent,extent))),MeshMaterial3d(material),Transform::from_xyz(102.,height,104.).with_rotation(Quat::from_rotation_x(-std::f32::consts::FRAC_PI_2)),Visibility::Hidden));
 }

 for (i,b) in p.boxes.iter().enumerate(){
  let (top,color)=match b.kind.as_str(){
   "beach"=>(-0.005,Color::srgb(0.82,0.70,0.49)),
   "promenade"=>(-0.005,Color::srgb(0.71,0.63,0.48)),
   "ocean"=>(-0.08,Color::srgb(0.16,0.48,0.64)),
   "road"=>(-0.005,Color::srgb(0.29,0.32,0.34)),
   "parcel-P04"=>(-0.005,Color::srgb(0.48,0.56,0.43)),
   "parcel-P01"|"parcel-P03"|"parcel-P05"=>(-0.005,Color::srgb(0.63,0.58,0.51)),
   "parcel-P02"|"parcel-P06"=>(-0.005,Color::srgb(0.66,0.61,0.52)),
   "open-ground"=>(-0.005,Color::srgb(0.62,0.56,0.45)),
   "apartment-placeholder"=>(b.h-0.005,Color::srgb(0.78,0.81,0.82)),
   "bungalow-placeholder"=>(b.h-0.005,Color::srgb(0.79,0.66,0.54)),
   "public-toilet-placeholder"=>(b.h-0.005,Color::srgb(0.75,0.78,0.70)),
   "market-placeholder"|"commercial-placeholder"=>(b.h-0.005,Color::srgb(0.76,0.63,0.49)),
   _=>panic!("unknown district box {}",b.kind),
  };
  let mut entity=c.spawn((Name::new(format!("{} / {}",b.id,b.kind)),DistrictBox(i),Mesh3d(meshes.add(Cuboid::new(b.w,b.h,b.d))),MeshMaterial3d(mats.add(StandardMaterial{base_color:color,perceptual_roughness:0.9,..default()})),Transform::from_xyz(b.x+b.w/2.,top-b.h/2.,b.z+b.d/2.)));
  if matches!(b.kind.as_str(),"road"|"promenade"){entity.insert(WetSurface{dry:color});}
 }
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
 for (index,r) in p.residential.iter().enumerate(){let i=&r.item;let path=format!("residential/{}.glb",i.kind);c.spawn((Name::new(i.id.clone()),ResidentialRoot(index),Visibility::Inherited,WorldAssetRoot(server.load(GltfAssetLabel::Scene(0).from_asset(path))),Transform::from_xyz(i.x,0.,i.z).with_rotation(rotation(i.h))));}
 info!("OCP_STREET_REQUESTED instances=90 residential=5");
}
fn verify(p:Res<Plan>,mut state:ResMut<State>,roots:Query<(Entity,&Root,&GlobalTransform)>,residential_roots:Query<(Entity,&ResidentialRoot,&GlobalTransform)>,names:Query<(Entity,&Name,&GlobalTransform)>,parents:Query<&ChildOf>,instances:Query<(Entity,&Mesh3d,&GlobalTransform)>,meshes:Res<Assets<Mesh>>,district:Query<(&DistrictBox,&Mesh3d,&GlobalTransform)>,clouds:Query<&MeshMaterial3d<StandardMaterial>,With<CloudLayer>>,materials:Res<Assets<StandardMaterial>>,images:Res<Assets<Image>>){
 if state.verified{return;}
 if clouds.iter().count()!=2{return;}
 for handle in &clouds{let Some(m)=materials.get(&handle.0)else{return};let Some(texture)=&m.base_color_texture else{panic!("missing cloud texture")};let Some(image)=images.get(texture)else{return};assert_eq!((image.width(),image.height()),(256,256));}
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
 if district.iter().count()!=p.boxes.len(){return}
 let mut checked=BTreeSet::new();
 for (tag,mesh,t) in &district{
  let b=&p.boxes[tag.0];assert!(checked.insert(tag.0));
  let Some(m)=meshes.get(&mesh.0)else{return};
  let Some(VertexAttributeValues::Float32x3(pos))=m.attribute(Mesh::ATTRIBUTE_POSITION)else{panic!("district positions missing")};
  let mut lo=Vec3::splat(f32::INFINITY);let mut hi=Vec3::splat(f32::NEG_INFINITY);
  for q in pos {let v=t.transform_point(Vec3::from_array(*q));lo=lo.min(v);hi=hi.max(v);}
  let top=if b.kind=="ocean"{-0.08}else if b.kind.ends_with("-placeholder"){b.h-0.005}else{-0.005};
  assert!(lo.distance(Vec3::new(b.x,top-b.h,b.z))<0.001&&hi.distance(Vec3::new(b.x+b.w,top,b.z+b.d))<0.001,"OCP_STREET_FAILED district box {}",b.id);
  if b.kind.ends_with("-placeholder"){for i in 0..90{let x=hi.x.min(full_max[i].x)-lo.x.max(full_min[i].x);let z=hi.z.min(full_max[i].z)-lo.z.max(full_min[i].z);let y=hi.y.min(full_max[i].y)-lo.y.max(full_min[i].y);assert!(x<=0.001||z<=0.001||y<=0.001,"OCP_STREET_FAILED mass vs A {}",b.id);}}
 }
 assert_eq!(checked.len(),39);
 let rr:BTreeMap<_,_>=residential_roots.iter().map(|(e,r,_)|(e,r.0)).collect();if rr.len()!=5{return}
 let mut rc=[0usize;5];let mut rt=[0usize;5];let mut rlo=[Vec3::splat(f32::INFINITY);5];let mut rhi=[Vec3::splat(f32::NEG_INFINITY);5];
 for (entity,mesh,t) in &instances{
  let mut e=entity;let index=loop{if let Some(i)=rr.get(&e){break Some(*i)}if let Ok(parent)=parents.get(e){e=parent.parent()}else{break None}};
  let Some(i)=index else{continue};let item=&p.residential[i].item;let Some(m)=meshes.get(&mesh.0)else{return};
  let Some(VertexAttributeValues::Float32x3(pos))=m.attribute(Mesh::ATTRIBUTE_POSITION)else{panic!("missing residential positions")};
  let Some(indices)=m.indices()else{panic!("missing residential indices")};
  if t.transform_point(Vec3::ZERO).distance(expected(Vec3::ZERO,item))>0.0001{return}
  for q in pos{let local=Vec3::from_array(*q);let v=t.transform_point(local);assert!(v.is_finite()&&v.distance(expected(local,item))<0.0002,"residential transform {}",item.id);rlo[i]=rlo[i].min(v);rhi[i]=rhi[i].max(v);}
  rc[i]+=1;rt[i]+=indices.len()/3;
 }
 for (i,r) in p.residential.iter().enumerate(){
  let (n,t)=match r.item.kind.as_str(){"bungalow"=>(8,3296),"apartment"=>(6,5012),_=>panic!("unexpected residential type")};if rc[i]<n{return}assert_eq!((rc[i],rt[i]),(n,t));
  let b=&r.reservation;let lo=rlo[i];let hi=rhi[i];assert!(lo.x>=b.x-0.001&&hi.x<=b.x+b.w+0.001&&lo.z>=b.z-0.001&&hi.z<=b.z+b.d+0.001&&lo.y>=-0.001&&hi.y<=b.h+0.001,"residential reservation {}",r.item.id);
  for j in 0..90{assert!(hi.x.min(full_max[j].x)-lo.x.max(full_min[j].x)<=0.001||hi.z.min(full_max[j].z)-lo.z.max(full_min[j].z)<=0.001,"residential vs A {}",r.item.id);}
  for j in 0..i{assert!(hi.x.min(rhi[j].x)-lo.x.max(rlo[j].x)<=0.001||hi.z.min(rhi[j].z)-lo.z.max(rlo[j].z)<=0.001,"residential pair");}
  info!("OCP_RESIDENTIAL_INSTANCE id={} primitives={} triangles={} min={:?} max={:?}",r.item.id,rc[i],rt[i],lo,hi);
 }
 assert_eq!(rc.iter().sum::<usize>(),34);assert_eq!(rt.iter().sum::<usize>(),21628);
 let mut seen=BTreeSet::new();
 for (entity,name,t) in &names{
  let mut e=entity;let index=loop{if let Some(i)=rr.get(&e){break Some(*i)}if let Ok(parent)=parents.get(e){e=parent.parent()}else{break None}};
  let Some(i)=index else{continue};let item=&p.residential[i].item;
  let Some(a)=p.anchors.iter().find(|a|a.mass==item.id&&a.id==name.as_str())else{continue};
  let origin=expected(a.a,item);if t.translation().distance(origin)>0.0002{return}
  let right=Vec3::X;let up=if a.b==Vec3::Y{Vec3::NEG_Z}else{Vec3::Y};
  for (axis,local) in [(Vec3::X,right),(Vec3::Y,up),(Vec3::Z,a.b)]{
   let actual=t.transform_point(axis)-t.translation();let want=expected(local,item)-expected(Vec3::ZERO,item);
   assert!(actual.distance(want)<0.0002,"residential anchor basis {} {}",item.id,a.id);
  }
  assert!(seen.insert((i,a.id.as_str())),"duplicate residential anchor");
 }
 if seen.len()!=17{return}
 let mut corners=0;
 for (_,tag,t) in &residential_roots{
  let r=&p.residential[tag.0];let b=&r.reservation;
  for proxy in p.proxies.iter().filter(|v|v.mass==r.item.id){
   assert!(proxy.a.cmplt(proxy.b).all());
   for x in [proxy.a.x,proxy.b.x]{for y in [proxy.a.y,proxy.b.y]{for z in [proxy.a.z,proxy.b.z]{
    let local=Vec3::new(x,y,z);let v=t.transform_point(local);assert!(v.distance(expected(local,&r.item))<0.0002,"proxy transform {} {}",r.item.id,proxy.id);
    assert!(v.x>=b.x-0.001&&v.x<=b.x+b.w+0.001&&v.z>=b.z-0.001&&v.z<=b.z+b.d+0.001&&v.y>=-0.001&&v.y<=b.h+0.001,"proxy reservation");corners+=1;
   }}}
  }
 }
 assert_eq!(corners,280);
 info!("OCP_RESIDENTIAL_INTERFACES anchors=17 proxy_boxes=35 proxy_corners=280");
 info!("OCP_RESIDENTIAL_IMPORTED instances=5 primitives=34 triangles=21628");
 info!("OCP_DISTRICT_VERIFIED ground=30 ocean_extensions=2 masses=7 boxes=39 residential=5");
 info!("OCP_CLOUD_TEXTURES_READY count=2 size=256x256");
 state.verified=true;
 for(i,item)in p.items.iter().enumerate(){info!("OCP_STREET_INSTANCE id={} primitives={} triangles={} min={:?} max={:?} full_min={:?} full_max={:?}",item.id,counts[i],tris[i],min[i],max[i],full_min[i],full_max[i]);}
 info!("OCP_STREET_VERIFIED instances=90 primitives={} triangles=292992 footprint_pairs={} seams={}",counts.iter().sum::<usize>(),pairs,seams);
 info!("OCP_COMBINED_SCENE_VERIFIED instances=90 district_boxes=39 residential=5");
}
fn drive(mut c:Commands,qa:Res<HardwareQa>,weather:Res<WeatherControl>,mut state:ResMut<State>,keys:Res<ButtonInput<KeyCode>>,time:Res<Time<Real>>,auto:Res<Auto>,mut cameras:Query<(&mut Transform,&mut Projection),With<ViewCamera>>,mut labels:Query<(&mut Text,&mut Visibility),With<Caption>>,mut exit:MessageWriter<AppExit>){
 if !state.verified{return}
 state.frames+=1;
 if state.frames>12&&state.samples.len()<60{
  let ms=time.delta_secs_f64()*1000.;assert!(ms.is_finite()&&ms>=0.);state.samples.push(ms);
  if state.samples.len()==60{let mut s=state.samples.clone();s.sort_by(f64::total_cmp);info!("OCP_STREET_TIMING samples=60 median_ms={:.6} p95_ms={:.6} raw_ms={:?}",(s[29]+s[30])/2.,s[56],state.samples);}
 }
 if !state.reported {state.reported=true;info!("OCP_STREET_VIEW overview");}
 if auto.0&&weather.transition_done{state.post_transition_frames+=1;}
 let next=if qa.selecting{Some(QA_CASES[qa.case].1)}else if auto.0&&state.post_transition_frames==1{Some(1)}else if keys.just_pressed(KeyCode::Digit1){Some(0)}else if keys.just_pressed(KeyCode::Digit2){Some(1)}else if keys.just_pressed(KeyCode::Digit3){Some(2)}else if keys.just_pressed(KeyCode::Digit7){Some(3)}else if keys.just_pressed(KeyCode::Digit8){Some(4)}else if keys.just_pressed(KeyCode::Digit9){Some(5)}else{None};
 if let Some(v)=next{state.inspection=false;state.view=v;if let Ok((mut t,mut projection))=cameras.single_mut(){*projection=if v==2{Projection::Orthographic(OrthographicProjection{scaling_mode:ScalingMode::AutoMin{min_width:410.,min_height:354.},..OrthographicProjection::default_3d()})}else if v==0{Projection::Orthographic(OrthographicProjection{scaling_mode:ScalingMode::AutoMin{min_width:550.,min_height:550.},..OrthographicProjection::default_3d()})}else{Projection::Perspective(PerspectiveProjection::default())};*t=match v{5=>Transform::from_xyz(221.,8.,177.).looking_at(Vec3::new(243.5,3.4,198.),Vec3::Y),3=>Transform::from_xyz(225.,12.,12.).looking_at(Vec3::new(225.,2.8,47.),Vec3::Y),4=>Transform::from_xyz(229.,7.,179.).looking_at(Vec3::new(207.,1.8,198.),Vec3::Y),1=>Transform::from_xyz(65.,3.2,8.).looking_at(Vec3::new(96.,2.,75.),Vec3::Y),2=>Transform::from_xyz(102.,420.,104.).looking_at(Vec3::new(102.,0.,104.),Vec3::NEG_Z),_=>Transform::from_xyz(-260.,410.,-280.).looking_at(Vec3::new(102.,0.,104.),Vec3::Y)};info!("OCP_STREET_VIEW {}",["overview","street","top","courtyard","bungalows","apartment"][v as usize]);}}
 if let Ok((mut l,mut vis))=labels.single_mut(){if keys.just_pressed(KeyCode::KeyH){*vis=if *vis==Visibility::Hidden{Visibility::Visible}else{Visibility::Hidden};info!("OCP_STREET_CAPTION visible={}",*vis==Visibility::Visible);}let label=format!("R01 combined | {} | 1 Overview / 2 Street / 3 Top / 7 Court / 8 Bungalows / 9 Apartment / 4 Clear / 5 Overcast / 6 Rain / C Clouds / R Rain layer / U Wet surfaces / T Transition / N Listener / M Mute / H Help",["Overview","Street","Top","Courtyard","Bungalows","Apartment"][state.view as usize]);if l.0!=label{**l=label;}}
 #[cfg(not(target_arch="wasm32"))]
 if auto.0&&std::env::var_os("OCP_CLOUD_CAPTURE_DIR").is_some()&&state.samples.len()==60&&weather.transition_done&&state.post_transition_frames>=5&&state.view==1{
  if state.capture_index==4{info!("OCP_NATIVE_CLOUD_COMPARISON_VERIFIED captures=4");info!("OCP_STREET_NATIVE_EXIT");exit.write(AppExit::Success);return;}
  if state.capture_done{state.capture_index+=1;state.capture_done=false;state.capture_requested=false;state.capture_settle=0;return;}
  let expected=if state.capture_index<2{0}else{1};
  let visible=state.capture_index%2==1;
  if weather.applied!=Some(expected)||weather.last_visibility!=Some(visible){state.capture_settle=0;return;}
  state.capture_settle+=1;
  if state.capture_settle<5||state.capture_requested{return;}
  let names=["clear-off","clear-on","overcast-off","overcast-on"];
  let name=names[state.capture_index];
  let dir=std::env::var_os("OCP_CLOUD_CAPTURE_DIR").expect("capture directory required");
  let path=std::path::PathBuf::from(dir).join(format!("{name}.png"));
  state.capture_requested=true;
  c.spawn(Screenshot::primary_window()).observe(move |event:On<ScreenshotCaptured>,mut s:ResMut<State>|{
   let img=event.image.clone().try_into_dynamic().expect("screenshot format").to_rgb8();
   let colors:BTreeSet<_>=img.pixels().step_by(8).map(|p|p.0).collect();assert!(colors.len()>32,"blank screenshot");
   img.save(&path).expect("capture write");s.capture_done=true;info!("OCP_NATIVE_CLOUD_CAPTURE {name}");
  });
 }
 #[cfg(target_arch="wasm32")]let _=(&mut c,&auto,&mut exit,&weather,state.capture_requested,state.capture_done,state.capture_settle);
}


// Keyboard-driven free inspection camera; no gameplay or collision semantics.
fn inspect_camera(keys:Res<ButtonInput<KeyCode>>,time:Res<Time<Real>>,auto:Res<Auto>,mut state:ResMut<State>,mut cameras:Query<(&mut Transform,&mut Projection),With<ViewCamera>>){
 if auto.0||!state.verified{return}
 let Ok((mut t,mut projection))=cameras.single_mut()else{return};
 if keys.just_pressed(KeyCode::KeyF){
  state.inspection=!state.inspection;
  if state.inspection{
   *projection=Projection::Perspective(PerspectiveProjection::default());
   *t=Transform::from_xyz(65.,12.,8.).looking_at(Vec3::new(96.,5.,75.),Vec3::Y);
   state.view=1;
  }
  info!("OCP_INSPECTION_MODE active={}",state.inspection);
 }
 if !state.inspection{return}
 let dt=time.delta_secs().min(0.05);
 let axis=|positive,negative| (keys.pressed(positive) as i32-keys.pressed(negative) as i32) as f32;
 let yaw=axis(KeyCode::ArrowLeft,KeyCode::ArrowRight)*dt*1.3;
 let pitch=axis(KeyCode::ArrowUp,KeyCode::ArrowDown)*dt*1.3;
 let forward=*t.forward();
 let heading=forward.x.atan2(-forward.z)-yaw;
 let elevation=(forward.y.clamp(-1.,1.).asin()+pitch).clamp(-1.45,1.45);
 let direction=Vec3::new(heading.sin()*elevation.cos(),elevation.sin(),-heading.cos()*elevation.cos());
 t.rotation=Transform::IDENTITY.looking_to(direction,Vec3::Y).rotation;
 let movement=*t.forward()*axis(KeyCode::KeyW,KeyCode::KeyS)+*t.right()*axis(KeyCode::KeyD,KeyCode::KeyA)+Vec3::Y*axis(KeyCode::KeyE,KeyCode::KeyQ);
 let speed=if keys.pressed(KeyCode::ShiftLeft)||keys.pressed(KeyCode::ShiftRight){60.}else{15.};
 t.translation=(t.translation+movement.normalize_or_zero()*speed*dt).clamp(Vec3::new(-120.,1.,-40.),Vec3::new(340.,500.,380.));
 if movement.length_squared()>0.||yaw!=0.||pitch!=0.{info!("OCP_INSPECTION_MOVED position={:?} direction={:?}",t.translation,direction);}
}
fn diagnostic_status(scene:Res<State>,weather:Res<WeatherControl>,audio:Res<AudioState>,config:Res<AudioConfig>,time:Res<Time<Real>>,auto:Res<Auto>,mut labels:Query<(&mut Text,&mut Visibility),With<Caption>>){
 if auto.0||!scene.verified{return}
 let Ok((mut label,mut vis))=labels.single_mut()else{return};
 if scene.frames==1{*vis=Visibility::Visible;}
 let phase=if let Some(start)=weather.transition_start{format!("transition {:.0}/50s",(time.elapsed_secs_f64()-start).max(0.))}else{weather.presets[weather.selected].id.to_string()};
 let view=if scene.inspection{"free camera"}else{["overview","street","top","courtyard","bungalows","apartment"][scene.view as usize]};
 let gain=audio.last_gain.map(|v|format!("{:.3}",v)).unwrap_or_else(||"pending".into());
 let value=format!("R01 | {} | {} | listener {} | audio {} / gain {}\n1/2/3/7/8/9 presets · F free camera · WASD move · Q/E down/up · arrows look · Shift fast\n4/5/6 weather · T transition · C clouds · R rain layer · U wet surfaces · N listener · M mute · H help · B benchmark",view,phase,config.listeners[audio.listener].id,if audio.muted{"muted"}else if audio.ready{"ready"}else{"loading"},gain);
 if label.0!=value{**label=value;}
}
// Diagnostic monitoring gain, not a production loudness policy. Preserve spatial fade and silence.
fn diagnostic_gain(policy:f32,muted:bool)->f32{if muted{0.0}else{(policy*4.0).clamp(0.0,1.0)}}
fn audio_drive(keys:Res<ButtonInput<KeyCode>>,config:Res<AudioConfig>,weather:Res<WeatherControl>,time:Res<Time<Real>>,mut state:ResMut<AudioState>,mut sinks:Query<&mut AudioSink,With<AmbienceBed>>){
 if keys.just_pressed(KeyCode::KeyN){state.listener=(state.listener+1)%config.listeners.len();state.last_gain=None;}
 if keys.just_pressed(KeyCode::KeyM){state.muted=!state.muted;state.last_gain=None;info!("OCP_COMBINED_AUDIO_MUTE muted={}",state.muted);}
 let Ok(mut sink)=sinks.single_mut() else{return};
 if sink.empty(){return}
 let w=&weather.presets[weather.selected];let l=&config.listeners[state.listener];
 let policy=audio_gain(&config,l,w);let gain=diagnostic_gain(policy,state.muted);
 if state.last_gain.map_or(true,|v|(v-gain).abs()>1e-6){
  sink.set_volume(Volume::Linear(gain));let actual=sink.volume().to_linear();assert!((actual-gain).abs()<1e-5);
  info!("OCP_COMBINED_AUDIO_GAIN listener={} policy={:.6} volume={:.6} weather={}",l.id,policy,actual,w.id);
  info!("OCP_COMBINED_LISTENER {}",l.id);state.last_gain=Some(gain);
 }
 if sink.is_paused(){sink.play();}
 state.elapsed+=time.delta_secs();
 if !state.ready&&sink.position().as_millis()>100{
  assert!(!sink.is_paused()&&!sink.empty());state.ready=true;
  info!("OCP_COMBINED_AUDIO_READY source=original-bed channels=2 sample_rate=48000 trusted_start=runtime");
 }
 if state.ready{assert!(!sink.is_paused()&&!sink.empty(),"audio playback stopped");}
}
#[cfg(not(target_arch="wasm32"))]
fn finish_combined(mut c:Commands,auto:Res<Auto>,scene:Res<State>,mut audio:ResMut<AudioState>,mut exit:MessageWriter<AppExit>){
 if !auto.0||!scene.verified||!audio.ready||audio.elapsed<1.5||scene.view!=1||scene.post_transition_frames<12||scene.post_transition_frames<audio.capture_retry_after{return}
 if audio.capture_done{info!("OCP_COMBINED_RUNTIME_VERIFIED scene=true audio=true");exit.write(AppExit::Success);return}
 if audio.capture_requested{return}
 let path=std::env::var_os("OCP_COMBINED_CAPTURE").expect("combined capture path");
 let path=std::path::PathBuf::from(path); 
 audio.capture_requested=true;audio.capture_attempts+=1;
 c.spawn(Screenshot::primary_window()).observe(move |event:On<ScreenshotCaptured>,mut s:ResMut<AudioState>,scene:Res<State>|{
  let img=event.image.clone().try_into_dynamic().expect("screenshot format").to_rgb8();
  let colors:BTreeSet<_>=img.pixels().step_by(8).map(|p|p.0).collect();if colors.len()<=32{warn!("OCP_COMBINED_CAPTURE_BLANK attempt={} colors={}",s.capture_attempts,colors.len());assert!(s.capture_attempts<3,"blank combined screenshot after three attempts");s.capture_requested=false;s.capture_retry_after=scene.post_transition_frames+8;return;}
  img.save(&path).expect("capture write");s.capture_done=true;info!("OCP_COMBINED_SCENE_CAPTURED");
 });
}
#[cfg(test)]mod audio_tests{
 use super::*;
 #[test]fn diagnostic_monitor_gain(){assert_eq!(diagnostic_gain(0.0,false),0.0);assert_eq!(diagnostic_gain(0.2,true),0.0);assert!((diagnostic_gain(0.18,false)-0.72).abs()<1e-6);assert_eq!(diagnostic_gain(0.26,false),1.0);}
 #[test]fn zone_gain_stays_bounded(){let c=audio_config();let w=weather_presets();for state in &w{for l in &c.listeners{let g=audio_gain(&c,l,state);assert!(g.is_finite()&&g>=0.&&g<=c.gain_cap+1e-6);}}}
 #[test]fn coast_fades_inland(){let c=audio_config();let w=&weather_presets()[0];let g:Vec<_>=c.listeners.iter().map(|l|audio_gain(&c,l,w)).collect();assert!(g[0]>=g[1]&&g[1]>=g[2]&&g[2]>=g[3]&&g[3]>=g[4]);}
 #[test]fn wind_changes_only_wind_contribution(){let c=audio_config();let l=&c.listeners[1];let mut w=weather_presets().remove(0);let a=audio_gain(&c,l,&w);w.wind_x=10.;w.wind_z=0.;let b=audio_gain(&c,l,&w);assert!(b>=a);}
}


#[cfg(target_arch="wasm32")]
fn finish_combined(){}
